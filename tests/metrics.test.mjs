import {test} from 'node:test'
import assert from 'node:assert/strict'
import {renderMetricWidget,scale} from '../dist/metrics.js'
import {applySeries,best,definitions,currentSeries,archiveSeries} from '../dist/metric-series.js'
import snapshot from '../dist/progress-snapshot.json' with {type:'json'}

const strip = {querySelectorAll:()=>[]}
renderMetricWidget(strip,{})
const readings = [...strip.innerHTML.matchAll(/<button [^>]*data-benchmark="(\w+)"[^>]*>([\s\S]*?)<\/button>/g)]

test('Overview reports current Epoch and METR records and links to the full chart',()=>{
  assert.match(strip.innerHTML,/href="#metrics"/)
  assert.doesNotMatch(strip.innerHTML,/Apr 2026|Horizon 1.1/)
  assert.match(strip.innerHTML,/Record highs/)
  assert.match(readings[0][2],/Capabilities \(ECI\)/)
  assert.ok(best(currentSeries[0]).date>='2026-12-21')
  assert.ok(readings[0][2].includes('datetime="'+best(currentSeries[0]).date+'"'))
  const values = readings.map(([,key,body])=>[key,body.match(/<strong[^>]*>([^<]+)<\/strong>/)[1]])
  assert.deepEqual(values,[['eci',best(currentSeries[0]).value.toFixed(2)],['p50','27h 6m'],['p80','5h 26m']])
})

test('Each sparkline connects records in chronological order with a separate gradient',()=>{
  assert.equal(readings.length,3)
  const fills = new Set()
  for (const [,key,body] of readings) {
    const fill = body.match(/<linearGradient id="([^"]+)"/)[1]
    assert.ok(body.includes('url(#'+fill+')'))
    fills.add(fill)
    const path = body.match(/<path d="([^"]+)" fill="none"/)[1]
    const points = path.slice(1).split(' L').map(s=>s.split(' ').map(Number))
    assert.ok(points.length>2,key)
    for (const [i,[x,y]] of points.entries()) {
      assert.ok(x>=0 && x<=112 && y>=0 && y<=40,key)
      if (i) assert.ok(x>=points[i-1][0] && y<=points[i-1][1],key)
    }
  }
  assert.equal(fills.size,3)
})

test('record dates, confidence intervals and last observations stay distinct across studies',()=>{
  const [eci,p50,p80,compute]=currentSeries
  assert.ok(eci.points.at(-1).date>='2026-12-21')
  assert.ok(compute.points.at(-1).date>='2026-12-31')
  assert.equal(eci.points.find(p=>p.model==='GPT-5').range,null)
  for (const d of [p50,p80]) {
    assert.equal(d.points.length,11)
    assert.equal(d.points.at(-1).date,'2026-09-22')
    assert.equal(best(d).date,'2026-09-03')
    assert.equal(best(d).model,'GPT-6 Astra')
    assert.equal(d.points.at(-1).high,false)
    assert.ok(d.points.every(p=>p.range[0]<p.value && p.range[1]>p.value))
  }
  assert.deepEqual(best(p50).range,[438.778,28352.5])
  assert.deepEqual(best(p80).range,[60.6958,2053.88])
  for (const d of archiveSeries) {
    assert.equal(d.points.length,26)
    assert.equal(d.points.at(-1).date,'2026-04-07')
    assert.ok(d.archived)
  }
})

test('linear and log scales contain all observations and future records',()=>{
  for(const d of definitions) {
    const samples=[d.points,d.points.filter(p=>p.high),[best(d)]]
    if(d.index || d.horizon || d.compute) samples.push([...d.points,{value:best(d).value*12}])
    for(const points of samples) for(const logs of [true,false]) for(const compact of [true,false]) {
      const axis=scale(d,logs,points,compact)
      for(const v of [...points.map(p=>p.value),...axis.ticks]) {
        const pos=axis.pos(v)
        assert.ok(pos>=-1e-10 && pos<=1.0000000001,d.key+' '+v)
      }
      for(const v of axis.ticks) assert.doesNotMatch(String(axis.read(v)),/NaN|Infinity|undefined/)
    }
  }
})

test('bad responses leave the last usable series intact and new releases need not be records',t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse(snapshot.eci.checked)+2*86400000})
  const d={...currentSeries[0]}
  const saved=d.points
  const {checked,rows}=snapshot.eci
  const next=new Date(Date.parse(checked)+86400000).toISOString().slice(0,10)
  for(const input of [null,{}, {checked:'2025-01-01',rows},{checked:'9999-01-01',rows},
    {checked,rows:rows.slice(-10)},{checked,rows:rows.filter(r=>r[0]<rows.at(-1)[0])},
    {checked,rows:[...rows,...rows]},{checked,rows:[...rows,[next,'Future',202,190,210,'API']]},
    {checked:next,rows:[...rows,[next,'Broken',200,200,180,'API']]}]) {
    assert.equal(applySeries(d,input),false)
    assert.equal(d.points,saved)
  }
  const row=[next,'Newer',100,90,110,'API']
  assert.ok(applySeries(d,{checked:next,rows:[...rows,row]}))
  assert.equal(d.points.at(-1).date,next)
  assert.equal(best(d).date,best(currentSeries[0]).date)
  const record=[next,'Higher',best(d).value+10,null,null,'API']
  assert.ok(applySeries(d,{checked:next,rows:[...rows,record,row]}))
  assert.equal(best(d).model,'Higher')
  assert.equal(d.points.at(-1).high,false)
})
