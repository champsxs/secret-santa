// Reads config.json, draws the names, writes docs/index.html (public, encrypted)
// and links.txt (private: one personal link each, never committed).
// Usage: node draw.mjs            first draw
//        node draw.mjs --redraw   throw away the old draw and make a new one
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createCipheriv, randomBytes, randomInt } from 'node:crypto'

const at = (p) => new URL(p, import.meta.url)
const out = at('docs/index.html')
const fail = (m) => { console.error(m); process.exit(1) }

const { title, note = '', site, names: raw, apart = [] } = JSON.parse(readFileSync(at('config.json'), 'utf8'))
const names = raw.map((n) => n.trim())
if (names.length < 3 || names.includes('')) fail('config.json needs at least 3 names, none empty.')
if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) fail('Two names are the same. Add an initial to tell them apart.')
if (existsSync(out) && !process.argv.includes('--redraw')) fail('Already drawn. Use --redraw to change who everyone gets.')

for (const n of apart.flat()) if (!names.includes(n)) fail(`"${n}" is in apart but not in names.`)

// Shuffle, then each person gives to the next one round the circle:
// nobody gets themselves and everybody gets exactly one person.
// Shuffles that put an "apart" pair (a couple) next to each other are thrown away.
const ring = [...names]
const clash = () => ring.some((n, i) => apart.some((p) => p.includes(n) && p.includes(ring[(i + 1) % ring.length])))
let tries = 0
do {
  if (++tries > 10000) fail('No draw keeps every "apart" pair separate. Remove a pair or add people.')
  for (let i = ring.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[ring[i], ring[j]] = [ring[j], ring[i]]
  }
} while (clash())

// Each person's code is a random 128-bit AES key. It travels only in their link, after the #,
// which browsers don't send to the server. The page holds nothing readable without it.
const pairs = ring.map((me, i) => JSON.stringify({ me, gift: ring[(i + 1) % ring.length] }))
const size = Math.max(...pairs.map((p) => Buffer.byteLength(p)))
const links = []
const gifts = pairs.map((pair, i) => {
  const key = randomBytes(16), iv = randomBytes(12)
  const text = Buffer.alloc(size, ' ') // same length for all, so length gives nothing away
  text.write(pair)
  const c = createCipheriv('aes-128-gcm', key, iv)
  const sealed = Buffer.concat([c.update(text), c.final(), c.getAuthTag()])
  links.push([ring[i], `${site}#${key.toString('hex')}`])
  return [iv.toString('base64'), sealed.toString('base64')]
})
// The ring order would give the pairs away, so list both files in other orders.
gifts.sort((a, b) => (a[0] < b[0] ? -1 : 1))
links.sort((a, b) => names.indexOf(a[0]) - names.indexOf(b[0]))

const data = JSON.stringify({ title, note, gifts }).replaceAll('<', '\\u003c')
const html = readFileSync(at('template.html'), 'utf8').replace('/*DATA*/null', () => data)
mkdirSync(at('docs/'), { recursive: true })
writeFileSync(out, html)
writeFileSync(at('links.txt'), links.map(([n, l]) => `${n}: ${l}\n`).join(''), { mode: 0o600 })
console.log(`Drawn for ${names.length} people. Page: docs/index.html. Personal links: links.txt`)
