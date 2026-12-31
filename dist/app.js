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
const routes={orbit:renderOrbit,plan:renderPlan,explore:renderExplore,remember:renderRemember,reflect:renderReflect}
const labels={orbit:'Orbit',plan:'Plan',explore:'Explore',remember:'Remember',reflect:'Reflect'}
const symbols={orbit:'orbit',plan:'target',explore:'compass',remember:'book-open',reflect:'sparkles'}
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
      <label class="inline-check"><input type="checkbox" name="motion" ${motion?'checked':''}> Animate the orbit</label>
      <div class="modal-section"><h3>Data and backups</h3>
        <p class="note">Your year is saved in this browser on this device. Download a backup to keep it safe or move it to another device. It includes your photos and any sealed letter in readable form.</p>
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
    ['orbit','Orbit','Each dot is a day. Select or drag around the ring to move through 2027. Use the left and right arrow keys for single days. The sun returns to today, or the nearest day in 2027.'],
    ['calendar-days','Calendar','Switch to Calendar for a month view. Days with a journal entry glow gold. Fridays are marked with a star and mission dates with a blue dot.'],
    ['target','Plan','Set your vision, choose quarterly objectives and give missions a target date. They’ll appear on the orbit.'],
    ['compass','Explore','Adjust the days and duration of a routine to compare the time you could spend on it this year.'],
    ['book-open','Remember','Write one chapter each Friday to light up 53 stars. You can also mark a daily entry as a Friday chapter.'],
    ['sparkles','Reflect','Find all your entries in the museum, seal a letter until December 31 and preview your 2027 Wrapped.'],
    ['database','Saved on this device','Your data stays in this browser. Use Settings to export a backup before clearing browser data or switching devices.']
  ]
  dialog({title:'Your year in orbit',body:`<div class="form-stack">${guides.map(([symbol,name,description])=>`<div class="guide-row">${icon(symbol,21)}<div><strong>${name}</strong><p>${description}</p></div></div>`).join('')}</div>`,hideCancel:true,submit:'Got it'})
}
function tool(id,label,symbol){
  return `<button id="${id}" class="icon-btn" aria-label="${label}" title="${label}">${icon(symbol,20)}</button>`
}
$('#nav').innerHTML=Object.keys(routes).map(key=>`<a href="#${key}">${icon(symbols[key],19)} ${labels[key]}</a>`).join('')
$('#tools').innerHTML=`${document.fullscreenEnabled?tool('expand','Full screen','maximize'):''}${tool('settings','Settings','settings')}
  <button class="profile" aria-label="Your profile" title="Your profile"></button>`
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
$('#footer').innerHTML=`<button id="sound" class="text-button" aria-pressed="false"></button>
  <div class="row location">${icon('map-pin',15)} Lake Ohrid</div>
  <button id="guide" class="text-button">${icon('circle-help',17)} Quick guide</button>`
function updateSound(){
  $('#sound').innerHTML=icon(lake.paused?'volume-x':'audio-lines',19)+' Lake ambience'
  $('#sound').setAttribute('aria-pressed',String(!lake.paused))
}
updateSound()
lake.onplay=lake.onpause=updateSound
$('#sound').onclick=async()=>{
  try{if(lake.paused)await lake.play();else lake.pause()}catch{updateSound();toast('Lake ambience is unavailable.')}
}
$('#guide').onclick=guide
function render(){
  const key=location.hash.slice(1)
  const route=key==='wrapped'?'reflect':Object.hasOwn(routes,key)?key:'orbit'
  const changed=document.body.dataset.route!==route
  document.body.dataset.route=route
  document.title=route==='orbit'?'2027 OS · The Year Ahead':labels[route]+' · 2027 OS'
  $('#nav a[aria-current]')?.removeAttribute('aria-current')
  $('#nav a[href="#'+route+'"]').setAttribute('aria-current','page')
  main.className=route==='orbit'?'dashboard':'page'
  main.onkeydown=main.onclick=null
  main.replaceChildren()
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
