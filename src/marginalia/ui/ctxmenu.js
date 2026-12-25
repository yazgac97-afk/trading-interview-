// Right-click menu for selected text, anywhere in the app (book pages, AI answers, notes, floating windows),
// plus the Android text-selection menu bridge ("Ask AI" / "Explain" added natively in MainActivity).
import { h, icon, toast } from './dom.js'
import { selectionTarget } from './answeredit.js'
import { QUICK, openChatWindow } from './chatwin.js'
import { copyText, readClipboardText } from './clip.js'
import { settings } from '../settings.js'
import { openImageFinder } from './images.js'
import { makeCards } from './cards.js'
import { uiLang } from '../i18n.js'

let provider = () => ({})
let lastSel = { text: '', at: 0, context: '', source: '' }

const isField = t => t && ((t.tagName === 'TEXTAREA') || (t.tagName === 'INPUT' && /^(text|search|url|email|)$/.test(t.type || '')))
const sourceOf = t => {
  if (!t?.closest) return ''
  if (t.closest('.chat-win')) return 'this conversation'
  if (t.closest('.rw-win')) return 'an AI result'
  if (t.closest('.ai-msg, .msg, .snip-card, .ocr-sheet, .pop-result')) return 'an AI answer'
  if (t.closest('.note-editor, .notebook, .note-win, .note-card')) return 'my notes'
  return ''
}

export function closeContextMenu() { document.querySelectorAll('.ctx-menu').forEach(m => m.remove()); for (const d of openDocs) d.querySelectorAll?.('.ctx-menu').forEach(m => m.remove()) }
const openDocs = new Set()

/**
 * Show the menu. info: { x, y, doc, text, field, context, source, extras: [[icon,label,fn]], chat (ChatWindow to continue) }
 */
