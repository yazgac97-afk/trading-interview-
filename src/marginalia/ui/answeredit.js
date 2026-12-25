// 8.11.0: work INSIDE an AI answer.
//   1. Select text in an answer → "Add inside" row on the selection bubble: Explain · Example · Simpler · Deeper · Check · Ask…
//      The AI's addition goes right under that paragraph, as a box inside the same answer.
//   2. Hover a part of the answer → "+" → add an example / a check question / an explanation / ask, right there.
//   3. "Edit answer" → each part gets Edit text · Rewrite with AI · Delete. Every change has Undo.
// The answer stays plain Markdown + LaTeX, so Copy for OneNote, Save note, cards etc. use the edited version.
import { marked } from 'marked'
import { h, icon, toast } from './dom.js'
import { renderCited as renderMarkdown } from './cites.js'
import { chat } from '../ai/client.js'
import { settings } from '../settings.js'
import { fixMath } from '../ai/texfix.js'
import { tidyMd } from './mdtidy.js'

// ---------------------------------------------------------------- blocks
/** Split an answer into its top-level parts (paragraph, heading, formula, table, list, details box, added box…). */
export function mdBlocks(md) {
  const keep = []
  const put = t => { keep.push(t); return `%%K${keep.length - 1}%%` }
  const s = String(md ?? '')
    .replace(/```[\s\S]*?(?:```|$)/g, m => '\n\n' + put(m) + '\n\n')
    .replace(/\$\$[\s\S]+?\$\$/g, m => put(m))
    .replace(/\\\[[\s\S]+?\\\]/g, m => put(m))
  const back = t => t.replace(/%%K(\d+)%%/g, (_, i) => keep[+i])
  let tokens
  try { tokens = marked.lexer(s, { gfm: true, breaks: true }) } catch { return [String(md ?? '')] }
  const out = []
  let group = null, closer = null
  for (const t of tokens) {
    if (t.type === 'space') { if (group) group.push(t.raw); continue }
    const raw = t.raw
    if (group) {
      group.push(raw)
      if (closer.test(raw)) { out.push(back(group.join('')).trim()); group = null }
      continue
    }
    if (t.type === 'html' && /^\s*<details/i.test(raw) && !/<\/details>/i.test(raw)) { group = [raw]; closer = /<\/details>/i; continue }
    if (t.type === 'html' && /^\s*<div class="addon"/i.test(raw) && !/<\/div>\s*$/i.test(raw.trim())) { group = [raw]; closer = /<\/div>/i; continue }
    out.push(back(raw).trim())
  }
  if (group) out.push(back(group.join('')).trim())
  return out.filter(Boolean)
}
const join = bs => bs.join('\n\n') + '\n'
const plain = md => String(md).replace(/<[^>]+>/g, ' ').replace(/[#*_>`|]/g, ' ').replace(/\s+/g, ' ').trim()

/** An added box, as Markdown (renders as a soft box; pastes as a bold label + text). */
export const addonMd = (label, body) => `<div class="addon">\n\n**${label}**\n\n${String(body).trim()}\n\n</div>`

// ---------------------------------------------------------------- AI
const TASK = {
  explain: ['Explained', 'Explain the selected part more clearly: what it means, why it is true, and how it fits the rest of the answer. Plain words first, then the symbols.'],
  example: ['Numerical example', 'Give ONE short numerical example of the selected part. Use the numbers already in the answer or the source if there are any, otherwise small round numbers. Show the inputs, each step on its own line in LaTeX ($$\\begin{aligned}…\\end{aligned}$$), the result with units, and one line on what the result means.'],
  simpler: ['Simpler', 'Explain the selected part again much more simply, as to a smart beginner, with an everyday picture or comparison.'],
  deeper: ['Deeper', 'Go one level deeper on the selected part: the reasoning behind it, the assumptions, edge cases, where it breaks, and how it connects to the other ideas in the answer.'],
  check: ['Check question', 'Write ONE check question on the selected part (a small calculation when possible), then its full worked answer inside <details><summary>Answer</summary>\n\n…\n\n</details> — the result, each step, and why.'],
}
const RULES = 'Rules: write ONLY the addition — no heading, no preamble, no repetition of what the answer already says, no bullet lists, no emoji. Same language as the answer. Markdown + LaTeX ($…$ inline, $$…$$ on their own lines). Short paragraphs with a blank line between them. Write exp(…) as e^{…}. Fractions as \\frac{…}{…}, never a/b.'

async function aiAdd({ answer, selected, task, question, system, signal, onDelta, max = 180 }) {
  const what = question ? `Answer this question about the selected part: ${question}` : TASK[task][1]
  const prompt = `You are adding a short note INSIDE an existing answer the reader is studying.\n\n<answer>\n${answer.slice(0, 14000)}\n</answer>\n\n<selected>\n${selected.slice(0, 3000)}\n</selected>\n\nTask: ${what}\n\n${RULES} At most about ${max} words.`
  return chat([{ role: 'user', content: prompt }], { system, model: settings.model, maxTokens: 2500, signal, onDelta })
}
async function aiRewrite({ answer, part, how, system, signal, onDelta }) {
  const prompt = `Rewrite ONE part of an answer the reader is studying.\n\n<answer>\n${answer.slice(0, 14000)}\n</answer>\n\n<part>\n${part}\n</part>\n\nHow to rewrite it: ${how || 'clearer, plainer and better spaced, keeping every fact, number and formula'}.\n\nReturn ONLY the new version of that part, in the same language and the same kind of block (a heading stays a heading, a table stays a table). Markdown + LaTeX. No preamble. Write exp(…) as e^{…}.`
  return chat([{ role: 'user', content: prompt }], { system, model: settings.model, maxTokens: 3000, signal, onDelta })
}

// ---------------------------------------------------------------- the editable answer
/**
 * body: the answer's .md element. get(): its Markdown. set(md): store it (and persist).
 * system(): the system prompt for additions. onRender(): called after every repaint. Returns an API; body._edit points to it.
 */
export function makeEditable(body, { get, set, system = () => '', onRender = null }) {
  const api = body._edit || {}
  Object.assign(api, { body, get, set, system, onRender, busy: false, editing: api.editing || false })
  api.blocks = () => mdBlocks(tidyMd(get()))
  api.save = (md, undoMsg) => {
    const prev = get()
    set(fixMath(md))
    api.render()
    if (undoMsg) toast(undoMsg, 6000, { label: 'Undo', run: () => { set(prev); api.render() } })
  }
  api.render = () => paint(api)
  api.insertAfter = (i, md, msg = 'Added to the answer') => { const bs = api.blocks(); bs.splice(i + 1, 0, md); api.save(join(bs), msg) }
  api.replace = (i, md, msg = 'Part changed') => { const bs = api.blocks(); bs[i] = md; api.save(join(bs), msg) }
  api.remove = (i, msg = 'Part removed') => { const bs = api.blocks(); bs.splice(i, 1); api.save(join(bs), msg) }
  api.add = (i, task, selected, question) => addStream(api, i, task, selected, question)
  api.toggleEdit = on => { api.editing = on ?? !api.editing; api.render(); return api.editing }
  body._edit = api
  body.dataset.editable = '1'
  api.render()
  return api
}

function paint(api) {
  const { body } = api
  const blocks = api.blocks()
  body.classList.toggle('editing', api.editing)
  body.replaceChildren(...blocks.map((md, i) => {
    const addon = /^<div class="addon"/.test(md)
    const el = h('div', { class: 'mdb' + (addon ? ' is-addon' : ''), 'data-b': i })
    el.innerHTML = renderMarkdown(md)
    const tools = h('div', { class: 'mdb-tools', contenteditable: 'false' },
      h('button', { class: 'mdb-btn mdb-plus', title: 'Add here: a numerical example, a check question, an explanation, or ask a question', onclick: e => { e.stopPropagation(); plusMenu(api, i, e.currentTarget) } }, icon('plus', 14)),
      addon && !api.editing ? h('button', { class: 'mdb-btn', title: 'Remove this added box', onclick: e => { e.stopPropagation(); api.remove(i, 'Added box removed') } }, icon('x', 14)) : null,
      api.editing ? h('button', { class: 'mdb-btn', title: 'Edit the text of this part (Markdown + LaTeX)', onclick: e => { e.stopPropagation(); editText(api, i, el) } }, icon('edit', 14)) : null,
      api.editing ? h('button', { class: 'mdb-btn', title: 'Rewrite this part with AI', onclick: e => { e.stopPropagation(); rewriteMenu(api, i, e.currentTarget) } }, icon('sparkles', 14)) : null,
      api.editing ? h('button', { class: 'mdb-btn danger', title: 'Delete this part', onclick: e => { e.stopPropagation(); api.remove(i) } }, icon('trash', 14)) : null)
    el.append(tools)
    return el
  }))
  fitMath(body)
  if (!api.ro && globalThis.ResizeObserver) { let w = 0; api.ro = new ResizeObserver(() => { if (Math.abs(body.clientWidth - w) > 1) { w = body.clientWidth; fitMath(body) } }); api.ro.observe(body) }
  try { api.onRender?.() } catch {}
}
/** 8.14: an inline formula that is wider than the text gets its own scrolling line; everything else stays in the sentence. */
export function fitMath(body) {
  if (!body.clientWidth) return
  for (const k of body.querySelectorAll('.katex')) {
    if (k.closest('.katex-display')) continue
    k.classList.remove('math-wide')
    const room = k.closest('.mdb')?.clientWidth || body.clientWidth
    // KaTeX breaks a line only between its .base parts: the formula is too wide when one part alone does not fit
    if ([...k.querySelectorAll('.katex-html > .base')].some(b => b.getBoundingClientRect().width > room - 4)) k.classList.add('math-wide')
  }
}

// ---------------------------------------------------------------- menus
function popAt(anchor, pop) {
  document.querySelector('.popover')?.remove()
  MG().append(pop)
  const r = anchor.getBoundingClientRect()
  pop.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8)) + 'px'
  pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.right - pop.offsetWidth)) + 'px'
  setTimeout(() => document.addEventListener('pointerdown', function close(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close) } }), 0)
  return pop
}
const ITEMS = [
  ['example', 'sigma', 'Numerical example', 'A short worked example right here'],
  ['check', 'check', 'Check question', 'One question with a worked answer'],
  ['explain', 'sparkles', 'Explain this part', 'Clearer: what it means and why'],
  ['simpler', 'feather', 'Simpler', 'Again, much more simply'],
  ['deeper', 'layers', 'Deeper', 'The reasoning, assumptions, edge cases'],
]
function plusMenu(api, i, anchor) {
  const part = plain(api.blocks()[i] || '')
  const pop = h('div', { class: 'popover menu-pop rich mdb-pop', role: 'menu' },
    h('div', { class: 'menu-head' }, 'Add here'),
    ITEMS.map(([k, ic, l, hint]) => h('button', { class: 'menu-item rich', onclick: () => { pop.remove(); api.add(i, k, part) } }, icon(ic, 16), h('span', { class: 'mi-text' }, h('span', { class: 'mi-label' }, l), h('span', { class: 'mi-hint' }, hint)))),
    askRow(q => { pop.remove(); api.add(i, null, part, q) }))
  popAt(anchor, pop)
  pop.querySelector('input')?.focus({ preventScroll: true })
}
function askRow(go) {
  const inp = h('input', { class: 'input', placeholder: 'Ask a question about this part…', onkeydown: e => { if (e.key === 'Enter' && inp.value.trim()) go(inp.value.trim()) } })
  return h('div', { class: 'mdb-ask' }, inp, h('button', { class: 'btn small primary', onclick: () => inp.value.trim() && go(inp.value.trim()) }, 'Ask'))
}
function rewriteMenu(api, i, anchor) {
  const go = how => { pop.remove(); rewriteStream(api, i, how) }
  const opts = [['Clearer and better spaced', ''], ['Simpler', 'much simpler, for a smart beginner'], ['Shorter', 'shorter, keeping every fact, number and formula'], ['More detailed', 'more detailed, with the reasoning and a small numerical example']]
  const inp = h('input', { class: 'input', placeholder: 'Or say how…', onkeydown: e => { if (e.key === 'Enter' && inp.value.trim()) go(inp.value.trim()) } })
  const pop = h('div', { class: 'popover menu-pop rich mdb-pop', role: 'menu' },
    h('div', { class: 'menu-head' }, 'Rewrite this part'),
    opts.map(([l, how]) => h('button', { class: 'menu-item', onclick: () => go(how) }, l)),
    h('div', { class: 'mdb-ask' }, inp, h('button', { class: 'btn small primary', onclick: () => inp.value.trim() && go(inp.value.trim()) }, 'Go')))
  popAt(anchor, pop)
}
function editText(api, i, el) {
  const md = api.blocks()[i] || ''
  const ta = h('textarea', { class: 'input mdb-ta', rows: Math.min(18, Math.max(3, md.split('\n').length + 1)) })
  ta.value = md
  const box = h('div', { class: 'mdb-editor' }, ta,
    h('div', { class: 'row' },
      h('span', { class: 'small muted' }, 'Markdown + LaTeX ($…$, $$…$$)'), h('div', { class: 'spacer' }),
      h('button', { class: 'btn small', onclick: () => api.render() }, 'Cancel'),
      h('button', { class: 'btn small primary', onclick: () => ta.value.trim() ? api.replace(i, ta.value.trim(), 'Part edited') : api.remove(i) }, 'Save')))
  el.replaceChildren(box)
  ta.focus()
}

