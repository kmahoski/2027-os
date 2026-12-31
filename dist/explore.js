const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const schedules = { 127: 'Every day', 31: 'Weekdays', 96: 'Weekends' }
const blank = () => ({ name: 'Reading', minutes: 30, mask: 127 })

// Jan 1, 2027 is a Friday. Compute actual calendar totals without time zone conversions.
function project({ mask, minutes }) {
  let weekday = 4, sessions = 0
  const totals = [0]
  for (const length of [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]) {
    for (let d = 0; d < length; d++) {
      if (mask & (1 << weekday)) sessions++
      weekday = (weekday + 1) % 7
    }
    totals.push(sessions * minutes)
  }
  const weekly = days.filter((_, i) => mask & (1 << i)).length * minutes
  return { totals, sessions, weekly, time: sessions * minutes }
}

function duration(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60
  return [h && h.toLocaleString('en-US') + 'h', m && m + 'm'].filter(Boolean).join(' ') || '0m'
}

function schedule(mask) {
  return schedules[mask] || days.filter((_, i) => mask & (1 << i)).map(day => day.slice(0, 3)).join(', ')
}

function chart(result, comparison) {
  const peak = Math.max(result.time, comparison?.time || 0) / 60
  const scale = 10 ** Math.floor(Math.log10(peak / 4))
  const step = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * scale * 4 >= peak) * scale
  const height = time => time / (step * 4 * 60) * 100
  const path = data => 'M' + data.totals.map((t, i) => (100 * i) + ',' + (200 - height(t) * 2)).join(' L')
  const line = path(result)
  return `
    ${[0, 1, 2, 3, 4].map(i => `<div class="explore-rule" style="bottom:${i * 25}%"><span>${+(step * i).toFixed(3)}h</span></div>`).join('')}
    <svg class="explore-plot" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="explore-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="currentColor" stop-opacity=".26"/>
        <stop offset="1" stop-color="currentColor" stop-opacity=".015"/>
      </linearGradient></defs>
      <path d="${line} L1200,200 Z" fill="url(#explore-gradient)"/>
      <path d="${line}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2.5"/>
      ${comparison ? `<path d="${path(comparison)}" fill="none" stroke="var(--explore-blue)" vector-effect="non-scaling-stroke" stroke-width="2" stroke-dasharray="5 5"/>` : ''}
    </svg>
    <span class="explore-dot" style="bottom:${height(result.time)}%"></span>
    ${months.map((month, i) => {
      const current = result.totals[i + 1]
      const other = comparison?.totals[i + 1]
      return `<button type="button" class="explore-point" aria-label="End of ${month}, ${duration(current)}${other ? ', compared with ' + duration(other) : ''}">
        <span class="explore-month">${month.slice(0, 3)}</span>
        <span class="explore-dot" style="bottom:${height(current)}%"></span>
        <span class="explore-tip">${month}<strong>${duration(current)}</strong>${other ? `<b>${duration(other)}</b>` : ''}</span>
      </button>`
    }).join('')}`
}

