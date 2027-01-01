import {format} from './dates.js'
import {icon} from './icons.js'
import {brands} from './brands.js'
import {resources} from './directory-data.js'
import {media,papers,isSafeUrl} from './portal-data.js'
import {renderMetricWidget} from './metrics.js'
import {sources,refreshFeeds,watchFeeds,feedStatus,getStories,roundup,ago} from './feeds.js'

const directory=resources.map(t=>({...t,type:'Link',source:new URL(t.url).hostname.replace(/^www\./,'')}))
const categoryIcons={Build:'terminal',Research:'microscope',Forecasts:'telescope',Safety:'shield-check',Learning:'graduation-cap',Benchmarks:'chart-line',Assistants:'bot',Personal:'globe'}
const colors={openai:'#fff',claude:'#fa9068',googlegemini:'#69a6ff',perplexity:'#45d4e3',huggingface:'#ffce53',arxiv:'#f87782',github:'#fff',ollama:'#fff',nvidia:'#a4da48',anthropic:'#ffa67e',meta:'#67a5ff'}
const external='target="_blank" rel="noopener noreferrer"'
const filters=['All','Labs','News','Research','Engineering','Robotics']
const handlers=new Map()
let api,e
const state=()=>api.data.portal
const currentStories=()=>getStories(state().muted)
const allLinks=()=>[...state().custom,...directory]
const lookup=(url)=>handlers.get(url)||media.find(t=>t.url===url)||state().saved.find(t=>t.url===url)
const remember=item=>{handlers.set(item.url,item);return e(item.url)}
const saved=url=>state().saved.some(x=>x.url===url)
const matches=(item,query)=>[item.title,item.source,item.category,item.summary,item.type].join(' ').toLowerCase().includes(query.trim().toLowerCase())
const action=(id,label,symbol)=>`<button type="button" class="icon-btn" data-action="${id}" title="${label}" aria-label="${label}">${icon(symbol,18)}</button>`
const jump=(link,text)=>`<a class="p-jump" href="#${link}">${text} ${icon('chevron-right',15)}</a>`
const timeText=date=>date&&Number.isFinite(Date.parse(date))?new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''
const tags=(items,current=items[0])=>`<div class="p-tags" role="group" aria-label="Filter results">${items.map((s,i)=>`<button type="button" data-tag="${e(s)}" aria-pressed="${s===current}">${e(s)}</button>`).join('')}</div>`
function mark(item,size=22){
  const brand=item.brand
  if(brand&&Object.hasOwn(brands,brand)){
    if(brand==='huggingface')return `<span style="font-size:${size}px;line-height:1" aria-hidden="true">🤗</span>`
    return `<svg style="color:${colors[brand]||'currentColor'}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${brands[brand]}</svg>`
  }
  return icon(categoryIcons[item.category]||'link',size)
}
function picture(item,options=''){
  const art=Number.isInteger(item.art)?item.art:2
  const cover=item.type==='Media' && features.find(f=>item.url==='#'+f.path)
  return `<span aria-hidden="true" class="p-art art-${art} ${options}"${cover?' data-cover="'+cover.path+'"':''}>${item.type==='Media'?`<span class="art-play">${icon(item.video?'play':item.category==='Interactive'?'orbit':'book-open',17)}</span>`:''}</span>`
}
function saveButton(item){
  const on=saved(item.url)
  const label=on?'Remove from saved':'Save for later'
  return `<button type="button" data-save="${remember(item)}" aria-pressed="${on}" aria-label="${label}" title="${label}" class="icon-btn p-save">${icon('bookmark',19)}</button>`
}
function saveItem(item){
  const pref=state()
  const on=!saved(item.url)
  if(on){
    const {title,url,type,source,category,summary,date,art,brand}=item
    pref.saved.unshift({title,url,type,source,category,summary,date,art,brand})
  }else pref.saved=pref.saved.filter(t=>t.url!==item.url)
  api.save()
  api.toast(on?'Saved to your library':'Removed from saved')
  document.querySelectorAll('[data-save]').forEach(b=>{
    if(b.dataset.save!==item.url)return
    b.setAttribute('aria-pressed',String(on))
    b.title=b.ariaLabel=on?'Remove from saved':'Save for later'
  })
  updateCount()
  if(document.body.dataset.route==='saved')document.querySelector('#main').dispatchEvent(new Event('library-change'))
}
function updateCount(){
  watchIndicator()
  const el=document.querySelector('.nav-saved')
  if(el){el.textContent=state().saved.length;el.hidden=!state().saved.length}
}
function openItem(item,showVideo=false){
  if(!item)return
  const info=media.find(t=>t.url===item.url)||item
  if(info.url.startsWith('#')){
    api.closeDialog()
    location.hash=info.url
    return
  }
  if(['Article','Paper'].includes(info.type)){
    state().read=[info.url,...state().read.filter(u=>u!==info.url)].slice(0,1500)
    api.save()
    watchIndicator()
    for(const row of document.querySelectorAll('.p-row [data-open]'))if(row.dataset.open===info.url)row.closest('.p-row').classList.add('p-read')
  }
  const published=timeText(info.date)
  const meta=[info.source,info.category,published].filter(Boolean).map(e).join('  ·  ')
  const video=info.video
  const dialog=api.dialog({title:info.type==='Link'?'Resource':info.type==='Paper'?'Research paper':info.type==='Media'?info.category:'News reader',
    body:`<article class="p-reader">
        ${info.type==='Link'?'':video?`<button class="p-video" type="button" aria-label="Play video">${picture(info)}</button>`:picture(info)}
        <div class="p-byline">${meta}</div>
        <h2>${e(info.title)}</h2>
        <p>${e(info.summary||'Read the full publication at the source.')}</p>
        ${info.backed?`<p class="note">From a saved feed snapshot · ${e(timeText(info.fetched))}</p>`:''}
        <div class="row">
          <a href="${e(info.url)}" ${external} class="btn primary">${icon('external-link',16)} ${video?'YouTube':info.type==='Link'?'Visit resource':info.type==='Paper'?'Read paper':'Open original'}</a>
          <button type="button" class="btn" data-note>${icon('notebook-pen',16)} Add note</button>
          ${saveButton(info)}
        </div></article>`})
  if(video){
    const play=()=>{dialog.querySelector('.p-video').outerHTML=`<iframe loading="eager" class="p-video" src="https://www.youtube-nocookie.com/embed/${video}?autoplay=1&rel=0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="${e(info.title)}"></iframe>`}
    dialog.querySelector('.p-video').onclick=play
    if(showVideo)play()
  }
  dialog.querySelector('[data-note]').onclick=()=>{
    api.closeDialog()
    api.openEntry(api.selected)
    const set=(id,value)=>document.getElementById('entry-'+id).value=value
    set('title',info.title);set('text',info.url+'\n\n');set('cat','Discovery')
    document.querySelector('#modal [name=friday]').checked=false
    document.querySelector('#entry-text').focus()
  }
}
function storyRow(item,index,home=false){
  const read=state().read.includes(item.url)
  const date=item.category==='Foundations'?item.date.slice(0,4):ago(item.date)
  const blurb=item.summary||''
  const remote=!home&&item.image&&isSafeUrl(item.image)
  return `<article class="p-row${read?' p-read':''}">
    <button class="p-row-main" type="button" data-open="${remember(item)}">
      <span class="p-image">${picture(item)}${remote?`<img loading="lazy" src="${e(item.image)}" alt="" referrerpolicy="no-referrer">`:''}</span>
      <span class="p-story">
        <span class="p-source">${e(item.source)}${date?`<i></i><time>${e(date)}</time>`:''}</span>
        <strong>${e(item.title)}</strong>
        ${!home&&blurb?`<span class="p-summary">${e(blurb)}</span>`:''}
      </span>
    </button>${saveButton(item)}</article>`
}
function mediaCard(item){
  return `<article class="p-media-card panel">
    <button class="p-screen" aria-label="${e(item.title)}" data-play="${remember(item)}">${picture(item)}<span class="p-kind">${icon(item.category==='Podcast'?'headphones':item.video?'video':item.category==='Interactive'?'orbit':'book-open',14)} ${e(item.category)}</span></button>
    <div class="p-media-caption"><button data-open="${remember(item)}"><span>${e(item.source)}</span><strong>${e(item.title)}</strong></button>${saveButton(item)}</div></article>`
}
function linkCard(item){
  return `<article class="panel p-link">
    <a href="${remember(item)}" ${external}>
      <span class="p-link-icon">${mark(item,25)}</span>
      <h3>${e(item.title)} ${icon('external-link',14)}</h3><p>${e(item.summary||item.source)}</p></a>
    <div class="p-link-bottom"><span>${e(item.category)}</span>${item.category==='Personal'?`<button type="button" class="icon-btn" aria-label="Edit link" data-edit-link="${e(item.url)}">${icon('pencil',16)}</button>`:''}${saveButton(item)}</div>
  </article>`
}
function empty(title,subtitle=''){
  return `<div class="p-empty">${icon('bookmark',29)}<h3>${e(title)}</h3><p>${e(subtitle)}</p></div>`
}
function portalHeading(title,description,actions=''){
  return `<div class="page-heading p-heading"><div><h1>${title}</h1><p>${description}</p></div>${actions}</div>`
}
function searchBar(label){return `<label class="p-input">${icon('search',18)}<input type="search" aria-label="${label}" placeholder="${label}"></label>`}
function tabs(scope,render){
  scope.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{
    scope.querySelectorAll('[data-tag]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
    render(b.dataset.tag)
  })
}
function manageSources(){
  const date=new Intl.DateTimeFormat('en-US',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
  const muted=state().muted
  api.dialog({title:'News sources',body:`<p class="note">Choose the RSS and Atom feeds you want to follow. Each date shows the last available copy. Feeds refresh every 15 minutes while the app is open.</p>
    <div class="p-options">${sources.map(s=>`<div class="p-source-option"><label><input type="checkbox" name="source" value="${s.id}" ${muted.includes(s.id)?'':'checked'}>
    <span>${e(s.name)}<small>${s.category} · ${['cached','live'].includes(s.status)?'Fetched':'Snapshot'} ${date.format(new Date(s.fetchedAt))}</small></span></label>
    <a href="${e(s.url)}" ${external} class="icon-btn" aria-label="Open ${e(s.name)} RSS">${icon('rss',16)}</a></div>`).join('')}</div><span class="error" role="alert"></span>`,
    submit:'Update feeds',onSubmit:form=>{
      const enabled=form.getAll('source')
      if(!enabled.length){document.querySelector('#modal .error').textContent='Select at least one source.';return false}
      state().muted=sources.map(x=>x.id).filter(id=>!enabled.includes(id))
      api.save();api.render();refreshFeeds(state().muted)
    }})
}
function sourceStatus(){
  return `<button type="button" class="p-status" data-action="sources" title="See status by publisher">${e(feedStatus(state().muted))}</button>`
}
let homeTag='Top', storyView='list'
const headlineTopics={Top:'All',Labs:'Labs',Robotics:'Robotics',Science:'Research'}
const layouts=`<div class="home-views" role="group" aria-label="Story layout">
  <button type="button" data-view="cards" class="icon-btn" aria-label="Show cards" title="Show cards">${icon('grid-2x2',17)}</button>
  <button type="button" data-view="list" class="icon-btn" aria-label="Show list" title="Show list">
    <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4"/></svg>
  </button></div>`

// One current headline per featured beat. Muted sources are excluded before
// selection, and remaining slots fall back to the publisher-diverse roundup.
function selectHeadlines(items,tag){
  if(tag!=='Top')return roundup(items.filter(t=>t.category===headlineTopics[tag]),3)
  const front=['Research','Robotics','Labs'].map(category=>items.find(t=>t.category===category)).filter(Boolean)
  const remaining=items.filter(t=>!front.includes(t))
  return front.concat(roundup(remaining,3-front.length))
}
function headlineRows(items){
  const used=new Set()
  return items.map((item,index)=>{
    // Use the local illustration sheet, keeping repeated subjects distinct.
    const title=item.title.toLowerCase()
    const options=/protein|molecul|medicine|tumou?r/.test(title)?[4,8,2]:
      /fusion|magnet|chip|computing/.test(title)?[1,3,8]:
      item.category==='Robotics'?[0,6,3]:
      item.category==='Labs'?[2,8,1]:
      [item.art,4,2,8]
    const art=options.find(n=>!used.has(n))
    used.add(art)
    return storyRow({...item,art},index,true)
  }).join('')
}

function homeHeadlines(el){
  el.innerHTML=`<section class="panel home-headlines" aria-labelledby="home-headlines">
    <div class="home-news-head">
      <h2 id="home-headlines">AI headlines</h2>
      <div role="group" class="home-topics" aria-label="Headline topics">
        ${Object.keys(headlineTopics).map(tag=>`<button type="button" data-tag="${tag}" aria-pressed="${homeTag===tag}">${tag}</button>`).join('')}
      </div>
      <button type="button" class="icon-btn home-filters" title="Feed status and layout" aria-label="Feed status and layout" aria-expanded="false" aria-controls="home-news-options">${icon('ellipsis',19)}</button>
      <a href="#feed" class="home-all">All stories
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12H20M14 6l6 6-6 6"/></svg>
      </a>
    </div>
    <div class="home-options" id="home-news-options" hidden>
      <div class="home-source-tools">
        <div class="p-check" role="status"></div>
        ${action('refresh','Refresh feeds','refresh-cw')}${action('sources','Manage sources','sliders-horizontal')}
      </div>
      ${layouts}
    </div>
    <div class="p-results" aria-live="polite"></div>
  </section>`
  const toggle=el.querySelector('.home-filters'), options=el.querySelector('.home-options')
  const results=el.querySelector('.p-results'), status=el.querySelector('.p-check')
  const views=el.querySelectorAll('[data-view]')
  function setView(view){
    storyView=el.dataset.layout=view
    views.forEach(b=>b.setAttribute('aria-pressed',String(view===b.dataset.view)))
  }
  function draw(){
    status.innerHTML=sourceStatus()
    toggle.title=feedStatus(state().muted)+' · Feed options'
    const stories=selectHeadlines(currentStories(),homeTag)
    results.innerHTML=headlineRows(stories)||`<div class="home-none">
      <p>No matching headlines from your selected sources.</p>
      <button type="button" class="btn" data-action="sources">Manage sources</button>
    </div>`
    results.querySelectorAll('.p-row').forEach((row,i)=>{
      const item=stories[i]
      row.querySelector('[data-open]').title=item.title
      const time=row.querySelector('time')
      if(!time)return
      const date=new Date(item.date)
      time.dateTime=date.toISOString()
      time.title=timeText(item.date)
      time.textContent=date.toLocaleDateString('en-US',{month:'short',day:'numeric',...(Date.now()-date>31536000000?{year:'numeric'}:{})})
    })
  }
  toggle.onclick=()=>{
    options.hidden=!options.hidden
    toggle.setAttribute('aria-expanded',String(!options.hidden))
  }
  el.onkeydown=ev=>{
    if(ev.key==='Escape'&&!options.hidden){toggle.click();toggle.focus()}
  }
  views.forEach(b=>b.onclick=()=>setView(b.dataset.view))
  tabs(el,tag=>{homeTag=tag;draw()})
  setView(storyView)
  draw()
  api.onLeave(watchFeeds(draw))
}
function newsBox(el,home=false,research=false){
  if(home)return homeHeadlines(el)
  let active='All', limit=15
  const options=research?['All','Preprints','Research news','Foundations']:filters
  el.innerHTML=`<section class="p-news panel">
    <div class="p-section-head"><h2>${icon(research?'microscope':'radio',21)} ${research?'Reading desk':'Latest stories'}</h2>
      <div class="p-inline"><div class="p-check"></div>${action('refresh','Refresh feeds','refresh-cw')}${action('sources','Manage sources','sliders-horizontal')}</div></div>
    <div class="p-filterbar">${searchBar(research?'Search research':'Filter headlines and summaries')}<select class="p-publisher" aria-label="Publication"></select><label class="p-read-toggle"><input type="checkbox">Unread</label></div>
    ${tags(options,active)}
    <div class="p-results"></div><div class="p-pagination"></div></section>`
  const target=el.querySelector('.p-results'),pagination=el.querySelector('.p-pagination')
  const search=el.querySelector('input[type=search]'),publisher=el.querySelector('.p-publisher')
  const unread=el.querySelector('input[type=checkbox]')
  if(publisher)publisher.innerHTML='<option value="">All sources</option>'+sources.filter(s=>!state().muted.includes(s.id)&&(!research||['Labs','Research'].includes(s.category))).map(s=>`<option value="${s.id}">${e(s.name)}</option>`).join('')
  function draw(){
    let items=currentStories()
    if(research){
      items=items.filter(t=>['Labs','Research'].includes(t.category))
      if(active==='Preprints')items=items.filter(t=>t.type==='Paper')
      if(active==='Research news')items=items.filter(t=>t.type!=='Paper')
      if(active==='All'||active==='Foundations')items=active==='All'?items.concat(papers):papers
    }else if(active!=='All')items=items.filter(t=>t.category===active)
    if(publisher?.value)items=items.filter(t=>t.sourceId===publisher.value)
    if(search?.value)items=items.filter(item=>matches(item,search.value))
    if(unread?.checked)items=items.filter(t=>!state().read.includes(t.url))
    const shown=items.slice(0,limit)
    const html=shown.map((t,i)=>storyRow(t,i)).join('')
    target.innerHTML=html||empty('No matching stories','Check your sources or try another filter.')
    target.querySelectorAll('img').forEach(img=>{img.onerror=()=>img.remove()})
    pagination.innerHTML=shown.length<items.length?`<button class="btn">Show more · ${items.length-shown.length} remaining</button>`:''
    if(pagination.firstChild)pagination.firstChild.onclick=()=>{limit+=15;draw()}
    el.querySelector('.p-check').innerHTML=sourceStatus()
    if(publisher)publisher.disabled=active==='Foundations'
  }
  const reset=()=>{limit=15;draw()}
  tabs(el,tab=>{active=tab;if(publisher)publisher.value='';reset()})
  if(search){search.oninput=reset;unread.onchange=publisher.onchange=reset}
  draw()
  api.onLeave(watchFeeds(draw))
  if(unread){
    const dialog=document.querySelector('#modal')
    const readUpdate=()=>{if(unread.checked)draw()}
    dialog.addEventListener('close',readUpdate)
    api.onLeave(()=>dialog.removeEventListener('close',readUpdate))
  }
}
const features=[
 {type:'Interactive series',title:'The Singularity',description:'What happens when AI can improve itself?',label:'Begin journey',path:'singularity',icon:'sparkles'},
 {type:'Interactive lab',title:'Inside a language model',description:'See how a model picks the next token.',label:'Open token lab',path:'token-lab',icon:'brain-circuit'},
 {type:'Personal space',title:'Your year in orbit',description:'Follow your plans and memories through 2027.',label:'Explore 2027',path:'orbit',icon:'calendar-days'}
]
let slide=0
function feature(root){
  const panel=document.createElement('section')
  panel.className='p-hero';panel.setAttribute('aria-label','Featured experiences')
  root.append(panel)
  panel.innerHTML=`<div class="p-hero-content" aria-live="polite" aria-atomic="true"></div>
    <div class="p-dashes">${features.map((f,i)=>`<button aria-label="Show ${f.title}" data-slide="${i}"></button>`).join('')}</div>
    <div class="p-carousel">
      <button aria-label="Previous feature" title="Previous feature">${icon('chevron-left',18)}</button>
      <button aria-label="Next feature" title="Next feature">${icon('chevron-right',18)}</button>
    </div>`
  const dots=panel.querySelectorAll('button[data-slide]')
  dots.forEach(b=>b.onclick=()=>show(+b.dataset.slide))
  panel.querySelector('.p-carousel button').onclick=()=>show(slide-1)
  panel.querySelector('.p-carousel button:last-child').onclick=()=>show(slide+1)
  function show(n){
    slide=(n+features.length)%features.length
    const t=features[slide]
    panel.dataset.slide=slide
    panel.dataset.cover=t.path
    dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===slide)))
    panel.querySelector('.p-hero-content').innerHTML=`
      <div class="p-kicker">${icon(t.icon,17)} ${t.type}</div>
      <h1>${t.title}</h1>
      <p>${t.description}</p>
      <div class="hero-buttons">
        <a class="btn primary" href="#${t.path}">${icon('play',15)} ${t.label}</a>
        ${slide?'':`<button class="chapter-list">${icon('book-open',17)}5 chapters</button>`}
      </div>`
    const chapters=panel.querySelector('.chapter-list')
    if(chapters)chapters.onclick=()=>api.dialog({
      title:'The Singularity',
      body:`<ol class="chapter-summary">${[
        ['The idea','What if AI could accelerate its own development?'],
        ['Tools that discover','How AI discovered a faster way to multiply certain matrices.'],
        ['The feedback loop','What might happen if one machine designed a better one?'],
        ['Where progress stalls','How verification and review can slow progress.'],
        ['Many possible futures','See how different assumptions change the simulation.']
      ].map(([title,description])=>`<li><strong>${title}</strong><p>${description}</p></li>`).join('')}</ol>`,
      submit:'Begin journey',hideCancel:true,onSubmit:()=>{location.hash='singularity'}
    })
  }
  show(slide)
}
const defaultPins=['openai','claude','googlegemini','perplexity','huggingface','github']
  .map(brand=>directory.find(item=>item.brand===brand).url)
