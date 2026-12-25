// opens every page at one size: errors, sideways scrolling, clipped text, unreachable parts
import { createRequire } from 'module'
const req = createRequire('/home/claude/marginalia-trader/package.json'); const { chromium } = req('@playwright/test')
const [, , size = '412x915', theme = 'light', filter = ''] = process.argv, [w, h] = size.split('x').map(Number)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, hasTouch: w < 900, isMobile: w < 900 }), p = await c.newPage(), bad = []
let at = ''; p.on('pageerror', e => bad.push(`${at}: ${e.message}`)); p.on('console', m => m.type() === 'error' && bad.push(`${at}: ${m.text()}`))
await p.goto('file:///home/claude/tm-course/dist/index.html'); await p.waitForFunction(() => TM.ready); if (process.env.TR) { await p.evaluate(() => { TM.S().set.lang = 'tr'; dispatchEvent(new Event('pagehide')) }); await p.reload(); await p.waitForFunction(() => TM.ready) } if (process.env.AI) await p.locator('.aib').click()
const ids = await p.evaluate(() => TM.ORDER.map(l => l.id)); const pages = ['', 'review', 'practice', 'notes', 'formulas/fund', 'formulas/asset', 'settings', 't/fund/0', 't/quant/exam', 't/missed/all', ...(await p.evaluate(() => TM.BOOKS.map(b => 'c/' + b.id))), ...ids.map(i => 'l/' + i)].filter(x => x.includes(filter))
let n = 0
for (const x of pages) {
  at = x; await p.evaluate(x => { location.hash = '#/' + x }, x); await p.waitForTimeout(30)
  const r = await p.evaluate(async () => {
    const all = [...document.querySelectorAll('.cn .text')][0]; all?.click(); document.querySelectorAll('.ed,.box.read,.refs details,.below details,details.pg').forEach(d => { d.open = true }); await new Promise(r => setTimeout(r, 60))
    const o = [], W = document.documentElement.clientWidth; const pg = document.querySelector('.page'); if (pg.scrollWidth > pg.clientWidth + 1) o.push('page scrolls sideways ' + pg.scrollWidth)
    const vis = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && e.getClientRects().length }
    for (const e of document.querySelectorAll('main *')) { if (!vis(e) || e.closest('.math,.tw,.pic,svg,.katex,.sr')) continue; const b = e.getBoundingClientRect(); if (b.right > pg.getBoundingClientRect().right + 1.5 || b.left < pg.getBoundingClientRect().left - 1.5) { o.push(`outside: ${e.tagName}.${e.className} "${e.textContent.slice(0, 40)}" ${Math.round(b.left)}…${Math.round(b.right)}`); break } }
    for (const e of document.querySelectorAll('.tile,.b,.op,.crow,.msec,.ml,.mbk,.tab,.bi,.pa')) if (vis(e) && e.scrollWidth > e.clientWidth + 2) o.push(`cut: ${e.className} "${e.textContent.slice(0, 50)}"`)
    for (const s of document.querySelectorAll('svg.sim-plot')) { if (!vis(s)) continue; const v = s.getBoundingClientRect(); for (const t of s.querySelectorAll('text')) { const b = t.getBoundingClientRect(); if (b.width && (b.right > v.right + 3 || b.left < v.left - 3 || b.bottom > v.bottom + 4 || b.top < v.top - 4)) { o.push(`chart text outside: "${t.textContent}" in ${s.closest('.chart')?.querySelector('h3')?.textContent}`); break } } const T = [...s.querySelectorAll('text.sim-small,text.sim-tick')].map(t => [t, t.getBoundingClientRect()]); for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i][1], c = T[j][1]; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 5) { o.push(`chart text overlaps: "${T[i][0].textContent}" / "${T[j][0].textContent}" in ${s.closest('.chart')?.querySelector('h3')?.textContent}`); i = 1e9; break } } }
    for (const m of document.querySelectorAll('.math')) if (vis(m) && m.scrollWidth > m.clientWidth + 2) o.push(`formula scrolls: ${Math.round(m.scrollWidth / m.clientWidth * 100)}% "${m.textContent.slice(0, 40)}"`)
    if (document.querySelector('.texerr')) o.push('formula error'); if (/NaN|\[object|⟦|⟧|\\\\[a-z]/.test(document.querySelector('main').innerText)) o.push('odd text: ' + document.querySelector('main').innerText.match(/.{0,40}(NaN|\[object|⟦|⟧|\\\\[a-z]).{0,30}/)?.[0])
    const tw = document.createTreeWalker(document.querySelector('#app'), 4); while (tw.nextNode()) if (/^\s*(null|undefined|false|true)\s*$/.test(tw.currentNode.data) && !tw.currentNode.parentElement.closest('.katex')) { o.push('stray word: ' + tw.currentNode.data); break }
    return o
  }); n++; r.forEach(y => bad.push(`${x}: ${y}`))
}
const g = {}; for (const x of bad) { const k = x.replace(/^[^:]*: /, '').split(/[:"]/)[0]; (g[k] ||= []).push(x) }
console.log(size, theme, n, 'pages,', bad.length, 'findings'); for (const k in g) { console.log(`== ${k} (${g[k].length})`); g[k].slice(0, +(process.env.N || 14)).forEach(x => console.log('  ', x)) }
console.log('untranslated:', await p.evaluate(() => [...TM.MISS].join(' | '))); await b.close()
