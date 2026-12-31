const UNSEAL = '2027-12-31'
const categories = ['Creation', 'Discovery', 'Experience', 'Experiment', 'Reflection']
const monthName = new Intl.DateTimeFormat('en', { month: 'short' })
const formatDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const asPhoto = entry => /^data:image\/(?:png|jpe?g|webp|gif|avif);base64,/i.test(entry.photo || '')
const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9" fill="currentColor" stroke="none"/>`
const art = (view, content) => `<svg viewBox="0 0 ${view}" class="reflect-art" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".95" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`

// Line drawings share the angular vocabulary of the year dial.
const letter = art('180 180', `
  <circle cx="90" cy="90" r="75" opacity=".28" stroke-dasharray="1 5"/>
  <circle cx="90" cy="90" r="62" opacity=".29"/>
  <g transform="rotate(-17 90 90)">
    <rect x="46" y="61" width="88" height="58" rx="4" fill="#112237"/>
    <path d="M47 63 90 95 133 63M47 116 79 87M133 116 101 87"/>
    <circle cx="90" cy="94" r="11" fill="#112237"/>
    ${star(90, 94, .68)}
  </g>
  ${star(46, 47, 1)}${star(132, 135, .88)}${star(159, 76, .52)}
`)
const nova = art('180 180', `
  <circle cx="90" cy="90" r="72" stroke-dasharray="1 4" opacity=".4"/>
  ${Array.from({length: 9}, (_, i) => `<ellipse cx="90" cy="90" rx="22" ry="64" transform="rotate(${20 * i} 90 90)" opacity=".66"/>`).join('')}
  ${star(90, 90, 2.1)}${star(149, 50, .8)}${star(41, 142, .8)}
`)
const museum = art('240 106', `
  <path d="M8 99h224M37 94h166M53 90V58a17 17 0 0 1 34 0v32M153 90V58a17 17 0 0 1 34 0v32" opacity=".6"/>
  <path d="M94 90V42a26 26 0 1 1 52 0v48M99 90V42a21 21 0 1 1 42 0v48M94 42h5M141 42h5"/>
  <path d="M49 90h40M152 90h39M91 90h58M110 89v-9h20v9M106 76h28M110 80l-4-4M130 80l4-4"/>
  <circle cx="120" cy="51" r="16" stroke-dasharray="1 4"/>
  ${star(120,51,1.4)}${star(70,66,.65)}${star(170,66,.65)}${star(37,33,.6)}${star(197,23,.8)}${star(209,50,.4)}
`)

function writeCapsule(api) {
  const capsule = api.data.capsule
  const available = api.today() >= UNSEAL
  const dialog = api.dialog({
    title: available ? 'A letter about your year' : 'A letter to your future self',
    body: `
      <div class="reflect-letter">
        <label for="reflect-message">${available ? 'What would you like to remember about 2027?' : 'What would you like to remember on December 31, 2027?'}</label>
        <textarea required rows="8" maxlength="20000" id="reflect-message" name="message" placeholder="Dear future me…">${api.escape(capsule?.message || '')}</textarea>
        ${available ? '' : `<label class="reflect-seal"><input type="checkbox" name="seal"> Seal until December 31, 2027</label>
        <p>Once sealed, you can’t read or edit this letter in the app until that date. The seal uses your device clock. It doesn’t encrypt your letter.</p>`}
      </div>`,
    submit: available ? 'Save letter' : 'Save draft',
    onSubmit(form) {
      const message = String(form.get('message') || '').trim()
      if (!message) {
        const input = dialog.querySelector('#reflect-message')
        input.setCustomValidity('Write a message before saving.')
        input.oninput = () => input.setCustomValidity('')
        input.reportValidity()
        return false
      }
      const sealed = form.has('seal')
      api.data.capsule = {message, saved: api.today(), sealed}
      api.save()
      api.render()
      api.toast(sealed ? 'Letter sealed until December 31, 2027' : available ? 'Letter saved' : 'Draft saved')
    }
  })
  if (available) return
  dialog.querySelector('[name="seal"]').onchange = event => {
    const submit = dialog.querySelector('button[type="submit"]')
    if (submit) submit.textContent = event.target.checked ? 'Seal letter' : 'Save draft'
  }
}

function viewEntry(api, entry) {
  const e = api.escape
  api.dialog({
    title: entry.title || entry.category,
    body: `<article class="reflect-detail">
      <p>${formatDate(entry.date)} · ${e(entry.category)}${entry.friday ? ' · Friday chapter' : ''}</p>
      ${asPhoto(entry) ? `<img src="${e(entry.photo)}" alt="${e(entry.title || 'Entry photograph')}">` : ''}
      <div>${e(entry.text || '')}</div>
    </article>`,
    submit: 'Edit entry',
    onSubmit() { setTimeout(() => api.openEntry(entry.date, entry, entry.friday), 0) }
  })
}

