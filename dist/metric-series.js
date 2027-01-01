import reports from './metr-reports.json' with {type:'json'}
import snapshot from './progress-snapshot.json' with {type:'json'}

const archive = {
  name:'METR Horizon 1.1', url:'https://metr.org/time-horizons/',
  file:'https://metr.org/assets/benchmark_results_1_1.yaml',
  note:'METR retired Horizon 1.1 in September 2026. The newer TH2 study changed the tasks and how expert time was estimated. Compare results within each study.'
}
const th2 = {
  name:'METR Q4 report', url:'https://metr.org/blog/2026-11-20-q4-2026-capability-update/',
  note:'Kinniment et al., METR (Nov 20, 2026). TH2 uses estimated expert times for verifiable tasks and shorter tasks from Horizon 1.1. The confidence intervals are wide.'
}

function horizon(threshold,archived=false) {
  // Report tables have date, model, then two triples of estimate, low, high
  // in minutes. The 1.1 archive also includes average task score in column 2.
  const median = threshold===50
  const figure = median?'8835b7b420aed38c':'1dfa453dcd603b2d'
  return {
    key:(archived?'old':'p')+threshold, archived, horizon:true,
    label:threshold+'% task horizon',title:threshold+'% time horizon',
    source:archived?archive:{...th2,file:'https://metr.org/assets/images/q4-2026-capability-update/'+figure+'.json',figure:median?11:28},
    column:(archived?3:2)+(median?0:3),unit:'minutes',
    description:`METR estimates a ${threshold}% chance of success on tasks that take a human expert this long. The AI’s own running time can differ.`
  }
}

export const currentSeries = [
  {key:'eci',index:true,label:'Capabilities (ECI)',title:'Capabilities Index',unit:'ECI points',column:2,
    source:{name:'Epoch AI · ECI',url:'https://epoch.ai/eci',file:'https://epoch.ai/data/eci_scores.csv',
      note:'Epoch AI may revise past scores as it adds benchmark results. The table shows 90% credible intervals. Two reference models have fixed scores.'},
    description:'The Epoch Capabilities Index (ECI) combines many benchmarks into one score. Higher scores indicate stronger performance. The scale assigns 130 points to Claude 3.5 Sonnet and 150 to GPT-5.'},
  horizon(50), horizon(80),
  {key:'compute',compute:true,label:'Training compute',title:'Training compute',unit:'FLOP',column:2,
    source:{name:'Epoch AI · Models',url:'https://epoch.ai/data/ai-models',file:'https://epoch.ai/data/notable_ai_models.csv',
      note:'Epoch AI’s notable language models with published estimates since 2019, by publication date. The table shows Epoch’s confidence in each estimate.'},
    description:'Estimated floating-point operations used in a single training run. Data quality, design and efficiency also shape model performance.'}
]
export const archiveSeries = [
  {key:'score',archived:true,label:'Average task score',title:'Average task score',unit:'score (0–1)',column:2,
    source:archive,description:'METR’s average score across the software tasks in Horizon 1.1. A score of 100% represents full credit on this suite.'},
  horizon(50,true), horizon(80,true)
]
export const definitions = [...currentSeries,...archiveSeries]
const dynamic = currentSeries.filter(d=>!d.horizon)

function observations(d,rows) {
  let record = -Infinity
  return rows.map(row=>{
    const [date,model] = row
    const value = row[d.column], high = value > record
    if(high) record = value
    const range = (d.horizon||d.index) && row[d.column+1]!=null ? row.slice(d.column+1,d.column+3) : null
    return {date,time:Date.parse(date),model,value,high,range,
      confidence:d.compute?row[3]:null,access:d.index?row[5]:null}
  })
}

for(const d of definitions) {
  const data = snapshot[d.key]
  d.points = observations(d,data?.rows ?? (d.archived?reports.archive:reports.th2))
  d.checked = data?.checked
}
export const best = d=>d.points.findLast(p=>p.high)

// A missing or truncated download should never replace the last usable series.
// Same-day revisions (including a lower record) are valid in Epoch's datasets.
function validDay(s) {
  return typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
}
export function applySeries(d,data) {
  if(!data || !validDay(data.checked) || data.checked<d.checked || data.checked>new Date().toISOString().slice(0,10)) return false
  const rows = data.rows
  if(!Array.isArray(rows) || rows.length < d.points.length*.9 || rows.length>10000 ||
      rows.at(-1)?.[0]<d.points.at(-1).date) return false
  let previous
  for(const row of rows) {
    if(!Array.isArray(row) || row.length!==(d.compute?4:6)) return false
    const [date,name,value,low,high,access] = row
    if(!validDay(date) || date>data.checked || typeof name!=='string' || !name.trim() ||
       !Number.isFinite(value) || (previous && (date<previous[0] || (date===previous[0] && value>previous[2])))) return false
    if(d.compute) {
      if(!(value>0) || typeof low!=='string') return false
    } else if(typeof access!=='string' || !((low===null && high===null) ||
       (Number.isFinite(low) && Number.isFinite(high) && low<=value && value<=high))) return false
    previous=row
  }
  d.points = observations(d,rows)
  d.checked = data.checked
  return true
}

const cacheKey = d=>'2027-os.progress.v1.'+d.key
for(const d of dynamic) {
  try { applySeries(d,JSON.parse(localStorage.getItem(cacheKey(d)))) } catch { /* Storage is optional. */ }
}
let pending, nextCheck=0
async function loadEpoch() {
  let data
  try {
    const res = await fetch('/api/progress',{signal:AbortSignal.timeout(15_000)})
    if(res.ok) data = await res.json()
  } catch { /* Use the saved series when offline or running on a static host. */ }
  const changed = []
  for(const d of dynamic) {
    const was = d.online, checked = d.checked, before = d.points
    d.online = applySeries(d,data?.[d.key])
    if(d.online) {
      try { localStorage.setItem(cacheKey(d),JSON.stringify(data[d.key])) } catch { /* Use memory only. */ }
    }
    if(was!==d.online || checked!==d.checked || JSON.stringify(before)!==JSON.stringify(d.points)) changed.push(d)
  }
  const today = new Date().toISOString().slice(0,10)
  nextCheck = dynamic.every(d=>d.online && d.checked===today) ? new Date().setUTCHours(24,0,0,0) : Date.now()+5*60_000
  return changed
}
function refresh() {
  if(Date.now()<nextCheck) return []
  return pending ??= loadEpoch().finally(()=>{pending=null})
}

export function watchProgress(api,update) {
  if(!api.onLeave) return
  let active=true
  const check = async()=>{
    if(document.hidden) return
    const changed = await refresh()
    if(active && changed.length) update(changed)
  }
  const timer = setInterval(check,15*60_000)
  document.addEventListener('visibilitychange',check)
  window.addEventListener('online',check)
  api.onLeave(()=>{
    active=false
    clearInterval(timer)
    document.removeEventListener('visibilitychange',check)
    window.removeEventListener('online',check)
  })
  check()
}
