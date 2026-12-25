import { tidyMd } from './mdtidy.js'
import { expToE } from '../ai/texfix.js'
import { t } from '../i18n.js'
// Tiny DOM helpers + markdown/math rendering + toasts
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import katex from 'katex'

// Ignore null/false children in append/replaceChildren (lets us write `cond ? el : null`)
for (const m of ['append', 'replaceChildren', 'prepend']) {
  const orig = Element.prototype[m]
  Element.prototype[m] = function (...nodes) { return orig.apply(this, nodes.flat(Infinity).filter(n => n != null && n !== false)) }
}

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? el.style.setProperty(sk, sv) : (el.style[sk] = sv) }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v)
    else if (k === 'html') el.innerHTML = v
    else if (k === 'value') { el.value = v; if (tag !== 'textarea') el.setAttribute('value', v) }
    else if (k in el && typeof v !== 'string') el[k] = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue
    el.append(c instanceof Node ? c : document.createTextNode(String(c)))
  }
  return el
}

export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]

// Inline SVG icons (stroke-based, 24px grid)
const P = {
  back: 'M15 18l-6-6 6-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  toc: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  type: 'M4 7V4h16v3M9 20h6M12 4v16',
  lasso: 'M7 22a5 5 0 01-2-4M3.3 14A6.8 6.8 0 012 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 01-5-1M5 18a2 2 0 100-4 2 2 0 000 4z',
  sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z',
  note: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6zM14 3v6h6M8 13h8M8 17h5',
  quote: 'M3 21c3 0 7-1 7-8V5H3v7h4c0 4-2 6-4 6v3zM14 21c3 0 7-1 7-8V5h-7v7h4c0 4-2 6-4 6v3z',
  plus: 'M12 5v14M5 12h14',
  link: 'M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  x: 'M18 6L6 18M6 6l12 12',
  chevL: 'M15 18l-6-6 6-6', chevR: 'M9 18l6-6-6-6',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  copy: 'M9 9h11v11H9zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  share: 'M4 12v8h16v-8M16 6l-4-4-4 4M12 2v13',
  download: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  image: 'M3 5h18v14H3zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 19',
  globe: 'M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20',
  book: 'M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.5v15zM20 17v5H6.5A2.5 2.5 0 014 19.5',
  zoomIn: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3M11 8v6M8 11h6',
  zoomOut: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3M8 11h6',
  stop: 'M6 6h12v12H6z',
  highlighter: 'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z',
  sigma: 'M18 7V4H6l6 8-6 8h12v-3',
  upload: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  clipboard: 'M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2M9 2h6v4H9z',
  check: 'M20 6L9 17l-5-5',
  key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 11-7.8 7.8 5.5 5.5 0 017.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
  bookmark: 'M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z',
  headphones: 'M3 18v-6a9 9 0 0118 0v6M21 19a2 2 0 01-2 2h-1v-6h3zM3 19a2 2 0 002 2h1v-6H3z',
  play: 'M6 4l14 8-14 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  skipF: 'M5 4l10 8-10 8zM19 5v14', skipB: 'M19 20L9 12l10-8zM5 19V5',
  maximize: 'M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3',
  command: 'M18 3a3 3 0 00-3 3v12a3 3 0 103-3H6a3 3 0 103 3V6a3 3 0 10-3 3h12a3 3 0 000-6z',
  cards: 'M2 7h15v13H2zM7 4h15v13',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  more: 'M12 13a1 1 0 100-2 1 1 0 000 2zM19 13a1 1 0 100-2 1 1 0 000 2zM5 13a1 1 0 100-2 1 1 0 000 2z',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15',
  clock: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2',
  flame: 'M8.5 14.5A2.5 2.5 0 0011 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.2.4-2.3 1-3.3.3 1.3 1.2 2.3 2.5 2.8z',
  translate: 'M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6',
  help: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  scan: 'M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 12h10',
  chevD: 'M6 9l6 6 6-6',
  chevU: 'M6 15l6-6 6 6',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  users: 'M16 20v-1.5a3.5 3.5 0 00-3.5-3.5h-5A3.5 3.5 0 004 18.5V20M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM20 20v-1.5a3.5 3.5 0 00-2.5-3.35M15.5 4.15a3.5 3.5 0 010 6.7',
  share2: 'M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  history: 'M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.7L3 8M3 3v5h5M12 7v5l4 2',
  bookopen: 'M2 4h6a4 4 0 014 4v13a3 3 0 00-3-3H2zM22 4h-6a4 4 0 00-4 4v13a3 3 0 013-3h7z',
  popout: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5',
  columns: 'M3 4h18v16H3zM14 4v16',
  merge: 'M6 4v5a5 5 0 005 5h7M14 10l4 4-4 4M6 20v-2',
  ocr: 'M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8.5 9h7M12 9v7',
  substack: 'M5 4h14M5 8h14M5 12h14v9l-7-4-7 4z',
  crop: 'M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2',
  range: 'M4 5v14M20 5v14M8 12h8M8 12l2.5-2.5M8 12l2.5 2.5M16 12l-2.5-2.5M16 12l-2.5 2.5',
  target: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 18a6 6 0 100-12 6 6 0 000 12zM12 14a2 2 0 100-4 2 2 0 000 4z',
  feather: 'M20.2 12.2a6 6 0 00-8.5-8.5L5 10.5V19h8.5zM16 8L2 22M17.5 15H9',
  omega: 'M4 20h5v-2.5A7 7 0 1115 17.5V20h5',
  layers: 'M12 2l10 5-10 5L2 7l10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  message: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  calc: 'M5 2h14v20H5zM8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h8',
  monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
  pin: 'M12 17v5M8 3h8l-1 6 3 4v2H6v-2l3-4-1-6z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  folder: 'M3 6a2 2 0 012-2h4l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  mic: 'M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v3M8 22h8',
  volume: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14',
  award: 'M12 15a7 7 0 100-14 7 7 0 000 14zM8.2 13.9L7 23l5-3 5 3-1.2-9.1',
  bulb: 'M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0012 2z',
  tag: 'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8zM7 7h.01',
  layout: 'M3 3h18v18H3zM3 9h18M9 21V9',
  podcast: 'M12 13a2 2 0 100-4 2 2 0 000 4zM12 15v7M5.6 16.4a9 9 0 1112.8 0M8.5 13.5a5 5 0 117 0',
  function: 'M9 21c1.5 0 2-1 2.5-3l3-12C15 4 15.5 3 17 3M7 10h9',
}
export const icon = (name, size = 20) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size)
  svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round'); svg.classList.add('ic')
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[name] || ''); svg.append(p)
  return svg
}

