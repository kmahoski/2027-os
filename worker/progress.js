// Epoch AI publishes the model index and training compute as separate CSVs.
// Upstream hosts, paths and field names are fixed, never supplied by the client.
const progressSources = {
  eci: {
    url:'https://epoch.ai/data/eci_scores.csv',
    limit:1_000_000,
    columns:['date','Display name','eci','eci_ci_low','eci_ci_high','Model accessibility']
  },
  compute: {
    url:'https://epoch.ai/data/notable_ai_models.csv',
    limit:5_000_000,
    columns:['Publication date','Model','Training compute (FLOP)','Confidence','Domain']
  }
}

// Preserve commas, doubled quotes and newlines in quoted fields, including the
// long abstracts in notable_ai_models. Process one record at a time.
function* progressCSV(text) {
  const delimiter = /[",\r\n]/g
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0, count = 0
  while (i < text.length) {
    const row = []
    while (true) {
      if (row.length >= 128) throw new Error('Too many CSV columns')
      if (text[i] === '"') {
        const first = ++i
        do {
          i = text.indexOf('"',i)
          if (i < 0) throw new Error('Unclosed CSV quote')
          i++
          if (text[i] !== '"') break
          i++
        } while (true)
        row.push(text.slice(first,i-1).replaceAll('""','"').trim())
      } else {
        delimiter.lastIndex = i
        const end = delimiter.exec(text)?.index ?? text.length
        row.push(text.slice(i,end).trim())
        i = end
      }
      if (i === text.length) break
      const sep = text[i++]
      if (sep === ',') continue
      if (sep !== '\r' && sep !== '\n') throw new Error('Malformed CSV cell')
      if (sep === '\r' && text[i] === '\n') i++
      break
    }
    if (row.length === 1 && !row[0]) continue
    if (++count > 10_001) throw new Error('Too many CSV rows')
    yield row
  }
}

function progressNumber(value) {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : NaN
}

export function parseProgress(id, text) {
  const source = progressSources[id]
  if (!source || text.length > source.limit) throw new Error('Invalid progress data')
  const records = progressCSV(text)
  const header = records.next().value || []
  const indices = source.columns.map(key => header.indexOf(key))
  if (indices.includes(-1) || new Set(header).size !== header.length) throw new Error('Unexpected Epoch CSV schema')
  const rows = []
  for (const record of records) {
    if (record.length !== header.length) throw new Error('Incomplete Epoch CSV row')
    const [date, name, raw, a, b, access] = indices.map(i => record[i])
    const value = progressNumber(raw)
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0,10) !== date || !name || !Number.isFinite(value)) continue
    if (id === 'compute') {
      if (date < '2019-01-01' || value <= 0 || !b.split(',').some(d => d.trim() === 'Language')) continue
      rows.push([date, name, value, a])
    } else {
      // Epoch leaves both interval fields blank for the two fixed ECI anchors.
      const low = a ? progressNumber(a) : null, high = b ? progressNumber(b) : null
      if ((a || b) && !(Number.isFinite(low) && Number.isFinite(high) && low <= value && value <= high))
        throw new Error('Invalid ECI interval')
      rows.push([date, name, value, low, high, access])
    }
  }
  if (!rows.length) throw new Error('No usable Epoch observations')
  return rows.sort((a,b) => a[0] === b[0] ? b[2]-a[2] : a[0] < b[0] ? -1 : 1)
}

async function readProgress(id, signal) {
  const {url, limit} = progressSources[id]
  const response = await fetch(url, {
    headers:{Accept:'text/csv'}, redirect:'manual', credentials:'omit', signal
  })
  if (response.status !== 200 || !response.body || Number(response.headers.get('content-length')) > limit ||
      /text\/html/i.test(response.headers.get('content-type') || '')) throw new Error('Unavailable Epoch CSV')
  const reader = response.body.getReader(), decoder = new TextDecoder('utf-8',{fatal:true})
  let size = 0, text = ''
  while (true) {
    const {done,value} = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) throw new Error('Epoch CSV too large')
    text += decoder.decode(value,{stream:true})
  }
  const rows = parseProgress(id, text + decoder.decode())
  return {checked:new Date().toISOString().slice(0,10), rows}
}

async function resolveProgress(id, origin, ctx, day, signal) {
  const cache = globalThis.caches?.default
  const key = origin + '/api/progress?series=' + id + '&day=' + day
  if (cache) {
    try {
      const hit = await cache.match(key)
      if (hit?.ok) {
        const series = await hit.json()
        if (series.checked === day && series.rows?.length) return series
      }
    } catch { /* The edge cache is optional. */ }
  }
  const series = await readProgress(id, signal)
  if (cache && ctx?.waitUntil) {
    const copy = Response.json(series,{headers:{'Cache-Control':'public, max-age=86400'}})
    ctx.waitUntil(cache.put(key,copy).catch(()=>{}))
  }
  return series
}

// Coalesce per series so an outage on one file cannot suppress the other.
// Refresh the next UTC day, retrying failures after a short backoff.
const progressRecent = new Map(), progressPending = new Map()
function progressSeries(id, origin, ctx) {
  const day = new Date().toISOString().slice(0,10)
  const prior = progressRecent.get(id)
  if (prior?.series?.checked === day || prior?.retryAt > Date.now()) return prior.series
  if (!progressPending.has(id)) {
    const controller = new AbortController()
    let timeout
    const deadline = new Promise((_,reject) => {
      timeout = setTimeout(() => reject(new Error('Epoch request timed out')),10_000)
    })
    const task = Promise.race([resolveProgress(id,origin,ctx,day,controller.signal),deadline])
      .then(series => {
        progressRecent.set(id,{series})
        return series
      }).catch(() => {
        progressRecent.set(id,{retryAt:Date.now()+60_000})
      }).finally(() => {
        clearTimeout(timeout)
        controller.abort()
        progressPending.delete(id)
      })
    progressPending.set(id,task)
  }
  return progressPending.get(id)
}

export async function progressRequest(request, env, ctx) {
  const url = new URL(request.url)
  if (request.method !== 'GET') return new Response(null,{status:405,headers:{Allow:'GET'}})
  if (url.pathname !== '/api/progress' || url.search) return Response.json({error:'Invalid progress request'},{status:400})
  const [eci,compute] = await Promise.all(['eci','compute'].map(id => progressSeries(id,url.origin,ctx)))
  const headers = {'X-Content-Type-Options':'nosniff','Cache-Control':eci && compute ? 'public, max-age=300' : 'no-store'}
  if (!eci && !compute) {
    headers['Retry-After'] = '60'
    return Response.json({error:'Progress data temporarily unavailable'},{status:502,headers})
  }
  return Response.json({eci,compute},{headers})
}
