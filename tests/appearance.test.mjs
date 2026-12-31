import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {initAppearance} from '../dist/appearance.js'

const html = await readFile(new URL('../dist/index.html',import.meta.url),'utf8')
const firstPaint = html.match(/<script>([\s\S]*?)<\/script>/)[1]

function visit(t, stored, writable=true) {
  const label = {}, meta = {}, notices = [], layouts = [], events = {}
  const button = {setAttribute(name,value){label[name]=value}}
  const documentElement = {dataset:{theme:html.match(/<html [^>]*data-theme="(\w+)"/)[1]}}
  const document = {documentElement,querySelector:()=>meta}
  const localStorage = {
    getItem(key){ return stored.get(key) },
    setItem(key,value){
      if (!writable) throw new Error('No storage')
      stored.set(key,value)
    }
  }
  runInNewContext(firstPaint,{document,localStorage})
  const initial = documentElement.dataset.theme
  const window = { addEventListener(type,fn){ events[type]=fn } }
  for (const [key,value] of Object.entries({document,window,localStorage})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    globalThis[key]=value
    t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key])
  }
  initAppearance(button,name=>name,()=>layouts.push(documentElement.dataset.theme),msg=>notices.push(msg))
  return {initial,button,label,layouts,meta,notices,events}
}

test('First paint defaults to Strata, restores Meridian and ignores unknown themes',t=>{
  const stored = new Map()
  const a=visit(t,stored)
  assert.equal(a.initial,'strata')
  assert.match(a.label['aria-label'],/Meridian/)
  a.button.onclick()
  assert.deepEqual(a.layouts,['strata','meridian'])
  assert.equal(a.meta.content,'#0b1013')
  assert.match(a.label['aria-label'],/Strata/)
  const b=visit(t,stored)
  assert.equal(b.initial,'meridian')
  b.button.onclick()
  assert.equal(stored.get('2027-os-theme'),'strata')
  stored.set('2027-os-theme','invalid')
  assert.equal(visit(t,stored).initial,'strata')
})
test('Changes in another tab sync without disturbing feed or journal data',t=>{
  const a=visit(t,new Map())
  a.events.storage({key:'2027-os-feed:news',newValue:'anything'})
  a.events.storage({key:'2027-os-theme',newValue:'meridian'})
  a.events.storage({key:'2027-os-theme',newValue:null})
  assert.deepEqual(a.layouts,['strata','meridian','strata'])
})
test('Switch remains usable when the preference cannot be saved',t=>{
  const a=visit(t,new Map(),false)
  a.button.onclick()
  assert.equal(a.layouts.at(-1),'meridian')
  assert.equal(a.notices.length,1)
})
