// Reads config.json, draws the names and writes docs/index.html.
// Usage: node draw.mjs            first draw
//        node draw.mjs --redraw   throw away the old draw and make a new one
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes, randomInt } from 'node:crypto'

const at = (p) => new URL(p, import.meta.url)
const out = at('docs/index.html')
const fail = (m) => { console.error(m); process.exit(1) }

const { title, note = '', names: raw } = JSON.parse(readFileSync(at('config.json'), 'utf8'))
const names = raw.map((n) => n.trim())
if (names.length < 3 || names.includes('')) fail('config.json needs at least 3 names, none empty.')
if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) fail('Two names are the same. Add an initial to tell them apart.')
if (existsSync(out) && !process.argv.includes('--redraw')) fail('Already drawn. Use --redraw to change who everyone gets.')

// Shuffle, then each person gives to the next one round the circle:
// nobody gets themselves and everybody gets exactly one person.
const ring = [...names]
for (let i = ring.length - 1; i > 0; i--) {
  const j = randomInt(i + 1)
  ;[ring[i], ring[j]] = [ring[j], ring[i]]
}

// Scrambled so "view source" shows no pairs. This hides names from a glance, not from someone who decodes it.
const size = Math.max(...names.map((n) => Buffer.byteLength(n)))
const scramble = (name) => {
  const text = Buffer.alloc(size, ' ')
  text.write(name)
  const key = randomBytes(size)
  return [key.toString('base64'), Buffer.from(text.map((b, i) => b ^ key[i])).toString('base64')]
}
const people = names.map((name) => ({ name, gift: scramble(ring[(ring.indexOf(name) + 1) % ring.length]) }))

const data = JSON.stringify({ title, note, people }).replaceAll('<', '\\u003c')
const html = readFileSync(at('template.html'), 'utf8').replace('/*DATA*/null', () => data)
mkdirSync(at('docs/'), { recursive: true })
writeFileSync(out, html)
console.log(`Drawn for ${names.length} people. Page written to docs/index.html`)
