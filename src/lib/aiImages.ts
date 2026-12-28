// Pictures for the AI (3.3.9): pasted, dropped, picked from a file, or grabbed from the page with S.
// Each picture is resized once (long side ≤ 1568 px, what the vision models read at full detail) and kept in its own
// IndexedDB store on this device — not in the app's progress data, so backups stay small. The chat keeps a small
// thumbnail inline for display; the full picture is read back only when a request is sent.
const DB = 'ti-ai-images', STORE = 'img';
let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
const mem = new Map<string, string>();
export async function putImage(id: string, dataUrl: string) { mem.set(id, dataUrl); try { const d = await db(); await new Promise<void>((res) => { const tx = d.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(dataUrl, id); tx.oncomplete = () => res(); tx.onerror = () => res(); }); } catch { /* memory only */ } }
export async function getImage(id: string): Promise<string | null> {
  if (mem.has(id)) return mem.get(id)!;
  try { const d = await db(); return await new Promise((res) => { const q = d.transaction(STORE).objectStore(STORE).get(id); q.onsuccess = () => { const v = (q.result as string) ?? null; if (v) mem.set(id, v); res(v); }; q.onerror = () => res(null); }); } catch { return null; }
}

export interface AiImage { id: string; thumb: string; w: number; h: number }
export const MAX_IMAGES = 6;
export const IMAGE_TYPES = /^image\/(png|jpe?g|webp|gif|bmp)$/i;

function load(src: string): Promise<HTMLImageElement> { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = src; }); }
function draw(img: HTMLImageElement, max: number, type: string, q: number): { url: string; w: number; h: number } {
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  g.drawImage(img, 0, 0, w, h);
  return { url: c.toDataURL(type, q), w, h };
}
const fileUrl = (f: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(f); });

/** Resize, store and describe one picture (from a File/Blob or a data URL). */
export async function addImage(src: Blob | string): Promise<AiImage> {
  const url = typeof src === 'string' ? src : await fileUrl(src);
  const img = await load(url);
  // screenshots and diagrams stay PNG (sharp text) unless large; photos become JPEG
  let full = draw(img, 1568, 'image/png', 1);
  if (full.url.length > 1_500_000) full = draw(img, 1568, 'image/jpeg', 0.88);
  const thumb = draw(img, 200, 'image/jpeg', 0.8).url;
  const id = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  await putImage(id, full.url);
  return { id, thumb, w: full.w, h: full.h };
}
/** Pictures in a clipboard or drop: image files, or an image copied from a web page / screenshot tool. */
export function imagesIn(dt: DataTransfer | null): File[] {
  if (!dt) return [];
  const out: File[] = [];
  for (const it of Array.from(dt.items ?? [])) if (it.kind === 'file' && IMAGE_TYPES.test(it.type)) { const f = it.getAsFile(); if (f) out.push(f); }
  if (!out.length) for (const f of Array.from(dt.files ?? [])) if (IMAGE_TYPES.test(f.type)) out.push(f);
  return out;
}
