// Pictures for the AI: pasted screenshots, chosen files, areas of the page. The panel and every chat window use the same row and the same + button.
import { h, icon, toast } from '../marginalia/ui/dom.js'
import { layer } from '../marginalia/ui/layers.js'
import { t } from '../marginalia/i18n.js'
export const MAX = 10
const SIDE = 1568, touch = () => matchMedia('(pointer:coarse)').matches
/** a picture in the size the AI reads best, and a small copy for the conversation */
export async function shrink(from) {
  const url = typeof from === 'string' ? from : URL.createObjectURL(from), img = new Image()
  try {
    img.src = url; await img.decode(); if (!img.naturalWidth) throw new Error('empty')
    const draw = (max, type, q) => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL(type, q) }
    let src = draw(SIDE, 'image/png'); if (src.length > 1.6e6) src = draw(SIDE, 'image/jpeg', 0.9)
    return { src, thumb: draw(420, 'image/jpeg', 0.84) }
  } finally { if (typeof from !== 'string') URL.revokeObjectURL(url) }
}
/** the pictures in a paste or a drop */
export const picturesOf = d => { if (!d) return []; const a = [...(d.files || [])].filter(f => /^image\//.test(f.type)); return a.length ? a : [...(d.items || [])].filter(i => i.kind === 'file' && /^image\//.test(i.type)).map(i => i.getAsFile()).filter(Boolean) }
/** what lies on the clipboard, for the button (Ctrl+V needs none of this) */
export async function clipboardPictures() {
  const d = globalThis.marginaliaDesktop; if (d?.readPictures) return JSON.parse(await d.readPictures() || '[]')
  const out = []; for (const it of await navigator.clipboard.read()) { const k = it.types.find(x => x.startsWith('image/')); if (k) out.push(await it.getType(k)) } return out
}
/** the picture in full, to check what is in it */
export function look(src) { const w = h('div', { class: 'modal-wrap shot-big', onclick: () => w._close() }, h('img', { src, alt: '' }), h('button', { class: 'icon-btn', title: 'Close', 'aria-label': 'Close' }, icon('x', 20))); layer(w); MG().append(w); w.querySelector('button').focus({ preventScroll: true }) }
export const row = (l, cls = '') => l?.length ? h('div', { class: 'shot-row ' + cls }, l.map(s => h('button', { type: 'button', class: 'shot', title: 'See it in full', onclick: () => look(s.src || s) }, h('img', { src: s.thumb || s, alt: '' })))) : null
/** The pictures waiting beside a question: shown above the box, each with its own ×. */
export function shotBox({ changed = () => {}, area = null, focus = () => {} } = {}) {
  let list = []; const el = h('div', { class: 'shots', hidden: true })
  const draw = () => { el.hidden = !list.length; el.replaceChildren(...list.map((s, i) => h('div', { class: 'shot-w' }, h('button', { type: 'button', class: 'shot', title: 'See it in full', onclick: () => look(s.src) }, h('img', { src: s.thumb, alt: '' })), h('button', { type: 'button', class: 'shot-x', title: 'Take this picture away', 'aria-label': 'Take this picture away', onclick: () => { list = list.filter(x => x !== s); draw(); changed(list); focus() } }, icon('x', 13))))) }
  const box = {
    el, get list() { return list }, set(l) { list = l || []; draw() }, clear() { box.set([]) },
    async add(from) {
      const got = []; for (const f of from) { if (list.length + got.length >= MAX) { toast(t('Ten pictures at most')); break } try { const s = await shrink(f); if (![...list, ...got].some(x => x.src === s.src)) got.push(s) } /* the same picture twice is one */ catch { toast(t('This picture could not be read')) } }
      if (got.length) { list = [...list, ...got]; draw(); changed(list); el.scrollLeft = 1e5; if (!touch()) focus() } return got.length
    },
  }
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => { const f = [...e.target.files]; e.target.value = ''; box.add(f) } })
  const paste = async () => { let p = []; try { p = await clipboardPictures() } catch (e) { console.warn('clipboard', e.message) } if (!p.length) return toast(t(touch() ? 'No picture on the clipboard. Copy a screenshot first, or choose it from your pictures' : 'No picture on the clipboard. Take one with Win+Shift+S, then paste'), 5000); box.add(p) }
  const menu = e => {
    const at = e.currentTarget, old = document.querySelector('.shot-pop'); document.querySelectorAll('.popover').forEach(p => p.remove()); if (old) return
    const it = (ic, l, k, f) => h('button', { class: 'menu-item', role: 'menuitem', onclick: () => { p._close(); f() } }, icon(ic, 16), h('span', {}, l), k && !touch() ? h('kbd', {}, k) : null)
    const p = h('div', { class: 'popover menu-pop shot-pop', role: 'menu' }, it('clipboard', 'Paste screenshot', 'Ctrl V', paste), it('image', 'Choose pictures', '', () => file.click()), area ? it('crop', 'Select an area of the page', 'S', area) : null)
    const off = ev => { if (!p.contains(ev.target) && !at.contains(ev.target)) p._close() }; layer(p, () => { p.remove(); document.removeEventListener('pointerdown', off, true) }, at); MG().append(p)
    const r = at.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + 'px'; p.style.top = Math.max(8, r.top - p.offsetHeight - 8) + 'px'
    setTimeout(() => document.addEventListener('pointerdown', off, true)); p.querySelector('button').focus({ preventScroll: true })
  }
  box.button = h('button', { type: 'button', class: 'icon-btn shot-add', title: 'Add a picture: paste a screenshot, choose a file or select an area', 'aria-label': 'Add a picture', 'aria-haspopup': 'menu', onclick: menu }, icon('plus', 20), file)
  file.addEventListener('click', e => e.stopPropagation())
  return box
}
/** a message for the AI with its pictures in front */
export const withPictures = (content, srcs) => srcs?.length ? [...srcs.map(dataURL => ({ type: 'image', dataURL })), ...(Array.isArray(content) ? content : [{ type: 'text', text: content }])] : content
