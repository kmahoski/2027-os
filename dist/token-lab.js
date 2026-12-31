// Scores in this two-step teaching model are hand-authored. Each branch at
// step one picks a different row of logits at step two.
const examples = [
  {
    name:'Story', prompt:'The cat sat on the',
    first:[' mat',' sofa',' roof',' desk',' moon'], scores:[3.2,2.8,2.1,1.5,.4],
    next:['.',' and',' in',' beside',' while'],
    rows:[[3,2.7,2.3,1.9,1],[2.6,3.2,1.7,2,1.9],[1.7,2,2.9,.7,2.1],[2,2.1,1.9,3,1.6],[3,2.8,1.5,.2,2]],
    hint:'At temperature 1, “mat” is the favorite, yet the other choices together have more than half the probability. Turn the temperature down to make “mat” more likely.',
    follow:'A word changes what comes next. Compare the chances of “in” after “roof” and “mat” by trying both branches.'
  },
  {
    name:'Fact', prompt:'The capital of France is',
    first:[' Paris',' Lyon',' Rome',' London',' Nice'], scores:[5.2,1.8,1.5,1.2,.8],
    next:['.',',',' and',' in',' today'],
    rows:[[4.1,3.2,1.7,.3,.5],[3.6,2.8,1.4,.6,.3],[3.8,2.4,2.1,.4,1.5],[4,3,1,.5,.4],[4.1,2.6,2.5,1.1,.6]],
    hint:'Paris is the correct capital. At temperature 2, wrong answers get a larger share. A probability describes which text the model favors. It does not verify a fact.',
    follow:'Even an incorrect city can be followed by a highly probable period. Completing a sentence fluently does not correct an earlier error.'
  },
  {
    name:'Python', prompt:'for i in',
    first:[' range',' items',' data',' values',' numbers'], scores:[4.1,2.7,2.4,2.1,1.4],
    next:['(',':','[','.',' if'],
    rows:[[5.8,.9,.2,.1,-.5],[1.1,4,1.4,2.2,.5],[.1,3.5,2.5,1.8,.3],[1.3,3.8,2.3,1.9,.7],[.4,4.1,1.4,2.3,.1]],
    hint:'Try “range” and then “items”. The first usually begins a function call, while the second can stand for a collection. Watch the punctuation change on step two.',
    follow:'Punctuation can be a token. A range call usually needs an opening parenthesis, while a loop over an existing list often continues with a colon.'
  }
]
const colors=['#68e4ff','#6caaff','#9586ff','#d48cef','#f6aece']
function distribution(scores,temperature) {
  const max=Math.max(...scores)
  if(temperature===0) return scores.map((_,i)=>Number(i===scores.indexOf(max)))
  const weights=scores.map(s=>Math.exp((s-max)/temperature))
  const total=weights.reduce((a,b)=>a+b,0)
  return weights.map(w=>w/total)
}
function pick(probs,u) {
  let upper=0
  for(let i=0;i<probs.length;i++) {
    upper+=probs[i]
    if(u<upper) return i
  }
  return probs.length-1
}
const pct=p=>p===0?'0%':p<.0005?'<0.1%':p===1?'100%':p>.9995?'>99.9%':(100*p).toFixed(1)+'%'
const token=t=>t.replace(/^ /,'·')

