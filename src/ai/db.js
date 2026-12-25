// Where the AI keeps things. Answers and chats: a small database on this device.
// Flashcards and notes: your own progress, so they come up in Review and travel with "Copy my progress".
import { S, save, addCard, addNote } from '../app/core.js'
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
let mem = null; const M = new Map()
const open = () => mem ||= new Promise(res => { try { const r = indexedDB.open('tm-course-ai', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null) } catch { res(null) } })
const run = async (mode, f) => { const d = await open(); if (!d) return null; return new Promise((res, rej) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => res(q?.result); t.onerror = t.onabort = () => rej(t.error) }) }
export const db = {
  async cacheGet(k) { return M.get(k) ?? await run('readonly', s => s.get(k)) ?? undefined },
  async cacheSet(k, v) { M.set(k, v); if (M.size > 60) M.delete(M.keys().next().value); await run('readwrite', s => s.put(v, k)) },
  async cacheDelete(k) { M.delete(k); await run('readwrite', s => s.delete(k)) },
  async cacheKeys() { return await run('readonly', s => s.getAllKeys()) || [] },
  async cards() { return Object.entries(S.C).map(([id, c]) => ({ id, front: c.f, back: c.b })) },
  async putCard(c) { S.C[c.id] = { f: c.front, b: c.back, l: c.anchor?.lesson || globalThis.marginalia?.reader?.lesson?.()?.id || null, t: Date.now() }; addCard('c:' + c.id, true); save(); dispatchEvent(new Event('tm-cards')) },
  async deleteCard(id) { delete S.C[id]; delete S.R['c:' + id]; save() },
  async putNote(n) { return addNote({ title: n.title || n.label, body: n.body, lesson: n.anchor?.lesson }) },
  async notes() { return [] }, async allNotes() { return [] }, async quotes() { return [] }, async words() { return [] }, async putWord() { }, async bookmarks() { return [] },
}
/** answers and texts that belong to an older version of the lessons are dropped once */
export async function forgetOld(v) { try { if (localStorage.getItem('tm-ai-v') === v) return; for (const k of await db.cacheKeys()) if (/:(chunks2|digest2)$|:act:|^sel:/.test(k)) await db.cacheDelete(k); localStorage.setItem('tm-ai-v', v) } catch { } }
