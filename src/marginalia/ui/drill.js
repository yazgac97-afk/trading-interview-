// 8.8.5: Formula recall drill — learn each formula piece by piece, then write it from memory,
// then fill the gaps, until every formula sticks. Data comes from the ```drill block of "Memorize the formulas".
import { h, icon, toast, renderMarkdown, modal } from './dom.js'
import { db, uid } from '../../ai/db.js'
import { t } from '../i18n.js'
import { ONENOTE } from '../../ai/edition.js'

/** Parse the JSON of a ```drill block (tolerant of single backslashes the model forgot to double). */
export function parseDrill(raw) {
  const src = String(raw || '').trim()
  const tryParse = s => { try { const v = JSON.parse(s); return Array.isArray(v) ? v : null } catch { return null } }
  let arr = tryParse(src)
  if (!arr) arr = tryParse(src.replace(/\\(?![\\"\/bfnrtu])/g, '\\\\'))           // \frac → \\frac
  if (!arr) arr = tryParse(src.replace(/\\/g, '\\\\').replace(/\\\\\\\\/g, '\\\\').replace(/\\\\"/g, '\\"'))
  if (!arr) return null
  return arr.filter(f => f && f.formula).map(f => ({
    name: String(f.name || 'Formula'), where: String(f.where || ''), formula: String(f.formula).replace(/^\$+|\$+$/g, '').trim(),
    parts: Array.isArray(f.parts) ? f.parts.filter(p => p && p.part).map(p => ({ part: String(p.part), meaning: String(p.meaning || '') })) : [],
    hook: String(f.hook || ''), check: String(f.check || ''),
    cloze: Array.isArray(f.cloze) ? f.cloze.filter(c => c && c.q && c.a).map(c => ({ q: String(c.q), a: String(c.a) })) : [],
  }))
}

const tex = (t, display = true) => h('div', { class: 'md dr-tex' + (display ? '' : ' inline'), html: renderMarkdown(display ? `$$${t}$$` : `$${t}$`) })
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

/** Open the drill. items = parsed formulas. */
export function openDrill(items, { onlyIdx = null } = {}) {
  if (!items?.length) return toast('No formulas to drill')
  const idx = onlyIdx || items.map((_, i) => i)
  // Stage 1: learn → recall each formula right away. Stage 2: mixed gaps + recall, shuffled.
  const queue = []
  for (const i of idx) { if (!onlyIdx) queue.push({ type: 'learn', i }); queue.push({ type: 'recall', i }) }
  const mixed = []
  for (const i of idx) { items[i].cloze.forEach((_, k) => mixed.push({ type: 'cloze', i, k })); mixed.push({ type: 'recall', i, late: true }) }
  queue.push(...shuffle(mixed))
  const total0 = queue.length
  const score = items.map(() => ({ ok: 0, miss: 0 }))
  let pos = 0, done = 0

  const stage = h('div', { class: 'dr-stage' })
  const bar = h('div', { class: 'dr-bar' }, h('i'))
  const count = h('span', { class: 'muted small' })
  const body = h('div', { class: 'drill' }, h('div', { class: 'dr-top' }, bar, count), stage)
  const m = modal({ title: 'Memorize the formulas', body, wide: true, onClose: () => document.removeEventListener('keydown', onKey) })
  m.el.querySelector('.modal').classList.add('drill-modal')

  let keys = {}
  function onKey(e) {
    if (!body.isConnected) return document.removeEventListener('keydown', onKey)
    if (e.target.closest?.('input, textarea') && e.key !== 'Enter') return
    if (e.target.closest?.('textarea') && e.key === 'Enter' && !e.ctrlKey) return
    const f = keys[e.key === ' ' ? 'Enter' : e.key]
    if (f) { e.preventDefault(); f() }
  }
  document.addEventListener('keydown', onKey)

  const head = (it, kind) => h('div', { class: 'dr-head' },
    h('span', { class: 'dr-kind ' + kind }, { learn: 'Learn', recall: 'Write it from memory', cloze: 'Fill the gap' }[kind]),
    h('b', { class: 'no-i18n dr-name' }, it.name), it.where ? h('span', { class: 'muted small no-i18n' }, it.where) : null)

  const grade = ok => {
    const t = queue[pos]
    score[t.i][ok ? 'ok' : 'miss']++
    if (!ok) { // comes back a few cards later (and the whole formula once more after a missed gap)
      const at = Math.min(queue.length, pos + 3)
      queue.splice(at, 0, { ...t })
      if (t.type === 'cloze') queue.splice(Math.min(queue.length, at + 2), 0, { type: 'recall', i: t.i })
    }
    done++; pos++; render()
  }
  const gradeRow = () => h('div', { class: 'dr-grade' },
    h('button', { class: 'btn dr-no', onclick: () => grade(false) }, icon('refresh', 15), h('span', {}, ' Not yet'), h('kbd', {}, '2')),
    h('button', { class: 'btn primary dr-yes', onclick: () => grade(true) }, icon('check', 15), h('span', {}, ' I had it'), h('kbd', {}, '1')))

  function partsTable(it) {
    if (!it.parts.length) return null
    return h('table', { class: 'dr-parts no-i18n' }, h('tbody', {}, it.parts.map(p => h('tr', {}, h('td', {}, tex(p.part, false)), h('td', {}, p.meaning)))))
  }
  const hooks = it => h('div', { class: 'dr-hooks no-i18n' },
    it.hook ? h('div', {}, h('b', { class: 'dr-lab' }, t('Picture') + ':'), h('span', {}, it.hook)) : null,
    it.check ? h('div', {}, h('b', { class: 'dr-lab' }, t('Check') + ':'), h('span', {}, it.check)) : null)

  function render() {
    keys = {}
    const left = queue.length - pos
    bar.firstChild.style.width = `${Math.round(100 * pos / Math.max(1, queue.length))}%`
    count.textContent = left ? `${pos + 1} / ${queue.length}` : ''
    if (pos >= queue.length) return finish()
    const t = queue[pos], it = items[t.i]
    if (t.type === 'learn') {
      const go = () => { done++; pos++; render() }
      keys.Enter = go
      stage.replaceChildren(h('div', { class: 'dr-card' }, head(it, 'learn'), tex(it.formula), partsTable(it), hooks(it),
        h('p', { class: 'muted small' }, 'Read each piece out loud, look at the picture, then cover it and test yourself.'),
        h('div', { class: 'dr-grade' }, h('button', { class: 'btn primary', onclick: go }, 'Got it — test me', h('kbd', {}, 'Enter')))))
      return
    }
    const ta = h('textarea', { class: 'input dr-write', rows: 2, placeholder: t.type === 'cloze' ? 'The missing piece (optional — or say it out loud)' : 'Write it here or on paper (LaTeX or plain, as you like)' })
    const answer = h('div', { class: 'dr-answer', hidden: true })
    const show = h('button', { class: 'btn primary dr-show', onclick: () => reveal() }, 'Show the answer', h('kbd', {}, 'Enter'))
    const reveal = () => {
      if (!answer.hidden) return
      answer.hidden = false; show.remove()
      if (ta.value.trim()) answer.prepend(h('div', { class: 'dr-mine' }, h('span', { class: 'muted small' }, 'You wrote: '), tex(ta.value.replace(/^\$+|\$+$/g, ''), false)))
      keys = { '1': () => grade(true), '2': () => grade(false) }
    }
    keys.Enter = reveal
    if (t.type === 'recall') {
      answer.append(tex(it.formula), hooks(it), gradeRow())
      stage.replaceChildren(h('div', { class: 'dr-card' }, head(it, 'recall'),
        h('p', { class: 'dr-ask' }, t.late ? 'Once more, without looking:' : 'Cover the screen in your mind and write the whole formula.'), ta, show, answer))
    } else {
      const c = it.cloze[t.k]
      answer.append(h('div', { class: 'dr-gap-a' }, h('span', { class: 'muted small' }, 'Missing piece: '), tex(c.a, false)), tex(it.formula), gradeRow())
      stage.replaceChildren(h('div', { class: 'dr-card' }, head(it, 'cloze'), tex(c.q), ta, show, answer))
    }
    setTimeout(() => ta.focus({ preventScroll: true }), 30)
  }

  function finish() {
    bar.firstChild.style.width = '100%'
    const missed = items.map((_, i) => i).filter(i => idx.includes(i) && score[i].miss > 0)
    // 8.9.2 OneNote: formulas you could not recall go on the chapter's revision list (and into Daily review)
    if (ONENOTE && missed.length) missedToOneNote(missed.map(i => items[i])).catch(e => console.warn(e))
    keys = { Enter: () => m.close() }
    stage.replaceChildren(h('div', { class: 'dr-card dr-end' },
      h('h3', {}, missed.length ? 'Done — a few need another round' : 'Done — every formula from memory'),
      h('table', { class: 'dr-score' }, h('tbody', {}, idx.map(i => h('tr', {},
        h('td', { class: score[i].miss ? 'dr-again' : 'dr-ok' }, icon(score[i].miss ? 'refresh' : 'check', 15)), h('td', { class: 'no-i18n' }, items[i].name), h('td', {}, tex(items[i].formula, false)),
        h('td', { class: 'muted small' }, `${score[i].ok}✓ ${score[i].miss}✗`))))),
      h('p', { class: 'muted small' }, 'Memory lasts when you come back: add them to Daily review and they return tomorrow, then in a few days, then in a week.'),
      h('div', { class: 'dr-grade' },
        missed.length ? h('button', { class: 'btn', onclick: () => { m.close(); openDrill(items, { onlyIdx: missed }) } }, icon('refresh', 15), ` Again — the ${missed.length} I missed`) : null,
        h('button', { class: 'btn', onclick: () => { m.close(); openDrill(items) } }, 'Start over'),
        h('button', { class: 'btn primary', onclick: async () => { await addDrillCards(items); m.close() } }, icon('cards', 15), ' Add to Daily review'))))
  }
  render()
  void total0
}

async function missedToOneNote(list) {
  const r = window.marginalia?.reader
  if (!r?.book?.onenoteBook?.sectionId) return
  const all = await db.cards()
  const now = Date.now(), cards = []
  for (const f of list) {
    const front = `Write from memory: **${f.name}**${f.where ? `\n\n_${f.where}_` : ''}`
    let c = all.find(x => x.front === front)
    if (!c) { c = { id: uid(), front, back: `$$${f.formula}$$${f.hook ? `\n\n**Picture:** ${f.hook}` : ''}`, source: 'Memorize the formulas', bookId: r.book.id, bookTitle: r.book.title, anchor: r.viewer?.currentAnchor?.() || null, chapter: r.lastInfo?.section || '', excerpt: f.formula, createdAt: now, due: now, interval: 0, ease: 2.5, reps: 0 }; await db.putCard(c) }
    cards.push(c)
  }
  const S = await import('../../ai/edition.js')
  const n = await S.addRevision(cards, { quiet: true })
  if (n) toast(`${n} formula${n === 1 ? '' : 's'} you missed → OneNote revision list + Daily review`, 6000)
}

/** The drill as flashcards in Daily review (no AI call): whole formula + each gap. */
export async function addDrillCards(items) {
  if (!items?.length) return
  const book = window.marginalia?.reader?.book || null
  const now = Date.now()
  const base = { source: 'Memorize the formulas', bookId: book?.id || null, bookTitle: book?.title || '', anchor: window.marginalia?.reader?.viewer?.currentAnchor?.() || null, createdAt: now, due: now, interval: 0, ease: 2.5, reps: 0 }
  const existing = new Set((await db.cards().catch(() => [])).map(c => c.front))
  let n = 0
  for (const f of items) {
    const cards = [{ front: `Write from memory: **${f.name}**${f.where ? `\n\n_${f.where}_` : ''}`, back: `$$${f.formula}$$${f.hook ? `\n\n**Picture:** ${f.hook}` : ''}${f.check ? `\n\n**Check:** ${f.check}` : ''}` },
      ...f.cloze.map(c => ({ front: `**${f.name}** — fill the gap:\n\n$$${c.q}$$`, back: `$$${c.a}$$\n\n$$${f.formula}$$` }))]
    for (const c of cards) { if (existing.has(c.front)) continue; await db.putCard({ id: uid(), ...base, ...c, excerpt: f.formula }); n++ }
  }
  toast(n ? `${n} cards added — they come back in Daily review` : 'These formulas are already in Daily review')
}
