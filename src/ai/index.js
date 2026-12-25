// Marginalia's AI beside the lessons: the same panel, chat window, right-click menu and answer tools. What it reads here is
// the selection, the lesson, the section or the whole course.
import { AIPanel } from '../marginalia/ui/aipanel.js'
import { openChatWindow } from '../marginalia/ui/chatwin.js'
import { installContextMenu, showContextMenu, closeContextMenu } from '../marginalia/ui/ctxmenu.js'
import { ReadingWindow } from '../marginalia/ui/readwin.js'
import { h, icon, iconBtn, toast, renderMarkdown } from '../marginalia/ui/dom.js'
import { aiChip, openKeyModal } from '../marginalia/ui/keysetup.js'
import { closeTopLayer, installEsc, layer } from '../marginalia/ui/layers.js'
import { installCites } from '../marginalia/ui/cites.js'
import { copyEquation, copyText } from '../marginalia/ui/clip.js'
import { diagramAction } from '../marginalia/ui/diagram.js'
import { settings, loadSecrets, onSettings, hasKey, MODELS, LANGUAGES } from '../marginalia/settings.js'
import { installI18n } from '../marginalia/i18n.js'
import { S, LES, BOOKS, VERSION, addNote, plain, go } from '../app/core.js'
import { liveCharts } from '../app/chart.js'
import * as X from './text.js'
import { forgetOld } from './db.js'
import { shotBox, picturesOf, shrink } from './shots.js'
import { selectArea } from './area.js'
import { copyImageData } from '../marginalia/ui/clip.js'
export { settings, onSettings, hasKey, MODELS, LANGUAGES, openKeyModal, renderMarkdown, copyText, toast, closeTopLayer }

