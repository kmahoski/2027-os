// Each month has two hand-drawn paths. On small screens the constellation
// folds into six arcs, keeping adjacent Fridays far enough apart to tap.
const sky = [
  [[168,101], [38,95], [86,62], [149,70], [188,25], [243,40]],
  [[369,52], [300,88], [367,107], [428,69], [491,87]],
  [[608,95], [558,64], [610,27], [678,45], [719,92]],
  [[854,23], [776,113], [839,66], [912,75], [965,39], [1015,68]],
  [[952,197], [1048,126], [989,158], [923,131], [868,174]],
  [[748,144], [810,211], [754,189], [693,155], [635,182]],
  [[564,196], [581,137], [513,147], [469,205], [401,193], [359,151]],
  [[183,196], [288,162], [241,121], [165,151], [101,143]],
  [[87,299], [40,189], [80,249], [150,232], [202,282]],
  [[352,310], [266,283], [314,226], [374,242], [435,297], [506,308]],
  [[620,318], [553,266], [626,242], [685,294], [750,312]],
  [[916,307], [815,274], [881,229], [933,264], [980,250], [1048,294]]
]
const narrow = [
  [[105,78], [20,62], [53,39], [95,51], [130,20], [174,32]],
  [[255,22], [210,63], [254,76], [289,46], [331,55]],
  [[270,158], [337,105], [301,130], [259,110], [217,135]],
  [[116,158], [171,106], [132,129], [91,110], [49,123], [20,158]],
  [[88,233], [40,199], [85,186], [120,216], [158,194]],
  [[210,178], [215,213], [260,188], [300,216], [340,189]],
  [[276,308], [335,262], [296,279], [257,246], [216,272], [183,243]],
  [[165,316], [147,286], [102,271], [62,300], [20,265]],
  [[54,399], [20,340], [70,367], [107,322], [147,356]],
  [[248,389], [189,360], [222,325], [261,353], [298,332], [338,364]],
  [[302,466], [335,419], [293,405], [261,445], [218,431]],
  [[154,474], [170,407], [130,440], [94,424], [54,450], [20,431]]
]
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const fridays = Array.from({ length: 53 }, (_, i) => {
  const date = new Date(Date.UTC(2027, 0, 1 + i * 7))
  const month = date.getUTCMonth(), day = date.getUTCDate()
  return {
    index: i, number: String(i + 1).padStart(2, '0'), iso: date.toISOString().slice(0,10),
    month, day, label: 'Friday, ' + months[month] + ' ' + day,
    short: months[month].slice(0, 3) + ' ' + day
  }
})
const prompts = [
  'Which small moment would you like to keep?',
  'What surprised you this week?',
  'Who made a difference in your week?',
  'What did you learn about yourself?',
  'What would you like to do again?',
  'What made you pause and look closer?',
  'What did you make time for this week?',
  'Which conversation stayed with you?',
  'What felt a little easier this week?',
  'What are you proud of trying?',
  'What brought you a moment of stillness?',
  'If this week were a photograph, what would be in it?'
]
function prompt(i) {
  if (i === 0) return 'What are you hoping for as 2027 begins?'
  if (i === 52) return 'What will you carry with you from 2027?'
  return prompts[(i - 1) % prompts.length]
}

function lines(points, width, height, size) {
  const pairs = points.flatMap(month => month.slice(1))
  return `<svg class="remember-lines remember-${size}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="${pairs.join(' ')}" fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
  </svg>`
}
function position(month, i) {
  const [x, y] = sky[month][i], [mx, my] = narrow[month][i]
  const align = x => x < .19 ? '-15%' : x > .81 ? '-85%' : '-50%'
  return `--x:${x / 1080 * 100}%;--y:${y / 345 * 100}%;--mx:${mx / 360 * 100}%;--my:${my / 490 * 100}%;--align:${align(x/1080)};--malign:${align(mx/360)}`
}

