import {initAppearance} from './appearance.js'
import {initPortal,renderOverview,renderCollection,renderNews} from './portal.js'
import {renderMetrics} from './metrics.js'
import {renderSingularity} from './singularity.js'
import {renderTokenLab} from './token-lab.js'
import {icon} from './icons.js'
import {renderOrbit} from './orbit.js'
import {renderPlan,openMission} from './plan.js'
import {renderExplore} from './explore.js'
import {renderRemember} from './remember.js'
import {renderReflect} from './reflect.js'
import {editor} from './entry.js'
import * as db from './storage.js'
import {today,yearsDay} from './dates.js'

const $=selector=>document.querySelector(selector)
const main=$('#main'),modal=$('#modal')
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()})
const routes={overview:renderOverview,feed:renderNews,research:renderNews,metrics:renderMetrics,media:renderCollection,directory:renderCollection,singularity:renderSingularity,'token-lab':renderTokenLab,saved:renderCollection,orbit:renderOrbit,plan:renderPlan,explore:renderExplore,remember:renderRemember,reflect:renderReflect}
const labels={overview:'Overview',feed:'News feed',research:'Research',metrics:'AI progress',media:'Media library',directory:'Directory',singularity:'Singularity','token-lab':'Token lab',saved:'Saved',orbit:'Orbit',plan:'Plan',explore:'Explore',remember:'Remember',reflect:'Reflect'}
const symbols={overview:'layout-grid',feed:'newspaper',research:'microscope',metrics:'chart-no-axes-combined',media:'clapperboard',directory:'compass',singularity:'eclipse','token-lab':'brain-circuit',saved:'bookmark',orbit:'calendar-days',plan:'target',explore:'compass',remember:'book-open',reflect:'sparkles'}
const escape=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const initials=name=>name.trim().split(/\s+/).filter((_,i,a)=>i===0||i===a.length-1).map(v=>Array.from(v)[0]).join('').toUpperCase()||'OS'
let toastTimer
function toast(message){
  const toast=$('#toast')
  clearTimeout(toastTimer)
  toast.textContent=message
  toast.classList.add('shown')
  toastTimer=setTimeout(()=>toast.classList.remove('shown'),2800)
}
function closeDialog(){modal.close();modal.replaceChildren()}
function dialog({title,body,submit,onSubmit,hideCancel=false}){
  if(modal.open)closeDialog()
  modal.innerHTML=`<form>
      <div class="modal-head"><h2 id="modal-title">${escape(title)}</h2>
      <button type="button" class="icon-btn" data-dismiss aria-label="Close">${icon('x',22)}</button></div>
      ${body}
      ${submit?`<div class="modal-actions">${hideCancel?'':'<button type="button" class="btn" data-dismiss>Cancel</button>'}
        <button type="submit" class="btn primary">${escape(submit)}</button></div>`:''}
    </form>`
  modal.querySelectorAll('[data-dismiss]').forEach(button=>button.onclick=closeDialog)
  const form=modal.querySelector('form')
  form.onsubmit=event=>{
    event.preventDefault()
    if(onSubmit?.(new FormData(form))!==false&&form.isConnected)closeDialog()
  }
  modal.onpointerdown=event=>{if(event.target===modal)closeDialog()}
  modal.classList.toggle('reader-modal',Boolean(modal.querySelector('.p-reader')))
  modal.showModal()
  modal.scrollTop=0
  return modal
}
function alertSave(error){
  $('#save-error').hidden=false
  $('#save-error').textContent='Changes aren’t saved. '+(error.message?.includes('Export')?error.message:'Export a backup in Settings before leaving this page.')
}
function save(){
  return db.save(api.data).then(()=>{$('#save-error').hidden=true;return true}).catch(error=>{alertSave(error);return false})
}
const api={save,render,dialog,closeDialog,icon,escape,toast,today,selected:yearsDay(today()),
  openEntry:(...args)=>editor(api,...args),openMission:m=>openMission(api,m),
  pickDate(date){this.selected=date;if(location.hash==='#orbit')render();else location.hash='orbit'}
}
try{api.data=await db.load()}catch(err){api.data=db.fresh();alertSave(err)}

