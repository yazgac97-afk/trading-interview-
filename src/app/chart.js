// the live charts: sliders, results, picture, goals
import { h, T, fx, md, t, DATA, btn, icon, rec, save, mark, fit } from './core.js'
import { W, SIMS, EXPLAIN, GOALS } from '../w/all.js'
import { setW } from '../w/plot.js'
import { mark as aiMark } from '../ai/index.js'
import { chartNow } from '../ai/text.js'
const live = new Set()
export const liveCharts = () => { for (const c of live) if (!c.el.isConnected) live.delete(c); return [...live] }
/** the space beside the menus changed: draw again at the new width */
export const redraw = () => liveCharts().forEach(c => { const w = c.el.clientWidth; if (w && w !== c.w) { c.w = w; c.draw() } })
const norm = c => c.k !== undefined ? { k: c.k, l: c.l, o: c.o, act: c.act, a: c.a, b: c.b, s: c.s, u: c.u } : { k: c.key, l: c.label, o: c.options, a: c.min, b: c.max, s: c.step, u: c.unit }
const dec = s => (String(s).split('.')[1] || '').length
export const chartsOf = l => [...l.b.filter(b => b.t === 'sim').map(b => ({ sim: b.id })), ...(W[l.id] || []).map((_, i) => ({ i }))]
export const goalsOf = l => chartsOf(l).reduce((a, c) => a + (c.sim ? (GOALS[DATA.sims[c.sim].type] || []).length : W[l.id][c.i].g.length), 0)
function panel({ title, foot, ctl, start, run, goals, key, L, tries, expl }) {
  const r = L ? rec(L.id) : {}, p = { ...start }, fields = {}, out = h('div', { class: 'res', 'aria-live': 'polite' }), pic = h('div', { class: 'pic' }), note = h('p', { class: 'cnote' }), box = h('div', { class: 'ctl' }), ex = expl ? h('div', { class: 'expl' }) : null
  const put = (k, v) => { p[k] = v; fields[k]?.(v); draw(); test() }
  const drawG = []; const glist = goals.length ? h('ul', { class: 'goals' }, goals.map((g, i) => { const id = `${key}:${i}`, tip = h('span', { class: 'hint', hidden: true, html: fx(g[2] || '') }), li = h('li', {}, h('span', { class: 'gb' }, icon('check')), h('span', { class: 'gt' }, h('span', { html: fx(g[0]) }), tip), g[2] ? btn(t('Hint'), () => { tip.hidden = !tip.hidden }, 'text') : null); drawG.push(() => li.classList.toggle('on', !!r.g?.[id])); return li })) : null
  const test = () => { let ch = false; goals.forEach((g, i) => { const id = `${key}:${i}`; let ok = false; try { ok = g[1](p) } catch { } if (ok && !r.g?.[id]) { (r.g ||= {})[id] = 1; ch = true } }); if (ch) { mark(); drawG.forEach(f => f()); dispatchEvent(new CustomEvent('tm-progress')) } }
  let lastO = null; const shown = c0 => { const c = norm(c0), v = p[c.k]; return [c.l, c.o ? c.o.find(x => x[0] === v)?.[1] ?? v : `${v}${c.u ? ' ' + c.u : ''}`] }
  const state = () => ({ title, controls: ctl.filter(c => !norm(c).act).map(shown), results: (lastO?.r || []).map(r => [r[0], r[1]]), note: String(lastO?.note || ''), goals: goals.map(g => g[0]) })
  const draw = () => {
    setW((pic.clientWidth || (innerWidth < 820 ? innerWidth - 44 : 640))); let o; try { o = run(p) } catch { return } lastO = o
    out.replaceChildren(...o.r.map(([a, v, c]) => h('div', { class: 'tile' + (c ? ' ' + c : '') + (String(v).length > 26 ? ' wide' : '') }, h('span', { html: fx(a) }), h('b', { html: fx(v) }))))
    pic.innerHTML = (o.chart || '').replace(/([Sc])_([udT])/g, '$1<tspan dy="4" font-size="75%">$2</tspan><tspan dy="-4">\u200b</tspan>').replace(/\^([−-]?[\d.]+)/g, '<tspan dy="-5" font-size="80%">$1</tspan>') + (o.html || ''); pic.hidden = !pic.innerHTML; note.innerHTML = fx(o.note || ''); note.hidden = !o.note; if (ex) { ex.replaceChildren(...expl(p)); fit(ex) }
  }
  for (const c0 of ctl) {
    const c = norm(c0)
    if (c.act) { box.append(h('div', { class: 'cact' }, btn([icon('reset'), c.act], () => put(c.k, (p[c.k] || 1) + 1), 'soft'))); continue }
    if (c.o) {
      const id = 'o' + Math.random().toString(36).slice(2); const long = c.o.length > 4 || c.o.map(x => x[1]).join('').length > 46
      if (long) { const s = h('select', { id, onchange: e => put(c.k, c.o[e.target.selectedIndex][0]) }, c.o.map(x => h('option', {}, x[1]))); fields[c.k] = v => { s.selectedIndex = c.o.findIndex(x => x[0] === v) }; box.append(h('div', { class: 'cs' }, h('label', { for: id }, c.l), s)) }
      else { const bs = c.o.map(x => h('button', { type: 'button', onclick: () => put(c.k, x[0]) }, x[1])); fields[c.k] = v => bs.forEach((b, i) => { const on = c.o[i][0] === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }); box.append(h('div', { class: 'cs' }, h('span', { class: 'lab' }, c.l), h('div', { class: 'seg' }, bs))) }
      fields[c.k](p[c.k]); continue
    }
    const id = 'r' + Math.random().toString(36).slice(2), d = dec(c.s), snap = v => +(Math.min(c.b, Math.max(c.a, c.a + Math.round((v - c.a) / c.s) * c.s))).toFixed(Math.max(d, dec(c.a)))
    const rg = h('input', { type: 'range', id, min: String(c.a), max: String(c.b), step: String(c.s), oninput: e => { p[c.k] = +e.target.value; show(p[c.k], true); draw(); test() } })
    const nm = h('input', { type: 'text', class: 'nv', inputmode: 'decimal', 'aria-label': c.l, onchange: e => { const v = parseFloat(e.target.value.replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')); put(c.k, isNaN(v) ? p[c.k] : snap(v)) }, onfocus: e => e.target.select(), onkeydown: e => { if (e.key === 'Enter') e.target.blur(); const s = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (s) { e.preventDefault(); put(c.k, snap(p[c.k] + s * c.s)) } } })
    const step = s => h('button', { type: 'button', class: 'pm', 'aria-label': (s > 0 ? 'More: ' : 'Less: ') + c.l, onclick: () => put(c.k, snap(p[c.k] + s * c.s)) }, s > 0 ? '+' : '−')
    const show = (v, fromRange) => { if (!fromRange) rg.value = v; rg.style.setProperty('--p', (v - c.a) / (c.b - c.a) * 100 + '%'); nm.value = v.toLocaleString('en-US', { maximumFractionDigits: 6 }) }
    fields[c.k] = show; box.append(h('div', { class: 'cr' }, h('label', { for: id, html: fx(c.l) }), h('div', { class: 'nvw' }, step(-1), h('span', { class: 'nvb' }, nm, c.u ? h('i', {}, c.u) : null), step(1)), rg)); show(p[c.k])
  }
  const reset = btn([icon('reset'), t('Reset')], () => { Object.assign(p, start); for (const k in fields) fields[k](p[k]); draw() }, 'text')
  const el = h('section', { class: 'chart' }, h('header', {}, h('h3', {}, title), reset, aiMark('chart', () => chartNow(state()), L, title)), pic, out, note, box, tries?.length ? h('div', { class: 'tries' }, h('span', { class: 'lab' }, t('Try this')), tries.map(x => btn(x[0], () => { for (const [k, v] of Object.entries(x[1](p))) { p[k] = v; fields[k]?.(v) } draw(); test() }, 'soft'))) : null, glist ? h('div', { class: 'gw' }, h('h4', {}, t('Goals')), glist) : null, ex ? h('details', { class: 'ed' }, h('summary', {}, icon('next'), t('What the numbers say')), ex) : null, foot ? h('p', { class: 'cnote' }, foot) : null)
  drawG.forEach(f => f()); live.add({ el, draw, id: key, state, w: 0 }); draw(); requestAnimationFrame(() => el.isConnected && draw()); return el
}
export const chart = (L, i) => { const d = W[L.id][i]; let last = null; return panel({ title: d.title, ctl: d.c, start: Object.fromEntries(d.c.map(c => [c.k, c.v])), run: p => last = d.f(p), key: 'c' + i, L, goals: d.g.map(g => [g.q, p => !!g.ok((last || d.f(p)).x, p), g.hint]) }) }
export function sim(id, L) {
  const s = DATA.sims[id], D = SIMS[s.type], E = EXPLAIN[s.type], lb = s.labels || {}, ctl = D.controls.filter(c => c.key in s.params).map(c => lb[c.key] ? { ...c, label: lb[c.key] } : c)
  const first = E(s.params)
  return panel({ title: s.title, ctl, start: s.params, key: id, L, foot: s.type === 'greeks' ? 'A rate of 3% is assumed.' : s.type === 'exposure' ? 'The market caps of AAPL, MSFT, GPRO and DNUT are illustrative.' : null, goals: (GOALS[s.type] || []).map(g => [g[0], p => g[1](p, s.params), g[2]]),
    run: p => { const o = D.compute(p); return { r: o.readouts, chart: o.chart, note: String(o.note || '').replace(/The recording shows ([\d.]+) of realised P&L after the two hedge legs; their fill prices are not shown, so only the gross edge is computed here\./, 'In the course example the realised P&L is $1 after the two hedge legs.').replace(/ ?WING \(600\).*$/, '') } },
    tries: first.tries.map((x, i) => [x[0], p => E(p).tries[i]?.[1] || x[1]]),
    expl: p => { const e = E(p); return [h('p', { html: md(e.idea) }), h('div', { html: md(e.formula) }), h('ul', {}, e.read.map(x => h('li', { html: md(x) }))), h('p', {}, h('b', {}, t('In the interview') + ': '), h('span', { html: md(e.interview) }))] } })
}
