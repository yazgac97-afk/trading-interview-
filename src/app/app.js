import '../ai/native.js'
import { h, T, tex, plain, t, VERSION, BOOKS, LES, BOOK, ORDER, S, setS, save, rec, isDone, doneIn, nextOf, prog, setCounters, dot, icon, btn, link, go, due, cardOf, grade, learned, addCard, addNote, forms, today, mark, shuffle, fit, MISS, toTop } from './core.js'
import { blocks, table } from './blocks.js'
import { goalsOf, redraw } from './chart.js'
import { question, exercise, runner } from './quiz.js'
import { fresh } from './gen.js'
import { W } from '../w/all.js'
import * as AI from '../ai/index.js'
import * as X from '../ai/text.js'
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = $('#app'), HT = document.documentElement
globalThis.tmLang = () => S.set.lang
// ───────── lesson = a row of parts ─────────
const cache = {}
export function parts(l) {
  if (cache[l.id]) return cache[l.id]
  const P = []; let cur = { h: '', b: [] }
  for (const b of l.b) { if (b.t === 'h') { if (cur.b.length) P.push(cur); cur = { h: b.x, b: [] } } else cur.b.push(b) } if (cur.b.length) P.push(cur)
  if (W[l.id]) { const w = P.findIndex(p => p.b.some(b => b.t === 'work')), f = P.findIndex(p => p.b.some(b => (b.t === 'box' && b.k === 'formula') || b.t === 'math')), i = w >= 0 && w < 4 ? w : f; P.splice((i < 0 ? 0 : i) + 1, 0, { h: 'Try it yourself', tr: 1, b: W[l.id].map((_, i) => ({ t: 'chart', i })) }) }
  if (l.ex) P.push({ h: 'Exercises', tr: 1, ex: 1 }); if (l.quiz) P.push({ h: 'Test your knowledge', tr: 1, qz: 1 })
  return cache[l.id] = P
}
setCounters(l => parts(l).length, goalsOf)
const ph = p => p.tr ? t(p.h) : p.h
const complete = l => { const r = rec(l.id); if (r.d) return false; r.d = Date.now(); learned(l); mark(); return true }
const allQuiz = l => !l.quiz || Object.keys(rec(l.id).q || {}).length >= l.quiz.length
/** the four things a lesson asks for: [name, done, of, share] */
const four = l => { const p = prog(l), n = parts(l).length; return l.drill ? [] : [['Read', Math.min(n, S.L[l.id]?.o || 0), n, p.read], ['Try it', p.gd, p.g, p.goal], ['Exercises', p.xd, l.ex?.length || 0, p.ex], ['Quiz', p.qd, l.quiz?.length || 0, p.quiz]].filter(x => x[2]) }

