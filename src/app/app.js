import { h, T, tex, plain, t, DATA, VERSION, BOOKS, LES, BOOK, ORDER, S, setS, save, rec, isDone, doneIn, nextOf, prog, setCounters, dot, icon, btn, link, go, due, cardOf, grade, learned, addCard, forms, hook, gloss, today, mark, shuffle, fit } from './core.js'
import { block, blocks, table, mathEl } from './blocks.js'
import { goalsOf } from './chart.js'
import { question, exercise, runner, keyIdea } from './quiz.js'
import { GEN, fresh } from './gen.js'
import { W } from '../w/all.js'
const $ = s => document.querySelector(s), root = $('#app')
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
// ───────── frame ─────────
let keys = null, drawer = false
const NAV = [['#/', 'book', 'Courses'], ['#/review', 'cards', 'Review'], ['#/formulas', 'fx', 'Formulas'], ['#/search', 'search', 'Search'], ['#/settings', 'gear', 'Settings']]
function frame({ rail, main, side, title, back, nav, wide }) {
  drawer = false; const n = due().length, cur = nav || '#/'
  const item = ([href, ic, l], c) => h('a', { href, class: c + (href === cur ? ' on' : ''), title: t(l), 'aria-current': href === cur ? 'page' : null }, icon(ic), h('span', {}, t(l)), l === 'Review' && n ? h('em', {}, String(Math.min(n, 99))) : null)
  const top = h('header', { class: 'top' }, back ? link(back, 'tb', icon('back'), h('span', { class: 'sr' }, t('Back'))) : null, link('#/', 'brand' + (back ? ' hasback' : ''), h('span', { class: 'mark', 'aria-hidden': 'true' }), h('span', {}, 'Trader Math Course')), h('span', { class: 'tt' }, title || ''), h('nav', { class: 'tn', 'aria-label': 'Main' }, NAV.map(x => item(x, 'ti'))), rail ? h('button', { class: 'tb out', type: 'button', 'aria-expanded': 'false', onclick: () => setDrawer(true) }, icon('menu'), h('span', {}, t('Outline'))) : null)
  const r = rail ? h('aside', { class: 'rail', 'aria-label': t('Course outline') }, h('button', { class: 'tb rc', type: 'button', onclick: () => setDrawer(false) }, icon('close'), t('Close')), rail) : null
  root.className = (rail ? 'has-rail' : 'no-rail') + (side ? ' has-side' : '') + (wide ? ' wide' : '')
  root.replaceChildren(top, h('div', { class: 'body' }, r, rail ? h('div', { class: 'shade', onclick: () => setDrawer(false) }) : null, h('main', { id: 'main', tabindex: '-1' }, main), side ? h('aside', { class: 'side' }, side) : null), h('nav', { class: 'bn', 'aria-label': 'Main' }, NAV.map(x => item(x, 'bi'))))
  document.title = (title ? title + ' – ' : '') + 'Trader Math Course'; fit(root)
}
function setDrawer(v) { drawer = v; root.classList.toggle('drawer', v); $('.out')?.setAttribute('aria-expanded', String(v)); if (v) { $('.rail .cur, .rail .on')?.scrollIntoView({ block: 'center' }); $('.rc')?.focus() } else $('.out')?.focus() }
globalThis.tmBack = () => { if (drawer) { setDrawer(false); return true } return false }
const pbar = (a, b) => h('span', { class: 'pb' }, h('i', { style: `width:${b ? a / b * 100 : 0}%` }))
// ───────── home ─────────
function path(b) { return h('span', { class: 'path', 'aria-hidden': 'true' }, b.sections.map(s => { const d = doneIn(s.lessons), k = d / s.lessons.length; return h('i', { class: k === 1 ? 'full' : k > 0 ? 'some' : '', style: `--k:${k * 360}deg`, title: plain(s.title) }) })) }
function home() {
  const last = LES[S.last.id], b = last?.book, nx = b && nextOf(b), n = due().length, tot = doneIn(ORDER)
  const row = b => { const d = doneIn(b.all), nx = nextOf(b); return link(`#/c/${b.id}`, 'crow', h('div', { class: 'ct' }, h('h2', {}, b.title), h('p', {}, b.desc[0])), h('div', { class: 'cp' }, path(b), h('span', { class: 'muted' }, d ? (nx ? `${d} ${t('of')} ${b.all.length} ${t('lessons')}` : t('Course finished')) : `${b.all.length} ${t('lessons')}`))) }
  frame({ main: h('div', { class: 'home' },
    h('section', { class: 'hello' }, nx ? h('div', {}, h('h1', {}, t('Continue')), link(`#/l/${nx.id}`, 'cont', h('div', {}, h('small', {}, b.title), h('b', {}, `${nx.n} `, h('span', { html: T(nx.title) }))), h('span', { class: 'b main' }, t('Continue'))))
      : h('div', {}, h('h1', {}, 'Learn it by moving it'), h('p', { class: 'lead' }, `${ORDER.length} lessons from your workbooks. Every one has something to drag, something to compute and a few questions at the end. Start with probability if you are not sure.`), link('#/l/fund-1.1', 'b main', t('Start the course'))),
      n ? link('#/review', 'dueb', h('b', {}, String(n)), h('span', {}, `${n === 1 ? 'card' : 'cards'} to review today`)) : tot ? h('p', { class: 'muted' }, `${tot} ${t('of')} ${ORDER.length} ${t('lessons')} ${t('done')}. Nothing to review today.`) : null),
    h('section', {}, h('h2', { class: 'gh' }, t('Courses')), h('div', { class: 'clist' }, BOOKS.filter(b => b.kind === 'c').map(row))),
    h('section', {}, h('h2', { class: 'gh' }, t('Trainers')), h('p', { class: 'muted gp' }, 'Ten short lessons each, then drills with fresh numbers.'), h('div', { class: 'clist' }, BOOKS.filter(b => b.kind === 't').map(row)))) })
}
// ───────── outline on the left ─────────
function rail(b, cur) {
  const secs = b.sections.map(s => {
    const open = cur && cur.sec === s, d = doneIn(s.lessons)
    const head = h(cur ? 'button' : 'a', cur ? { type: 'button', class: 'rs' + (open ? ' on' : ''), 'aria-expanded': String(!!open), onclick: e => { const x = e.currentTarget, o = x.getAttribute('aria-expanded') !== 'true'; x.setAttribute('aria-expanded', String(o)); x.nextSibling.hidden = !o } } : { href: `#/c/${b.id}/${s.i + 1}`, class: 'rs' }, h('span', { class: 'rn' + (d === s.lessons.length ? ' full' : '') }, String(s.i + 1)), h('span', {}, h('span', { html: s.title }), h('small', {}, `${d}/${s.lessons.length}`)))
    return h('li', {}, head, cur ? h('ul', { hidden: !open }, s.lessons.map(l => h('li', { class: l === cur ? 'cur' : '' }, link(`#/l/${l.id}`, 'rl', dot(l, l === cur), h('span', { html: T(l.title) })), l === cur && !l.drill ? h('ul', { class: 'rh' }, parts(l).map((p, i) => h('li', {}, h('button', { type: 'button', 'data-p': String(i), onclick: () => { setDrawer(false); jump(i) }, html: T(ph(p) || t('Read')) })))) : null))) : null)
  })
  return [link(cur ? `#/c/${b.id}` : '#/', 'rb', icon('back'), t(cur ? 'Back to course' : 'Courses')), h('h2', {}, cur ? b.title : t('Course outline')), h('ol', { class: 'rlist' + (cur ? ' deep' : '') }, secs)]
}
// ───────── course page ─────────
function course(id, sec) {
  const b = BOOK[id]; if (!b) return home(); const nx = nextOf(b), d = doneIn(b.all), T0 = S.X[`exam:${b.id}`]
  const row = l => h('li', { class: 'tl', 'data-s': plain(`${l.n} ${l.title} ${l.sum}`).toLowerCase() }, link(`#/l/${l.id}`, '', dot(l, l === nx), h('div', {}, h('b', {}, h('span', { class: 'n' }, l.n), h('span', { html: T(l.title) }), l === nx && S.last[b.id] ? h('em', { class: 'here' }, t('You are here')) : null), l.sum ? h('p', { html: T(l.sum) }) : l.drill ? h('p', {}, `${l.drill.length} ${t('questions')}`) : null)))
  const secs = b.sections.map(s => {
    const dn = doneIn(s.lessons), q = s.lessons.some(l => l.quiz), best = S.X[`${b.id}:${s.i}`]
    return h('details', { class: 'ts', id: `s${s.i + 1}`, open: !S.set.shut?.[`${b.id}${s.i}`], ontoggle: e => { (S.set.shut ||= {})[`${b.id}${s.i}`] = !e.target.open; save() } }, h('summary', {}, h('span', { class: 'rn' + (dn === s.lessons.length ? ' full' : '') }, String(s.i + 1)), h('div', {}, h('h2', { html: s.title }), s.sum ? h('p', { html: T(s.sum) }) : null), h('span', { class: 'sd' }, `${dn} ${t('of')} ${s.lessons.length} ${t('done')}`, icon('down'))),
      h('ol', {}, s.lessons.map(row), q ? h('li', { class: 'tl test' }, link(`#/t/${b.id}/${s.i}`, '', h('span', { class: 'dot flag' + (best?.p >= 0.8 ? ' done' : '') }, icon('check')), h('div', {}, h('b', {}, t('Section test')), h('p', {}, best ? `Best: ${best.ok} ${t('of')} ${best.n}` : 'Up to ten questions from this section, answers at the end.')))) : null))
  })
  const none = h('p', { class: 'muted', hidden: true }, 'No lesson with these words. The search at the top looks through all courses.')
  const find = h('input', { type: 'search', class: 'find', placeholder: t('Search lessons in this course'), 'aria-label': t('Search lessons in this course'), oninput: e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let any = false; for (const s of secs) { let k = 0; for (const li of s.querySelectorAll('.tl')) { const ok = !w.length || (li.dataset.s && w.every(x => li.dataset.s.includes(x))); li.hidden = !ok; k += ok ? 1 : 0 } s.hidden = !k; if (k) any = true; if (w.length) s.open = true } none.hidden = any } })
  const more = h('div', { class: 'more', hidden: true }, h('p', {}, b.desc[1]), b.plan ? [h('h3', {}, t('Suggested plan')), table(b.plan)] : null)
  const mb = h('button', { type: 'button', class: 'b text', onclick: () => { more.hidden = !more.hidden; mb.firstChild.data = t(more.hidden ? 'Show more' : 'Show less'); mb.classList.toggle('up', !more.hidden) } }, t('Show more'), icon('down'))
  frame({ nav: '#/', back: '#/', title: b.title, rail: rail(b), main: h('article', { class: 'course' },
    h('h1', {}, b.title), h('p', { class: 'facts' }, h('span', {}, `${b.sections.length} ${t('sections')}`), h('span', {}, `${b.all.length} ${t('lessons')}`), h('span', {}, `${b.nq + b.nx + b.nd} ${t('questions')}`), d ? h('span', { class: 'good' }, `${d} ${t('done')}`) : null), h('p', { class: 'lead' }, b.desc[0]), more, mb,
    nx ? link(`#/l/${nx.id}`, 'cont', h('div', {}, h('small', {}, t(d || S.last[b.id] ? 'Continue the course' : 'Start the course')), h('b', {}, `${nx.n} `, h('span', { html: T(nx.title) }))), h('span', { class: 'b main' }, t(d || S.last[b.id] ? 'Continue' : 'Start'))) : h('div', { class: 'cont' }, h('div', {}, h('b', {}, t('Course finished')), h('small', {}, 'Keep it fresh with the exam and the daily review.'))),
    find, none, h('div', { class: 'tline' }, secs),
    b.nq > 20 ? link(`#/t/${b.id}/exam`, 'cont exam', h('div', {}, h('b', {}, t('Course exam')), h('small', {}, T0 ? `Best: ${T0.ok} ${t('of')} ${T0.n}` : '25 questions from all sections, answers at the end.')), h('span', { class: 'b soft' }, t('Start'))) : null,
    b.vals || b.nota || b.src ? h('section', { class: 'refs' }, b.vals ? h('details', {}, h('summary', {}, icon('next'), t('Values to know cold')), table({ rows: b.vals }), btn('Add these to my review', e => { b.vals.forEach((_, i) => addCard(`v:${b.id}:${i}`, true)); save(); e.currentTarget.replaceWith(h('p', { class: 'msg ok' }, icon('check'), 'Added.')) }, 'soft')) : null, b.nota ? h('details', {}, h('summary', {}, icon('next'), t('Notation')), table(b.nota)) : null, b.src ? h('details', {}, h('summary', {}, icon('next'), t('Sources')), h('ul', {}, b.src.map(x => h('li', { html: T(x) })))) : null) : null) })
  if (sec) requestAnimationFrame(() => $(`#s${sec}`)?.scrollIntoView())
}
// ───────── lesson page ─────────
let jump = () => {}, spy = null
function status(l) {
  const p = prog(l), r = (k, a, b, v) => b ? h('li', { class: v >= 1 ? 'on' : '' }, h('span', {}, t(k)), h('b', {}, `${a}/${b}`)) : null, n = parts(l).length
  return h('section', { class: 'st' }, h('h3', {}, t('This lesson')), h('ul', {}, r('Read', Math.min(n, rec(l.id).o || 0), n, p.read), r('Goals reached', p.gd, p.g, p.goal), r('Exercises', p.xd, l.ex?.length || 0, p.ex), r('Quiz', p.qd, l.quiz?.length || 0, p.quiz)))
}
function sidebar(l) {
  const f = forms(l)
  return [status(l), f.length ? h('section', { class: 'sf' }, h('h3', {}, t(f.length > 1 ? 'Formulas' : 'Formula')), f.map(b => h('details', {}, h('summary', { html: T(b.title === 'Formula' ? l.title : b.title) }), blocks(b.b)))) : null, l.bt ? h('section', { class: 'sb' }, h('h3', {}, t('Related brainteasers')), h('p', { class: 'muted' }, 'Problems of the same kind, by title.'), h('ul', {}, l.bt.map(x => h('li', { html: T(x) })))) : null, l.note ? h('section', {}, h('h3', {}, 'More practice'), l.note.map(x => h('p', { class: 'muted', html: T(x) }))) : null]
}
function lesson(id) {
  const l = LES[id]; if (!l) return home(); if (l.drill) return drill(l)
  const b = l.book, P = parts(l), r = rec(id); S.last.id = id; S.last[b.id] = id; save()
  const body = h('div', { class: 'parts' }), foot = h('div', { class: 'pf' }), sideBox = h('div', {}), sideB = h('div', { class: 'sidebelow' })
  let n = 0
  const upd = () => { sideBox.replaceChildren(...sidebar(l).filter(Boolean)); sideB.replaceChildren(...sidebar(l).filter(Boolean)); document.querySelectorAll('.rail .rh button').forEach((x, i) => x.classList.toggle('seen', i < n)); const d = $('.rail .cur .dot'); d?.replaceWith(dot(l, true)); fit(sideB); fit(sideBox) }
  const check = () => { if ((r.o || 0) >= P.length && allQuiz(l) && complete(l)) { end(); return } upd() }
  const add = focus => {
    const i = n, p = P[i], el = h('section', { class: 'part', id: `p${i}` }, p.h ? h('h2', { tabindex: '-1', html: T(ph(p)) }) : null)
    if (p.ex) el.append(h('p', { class: 'muted' }, 'Try each one before you open the solution. What you mark as not solved comes back in your review.'), ...l.ex.map(x => exercise(x, l, check)))
    else if (p.qz) el.append(...l.quiz.map((q, k) => question(q, { L: l, n: k + 1, prev: r.q?.[k]?.a, onAnswer: (ok, a) => { (r.q ||= {})[k] = { a, ok: ok ? 1 : 0 }; if (!ok) addCard(`q:${l.id}:${k}`); mark(); check() } })), l.rec ? h('p', { class: 'muted small' }, 'One or more answer options of this quiz were written for this app; the question itself is from the course.') : '')
    else el.append(...blocks(p.b, l))
    body.append(el); fit(el); n++; spy?.observe(el)
    if (n > (r.o || 0)) { r.o = n; save() }
    if (focus) { el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.querySelector('h2')?.focus({ preventScroll: true }) }
  }
  const end = () => {
    const i = b.all.indexOf(l), nx = b.all[i + 1], pv = b.all[i - 1], last = l === l.sec.lessons.at(-1) && l.sec.lessons.some(x => x.quiz); foot.replaceChildren()
    if (n < P.length) { foot.append(h('div', { class: 'cn' }, btn([t('Continue'), P[n].h ? h('small', { html: T(ph(P[n])) }) : null], () => { add(true); end(); check() }, 'main big'), btn(t('Show the whole lesson'), () => { while (n < P.length) add(); end(); check() }, 'text'))) }
    else foot.append(h('div', { class: 'dn' + (r.d ? ' on' : '') }, r.d ? h('p', {}, icon('check'), t('Lesson done')) : h('p', { class: 'muted' }, l.quiz ? 'Answer the questions to finish the lesson, or ' : '', btn(t('Mark as done'), () => { complete(l); end() }, 'text')), last ? link(`#/t/${b.id}/${l.sec.i}`, 'b soft', t('Section test')) : null))
    foot.append(h('nav', { class: 'pn' }, pv ? link(`#/l/${pv.id}`, 'pv', icon('back'), h('span', {}, h('small', {}, t('Previous lesson')), h('span', { html: T(pv.title) }))) : h('span', {}), nx ? link(`#/l/${nx.id}`, 'nx' + (r.d ? ' hot' : ''), h('span', {}, h('small', {}, t('Next lesson')), h('span', { html: T(nx.title) })), icon('next')) : link(`#/c/${b.id}`, 'nx', h('span', {}, h('small', {}, t('Back to course')), h('span', {}, b.title)), icon('next')))); upd()
  }
  jump = i => { while (n <= i) add(); end(); $(`#p${i}`)?.scrollIntoView({ block: 'start' }) }
  frame({ nav: '#/', back: `#/c/${b.id}`, title: plain(l.title), rail: rail(b, l), side: sideBox, main: h('article', { class: 'lesson' }, h('h1', {}, h('span', { class: 'n' }, l.n), h('span', { html: T(l.title) })), l.sum ? h('p', { class: 'lead', html: T(l.sum) }) : null, body, foot, sideB) })
  spy?.disconnect(); spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) document.querySelectorAll('.rail .rh button').forEach(x => x.classList.toggle('now', `p${x.dataset.p}` === e.target.id)) }, { rootMargin: '-15% 0px -70% 0px' })
  const want = S.set.all ? P.length : Math.max(1, r.o || 0); while (n < Math.min(want, P.length)) add(); end(); check()
  const ev = () => upd(); addEventListener('tm-progress', ev); leave = () => { removeEventListener('tm-progress', ev); spy?.disconnect() }
  keys = e => { if (e.key === 'n' && n < P.length) { add(true); end(); check() } else if (e.key === 'ArrowRight' && e.altKey === false && e.shiftKey) { const x = b.all[b.all.indexOf(l) + 1]; if (x) go(`#/l/${x.id}`) } else if (e.key === 'ArrowLeft' && e.shiftKey) { const x = b.all[b.all.indexOf(l) - 1]; if (x) go(`#/l/${x.id}`) } else return false; return true }
}
// ───────── drills ─────────
function drill(l) {
  const b = l.book, r = rec(l.id); S.last.id = l.id; S.last[b.id] = l.id; save(); const box = h('div', {})
  const best = () => r.dr ? h('p', { class: 'muted' }, `Best: ${r.dr.ok} ${t('of')} ${r.dr.n}, ${Math.round(r.dr.s / r.dr.n)} s a question. Runs: ${r.dr.k}.`) : null
  const menu = () => { keys = null; const f = fresh(l.id); const run = o => { const R = runner({ ...o, L: l, onEnd: x => { if (!x.n) return; const o = r.dr; r.dr = { ...(!o || x.p > o.ok / o.n || (x.p === o.ok / o.n && x.s / x.n < o.s / o.n) ? { ok: x.ok, n: x.n, s: x.s } : { ok: o.ok, n: o.n, s: o.s }), k: (o?.k || 0) + 1 }; complete(l); save() } }); R.el.back = btn(t('Back'), menu, 'text'); box.replaceChildren(R.el); keys = e => R.key(e.key); scrollTo({ top: 0 }) }
    box.replaceChildren(best() || '', h('div', { class: 'modes' }, h('button', { type: 'button', class: 'mode', onclick: () => run({ more: f, count: 10 }) }, h('b', {}, t('Ten questions')), h('span', {}, 'Fresh numbers every time. Aim for ten right in under two minutes.')), h('button', { type: 'button', class: 'mode', onclick: () => run({ more: f }) }, h('b', {}, t('Endless')), h('span', {}, 'Keep going until you press Finish.')), h('button', { type: 'button', class: 'mode', onclick: () => run({ list: l.drill.map(q => ({ ...q })) }) }, h('b', {}, t('The original ten')), h('span', {}, `The ${l.drill.length} questions from the workbook, with their solutions.`)))) }
  frame({ nav: '#/', back: `#/c/${b.id}`, title: plain(l.title), rail: rail(b, l), main: h('article', { class: 'lesson' }, h('h1', {}, h('span', { class: 'n' }, l.n), l.title), l.sum ? h('p', { class: 'lead', html: T(l.sum) }) : null, l.b.length ? h('details', { class: 'box read' }, h('summary', {}, icon('next'), 'How to do it'), blocks(l.b, l)) : null, box) }); menu()
}
// ───────── section test and exam ─────────
function test(id, s) {
  const b = BOOK[id]; if (!b) return home(); const exam = s === 'exam', sec = b.sections[+s], pool = (exam ? b.all : sec.lessons).flatMap(l => (l.quiz || []).map((q, i) => ({ ...q, L: l, card: `q:${l.id}:${i}` }))), k = exam ? `exam:${b.id}` : `${b.id}:${s}`, n = Math.min(exam ? 25 : 10, pool.length), box = h('div', {}), name = exam ? t('Course exam') : t('Section test')
  const start = () => { const R = runner({ list: shuffle(pool).slice(0, n), silent: true, onEnd: x => { const o = S.X[k]; if (!o || x.p >= o.p) S.X[k] = { ok: x.ok, n: x.n, p: x.p }; save() } }); R.el.back = link(`#/c/${b.id}`, 'b text', t('Back to course')); box.replaceChildren(R.el); keys = e => R.key(e.key); scrollTo({ top: 0 }) }
  box.append(h('p', {}, `${n} ${t('questions')}. You see the answers at the end; what you miss goes into your review. 80% is a pass.`), S.X[k] ? h('p', { class: 'muted' }, `Best: ${S.X[k].ok} ${t('of')} ${S.X[k].n}`) : '', btn(t('Start the test'), start, 'main big'))
  frame({ nav: '#/', back: `#/c/${b.id}`, title: name, rail: rail(b), main: h('article', { class: 'lesson' }, h('h1', {}, name), h('p', { class: 'lead', html: exam ? b.title : sec.title }), box) })
}
// ───────── review ─────────
function review() {
  const box = h('div', { class: 'rev' }); let list = shuffle(due()).slice(0, 40), i = 0; const again = {}
  const all = Object.keys(S.R).length, soon = Object.values(S.R).map(r => r.d).filter(d => d > today()).sort((a, b) => a - b)[0]
  const next = () => {
    keys = null
    if (i >= list.length) { const left = due().length; box.replaceChildren(h('div', { class: 'score' }, h('h2', {}, i ? 'Done for now' : all ? 'Nothing to review today' : 'Your review is empty'), h('p', {}, i ? (left ? `${left} more are waiting.` : 'They come back when you are about to forget them.') : all ? `The next cards come ${soon - today() === 1 ? 'tomorrow' : `in ${soon - today()} days`}.` : 'Finish a lesson and its formulas and memory hooks appear here a day later. Questions you miss come too.')), i && left ? btn(t('Continue'), () => { list = shuffle(due()).slice(0, 40); i = 0; next() }, 'main') : link('#/', 'b main', t('Courses'))); frameNav(); return }
    const k = list[i], c = cardOf(k), from = c.l ? h('a', { class: 'from', href: `#/l/${c.l.id}` }, `${c.l.book.title}, ${c.l.n}`) : h('span', { class: 'from' }, c.book.title), pos = h('span', { class: 'muted' }, `${i + 1} ${t('of')} ${list.length}`), foot = h('div', { class: 'rf' })
    const done = g => { grade(k, g); if (g === 0 && (again[k] = (again[k] || 0) + 1) < 3) list.push(k); i++; next() }
    const rate = () => { foot.replaceChildren(...[['Forgot', 0], ['Hard', 1], ['Good', 2]].map(([l, g]) => btn(t(l), () => done(g), g === 2 ? 'main' : 'soft'))); keys = e => { const g = { 1: 0, 2: 1, 3: 2 }[e.key]; if (g === undefined) return false; done(g); return true } }
    if (c.ty === 'q') { const Q = question(c.q, { L: c.l, focus: true, onAnswer: ok => { foot.replaceChildren(btn(t('Next question'), () => done(ok ? 2 : 0), 'main')); foot.firstChild.focus() } }); box.replaceChildren(h('div', { class: 'rh' }, from, pos), Q, foot); keys = e => Q.key?.(e.key) }
    else {
      const front = c.ty === 'x' ? blocks(c.x.q, c.l) : [h('p', { class: 'big', html: T(c.front) }), h('p', { class: 'muted' }, { f: 'Say the formula, then look.', h: 'What is the memory hook?', g: 'What does it mean?', v: 'What is it?' }[c.ty])], ans = h('div', { class: 'ans', hidden: true }, c.ty === 'x' ? blocks(c.x.s, c.l) : typeof c.back === 'string' ? h('p', { class: 'big', html: T(c.back) }) : blocks(c.back, c.l))
      const show = () => { ans.hidden = false; fit(ans); rate() }; foot.append(btn(t('Turn over'), show, 'main big')); keys = e => { if (e.key === ' ' || e.key === 'Enter') { show(); return true } }
      box.replaceChildren(h('div', { class: 'rh' }, from, pos), h('section', { class: 'card' }, front, ans), foot)
    }
    fit(box)
  }
  const frameNav = () => { const n = due().length; document.querySelectorAll('.ti em,.bi em').forEach(e => { if (n) e.textContent = Math.min(99, n); else e.remove() }) }
  frame({ nav: '#/review', title: t('Review'), main: h('article', { class: 'lesson' }, h('h1', {}, t('Review')), box) }); next()
}
// ───────── formulas ─────────
function formulas(id) {
  const b = BOOK[id] || LES[S.last.id]?.book || BOOKS[0], list = h('div', { class: 'flist' })
  const items = b.all.flatMap(l => forms(l).map(f => h('section', { class: 'fc', 'data-s': plain(`${l.title} ${f.title} ${JSON.stringify(f.b)}`).toLowerCase() }, h('header', {}, h('h3', { html: T(f.title === 'Formula' ? l.title : f.title) }), link(`#/l/${l.id}`, 'from', l.n)), blocks(f.b, l))))
  list.append(...items)
  frame({ nav: '#/formulas', title: t('Formulas'), wide: true, main: h('article', { class: 'forms' }, h('h1', {}, t('Formulas')), h('div', { class: 'fbar' }, h('select', { 'aria-label': t('Courses'), onchange: e => go(`#/formulas/${BOOKS[e.target.selectedIndex].id}`) }, BOOKS.map(x => h('option', { selected: x === b }, x.title))), h('input', { type: 'search', class: 'find', placeholder: t('Search'), 'aria-label': t('Search'), oninput: e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); items.forEach(x => { x.hidden = !w.every(y => x.dataset.s.includes(y)) }) } })), b.vals ? h('details', { class: 'box read' }, h('summary', {}, icon('next'), t('Values to know cold')), table({ rows: b.vals })) : null, list) })
}
// ───────── search ─────────
let IDX = null, lastQ = ''
const words = o => typeof o === 'string' ? o : Array.isArray(o) ? o.map(words).join(' ') : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => 'xbiscqwo'.includes(k) || k === 'title' || k === 'rows').map(([, v]) => words(v)).join(' ') : ''
function search() {
  IDX ||= ORDER.map(l => ({ l, a: plain(`${l.n} ${l.title}`).toLowerCase(), s: plain(l.sum), x: plain(words(l.b) + ' ' + words(l.ex || []) + ' ' + words(l.quiz || [])) }))
  const out = h('div', { class: 'hits' }), run = q => {
    lastQ = q; const w = q.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length || q.length < 2) { out.replaceChildren(h('p', { class: 'muted' }, `Looks through all ${ORDER.length} lessons, exercises and quizzes.`)); return }
    const hits = IDX.map(d => { const lx = d.x.toLowerCase(), ls = d.s.toLowerCase(); if (!w.every(y => d.a.includes(y) || ls.includes(y) || lx.includes(y))) return null; const sc = w.reduce((a, y) => a + (d.a.includes(y) ? 10 : 0) + (ls.includes(y) ? 4 : 0) + Math.min(3, lx.split(y).length - 1), 0), i = lx.indexOf(w.find(y => lx.includes(y)) ?? '\0'); return { d, sc, i } }).filter(Boolean).sort((a, b) => b.sc - a.sc)
    const hl = s => { let o = s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); for (const y of w) o = o.replace(new RegExp(y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), m => `\u0001${m}\u0002`); return o.replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>') }
    out.replaceChildren(h('p', { class: 'muted' }, hits.length ? `${hits.length} ${t('lessons')}` : 'Nothing found. Try one word, or an English term.'), ...hits.slice(0, 40).map(({ d, i }) => link(`#/l/${d.l.id}`, 'hit', h('b', {}, h('span', { class: 'n' }, d.l.n), h('span', { html: T(d.l.title) })), h('small', {}, d.l.book.title), h('p', { html: i >= 0 ? (i > 60 ? '…' : '') + hl(d.x.slice(Math.max(0, i - 60), i + 130)) + '…' : hl(d.s) }))))
  }
  const inp = h('input', { type: 'search', class: 'find big', value: lastQ, placeholder: t('Search'), 'aria-label': t('Search'), oninput: e => run(e.target.value) })
  frame({ nav: '#/search', title: t('Search'), main: h('article', { class: 'lesson' }, h('h1', {}, t('Search')), inp, out) }); run(lastQ); inp.focus()
}
// ───────── settings ─────────
const b64 = { en: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), de: s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))) }
function settings() {
  const seg = (k, opts) => h('div', { class: 'seg' }, opts.map(([v, l]) => h('button', { type: 'button', class: S.set[k] === v ? 'on' : '', 'aria-pressed': String(S.set[k] === v), onclick: () => { S.set[k] = v; save(true); look(); settings() } }, l))), rowS = (l, c, d) => h('div', { class: 'srow' }, h('div', {}, h('b', {}, t(l)), d ? h('p', { class: 'muted' }, d) : null), c)
  const area = h('textarea', { rows: '3', 'aria-label': t('Load progress'), placeholder: 'Paste the code from your other device here' }), msg = h('p', { class: 'msg', role: 'status' }), sure = h('div', { hidden: true, class: 'rf' }, h('span', {}, 'This deletes every answer and card on this device.'), btn(t('Yes, delete everything'), () => { const set = S.set; setS({ set }); settings() }, 'danger'), btn(t('Cancel'), () => { sure.hidden = true }, 'text'))
  const code = () => { const { set, ...rest } = S; return 'TMC1.' + b64.en(JSON.stringify(rest)) }
  const copy = async () => { const c = code(); try { await navigator.clipboard.writeText(c); msg.className = 'msg ok'; msg.textContent = t('Copied') + '. Paste it into this box on your other device.' } catch { area.value = c; area.select(); try { document.execCommand('copy') } catch { } msg.className = 'msg'; msg.textContent = 'Here is the code. Copy it to your other device.' } }
  const loadP = () => { try { const o = JSON.parse(b64.de(area.value.trim().replace(/^TMC1\./, '').replace(/\s/g, ''))); if (!o.L) throw 0; for (const id in o.L) { const a = S.L[id], c = o.L[id]; if (!a) S.L[id] = c; else for (const k of ['g', 'e', 'q', 'w']) a[k] = { ...c[k], ...a[k] }; if (a) { a.o = Math.max(a.o || 0, c.o || 0); a.d ||= c.d; if (!a.dr || (c.dr && c.dr.ok / c.dr.n > a.dr.ok / a.dr.n)) a.dr = c.dr ?? a.dr } } for (const k in o.R) if (!S.R[k] || o.R[k].i > S.R[k].i) S.R[k] = o.R[k]; for (const k in o.X) if (!S.X[k] || o.X[k].p > S.X[k].p) S.X[k] = o.X[k]; S.last = { ...S.last, ...o.last }; save(true); area.value = ''; msg.className = 'msg ok'; msg.textContent = `Loaded. ${doneIn(ORDER)} lessons are done; what you had here is kept.` } catch { msg.className = 'msg bad'; msg.textContent = 'This is not a progress code. Copy the whole text, from TMC1 to the end.' } }
  frame({ nav: '#/settings', title: t('Settings'), main: h('article', { class: 'lesson sets' }, h('h1', {}, t('Settings')), rowS('Theme', seg('theme', [['auto', t('Same as the device')], ['light', t('Light')], ['dark', t('Dark')]])), rowS('Text size', seg('size', [[0, t('Small')], [1, t('Normal')], [2, t('Large')]])), rowS('Language of the buttons', seg('lang', [['en', 'English'], ['tr', 'Türkçe']]), 'The lessons are in English.'), rowS('Lessons open', seg('all', [[false, t('Part by part')], [true, t('All at once')]])),
    h('section', {}, h('h2', {}, t('Move your progress')), h('p', {}, 'Your phone and your PC keep their own progress. Copy the code on one, paste it on the other; nothing you already did is lost.'), h('div', { class: 'rf' }, btn(t('Copy my progress'), copy, 'main'), btn(t('Load progress'), loadP, 'soft')), area, msg),
    h('section', { class: 'kb' }, h('h2', {}, 'Keyboard'), h('dl', {}, [['/ or Ctrl K', 'Search'], ['n', 'Open the next part of the lesson'], ['Shift and arrow left or right', 'Previous or next lesson'], ['A to D', 'Pick an answer in a drill or test'], ['1, 2, 3', 'Forgot, hard, good in the review']].map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))),
    h('section', {}, h('h2', {}, t('Start over')), btn(t('Start over'), () => { sure.hidden = false }, 'soft'), sure), h('p', { class: 'muted ver' }, `Trader Math Course ${VERSION}. Works without internet. ${ORDER.length} lessons, ${BOOKS.reduce((a, b) => a + b.nx, 0)} exercises, ${BOOKS.reduce((a, b) => a + b.nq, 0)} quiz questions.`)) })
}
// ───────── start ─────────
let leave = null
const dark = matchMedia('(prefers-color-scheme: dark)')
function look() { const d = S.set.theme === 'dark' || (S.set.theme === 'auto' && dark.matches), e = document.documentElement; e.dataset.theme = d ? 'dark' : 'light'; e.dataset.size = S.set.size; e.lang = 'en'; $('meta[name=theme-color]').content = d ? '#1a2431' : '#ffffff'; try { globalThis.TMAndroid?.bars(d) } catch { } }
dark.addEventListener('change', look)
function route() {
  leave?.(); leave = null; keys = null; jump = () => {}; const [, a, b, c] = location.hash.split('/').map(decodeURIComponent)
  ;({ c: () => course(b, c), l: () => lesson(b), t: () => test(b, c), review, formulas: () => formulas(b), search, settings }[a] || home)()
  if (!(a === 'c' && c)) scrollTo(0, 0)
}
addEventListener('hashchange', route)
addEventListener('keydown', e => {
  if (e.key === 'Escape' && drawer) return setDrawer(false)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return go('#/search') }
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  if (e.key === '/') { e.preventDefault(); return go('#/search') }
  if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName === 'BUTTON') return
  if (keys?.(e)) e.preventDefault()
})
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; fit(root) } })
document.addEventListener('toggle', e => fit(e.target), true)
const FONTS = ['Main', 'Math', 'Size1', 'Size2', 'Size3', 'Size4', 'AMS', 'Caligraphic'].map(f => document.fonts.load(`${f === 'Math' ? 'italic ' : ''}16px KaTeX_${f}`, 'x=1'))
look(); route(); Promise.allSettled(FONTS).then(() => fit(root)); globalThis.TM = { S: () => S, LES, ORDER, BOOKS, parts, go, VERSION }
document.fonts?.ready.then(() => fit(root))