// ---------------------------------------------------------------- streaming into place
function busyGuard(api) {
  if (api.busy) { toast('Wait for the current addition to finish'); return true }
  return false
}
async function addStream(api, i, task, selected, question) {
  if (busyGuard(api)) return
  const label = question ? `Q: ${question.length > 80 ? question.slice(0, 80) + '…' : question}` : TASK[task][0]
  const after = api.body.querySelector(`.mdb[data-b="${i}"]`)
  const box = h('div', { class: 'mdb is-addon pending' }, h('div', { class: 'addon' }, h('p', {}, h('strong', {}, label)), h('div', { class: 'md-live' }, h('span', { class: 'muted small' }, 'Thinking…'))))
  after ? after.after(box) : api.body.append(box)
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  api.busy = true
  const ctrl = new AbortController()
  const live = box.querySelector('.md-live')
  try {
    const text = await aiAdd({ answer: api.get(), selected, task, question, system: api.system(), signal: ctrl.signal, max: task === 'deeper' ? 300 : 180,
      onDelta: t => { live.innerHTML = renderMarkdown(t) } })
    api.busy = false
    if (!String(text).trim()) { box.remove(); return toast('The AI returned nothing') }
    api.insertAfter(i, addonMd(label, text), 'Added inside the answer')
  } catch (e) {
    api.busy = false
    box.remove()
    toast(`Could not add: ${e.message || e}`)
  }
}
async function rewriteStream(api, i, how) {
  if (busyGuard(api)) return
  const el = api.body.querySelector(`.mdb[data-b="${i}"]`)
  const part = api.blocks()[i]
  if (!el || !part) return
  el.classList.add('pending')
  api.busy = true
  try {
    const text = await aiRewrite({ answer: api.get(), part, how, system: api.system(),
      onDelta: t => { el.innerHTML = renderMarkdown(t) } })
    api.busy = false
    if (!String(text).trim()) { api.render(); return toast('The AI returned nothing') }
    api.replace(i, String(text).trim(), 'Part rewritten')
  } catch (e) {
    api.busy = false
    api.render()
    toast(`Could not rewrite: ${e.message || e}`)
  }
}

/** For the selection bubble: the editable answer + part index the current selection sits in, or null. */
export function selectionTarget(sel) {
  const node = sel?.anchorNode?.nodeType === 1 ? sel.anchorNode : sel?.anchorNode?.parentElement
  const body = node?.closest?.('.md[data-editable]')
  const part = node?.closest?.('.mdb')
  if (!body?._edit || !part || (body.classList.contains('editing') && part.querySelector('textarea'))) return null
  return { api: body._edit, i: +part.dataset.b }
}
