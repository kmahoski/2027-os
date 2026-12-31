import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sources, parseFeed, feedRequest} from '../worker/feeds.js'

const source = id => sources.find(s => s.id === id)
const req = (path, method = 'GET') => new Request('https://portal.example'+path,{method})
const xml = (site, path='article') => `<rss><channel><item><title>Hello</title><link>${site}${path}</link></item></channel></rss>`

test('RSS with entities, empty fields, CDATA and malicious HTML is reduced to plain text', () => {
  const data = `<?xml version="1.0"?><rss><channel>
    <!-- <item>ignore</item> -->
    <item><title>AI &amp; ML &#8211; &#x1F30C;</title>
      <description><![CDATA[<img src="https://tracker.invalid/beacon"><p>Safe &nbsp; text.</p><script>alert(0)</script>]]></description>
      <link>https://deepmind.google/blog/news?x=1&amp;y=2</link>
      <pubDate>Wed, 30 Dec 2026 17:00:00 -0500</pubDate>
      <media:thumbnail url="https://lh3.googleusercontent.com/news.jpg"/>
    </item>
    <item><title>Duplicate</title><link>https://deepmind.google/blog/news?x=1&amp;y=2</link></item>
    <item><title>Another</title><description/><link>/blog/another</link><pubDate>Unknown</pubDate></item>
  </channel></rss>`
  assert.deepEqual(parseFeed(data,source('deepmind')),[
    {title:'AI & ML – 🌌',summary:'Safe text.',url:'https://deepmind.google/blog/news?x=1&y=2',
      date:'2026-12-30T22:00:00.000Z',image:'https://lh3.googleusercontent.com/news.jpg'},
    {title:'Another',summary:'',url:'https://deepmind.google/blog/another',date:null}
  ])
})

test('Atom uses an alternate link, publication date and publisher image without copying article content', () => {
  const data = `<feed><entry>
    <title type="html"><![CDATA[<i>Story</i> &amp; context]]></title>
    <link rel="self" href="https://www.theverge.com/not-the-story"/>
    <link rel='alternate' type='text/html' href='/story'/>
    <updated>2026-12-27T13:34:55Z</updated><published>2026-12-25T00:00:00-05:00</published>
    <summary>&lt;p&gt;Brief excerpt&lt;/p&gt;</summary>
    <content><![CDATA[Full article <img src="https://platform.theverge.com/story.jpg">]]></content>
  </entry></feed>`
  assert.deepEqual(parseFeed(data,source('verge-ai')),[
    {title:'Story & context',summary:'Brief excerpt',url:'https://www.theverge.com/story',
      date:'2026-12-25T05:00:00.000Z',image:'https://platform.theverge.com/story.jpg'}
  ])
})

test('rejects external entities, oversized documents, misleading links and trackers', () => {
  const s = source('openai')
  assert.throws(() => parseFeed('<!DOCTYPE rss [<!ENTITY custom "hello">]>'+xml(s.site),s))
  assert.throws(() => parseFeed('x'.repeat(2500001),s))
  for (const bad of ['http://openai.com','javascript:alert(1)','//evil.example','https://openai.com.evil.example',
    'https://name@openai.com','https://openai.com:999','https://127.0.0.1','data:text/html,hi']) {
    assert.equal(parseFeed(xml(bad,''),s).length,0)
  }
  const only = parseFeed(xml(s.site).replace('<title>', '<media:content url="https://bad.test/a.jpg"/><title>'),s)
  assert.equal(only[0].image,undefined)
})

test('caps item count and summary length, dropping malformed items', () => {
  const s = source('openai')
  const entries = Array.from({length:90},(_,i)=>`<item><title>Page ${i}</title><link>/page/${i}</link><description>${'abc '.repeat(200)}</description></item>`)
  const items = parseFeed('<rss><item><title>No link</title></item>'+entries.join('')+'</rss>',s)
  assert.equal(items.length,12)
  assert.ok(items.every(i => i.summary.length <= 210 && i.summary.endsWith('…')))
})