let cur = null, ai = null, shell = null, sel = null, pop = null, dock = null, box = null, parts = []
const L = () => cur || LES[S.last.id] || BOOKS[0].all[0]
const live = l => l === L() ? id => { const c = liveCharts().find(c => c.id === id); return c && X.chartNow(c.state()) } : null
const withMark = l => `[§${l.bi + 1}]\n${X.lesson(l, live(l))}`
const book = () => ({ id: 'tm-' + L().book.id, title: `Trader Math Course: ${L().book.title}`, author: '', format: 'course', mathMode: true, tocFlat: [] })
const label = l => `${l.n} ${plain(l.title)}`
const viewer = {
  currentAnchor: () => ({ lesson: L().id }), pageKey: () => `${L().id}@${(liveCharts().map(c => JSON.stringify(c.state().controls)).join('') || '').length ? hash(liveCharts().map(c => JSON.stringify(c.state().controls)).join('')) : 0}`, sectionKey: () => `${L().book.id}/${L().sec.i}`, pageName: () => L().n,
  getPageText: async () => ({ title: label(L()), text: withMark(L()) }),
  getSectionInfo: async () => ({ title: plain(L().sec.title), text: L().sec.lessons.map(withMark).join('\n\n---\n\n') }),
  iterateText: async function* () { for (const l of L().book.all) yield { label: `§${l.bi + 1}`, text: X.lesson(l, null) } },
  capturePage: () => picture(),
}
function hash(s) { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x }
/** the chart that is on the screen now, as a picture; null when there is none */
async function picture() {
  const c = liveCharts().find(c => { const r = c.el.querySelector('.pic svg')?.getBoundingClientRect(); return r && r.bottom > 80 && r.top < innerHeight - 80 }), svg = c?.el.querySelector('.pic svg'); if (!svg) return null
  try {
    const k = svg.cloneNode(true), a = [svg, ...svg.querySelectorAll('*')], b = [k, ...k.querySelectorAll('*')], P = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'font-size', 'font-weight', 'font-family', 'text-anchor']
    a.forEach((e, i) => { const s = getComputedStyle(e); for (const p of P) b[i].style.setProperty(p, s.getPropertyValue(p)) }); const r = svg.getBoundingClientRect(); k.setAttribute('width', r.width); k.setAttribute('height', r.height); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k)); await img.decode()
    const cv = document.createElement('canvas'); cv.width = r.width * 2; cv.height = r.height * 2; const g = cv.getContext('2d'); g.fillStyle = getComputedStyle(c.el).backgroundColor; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/png')
  } catch { return null }
}
const cited = s => String(s || '').replace(/\[§\s?(\d+)(?:\s?[–-]\s?\d+)?\]/g, (m, n) => { const l = L().book.all[n - 1]; return l ? `[(${l.n})](#/l/${l.id})` : '' })
const saveNote = o => { const n = addNote({ title: String(o.label || o.title || 'AI answer').replace(/ · (This lesson|This section|Selection|Whole course)(?= · |$)/, ''), body: cited(o.body), lesson: o.anchor?.lesson || L().id }); toast('Saved to Notes', 5000, { label: 'Open', run: () => go('#/notes/' + n) }); return n }
const app = {
  get book() { return book() }, viewer, picked: null, get lastInfo() { return { section: `${L().sec.i + 1} ${plain(L().sec.title)}` } }, get ai() { return ai }, lesson: L, course: () => L().book,
  locationLabel: () => label(L()), aiMeta: () => ({ title: book().title, mathMode: true }), openPanel: () => setDock(true),
  notes: { quickSave: saveNote, edit: (_, o) => { const n = saveNote(o); go(`#/notes/${n}/edit`) } }, floatNote: (_, o) => saveNote(o),
  area: () => area(), clearText: () => setParts(parts.filter(p => p.src)),
  goToAnchor: a => { if (a?.lesson) go('#/l/' + a.lesson) }, refName: (k, n) => L().book.all[n - 1]?.n || `§${n}`, goToCitation: (k, n) => { const l = L().book.all[n - 1]; if (l) go('#/l/' + l.id) },
  pickText: async p => p.sections.map(i => withMark(L().book.all[i])).join('\n\n---\n\n'),
  openReadingWindow(id) { if (this.rw?.alive) { this.rw.focus(id); return this.rw } this.rw = new ReadingWindow({ sources: () => ai.results(), meta: () => this.aiMeta(), onNote: (md, t) => saveNote({ body: md, label: t }) }); const all = this.rw.all(); if (id || all.length) this.rw.show(id || all.at(-1).id); return this.rw },
}
// ───────── the panel at the side (phone: the whole screen) ─────────
export const isOpen = () => !!dock?.classList.contains('open')
export function setDock(on, focus) {
  if (!dock || on === isOpen()) { if (on && focus) ai.input.focus(); return }
  dock.classList.toggle('open', on); dock.inert = !on; hidePop(); shell.layout(); if (on && focus) setTimeout(() => ai.input.focus(), 60); if (!on && dock.contains(document.activeElement)) document.querySelector('.aib')?.focus()
}
export const width = () => { const W = innerWidth, w = +localStorage.getItem('tm-dock-w') || (W < 1180 ? W * 0.47 : Math.min(500, W * 0.34)); return Math.round(Math.max(340, Math.min(w, W - 380))) }
function build() {
  ai = new AIPanel(app); app.panel = ai
  const grip = h('div', { class: 'dock-grip', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Width of the AI panel', tabindex: '0' })
  const setW = w => { localStorage.setItem('tm-dock-w', String(Math.round(w))); shell.layout() }
  grip.addEventListener('pointerdown', e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); const mv = ev => setW(innerWidth - ev.clientX), up = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up) }; grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up) })
  grip.addEventListener('dblclick', () => { localStorage.removeItem('tm-dock-w'); shell.layout() }); grip.addEventListener('keydown', e => { const d = { ArrowLeft: 40, ArrowRight: -40 }[e.key]; if (d) { e.preventDefault(); setW(width() + d) } })
  dock = h('aside', { class: 'side-panel dock', 'aria-label': 'AI', inert: true }, grip, h('div', { class: 'dock-head' }, h('b', {}, icon('sparkles', 17), h('span', {}, 'AI')), h('div', { class: 'spacer' }), aiChip(), h('button', { class: 'btn small dock-chat', title: 'Chat about this lesson, ChatGPT style', onclick: () => chat() }, icon('message', 15), h('span', {}, 'Chat')), iconBtn('x', 'Close the AI panel', () => setDock(false))), ai.el)
  MG().append(dock)
  // what the panel reads under "Selection": passages, areas of the page and pictures you added, together
  const set = ai.setContext.bind(ai)
  ai.setContext = c => {
    parts = !c ? [] : c.parts || [c.image ? { src: c.image, thumb: c.image, text: c.text || '' } : { text: c.text, label: c.label, lesson: c.anchor?.lesson, context: c.context }]
    if (c && !c.parts) return setParts(parts); set(c); box.set(parts.filter(p => p.src))
  }
  box = shotBox({ area: () => area(), focus: () => ai.input.focus(), changed: l => { const had = new Set(parts.map(p => p.src)); setParts([...parts.filter(p => !p.src || l.some(x => x.src === p.src)), ...l.filter(x => !had.has(x.src)).map(x => ({ ...x, text: '' }))]) } })
  const c = ai.el.querySelector('.ai-compose-wrap .ai-compose'); c.before(box.el); c.prepend(box.button)
}
function setParts(l) {
  if (!l.length) return ai.setContext(null)
  const words = l.filter(p => p.text && !p.src), pics = l.filter(p => p.src), n = pics.length, areas = pics.filter(p => p.area).length; let k = 0
  const what = words.length ? (n ? 'your selected text and pictures' : 'your selected text') : n === 1 ? (areas ? 'the area you selected' : 'the picture you added') : 'the pictures you added'
  // for the AI: which text belongs to which picture
  const read = n ? l.map(p => !p.src ? p.text : `[Picture ${++k}: ${p.area ? 'an area of the screen, exactly as the student sees it' + (p.text ? '. The text in it:]\n' + p.text : ']') : 'a screenshot or picture the student added]'}`).join('\n\n---\n\n') : ''
  ai.setContext({ kind: words.length ? 'selection' : 'image', what, parts: l, text: l.map(p => p.text).filter(Boolean).join('\n\n---\n\n'), read, card: words.map(p => p.label || p.text).join(' … '), label: words.map(p => p.label || '').join(' … '), image: pics[0]?.src || null, images: pics.map(p => p.src), thumbs: pics.map(p => p.thumb), anchor: { lesson: l.find(p => p.lesson)?.lesson || L().id }, context: l.find(p => p.context)?.context || '' })
}
const part = s => ({ text: s.text, label: s.label, lesson: s.lesson, context: s.context, src: s.src, thumb: s.thumb, area: s.area })
// ───────── chat ─────────
async function gather() {
  const sections = [], labels = [], images = [], c = ai.context, add = (t, x, l) => { if (x && !sections.some(s => s[1] === x)) { sections.push([t, x.slice(0, 40000)]); if (l) labels.push(l) } }
  if (sel?.text && !sel.area && sel.lesson === L().id && Date.now() - sel.at < 20 * 6e4) add('selected-text', sel.text, 'selected text')
  if (c?.images?.length) { images.push(...c.images); labels.push(c.images.length > 1 ? `${c.images.length} pictures` : 'your picture') } if (c?.text) add('selected-in-the-ai-panel', c.read || c.text, sel?.text === c.text ? null : 'AI panel selection')
  add('current-lesson', withMark(L()), label(L())); return { sections, images, labels, key: String(hash(sections.map(s => s[1]).join('|') + images.map(i => i.length).join())) }
}
const win = o => openChatWindow({ area: () => area(), book: book(), context: '', source: `“${label(L())}”`, meta: () => app.aiMeta(), onNote: (md, t) => saveNote({ body: md, label: t }), ...o })
export const chat = (o = {}) => { hidePop(); return win({ text: '', gpt: true, source: `“${label(L())}”`, pageText: async () => withMark(L()), gather, ...o }) }
const about = s => win({ text: s.text, context: s.context, gpt: true, images: s.src ? [s.src] : null, thumbs: s.src ? [{ src: s.src, thumb: s.thumb }] : null })
export const tutor = () => win({ text: withMark(L()), source: `“${label(L())}”`, tutor: { level: localStorage.getItem('marginalia.tutorLevel') || 'intermediate', title: label(L()) } })
// ───────── a selected passage ─────────
const hidePop = () => { pop?._mark?.remove(); pop?.remove(); pop = null }
const toPanel = (s, action, o) => { hidePop(); getSelection()?.removeAllRanges(); setParts([...(o?.keep ? parts.filter(p => p.src) : []), part(s)]); setDock(true); if (action) ai.run(action, { scope: 'lasso', ...o }) }
// a question of your own keeps the pictures that are already there: several areas and screenshots can go together
export const askPanel = (s, q) => { toPanel(s, '', { keep: !q }); if (q) ai.ask(q); else setTimeout(() => ai.input.focus(), 60) }
const extras = s => [s.src ? ['image', 'Copy as a picture', () => { hidePop(); copyImageData(s.src, 'Picture copied') }, 'export'] : null, ['merge', 'Chain of reasoning', () => toPanel(s, 'reasoning'), 'reading'], ['share2', 'Visualize the mechanics', () => toPanel(s, 'mechanics'), 'reading'], ['sparkles', 'Use in the AI panel', () => toPanel(s), 'reading'],
  ['note', 'Add note', () => { hidePop(); go(`#/notes/${saveNote({ body: '> ' + s.text.replace(/\n/g, '\n> ') + '\n\n', label: label(LES[s.lesson] || L()), anchor: { lesson: s.lesson } })}/edit`) }, 'study'], ['bulb', 'Start a tutor session', () => { hidePop(); win({ text: s.text, context: s.context, tutor: { level: localStorage.getItem('marginalia.tutorLevel') || 'intermediate', title: s.text.slice(0, 60) } }) }, 'study'],
  /\$/.test(s.text) ? ['sigma', 'Memorize the formulas', () => toPanel(s, 'memorize'), 'study'] : null, ['copy', 'Copy', () => { hidePop(); copyText(s.text, 'Copied') }, 'export']].filter(Boolean)
