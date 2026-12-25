import { h, T, t, btn, icon, rec, save, mark, parseNum, same, addCard, grade, fit, plain, toTop } from './core.js'
import { blocks } from './blocks.js'
import { mark as aiMark } from '../ai/index.js'
import * as X from '../ai/text.js'
const LET = 'ABCDEFGH'
export const keyIdea = L => { const k = L.b.find(b => b.t === 'box' && b.k === 'key'); return k ? h('div', {}, h('b', {}, t('Key idea') + '. '), blocks(k.b, L)) : null }
/** one question; q = {q: blocks|html, o, a, v, w}. onAnswer(ok) once, silent hides right/wrong */
export function question(q, { L, n, prev, onAnswer, silent, focus } = {}) {
  let gave = prev; const qs = Array.isArray(q.q) ? blocks(q.q, L) : [h('p', { html: T(q.q) })], fb = h('div', { class: 'fb', role: 'status', hidden: true }), el = h('section', { class: 'q' }, h('div', { class: 'qq' }, n ? h('span', { class: 'qn' }, String(n)) : null, h('div', {}, qs)), silent ? null : aiMark('quiz', () => X.question(q, L) + (gave === undefined ? '' : `\n\n*The student answered:* ${q.o ? X.md(q.o[gave]) : gave}`), L, (n ? `${t('Quiz')} ${n}: ` : '') + (Array.isArray(q.q) ? q.q.find(x => x.t === 'p')?.x || '' : q.q)))
  let done = false
  const explain = ok => {
    const w = Array.isArray(q.w) ? (q.w.length ? blocks(q.w, L) : null) : q.w ? [h('p', { html: T(q.w) })] : null
    fb.hidden = false; fb.className = 'fb ' + (ok ? 'ok' : 'bad')
    fb.replaceChildren(h('div', { class: 'fh' }, icon(ok ? 'check' : 'close'), ok ? t('Right') : t('Not quite'), !ok && q.v !== undefined ? h('span', { html: ' ' + T(t('The answer is {v}.', { v: fmtV(q.v) })) }) : null), ...(w || (L && !ok ? [keyIdea(L)] : [])).filter(Boolean)); fit(fb)
  }
  if (q.o) {
    const bs = q.o.map((o, i) => h('button', { type: 'button', class: 'op', onclick: () => pick(i) }, h('span', { class: 'ol' }, LET[i]), h('span', { html: T(o) })))
    const show = i => { bs.forEach((b, k) => { b.disabled = true; if (!silent) { if (k === q.a) b.classList.add('right'); else if (k === i) b.classList.add('wrong') } else if (k === i) b.classList.add('pick') }); if (!silent) explain(i === q.a) }
    const pick = (i, old) => { if (done) return; done = true; gave = i; show(i); if (!old) onAnswer?.(i === q.a, i) }
    el.append(h('div', { class: 'ops' }, bs)); el.key = k => { const i = LET.toLowerCase().indexOf(k.toLowerCase()); const j = i >= 0 ? i : +k - 1; if (bs[j] && !done) { bs[j].click(); return true } }
    if (prev !== undefined) pick(prev, true)
  } else {
    const inp = h('input', { class: 'num', inputmode: 'decimal', autocomplete: 'off', placeholder: t('Your answer'), 'aria-label': t('Your answer') }), msg = h('span', { class: 'msg' }), bt = h('button', { class: 'b main', type: 'submit' }, t('Check'))
    const f = h('form', { class: 'ask', onsubmit: e => { e.preventDefault(); if (done) return; const a = parseNum(inp.value); if (!a) { msg.textContent = t('Type a number, such as 0.25, 1/4 or 25%.'); return } msg.textContent = ''; done = true; gave = inp.value; const ok = same(a, q.v) === 'yes'; inp.disabled = bt.disabled = true; if (!silent) explain(ok); onAnswer?.(ok, inp.value) } }, inp, bt, msg)
    el.append(f); if (prev !== undefined) { done = true; inp.value = prev; inp.disabled = bt.disabled = true; const a = parseNum(prev); if (!silent) explain(!!a && same(a, q.v) === 'yes') } else if (focus) requestAnimationFrame(() => inp.focus({ preventScroll: true }))
  }
  el.append(fb); return el
}
export const fmtV = v => Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(+v.toPrecision(5))
/** an exercise: try a number, open the solution, say how it went */
export function exercise(x, L, onDone) {
  const r = rec(L.id), sol = h('div', { class: 'sol', hidden: true }), bar = h('div', { class: 'xbar' }), el = h('section', { class: 'q ex' }, h('div', { class: 'qq' }, h('span', { class: 'qn' }, x.n), h('div', {}, blocks(x.q, L))), bar, sol, aiMark('ex', () => X.exercise(x, L), L, `${x.n}: ${x.q.find?.(b => b.t === 'p')?.x || ''}`))
  const rate = v => { (r.e ||= {})[x.n] = v; if (v < 2) addCard(`x:${L.id}:${x.n}`, false); mark(); open(); onDone?.(v) }
  const open = (msg) => {
    const v = r.e?.[x.n]; sol.hidden = false; sol.replaceChildren(h('h4', {}, t('Solution')), ...blocks(x.s, L)); bar.replaceChildren(...(msg ? [msg] : []))
    sol.append(h('div', { class: 'rate' }, h('span', {}, t('How did it go?')), [['Got it', 2], ['Almost', 1], ['Not yet', 0]].map(([l, k]) => btn(t(l), () => rate(k), 'soft r' + k + (v === k ? ' on' : ''), { 'aria-pressed': String(v === k) })))); fit(sol)
  }
  if (r.e?.[x.n] !== undefined) open(); else {
    const kids = [btn(t('Show solution'), () => open(), x.a ? 'text' : 'soft')]
    if (x.a) {
      const inp = h('input', { class: 'num', inputmode: 'decimal', autocomplete: 'off', placeholder: t('Your answer'), 'aria-label': t('Your answer') }), msg = h('span', { class: 'msg', role: 'status' })
      kids.unshift(h('form', { class: 'ask', onsubmit: e => { e.preventDefault(); const a = parseNum(inp.value); if (!a) { msg.textContent = t('Type a number, such as 0.25, 1/4 or 25%.'); return } const s = x.a.map(v => same(a, v)); if (s.includes('yes')) open(h('span', { class: 'msg ok' }, icon('check'), t('Your number is in the solution. Compare the way you got there.'))); else { msg.className = 'msg bad'; msg.textContent = s.includes('sign') ? t('Right size, wrong sign.') : t('Not in the solution. Try once more, or open it.') } } }, inp, h('button', { class: 'b main', type: 'submit' }, t('Check')))); kids.push(msg)
    }
    bar.append(...kids)
  }
  return el
}
/** a run of questions: drills, section tests, the exam */
export function runner({ list, more, silent, count, onEnd, onOne, L }) {
  const el = h('div', { class: 'run' }), t0 = Date.now(), wrong = [], given = []; let i = 0, ok = 0, tk
  const total = count || list?.length, head = h('div', { class: 'rh' }), body = h('div', {})
  el.append(head, body); const clock = h('span', { class: 'muted' }); const tick = () => { if (!el.isConnected) { clearInterval(tk); return } const s = Math.floor((Date.now() - t0) / 1000); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }; tk = setInterval(tick, 1000)
  const bar = () => head.replaceChildren(h('b', {}, total ? `${Math.min(i + 1, total)} ${t('of')} ${total}` : `${i + 1}`), total ? h('span', { class: 'pb' }, h('i', { style: `width:${i / total * 100}%` })) : null, silent ? null : h('span', { class: 'muted' }, `${ok} ${t('Right').toLowerCase()}`), clock)
  const next = () => {
    if (total && i >= total) return end()
    const q = list ? list[i] : more(); bar(); tick(); const foot = h('div', { class: 'rf' }); const Q = question(q, { L: q.L || L, silent, focus: true, onAnswer: (k, a) => { given.push([q, a, k]); onOne?.(q, k, a); if (k) ok++; else wrong.push([q, a]); mark(); if (!silent && !k && q.card) addCard(q.card, true); bar(); const b = btn(total && i + 1 >= total ? t('Finish') : t('Next question'), () => { i++; next() }, 'main'); foot.replaceChildren(b, ...(total ? [] : [btn(t('Finish'), end, 'text')])); b.focus({ preventScroll: true }); foot.scrollIntoView({ block: 'nearest' }) } })
    body.replaceChildren(Q, foot); fit(body); el.cur = Q
  }
  const end = () => {
    clearInterval(tk); el.cur = null; const n = given.length, s = Math.round((Date.now() - t0) / 1000), p = n ? ok / n : 0; head.replaceChildren()
    if (silent) for (const [q] of wrong) if (q.card) addCard(q.card, true)
    onEnd?.({ n, ok, s, p })
    body.replaceChildren(h('div', { class: 'score' }, h('b', {}, `${ok} ${t('of')} ${n}`), h('p', {}, t('{m} min {s} s, about {q} s a question.', { m: Math.floor(s / 60), s: s % 60, q: n ? Math.round(s / n) : 0 }) + ' ', t(wrong.length ? 'Here is what to look at again.' : 'Nothing to repeat.'))), h('div', { class: 'rf' }, wrong.length ? btn(t('Repeat the wrong ones'), () => el.replaceWith(runner({ list: wrong.map(w => w[0]), L }).el), 'main') : null, el.back || null), ...wrong.map(([q, a], k) => question(q, { L: q.L || L, n: k + 1, prev: a }))); fit(body); toTop()
  }
  next(); return { el, key: k => el.cur?.key?.(k), end }
}