// ───────── frame: the menu on the left, the bar on top, the page, the AI at the side ─────────
const NAV = [['#/', 'home', 'Home'], ['#/review', 'cards', 'Review'], ['#/practice', 'target', 'Practice'], ['#/formulas', 'fx', 'Formulas'], ['#/notes', 'note', 'Notes']]
let keys = null, drawer = false, here = {}
const openB = new Set(), openS = new Set()
const ib = (ic, label, on, c = '') => h('button', { type: 'button', class: 'ib ' + c, title: t(label), 'aria-label': t(label), onclick: on }, icon(ic))
const badge = n => n ? h('em', {}, String(Math.min(n, 99))) : null
const ring = (a, b) => h('span', { class: 'ring' + (b && a >= b ? ' full' : ''), style: `--k:${b ? a / b * 360 : 0}deg`, 'aria-hidden': 'true' })
const menuEl = h('nav', { class: 'menu', 'aria-label': 'Menu' }), barEl = h('header', { class: 'bar' }), stepsEl = h('div', { class: 'lbar', hidden: true }), mainEl = h('main', { id: 'main', tabindex: '-1' }), botEl = h('nav', { class: 'bn', 'aria-label': 'Main' })
root.append(menuEl, h('div', { class: 'shade', onclick: () => setDrawer(false) }), h('div', { class: 'page' }, h('div', { class: 'tops' }, barEl, stepsEl), mainEl), botEl)
function drawMenu(center) {
  const y = menuEl.querySelector('.mtree')?.scrollTop || 0, n = due().length
  const row = b => {
    const o = openB.has(b.id), d = doneIn(b.all)
    return h('li', { class: 'mb' + (o ? ' open' : '') }, h('div', { class: 'mrow' + (here.book === b && !here.lesson ? ' on' : '') }, link(`#/c/${b.id}`, 'mbk', ring(d, b.all.length), h('span', {}, b.title), d ? h('small', {}, `${d}/${b.all.length}`) : null), h('button', { type: 'button', class: 'ib chev', 'aria-expanded': String(o), 'aria-label': `${b.title}: ${t(o ? 'Close' : 'Open')}`, onclick: () => { o ? openB.delete(b.id) : openB.add(b.id); drawMenu() } }, icon('down'))),
      o ? h('ol', { class: 'ms' }, b.sections.map(s => { const k = b.id + s.i, so = openS.has(k), sd = doneIn(s.lessons); return h('li', {}, h('button', { type: 'button', class: 'msec', 'aria-expanded': String(so), onclick: () => { so ? openS.delete(k) : openS.add(k); drawMenu() } }, h('span', { class: 'rn' + (sd === s.lessons.length ? ' full' : '') }, String(s.i + 1)), h('span', { html: s.title }), h('small', {}, `${sd}/${s.lessons.length}`)),
        so ? h('ul', {}, s.lessons.map(l => h('li', {}, h('a', { href: `#/l/${l.id}`, class: 'ml' + (l === here.lesson ? ' on' : ''), 'aria-current': l === here.lesson ? 'page' : null }, dot(l, l === here.lesson), h('span', { html: T(l.title) }))))) : null) })) : null)
  }
  const item = ([href, ic, l]) => h('a', { href, class: 'mi' + (here.nav === href ? ' on' : ''), 'aria-current': here.nav === href ? 'page' : null }, icon(ic), h('span', {}, t(l)), l === 'Review' ? badge(n) : null)
  const lang = h('div', { class: 'lang', role: 'group', 'aria-label': t('Language of the buttons') }, [['en', 'EN'], ['tr', 'TR']].map(([k, l]) => h('button', { type: 'button', class: S.set.lang === k ? 'on' : '', 'aria-pressed': String(S.set.lang === k), onclick: () => setLang(k) }, l)))
  const tree = h('div', { class: 'mtree' }, h('h2', {}, t('Courses')), h('ol', {}, BOOKS.filter(b => b.kind === 'c').map(row)), h('h2', {}, t('Trainers')), h('ol', {}, BOOKS.filter(b => b.kind === 't').map(row)))
  menuEl.replaceChildren(h('div', { class: 'mtop' }, link('#/', 'brand', h('span', { class: 'mark', 'aria-hidden': 'true' }), h('span', {}, 'Trader Math Course')), ib('side', 'Hide the menu', () => { S.set.nomenu = true; save(); layout() }, 'mhide'), ib('close', 'Close', () => setDrawer(false), 'mx')),
    h('button', { type: 'button', class: 'mfind', onclick: () => palette() }, icon('search'), h('span', {}, t('Search or jump to…')), h('kbd', {}, 'Ctrl K')), h('div', { class: 'mnav' }, NAV.map(item)), tree, h('div', { class: 'mfoot' }, item(['#/settings', 'gear', 'Settings']), lang))
  if (center) requestAnimationFrame(() => { const on = tree.querySelector('.on'); if (on) { const a = on.getBoundingClientRect(), b = tree.getBoundingClientRect(); if (a.top < b.top + 30 || a.bottom > b.bottom - 30) tree.scrollTop += a.top - b.top - b.height / 2.6 } }); tree.scrollTop = y
}
const setLang = k => { if (S.set.lang === k) return; S.set.lang = k; AI.settings.answerLanguage = k === 'tr' && AI.settings.answerLanguage === 'English' ? 'Turkish' : k === 'en' && AI.settings.answerLanguage === 'Turkish' ? 'English' : AI.settings.answerLanguage; save(true); location.reload() }
function drawBar({ title, crumbs, back, prev, next }) {
  const cr = h('div', { class: 'crumbs' }, (crumbs || []).flatMap(([href, x], i) => [i ? h('i', { 'aria-hidden': 'true' }, icon('next')) : null, href ? h('a', { href, html: x }) : h('span', { html: x })]), crumbs ? null : h('b', {}, title))
  barEl.replaceChildren(ib('side', 'Show the menu', () => { if (innerWidth >= 760 && !S.set.nomenu) return setDrawer(true); S.set.nomenu = false; save(); layout(); if (!HT.classList.contains('hasmenu')) setDrawer(true) }, 'mshow'), back ? link(back, 'ib bback', icon('back'), h('span', { class: 'sr' }, t('Back'))) : link('#/', 'bbrand', h('span', { class: 'mark', 'aria-hidden': 'true' })), h('b', { class: 'btitle' }, title), cr,
    prev !== undefined ? h('div', { class: 'hop' }, prev ? link(`#/l/${prev.id}`, 'ib', icon('back'), h('span', { class: 'sr' }, t('Previous lesson') + ': ' + plain(prev.title))) : null, next ? link(`#/l/${next.id}`, 'ib', icon('next'), h('span', { class: 'sr' }, t('Next lesson') + ': ' + plain(next.title))) : null) : null,
    ib('search', 'Search', () => palette(), 'bfind'), ib('type', 'Page colours and text size', e => looks(e.currentTarget)), h('button', { type: 'button', class: 'bchat', title: t('Chat about this lesson'), onclick: () => AI.chat() }, icon('chat'), h('span', {}, 'Chat')), h('button', { type: 'button', class: 'aib', 'aria-expanded': String(AI.isOpen()), onclick: () => AI.setDock(!AI.isOpen(), true) }, icon('spark'), h('span', {}, 'AI')))
}
function drawBottom() {
  const n = due().length, it = (ic, l, on, active, x) => h('button', { type: 'button', class: 'bi' + (active ? ' on' : '') + (l === 'AI' ? ' bai' : ''), 'aria-current': active ? 'page' : null, onclick: on }, icon(ic), h('span', {}, t(l)), x), a = AI.isOpen(), to = x => () => { AI.setDock(false); setDrawer(false); go(x); if (location.hash === x) toTop() }
  botEl.replaceChildren(it('home', 'Home', to('#/'), !a && !drawer && here.nav === '#/'), it('list', 'Courses', () => { AI.setDock(false); setDrawer(!drawer) }, !a && (drawer || here.nav === 'c')), it('spark', 'AI', () => { setDrawer(false); AI.setDock(!AI.isOpen()) }, a), it('cards', 'Review', to('#/review'), !a && !drawer && here.nav === '#/review', badge(n)), it('target', 'Practice', to('#/practice'), !a && !drawer && here.nav === '#/practice'))
}
function frame({ main, nav, title, book, lesson, steps, wide, ...bar }) {
  closePal(); pop?.close(); here = { nav: nav || '#/', book: book || lesson?.book || null, lesson: lesson || null }; if (here.book && nav === 'c') { openB.add(here.book.id); if (lesson) openS.add(here.book.id + lesson.sec.i) }
  drawer = false; root.classList.remove('drawer'); drawMenu(true); drawBar({ title: title || 'Trader Math Course', ...bar }); drawBottom(); stepsEl.hidden = !steps; stepsEl.replaceChildren(...(steps || []))
  mainEl.className = wide ? 'wide' : ''; mainEl.replaceChildren(main); document.title = (title ? title + ' – ' : '') + 'Trader Math Course'; layout(); fit(mainEl)
}
function setDrawer(v) { if (drawer === v) return; drawer = v; root.classList.toggle('drawer', v); drawBottom(); if (v) { drawMenu(true); $('.mx')?.focus({ preventScroll: true }) } }
/** who gets which space: phone, open Fold, PC, with or without the AI */
function layout() {
  const w = innerWidth, phone = w < 760, ai = AI.isOpen(), dock = ai && !phone ? AI.width() : 0, free = w - dock, menu = !phone && !S.set.nomenu && free >= 840, c = free - (menu ? 288 : 0)
  const k = { phone, hasmenu: menu, aidock: ai, narrow: c < 720, roomy: c >= 1040 }; for (const x in k) HT.classList.toggle(x, !!k[x]); HT.style.setProperty('--dock', dock + 'px'); if (menu && drawer) { drawer = false; root.classList.remove('drawer') }
  $('.aib')?.setAttribute('aria-expanded', String(ai)); drawBottom(); requestAnimationFrame(() => { redraw(); fit(mainEl) })
}
// ───────── small pop-ups of the bar ─────────
let pop = null
function popup(at, c, ...kids) {
  if (pop?.at === at) return pop.close(); pop?.close(); const r = at.getBoundingClientRect(), el = h('div', { class: 'pp ' + c }, ...kids), off = e => { if (!el.contains(e.target) && !at.contains(e.target)) pop?.close() }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); pop?.close(); at.focus() } }
  pop = { at, close: () => { el.remove(); document.removeEventListener('pointerdown', off, true); document.removeEventListener('keydown', key, true); at.setAttribute('aria-expanded', 'false'); pop = null } }; at.setAttribute('aria-expanded', 'true'); root.append(el)
  el.style.top = r.bottom + 6 + 'px'; el.style.left = Math.max(8, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 8)) + 'px'; document.addEventListener('pointerdown', off, true); document.addEventListener('keydown', key, true)
}
const seg = (k, opts, then) => { const d = h('div', { class: 'seg' }), dr = () => d.replaceChildren(...opts.map(([v, l, c]) => h('button', { type: 'button', class: (c || '') + (S.set[k] === v ? ' on' : ''), 'aria-pressed': String(S.set[k] === v), onclick: () => { S.set[k] = v; save(true); look(); dr(); then?.() } }, l))); dr(); return d }
const THEMES = () => [['light', t('White'), 'th th-l'], ['sepia', t('Yellow'), 'th th-s'], ['dark', t('Black'), 'th th-d'], ['auto', t('Like the device'), 'th th-a']], SIZES = () => [[0, t('Small')], [1, t('Normal')], [2, t('Large')]]
const looks = at => popup(at, 'look', h('b', {}, t('Page')), seg('theme', THEMES()), h('b', {}, t('Text size')), seg('size', SIZES(), () => { redraw(); fit(mainEl) }), h('b', {}, t('Lessons open')), seg('all', [[false, t('Part by part')], [true, t('All at once')]], () => here.lesson && route()))
// ───────── search and jump, on every page ─────────
let pal = null, IDX = null
const closePal = () => { if (!pal) return; const b = pal.back; pal.el.remove(); HT.classList.remove('nopage'); pal = null; if (b?.isConnected) b.focus({ preventScroll: true }) }
const words = o => typeof o === 'string' ? o : Array.isArray(o) ? o.map(words).join(' ') : o?.t === 'math' ? '' : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => 'xbiscqwo'.includes(k) || k === 'title' || k === 'rows').map(([, v]) => words(v)).join(' ') : ''
const index = () => IDX ||= ORDER.map(l => ({ l, a: plain(`${l.n} ${l.title}`).toLowerCase(), s: plain(l.sum), x: plain(words(l.b) + ' ' + words(l.ex || []) + ' ' + words(l.quiz || [])), f: forms(l).map(f => plain(f.title === 'Formula' ? l.title : f.title)) }))
function hits(q) {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), hl = s => { let o = esc(s); for (const y of w) o = o.replace(new RegExp(y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), m => `\u0001${m}\u0002`); return o.replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>') }
  const row = (href, ic, a, b, on) => ({ href, on, ic, a, b }), pages = [...NAV.map(([hr, ic, l]) => row(hr, ic, t(l))), row('#/settings', 'gear', t('Settings')), row(null, 'spark', t('Open the AI panel'), '', () => AI.setDock(true, true)), row(null, 'chat', t('Chat about this lesson'), '', () => AI.chat()), row(null, 'bulb', t('Tutor session on this lesson'), '', () => AI.tutor())]
  if (!w.length) { const r = S.H.map(id => LES[id]).filter(Boolean).slice(0, 5); return [[t('Last lessons'), r.map(l => row(`#/l/${l.id}`, 'clock', `<span class="n">${l.n}</span>${T(l.title)}`, l.book.title))], [t('Go to'), pages]] }
  const D = index(), a = D.filter(d => w.every(y => d.a.includes(y))).slice(0, 8), fs = D.flatMap(d => d.f.map(f => [d, f])).filter(([, f]) => w.every(y => f.toLowerCase().includes(y))).slice(0, 5), pg = pages.filter(p => w.every(y => plain(p.a).toLowerCase().includes(y))), bk = BOOKS.filter(b => w.every(y => b.title.toLowerCase().includes(y)))
  const txt = D.filter(d => !a.includes(d)).map(d => { const lx = d.x.toLowerCase(), ls = d.s.toLowerCase(); if (!w.every(y => d.a.includes(y) || ls.includes(y) || lx.includes(y))) return null; return { d, sc: w.reduce((s, y) => s + (d.a.includes(y) ? 10 : 0) + (ls.includes(y) ? 4 : 0) + Math.min(3, lx.split(y).length - 1), 0), i: lx.indexOf(w.find(y => lx.includes(y)) ?? '\0') } }).filter(Boolean).sort((x, y) => y.sc - x.sc).slice(0, 30)
  return [[t('Go to'), [...pg, ...bk.map(b => row(`#/c/${b.id}`, 'book', hl(b.title), `${b.all.length} ${t('lessons')}`))]], [t('Lessons'), a.map(d => row(`#/l/${d.l.id}`, 'book', `<span class="n">${d.l.n}</span>${T(d.l.title)}`, d.l.book.title))], [t('Formulas'), fs.map(([d, f]) => row(`#/l/${d.l.id}`, 'fx', hl(f), `${d.l.n} ${plain(d.l.title)}`))], [t('In the text'), txt.map(({ d, i }) => row(`#/l/${d.l.id}`, 'list', `<span class="n">${d.l.n}</span>${T(d.l.title)}`, `<span>${i >= 0 ? (i > 40 ? '…' : '') + hl(d.x.slice(Math.max(0, i - 40), i + 110)) + '…' : hl(d.s)}</span>`))]]
}
function palette(q0 = '') {
  if (pal) return closePal(); pop?.close(); const list = h('div', { class: 'plist', role: 'listbox' }); let rows = [], k = 0
  const sel = i => { rows[k]?.classList.remove('sel'); k = Math.max(0, Math.min(rows.length - 1, i)); rows[k]?.classList.add('sel'); rows[k]?.scrollIntoView({ block: 'nearest' }) }
  const run = q => { rows = []; const g = hits(q).filter(x => x[1].length); list.replaceChildren(...(g.length ? g.flatMap(([n, r]) => [h('h3', {}, n), ...r.map(x => { const e = h(x.href ? 'a' : 'button', { href: x.href, type: x.href ? null : 'button', class: 'prow', role: 'option', onclick: () => { closePal(); setDrawer(false); if (x.href) { if (location.hash === x.href) toTop() } else x.on() } }, icon(x.ic), h('span', { class: 'pa', html: x.a }), x.b ? h('small', { html: x.b }) : null); rows.push(e); return e })]) : [h('p', {}, t('Nothing found. Try one word, or an English term.'))])); k = 0; sel(0); list.scrollTop = 0 }
  const inp = h('input', { type: 'search', value: q0, placeholder: t('Lesson, formula, word…'), 'aria-label': t('Search'), oninput: e => run(e.target.value), onkeydown: e => { if (e.key === 'ArrowDown') { e.preventDefault(); sel(k + 1) } else if (e.key === 'ArrowUp') { e.preventDefault(); sel(k - 1) } else if (e.key === 'Enter') { e.preventDefault(); rows[k]?.click() } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePal() } } })
  const el = h('div', { class: 'pal', role: 'dialog', 'aria-label': t('Search'), onpointerdown: e => { if (e.target === el) closePal() } }, h('div', { class: 'pbox' }, h('div', { class: 'phead' }, icon('search'), inp, ib('close', 'Close', closePal)), list)); pal = { el, back: document.activeElement }; root.append(el); HT.classList.add('nopage'); run(q0); inp.focus()
}
globalThis.tmBack = () => { if (AI.closeTopLayer()) return true; if (pal) { closePal(); return true } if (pop) { pop.close(); return true } if (drawer) { setDrawer(false); return true } if (AI.isOpen() && innerWidth < 760) { AI.setDock(false); return true } return false }
const pbar = (a, b) => h('span', { class: 'pb' }, h('i', { style: `width:${b ? a / b * 100 : 0}%` }))