const pins=()=>state().pins?.length?state().pins:defaultPins
function editPins(){
  const current=pins()
  api.dialog({title:'Quick links',body:`<p class="note">Choose up to eight shortcuts for your overview. Add your own websites in Directory.</p>
    <div class="p-options">${allLinks().map(t=>`<label class="p-option"><input type="checkbox" name="pin" value="${e(t.url)}" ${current.includes(t.url)?'checked':''}> ${mark(t,19)} ${e(t.title)}</label>`).join('')}</div>
    <span class="error" role="alert"></span>`,submit:'Save shortcuts',onSubmit:f=>{
      const links=f.getAll('pin')
      if(!links.length||links.length>8){document.querySelector('#modal .error').textContent='Select between one and eight shortcuts.';return false}
      state().pins=links;api.save();api.render()
    }})
}
function editLink(item){
  const dialog=api.dialog({title:item?'Edit personal link':'Add a link',body:`<div class="form-stack">
    <div class="field"><label for="site-name">Name</label><input name="title" id="site-name" maxlength="70" value="${e(item?.title)}" required autofocus></div>
    <div class="field"><label for="site-url">HTTPS address</label><input type="url" name="url" id="site-url" maxlength="2000" placeholder="https://…" value="${e(item?.url)}" required></div>
    <div class="field"><label for="site-note">Description</label><input name="summary" id="site-note" value="${e(item?.summary)}" maxlength="200"></div>
    ${item?'<label class="inline-check"><input type="checkbox" name="delete"> Delete this personal link</label>':''}
    <span class="error" role="alert"></span></div>`,submit:'Save changes',onSubmit:f=>{
      const title=f.get('title').trim(),remove=f.has('delete')
      const url=new URL(f.get('url')).href
      if(!remove&&(!title||!isSafeUrl(url)||!url.startsWith('https:')||allLinks().some(x=>x!==item&&x.url===url))){
        dialog.querySelector('.error').textContent='Give the link a name and a unique HTTPS address.';return false
      }
      const updated={title,url,category:'Personal',source:new URL(url).hostname,type:'Link',summary:f.get('summary').trim()}
      if(item){
        if(state().pins)state().pins=state().pins.flatMap(u=>u===item.url?(remove?[]:[url]):[u])
        if(!state().pins?.length)state().pins=null
        state().saved=state().saved.flatMap(t=>t.url===item.url?(remove?[]:[updated]):[t])
        state().custom=state().custom.filter(t=>t!==item)
      }
      if(!remove)state().custom.unshift(updated)
      api.save();api.render();updateCount()
    }})
}
function shortcuts(el){
  const links=pins().map(url=>allLinks().find(v=>v.url===url)).filter(Boolean)
  el.innerHTML=`<div class="p-section-head"><h2>Quick links</h2><div class="p-inline">${action('pins','Customize shortcuts','pencil')}<a class="p-jump" href="#directory">Directory</a></div></div>
    <div class="p-shortcuts">${links.map(item=>`<a href="${remember(item)}" ${external} title="${e(item.title)}"><span>${mark(item,20)}</span><b>${e(item.title)}</b></a>`).join('')}</div>`
}
const widgets=[['feature','Featured experiences'],['metrics','AI progress'],['links','Quick links'],['media','From the media library'],['year','My 2027 journal']]
export function customize(){
  api.dialog({title:'Customize overview',body:`<p class="note">Choose which widgets appear alongside your AI headlines.</p><div class="p-options">${widgets.map(([key,label])=>`<label class="p-option"><input type="checkbox" name="widgets" value="${key}" ${state().hidden.includes(key)?'':'checked'}>${label}</label>`).join('')}</div>`,
    submit:'Save layout',onSubmit:f=>{
      state().hidden=widgets.map(([key])=>key).filter(key=>!f.getAll('widgets').includes(key))
      api.save();api.render()
    }})
}
function journalCard(){
  const {missions,entries}=api.data
  const progress=`${missions.filter(m=>m.done).length} of ${missions.length} missions complete · ${entries.filter(t=>t.friday).length} of 53 Fridays`
  return `<section class="journal-card panel">
    <a href="#orbit" title="${progress}">
      <span class="journal-calendar">${icon('calendar-days',21)}</span>
      <span><strong>My 2027</strong><time></time></span>
      <span class="orbit-icon" aria-hidden="true"><i></i><i></i><i></i></span>
    </a>
    ${action('entry','Add journal entry','plus')}
  </section>`
}
function updateJournalDate(){
  const date=document.querySelector('.journal-card time')
  if(!date)return
  date.dateTime=api.selected
  date.textContent=format(api.selected)
  const button=date.closest('.journal-card').querySelector('button')
  button.title='Add journal entry for '+date.textContent
  button.setAttribute('aria-label',button.title)
}
export function renderOverview(root){
  const has=key=>!state().hidden.includes(key)
  if(has('feature'))feature(root)
  root.insertAdjacentHTML('beforeend',`
    ${has('metrics')?'<div class="p-metrics-widget"></div>':''}
    <div class="p-deck">
      <div class="p-feedbox"></div>
      ${has('links')||has('year')?`<div class="p-side">
        ${has('links')?'<section class="p-pins panel"></section>':''}
        ${has('year')?journalCard():''}
      </div>`:''}
    </div>
    ${has('media')?`<section class="p-from"><div class="p-section-head"><h2>Watch & explore</h2>${jump('media','Media library')}</div>
      <div class="p-tiles">${media.slice(0,3).map(mediaCard).join('')}</div></section>`:''}`)
  newsBox(root.querySelector('.p-feedbox'),true)
  if(has('metrics'))renderMetricWidget(root.querySelector('.p-metrics-widget'),api)
  if(has('links'))shortcuts(root.querySelector('.p-pins'))
  if(has('year'))updateJournalDate()
}
export function renderNews(root){
  const research=document.body.dataset.route==='research'
  root.innerHTML=portalHeading(research?'Research':'News feed',research?'Browse lab reports, new preprints and foundational papers. Preprints may not yet be peer reviewed.':'Follow AI labs, independent publications and engineering teams in one place.',
    `<button class="btn" data-action="sources">${icon('rss',17)} Sources · ${sources.length-state().muted.length}</button>`)+'<div class="p-full"></div>'
  newsBox(root.querySelector('.p-full'),false,research)
}
let savedSection='All'
export function renderCollection(root){
  const route=document.body.dataset.route
  const isMedia=route==='media',isDir=route==='directory'
  const title=isMedia?'Media library':isDir?'Directory':'Saved'
  const detail=isMedia?'Explore interactive exhibits, video lessons, conversations and visual essays.':isDir?'Find AI tools, primary sources, forecasts and benchmarks.':'Your reading list, stored in this browser and included in backups.'
  const items=()=>isMedia?media:isDir?allLinks():state().saved
  let category=route==='saved'?savedSection:'All'
  const categories=['All',...new Set(items().map(x=>route==='saved'?x.type:x.category))]
  if(!categories.includes(category))category='All'
  root.innerHTML=portalHeading(title,detail,isDir?`<button class="btn primary" data-action="add-link">${icon('plus',17)} Add link</button>`:'')+`<div class="p-collection-tools">${searchBar('Search '+title.toLowerCase())}${tags(categories,category)}</div><div class="p-collection"></div>`
  const box=root.querySelector('.p-collection')
  const query=root.querySelector('input')
  function draw(){
    const visible=items().filter(x=>(category==='All'||(route==='saved'?x.type:x.category)===category)&&matches(x,query.value))
    if(!visible.length){
      box.innerHTML=empty(items().length?'No matches':'Save something worth revisiting',items().length?'Try another category or search.':'Use the bookmark icon on a story, paper, video or link.')
      return
    }
    const resolved=visible.map(t=>media.find(m=>m.url===t.url)||allLinks().find(m=>m.url===t.url)||t)
    box.innerHTML=`<div class="p-tiles">${resolved.map(t=>t.type==='Link'?linkCard(t):mediaCard(t)).join('')}</div>`
  }
  tabs(root,t=>{category=t;if(route==='saved')savedSection=t;draw()})
  query.oninput=draw
  draw()
  root.addEventListener('library-change',draw)
  api.onLeave(()=>root.removeEventListener('library-change',draw))
}
function search(){
  const items=[...currentStories(),...papers,...media,...allLinks(),...state().saved]
  const pages=Object.entries(api.labels).map(([key,title])=>({title,source:'Go to section',type:'Page',url:'#'+key}))
  const d=api.dialog({title:'Search 2027 OS',body:searchBar('Search stories, papers, media and links')+'<div class="p-suggestions"></div>'})
  const input=d.querySelector('input')
  function show(){
    const q=input.value.trim().toLowerCase()
    const seen=new Set()
    const list=(q?[...pages,...items].filter(item=>matches(item,q)):[...pages.slice(0,9),...state().saved.slice(0,4)])
      .filter(t=>!seen.has(t.url)&&seen.add(t.url)).slice(0,40)
    d.querySelector('.p-suggestions').innerHTML=list.map(t=>{
      const isPage=t.type==='Page'
      const tag=isPage?'a':'button',attrs=isPage?`href="${t.url}"`:`type="button" data-open="${remember(t)}"`
      return `<${tag} ${attrs}>${icon(isPage?api.symbols[t.url.slice(1)]:t.type==='Media'?'circle-play':t.type==='Link'?'globe':'file-text',18)}<span>${e(t.title)}<small>${e(t.source)}</small></span></${tag}>`
    }).join('')||empty('No results','Try a publisher, topic or tool.')
    d.querySelectorAll('a').forEach(a=>a.onclick=api.closeDialog)
    d.querySelector('.p-suggestions').scrollTop=0
  }
  input.oninput=show
  input.onkeydown=ev=>{
    if(ev.key==='Enter'){ev.preventDefault();d.querySelector('.p-suggestions > :is(button,a)')?.click()}
  }
  show();input.focus()
}
export function initPortal(context){
  api=context;e=api.escape
  const controls={
    'pins':editPins,'sources':manageSources,'search':search,'customize':customize,
    'add-link':()=>editLink(),'entry':()=>api.openEntry(api.selected),
    'refresh':async()=>{
      await refreshFeeds(state().muted,true)
      const subscribed=sources.filter(s=>!state().muted.includes(s.id))
      const count=subscribed.filter(s=>s.status==='live').length
      api.toast(`${count} of ${subscribed.length} sources checked${count<subscribed.length?' · Showing saved copies for the rest':''}`)
    }
  }
  document.addEventListener('click',ev=>{
    const el=ev.target.closest('[data-action],[data-save],[data-open],[data-play],[data-edit-link]')
    if(!el)return
    const {action,save,open,play,editLink:link}=el.dataset
    if(action&&Object.hasOwn(controls,action))controls[action]()
    else if(save)saveItem(lookup(save))
    else if(open||play)openItem(lookup(open||play),!!play)
    else if(link)editLink(state().custom.find(t=>t.url===link))
  })
  document.addEventListener('keydown',ev=>{
    if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){
      ev.preventDefault();if(!document.querySelector('dialog[open]'))search()
    }
  })
  const refresh=()=>{if(!document.hidden)refreshFeeds(state().muted)}
  document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,900000)
  document.getElementById('alert-topics').onclick=watchlist
  watchFeeds(watchIndicator)
  updateCount()
  refresh()
  api.updateCount=updateCount
  api.updateJournalDate=updateJournalDate
}
function topicMatch(item,word){
  const s=(item.title+' '+(item.summary||'')).toLowerCase()
  const term=word.toLowerCase()
  return term.length<4?s.split(/[^\p{L}\p{N}]+/u).includes(term):s.includes(term)
}
const tracked=()=>currentStories().filter(t=>state().topics.some(x=>topicMatch(t,x)))
function watchIndicator(){
  const count=tracked().filter(t=>!state().read.includes(t.url)).length
  const btn=document.getElementById('alert-topics')
  btn.classList.toggle('has-updates',count>0)
  btn.ariaLabel=btn.title='Topic watch · '+count+' unread'
}
function watchlist(){
  const list=tracked()
  const {topics,read}=state()
  const count=list.filter(t=>!read.includes(t.url)).length
  const dialog=api.dialog({title:'Topic watch',body:`<div class="p-watch">
    <p class="note">Follow keywords across your active feeds. The bell lights up when unread stories match a headline or summary.</p>
    <div class="p-watch-actions"><button type="button" class="btn" data-topics>${icon('sliders-horizontal',16)} Edit keywords</button>
    <label class="inline-check"><input type="checkbox" ${count?'checked':''}>Unread (${count})</label></div>
    ${tags(['All',...topics])}<div class="p-suggestions"></div></div>`})
  let term='All'
  const unread=dialog.querySelector('input')
  function show(){
    const results=list.filter(t=>(!unread.checked||!read.includes(t.url))&&(term==='All'||topicMatch(t,term)))
    dialog.querySelector('.p-suggestions').innerHTML=results.map(t=>`<button type="button" data-open="${remember(t)}">${icon('newspaper',18)}<span>${e(t.title)}<small>${e(t.source)} · ${e(ago(t.date))}</small></span></button>`).join('')||empty(unread.checked?'You’re caught up':'No matching stories','Try another topic or edit your keywords.')
  }
  tabs(dialog,value=>{term=value;show()})
  unread.onchange=show
  show()
  dialog.querySelector('[data-topics]').onclick=()=>{
    api.dialog({title:'Watch keywords',body:`<div class="form-stack"><div class="field"><label for="watch-terms">One keyword or phrase per line</label>
      <textarea rows="8" maxlength="650" id="watch-terms" name="terms">${e(topics.join('\n'))}</textarea></div>
      <p class="note">Follow up to 12 terms. Clear the list to turn off the indicator.</p><span class="error"></span></div>`,submit:'Save keywords',onSubmit:f=>{
        const newTerms=[...new Set(f.get('terms').split('\n').map(t=>t.trim()).filter(Boolean))]
        if(newTerms.length>12||newTerms.some(t=>t.length>50||t.toLowerCase()==='all')){
          document.querySelector('#modal .error').textContent='Use up to 12 terms of 50 characters each. “All” is reserved.';return false
        }
        state().topics=newTerms;api.save();watchIndicator()
        setTimeout(watchlist,0)
      }})
  }
}
