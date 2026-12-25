import { expToE } from '../ai/texfix.js'
import { tidyMd } from './mdtidy.js'
// Clipboard export for math: OneNote/Word get native equations (HTML with MathML),
// plain-text targets get Markdown with $LaTeX$, and a .tex conversion is available.
import katex from 'katex'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { toast } from './dom.js'
import { ONENOTE } from '../../ai/edition.js'

export const stashMath = src => {
  const math = []
  const stash = (tex, display) => { math.push({ tex: expToE(tex.trim()), display }); return `%%MATH${math.length - 1}%%` }
  const s = String(src)
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => stash(t, true))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => stash(t, true))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => stash(t, false))
    .replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, pre, t) => pre + stash(t, false))
  return { s, math }
}

/** Markdown+LaTeX → HTML whose equations are pure MathML (what OneNote / Word convert to Office Math). */
export function toOfficeHTML(md) {
  md = tidyMd(String(md || '').replace(/```drill[\s\S]*?(```|$)/g, '')) // 8.8.5: the drill data is for the app only; 8.10.2: spacing
  const { s, math } = stashMath(md)
  let html = DOMPurify.sanitize(marked.parse(s, { gfm: true, breaks: true }))
  html = html.replace(/%%MATH(\d+)%%/g, (_, i) => {
    const { tex, display } = math[+i]
    const m = texToMathML(tex, display)
    return m ? (display ? `<p>${m}</p>` : m) : tex
  })
  // A plain fragment: the clipboard layer adds the HTML-format header itself (a full <html> here confuses Office).
  return officeShape(html)
}

/**
 * 8.8.3: make the HTML paste well into OneNote / Word.
 * - Tables: plain Office table markup (no thead/tbody, header cells as bold cells, borders and padding inline,
 *   no whitespace between cells) — otherwise OneNote can drop the grid and keep only the cell text.
 * - Headings one size smaller than OneNote's own heading styles.
 */
export const HEADING_SIZES = [
  ['large', 'Large', 'OneNote’s own heading sizes'],
  ['medium', 'Medium', 'One step smaller (default)'],
  ['small', 'Small', 'Two steps smaller'],
  ['text', 'Like text', 'Bold, same size as the text'],
]
/**
 * 8.8.6: no red spell-check squiggles after pasting. OneNote/Word check pasted text in the language it is
 * tagged with (English by default), so Turkish text came out underlined everywhere. Every block is tagged with
 * the text's real language (tr-TR / en-US …) and marked "do not check spelling" (mso-no-proof).
 */
export function guessLang(text) {
  const s = String(text || '')
  if (/[ğĞışŞİ]/.test(s) || (/[çÇöÖüÜ]/.test(s) && /\b(ve|bir|bu|için|ile|olan|gibi|daha|değil)\b/i.test(s))) return 'tr-TR'
  if (/[àâæèêëîïôœùûÿ]/i.test(s) && /\b(le|la|les|des|est|une|et)\b/i.test(s)) return 'fr-FR'
  if (/[ñ¿¡]/.test(s) || /\b(el|los|las|una|que|para)\b/i.test(s) && /[áéíóú]/i.test(s)) return 'es-ES'
  if (/\b(il|della|che|gli|sono|una)\b/i.test(s) && /[àèéìòù]/i.test(s)) return 'it-IT'
  return 'en-US'
}
export function markLanguage(root) {
  const lang = guessLang(root.textContent)
  const msoLang = lang.split('-')[0].toUpperCase()
  root.querySelectorAll('p,li,td,th,h1,h2,h3,h4,h5,h6,blockquote,span,b,strong,i,em,ul,ol,table,div').forEach(el => {
    if (el.closest('math')) return
    el.setAttribute('lang', lang)
    el.setAttribute('style', `${el.getAttribute('style') ? el.getAttribute('style').replace(/;?\s*$/, ';') : ''}mso-no-proof:yes;mso-ansi-language:${msoLang}`)
  })
  // loose text at the top level gets a tagged wrapper too
  for (const n of [...root.childNodes]) if (n.nodeType === 3 && n.nodeValue.trim()) { const sp = root.ownerDocument.createElement('span'); sp.setAttribute('lang', lang); sp.setAttribute('style', `mso-no-proof:yes;mso-ansi-language:${msoLang}`); n.replaceWith(sp); sp.append(n) }
  return lang
}

