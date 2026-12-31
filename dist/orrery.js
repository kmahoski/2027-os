import {months,index,iso,format} from './dates.js'
import {icon} from './icons.js'

const angle=i=>2*Math.PI*i/365
const at=(i,r)=>[360+Math.sin(angle(i))*r,360-Math.cos(angle(i))*r].map(n=>Number(n.toFixed(3)))
const point=(i,r)=>at(i,r).join(' ')
const arc=(from,to,r)=>`M${point(from,r)}A${r} ${r} 0 ${to-from>182.5?1:0} 1 ${point(to,r)}`
const stroke=(i,r1,r2)=>`M${point(i,r1)}L${point(i,r2)}`
const dot=(i,r,size,style='')=>{
  const [x,y]=at(i,r)
  return `<circle cx="${x}" cy="${y}" r="${size}" ${style}/>`
}
const sparkle='M0 -7 Q.8 -.8 6 0 Q.8 .8 0 7 Q-.8 .8 -6 0 Q-.8 -.8 0 -7'
function chart(api){
  const today=api.today()
  const journal=new Set(api.data.entries.map(x=>x.date))
  const missions=new Set(api.data.missions.map(x=>x.due))
  let days='',week='',ticks='',divisions='',labels='',extras='',season=''
  for(let i=0;i<365;i++){
    const date=iso(i),start=date.endsWith('-01'),recorded=journal.has(date)
    if(recorded)extras+=dot(i,279,3.25,'class="has-note"')
    else if(i%7===0)week+=dot(i,279,1.96)
    else days+=dot(i,279,1.35)
    if(missions.has(date))extras+=dot(i,293,3.8,'class="has-goal"')
    if(date===today)extras+=`<path d="${sparkle}" fill="#ffd794" transform="translate(${point(i,303)}) scale(1.3)"/>`
    const major=Number(date.slice(-2))%5===0
    ticks+=stroke(i,259,start?274:major?269:263)
    if(start)divisions+=stroke(i-.5,251,308)
  }
  months.forEach(({name,from,to},idx)=>{
    const mid=(from+to-1)/2
    const [x,y]=at(mid,331)
    labels+=`<text x="${x}" y="${y}" data-month="${idx}">${name.slice(0,3).toUpperCase()}</text>`
    divisions+=arc(from+.65,to-1.65,301)
  })
  const seasons=[['snowflake','#a4cef4',-31,59],['flower-2','#88d8bc',59,151],['sun','#ffcf82',151,243],['leaf','#e39e79',243,334]]
  for(const [name,color,start,end] of seasons){
    const i=(start+end-1)/2,[x,y]=at(i,230)
    season+=`<g color="${color}">
      <path stroke="currentColor" opacity=".76" fill="none" stroke-width="1.4" d="${arc(start+.55,i-5.7,230)} ${arc(i+5.7,end-1.55,230)}"/>
      <g transform="translate(${x-12},${y-12})">${icon(name,24)}</g></g>`
  }
  return `<svg class="year-dial" viewBox="0 0 720 720" role="img" aria-label="2027. January through December run clockwise around the sun.">
    <g fill="none" stroke="#c8dafa">
      <circle cx="360" cy="360" r="301" opacity=".12"/>
      <circle cx="360" cy="360" r="259" opacity=".27"/>
      <circle cx="360" cy="360" r="192" opacity=".35"/>
      <circle cx="360" cy="360" r="145" opacity=".25"/>
      <circle cx="360" cy="360" r="102" opacity=".22"/>
      <path d="${divisions}" opacity=".36"/>
      <path d="${ticks}" opacity=".61"/>
    </g>
    <g fill="#b3c5e4" opacity=".85">${days}</g><g fill="#f1f5fc">${week}</g>
    ${extras}${season}
    <g class="dial-labels" text-anchor="middle" dominant-baseline="central">${labels}</g>
    <path class="dial-path" fill="none" stroke="#ffcd79" stroke-width="2.8" stroke-linecap="round"/>
    <g class="dial-selection">
      <path d="M0 -303V-192" stroke="#ffcc80" stroke-width="1.2" opacity=".67" stroke-dasharray="3 5"/>
      <circle cy="-279" r="14" stroke="#ffcf89" stroke-width="1.3" fill="#ffb5502b"/>
      <circle cy="-279" r="7.1" fill="#ffde95" class="day-light"/>
      <circle cy="-279" r="4.3" fill="#fff4cd"/>
    </g>
  </svg>`
}

