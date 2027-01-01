import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {parseProgress} from '../worker/progress.js'

const eciURL = 'https://epoch.ai/data/eci_scores.csv'
const computeURL = 'https://epoch.ai/data/notable_ai_models.csv'
const eciHeader = 'Display name,eci,date,eci_ci_low,eci_ci_high,Model accessibility'
const eciCSV = '\ufeff' + eciHeader + '\r\n' + [
  'Lower,151.3,2026-12-21,148,153,Limited access',
  'GPT-5,150,2025-08-07,,,API access',
  '"Higher, ""Max""",157,2026-12-21,152.4,161.2,API access'
].join('\r\n')
const computeHeader = 'Publication date,Model,Domain,Training compute (FLOP),Confidence,Abstract'
const computeCSV = [computeHeader,
  '2019-01-01,First,Language,1.5e+19,Likely,"Multi\nline, with ""quotes"""',
  '2026-12-19,Lower,"Vision, Language",3e23,Confident,',
  '2026-12-19,Higher,"Language,Audio",4.9E24,Speculative,test',
  '2018-12-31,Old,Language,5e24,Confident,test',
  '2020-02-30,Impossible,Language,6e24,Confident,test',
  '2026-12-31,Other,Vision,7e24,Confident,test',
  ...['','0','-1','NaN','0x12','1e500','4e22 * 2'].map(v=>'2025-01-01,Bad,Language,'+v+',Likely,test')
].join('\n') + '\n'

const request = (path='/api/progress',method='GET') => new Request('https://example.org'+path,{method})
const example = url => new Response(url === eciURL ? eciCSV : computeCSV)
// Give each test its own isolate caches.
let sequence = 0
const handler = async () => (await import('../worker/progress.js?test='+ ++sequence)).progressRequest

test('ECI preserves anchor rows and nullable intervals, sorting higher same-day scores first',()=>{
  assert.deepEqual(parseProgress('eci',eciCSV),[
    ['2025-08-07','GPT-5',150,null,null,'API access'],
    ['2026-12-21','Higher, "Max"',157,152.4,161.2,'API access'],
    ['2026-12-21','Lower',151.3,148,153,'Limited access']
  ])
})

test('compute includes all eligible language rows and excludes pre-2019 and invalid data',()=>{
  assert.deepEqual(parseProgress('compute',computeCSV),[
    ['2019-01-01','First',1.5e19,'Likely'],
    ['2026-12-19','Higher',4.9e24,'Speculative'],
    ['2026-12-19','Lower',3e23,'Confident']
  ])
})

test('rejects schema drift, truncated records, broken intervals and empty exports',()=>{
  for (const csv of [eciCSV.replace('date','updated'),eciCSV+'\nshort,row',eciCSV.replace('152.4','160'),
    eciCSV+'\n"broken',eciCSV+'\n"broken"foo',eciHeader,'<html>Error</html>'])
    assert.throws(()=>parseProgress('eci',csv))
})

test('invalid paths, query parameters and methods cannot trigger upstream requests',async t=>{
  const get = await handler()
  const mock = t.mock.method(globalThis,'fetch',example)
  for (const path of ['/api/progress?source=url','/other','/api/progress?series=eci'])
    assert.equal((await get(request(path))).status,400)
  const post = await get(request('/api/progress','POST'))
  assert.equal(post.status,405)
  assert.equal(post.headers.get('allow'),'GET')
  assert.equal(mock.mock.callCount(),0)
})

