// "Ask AI" chat windows: right-click (desktop) or the text-selection menu (Android) on any selected text
// opens a floating window that answers and keeps the conversation going. Several can be open at once;
// each can be dragged, resized, pinned on top or popped out into its own OS window.
import { h, icon, iconBtn, toast, lengthSeg } from './dom.js'
import { renderCited as renderMarkdown } from './cites.js'
import { floatWin } from './floatwin.js'
import { chat } from '../ai/client.js'
import { systemPrompt, lengthRule, actionPrompt, ACTIONS, NO_LENGTH } from '../ai/prompts.js'
import { settings, hasKey, LANGUAGES, translateExtra, pairLabel, currentPair } from '../settings.js'
import { oneNoteButton, copyText } from './clip.js'
import { stripImages } from './figures.js'
import { makeEditable } from './answeredit.js'
import { openImageFinder, WANTS_IMAGE } from './images.js'
import { cardsButton, makeCards } from './cards.js'
import { shotBox, row, withPictures } from '../../ai/shots.js'
import { t as tr } from '../i18n.js'
import { micButton, speakButton, speak, voiceReplyToggle } from './voice.js'

// 8.12.0: replies in Chat mode stay short, like a chat
const CHAT_RULE = `

(Chat reply: answer directly and briefly — usually 2–6 sentences, or one short worked formula block. No headings, no preamble, no repeating the question, no closing summary or offers. Go longer only if I ask for detail.)`

export const QUICK = [
  ['explain', 'Explain', 'sparkles'], ['simplify', 'Simplify', 'feather'], ['translate', 'Translate', 'globe'], ['define', 'Define', 'book'],
  ['summarize', 'Summarize', 'note'], ['example', 'Example', 'calc'], ['intuition', 'Intuition', 'eye'], ['mnemonic', 'Mnemonic', 'feather'], ['images', 'Images', 'image'], ['cards', 'Cards', 'cards'], ['tutor', 'Teach me', 'bulb'],
]
const LABEL = id => QUICK.find(q => q[0] === id)?.[1] || ACTIONS[id]?.label || id
const snip = (t, n = 60) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t }

const LEVELS = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['expert', 'Expert']]
const TUTOR_MOVES = [
  ['intuitive', 'Explain intuitively', 'Explain the current idea intuitively (picture, analogy), then ask me one question to check.'],
  ['math', 'Explain mathematically', 'Explain the current idea mathematically and precisely (LaTeX), then ask me one question to check.'],
  ['derive', 'Derive step by step', 'Let us derive the key formula step by step. Give me ONE step at a time and ask me to do the next step myself.'],
  ['numeric', 'Numerical example', 'Give a worked numerical example with realistic numbers, then give me a similar one to solve.'],
  ['test', 'Test me', 'Test me now: ask me 3 questions one at a time, from easy to hard, and grade each answer before the next.'],
  ['quant', 'Like a quant trader', 'Explain it like a senior quant trader on a desk would: what it means for pricing, risk and P&L, rules of thumb, where it breaks. Then ask me one practical question.'],
  ['hint', 'Hint', 'Give me a hint for your last question — do not give the answer.'],
  ['answer', 'Show the answer', 'I am stuck: show the full answer to your last question with the reasoning, then move on with a new question.'],
]
export const tutorRule = (level = 'intermediate') => `

SOCRATIC TUTOR MODE — you are teaching, not lecturing. Level of the student: ${level}.
- Teach the material in <text> (and its context) through questions. Default turn: a short explanation or nudge (≤ 120 words), then exactly ONE question for the student. Wait for the answer.
- When the student answers: say clearly whether it is right, partly right or wrong; explain the mistake and the misconception behind it; then the next question. Build up from basics to the hard parts, and come back to gaps you found.
- Never give the full answer at once unless the student asks ("show the answer"); give hints first.
- Adapt: ${level === 'beginner' ? 'plain words, intuition, tiny steps, no heavy notation' : level === 'intermediate' ? 'clear concepts with the key formulas' : level === 'advanced' ? 'rigorous, formulas and derivations, edge cases' : 'research level: proofs, assumptions, limitations, alternative models'}.
- Math in LaTeX ($…$, $$…$$); fractions as \\frac{…}{…}, never a/b. Use the source as the base; answer questions that go beyond it fully from general knowledge, without remarks that it is not in the text.
- Every few turns, give a one-line progress note: what the student has mastered and what is still weak.`