test('invalid routes, query injection and methods never trigger upstream fetch', async t => {
  const mock = t.mock.method(globalThis,'fetch',() => {throw new Error('unexpected fetch')})
  for (const path of ['/api/feed','/other?source=openai','/api/feed?source=https://example.org/',
    '/api/feed?source=openai&source=deepmind','/api/feed?source=openai&url=foo']) {
    assert.equal((await feedRequest(req(path))).status,400)
  }
  const invalid = await feedRequest(req('/api/feed?source=openai','POST'))
  assert.equal(invalid.status,405)
  assert.equal(invalid.headers.get('Allow'),'GET')
  assert.equal(mock.mock.callCount(),0)
})

test('requests use only registered URLs, coalesce concurrent refreshes and cache results', async t => {
  const s = source('openai')
  const mock = t.mock.method(globalThis,'fetch',async (url, options) => {
    assert.equal(url,s.url)
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'manual')
    assert.ok(options.signal instanceof AbortSignal)
    return new Response(xml(s.site))
  })
  const call = () => feedRequest(req('/api/feed?source=openai'))
  const responses = await Promise.all([call(),call(),call()])
  for (const response of responses) {
    assert.equal(response.status,200)
    const data = await response.json()
    assert.equal(data.id,s.id)
    assert.ok(Date.parse(data.fetchedAt))
    assert.equal(data.items[0].url,s.site+'article')
  }
  assert.equal((await call()).status,200)
  assert.equal(mock.mock.callCount(),1)
})

test('bad upstream responses are bounded and throttled', async t => {
  const mock = t.mock.method(globalThis,'fetch',async url => {
    if (url === source('mit-news').url) return new Response('x'.repeat(2500001))
    if (url === source('arxiv-ai').url) return new Response(xml(source('arxiv-ai').site),{headers:{'Content-Type':'text/html'}})
    if (url === source('nvidia').url) return new Response('Not permitted',{status:403})
    if (url === source('mit-tech').url) return Response.redirect('https://other.example/feed')
    throw new Error('private upstream error')
  })
  for (const id of ['mit-news','arxiv-ai','nvidia','ars-ai','mit-tech']) {
    for (let i=0;i<2;i++) {
      const response = await feedRequest(req('/api/feed?source='+id))
      assert.equal(response.status,502)
      assert.ok(response.headers.get('Retry-After'))
      assert.doesNotMatch(await response.text(),/private upstream error/)
    }
  }
  assert.equal(mock.mock.callCount(),5)
})

test('an unresponsive publisher is aborted by the upstream deadline', async t => {
  const delay = globalThis.setTimeout
  let deadline, aborted = false
  t.mock.method(globalThis,'setTimeout',(fn,ms) => {
    deadline = ms
    return delay(fn,1)
  })
  t.mock.method(globalThis,'fetch',async (_, {signal}) => new Promise((_,reject) => {
    signal.addEventListener('abort',() => {
      aborted = true
      reject(signal.reason)
    })
  }))
  const response = await feedRequest(req('/api/feed?source=robot-report'))
  assert.equal(response.status,502)
  assert.equal(deadline,8000)
  assert.ok(aborted)
})

test('committed snapshot matches the source registry and contains dated, attributed links', async () => {
  const snapshot = JSON.parse(await readFile(new URL('../dist/feed-snapshot.json',import.meta.url),'utf8'))
  assert.equal(new Set(sources.map(s => s.id)).size,sources.length)
  assert.deepEqual(snapshot.sources.map(({fetchedAt,items,...s})=>s),sources)
  for (const {items,fetchedAt,site} of snapshot.sources) {
    assert.ok(Date.parse(fetchedAt) && items.length && items.length <= 8)
    assert.equal(new Set(items.map(i => i.url)).size,items.length)
    for (const item of items) {
      assert.ok(item.title && item.title.length <= 260 && item.summary.length <= 210)
      assert.equal(new URL(item.url).origin,new URL(site).origin)
      assert.equal(new Date(item.date).toISOString(),item.date)
      if (item.image) assert.equal(new URL(item.image).protocol,'https:')
    }
  }
})