export function renderExplore(root, api) {
  const { escape, icon } = api
  const state = api.data.explore ??= {}
  const saved = state.saved ??= []
  let current = blank(), editing = null, baseline = null, previous = null
  const find = selector => root.querySelector(selector)

  function draw() {
    const rows = saved.map(item => ({ ...item, ...project(item) })).sort((a, b) => b.time - a.time)
    root.innerHTML = `
      <div class="page-heading"><div><span class="eyebrow">Time simulator</span>
        <h1>Explore</h1><p>See how a few minutes a day add up over 2027.</p>
      </div></div>
      <div class="explore-layout">
        <form class="panel explore-form">
          <h2>${editing ? 'Edit scenario' : 'Your routine'}</h2>
          <div class="field">
            <label for="explore-name">Activity</label>
            <input id="explore-name" maxlength="60" required autocomplete="off" placeholder="e.g. Reading" value="${escape(current.name)}">
          </div>
          <div>
            <div class="explore-between">
              <label for="explore-time">Minutes per session</label>
              <input id="explore-time" type="number" inputmode="numeric" min="1" max="240" step="1" required value="${current.minutes}">
            </div>
            <input type="range" class="explore-range" min="1" max="240" step="1" aria-label="Minutes per session slider" value="${current.minutes}">
          </div>
          <div>
            <span id="explore-repeat">Repeat on</span>
            <div class="explore-days" role="group" aria-labelledby="explore-repeat">
              ${days.map((day, i) => `<button type="button" data-bit="${1 << i}" aria-label="${day}" title="${day}">${day[0]}</button>`).join('')}
            </div>
            <div class="explore-presets">
              ${[127, 31, 96].map(mask => `<button type="button" data-mask="${mask}">${schedules[mask]}</button>`).join('')}
            </div>
          </div>
          <div class="explore-actions">
            ${editing ? '<button type="button" class="btn explore-cancel">Cancel</button>' : ''}
            <button type="submit" class="btn primary">${editing ? icon('check') + ' Save changes' : icon('plus') + ' Save scenario'}</button>
          </div>
        </form>
        <section class="panel explore-results">
          <div class="explore-caption">${icon('clock-3', 16)} Projected time in 2027</div>
          <div aria-live="polite" aria-atomic="true" class="explore-summary"></div>
          <div class="explore-chart" role="group" aria-label="Cumulative hours at the end of each month"></div>
          <div class="explore-legend">
            <span class="explore-key"></span>
            ${saved.length ? `<label for="explore-compare">Compare with</label>
              <select id="explore-compare"><option value="">None</option>
                ${rows.map(item => `<option value="${escape(item.id)}" ${item.id === baseline ? 'selected' : ''}>${escape(item.name)} · ${item.minutes} min · ${schedule(item.mask)}</option>`).join('')}
              </select>` : '<span class="explore-hint">Monthly totals are cumulative</span>'}
          </div>
        </section>
      </div>
      <section class="panel explore-saved">
        <h2>Saved scenarios</h2>
        ${rows.length ? rows.map(item => `
          <div class="explore-row" data-id="${escape(item.id)}">
            <div><h3>${escape(item.name)}</h3><p>${schedule(item.mask)} · ${item.minutes} min · ${item.sessions} sessions</p></div>
            <div class="explore-track"><div style="width:${100 * item.time / rows[0].time}%"></div></div>
            <strong>${duration(item.time)}</strong>
            <div class="explore-tools">
              <button class="icon-btn" type="button" data-action="edit" title="Edit" aria-label="Edit ${escape(item.name)}">${icon('pencil', 16)}</button>
              <button class="icon-btn" type="button" data-action="delete" title="Delete" aria-label="Delete ${escape(item.name)}">${icon('trash-2', 16)}</button>
            </div>
          </div>`).join('') : '<p>Save your first routine to compare it with another schedule.</p>'}
      </section>`

    const form = find('.explore-form')
    const name = find('#explore-name')
    const time = find('#explore-time')
    const slider = find('.explore-range')
    name.oninput = () => {
      current.name = name.value
      name.setCustomValidity(name.value.trim() ? '' : 'Enter an activity.')
      updateName()
    }
    time.oninput = () => {
      if (!time.validity.valid) return
      current.minutes = time.valueAsNumber
      slider.value = time.value
      update()
    }
    slider.oninput = () => {
      current.minutes = slider.valueAsNumber
      time.value = slider.value
      update()
    }
    form.onclick = event => {
      const button = event.target.closest('button')
      if (!button) return
      if (button.matches('.explore-cancel')) {
        endEdit()
        draw()
      } else if (button.dataset.bit || button.dataset.mask) {
        const mask = Number(button.dataset.mask) || (current.mask ^ Number(button.dataset.bit))
        if (!mask) return api.toast('Choose at least one day.')
        current.mask = mask
        update()
      }
    }
    form.onsubmit = event => {
      event.preventDefault()
      const name = current.name.trim()
      if (!name) {
        find('#explore-name').focus()
        return api.toast('Enter an activity.')
      }
      const duplicate = saved.find(item => item.id !== editing && item.name.toLowerCase() === name.toLowerCase() && item.mask === current.mask && item.minutes === current.minutes)
      if (duplicate) return api.toast('This scenario is already saved.')
      const item = { ...current, id: editing || crypto.randomUUID(), name }
      if (editing) {
        Object.assign(saved.find(s => s.id === editing), item)
        endEdit()
        api.toast('Scenario updated')
      } else {
        saved.push(item)
        baseline ??= item.id
        current.name = name
        api.toast(saved.length === 1 ? 'Scenario saved. Change your routine to compare.' : 'Scenario saved')
      }
      api.save()
      draw()
    }
    const compare = find('#explore-compare')
    if (compare) compare.onchange = () => {
      baseline = compare.value || null
      update()
    }
    find('.explore-saved').onclick = event => {
      const button = event.target.closest('[data-action]')
      if (!button) return
      const id = button.closest('[data-id]').dataset.id
      const item = saved.find(s => s.id === id)
      if (button.dataset.action === 'edit') {
        if (!editing) previous = { current, baseline }
        editing = baseline = id
        current = { name: item.name, minutes: item.minutes, mask: item.mask }
        draw()
        find('.explore-form').scrollIntoView({ block: 'center' })
        find('#explore-name').focus({ preventScroll: true })
        return
      }
      api.dialog({
        title: 'Delete scenario?',
        body: `<p>Remove “${escape(item.name)}” from your saved scenarios?</p>`,
        submit: 'Delete',
        onSubmit() {
          if (editing === id) endEdit()
          if (baseline === id) baseline = null
          if (previous?.baseline === id) previous.baseline = null
          saved.splice(saved.indexOf(item), 1)
          api.save()
          draw()
          api.toast('Scenario deleted')
        }
      })
    }
    update()
  }

  function endEdit() {
    current = previous.current
    baseline = previous.baseline
    previous = editing = null
  }

  function updateName() {
    const key = find('.explore-key')
    key.textContent = current.name.trim() || 'Your routine'
    key.title = key.textContent
  }

  function update() {
    const result = project(current)
    const item = saved.find(s => s.id === baseline)
    const comparison = item && project(item)
    const difference = item ? result.time - comparison.time : 0
    const delta = difference ? duration(Math.abs(difference)) + (difference > 0 ? ' more' : ' less') : 'Same total'
    find('.explore-range').style.setProperty('--progress', ((current.minutes - 1) / 239 * 100) + '%')
    root.querySelectorAll('[data-bit]').forEach(b => b.setAttribute('aria-pressed', !!(current.mask & +b.dataset.bit)))
    root.querySelectorAll('[data-mask]').forEach(b => b.setAttribute('aria-pressed', current.mask === +b.dataset.mask))
    find('.explore-summary').innerHTML = `
      <div><strong>${duration(result.time)}</strong>${item ? `<span>${delta}</span>` : ''}</div>
      <p>${result.sessions} sessions · ${duration(result.weekly)} per week</p>`
    find('.explore-chart').innerHTML = chart(result, comparison)
    find('.explore-legend').classList.toggle('explore-comparing', !!item)
    updateName()
  }
  draw()
}