export class ChatWindow {
  /**
   * opts: { text, image, context, source, meta() → {title,author,litMode,…}, onNote(md,title), action, question }
   */
  constructor(opts) {
    this.opts = opts
    this.text = String(opts.text || '').trim()
    this.msgs = []          // { role, content, display }
    this.turns = []
    this.len = settings.answerLength || 'medium'
    this.gpt = !!opts.gpt   // 8.12.0: ChatGPT-style chat with an AI answer
    this.input = h('textarea', { class: 'ai-input', rows: 1, placeholder: this.gpt ? 'Write a message…' : 'Ask a follow-up…  (Enter to send, Shift+Enter for a new line)' })
    this.input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.ask() } })
    this.input.addEventListener('input', () => { this.input.style.height = 'auto'; this.input.style.height = Math.min(150, this.input.scrollHeight) + 'px' })
    this.sendBtn = h('button', { class: 'icon-btn send', title: 'Send', onclick: () => this.busy ? this.busy.abort() : this.ask() }, icon('send'))
    this.shots = shotBox({ area: opts.area, focus: () => this.input.focus() })
    const words = this.text.split(/\s+/).length
    const quote = h('blockquote', { class: 'cw-quote' + (this.text.length > 360 ? ' long' : '') }, this.text.length > 6000 ? this.text.slice(0, 3000) + ` … (+${Math.round((this.text.length - 3000) / 1000)}k characters)` : this.text )
    const more = this.text.length > 360 ? h('button', { class: 'link small', onclick: e => { const x = quote.classList.toggle('open'); e.target.textContent = x ? 'Show less' : 'Show all' } }, 'Show all') : null
    this.chips = h('div', { class: 'cw-chips' }, QUICK.filter(([id]) => (id !== 'define' || words <= 6) && (id !== 'summarize' || words >= 40)).map(([id, label, ic]) =>
      h('button', { class: 'chip', title: `${label} the selected text`, onclick: () => this.run(id) }, icon(ic, 14), label)))
    this.langSel = h('select', { class: 'mini-select', title: 'Translate into', onchange: e => { settings.targetLanguage = e.target.value } }, LANGUAGES.map(l => h('option', { value: l, selected: l === settings.targetLanguage }, l)))
    this.thread = h('div', { class: 'cw-thread' })
    const srcBtn = () => opts.anchor && opts.onSource ? h('button', { class: 'link small cw-source', title: 'Open the passage in the lesson', onclick: () => opts.onSource(opts.anchor) }, 'Show in the lesson') : null
    if (this.gpt && !opts.seed) { // 8.12.2: a chat started before any AI answer — about a selection, or about the book
      this.pageCtx = ''
      opts.pageText?.().then(t => { this.pageCtx = String((t && typeof t === 'object' ? t.text : t) || '') }).catch(() => {})
      const head = opts.thumbs ? h('div', { class: 'cw-from sel pics' }, row(opts.thumbs, 'big'), h('span', {}, 'Ask anything about this area of the page.')) : this.text
        ? h('div', { class: 'cw-from sel' }, icon('quote', 13), h('span', {}, `“${snip(this.text, 220)}”`), srcBtn())
        : h('div', { class: 'cw-from' }, icon('book', 13), h('span', {}, `Chat about ${opts.source || 'this course'} — ask anything. To ask about a passage, select it and choose “Chat”.`))
      this.thread.append(h('div', { class: 'cw-turn' }, head))
    }
    this.root = this.gpt ? h('div', { class: 'cw gpt' },
      this.thread,
      h('div', { class: 'cw-ask' }, this.shots.el, h('div', { class: 'ai-compose' }, this.shots.button, micButton(this.input, { onSend: () => this.ask() }), this.input, this.sendBtn)))
    : h('div', { class: 'cw' },
      h('div', { class: 'cw-ctx' },
        h('div', { class: 'cw-ctx-head' }, icon('quote', 14), h('span', { class: 'muted small' }, opts.source ? `Selected in ${opts.source}` : 'Selected text'), srcBtn(), h('div', { class: 'spacer' }), more),
        row(opts.thumbs, 'big'), this.text ? quote : null),
      this.tutorBar = opts.tutor ? this.#tutorBar() : null,
      h('div', { class: 'cw-tools' }, this.chips, h('div', { class: 'spacer' }), voiceReplyToggle(), this.langSel,
        lengthSeg(this.len, k => { this.len = k; settings.answerLength = k }, { small: true, title: 'Answer length' })),
      this.thread,
      h('div', { class: 'cw-ask' }, this.shots.el, h('div', { class: 'ai-compose' }, this.shots.button, micButton(this.input, { onSend: () => this.ask() }), this.input, this.sendBtn)))
    this.root._chat = this
    this.win = floatWin({ title: this.gpt ? `Chat · ${opts.seed ? snip(opts.seed.title || 'AI answer', 46) : this.text ? '“' + snip(this.text, 40) + '”' : snip(opts.source || 'this course', 46)}` : opts.tutor ? `Tutor — ${snip(opts.tutor.title || this.text, 44)}` : opts.seed ? snip(opts.seed.title || 'AI answer', 50) : `Ask AI — “${snip(this.text || 'image', 40)}”`, iconName: 'message', body: this.root, cls: 'chat-win', key: 'chat', width: 640, height: 680, at: opts.at || null,
      tools: [iconBtn('copy', 'Copy the whole conversation', () => copyText(this.transcript(), 'Conversation copied')),
        opts.onNote ? iconBtn('note', 'Save the conversation as a note', () => opts.onNote(this.transcript(), `Q&A — ${snip(this.text, 50)}`)) : null],
      onClose: () => this.busy?.abort() })
    this.win.ws = () => ({ type: 'chat', title: this.win ? undefined : '', text: this.text.slice(0, 20000), source: opts.source || '', transcript: this.turns.filter(t => t.md).map(t => `**${t.display}**\n\n${t.md}`).join('\n\n---\n\n').slice(0, 60000), tutor: this.tutor?.level || null })
    if (opts.seed) this.#seedTurn(opts.seed)
    if (opts.tutor && !opts.action && !opts.question && !opts.seed) this.#send(this.#firstContent(`${this.#seed()}<text>\n${this.text.slice(0, 60000)}\n</text>\n\nStart the tutoring session on this material: in two lines say what we will learn, then ask me a first diagnostic question to see what I already know.`), 'Start the lesson', null)
    else if (opts.action) this.run(opts.action)
    else if (opts.question) this.ask(opts.question)
    else setTimeout(() => this.input.focus(), 60)
  }

  get alive() { return this.win.isOpen() }

  #tutorBar() {
    this.tutor = { level: this.opts.tutor.level || localStorage.getItem('marginalia.tutorLevel') || 'intermediate' }
    const seg = h('div', { class: 'seg small' }, LEVELS.map(([k, l]) => h('button', { class: 'seg-btn' + (this.tutor.level === k ? ' on' : ''), onclick: e => {
      this.tutor.level = k; localStorage.setItem('marginalia.tutorLevel', k)
      seg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget))
      if (this.msgs.length) this.#send(`Switch to ${l.toLowerCase()} level from now on.`, `Level: ${l}`, null)
    } }, l)))
    return h('div', { class: 'tutor-bar' }, h('span', { class: 'tutor-badge' }, icon('bulb', 14), ' Tutor'), seg,
      h('div', { class: 'tutor-moves' }, TUTOR_MOVES.map(([id, label, msg]) => h('button', { class: 'chip', onclick: () => this.#send(msg, label, null) }, label))))
  }

  /** Start from an existing AI answer (dragged out of a panel): it becomes the first turn, follow-ups continue it. */
  #seedTurn({ title, answer, question }) {
    this.msgs.push({ role: 'user', content: `${this.#seed()}${question || title || 'Explain'}` }, { role: 'assistant', content: answer })
    const t = { display: title || 'AI answer', md: answer, mi: 0 }
    t.body = h('div', { class: 'md', html: renderMarkdown(answer) })
    this.#askInside(t)
    t.foot = h('div', { class: 'snip-card-foot' }, oneNoteButton(() => t.md),
      h('button', { class: 'mini-btn', onclick: () => copyText(stripImages(t.md), 'Copied') }, 'Copy text'),
      this.opts.onNote ? h('button', { class: 'mini-btn', onclick: () => this.opts.onNote(t.md, t.display) }, 'Save note') : null)
    t.el = this.gpt
      ? h('div', { class: 'cw-turn' }, h('div', { class: 'cw-from' }, icon('sparkles', 13), h('span', {}, `Chatting about the answer “${snip(t.display, 60)}”`)), h('div', { class: 'cw-a' }, t.body, t.foot))
      : h('div', { class: 'cw-turn' }, h('div', { class: 'cw-q' }, icon('sparkles', 14), h('span', {}, t.display)), h('div', { class: 'cw-a' }, t.body, t.foot))
    this.turns.push(t); this.thread.append(t.el)
  }

  /** Text block sent with the first turn. */
  #seed() {
    const ctx = this.opts.context && this.opts.context !== this.text && this.opts.context.length > this.text.length + 20
      ? `Surrounding text, for context only:\n<context>\n${this.opts.context.slice(0, 6000)}\n</context>\n\n` : ''
    return `${this.opts.source ? `I selected this in ${this.opts.source}.\n` : ''}${ctx}`
  }
  #firstContent(task) {
    const parts = []
    for (const dataURL of this.opts.images || []) parts.push({ type: 'image', dataURL })
    parts.push({ type: 'text', text: task })
    return parts.length === 1 ? task : parts
  }

  run(id) {
    if (id === 'tutor') return new ChatWindow({ ...this.opts, action: null, question: null, seed: null, at: null, tutor: { level: localStorage.getItem('marginalia.tutorLevel') || 'intermediate' } })
    if (id === 'cards') return makeCards({ text: this.text, context: this.opts.context || '', book: this.opts.book || null, source: 'selection' })
    if (id === 'images') return openImageFinder({ text: this.text, context: this.opts.context || this.opts.source || '', onNote: this.opts.onNote })
    const extra = id === 'translate' ? translateExtra() : id === 'define' ? (this.opts.context || '') : ''
    const len = NO_LENGTH.has(id) || ['define', 'translate'].includes(id) ? null : this.len
    const body = actionPrompt(id, 'selection', this.text, extra) + (len ? lengthRule(len, null, id) : '')
    const first = !this.msgs.length
    const done = this.#send(first ? this.#firstContent(this.#seed() + body) : `Now do this for the same selected text:\n${body.replace(/^<text>[\s\S]*?<\/text>\n\n/, '')}`, `${LABEL(id)}${id === 'translate' ? ` ${pairLabel(currentPair())}` : ''}`, len)
    if (id === 'define' && this.text.split(/\s+/).length <= 4 && settings.saveWords === true) done.then(async () => {
      const md = this.turns[this.turns.length - 1]?.md
      if (md) {  }
    })
  }

  ask(q = this.input.value.trim()) {
    const pics = [...this.shots.list]
    if (!q && pics.length) q = tr(pics.length > 1 ? 'Explain these pictures, step by step.' : 'Explain this picture, step by step.')
    if (!q) return
    if (this.busy) return toast('Still answering — wait or press stop')
    if (!hasKey()) return toast('Add your API key first (the key button in the top bar)')
    this.input.value = ''; this.input.style.height = 'auto'; this.shots.clear()
    if (this.gpt && this.opts.gather) return this.#askWithSelections(q, pics)
    if (!pics.length && WANTS_IMAGE.test(q)) openImageFinder({ text: q.replace(WANTS_IMAGE, ' ').trim() || this.text, context: this.text, onNote: this.opts.onNote })
    const first = !this.msgs.length
    const rule = this.gpt ? CHAT_RULE : lengthRule(this.len)
    const content = first && this.gpt && !this.text && !this.opts.images
      ? `${this.pageCtx ? `The lesson I am reading now, for context:\n<page>\n${this.pageCtx.slice(0, 12000)}\n</page>\n\n` : ''}${q}${rule}`
      : first
      ? this.#firstContent(`${this.#seed()}<text>\n${this.text}\n</text>\n\n${this.opts.images ? 'The picture shows this part of the screen exactly as I see it. About it' : 'About the selected text'}: ${q}${rule}`)
      : q + rule
    this.#send(withPictures(content, pics.map(p => p.src)), q, this.gpt ? null : this.len, pics)
  }

  /** 8.13.1 (book chat): every message picks up what you have selected in the book right now — selected text,
   *  the AI panel's selection or lasso, Topic grabs (images + text), picked pages — and the page you are on.
   *  It is sent again only when it changed, and the message shows what was attached. */
  async #askWithSelections(q, pics = []) {
    if (this.busy) { this.input.value = q; return toast('Still answering — wait or press stop') }
    let g = null
    try { g = await this.opts.gather() } catch (e) { console.warn('gather', e) }
    const rule = CHAT_RULE
    const fresh = g && g.key !== this.lastGather
    if (g) this.lastGather = g.key
    const blocks = fresh ? g.sections.map(([title, text]) => `<${title}>\n${text}\n</${title}>`).join('\n\n') : ''
    const intro = fresh ? `Here is what I have selected / open in the course right now. Answer from it; if I say “the selected questions”, they are in here.\n\n${blocks}\n\n` : ''
    const text = `${intro}${q}${rule}`
    const images = fresh ? g.images : []
    const content = images.length ? [...images.map(d => ({ type: 'image', dataURL: d })), { type: 'text', text }] : text
    const shown = fresh && g.labels.length ? `${q}\n📎 ${g.labels.join(' · ')}` : q
    this.#send(withPictures(content, pics.map(p => p.src)), shown, null, pics)
  }

  /** Continue this conversation about another passage (right-click inside this window). */
  askAbout(text, id = null) {
    if (id) {
      const body = actionPrompt(id, 'selection', text, id === 'translate' ? translateExtra() : '')
      this.#send(body, `${LABEL(id)}: “${snip(text, 50)}”`, this.len)
    } else {
      this.input.value = `About “${snip(text, 120)}”: `
      this.input.focus()
      this.input.setSelectionRange(this.input.value.length, this.input.value.length)
    }
    this.win.focus()
  }

  /** 8.12.2: ask about a part of a reply (select it, or hover → +) and get the answer inside that same reply. */
  #askInside(t) {
    makeEditable(t.body, {
      get: () => t.md,
      set: md => { t.md = md; const a = this.msgs[t.mi + 1]; if (a?.role === 'assistant') a.content = md },
      system: () => systemPrompt(this.opts.meta?.() || {}) + (this.tutor ? tutorRule(this.tutor.level) : ''),
    })
  }

  /** 8.12.0 (Chat mode): drop this turn and everything after it from the conversation. */
  #dropFrom(t) {
    const k = this.turns.indexOf(t)
    if (k < 0 || t.mi == null) return false
    this.turns.splice(k).forEach(x => x.el.remove())
    this.msgs.length = t.mi
    return true
  }
  #regenerate(t) {
    if (this.busy) return toast('Still answering — wait or press stop')
    if (this.#dropFrom(t)) this.#send(t.content, t.display, t.len, t.pics)
  }
  #editTurn(t) {
    if (this.busy) return toast('Still answering — wait or press stop')
    if (!this.#dropFrom(t)) return
    this.input.value = t.display.replace(/\n📎 .*$/s, ''); this.shots.set(t.pics)
    if (t.mi === 0 || this.turns.length === 0) this.lastGather = null // re-attach the selections when the first message is edited
    this.input.dispatchEvent(new Event('input'))
    this.input.focus()
  }

  transcript() {
    return [`> ${this.text.replace(/\n/g, '\n> ')}`, ...this.turns.filter(t => t.md).map(t => `**Q:** ${t.display}\n\n${stripImages(t.md)}`)].join('\n\n---\n\n')
  }

  async #send(content, display, len, pics = []) {
    if (this.busy) return toast('Still answering — wait or press stop')
    if (!hasKey()) return toast('Add your API key first (the key button in the top bar)')
    const t = { display, md: '', mi: this.msgs.length, content, len, pics }
    this.msgs.push({ role: 'user', content })
    t.body = h('div', { class: 'md' }, h('span', { class: 'snip-status' }, h('span', { class: 'dots' }), 'Thinking…'))
    t.foot = h('div', { class: 'snip-card-foot', hidden: true },
      oneNoteButton(() => t.md),
      speakButton(() => t.md),
      h('button', { class: 'mini-btn', title: 'Copy as plain text with LaTeX', onclick: () => copyText(stripImages(t.md), 'Copied') }, 'Copy text'),
      this.opts.onNote ? h('button', { class: 'mini-btn', title: 'Save this answer as a note', onclick: () => this.opts.onNote(t.md, display) }, 'Save note') : null,
      cardsButton(() => ({ text: t.md, context: this.text, book: this.opts.book || null, source: 'AI chat' })),
      this.gpt ? h('button', { class: 'mini-btn', title: 'Write this reply again', onclick: () => this.#regenerate(t) }, icon('refresh', 13), ' Regenerate') : null)
    t.el = h('div', { class: 'cw-turn' }, row(pics, 'mine'),
      h('div', { class: 'cw-q' }, this.gpt ? h('button', { class: 'cw-edit', title: 'Edit this message and ask again', onclick: () => this.#editTurn(t) }, icon('edit', 13)) : icon('message', 14), h('span', {}, display), len ? h('span', { class: 'tag len' }, len[0].toUpperCase() + len.slice(1)) : null),
      h('div', { class: 'cw-a' }, t.body, t.foot))
    this.turns.push(t)
    this.thread.append(t.el)
    t.el.scrollIntoView({ block: 'start', behavior: this.gpt ? 'instant' : 'smooth' })
    this.busy = new AbortController()
    this.sendBtn.replaceChildren(icon('stop')); this.sendBtn.title = 'Stop'
    let raf = 0, latest = ''
    try {
      // keep the first exchange (it carries the selected text) + the latest turns
      const hist = this.msgs.length > 15 ? [this.msgs[0], this.msgs[1], ...this.msgs.slice(-13)] : this.msgs
      const out = await chat(hist, {
        system: systemPrompt(this.opts.meta?.() || {}) + (this.tutor ? tutorRule(this.tutor.level) : ''), model: settings.model, maxTokens: len === 'xl' ? 12000 : len === 'long' ? 8000 : 5000, signal: this.busy.signal,
        onDelta: x => { latest = x; if (!raf) raf = requestAnimationFrame(() => { raf = 0; t.body.innerHTML = renderMarkdown(latest) }) },
      })
      cancelAnimationFrame(raf)
      t.md = out
      this.msgs.push({ role: 'assistant', content: out })
    } catch (e) {
      cancelAnimationFrame(raf)
      if (e.name === 'AbortError') { t.md = latest; if (latest) this.msgs.push({ role: 'assistant', content: latest }); else this.msgs.pop() }
      else { this.msgs.pop(); t.el.classList.add('error'); t.body.innerHTML = renderMarkdown((latest ? latest + '\n\n---\n' : '') + `**Error:** ${e.message || e}`); t.md = '' }
    } finally {
      this.busy = null
      this.sendBtn.replaceChildren(icon('send')); this.sendBtn.title = 'Send'
    }
    if (t.md) { t.body.innerHTML = renderMarkdown(t.md); this.#askInside(t); t.foot.hidden = false; if (settings.voiceReply) speak(t.md) }
  }
}

export const openChatWindow = opts => new ChatWindow(opts)

/**
 * A grip that floats an AI answer out of a panel: drag it anywhere (or just click) and the answer opens
 * in its own window where you can keep asking. get() → { title, answer, context, meta, onNote }
 */
export function floatGrip(get) {
  const b = h('button', { class: 'icon-btn float-grip', title: 'Drag out to float this answer in its own window (or click) — then keep asking about it' }, icon('grip', 15))
  b.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    e.preventDefault(); b.setPointerCapture(e.pointerId)
    const sx = e.clientX, sy = e.clientY
    let ghost = null
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 12) ghost = MG().appendChild(h('div', { class: 'drag-ghost' }, icon('message', 14), h('span', {}, String(get().title || 'AI answer').slice(0, 40))))
      if (ghost) Object.assign(ghost.style, { left: ev.clientX + 12 + 'px', top: ev.clientY + 8 + 'px' })
    }
    const up = ev => {
      b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up)
      const dragged = !!ghost; ghost?.remove()
      const d = get()
      openChatWindow({ text: '', context: d.context || '', source: d.source || 'an AI answer', meta: d.meta, onNote: d.onNote,
        seed: { title: d.title, answer: d.answer, question: d.question }, at: dragged ? { x: Math.max(8, ev.clientX - 60), y: Math.max(8, ev.clientY - 20) } : null })
    }
    b.addEventListener('pointermove', move); b.addEventListener('pointerup', up)
  })
  return b
}
