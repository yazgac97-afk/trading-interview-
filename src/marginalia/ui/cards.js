// Flashcards with spaced repetition (SM-2 style), made by AI from highlights, AI answers or any text —
// plus the Daily review: due cards + due vocabulary + five highlights of the day.
import { h, icon, iconBtn, toast, renderMarkdown, confirmBox, modal } from './dom.js'
import { db, uid } from '../../ai/db.js'
import { chat } from '../ai/client.js'
import { settings, hasKey } from '../settings.js'
import { saveTextFile } from '../../ai/platform.js'
import { ONENOTE } from '../../ai/edition.js'

const DAY = 86400000
export function schedule(c, grade) { // 0 again, 1 hard, 2 good, 3 easy
  c.ease ??= 2.5; c.reps ??= 0; c.interval ??= 0
  if (grade === 0) { c.interval = 0; c.reps = 0; c.lapses = (c.lapses || 0) + 1; c.ease = Math.max(1.3, c.ease - 0.2); c.due = Date.now() + 10 * 60000 }
  else {
    c.reps++
    c.ease = Math.max(1.3, c.ease + (grade === 3 ? 0.15 : grade === 1 ? -0.15 : 0))
    c.interval = c.reps === 1 ? (grade === 3 ? 3 : 1) : c.reps === 2 ? (grade === 3 ? 7 : grade === 1 ? 3 : 4) : Math.round(c.interval * c.ease * (grade === 1 ? 0.7 : grade === 3 ? 1.3 : 1))
    c.due = Date.now() + c.interval * DAY
  }
  c.lastReview = Date.now()
}
const nextLabel = (c, g) => { const x = { ...c }; schedule(x, g); const d = (x.due - Date.now()) / DAY; return d < 0.02 ? '10 min' : d < 1 ? `${Math.round(d * 24)} h` : `${Math.round(d)} d` }

/** AI → flashcards. Returns the saved cards. */
export async function makeCards({ text, context = '', source = '', book = null, anchor = null, n = null, quiet = false }) {
  if (!hasKey()) { toast('Add your API key first (the key button in the top bar)'); return [] }
  text = String(text || '').trim()
  if (!text) return []
  const count = n || Math.max(2, Math.min(12, Math.round(text.length / 450)))
  const lang = settings.answerLanguage === 'Auto' ? 'the language of the text' : settings.answerLanguage
  if (!quiet) toast(`Making flashcards…`, 4000)
  const out = await chat([{ role: 'user', content: `Make ${count} high-quality flashcards for spaced repetition from this:\n<text>\n${text.slice(0, 12000)}\n</text>${context ? `\nContext (for meaning only): ${context.slice(0, 1500)}` : ''}\n\nRules:\n- One idea per card: definitions, formulas, numbers, causes → effects, key arguments, names.\n- front: a precise question (or a sentence with ____ to fill). back: the answer in at most 3 short lines; formulas in LaTeX ($…$).\n- No trivia, no duplicates; cards must make sense on their own.\n- Language: ${lang}.\nReply with ONLY a JSON array: [{"front":"…","back":"…"}]` }],
    { model: settings.model, maxTokens: 3000, system: 'You write excellent Anki flashcards. Reply with JSON only.' })
  let arr = []
  try { arr = JSON.parse(out.match(/\[[\s\S]*\]/)?.[0] || '[]') } catch {}
  const now = Date.now()
  const cards = arr.filter(x => x?.front && x?.back).slice(0, 20).map(x => ({
    id: uid(), front: String(x.front).trim(), back: String(x.back).trim(), source, excerpt: text.slice(0, 400),
    bookId: book?.id || null, bookTitle: book?.title || '', anchor, createdAt: now, due: now, interval: 0, ease: 2.5, reps: 0,
  }))
  for (const c of cards) await db.putCard(c)
  if (!quiet) toast(cards.length ? `${cards.length} flashcards added — they come up in Review` : 'Could not make cards from this — try a longer passage')
  return cards
}

/** A small "Cards" button for any text (AI answer, highlight, topic result). */
export const cardsButton = (get, label = 'Cards') => h('button', { class: 'mini-btn cards-btn', title: 'Make flashcards from this for spaced repetition (Review)', onclick: async e => {
  const b = e.currentTarget; b.disabled = true
  try { await makeCards(get()) } catch (err) { toast(err.message) } finally { b.disabled = false }
} }, icon('cards', 13), ' ', label)

// ---------------------------------------------------------------- highlights of the day
function seeded(seed) { let x = seed % 2147483647; return () => (x = x * 16807 % 2147483647) / 2147483647 }
export async function todaysHighlights(n = 5) {
  const quotes = (await db.quotes()).filter(q => q.text)
  const day = Math.floor(Date.now() / DAY)
  const rnd = seeded(day * 7919 + 13)
  return quotes.map(q => ({ q, w: rnd() + Math.min(1, (Date.now() - (q.createdAt || 0)) / (60 * DAY)) * 0.6 })).sort((a, b) => b.w - a.w).slice(0, n).map(x => x.q)
}

