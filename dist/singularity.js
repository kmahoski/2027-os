// A perspective particle field. These are visual metaphors, not astrophysical models.
const TAU = Math.PI * 2
const { sin, cos, pow, abs, floor } = Math
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))
function randomSource() {
  let seed = 32627
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

const scenes = [
  {
    name: 'The idea', tag: 'Hypothesis', title: 'The singularity',
    copy: 'What if AI could accelerate its own development? The singularity is a proposed turning point beyond which technological change becomes hard to predict.',
    next: 'Begin tour', alt: 'A dark core surrounded by a tilted disk of spiraling blue and violet particles.'
  },
  {
    name: 'Evidence', tag: 'Research finding · 2022', title: 'Tools that discover',
    copy: 'DeepMind’s AlphaTensor found a way to multiply two 4 × 4 matrices with binary arithmetic in 47 multiplications. Applying Strassen’s method twice takes 49. That result concerns one specific task.',
    next: 'Follow the loop', alt: 'A rotating globe of connected points representing a search through possible algorithms.'
  },
  {
    name: 'Feedback', tag: 'Hypothesis · 1965', title: 'The feedback loop',
    copy: 'I. J. Good imagined a machine capable of designing a better successor. If each successor could accelerate the next round of research, those gains could compound. How much of each gain would carry over?',
    next: 'Find the limits', alt: 'A continuous three-dimensional knot. Streams of light circle back into their own path.'
  },
  {
    name: 'Limits', tag: 'Research finding · 2025', title: 'Where progress stalls',
    copy: 'Review and testing take time. In a randomized study, 16 experienced developers took 19% longer on average when allowed to use early 2025 AI tools on familiar repositories. Other teams and tools may differ.',
    next: 'Explore the outcomes', alt: 'A luminous stream of particles narrowing at a bottleneck.'
  },
  {
    name: 'Outcomes', tag: 'Open question', title: 'Many possible futures',
    copy: 'A faster research cycle could accelerate progress, or gains could fade as compute, energy and evaluation become scarce. Try changing the assumptions and watch the two paths diverge.',
    next: 'Run simulation', alt: 'Separate strands of light diverging from a common starting point.'
  }
]

const sourceList = [
  ['Fawzi et al. · Nature, 2022', 'Discovering faster matrix multiplication algorithms with reinforcement learning', 'https://doi.org/10.1038/s41586-022-05172-4', 'AlphaTensor found a 47-multiplication algorithm for four-by-four matrices over the two-element field.'],
  ['I. J. Good · Advances in Computers, 1965', 'Speculations Concerning the First Ultraintelligent Machine', 'https://doi.org/10.1016/S0065-2458(08)60418-0', 'The original argument for a possible “intelligence explosion” through machine design.'],
  ['Becker et al. · METR, 2025', 'Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity', 'https://arxiv.org/abs/2507.09089', 'A randomized study of 246 real tasks on projects familiar to the participating developers.']
]

function surface(width, height) {
  const node = document.createElement('canvas')
  node.width = width
  node.height = height
  return node
}
function radial(ctx, x, y, radius, stops) {
  const ink = ctx.createRadialGradient(x,y,0,x,y,radius)
  for (const [at,color] of stops) ink.addColorStop(at,color)
  ctx.fillStyle = ink
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
}
const hues = ['#55eeff', '#499bff', '#7264ff', '#c27bff', '#c7ecff']
function particleSprite(color) {
  const node = surface(32,32)
  radial(node.getContext('2d'),16,16,16,[[0,'#ffffff'],[.17,color],[.35,color+'73'],[.68,color+'22'],[1,color+'00']])
  return node
}

function skyTexture(w,h,dpr) {
  const node = surface(w*dpr,h*dpr), g = node.getContext('2d')
  g.scale(dpr,dpr)
  g.fillStyle = '#060912'
  g.fillRect(0,0,w,h)
  const random = randomSource()
  for (let i=0; i<w*h/330; i++) {
    const x=random()*w, y=random()*h, r=.25+1.3*pow(random(),7)
    g.fillStyle = hues[floor(random()*5)]
    g.globalAlpha = .08+.63*random()
    if (r>1.45) radial(g,x,y,7,[[0,'#d4edff'],[.13,'#b7e9ff99'],[1,'#7196ff00']])
    else g.fillRect(x,y,r,r)
  }
  return node
}

// Construct five different fields of luminous strands. Particle positions are
// sampled on each strand in world space, then rotated and projected below.
function field(scene, u, strand, scatter, time, out) {
  let x, y, z
  if (scene === 0) {
    const r = .325 + pow(strand,1.85)*1.18 + scatter*.035
    const phase = u*TAU + time*(.07 + .15/(r*r+.16)) + r*3
    x = r*cos(phase)
    z = r*sin(phase)
    y = .026*sin(phase*2 + r*4) + .035*cos(phase*3-r*4)*r + scatter*.035 + .015*sin(strand*120)
  } else if (scene === 1) {
    const a = u*TAU + time*.12, b = Math.PI*strand
    const radius = .73 + .02*sin(6*a + time + b*5) + scatter*.025
    x=radius*cos(a)*sin(b)
    y=radius*cos(b)
    z=radius*sin(a)*sin(b)
  } else if (scene === 2) {
    const a=u*TAU + .21*time, b=strand*TAU+4*a
    const r=.64+.245*cos(3*a)+.084*cos(b)+scatter*.03
    x=r*cos(2*a)
    y=r*sin(2*a)
    z=.38*sin(3*a)+.075*sin(b)+scatter*.04
  } else if (scene === 3) {
    const a = strand*TAU + 3.5*u + time*.16
    y = ((u+time*.065)%1 - .5)*1.65
    const r=.068+.93*y*y+scatter*.034
    x=r*cos(a)
    z=r*sin(a)
  } else {
    const a = (u+time*.055)%1
    const group = floor(strand*5)
    const angle = strand*TAU*5 + a*10 + time*.15
    const spread = a*a*.88
    x = (a-.5)*1.95
    y = (group-2)*spread*.48 + .048*cos(angle) + .105*sin(a*5) + scatter*.04
    z = sin(group*2.51)*spread*.7 + .08*sin(angle) + scatter*.04
  }
  out.x=x; out.y=y; out.z=z
}

function buildScene(canvas) {
  const g = canvas.getContext('2d', { alpha:false })
  const stars = hues.map(particleSprite)
  const random = randomSource()
  const particles = Array.from({length:7100}, (_,i) => ({
    u: random(), strand: random(), scatter: (random()-.5)*pow(random(),3)*(i%5===0?12:3),
    weight: .22+pow(random(),3), color: random(), phase: random()*TAU
  }))
  const pos = {}
  let w=0, h=0, dpr=1, sky, radius, cx, cy
  function resize() {
    w = canvas.clientWidth || 1
    h = canvas.clientHeight || 1
    dpr = Math.min(window.devicePixelRatio || 1, 2, 2250/w)
    canvas.width = Math.round(w*dpr)
    canvas.height = Math.round(h*dpr)
    g.setTransform(dpr,0,0,dpr,0,0)
    sky = skyTexture(w,h,dpr)
  }
  function paint(scene, time, yaw, pitch, zoom, fade) {
    const compact = w<730
    cx = w*(compact?.5:.691)
    cy = h*(compact?.47:.47)
    radius = Math.min(w*(compact?.409:.304),h*.493)*zoom*(1+.23*(1-fade))
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    g.drawImage(sky,0,0,w,h)
    g.globalAlpha = fade
    const scale = radius*(scene===0?1:1.1)
    radial(g,cx,cy,radius*1.57,[[0,'#143771'],[.38,'#101f48be'],[.73,'#141a381f'],[1,'#080b1800']])
    radial(g,cx+radius*.38,cy-radius*.14,radius*.89,[[0,'#472b9e99'],[1,'#29186400']])
    const tilt = pitch + [.255,-.27,.29,.17,-.27][scene]
    const heading = yaw + [0,.15,.12,0,0][scene] + sin(.12*time)*.12
    const roll = [-.31,-.28,-.27,.27,-.16][scene]
    const ct=cos(tilt), st=sin(tilt), ch=cos(heading), sh=sin(heading), cr=cos(roll), sr=sin(roll)
    const ink = g.createLinearGradient(cx-scale,cy+scale*.4,cx+scale,cy-scale*.4)
    ink.addColorStop(0,'#3875ff')
    ink.addColorStop(.25,'#36dfff')
    ink.addColorStop(.45,'#89ebff')
    ink.addColorStop(.65,'#738bff')
    ink.addColorStop(.88,'#b76fff')
    ink.addColorStop(1,'#4021aa')
    let px, py, z, k
    function project(u, strand, scatter) {
      field(scene,u,strand,scatter,time,pos)
      const x1=pos.x*ch-pos.z*sh, z1=pos.z*ch+pos.x*sh
      const y1=pos.y*ct+z1*st
      z=z1*ct-pos.y*st
      k=3.75/(3.75-z)
      px=cx+(x1*cr-y1*sr)*scale*k
      py=cy+(x1*sr+y1*cr)*scale*k
    }
    function strandLines(front) {
      g.strokeStyle=ink
      g.globalCompositeOperation='lighter'
      const count=[84,27,49,74,65][scene]
      const samples=scene===2?190:112
      for(let i=0;i<count;i++) {
        const s=(i+.5)/count
        const strength=(.55+.45*cos(.7*i))
        g.globalAlpha=fade*(.062+.27*strength)*(scene===0?1-s*.9:.78)
        g.lineWidth = (.43+.5*strength) * Math.min(scale/190,1.2)
        g.beginPath()
        let move=true, lastX, lastY
        for(let j=0;j<=samples;j++) {
          const t=j/samples
          project(t,s,0)
          if(scene===0 && (z>=0)!==front) { move=true; continue }
          if(move || abs(px-lastX)+abs(py-lastY)>.5*scale) g.moveTo(px,py)
          else g.lineTo(px,py)
          move=false; lastX=px; lastY=py
        }
        g.stroke()
      }
      if (scene===1) {
        g.globalAlpha=.24*fade
        g.lineWidth=.6
        for(let i=0;i<26;i++){
          g.beginPath()
          for(let j=0;j<=80;j++){
            project(i/26,j/80,0)
            if(j)g.lineTo(px,py)
            else g.moveTo(px,py)
          }
          g.stroke()
        }
      }
    }
    function dust(front) {
      g.globalCompositeOperation='lighter'
      const n = w < 570 ? 3800 : particles.length
      let opacity = 1
      for (let i=0; i<n; i++) {
        const p = particles[i]
        project(p.u,p.strand,p.scatter)
        if(scene===0 && (z>=0)!==front || px<0 || px>w || py<0 || py>h) continue
        const side = (px-cx)/scale
        const tint = p.color<.072?4:side<-.04?(p.color<.59?0:1):(p.color<.47?2:3)
        const size = (.32+p.weight)*k*Math.min(8.2,scale*.032)
        opacity = clamp(.38+p.weight*.52+.15*cos(time*1.3+p.phase),0,1)
        if(scene===0) opacity*=1-.56*p.strand
        g.globalAlpha=fade*opacity
        g.drawImage(stars[tint],px-size*.5,py-size*.5,size,size)
      }
    }
    strandLines(false)
    dust(false)
    if (scene===0) {
      // Occlude the far half of the disk, then draw the near side across it.
      g.globalAlpha=fade
      g.globalCompositeOperation='source-over'
      const r=radius*.329
      radial(g,cx,cy,r*2.55,[[0,'#000108'],[.34,'#01020a'],[.377,'#060e25'],[.39,'#7cbfff'],[.397,'#c9f4ff'],[.409,'#4377f9bf'],[.436,'#4566ef70'],[.56,'#3853e034'],[1,'#172ac900']])
      g.strokeStyle=ink
      g.lineWidth=Math.max(.8,r*.014)
      for(const [ratio,alpha] of [[.94,.31],[1.013,.95],[1.065,.41],[1.15,.18]]) {
        g.globalAlpha=fade*alpha
        g.beginPath()
        g.arc(cx,cy,r*ratio,0,TAU)
        g.stroke()
      }
      strandLines(true)
      dust(true)
    }
    g.globalCompositeOperation='source-over'
    g.globalAlpha=1
  }
  return { resize, paint }
}

// Throughput is normalized to 1 at cycle zero. Each step carries a share of
// last cycle's gain forward. The bounded series also loses available headroom.
const factors = [
  ['gain','Gain per cycle',0,20,15,'%','Potential improvement in research throughput.'],
  ['reuse','Share carried forward',0,100,80,'%','How much of each gain helps build the next system.'],
  ['ceiling','Resource ceiling',2,24,6,'×','Maximum throughput with limited compute and validation.'],
  ['cycles','Research cycles',1,24,18,'','Each cycle is one round of development and testing.']
]
function simulate({ gain, reuse, ceiling, cycles }) {
  const rate = gain/100 * (reuse/100)
  const bounded=[1], free=[1]
  for(let n=0;n<cycles;n++) {
    const x=bounded[n]
    const headroom = (ceiling-x)/(ceiling-1)
    bounded.push(Math.min(ceiling,x*(1+rate*headroom)))
    free.push(free[n]*(1+rate))
  }
  return { bounded, free }
}
function chart({ bounded, free }) {
  const n = free.length-1
  const top = Math.max(2,Math.ceil(free[n]))
  const y = value => 240*(1-value/top)
  const path = values => 'M'+values.map((v,i)=>(i/n*560).toFixed(2)+','+y(v).toFixed(2)).join(' L')
  const ticks = Array.from(new Set([0,Math.round(n/4),Math.round(n/2),Math.round(3*n/4),n]))
  return `
    <div class="sg-metrics">
      <div><span>With limits</span><b>${bounded[n].toFixed(2)}×</b></div>
      <div><span>No ceiling</span><b>${free[n].toFixed(2)}×</b></div>
    </div>
    <div class="sg-graph" aria-hidden="true">
      ${[0,.25,.5,.75,1].map(r=>`<div class="sg-grid" style="bottom:${r*100}%"><span>${+(r*top).toFixed(2)}×</span></div>`).join('')}
      <svg viewBox="0 0 560 240" preserveAspectRatio="none">
        <defs><linearGradient id="sg-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#57dfff" stop-opacity=".26"/>
          <stop offset="1" stop-color="#57dfff" stop-opacity=".02"/>
        </linearGradient></defs>
        <path d="${path(bounded)} L560,240 L0,240 Z" fill="url(#sg-fill)"/>
        <path d="${path(bounded)}" fill="none" stroke="#68e4ff" stroke-width="2.7" vector-effect="non-scaling-stroke"/>
        <path d="${path(free)}" fill="none" stroke="#b996ff" stroke-width="2" vector-effect="non-scaling-stroke" stroke-dasharray="5 6"/>
      </svg>
      ${ticks.map(i=>`<span style="left:${i/n*100}%">${i}</span>`).join('')}
    </div>
    <p class="sg-axis">Research cycles</p>`
}
function simulator() {
  return `<section class="sg-lab" hidden>
    <span class="sg-kicker">Hypothetical model</span>
    <h1>Simulate a takeoff</h1>
    <p>Start with one unit of AI research completed per day. How much could a team finish after repeated rounds of improvement?</p>
    <div class="sg-columns">
      <form>
        <div class="sg-row"><h2>Assumptions</h2><button type="button" class="sg-reset">Reset</button></div>
        ${factors.map(([id,name,min,max,value,suffix,description])=>`
          <div class="sg-factor">
            <label class="sg-row" for="sg-${id}">${name}<output for="sg-${id}">${value}${suffix}</output></label>
            <input type="range" id="sg-${id}" name="${id}" min="${min}" max="${max}" value="${value}" aria-describedby="sg-${id}-hint">
            <p id="sg-${id}-hint">${description}</p>
          </div>`).join('')}
      </form>
      <article>
        <h2>Research throughput</h2>
        <div class="sg-chart" aria-live="polite"></div>
        <details><summary>How the model works</summary>
          <p>Multiply the gain by the share carried forward. For example, 15% × 80% gives 12% growth per cycle. Without a ceiling, this compounds at a constant rate.</p>
          <p>With limits, multiply that growth rate by the remaining fraction of headroom, (ceiling − current throughput) ÷ (ceiling − 1). Each step adds less percentage growth as resources run out.</p>
          <p>The inputs are illustrative. A cycle has no fixed duration, and the curves cannot predict a date or measure intelligence.</p>
        </details>
      </article>
    </div>
  </section>`
}
function wireModel(lab) {
  const form=lab.querySelector('form')
  function refresh() {
    const settings={}
    for(const [id,,,,,suffix] of factors) {
      const input = form.elements[id]
      settings[id] = input.valueAsNumber
      input.style.setProperty('--progress', (settings[id]-input.min)/(input.max-input.min)*100+'%')
      const label = input.value + suffix
      input.setAttribute('aria-valuetext',label)
      input.parentNode.querySelector('output').value = label
    }
    lab.querySelector('.sg-chart').innerHTML=chart(simulate(settings))
  }
  form.oninput=refresh
  form.querySelector('button').onclick=()=>{ form.reset(); refresh() }
  refresh()
}

export function renderSingularity(root,api) {
  const {icon}=api
  const zoomOut='<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  root.innerHTML=`<div class="sg">
    <div class="sg-toolbar">
      <div class="sg-tabs" role="group" aria-label="Singularity view">
        <button data-mode="tour" aria-pressed="true">${icon('orbit',17)}Guided tour</button>
        <button data-mode="model" aria-pressed="false">${icon('flask-conical',16)}Simulation</button>
      </div>
      <button class="sg-sources">${icon('book-open',16)}Sources</button>
    </div>
    <section class="sg-tour">
      <div class="sg-stage">
        <div class="sg-world">
          <canvas tabindex="0" role="img" aria-describedby="sg-drag"></canvas>
          <div class="sg-controls">
            <span id="sg-drag">Drag to rotate</span>
            <div>
              <button aria-label="Zoom out" title="Zoom out" data-camera="out">${zoomOut}</button>
              <button aria-label="Zoom in" title="Zoom in" data-camera="in">${icon('plus',17)}</button>
              <button aria-label="Reset view" title="Reset view" data-camera="reset">${icon('focus',16)}</button>
              <button data-camera="motion"></button>
            </div>
          </div>
        </div>
        <div class="sg-copy">
          <div aria-live="polite" aria-atomic="true" class="sg-story"></div>
          <div class="sg-actions">
            <button class="sg-back" aria-label="Previous chapter">${icon('chevron-left')}</button>
            <button class="sg-next"></button>
          </div>
        </div>
      </div>
      <nav aria-label="Tour chapters" class="sg-chapters">
        ${scenes.map((s,i)=>`<button data-index="${i}"><span>0${i+1}</span> ${s.name}</button>`).join('')}
      </nav>
    </section>
    ${simulator()}
  </div>`
  const el=root.querySelector('.sg')
  const find=s=>el.querySelector(s)
  const canvas=find('canvas')
  const renderer=buildScene(canvas)
  const lab=find('.sg-lab')
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  let paused = !api.data.profile.motion || media.matches
  let index=0, scene=0, yaw=0, pitch=0, zoom=1, time=0
  let frame=0, last=0, disposed=false, transition=0, visible=true
  const pointers=new Map()
  wireModel(lab)

  const motion=find('[data-camera=motion]')
  function motionLabel() {
    motion.title=paused?'Play animation':'Pause animation'
    motion.setAttribute('aria-label',motion.title)
    motion.innerHTML=icon(paused?'circle-play':'circle-pause',18)
  }
  function schedule() {
    if (!disposed && !frame && visible && lab.hidden && !document.hidden) frame=requestAnimationFrame(tick)
  }
  function tick(now) {
    frame=0
    if (disposed || !visible || !lab.hidden || document.hidden) return
    if (!paused && now-last<31) { schedule();return }
    if (!paused) time+=Math.min((now-last)/1000,.05)
    last=now
    let fade=1
    if (transition && !paused) {
      const t=clamp((now-transition)/610,0,1)
      if(t>=.5) scene=index
      fade = 1-.98*sin(t*Math.PI)**2
      if (t===1) transition=0
    } else scene=index
    renderer.paint(scene,time,yaw,pitch,zoom,fade)
    if (!paused) schedule()
  }
  function pause(value) {
    paused=value
    transition=0
    motionLabel()
    schedule()
  }
  function reset() {
    zoom=1; yaw=0; pitch=0
    schedule()
  }
  function changeZoom(value) {
    zoom=clamp(value,.6,1.95)
    schedule()
  }
  function chapter(i) {
    if (i!==index && !paused) transition=performance.now()
    index=i
    const s=scenes[i]
    find('.sg-story').innerHTML=`<div class="sg-kicker">0${i+1} / 05 <i></i> ${s.tag}</div><h1>${s.title}</h1><p>${s.copy}</p>`
    canvas.setAttribute('aria-label',s.alt+' Use arrow keys to rotate, plus and minus to zoom, and Home to reset.')
    find('.sg-back').hidden=i===0
    find('.sg-next').innerHTML=s.next+icon('chevron-right',17)
    for(const b of el.querySelectorAll('[data-index]')) {
      if(+b.dataset.index===i) b.setAttribute('aria-current','step')
      else b.removeAttribute('aria-current')
    }
    reset()
  }
  function mode(model) {
    find('.sg-tour').hidden=model
    lab.hidden=!model
    for(const b of el.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',(b.dataset.mode==='model')===model)
    if(!model) { renderer.resize(); schedule() }
    if(el.getBoundingClientRect().top<0) el.scrollIntoView({block:'start'})
  }
  function sources() {
    api.dialog({
      title:'Sources & context',
      body:`<div class="sg-refs">
        ${sourceList.map(([by,title,href,detail])=>`<article><small>${by}</small><a target="_blank" rel="noopener noreferrer" href="${href}">${title} ${icon('external-link',14)}</a><p>${detail}</p></article>`).join('')}
        <p>The particle scenes illustrate ideas. The simulation uses hypothetical inputs independent of these studies.</p>
      </div>`
    })
  }
  function rotate(dx,dy) {
    yaw+=dx
    pitch=clamp(pitch+dy,-1.58,1.58)
    schedule()
  }
  function span() {
    const [a,b]=pointers.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId)
    if(!old) return
    const distance=pointers.size===2 && span()
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(distance) changeZoom(zoom*span()/distance)
    else rotate((e.clientX-old.x)*.008,(e.clientY-old.y)*.008)
  }
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onwheel=e=>{
    if (!e.ctrlKey && (el.clientWidth<730 || el.clientHeight>window.innerHeight)) return
    e.preventDefault()
    changeZoom(zoom*Math.exp(-clamp(e.deltaY,-150,150)*.0016))
  }
  canvas.onkeydown=e=>{
    const controls={
      ArrowLeft:()=>rotate(-.14,0),ArrowRight:()=>rotate(.14,0),
      ArrowUp:()=>rotate(0,-.14),ArrowDown:()=>rotate(0,.14),
      '+':()=>changeZoom(zoom*1.15),'=':()=>changeZoom(zoom*1.15),'-':()=>changeZoom(zoom/1.15),Home:reset
    }
    if(Object.hasOwn(controls,e.key)) { e.preventDefault(); controls[e.key]() }
  }
  el.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.matches('[data-index]')) chapter(+b.dataset.index)
    if(b.matches('[data-mode]')) mode(b.dataset.mode==='model')
    if(b.matches('.sg-back')) chapter(Math.max(0,index-1))
    if(b.matches('.sg-next')) index===4?mode(true):chapter(index+1)
    if(b.matches('.sg-sources')) sources()
    switch(b.dataset.camera) {
      case 'in':changeZoom(zoom*1.16);break
      case 'out':changeZoom(zoom/1.16);break
      case 'reset':reset();break
      case 'motion':pause(!paused);break
    }
  }
  const resize=new ResizeObserver(()=>{
    if(canvas.clientWidth && !disposed) {renderer.resize(); schedule()}
  })
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    schedule()
  })
  const reduce=e=>{ if(e.matches)pause(true) }
  document.addEventListener('visibilitychange',schedule)
  media.addEventListener('change',reduce)
  renderer.resize()
  resize.observe(canvas)
  visibility.observe(canvas)
  motionLabel()
  chapter(0)
  api.onLeave(()=>{
    disposed=true
    cancelAnimationFrame(frame)
    resize.disconnect()
    visibility.disconnect()
    document.removeEventListener('visibilitychange',schedule)
    media.removeEventListener('change',reduce)
    pointers.clear()
  })
}
