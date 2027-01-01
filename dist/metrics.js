// METR Horizon v1.1: date, model, average_score, P50 estimate/CI low/CI high, P80 estimate/CI low/CI high (minutes).
const metr = [
  ["2019-02-14", "GPT-2", 0.101046, 0.053778, 0.009994, 0.141825, 0.0128, 0.001589, 0.068612],
  ["2020-05-28", "Davinci-002", 0.161869, 0.144057, 0.093319, 0.221209, 0.056238, 0.034813, 0.105813],
  ["2022-03-15", "GPT-3.5 Turbo Instruct", 0.214611, 0.599247, 0.255148, 1.115905, 0.25538, 0.141649, 0.492933],
  ["2023-03-14", "GPT-4", 0.293044, 3.987428, 1.93292, 7.995283, 0.889561, 0.342984, 2.523746],
  ["2023-11-06", "GPT-4 1106", 0.28905, 4.044959, 1.866859, 8.443226, 0.783032, 0.276599, 2.358414],
  ["2024-03-04", "Claude 3 Opus", 0.294753, 3.952262, 1.706313, 8.76484, 0.638973, 0.190491, 2.118276],
  ["2024-04-09", "GPT-4 Turbo", 0.271786, 3.732787, 1.980046, 6.736613, 0.927933, 0.428277, 2.196806],
  ["2024-05-13", "GPT-4o", 0.338424, 6.991195, 4.001482, 12.905741, 1.267009, 0.562997, 3.01517],
  ["2024-06-20", "Claude 3.5 Sonnet", 0.401502, 11.395377, 5.489734, 22.384214, 1.671757, 0.57927, 4.573519],
  ["2024-09-12", "o1-preview", 0.451441, 20.326586, 11.716193, 33.379877, 4.420545, 2.012646, 8.912444],
  ["2024-10-22", "Claude 3.5 Sonnet (Oct)", 0.452356, 20.522872, 10.144026, 40.82028, 2.595677, 0.89379, 7.363864],
  ["2024-12-05", "o1", 0.510512, 38.831588, 21.164512, 64.95249, 7.090121, 3.036033, 16.640636],
  ["2025-02-24", "Claude 3.7 Sonnet", 0.558217, 60.388937, 33.006168, 104.226017, 12.09179, 4.575608, 28.889879],
  ["2025-04-16", "o3", 0.636235, 119.732634, 74.615398, 190.943818, 29.981603, 15.127348, 57.823511],
  ["2025-05-22", "Claude Opus 4", 0.615452, 100.366123, 59.994073, 163.454074, 20.429752, 8.483125, 41.937268],
  ["2025-08-05", "Claude Opus 4.1", 0.615713, 100.472004, 59.272391, 159.451918, 23.455761, 10.538456, 47.785951],
  ["2025-08-07", "GPT-5", 0.693697, 203.012577, 112.641357, 405.551565, 38.312431, 19.184874, 70.093125],
  ["2025-11-18", "Gemini 3 Pro", 0.709822, 224.325884, 139.565157, 379.235434, 54.142849, 25.650451, 103.295501],
  ["2025-11-19", "GPT-5.1 Codex Max", 0.708301, 223.714694, 134.31077, 396.206723, 50.632499, 27.30204, 88.365435],
  ["2025-11-24", "Claude Opus 4.5", 0.73007, 292.994594, 161.717714, 623.704698, 49.430584, 20.660485, 104.641318],
  ["2025-12-11", "GPT-5.2", 0.752875, 352.249302, 198.067494, 815.177445, 66.002649, 31.665111, 131.730719],
  ["2026-02-05", "Claude Opus 4.6", 0.788644, 718.80683, 316.685725, 3633.786163, 69.874587, 27.026521, 170.437873],
  ["2026-02-05", "GPT-5.3 Codex", 0.745439, 349.530732, 194.913134, 816.351994, 54.739407, 22.361504, 122.058963],
  ["2026-02-19", "Gemini 3.1 Pro", 0.77035, 384.147435, 233.50073, 694.750898, 89.801503, 52.025934, 158.618017],
  ["2026-03-05", "GPT-5.4", 0.743443, 341.735276, 186.581591, 768.779526, 53.877851, 23.957027, 108.679232],
  ["2026-04-07", "Claude Mythos Preview (early)", 0.85205, 1044.780145, 508.876789, 3304.261235, 185.911829, 97.30292, 398.514614]
]
// Epoch AI notable models: language-domain compute records from 2019, highest on tied dates.
const epoch = [
  ["2019-01-09", "Transformer-XL (257M)", 3.7832771e+20, "Speculative"],
  ["2019-02-14", "GPT-2 (1.5B)", 1.920000000001e+21, "Speculative"],
  ["2019-06-01", "XLNet", 6.19e+21, "Confident"],
  ["2019-07-01", "RoBERTa Large", 8.5067e+21, "Confident"],
  ["2019-09-17", "Megatron-BERT", 2.2e+22, "Confident"],
  ["2019-10-23", "T5-11B", 3.3e+22, "Confident"],
  ["2020-01-28", "Meena", 1.12e+23, "Confident"],
  ["2020-05-28", "GPT-3 175B (davinci)", 3.14e+23, "Confident"],
  ["2021-08-11", "Jurassic-1-Jumbo", 3.7e+23, "Confident"],
  ["2021-09-03", "FLAN 137B", 2.047e+24, "Confident"],
  ["2022-03-15", "GPT-3.5 (davinci-002)", 2.578e+24, "Speculative"],
  ["2022-06-29", "Minerva (540B)", 2.7415e+24, "Confident"],
  ["2023-03-15", "GPT-4 (Mar 2023)", 2.1e+25, "Likely"],
  ["2023-12-06", "Gemini 1.0 Ultra", 5.0000000001e+25, "Speculative"],
  ["2025-02-17", "Grok 3", 2.3e+26, "Likely"],
  ["2025-02-27", "GPT-4.5", 2.5e+26, "Likely"],
  ["2025-07-09", "Grok 4", 3.00001e+26, "Speculative"],
  ["2026-09-03", "GPT-6 Astra", 9.4e+26, "Likely"]
]

