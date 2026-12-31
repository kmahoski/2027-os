import {createOrrery} from './orrery.js'
import {today,yearsDay,index,iso,months,period,format} from './dates.js'
import {icon} from './icons.js'
let view='orbit'
const dateTitle=d=>format(d,{month:'long',day:'numeric'})
const star=`<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0 Q13.3 10.7 24 12Q13.3 13.3 12 24Q10.7 13.3 0 12Q10.7 10.7 12 0"/></svg>`
const chevron=(side,what,disabled)=>`<button type="button" class="icon-btn" data-${side} ${disabled?'disabled':''} title="${what}" aria-label="${what}">${icon('chevron-'+side,19)}</button>`

function calendar(holder,api,choose){
  const entries=new Set(api.data.entries.map(t=>t.date))
  const tasks=new Set(api.data.missions.map(t=>t.due))
  const html=`<div class="month-card panel"><div class="row month-head">
    ${chevron('left','Previous month',false)}
    <select aria-label="Selected month">${months.map(({name},i)=>`<option value="${i}">${name} 2027</option>`).join('')}</select>
    ${chevron('right','Next month',false)}
  </div><div class="days-grid"></div>
  <div class="month-legend"><span><i></i>Entry</span><span><i></i>Mission</span><span>${star} Friday</span></div></div>`
  holder.innerHTML=html
  const $=s=>holder.querySelector(s)
  const select=$('select')
  select.onchange=()=>choose(months[Number(select.value)].from)
  const grid=$('.days-grid')
  function change(n){
    const m=Number(api.selected.slice(5,7))-1
    const {name,from,to}=months[m]
    select.value=m
    $('[data-left]').disabled=m===0
    $('[data-right]').disabled=m===11
    $('[data-left]').onclick=()=>choose(months[m-1].from)
    $('[data-right]').onclick=()=>choose(months[m+1].from)
    const before=(from+4)%7
    let days=''
    for(let i=0;i<42;i++){
      const day=from-before+i
      if(day<from||day>=to){days+='<span></span>';continue}
      const date=iso(day)
      days+=`<button class="month-date" data-day="${day}" aria-label="${format(date)}" aria-pressed="${n===day}" ${date===today()?'aria-current="date"':''}>
        ${day-from+1}${day%7===0?star:''}
        <span>${entries.has(date)?'<i></i>':''}${tasks.has(date)?'<i class="task-dot"></i>':''}</span>
      </button>`
    }
    const restore=grid.contains(document.activeElement)
    grid.innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span>${d}</span>`).join('')+days
    if(restore)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    grid.onclick=event=>{const b=event.target.closest('[data-day]');if(b)choose(Number(b.dataset.day))}
  }
  return change
}

export function renderOrbit(root,api){
  const {data,escape:e}=api
  const finished=Math.min(365,Math.max(0,index(today())))
  const daysLeft=365-finished
  const percent=finished/365*100
  const yearEnd=today()>='2027-12-31'
  root.innerHTML=`<section class="universe" aria-label="Year calendar">
    <div class="visual"></div>
    <div class="tab-switch" role="group" aria-label="Calendar view">
      <button data-tab="orbit" aria-pressed="${view==='orbit'}">${icon('orbit',17)} Orbit</button>
      <button data-tab="calendar" aria-pressed="${view==='calendar'}">${icon('calendar-days',17)} Calendar</button>
    </div>
  </section>
  <section class="year-summary" aria-label="Year overview">
    <div class="title-zone">
      <div class="eyebrow">${star} ${yearEnd?'The year in review':finished?'The year in orbit':'The year ahead'}</div>
      <h1>2027</h1>
      <div class="progress-caption"><span><strong>${+percent.toFixed(1)}%</strong> complete</span><span>${daysLeft} day${daysLeft===1?'':'s'} left</span></div>
      <div class="year-meter" role="progressbar" aria-label="Days elapsed" aria-valuenow="${finished}" aria-valuemin="0" aria-valuemax="365">
        <span style="width:${percent}%"></span>
      </div>
    </div>
    <div class="day-card panel"></div>
    <div class="quick-stats">
      <a href="#plan">${icon('target',18)}<strong>${data.missions.length}</strong> ${data.missions.length===1?'Mission':'Missions'}</a>
      <a href="#remember">${icon('sparkles',18)}<strong>${data.entries.filter(x=>x.friday).length}/53</strong> Fridays</a>
      <a href="#reflect">${icon('book-open',18)}<strong>${data.entries.length}</strong> ${data.entries.length===1?'Entry':'Entries'}</a>
    </div>
    ${yearEnd?`<a class="btn primary" href="#wrapped">${icon('sparkles')} Open 2027 Wrapped</a>`:''}
  </section>`
  const holder=root.querySelector('.visual')
  const card=root.querySelector('.day-card')
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
    if(view===b.dataset.tab)return
    view=b.dataset.tab
    api.render()
    const active=root.querySelector('[aria-pressed=true][data-tab]')
    if(b.matches(':focus-visible'))active.focus({preventScroll:true})
  })
  const paint=view==='orbit'?createOrrery(holder,api,choose):calendar(holder,api,choose)
  function choose(n,force=false){
    n=Math.min(364,Math.max(0,n))
    if(!force&&iso(n)===api.selected)return
    api.selected=iso(n)
    paint(n)
    const date=api.selected
    const {season,symbol,quarter,week}=period(date)
    const entries=data.entries.filter(t=>t.date===date)
    const missions=data.missions.filter(m=>m.due===date)
    const focus=card.querySelector(':focus-visible')
    const isHome=date===yearsDay(today())
    card.innerHTML=`<div class="day-head row">
      <div class="eyebrow" aria-live="polite">Day ${String(n+1).padStart(3,'0')}</div>
      <div class="row day-tools">
        ${!isHome?`<button class="text-button" data-now>${today().startsWith('2027')?'Today':dateTitle(yearsDay(today()))}</button>`:''}
        ${chevron('left','Previous day',n===0)}${chevron('right','Next day',n===364)}
      </div>
    </div>
    <div aria-live="polite"><h2>${format(date)}</h2>
    <div class="day-meta row">${icon(symbol,17)} ${season} <i></i> Q${quarter} <i></i> Week ${week}</div></div>
    ${entries.length||missions.length?`<div class="day-items">
      ${missions.map((m,i)=>`<button data-mission="${i}">${icon(m.done?'circle-check':'target',17)}<span>${e(m.title)}</span>${icon('pencil',14)}</button>`).join('')}
      ${entries.map((entry,i)=>`<button data-entry="${i}">${icon(entry.friday?'sparkles':'book-open',17)}<span>${e(entry.title)}</span>${icon('pencil',14)}</button>`).join('')}
    </div>`:''}
    <button class="btn primary add-entry">${icon('plus',20)} Add entry</button>`
    card.querySelector('[data-left]').onclick=()=>choose(n-1)
    card.querySelector('[data-right]').onclick=()=>choose(n+1)
    if(!isHome)card.querySelector('[data-now]').onclick=()=>choose(index(yearsDay(today())))
    card.querySelector('.add-entry').onclick=()=>api.openEntry(date)
    card.querySelectorAll('[data-entry]').forEach(b=>b.onclick=()=>api.openEntry(date,entries[Number(b.dataset.entry)]))
    card.querySelectorAll('[data-mission]').forEach(b=>b.onclick=()=>api.openMission(missions[Number(b.dataset.mission)]))
    if(focus?.hasAttribute('data-left'))card.querySelector('[data-left]').focus({preventScroll:true})
    if(focus?.hasAttribute('data-right'))card.querySelector('[data-right]').focus({preventScroll:true})
  }
  api.moveDay=offset=>choose(index(api.selected)+offset)
  choose(index(api.selected),true)
}
