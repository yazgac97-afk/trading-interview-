// AI panel: scoped actions (lasso/selection, page, section, whole book), chat Q&A,
// translation, graph analysis (lasso, page or uploaded/camera image).
import { h, icon, iconBtn, toast, escapeHTML, lengthSeg } from './dom.js'
import { t } from '../i18n.js'

import { renderCited as renderMarkdown } from './cites.js'
import { chat, AIError } from '../ai/client.js'
import { MATH_TOOLS, MATH_STYLE, AGAIN, hasMath } from '../ai/plainmath.js'
import { ACTIONS, MORE_ACTIONS, LENSES, NO_LENGTH, LIT_TOOLS, lengthRule, teachLength, chainLength, CHAIN_TOKENS, actionPrompt, systemPrompt } from '../ai/prompts.js'
import { documentContext, selectionContext } from '../ai/docindex.js'
import { openPagePicker, pickLabel } from '../../ai/picker.js'
import { openImageFinder, WANTS_IMAGE } from './images.js'
import { floatGrip, openChatWindow } from './chatwin.js'
import { micButton, speakButton, speak, voiceReplyToggle } from './voice.js'
import { cardsButton } from './cards.js'
import { pickDiagramKind } from './diagram.js'
import { DIAGRAM_KINDS } from '../ai/prompts.js'
import { settings, LANGUAGES, hasKey, onSettings, currentPair, pairLabel, translateExtra } from '../settings.js'
import { keyCard } from './keysetup.js'
import { copyForOffice, latexDocument } from './clip.js'
import { copyText, oneNoteButton } from './clip.js'
import { answerRail } from './answerrail.js'
import { fixMath } from '../ai/texfix.js'
import { makeEditable } from './answeredit.js'
const FLOWS = ['mechanics', 'flowcash', 'flowcashm', 'dissect', 'dissectex', 'dissectder', 'payoff', 'dissectarg']
import { figurePreview, insertFigures, hasFigures, stripImages as stripPictures } from './figures.js'
import { saveTextFile } from '../../ai/platform.js'
import { translateToggle, lengthChip } from './aitr.js'
import { row } from '../../ai/shots.js'
import { db } from '../../ai/db.js'
import { canvasToDataURL } from '../reader/emitter.js'

const SCOPES = [['lasso', 'Selection'], ['page', 'This lesson'], ['pages', 'Lessons…'], ['section', 'This section'], ['document', 'Whole course']]
const MAX_CTX = 160_000

const mathOnly = (b, m) => { b.classList.add('math-only'); b.hidden = !/\$/.test(m.display || ''); return b }

export class AIPanel {
  context = null   // { kind: 'lasso'|'selection'|'image', text, image, anchor }
  scope = 'page'
  messages = []    // { role, display, api, label, id }
  busy = null

