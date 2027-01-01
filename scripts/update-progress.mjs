// Node 24 behind an HTTP proxy: node --use-env-proxy --use-system-ca scripts/update-progress.mjs
import {rename, unlink, writeFile} from 'node:fs/promises'
import {progressRequest} from '../worker/progress.js'

const file = new URL('../dist/progress-snapshot.json',import.meta.url)
const temporary = new URL(file.href+'.'+process.pid+'.tmp')
const response = await progressRequest(new Request('https://localhost/api/progress'))
const data = await response.json()
// A partial API result is useful to the live dashboard but must never replace
// the complete bundled fallback. Also reject a truncated historical export.
for (const [id,minimum] of [['eci',250],['compute',200]]) {
  const series = data[id]
  if (!response.ok || !series || series.rows.length < minimum || series.rows.at(-1)[0] < '2026-01-01')
    throw new Error('Incomplete '+id+' export. Existing progress snapshot left unchanged.')
  console.log(id, series.rows.length+' models, latest '+series.rows.at(-1)[0]+', checked '+series.checked)
}
try {
  await writeFile(temporary,JSON.stringify(data)+'\n',{flag:'wx'})
  await rename(temporary,file)
} finally {
  await unlink(temporary).catch(()=>{})
}