export function showContextMenu(info) {
  closeContextMenu()
  const doc = info.doc || document, win = doc.defaultView || window
  const text = String(info.text || '').trim()
  const words = text ? text.split(/\s+/).length : 0
  const meta = provider()
  const done = () => { menu.remove(); off() }
  const ask = (action = null) => {
    done()
    provider().beforeOpen?.()
    if (action === 'images') return openImageFinder({ text, context: info.context || '', onNote: provider().onNote })
    if (action === 'cards') return makeCards({ text, context: info.context || '', book: provider().book?.() || null, source: info.source || 'selection' })
    if (info.chat?.alive) return info.chat.askAbout(text, action)
    openChatWindow({ book: provider().book?.() || null, text, context: info.context || '', source: info.source || (meta.title ? `“${meta.title}”` : ''), meta: () => provider().meta?.() || {}, onNote: provider().onNote, action })
  }
  const item = (ic, label, fn, hint = '') => h('button', { class: 'ctx-item', onclick: e => { e.stopPropagation(); fn() } }, icon(ic, 15), h('span', {}, label), hint ? h('kbd', {}, hint) : null)
  const sep = () => h('div', { class: 'ctx-sep' })
  const items = []
  if (text) {
    items.push(h('div', { class: 'ctx-head' }, `“${text.length > 70 ? text.slice(0, 70) + '…' : text}”`))
    items.push(item('message', info.chat?.alive ? 'Ask about this here…' : 'Ask AI…', () => ask(null)))
    items.push(item('message', 'Chat about this', () => { done(); provider().beforeOpen?.(); openChatWindow({ book: provider().book?.() || null, text, context: info.context || '', source: info.source || (meta.title ? `“${meta.title}”` : ''), meta: () => provider().meta?.() || {}, onNote: provider().onNote, gpt: true }) }))
    const grouped = info.extras?.some(x => x[3])
    // 8.3: tasks, not a flat list — Understand · Save · Work with source
    const understandIds = grouped ? ['explain', 'simplify', 'translate', 'define', 'summarize', 'images'] : null
    const quick = QUICK.filter(([id]) => (id !== 'define' || words <= 6) && (id !== 'summarize' || words >= 40) && id !== 'intuition' && (!grouped || understandIds.includes(id)))
    const chipTitle = (id, label) => id === 'translate' ? 'Translate in a window (uses your language pair)' : id === 'tutor' ? 'Start a tutor session on this passage' : label
    if (grouped) items.push(h('div', { class: 'ctx-group no-i18n' }, uiLang() === 'tr' ? 'Okuma' : 'Reading'))
    items.push(h('div', { class: 'ctx-grid' }, quick.map(([id, label, ic]) => h('button', { class: 'ctx-chip', title: chipTitle(id, label), onclick: e => { e.stopPropagation(); ask(id) } }, icon(ic, 14), id === 'tutor' ? 'Tutor session' : label))))
    if (grouped) {
      // 8.14: Reading · Study · Export (the first group's quick buttons are above)
      for (const [g, title] of [['reading', ''], ['study', 'Study'], ['export', 'Export']]) {
        const xs = info.extras.filter(x => x[3] === g)
        if (g === 'study') xs.push(['calc', 'Worked example', () => ask('example'), g], ['feather', 'Memory hook', () => ask('mnemonic'), g], ['cards', 'Make flashcards', () => ask('cards'), g])
        if (!xs.length) continue
        if (title) items.push(h('div', { class: 'ctx-group' }, title))
        xs.forEach(([ic, label, fn]) => items.push(item(ic, label, () => { done(); fn() })))
      }
    } else if (info.extras?.length) { items.push(sep()); info.extras.forEach(([ic, label, fn]) => items.push(item(ic, label, () => { done(); fn() }))) }
    items.push(sep())
  }
  const f = info.field
  if (f && text && !f.readOnly) items.push(item('crop', 'Cut', () => { done(); copyText(text, 'Cut'); f.setRangeText('', f.selectionStart, f.selectionEnd, 'end'); f.dispatchEvent(new Event('input', { bubbles: true })) }))
  if (text && !info.extras?.some(x => x[3])) items.push(item('copy', 'Copy', () => { done(); copyText(text, 'Copied') }))
  if (f && !f.readOnly) items.push(item('note', 'Paste', async () => {
    done()
    const t = await readClipboardText().catch(() => '')
    if (!t) return toast('Clipboard is empty')
    f.focus(); f.setRangeText(t, f.selectionStart, f.selectionEnd, 'end'); f.dispatchEvent(new Event('input', { bubbles: true }))
  }))
  if (f) items.push(item('check', 'Select all', () => { done(); f.focus(); f.select() }))
  // 8.8.9: right-click on an AI answer → delete it (or copy / fold it) without scrolling up to its buttons
  const ans = info.answer
  if (ans) {
    if (items.length && !items.at(-1)?.classList?.contains('ctx-sep')) items.push(sep())
    if (ans.copy) items.push(item('copy', 'Copy this answer', () => { done(); ans.copy() }))
    if (ans.fold) items.push(item('chevU', 'Collapse this answer', () => { done(); ans.fold() }))
    items.push(h('button', { class: 'ctx-item danger', onclick: e => { e.stopPropagation(); done(); ans.remove() } }, icon('trash', 15), h('span', {}, 'Delete this answer'), h('kbd', {}, 'Del')))
  }
  if (!items.length) return false
  const xBtn = h('button', { class: 'ctx-x', title: 'Close', onclick: () => done() }, icon('x', 15))
  const menu = h('div', { class: 'ctx-menu', role: 'menu', onpointerdown: e => e.stopPropagation(), oncontextmenu: e => e.preventDefault() }, xBtn, items)
  menu._close = done; menu._opener = doc.activeElement
  ;(doc === document ? MG() : doc.body).append(menu)
  openDocs.add(doc)
  const W = win.innerWidth, H = win.innerHeight, r = menu.getBoundingClientRect()
  menu.style.left = Math.max(6, Math.min(info.x, W - r.width - 6)) + 'px'
  menu.style.top = Math.max(6, info.y + r.height > H - 6 ? Math.max(6, info.y - r.height) : info.y) + 'px'
  if (info.dockBelow != null) Object.assign(menu.style, { left: '8px', right: '8px', width: 'auto', maxWidth: 'none', top: 'auto', bottom: '8px', maxHeight: Math.max(240, H - info.dockBelow - 20) + 'px', overflowY: 'auto' })
  const away = e => { if (!menu.contains(e.target)) done() }
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done() } }
  const off = () => { doc.removeEventListener('pointerdown', away, true); doc.removeEventListener('keydown', key, true); win.removeEventListener('blur', done); win.removeEventListener('resize', done) }
  setTimeout(() => { doc.addEventListener('pointerdown', away, true); doc.addEventListener('keydown', key, true); win.addEventListener('blur', done); win.addEventListener('resize', done) })
  return true
}