  constructor(app) {
    this.app = app
    this.el = h('div', { class: 'ai-panel' })
    this.chatEl = h('div', { class: 'ai-chat' })
    queueMicrotask(() => { this.rail = answerRail(this.chatEl, '.msg.ai', this.chatEl) })
    this.ctxEl = h('div', { class: 'ai-context' })
    this.scopeEl = h('div', { class: 'seg' })
    this.input = h('textarea', { class: 'ai-input', rows: 1, placeholder: '…or ask a question about what the AI reads' })
    this.input.addEventListener('input', () => this.#sendState())
    this.input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.ask() } })
    this.input.addEventListener('input', () => { this.input.style.height = 'auto'; this.input.style.height = Math.min(140, this.input.scrollHeight) + 'px' })
    this.sendBtn = h('button', { class: 'icon-btn send', title: 'Send', onclick: () => (!this.input.value.trim() && this.running.size) ? this.stop() : this.ask() }, icon('send'))
    this.langSel = h('select', { class: 'mini-select', title: 'Translate into', onchange: e => { settings.targetLanguage = e.target.value } },
      LANGUAGES.map(l => h('option', { value: l, selected: l === settings.targetLanguage }, l)))
    this.fileInput = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => this.#analyzeUpload(e.target.files[0]) })
    const tool = (a, label, ic, title) => h('button', { class: 'ai-tool' + (LENSES[a] ? ' lens' : ''), 'data-a': a, title: title || label, onclick: () => this.combo && LENSES[a] ? this.#toggleLens(a) : this.run(a) }, icon(ic, 16), h('span', {}, label), LENSES[a] ? h('span', { class: 'lens-check' }, icon('check', 12)) : null)
    const section = (label, ...kids) => h('div', { class: 'ai-sec' }, h('div', { class: 'ai-sec-label' }, label), h('div', { class: 'ai-grid' }, kids))
    this.mathChips = section('Math',
      tool('latex', '→ LaTeX (OneNote)', 'sigma', 'Convert to LaTeX — paste into OneNote/Word as real equations'),
      tool('mathexplain', 'Explain math', 'sigma', 'What does this mean? From zero: first with numbers, then with letters'))
    this.mathChips.hidden = true
    this.litSec = h('div', { class: 'ai-sec lit-sec' })
    this.#renderLit = () => {
      const b = this.app.book || {}
      this.litSec.hidden = !b.litMode
      if (!b.litMode) return
      const kind = b.litKind || 'novel'
      const seg = h('div', { class: 'seg small lit-kind' }, [['novel', 'Novel'], ['philosophy', 'Philosophy']].map(([k, l]) =>
        h('button', { class: kind === k ? 'on' : '', onclick: () => this.app.setLitKind(k) }, l)))
      const guard = h('label', { class: 'switch-row small', title: 'The AI only uses the book up to where you are, and never reveals later events' },
        h('input', { type: 'checkbox', checked: b.spoilerGuard !== false, onchange: e => this.app.setSpoilerGuard(e.target.checked) }), h('span', {}, 'Spoiler guard'))
      const lt = ([a, label, ic, title]) => h('button', { class: 'ai-tool', 'data-a': a, title, onclick: () => this.runLit(a) }, icon(ic, 16), h('span', {}, label))
      this.litSec.replaceChildren(
        h('div', { class: 'ai-sec-label lit-head' }, icon('bookopen', 14), h('span', {}, 'Literary'), seg, h('div', { class: 'spacer' }), guard),
        h('div', { class: 'ai-grid' }, LIT_TOOLS[kind].map(lt), LIT_TOOLS.both.map(lt)))
    }
    const actions = h('div', { class: 'ai-actions console' },
      this.litSec,
      section('Understand',
        tool('teach', 'Teach me', 'book', 'A complete lesson: why it exists, what you need first, the core idea, every step (what / why / how), a worked example, common mistakes and a self-test'),
        tool('summarize', 'Summarize', 'sparkles', 'Summary — one short paragraph: what it says and why it matters'), tool('mainpoints', 'Main points', 'toc', 'Main points — a bulleted list of every key idea, in order'), tool('brief', 'Brief (TL;DR)', 'note', 'Brief — 2–3 lines for a quick refresher'),
        tool('explain', 'Explain', 'help'), tool('arguments', 'Arguments', 'quote'), tool('conclusion', 'Conclusion', 'book')),
      section('Angles',
        tool('intuition', 'Intuition', 'eye', 'The intuition: why it makes sense, what drives it, an analogy'),
        tool('purpose', 'Purpose', 'target', 'What it is for, what problem it solves, why it is here'),
        tool('compare', 'Compare (vs)', 'cards', 'Compared with related ideas / products — differences and when to use which'),
        tool('application', 'In practice', 'check', 'How it is used in the real world'),
        tool('example', 'Worked example', 'calc', 'How do I do it with numbers? Everyday numbers, one move per step'),
        tool('keyterms', 'Key terms', 'book', 'Glossary of the key terms'),
        tool('symbols', 'Symbols', 'omega', 'What is each letter? Only the symbols in what the AI reads, in plain words'),
        tool('logic', 'Formula logic', 'layers', 'Why does the formula look like this? Built up piece by piece, with numbers')),
      section('Flows',
        tool('flowcash', 'Cash flows', 'chart', 'The cash flows of the operation step by step — who pays whom, when, how much and why — as a table, LaTeX and a diagram'),
        tool('reasoning', 'Chain of reasoning', 'merge', 'How the conclusion was reached: premise, evidence and numbers, causes, intermediate steps, how sure each link is — connected prose, S / M / L / XL'),
        tool('mechanics', 'Visualize the mechanics', 'share2', 'The cause-and-effect machine inside the text as a picture — drivers, channels, outcomes, the risk path — then step by step'),
        tool('flowcashm', 'Cash flows (math only)', 'sigma', 'The same, as steps and LaTeX only (no picture, faster)'),
        tool('dissect', 'Formula dissector', 'function', 'Each formula labelled symbol by symbol (underbraces), read left to right, then used on numbers'),
        tool('dissectex', 'Worked-example dissector', 'sigma', 'A worked example taken apart: every number labelled, every step explained'),
        tool('dissectder', 'Derivation dissector', 'layers', 'A derivation line by line: what changed, which rule, why it is allowed'),
        tool('payoff', 'Payoff dissector', 'chart', 'Each leg, the total payoff by scenario, break-even, max gain / loss, payoff picture'),
        tool('dissectarg', 'Argument dissector', 'message', 'For text: the claim, the steps, the hidden assumptions, strong and weak points')),
      section('Remember',
        tool('keyformulas', 'Key formulas', 'function', 'The must-know formulas of this chapter: meaning, pieces, why they hold, how they connect — with a recall drill'),
        tool('memorize', 'Memorize the formulas', 'bulb', 'Every formula on this page / section: taken apart piece by piece, ways to remember it, then a recall drill that makes you write it from memory'),
        tool('essence', 'All in one paragraph', 'target', 'The whole topic in one sentence and one paragraph, the formula to keep and one memory key'),
        tool('mnemonic', 'Mnemonic story', 'feather', 'A vivid story where each key point is an image — with a decode table'),
        tool('chain', 'Chain story', 'link', 'Link method: each item crashes into the next, in order — with a recall check'),
        tool('quiz', 'Quiz me', 'check', 'Test yourself')),
      this.mathChips,
      section('Tools',
        h('div', { class: 'ai-tool split' }, h('button', { class: 'ai-tool-main', onclick: () => this.run('translate') }, icon('globe', 16), h('span', {}, 'Translate')), this.langSel),
        h('button', { class: 'ai-tool lens', 'data-a': 'diagram', title: 'Draw a chart, payoff diagram, flowchart, concept map… of what the AI reads', onclick: async e => {
          if (this.combo) return this.#toggleLens('diagram')
          const kind = await pickDiagramKind(e.currentTarget); if (kind) this.run('diagram', { extra: kind })
        } }, icon('image', 16), h('span', {}, 'Draw diagram'), h('span', { class: 'lens-check' }, icon('check', 12))),
        h('button', { class: 'ai-tool', 'data-a': 'cashflow', title: 'Cash-flow diagrams drawn as in the book (time line, boxes above = received, below = paid, strips that add up) — every box explained', onclick: () => this.run('diagram', { extra: 'cashflow' }) }, icon('chart', 16), h('span', {}, 'Cash-flow diagram')),
        h('button', { class: 'ai-tool', title: 'Find real pictures on the web (Wikimedia Commons) or let AI draw an illustration', onclick: () => this.showImages() }, icon('image', 16), h('span', {}, 'Show images')),
        tool('graph', 'Read a graph', 'chart', 'Analyze a chart, table or diagram on the page'),
        h('button', { class: 'ai-tool', title: 'Analyze a photo or image (camera on mobile)', onclick: () => this.fileInput.click() }, icon('image', 16), h('span', {}, 'From image')),
        h('button', { class: 'ai-tool', title: 'Quiz, key terms, mind map, critique, timeline, OCR…', onclick: e => this.#moreMenu(e.currentTarget) }, icon('more', 16), h('span', {}, 'More tools'))))
    this.actionsEl = actions
    this.comboBar = h('div', { class: 'combo-bar', hidden: true })
    actions.append(this.comboBar)
    this.comboSwitch = h('label', { class: 'switch', title: 'Combine: tick several buttons, get ONE answer with a section for each' },
      h('input', { type: 'checkbox', onchange: e => { this.combo = e.target.checked ? [] : null; if (this.combo && this.#hidden()) { settings.aiActionsHidden = false; this.#applyCollapse() } this.#renderCombo() } }), h('span', { class: 'sw' }), h('span', {}, 'Combine'))
    this.toggleActs = h('button', { class: 'ai-collapse', title: 'Show / hide every AI tool', onclick: () => { settings.aiActionsHidden = !this.#hidden(); this.#applyCollapse(); if (!this.#hidden()) this.toolSearch.focus() } })
    // 8.4: the four everyday actions stay in view; the full catalogue is one click (and searchable)
    const common = [['explain', 'Explain', 'help', 'Explain it clearly, step by step'], ['summarize', 'Summarize', 'sparkles', 'A short paragraph: what it says and why it matters'], ['example', 'Worked example', 'calc', 'Realistic numbers, every step'], ['quiz', 'Quiz me', 'check', 'A few questions to test yourself']]
    this.quickRow = h('div', { class: 'ai-quick' },
      h('div', { class: 'ai-big-row' },
        h('button', { class: 'ai-tool quick teach-main', 'data-a': 'teach', title: 'Teach me the whole thing: why it exists, the idea until it clicks, every symbol and formula taken apart, what it is used for, traps, a test', onclick: () => this.run('teach') }, icon('book', 15), h('span', {}, 'Teach me the whole thing'), h('span', { class: 'teach-sub' }, 'idea → formulas taken apart → uses')),
        h('button', { class: 'ai-tool quick teach-main essence-main', 'data-a': 'essence', title: 'All in one paragraph: the whole topic in one sentence and one paragraph — what it is, what it is for, the formula, how it works, the memory key', onclick: () => this.run('essence') }, icon('target', 15), h('span', {}, 'All in one paragraph'), h('span', { class: 'teach-sub' }, 'sentence · paragraph · formula · memory key')),
        h('button', { class: 'ai-tool quick teach-main keyf-main', 'data-a': 'keyformulas', title: 'Key formulas of this chapter: the ones to know, understand and memorize — meaning, pieces, why, how they connect', onclick: () => this.run('keyformulas', { scope: ['lasso', 'pages', 'document'].includes(this.scope) ? this.scope : 'section' }) }, icon('function', 15), h('span', {}, 'Key formulas of this section'), h('span', { class: 'teach-sub' }, 'meaning · pieces · why · links')),
        h('button', { class: 'ai-tool quick teach-main memo-main', 'data-a': 'memorize', title: 'Memorize the formulas: each one taken apart, ways to remember it, then a recall drill', onclick: () => this.run('memorize') }, icon('bulb', 15), h('span', {}, 'Memorize the formulas'), h('span', { class: 'teach-sub' }, 'take apart → ways to remember → drill'))),
      ...common.map(([a, l, ic, t]) => h('button', { class: 'ai-tool quick', 'data-a': a, title: t, onclick: () => this.run(a) }, icon(ic, 15), h('span', {}, l))))
    this.toolSearch = h('input', { class: 'input ai-tool-search', type: 'search', placeholder: 'Find a tool — e.g. intuition, symbols, mnemonic, diagram…', 'aria-label': 'Find an AI tool',
      oninput: e => this.#filterTools(e.target.value), onkeydown: e => { if (e.key === 'Enter') { const b = [...this.actionsEl.querySelectorAll('.ai-tool:not([hidden]), .ai-tool-main')].find(x => !x.closest('[hidden]')); b?.click() } if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; this.#filterTools('') } } })
    this.el.append(
      this.ctxEl,
      this.consoleEl = h('div', { class: 'ai-console' },
        h('div', { class: 'ai-scope-row' }, h('span', { class: 'ai-scope-label' }, '1 · Selected'), this.scopeEl,
          this.scopeSel = h('select', { class: 'mini-select ai-scope-select', 'aria-label': 'What the AI reads', onchange: e => this.#pickScope(e.target.value) })), this.scopeWhy = h('div', { class: 'ai-scope-why muted small' }),
        this.readsEl = h('div', { class: 'ai-reads' }),
        h('div', { class: 'ai-step2' }, h('span', { class: 'ai-scope-label' }, '2 · Ask the AI to…'), h('div', { class: 'spacer' }),
          h('button', { class: 'ai-collapse ai-flows-btn', title: 'Flows: cash flows of the operation, formula dissector, worked-example dissector and more', onclick: e => this.#flowsMenu(e.currentTarget) }, icon('chart', 14), h('span', {}, 'Flows'), icon('chevD', 14)), h('span', { class: 'muted small len-lbl' }, 'Length'), this.lenSeg = lengthSeg(settings.answerLength || 'medium', k => { settings.answerLength = k }, { small: true, title: 'Length of new answers: Short / Medium / Long / Extra long (change an existing answer from its own Medium ▾ tag)' }), this.comboSwitch, this.toggleActs),
        this.quickRow,
        this.toolSearchRow = h('div', { class: 'ai-tool-search-row' }, this.toolSearch),
        actions),
      this.fileInput,
      this.splitEl = h('div', { class: 'ai-split', title: 'Drag up / down to give the answers more room · double-click to reset' },
        h('span', { class: 'ai-split-grip' }),
        this.maxBtn = h('button', { class: 'ai-split-btn', onpointerdown: e => e.stopPropagation(), onclick: () => this.toggleAnswersMax() })),
      this.chatEl,
      this.#nav(),
      h('div', { class: 'ai-compose-wrap' }, this.askLabel = h('div', { class: 'ai-ask-label' }), h('div', { class: 'ai-compose' }, micButton(this.input, { onSend: () => this.ask() }), this.input, this.sendBtn)))
    this.#renderScope(); this.#renderContext(); this.#applyCollapse()
    this.#wireSplit(); this.toggleAnswersMax(localStorage.getItem('marginalia.aiMax') === '1')
    if (localStorage.getItem('marginalia.aiFont')) this.el.style.setProperty('--ai-font', localStorage.getItem('marginalia.aiFont') + 'px')
    onSettings(k => { if (k === 'apiKey' && !window.__keyTesting && !this.messages.length) this.#renderChat() })
    this.chatEl.addEventListener('click', e => {
      const b = e.target.closest('.regen')
      if (b) { const m = this.messages.find(x => x.id === b.dataset.id); if (m?.redo) m.redo() }
    })
  }

  #moreMenu(anchor) {
    document.querySelector('.popover')?.remove()
    const pop = h('div', { class: 'popover menu-pop' }, MORE_ACTIONS.map(a => h('button', { class: 'menu-item', onclick: () => { pop.remove(); this.run(a) } }, icon(ACTIONS[a].icon, 16), ACTIONS[a].label)))
    MG().append(pop)
    const r = anchor.getBoundingClientRect()
    pop.style.top = Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8) + 'px'
    pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'
    setTimeout(() => document.addEventListener('pointerdown', function close(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close) } }), 0)
  }

  #toggleLens(a) {
    const i = this.combo.indexOf(a)
    i >= 0 ? this.combo.splice(i, 1) : this.combo.push(a)
    this.#renderCombo()
  }
  #renderCombo() {
    const on = !!this.combo
    this.actionsEl.classList.toggle('combining', on)
    this.actionsEl.querySelectorAll('.ai-tool.lens').forEach(b => b.classList.toggle('picked', on && this.combo.includes(b.dataset.a)))
    this.comboBar.hidden = !on
    if (!on) return
    const n = this.combo.length
    this.comboBar.replaceChildren(
      h('span', { class: 'combo-text' }, n ? this.combo.map(a => LENSES[a][0]).join(' + ') : 'Tick the angles you want in one answer'),
      h('button', { class: 'btn small primary', disabled: n < 1, onclick: () => this.run('combo', { extra: [...this.combo] }) }, icon('layers', 14), n > 1 ? ` One answer (${n})` : ' Run'),
      n ? h('button', { class: 'link small', onclick: () => { this.combo = []; this.#renderCombo() } }, 'Clear') : null)
  }
  /** Answers full height: hide the console (buttons) so the answers fill the whole panel. */
  toggleAnswersMax(on = !this.el.classList.contains('answers-max')) {
    this.el.classList.toggle('answers-max', on)
    localStorage.setItem('marginalia.aiMax', on ? '1' : '0')
    this.maxBtn.replaceChildren(icon(on ? 'chevD' : 'maximize', 14), h('span', {}, on ? 'Show buttons' : 'Answers full height'))
    this.maxBtn.title = on ? 'Bring the AI buttons back' : 'Hide the buttons above so the answers use the whole panel'
  }
  /** Phones / folded screens: give the answer the whole panel (buttons come back with “Show buttons”). */
  #phoneFocus() { if (matchMedia('(max-width: 640px), (pointer: coarse) and (max-width: 900px)').matches && !this.el.classList.contains('answers-max')) this.toggleAnswersMax(true) }
  #wireSplit() {
    const sp = this.splitEl, con = this.consoleEl
    const saved = +localStorage.getItem('marginalia.aiConsoleH') || 0
    if (saved) con.style.maxHeight = saved + 'px'
    sp.addEventListener('dblclick', () => { con.style.maxHeight = ''; localStorage.removeItem('marginalia.aiConsoleH') })
    sp.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.el.classList.contains('answers-max')) return
      e.preventDefault(); sp.setPointerCapture(e.pointerId)
      const top = con.getBoundingClientRect().top
      const move = ev => { const hgt = Math.max(0, ev.clientY - top); if (hgt < 40) { this.toggleAnswersMax(true); con.style.maxHeight = ''; up() } else con.style.maxHeight = hgt + 'px' }
      const up = () => { sp.removeEventListener('pointermove', move); sp.removeEventListener('pointerup', up); if (con.style.maxHeight) localStorage.setItem('marginalia.aiConsoleH', parseInt(con.style.maxHeight)) }
      sp.addEventListener('pointermove', move); sp.addEventListener('pointerup', up)
    })
  }
  #hidden() { return settings.aiActionsHidden ?? true }
  #applyCollapse() {
    const hide = this.#hidden()
    this.actionsEl.hidden = hide
    this.toolSearchRow.hidden = hide
    this.toggleActs.replaceChildren(h('span', {}, hide ? 'All tools' : 'Fewer tools'), icon(hide ? 'chevD' : 'chevU', 14))
    this.toggleActs.setAttribute('aria-expanded', String(!hide))
  }
  #filterTools(q) {
    q = q.trim().toLowerCase()
    for (const sec of this.actionsEl.querySelectorAll('.ai-sec')) {
      let any = false
      for (const b of sec.querySelectorAll('.ai-grid > *')) {
        const txt = (b.textContent + ' ' + (b.title || '') + ' ' + (b.querySelector('[title]')?.title || '')).toLowerCase()
        const ok = !q || txt.includes(q)
        b.hidden = !ok; any ||= ok
      }
      sec.hidden = !any || (sec === this.mathChips && !this.app.book?.mathMode) || (sec === this.litSec && !this.app.book?.litMode)
    }
  }
  #renderLit = () => {}
  refreshMath() { this.mathChips.hidden = !this.app.book?.mathMode; this.#renderLit() }

  /** Literary-mode buttons. Some need special text: the book so far, or the reader's highlights. */
  async runLit(a, opts = {}) {
    if (a === 'relmap') return this.run('diagram', { ...opts, extra: 'relations' })
    if (a === 'argdiagram') return this.run('diagram', { ...opts, extra: 'argument' })
    if (a === 'storysofar') return this.run('storysofar', { ...opts, scope: 'sofar' })
    if (a === 'quotebook') return this.run('quotebook', { ...opts, scope: 'quotes' })
    return this.run(a, opts)
  }

  async load() {
    const saved = await db.cacheGet('tm:chat')
    this.messages = saved?.messages || []
    this.#renderChat()
  }
  #persist() {
    const plain = this.messages.slice(-40).map(m => ({ role: m.role, display: m.orig ?? m.display, label: m.label, source: m.source, excerpt: m.excerpt, anchor: m.anchor ? JSON.parse(JSON.stringify(m.anchor)) : undefined, error: m.error, image: m.image && m.image.length < 400_000 ? m.image : undefined, images: m.images?.length ? m.images : undefined }))
    db.cacheSet('tm:chat', { messages: plain }).catch(e => console.warn('chat persist', e))
  }

  setContext(ctx) {
    this.context = ctx
    if (ctx) this.scope = 'lasso'
    else if (this.scope === 'lasso') this.scope = 'page'
    this.#renderScope(); this.#renderContext()
  }

  #renderScope() {
    const pick = this.app.picked
    this.scopeEl.replaceChildren(...SCOPES.map(([k, label]) => h('button', {
      class: 'seg-btn' + (this.scope === k ? ' on' : ''), disabled: k === 'lasso' && !this.context,
      title: { lasso: 'What you selected in the lesson', page: 'The lesson you are on', pages: 'Pick several lessons', section: 'Every lesson of this section', document: 'Every lesson of this course' }[k],
      onclick: () => this.#pickScope(k),
    }, k === 'lasso' && this.context?.kind === 'lasso' ? 'Lasso' : k === 'pages' && pick ? 'Lessons ✓' : label)))
    // narrow panels: the same five choices as one menu with full names; the reason is written out when Selection is off
    const FULL = { lasso: this.context ? this.context.what ? `Selection — ${this.context.what}` : (this.context.kind === 'selection' ? 'Selection — your selected text' : 'Selection — the picture you added') : 'Selection — select text first', page: 'This lesson', pages: pick ? `Lessons — ${pickLabel(pick)}` : 'Lessons — pick them…', section: 'This section', document: 'Whole course' }
    this.scopeSel?.replaceChildren(...SCOPES.map(([k]) => h('option', { value: k, disabled: k === 'lasso' && !this.context }, FULL[k])), ...(SCOPES.some(([k]) => k === this.scope) ? [] : [h('option', { value: this.scope }, this.scopeName(this.scope))]))
    if (this.scopeSel) this.scopeSel.value = this.scope
    this.scopeWhy?.replaceChildren(...(this.context ? [] : [h('span', {}, 'Nothing is selected. Select text in the lesson, or press the AI mark on a chart, an example or a question.'), ' ', h('button', { class: 'link small area-btn', onclick: () => this.app.area() }, matchMedia('(pointer:coarse)').matches ? 'Select an area' : 'Select an area (S)')]))
    const v = this.app.viewer
    const where = {
      lasso: () => this.context ? this.context.what || (this.context.kind === 'selection' ? 'your selected text' : 'the picture you added') : 'select text first',
      page: () => this.app.locationLabel?.() || 'this lesson',
      pages: () => pick ? pickLabel(pick) : 'lessons you pick',
      section: () => (this.app.lastInfo?.section || 'this section'),
      document: () => 'the whole course (it is read in parts)',
    }[this.scope]?.() || ''
    this.askLabel?.replaceChildren(h('span', { class: 'ai-scope-label' }, '3 · Ask about it'), h('span', { class: 'muted small' }, where))
    this.input.placeholder = t('Type your question…')
    this.readsEl?.replaceChildren(h('span', { class: 'src-chip', title: 'What the AI will read' }, icon('book', 13), this.sourceLabel()),
      this.scope === 'pages' ? h('button', { class: 'link small', onclick: () => openPagePicker(this.app) }, pick ? 'Change lessons' : 'Pick lessons') : null)
  }
  /** 8.4: one readable source line for every request — what exactly the AI is reading. */
  sourceLabel(scope = this.scope) {
    const b = this.app.book || {}, short = t => (t || '').length > 38 ? t.slice(0, 36) + '…' : (t || '')
    const page = this.app.viewer?.currentAnchor?.()?.page
    const loc = this.app.locationLabel?.() || ''
    const name = i => this.app.viewer?.pageName?.(i) || `p. ${i + 1}`
    const pg = page != null ? name(page) : loc
    const pick = this.app.picked
    if (scope === 'lasso') {
      const k = this.context?.kind
      const cpage = this.context?.anchor?.page
      const where = cpage != null ? name(cpage) : loc
      return [k === 'selection' ? 'Selected passage' : k === 'image' ? (this.context.what === 'the area you selected' ? 'Selected area' : this.context.images?.length > 1 ? 'Your pictures' : 'Your picture') : 'Selected passage', k === 'image' && this.context.what !== 'the area you selected' ? '' : where].filter(Boolean).join(' · ')
    }
    if (scope === 'page') return ['This lesson', pg].filter(Boolean).join(' · ')
    if (scope === 'section') return ['This section', this.app.lastInfo?.section || ''].filter(Boolean).join(' · ')
    if (scope === 'pages') return pick ? pickLabel(pick) : 'Lessons — pick them first'
    if (scope === 'document') return ['Whole course', short(b.title)].join(' · ')
    if (scope === 'sofar') return ['Book so far', short(b.title)].join(' · ')
    return this.scopeName(scope)
  }
  scopeName(scope) { return scope === 'pages' && this.app.picked ? pickLabel(this.app.picked) : scope === 'sofar' ? 'Book so far' : scope === 'quotes' ? 'Your highlights' : (SCOPES.find(x => x[0] === scope)?.[1] || scope).replace('…', '') }
  /** Picked pages/chapters from the picker become the "Pages" scope. */
  setPicked(pick) { this.scope = 'pages'; this.#renderScope() }
  refreshScope() { this.#renderScope() }
  setScope(k) { if (k === 'lasso' && !this.context) return; this.scope = k; this.#renderScope() }

  #pickScope(k) {
    if (k === 'pages' && (!this.app.picked || this.scope === 'pages')) { this.#renderScope(); return openPagePicker(this.app) }
    if (k === 'lasso' && !this.context) return this.#renderScope()
    this.scope = k; this.#renderScope()
  }

  #renderContext() {
    const c = this.context
    if (!c?.card) { this.ctxEl.replaceChildren(); this.ctxEl.hidden = true; return }
    this.ctxEl.hidden = false
    this.ctxEl.replaceChildren(
      h('div', { class: 'ctx-text' }, c.text ? (x => x.slice(0, 220) + (x.length > 220 ? '…' : ''))(c.label || c.text) : h('i', { class: 'muted' }, c.image ? 'Image / graph captured' : '')),
      iconBtn('x', 'Clear context', () => this.app.clearText()))
  }

  #renderChat() {
    this.chatEl.replaceChildren()
    if (!this.messages.length) {
      this.chatEl.append(h('div', { class: 'ai-empty' },
        h('div', { class: 'ai-empty-icon' }, icon('sparkles', 28)),
        h('p', {}, 'Pick a scope and an action, or ask a question.'),
        h('p', { class: 'muted small' }, 'Select any text in the lesson, or press the AI mark on a chart, an example or a question, then choose what to do with it.'),
        h('p', { class: 'muted small' }, matchMedia('(pointer:coarse)').matches ? 'The + button adds screenshots and marks an area of the page.' : 'Press S and drag to mark any area of the page. Paste screenshots with Ctrl+V, several if you like.'),
        hasKey() ? null : keyCard({ onDone: () => this.#renderChat() })))
      return
    }
    this.chatEl.append(this.#chatTools())
    for (const m of this.messages) { this.chatEl.append(this.#msgEl(m)); if (m.role !== 'user' && m.display) this.#addToc(m) }
    this.chatEl.scrollTop = this.chatEl.scrollHeight
  }

  #chatTools() {
    return h('div', { class: 'chat-tools' },
      iconBtn('chevU', 'Collapse all answers', () => this.chatEl.querySelectorAll('.msg.ai').forEach(el => { el.classList.add('closed'); el.querySelector('.msg-fold')?.replaceChildren(icon('chevR', 15)) }), 'rs-fold'),
      iconBtn('chevD', 'Expand all answers', () => this.chatEl.querySelectorAll('.msg.ai').forEach(el => { el.classList.remove('closed'); el.querySelector('.msg-fold')?.replaceChildren(icon('chevD', 15)) }), 'rs-fold'),
      h('label', { class: 'check mini', title: 'When a new answer starts, fold the older ones so the new one is easy to read' }, h('input', { type: 'checkbox', checked: localStorage.getItem('marginalia.aiAutoFold') !== '0', onchange: e => localStorage.setItem('marginalia.aiAutoFold', e.target.checked ? '1' : '0') }), h('span', {}, 'Fold older')),
      h('div', { class: 'spacer' }),
      voiceReplyToggle(),
      h('button', { class: 'btn small rs-clear', title: 'Remove every AI answer here — Undo right after', onclick: () => { if (this.busy) this.stop(); const prev = this.messages; if (!prev.length) return; this.messages = []; this.#persist(); this.#renderChat(); toast('Cleared all answers', 6000, { label: 'Undo', run: () => { this.messages = prev; this.#persist(); this.#renderChat() } }) } }, icon('trash', 14), h('span', { class: 'lbl' }, 'Clear all answers')),
      h('button', { class: 'btn small rw-open', title: 'Open all results in a large window: combine them, summarize, mnemonic / chain story, ask questions', onclick: () => this.app.openReadingWindow?.() }, icon('popout', 14), h('span', { class: 'lbl' }, 'Reading window')))
  }

  #msgEl(m) {
    if (m.role === 'user') return m.el = h('div', { class: 'msg user' }, row(m.images || (m.image ? [m.image] : [])), h('div', {}, m.display))
    const body = h('div', { class: 'md', html: m.display ? renderMarkdown(m.display) : '' })
    const status = h('div', { class: 'msg-status' }, m.status || '')
    const fold = h('button', { class: 'icon-btn fold-btn msg-fold', title: 'Collapse / expand this answer', onclick: () => { const c = m.el.classList.toggle('closed'); fold.replaceChildren(icon(c ? 'chevR' : 'chevD', 15)) } }, icon('chevD', 15))
    const foot = h('div', { class: 'msg-foot' },
      m.label ? h('span', { class: 'muted small msg-label' }, m.len && m.relen ? m.label.replace(/ · (Short|Medium|Long|Extra long)\b/, '') : m.label) : null,
      m.len && m.relen ? lengthChip(m.len, L => this.#relen(m, L), { disabled: () => !!m.ctrl }) : null,
      /^Translate/.test(m.label || '') ? null : m.trBtn = translateToggle(() => m.ctrl ? '' : (m.orig ?? m.display), (md, tr, streaming) => {
        m.bodyEl.innerHTML = renderMarkdown(md)
        if (streaming) return
        if (tr) { m.orig ??= m.display; m.display = md } else { m.display = m.orig ?? md; m.orig = null }
        this.#persist()
        this.#editable(m)
      }),
      h('div', { class: 'spacer' }),
      m.anchor ? h('button', { class: 'mini-btn labelled', title: 'Go back to the passage this answer is about', onclick: () => this.app.goToAnchor(m.anchor) }, icon('back', 13), 'Source') : null,
      h('button', { class: 'mini-btn labelled primary-soft', title: 'Save this answer to the Notebook, linked to its source', onclick: () => this.app.notes.quickSave({ body: m.display, excerpt: m.excerpt || '', anchor: m.anchor, label: m.label || m.source, source: 'AI answer' }) }, icon('note', 13), 'Save note'),
      h('button', { class: 'mini-btn labelled chat-btn', title: 'Chat with this answer, ChatGPT style — ask follow-ups in a chat window', onclick: () => openChatWindow({ text: '', context: m.excerpt || '', source: `“${this.app.book?.title || ''}”`, meta: () => this.app.aiMeta?.() || {}, onNote: (md, t) => this.app.floatNote?.(null, { body: md, label: t }), gpt: true, seed: { title: m.label || 'AI answer', answer: m.display } }) }, icon('message', 13), 'Chat'),
      oneNoteButton(() => m.display),
      speakButton(() => m.display),
      mathOnly(iconBtn('sigma', 'Math export — OneNote equations, LaTeX, MathML, .tex, .md, with citation', () => import('./mathexport.js').then(x => x.openMathExport(m.display, { title: m.label || 'AI answer', citation: [this.app.book?.author, this.app.book?.title, m.label].filter(Boolean).join(', ') }))), m),
      cardsButton(() => ({ text: m.display, context: m.excerpt || '', book: this.app.book, anchor: m.anchor, source: 'AI answer' })),
      iconBtn('popout', 'Open in the reading window — enlarge, combine, summarize, ask', () => { m.rid ||= 'a' + Math.random().toString(36).slice(2); this.app.openReadingWindow?.(m.rid) }),
      /LaTeX|Transcri/.test(m.label || '') ? h('button', { class: 'mini-btn', title: 'Save as a LaTeX (.tex) file', onclick: () => saveTextFile(`${(this.app.book.title || 'notes').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 50)}.tex`, latexDocument(m.display, this.app.book.title), 'application/x-tex') }, '.tex') : null,
      iconBtn('copy', 'Copy Markdown + LaTeX', () => { copyText(stripPictures(m.display), 'Copied Markdown + LaTeX') }),
      iconBtn('edit', 'Save as note and edit it now', () => this.app.notes.edit(null, { body: m.display, excerpt: m.excerpt || '', anchor: m.anchor })))
    const grip = floatGrip(() => ({ title: m.label || 'AI answer', answer: m.display, context: m.excerpt || '', source: `“${this.app.book?.title || ''}”`, meta: () => this.app.aiMeta?.() || {}, onNote: (md, t) => this.app.floatNote?.(null, { body: md, label: t }) }))
    const src = m.source ? h('div', { class: 'msg-src', title: 'Source of this answer' }, icon('book', 12), h('span', {}, m.source)) : null
    // 8.15: still not clear? One tap for a simpler version or another example
    const again = /LaTeX|Transcri|Translat/.test(m.label || '') ? null : mathOnly(h('div', { class: 'msg-again' }, h('span', { class: 'muted small' }, 'Still not clear?'),
      h('button', { class: 'btn small', title: 'The same thing again, much simpler, with smaller numbers', onclick: () => this.#again(m, 'simpler') }, icon('feather', 13), 'Simpler'),
      h('button', { class: 'btn small', title: 'One more example with other numbers, then a question for you', onclick: () => this.#again(m, 'another') }, icon('calc', 13), 'Another example')), m)
    m.el = h('div', { class: 'msg ai' + (m.error ? ' error' : '') }, fold, grip, src, status, body, again, foot)
    m.el.dataset.railLabel = m.label || ''
    m.el.dataset.railIcon = Object.values(ACTIONS).find(a => a.label && (m.label || '').startsWith(a.label))?.icon || (/^Image → Text|^Transcri/.test(m.label || '') ? 'ocr' : /^Diagram/.test(m.label || '') ? 'chart' : 'message')
    m.el._answer = { remove: () => this.#removeAnswer(m), copy: () => copyText(stripPictures(m.display), 'Copied Markdown + LaTeX'), fold: () => fold.click() }
    m.bodyEl = body; m.statusEl = status
    if (m.display && !m.ctrl && !m.error) this.#editable(m)
    return m.el
  }

  /** 8.11.0: the answer can be worked on in place — additions, edits, rewrites (see answeredit.js). */
  #editable(m) {
    if (!m.bodyEl || !m.display) return
    makeEditable(m.bodyEl, { get: () => m.display, set: md => { m.display = md; m.orig = null; this.#persist() }, system: () => systemPrompt(this.app.book), onRender: () => this.#addToc(m) })
    if (!m.editBtn && m.el) {
      m.editBtn = h('button', { class: 'mini-btn labelled ans-edit-btn', title: 'Work inside this answer: edit, rewrite or delete parts (hover a part → + adds an example, a question, an explanation)', onclick: () => { const on = m.bodyEl._edit?.toggleEdit(); m.editBtn.classList.toggle('on', !!on); m.editBtn.lastChild.textContent = on ? 'Done editing' : 'Edit answer' } }, icon('edit', 13), h('span', {}, 'Edit answer'))
      m.el.querySelector('.msg-foot')?.append(m.editBtn)
    }
  }

  /** 8.8.9: delete one answer (and the question that asked for it), with Undo. */
  #removeAnswer(m) {
    m.ctrl?.abort()
    const i = this.messages.indexOf(m)
    if (i < 0) return
    const from = this.messages[i - 1]?.role === 'user' ? i - 1 : i
    const removed = this.messages.splice(from, i - from + 1)
    removed.forEach(x => x.el?.remove())
    this.#persist()
    if (!this.messages.length) this.#renderChat()
    toast('Answer deleted', 6000, { label: 'Undo', run: () => { this.messages.splice(Math.min(from, this.messages.length), 0, ...removed); this.#persist(); this.#renderChat() } })
  }

  /** 8.9.4: the Flows menu — cash flows and the dissectors. */
  #flowsMenu(anchor) {
    document.querySelector('.popover')?.remove()
    const items = [
      ['reasoning', 'Chain of reasoning', 'Premise → evidence → causes → conclusion — follows the Length setting'],
      ['mechanics', 'Visualize the mechanics', 'What drives what — a picture of the machine, step by step'],
      ['flowcash', 'Cash flows', 'Steps, table, LaTeX and the diagram'],
      ['flowcashm', 'Cash flows (math only)', 'Steps and LaTeX — no picture, faster'],
      ['dissect', 'Formula dissector', 'Every symbol labelled, read left to right, then on numbers'],
      ['dissectex', 'Worked-example dissector', 'Each number labelled, each step explained'],
      ['dissectder', 'Derivation dissector', 'Line by line: what changed and why'],
      ['payoff', 'Payoff dissector', 'Legs, scenarios, break-even, picture'],
      ['dissectarg', 'Argument dissector', 'Claim, steps, hidden assumptions'],
    ]
    const pop = h('div', { class: 'popover menu-pop rich flows-pop', role: 'menu' },
      h('div', { class: 'menu-head' }, 'Flows'),
      items.map(([a, l, hint]) => h('button', { class: 'menu-item rich', onclick: () => { pop.remove(); this.run(a) } }, icon(ACTIONS[a].icon, 16), h('span', { class: 'mi-text' }, h('span', { class: 'mi-label' }, l), h('span', { class: 'mi-hint' }, hint)))))
    MG().append(pop)
    const r = anchor.getBoundingClientRect()
    pop.style.top = Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8) + 'px'
    pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.right - pop.offsetWidth)) + 'px'
    setTimeout(() => document.addEventListener('pointerdown', function close(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close) } }), 0)
  }

  /** 8.9.1: every AI button runs on its own — several answers can be written at the same time. */
  running = new Set()
  get busy() { return this.running.size ? { abort: () => this.stop(), signal: [...this.running][0].signal } : null }
  #begin(ai) {
    const ctrl = new AbortController()
    this.running.add(ctrl); ai.ctrl = ctrl
    this.#sendState()
    return ctrl
  }
  #end(ai) {
    if (ai.ctrl) this.running.delete(ai.ctrl)
    ai.ctrl = null
    this.#sendState()
  }
  #sendState() {
    const stop = this.running.size > 0 && !this.input?.value.trim()
    this.sendBtn.replaceChildren(icon(stop ? 'stop' : 'send')); this.sendBtn.title = stop ? `Stop (${this.running.size} running)` : 'Send'
    this.el?.classList.toggle('ai-running', this.running.size > 0)
  }
  stop() { for (const c of this.running) c.abort(); }

  /** Pictures for what is selected (or the page / the question). */
  async showImages(q = '') {
    const ctx = this.context?.text || ''
    let text = q && !/^(show|göster)/i.test(q) ? q.replace(WANTS_IMAGE, ' ').trim() : ''
    if (!text) text = ctx
    if (!text) { try { text = (await this.app.viewer.getPageText?.())?.text?.slice(0, 1500) || '' } catch {} }
    openImageFinder({ text: text || this.app.book?.title || '', context: `${this.app.book?.title || ''}${ctx && ctx !== text ? '\n' + ctx.slice(0, 800) : ''}`, onNote: (md, title) => this.app.floatNote?.(null, { body: md, label: title }) })
  }

  /** Finished AI answers, for the reading window (each paired with the request that produced it). */
  results() {
    const out = []
    this.messages.forEach((m, i) => {
      if (m.role === 'user' || m.error || !m.display?.trim() || m.status) return
      m.rid ||= 'a' + Math.random().toString(36).slice(2)
      const q = this.messages[i - 1]?.role === 'user' ? this.messages[i - 1].display : ''
      out.push({ id: m.rid, title: m.label || (q ? String(q).slice(0, 80) : 'AI answer'), md: m.display, origin: 'AI panel', icon: 'sparkles' })
    })
    return out
  }

  /** 8.14: what a request is about is fixed the moment you ask — page, chapter, selection. Turning pages later changes nothing. */
  #pin(scope) {
    const v = this.app.viewer, ctx = this.context
    return { ctx, page: this.app.book?.format === 'pdf' ? v?.currentPage : undefined, anchor: (scope === 'lasso' && ctx?.anchor) || v?.currentAnchor?.() || null, source: this.sourceLabel(scope) }
  }
  async #scopeText(scope, question, status = s => this.#status(s), signal = undefined, pin = this.#pin(scope)) {
    const v = this.app.viewer
    if (scope === 'lasso') {
      if (!pin.ctx) throw new AIError('Select something first.')
      return { title: 'Selection', text: pin.ctx.read || pin.ctx.text || '' }
    }
    if (scope === 'page') return v.getPageText(pin.page)
    if (scope === 'pages') {
      const pick = this.app.picked
      if (!pick) throw new AIError('Pick some lessons first (the “Lessons…” button).')
      status('Reading your lessons…')
      const text = await this.app.pickText(pick, status)
      const ctx = await selectionContext(text, { key: `${this.app.book.id}:${hash(pickLabel(pick) + JSON.stringify(pick.pages || pick.sections))}`, question, onProgress: status, signal })
      return { title: pickLabel(pick), text: ctx.text }
    }
    if (scope === 'section') { status('Reading section…'); return v.getSectionInfo(pin.page) }
    const guard = this.app.book.litMode && this.app.book.spoilerGuard !== false
    if (scope === 'sofar' || (scope === 'document' && guard)) {
      status('Reading the book up to here…')
      const so = await this.app.textSoFar(status)
      const ctx = await selectionContext(so.text, { key: `${this.app.book.id}:sofar:${so.key}`, question, onProgress: status, signal })
      return { title: scope === 'sofar' ? so.title : 'Whole book up to here (spoiler guard)', text: ctx.text }
    }
    if (scope === 'quotes') {
      const qs = (await db.quotes(this.app.book.id)).sort((x, y) => (x.anchor?.fraction ?? x.createdAt ?? 0) - (y.anchor?.fraction ?? y.createdAt ?? 0))
      if (!qs.length) throw new AIError('No highlights yet — select a passage and tap a colour (or U to underline), then try again.')
      return { title: `${qs.length} highlights`, text: qs.map((q, i) => `${i + 1}. "${q.text}"${q.label ? ` [${q.label}]` : ''}${q.note ? `\n   My note: ${q.note}` : ''}`).join('\n') }
    }
    status('Reading the course…')
    const ctx = await documentContext(this.app.book.id, v, { question, onProgress: status, signal })
    return { title: 'Whole course', text: ctx.text, mode: ctx.mode }
  }

  #status(s) { const m = this.messages[this.messages.length - 1]; if (m?.statusEl) { m.status = s; m.statusEl.textContent = s } }

  /** Run a reading action on the current scope. */
  #cacheKey(action, scope) {
    if (!settings.cacheAI || ['search'].includes(action)) return null
    const v = this.app.viewer, b = this.app.book.id, lang = action === 'translate' ? ':' + settings.targetLanguage : ':' + settings.answerLanguage
    if (scope === 'page') return `${b}:act:${action}${lang}:${v.pageKey()}`
    if (scope === 'section') return `${b}:act:${action}${lang}:${v.sectionKey()}`
    if (scope === 'document') return this.app.book.litMode && this.app.book.spoilerGuard !== false ? null : `${b}:act:${action}${lang}:doc`
    if (scope === 'sofar' || scope === 'quotes') return null
    if (scope === 'pages' && this.app.picked) return `${b}:act:${action}${lang}:pk${hash(JSON.stringify(this.app.picked.pages || this.app.picked.sections))}`
    if (scope === 'lasso' && this.context?.text && !this.context.image) return `${b}:act:${action}${lang}:l${hash(this.context.text)}`
    return null
  }

  /** Run a reading action on the current scope. */
  /** 8.8.1: “Book › Chapter › Section · p. 12” — so the teacher names the topic and places it in the book. */
  async #whereInBook() {
    const app = this.app, book = app.book
    if (!book) return ''
    let path = []
    try {
      const chapterOf = () => -1, chapterPath = () => []
      const flat = book.tocFlat || []
      const anchor = this.context?.anchor || app.viewer?.currentAnchor?.()
      const i = flat.length ? chapterOf({ anchor, label: app.lastInfo?.section || app.locationLabel?.() || '', chapter: this.context?.anchor ? '' : (app.lastInfo?.section || '') }, flat) : -1
      if (i >= 0) path = chapterPath(flat, i)
    } catch {}
    if (!path.length && app.lastInfo?.section) path = [app.lastInfo.section]
    return [`“${book.title}”${book.author ? ` by ${book.author}` : ''}`, ...path].join(' › ') + (app.locationLabel ? ` · ${app.locationLabel()}` : '')
  }

  async run(action, { scope = this.scope, extra = '', force = false, length = null, prev = null, pair = null } = {}) {
    this.app.openPanel('ai')
    if (action === 'latex' && scope === 'document') return toast('→ LaTeX works on a selection or one lesson')
    if ((action === 'latex' || action === 'ocr') && scope === 'section' && this.app.viewer.sectionRange) return this.#transcribeSection(action)
    if ((action === 'latex' || action === 'ocr') && scope !== 'lasso') scope = 'page'
    const pdf = this.app.book.format === 'pdf'
    if (action === 'graph' || action === 'ocr' || action === 'latex' || (action === 'mathexplain' && (scope === 'lasso' ? !!this.context?.image : pdf && scope === 'page'))) return this.#visual(action, scope, extra)
    const len = NO_LENGTH.has(action) ? null : (length || settings.answerLength || 'medium')
    const tpair = action === 'translate' ? (pair || currentPair()) : null // 8.5: the language pair (Turkish first)
    const akey = (action === 'combo' ? 'combo-' + extra.join('-') : action === 'diagram' ? 'diagram-' + (extra || 'auto') : action === 'translate' ? 'translate-' + tpair.map(x => x || 'auto').join('-') : action) + (len ? '.' + len : '') + (MATH_TOOLS.has(action) || ['teach', 'intuition'].includes(action) || (action === 'explain' && scope === 'lasso' && hasMath(this.context?.text)) ? '~' + MATH_STYLE : '')
    const label = `${action === 'combo' ? extra.map(a => LENSES[a][0]).join(' + ') : action === 'diagram' ? 'Diagram — ' + (DIAGRAM_KINDS.find(k => k[0] === (extra || 'auto'))?.[1] || '') : ACTIONS[action]?.label || action} · ${this.scopeName(scope)}`
    const pin = this.#pin(scope), where = ['teach', 'memorize', 'keyformulas', 'essence', 'reasoning', ...FLOWS].includes(action) ? this.#whereInBook() : null
    await this.#exchange({
      display: label + (action === 'translate' ? ` · ${pairLabel(tpair)}` : ''),
      label, pin, images: scope === 'lasso' ? pin.ctx?.thumbs : null,
      len, relen: len ? (L, md) => this.run(action, { scope, extra, force: true, length: L, prev: md, pair }) : null,
      cacheKey: force || prev ? null : this.#cacheKey(akey, scope),
      storeKey: this.#cacheKey(akey, scope),
      redo: () => this.run(action, { scope, extra, force: true, length: len, pair }),
      build: async (io = {}) => {
        const { title, text } = await this.#scopeText(scope, undefined, io.status, io.signal, pin)
        if (!text?.replace(/\[(p\.|§)\s?\d+\]/g, '').trim()) throw new AIError('Nothing to read here.')
        const ex = action === 'translate' ? translateExtra(tpair) : action === 'define' ? (pin.ctx?.context || '') : where ? await where : extra
        const content = [{ type: 'text', text: actionPrompt(action, scope, clip(text), ex) + (action === 'teach' ? teachLength(len) : action === 'reasoning' ? chainLength(len) : len ? lengthRule(len, prev, action) : '') }]
        if (scope === 'lasso' && pin.ctx?.images?.length) content.unshift(...pin.ctx.images.map(dataURL => ({ type: 'image', dataURL })))
        // 8.8.2: Teach me sees the page itself, so the book's figures can be redrawn and explained
        else if ((['teach', 'memorize', 'keyformulas', 'reasoning', ...FLOWS].includes(action) || (action === 'diagram' && extra === 'cashflow')) && ['page', 'section'].includes(scope) && this.app.viewer?.capturePage) { try { const img = await this.app.viewer.capturePage(pin.page); if (img) content.unshift({ type: 'image', dataURL: img }) } catch {} }
        return { content, excerpt: scope === 'lasso' ? pin.ctx?.text : '', anchor: pin.anchor, sublabel: scope === 'pages' ? undefined : title,
          maxTokens: action === 'teach' ? ({ short: 6000, long: 16000, xl: 20000 }[len] || 12000) : action === 'reasoning' ? (CHAIN_TOKENS[len] || 2500) : len === 'xl' ? 12000 : action === 'memorize' ? 12000 : action === 'keyformulas' ? 10000 : FLOWS.includes(action) ? (action === 'dissectarg' ? 5000 : 10000) : action === 'diagram' && extra === 'cashflow' ? 10000 : ['diagram', 'combo'].includes(action) || len === 'long' ? 8000 : undefined, model: (action === 'translate' && text.length < 4000) || action === 'define' ? settings.fastModel : undefined, webSearch: (action === 'search' || (action === 'teach' && ['long', 'xl'].includes(len))) && settings.webSearch && settings.provider === 'anthropic', continues: action === 'teach' ? 4 : 2,
          onDone: action === 'define' && settings.saveWords ? t => this.app.saveWord?.(pin.ctx?.text || text, t, pin.ctx?.context, pin.anchor) : null }
      },
    })
  }

  async #visual(action, scope, extra) {
    let image = scope === 'lasso' ? this.context?.image : null
    let text = scope === 'lasso' ? this.context?.text || '' : ''
    if (!image) {
      image = await this.app.viewer.capturePage?.()
      if (image || action === 'latex') text = (await this.app.viewer.getPageText()).text
    }
    if (!image && action === 'latex' && text) image = null
    else if (!image) return toast(action === 'graph' ? 'No chart in this lesson. “From image” reads a picture of your own' : 'Add a picture first (From image)')
    const names = { ocr: ['Transcribe this page', 'Transcription (OCR)'], latex: ['Convert to LaTeX', '→ LaTeX'], mathexplain: ['Explain math', 'Explain math'], graph: ['Analyze graph', 'Graph analysis'] }
    const [display, label] = names[action] || [action, action]
    const where = scope === 'lasso' ? 'Selection' : this.app.locationLabel(), pin = this.#pin(scope)
    const pics = scope === 'lasso' && this.context?.images?.length ? this.context.images : image ? [image] : []
    await this.#exchange({ pin,
      display: `${display} · ${where}`, image: scope === 'lasso' ? null : image, images: scope === 'lasso' ? this.context?.thumbs : null, label: `${label} · ${where}`,
      build: async () => ({ figures: image && ['latex', 'ocr'].includes(action) ? pics : null, content: [...pics.map(dataURL => ({ type: 'image', dataURL })), { type: 'text', text: actionPrompt(action, scope, clip(text, 6000), extra) }], excerpt: text.slice(0, 300), anchor: pin.anchor || this.app.viewer.currentAnchor(),
        model: ['ocr', 'latex', 'mathexplain'].includes(action) ? settings.model : undefined, maxTokens: ['ocr', 'latex'].includes(action) ? 8000 : action === 'mathexplain' ? 5000 : undefined }),
    })
  }

  /** Transcribe every page of the current PDF section into Markdown + LaTeX (or plain OCR). */
  async #transcribeSection(action) {
    const r = this.app.viewer.sectionRange()
    const pages = []
    for (let p = r.start; p <= Math.min(r.end, r.start + 59); p++) pages.push(p)
    return this.transcribePages(pages, action, r.title)
  }

  /** Image → Text (OneNote-ready) for any list of PDF pages, one page image at a time. */
  async transcribePages(pages, action = 'latex', title = '') {
    if (!pages?.length) return
    this.app.openPanel('ai')
    const v = this.app.viewer
    const n = pages.length
    const span = pickLabel({ kind: 'pdf', pages })
    const label = `${action === 'latex' ? 'Image → Text' : 'Transcription'} · ${title ? title + ' · ' : ''}${span}`
    if (n > 15) toast(`Converting ${n} pages, one by one — you can stop anytime`, 5000)
    const user = { role: 'user', display: `${action === 'latex' ? 'Convert to OneNote-ready text' : 'Transcribe'}: ${title || span}` }
    const ai = { role: 'assistant', display: '', label, status: '' }
    if (!this.messages.length) this.chatEl.replaceChildren(this.#chatTools())
    this.messages.push(user, ai)
    this.#phoneFocus()
    this.chatEl.append(this.#msgEl(user), this.#msgEl(ai))
    const ctrl = this.#begin(ai)
    const setStatus = t => { ai.status = t; if (ai.statusEl) ai.statusEl.textContent = t }
    try {
      for (const [k, p] of pages.entries()) {
        setStatus(`${v.pageName?.(p) || 'Page ' + (p + 1)} · ${k + 1} of ${n}…`)
        const image = await v.capturePageAt(p)
        const hint = (await v.pageText(p).catch(() => '')) || ''
        const prev = ai.display
        const head = `${prev ? '\n\n---\n\n' : ''}###### [p. ${p + 1}]\n\n`
        const t = await chat([{ role: 'user', content: [{ type: 'image', dataURL: image }, { type: 'text', text: actionPrompt(action, 'page', hint) }] }],
          { system: systemPrompt(this.app.book), model: settings.model, maxTokens: 8000, signal: ctrl.signal,
            onDelta: d => { ai.display = prev + head + d; ai.bodyEl.innerHTML = renderMarkdown(figurePreview(ai.display)); this.#autoscroll() } })
        ai.display = fixMath(prev + head + (hasFigures(t) ? await insertFigures(t, [image]) : t))
      }
      ai.bodyEl.innerHTML = renderMarkdown(ai.display)
      toast(`Done — ${n} page${n === 1 ? '' : 's'}. Use “OneNote” under the result to copy it.`)
    } catch (e) {
      ai.error = true
      ai.display += e.name === 'AbortError' ? '\n\n_Stopped._' : `\n\n**Error:** ${e.message}`
      ai.bodyEl.innerHTML = renderMarkdown(ai.display)
    } finally {
      setStatus('')
      this.#end(ai)
      this.#persist()
    }
  }

  async #analyzeUpload(file) {
    if (!file) return
    this.fileInput.value = ''
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file) })
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight
    c.getContext('2d').drawImage(img, 0, 0)
    const dataURL = canvasToDataURL(c, 1800)
    this.setContext({ kind: 'image', text: '', image: dataURL, anchor: this.app.viewer?.currentAnchor() })
    this.run('graph', { scope: 'lasso' })
  }

  /** Free-form question with the current scope as context. */
  async ask(q = this.input.value.trim(), { length = null, prev = null } = {}) {
    const pics = this.context?.images || []
    if (!q && pics.length) q = t(pics.length > 1 ? 'Explain these pictures, step by step.' : 'Explain this picture, step by step.')
    if (!q) return
    this.input.value = ''; this.input.style.height = 'auto'
    if (!pics.length && WANTS_IMAGE.test(q)) this.showImages(q)
    const scope = this.scope
    const len = length || settings.answerLength || 'medium'
    const pin = this.#pin(scope)
    await this.#exchange({
      display: q, label: `Q&A · ${this.scopeName(scope)}`, pin, images: pin.ctx?.thumbs, len, relen: (L, md) => this.ask(q, { length: L, prev: md }),
      build: async (io = {}) => {
        const { title, text } = await this.#scopeText(scope, q, io.status, io.signal, pin)
        const content = [{ type: 'text', text: `<text source="${escapeHTML(title || scope)}">\n${clip(text)}\n</text>\n\n${scope !== 'lasso' && pics.length ? `<my-pictures>\n${clip(pin.ctx.read)}\n</my-pictures>\n\n` : ''}Question: ${q}${lengthRule(len, prev)}` }]
        if (pics.length) content.unshift(...pics.map(dataURL => ({ type: 'image', dataURL })))
        return { content, maxTokens: len === 'xl' ? 12000 : len === 'long' ? 8000 : undefined, anchor: pin.anchor, excerpt: scope === 'lasso' ? pin.ctx?.text?.slice(0, 600) : '', followUp: true, webSearch: settings.webSearch && settings.provider === 'anthropic' && /\b(search|look up|latest|current|today|news|web)\b/i.test(q) }
      },
    })
  }

  /** 8.15: the same answer again, simpler, or one more example of it. */
  #again(m, kind) {
    if (m.ctrl) return toast('This answer is still being written')
    const name = kind === 'simpler' ? 'Simpler' : 'Another example', about = String(m.label || '').split(' · ')[0]
    return this.#exchange({
      display: name, label: `${name} · ${about}`, pin: { ...this.#pin(this.scope), anchor: m.anchor, source: m.source },
      redo: () => this.#again(m, kind),
      build: async () => ({ content: [{ type: 'text', text: `${m.excerpt ? `The passage this is about:\n<passage>\n${String(m.excerpt).slice(0, 4000)}\n</passage>\n\n` : ''}The answer I have just read:\n<answer>\n${stripPictures(m.orig ?? m.display).slice(0, 12000)}\n</answer>\n\n${AGAIN[kind]}` }], anchor: m.anchor, excerpt: m.excerpt, maxTokens: 5000 }),
    })
  }

  /** Length changed on an answer: rewrite it in its own place. */
  #relen(m, L) {
    if (L === m.len) return
    if (m.ctrl) return toast('This answer is still being written')
    this.#replacing = m
    m.relen(L, m.orig ?? m.display)
  }
  #replacing = null

  async #exchange({ display, image, images, label, build, cacheKey, storeKey, redo, len, relen, pin = this.#pin(this.scope) }) {
    const replace = this.#replacing && this.messages.includes(this.#replacing) ? this.#replacing : null
    this.#replacing = null
    let user = { role: 'user', display, image, images }
    const ai = { role: 'assistant', display: '', label: len ? `${label} · ${len === 'xl' ? 'Extra long' : len[0].toUpperCase() + len.slice(1)}` : label, status: 'Thinking…', id: Math.random().toString(36).slice(2), redo, len, relen,
      // 8.4: the answer remembers where it came from, even if you turn pages while it is written
      source: replace?.source || pin.source, anchor: replace?.anchor || pin.anchor, excerpt: replace?.excerpt || pin.ctx?.text?.slice(0, 600) || '' }
    if (replace) {
      // same question, new length: the new answer takes the old one's place (no new message pair)
      const i = this.messages.indexOf(replace)
      if (this.messages[i - 1]?.role === 'user') user = this.messages[i - 1]
      this.messages.splice(i, 1, ai)
      replace.el.replaceWith(this.#msgEl(ai))
      ai.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    } else {
      if (!this.messages.length) this.chatEl.replaceChildren(this.#chatTools())
      this.messages.push(user, ai)
      this.#phoneFocus()
      if (localStorage.getItem('marginalia.aiAutoFold') !== '0') this.chatEl.querySelectorAll('.msg.ai:not(.closed)').forEach(el => { el.classList.add('closed'); el.querySelector('.msg-fold')?.replaceChildren(icon('chevR', 15)) })
      this.chatEl.append(this.#msgEl(user), this.#msgEl(ai))
      this.#toTop(user.el)
    }
    const ctrl = this.#begin(ai)
    const setStatus = t => { ai.status = t; if (ai.statusEl) ai.statusEl.textContent = t }
    try {
      if (cacheKey) {
        const hit = await db.cacheGet(cacheKey)
        if (hit?.text) {
          ai.display = hit.text; ai.cached = true
          ai.bodyEl.innerHTML = renderMarkdown(hit.text)
          queueMicrotask(() => this.#editable(ai))
          setStatus('')
          ai.el.querySelector('.msg-foot .spacer')?.after(h('span', { class: 'saved-tag', title: 'Saved result — no AI call made' }, 'saved'), h('button', { class: 'icon-btn small regen', 'data-id': ai.id, title: 'Regenerate' }, icon('refresh', 15)))
          return
        }
      }
      const b = await build({ status: setStatus, signal: ctrl.signal })
      if (!replace) { ai.excerpt = b.excerpt; ai.anchor = b.anchor || ai.anchor }
      if (b.sublabel && !ai.label.includes(b.sublabel)) { ai.label = `${ai.label} · ${b.sublabel}`; ai.el.querySelector('.msg-foot .muted').textContent = ai.len && ai.relen ? ai.label.replace(/ · (Short|Medium|Long|Extra long)\b/, '') : ai.label }
      user.api = b.content
      // history: previous exchanges without their big <text> blocks
      const history = []
      if (b.followUp) for (const m of this.messages.slice(0, Math.max(0, this.messages.indexOf(ai) - 1)).slice(-8)) {
        if (!m.display) continue
        history.push({ role: m.role, content: m.role === 'user' ? (typeof m.api === 'object' ? stripText(m.api) : m.display) : (m.orig ?? m.display) })
      }
      setStatus('Thinking…')
      let raf = 0
      const text = await chat([...fixAlternation(history), { role: 'user', content: b.content }], {
        system: systemPrompt(this.app.book), signal: ctrl.signal, model: b.model, webSearch: b.webSearch, maxTokens: b.maxTokens, continues: b.continues,
        onDelta: (t, _d, meta) => {
          ai.display = t
          if (meta?.status) setStatus(meta.status)
          if (!raf) raf = requestAnimationFrame(() => { raf = 0; ai.bodyEl.innerHTML = renderMarkdown(figurePreview(ai.display)); if (ai.display) setStatus(''); this.#autoscroll() })
        },
      })
      if (raf) { cancelAnimationFrame(raf); raf = 0 } // 8.11.0: no late streaming frame over the finished answer
      let final = text
      if (b.figures && hasFigures(text)) { setStatus('Cutting out the figures…'); final = await insertFigures(text, b.figures) }
      ai.display = fixMath(final)
      ai.bodyEl.innerHTML = renderMarkdown(final)
      this.#editable(ai)
      this.#addToc(ai)
      setStatus('')
      if (settings.voiceReply && final) speak(final)
      ai.el?.querySelectorAll('.math-only').forEach(b => { b.hidden = !/\$/.test(final) })
      if (storeKey && final) db.cacheSet(storeKey, { text: final, at: Date.now() }).catch(() => {})
      b.onDone?.(text)
      if (redo) ai.el.querySelector('.msg-foot .spacer')?.after(h('button', { class: 'icon-btn small regen', 'data-id': ai.id, title: 'Regenerate' }, icon('refresh', 15)))
    } catch (e) {
      ai.error = true
      if (e.name === 'AbortError') { ai.display ||= '_Stopped._'; setStatus('') }
      else { ai.display = (ai.display ? ai.display + '\n\n' : '') + `**Error:** ${e.message}`; setStatus('') }
      ai.bodyEl.innerHTML = renderMarkdown(ai.display)
      ai.el.classList.add('error')
    } finally {
      user.api = user.api ? stripImages(user.api) : undefined
      this.#end(ai)
      this.#persist()
    }
  }

  #autoscroll() {
    // answers are read from the top: we keep the start of the new answer in view instead of chasing the bottom
    if (localStorage.getItem('marginalia.aiFollow') !== '1') return this.#updateNav()
    const c = this.chatEl
    if (c.scrollHeight - c.scrollTop - c.clientHeight < 160) c.scrollTo({ top: c.scrollHeight, behavior: 'instant' }) // 8.11.2: no smooth-scroll restarting every frame
  }
  #toTop(el) {
    if (!el) return
    requestAnimationFrame(() => { const c = this.chatEl; c.scrollTop += el.getBoundingClientRect().top - c.getBoundingClientRect().top - 6; this.#updateNav() })
  }
  /** Clickable heading chips at the top of long answers. */
  #addToc(m) {
    const hs = [...m.bodyEl.querySelectorAll('h1, h2, h3')]
    m.el.querySelector('.md-toc')?.remove()
    if (hs.length < 3) return
    m.bodyEl.before(h('div', { class: 'md-toc' }, hs.slice(0, 12).map(x => h('button', { class: 'toc-chip', onclick: () => { m.el.classList.remove('closed'); this.#toTop(x) } }, x.textContent.slice(0, 40)))))
  }
  /** Floating ↑ / ↓ / ⤓ to jump between answers without scrolling. */
  #nav() {
    if (this.navEl) return this.navEl
    const answers = () => [...this.chatEl.querySelectorAll('.msg.user')]
    const cur = () => { const top = this.chatEl.getBoundingClientRect().top + 10; const list = answers(); let i = list.findIndex(el => el.getBoundingClientRect().top > top + 4); return { list, i: i < 0 ? list.length : i } }
    const go = el => { if (!el) return; const ai = el.nextElementSibling; if (ai?.classList.contains('closed')) { ai.classList.remove('closed'); ai.querySelector('.msg-fold')?.replaceChildren(icon('chevD', 15)) } this.#toTop(el) }
    // 8.0.2: folds into one small round button; opens on tap, closes on its own (4 s), on tap outside, or with ×
    const fold = () => { clearTimeout(this.navT); this.navEl?.classList.remove('open') }
    const arm = () => { clearTimeout(this.navT); this.navT = setTimeout(fold, 4000) }
    const toggle = h('button', { class: 'nav-b nav-toggle', title: 'Answer tools: previous / next / newest answer, text size', onclick: e => { e.stopPropagation(); this.navEl.classList.toggle('open'); if (this.navEl.classList.contains('open')) arm() } }, icon('more', 16))
    const close = h('button', { class: 'nav-b nav-x', title: 'Hide this bar (it comes back with new answers)', onclick: e => { e.stopPropagation(); fold(); this.navOff = true; this.#updateNav() } }, icon('x', 14))
    document.addEventListener('pointerdown', e => { if (this.navEl?.classList.contains('open') && !this.navEl.contains(e.target)) fold() }, true)
    this.navEl = h('div', { class: 'ai-nav', onpointerdown: () => arm() },
      toggle,
      h('button', { class: 'nav-b', title: 'Previous answer', onclick: () => { const { list, i } = cur(); go(list[Math.max(0, i - 2)]) } }, icon('chevU', 16)),
      h('button', { class: 'nav-b', title: 'Next answer', onclick: () => { const { list, i } = cur(); go(list[Math.min(list.length - 1, i)]) } }, icon('chevD', 16)),
      h('button', { class: 'nav-b', title: 'Newest answer', onclick: () => { const l = answers(); go(l[l.length - 1]) } }, icon('download', 15)),
      h('button', { class: 'nav-b', title: 'Smaller text', onclick: () => this.#font(-1) }, h('span', { class: 'fw-a' }, 'A')),
      h('button', { class: 'nav-b', title: 'Larger text', onclick: () => this.#font(1) }, h('span', { class: 'fw-a big' }, 'A')),
      close)
    this.chatEl.addEventListener('scroll', () => this.#updateNav(), { passive: true })
    return this.navEl
  }
  #font(d) {
    const v = Math.max(12, Math.min(22, (+localStorage.getItem('marginalia.aiFont') || 14.5) + d))
    localStorage.setItem('marginalia.aiFont', v); this.el.style.setProperty('--ai-font', v + 'px')
  }
  #updateNav() {
    const nav = this.#nav()
    const n = this.chatEl.querySelectorAll('.msg.ai').length
    if (n !== this.navCount) { if (n > (this.navCount || 0)) this.navOff = false; this.navCount = n }
    nav.hidden = !!this.navOff || n < 1 || this.chatEl.scrollHeight <= this.chatEl.clientHeight + 20 || this.el.offsetParent === null
  }
}

const hash = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = (x * 33 ^ s.charCodeAt(i)) >>> 0; return x.toString(36) }
const clip = (t, n = MAX_CTX) => t.length > n ? t.slice(0, n) + '\n[…truncated…]' : t
const stripText = content => content.filter(p => p.type === 'text').map(p => p.text.replace(/<text[\s\S]*?<\/text>/g, '[context omitted]')).join('\n')
const stripImages = content => content.filter(p => p.type === 'text').map(p => ({ type: 'text', text: p.text.length > 6000 ? p.text.replace(/<text[\s\S]*?<\/text>/g, '[context omitted]') : p.text }))
function fixAlternation(msgs) {
  const out = []
  for (const m of msgs) {
    if (!m.content) continue
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += '\n\n' + m.content
    else out.push({ ...m })
  }
  while (out.length && out[0].role !== 'user') out.shift()
  if (out.length && out[out.length - 1].role === 'user') out.pop()
  return out
}