// ───────── home ─────────
const path = b => h('span', { class: 'path' }, b.sections.map(s => { const d = doneIn(s.lessons), k = d / s.lessons.length; return h('a', { href: `#/c/${b.id}/${s.i + 1}`, class: k === 1 ? 'full' : k > 0 ? 'some' : '', style: `--k:${k * 360}deg`, title: `${s.i + 1}  ${plain(s.title)}, ${d}/${s.lessons.length}`, 'aria-label': plain(s.title) }) }))
const fourEl = l => h('ul', { class: 'four' }, four(l).map(([k, a, b, v]) => h('li', { class: v >= 1 ? 'on' : v > 0 ? 'some' : '' }, h('span', {}, t(k)), h('b', {}, `${a}/${b}`), pbar(a, b))))
const missed = () => ORDER.flatMap(l => (l.quiz || []).map((q, i) => ({ ...q, L: l, card: `q:${l.id}:${i}`, i })).filter(q => S.L[l.id]?.q?.[q.i]?.ok === 0))
function todo() {
  const n = due().length, out = [], m = missed().length
  if (n) out.push(['#/review', 'cards', t(n === 1 ? '1 card to review' : '{n} cards to review', { n }), t('About {m} minutes', { m: Math.max(1, Math.round(n * 0.35)) })])
  const ready = BOOKS.flatMap(b => b.sections.map(s => [b, s])).find(([b, s]) => s.lessons.some(l => l.quiz) && doneIn(s.lessons) === s.lessons.length && !(S.X[`${b.id}:${s.i}`]?.p >= 0.8)); if (ready) out.push([`#/t/${ready[0].id}/${ready[1].i}`, 'flag', t('Section test') + ': ' + plain(ready[1].title), t('You finished every lesson of it')])
  if (m) out.push(['#/t/missed/all', 'reset', t(m === 1 ? '1 question you got wrong' : '{n} questions you got wrong', { n: m }), t('Try them again')])
  const dr = ORDER.filter(l => l.drill).sort((a, b) => (S.L[a.id]?.dr?.k || 0) - (S.L[b.id]?.dr?.k || 0))[0]; if (dr && out.length < 4) out.push([`#/l/${dr.id}`, 'target', t('Drill') + ': ' + plain(dr.title), t('Ten questions with fresh numbers')])
  return out
}
function home() {
  const last = LES[S.last.id], b = last?.book, nx = b && nextOf(b), started = doneIn(ORDER) || last
  const row = b => { const d = doneIn(b.all); return h('li', { class: 'crow' }, h('div', { class: 'ct' }, link(`#/c/${b.id}`, 'cl', b.title), h('p', {}, b.desc[0])), path(b), h('span', { class: 'cn2' }, d ? `${d}/${b.all.length}` : `${b.all.length} ${t('lessons')}`)) }
  frame({ nav: '#/', title: t('Home'), wide: true, main: h('div', { class: 'home' },
    h('div', { class: 'htop' }, nx ? h('section', { class: 'hero' }, h('p', { class: 'muted' }, `${b.title}, ${t('section')}\u00a0${nx.sec.i + 1}`), h('h1', {}, h('span', { class: 'n' }, nx.n), h('span', { html: T(nx.title) })), nx.sum ? h('p', { class: 'lead', html: T(nx.sum) }) : null, nx.drill ? null : fourEl(nx), h('div', { class: 'rf' }, link(`#/l/${nx.id}`, 'b main big', t(S.L[nx.id] ? 'Continue' : 'Start the lesson')), link(`#/c/${b.id}/${nx.sec.i + 1}`, 'b soft', t('Open the section'))))
      : h('section', { class: 'hero' }, h('h1', {}, t(started ? 'Pick your next course' : 'Learn it by moving it')), h('p', { class: 'lead' }, t('{n} lessons from your workbooks. Each one has something to drag, something to compute and a few questions at the end. The AI beside them explains anything you select.', { n: ORDER.length })), h('div', { class: 'rf' }, link('#/l/fund-1.1', 'b main big', t('Start with probability')))),
      h('section', { class: 'todo' }, h('h2', {}, t('Today')), h('ul', {}, todo().map(([href, ic, a, s]) => h('li', {}, link(href, '', icon(ic), h('span', {}, h('b', {}, a), h('small', {}, s)), icon('next'))))))),
    h('section', {}, h('h2', { class: 'gh' }, t('Courses')), h('ul', { class: 'clist' }, BOOKS.filter(b => b.kind === 'c').map(row))),
    h('section', {}, h('h2', { class: 'gh' }, t('Trainers')), h('p', { class: 'muted gp' }, t('Ten short lessons each, then drills with fresh numbers.')), h('ul', { class: 'clist' }, BOOKS.filter(b => b.kind === 't').map(row)))) })
}
// ───────── course page ─────────
function course(id, sec) {
  const b = BOOK[id]; if (!b) return home(); const nx = nextOf(b), d = doneIn(b.all), T0 = S.X[`exam:${b.id}`]
  const row = l => h('li', { class: 'tl', 'data-s': plain(`${l.n} ${l.title} ${l.sum}`).toLowerCase() }, link(`#/l/${l.id}`, '', dot(l, l === nx), h('div', {}, h('b', {}, h('span', { class: 'n' }, l.n), h('span', { html: T(l.title) }), l === nx && S.last[b.id] ? h('em', { class: 'here' }, t('You are here')) : null), l.sum ? h('p', { html: T(l.sum) }) : l.drill ? h('p', {}, `${l.drill.length} ${t('questions')}`) : null)))
  const secs = b.sections.map(s => {
    const dn = doneIn(s.lessons), q = s.lessons.some(l => l.quiz), best = S.X[`${b.id}:${s.i}`]
    return h('details', { class: 'ts', id: `s${s.i + 1}`, open: !S.set.shut?.[`${b.id}${s.i}`], ontoggle: e => { (S.set.shut ||= {})[`${b.id}${s.i}`] = !e.target.open; save() } }, h('summary', {}, h('span', { class: 'rn' + (dn === s.lessons.length ? ' full' : '') }, String(s.i + 1)), h('div', {}, h('h2', { html: s.title }), s.sum ? h('p', { html: T(s.sum) }) : null), h('span', { class: 'sd' }, `${dn}/${s.lessons.length}`, icon('down'))),
      h('ol', {}, s.lessons.map(row), q ? h('li', { class: 'tl test' }, link(`#/t/${b.id}/${s.i}`, '', h('span', { class: 'dot flag' + (best?.p >= 0.8 ? ' done' : '') }, icon('check')), h('div', {}, h('b', {}, t('Section test')), h('p', {}, best ? t('Best: {a} of {b}', { a: best.ok, b: best.n }) : t('Up to ten questions from this section, answers at the end.'))))) : null))
  })
  const none = h('p', { class: 'muted', hidden: true }, t('No lesson with these words. The search in the menu looks through all courses.'))
  const find = h('input', { type: 'search', class: 'find', placeholder: t('Search lessons in this course'), 'aria-label': t('Search lessons in this course'), oninput: e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let any = false; for (const s of secs) { let k = 0; for (const li of s.querySelectorAll('.tl')) { const ok = !w.length || (li.dataset.s && w.every(x => li.dataset.s.includes(x))); li.hidden = !ok; k += ok ? 1 : 0 } s.hidden = !k; if (k) any = true; if (w.length) s.open = true } none.hidden = any } })
  const more = h('div', { class: 'more', hidden: true }, h('p', {}, b.desc[1]), b.plan ? [h('h3', {}, t('Suggested plan')), table(b.plan)] : null)
  const mb = h('button', { type: 'button', class: 'b text', onclick: () => { more.hidden = !more.hidden; mb.firstChild.data = t(more.hidden ? 'Show more' : 'Show less'); mb.classList.toggle('up', !more.hidden) } }, t('Show more'), icon('down'))
  const all = v => () => secs.forEach(s => { s.open = v })
  frame({ nav: 'c', back: '#/', title: b.title, book: b, crumbs: [['#/', t('Courses')], [null, b.title]], main: h('article', { class: 'course' },
    h('h1', {}, b.title), h('p', { class: 'facts' }, h('span', {}, `${b.sections.length} ${t('sections')}`), h('span', {}, `${b.all.length} ${t('lessons')}`), h('span', {}, `${b.nq + b.nx + b.nd} ${t('questions')}`), d ? h('span', { class: 'good' }, `${d} ${t('done')}`) : null), h('p', { class: 'lead' }, b.desc[0]), more, mb,
    nx ? link(`#/l/${nx.id}`, 'cont', h('div', {}, h('small', {}, t(d || S.last[b.id] ? 'Continue the course' : 'Start the course')), h('b', {}, `${nx.n} `, h('span', { html: T(nx.title) }))), h('span', { class: 'b main' }, t(d || S.last[b.id] ? 'Continue' : 'Start'))) : h('div', { class: 'cont' }, h('div', {}, h('b', {}, t('Course finished')), h('small', {}, t('Keep it fresh with the exam and the daily review.')))),
    h('div', { class: 'ftools' }, find, b.sections.length > 2 ? [btn(t('Open all'), all(true), 'text'), btn(t('Close all'), all(false), 'text')] : null), none, h('div', { class: 'tline' }, secs),
    b.nq > 20 ? link(`#/t/${b.id}/exam`, 'cont exam', h('div', {}, h('b', {}, t('Course exam')), h('small', {}, T0 ? t('Best: {a} of {b}', { a: T0.ok, b: T0.n }) : t('25 questions from all sections, answers at the end.'))), h('span', { class: 'b soft' }, t('Start'))) : null,
    b.vals || b.nota || b.src ? h('section', { class: 'refs' }, b.vals ? h('details', {}, h('summary', {}, icon('next'), t('Values to know cold')), table({ rows: b.vals }), btn(t('Add these to my review'), e => { b.vals.forEach((_, i) => addCard(`v:${b.id}:${i}`, true)); save(); e.currentTarget.replaceWith(h('p', { class: 'msg ok' }, icon('check'), t('Added'))); drawMenu() }, 'soft')) : null, b.nota ? h('details', {}, h('summary', {}, icon('next'), t('Notation')), table(b.nota)) : null, b.src ? h('details', {}, h('summary', {}, icon('next'), t('Sources')), h('ul', {}, b.src.map(x => h('li', { html: T(x) })))) : null) : null) })
  AI.onPage(nx?.book === b ? nx : b.all[0]); if (sec) requestAnimationFrame(() => { const s = $(`#s${sec}`); if (s) { s.open = true; s.scrollIntoView() } })
}
// ───────── lesson page ─────────
let jump = () => {}, spy = null
const visit = l => { S.last.id = l.id; S.last[l.book.id] = l.id; S.H = [l.id, ...S.H.filter(x => x !== l.id)].slice(0, 8); save() }
const crumbs = l => [[`#/c/${l.book.id}`, l.book.title], [`#/c/${l.book.id}/${l.sec.i + 1}`, `${l.sec.i + 1} ${l.sec.title}`], [null, l.n]]
function below(l) {
  const f = forms(l), o = []
  if (f.length) o.push(h('section', { class: 'sf' }, h('h3', {}, t('Formulas of this lesson')), f.map(b => h('details', {}, h('summary', {}, icon('next'), h('span', { html: T(b.title === 'Formula' ? l.title : b.title) })), blocks(b.b)))))
  if (l.bt) o.push(h('section', { class: 'sb' }, h('h3', {}, t('Related brainteasers')), h('ul', {}, l.bt.map(x => h('li', { html: T(x) })))))
  if (l.note) o.push(h('section', {}, h('h3', {}, t('More practice')), l.note.map(x => h('p', { class: 'muted', html: T(x) })))); return o
}
function lesson(id) {
  const l = LES[id]; if (!l) return home(); if (l.drill) return drill(l)
  const b = l.book, P = parts(l), r = rec(id); visit(l)
  const body = h('div', { class: 'parts' }), foot = h('div', { class: 'pf' }), bel = h('div', { class: 'below' }, below(l)), at = { Read: 0, 'Try it': P.findIndex(p => p.b?.some(x => x.t === 'chart' || x.t === 'sim')), Exercises: P.findIndex(p => p.ex), Quiz: P.findIndex(p => p.qz) }
  let n = 0, seenP = 0, held = false; const free = () => { held = false }
  const tabs = h('div', { class: 'tabs' }), drawTabs = () => { const v = Object.entries(at).filter(x => x[1] >= 0), cur = v.filter(x => x[1] <= seenP).sort((x, y) => y[1] - x[1])[0]?.[0]; tabs.replaceChildren(...four(l).map(([k, a, c, sh]) => h('button', { type: 'button', class: 'tab' + (k === cur ? ' on' : '') + (sh >= 1 ? ' ok' : ''), 'aria-current': k === cur ? 'true' : null, onclick: () => jump(at[k]) }, h('span', {}, t(k)), sh >= 1 ? icon('check') : h('small', {}, `${a}/${c}`)))) }
  const toc = h('button', { type: 'button', class: 'tab toc', 'aria-expanded': 'false', 'aria-label': t('Contents'), onclick: e => popup(e.currentTarget, 'tocp', h('b', {}, t('In this lesson')), P.map((p, i) => h('button', { type: 'button', class: (i < n ? 'seen' : '') + (i === seenP ? ' now' : ''), onclick: () => { pop.close(); jump(i) }, html: T(ph(p) || t('Read')) }))) }, icon('list'), h('span', {}, t('Contents')))
  const upd = () => { drawTabs(); menuEl.querySelector('.ml.on .dot')?.replaceWith(dot(l, true)) }
  const check = () => { if ((r.o || 0) >= P.length && allQuiz(l) && complete(l)) { end(); drawMenu(); drawBottom(); return } upd() }
  const add = focus => {
    const i = n, p = P[i], el = h('section', { class: 'part', id: `p${i}` }, p.h ? h('h2', { tabindex: '-1', html: T(ph(p)) }) : null)
    if (p.ex) el.append(h('p', { class: 'muted' }, t('Try each one before you open the solution. What you mark as not solved comes back in your review.')), ...l.ex.map(x => exercise(x, l, check)))
    else if (p.qz) el.append(...l.quiz.map((q, k) => question(q, { L: l, n: k + 1, prev: r.q?.[k]?.a, onAnswer: (ok, a) => { (r.q ||= {})[k] = { a, ok: ok ? 1 : 0 }; if (!ok) addCard(`q:${l.id}:${k}`); mark(); check() } })), l.rec ? h('p', { class: 'muted small' }, t('One or more answer options of this quiz were written for this app; the question itself is from the course.')) : '')
    else el.append(...blocks(p.b, l))
    body.append(el); fit(el); n++; spy?.observe(el)
    if (n > (r.o || 0)) { r.o = n; save() }
    if (focus) { el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.querySelector('h2')?.focus({ preventScroll: true }) }
  }
  const i = b.all.indexOf(l), nx = b.all[i + 1], pv = b.all[i - 1]
  const end = () => {
    const last = l === l.sec.lessons.at(-1) && l.sec.lessons.some(x => x.quiz); foot.replaceChildren(); bel.hidden = n < P.length
    if (n < P.length) { foot.append(h('div', { class: 'cn' }, btn([t('Continue'), P[n].h ? h('small', { html: T(ph(P[n])) }) : null], () => { add(true); end(); check() }, 'main big'), btn(t('Show the whole lesson'), () => { while (n < P.length) add(); end(); check() }, 'text'))) }
    else foot.append(h('div', { class: 'dn' + (r.d ? ' on' : '') }, r.d ? h('p', {}, icon('check'), t('Lesson done')) : h('p', { class: 'muted' }, l.quiz ? t('Answer the questions to finish the lesson, or') + ' ' : '', btn(t('Mark as done'), () => { complete(l); end(); drawMenu() }, 'text')), last ? link(`#/t/${b.id}/${l.sec.i}`, 'b soft', t('Section test')) : null))
    foot.append(h('nav', { class: 'pn' }, pv ? link(`#/l/${pv.id}`, 'pv', icon('back'), h('span', {}, h('small', {}, t('Previous lesson')), h('span', { html: T(pv.title) }))) : h('span', {}), nx ? link(`#/l/${nx.id}`, 'nx' + (r.d ? ' hot' : ''), h('span', {}, h('small', {}, t('Next lesson')), h('span', { html: T(nx.title) })), icon('next')) : link(`#/c/${b.id}`, 'nx', h('span', {}, h('small', {}, t('Back to course')), h('span', {}, b.title)), icon('next')))); upd()
  }
  jump = i => { held = true; while (n <= i) add(); end(); check(); const e = $(`#p${i}`); if (i === 0) toTop(); else e?.scrollIntoView({ block: 'start' }); seenP = i; drawTabs() }
  frame({ nav: 'c', back: `#/c/${b.id}/${l.sec.i + 1}`, title: plain(l.title), lesson: l, crumbs: crumbs(l), prev: pv || null, next: nx || null, steps: [tabs, toc], main: h('article', { class: 'lesson' }, h('h1', {}, h('span', { class: 'n' }, l.n), h('span', { html: T(l.title) })), l.sum ? h('p', { class: 'lead', html: T(l.sum) }) : null, body, foot, bel) }); AI.onPage(l)
  spy?.disconnect(); const vis = new Set(); spy = new IntersectionObserver(es => { for (const e of es) { const k = +e.target.id.slice(1); e.isIntersecting ? vis.add(k) : vis.delete(k) } if (vis.size) { const m = Math.min(...vis); if (m !== seenP && !held) { seenP = m; drawTabs() } } }, { rootMargin: '-120px 0px -60% 0px' })
  const want = S.set.all ? P.length : Math.max(1, r.o || 0); while (n < Math.min(want, P.length)) add(); end(); check()
  const ev = () => upd(), HOLD = ['wheel', 'touchmove', 'keydown']; addEventListener('tm-progress', ev); HOLD.forEach(x => addEventListener(x, free, { passive: true })); leave = () => { removeEventListener('tm-progress', ev); HOLD.forEach(x => removeEventListener(x, free)); spy?.disconnect() }
  keys = e => { if (e.key === 'n' && n < P.length) { add(true); end(); check() } else if (e.key === 'ArrowRight' && !e.altKey && e.shiftKey) { if (nx) go(`#/l/${nx.id}`) } else if (e.key === 'ArrowLeft' && e.shiftKey) { if (pv) go(`#/l/${pv.id}`) } else return false; return true }
}
// ───────── drills ─────────
const bestOf = r => r?.dr ? t('Best: {a} of {b}, {s} s a question. Runs: {k}.', { a: r.dr.ok, b: r.dr.n, s: Math.round(r.dr.s / r.dr.n), k: r.dr.k }) : ''
function drill(l) {
  const b = l.book, r = rec(l.id); visit(l); const box = h('div', {}), i = b.all.indexOf(l)
  const menu = () => { keys = null; const f = fresh(l.id); const run = o => { const R = runner({ ...o, L: l, onEnd: x => { if (!x.n) return; const o = r.dr; r.dr = { ...(!o || x.p > o.ok / o.n || (x.p === o.ok / o.n && x.s / x.n < o.s / o.n) ? { ok: x.ok, n: x.n, s: x.s } : { ok: o.ok, n: o.n, s: o.s }), k: (o?.k || 0) + 1 }; complete(l); save() } }); R.el.back = btn(t('Back'), menu, 'text'); box.replaceChildren(R.el); keys = e => R.key(e.key); toTop() }
    box.replaceChildren(r.dr ? h('p', { class: 'muted' }, bestOf(r)) : '', h('div', { class: 'modes' }, h('button', { type: 'button', class: 'mode', onclick: () => run({ more: f, count: 10 }) }, h('b', {}, t('Ten questions')), h('span', {}, t('Fresh numbers every time. Aim for ten right in under two minutes.'))), h('button', { type: 'button', class: 'mode', onclick: () => run({ more: f }) }, h('b', {}, t('Endless')), h('span', {}, t('Keep going until you press Finish.'))), h('button', { type: 'button', class: 'mode', onclick: () => run({ list: l.drill.map(q => ({ ...q })) }) }, h('b', {}, t('The original ten')), h('span', {}, t('The {n} questions from the workbook, with their solutions.', { n: l.drill.length }))))) }
  frame({ nav: 'c', back: `#/c/${b.id}`, title: plain(l.title), lesson: l, crumbs: crumbs(l), prev: b.all[i - 1] || null, next: b.all[i + 1] || null, main: h('article', { class: 'lesson' }, h('h1', {}, h('span', { class: 'n' }, l.n), l.title), l.sum ? h('p', { class: 'lead', html: T(l.sum) }) : null, l.b.length ? h('details', { class: 'box read' }, h('summary', {}, icon('next'), t('How to do it')), blocks(l.b, l)) : null, box) }); AI.onPage(l); menu()
}
// ───────── section test, exam, missed questions ─────────
function test(id, s) {
  const miss = id === 'missed', b = BOOK[id]; if (!b && !miss) return home(); const exam = s === 'exam', sec = b?.sections[+s], pool = miss ? missed() : (exam ? b.all : sec.lessons).flatMap(l => (l.quiz || []).map((q, i) => ({ ...q, L: l, card: `q:${l.id}:${i}`, i }))), k = miss ? null : exam ? `exam:${b.id}` : `${b.id}:${s}`, n = Math.min(exam ? 25 : 10, pool.length), box = h('div', {}), name = t(miss ? 'Questions you got wrong' : exam ? 'Course exam' : 'Section test'), back = miss ? '#/practice' : `#/c/${b.id}${exam ? '' : '/' + (sec.i + 1)}`
  const start = () => { const list = shuffle(pool).slice(0, n), R = runner({ list, silent: !miss, onEnd: x => { if (k) { const o = S.X[k]; if (!o || x.p >= o.p) S.X[k] = { ok: x.ok, n: x.n, p: x.p } } save() }, onOne: (q, ok, a) => { if (miss && ok) { rec(q.L.id).q[q.i] = { a, ok: 1 }; save() } } }); R.el.back = link(back, 'b text', t('Back')); box.replaceChildren(R.el); keys = e => R.key(e.key); toTop() }
  if (!n) box.append(h('p', {}, t('Nothing here. Every quiz question you answered was right.')), link('#/practice', 'b main', t('Practice'))); else box.append(h('p', {}, miss ? t('{n} questions. The answer comes right after each one; what you get right leaves this list.', { n }) : t('{n} questions. You see the answers at the end; what you miss goes into your review. 80% is a pass.', { n })), S.X[k] ? h('p', { class: 'muted' }, t('Best: {a} of {b}', { a: S.X[k].ok, b: S.X[k].n })) : '', btn(t('Start the test'), start, 'main big'))
  frame({ nav: '#/practice', back, title: name, book: b, crumbs: [['#/practice', t('Practice')], ...(b ? [[`#/c/${b.id}`, b.title]] : []), [null, name]], main: h('article', { class: 'lesson' }, h('h1', {}, name), miss ? null : h('p', { class: 'lead', html: exam ? b.title : sec.title }), box) }); if (b) AI.onPage((sec || b.sections[0]).lessons[0])
}
function practice() {
  const m = missed().length, n = due().length, score = x => h('span', { class: 'sc' + (x?.p >= 0.8 ? ' ok' : '') }, x ? `${x.ok}/${x.n}` : '')
  const big = (href, ic, a, s, off) => h('li', {}, link(off ? '#/practice' : href, off ? 'off' : '', icon(ic), h('span', {}, h('b', {}, a), h('small', {}, s)), icon('next')))
  const dr = b => h('section', { class: 'pg' }, h('h3', {}, b.title), h('ul', { class: 'plines' }, b.all.filter(l => l.drill).map(l => h('li', {}, link(`#/l/${l.id}`, '', h('span', {}, h('b', { html: T(l.title) }), h('small', {}, S.L[l.id]?.dr ? bestOf(S.L[l.id]) : t('Not tried yet'))), icon('next'))))))
  const ts = b => h('details', { class: 'pg', open: b === LES[S.last.id]?.book }, h('summary', {}, icon('next'), h('span', {}, b.title), h('small', {}, `${b.sections.filter(s => S.X[`${b.id}:${s.i}`]?.p >= 0.8).length}/${b.sections.length}`)), h('ul', { class: 'plines' }, b.sections.map(s => h('li', {}, link(`#/t/${b.id}/${s.i}`, '', h('span', { class: 'rn' + (S.X[`${b.id}:${s.i}`]?.p >= 0.8 ? ' full' : '') }, String(s.i + 1)), h('span', {}, h('b', { html: s.title })), score(S.X[`${b.id}:${s.i}`]), icon('next')))), b.nq > 20 ? h('li', {}, link(`#/t/${b.id}/exam`, '', h('span', { class: 'rn' }, icon('flag')), h('span', {}, h('b', {}, t('Course exam')), h('small', {}, t('25 questions from all sections'))), score(S.X[`exam:${b.id}`]), icon('next'))) : null))
  frame({ nav: '#/practice', title: t('Practice'), wide: true, main: h('div', { class: 'prac' }, h('h1', {}, t('Practice')),
    h('ul', { class: 'bigs' }, big('#/review', 'cards', t('Daily review'), n ? t(n === 1 ? '1 card to review' : '{n} cards to review', { n }) : t('Nothing to review today')), big('#/t/missed/all', 'reset', t('Questions you got wrong'), m ? t(m === 1 ? '1 question' : '{n} questions', { n: m }) : t('None right now'), !m)),
    h('div', { class: 'two2' }, h('section', {}, h('h2', { class: 'gh' }, t('Drills')), h('p', { class: 'muted gp' }, t('Fresh numbers every time.')), BOOKS.filter(b => b.kind === 't').map(dr)), h('section', {}, h('h2', { class: 'gh' }, t('Section tests and exams')), h('p', { class: 'muted gp' }, t('The answers come at the end. 80% is a pass.')), BOOKS.filter(b => b.nq > 20).map(ts)))) })
}
// ───────── review ─────────
function review() {
  const box = h('div', { class: 'rev' }); let list = shuffle(due()).slice(0, 40), i = 0; const again = {}
  const all = Object.keys(S.R).length, soon = Object.values(S.R).map(r => r.d).filter(d => d > today()).sort((a, b) => a - b)[0], mdEl = s => h('div', { class: 'md', html: AI.renderMarkdown(s) })
  const next = () => {
    keys = null
    if (i >= list.length) { const left = due().length, d = soon - today(); box.replaceChildren(h('div', { class: 'score' }, h('h2', {}, t(i ? 'Done for now' : all ? 'Nothing to review today' : 'Your review is empty')), h('p', {}, i ? (left ? t('{n} more are waiting.', { n: left }) : t('They come back when you are about to forget them.')) : all ? t(d === 1 ? 'The next cards come tomorrow.' : 'The next cards come in {n} days.', { n: d }) : t('Finish a lesson and its formulas and memory hooks appear here a day later. Questions you miss come too, and so do the flashcards you make with the AI.'))), i && left ? btn(t('Continue'), () => { list = shuffle(due()).slice(0, 40); i = 0; next() }, 'main') : link('#/', 'b main', t('Home'))); drawMenu(); drawBottom(); return }
    const k = list[i], c = cardOf(k); if (!c) { i++; return next() } if (c.l) AI.onPage(c.l)
    const from = c.l ? h('a', { class: 'from', href: `#/l/${c.l.id}` }, `${c.ty === 'c' ? t('Your card') + ', ' : ''}${c.l.book.title}, ${c.l.n}`) : h('span', { class: 'from' }, c.ty === 'c' ? t('Your card') : c.book.title), pos = h('span', { class: 'muted' }, `${i + 1} / ${list.length}`), foot = h('div', { class: 'rf' })
    const done = g => { grade(k, g); if (g === 0 && (again[k] = (again[k] || 0) + 1) < 3) list.push(k); i++; next() }
    const rate = () => { foot.replaceChildren(...[['Forgot', 0], ['Hard', 1], ['Good', 2]].map(([l, g]) => btn(t(l), () => done(g), g === 2 ? 'main' : 'soft')), ...(c.ty === 'c' ? [btn(t('Delete this card'), () => { delete S.C[c.own && k.slice(2)]; delete S.R[k]; save(); i++; next() }, 'text')] : [])); keys = e => { const g = { 1: 0, 2: 1, 3: 2 }[e.key]; if (g === undefined) return false; done(g); return true } }
    if (c.ty === 'q') { const Q = question(c.q, { L: c.l, focus: true, onAnswer: ok => { foot.replaceChildren(btn(t('Next question'), () => done(ok ? 2 : 0), 'main')); foot.firstChild.focus() } }); box.replaceChildren(h('div', { class: 'rh' }, from, pos), Q, foot); keys = e => Q.key?.(e.key) }
    else {
      const front = c.ty === 'c' ? mdEl(c.own.f) : c.ty === 'x' ? blocks(c.x.q, c.l) : [h('p', { class: 'big', html: T(c.front) }), h('p', { class: 'muted' }, t({ f: 'Say the formula, then look.', h: 'What is the memory hook?', g: 'What does it mean?', v: 'What is it?' }[c.ty]))], ans = h('div', { class: 'ans', hidden: true }, c.ty === 'c' ? mdEl(c.own.b) : c.ty === 'x' ? blocks(c.x.s, c.l) : typeof c.back === 'string' ? h('p', { class: 'big', html: T(c.back) }) : blocks(c.back, c.l))
      const show = () => { ans.hidden = false; fit(ans); rate() }; foot.append(btn(t('Turn over'), show, 'main big')); keys = e => { if (e.key === ' ' || e.key === 'Enter') { show(); return true } }
      box.replaceChildren(h('div', { class: 'rh' }, from, pos), h('section', { class: 'card' }, front, ans), foot)
    }
    fit(box)
  }
  frame({ nav: '#/review', title: t('Review'), main: h('article', { class: 'lesson' }, h('h1', {}, t('Review')), box) }); next()
}
// ───────── formulas ─────────
function formulas(id) {
  const b = BOOK[id] || LES[S.last.id]?.book || BOOKS[0], list = h('div', { class: 'flist' }), none = h('p', { class: 'muted', hidden: true }, t('Nothing found. Try one word, or an English term.'))
  const items = b.all.flatMap(l => forms(l).map(f => h('section', { class: 'fc', 'data-s': plain(`${l.title} ${f.title} ${JSON.stringify(f.b)}`).toLowerCase() }, h('header', {}, h('h3', { html: T(f.title === 'Formula' ? l.title : f.title) }), link(`#/l/${l.id}`, 'from', l.n), AI.mark('formula', () => X.block(f, l), l, f.title === 'Formula' ? l.title : f.title)), blocks(f.b, l))))
  list.append(...items)
  frame({ nav: '#/formulas', title: t('Formulas'), wide: true, main: h('article', { class: 'forms' }, h('h1', {}, t('Formulas')), h('div', { class: 'fbar' }, h('select', { 'aria-label': t('Courses'), onchange: e => go(`#/formulas/${BOOKS[e.target.selectedIndex].id}`) }, BOOKS.map(x => h('option', { selected: x === b }, x.title))), h('input', { type: 'search', class: 'find', placeholder: t('Search these formulas'), 'aria-label': t('Search these formulas'), oninput: e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let k = 0; items.forEach(x => { x.hidden = !w.every(y => x.dataset.s.includes(y)); if (!x.hidden) k++ }); none.hidden = k > 0 } })), b.vals ? h('details', { class: 'box read' }, h('summary', {}, icon('next'), t('Values to know cold')), table({ rows: b.vals })) : null, none, list) })
}
// ───────── notes ─────────
function notes(id, edit) {
  const all = Object.entries(S.N).sort((a, b) => b[1].d - a[1].d), list = h('div', { class: 'nlist' }), day = d => new Date(d).toLocaleDateString(S.set.lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short' })
  const view = ([k, n], open) => {
    const l = LES[n.l], el = h('details', { class: 'note', id: 'n-' + k, open, 'data-s': (n.t + ' ' + n.b).toLowerCase() }), body = h('div', { class: 'nb2' }), draw = () => body.replaceChildren(h('div', { class: 'md', html: AI.renderMarkdown(n.b) }), h('div', { class: 'rf' }, btn([icon('edit'), t('Edit')], ed, 'soft'), btn([icon('copy'), t('Copy')], () => AI.copyText(n.b, t('Copied')), 'soft'), l ? link(`#/l/${l.id}`, 'b soft', t('Open the lesson')) : null, btn(t('Delete'), () => { const o = S.N[k]; delete S.N[k]; save(true); el.remove(); AI.toast(t('Note deleted'), 6000, { label: t('Undo'), run: () => { S.N[k] = o; save(true); notes(k) } }) }, 'text')))
    const ed = () => { const ti = h('input', { class: 'find', value: n.t, 'aria-label': t('Title') }), ta = h('textarea', { rows: '10', 'aria-label': t('Note') }); ta.value = n.b; body.replaceChildren(ti, ta, h('p', { class: 'muted small' }, t('Formulas go between dollar signs, such as $\\frac{X}{n}$.')), h('div', { class: 'rf' }, btn(t('Save'), () => { addNote({ id: k, title: ti.value.trim() || t('Note'), body: ta.value }); notes(k) }, 'main'), btn(t('Cancel'), draw, 'text'))); ta.focus() }
    draw(); el.append(h('summary', {}, icon('next'), h('span', {}, h('b', {}, n.t), h('small', {}, [l ? `${l.n} ${plain(l.title)}` : '', day(n.d)].filter(Boolean).join(', '))))
      , body); if (open && edit) requestAnimationFrame(ed); return el
  }
  list.append(...all.map((n, i) => view(n, n[0] === id || (!id && i === 0))))
  frame({ nav: '#/notes', title: t('Notes'), main: h('article', { class: 'lesson notes' }, h('h1', {}, t('Notes')), h('div', { class: 'ftools' }, all.length > 4 ? h('input', { type: 'search', class: 'find', placeholder: t('Search your notes'), 'aria-label': t('Search your notes'), oninput: e => { const w = e.target.value.toLowerCase(); list.querySelectorAll('.note').forEach(x => { x.hidden = !x.dataset.s.includes(w) }) } }) : null, btn(t('New note'), () => { const k = addNote({ title: t('Note'), body: '', lesson: S.last.id }); location.hash === '#/notes' ? notes(k, 'edit') : go(`#/notes/${k}/edit`) }, all.length ? 'soft' : 'main')), all.length ? list : h('p', { class: 'muted' }, t('Nothing here yet. Press “Save note” under an AI answer, or select text in a lesson and choose More, Add note.'))) })
  if (id) requestAnimationFrame(() => $('#n-' + CSS.escape(id))?.scrollIntoView({ block: 'start' }))
}
// ───────── settings ─────────
const b64 = { en: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), de: s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))) }
function settings() {
  const rowS = (l, c, d) => h('div', { class: 'srow' }, h('div', {}, h('b', {}, t(l)), d ? h('p', { class: 'muted' }, d) : null), c), A = AI.settings, sel = (k, opts, lab) => h('select', { 'aria-label': t(lab), onchange: e => { A[k] = opts[e.target.selectedIndex] } }, opts.map(o => h('option', { selected: A[k] === o }, o)))
  const area = h('textarea', { rows: '3', 'aria-label': t('Load progress'), placeholder: t('Paste the code from your other device here') }), msg = h('p', { class: 'msg', role: 'status' }), sure = h('div', { hidden: true, class: 'rf' }, h('span', {}, t('This deletes every answer, card and note on this device.')), btn(t('Yes, delete everything'), () => { const set = S.set; setS({ set }); settings() }, 'danger'), btn(t('Cancel'), () => { sure.hidden = true }, 'text'))
  const code = () => { const { set, ...rest } = S; return 'TMC1.' + b64.en(JSON.stringify(rest)) }
  const copy = async () => { const c = code(); try { if (globalThis.marginaliaDesktop?.copyText) await marginaliaDesktop.copyText(c); else await navigator.clipboard.writeText(c); msg.className = 'msg ok'; msg.textContent = t('Copied. Paste it into this box on your other device.') } catch { area.value = c; area.select(); try { document.execCommand('copy') } catch { } msg.className = 'msg'; msg.textContent = t('Here is the code. Copy it to your other device.') } }
  const loadP = () => { try { const o = JSON.parse(b64.de(area.value.trim().replace(/^TMC1\./, '').replace(/\s/g, ''))); if (!o.L) throw 0; for (const id in o.L) { const a = S.L[id], c = o.L[id]; if (!a) S.L[id] = c; else for (const k of ['g', 'e', 'q', 'w']) a[k] = { ...c[k], ...a[k] }; if (a) { a.o = Math.max(a.o || 0, c.o || 0); a.d ||= c.d; if (!a.dr || (c.dr && c.dr.ok / c.dr.n > a.dr.ok / a.dr.n)) a.dr = c.dr ?? a.dr } } for (const k in o.R) if (!S.R[k] || o.R[k].i > S.R[k].i) S.R[k] = o.R[k]; for (const k in o.X) if (!S.X[k] || o.X[k].p > S.X[k].p) S.X[k] = o.X[k]; for (const k in o.C || {}) S.C[k] ||= o.C[k]; for (const k in o.N || {}) if (!S.N[k] || o.N[k].d > S.N[k].d) S.N[k] = o.N[k]; S.last = { ...S.last, ...o.last }; save(true); area.value = ''; msg.className = 'msg ok'; msg.textContent = t('Loaded. {n} lessons are done; what you had here is kept.', { n: doneIn(ORDER) }); drawMenu() } catch { msg.className = 'msg bad'; msg.textContent = t('This is not a progress code. Copy the whole text, from TMC1 to the end.') } }
  const ans = ['Auto', ...AI.LANGUAGES], keyRow = h('div', { class: 'keyrow' }), drawKey = () => keyRow.replaceChildren(h('span', { class: 'msg ' + (AI.hasKey() ? 'ok' : '') }, AI.hasKey() ? [icon('check'), t('Connected')] : t('No key yet')), btn(t(AI.hasKey() ? 'Change the key' : 'Add the key'), () => AI.openKeyModal(() => { drawKey(); dr2() }), AI.hasKey() ? 'soft' : 'main'), AI.hasKey() ? btn(t('Remove it'), () => { A.apiKey = ''; drawKey() }, 'text') : null)
  const modelBox = h('div', {}), dr2 = () => modelBox.replaceChildren(A.provider === 'openai' ? h('input', { class: 'find', value: A.model, 'aria-label': t('Model'), onchange: e => { A.model = e.target.value.trim() } }) : sel('model', AI.MODELS.anthropic, 'Model')); drawKey(); dr2()
  frame({ nav: '#/settings', title: t('Settings'), main: h('article', { class: 'lesson sets' }, h('h1', {}, t('Settings')),
    h('section', {}, h('h2', {}, 'AI'), rowS('Your key', keyRow, t('The same key you use in Marginalia. It stays on this device.')), rowS('Model', modelBox), rowS('Language of the answers', sel('answerLanguage', ans, 'Language of the answers')), rowS('Translate into', h('select', { 'aria-label': t('Translate into'), onchange: e => { const v = AI.LANGUAGES[e.target.selectedIndex]; A.targetLanguage = v; A.aiTranslateTo = v; A.translatePair = 'English>' + v } }, AI.LANGUAGES.map(l => h('option', { selected: A.targetLanguage === l }, l)))), A.provider === 'openai' ? rowS('Address of the service', h('input', { class: 'find', value: A.baseUrl, 'aria-label': t('Address of the service'), onchange: e => { A.baseUrl = e.target.value.trim() } })) : null),
    h('section', {}, h('h2', {}, t('Look')), rowS('Page', seg('theme', THEMES())), rowS('Text size', seg('size', SIZES())), rowS('Lessons open', seg('all', [[false, t('Part by part')], [true, t('All at once')]])), rowS('Language of the buttons', h('div', { class: 'seg' }, [['en', 'English'], ['tr', 'Türkçe']].map(([k, l]) => h('button', { type: 'button', class: S.set.lang === k ? 'on' : '', onclick: () => setLang(k) }, l))), t('The lessons are in English.'))),
    h('section', {}, h('h2', {}, t('Move your progress')), h('p', {}, t('Your phone and your PC keep their own progress. Copy the code on one, paste it on the other; nothing you already did is lost.')), h('div', { class: 'rf' }, btn(t('Copy my progress'), copy, 'main'), btn(t('Load progress'), loadP, 'soft')), area, msg),
    h('section', { class: 'kb' }, h('h2', {}, t('Keyboard')), h('dl', {}, [['Ctrl K', 'Search or jump'], ['I', 'Open or close the AI'], ['S', 'Select an area of the page and ask the AI'], ['Ctrl V', 'Give the AI a screenshot'], ['n', 'Open the next part of the lesson'], ['Shift ← →', 'Previous or next lesson'], ['A – D', 'Pick an answer in a drill or test'], ['1 2 3', 'Forgot, hard, good in the review']].map(([a, b]) => [h('dt', {}, h('kbd', {}, a)), h('dd', {}, t(b))]))),
    h('section', {}, h('h2', {}, t('Start over')), btn(t('Start over'), () => { sure.hidden = false }, 'soft'), sure), h('p', { class: 'muted ver' }, t('Trader Math Course {v}. The lessons work without internet; only the AI needs it. {a} lessons, {b} exercises, {c} quiz questions.', { v: VERSION, a: ORDER.length, b: BOOKS.reduce((a, b) => a + b.nx, 0), c: BOOKS.reduce((a, b) => a + b.nq, 0) }))) })
}
// ───────── start ─────────
let leave = null
const dark = matchMedia('(prefers-color-scheme: dark)')
function look() { const th = S.set.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : S.set.theme; HT.dataset.theme = th; HT.dataset.size = S.set.size; HT.lang = 'en'; try { globalThis.TMAndroid?.bars(true) } catch { } }
dark.addEventListener('change', look)
function route() {
  leave?.(); leave = null; keys = null; jump = () => {}; const [, a, b, c] = location.hash.split('/').map(decodeURIComponent)
  if (AI.isOpen() && innerWidth < 760) AI.setDock(false)
  if (a === 'search') { home(); palette(); return }
  ;({ c: () => course(b, c), l: () => lesson(b), t: () => test(b, c), review, practice, notes: () => notes(b, c), formulas: () => formulas(b), settings }[a] || home)()
  if (!(a === 'c' && c) && !(a === 'notes' && b)) toTop()
}
// Back returns to the place on the page where you were
const spots = {}; let spot = 0, spotN = 0
const settle = () => { const k = history.state?.k; if (k === undefined) { spot = ++spotN; history.replaceState({ k: spot }, '') } else { spot = k; spotN = Math.max(spotN, k); if (spots[k]) { const y = spots[k], go = () => { $('.page').scrollTop = y }; go(); requestAnimationFrame(() => requestAnimationFrame(go)) } } }
addEventListener('hashchange', () => { spots[spot] = $('.page').scrollTop; route(); settle() }); addEventListener('tm-cards', () => { drawMenu(); drawBottom() })
addEventListener('keydown', e => {
  if (e.key === 'Escape' && drawer) return setDrawer(false)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return palette() }
  if (e.ctrlKey || e.metaKey || e.altKey || pal || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.closest?.('.mg')) return
  if (e.key === '/') { e.preventDefault(); return palette() } if (e.key.toLowerCase() === 'i') { e.preventDefault(); return AI.setDock(!AI.isOpen(), true) }
  if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName === 'BUTTON') return
  if (keys?.(e)) e.preventDefault()
})
let rw = innerWidth, rt = 0; addEventListener('resize', () => { HT.classList.toggle('kbd', innerHeight < 460); if (innerWidth !== rw) { rw = innerWidth; cancelAnimationFrame(rt); rt = requestAnimationFrame(layout) } })
document.addEventListener('toggle', e => fit(e.target), true)
const FONTS = ['Main', 'Math', 'Size1', 'Size2', 'Size3', 'Size4', 'AMS', 'Caligraphic'].map(f => document.fonts.load(`${f === 'Math' ? 'italic ' : ''}16px KaTeX_${f}`, 'x=1'))
look(); route(); settle(); Promise.allSettled(FONTS).then(() => fit(mainEl)); globalThis.TM = { S: () => S, LES, ORDER, BOOKS, parts, go, VERSION, MISS, X, AI }
document.fonts?.ready.then(() => fit(mainEl))
AI.start({ layout, t }).then(() => { globalThis.TM.ready = true; layout() }).catch(e => console.error('AI', e))
