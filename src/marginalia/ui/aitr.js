// 8.2: on every AI answer card — "TR" translates THE SAME answer (no new answer), and the length tag
// (Short / Medium / Long) is a little menu that rewrites the card in place.
import { h, icon, toast } from './dom.js'
import { chat } from '../ai/client.js'
import { settings, hasKey, termRule } from '../settings.js'
import { db } from '../../ai/db.js'

const hash = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36) + s.length.toString(36) }
const LABEL = { Turkish: 'TR', English: 'EN', French: 'FR', Italian: 'IT', Spanish: 'ES', German: 'DE' }
const looksTurkish = s => (s.match(/[ğüşıöçĞÜŞİÖÇ]/g) || []).length > s.length / 120

/** Translate a Markdown answer faithfully — same content, same structure, LaTeX and pictures untouched. */
export async function translateAnswer(md, target = 'Turkish', { onDelta, signal } = {}) {
  const pics = []
  // pictures (often huge data: URLs) never go to the AI — placeholders keep their place
  const src = md.replace(/!\[[^\]]*\]\((?:data:[^)]+|[^)\s]+)\)/g, m => { pics.push(m); return `⟦IMG${pics.length}⟧` })
  const restore = t => t.replace(/⟦IMG(\d+)⟧/g, (m, n) => pics[+n - 1] || m)
  const key = `tr2:${target}:${hash(src)}`
  const hit = await db.cacheGet(key).catch(() => null)
  if (hit?.text) return restore(hit.text)
  const prompt = `Translate the answer below into ${target}.
It is the SAME answer: translate it faithfully, sentence by sentence and in order. Do not add, drop, shorten, summarise or re-explain anything.
Keep the Markdown exactly (headings, lists, bold/italic, tables, links, line breaks). Keep every LaTeX formula ($…$, $$…$$, \\(…\\), \\[…\\]) and code block unchanged — translate only words inside \\text{…}. Keep placeholders like ⟦IMG1⟧ exactly where they are. Numbers, tickers and units stay as they are; keep market terms (CDS, spread, bps, yield…) the way ${target} finance writing uses them.${termRule(target)}
Output only the translation.

<answer>
${src}
</answer>`
  const text = await chat([{ role: 'user', content: prompt }], {
    model: settings.fastModel, maxTokens: Math.min(16000, 800 + Math.ceil(src.length / 2)), signal,
    system: `You are a precise financial and technical translator into ${target}.`,
    onDelta: t => onDelta?.(restore(t)),
  })
  const out = text.trim()
  db.cacheSet(key, { text: out, at: Date.now() }).catch(() => {})
  return restore(out)
}

/**
 * The TR toggle. get() → the answer's original Markdown; show(md, translated) paints the card.
 * Click once: translated (streams the first time, instant afterwards). Click again: the original.
 */
export function translateToggle(get, show, { target = () => settings.aiTranslateTo || 'Turkish' } = {}) {
  let on = false, busy = null, orig = ''
  const lbl = h('span', {})
  const btn = h('button', { class: 'tag tr-toggle', type: 'button', onclick: async e => {
    e.stopPropagation()
    if (busy) { busy.abort(); return }
    if (on) { on = false; paint(); show(orig, false); return }
    orig = get() || ''
    if (!orig.trim()) return
    if (!hasKey()) return toast('Add your AI key first')
    let tgt = target()
    if (tgt === 'Turkish' && looksTurkish(orig)) tgt = 'English'
    busy = new AbortController(); paint(tgt)
    try {
      const tr = await translateAnswer(orig, tgt, { signal: busy.signal, onDelta: t => show(t, true, true) })
      on = true; btn.dataset.lang = tgt; show(tr, true)
    } catch (err) {
      show(orig, false)
      if (err.name !== 'AbortError') toast('Translation failed: ' + (err.message || err))
    } finally { busy = null; paint() }
  } }, icon('globe', 12), lbl)
  const paint = tgt => {
    btn.classList.toggle('on', on); btn.classList.toggle('busy', !!busy)
    lbl.textContent = busy ? (LABEL[tgt] || tgt) + '…' : on ? 'Original' : (LABEL[target()] || target())
    btn.title = busy ? 'Translating — click to stop' : on ? 'Show the original answer' : `Translate this same answer to ${target()} (no new answer)`
  }
  paint()
  btn.reset = () => { on = false; paint() }
  return btn
}

/** Length tag that is also a menu: Short / Medium / Long → onPick(L) rewrites this card in place. */
export function lengthChip(len, onPick, { disabled = () => false } = {}) {
  const name = k => k === 'xl' ? 'Extra long' : k[0].toUpperCase() + k.slice(1)
  const chip = h('button', { class: 'tag len len-chip', type: 'button', title: 'Change the length — Short / Medium / Long / Extra long (rewrites this card)', onclick: e => {
    e.stopPropagation()
    document.querySelector('.len-menu')?.remove()
    if (disabled()) return toast('Wait for the answer to finish')
    const r = chip.getBoundingClientRect()
    const menu = h('div', { class: 'len-menu', role: 'menu', onpointerdown: ev => ev.stopPropagation() },
      ...['short', 'medium', 'long', 'xl'].map(k => h('button', { class: 'len-opt' + (k === len ? ' on' : ''), onclick: ev => { ev.stopPropagation(); menu.remove(); if (k !== len) onPick(k) } }, name(k), k === len ? h('span', { class: 'muted small' }, ' ✓') : null)))
    menu.style.left = Math.min(r.left, innerWidth - 130) + 'px'
    menu.style.top = (r.bottom + 4) + 'px'
    MG().append(menu)
    const away = ev => { if (!menu.contains(ev.target)) { menu.remove(); removeEventListener('pointerdown', away, true) } }
    setTimeout(() => addEventListener('pointerdown', away, true))
  } }, name(len), h('span', { class: 'len-caret' }, '▾'))
  return chip
}
