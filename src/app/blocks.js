import { h, T, tex, t, DATA, btn, icon, rec, save, mark, parseNum, same, fit } from './core.js'
import { chart, sim } from './chart.js'
import { mark as aiMark } from '../ai/index.js'
import * as X from '../ai/text.js'
const BOXES = { key: 'Key idea', interview: 'In the interview', hook: 'Memory hook' }
export const mathEl = (x, ans) => { const m = h('div', { class: 'math', html: tex(x, true, ans) }); m._tex = x; m._ans = ans; return m }
export function table(b) {
  const row = (r, c) => { let k = 0; return h('tr', {}, r.map(x => { const [v, s] = Array.isArray(x) ? x : [x, 1], a = b.al?.[k] || 'l'; k += s; return h(c, { class: a !== 'l' ? 'al-' + a : null, colspan: s > 1 ? String(s) : null, html: T(v) }) })) }
  return h('div', { class: 'tw' }, h('table', {}, b.head?.length ? h('thead', {}, b.head.map(r => row(r, 'th'))) : null, h('tbody', {}, b.rows.map(r => row(r, 'td')))))
}
export function block(b, L, ans) {
  switch (b.t) {
    case 'p': return h('p', { html: T(b.x, ans) })
    case 'h': return h('h2', { html: T(b.x) })
    case 'math': return b.m ? h('div', { class: 'two' }, mathEl(b.x, ans), h('div', { class: 'math nmath', html: tex(b.m, true) })) : mathEl(b.x, ans)
    case 'ul': case 'ol': return h(b.t, { class: b.s ? 'l-' + b.s : null }, b.i.map(i => h('li', {}, i.map(x => block(x, L)))))
    case 'table': return table(b)
    case 'fig': return h('div', { class: 'fig', html: DATA.figs[b.n] })
    case 'cards': return cards(b)
    case 'work': return work(b, L)
    case 'sim': return sim(b.id, L)
    case 'chart': return chart(L, b.i)
    case 'box': {
      const name = b.title === BOXES[b.k] ? t(b.title) : b.title
      if (b.k === 'formula') return h('section', { class: 'box formula' }, b.title !== 'Formula' ? h('h3', { html: T(b.title) }) : null, b.b.map(x => block(x, L)), aiMark('formula', () => X.block(b, L), L, b.title === 'Formula' ? L?.title || b.title : b.title))
      if (b.k === 'read') return h('details', { class: 'box read' }, h('summary', {}, icon('next'), h('span', { html: T(b.title) })), b.b.map(x => block(x, L)))
      return h('section', { class: 'box ' + b.k }, h('h3', { html: T(name) }), b.b.map(x => block(x, L)))
    }
  }
  return h('p', {}, '')
}
export const blocks = (bl, L) => bl.map(b => block(b, L))
/** worked example: one step at a time, with a result to fill in */
let wn = 0
function work(b, L) {
  const id = 'w' + (L ? L.b.indexOf(b) : wn++), r = L ? rec(L.id) : {}, list = h('ol', { class: 'steps' }), foot = h('div', { class: 'wfoot' }), el = h('section', { class: 'work' }, h('h3', { html: T(b.title.replace(/^Worked example: (.)/, (_, c) => c.toUpperCase())) }), list, foot, aiMark('work', () => X.block(b, L), L, b.title))
  let n = 0
  const add = (i, focus) => {
    const has = b.a[i] !== undefined && !(r.w?.[id] > i), li = h('li', {}); const draw = a => { li.replaceChildren(...b.s[i].map(x => block(x, L, a))); fit(li) }
    draw(has ? undefined : b.a[i] !== undefined ? true : undefined); list.append(li); fit(li); n = i + 1
    if (has) ask(i, draw); else more()
    if (focus) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  const seen = i => { if (!L) return; r.w ||= {}; r.w[id] = Math.max(r.w[id] || 0, i); save() }
  const more = () => { foot.replaceChildren(); if (n < b.s.length) foot.append(btn(t('Next step'), () => { seen(n); add(n, true) }, 'soft')); else seen(n) }
  const ask = (i, draw) => {
    const inp = h('input', { class: 'num', inputmode: 'decimal', autocomplete: 'off', 'aria-label': t('Your answer'), placeholder: t('Your answer') }), msg = h('span', { class: 'msg', role: 'status' })
    const end = ok => { draw(true); seen(i + 1); mark(); more(); if (ok) foot.prepend(h('span', { class: 'msg ok' }, icon('check'), t('Right'))) }
    const chk = () => { const a = parseNum(inp.value); if (!a) { msg.textContent = t('Type a number, such as 0.25, 1/4 or 25%.'); return } const s = same(a, b.a[i]); if (s === 'yes') end(true); else if (s === 'sign' && b.a[i] < 0) end(true); else { msg.className = 'msg bad'; msg.textContent = s === 'sign' ? t('Right size, wrong sign.') : t('Not this one. Go through the step again.') } }
    foot.replaceChildren(h('form', { class: 'ask', onsubmit: e => { e.preventDefault(); chk() } }, inp, h('button', { class: 'b main', type: 'submit' }, t('Check')), btn(t('Show the answer'), () => end(false), 'text')), msg)
  }
  const start = Math.min(b.s.length, Math.max(1, r.w?.[id] || 0)); for (let i = 0; i < start; i++) { add(i); if (b.a[i] !== undefined && !(r.w?.[id] > i)) break }
  return el
}
/** glossary: turn a card over, or see them all */
function cards(b) {
  let i = 0, back = false; const face = h('button', { class: 'face', type: 'button' }), pos = h('span', { class: 'muted' }), list = h('dl', { class: 'gl', hidden: true }, b.c.map(c => [h('dt', { html: T(c[0]) }), h('dd', { html: T(c[1]) })]))
  const draw = () => { face.innerHTML = back ? `<span>${T(b.c[i][1])}</span>` : `<b>${T(b.c[i][0])}</b><small>${t('Turn over')}</small>`; face.classList.toggle('back', back); pos.textContent = `${i + 1} ${t('of')} ${b.c.length}` }
  const mv = d => { i = (i + d + b.c.length) % b.c.length; back = false; draw() }; face.addEventListener('click', () => { back = !back; draw() }); draw()
  const all = btn(t('Show the list'), () => { list.hidden = !list.hidden; all.textContent = list.hidden ? t('Show the list') : t('Hide the list') }, 'text')
  return h('section', { class: 'cards' }, face, h('div', { class: 'cbar' }, h('button', { class: 'b soft sq', type: 'button', 'aria-label': t('Previous card'), onclick: () => mv(-1) }, icon('back')), pos, h('button', { class: 'b soft sq', type: 'button', 'aria-label': t('Next card'), onclick: () => mv(1) }, icon('next')), all), list)
}
