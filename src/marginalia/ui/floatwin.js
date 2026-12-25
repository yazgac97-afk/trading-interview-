// Floating windows: drag by the title bar, resize from the edges/corner, maximize, pin on top,
// snap to the left / right half or full screen by dragging to an edge, stack windows as tabs by
// dropping one onto another's title bar, arrange them (stack / side by side / cascade), and
// (desktop app) pop out into a real separate window that can stay on top of other apps.
import { h, icon, toast } from './dom.js'
import { isElectron, isNative } from '../../ai/platform.js'

/** Hooks set by the app (avoids import cycles): onDetach(doc) when a window pops out. */
export const fwHooks = { onDetach: null }

let zNext = 46
const Z_MAX = 57, Z_PIN = 59
const open = new Set()

const load = k => { try { return JSON.parse(localStorage.getItem('marginalia.fw.' + k) || 'null') } catch { return null } }
const store = (k, v) => { try { localStorage.setItem('marginalia.fw.' + k, JSON.stringify(v)) } catch {} }
const small = () => innerWidth <= 640

let snapEl = null
function showSnap(zone) {
  if (!zone) { snapEl?.remove(); snapEl = null; return }
  snapEl ??= MG().appendChild(h('div', { class: 'fw-snap' }))
  const r = zoneRect(zone)
  Object.assign(snapEl.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' })
}
const zoneRect = z => z === 'left' ? { x: 8, y: 8, w: innerWidth / 2 - 12, h: innerHeight - 16 } : z === 'right' ? { x: innerWidth / 2 + 4, y: 8, w: innerWidth / 2 - 12, h: innerHeight - 16 } : { x: 8, y: 8, w: innerWidth - 16, h: innerHeight - 16 }

/**
 * floatWin({ title, iconName, body, cls, key, width, height, at:{x,y}, tools, onClose, detachable })
 * Returns { el, body, setTitle(t), focus(), close(), detached(), isOpen(), pinned() }
 */
export function floatWin({ title = '', iconName = 'note', body, cls = '', key = null, width = 760, height = 620, at = null, tools = [], onClose, detachable = false, persistent = false } = {}) {
  const saved = key ? load(key) : null
  const W = Math.min(saved?.w || width, innerWidth - 24), H = Math.min(saved?.h || height, innerHeight - 24)
  const rect = at ? { x: at.x, y: at.y, w: W, h: H }
    : { x: saved?.x ?? Math.max(12, (innerWidth - W) / 2 + open.size * 28), y: saved?.y ?? Math.max(12, (innerHeight - H) / 2.4 + open.size * 28), w: W, h: H }
  if (saved && !at) { rect.x += open.size * 28; rect.y += open.size * 28 }
  let pinned = !!saved?.pinned, maxed = small(), child = null, closed = false
  let curTitle = title
  const titleEl = h('span', { class: 'fw-title' }, title)
  const tabsEl = h('div', { class: 'fw-tabs', hidden: true })
  const pinBtn = h('button', { class: 'fw-btn fw-pin', title: '' }, icon('pin', 15))
  const arrBtn = h('button', { class: 'fw-btn', title: 'Arrange windows: stack, side by side, cascade, tabs' }, icon('layers', 15))
  const maxBtn = h('button', { class: 'fw-btn', title: 'Maximize / restore (double-click the title bar)' }, icon('maximize', 15))
  const popBtn = detachable && !isNative ? h('button', { class: 'fw-btn fw-pop', title: '' }, icon('popout', 15)) : null
  const closeBtn = h('button', { class: 'fw-btn fw-close', title: 'Close' }, icon('x', 16))
  const head = h('div', { class: 'fw-head' }, h('span', { class: 'fw-grip' }, icon(iconName, 15)), titleEl, tabsEl, h('div', { class: 'fw-tools' }, tools), h('div', { class: 'spacer' }), arrBtn, pinBtn, maxBtn, popBtn, closeBtn)
  const bodyEl = h('div', { class: 'fw-body' }, body)
  const handles = ['e', 's', 'se', 'w', 'sw'].map(d => h('div', { class: 'fw-rs fw-rs-' + d, 'data-d': d }))
  const el = h('div', { class: 'floatwin ' + cls, role: 'dialog', 'aria-label': title }, head, bodyEl, ...handles)

  const place = () => {
    if (child) return
    el.classList.toggle('max', maxed)
    if (maxed) return
    rect.w = Math.max(320, Math.min(rect.w, innerWidth - 8)); rect.h = Math.max(220, Math.min(rect.h, innerHeight - 8))
    rect.x = Math.min(Math.max(rect.x, 8 - rect.w + 120), innerWidth - 120); rect.y = Math.min(Math.max(rect.y, 0), innerHeight - 44)
    Object.assign(el.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' })
  }
  const remember = () => key && store(key, { x: rect.x, y: rect.y, w: rect.w, h: rect.h, pinned })
  const focus = () => {
    if (child) { child.focus(); return }
    if (pinned) el.style.zIndex = Z_PIN
    else { if (zNext >= Z_MAX) { zNext = 46; open.forEach(w => { if (!w.pinned()) w.el.style.zIndex = zNext++ }) } el.style.zIndex = zNext++ }
  }
  const paintPin = () => {
    el.classList.toggle('pinned', pinned)
    pinBtn.classList.toggle('on', pinned)
    pinBtn.title = pinned ? 'Pinned — stays on top while you read and write. Click to unpin.' : 'Pin on top — keep it open above the book while you read and write'
    if (child) window.marginaliaDesktop?.setOnTop?.(child.name, pinned)
    focus()
  }
  const syncGroup = () => { if (api.group) for (const m of api.group.members) if (m !== api) m._setRect({ ...rect }, maxed) }

  // drag (with edge snapping and drop-onto-title-bar stacking)
  head.addEventListener('pointerdown', e => {
    focus()
    if (e.button !== 0 || child || e.target.closest('button, input, select, textarea, .fw-tools *, .fw-tab')) return
    if (maxed && !small()) { // dragging a maximized window restores it under the pointer
      maxed = false; rect.x = e.clientX - rect.w / 2; rect.y = e.clientY - 18; place()
    } else if (maxed) return
    e.preventDefault()
    const sx = e.clientX - rect.x, sy = e.clientY - rect.y
    head.setPointerCapture(e.pointerId)
    el.classList.add('dragging')
    let zone = null, target = null
    const move = ev => {
      rect.x = ev.clientX - sx; rect.y = ev.clientY - sy; place()
      target = null
      for (const w of open) if (w !== api && !w.detached() && w.isOpen() && w.el.style.display !== 'none' && !(api.group && api.group === w.group)) {
        const hr = w._head.getBoundingClientRect()
        if (ev.clientX >= hr.left && ev.clientX <= hr.right && ev.clientY >= hr.top && ev.clientY <= hr.bottom) { target = w; break }
      }
      open.forEach(w => w._head?.classList.toggle('stack-target', w === target))
      zone = target ? null : ev.clientX <= 6 ? 'left' : ev.clientX >= innerWidth - 6 ? 'right' : ev.clientY <= 3 ? 'max' : null
      showSnap(zone)
    }
    const up = () => {
      head.removeEventListener('pointermove', move); head.removeEventListener('pointerup', up)
      el.classList.remove('dragging'); showSnap(null)
      open.forEach(w => w._head?.classList.remove('stack-target'))
      if (target) { api.stackOnto(target); return }
      if (zone === 'max') maxed = true
      else if (zone) Object.assign(rect, zoneRect(zone))
      place(); remember(); syncGroup()
    }
    head.addEventListener('pointermove', move); head.addEventListener('pointerup', up)
  })
  head.addEventListener('dblclick', e => { if (!e.target.closest('button, input, select, .fw-tab') && !child) { maxed = !maxed; place(); syncGroup() } })
  // resize
  for (const hd of handles) hd.addEventListener('pointerdown', e => {
    if (maxed || child) return
    e.preventDefault(); e.stopPropagation(); focus()
    const d = hd.dataset.d, s = { x: e.clientX, y: e.clientY, ...rect }
    hd.setPointerCapture(e.pointerId)
    el.classList.add('dragging')
    const move = ev => {
      const dx = ev.clientX - s.x, dy = ev.clientY - s.y
      if (d.includes('e')) rect.w = s.w + dx
      if (d.includes('s')) rect.h = s.h + dy
      if (d.includes('w')) { const w = Math.max(320, s.w - dx); rect.x = s.x + (s.w - w); rect.w = w }
      place()
    }
    const up = () => { hd.removeEventListener('pointermove', move); hd.removeEventListener('pointerup', up); el.classList.remove('dragging'); remember(); syncGroup() }
    hd.addEventListener('pointermove', move); hd.addEventListener('pointerup', up)
  })
  el.addEventListener('pointerdown', () => focus(), true)

  pinBtn.onclick = () => { pinned = !pinned; paintPin(); remember() }
  maxBtn.onclick = () => { if (child) return; maxed = !maxed; place(); syncGroup() }
  closeBtn.onclick = () => api.close()
  arrBtn.onclick = e => arrangeMenu(e.currentTarget)
  if (popBtn) popBtn.onclick = () => child ? dock() : detach()
  const paintPop = () => { if (popBtn) { popBtn.title = child ? 'Bring back into the app window' : 'Open as a separate window' + (isElectron ? ' (can stay on top of other apps when pinned)' : ''); popBtn.replaceChildren(icon(child ? 'back' : 'popout', 15)) } }

  function detach() {
    if (api.group) api.unstack()
    const name = 'mg-' + Math.random().toString(36).slice(2, 8)
    const r = el.getBoundingClientRect()
    const w = window.open('', name, `popup=yes,width=${Math.round(r.width)},height=${Math.round(r.height)},left=${Math.round(screenX + r.left)},top=${Math.round(screenY + r.top)}`)
    if (!w) { toast('The window was blocked — allow pop-ups for Marginalia'); return }
    const d = w.document
    d.open(); d.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body></body></html>'); d.close()
    d.title = `${curTitle} — Marginalia`
    for (const n of document.querySelectorAll('link[rel="stylesheet"], style')) {
      const c = n.cloneNode(true); if (n.href) c.href = n.href; d.head.append(c)
    }
    d.documentElement.className = document.documentElement.className
    d.documentElement.style.cssText = document.documentElement.style.cssText
    for (const a of document.documentElement.attributes) if (a.name.startsWith('data-')) d.documentElement.setAttribute(a.name, a.value)
    d.body.className = document.body.className + ' fw-detached-body'
    d.body.style.cssText = document.body.style.cssText
    child = w
    el.classList.add('detached'); el.classList.remove('max')
    el.removeAttribute('style')
    d.body.append(d.adoptNode(el))
    w.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !pinned) ev.stopPropagation() })
    try { fwHooks.onDetach?.(d) } catch {}
    w.addEventListener('pagehide', () => { if (child === w && !closed) dock(true) })
    paintPop()
    if (pinned) window.marginaliaDesktop?.setOnTop?.(name, true)
  }
  function dock(fromClose = false) {
    const w = child
    child = null
    el.classList.remove('detached')
    MG().append(document.adoptNode(el))
    if (!fromClose) try { w?.close() } catch {}
    place(); focus(); paintPop()
  }

  // ---- tab stacks ----
  const renderTabs = () => {
    const g = api.group
    titleEl.hidden = !!g; tabsEl.hidden = !g
    if (!g) { tabsEl.replaceChildren(); return }
    tabsEl.replaceChildren(...g.members.map(m => h('div', { class: 'fw-tab' + (m === g.active ? ' on' : ''), title: m._title(), onclick: () => api._activate(m) },
      h('span', {}, m._title()), h('button', { class: 'fw-tab-x', title: 'Take this window out of the stack', onclick: e => { e.stopPropagation(); m.unstack() } }, '×'))))
  }

  const api = {
    el, body: bodyEl, group: null,
    _head: head,
    _title: () => curTitle,
    _rect: () => ({ ...rect }),
    _setRect(r, mx = false) { Object.assign(rect, r); maxed = mx; place() },
    _show(v) { el.style.display = v ? '' : 'none' },
    _renderTabs: renderTabs,
    _activate(m) {
      const g = api.group; if (!g) return
      const r = g.active?._rect() || rect
      g.active = m
      for (const x of g.members) { x._setRect(r, false); x._show(x === m); x._renderTabs() }
      m.focus()
    },
    stackOnto(target) {
      if (api.group) api.unstack()
      const g = target.group || (target.group = { members: [target], active: target })
      g.members.push(api); api.group = g
      target._activate(api)
    },
    unstack() {
      const g = api.group; if (!g) return
      g.members = g.members.filter(m => m !== api); api.group = null
      const r = g.active === api ? (g.members[0]?._rect() || rect) : (g.active?._rect() || rect)
      if (g.members.length === 1) { const last = g.members[0]; last.group = null; last._show(true); last._renderTabs() }
      else if (g.members.length && g.active === api) g.members[0]._activate(g.members[0])
      else g.members.forEach(m => m._renderTabs())
      rect.x = r.x + 36; rect.y = r.y + 36; rect.w = r.w; rect.h = r.h
      api._show(true); renderTabs(); place(); focus()
    },
    setTitle(t) { curTitle = t; titleEl.textContent = t; if (child) child.document.title = `${t} — Marginalia`; api.group?.members.forEach(m => m._renderTabs()) },
    focus, pinned: () => pinned, detached: () => !!child, isOpen: () => !closed, persistent: () => persistent,
    setPinned: v => { pinned = !!v; paintPin(); remember() }, key, rect: () => ({ ...rect }),
    moveTo: r => { Object.assign(rect, r); maxed = false; place(); remember() },
    close() {
      if (closed) return
      if (api.group) api.unstack()
      closed = true
      open.delete(api)
      const w = child; child = null
      el.remove()
      try { w?.close() } catch {}
      onClose?.()
    },
  }
  open.add(api)
  el._close = () => api.close(); el._opener = document.activeElement
  MG().append(el)
  place(); paintPin(); paintPop()
  addEventListener('resize', () => { if (!closed) { maxed ||= small(); place() } })
  return api
}

