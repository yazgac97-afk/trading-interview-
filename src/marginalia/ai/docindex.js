// Whole-document text extraction, chunking, digest (map step) and retrieval.
import { db } from '../../ai/db.js'
import { chat, pool } from './client.js'
import { MAP_PROMPT } from './prompts.js'
import { settings } from '../settings.js'

const CHUNK = 24_000          // chars per chunk (~6k tokens)
export const DIRECT_LIMIT = 140_000 // below this, send the whole text directly

const mem = new Map() // bookId -> { chunks, total }

export async function getChunks(bookId, viewer, onProgress) {
  if (mem.has(bookId)) return mem.get(bookId)
  const cached = await db.cacheGet(`${bookId}:chunks2`)
  if (cached?.chunks?.length) { mem.set(bookId, cached); return cached }
  const chunks = []
  let buf = '', label = null, total = 0, n = 0
  for await (const { label: l, text } of viewer.iterateText()) {
    if (!text) continue
    label ??= l
    buf += (buf ? '\n\n' : '') + `[${l}]\n` + text
    total += text.length
    while (buf.length >= CHUNK) {
      // cut at paragraph boundary near CHUNK
      let cut = buf.lastIndexOf('\n\n', CHUNK)
      if (cut < CHUNK * 0.6) cut = buf.lastIndexOf('. ', CHUNK) + 1
      if (cut < CHUNK * 0.5) cut = CHUNK
      chunks.push({ label: `${label} …`, text: buf.slice(0, cut).trim() })
      buf = buf.slice(cut); label = l
    }
    if (++n % 10 === 0) onProgress?.(`Reading text… ${Math.round(total / 1000)}k characters`)
  }
  if (buf.trim()) chunks.push({ label: label ?? 'End', text: buf.trim() })
  const result = { chunks, total }
  mem.set(bookId, result)
  db.cacheSet(`${bookId}:chunks2`, result).catch(() => {})
  return result
}

/** Map step: condensed notes for each chunk, cached per book. */
export async function getDigest(bookId, viewer, { onProgress, signal } = {}) {
  const key = `${bookId}:digest2`
  const cached = await db.cacheGet(key)
  if (cached?.notes) return cached.notes
  const { chunks } = await getChunks(bookId, viewer, onProgress)
  let done = 0
  const notes = await pool(chunks, 4, async (c, i) => {
    const out = await chat([{ role: 'user', content: MAP_PROMPT(`Part ${i + 1} of ${chunks.length}`, c.text) }],
      { model: settings.fastModel || settings.model, maxTokens: 700, signal })
    onProgress?.(`Reading the whole book… ${++done}/${chunks.length} parts`)
    return `## Part ${i + 1}/${chunks.length}\n${out.trim()}`
  })
  const joined = notes.join('\n\n')
  db.cacheSet(key, { notes: joined, at: Date.now() }).catch(() => {})
  return joined
}

/** Text for a picked set of pages/sections: sent whole when it fits, otherwise condensed part by part (nothing skipped). */
export async function selectionContext(text, { key, question, onProgress, signal } = {}) {
  if (text.length <= DIRECT_LIMIT) return { text, mode: 'full' }
  const chunks = []
  let buf = text
  while (buf.length > CHUNK) {
    let cut = buf.lastIndexOf('\n\n', CHUNK)
    if (cut < CHUNK * 0.6) cut = CHUNK
    chunks.push({ label: `Part ${chunks.length + 1}`, text: buf.slice(0, cut).trim() }); buf = buf.slice(cut)
  }
  if (buf.trim()) chunks.push({ label: `Part ${chunks.length + 1}`, text: buf.trim() })
  const ck = key ? `sel:${key}:digest` : null
  let digest = ck ? (await db.cacheGet(ck).catch(() => null))?.notes : null
  if (!digest) {
    let done = 0
    const notes = await pool(chunks, 4, async (c, i) => {
      const out = await chat([{ role: 'user', content: MAP_PROMPT(`Part ${i + 1} of ${chunks.length}`, c.text) }], { model: settings.fastModel || settings.model, maxTokens: 900, signal })
      onProgress?.(`Reading your pages… ${++done}/${chunks.length} parts`)
      return `## Part ${i + 1}/${chunks.length}\n${out.trim()}`
    })
    digest = notes.join('\n\n')
    if (ck) db.cacheSet(ck, { notes: digest, at: Date.now() }).catch(() => {})
  }
  if (!question) return { text: `[Condensed notes of the selected pages, in order — nothing skipped]\n\n${digest}`, mode: 'digest' }
  const top = retrieve(chunks, question, 4)
  return { text: `[Condensed notes of the selected pages]\n\n${digest}\n\n[Most relevant original passages]\n\n${top.map(c => `--- ${c.label} ---\n${c.text}`).join('\n\n')}`, mode: 'digest+retrieval' }
}

/** Text to use for scope=document. Small docs: full text. Large: digest (+ retrieved passages for questions). */
export async function documentContext(bookId, viewer, { question, onProgress, signal } = {}) {
  const { chunks, total } = await getChunks(bookId, viewer, onProgress)
  if (total <= DIRECT_LIMIT) return { text: chunks.map(c => c.text).join('\n\n'), mode: 'full' }
  const digest = await getDigest(bookId, viewer, { onProgress, signal })
  if (!question) return { text: `[Condensed notes of the whole document, in order]\n\n${digest}`, mode: 'digest' }
  const top = retrieve(chunks, question, 4)
  return {
    text: `[Condensed notes of the whole document]\n\n${digest}\n\n[Most relevant original passages]\n\n${top.map(c => `--- ${c.label} ---\n${c.text}`).join('\n\n')}`,
    mode: 'digest+retrieval',
  }
}

// Lightweight BM25-ish keyword retrieval
const tok = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 2)
export function retrieve(chunks, query, k = 4) {
  const q = [...new Set(tok(query))]
  if (!q.length) return chunks.slice(0, k)
  const N = chunks.length
  const tfs = chunks.map(c => { const m = new Map(); for (const w of tok(c.text)) m.set(w, (m.get(w) || 0) + 1); return m })
  const df = new Map(q.map(w => [w, tfs.filter(m => m.has(w)).length]))
  const scores = tfs.map((m, i) => {
    let s = 0
    for (const w of q) { const f = m.get(w) || 0; if (!f) continue; const idf = Math.log(1 + (N - df.get(w) + 0.5) / (df.get(w) + 0.5)); s += idf * (f * 2.2) / (f + 1.2) }
    return [s, i]
  })
  return scores.sort((a, b) => b[0] - a[0]).slice(0, k).filter(x => x[0] > 0).sort((a, b) => a[1] - b[1]).map(([, i]) => chunks[i])
}

export function forget(bookId) { mem.delete(bookId) }
