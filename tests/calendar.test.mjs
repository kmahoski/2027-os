import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { index, iso, months, period, yearsDay } from '../dist/dates.js'
import { fresh, fromBackup } from '../dist/storage.js'

test('365 dates round-trip and fall within the right month and quarter', () => {
  const lengths = [31,28,31,30,31,30,31,31,30,31,30,31]
  assert.deepEqual(months.map(m => m.to - m.from), lengths)
  for (let day = 0; day < 365; day++) {
    const date = iso(day)
    const m = Number(date.slice(5,7)) - 1
    assert.equal(index(date), day)
    assert.ok(day >= months[m].from && day < months[m].to)
    assert.equal(period(date).quarter, Math.floor(m/3) + 1)
  }
  assert.equal(yearsDay('2026-12-31'), iso(0))
  assert.equal(yearsDay('2028-01-01'), iso(364))
})

test('all 53 Fridays can be restored as distinct chapters', () => {
  const data = fresh()
  for (let i = 0; i < 365; i++) {
    const date = iso(i)
    if (new Date(date).getUTCDay() !== 5) continue
    data.entries.push({ id: crypto.randomUUID(), date, title: 'Chapter', text: '', category: 'Reflection', friday: true, photo: '' })
  }
  assert.equal(data.entries.length, 53)
  assert.equal(data.entries[0].date, '2027-01-01')
  assert.equal(data.entries.at(-1).date, '2027-12-31')
  assert.deepEqual(fromBackup(JSON.stringify(data)), data)
  data.entries[1].date = '2027-01-01'
  assert.throws(() => fromBackup(JSON.stringify(data)), /Invalid/)
})

test('non-Fridays, invalid dates and malformed backups are rejected', () => {
  for (const date of ['2027-01-02','2027-02-29','2028-01-07']) {
    const data = fresh()
    data.entries.push({ id: crypto.randomUUID(), date, title: 'Test', text: '', category: 'Reflection', friday: true, photo: '' })
    assert.throws(() => fromBackup(JSON.stringify(data)), /Invalid/)
  }
  assert.throws(() => fromBackup('{'), /Invalid/)
})

test('the static entry point, styles and bundled assets resolve locally', () => {
  const dir = new URL('../dist/', import.meta.url)
  const html = readFileSync(new URL('index.html', dir), 'utf8')
  const assets = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(match => match[1])
  for (const file of [...assets, 'ohrid.mp3', 'sun.webp', 'horizon.webp', 'editorial.webp', 'ohrid.webp']) assert.ok(existsSync(new URL(file, dir)), file)
})
