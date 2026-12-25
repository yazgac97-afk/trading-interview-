// turns over every review card there can be and looks for anything that leaves its box
import { createRequire } from 'module'
const { chromium } = createRequire(process.env.TOOLS || '/home/claude/marginalia-trader/package.json')('@playwright/test')
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); let bad = 0, n = 0
for (const [w, h] of [[360, 740], [412, 915], [884, 1104], [1440, 900]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => { bad++; console.log('ERR', e.message) }); await p.goto('file:///home/claude/tm-course/dist/index.html'); await p.waitForTimeout(300)
  const ids = await p.evaluate(() => TM.ORDER.flatMap(l => [...l.b.filter(x => x.t === 'box' && x.k === 'formula').map((_, i) => `f:${l.id}:${i}`), ...(l.b.some(x => x.t === 'box' && x.k === 'hook') ? [`h:${l.id}`] : []), ...(l.b.find(x => x.t === 'cards')?.c || []).map((_, i) => `g:${l.id}:${i}`), ...(l.ex || []).map(x => `x:${l.id}:${x.n}`), ...(l.quiz || []).map((_, i) => `q:${l.id}:${i}`)]).concat(TM.BOOKS.flatMap(b => (b.vals || []).map((_, i) => `v:${b.id}:${i}`))))
  const r = await p.evaluate(async ids => { const out = [], S = TM.S(), wait = () => new Promise(r => requestAnimationFrame(r))
    for (const id of ids) { S.R = { [id]: { i: 1, d: 0 } }; location.hash = '#/x'; await wait(); location.hash = '#/review'; await wait(); await wait(); if (!document.querySelector('.rev .card,.rev .q')) { out.push(id + ': no card'); continue } if (document.querySelector('.rev .card')) document.querySelector('.rev .rf .main').click(); else document.querySelector('.rev .op')?.click(); await wait()
      const W = document.documentElement.clientWidth, c = document.querySelector('.rev .card,.rev .q').getBoundingClientRect(); if (document.documentElement.scrollWidth > W + 1) out.push(id + ': page scrolls sideways'); for (const e of document.querySelectorAll('.rev .card *,.rev .q *')) { if (e.closest('.math') && !e.classList.contains('math')) continue; if (e.closest('.tw') && !e.classList.contains('tw')) continue; const k = e.getBoundingClientRect(); if (k.width && !e.closest('svg') && (k.right > c.right + 1 || k.left < c.left - 1)) { out.push(`${id}: ${e.tagName}.${e.className} leaves the card`); break } } for (const m of document.querySelectorAll('.rev .math')) if (m.clientWidth && m.scrollWidth > m.clientWidth + 2) { out.push(`${id}: formula ${Math.round(m.scrollWidth / m.clientWidth * 100)}%`); break } }
    return out }, ids)
  n += ids.length; bad += r.length; console.log(w, ids.length, 'cards,', r.length, 'findings'); r.slice(0, 12).forEach(x => console.log('  ', x)); await p.close()
}
console.log(n, 'cards turned,', bad, 'problems'); await b.close(); process.exit(bad ? 1 : 0)