export const HEADING_FONTS = [
  ['', 'OneNote default'], ['Calibri', 'Calibri'], ['Calibri Light', 'Calibri Light'], ['Aptos', 'Aptos'], ['Segoe UI', 'Segoe UI'], ['Segoe UI Semibold', 'Segoe UI Semibold'],
  ['Arial', 'Arial'], ['Cambria', 'Cambria'], ['Georgia', 'Georgia'], ['Times New Roman', 'Times New Roman'], ['Garamond', 'Garamond'],
]

/** 8.10.2: ∑ ∏ ⋃ ⋂ with only a lower limit (inline \\sum_{…}) → under-script, so OneNote shows no empty upper-limit box. */
export function naryLimits(m) {
  if (!/<msub(sup)?>\s*<mo[^>]*>[∑∏⋃⋂⨁⨂∐]<\/mo>/.test(m)) return m
  try {
    const doc = new DOMParser().parseFromString(m, 'application/xml')
    if (doc.querySelector('parsererror')) return m
    for (const el of [...doc.getElementsByTagName('*')]) {
      if (el.localName !== 'msub' && el.localName !== 'msubsup') continue
      const base = el.firstElementChild
      if (!base || base.localName !== 'mo' || !/^[∑∏⋃⋂⨁⨂∐]$/.test(base.textContent.trim())) continue
      const n = doc.createElementNS(el.namespaceURI, el.localName === 'msub' ? 'munder' : 'munderover')
      while (el.firstChild) n.append(el.firstChild)
      el.replaceWith(n)
    }
    return new XMLSerializer().serializeToString(doc.documentElement)
  } catch { return m }
}

