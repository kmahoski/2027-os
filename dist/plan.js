const chapters = ['Jan – Mar', 'Apr – Jun', 'Jul – Sep', 'Oct – Dec'];
const dates = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function planning(api) {
  api.data.plan ??= { vision: '', quarters: ['', '', '', ''] };
  api.data.missions ??= [];
  return api.data.plan;
}

// Hand-drawn nightscape for the vision panel.
function horizon() {
  const stars = Array.from({length: 68}, (_,i) => {
    const x = (257 * i + 101) % 540, y = (i * i * 9 + 233 * i + 12) % 132;
    return `<circle cx="${x}" cy="${y}" r="${i%7 === 0 ? 1 : .6}" opacity="${.24 + (i%4)/6}"/>`;
  }).join('');
  return `<svg class="plan-horizon" aria-hidden="true" viewBox="0 0 540 184" fill="none">
    <defs>
      <radialGradient id="plan-glow"><stop stop-color="#f9c279" stop-opacity=".36"/><stop offset=".42" stop-color="#d69757" stop-opacity=".13"/><stop offset="1" stop-color="#ed9350" stop-opacity="0"/></radialGradient>
      <linearGradient id="plan-sun" x2="0" y2="1"><stop stop-color="#ffe9b8"/><stop offset="1" stop-color="#ee935a"/></linearGradient>
      <linearGradient id="plan-hills" x2="0" y2="1"><stop stop-color="#384363"/><stop offset="1" stop-color="#162038"/></linearGradient>
    </defs>
    <g fill="#fff1d8">${stars}</g>
    <circle fill="url(#plan-glow)" cx="352" cy="112" r="158"/>
    <g stroke="#ffd399" stroke-opacity=".31" stroke-width=".8">
      <circle cx="352" cy="112" r="58"/><circle cx="352" cy="112" r="79"/>
      <ellipse cx="352" cy="112" rx="184" ry="43" transform="rotate(-16 352 112)"/>
    </g>
    <circle cx="352" cy="112" r="39" fill="url(#plan-sun)"/>
    <circle cx="398" cy="48" r="3.3" fill="#f8d9a7"/>
    <path d="M0 140L90 120 122 128 184 104 198 109 228 101 278 115 298 111 338 127 361 119 381 124 424 102 448 105 499 82 540 106V184H0Z" fill="url(#plan-hills)" stroke="#e8bc8c" stroke-opacity=".35"/>
    <path d="M0 139L66 130 154 143 208 122 227 128 248 126 296 140 319 136 371 148 425 131 442 123 469 121 508 105 540 111V184H0Z" fill="#1a2945"/>
    <path d="M0 144L74 131 119 151 138 149 163 154 220 143 237 145 266 142 377 166 412 154 431 153 458 139 475 140 525 119 540 118V184H0Z" fill="#101c32"/>
    <path d="M0 152L88 147 134 159 175 154 196 160 219 155 247 163 261 162 324 176 374 173 415 160 463 151 473 154 540 130V184H0Z" fill="#091426"/>
  </svg>`;
}

function constellation(index) {
  const lines = [
    [[4,6],[18,8],[36,20],[43,18],[50,16],[66,5],[50,16],[61,35],[25,38],[36,20]],
    [[5,32],[29,14],[52,20],[57,32],[5,32],[52,20],[51,9],[60,4],[72,9]],
    [[3,28],[38,21],[68,12],[38,21],[31,8],[19,4],[31,8],[38,21],[45,33],[60,37]],
    [[4,6],[18,28],[35,12],[48,33],[70,8]]
  ][index];
  const dots = [...new Set(lines.map(pt => pt.join(' ')))].map((s, i) => {
    const [x, y] = s.split(' ');
    return `<circle cx="${x}" cy="${y}" r="${i%3===0?2.3:1.65}"/>`;
  }).join('');
  return `<svg class="plan-stars" aria-hidden="true" viewBox="0 0 76 42"><polyline fill="none" stroke="currentColor" stroke-opacity=".52" points="${lines.join(' ')}"/><g fill="currentColor">${dots}</g></svg>`;
}

function commit(api, message) {
  api.save();
  api.render();
  if (message) api.toast(message);
}

function quarterProgress(missions, index) {
  const scheduled = missions.filter(m => Math.floor((Number(m.due.slice(5,7))-1)/3) === index);
  if (!scheduled.length) return '';
  const complete = scheduled.filter(m => m.done).length;
  return `<span class="plan-progress">
    <span class="plan-sub">${complete} of ${scheduled.length} complete</span>
    <progress value="${complete}" max="${scheduled.length}" aria-label="Q${index+1} missions completed"></progress>
  </span>`;
}