export function renderTokenLab(root,api) {
  const {icon}=api
  root.innerHTML=`<section class="tk">
    <a href="#media" class="tk-back">${icon('chevron-left',16)}Media</a>
    <header>
      <div><h1>Next-token prediction</h1>
      <p>Adjust the odds, draw a token and see how it changes the next prediction.</p></div>
      <div class="tk-examples" role="group" aria-label="Worked example">
        ${examples.map((ex,i)=>`<button data-example="${i}">${ex.name}</button>`).join('')}
      </div>
    </header>
    <div class="tk-context">
      <div class="tk-row"><span>Context</span><span class="tk-step"></span></div>
      <div class="tk-sentence" aria-live="polite"></div>
    </div>
    <div class="tk-columns">
      <section class="tk-panel">
        <div class="tk-row"><h2>Possible next tokens</h2><span class="tk-label">Illustrative scores</span></div>
        <div class="tk-table">
          <div class="tk-head"><span>Token</span><span>Score</span><span>Probability</span></div>
          ${colors.map((color,i)=>`<button data-choice="${i}" style="--hue:${color}">
            <code></code><span class="tk-score"></span><span class="tk-track"><i></i></span><b></b>
          </button>`).join('')}
        </div>
        <p class="tk-note">Select a row to try that token. A middle dot marks a leading space.</p>
        <div class="tk-draw">
          <div class="tk-row"><h3>Random draw</h3><span class="tk-value"></span></div>
          <div class="tk-band" aria-hidden="true">
            ${colors.map(color=>`<i style="background:${color}"></i>`).join('')}
            <span hidden></span>
          </div>
          <p class="tk-result" aria-live="polite"></p>
        </div>
      </section>
      <section class="tk-panel tk-controls">
        <label class="tk-row" for="tk-temp">Temperature <output for="tk-temp"></output></label>
        <input type="range" min="0" max="2" value="1" step=".05" id="tk-temp">
        <div class="tk-presets">
          ${['0 · Greedy','1 · Default','2 · Varied'].map((label,i)=>`<button data-t="${i}">${label}</button>`).join('')}
        </div>
        <p class="tk-explain"></p>
        <p class="tk-lesson"></p>
        <div class="tk-actions">
          <button class="tk-run"></button>
          <button class="tk-continue" hidden></button>
        </div>
        <button class="tk-reset">Reset example</button>
      </section>
    </div>
    <details><summary>How do scores become probabilities?</summary>
      <p>Language models break text into tokens, which can include word fragments, spaces and punctuation. For a given context, a model produces one score, or logit, for each token in its vocabulary. This two-step example uses five hand-written scores per step. No live model is running.</p>
      <p>For a temperature T above zero, divide each score by T, take the exponential, then divide by the sum of all five exponentials. This is the softmax function. At zero, the demo takes the highest-scoring token directly.</p>
      <p class="tk-worked"></p>
      <p>Each colored interval has the width of its probability. A uniform random number from zero up to one selects the interval it lands in. The chosen token joins the context and the next step uses a new set of scores.</p>
    </details>
  </section>`
  const el=root.querySelector('.tk')
  const get=q=>el.querySelector(q), all=q=>el.querySelectorAll(q)
  const range=get('#tk-temp'), run=get('.tk-run'), next=get('.tk-continue')
  const marker=get('.tk-band span')
  let example=0, first=null, selected=null, temperature=1, probabilities, choices
  let timer=0, startFrame=0, result=null, drawing=false
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  if (!api.data.profile.motion) el.classList.add('tk-still')

  function cancel() {
    clearTimeout(timer)
    cancelAnimationFrame(startFrame)
    drawing=false
    marker.hidden=true
    selected=null
    result=null
    run.disabled=false
  }
  function renderChoice() {
    const ex=examples[example], stepTwo=first!==null
    const has=selected!==null
    get('.tk-step').textContent=stepTwo?'Step 2 of 2':'Step 1 of 2'
    get('.tk-sentence').innerHTML=ex.prompt+(stepTwo?`<span>${ex.first[first]}</span>`:'')+
      (has?`<strong style="color:${colors[selected]}">${choices[selected]}</strong>`:'<i>?</i>')
    all('[data-choice]').forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
    get('.tk-value').textContent=result===null?'':result.toFixed(4)
    get('.tk-result').textContent=drawing?'Sampling…':has?
      (result===null?(temperature===0 && probabilities[selected]===1?'Highest score':'Manual choice'):'Draw '+result.toFixed(4))+' → “'+choices[selected].trim()+'” ('+pct(probabilities[selected])+')':
      temperature===0?'At zero, the highest score wins every time.':'A wider color band gives that token a greater chance.'
    run.disabled=drawing
    run.innerHTML=icon('circle-play',18)+(drawing?'Drawing…':temperature===0?'Choose top token':has?'Draw again':'Draw a token')
    next.hidden=!has
    next.innerHTML=(stepTwo?'Start over':'Next prediction')+icon('chevron-right',16)
    next.classList.toggle('tk-primary',has)
    run.classList.toggle('tk-primary',!has)
  }
  function refresh() {
    cancel()
    const ex=examples[example]
    const scores=first===null?ex.scores:ex.rows[first]
    choices=first===null?ex.first:ex.next
    probabilities=distribution(scores,temperature)
    all('[data-example]').forEach((b,i)=>b.setAttribute('aria-pressed',i===example))
    all('[data-t]').forEach((b,i)=>b.setAttribute('aria-pressed',i===temperature))
    range.value=temperature
    range.style.setProperty('--offset',50*temperature+'%')
    get('output').value=temperature.toFixed(2)
    get('.tk-explain').textContent=temperature===0?'Greedy decoding always takes the highest score.':temperature===1?'At 1, the scores go directly into softmax. Higher scores receive more probability.':temperature<1?'Lower temperatures amplify score differences. The favorite gets a larger share.':'Higher temperatures flatten the distribution. Less likely tokens get a larger share.'
    get('.tk-lesson').textContent=first===null?ex.hint:ex.follow
    const bands=all('.tk-band i')
    all('[data-choice]').forEach((b,i)=>{
      b.querySelector('code').textContent=token(choices[i])
      b.querySelector('.tk-score').textContent=scores[i].toFixed(1)
      b.querySelector('b').textContent=pct(probabilities[i])
      b.querySelector('i').style.width=bands[i].style.width=probabilities[i]*100+'%'
      b.setAttribute('aria-label','Try “'+choices[i].trim()+'”, score '+scores[i]+', probability '+pct(probabilities[i]))
    })
    const best=scores.indexOf(Math.max(...scores))
    const total=temperature===0?1:scores.reduce((n,v)=>n+Math.exp((v-scores[best])/temperature),0)
    get('.tk-worked').textContent=temperature===0?'The largest score here is '+scores[best]+'. Greedy decoding picks “'+choices[best].trim()+'”.':
      'For this example, subtract the highest score ('+scores[best]+') from each score before exponentiating. This keeps the probabilities identical. At T = '+temperature.toFixed(2)+', the top token’s weight is exp(0) = 1 and all weights sum to '+total.toFixed(4)+'. So “'+choices[best].trim()+'” gets 1 ÷ '+total.toFixed(4)+' ≈ '+pct(probabilities[best])+'.'
    renderChoice()
  }
  function draw() {
    cancel()
    if(temperature===0) {
      selected=probabilities.indexOf(1)
      renderChoice()
      return
    }
    const u=Math.random()
    drawing=true
    renderChoice()
    marker.hidden=false
    marker.style.transition='none'
    marker.style.left='0%'
    function finish() {
      result=u
      drawing=false
      selected=pick(probabilities,u)
      renderChoice()
    }
    if(reduce.matches || !api.data.profile.motion) {
      marker.style.left=u*100+'%'
      finish()
    } else {
      marker.getBoundingClientRect()
      startFrame=requestAnimationFrame(()=>{
        marker.style.transition='left .72s cubic-bezier(.13,.77,.18,1)'
        marker.style.left=u*100+'%'
        timer=setTimeout(finish,725)
      })
    }
  }
  function reset() {
    first=null
    temperature=1
    refresh()
  }
  range.oninput=()=>{temperature=range.valueAsNumber;refresh()}
  run.onclick=draw
  next.onclick=()=>{
    first=first===null?selected:null
    refresh()
    run.focus({preventScroll:true})
    if(get('.tk-context').getBoundingClientRect().top<0) get('.tk-context').scrollIntoView({block:'start'})
  }
  get('.tk-reset').onclick=reset
  all('[data-choice]').forEach((b,i)=>b.onclick=()=>{cancel();selected=i;renderChoice()})
  all('[data-t]').forEach((b,i)=>b.onclick=()=>{temperature=i;refresh()})
  all('[data-example]').forEach((b,i)=>b.onclick=()=>{example=i;reset()})
  refresh()
  api.onLeave(cancel)
}
