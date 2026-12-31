// This registry is the entire upstream surface. Never accept a URL from a request.
export const sources = [
  ['openai','OpenAI','Labs','https://openai.com/news/rss.xml','https://openai.com/news/'],
  ['deepmind','Google DeepMind','Labs','https://deepmind.google/blog/rss.xml','https://deepmind.google/blog/'],
  ['mit-tech','MIT Technology Review','News','https://www.technologyreview.com/topic/artificial-intelligence/feed/','https://www.technologyreview.com/topic/artificial-intelligence/'],
  ['verge-ai','The Verge','News','https://www.theverge.com/rss/ai-artificial-intelligence/index.xml','https://www.theverge.com/ai-artificial-intelligence'],
  ['ars-ai','Ars Technica','News','https://arstechnica.com/ai/feed/','https://arstechnica.com/ai/'],
  ['arxiv-ai','arXiv cs.AI','Research','https://rss.arxiv.org/rss/cs.AI','https://arxiv.org/list/cs.AI/recent'],
  ['google-research','Google Research','Research','https://research.google/blog/rss/','https://research.google/blog/'],
  ['mit-news','MIT News','Research','https://news.mit.edu/rss/topic/artificial-intelligence2','https://news.mit.edu/topic/artificial-intelligence2'],
  ['huggingface','Hugging Face','Engineering','https://huggingface.co/blog/feed.xml','https://huggingface.co/blog'],
  ['nvidia','NVIDIA','Engineering','https://blogs.nvidia.com/feed/','https://blogs.nvidia.com/'],
  ['ieee-robotics','IEEE Spectrum','Robotics','https://spectrum.ieee.org/feeds/topic/robotics.rss','https://spectrum.ieee.org/robotics/'],
  ['robot-report','The Robot Report','Robotics','https://www.therobotreport.com/feed/','https://www.therobotreport.com/']
].map(([id,name,category,url,site]) => Object.freeze({id,name,category,url,site}))
Object.freeze(sources)

const thumbnails = {
  deepmind:'lh3.googleusercontent.com', 'google-research':'storage.googleapis.com',
  'mit-tech':'wp.technologyreview.com', 'verge-ai':'platform.theverge.com',
  'ars-ai':'cdn.arstechnica.net', 'mit-news':'news.mit.edu', nvidia:'blogs.nvidia.com',
  'ieee-robotics':'spectrum.ieee.org', 'robot-report':'www.therobotreport.com'
}
const MAX_BYTES = 2_500_000
const LIMIT = 12
const named = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',times:'×',copy:'©'}
function decode(text) {
  return text.replace(/&(#x[a-f\d]{1,6}|#\d{1,7}|[a-z]{2,10});/gi, (raw, name) => {
    if (name[0] !== '#') return Object.hasOwn(named,name) ? named[name] : raw
    const n = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2),16) : Number(name.slice(1))
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ''
  })
}