export function officeShape(html, headings) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('marginalia.settings.v1') || '{}') } catch { return {} } })()
  headings ||= saved.oneNoteHeadings || 'medium'
  const hFont = saved.oneNoteHeadingFont ? `;font-family:'${saved.oneNoteHeadingFont}'` : ''
  const compact = saved.answerSpacing === 'compact' // 8.11.0: the tight spacing of earlier versions
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const b = doc.body
  const PT = { medium: [14, 12.5, 11.5, 11, 11, 11], small: [12.5, 11.5, 11, 11, 11, 11] }
  if (headings !== 'large') for (const hd of [...b.querySelectorAll('h1,h2,h3,h4,h5,h6')]) {
    const lvl = +hd.tagName[1]
    let n
    if (headings === 'text') { n = doc.createElement('p'); n.innerHTML = `<b>${hd.innerHTML}</b>`; n.setAttribute('style', `font-size:11pt;margin:${compact ? '8pt 0 2pt 0' : '12pt 0 4pt 0'}${hFont}`) }
    else {
      const step = headings === 'small' ? 2 : 1
      n = doc.createElement('h' + Math.min(6, lvl + step))
      n.innerHTML = hd.innerHTML
      n.setAttribute('style', `font-size:${PT[headings][lvl - 1]}pt;font-weight:bold;margin:${compact ? '8pt 0 3pt 0' : '14pt 0 4pt 0'}${hFont}`)
    }
    hd.replaceWith(n)
  }
  if (headings === 'large' && hFont) for (const hd of [...b.querySelectorAll('h1,h2,h3,h4,h5,h6')]) hd.setAttribute('style', `${hd.getAttribute('style') || ''};margin:14pt 0 4pt 0${hFont}`.replace(/^;/, ''))
  // 8.10.2: spacing that survives the paste — an empty line before every heading (except the first block),
  // paragraphs with space after, a quiet divider for ---, and the hidden Answer blocks as a bold label + text
  for (const d of [...b.querySelectorAll('details')]) {
    const sum = d.querySelector('summary'); const lab = (sum?.textContent || 'Answer').trim(); sum?.remove()
    const p = doc.createElement('p'); p.innerHTML = `<b>${lab}:</b>`; p.setAttribute('style', 'margin:6pt 0 2pt 0')
    d.replaceWith(p, ...d.childNodes)
  }
  for (const hr of [...b.querySelectorAll('hr')]) { const p = doc.createElement('p'); p.textContent = '────────────────────────────────'; p.setAttribute('style', 'color:#a6a6a6;margin:10pt 0'); hr.replaceWith(p) }
  for (const p of [...b.querySelectorAll('p')]) if (!p.getAttribute('style') && !p.closest('td,li,blockquote')) p.setAttribute('style', compact ? 'margin:0' : 'margin:0 0 8pt 0')
  // added boxes (Edit answer / Add inside): a little indent so they stand apart
  for (const d of [...b.querySelectorAll('div.addon')]) d.setAttribute('style', 'margin:4pt 0 8pt 18pt;padding-left:8pt;border-left:2pt solid #8eaadb')
  if (!compact) for (const hd of [...b.querySelectorAll('h1,h2,h3,h4,h5,h6,p > b:only-child')].map(x => x.tagName === 'B' ? x.parentElement : x)) {
    if (!/^H\d$/.test(hd.tagName) && !/margin:12pt/.test(hd.getAttribute('style') || '')) continue
    const prev = hd.previousElementSibling
    if (prev && !(prev.tagName === 'P' && !prev.textContent.trim())) { const sp = doc.createElement('p'); sp.innerHTML = '&nbsp;'; sp.setAttribute('style', 'margin:0'); hd.before(sp) }
  }
  const cellStyle = 'border:1pt solid #7f7f7f;padding:4pt 8pt;vertical-align:top'
  for (const t of [...b.querySelectorAll('table')]) {
    const rows = [...t.querySelectorAll('tr')]
    const nt = doc.createElement('table')
    nt.setAttribute('border', '1'); nt.setAttribute('cellspacing', '0'); nt.setAttribute('cellpadding', '5')
    nt.setAttribute('style', 'border-collapse:collapse;border:1pt solid #7f7f7f;margin:2pt 0 10pt 0')
    const tb = doc.createElement('tbody')
    for (const r of rows) {
      const nr = doc.createElement('tr')
      for (const c of r.children) {
        const td = doc.createElement('td')
        const align = c.getAttribute('align') || c.style.textAlign
        const head = c.tagName === 'TH' || r.parentElement?.tagName === 'THEAD'
        const zebra = !head && rows.filter(x => x.parentElement?.tagName !== 'THEAD').indexOf(r) % 2 === 1
        td.setAttribute('style', cellStyle + (align ? `;text-align:${align}` : '') + (head ? ';background-color:#d9e2f3' : zebra ? ';background-color:#f7f7f7' : ''))
        td.innerHTML = head ? `<b>${c.innerHTML.trim()}</b>` : c.innerHTML.trim()
        if (!td.innerHTML) td.innerHTML = '&nbsp;'
        nr.append(td)
      }
      tb.append(nr)
    }
    nt.append(tb)
    t.replaceWith(nt)
  }
  markLanguage(b)
  return b.innerHTML.replace(/>\s+</g, (m, off, str) => /<\/?(table|tbody|tr|td)\b/.test(str.slice(Math.max(0, off - 12), off + m.length + 6)) ? '><' : m)
}

/** Clean Presentation MathML for Office: no <semantics>/<annotation> wrapper, explicit namespace & display. */
export function texToMathML(tex, display = false) {
  try {
    const r = katex.renderToString(tex, { displayMode: display, output: 'mathml', throwOnError: false })
    let m = (r.match(/<math[\s\S]*<\/math>/) || [''])[0]
    if (!m) return ''
    m = m.replace(/<annotation[\s\S]*?<\/annotation>/g, '').replace(/<\/?semantics>/g, '')
    m = m.replace(/^<math[^>]*>/, `<math xmlns="http://www.w3.org/1998/Math/MathML"${display ? ' display="block"' : ''}>`)
    return naryLimits(m)
  } catch { return '' }
}