/** Handle a contextmenu event in any document (main window, a popped-out window). */
export function handleContextMenu(e, doc = e.target?.ownerDocument || document) {
  const t = e.target
  if (t?.closest?.('.ctx-menu')) { e.preventDefault(); return }
  if (t?.closest?.('.snip-overlay, .lasso-layer')) return
  let text = '', field = null
  if (isField(t)) { field = t; text = t.value.slice(t.selectionStart ?? 0, t.selectionEnd ?? 0) }
  else text = doc.getSelection?.()?.toString() || ''
  text = text.trim()
  const answer = !field ? t?.closest?.('.msg.ai, .snip-card')?._answer || null : null
  if (!text && !field && !answer) return
  const p = provider()
  const fromBook = !field && p.isBookSelection?.(t)
  const chatEl = t?.closest?.('.chat-win')
  e.preventDefault()
  if (fromBook && p.bookShortMenu) { p.bookShortMenu(text); return }
  showContextMenu({
    x: e.clientX, y: e.clientY, doc, text, field,
    source: fromBook ? '' : sourceOf(t),
    context: fromBook ? p.bookContext?.() || '' : '',
    extras: fromBook ? p.bookExtras?.(text) : null,
    chat: chatEl?.querySelector('.cw')?._chat || null,
    answer,
  })
}

/** provider() → { meta(), onNote(md,title), isBookSelection(target), bookContext(), bookExtras(text) } */
export function installContextMenu(getProvider) {
  provider = () => getProvider() || {}
  document.addEventListener('contextmenu', e => handleContextMenu(e, document))
  watchBubble(document)
  // remember the last real selection (Android's native menu can clear it before our handler runs)
  document.addEventListener('selectionchange', () => {
    const a = document.activeElement
    const t = isField(a) ? a.value.slice(a.selectionStart ?? 0, a.selectionEnd ?? 0) : document.getSelection()?.toString()
    if (t?.trim()) lastSel = { text: t.trim(), at: Date.now(), source: isField(a) ? sourceOf(a) : sourceOf(document.getSelection()?.anchorNode?.parentElement) }
  })
  // Android: MainActivity adds "Ask AI" / "Explain" to the system selection menu and calls this
  window.marginaliaSelectionAction = kind => {
    const p = provider()
    const book = p.bookSelection?.()
    let text = '', source = '', context = ''
    const a = document.activeElement
    const now = isField(a) ? a.value.slice(a.selectionStart ?? 0, a.selectionEnd ?? 0) : document.getSelection()?.toString()
    const flat = x => String(x || '').replace(/\s+/g, '')
    if (now?.trim()) { text = book?.text && flat(book.text) === flat(now) ? book.text : now.trim(); source = sourceOf(isField(a) ? a : document.getSelection()?.anchorNode?.parentElement) }
    else if (book?.text && Date.now() - (book.at || 0) < 15000) { text = book.text; context = book.context || '' }
    else if (lastSel.text && Date.now() - lastSel.at < 15000) { text = lastSel.text; source = lastSel.source }
    if (!text) return toast('Select some text first')
    if (book?.text === text) context = book.context || ''
    p.beforeOpen?.()
    openChatWindow({ text, context, source, meta: () => provider().meta?.() || {}, onNote: p.onNote, action: kind === 'ask' ? null : kind })
  }
}