// A small shaded globe. Sample the clouds on a sphere so they foreshorten at its rim.
let earthArt
function globe(){
  if(earthArt)return earthArt
  const canvas=document.createElement('canvas'),n=160
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n)
  function hash(x,y){const f=Math.sin(x*157.37+y*19.53)*99999.454;return f-Math.floor(f)}
  function noise(x,y){
    const a=Math.floor(x),b=Math.floor(y)
    const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
    return mix(mix(hash(a,b),hash(a+1,b),x-a),mix(hash(a,b+1),hash(a+1,b+1),x-a),y-b)
  }
  const clamp=t=>Math.min(1,Math.max(0,t))
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let x=(i+.5)/n*2-1,y=(j+.5)/n*2-1
    let z=1-x*x-y*y
    if(z<0)continue
    z=Math.sqrt(z)
    const a=Math.atan2(x,z),b=Math.asin(y)
    const rough=noise(a*27,b*30)
    const land=noise(a*2.8+3,b*3)+.4*noise(a*6,b*6)+.27*rough>.96
    const v=b+.16*Math.sin(3*a+4*b)+.06*noise(a*12,b*12)
    const cloud=clamp((.65*noise(a*4,v*10)+.35*rough+.3*noise(a*10,v*23)-.49)*3.1)
    const light=clamp(.23+z*.69+y*.87-x*.22)
    const rim=(1-z)**2
    const ocean=land?[94,159,133]:[21,106,194]
    for(let k=0;k<3;k++){
      const color=(ocean[k]*(1-cloud)+255*cloud)*light+[6,17,35][k]+rim*[82,143,194][k]*(.14+light)
      pixels.data[(j*n+i)*4+k]=color
    }
    pixels.data[(j*n+i)*4+3]=255
  }
  ctx.putImageData(pixels,0,0)
  earthArt=canvas.toDataURL()
  return earthArt
}
export function createOrrery(parent,api,choose){
  parent.innerHTML=`<div class="orrery" role="slider" aria-label="Day in 2027" tabindex="0" aria-valuemin="1" aria-valuemax="365">
    <div class="corona"></div>
    ${chart(api)}
    <div class="solar"><img src="./sun.webp" draggable="false" alt=""></div>
    <div class="mercury track"><i></i></div>
    <div class="venus track"><i></i></div>
    <div class="earth track"><img src="${globe()}" alt=""></div>
    <span class="dial-tip" hidden></span>
  </div>`
  const dial=parent.firstElementChild
  const $=s=>dial.querySelector(s)
  const tip=$('.dial-tip')
  const monthsText=dial.querySelectorAll('[data-month]')
  function select(n){
    const d=iso(n)
    dial.setAttribute('aria-valuenow',n+1)
    dial.setAttribute('aria-valuetext',format(d))
    monthsText.forEach((item,i)=>item.classList.toggle('active',i===Number(d.slice(5,7))-1))
    $('.dial-selection').setAttribute('transform',`translate(360 360) rotate(${n*360/365})`)
    $('.dial-path').setAttribute('d',n===0?'':arc(0,n,301))
    $('.earth').style.transform=`rotate(${n*360/365}deg)`
    $('.mercury').style.transform=`rotate(${n*360/88+246}deg)`
    $('.venus').style.transform=`rotate(${n*360/225+119}deg)`
  }
  function position(event){
    const box=dial.getBoundingClientRect()
    const x=(event.clientX-box.left)*720/box.width-360
    const y=(event.clientY-box.top)*720/box.height-360
    const r=Math.hypot(x,y)
    const day=(Math.round(Math.atan2(x,-y)*365/(2*Math.PI))+365)%365
    return {r,day,x,y}
  }
  let dragging=false
  function move(event){
    const {r,day}=position(event)
    if(dragging&&r>=115){choose(day);tip.hidden=true;return}
    if(event.pointerType==='touch')return
    tip.hidden=r>355||r>64&&r<183
    dial.style.cursor=tip.hidden?'default':'pointer'
    if(tip.hidden)return
    const [x,y]=r<65?[360,288]:at(day,279)
    tip.style.left=(x/7.2)+'%'
    tip.style.top=(y/7.2)+'%'
    tip.textContent=r<=64?(api.today().startsWith('2027-')?'Today':'Return to '+format(api.today()<'2027'?'2027-01-01':'2027-12-31',{month:'short',day:'numeric'})):
      r>=311?months.find(m=>m.to>day).name:format(iso(day),{weekday:'short',month:'short',day:'numeric'})
  }
  dial.onpointerleave=()=>{tip.hidden=true}
  dial.onpointermove=move
  dial.onpointerdown=event=>{
    if(event.button!==0||!event.isPrimary)return
    const {r,day}=position(event)
    tip.hidden=true
    if(r<=64){choose(index(api.today()<'2027'?'2027-01-01':api.today()>'2027-12-31'?'2027-12-31':api.today()));return}
    if(r>355||r<183)return
    if(r>=311){choose(months.find(m=>m.to>day).from);return}
    dragging=true
    dial.setPointerCapture(event.pointerId)
    choose(day)
  }
  dial.onlostpointercapture=dial.onpointercancel=dial.onpointerup=()=>{dragging=false}
  dial.onkeydown=event=>{
    const n=index(api.selected)
    const jump={Home:0,End:364,PageDown:n+7,PageUp:n-7,ArrowUp:n+1,ArrowDown:n-1}
    if(Object.hasOwn(jump,event.key)){choose(jump[event.key]);event.preventDefault()}
  }
  return select
}