const sources = {
  metr: {
    name:'METR Horizon 1.1', url:'https://metr.org/time-horizons/',
    file:'https://metr.org/assets/benchmark_results_1_1.yaml',
    note:'METR’s September 8, 2026 archive covers selected model releases through April 7. METR stopped updating this series. Release dates can precede the actual tests.'
  },
  epoch: {
    name:'Epoch AI', url:'https://epoch.ai/data/ai-models',
    file:'https://epoch.ai/data/notable_ai_models.csv',
    note:'Epoch AI, Data on AI models, December 28, 2026 snapshot. We extracted successive training compute records among notable language models published since 2019. The table shows Epoch’s confidence in each estimate.'
  }
}
const definitions = [
  {key:'score',label:'Avg. task score',title:'Average task score',column:2,unit:'score (0–1)',
    description:'METR’s average benchmark score across its software tasks. A score of 100% represents full credit on the suite. The score depends on the test setup and the specific tasks.'},
  {key:'p50',label:'50% task horizon',title:'50% time horizon',column:3,unit:'minutes'},
  {key:'p80',label:'80% task horizon',title:'80% time horizon',column:6,unit:'minutes'},
  {key:'compute',label:'Training compute',title:'Training compute',column:2,unit:'FLOP',
    description:'Estimated floating-point operations used in a single training run. This measures the resources spent on training. Efficiency, data quality and design also shape model performance.'}
]
for (const d of definitions) {
  d.compute = d.key === 'compute'
  d.source = d.compute ? sources.epoch : sources.metr
  d.horizon = d.column > 2
  if (d.horizon) d.description = 'The task length at which METR predicts an agent will succeed ' + d.key.slice(1) + '% of the time. The clock measures how long a human expert would need. The agent’s own runtime can differ.'
  const rows = d.compute ? epoch : metr
  let record = 0
  d.points = rows.map(row => {
    const [date,model] = row
    const value = row[d.column]
    const high = value > record
    record = Math.max(record,value)
    return {date,model,high,value,time:Date.parse(date),confidence:d.compute?row[3]:null,
      range:d.horizon ? [row[d.column+1],row[d.column+2]] : null}
  })
}