export const iconBtn = (name, title, onclick, cls = '') =>
  h('button', { class: 'icon-btn ' + cls, title, 'aria-label': title, onclick }, icon(name))

let toastTimer
export function toast(msg, ms = 2600, action = null) {
  let t = $('#toast')
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); MG().append(t) }
  t.textContent = msg
  // 8.3: optional action, e.g. toast('Highlight deleted', 6000, { label: 'Undo', run })
  if (action) { t.append(h('button', { class: 'toast-act', onclick: () => { t.classList.remove('show'); action.run() } }, action.label)); ms = Math.max(ms, 5000) }
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.classList.remove('show'), ms)
}

export const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

/** Render Markdown with $inline$ / $$display$$ / \( \) / \[ \] math via KaTeX. */
export function renderMarkdown(src = '') {
  const math = [], drills = []
  const stash = (tex, display) => { math.push({ tex: expToE(tex, display), display }); return `%%MATH${math.length - 1}%%` }
  let s = tidyMd(src)
    // 8.8.5: ```drill (Memorize the formulas) → a "Start the drill" card, not a code block
    .replace(/```drill[^\n]*\n?([\s\S]*?)(```|$)/g, (_, j, end) => { drills.push({ j, done: !!end }); return `\n\n%%DRILL${drills.length - 1}%%\n\n` })
    .replace(/```[\s\S]*?```|`[^`\n]+`/g, m => m.replace(/\$/g, '\u0001')) // protect code
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => stash(t, true))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => stash(t, true))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => stash(t, false))
    .replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, pre, t) => pre + stash(t, false))
    .replace(/\u0001/g, '$')
  let html = DOMPurify.sanitize(marked.parse(s, { breaks: true, gfm: true }))
  // 8.15: "**Step 1 · what we do**" (any language) → a step you can see at a glance
  html = html.replace(/<p>\s*<strong>\s*([\p{L}]{2,14}\s\d{1,2})\s*[·:.–—-]\s*/gu, '<p class="step-h"><strong><span class="step-n">$1</span> ')
  html = html.replace(/%%MATH(\d+)%%/g, (_, i) => {
    const { tex, display } = math[+i]
    try { return katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' }) }
    catch { return escapeHTML(tex) }
  })
  // ```svg blocks (AI-drawn diagrams) → the actual picture, sanitized, with Copy / Save buttons
  html = html.replace(/<pre><code class="language-svg">([\s\S]*?)<\/code>(?:<\/pre>)?/g, (_, code) => diagramHTML(decodeEntities(code)))
  if (drills.length) html = html.replace(/(?:<p>)?%%DRILL(\d+)%%(?:<\/p>)?/g, (_, i) => drillHTML(drills[+i]))
  // 8.8.1: "> 💡 Key idea" / "> ⚠️ Mistake" become coloured callouts
  html = html.replace(/<blockquote>(\s*<p>\s*)(💡|⚠️|⚠)/g, (_, p, e) => `<blockquote class="callout ${e === '💡' ? 'idea' : 'warn'}">${p}${e}`)
  // 8.8.6: emoji-free callouts — "> **Key idea:** …", "> **Mistake:** …", "> **Watch out:** …" (any language)
  html = html.replace(/<blockquote>(\s*<p>\s*<strong>)([^<]{1,40})<\/strong>/g, (_, p, lab) => `<blockquote class="callout ${/mistake|watch|warn|careful|caution|hata|dikkat|uyar|yanlış|tuzak/i.test(lab) ? 'warn' : 'idea'}">${p}${lab}</strong>`)
  return html
}

