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
  assert.equal(a.meta.content,'#090f1b')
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

test('Meridian keeps Strata’s blue hue and readable contrast on dark surfaces',async()=>{
  const css=await readFile(new URL('../dist/themes.css',import.meta.url),'utf8')
  const palette=body=>Object.fromEntries([...body.matchAll(/--([a-z-]+):\s*(#[\da-f]{6})/gi)].map(([,key,color])=>[key,color]))
  const day=palette(css.match(/:root\s*\{([^}]+)\}/)[1])
  const night=palette(css.match(/:root\[data-theme=meridian\]\s*\{([^}]+)\}/)[1])
  const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)
  function blueHue(hex) {
    const [r,g,b]=rgb(hex)
    assert.ok(b>g && g>r)
    return 240-60*(g-r)/(b-r)
  }
  function luminance(hex) {
    const [r,g,b]=rgb(hex).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    return .2126*r+.7152*g+.0722*b
  }
  assert.ok(Math.abs(blueHue(night.ice)-blueHue(day.ice))<10)
  for (const key of ['base','panel','surface','tint','on-accent']) {
    const ratio=(luminance(night.ice)+.05)/(luminance(night[key])+.05)
    assert.ok(ratio>=4.5,key+' contrast '+ratio)
  }
  assert.ok(firstPaint.includes(night.base))
})

test('The My 2027 sun retains transparency over the orbital sky',async()=>{
  const image=await readFile(new URL('../dist/sun.webp',import.meta.url))
  // The alpha flag is in the extended WebP header or the lossless bitstream.
  const format=image.toString('ascii',12,16)
  const alpha=format==='VP8X' ? image[20]&0x10 : format==='VP8L' && image[24]&0x10
  assert.ok(alpha,'Export sun.webp with an alpha channel to keep the sky visible')
})