// ---------------------------------------------------------------- arrange all windows
const visible = () => [...open].filter(w => w.isOpen() && !w.detached() && w.el.style.display !== 'none')
export function arrange(mode) {
  if (mode === 'unstack') { [...open].forEach(w => w.group && w.unstack()); return }
  if (mode === 'tabs') {
    const ws = [...open].filter(w => w.isOpen() && !w.detached())
    ws.forEach(w => w.group && w.unstack())
    if (ws.length < 2) return toast('Open at least two windows')
    ws.slice(1).forEach(w => w.stackOnto(ws[0]))
    return
  }
  const ws = visible()
  if (!ws.length) return
  const n = ws.length, M = 8
  ws.forEach((w, i) => {
    let r
    if (mode === 'stack') { const W = Math.min(620, Math.max(360, innerWidth * 0.4)), H = (innerHeight - M * (n + 1)) / n; r = { x: innerWidth - W - M, y: M + i * (H + M), w: W, h: H } }
    else if (mode === 'side') { const W = (innerWidth - M * (n + 1)) / n; r = { x: M + i * (W + M), y: M, w: W, h: innerHeight - 2 * M } }
    else { const W = Math.min(720, innerWidth * 0.6), H = Math.min(620, innerHeight * 0.7); r = { x: 40 + i * 34, y: 30 + i * 34, w: W, h: H } }
    w._setRect(r, false); w.group?.members.forEach(m => m !== w && m._setRect(r, false)); w.focus()
  })
}
function arrangeMenu(anchor) {
  document.querySelector('.fw-arrange')?.remove()
  const item = (ic, label, mode) => h('button', { class: 'ctx-item', onclick: () => { menu.remove(); arrange(mode) } }, icon(ic, 15), h('span', {}, label))
  const menu = h('div', { class: 'ctx-menu fw-arrange' },
    h('div', { class: 'ctx-head' }, 'Arrange windows'),
    item('menu', 'Stack (one above another, right side)', 'stack'),
    item('columns', 'Side by side', 'side'),
    item('layers', 'Cascade', 'cascade'),
    item('copy', 'All as tabs in one window', 'tabs'),
    item('popout', 'Separate all tabs', 'unstack'),
    h('div', { class: 'muted small fw-arrange-tip' }, 'Tip: drag a title bar onto another window’s title bar to stack them as tabs; drag to the left / right edge to snap half-screen, to the top edge for full screen.'))
  MG().append(menu)
  const r = anchor.getBoundingClientRect()
  menu.style.left = Math.max(6, Math.min(r.left - 200, innerWidth - menu.offsetWidth - 6)) + 'px'
  menu.style.top = Math.min(r.bottom + 6, innerHeight - menu.offsetHeight - 6) + 'px'
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('pointerdown', off, true) } }, true))
}

/** Leaving the book: close floating windows that are not pinned or popped out. */
export function closeUnpinned() { [...open].forEach(w => { if (!w.pinned() && !w.detached() && !w.persistent?.()) w.close() }) }
/** Every open floating window (for workspaces). */
export const openWindows = () => [...open]

/** Escape closes the top-most unpinned floating window (returns true if it did). */
export function closeTopFloat() {
  const list = [...open].filter(w => !w.pinned() && !w.detached()).sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))
  if (!list.length) return false
  list[0].close(); return true
}