const menuOrder = [definitions[2], definitions[1], definitions[0], definitions[3]]
let current = definitions.find(d=>d.key==='score')
const dateLabel = (pt,short=false) => new Intl.DateTimeFormat('en-US',{month:'short',day:short?undefined:'numeric',year:'numeric',timeZone:'UTC'}).format(pt.time)
const superscript = n => String(n).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')
const timeLabel = v => {
  if (v < 1) return Number((v*60).toPrecision(2))+'s'
  if (v < 60) return Number(v.toFixed(1))+'m'
  const mins = Math.round(v)%60
  return Math.floor(Math.round(v)/60)+'h'+(mins?' '+mins+'m':'')
}
function format(d,v) {
  if (d.horizon) return timeLabel(v)
  if (!d.compute) return (100*v).toFixed(1)+'%'
  const [n,pow] = v.toExponential(2).split('e+')
  return Number(n)+' × 10'+superscript(pow)
}

function external(url,text,api) {
  return `<a class="mx-link" href="${url}" target="_blank" rel="noopener noreferrer">${text} ${api.icon('external-link',13)}</a>`
}
function tipText(d,p) {
  return `${p.model}, ${dateLabel(p)}, ${format(d,p.value)}${d.compute?' FLOP':''}`
}
function scale(d,logs,points,compact) {
  if (!d.horizon && !d.compute) {
    const start = compact ? .2 : 0
    return {ticks:compact?[.2,.4,.6,.8,1]:[0,.2,.4,.6,.8,1],read:v=>Math.round(100*v)+'%',pos:v=>(v-start)/(1-start)}
  }
  if (d.compute) {
    if (!logs) return {ticks:[0,2.5e26,5e26,7.5e26,1e27],read:v=>v? (v/1e26)+'×10²⁶':'0',pos:v=>v/1e27}
    const first = Math.floor(Math.log10(points[0].value))
    const ticks = []
    for (let n=27;n>=first;n-=compact?2:1) ticks.push(10**n)
    return {ticks,read:v=>'10'+superscript(Math.round(Math.log10(v))),pos:v=>(Math.log10(v)-first)/(27-first)}
  }
  if (!logs) {
    const high = d.key==='p80' ? 240 : 1200
    return {ticks:[0,1,2,3,4].map(i=>i*high/4),read:timeLabel,pos:v=>v/high}
  }
  const first = Math.floor(Math.log10(Math.min(...points.map(pt=>pt.value))))
  const last = d.key==='p80'?3:4
  const ticks = [.01,.1,1,10,60,360,1440].filter(v=>v>=10**first && v<=10**last)
  const max = Math.log10(ticks.at(-1))
  return {ticks,read:timeLabel,pos:v=>(Math.log10(v)-first)/(max-first)}
}