// ---------------------------------------------------------------- selection bubble on AI answers
// Select (drag over) any text inside an AI answer → a small bubble appears: Ask AI opens a floating chat
// window about that passage (the full answer goes along as context), plus quick Explain / Simplify / Translate.
const ANSWER_SEL = '.ai-chat .msg, .snip-card, .rw-card, .cw-turn, .ocr-sheet, .pop-result, .hl-note-preview'
let bubble = null
function hideBubble() { bubble?.remove(); bubble = null }
function selectionInAnswer(doc) {
  const sel = doc.getSelection?.()
  if (!sel || sel.isCollapsed) return null
  const text = sel.toString().replace(/\s+/g, ' ').trim()
  if (text.length < 2) return null
  const node = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement
  const host = node?.closest?.(ANSWER_SEL)
  if (!host || node.closest('textarea, input, [contenteditable="true"], .ctx-menu, .sel-bubble')) return null
  const r = sel.getRangeAt(0).getBoundingClientRect()
  return { text, host, rect: r, target: selectionTarget(sel) }
}
function showBubble(doc, info) {
  hideBubble()
  const win = doc.defaultView || window
  const chatEl = info.host.closest('.chat-win')?.querySelector('.cw')?._chat
  const context = (info.host.innerText || '').slice(0, 6000)
  const source = sourceOf(info.host) || 'an AI answer'
  const go = action => {
    hideBubble()
    provider().beforeOpen?.()
    if (chatEl?.alive) return chatEl.askAbout(info.text, action)
    openChatWindow({ book: provider().book?.() || null, text: info.text, context, source, meta: () => provider().meta?.() || {}, onNote: provider().onNote, action })
  }
  const b = (label, ic, fn, cls = '') => h('button', { class: 'sb-btn ' + cls, onpointerdown: e => e.preventDefault(), onclick: e => { e.stopPropagation(); fn() } }, icon(ic, 14), h('span', {}, label))
  bubble = h('div', { class: 'sel-bubble', role: 'toolbar' },
    b(chatEl?.alive ? 'Ask here' : 'Ask AI', 'message', () => go(null), 'primary'),
    b('Chat', 'message', () => { hideBubble(); provider().beforeOpen?.(); openChatWindow({ book: provider().book?.() || null, text: info.text, context, source, meta: () => provider().meta?.() || {}, onNote: provider().onNote, gpt: true }) }),
    b('Explain', 'sparkles', () => go('explain')),
    b('Simplify', 'feather', () => go('simplify')),
    b('Translate', 'globe', () => go('translate')),
    b('Images', 'image', () => { hideBubble(); openImageFinder({ text: info.text, context, onNote: provider().onNote }) }),
    b('Cards', 'cards', () => { hideBubble(); makeCards({ text: info.text, context, book: provider().book?.() || null, source }) }),
    b('Copy', 'copy', () => { hideBubble(); copyText(info.text, 'Copied') }),
    b('', 'more', () => { const r = info.rect; hideBubble(); showContextMenu({ x: r.left, y: r.bottom + 6, doc, text: info.text, source, context, chat: chatEl || null }) }, 'icon-only'))
  // 8.11.0: add the AI's reply INSIDE this answer, right under the selected part
  if (info.target) {
    const { api, i } = info.target
    const add = (task, q) => { hideBubble(); doc.getSelection()?.removeAllRanges(); api.add(i, task, info.text, q) }
    const ask = h('input', { class: 'sb-ask', placeholder: 'Ask about this — answer goes inside…', onpointerdown: e => e.stopPropagation(), onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter' && ask.value.trim()) add(null, ask.value.trim()) } })
    bubble.classList.add('two-rows')
    bubble.append(h('div', { class: 'sb-row2' }, h('span', { class: 'sb-lab' }, 'Add inside:'),
      b('Explain', 'sparkles', () => add('explain')), b('Example', 'sigma', () => add('example')), b('Simpler', 'feather', () => add('simpler')),
      b('Deeper', 'layers', () => add('deeper')), b('Check', 'check', () => add('check')), ask))
  }
  ;(doc === document ? MG() : doc.body).append(bubble)
  const W = win.innerWidth, bw = bubble.offsetWidth, bh = bubble.offsetHeight
  let x = info.rect.left + info.rect.width / 2 - bw / 2, y = info.rect.top - bh - 8
  if (y < 6) y = info.rect.bottom + 8
  bubble.style.left = Math.max(6, Math.min(x, W - bw - 6)) + 'px'
  bubble.style.top = Math.max(6, y) + 'px'
}
function watchBubble(doc) {
  let t = 0
  const check = () => { clearTimeout(t); t = setTimeout(() => { const info = selectionInAnswer(doc); info ? showBubble(doc, info) : (bubble && !bubble.matches(':hover') && hideBubble()) }, 220) }
  doc.addEventListener('pointerup', e => { if (!e.target.closest?.('.sel-bubble')) check() })
  doc.addEventListener('keyup', e => { if (e.shiftKey && !e.target.closest?.('.sel-bubble')) check() })
  doc.addEventListener('selectionchange', () => { if (!doc.getSelection()?.toString().trim()) { clearTimeout(t); if (bubble && bubble.ownerDocument === doc && !bubble.contains(doc.activeElement)) hideBubble() } else if (matchMedia('(pointer: coarse)').matches) check() })
  doc.addEventListener('scroll', () => hideBubble(), true)
  doc.addEventListener('pointerdown', e => { if (bubble && !bubble.contains(e.target)) hideBubble() }, true)
}

/** Popped-out windows: route their right-clicks (and the answer selection bubble) through the same menus. */
export function watchDocument(doc) { doc.addEventListener('contextmenu', e => handleContextMenu(e, doc)); watchBubble(doc) }