function openObjective(api, index) {
  const plan = planning(api);
  const vision = index === undefined;
  const value = vision ? plan.vision : plan.quarters[index];
  api.dialog({
    title: vision ? 'Your 2027 vision' : `Q${index+1} · ${chapters[index]}`,
    body: `<div class="field"><label for="plan-text">${vision ? 'What would make this a remarkable year?' : 'What do you want to accomplish this quarter?'}</label>
      <textarea autofocus id="plan-text" rows="${vision ? 6 : 4}" maxlength="${vision ? 700 : 240}" name="content" placeholder="${vision ? 'By the end of 2027, I want to…' : 'My objective is to…'}">${api.escape(value || '')}</textarea></div>`,
    submit: vision ? 'Save vision' : 'Save objective',
    onSubmit(form) {
      const text = form.get('content').trim();
      if (vision) plan.vision = text;
      else plan.quarters[index] = text;
      commit(api, text ? 'Plan updated' : (vision ? 'Vision cleared' : 'Objective cleared'));
    },
  });
}

export function openMission(api, mission) {
  planning(api);
  const { icon, escape } = api;
  const milestones = mission?.milestones || [];
  const stepRow = (step, i) => `<div class="plan-step-row">
    <input type="checkbox" class="plan-check" aria-label="Milestone completed" name="stepDone" value="${i}" ${step?.done?'checked':''}>
    <input type="text" aria-label="Milestone" autocomplete="off" name="step_${i}" maxlength="120" value="${escape(step?.title || '')}" placeholder="A step toward your goal">
    <button type="button" class="icon-btn" data-drop aria-label="Remove milestone">${icon('x',16)}</button></div>`;
  let next = milestones.length;
  const dlg = api.dialog({
    title: mission ? 'Edit mission' : 'New mission',
    body: `<div class="plan-form">
      <div class="field"><label for="plan-title">Title</label>
        <input id="plan-title" name="title" type="text" autofocus required pattern=".*\\S.*" maxlength="140" value="${escape(mission?.title || '')}" placeholder="What do you want to achieve?"></div>
      <div class="plan-fields">
        <div class="field"><label for="plan-type">Type</label>
          <select id="plan-type" name="type"><option value="mission">Mission</option><option value="experiment" ${mission?.type==='experiment'?'selected':''}>Experiment</option></select></div>
        <div class="field"><label for="plan-due">Target date</label>
          <input id="plan-due" type="date" name="due" value="${escape(mission?.due || api.selected)}" min="2027-01-01" max="2027-12-31" required></div>
      </div>
      <section>
        <div class="plan-steps-label"><span>Milestones</span><button type="button" class="plan-link" data-add>${icon('plus',16)} Add milestone</button></div>
        <div class="plan-steps">${milestones.map(stepRow).join('')}</div>
      </section>
      ${mission ? `<div class="plan-controls">
        <label><input name="done" class="plan-check" type="checkbox" ${mission.done?'checked':''}> Completed</label>
        <button type="button" class="plan-link plan-delete" data-remove>${icon('trash-2',16)} Delete</button>
      </div>
      <div class="plan-confirm" hidden>Delete this mission and its milestones?
        <div><button type="button" class="plan-link" data-keep>Keep</button>
        <button type="button" class="plan-link plan-delete" data-confirm>Delete mission</button></div></div>` : ''}
    </div>`,
    submit: mission ? 'Save changes' : 'Create mission',
    onSubmit(form) {
      const title = form.get('title').trim();
      if (!title) return false;
      const done = new Set(form.getAll('stepDone'));
      const updated = {
        title, type: form.get('type'), due: form.get('due'), done: form.has('done'),
        milestones: [...form].filter(([key,value]) => key.startsWith('step_') && value.trim())
          .map(([key,value]) => ({title:value.trim(),done:done.has(key.substring(5))})),
      };
      if (mission) Object.assign(mission, updated);
      else api.data.missions.push({id:crypto.randomUUID(), ...updated});
      commit(api, mission ? 'Mission updated' : updated.type === 'experiment' ? 'Experiment created' : 'Mission created');
    },
  });
  const form = dlg.querySelector('.plan-form');
  const steps = form.querySelector('.plan-steps');
  const add = () => {
    steps.insertAdjacentHTML('beforeend', stepRow(null,next++));
    steps.lastElementChild.querySelector('input[type=text]').focus();
  };
  form.querySelector('[data-add]').onclick = add;
  steps.onclick = event => event.target.closest('[data-drop]')?.closest('.plan-step-row').remove();
  steps.onkeydown = event => {
    if (event.key === 'Enter' && event.target.type === 'text' && !event.isComposing) {
      event.preventDefault();
      if (event.target.value.trim()) add();
    }
  };
  if (mission) {
    const confirm = form.querySelector('.plan-confirm');
    form.querySelector('[data-remove]').onclick = () => { confirm.hidden = false; confirm.querySelector('[data-keep]').focus(); };
    form.querySelector('[data-keep]').onclick = () => { confirm.hidden = true; };
    form.querySelector('[data-confirm]').onclick = () => {
      api.data.missions = api.data.missions.filter(m => m.id !== mission.id);
      api.closeDialog();
      commit(api, 'Mission deleted');
    };
  }
}

