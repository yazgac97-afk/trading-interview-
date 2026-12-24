import { readFileSync } from 'fs'
import { tex, T, md } from '../src/tex.js'
import { SIMS, EXPLAIN } from '../src/w/all.js'
const d = JSON.parse(readFileSync(new URL('../src/data/course.json', import.meta.url))); let n = 0
const walk = o => { if (typeof o === 'string') { n += (o.match(/⟦/g) || []).length; T(o); T(o, true) } else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (o.t === 'math') { n++; if (o.m) tex(o.m, true); tex(o.x, true); tex(o.x, true, true) } else Object.values(o).forEach(walk) } }
walk(d.books)
for (const s of Object.values(d.sims)) { const e = EXPLAIN[s.type](s.params); [e.idea, e.formula, ...e.read, e.interview, ...e.tries.map(t => t[0])].forEach(x => { const h = md(x); if (/\$/.test(h.replace(/<[^>]+>/g, '').replace(/\$[\d,.]/g, ''))) console.log('dollar left:', s.type, x.slice(0, 120)); n++ }) }
const e = [...new Map((globalThis.TEXERR || []).map(x => [x[0], x[1]])).entries()]; console.log(n, 'formulas,', e.length, 'errors'); e.slice(0, 40).forEach(x => console.log(x[0].slice(0, 140), '=>', x[1].slice(0, 120))); process.exit(e.length ? 1 : 0)
