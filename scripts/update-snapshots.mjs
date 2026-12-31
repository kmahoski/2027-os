// Run with Node 22+ from any directory. On proxied networks with Node 24, use
// node --use-env-proxy --use-system-ca scripts/update-snapshots.mjs
import { readFile, writeFile } from 'node:fs/promises'
import { sources, feedRequest } from '../worker/feeds.js'

const file = new URL('../dist/feed-snapshot.json',import.meta.url)
const previous = new Map()
try {
  const snapshot = JSON.parse(await readFile(file,'utf8'))
  for (const source of snapshot.sources) previous.set(source.id,source)
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const updated = []
let refreshed = 0
for (const source of sources) {
  const response = await feedRequest(new Request('https://localhost/api/feed?source='+source.id))
  if (!response.ok) {
    const cached = previous.get(source.id)
    if (!cached || cached.url !== source.url || !cached.items?.length) {
      throw new Error('No usable fallback for '+source.name+'. Prior snapshot left unchanged.')
    }
    console.warn('Keeping prior items for ' + source.name)
    updated.push({...source,fetchedAt:cached.fetchedAt,items:cached.items})
    continue
  }
  const {fetchedAt,items} = await response.json()
  const selected = items.filter(item => item.date).sort((a,b) => b.date.localeCompare(a.date)).slice(0,8)
  if (!selected.length) throw new Error('No dated items for '+source.name)
  updated.push({...source,fetchedAt,items:selected})
  refreshed++
  console.log(source.id, selected.length+' items, '+selected.filter(i => i.image).length+' images, newest '+selected[0].date)
}
if (!refreshed) throw new Error('No live feeds. Prior snapshot left unchanged.')
await writeFile(file,JSON.stringify({sources:updated},null,2)+'\n')