function current() {
  const g = getSelection(); if (!g || g.isCollapsed || !g.rangeCount) return null
  const n = g.getRangeAt(0).commonAncestorContainer, e = n.nodeType === 1 ? n : n.parentElement, m = e?.closest?.('#main'); if (!m || e.closest('input,textarea,button')) return null
  const text = X.selected(g); if (text.replace(/\s/g, '').length < 2) return null
  const w = e.closest('.work,.chart,.q,.box,.part,.fc,.card,.note') || e.closest('p,li,section,article'), r = document.createRange(); let context = ''; if (w) { r.selectNodeContents(w); context = X.selected({ rangeCount: 1, isCollapsed: false, getRangeAt: () => r }).slice(0, 5000) }
  return { text: text.slice(0, 20000), label: g.toString().replace(/\u200b/g, '').replace(/\s+/g, ' ').trim(), context, lesson: L().id, at: Date.now(), rect: g.getRangeAt(0).getBoundingClientRect() }
}
function showPop(s) {
  hidePop(); const small = innerWidth <= 760
  const tile = (ic, l, title, fn) => h('button', { class: 'pill sp-t', title, onpointerdown: e => e.preventDefault(), onclick: fn }, icon(ic, 16), h('span', { class: 'lbl' }, l))
  const more = () => { const r = pop.getBoundingClientRect(); hidePop(); showContextMenu({ x: small ? 8 : r.left, y: small ? Math.max(8, r.top - 420) : r.bottom + 6, text: s.text, context: s.context, extras: extras(s), dockBelow: small ? Math.max(80, Math.min(s.rect.bottom, innerHeight * 0.45)) : null }) }
  pop = h('div', { class: 'sel-popup compact lsel' + (small ? ' docked' : ''), role: 'toolbar', onpointerdown: e => e.stopPropagation() },
    h('button', { class: 'icon-btn sp-x', title: 'Close', onclick: () => { hidePop(); getSelection()?.removeAllRanges() } }, icon('x', 14)),
    h('div', { class: 'sp-compact passage' }, tile('sparkles', 'Explain', 'Explain this passage in the AI panel, step by step', () => toPanel(s, 'explain')), tile('globe', 'Translate', 'Translate it in the AI panel', () => toPanel(s, 'translate')), tile('calc', 'Example', 'Worked example: everyday numbers, one move per step', () => toPanel(s, 'example')), tile('message', 'Chat', 'Chat about this passage, ChatGPT style', () => { hidePop(); about(s) }), tile('help', 'Ask AI', 'Ask your own question about it', () => askPanel(s)), s.text ? tile('more', 'More', 'Everything else, by name', more) : null))
  layer(pop, hidePop); MG().append(pop); if (s.area) { pop._mark = h('div', { class: 'area-mark', style: `left:${s.rect.left}px;top:${s.rect.top}px;width:${s.rect.width}px;height:${s.rect.height}px` }); MG().append(pop._mark) } if (small) return
  const w = pop.offsetWidth, hh = pop.offsetHeight, y = s.rect.top - hh - 12; pop.style.left = Math.max(10, Math.min(s.rect.left + s.rect.width / 2 - w / 2, innerWidth - (isOpen() ? width() : 0) - w - 10)) + 'px'; pop.style.top = (y > 70 ? y : Math.min(innerHeight - hh - 10, s.rect.bottom + 12)) + 'px'
}
function watch() {
  let tm = 0, down = false
  const look = () => { clearTimeout(tm); tm = setTimeout(() => { if (down) return; const s = current(); if (!s) return; sel = s; showPop(s) }, 260) }
  document.addEventListener('pointerdown', e => { down = true; if (pop && !pop.contains(e.target)) hidePop() }, true); const up = e => { down = false; if (!pop?.contains(e.target)) look() }; document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true)
  document.addEventListener('keyup', e => { if (e.shiftKey || e.key === 'Shift') look() }); document.addEventListener('selectionchange', () => { if (getSelection()?.isCollapsed) { clearTimeout(tm); if (pop && !pop.contains(document.activeElement)) hidePop() } else if (matchMedia('(pointer:coarse)').matches) { down = false; look() } })
  document.addEventListener('scroll', e => { if (!pop || pop.contains(e.target)) return; if (pop.classList.contains('docked')) pop._mark?.remove(); else hidePop() }, { passive: true, capture: true })
}
// ───────── an area of the page (S), and pictures from the clipboard or a file ─────────
export function area() {
  if (dock.classList.contains('open') && innerWidth < 760) setDock(false); hidePop(); document.querySelectorAll('.popover').forEach(p => p._close ? p._close() : p.remove())
  selectArea(async s => {
    s.lesson = L().id; if (!s.src && !globalThis.marginaliaDesktop?.capture && /### Interactive chart/.test(s.text)) { const p = await picture(); if (p) Object.assign(s, await shrink(p)) }
    if (!s.text && !s.src) return toast('Nothing to read in this area'); if (s.text) sel = s; showPop(s)
  })
}
let down = null
/** pictures go where you are: a chat window, or else the panel */
function take(files, t) {
  const c = t?.closest?.('.floatwin')?.querySelector('.cw')?._chat || (t?.closest?.('.dock') ? null : [...document.querySelectorAll('.floatwin .cw')].filter(x => x.offsetParent || x.getClientRects().length).at(-1)?._chat)
  if (c) return c.shots.add(files); setDock(true); return box.add(files)
}
const field = t => t?.closest?.('textarea,select,[contenteditable=true],input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button])')
function pictures() {
  document.addEventListener('pointerdown', e => { down = e.target }, true)
  document.addEventListener('paste', e => {
    const f = picturesOf(e.clipboardData), t = field(e.target); if (!f.length || (t && !t.closest('.cw,.dock')) || (t && e.clipboardData.getData('text/plain').trim())) return
    e.preventDefault(); take(f, t || (down?.isConnected ? down : null))
  }, true)
  const files = e => [...(e.dataTransfer?.types || [])].includes('Files'), on = t => { document.querySelectorAll('.drop-here').forEach(x => x.classList.remove('drop-here')); (t?.closest?.('.floatwin, .dock') || (t && isOpen() ? dock : null))?.classList.add('drop-here') }
  document.addEventListener('dragover', e => { if (files(e)) { e.preventDefault(); on(e.target) } }); document.addEventListener('dragleave', e => { if (!e.relatedTarget) on(null) })
  document.addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); on(null); const f = picturesOf(e.dataTransfer); f.length ? take(f, e.target) : toast('Only pictures can be added here') })
  document.addEventListener('keydown', e => { if (e.key !== 's' && e.key !== 'S' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || field(e.target) || document.querySelector('.modal-wrap, .plist')) return; e.preventDefault(); e.stopPropagation(); area() }, true)
  globalThis.tmPicture = url => take([url], document.activeElement === document.body ? null : document.activeElement) // from the keyboard of the phone
}
export const lastArea = () => sel?.area ? sel.text : ''
// ───────── the AI mark on charts, examples, exercises, questions and formulas ─────────
const ASK = {
  chart: [['sparkles', 'Explain this chart', s => toPanel(s, 'explain')], ['calc', 'Another example with numbers', s => toPanel(s, 'example')], ['target', 'What should I try with the sliders?', s => askPanel(s, 'Give me three things to try with these sliders, one at a time. For each one say what I should watch and what it teaches.')], ['chart', 'How is this used on a desk?', s => toPanel(s, 'application')]],
  work: [['sparkles', 'Explain it step by step', s => toPanel(s, 'dissectex')], ['calc', 'One more like this', s => toPanel(s, 'example')], ['feather', 'Simpler, please', s => toPanel(s, 'simplify')]],
  formula: [['function', 'Take the formula apart', s => toPanel(s, 'dissect')], ['omega', 'What is each letter?', s => toPanel(s, 'symbols')], ['calc', 'Use it on numbers', s => toPanel(s, 'example')], ['bulb', 'Help me remember it', s => toPanel(s, 'memorize')]],
  ex: [['bulb', 'Only a hint', s => askPanel(s, 'Give me one hint for this exercise. Do not give the answer or the solution.')], ['sparkles', 'Explain the solution', s => toPanel(s, 'dissectex')], ['calc', 'One more like this', s => askPanel(s, 'Write one new exercise of exactly this kind with other numbers. Show only the question, and wait for my answer.')]],
  quiz: [['bulb', 'Only a hint', s => askPanel(s, 'Give me one hint for this question. Do not say which answer is right.')], ['sparkles', 'Why is this the right answer?', s => askPanel(s, 'Explain why the right answer is right, and for each other option the mistake that leads to it.')], ['calc', 'One more like this', s => askPanel(s, 'Write one new question of exactly this kind with other numbers. Show only the question, and wait for my answer.')]],
}
export function mark(kind, text, lesson, label = '') {
  const b = h('button', { type: 'button', class: 'aim', title: shell?.t('Ask the AI about this') || 'Ask the AI about this', 'aria-label': shell?.t('Ask the AI about this') || 'Ask the AI about this', 'aria-haspopup': 'menu', onclick: e => { e.stopPropagation(); menu(e.currentTarget, kind, { text: text(), label: label && plain(label), context: '', lesson: lesson?.id || L().id }) } }, icon('sparkles', 17)); return b
}
function menu(at, kind, s) {
  document.querySelectorAll('.popover').forEach(p => p.remove()); const r = at.getBoundingClientRect(), it = (ic, l, f) => h('button', { class: 'menu-item', role: 'menuitem', onclick: () => { p._close(); f(s) } }, icon(ic, 16), h('span', {}, l))
  const p = h('div', { class: 'popover menu-pop aim-pop', role: 'menu' }, ASK[kind].map(a => it(...a)), h('div', { class: 'ctx-sep' }), it('help', 'Ask your own question', () => askPanel(s)), it('message', 'Chat about this', () => win({ text: s.text, gpt: true })))
  const off = e => { if (!p.contains(e.target)) p._close() }; layer(p, () => { p.remove(); document.removeEventListener('pointerdown', off, true) }, at); MG().append(p)
  p.style.left = Math.max(8, Math.min(r.right - p.offsetWidth, innerWidth - p.offsetWidth - 8)) + 'px'; p.style.top = (r.bottom + p.offsetHeight + 10 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - p.offsetHeight - 6)) + 'px'
  setTimeout(() => document.addEventListener('pointerdown', off, true)); p.querySelector('button').focus({ preventScroll: true })
}
// ───────── start and page changes ─────────
export function onPage(l) { const other = l && l !== cur; cur = l || cur; hidePop(); closeContextMenu(); if (!ai) return; if (app.picked && app.picked.course !== L().book.id) app.picked = null
  // on another lesson the old passage goes; pictures stay beside the question box until you take them away, and the buttons read the new lesson
  if (other && ai.context) { const was = ai.scope; setParts(parts.filter(p => p.src || p.lesson === L().id)); if (was !== 'lasso') ai.setScope(was); else if (ai.context && !parts.some(p => p.lesson === L().id)) ai.setScope('page') }
  if (ai.scope === 'pages' && !app.picked) ai.setScope('page'); ai.refreshScope() }