test('fixed upstream requests coalesce, serve cold isolates from edge cache, then refresh next UTC day',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2027-01-01T23:59:50Z')})
  const writes = [], storage = new Map()
  const context = {waitUntil:promise=>writes.push(promise)}
  const cache = {
    async match(key) {return storage.get(key)?.clone()},
    async put(key,value) {storage.set(key,value)}
  }
  const original = globalThis.caches
  globalThis.caches = {default:cache}
  t.after(()=>{if(original===undefined)delete globalThis.caches;else globalThis.caches=original})
  const mock = t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(options.redirect,'manual')
    assert.equal(options.credentials,'omit')
    assert.ok(options.signal instanceof AbortSignal)
    return example(url)
  })
  const get = await handler()
  const run = async () => (await get(request(),{},context)).json()
  const [data,duplicate] = await Promise.all([run(),run()])
  assert.deepEqual(data,duplicate)
  assert.equal(data.eci.checked,'2027-01-01')
  assert.equal(data.compute.rows.length,3)
  await Promise.all(writes)
  assert.equal(storage.size,2)
  for (const entry of storage.values()) assert.match(entry.headers.get('cache-control'),/max-age=86400/)
  const cold = await handler()
  assert.deepEqual(await (await cold(request())).json(),data)
  assert.deepEqual(await run(),data)
  assert.deepEqual(mock.mock.calls.map(c=>c.arguments[0]).sort(),[eciURL,computeURL])
  t.mock.timers.tick(20_000)
  const next = await run()
  assert.equal(next.eci.checked,'2027-01-02')
  assert.equal(next.compute.checked,'2027-01-02')
  assert.equal(mock.mock.callCount(),4)
})

test('a failed series is omitted and retried independently after backoff',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2027-01-01T12:00:00Z')})
  const get = await handler()
  let down = true
  const mock = t.mock.method(globalThis,'fetch',async url=>{
    if (down && url === computeURL) throw new Error('Publisher unavailable')
    return example(url)
  })
  const initial = await get(request())
  assert.equal(initial.status,200)
  assert.equal(initial.headers.get('cache-control'),'no-store')
  assert.deepEqual(Object.keys(await initial.json()),['eci'])
  down = false
  assert.deepEqual(Object.keys(await (await get(request())).json()),['eci'])
  t.mock.timers.tick(61_000)
  assert.deepEqual(Object.keys(await (await get(request())).json()),['eci','compute'])
  assert.deepEqual(mock.mock.calls.map(c=>c.arguments[0]),[eciURL,computeURL,computeURL])
})

test('oversized, redirected, HTML and unsuccessful responses fail closed',async t=>{
  const mock = t.mock.method(globalThis,'fetch',async url=>url===eciURL ?
    new Response('x'.repeat(1_000_001)) : new Response(computeCSV,{headers:{'Content-Length':'5000001'}}))
  const get = await handler()
  const response = await get(request())
  assert.equal(response.status,502)
  assert.equal(response.headers.get('retry-after'),'60')
  mock.mock.mockImplementation(async url=>url===eciURL ? Response.redirect('https://other.example/') :
    new Response(computeCSV,{headers:{'Content-Type':'text/html'}}))
  assert.equal((await (await handler())(request())).status,502)
  mock.mock.mockImplementation(async url=>new Response(url===eciURL ? eciCSV : computeCSV,{status:206}))
  assert.equal((await (await handler())(request())).status,502)
})

test('unresponsive upstreams are aborted at the deadline',async t=>{
  const get = await handler()
  const delay = setTimeout, signals = []
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{
    assert.equal(ms,10_000)
    return delay(fn,1)
  })
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    signals.push(options.signal)
    return new Promise(()=>{})
  })
  assert.equal((await get(request())).status,502)
  assert.equal(signals.length,2)
  assert.ok(signals.every(s=>s.aborted))
})

test('the bundled snapshot includes both full historical series in chart order',async()=>{
  const snapshot = JSON.parse(await readFile(new URL('../dist/progress-snapshot.json',import.meta.url)))
  for (const [id,minimum] of [['eci',250],['compute',200]]) {
    const {checked,rows} = snapshot[id]
    assert.match(checked,/^\d{4}-\d\d-\d\d$/)
    assert.ok(rows.length >= minimum)
    for (const [i,row] of rows.entries()) {
      const [date,name,value] = row, prev = rows[i-1]
      assert.ok(name && Number.isFinite(value) && value > 0)
      assert.ok(date >= '2019-01-01' && date <= checked)
      if (prev) assert.ok(prev[0] < date || (prev[0] === date && prev[2] >= value))
      assert.equal(row.length,id==='eci'?6:4)
      if (id==='eci') assert.ok(row[3]===null && row[4]===null || row[3]<=value && row[4]>=value)
    }
  }
})