export async function dueCounts() {
  const now = Date.now()
  const [cards, words] = await Promise.all([db.cards(), db.words()])
  return { cards: cards.filter(c => (c.due || 0) <= now).length, words: words.filter(w => (w.due || 0) <= now).length, total: cards.length }
}

const nextDueText = (cards, words) => {
  const next = Math.min(...[...cards, ...words].map(x => x.due || Infinity).filter(d => d > Date.now()))
  if (!isFinite(next)) return 'Nothing to review yet — make flashcards or look up words.'
  const d = Math.ceil((next - Date.now()) / 864e5)
  return d <= 1 ? 'Next items are due tomorrow.' : `Next items are due in ${d} days.`
}
// ---------------------------------------------------------------- Daily review screen
export async function reviewScreen(shell) {
  const body = h('div', { class: 'review-body' })
  const show = async view => {
    const [cards, words, hl] = await Promise.all([db.cards(), db.words(), todaysHighlights()])
    const now = Date.now()
    const dueCards = cards.filter(c => (c.due || 0) <= now), dueWords = words.filter(w => (w.due || 0) <= now)
    if (view === 'cards') return body.replaceChildren(await cardList(shell, () => show('home')))
    body.replaceChildren(
      h('div', { class: 'review-hero' },
        h('div', { class: 'rv-stat' }, h('b', {}, String(dueCards.length)), h('span', {}, 'cards due')),
        h('div', { class: 'rv-stat' }, h('b', {}, String(dueWords.length)), h('span', {}, 'words due')),
        h('div', { class: 'rv-stat' }, h('b', {}, String(cards.length)), h('span', {}, 'cards in total')),
        h('div', { class: 'spacer' }),
        h('button', { class: 'btn primary big', disabled: !dueCards.length && !dueWords.length, onclick: () => runSession(shell, [...dueCards.map(c => ({ kind: 'card', c })), ...dueWords.map(w => ({ kind: 'word', c: w }))], () => show('home'), body) }, icon('cards', 18), dueCards.length + dueWords.length ? ` Start review · ${dueCards.length + dueWords.length} due` : ' All caught up ✓'),
        !dueCards.length && !dueWords.length ? h('span', { class: 'muted small rv-none' }, nextDueText(cards, words)) : null,
        h('button', { class: 'btn', onclick: () => show('cards') }, icon('list', 16), ' All flashcards')),
      h('h3', { class: 'rv-h' }, icon('quote', 16), ' Today’s highlights'),
      hl.length ? h('div', { class: 'rv-hl' }, hl.map(q => h('div', { class: `card rv-hl-card qc-${q.color || 'yellow'}` },
        h('blockquote', { class: 'quote-big' }, q.text),
        h('div', { class: 'muted small' }, `— ${q.bookTitle || ''}${q.label ? ' · ' + q.label : ''}`),
        q.note ? h('div', { class: 'md quote-note', html: renderMarkdown(q.note) }) : null,
        h('div', { class: 'row' },
          h('button', { class: 'btn small', onclick: () => shell.openBook(q.bookId, q.anchor) }, icon('book', 14), ' Open in book'),
          cardsButton(() => ({ text: q.text + (q.note ? `\nMy note: ${q.note}` : ''), book: { id: q.bookId, title: q.bookTitle }, anchor: q.anchor, source: 'highlight', n: 2 }), 'Make cards')))))
        : h('p', { class: 'muted' }, 'Highlight passages while reading — five of them come back here every day.'),
      h('p', { class: 'muted small rv-tip' }, 'Flashcards: tap “Cards” under any AI answer, in the highlight menu, or in the right-click / selection menu. Words you look up come back here too.'))
  }
  await show('home')
  return h('div', { class: 'screen words review-screen' },
    h('header', { class: 'topbar' }, iconBtn('back', 'Back', () => shell.showLibrary()), h('h2', {}, 'Daily review'), h('div', { class: 'spacer' })),
    h('div', { class: 'quotes-lib-body' }, body))
}