function plain(value, max) {
  const clean = decode(decode((value || '').slice(0,8192)))
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
    .replace(/<[^<>]*>/g,' ').replace(/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ')
    .replace(/\s+/g,' ').trim()
    .replace(/^arXiv:\S+ Announce Type: .{0,60}?Abstract:\s*/i,'')
    .replace(/\s+The post .{1,550} appeared first on .{1,80}$/i,'')
    .replace(/\s*(?:Read more|\[\s*…\s*\])\s*$/i,'').trim()
  if (clean.length <= max) return clean
  const cut = clean.lastIndexOf(' ',max-1)
  return clean.slice(0,cut > max * .65 ? cut : max-1).trimEnd() + '…'
}

function safeLink(raw, source, image=false) {
  if (!raw || raw.length > 2048) return
  const link = decode(raw).trim()
  if (!link || /[<>"\\\s\u0000-\u001f]/.test(link) || link.startsWith('#')) return
  try {
    const url = new URL(link,source.site)
    const host = image ? thumbnails[source.id] : new URL(source.site).hostname
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hostname !== host) return
    if (image && source.id === 'google-research' && !url.pathname.startsWith('/gweb-research2023-media/')) return
    if (image && /\.(?:svg|mp4|webm|m3u8|mp3)$/i.test(url.pathname)) return
    return url.href
  } catch { return }
}

function attributes(tag) {
  const attrs = Object.create(null)
  for (const m of tag.matchAll(/\s([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[m[1].toLowerCase()] = m[2] ?? m[3]
  return attrs
}

function asArticle(fields, source) {
  const title = plain(fields.title,260)
  const url = safeLink(fields.href || fields.link || fields.guid, source)
  if (!title || !url) return
  const rawDate = (fields.published || fields.pubdate || fields['dc:date'] || fields.updated || '').trim()
  const stamp = /\b\d{4}\b/.test(rawDate) ? Date.parse(rawDate) : NaN
  const date = Number.isFinite(stamp) ? new Date(stamp).toISOString() : null
  const summary = plain(fields.summary || fields.description,210)
  let image = fields.image
  if (!image && thumbnails[source.id]) {
    const body = (fields.description || '') + (fields.content || '') + (fields['content:encoded'] || '')
    for (const m of body.matchAll(/<img\s[^<>]{1,4096}>/gi)) {
      image = safeLink(attributes(m[0]).src, source, true)
      if (image) break
    }
  }
  return {title,url,date,summary,...(image ? {image} : {})}
}

const fields = new Set(['title','link','guid','description','summary','pubdate','published','updated','dc:date','content:encoded','content'])

// Single-pass scanner for the RSS/Atom subset used here. CDATA is text, never markup.
// No DTDs, external entity resolution, DOM, scripts, HTML output or recursive parsing.
export function parseFeed(xml, source) {
  if (!xml || xml.length > MAX_BYTES || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Unsupported feed')
  const items = [], seen = new Set()
  let pos = 0, name, entry, field, count = 0, tokens = 0
  function append(value) {
    if (!entry || !field) return
    const limit = field.startsWith('content') ? 32768 : 8192
    const previous = entry[field] || ''
    if (previous.length < limit) entry[field] = previous + value.slice(0,limit-previous.length)
  }
  while (pos < xml.length && items.length < LIMIT && ++tokens <= 25000) {
    const start = xml.indexOf('<',pos)
    if (start < 0) break
    if (field) append(xml.slice(pos,start))
    const cdata = xml.startsWith('<![CDATA[',start)
    if (cdata || xml.startsWith('<!--',start)) {
      const end = xml.indexOf(cdata ? ']]>' : '-->',start+4)
      if (end < 0) break
      if (cdata && field) append(xml.slice(start+9,end))
      pos = end+3
      continue
    }
    const end = xml.indexOf('>',start+1)
    if (end < 0) break
    pos = end+1
    if (end-start > 8192) continue
    const tag = xml.slice(start+1,end)
    const match = /^(\/?)([\w:.-]+)/.exec(tag)
    if (!match) continue
    const closing = !!match[1], key = match[2].toLowerCase()
    if (key === 'item' || key === 'entry') {
      if (!closing) {
        if (++count > 48) break
        name = key
        entry = Object.create(null)
        field = null
      } else if (entry && key === name) {
        const article = asArticle(entry,source)
        if (article && !seen.has(article.url)) {
          seen.add(article.url)
          items.push(article)
        }
        entry = field = null
      }
      continue
    }
    if (!entry) continue
    if (closing) {
      if (key === field) field = null
      continue
    }
    if (field) { append(' '); continue }
    if (key === 'link') {
      const a = attributes(tag)
      if (a.href && (!a.rel || a.rel === 'alternate')) entry.href ||= a.href
    }
    if (!entry.image && ['media:thumbnail','media:content','enclosure'].includes(key)) {
      const a = attributes(tag)
      if ((!a.medium || a.medium === 'image') && (!a.type || a.type.startsWith('image/'))) {
        entry.image = safeLink(a.url,source,true)
      }
    }
    if (fields.has(key) && !tag.endsWith('/') && !entry[key]) field = key
  }
  return items
}

async function readFeed(source) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(),8000)
  try {
    const response = await fetch(source.url,{
      headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'},
      // Reject 3xx with the status check instead of following off-site locations.
      redirect:'manual', credentials:'omit', signal:controller.signal
    })
    if (!response.ok || !response.body || Number(response.headers.get('content-length')) > MAX_BYTES ||
        /text\/html/i.test(response.headers.get('content-type') || '')) throw new Error('Unavailable feed')
    const reader = response.body.getReader(), decoder = new TextDecoder()
    let bytes = 0, xml = ''
    while (true) {
      const {value, done} = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_BYTES) throw new Error('Feed too large')
      xml += decoder.decode(value,{stream:true})
    }
    const items = parseFeed(xml+decoder.decode(),source)
    if (!items.length) throw new Error('No usable items')
    return {id:source.id, fetchedAt:new Date().toISOString(), items}
  } finally {
    clearTimeout(timeout)
    controller.abort()
  }
}

const recent = new Map(), inflight = new Map()
const TTL = 15 * 60
async function resolveFeed(source, origin, ctx) {
  const key = origin + '/api/feed?source=' + source.id
  const cache = globalThis.caches?.default
  if (cache) {
    try {
      const hit = await cache.match(key)
      if (hit?.ok) return {body:await hit.text(), status:200}
    } catch { /* The edge cache is optional. */ }
  }
  try {
    const body = JSON.stringify(await readFeed(source))
    if (cache && ctx?.waitUntil) {
      const copy = new Response(body,{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age='+TTL}})
      ctx.waitUntil(cache.put(key,copy).catch(()=>{}))
    }
    return {body,status:200}
  } catch {
    return {body:JSON.stringify({id:source.id,error:'Feed temporarily unavailable'}),status:502}
  }
}

// One request in flight per source per isolate. Also back off on publisher failures.
export async function feedRequest(request, env, ctx) {
  const url = new URL(request.url)
  if (request.method !== 'GET') return new Response(null,{status:405,headers:{Allow:'GET'}})
  const id = url.searchParams.get('source')
  const source = sources.find(s => s.id === id)
  if (url.pathname !== '/api/feed' || !source || url.search !== '?source='+source.id) {
    return Response.json({error:'Unknown feed'},{status:400})
  }
  let record = recent.get(id)
  if (!record || record.expires <= Date.now()) {
    if (!inflight.has(id)) {
      const task = resolveFeed(source,url.origin,ctx).then(result => {
        const expires = Date.now() + (result.status === 200 ? TTL : 60) * 1000
        const value = {...result, expires}
        recent.set(id,value)
        return value
      }).finally(() => inflight.delete(id))
      inflight.set(id,task)
    }
    record = await inflight.get(id)
  }
  const headers = {'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',
    'Cache-Control':record.status === 200 ? 'public, max-age=300' : 'no-store'}
  if (record.status !== 200) headers['Retry-After'] = '60'
  return new Response(record.body,{status:record.status,headers})
}
