import snapshot from './feed-snapshot.json' with {type:'json'}
import {isSafeUrl} from './portal-data.js'

const key='2027-os-feed:'
const seed=snapshot.sources.map(s=>({...s,status:'snapshot'}))
const listeners=new Set()
const ttl=900000
function accept(feed,source){
  if(feed.id!==source.id||!Array.isArray(feed.items)||!Number.isFinite(Date.parse(feed.fetchedAt)))return false
  return feed.items.length>0&&feed.items.every(t=>typeof t.title==='string'&&isSafeUrl(t.url)&&new URL(t.url).hostname===new URL(source.site).hostname)
}
export const sources=seed.map(s=>{
  try{
    const parsed=JSON.parse(localStorage.getItem(key+s.id))
    if(parsed&&accept(parsed,s)&&Date.parse(s.fetchedAt)<=Date.parse(parsed.fetchedAt))
      return {...s,fetchedAt:parsed.fetchedAt,items:parsed.items,status:'cached'}
  }catch{}
  return s
})
const notify=()=>listeners.forEach(f=>f())
export function watchFeeds(callback){
  listeners.add(callback)
  return ()=>listeners.delete(callback)
}
let active
export function refreshFeeds(muted,force=false){
  if(active)return active
  const queue=sources.filter(s=>!muted.includes(s.id)&&(force||s.status==='snapshot'||s.status==='failed'||Date.now()-Date.parse(s.fetchedAt)>ttl-30000))
  if(queue.length===0)return Promise.resolve()
  const next=async()=>{
    while(queue.length){
      const s=queue.shift()
      try{
        const res=await fetch('/api/feed?source='+encodeURIComponent(s.id),{cache:force?'no-store':'default',signal:AbortSignal.timeout(12000)})
        if(!res.ok)throw Error('Unavailable')
        const data=await res.json()
        if(!accept(data,s))throw Error('Invalid feed')
        s.status='live'
        s.items=data.items
        s.fetchedAt=data.fetchedAt
        try{localStorage.setItem(key+s.id,JSON.stringify(data))}catch{}
      }catch{s.status='failed'}
    }
  }
  active=Promise.all(Array.from({length:4},next)).finally(()=>{active=null;notify()})
  notify()
  return active
}
export function feedStatus(muted){
  const all=sources.filter(s=>!muted.includes(s.id))
  if(active)return 'Checking feeds…'
  const live=all.filter(s=>['cached','live'].includes(s.status)&&Date.now()-Date.parse(s.fetchedAt)<ttl+300000)
  if(!live.length)return 'Saved snapshot'
  if(live.length!==all.length)return live.length+'/'+all.length+' current'
  return 'Updated '+ago(live.map(s=>s.fetchedAt).sort().at(-1))
}
export function ago(value){
  if(!value)return ''
  const elapsed=Date.now()-Date.parse(value)
  if(!Number.isFinite(elapsed))return ''
  if(elapsed<0||elapsed>=604800000)return new Date(value).toLocaleDateString('en-US',{month:'short',day:'numeric',...(new Date(value).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})})
  if(elapsed<60000)return 'just now'
  if(elapsed<3600000)return Math.floor(elapsed/60000)+'m ago'
  if(elapsed<86400000)return Math.floor(elapsed/3600000)+'h ago'
  return Math.floor(elapsed/86400000)+'d ago'
}
function artwork(item,source,i){
  const title=item.title.toLowerCase()
  const patterns=[/robot|humanoid/,/chip|comput|semiconductor|gpu|quantum/,/model|intelligence|neur(on|al)|learn/,/power|energy|data cent|data cent|infrastructure/,/magnet|medical|biolog|science|health|climate|protein|molecul/,/driving|vehicle|taxi/,/human|assist|work|jobs/,/city|cities|world|future|societ/]
  const index=patterns.findIndex(pattern=>pattern.test(title))
  return index===-1?(i+sources.indexOf(source)*2)%9:index
}
export function getStories(muted=[]){
  const known=new Set()
  return sources.filter(s=>!muted.includes(s.id)).flatMap(s=>s.items.map((t,i)=>({
    ...t,type:s.id==='arxiv-ai'?'Paper':'Article',source:s.name,sourceId:s.id,category:s.category,
    art:artwork(t,s,i),backed:!['live','cached'].includes(s.status),fetched:s.fetchedAt
  }))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).filter(t=>{
    if(known.has(t.url))return false
    known.add(t.url)
    return true
  })
}
// Limit repeated publishers in the overview without changing the full feed order.
export function roundup(items,n){
  const picks=[],seen=new Set()
  for(const item of items){
    if(seen.has(item.source)||picks.length===n)continue
    picks.push(item);seen.add(item.source)
  }
  return picks.concat(items.filter(t=>!picks.includes(t))).slice(0,n)
}