/** Copy ONE equation in Office's own equation format (pastes into OneNote/Word as a native, editable equation). */
export async function copyEquation(tex, display = true) {
  const mml = texToMathML(tex, display)
  if (window.marginaliaDesktop?.copyMathML && mml) {
    await window.marginaliaDesktop.copyMathML(mml, tex)
    toast('Equation copied — paste into OneNote (Ctrl+V)')
    return
  }
  await copyForOffice(display ? `$$${tex}$$` : `$${tex}$`)
}

export const ONENOTE_MODES = [
  ['mathml', 'Real equations', 'Editable OneNote equations (MathML) — most Office versions'],
  ['latex', 'LaTeX text', 'Plain $…$ text — Office 2606+ turns it into equations when pasted'],
  ['picture', 'As a picture', 'Exactly what you see, as one image — always pastes'],
]

/** Copy for OneNote in the chosen mode (default: settings.oneNoteMode). */
export async function copyForOneNote(md, mode) {
  const { settings } = await import('../settings.js')
  mode ||= settings.oneNoteMode || 'mathml'
  if (mode === 'latex') { const { stripImages } = await import('./figures.js'); return copyText(stripImages(md), 'Copied as LaTeX text — paste into OneNote (figures: use Copy image)') }
  if (mode === 'picture') return copyAsPicture(md)
  return copyForOffice(md)
}

/** The rendered answer (text, equations, tables, diagrams) as one PNG on the clipboard. */
export async function copyAsPicture(md) {
  const { renderMarkdown } = await import('./dom.js')
  const html = renderMarkdown(md)
  try {
    if (window.marginaliaDesktop?.copyHTMLPicture) { await window.marginaliaDesktop.copyHTMLPicture(html); toast('Copied as a picture — paste into OneNote (Ctrl+V)'); return true }
    const png = await renderPicture(html)
    return copyImageData(png, 'Copied as a picture — paste into OneNote')
  } catch (e) { console.warn(e); toast('Could not make a picture — copied as text instead'); return copyText(md, '') }
}

/** Render answer HTML (text, KaTeX, tables, figures) to a PNG data URL inside the page (phone / web). */
export async function renderPicture(html) {
  const { toPng } = await import('html-to-image')
  const box = document.createElement('div')
  box.className = 'md picture-render'
  box.innerHTML = html
  box.querySelectorAll('.diagram-actions').forEach(x => x.remove())
  MG().append(box)
  try {
    await document.fonts?.ready
    return await toPng(box, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: false, style: { position: 'static', left: '0', top: '0', margin: '0' } })
  } finally { box.remove() }
}

/** Phone: send an answer to another app (OneNote, WhatsApp, Mail…) — as text, or as a picture. */
export async function shareAnswer(md, asPicture = false) {
  const { shareText, shareImage } = await import('../../ai/platform.js')
  const { stripImages } = await import('./figures.js')
  if (asPicture) {
    const { renderMarkdown } = await import('./dom.js')
    const png = await renderPicture(renderMarkdown(md))
    if (await shareImage(png, 'marginalia-answer.png')) return
    return copyImageData(png)
  }
  const r = await shareText(stripImages(md))
  if (r === 'copied') toast('Copied — paste it into the other app')
}

/** Copy rich (HTML+MathML) and plain (Markdown+LaTeX) together. */
export async function copyForOffice(md) {
  md = await diagramsToImages(md)
  const html = toOfficeHTML(md)
  const { stripImages } = await import('./figures.js')
  const plain = stripImages(md)
  try {
    if (window.marginaliaDesktop?.copyRich) await window.marginaliaDesktop.copyRich(html, plain)
    else await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })])
    toast('Copied with real equations. If OneNote pastes it wrong: ▾ → “As a picture” or “LaTeX text”', 5000)
  } catch {
    await copyText(md, 'Copied as Markdown + LaTeX')
  }
}

