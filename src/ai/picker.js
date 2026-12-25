// "Lessons…" in the AI panel: tick the lessons the AI should read together
import { h, icon, modal } from '../marginalia/ui/dom.js'
import { plain } from '../app/core.js'
export const pickLabel = p => !p ? '' : p.sections.length === 1 ? p.titles[0] : p.sections.length <= 3 ? p.nums.join(', ') : `${p.nums[0]} … ${p.nums.at(-1)} (${p.sections.length} lessons)`
export function openPagePicker(app) {
  const b = app.course(), on = new Set(app.picked?.course === b.id ? app.picked.sections : [app.lesson().bi]), count = h('span', { class: 'muted small' })
  const boxes = [], paint = () => { count.textContent = on.size === 1 ? '1 lesson' : `${on.size} lessons`; boxes.forEach(([i, x]) => { x.checked = on.has(i) }); heads.forEach(([s, x]) => { const n = s.lessons.filter(l => on.has(l.bi)).length; x.checked = n === s.lessons.length; x.indeterminate = n > 0 && n < s.lessons.length }) }, heads = []
  const body = h('div', { class: 'pick' }, b.sections.map(s => {
    const all = h('input', { type: 'checkbox', onchange: () => { const f = s.lessons.every(l => on.has(l.bi)); s.lessons.forEach(l => f ? on.delete(l.bi) : on.add(l.bi)); paint() } }); heads.push([s, all])
    return h('section', {}, h('label', { class: 'pick-h' }, all, h('b', { class: 'no-i18n' }, `${s.i + 1}  ${plain(s.title)}`)), s.lessons.map(l => { const x = h('input', { type: 'checkbox', onchange: () => { on.has(l.bi) ? on.delete(l.bi) : on.add(l.bi); paint() } }); boxes.push([l.bi, x]); return h('label', { class: 'pick-l' }, x, h('span', { class: 'no-i18n' }, `${l.n}  ${plain(l.title)}`)) }))
  }))
  const use = () => { const ls = [...on].sort((x, y) => x - y).map(i => b.all[i]); if (!ls.length) return false; app.picked = { kind: 'flow', course: b.id, sections: ls.map(l => l.bi), titles: ls.map(l => `${l.n} ${plain(l.title)}`), nums: ls.map(l => l.n) }; app.ai.setPicked(app.picked) }
  modal({ title: 'Pick lessons for the AI', wide: true, body: h('div', { class: 'pick-w' }, count, body), actions: [{ label: 'Cancel' }, { label: 'Use these lessons', primary: true, onclick: use }] }); paint()
}
