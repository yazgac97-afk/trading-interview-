// Takes the AI of Marginalia Trader into this app: the same panel, chat window, prompts and answer tools.
// Usage: node vendor.mjs <folder of marginalia-trader>. Only what a course needs differently is changed here, in the open.
import { readFileSync as rd, writeFileSync as wr, mkdirSync, rmSync } from 'fs'
const from = process.argv[2] + '/src/', to = 'src/marginalia/'
const files = `settings.js i18n.js i18n-tr.js styles.css ai/client.js ai/docindex.js ai/plainmath.js ai/prompts.js ai/texfix.js
ui/aipanel.js ui/aitr.js ui/answeredit.js ui/answerrail.js ui/cards.js ui/chatwin.js ui/cites.js ui/clip.js ui/ctxmenu.js ui/diagram.js ui/dom.js ui/drill.js ui/figures.js ui/floatwin.js ui/images.js ui/keysetup.js ui/layers.js ui/mathexport.js ui/mdtidy.js ui/readwin.js ui/voice.js reader/emitter.js`.split(/\s+/)
rmSync(to, { recursive: true, force: true })
const edit = {
  'ui/aipanel.js': [
    ["[['lasso', 'Selection'], ['page', 'This page'], ['pages', 'Pages…'], ['section', 'Chapter'], ['document', 'Whole book']]", "[['lasso', 'Selection'], ['page', 'This lesson'], ['pages', 'Lessons…'], ['section', 'This section'], ['document', 'Whole course']]"],
    ["{ lasso: 'What you selected, lassoed or grabbed', page: 'The page you are on', pages: 'Pick several pages or chapters', section: 'The whole current chapter', document: 'The entire book' }", "{ lasso: 'What you selected in the lesson', page: 'The lesson you are on', pages: 'Pick several lessons', section: 'Every lesson of this section', document: 'Every lesson of this course' }"],
    ["k === 'pages' && pick ? 'Pages ✓'", "k === 'pages' && pick ? 'Lessons ✓'"],
    ["'Selection — the area you picked') : 'Selection — select text or an area first', page: 'This page', pages: pick ? `Pages — ${pickLabel(pick)}` : 'Pages — pick pages or chapters…', section: 'This chapter', document: 'Whole book'", "'Selection — the picture you added') : 'Selection — select text first', page: 'This lesson', pages: pick ? `Lessons — ${pickLabel(pick)}` : 'Lessons — pick them…', section: 'This section', document: 'Whole course'"],
    ["h('span', {}, 'Nothing is selected in the book. '), h('button', { class: 'link small', onclick: () => { this.app.makeRoom(); this.app.toggleSnip(true) } }, 'Select an area')", "h('span', {}, 'Nothing is selected. Select text in the lesson, or press the AI mark on a chart, an example or a question.')"],
    ["'the area you lassoed') : 'select text first'", "'the picture you added') : 'select text first'"],
    ["page: () => this.app.locationLabel?.() || 'the current page'", "page: () => this.app.locationLabel?.() || 'this lesson'"], ["pickLabel(pick) : 'pages you pick'", "pickLabel(pick) : 'lessons you pick'"],
    ["'the current chapter')", "'this section')"], ["document: () => 'the whole book (long books are read in parts)'", "document: () => 'the whole course (it is read in parts)'"],
    ["pick ? 'Change pages' : 'Pick pages'", "pick ? 'Change lessons' : 'Pick lessons'"], ["'Captured image' : 'Lassoed area'", "'Your picture' : 'Selected passage'"],
    ["['Current page', short(b.title), pg]", "['This lesson', pg]"], ["['Current chapter', this.app.lastInfo", "['This section', this.app.lastInfo"], ["'Pages — pick them first'", "'Lessons — pick them first'"], ["['Entire book', short(b.title)]", "['Whole course', short(b.title)]"],
    ["'Lasso tool: circle any passage or graph on the page, then choose what to do with it.'", "'Select any text in the lesson, or press the AI mark on a chart, an example or a question, then choose what to do with it.'"],
    ["h('span', {}, 'Key formulas of this chapter')", "h('span', {}, 'Key formulas of this section')"],
    ["Lasso or select something first.", "Select something first."], ["Pick some pages first (the “Pages…” button).", "Pick some lessons first (the “Lessons…” button)."], ["'Reading your pages…'", "'Reading your lessons…'"], ["status('Reading the book…')", "status('Reading the course…')"], ["title: 'Whole book', text: ctx.text", "title: 'Whole course', text: ctx.text"],
    ["title: pin.ctx.kind === 'selection' ? 'Selection' : 'Lasso'", "title: 'Selection'"],
    ["      mathOnly(iconBtn('function', 'Formula lab — calculate the first formula of this answer', () => this.app.openFormulaLab?.(m.display)), m),\n", ''],
    ["No text found here. Scanned PDF pages have no text layer — use More → “Transcribe page (OCR)” or “Analyze graph”.", "Nothing to read here."],
    ["if (image) text = (await this.app.viewer.getPageText()).text", "if (image || action === 'latex') text = (await this.app.viewer.getPageText()).text"],
    ["No figure found — use the lasso around the graph, or “Image…” to upload a photo", "No chart in this lesson. “From image” reads a picture of your own"], ["'This works on PDF pages, lassoed areas and images'", "'Add a picture first (From image)'"],
    ["const where = scope === 'lasso' ? 'Lasso' : this.app.locationLabel()", "const where = scope === 'lasso' ? 'Selection' : this.app.locationLabel()"],
    ["if ((action === 'latex' || action === 'ocr') && scope === 'pages') return this.app.picked?.kind === 'pdf' ? this.transcribePages(this.app.picked.pages, action) : toast('→ LaTeX of chapters works on PDFs; for e-books use Copy text')", "if ((action === 'latex' || action === 'ocr') && scope !== 'lasso') scope = 'page'"],
    ["toast('→ LaTeX works on a lasso, a page or a section (whole books are too long)')", "toast('→ LaTeX works on a selection or one lesson')"],
    ["title: 'What the AI will read'", "title: 'What the AI will read'"],
    ["if (k === 'apiKey' && !this.messages.length)", "if (k === 'apiKey' && !window.__keyTesting && !this.messages.length)"],
    ["label: m.source || m.label, source: 'AI answer'", "label: m.label || m.source, source: 'AI answer'"], ["c.text ? c.text.slice(0, 220) + (c.text.length > 220 ? '…' : '')", "c.text ? (x => x.slice(0, 220) + (x.length > 220 ? '…' : ''))(c.label || c.text)"],
    ["k === 'image' ? 'Your picture' : 'Selected passage', short(b.title), where]", "k === 'image' ? 'Your picture' : 'Selected passage', where]"],
    ["`${this.app.book.id}:chat`", "'tm:chat'"],
    ["const { chapterOf, chapterPath } = await import('./chapters.js')", "const chapterOf = () => -1, chapterPath = () => []"],
  ],
  'ui/chatwin.js': [
    ["'Message Marginalia…'", "'Write a message…'"], ["`Chat about ${opts.source || 'this book'} — ask anything. To ask about a passage, select it and choose “Chat about this”.`", "`Chat about ${opts.source || 'this course'} — ask anything. To ask about a passage, select it and choose “Chat”.`"],
    ["title: 'Open the passage in the book'", "title: 'Open the passage in the lesson'"], ["'Show in book'", "'Show in the lesson'"], ["`The page I am reading now, for context:\\n<page>", "`The lesson I am reading now, for context:\\n<page>"],
    ["opts.source || 'this book', 46", "opts.source || 'this course', 46"], ["Here is what I have selected / open in the book right now.", "Here is what I have selected / open in the course right now."],
    ["settings.saveWords !== false", "settings.saveWords === true"], ["const { saveWord } = await import('./words.js'); await saveWord({ word: this.text, definition: md, context: this.opts.context || '', book: this.opts.book || null }); toast('Saved to your vocabulary')", ''],
  ],
  'ui/cards.js': [["${cards.length} flashcards added — review them in Daily review", "${cards.length} flashcards added — they come up in Review"], ["for spaced repetition (Daily review)", "for spaced repetition (Review)"], ["if (ONENOTE && kind === 'card') import('../onenote/study.js').then(S => S.cardGraded(c, g)).catch(() => {})", '']],
  'ui/drill.js': [],
  'ui/clip.js': [["const { insertToOneNote } = await import('../onenote/send.js')", 'const insertToOneNote = null'], ["return (await import('@capacitor/clipboard')).Clipboard", 'return globalThis.TMClipboard || null']],
  'ui/voice.js': [["import { registerPlugin } from '@capacitor/core'", "const registerPlugin = name => globalThis.TMPlugins?.[name] || null"], ["writes into the box and Marginalia sends it when you stop", "writes into the box and it is sent when you stop"]],
  'ui/floatwin.js': [['detachable = true', 'detachable = false']],
  // a refused key is not kept, and the card with the reason stays
  'ui/keysetup.js': [["    settings.apiKey = v\n    if (!test) return", "    const old = settings.apiKey; window.__keyTesting = true; settings.apiKey = v\n    if (!test) { window.__keyTesting = false; return }"], ["status.className = 'key-status err'\n      status.textContent = /401", "if (/401|invalid|authentication/i.test(e.message)) settings.apiKey = old || ''\n      status.className = 'key-status err'\n      status.textContent = /401"], ["'One key unlocks summaries, lasso, translation, graph analysis and chat.'", "'The same key you use in Marginalia. One key unlocks explanations, translation, flashcards and chat.'"], ["(set the base URL in Settings → AI)", "(set the address in Settings)"]],
  'ui/cites.js': [["toast('Open the book first — then the source opens there')", "toast('Open a lesson first')"]],
  'ui/images.js': [], 'ui/ctxmenu.js': [["installContextMenu(getProvider) {\n  provider = () => getProvider() || {}\n", "installContextMenu(getProvider) {\n  provider = () => getProvider() || {}\n"]],
  'ai/prompts.js': [["You are the built-in reading assistant of Marginalia, an e-book reader.\nThe reader is studying", "You are the built-in tutor of Trader Math Course, an interactive course app for quantitative trading interviews.\nThe student is studying"], ["page: 'the current page', section: 'the current section/chapter', document: 'the whole document'", "page: 'this lesson', section: 'this section of the course', document: 'the whole course'"], ["such as [p. 12] (PDF page) or [§3] (section)", "such as [§3] (lesson 3 of the course)"], ["the forward premium puzzle [p. 12].", "the Kelly fraction is p minus q over b [§3]."], ["This is a mathematics / quantitative-finance book.", "This is a mathematics / quantitative-finance course."]],
  'i18n.js': [["(This page|This section|Selection|Lasso|Whole book)$/", "(This lesson|This section|Selection|Whole course|Lessons)$/"], ["    [/^Explain all (\\d+)$/", "    [/^(.+?) · (This lesson|This section|Selection|Whole course|Lessons) · (.+)$/, m => `${t(m[1])} · ${t(m[2])} · ${m[3]}`],\n    [/^Explain all (\\d+)$/"], ["(Current page|Current chapter|Selected passage|Lassoed area|Captured image|Entire book)", "(This lesson|This section|Selected passage|Your picture|Whole course|Lessons)"], ["import TR from './i18n-tr.js'", "import TR from './i18n-tr.js'\nimport MORE from '../app/ai-tr.js'"], ["export const uiLang = () => localStorage.getItem(KEY) || 'en'", "export const uiLang = () => globalThis.tmLang?.() || 'en'"], ["installI18n(doc = document) {", "installI18n(doc = document, host = doc.body) {"], ["  doc.documentElement.lang = l\n  walk(doc.body)", '  walk(host)'], ["mo.observe(doc.body,", 'mo.observe(host,'], ["const DICT = { tr: TR }", "const DICT = { tr: { ...TR, ...MORE } }"]],
  'settings.js': [["model: 'claude-sonnet-5-5',", "model: 'claude-sonnet-5-5',"], ["saveWords: true,", 'saveWords: false,'], ["['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5', 'claude-fable-5-2']", "['claude-sonnet-5-5', 'claude-sonnet-5-6', 'claude-opus-5-5', 'claude-opus-5-6', 'claude-haiku-5-5', 'claude-fable-5-2']"]],
}
for (const f of files) {
  let s = rd(from + f, 'utf8')
  for (const [a, b] of edit[f] || []) { const n = s.split(a).length - 1; if (!n) throw new Error(`${f}: not found: ${a.slice(0, 90)}`); s = s.replaceAll(a, b) }
  // storage, phone / Windows functions and the lesson picker are this app's own (src/ai)
  if (f.endsWith('.js')) s = s.replace(/'\.\.\/(platform|db|edition)\.js'/g, "'../../ai/$1.js'").replace("'./pagepicker.js'", "'../../ai/picker.js'").replace("'../onenote/study.js'", "'../../ai/edition.js'").replace(/\bdocument\.body\.(append|appendChild)\(/g, 'MG().$1(').replace(/\bdoc\.body\.append\(/g, ';(doc === document ? MG() : doc.body).append(')
  mkdirSync(to + f.split('/').slice(0, -1).join('/'), { recursive: true }); wr(to + f, s)
}
wr(to + 'FROM.md', `The AI of Marginalia Trader ${JSON.parse(rd(process.argv[2] + '/package.json')).version}, taken over with vendor.mjs. Change vendor.mjs, not these files.\n`)
console.log(files.length, 'files')
