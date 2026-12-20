// Full local backup (every spreaddesk.v1.* key), merge-import, automatic snapshot before every import,
// restore of that snapshot, storage report and schema migrations. Nothing here talks to the network.
import { loadQMarks } from './store';
import { seedSrs } from './srs';
import { mergeAttempts, reloadAttempts, type Agg, type Attempt } from './attempts';

const P = 'spreaddesk.v1.';
const SNAP = `${P}__snapshot`;
const SCHEMA = `${P}schema`;
export const SCHEMA_VERSION = 2;

const keys = () => { const out: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(P) && k !== SNAP) out.push(k); } return out.sort(); };
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = <T,>(s: string | null | undefined, d: T): T => { try { return s ? JSON.parse(s) : d; } catch { return d; } };

export function exportAll(): string {
  const data: Record<string, string> = {};
  for (const k of keys()) data[k.slice(P.length)] = get(k) ?? '';
  return JSON.stringify({ app: 'trading-interview', version: SCHEMA_VERSION, exported: new Date().toISOString(), data }, null, 0);
}

/** Save every current key into one snapshot entry (replaces the previous snapshot). */
export function takeSnapshot(): boolean {
  const data: Record<string, string> = {};
  for (const k of keys()) data[k] = get(k) ?? '';
  return set(SNAP, JSON.stringify({ ts: Date.now(), data }));
}
export function snapshotInfo(): { ts: number; n: number } | null {
  const s = parse<{ ts: number; data: Record<string, string> } | null>(get(SNAP), null);
  return s ? { ts: s.ts, n: Object.keys(s.data).length } : null;
}
/** Put the snapshot back. The state being replaced becomes the new snapshot, so a restore can itself be undone. */
export function restoreSnapshot(): boolean {
  const s = parse<{ ts: number; data: Record<string, string> } | null>(get(SNAP), null);
  if (!s) return false;
  takeSnapshot();
  for (const k of keys()) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(s.data)) set(k, v);
  return true;
}

function mergeHistory(cur: Record<string, { ts: number }[]>, inc: Record<string, { ts: number }[]>) {
  let added = 0;
  for (const [g, arr] of Object.entries(inc || {})) {
    if (!Array.isArray(arr)) continue;
    const seen = new Set((cur[g] || []).map((r) => r.ts));
    const fresh = arr.filter((r) => r && typeof r.ts === 'number' && !seen.has(r.ts) && (seen.add(r.ts), true));
    added += fresh.length;
    if (fresh.length) cur[g] = [...(cur[g] || []), ...fresh].sort((a, b) => a.ts - b.ts);
  }
  return { cur, added };
}

export interface ImportResult { ok: boolean; msg?: string; added: number; updated: number }
/** Merge a backup into the current data. Existing progress is never removed; a snapshot is taken first.
 *  Importing the same backup twice adds nothing the second time (added = 0, updated = 0).
 *  A truncated file changes nothing; if storage fills up half way the snapshot is put back. */
export function importAll(json: string): ImportResult {
  let d: { app?: string; version?: number; data?: Record<string, string>; history?: unknown; qmarks?: unknown; read?: unknown; settings?: unknown };
  try { d = JSON.parse(json); } catch { return { ok: false, msg: 'not json', added: 0, updated: 0 }; }
  if (d?.app !== 'trading-interview' && d?.app !== 'spread-desk') return { ok: false, msg: 'not a Trading Interview backup', added: 0, updated: 0 };
  if (!takeSnapshot()) return { ok: false, msg: 'storage full', added: 0, updated: 0 };
  // version 1 backups: settings, history, qmarks, read
  const inc: Record<string, string> = d.version && d.version >= 2 && d.data ? d.data
    : { history: JSON.stringify(d.history ?? {}), qmarks: JSON.stringify(d.qmarks ?? {}), read: JSON.stringify(d.read ?? {}), settings: JSON.stringify(d.settings ?? {}) };
  let added = 0, updated = 0, failed = false;
  const put = (k: string, v: string) => { if (get(k) === v) return; if (!set(k, v)) failed = true; };
  for (const [short, raw] of Object.entries(inc)) {
    if (failed) break;
    const k = P + short; const cur = get(k);
    if (short === 'history') { const h = mergeHistory(parse(cur, {}), parse(raw, {})); if (h.added) { added += h.added; put(k, JSON.stringify(h.cur)); } }
    else if (short === 'attempts' || short === 'attempts.agg') { try { added += short === 'attempts' ? mergeAttempts(parse<Attempt[]>(raw, [])) : mergeAttempts([], parse<Agg[]>(raw, [])); } catch { failed = true; } }
    else if (short === 'qmarks') {
      const m = parse<Record<string, { s: string; ts: number }>>(cur, {}); let ch = 0;
      for (const [n, v] of Object.entries(parse<Record<string, { s: string; ts: number }>>(raw, {}))) { if (!m[n]) { m[n] = v; added++; ch++; } else if (m[n].ts < v.ts) { m[n] = v; updated++; ch++; } }
      if (ch) put(k, JSON.stringify(m));
    } else if (short === 'read' || short === 'bookmarks' || short === 'srs' || short === 'seen') {
      const c = parse<Record<string, unknown>>(cur, {}); const r = parse<Record<string, unknown>>(raw, {});
      const n = Object.keys(r).filter((x) => !(x in c)).length;
      if (n) { added += n; put(k, JSON.stringify({ ...r, ...c })); } // current entries win
    } else if (cur === null) { put(k, raw); added++; } // settings, ui, prefs.*: only fill what is missing here
  }
  if (failed) { restoreSnapshot(); reloadAttempts(); return { ok: false, msg: 'storage full', added: 0, updated: 0 }; }
  return { ok: true, added, updated };
}

export function storageReport() {
  const rows = keys().map((k) => ({ k: k.slice(P.length), bytes: (get(k) ?? '').length * 2 }));
  const snap = (get(SNAP) ?? '').length * 2;
  return { rows: rows.sort((a, b) => b.bytes - a.bytes), total: rows.reduce((s, r) => s + r.bytes, 0), snap };
}

/** One-time data migrations, keyed by schema version. Never deletes data. */
export function runMigrations() {
  const v = Number(get(SCHEMA) || 1);
  if (v < 2) seedSrs(loadQMarks() as Parameters<typeof seedSrs>[0]); // schedule questions marked before spaced repetition existed
  if (v < SCHEMA_VERSION) set(SCHEMA, String(SCHEMA_VERSION));
}