function renderMuseum(el, api, entries) {
  const {icon, escape: e} = api
  el.innerHTML = `
    <div class="reflect-heading">
      <h2 id="reflect-museum-heading">Museum of 2027</h2>
      ${entries.length ? `<div class="reflect-tools">
        <label class="reflect-search">${icon('search', 17)}<input type="search" placeholder="Search entries" aria-label="Search entries"></label>
        <label class="reflect-filter"><select aria-label="Filter by category">
          <option value="">All categories</option>${categories.map(c => `<option>${c}</option>`).join('')}
        </select></label>
        <button class="btn" data-add>${icon('plus',17)} Add entry</button>
      </div>` : ''}
    </div>
    ${entries.length ? '<div class="reflect-grid"></div>' : `<div class="panel reflect-empty">
      ${museum}
      <h3>What will you remember?</h3>
      <p>Your notes, photographs and Friday chapters will appear here.</p>
      <button class="btn primary" data-add>${icon('plus',17)} Add entry</button>
    </div>`}`
  el.querySelector('[data-add]').onclick = () => api.openEntry(api.selected)
  if (!entries.length) return

  const grid = el.querySelector('.reflect-grid')
  const search = el.querySelector('input')
  const filter = el.querySelector('select')
  const show = () => {
    const term = search.value.toLocaleLowerCase().trim()
    const results = entries.filter(item =>
      (!filter.value || item.category === filter.value) &&
      [item.title, item.text, item.category, formatDate(item.date)].join(' ').toLocaleLowerCase().includes(term)
    )
    grid.innerHTML = results.length ? results.map(item => `
      <button type="button" class="panel reflect-piece">
        ${asPhoto(item) ? '<img loading="lazy" alt="">' : ''}
        <span class="reflect-copy">
          <span class="eyebrow">${e(item.category)}</span>
          ${item.title ? `<strong>${e(item.title)}</strong>` : ''}
          ${item.text ? `<span class="reflect-excerpt">${e(item.text)}</span>` : ''}
          <span class="reflect-date">${formatDate(item.date)}${item.friday ? ' · Friday chapter' : ''}</span>
        </span>
      </button>`).join('') : `<div class="panel reflect-empty">
        <p role="status">No entries match these filters.</p><button class="btn">Clear filters</button>
      </div>`
    if (!results.length) grid.querySelector('button').onclick = () => {
      search.value = filter.value = ''
      show()
      search.focus()
    }
    grid.querySelectorAll('.reflect-piece').forEach((btn, i) => {
      const image = btn.querySelector('img')
      if (image) image.src = results[i].photo
      btn.onclick = () => viewEntry(api, results[i])
    })
  }
  filter.onchange = search.oninput = show
  show()
}

