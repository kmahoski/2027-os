import {test} from 'node:test'
import assert from 'node:assert/strict'
import {renderMetricWidget} from '../dist/metrics.js'

const strip = {querySelectorAll:()=>[]}
renderMetricWidget(strip,{})
const readings = [...strip.innerHTML.matchAll(/<button [^>]*data-benchmark="(\w+)"[^>]*>([\s\S]*?)<\/button>/g)]

test('Overview reports the three METR records and links to the full chart',()=>{
  assert.match(strip.innerHTML,/href="#metrics"/)
  assert.match(strip.innerHTML,/METR · Apr 2026/)
  const values = readings.map(([,key,body])=>[key,body.match(/<strong[^>]*>([^<]+)<\/strong>/)[1]])
  assert.deepEqual(values,[['score','85.2%'],['p50','17h 25m'],['p80','3h 6m']])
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
      if (i) assert.ok(x>points[i-1][0] && y<=points[i-1][1],key)
    }
  }
  assert.equal(fills.size,3)
})
