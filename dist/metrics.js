import {currentSeries,archiveSeries,definitions,best,watchProgress} from './metric-series.js'

const fullDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const shortDate = new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',timeZone:'UTC'})
const dateLabel = (pt,short=false) => (short?shortDate:fullDate).format(pt.time)
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const superscript = n => String(n).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')
const timeLabel = v => {
  if (v < 1) return Number((v*60).toPrecision(2))+'s'
  if (v < 60) return Number(v.toFixed(1))+'m'
  const mins = Math.round(v)%60
  return Math.floor(Math.round(v)/60)+'h'+(mins?' '+mins+'m':'')
}
function format(d,v) {
  if (d.index) return v.toFixed(2)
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
function steps(low,high,step) {
  return Array.from({length:Math.floor((high-low)/step)+1},(_,i)=>low+i*step)
}

// Derive both axes from the selection. In particular, records can exceed
// a day of human work, and non-record compute estimates span many decades.
export function scale(d,logs,points,compact) {
  const values = points.map(p=>p.value)
  const min = Math.min(...values), max = Math.max(...values)
  if (d.index) {
    const step = Math.max(5,Math.ceil((max-min)/(compact?20:30))*5)
    const low = Math.floor(min/step)*step
    const high = Math.max(low+step,Math.ceil(max/step)*step)
    return {ticks:steps(low,high,step),read:String,pos:v=>(v-low)/(high-low)}
  }
  if (!d.horizon && !d.compute) {
    return {ticks:[0,.2,.4,.6,.8,1],read:v=>Math.round(100*v)+'%',pos:v=>v}
  }
  if(!logs) {
    const unit = d.compute?10**Math.floor(Math.log10(max)):max>=120?60:1
    const high = Math.ceil(max/unit)*unit
    const ticks = [0,1,2,3,4].map(i=>i*high/4)
    return {ticks,read:d.compute?v=>v?format(d,v):'0':timeLabel,pos:v=>v/high}
  }
  if(d.compute) {
    const first = Math.floor(Math.log10(min)), last = Math.max(first+1,Math.ceil(Math.log10(max)))
    const stride = Math.ceil((last-first)/(compact?4:7))
    const ticks = steps(0,last-first,stride).map(n=>10**(last-n))
    return {ticks,read:v=>'10'+superscript(Math.round(Math.log10(v))),pos:v=>(Math.log10(v)-first)/(last-first)}
  }
  const marks = [.001,.01,.1,1,10,60,360,1440,5760,23040,92160]
  const low = marks.findLast(v=>v<=min)??min
  const high = marks.find(v=>v>=max && v>low)??Math.max(max,low*2)
  const ticks = marks.filter(v=>v>=low && v<=high)
  return {ticks,read:timeLabel,pos:v=>Math.log(v/low)/Math.log(high/low)}
}

function timeTicks(start,end,width) {
  const last = new Date(end)
  const months = start===last.getUTCFullYear()
  const n = months?last.getUTCMonth():last.getUTCFullYear()-start
  const stride = Math.max(1,Math.ceil(n*48/width))
  const labels = []
  for(let i=n;i>=0;i-=stride) {
    labels.push(months?[Date.UTC(start,i,1),'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]]:[Date.UTC(start+i,0,1),start+i])
  }
  return labels
}

// Render from dates rather than spacing model releases evenly. The connected
// line follows only new records. Non-record observations are separate dots.
function plot(el,d,points,logs,compact) {
  const chart = el.querySelector('.mx-chart')
  const hint = el.querySelector('.mx-tip')
  const yAxis = scale(d,logs,points,compact)
  const start = Number(points[0].date.slice(0,4))
  const min = Date.UTC(start,0,1)
  const end = Math.max(min+86400000,points.at(-1).time)
  const gradient = compact?'mx-mini-fill':'mx-detail-fill'
  let coords = []
  let active = points.findLastIndex(p=>p.high)
  chart.tabIndex = 0
  chart.role = 'slider'
  chart.setAttribute('aria-label', d.title+(d.compute?' by publication':' by release')+'. Use arrow keys to inspect values.')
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
    hint.innerHTML = `<strong>${esc(p.model)}</strong><span>${dateLabel(p)} · ${format(d,p.value)}${d.compute?' FLOP':''}</span>`
    hint.hidden = false
    const width = hint.offsetWidth
    hint.style.left = Math.max(0,Math.min(x-width/2,chart.clientWidth-width))+'px'
    hint.style.top = (y < hint.offsetHeight+10 ? y+12 : y-hint.offsetHeight-12)+'px'
  }
  const draw = () => {
    const w = chart.clientWidth, h = chart.clientHeight
    if (!w || !h) return
    const left = d.compute&&!logs?80:44, right=w-15, bottom=h-27, top=11
    const x = t => left + (t-min)/(end-min)*(right-left)
    const y = value => bottom - (bottom-top)*yAxis.pos(value)
    coords = points.map(p=>({x:x(p.time),y:y(p.value)}))
    const high = coords.filter((_,i)=>points[i].high)
    const last = high.at(-1)
    const path = high.map((p,i)=>(i?'L':'M')+p.x+','+p.y).join(' ')
    const labels = timeTicks(start,end,right-left)
    chart.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <defs><linearGradient id="${gradient}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4ce7ff" stop-opacity=".35"/><stop offset="100%" stop-color="#35cbff" stop-opacity=".015"/>
      </linearGradient></defs>
      ${yAxis.ticks.map(v=>`<path d="M${left},${y(v)}H${right}" stroke="#283346" stroke-dasharray="3 4"/>
        <text x="${left-9}" y="${y(v)+4}" text-anchor="end">${yAxis.read(v)}</text>`).join('')}
      ${labels.map(([time,label])=>`<text x="${x(time)}" y="${h-3}" text-anchor="middle">${label}</text>`).join('')}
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

function sparkline(d,records) {
  const start = records[0].time
  const end = records.at(-1)
  const base = d.index?records[0].value:0
  const span = end.value-base || 1
  const x = p=>(4 + 99*(p.time-start)/Math.max(1,end.time-start)).toFixed(1)
  const y = p=>(35 - 24*(p.value-base)/span).toFixed(1)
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

// A direct visit always opens the active index. Carry a dialog selection
// across the route change only when the visitor follows its Full chart link.
let requestedMetric
function warning(d,record) {
  if(!d.horizon) return ''
  if(!d.archived) return 'The 95% confidence interval for this record spans '+record.range.map(timeLabel).join(' to ')+'.'
  return record.value>960?'METR warns that Horizon 1.1 estimates above 16 hours are unreliable.':''
}

export function renderMetricWidget(element,api) {
  const benchmarks = currentSeries.filter(d=>!d.compute)
  const title = d=>d.source.name+' · '+tipText(d,best(d))
  const reading = d=>{
    const record = best(d)
    return `<span><small>${d.label}</small><strong class="mx-big">${format(d,record.value)}</strong>
      <time datetime="${record.date}">${dateLabel(record,true)}<span> · ${d.horizon?'METR':'Epoch AI'}</span></time></span>
      ${sparkline(d,d.points.filter(p=>p.high))}`
  }
  element.innerHTML = `<section class="panel mx-widget" aria-label="AI progress records">
    <a class="mx-overview" href="#metrics">
      <span>AI progress <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 18 6M7 6h11v11"/></svg></span>
      <small>Record highs</small>
    </a>
    <div class="mx-readings">${benchmarks.map(d=>`<button type="button" data-benchmark="${d.key}" aria-haspopup="dialog" title="${esc(title(d))}">${reading(d)}</button>`).join('')}</div>
  </section>`
  let refreshDialog
  element.querySelectorAll('[data-benchmark]').forEach(button=>button.onclick=()=>{
    const metric=benchmarks.find(d=>d.key===button.dataset.benchmark)
    refreshDialog=openBenchmark(api,metric)
  })
  watchProgress(api,changed=>{
    for(const d of changed.filter(d=>benchmarks.includes(d))) {
      const button=element.querySelector(`[data-benchmark="${d.key}"]`)
      button.title=title(d)
      button.innerHTML=reading(d)
    }
    refreshDialog?.(changed)
  })
}

function openBenchmark(api,current) {
  const options = group=>group.map(d=>`<option value="${d.key}" ${d===current?'selected':''}>${d.archived?'Archive · ':''}${d.label}</option>`).join('')
  const dialog = api.dialog({title:'AI progress',body:`<div class="mx-preview">
    <div class="mx-stat">
      <select class="mx-measure" aria-label="AI progress metric">
        <optgroup label="Current">${options(currentSeries)}</optgroup>
        <optgroup label="METR 1.1 archive">${options(archiveSeries)}</optgroup>
      </select>
      <select class="mx-year" aria-label="Record through year"></select>
    </div>
    <div aria-live="polite"><div class="mx-big"></div><div class="mx-caption"></div></div>
    ${chartBox}
    <p class="mx-preview-date"></p>
    <p class="mx-summary"></p>
    <footer class="mx-row">
      <span></span>
      <a class="btn primary" href="#metrics">Full chart ${api.icon('chevron-right',15)}</a>
    </footer>
  </div>`})
  const element=dialog.querySelector('.mx-preview')
  const year=element.querySelector('.mx-year')
  let dispose
  function update(reset=false) {
    dispose?.()
    const d=current
    const years=[...new Set(d.points.map(p=>p.date.slice(0,4)))].filter(y=>y>='2023')
    const latest=reset || !years.includes(year.value) || year.value===year.options[year.options.length-1]?.value
    const selected=latest?years.at(-1):year.value
    year.hidden=!(d.index || d.key==='score') || years.length<2
    year.innerHTML=years.map(y=>`<option value="${y}" ${y===selected?'selected':''}>Through ${y}</option>`).join('')
    const points=d.points.filter(p=>p.high && (year.hidden || p.date.slice(0,4)<=selected))
    const last=points.at(-1)
    element.querySelector('.mx-big').innerHTML = format(d,last.value)+(d.compute?'<small> FLOP</small>':'')
    element.dataset.metric = d.key
    element.querySelector('.mx-caption').textContent = 'Record · '+last.model+' · '+dateLabel(last)
    element.querySelector('.mx-preview-date').textContent=year.hidden || selected===years.at(-1)?coverage(d):'Records through '+selected
    const caution=warning(d,last)
    element.querySelector('.mx-summary').innerHTML = `${d.description}
      ${caution?`<strong>${caution}</strong>`:''}`
    element.querySelector('footer span').innerHTML = `${external(d.source.url,d.source.name,api)}
      ${d.archived?'Archived records':'Record highs'}${d.horizon||d.compute?' · Log scale':''}`
    dispose = plot(element,d,points,d.horizon||d.compute,true)
  }
  year.onchange=()=>update()
  element.querySelector('.mx-measure').onchange = event => {
    current=definitions.find(d=>d.key===event.target.value)
    update(true)
  }
  element.querySelector('a[href="#metrics"]').onclick=event=>{
    if(!event.ctrlKey && !event.metaKey && !event.shiftKey) requestedMetric=current
  }
  dialog.addEventListener('close',()=>dispose?.(),{once:true})
  update(true)
  return changed=>{if(element.isConnected && changed.includes(current)) update()}
}

function intervalLabel(d) {
  return d.index?'90% credible interval':'95% confidence interval'
}
function download(d,rows) {
  const cols=[d.compute?'Publication':'Release','Model',d.title+' ('+d.unit+')','New record','Source','Source data']
  if(d.index || d.horizon) cols.push(intervalLabel(d)+' low',intervalLabel(d)+' high')
  if(d.index) cols.push('Model accessibility')
  if(d.compute) cols.push('Epoch confidence')
  const data = [cols,...rows.map(p=>{
    const values=[p.date,p.model,p.value,p.high,d.source.url,d.source.file]
    if(d.index || d.horizon) values.push(p.range?.[0],p.range?.[1])
    if(d.index) values.push(p.access)
    if(d.compute) values.push(p.confidence)
    return values
  })]
  const cell = value=>{
    const str=String(value??'')
    const prefix=typeof value==='string' && /^\s*[=+@-]/.test(str)?"'":''
    return '"'+prefix+str.replaceAll('"','""')+'"'
  }
  const csv = data.map(row=>row.map(cell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  link.download = '2027-OS-'+d.key+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),15000)
}

function coverage(d) {
  const date = dateLabel(d.points.at(-1))
  const label = d.compute?'Publications':'Model releases'
  const status = d.checked?(d.online?'Checked ':'Snapshot from ')+fullDate.format(Date.parse(d.checked))
    :d.archived?'Horizon 1.1 archive':'TH2 study · Nov 20, 2026'
  return `${label} through ${date} · ${status}`
}

export function renderMetrics(root,api) {
  const {icon} = api
  let current = requestedMetric ?? currentSeries[0]
  requestedMetric = null
  let from = '', showAll = true, order = 'date', ascending = false
  let logs, dispose
  root.innerHTML = `<section class="mx-page">
    <div class="page-heading">
      <div><h1>AI progress</h1><p>Record highs from Epoch AI and METR.</p></div>
      <div class="tab-switch" role="group" aria-label="Dataset">
        <button data-series="current">Current</button>
        <button data-series="archive">METR 1.1 archive</button>
      </div>
    </div>
    <div class="mx-switch" role="group" aria-label="Select metric"></div>
    <div class="mx-focus">
      <div class="panel mx-main">
        <header class="mx-row">
          <h2></h2>
          <div class="mx-tools">
            <select aria-label="Time period" data-from></select>
            <select aria-label="Vertical scale" data-log><option value="1">Log scale</option><option value="">Linear scale</option></select>
          </div>
        </header>
        <p class="mx-caption"></p>
        <p class="mx-coverage"></p>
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
    const extra = d.horizon||d.index?intervalLabel(d):d.compute?'Epoch confidence':'New record'
    function detail(p) {
      if(p.range) return p.range.map(v=>format(d,v)).join(' – ')
      if(d.index) return ['Claude 3.5 Sonnet','GPT-5'].includes(p.model)?'Fixed reference':'Not reported'
      if(d.compute) return esc(p.confidence||'—')
      return p.high?'Yes':'No'
    }
    find('.mx-scroll').innerHTML = `<table aria-label="${d.title} by model">
      <thead><tr>${heading('date',d.compute?'Publication':'Release')}${heading('model','Model')}${heading('value',d.index?'ECI points':d.title)}
      <th scope="col">${extra}</th>${d.index?'<th scope="col">Access</th>':''}</tr></thead>
      <tbody>${sorted().map(p=>`<tr>
        <td>${dateLabel(p)}</td><th scope="row">${esc(p.model)}</th>
        <td>${format(d,p.value)}${d.compute?' FLOP':''}${p.value>960&&d.horizon&&d.archived?' *':''}</td>
        <td>${detail(p)}</td>${d.index?`<td>${esc(p.access||'—')}</td>`:''}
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
    const record=best(d)
    const pts=subset()
    root.querySelectorAll('.mx-switch [data-key]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===d.key))
    find('.mx-main h2').textContent=d.index?'Epoch Capabilities Index':d.title
    find('.mx-main .mx-caption').textContent='Record · '+tipText(d,record)
    find('.mx-coverage').textContent=coverage(d)
    find('[data-log]').hidden=!d.horizon && !d.compute
    find('[data-log]').value=logs?'1':''
    find('.mx-legend').innerHTML=`
      <span><i></i>New records</span>
      <label><input type="checkbox" ${showAll?'checked':''}><i></i>Other models</label>
      <span>${pts.length} ${pts.length===1?'model':'models'}</span>`
    find('.mx-legend input').onchange=ev=>{
      showAll=ev.target.checked
      update()
      find('.mx-legend input').focus({preventScroll:true})
    }
    const caution=warning(d,record)
    find('.mx-guide').innerHTML=`
      <h2>${icon('info',18)} Reading the chart</h2>
      <p>${d.description}</p>
      ${caution?`<p class="mx-warning">${d.archived?'* ':''}${caution}</p>`:''}
      <p>${source.note}</p>
      ${d.checked?`<p class="mx-footnote">${d.online?'This chart checks Epoch AI daily when open.':'Showing saved data. The app checks Epoch AI when connected.'}</p>`:''}
      <div class="mx-citations">
        ${external(source.url,source.name,api)}
        ${external(source.file,source.figure?'Figure '+source.figure+' data':'Source data',api)}
        ${source.figure?'<span>CC BY</span>':external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0',api)}
      </div>`
    dispose=plot(root,d,pts,logs,false)
    table()
  }
  function periods() {
    const select=find('[data-from]')
    // Only offer filters containing a record, including the newest year.
    const first=current.points[0].date.slice(0,4)
    const years=[...new Set(current.points.filter(p=>p.high).map(p=>p.date.slice(0,4)))].filter(y=>y>first)
    if(!years.includes(from)) from=''
    select.hidden=!years.length
    select.innerHTML='<option value="">All years</option>'+years.map(y=>`<option value="${y}">Since ${y}</option>`).join('')
    select.value=from
  }
  function select(d) {
    current=d
    logs=!!(d.horizon||d.compute)
    from=''
    periods()
    update()
    find('.mx-scroll').scrollTop=0
  }
  function card(d) {
    const record=best(d)
    return `<span>${d.label}</span>
      <strong>${format(d,record.value)}${d.compute?'<small> FLOP</small>':''}</strong>
      <span>${dateLabel(record,true)} · ${d.archived?'Archive':d.horizon?'METR TH2':'Epoch AI'}</span>`
  }
  function group(d) {
    const archived=!!d.archived
    const series=archived?archiveSeries:currentSeries
    find('.page-heading p').textContent=archived?'Historical records from METR’s retired Horizon 1.1 study.':'Record highs from Epoch AI and METR.'
    find('[data-series="archive"]').setAttribute('aria-pressed',archived)
    find('[data-series="current"]').setAttribute('aria-pressed',!archived)
    find('.mx-switch').innerHTML=series.map(item=>`<button class="panel" data-key="${item.key}">${card(item)}</button>`).join('')
    root.querySelectorAll('.mx-switch [data-key]').forEach(button=>button.onclick=()=>{
      select(series.find(item=>item.key===button.dataset.key))
    })
    select(d)
  }
  find('[data-series="current"]').onclick=()=>group(currentSeries[0])
  find('[data-series="archive"]').onclick=()=>group(archiveSeries[0])
  find('[data-from]').onchange=event=>{from=event.target.value;update()}
  find('[data-log]').onchange=event=>{logs=!!event.target.value;update()}
  find('[data-download]').onclick=()=>download(current,sorted())
  api.onLeave?.(()=>dispose?.())
  group(current)
  watchProgress(api,changed=>{
    if(current.archived) return
    for(const d of changed) find(`.mx-switch [data-key="${d.key}"]`).innerHTML=card(d)
    if(changed.includes(current)) {
      periods()
      update()
    }
  })
}