function drillHTML({ j, done }) {
  if (!done) return `<div class="drill-card wait"><span class="dots"></span> ${t('Preparing the recall drill…')}</div>`
  let n = 0
  try { n = (j.match(/"formula"\s*:/g) || []).length } catch {}
  const data = encodeURIComponent(j)
  return `<div class="drill-card"><div class="dc-ic">${icon("bulb", 22).outerHTML}</div><div class="dc-text"><b>${t('Recall drill')}</b><span>${n} ${t(n === 1 ? 'formula' : 'formulas')} · ${t('learn → write from memory → fill the gaps')}</span></div>`
    + `<button class="btn primary small" data-drill-start="${data}">${t('Start memorizing')}</button><button class="mini-btn" data-drill-cards="${data}">${t('Add to Daily review')}</button></div>`
}
const decodeEntities = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value }
function diagramHTML(src) {
  if (!/<svg[\s>]/i.test(src)) return '<div class="diagram drawing"><span class="dots"></span> Drawing the diagram…</div>'
  if (!/<\/svg>\s*$/i.test(src.trim())) src = src + '</svg>'
  const clean = DOMPurify.sanitize(src, { USE_PROFILES: { svg: true, svgFilters: true }, FORBID_TAGS: ['foreignObject', 'script', 'image'] })
  if (!clean.trim()) return ''
  return `<figure class="diagram"><div class="diagram-svg">${clean}</div><figcaption class="diagram-actions"><button class="mini-btn" data-dg="copy">Copy image</button><button class="mini-btn" data-dg="png">Save PNG</button><button class="mini-btn" data-dg="svg">Save SVG</button></figcaption></figure>`
}

export function renderTeX(tex, display = false) {
  try { return katex.renderToString(tex, { displayMode: display, throwOnError: false }) } catch { return escapeHTML(tex) }
}