function runSession(shell, queue, done, host) {
  queue.sort(() => Math.random() - 0.5)
  let i = 0, right = 0
  const stage = h('div', { class: 'review-stage' })
  host.replaceChildren(stage)
  const next = () => {
    if (i >= queue.length) {
      stage.replaceChildren(h('div', { class: 'empty big' }, h('h3', {}, 'Session complete'), h('p', { class: 'muted' }, `${queue.length} reviewed · ${right} remembered`),
        h('button', { class: 'btn primary', onclick: done }, 'Back')))
      return
    }
    const { kind, c } = queue[i]
    const front = kind === 'card' ? c.front : (c.display || c.word)
    const back = kind === 'card' ? c.back : c.definition
    const grade = async g => {
      schedule(c, g); if (g) right++
      await (kind === 'card' ? db.putCard(c) : db.putWord(c)); i++; next()
      // 8.9.2 OneNote: "Again" puts the card on its chapter's revision list, a good answer ticks it off there
      
    }
    const backEl = h('div', { class: 'flash-back', hidden: true },
      h('div', { class: 'md', html: renderMarkdown(back || '') }),
      kind === 'word' && c.context ? h('blockquote', { class: 'excerpt' }, c.context) : null,
      h('div', { class: 'grade-row' }, [['Again', 0], ['Hard', 1], ['Good', 2], ['Easy', 3]].map(([l, g]) =>
        h('button', { class: 'btn grade-' + g + (g === 2 ? ' primary' : ''), onclick: () => grade(g) }, h('span', {}, l), h('small', {}, nextLabel(c, g))))))
    const reveal = h('button', { class: 'btn primary big', onclick: () => { backEl.hidden = false; reveal.remove() } }, 'Show answer')
    stage.replaceChildren(h('div', { class: 'flashcard' },
      h('div', { class: 'row' }, h('span', { class: 'muted small' }, `${i + 1} / ${queue.length} · ${kind === 'card' ? (c.bookTitle || 'Flashcard') : 'Word'}`), h('div', { class: 'spacer' }),
        kind === 'card' && c.bookId ? h('button', { class: 'link small', onclick: () => shell.openBook(c.bookId, c.anchor) }, 'Open in book') : null),
      h('div', { class: 'flash-front md', html: renderMarkdown(front || '') }),
      reveal, backEl))
    const key = e => { if (!stage.isConnected) return document.removeEventListener('keydown', key); if (e.target.closest?.('input, textarea')) return; if (e.key === ' ' && reveal.isConnected) { e.preventDefault(); reveal.click() } else if (!backEl.hidden && '1234'.includes(e.key)) { document.removeEventListener('keydown', key); grade(+e.key - 1) } }
    document.addEventListener('keydown', key)
  }
  next()
}

async function cardList(shell, back) {
  const list = h('div', { class: 'words-list' })
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Search flashcards…' })
  const deckSel = h('select', { class: 'mini-select' })
  const render = async () => {
    const all = await db.cards()
    const decks = [...new Map(all.map(c => [c.bookId || '-', c.bookTitle || 'No book'])).entries()]
    const cur = deckSel.value
    deckSel.replaceChildren(h('option', { value: '' }, `All decks (${all.length})`), ...decks.map(([id, t]) => h('option', { value: id, selected: id === cur }, `${t} (${all.filter(c => (c.bookId || '-') === id).length})`)))
    const q = search.value.trim().toLowerCase()
    const f = all.filter(c => (!deckSel.value || (c.bookId || '-') === deckSel.value) && (!q || (c.front + ' ' + c.back).toLowerCase().includes(q)))
    list.replaceChildren(...(f.length ? f.map(c => h('div', { class: 'card fc-row' },
      h('div', { class: 'fc-front md', html: renderMarkdown(c.front) }),
      h('div', { class: 'fc-back md', html: renderMarkdown(c.back) }),
      h('div', { class: 'card-foot' }, h('span', { class: 'muted small' }, `${c.bookTitle || ''} · ${(c.due || 0) <= Date.now() ? 'due now' : 'next ' + new Date(c.due).toLocaleDateString()}`), h('div', { class: 'spacer' }),
        iconBtn('edit', 'Edit', () => editCard(c, render)),
        iconBtn('trash', 'Delete', async () => { if (await confirmBox('Delete flashcard?', c.front.slice(0, 80))) { await db.deleteCard(c.id); render() } }))))
      : [h('div', { class: 'empty' }, h('p', {}, 'No flashcards yet.'), h('p', { class: 'muted small' }, 'Tap “Cards” under an AI answer or in the highlight menu.'))]))
  }
  search.addEventListener('input', render); deckSel.addEventListener('change', render)
  await render()
  return h('div', { class: 'col' },
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: back }, icon('back', 14), ' Back'), search, deckSel, h('div', { class: 'spacer' }),
      h('button', { class: 'btn', onclick: () => editCard({ id: uid(), front: '', back: '', createdAt: Date.now(), due: Date.now(), interval: 0, ease: 2.5, reps: 0 }, render) }, icon('plus', 14), ' New card'),
      iconBtn('download', 'Export for Anki (CSV)', async () => {
        const all = await db.cards(); const esc = s => `"${String(s || '').replace(/"/g, '""')}"`
        await saveTextFile('marginalia-flashcards.csv', all.map(c => [esc(c.front), esc(c.back), esc(c.bookTitle)].join(',')).join('\n'), 'text/csv')
      })),
    list)
}

function editCard(c, done) {
  const f = h('textarea', { class: 'input', rows: 3, placeholder: 'Front (question) — LaTeX with $…$' }); f.value = c.front
  const b = h('textarea', { class: 'input', rows: 4, placeholder: 'Back (answer)' }); b.value = c.back
  modal({ title: 'Flashcard', body: h('div', { class: 'col' }, f, b), actions: [{ label: 'Cancel' }, { label: 'Save', primary: true, onclick: async () => { if (!f.value.trim()) return false; c.front = f.value.trim(); c.back = b.value.trim(); await db.putCard(c); done() } }] })
}