// Render from dates rather than spacing model releases evenly. The connected
// line follows only new records. Non-record observations are separate dots.
function plot(el,d,points,logs,compact,api) {
  const chart = el.querySelector('.mx-chart')
  const hint = el.querySelector('.mx-tip')
  const yAxis = scale(d,logs,points,compact)
  const start = Number(points[0].date.slice(0,4))
  const end = points.at(-1).time
  const min = Date.UTC(start,0,1)
  const gradient = compact?'mx-mini-fill':'mx-detail-fill'
  let coords = []
  let active = points.length-1
  chart.tabIndex = 0
  chart.role = 'slider'
  chart.setAttribute('aria-label', d.title+' by release. Use arrow keys to inspect values.')
  chart.setAttribute('aria-valuemin','1')
  chart.setAttribute('aria-valuemax',points.length)
  chart.setAttribute('aria-valuenow',active+1)
  chart.setAttribute('aria-valuetext',tipText(d,points[active]))
  const hide = () => {
    hint.hidden = true
    chart.querySelector('.mx-cursor')?.setAttribute('visibility','hidden')
  }
  const inspect = i => {
    active = i
    const p = points[i]
    const {x,y} = coords[i]
    const cursor = chart.querySelector('.mx-cursor')
    cursor.setAttribute('visibility','visible')
    cursor.setAttribute('transform',`translate(${x},${y})`)
    chart.setAttribute('aria-valuenow',i+1)
    chart.setAttribute('aria-valuetext',tipText(d,p))
    hint.innerHTML = `<strong>${p.model}</strong><span>${dateLabel(p)} · ${format(d,p.value)}${d.compute?' FLOP':''}</span>`
    hint.hidden = false
    const width = hint.offsetWidth
    hint.style.left = Math.max(0,Math.min(x-width/2,chart.clientWidth-width))+'px'
    hint.style.top = (y < hint.offsetHeight+10 ? y+12 : y-hint.offsetHeight-12)+'px'
  }
  const draw = () => {
    const w = chart.clientWidth, h = chart.clientHeight
    if (!w || !h) return
    const left = d.compute&&!logs?64:44, right=w-15, bottom=h-27, top=11
    const x = t => left + (t-min)/(end-min)*(right-left)
    const y = value => bottom - (bottom-top)*yAxis.pos(value)
    coords = points.map(p=>({x:x(p.time),y:y(p.value)}))
    const high = coords.filter((_,i)=>points[i].high)
    const last = high.at(-1)
    const path = high.map((p,i)=>(i?'L':'M')+p.x+','+p.y).join(' ')
    const years = []
    const stride = Math.max(1,Math.ceil((end-min)/31557600000*47/(right-left)))
    for(let yr=Number(points.at(-1).date.slice(0,4));yr>=start;yr-=stride) years.push(yr)
    chart.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <defs><linearGradient id="${gradient}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4ce7ff" stop-opacity=".35"/><stop offset="100%" stop-color="#35cbff" stop-opacity=".015"/>
      </linearGradient></defs>
      ${yAxis.ticks.map(v=>`<path d="M${left},${y(v)}H${right}" stroke="#283346" stroke-dasharray="3 4"/>
        <text x="${left-9}" y="${y(v)+4}" text-anchor="end">${yAxis.read(v)}</text>`).join('')}
      ${years.map(yr=>`<text x="${x(Date.UTC(yr,0,1))}" y="${h-3}" text-anchor="middle">${yr}</text>`).join('')}
      <path d="${path} L${last.x},${bottom} L${high[0].x},${bottom}Z" fill="url(#${gradient})"/>
      <path d="${path}" fill="none" stroke="#68e4ff" stroke-width="${compact?2.2:2.6}" stroke-linejoin="round"/>
      ${coords.map(({x,y},i)=>`<circle cx="${x}" cy="${y}" r="${compact?2.8:4}" stroke-width="1.5" stroke="${points[i].high?'#79ecff':'#b6a1ff'}" fill="#122439"/>`).join('')}
      <circle cx="${last.x}" cy="${last.y}" r="10" fill="#68e4ff" opacity=".16"/>
      <circle cx="${last.x}" cy="${last.y}" r="4.6" fill="#83eeff"/>
      <g class="mx-cursor" visibility="hidden"><circle r="7" fill="#68e4ff" stroke="#fff" stroke-width="1.5"/></g>
    </svg>`
    hide()
  }
  const observer = new ResizeObserver(draw)
  observer.observe(chart)
  draw()
  const choose = ev => {
    const box = chart.getBoundingClientRect()
    const dx = ev.clientX - box.left, dy = ev.clientY - box.top
    const distances = coords.map(p=> (p.x-dx)**2 + ((p.y-dy)*.5)**2)
    if (distances.length) inspect(distances.indexOf(Math.min(...distances)))
  }
  chart.onpointerdown = chart.onpointermove = choose
  chart.onpointerleave = chart.onblur = hide
  chart.onfocus = () => {if (chart.matches(':focus-visible') && coords.length) inspect(active)}
  chart.onkeydown = ev => {
    const targets = {ArrowLeft:active-1,ArrowDown:active-1,ArrowRight:active+1,ArrowUp:active+1,Home:0,End:points.length-1}
    if(ev.key==='Escape') return hide()
    if(!Object.hasOwn(targets,ev.key) || !coords.length) return
    ev.preventDefault()
    inspect(Math.max(0,Math.min(points.length-1,targets[ev.key])))
  }
  return () => observer.disconnect()
}
const chartBox = '<div class="mx-plot"><div class="mx-chart"></div><div class="mx-tip" hidden></div></div>'

// All three sparklines use the same release-date axis. Keep the zero baseline
// and use a linear scale here, including for the two task horizons.
function sparkline(d,records) {
  const start = Date.UTC(2023,0,1)
  const end = records.at(-1)
  const max = d.horizon ? end.value : 1
  const x = p=>(4 + 99*(p.time-start)/(end.time-start)).toFixed(1)
  const y = p=>(35 - 24*p.value/max).toFixed(1)
  const path = records.map((p,i)=>(i?'L':'M')+x(p)+' '+y(p)).join(' ')
  const fill = 'mx-fill-'+d.key
  return `<svg class="mx-spark" viewBox="0 0 112 40" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${fill}" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/>
    </linearGradient></defs>
    <path d="${path} V40 H${x(records[0])} Z" fill="url(#${fill})"/>
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${x(end)}" cy="${y(end)}" r="5" fill="currentColor" opacity=".2"/>
    <circle cx="${x(end)}" cy="${y(end)}" r="2.8" fill="currentColor"/>
  </svg>`
}

export function renderMetricWidget(element,api) {
  const benchmarks = definitions.filter(d=>!d.compute)
  element.innerHTML = `<section class="panel mx-widget" aria-label="METR task benchmarks">
    <a class="mx-overview" href="#metrics">
      <span>AI progress <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 18 6M7 6h11v11"/></svg></span>
      <small>METR · ${dateLabel(benchmarks[0].points.at(-1),true)}</small>
    </a>
    <div class="mx-readings">${benchmarks.map(d=>{
      const records = d.points.filter(p=>p.high && p.date>='2023')
      const best = records.at(-1)
      const title = d.horizon ? d.label : 'Best task score'
      const detail = tipText(d,best)+(d.key==='p50'?' · Low reliability':'')
      return `<button type="button" data-benchmark="${d.key}" aria-haspopup="dialog" title="${detail}">
        <span><small>${title}</small><strong class="mx-big">${format(d,best.value)}</strong></span>
        ${sparkline(d,records)}
      </button>`
    }).join('')}</div>
  </section>`
  element.querySelectorAll('[data-benchmark]').forEach(button=>button.onclick=()=>{
    current=benchmarks.find(d=>d.key===button.dataset.benchmark)
    openBenchmark(api)
  })
}

function openBenchmark(api) {
  const years = [...new Set(metr.map(row=>row[0].slice(0,4)))].filter(y=>+y>=2023)
  const dialog = api.dialog({title:'AI progress',body:`<div class="mx-preview">
    <div class="mx-stat">
      <select class="mx-measure" aria-label="AI progress metric">${menuOrder.map(d=>`<option value="${d.key}" ${d===current?'selected':''}>${d.key==='score'?'Best average task score':d.label}</option>`).join('')}</select>
      <select class="mx-year" aria-label="Best score through year">${years.map(y=>`<option ${y===years.at(-1)?'selected':''}>${y}</option>`).join('')}</select>
    </div>
    <div aria-live="polite"><div class="mx-big"></div><div class="mx-caption"></div></div>
    ${chartBox}
    <p class="mx-summary"></p>
    <footer class="mx-row">
      <span></span>
      <a class="btn primary" href="#metrics">Full chart ${api.icon('chevron-right',15)}</a>
    </footer>
  </div>`})
  const element=dialog.querySelector('.mx-preview')
  const year=element.querySelector('.mx-year')
  let dispose
  function update() {
    dispose?.()
    const d=current
    year.hidden=d.key!=='score'
    const best = d.points.filter(p=>p.high && (d.compute||p.date>='2023') &&
      (year.hidden||p.date.slice(0,4)<=year.value))
    // Keep just the highest new record in each quarter on the small chart.
    const points = [...new Map(best.map(p=>[p.date.slice(0,4)+'-'+Math.ceil(+p.date.slice(5,7)/3),p])).values()]
    const last = points.at(-1)
    element.querySelector('.mx-big').innerHTML = format(d,last.value)+(d.compute?'<small> FLOP</small>':'')
    element.dataset.metric = d.key
    element.querySelector('.mx-caption').textContent = last.model+' · '+dateLabel(last)
    element.querySelector('.mx-summary').innerHTML = `${d.description}
      ${d.key==='p50'?'<strong>METR warns that estimates above 16 hours are unreliable.</strong>':''}`
    element.querySelector('footer span').innerHTML = `${external(d.source.url,d.source.name,api)}
      ${d.compute?'Estimates · log scale':d.horizon?'Quarterly records · log scale':'Quarterly records'}`
    dispose = plot(element,d,points,d.horizon||d.compute,true,api)
  }
  year.onchange=update
  element.querySelector('.mx-measure').onchange = event => {
    current=definitions.find(d=>d.key===event.target.value)
    update()
  }
  dialog.addEventListener('close',()=>dispose?.(),{once:true})
  update()
}

function download(d,rows) {
  const data = [['Date', 'Model', d.title + ' ('+d.unit+')','Interval low','Interval high','Confidence label','New record','Source'],
    ...rows.map(p=>[p.date,p.model,p.value,p.range?.[0],p.range?.[1],p.confidence,p.high,d.source.url])]
  const csv = data.map(row=>row.map(val=>'"'+String(val??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  link.download = '2027-OS-'+d.key+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),15000)
}

export function renderMetrics(root,api) {
  const {icon} = api
  let from = '2019', showAll = true, order = 'date', ascending = false
  let logs = current.key !== 'score'
  let dispose
  root.innerHTML = `<section class="mx-page">
    <div class="page-heading"><div>
      <h1>AI progress</h1>
      <p>Historical measurements of model performance and training scale.</p>
    </div></div>
    <div class="mx-switch" role="group" aria-label="Select metric">
      ${menuOrder.map(d=>{
        const last = d.points.at(-1)
        return `<button class="panel" data-key="${d.key}" aria-pressed="${d===current}">
          <span>${d.title}</span>
          <strong>${format(d,last.value)}${d.compute?'<small> FLOP</small>':''}</strong>
          <span>${dateLabel(last,true)}${d.key==='p50'?' · Low reliability':d.compute?' · Estimate':''}</span>
        </button>`
      }).join('')}
    </div>
    <div class="mx-focus">
      <div class="panel mx-main">
        <header class="mx-row">
          <h2></h2>
          <div class="mx-tools">
            <select aria-label="Time period" data-from><option value="2019">All years</option><option value="2023">Since 2023</option><option value="2025">Since 2025</option></select>
            <select aria-label="Vertical scale" data-log><option value="1">Log scale</option><option value="">Linear scale</option></select>
          </div>
        </header>
        <p class="mx-caption"></p>
        ${chartBox}
        <div class="mx-legend mx-row"></div>
      </div>
      <aside class="panel mx-guide"></aside>
    </div>
    <div class="panel mx-records">
      <header class="mx-row">
        <h2>Model data</h2>
        <button class="btn" data-download>${icon('download',16)} Export CSV</button>
      </header>
      <div class="mx-scroll"></div>
    </div>
  </section>`
  const find = selector=>root.querySelector(selector)
  function subset() {
    return current.points.filter(p=>p.date>=from && (p.high||showAll))
  }
  function sorted() {
    return subset().sort((a,b)=>(ascending?1:-1)*(order==='value'? a.value-b.value : a[order].localeCompare(b[order])))
  }
  function table() {
    const d=current
    const heading = (key,text)=>`<th scope="col" aria-sort="${key===order?(ascending?'ascending':'descending'):'none'}"><button data-sort="${key}">${text}${icon(key===order&&ascending?'chevron-up':'chevron-down',15)}</button></th>`
    find('.mx-scroll').innerHTML = `<table aria-label="${d.title} by model">
      <thead><tr>${heading('date',d.compute?'Publication':'Release')}${heading('model','Model')}${heading('value',d.title)}
      ${d.horizon?'<th scope="col">Confidence interval</th>':d.compute?'<th scope="col">Epoch confidence</th>':'<th scope="col">New record</th>'}</tr></thead>
      <tbody>${sorted().map(p=>`<tr>
        <td>${dateLabel(p)}</td><th scope="row">${p.model}</th>
        <td>${format(d,p.value)}${d.compute?' FLOP':''}${p.value>960&&d.horizon?' *':''}</td>
        <td>${p.range?p.range.map(timeLabel).join(' – '):p.confidence||(p.high?'Yes':'No')}</td>
      </tr>`).join('')}</tbody>
    </table>`
    root.querySelectorAll('[data-sort]').forEach(button=>button.onclick=()=>{
      const key=button.dataset.sort
      ascending=order===key?!ascending:key==='model'
      order=key
      table()
      find('[data-sort="'+key+'"]').focus({preventScroll:true})
    })
  }
  function update() {
    dispose?.()
    const d=current, source=d.source
    const pts=subset()
    const last=pts.at(-1)
    root.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===d.key))
    find('.mx-main h2').textContent=d.title
    find('.mx-main .mx-caption').textContent=last.model+' · '+dateLabel(last)+' · '+format(d,last.value)+(d.compute?' FLOP':'')
    find('[data-log]').hidden=d.key==='score'
    find('[data-log]').value=logs?'1':''
    find('.mx-legend').innerHTML=`
      <span><i></i>New records</span>
      ${d.compute?'':`<label><input type="checkbox" ${showAll?'checked':''}><i></i>Other releases</label>`}
      <span>${pts.length} models</span>`
    if(!d.compute) find('.mx-legend input').onchange=ev=>{
      showAll=ev.target.checked
      update()
      find('.mx-legend input').focus({preventScroll:true})
    }
    find('.mx-guide').innerHTML=`
      <h2>${icon('info',18)} Reading the chart</h2>
      <p>${d.description}</p>
      ${d.key==='p50'?`<p class="mx-warning">* METR warns that estimates above 16 hours are unreliable. The confidence interval for the April estimate runs from ${last.range.map(timeLabel).join(' to ')}.</p>`:''}
      <p>${source.note}</p>
      <p class="mx-footnote">These data cannot establish a date for a technological singularity.</p>
      <div class="mx-citations">
        ${external(source.url,source.name,api)}
        ${external(source.file,'Source data',api)}
        ${external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0',api)}
      </div>`
    dispose=plot(root,d,pts,logs,false,api)
    table()
  }
  root.querySelectorAll('[data-key]').forEach(button=>button.onclick=()=>{
    current=definitions.find(d=>d.key===button.dataset.key)
    logs=current.key!=='score'
    update()
  })
  find('[data-from]').onchange=event=>{from=event.target.value;update()}
  find('[data-log]').onchange=event=>{logs=!!event.target.value;update()}
  find('[data-download]').onclick=()=>download(current,sorted())
  api.onLeave?.(()=>dispose?.())
  update()
}
