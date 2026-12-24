import { readFileSync } from 'fs'
import { W, SIMS, GOALS, EXPLAIN } from '../src/w/all.js'
const raw = JSON.parse(readFileSync(new URL('../convert/raw.json', import.meta.url))), sims = JSON.parse(readFileSync(new URL('../convert/data/sims.json', import.meta.url)))
const les = raw.books.flatMap(b => b.sections.flatMap(s => s.lessons)), bad = []
const bads = s => /NaN|undefined|Infinity|∞|\[object/.test(s)
const vals = c => c.act ? [1, 2, 3, 4, 5, 6] : (c.o || c.options) ? (c.o || c.options).map(x => x[0]) : null
const rnd = c => { const v = vals(c); if (v) return v[Math.floor(Math.random() * v.length)]; const a = c.a ?? c.min, b = c.b ?? c.max, s = c.s ?? c.step, k = Math.round((b - a) / s); return +(a + s * Math.floor(Math.random() * (k + 1))).toFixed(6) }
function reach(cs, key, start, ok) { // hill-free search: one slider, two sliders, random
  for (const c of cs) { const v = vals(c), a = c.a ?? c.min, b = c.b ?? c.max, s = c.s ?? c.step, L = v || Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(6)); for (const x of L) { const p = { ...start, [key(c)]: x }; if (ok(p)) return 1 } }
  for (const c of cs) for (const d of cs) if (c !== d) for (let i = 0; i < 3000; i++) { const p = { ...start, [key(c)]: rnd(c), [key(d)]: rnd(d) }; if (ok(p)) return 2 }
  for (let i = 0; i < 60000; i++) { const p = { ...start }; for (const c of cs) if (Math.random() < 0.6) p[key(c)] = rnd(c); if (ok(p)) return 3 }
  return 0
}
// goals that need several exact settings: the solution is written down here and checked, not searched
const KNOWN = {
  'Set P(A) = 0.5 and P(B) = 0.4, then make the two events independent.': { a: 0.5, b: 0.4, ab: 0.2 }, 'Build a perfect hedge with position 1 at 20.': { a: 20, b: 20, r: -1 },
  '60 trades at a 55% edge: find the chance of 30 or fewer wins.': { m: 60, p: 0.55, a: 0, b: 30 }, 'Become open-minded: prior 1 / 1. How far does the answer move on 8 of 10?': { a: 1, b: 1 },
  'Make the stock and the index independent while both stay up half of the time.': { a: 0.25, b: 0.25, c: 0.25 }, 'Estimate 0.9¹⁰ and check it.': { r: -10, k: 10 }, 'Find equal odds that leave the bookmaker a margin of about 5%.': { o1: 1.9, o2: 1.9 },
  'At a price of 50, what must you believe to clear the fee?': { c: 50, p: 52 }, 'Break even with 10% informed and a loss of 9.': { m: 0.1, L: 9, w: 1 }, 'Check the course note: C = 8, P = 5, S = 100, K = 98.': { C: 8, P: 5, K: 98 },
  'Make $10,000 in crude with 10 contracts.': { q: 10, k: 100 }, 'Make the call worth 10.': { Su: 120, Sd: 80 },
  'The offer is 75. What must you believe for 5 cents of edge?': { c: 75, p: 80 }, 'Find the band around zero that holds 95%.': { a: -1.95, b: 1.95 }, 'Keep a 60% record. How many trades until a coin is ruled out?': { k: 100, w: 60 },
  'Three stocks with correlation 0.5: how much does the first component explain?': { N: 3, r: 0.5 },
}
let goals = 0, n = 0
const only = process.argv[2]
for (const [id, list] of Object.entries(W)) for (const d of list) {
  if (only && !id.startsWith(only)) continue
  n++; if (!les.some(l => l.id === id)) bad.push(`${id}: no such lesson`)
  const st = Object.fromEntries(d.c.map(c => [c.k, c.v]))
  for (const c of d.c) if (!c.act && !c.o) { const k = (c.v - c.a) / c.s; if (c.v < c.a || c.v > c.b || Math.abs(k - Math.round(k)) > 1e-6) bad.push(`${id}: start value of ${c.k} is off its grid`) }
  const all = r => [...r.r.flat(), r.chart || '', r.html || '', r.note || ''].join('|')
  let r; try { r = d.f(st) } catch (e) { bad.push(`${id}: ${e.message}`); continue }
  if (bads(all(r))) bad.push(`${id}: start shows ${all(r).match(/.{0,60}(NaN|undefined|Infinity|∞|\[object).{0,30}/)[0]}`)
  for (let i = 0; i < 150; i++) { const p = { ...st }; for (const c of d.c) if (Math.random() < 0.7) p[c.k] = rnd(c); try { const t = all(d.f(p)); if (/NaN|undefined|Infinity|\[object/.test(t)) { bad.push(`${id}: ${JSON.stringify(p)} shows ${t.match(/.{0,50}(NaN|undefined|Infinity|\[object).{0,25}/)[0]}`); break } } catch (e) { bad.push(`${id}: ${JSON.stringify(p)} ${e.message}`); break } }
  for (const g of d.g) { goals++; const ok = p => { try { return !!g.ok(d.f(p).x, p) } catch { return false } }; if (ok(st)) bad.push(`${id}: already met: ${g.q}`); else if (!(KNOWN[g.q] && ok({ ...st, ...KNOWN[g.q] })) && !reach(d.c, c => c.k, st, ok)) bad.push(`${id}: not reachable: ${g.q}`) }
  if (!d.g.length) bad.push(`${id}: no goal`)
}
for (const [id, s] of Object.entries(sims)) {
  if (only && !id.startsWith(only)) continue
  const S = SIMS[s.type]; if (!S) { bad.push(`${id}: type ${s.type}`); continue }
  n++; const cs = S.controls.filter(c => c.key in s.params), key = c => c.key
  for (const x of [s.params, ...Array.from({ length: 60 }, () => { const p = { ...s.params }; for (const c of cs) p[c.key] = rnd(c); return p })]) { const r = S.compute(x), t = [r.readouts.flat(), r.chart, r.note].join('|'), e = EXPLAIN[s.type](x); if (/NaN|undefined|Infinity/.test(t.replace('undefined|', '').replace(/\|$/, '')) && x === s.params) bad.push(`${id}: ${t.slice(0, 200)}`); if (/NaN|undefined/.test(JSON.stringify(e))) { bad.push(`${id}: explanation ${JSON.stringify(x)}`); break } }
  for (const [q, f] of GOALS[s.type] || []) { goals++; const ok = p => f(p, s.params); if (ok(s.params)) bad.push(`${id}: already met: ${q}`); else if (!(KNOWN[q] && ok({ ...s.params, ...KNOWN[q] })) && !reach(cs, key, s.params, ok)) bad.push(`${id}: not reachable: ${q}`) }
  if (!GOALS[s.type]) bad.push(`${id}: no goals`)
}
const cov = new Set([...Object.keys(W)]); for (const l of les) if (!cov.has(l.id) && !l.b.some(b => b.t === 'sim' || (b.b || []).some(z => z.t === 'sim')) && !/-D\d/.test(l.id) && l.id !== 'etf-10') bad.push(`${l.id}: lesson without a chart`)
console.log(n, 'charts,', goals, 'goals,', bad.length, 'problems'); console.log(bad.join('\n')); process.exit(bad.length ? 1 : 0)