function exportBackup(){
  const blob=new Blob([JSON.stringify(api.data)],{type:'application/json'})
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url
  a.download=`2027-OS-backup-${today()}.json`
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function settings(profile=false){
  const {name,motion}=api.data.profile
  dialog({
    title:profile?'Your profile':'Settings',
    body:`<div class="form-stack"><div class="field"><label for="your-name">Display name</label>
      <input id="your-name" name="name" maxlength="200" placeholder="Your name" value="${escape(name)}" ${profile?'autofocus':''}></div>
      <label class="inline-check"><input type="checkbox" name="motion" ${motion?'checked':''}> Enable motion and animated scenes</label>
      <div class="modal-section"><h3>Data and backups</h3>
        <p class="note">Your journal, saved stories and preferences are stored in this browser on this device. Download a backup to keep it safe or move it to another device. It includes your photos and any sealed letter in readable form.</p>
        <div class="row"><button type="button" id="export" class="btn">${icon('download',16)} Export backup</button>
        <button type="button" id="import" class="btn">${icon('upload',16)} Restore</button></div>
        <input hidden type="file" id="file" accept=".json,application/json">
        <div class="error" role="alert"></div>
      </div></div>`,
    submit:'Save changes',onSubmit:form=>{
      api.data.profile={name:form.get('name').trim(),motion:form.has('motion')}
      save()
      updateProfile()
      toast('Settings updated')
    }
  })
  $('#export').onclick=exportBackup
  const picker=$('#file')
  $('#import').onclick=()=>picker.click()
  picker.onchange=async()=>{
    if(!picker.files.length)return
    try{
      const data=db.fromBackup(await picker.files[0].text())
      if(!picker.isConnected||!modal.open)return
      dialog({title:'Restore backup?',body:`<p>This backup contains ${data.entries.length} entries and ${data.missions.length} missions. Restoring it will replace all current data, including your time capsule.</p><br><button type="button" class="btn" id="export">${icon('download')} Back up current year</button>`,submit:'Replace data',
        onSubmit:()=>{
          const previous=api.data
          api.data=data
          save().then(ok=>{
            if(ok){updateProfile();render();toast('Backup restored')}
            else {api.data=previous;render()}
          })
        }
      })
      $('#export').onclick=exportBackup
    }catch(e){
      if(!picker.isConnected)return
      picker.value=''
      $('#modal .error').textContent=e.message
    }
  }
}
function guide(){
  const guides=[
    ['moon','Appearance','Use the sun or moon in the toolbar to switch between Strata and Meridian. This browser remembers your choice.'],
    ['search','Search','Use Ctrl K or ⌘ K to find stories, papers, resources and media.'],
    ['rss','News feed','Choose sources to follow. The feed checks publishers every 15 minutes while the app is open. If a source is down, its most recent saved copy stays available. Top headlines highlight science, robotics and AI labs from the sources you follow.'],
    ['bell','Topic watch','Follow keywords with the bell in the sidebar or toolbar. A dot marks unread matches.'],
    ['bookmark','Saved','Bookmark any item for later. Add a note from the reader to capture it in your journal for the selected date.'],
    ['activity','AI progress','Compare current capability scores, task horizons and training estimates. Inspect earlier METR results in the archive or export any chart as CSV.'],
    ['sliders-horizontal','Your dashboard','Choose Customize overview in the sidebar or toolbar. Use the pencil on Quick links to change your shortcuts.'],

    ['orbit','Orbit','Each dot is a day. Select or drag around the ring to move through 2027. Use the left and right arrow keys for single days. The sun returns to today, or the nearest day in 2027.'],
    ['calendar-days','Calendar','Switch to Calendar for a month view. Days with a journal entry glow gold. Fridays are marked with a star and mission dates with a blue dot.'],
    ['target','Plan','Set your vision, choose quarterly objectives and give missions a target date. They’ll appear on the orbit.'],
    ['compass','Explore','Adjust the days and duration of a routine to compare the time you could spend on it this year.'],
    ['book-open','Remember','Write one chapter each Friday to light up 53 stars. You can also mark a daily entry as a Friday chapter.'],
    ['sparkles','Reflect','Find all your entries in the museum, seal a letter until December 31 and preview your 2027 Wrapped.'],
    ['database','Saved on this device','Your data stays in this browser. Use Settings to export a backup before clearing browser data or switching devices.']
  ]
  dialog({title:'2027 OS guide',body:`<div class="form-stack">${guides.map(([symbol,name,description])=>`<div class="guide-row">${icon(symbol,21)}<div><strong>${name}</strong><p>${description}</p></div></div>`).join('')}</div>`,hideCancel:true,submit:'Got it'})
}
function tool(id,label,symbol){
  return `<button id="${id}" class="icon-btn" aria-label="${label}" title="${label}">${icon(symbol,20)}</button>`
}
const personal=['orbit','plan','explore','remember','reflect']
function navItem(key){
  const label=key==='orbit'?'My 2027':labels[key]
  return `<a href="#${key}" title="${label}" aria-label="${label}">${icon(symbols[key],20)}<span>${label}</span>${key==='saved'?'<small class="nav-saved" hidden></small>':''}</a>`
}
$('#nav').innerHTML=[
  ['',['overview','feed','research','metrics','media']],
  ['Discover',['singularity','token-lab','directory']],
  ['Personal',['orbit','saved']]
].map(([label,keys])=>`<div class="p-group">${label?`<div>${label}</div>`:''}${keys.map(navItem).join('')}</div>`).join('')
$('#year-sections').innerHTML=personal.map(key=>`<a href="#${key}">${icon(symbols[key],16)} ${labels[key]}</a>`).join('')
const brand=$('#rail .brand')
brand.innerHTML='<span class="brand-mark"></span><span>2027 <b>OS</b></span>'
$('#page-key').innerHTML=`<button type="button" id="toggle-rail" class="icon-btn" aria-controls="rail"></button>${brand.outerHTML}<span class="current-title"></span><div class="p-clock"></div>`
$('#tools').innerHTML=`<button class="search-trigger" aria-label="Search 2027 OS" data-action="search">${icon('search',19)}<span>Search 2027 OS</span><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button>
  <a class="icon-btn" href="#saved" title="Saved" aria-label="Saved">${icon('bookmark',20)}</a>
  ${tool('switch-theme','Switch to Meridian dark mode','moon')}
  <button id="open-menu" class="icon-btn" aria-expanded="false" aria-controls="rail" aria-label="Navigation">${icon('menu',22)}</button>`
const rail=$('#rail')
$('#menu-close').innerHTML=icon('x',22)
$('#utilities').innerHTML=`<div id="extra-actions">
  ${tool('alert-topics','Topic watch','bell')}
  <button class="icon-btn" id="personalize" data-action="customize" title="Customize overview" aria-label="Customize overview">${icon('sliders-horizontal',19)}</button>
  ${document.fullscreenEnabled?tool('expand','Full screen','maximize'):''}
  <button class="profile" aria-label="Your profile" title="Your profile"></button></div>
  <button id="sound" aria-pressed="false"></button>
  <div class="rail-bottom"><button id="settings" title="Settings" aria-label="Settings">${icon('settings',19)}<span>Settings</span></button>${tool('guide','Quick guide','circle-help')}</div>`
function showClock(){
  const now=new Date()
  $('.p-clock').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})
  $('.p-clock').title=now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
}
showClock()
setInterval(showClock,15000)
function menu(visible){
  document.body.classList.toggle('nav-visible',visible)
  $('#open-menu').setAttribute('aria-expanded',String(visible))
  $('.p-shell').inert=visible
  if(visible)$('#menu-close').focus()
  else if(!modal.open)$('#open-menu').focus({preventScroll:true})
}
$('#open-menu').onclick=()=>menu(true)
$('#menu-close').onclick=$('#menu-mask').onclick=()=>menu(false)
rail.addEventListener('click',ev=>{
  if(document.body.classList.contains('nav-visible')&&ev.target.closest('a,#utilities button'))menu(false)
},true)
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&document.body.classList.contains('nav-visible'))menu(false)
})
// The drawer, icon rail and full sidebar work the same way in both themes.
const drawer=matchMedia('(max-width: 940px)')
const tablet=matchMedia('(max-width: 1120px)')
const toggleRail=$('#toggle-rail')
let folded=false
try{folded=localStorage.getItem('2027-os-rail')==='compact'}catch{}
function arrangeTools(){
  if(document.body.classList.contains('nav-visible'))menu(false)
  const slim=!drawer.matches && (tablet.matches || folded)
  document.body.classList.toggle('drawer-layout',drawer.matches)
  document.body.classList.toggle('slim-rail',slim)
  toggleRail.innerHTML=icon(slim?'panel-left-open':'panel-left-close',20)
  toggleRail.title=slim?'Expand sidebar':'Collapse sidebar'
  toggleRail.setAttribute('aria-label',toggleRail.title)
  toggleRail.setAttribute('aria-expanded',String(!slim))
  const extras=$('#extra-actions')
  if(slim)$('#tools').insertBefore(extras,$('#switch-theme'))
  else $('#utilities').prepend(extras)
}
toggleRail.onclick=()=>{
  folded=!folded
  try{localStorage.setItem('2027-os-rail',folded?'compact':'full')}catch{}
  arrangeTools()
}
drawer.addEventListener('change',arrangeTools)
tablet.addEventListener('change',arrangeTools)
initAppearance($('#switch-theme'),icon,arrangeTools,toast)
function updateProfile(){
  $('.profile').textContent=initials(api.data.profile.name)
  document.body.classList.toggle('no-motion',!api.data.profile.motion)
}
updateProfile()
$('#settings').onclick=()=>settings()
$('.profile').onclick=()=>settings(true)
if($('#expand')){
  $('#expand').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{toast('Full screen is unavailable in this browser.')}
  }
  document.onfullscreenchange=()=>{
    const full=!!document.fullscreenElement
    $('#expand').innerHTML=icon(full?'minimize':'maximize',20)
    $('#expand').ariaLabel=$('#expand').title=full?'Exit full screen':'Full screen'
  }
}
const lake=new Audio()
lake.preload='none'
lake.src='./ohrid.mp3'
lake.loop=true
lake.volume=.4
function updateSound(){
  const name=lake.paused?'Lake sounds':'Pause sounds'
  $('#sound').title=name
  $('#sound').setAttribute('aria-label',name)
  $('#sound').innerHTML=icon('audio-lines',19)+'<span>'+name+'</span><i></i>'
  $('#sound').setAttribute('aria-pressed',String(!lake.paused))
}
updateSound()
lake.onplay=lake.onpause=updateSound
$('#sound').onclick=async()=>{
  try{if(lake.paused)await lake.play();else lake.pause()}catch{updateSound();toast('Lake ambience is unavailable.')}
}
$('#guide').onclick=guide
const cleanups=[]
api.onLeave=fn=>cleanups.push(fn)
api.labels=labels
api.symbols=symbols
initPortal(api)
function render(){
  cleanups.splice(0).forEach(fn=>fn())
  const key=location.hash.slice(1)
  const route=key==='wrapped'?'reflect':Object.hasOwn(routes,key)?key:'overview'
  const changed=document.body.dataset.route!==route
  document.body.dataset.route=route
  const yearly=personal.includes(route)
  document.body.classList.toggle('personal',yearly)
  document.title=labels[route]+' · 2027 OS'
  $('#page-key .current-title').textContent=yearly?'My 2027':labels[route]
  $('#personalize').hidden=route!=='overview'
  $('#nav a[aria-current]')?.removeAttribute('aria-current')
  $('#nav a[href="#'+(yearly?'orbit':route)+'"]').setAttribute('aria-current','page')
  $('#year-sections').hidden=!yearly
  $('#year-sections a[aria-current]')?.removeAttribute('aria-current')
  if(yearly)$('#year-sections a[href="#'+route+'"]').setAttribute('aria-current','page')
  main.className=route==='orbit'?'dashboard':yearly?'page':route==='singularity'?'immersive':'portal-page'
  main.onkeydown=main.onclick=null
  main.replaceChildren()
  api.updateCount()
  routes[route](main,api)
  if(key==='wrapped'){
    history.replaceState(null,'','#reflect')
    main.querySelector('[data-wrap]').click()
  }
  if(changed)window.scrollTo(0,0)
}
window.onhashchange=()=>{if(modal.open)closeDialog();render()}
let current=today()
setInterval(()=>{
  const next=today()
  if(next===current||modal.open)return
  if(api.selected===yearsDay(current))api.selected=yearsDay(next)
  current=next
  api.updateJournalDate()
  if(['orbit','reflect'].includes(document.body.dataset.route))render()
},15000)
document.addEventListener('keydown',event=>{
  if(modal.open||event.altKey||event.metaKey||event.ctrlKey||event.target.matches('input,textarea,select'))return
  if(document.body.dataset.route==='orbit'&&['ArrowLeft','ArrowRight'].includes(event.key)){
    event.preventDefault()
    api.moveDay?.(event.key==='ArrowLeft'?-1:1)
  }
})
render()
