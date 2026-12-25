// 8.14: one rule for Esc and for Android Back — the top temporary layer closes first, and the focus goes back to where it was.
// A layer registers how it closes with layer(el, close); anything else in the list below is simply removed.
const BODY = '.snip-layer.area, .modal-wrap, .palette-wrap, .walk-wrap, .ctx-menu, .sel-bubble, .popover, .eq-pop, .footnote-pop, .title-pop, .tm-sim.tm-full, .notebook.overlay, .floatwin'
const INNER = '.hl-menu, .lasso-sheet, .sel-popup, .range-bar'

/** Remember who opened a layer and how to close it. Returns el. */
export function layer(el, close = null, opener = document.activeElement) {
  el._close = close || (() => el.remove())
  if (opener && opener !== document.body) el._opener = opener
  return el
}
const visible = e => e.isConnected && getComputedStyle(e).display !== 'none'
const z = e => { let v = 0; for (let n = e; n && n !== document.body; n = n.parentElement) { const k = parseInt(getComputedStyle(n).zIndex); if (k) v = k } return v }

/** The layer on top right now, or null. windows: include floating windows (chat, exam, notes). */
export function topLayer({ windows = true } = {}) {
  const all = [...document.querySelectorAll(BODY)].filter(visible).filter(e => windows || !e.matches('.floatwin'))
  if (all.length) return all.map((e, i) => [z(e), i, e]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0][2]
  return [...document.querySelectorAll(INNER)].filter(visible).at(-1) || null
}
export function closeTopLayer(opts) {
  const el = topLayer(opts)
  if (!el) return false
  const back = el._opener
  if (el._close) el._close(); else el.remove()
  if (back?.isConnected && back.offsetParent && !topLayer({ windows: false })?.contains?.(document.activeElement)) back.focus?.({ preventScroll: true })
  return true
}

/** Esc, caught before every other handler, so one press never closes two things. */
export function installEsc(alsoClose = () => false) {
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    const t = e.target
    if (t?.matches?.('input[type=search]') && t.value) return // Esc first empties a search box (its own handler)
    if (topLayer({ windows: false }) ? closeTopLayer({ windows: false }) : alsoClose()) { e.preventDefault(); e.stopImmediatePropagation() }
  }, true)
  // Floating windows come last, after their own fields had the chance to use the key. Never a pinned one, and never a
  // chat (its conversation is not stored): those close with × or Back.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    const win = document.activeElement?.closest?.('.floatwin')
    if (win && !win.matches('.pinned, .chat-win')) { e.preventDefault(); const back = win._opener; win._close?.(); if (back?.isConnected) back.focus?.({ preventScroll: true }) }
  })
}
