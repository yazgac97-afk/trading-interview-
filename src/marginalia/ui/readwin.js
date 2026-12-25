// Reading window: a large floating window for AI results (AI panel answers + Topic results).
// Read them big, tick which ones to use, Combine all into one document, summarize the combination,
// turn it into a Mnemonic story or a Chain story, and ask questions about the results.
import { h, icon, iconBtn, toast, renderMarkdown, lengthSeg } from './dom.js'
import { floatWin } from './floatwin.js'
import { chat } from '../ai/client.js'
import { systemPrompt, lengthRule, MNEMONIC_TASK, CHAIN_TASK } from '../ai/prompts.js'
import { settings, hasKey } from '../settings.js'
import { oneNoteButton, copyText, latexDocument } from './clip.js'
import { stripImages } from './figures.js'
import { saveTextFile } from '../../ai/platform.js'

const forAI = md => String(md || '').replace(/!\[[^\]]*\]\(data:[^)]+\)/g, '[figure]')
const demote = md => String(md || '').replace(/^(#{1,4})\s/gm, '##$1 ')

const ACTIONS = {
  summary: { label: 'Summary of the combination', icon: 'sparkles', task: () => `These are my study notes: several AI answers about the same material, combined into one document.
Write ONE coherent summary of the combined notes:
- Start with a 2–3 sentence overview.
- Then merge everything into a single structure with headings: combine overlapping points, remove repetition, keep every distinct idea, number, definition and formula (formulas in LaTeX).
- End with **Key formulas** (only if there are formulas) and **In one sentence:** …` },
  mnemonic: { label: 'Mnemonic story', icon: 'feather', task: () => MNEMONIC_TASK('the key points of these study notes') },
  chain: { label: 'Chain story', icon: 'link', task: () => CHAIN_TASK('the key points of these study notes') },
}

export class ReadingWindow {
  /** opts: { sources() → [{id,title,md,origin,icon}], meta() → book, onNote(md, title) } */
  constructor(opts) {
    this.opts = opts
    this.own = []                 // results made in this window: { id, title, md, kind, el, body, done, q, len }
    this.unticked = new Set()
    this.font = +(localStorage.getItem('marginalia.rwFont') || 17)
    this.listEl = h('div', { class: 'rw-list' })
    this.streamEl = h('div', { class: 'rw-stream md-big' })
    this.streamEl.style.fontSize = this.font + 'px'
    this.input = h('textarea', { class: 'ai-input', rows: 1, placeholder: 'Ask about these results…  (uses the ticked results)' })
    this.input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.ask() } })
    this.input.addEventListener('input', () => { this.input.style.height = 'auto'; this.input.style.height = Math.min(150, this.input.scrollHeight) + 'px' })
    this.side = h('aside', { class: 'rw-side' },
      h('div', { class: 'rw-side-head' }, h('b', {}, 'Results'), h('div', { class: 'spacer' }),
        h('button', { class: 'link small', title: 'Tick all', onclick: () => { this.unticked.clear(); this.renderList() } }, 'All'),
        h('button', { class: 'link small', title: 'Untick all', onclick: () => { this.all().forEach(r => this.unticked.add(r.id)); this.renderList() } }, 'None'),
        iconBtn('refresh', 'Refresh the list (new answers appear here)', () => this.renderList())),
      this.listEl,
      h('p', { class: 'muted small rw-side-hint' }, 'Ticked results are used by Combine, Summary, the stories and your questions. Results made in this window start unticked. Click a title to read it.'))
    this.side.addEventListener('pointerenter', () => this.renderList())
    const fontBtn = d => h('button', { class: 'fw-btn', title: d > 0 ? 'Larger text' : 'Smaller text', onclick: () => this.#zoom(d) }, h('span', { class: 'fw-a' + (d > 0 ? ' big' : '') }, 'A'))
    const toolbar = h('div', { class: 'rw-toolbar' },
      h('button', { class: 'btn small primary', title: 'Merge every ticked result into one document', onclick: () => this.combine() }, icon('merge', 15), ' Combine all'),
      h('button', { class: 'btn small', title: 'AI: one summary of the combined document', onclick: () => this.runAI('summary') }, icon('sparkles', 15), ' Summarize combined'),
      h('span', { class: 'rw-sep' }),
      h('button', { class: 'btn small', title: 'AI: a vivid story where each key point is an image — with a decode table', onclick: () => this.runAI('mnemonic') }, icon('feather', 15), ' Mnemonic story'),
      h('button', { class: 'btn small', title: 'AI: link-method chain — each item turns into the next, in order — with a recall check', onclick: () => this.runAI('chain') }, icon('link', 15), ' Chain story'),
      h('div', { class: 'spacer' }),
      h('span', { class: 'muted small' }, 'Length'), lengthSeg(settings.answerLength || 'medium', k => { settings.answerLength = k }, { small: true }))
    const main = h('section', { class: 'rw-main' }, toolbar, this.streamEl,
      h('div', { class: 'rw-ask' }, h('div', { class: 'ai-compose' }, this.input, h('button', { class: 'icon-btn send', title: 'Ask', onclick: () => this.ask() }, icon('send')))))
    this.root = h('div', { class: 'rw' }, this.side, main)
    this.win = floatWin({
      title: 'Reading window', iconName: 'popout', body: this.root, cls: 'rw-win', key: 'reading', width: Math.min(1180, innerWidth - 60), height: Math.min(860, innerHeight - 50),
      tools: [h('button', { class: 'fw-btn', title: 'Show / hide the results list', onclick: () => this.root.classList.toggle('no-side') }, icon('columns', 15)), fontBtn(-1), fontBtn(1)],
      onClose: () => { this.own.forEach(c => c.abort?.abort()); opts.onClose?.() },
    })
    this.win.ws = () => ({ type: 'reading' })
    this.renderList()
  }

  get alive() { return this.win.isOpen() }
  all() { return [...this.opts.sources(), ...this.own.filter(c => c.done && c.md && c.kind !== 'combined').map(c => ({ id: c.id, title: c.title, md: c.md, origin: 'This window', icon: c.icon }))] }
  ticked() { return this.all().filter(r => !this.unticked.has(r.id)) }

  #zoom(d) {
    this.font = Math.max(13, Math.min(26, this.font + d))
    this.streamEl.style.fontSize = this.font + 'px'
    localStorage.setItem('marginalia.rwFont', this.font)
  }

  renderList() {
    const rs = this.all()
    if (!rs.length) { this.listEl.replaceChildren(h('div', { class: 'muted small rw-empty' }, 'No results yet. Run an AI button in the AI panel or the Topic panel — the answers appear here.')); return }
    let last = null
    const rows = []
    for (const r of rs) {
      if (r.origin !== last) { rows.push(h('div', { class: 'rw-origin' }, r.origin)); last = r.origin }
      const on = !this.unticked.has(r.id)
      rows.push(h('div', { class: 'rw-item' + (on ? '' : ' off') },
        h('input', { type: 'checkbox', checked: on, title: 'Use this result', onchange: e => { e.target.checked ? this.unticked.delete(r.id) : this.unticked.add(r.id); this.renderList() } }),
        h('button', { class: 'rw-item-title', title: 'Read it here', onclick: () => this.show(r.id) }, icon(r.icon || 'sparkles', 14), h('span', {}, r.title))))
    }
    const n = this.ticked().length
    rows.push(h('div', { class: 'muted small rw-count' }, `${n} of ${rs.length} ticked`))
    this.listEl.replaceChildren(...rows)
  }

  /** Show one result large (adds it to the window if not there yet). */
  show(id) {
    const mine = this.own.find(c => c.id === id || c.src === id)
    if (mine) { this.#flash(mine); return }
    const r = this.all().find(x => x.id === id)
    if (!r) return
    const c = this.#card({ title: r.title, iconName: r.icon, kind: 'source', src: r.id, sub: r.origin })
    this.#fill(c, r.md)
  }
  focus(id) { this.win.focus(); this.renderList(); if (id) this.show(id) }

  combinedMd(list = this.ticked()) {
    const title = this.opts.meta?.()?.title
    return `# Combined notes${title ? ` — ${title}` : ''}\n\n` + list.map((r, i) => `## ${i + 1}. ${r.title}\n\n${demote(r.md).trim()}`).join('\n\n---\n\n')
  }

  combine() {
    const list = this.ticked()
    if (!list.length) return toast('Tick at least one result')
    this.own.filter(c => c.kind === 'combined').forEach(c => this.#remove(c))
    const c = this.#card({ title: `Combined — ${list.length} result${list.length === 1 ? '' : 's'}`, iconName: 'merge', kind: 'combined', sub: list.map(r => r.title).join(' · ') })
    this.#fill(c, this.combinedMd(list))
    return c
  }

  #context() {
    const list = this.ticked()
    if (!list.length) { toast('Tick at least one result'); return null }
    return forAI(this.combinedMd(list)).slice(0, 180000)
  }

  async runAI(kind, { length = null, prev = null } = {}) {
    const ctx = this.#context(); if (!ctx) return
    if (kind === 'summary' && !this.own.some(c => c.kind === 'combined')) this.combine()
    const a = ACTIONS[kind]
    const len = length || settings.answerLength || 'medium'
    const prompt = `<notes>\n${ctx}\n</notes>\n\n${a.task()}${lengthRule(len, prev)}`
    const c = this.#card({ title: a.label, iconName: a.icon, kind, len, sub: `${this.ticked().length} results`, relen: (L, md) => this.runAI(kind, { length: L, prev: md }) })
    await this.#stream(c, [{ role: 'user', content: prompt }], len)
  }

  async ask(q = this.input.value.trim(), { length = null, prev = null } = {}) {
    if (!q) return
    const ctx = this.#context(); if (!ctx) return
    this.input.value = ''; this.input.style.height = 'auto'
    const len = length || settings.answerLength || 'medium'
    const hist = this.own.filter(c => c.kind === 'ask' && c.done && c.md).slice(-6)
    const intro = `These are my study notes — AI results about what I am reading, combined:\n<notes>\n${ctx}\n</notes>\n\nAnswer my questions about these notes. Use the notes first, and answer questions beyond them fully from general knowledge without saying they are not in the notes. Formulas in LaTeX.`
    const messages = []
    hist.forEach((c, i) => messages.push({ role: 'user', content: i ? c.q : `${intro}\n\nQuestion: ${c.q}` }, { role: 'assistant', content: c.md }))
    messages.push({ role: 'user', content: (hist.length ? q : `${intro}\n\nQuestion: ${q}`) + lengthRule(len, prev) })
    const c = this.#card({ title: q, iconName: 'message', kind: 'ask', len, q, relen: (L, md) => this.ask(q, { length: L, prev: md }) })
    await this.#stream(c, messages, len)
  }

  #card({ title, iconName, kind, sub, len, q, src, relen }) {
    const c = { id: 'w' + Math.random().toString(36).slice(2), title, kind, md: '', done: false, len, q, src, icon: iconName }
    c.body = h('div', { class: 'md' })
    c.status = h('span', { class: 'snip-status' }, h('span', { class: 'dots' }), 'Working…')
    c.foot = h('div', { class: 'snip-card-foot', hidden: true },
      oneNoteButton(() => c.md, { primary: kind === 'combined' }),
      h('button', { class: 'mini-btn', title: 'Copy as plain text with LaTeX', onclick: () => copyText(stripImages(c.md), 'Copied as text + LaTeX') }, 'Copy text'),
      h('button', { class: 'mini-btn', title: 'Save as a .tex file', onclick: () => saveTextFile(`${kind}.tex`, latexDocument(c.md, this.opts.meta?.()?.title || ''), 'application/x-tex') }, '.tex'),
      this.opts.onNote ? h('button', { class: 'mini-btn', title: 'Save to notes', onclick: () => this.opts.onNote(c.md, title) }, 'Save note') : null,
      len && relen ? h('span', { class: 'len-convert' }, h('span', { class: 'muted small' }, 'Make it'), lengthSeg(len, L => { if (L !== c.len && c.done) relen(L, c.md) }, { small: true, title: 'Rewrite Short / Medium / Long' })) : null)
    const fold = h('button', { class: 'icon-btn fold-btn', title: 'Collapse / expand', onclick: () => { const x = c.el.classList.toggle('closed'); fold.replaceChildren(icon(x ? 'chevR' : 'chevD', 16)) } }, icon('chevD', 16))
    c.el = h('article', { class: 'snip-card rw-card' + (kind === 'ask' ? ' question' : '') + (kind === 'combined' ? ' combined' : '') },
      h('div', { class: 'snip-card-head' }, icon(iconName || 'sparkles', 15), h('b', {}, title.length > 110 ? title.slice(0, 110) + '…' : title),
        len ? h('span', { class: 'tag len' }, len[0].toUpperCase() + len.slice(1)) : null,
        h('div', { class: 'spacer' }), c.status, fold, iconBtn('x', 'Remove from this window', () => this.#remove(c))),
      sub ? h('div', { class: 'rw-sub muted small' }, sub.length > 200 ? sub.slice(0, 200) + '…' : sub) : null,
      c.body, c.foot)
    this.own.push(c)
    this.streamEl.append(c.el)
    requestAnimationFrame(() => c.el.scrollIntoView({ block: 'start', behavior: 'smooth' }))
    return c
  }
  #remove(c) { c.abort?.abort(); c.el.remove(); this.own = this.own.filter(x => x !== c); this.renderList() }
  #flash(c) { c.el.classList.remove('closed', 'flash'); void c.el.offsetWidth; c.el.classList.add('flash'); c.el.scrollIntoView({ block: 'start', behavior: 'smooth' }) }
  #fill(c, md) { if (!c.done && c.kind !== 'source' && c.kind !== 'combined') this.unticked.add(c.id); c.md = md; c.body.innerHTML = renderMarkdown(md); c.done = true; c.status.remove(); c.foot.hidden = false; this.renderList() }

  async #stream(c, messages, len) {
    if (!hasKey()) { c.status.remove(); c.body.innerHTML = renderMarkdown('**Add your API key** (the key button in the top bar) to use AI.'); return }
    c.abort = new AbortController()
    let raf = 0, latest = ''
    try {
      const text = await chat(messages, {
        system: systemPrompt(this.opts.meta?.() || {}), model: settings.model, maxTokens: len === 'xl' ? 12000 : len === 'long' ? 9000 : 6000, signal: c.abort.signal,
        onDelta: t => { latest = t; if (!raf) raf = requestAnimationFrame(() => { raf = 0; c.body.innerHTML = renderMarkdown(latest) }) },
      })
      cancelAnimationFrame(raf)
      this.#fill(c, text)
    } catch (e) {
      cancelAnimationFrame(raf)
      c.status.remove()
      if (e.name === 'AbortError') { if (latest) this.#fill(c, latest); return }
      c.el.classList.add('error')
      c.body.innerHTML = renderMarkdown((latest ? latest + '\n\n---\n' : '') + `**Error:** ${e.message || e}`)
    } finally { c.abort = null }
  }
}
