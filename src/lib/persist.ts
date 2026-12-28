// Durable storage around localStorage:
//  • IndexedDB mirror of every spreaddesk.v1.* key (transactional), restored automatically if localStorage is lost;
//  • daily automatic backup to disk in the Windows app (userData/backups, newest 14 kept);
//  • the place you were last (restored at start-up);
//  • interrupted-session markers, so a restart never gives a strict test extra time;
//  • CSV export (Excel opens it in any locale).
import { exportAll } from './backup';
import { loadAttempts, type Attempt } from './attempts';

const P = 'spreaddesk.v1.';
const DB = 'trading-interview', STORE = 'kv';

function idb(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch { res(null); }
  });
}
/** Copy every key into IndexedDB in one transaction. */
export async function mirrorToIdb(): Promise<boolean> {
  const db = await idb(); if (!db) return false;
  return new Promise((res) => {
    const tx = db.transaction(STORE, 'readwrite'); const st = tx.objectStore(STORE);
    st.clear();
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(P) && !k.endsWith('__snapshot')) st.put(localStorage.getItem(k), k); }
    st.put(Date.now(), '__mirrored');
    tx.oncomplete = () => res(true); tx.onerror = () => res(false);
  });
}
/** If localStorage has no history but the mirror does (cleared storage, damaged profile), put the mirror back. */
export async function recoverFromIdb(): Promise<number> {
  const hasData = !!localStorage.getItem(`${P}history`) || !!localStorage.getItem(`${P}attempts`);
  if (hasData) return 0;
  const db = await idb(); if (!db) return 0;
  return new Promise((res) => {
    const tx = db.transaction(STORE, 'readonly'); const st = tx.objectStore(STORE); const out: [string, string][] = [];
    const cur = st.openCursor();
    cur.onsuccess = () => { const c = cur.result; if (c) { if (typeof c.value === 'string' && String(c.key).startsWith(P)) out.push([String(c.key), c.value]); c.continue(); } };
    tx.oncomplete = () => { for (const [k, v] of out) { try { localStorage.setItem(k, v); } catch { /* full */ } } res(out.length); };
    tx.onerror = () => res(0);
  });
}

// ---------- Windows disk backups ----------
export interface Desktop {
  saveBackup(j: string): Promise<{ ok: boolean; name?: string; dir?: string }>; listBackups(): Promise<string[]>; readBackup(n: string): Promise<string | null>; backupDir(): Promise<string>;
  aiSetKey?(provider: string, key: string): Promise<boolean>; aiKeyInfo?(provider: string): Promise<{ set: boolean; tail?: string; encrypted?: boolean }>;
  aiModels?(req: { provider: string; baseUrl?: string }): Promise<{ models?: string[]; error?: string; kind?: string }>;
  aiStream?(id: string, req: object, onChunk: (d: string) => void, onDone: (m: any) => void, onStatus?: (m: any) => void): Promise<boolean>; // eslint-disable-line @typescript-eslint/no-explicit-any
  aiCancel?(id: string): Promise<boolean>;
  aiChat?(req: object): Promise<{ text?: string; error?: string; status?: number }>;
  openWindow?(hash: string): Promise<boolean>;
  zoom?(op: 'in' | 'out' | 'reset' | 'get'): Promise<number>;
  capture?(rect: { x: number; y: number; width: number; height: number }): Promise<string | null>;
  onZoom?(cb: (z: number) => void): () => void;
}
export const desktop = (): Desktop | null => (typeof window !== 'undefined' && (window as unknown as { tiDesktop?: Desktop }).tiDesktop) || null;
export async function dailyDiskBackup(force = false) {
  const d = desktop(); if (!d) return null;
  const last = Number(localStorage.getItem(`${P}lastDiskBackup`) || 0);
  if (!force && Date.now() - last < 20 * 3600_000) return null;
  const r = await d.saveBackup(exportAll());
  if (r.ok) localStorage.setItem(`${P}lastDiskBackup`, String(Date.now()));
  return r;
}

// ---------- where you left off ----------
export const saveNav = (stack: unknown) => { try { localStorage.setItem(`${P}nav`, JSON.stringify(stack)); } catch { /* ignore */ } };
export function loadNav<T>(): T | null { try { const s = JSON.parse(localStorage.getItem(`${P}nav`) || 'null'); return Array.isArray(s) && s.length ? s as T : null; } catch { return null; } }

// ---------- interrupted sessions ----------
export interface Active { s: string; g: string; m: string; ts: number }
export interface Interrupted extends Active { found: number }
export const markActive = (a: Active) => { try { localStorage.setItem(`${P}active`, JSON.stringify(a)); } catch { /* ignore */ } };
export const clearActive = (g?: string) => { try { const a = JSON.parse(localStorage.getItem(`${P}active`) || 'null'); if (!g || a?.g === g) localStorage.removeItem(`${P}active`); } catch { /* ignore */ } };
/** Called once at start-up: an active marker left behind means the app closed mid-session. */
export function collectInterrupted(): Interrupted | null {
  try {
    const a = JSON.parse(localStorage.getItem(`${P}active`) || 'null') as Active | null;
    if (!a) return null;
    localStorage.removeItem(`${P}active`);
    const list = loadInterrupted(); const it = { ...a, found: Date.now() };
    list.push(it); localStorage.setItem(`${P}interrupted`, JSON.stringify(list.slice(-500)));
    return it;
  } catch { return null; }
}
export function loadInterrupted(): Interrupted[] { try { const l = JSON.parse(localStorage.getItem(`${P}interrupted`) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }

// ---------- CSV ----------
const cell = (v: unknown) => { const s = v === undefined || v === null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** Semicolon-separated with a "sep=;" line and BOM: Excel opens it correctly whatever the system locale. */
export function toCsv(head: string[], rows: unknown[][]) { return '﻿sep=;\n' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\n'); }
export function attemptsCsv(rows: Attempt[] = loadAttempts()) {
  return toCsv(['time', 'game', 'mode', 'session', 'type', 'difficulty', 'question', 'answer', 'given', 'correct', 'ms', 'config'],
    rows.map((r) => [new Date(r.ts).toISOString(), r.g, r.m, r.s, r.k, r.d ?? '', r.q, r.a, r.u, r.ok ? 1 : 0, r.ms, r.c ?? '']));
}