export async function start(sh) {
  shell = sh; await loadSecrets(); await forgetOld(VERSION); const st = document.getElementById('mg').classList; st.toggle('spacing-compact', settings.answerSpacing === 'compact'); globalThis.marginalia = { reader: app }
  build(); ai.refreshMath(); await ai.load(); installI18n(document, MG()); installCites()
  installContextMenu(() => ({ meta: () => app.aiMeta(), onNote: (md, l) => saveNote({ body: md, label: l }), title: label(L()), isBookSelection: t => !!t?.closest?.('#main'), bookContext: () => sel?.context || '', bookExtras: text => extras(sel?.text ? sel : { text, context: '', lesson: L().id }), bookSelection: () => sel, bookShortMenu: () => { const s = current(); if (s) { sel = s; showPop(s) } }, book, beforeOpen: hidePop }))
  installEsc(() => false); watch(); pictures()
  document.addEventListener('click', e => {
    const d = e.target.closest?.('[data-drill-start], [data-drill-cards]'); if (d) return import('../marginalia/ui/drill.js').then(m => { const it = m.parseDrill(decodeURIComponent(d.dataset.drillStart || d.dataset.drillCards)); if (!it?.length) return toast('Could not read the drill — press Regenerate on the answer'); d.dataset.drillStart ? m.openDrill(it) : m.addDrillCards(it) })
    const g = e.target.closest?.('[data-dg]'), svg = g?.closest('.diagram')?.querySelector('svg'); if (svg) return diagramAction(g.dataset.dg, svg)
    const k = e.target.closest?.('.mg .md .katex'), tex = k && !e.target.closest('a') && k.querySelector('annotation[encoding="application/x-tex"]')?.textContent; if (!tex) return
    document.querySelector('.eq-pop')?.remove(); const big = !!k.closest('.katex-display'), r = k.getBoundingClientRect(), p = h('div', { class: 'popover eq-pop' }, h('button', { class: 'btn small primary', onclick: () => { p.remove(); copyEquation(tex, big) } }, icon('clipboard', 14), ' Copy equation (OneNote)'), h('button', { class: 'btn small', onclick: () => { p.remove(); copyText(big ? `$$${tex}$$` : `$${tex}$`, 'LaTeX copied') } }, 'Copy LaTeX'))
    MG().append(p); p.style.top = Math.min(innerHeight - 50, r.bottom + 6) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left)) + 'px'; setTimeout(() => document.addEventListener('pointerdown', function off(ev) { if (!p.contains(ev.target)) { p.remove(); document.removeEventListener('pointerdown', off) } }))
  })
  onPage(cur)
}