/** ```svg diagrams → embedded PNG images, so they arrive in OneNote / Word as pictures. */
async function diagramsToImages(md) {
  if (!/```svg/.test(md)) return md
  const { svgToPNG } = await import('./diagram.js')
  const parts = md.split(/```svg\n?([\s\S]*?)```/)
  let out = ''
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) { out += parts[i]; continue }
    try {
      const holder = document.createElement('div')
      holder.style.cssText = 'position:fixed;left:-9999px;top:0'
      holder.innerHTML = DOMPurify.sanitize(parts[i], { USE_PROFILES: { svg: true, svgFilters: true } })
      MG().append(holder)
      const svg = holder.querySelector('svg')
      const png = svg ? await svgToPNG(svg) : null
      holder.remove()
      out += png ? `\n\n![Diagram](${png})\n\n` : ''
    } catch { /* skip a broken diagram */ }
  }
  return out
}

/** Plain text → clipboard, the reliable way on every platform. */
async function nativeClipboard() {
  const { isNative } = await import('../../ai/platform.js')
  if (!isNative) return null
  try { return globalThis.TMClipboard || null } catch { return null }
}

export async function copyText(text, msg = 'Copied') {
  try {
    const NC = await nativeClipboard()
    if (NC) await NC.write({ string: String(text) })
    else if (window.marginaliaDesktop?.copyText) await window.marginaliaDesktop.copyText(text)
    else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
    else throw new Error('no clipboard')
    if (msg) toast(msg)
    return true
  } catch {
    // last resort: a hidden textarea + execCommand (works without clipboard permissions)
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px'; MG().append(ta); ta.select()
    const ok = document.execCommand('copy'); ta.remove()
    toast(ok ? msg : 'Could not copy here'); return ok
  }
}
export async function readClipboardText() {
  try { return window.marginaliaDesktop?.readText ? await window.marginaliaDesktop.readText() : await navigator.clipboard.readText() } catch { return '' }
}
/** PNG data URL → clipboard as a picture. */
export async function copyImageData(dataURL, msg = 'Image copied — paste with Ctrl+V') {
  try {
    const NC = await nativeClipboard()
    if (NC) {
      // Android: put the picture on the clipboard and open the share sheet (OneNote, WhatsApp, Gallery…)
      try { await NC.write({ image: dataURL }) } catch {}
      const { shareImage } = await import('../../ai/platform.js')
      if (await shareImage(dataURL, 'marginalia.png')) return true
      toast('Image copied'); return true
    }
    if (window.marginaliaDesktop?.copyImage) await window.marginaliaDesktop.copyImage(dataURL)
    else await navigator.clipboard.write([new ClipboardItem({ 'image/png': await (await fetch(dataURL)).blob() })])
    toast(msg); return true
  } catch { toast('Could not copy the image here — use Save'); return false }
}

export async function copyMarkdown(md) { await copyText(md, 'Copied Markdown + LaTeX') }

/** Minimal Markdown+LaTeX → LaTeX document body. */
export function toLatex(md) {
  const { s, math } = stashMath(md)
  const esc = t => t.replace(/\\/g, '\\textbackslash{}').replace(/([&%#_{}])/g, '\\$1').replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}')
  const inline = t => esc(t)
    .replace(/\*\*(.+?)\*\*/g, '\\textbf{$1}').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1\\emph{$2}')
    .replace(/==(.+?)==/g, '\\hl{$1}')
  const out = []
  let list = null
  const closeList = () => { if (list) { out.push(`\\end{${list}}`); list = null } }
  for (const line of s.split('\n')) {
    let m
    if ((m = /^(#{1,3})\s+(.*)/.exec(line))) { closeList(); out.push(`\\${['section*', 'subsection*', 'subsubsection*'][m[1].length - 1]}{${inline(m[2])}}`) }
    else if ((m = /^\s*[-*+]\s+(?:\[[ xX]\]\s+)?(.*)/.exec(line))) { if (list !== 'itemize') { closeList(); out.push('\\begin{itemize}'); list = 'itemize' } out.push(`  \\item ${inline(m[1])}`) }
    else if ((m = /^\s*\d+[.)]\s+(.*)/.exec(line))) { if (list !== 'enumerate') { closeList(); out.push('\\begin{enumerate}'); list = 'enumerate' } out.push(`  \\item ${inline(m[1])}`) }
    else if (/^>\s?/.test(line)) { closeList(); out.push(`\\begin{quote}${inline(line.replace(/^>\s?/, ''))}\\end{quote}`) }
    else if (/^---+$/.test(line.trim())) { closeList(); out.push('\\medskip\\hrule\\medskip') }
    else { if (line.trim()) closeList(); out.push(inline(line)) }
  }
  closeList()
  return out.join('\n').replace(/%%MATH(\d+)%%/g, (_, i) => {
    const { tex, display } = math[+i]
    return display ? `\n\\[\n${tex}\n\\]\n` : `$${tex}$`
  })
}

export function latexDocument(md, title = '') {
  return `\\documentclass[11pt]{article}\n\\usepackage[utf8]{inputenc}\n\\usepackage{amsmath,amssymb,amsthm,bm,soul}\n\\usepackage[margin=2.5cm]{geometry}\n\\begin{document}\n${title ? `\\section*{${title.replace(/([&%#_{}])/g, '\\$1')}}\n` : ''}${toLatex(md)}\n\\end{document}\n`
}

/** "Copy for OneNote" split button: click = copy in the saved mode, ▾ = choose the mode (remembered). */
export function oneNoteButton(getMd, { primary = false } = {}) {
  const wrap = document.createElement('span')
  wrap.className = 'split-btn' + (primary ? ' primary' : '')
  const main = document.createElement('button')
  main.className = 'btn small'
  main.title = 'Copy for OneNote / Word'
  main.innerHTML = '<span>Copy for OneNote</span>'
  main.onclick = () => copyForOneNote(getMd())
  const arrow = document.createElement('button')
  arrow.className = 'btn small split-arrow'
  arrow.title = 'How to copy: real equations, LaTeX text or a picture'
  arrow.textContent = '▾'
  arrow.onclick = async e => {
    e.stopPropagation()
    const { settings } = await import('../settings.js')
    document.querySelector('.popover')?.remove()
    const pop = document.createElement('div')
    pop.className = 'popover menu-pop onenote-modes'
    pop.innerHTML = '<div class="menu-head">Copy for OneNote as…</div>'
    const { isNative } = await import('../../ai/platform.js')
    if (isNative) {
      for (const [lab, hint, pic] of [['Share as text', 'Send to OneNote, WhatsApp, Mail… (LaTeX text)', false], ['Share as picture', 'Exactly what you see, as an image', true]]) {
        const b = document.createElement('button')
        b.className = 'menu-item rich'
        b.innerHTML = `<span class="radio">↗</span><span class="mi-text"><span class="mi-label">${lab}</span><span class="mi-hint">${hint}</span></span>`
        b.onclick = () => { pop.remove(); shareAnswer(getMd(), pic) }
        pop.append(b)
      }
    }
    for (const [k, label, hint] of ONENOTE_MODES) {
      const b = document.createElement('button')
      b.className = 'menu-item rich' + (settings.oneNoteMode === k ? ' on' : '')
      b.innerHTML = `<span class="radio">${settings.oneNoteMode === k ? '●' : '○'}</span><span class="mi-text"><span class="mi-label">${label}</span><span class="mi-hint">${hint}</span></span>`
      b.onclick = () => { settings.oneNoteMode = k; pop.remove(); copyForOneNote(getMd(), k) }
      pop.append(b)
    }
    // 8.8.3: heading size for pasted copies
    const hh = document.createElement('div'); hh.className = 'menu-head'; hh.textContent = 'Heading size'
    pop.append(hh)
    const seg = document.createElement('div'); seg.className = 'seg on-hsize'
    for (const [k, label, hint] of HEADING_SIZES) {
      const b = document.createElement('button')
      const cur = settings.oneNoteHeadings || 'medium'
      b.className = 'seg-btn' + (cur === k ? ' on' : ''); b.textContent = label; b.title = hint
      b.onclick = () => { settings.oneNoteHeadings = k; seg.querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b)); toast(`Headings: ${label} — used for the next copy`) }
      seg.append(b)
    }
    pop.append(seg)
    // 8.11.0: line spacing (app + copies)
    const sh = document.createElement('div'); sh.className = 'menu-head'; sh.textContent = 'Line spacing'
    const sseg = document.createElement('div'); sseg.className = 'seg on-spacing'
    for (const [k, label, hint] of [['airy', 'Airy', 'More space between parts (default)'], ['compact', 'Compact', 'Tight, single-line spacing like earlier versions']]) {
      const b = document.createElement('button')
      b.className = 'seg-btn' + ((settings.answerSpacing || 'airy') === k ? ' on' : ''); b.textContent = label; b.title = hint
      b.onclick = () => { settings.answerSpacing = k; sseg.querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b)); toast(`Line spacing: ${label} — in the app and the next copy`) }
      sseg.append(b)
    }
    pop.append(sh, sseg)
    // 8.10.2: heading font for pasted copies (remembered)
    const fh = document.createElement('div'); fh.className = 'menu-head'; fh.textContent = 'Heading font'
    const sel = document.createElement('select'); sel.className = 'input on-hfont'; sel.title = 'Font of the headings when pasted into OneNote / Word'
    for (const [k, label] of HEADING_FONTS) {
      const o = document.createElement('option'); o.value = k; o.textContent = label
      if (k) o.style.fontFamily = `'${k}'`
      if ((settings.oneNoteHeadingFont || '') === k) o.selected = true
      sel.append(o)
    }
    sel.style.fontFamily = settings.oneNoteHeadingFont ? `'${settings.oneNoteHeadingFont}'` : ''
    sel.onchange = () => { settings.oneNoteHeadingFont = sel.value; sel.style.fontFamily = sel.value ? `'${sel.value}'` : ''; toast(`Heading font: ${sel.value || 'OneNote default'} — used for the next copy`) }
    const copyNow = document.createElement('button'); copyNow.className = 'btn small primary on-copy-now'; copyNow.textContent = 'Copy now'
    copyNow.onclick = () => { pop.remove(); copyForOneNote(getMd()) }
    const frow = document.createElement('div'); frow.className = 'on-font-row'; frow.append(sel, copyNow)
    pop.append(fh, frow)
    MG().append(pop)
    const r = arrow.getBoundingClientRect()
    pop.style.top = Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8) + 'px'
    pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.right - pop.offsetWidth)) + 'px'
    setTimeout(() => document.addEventListener('pointerdown', function close(ev) { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('pointerdown', close) } }), 0)
  }
  wrap.append(main, arrow)
  if (ONENOTE) { // Marginalia OneNote: send straight to your OneNote section as a new page
    const send = document.createElement('button')
    send.className = 'btn small on-send primary-on'
    send.title = 'Insert into OneNote — a new page or the end of an existing page, formatting kept'
    send.textContent = 'Insert to OneNote'
    send.onclick = async () => {
      send.disabled = true
      try {
        const md = getMd()
        const r = window.marginalia?.reader
        const first = (String(md).replace(/\[\d+\]/g, '').match(/^#+\s*(.+)$/m)?.[1] || String(md).replace(/\[\d+\]/g, '').replace(/[#*_$>`]/g, '').trim().split('\n')[0] || '').slice(0, 80)
        const insertToOneNote = null
        await insertToOneNote({ title: first || (r?.book?.title ? `${r.book.title} — note` : 'From Marginalia'), md, source: r?.book ? { book: r.book.title, where: r.locationLabel?.() } : null })
      } finally { send.disabled = false }
    }
    wrap.append(send)
  }
  return wrap
}
