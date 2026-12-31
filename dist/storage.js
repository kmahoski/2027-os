import {defaults,importPortal} from './portal-data.js'
// Backups contain only the portable user data. The revision belongs to this browser.
export function fresh() {
  return {
    plan: {vision: '', quarters: ['', '', '', '']},
    missions: [],
    explore: {saved: []},
    entries: [],
    capsule: null,
    portal: defaults(),
    profile: {name: '', motion: true}
  };
}

const check = condition => {
  if (!condition) throw new Error('Invalid 2027 OS backup. Check the file and try again.');
};
const text = (value, limit, required = false) => {
  check(typeof value === 'string' && value.length <= limit && (!required || value.trim()));
  return value;
};
function bool(value) {
  check(typeof value === 'boolean');
  return value;
}
function number(value, max) {
  check(Number.isInteger(value) && value >= 1 && value <= max);
  return value;
}
function date(value, anyYear = false) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
  check((anyYear || value.startsWith('2027-')) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value);
  return value;
}
function photo(value) {
  if (value === '') return value;
  check(typeof value === 'string' && value.startsWith('data:image/jpeg;base64,/9j/'));
  const base64 = value.slice('data:image/jpeg;base64,'.length);
  check(base64.length >= 8 && base64.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(base64));
  check(atob(base64.slice(-8)).endsWith('\xff\xd9'));
  return value;
}
function list(items, parse) {
  check(Array.isArray(items));
  const seen = new Set();
  return items.map(item => {
    const id = item?.id;
    check(typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) && !seen.has(id));
    seen.add(id);
    return {id, ...parse(item)};
  });
}

// Rebuild from known fields so an import can never supply app or storage metadata.
function validate({plan, missions, explore, entries, capsule, profile, portal}) {
  check(Array.isArray(plan.quarters) && plan.quarters.length === 4);
  const fridays = new Set();
  return {
    plan: {vision: text(plan.vision, 700), quarters: plan.quarters.map(q => text(q, 240))},
    missions: list(missions, m => {
      check(['mission', 'experiment'].includes(m.type) && Array.isArray(m.milestones));
      return {
        title: text(m.title, 140, true), type: m.type, due: date(m.due), done: bool(m.done),
        milestones: m.milestones.map(step => ({title: text(step.title, 120, true), done: bool(step.done)}))
      };
    }),
    explore: {saved: list(explore.saved, r => ({
      name: text(r.name, 60, true), mask: number(r.mask, 127), minutes: number(r.minutes, 240)
    }))},
    entries: list(entries, e => {
      const day = date(e.date);
      check(['Creation', 'Discovery', 'Experience', 'Experiment', 'Reflection'].includes(e.category));
      if (e.friday) {
        check(new Date(day).getUTCDay() === 5 && !fridays.has(day));
        fridays.add(day);
      }
      return {
        title: text(e.title, 500), text: text(e.text, 100000), date: day,
        category: e.category, friday: bool(e.friday), photo: photo(e.photo)
      };
    }),
    capsule: capsule === null ? null : {
      message: text(capsule.message, 20000, true), saved: date(capsule.saved, true), sealed: bool(capsule.sealed)
    },
    portal: importPortal(portal),
    profile: {name: text(profile.name, 200), motion: bool(profile.motion)}
  };
}

export function fromBackup(source) {
  try {
    check(typeof source === 'string');
    return validate(JSON.parse(source));
  } catch {
    throw new Error('Invalid 2027 OS backup. Check the file and try again.');
  }
}

let connection, revision, previousPhotos;
let pending = Promise.resolve();

// Snapshot on invocation, process writes in order, and allow retry after a failed transaction.
function enqueue(operation) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}
function open() {
  if (connection) return connection;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('year-2027-os', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('state');
      request.result.createObjectStore('photos', {keyPath: 'id'});
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other 2027 OS tabs and reload.'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = db.onclose = () => { db.close(); connection = undefined; };
      connection = db;
      resolve(db);
    };
  });
}

async function transact(mode, start) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['state', 'photos'], mode);
    let failure;
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(failure || tx.error || new Error('Storage transaction failed.'));
    const abort = error => { failure = error; tx.abort(); };
    try { start(tx.objectStore('state'), tx.objectStore('photos'), abort); }
    catch (error) { abort(error); }
  });
}

export async function load() {
  return enqueue(async () => {
    let snapshot, images, version;
    await transact('readonly', (state, photos) => {
      snapshot = state.get('snapshot');
      version = state.get('revision');
      images = photos.getAll();
    });
    const data = snapshot.result ?? fresh();
    data.portal ??= defaults();
    const saved = new Map(images.result.map(p => [p.id, p.photo]));
    for (const entry of data.entries) entry.photo = saved.get(entry.id) || '';
    revision = version.result ?? 0;
    previousPhotos = saved;
    return data;
  });
}

export async function save(data) {
  // Keep large immutable photos out of the frequently rewritten journal record.
  const images = new Map();
  const entries = data.entries.map(({photo, ...entry}) => {
    if (photo) images.set(entry.id, photo);
    return entry;
  });
  const snapshot = structuredClone({...data, entries});
  return enqueue(async () => {
    if (revision === undefined) throw new Error('Storage unavailable. Export a backup before reloading.');
    await transact('readwrite', (state, photos, abort) => {
      // IndexedDB serializes overlapping readwrite transactions, including across tabs.
      const version = state.get('revision');
      version.onsuccess = () => {
        if ((version.result ?? 0) !== revision) {
          abort(new Error('Another tab saved changes. Export your edits, then reload.'));
          return;
        }
        try {
          for (const id of previousPhotos.keys()) if (!images.has(id)) photos.delete(id);
          for (const [id, photo] of images) {
            if (previousPhotos.get(id) !== photo) photos.put({id, photo});
          }
          state.put(snapshot, 'snapshot');
          state.put(revision + 1, 'revision');
        } catch (error) { abort(error); }
      };
    });
    revision++;
    previousPhotos = images;
  });
}