let view = 'sky'
export function renderRemember(root, api) {
  const { escape, icon } = api
  const entries = new Map(api.data.entries.filter(e => e.friday).map(e => [e.date, e]))
  let index = fridays.findIndex(d => d.iso >= api.selected)
  if (index < 0) index = 52
  const count = entries.size
  root.innerHTML = `
    <section class="remember">
      <div class="page-heading">
        <div>
          <span class="eyebrow">Remember</span>
          <h1>53 Fridays</h1>
          <p>Every Friday in 2027 has a star. Choose one to write its chapter.</p>
        </div>
        <div class="tab-switch" role="group" aria-label="Journal view">
          <button data-view="sky">${icon('sparkles', 16)} Constellation</button>
          <button data-view="list">${icon('menu', 16)} List</button>
        </div>
      </div>
      <div class="remember-navigation"></div>
      <div class="remember-key">
        <span><i></i> Selected</span><span><i></i> Written</span>
        <span>${count} of 53 chapters written</span>
      </div>
      <section class="remember-card panel">
        <div class="remember-date">
          <div class="remember-controls">
            <button class="icon-btn" data-step="-1" aria-label="Previous Friday">${icon('chevron-left')}</button>
            <span class="eyebrow"></span>
            <button class="icon-btn" data-step="1" aria-label="Next Friday">${icon('chevron-right')}</button>
          </div>
          <select aria-label="Choose a Friday">
            ${fridays.map(day => `<option value="${day.iso}">${day.label}</option>`).join('')}
          </select>
        </div>
        <article class="remember-preview" aria-live="polite" aria-atomic="true"></article>
        <button class="btn primary"></button>
      </section>
    </section>`
  const page = root.querySelector('.remember')
  const nav = page.querySelector('.remember-navigation')
  const date = page.querySelector('select')
  const edit = page.querySelector('.remember-card .primary')
  const preview = page.querySelector('.remember-preview')
  const number = page.querySelector('.remember-controls span')

  function renderButton(day, i) {
    const written = entries.has(day.iso)
    const classes = view === 'sky' ? 'remember-star' : 'remember-day'
    const style = view === 'sky' ? position(day.month, i + 1) + ';--size:' + [9, 7, 8, 11, 7, 9, 6][day.index % 7] + 'px' : ''
    return `<button class="${classes}${written ? ' is-written' : ''}" data-friday="${day.index}" style="${style}"
      aria-label="Chapter ${day.number}, ${day.label}${written ? ', written' : ''}">
      ${view === 'sky' ? `
        <span class="remember-light"></span>
        <span class="remember-tooltip" aria-hidden="true">${day.number} · ${day.short}</span>` : day.day}
    </button>`
  }

  function showView() {
    for (const b of page.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === view)
    const groups = months.map((name, m) => {
      const buttons = fridays.filter(d => d.month === m).map(renderButton).join('')
      if (view === 'list') return `<div class="remember-group"><span>${name}</span>${buttons}</div>`
      return `<span class="remember-month" style="${position(m, 0)}">${name.slice(0,3)}</span>${buttons}`
    })
    nav.innerHTML = view === 'list'
      ? `<div class="remember-list panel">${groups.join('')}</div>`
      : `<div class="remember-map">${lines(sky,1080,345,'wide')}${lines(narrow,360,490,'narrow')}${groups.join('')}</div>`
    update()
  }

  function update() {
    const day = fridays[index]
    const entry = entries.get(day.iso)
    for (const button of nav.querySelectorAll('[data-friday]')) {
      const selected = +button.dataset.friday === index
      button.setAttribute('aria-pressed', selected)
      button.tabIndex = selected ? 0 : -1
    }
    date.value = day.iso
    number.textContent = 'Chapter ' + day.number
    page.querySelector('[data-step="-1"]').disabled = index === 0
    page.querySelector('[data-step="1"]').disabled = index === 52
    preview.innerHTML = entry ? `
      ${entry.photo ? `<img src="${escape(entry.photo)}" alt="Chapter photo">` : ''}
      <div><h2>${escape(entry.title || day.label)}</h2><p>${escape(entry.text.slice(0, 500))}</p></div>`
      : `<h2 class="remember-prompt">${prompt(index)}</h2>`
    edit.innerHTML = entry ? icon('pencil', 17) + ' Edit chapter' : icon('pen-line', 17) + ' Write chapter'
  }

  function choose(next, focus = false) {
    index = Math.max(0, Math.min(52, next))
    api.selected = fridays[index].iso
    update()
    if (focus) nav.querySelector('[aria-pressed="true"]').focus()
  }

  for (const button of page.querySelectorAll('[data-view]')) {
    button.onclick = () => { view = button.dataset.view; showView() }
  }
  for (const button of page.querySelectorAll('[data-step]')) {
    button.onclick = () => choose(index + Number(button.dataset.step))
  }
  nav.onclick = event => {
    const button = event.target.closest('[data-friday]')
    if (button) choose(Number(button.dataset.friday), true)
  }
  nav.onkeydown = event => {
    const keys = {ArrowRight: index+1, ArrowDown: index+1, ArrowLeft: index-1, ArrowUp: index-1, Home: 0, End: 52}
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault()
      choose(keys[event.key], true)
    }
  }
  date.onchange = () => choose(date.selectedIndex)
  edit.onclick = () => {
    const iso = fridays[index].iso
    api.selected = iso
    api.openEntry(iso, entries.get(iso) || null, true)
  }
  showView()
}