export function modal({ title, body, actions = [], onClose, wide }) {
  const close = () => { wrap.remove(); onClose?.() }
  const wrap = h('div', { class: 'modal-wrap', onclick: e => { if (e.target === wrap) close() } },
    h('div', { class: 'modal' + (wide ? ' wide' : '') },
      h('div', { class: 'modal-head' }, h('h3', {}, title), iconBtn('x', 'Close', close)),
      h('div', { class: 'modal-body' }, body),
      actions.length ? h('div', { class: 'modal-actions' }, actions.map(a =>
        h('button', { class: 'btn ' + (a.primary ? 'primary' : ''), onclick: async () => { if ((await a.onclick?.()) !== false) close() } }, a.label))) : null))
  wrap._close = close // Esc and Android Back close it the proper way (layers.js)
  if (document.activeElement && document.activeElement !== document.body) wrap._opener = document.activeElement
  MG().append(wrap)
  return { close, el: wrap }
}

export function prompt(title, { placeholder = '', value = '', ok = 'OK' } = {}) {
  return new Promise(resolve => {
    const input = h('input', { class: 'input', placeholder, value })
    let done = false
    const m = modal({
      title, body: input,
      actions: [{ label: 'Cancel' }, { label: ok, primary: true, onclick: () => { done = true; resolve(input.value.trim()) } }],
      onClose: () => { if (!done) resolve(null) },
    })
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { done = true; resolve(input.value.trim()); m.close() } })
    setTimeout(() => input.focus(), 30)
  })
}

export function confirmBox(title, text, ok = 'Delete') {
  return new Promise(resolve => {
    let done = false
    modal({ title, body: h('p', {}, text), actions: [{ label: 'Cancel' }, { label: ok, primary: true, onclick: () => { done = true; resolve(true) } }], onClose: () => { if (!done) resolve(false) } })
  })
}

export const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms) } }

/** Short · Medium · Long segmented control. value(); onPick(len). */
export function lengthSeg(current, onPick, { small = false, title = 'Answer length' } = {}) {
  const wrap = h('div', { class: 'seg len-seg' + (small ? ' small' : ''), title })
  const draw = cur => wrap.replaceChildren(...[['short', 'Short', 'S'], ['medium', 'Medium', 'M'], ['long', 'Long', 'L'], ['xl', 'Extra long', 'XL']].map(([k, l, s]) =>
    h('button', { class: 'seg-btn' + (k === cur ? ' on' : ''), title: l, onclick: e => { e.stopPropagation(); draw(k); onPick(k) } }, small ? s : l)))
  draw(current)
  wrap.set = draw
  return wrap
}

/** 8.13.0: one way to place a popover next to its trigger. Measures the real size, keeps it inside the visible area
 *  (minus safe edges and an open on-screen keyboard), opens above when there is no room below, and on a very narrow
 *  screen becomes a full-width sheet that scrolls. anchor: an element or a DOMRect. */
export function placePopover(pop, anchor, { align = 'left', gap = 6, edge = 8 } = {}) {
  const vv = globalThis.visualViewport
  const vw = vv?.width || innerWidth, vh = vv?.height || innerHeight, ox = vv?.offsetLeft || 0, oy = vv?.offsetTop || 0
  const r = anchor?.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor
  pop.style.maxWidth = (vw - 2 * edge) + 'px'
  pop.style.maxHeight = ''
  pop.style.overflowY = ''
  let w = pop.offsetWidth, ht = pop.offsetHeight
  const below = vh - (r.bottom - oy) - gap - edge, above = (r.top - oy) - gap - edge
  let top
  if (ht <= below || below >= above) { top = r.bottom + gap; if (ht > below) { pop.style.maxHeight = Math.max(120, below) + 'px'; pop.style.overflowY = 'auto'; ht = pop.offsetHeight } }
  else { if (ht > above) { pop.style.maxHeight = Math.max(120, above) + 'px'; pop.style.overflowY = 'auto'; ht = pop.offsetHeight } top = r.top - gap - ht }
  let left = align === 'right' ? r.right - w : r.left
  left = Math.max(ox + edge, Math.min(ox + vw - w - edge, left))
  pop.style.left = left + 'px'
  pop.style.top = Math.max(oy + edge, Math.min(oy + vh - ht - edge, top)) + 'px'
  return { left, top }
}