export function renderPlan(root, api) {
  const { vision, quarters } = planning(api);
  const { missions } = api.data;
  const { icon, escape } = api;
  root.innerHTML = `<div class="page-heading">
      <div><span class="eyebrow">The year ahead</span><h1>Plan</h1></div>
      <button type="button" class="btn primary" data-new>${icon('plus')} New mission</button>
    </div>
    <section class="panel plan-vision">
      ${horizon()}
      <div>
        <span class="eyebrow">2027 vision</span>
        <p>${escape(vision || 'What would make this a remarkable year?')}</p>
        <button class="btn" data-vision>${vision?icon('pencil',15):icon('plus',16)} ${vision?'Edit':'Set'} vision</button>
      </div>
    </section>
    <section class="plan-section">
      <h2>Quarterly chapters</h2>
      <div class="plan-chapters">${chapters.map((season,i) => `<button class="panel plan-quarter" data-quarter="${i}">
        ${constellation(i)}
        <span class="plan-quarter-title">Q${i+1}</span>
        <span class="plan-sub">${season}</span>
        ${quarters[i] ? `<span class="plan-objective">${escape(quarters[i])}</span>` : ''}
        ${quarterProgress(missions,i)}
        <span class="plan-link">${quarters[i] ? icon('pencil',14)+' Edit objective' : icon('plus',16)+' Add objective'}</span>
      </button>`).join('')}</div>
    </section>
    <section class="plan-section">
      <div class="plan-row-header"><h2>Missions</h2>
      ${missions.length ? `<span class="plan-sub">${missions.filter(m => m.done).length} of ${missions.length} complete</span>` : ''}</div>
      <div class="panel plan-missions">
        ${missions.length ? [...missions].sort((a,b) => a.done - b.done || a.due.localeCompare(b.due)).map(m => {
          const steps = m.milestones || [];
          const name = escape(m.title);
          const experiment = m.type === 'experiment';
          return `<article class="plan-mission" data-mid="${escape(m.id)}">
            <div class="plan-row">
              <input type="checkbox" class="plan-check" data-complete aria-label="Complete ${name}" ${m.done?'checked':''}>
              <button class="plan-edit" data-edit>
                <span class="plan-name">${name}</span>
                <span class="plan-sub">${icon(experiment?'flask-conical':'flag',14)} ${experiment?'Experiment':'Mission'}</span>
                <span class="plan-sub">${icon('calendar-days',14)} ${dates.format(new Date(m.due))}</span>
              </button>
              <button class="icon-btn" data-edit aria-label="Edit ${name}">${icon('pencil',16)}</button>
            </div>
            ${steps.length ? `<details class="plan-details">
              <summary>${steps.filter(step => step.done).length} of ${steps.length} milestones</summary>
              ${steps.map((step,i) => `<label><input type="checkbox" class="plan-check" data-step="${i}" ${step.done?'checked':''}><span>${escape(step.title)}</span></label>`).join('')}
            </details>` : ''}
          </article>`;
        }).join('') : `<button data-new class="plan-empty">${icon('plus',18)} Add your first mission or experiment</button>`}
      </div>
    </section>`;
  root.querySelector('[data-vision]').onclick = () => openObjective(api);
  root.querySelectorAll('[data-quarter]').forEach(el => el.onclick = () => openObjective(api, Number(el.dataset.quarter)));
  root.querySelectorAll('[data-new]').forEach(el => el.onclick = () => openMission(api));
  root.querySelectorAll('[data-mid]').forEach(el => {
    const mission = missions.find(m => m.id === el.dataset.mid);
    el.querySelectorAll('[data-edit]').forEach(btn => btn.onclick = () => openMission(api,mission));
    el.querySelector('[data-complete]').onchange = event => {
      mission.done = event.target.checked;
      commit(api, mission.done ? 'Mission completed' : 'Mission reopened');
    };
    el.querySelectorAll('[data-step]').forEach(input => input.onchange = () => {
      mission.milestones[Number(input.dataset.step)].done = input.checked;
      el.querySelector('summary').textContent = `${mission.milestones.filter(s => s.done).length} of ${mission.milestones.length} milestones`;
      api.save();
    });
  });
}