function renderWrapped(root, api, entries) {
  const {icon, escape: e} = api
  const done = api.data.missions.filter(m => m.done)
  const fridays = new Set(entries.filter(item => item.friday).map(item => item.date)).size
  const totals = Array(12).fill(0)
  entries.forEach(item => totals[Number(item.date.slice(5, 7)) - 1]++)
  const peak = Math.max(1, ...totals)
  const vision = api.data.plan?.vision
  const available = api.today() >= UNSEAL
  const counts = categories.map(category => [category, entries.filter(item => item.category === category).length])
    .filter(([,count]) => count).sort((a,b) => b[1] - a[1])
  const slides = [
    `<span class="eyebrow">Your year in entries</span>
     <h2>${plural(new Set(entries.map(x => x.date)).size,'day')} recorded</h2>
     <p>${plural(entries.length, 'entry', 'entries')} · ${fridays} of 53 Friday chapters · ${plural(done.length, 'mission')} completed</p>
     <div class="reflect-chart">${totals.map((n,i) => `<div>
        <span>${n || ''}</span><i style="height:${2 + n / peak * 92}px"></i>
        <span>${monthName.format(new Date(2027, i, 1))}</span></div>`).join('')}</div>`,
    `<span class="eyebrow">Your museum</span><h2>${entries.length ? 'What you collected' : 'A gallery in the making'}</h2>
     <div class="reflect-totals">${counts.map(([category,count]) => `<div>
       <span>${category}</span><i><b style="width:${100 * count / entries.length}%"></b></i><strong>${count}</strong></div>`).join('') ||
       '<p>Add your first entry to see the mix of creations, discoveries and experiences you captured.</p>'}</div>`,
    ...[0,1,2,3].flatMap(i => {
      const group = entries.filter(item => Math.floor((Number(item.date.slice(5,7)) - 1) / 3) === i)
      if (!group.length) return []
      const featured = group.find(asPhoto) || group[0]
      return [`<span class="eyebrow">${['January – March','April – June','July – September','October – December'][i]} · ${plural(group.length,'entry','entries')}</span>
        ${asPhoto(featured) ? `<img class="reflect-featured" src="${e(featured.photo)}" alt="">` : ''}
        <h2>${e(featured.title || featured.category)}</h2>
        <p>${formatDate(featured.date)}</p>
        <blockquote>${e(featured.text || '')}</blockquote>
        <button class="btn" data-view="${entries.indexOf(featured)}">View entry</button>`]
    }),
    `<span class="eyebrow">Your missions</span><h2>${done.length} of ${api.data.missions.length} complete</h2>
     ${vision ? `<blockquote>“${e(vision)}”</blockquote>` : ''}
     <div class="reflect-done">${done.map(m => `<div>${icon('check',16)}${e(m.title)}</div>`).join('') ||
       '<p>Completed missions from Plan will appear here.</p>'}</div>`
  ]
  let index = 0
  root.innerHTML = `<div class="page-heading"><div><span class="eyebrow">${available ? 'Your retrospective' : 'Retrospective preview'}</span><h1>2027 Wrapped</h1></div>
    <button class="btn" data-close>${icon('x',16)} Close</button></div>
    <div class="panel reflect-stories">
      <div class="reflect-story" aria-live="polite"></div>
      <div class="reflect-controls">
        <button class="btn" data-prev>Previous</button>
        <span></span>
        <button class="btn primary" data-next>Next</button>
      </div>
    </div>`
  const back = root.querySelector('[data-prev]')
  const next = root.querySelector('[data-next]')
  const stage = root.querySelector('.reflect-story')
  function show() {
    stage.innerHTML = slides[index]
    const view = stage.querySelector('[data-view]')
    if (view) view.onclick = () => viewEntry(api, entries[Number(view.dataset.view)])
    root.querySelector('.reflect-controls span').textContent = (index+1) + ' / ' + slides.length
    back.disabled = index === 0
    next.textContent = index === slides.length - 1 ? 'Finish' : 'Next'
    root.querySelector('.page-heading').scrollIntoView({block:'nearest'})
  }
  back.onclick = () => { if (index > 0) { index--; show() } }
  next.onclick = () => { if (++index < slides.length) show(); else api.render() }
  root.querySelector('[data-close]').onclick = () => api.render()
  show()
}

export function renderReflect(root, api) {
  const {data, icon, escape: e} = api
  const entries = data.entries.slice().sort((a,b) => b.date.localeCompare(a.date))
  const capsule = data.capsule
  const available = api.today() >= UNSEAL
  const locked = capsule?.sealed && !available
  const countdown = Math.ceil((Date.parse(UNSEAL) - Date.parse(api.today())) / 86400000)
  const action = capsule?.sealed ? 'Read letter' : capsule?.message ? (available ? 'Edit letter' : 'Edit draft') : 'Write a letter'
  root.innerHTML = `
    <div class="page-heading"><div>
      <span class="eyebrow">Year in review</span><h1>Reflect</h1>
      <p>Revisit your memories and write to your future self.</p>
    </div></div>
    <section class="reflect-highlights" aria-label="Retrospectives">
      <div class="panel reflect-card">
        ${letter}
        <h2>Time capsule</h2>
        <p>${locked ? 'Sealed on ' + formatDate(capsule.saved) + '. Opens December 31, 2027.' :
          available && capsule?.sealed ? 'Your letter is ready to open.' :
          available ? 'Capture the end of your year.' : 'A letter for December 31, 2027.'}</p>
        ${locked ? `<span class="reflect-locked">${icon('lock-keyhole',16)} ${plural(countdown,'day')} until opening</span>` :
        `<button class="btn" data-letter>${icon(capsule?.sealed ? 'mail-open' : 'mail',17)} ${action}</button>`}
      </div>
      <div class="panel reflect-card">
        ${nova}
        <h2>2027 Wrapped</h2>
        <p>${available ? 'Your full year in moments and milestones.' : 'A retrospective that grows with your year.'}</p>
        <button class="btn" data-wrap>${icon('sparkles',17)} ${available ? 'Open Wrapped' : 'Preview Wrapped'}</button>
      </div>
    </section>
    <section class="reflect-museum" aria-labelledby="reflect-museum-heading"></section>`
  const open = root.querySelector('[data-letter]')
  if (open) open.onclick = () => {
    if (!capsule?.sealed) return writeCapsule(api)
    api.dialog({
      title: 'A letter from your past self',
      body: `<article class="reflect-detail"><p>Sealed on ${formatDate(capsule.saved)}</p><div>${e(capsule.message)}</div></article>`,
      submit: 'Done',
      onSubmit() {}
    })
  }
  root.querySelector('[data-wrap]').onclick = () => renderWrapped(root, api, entries)
  renderMuseum(root.querySelector('.reflect-museum'), api, entries)
}
