// S: drag a rectangle over any part of the screen. What is inside goes to the AI twice: as text (formulas as LaTeX, charts with
// their settings) and, on Windows and on the phone, as a picture of exactly what you see.
import { h, icon } from '../marginalia/ui/dom.js'
import { layer } from '../marginalia/ui/layers.js'
import { inside } from './text.js'
import { shrink } from './shots.js'
let el = null
const touch = () => tmTouch(), frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 40))))
export const selecting = () => !!el
export const cancelArea = () => { el?.remove(); el = null }
/** what lies on top in the middle of the rectangle: a chat window, the AI panel or the page */
function under(R) {
  const e = document.elementFromPoint((R.left + R.right) / 2, (R.top + R.bottom) / 2)
  return e?.closest('.floatwin .cw-thread, .floatwin .fw-body') || e?.closest('.dock .ai-chat, .dock') || e?.closest('#main') || document.querySelector('#main')
}
export function selectArea(done) {
  if (el) return cancelArea()
  getSelection()?.removeAllRanges()
  const size = h('span', { class: 'snip-size' }), box = h('div', { class: 'snip-rect' }, size)
  const hint = h('div', { class: 'snip-hint' }, h('span', {}, touch() ? 'Drag over the area with your finger' : 'Drag over the area to ask about · Esc cancels'), h('button', { type: 'button', title: 'Cancel', 'aria-label': 'Cancel', onpointerdown: e => e.stopPropagation(), onclick: () => cancelArea() }, icon('x', 15)))
  const L = el = h('div', { class: 'snip-layer area on explicit', role: 'dialog', 'aria-label': 'Select an area' }, box, hint); let a = null, z = null
  const rect = e => ({ left: Math.max(0, Math.min(a.x, e.clientX)), top: Math.max(0, Math.min(a.y, e.clientY)), right: Math.min(innerWidth, Math.max(a.x, e.clientX)), bottom: Math.min(innerHeight, Math.max(a.y, e.clientY)) })
  // without this the browser takes the drag for a scroll, and swallows the first tap after it as "stop scrolling"
  L.addEventListener('touchstart', e => { if (!e.target.closest('button')) e.preventDefault() }, { passive: false })
  L.addEventListener('contextmenu', e => { e.preventDefault(); cancelArea() })
  L.addEventListener('wheel', e => { if (a) return; const y = [...document.elementsFromPoint(e.clientX, e.clientY)].find(x => !L.contains(x) && x.scrollHeight > x.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(x).overflowY)); if (y) y.scrollTop += e.deltaY }, { passive: true })
  L.addEventListener('pointerdown', e => { if (e.button || a) return; e.preventDefault(); a = { x: e.clientX, y: e.clientY, id: e.pointerId }; L.setPointerCapture(e.pointerId); L.classList.add('dragging'); z = null; box.style.cssText = `left:${a.x}px;top:${a.y}px;width:0;height:0` })
  L.addEventListener('pointermove', e => { if (!a || e.pointerId !== a.id) return; z = rect(e); const w = z.right - z.left, t = z.bottom - z.top; box.style.cssText = `left:${z.left}px;top:${z.top}px;width:${w}px;height:${t}px`; size.textContent = `${Math.round(w)} × ${Math.round(t)}` })
  L.addEventListener('pointercancel', () => { a = null; L.classList.remove('dragging') })
  L.addEventListener('pointerup', async e => {
    if (!a || e.pointerId !== a.id) return; z = rect(e); a = null
    if (z.right - z.left < 14 || z.bottom - z.top < 10) return L.classList.remove('dragging') // a click is not an area: keep waiting
    const R = z; cancelArea(); const root = under(R), B = root.getBoundingClientRect(), s = { area: true, at: Date.now(), rect: { ...R, width: R.right - R.left, height: R.bottom - R.top } }
    s.text = inside(R, root).slice(0, 20000); s.label = s.text.replace(/\s+/g, ' ').slice(0, 160); s.context = inside({ left: B.left, right: B.right, top: R.top - 420, bottom: R.bottom + 420 }, root).slice(0, 5000)
    const cam = globalThis.marginaliaDesktop?.capture
    if (cam) { await frames(); try { const u = await cam({ x: R.left, y: R.top, width: s.rect.width, height: s.rect.height }); if (u) Object.assign(s, await shrink(u)) } catch (x) { console.warn('capture', x.message) } }
    done(s)
  })
  layer(L, cancelArea); MG().append(L)
}
