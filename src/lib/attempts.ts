// Per-question attempt log for analytics, mistake review and spaced repetition.
// New key spreaddesk.v1.attempts. When the raw log passes MAX rows, the oldest rows are folded into
// daily aggregates (spreaddesk.v1.attempts.agg) so that totals and trends keep their history; nothing is
// dropped without leaving its counts behind.
export type Mode = 'reference' | 'coach' | 'custom';
export interface Attempt {
  ts: number;     // when the answer was submitted
  g: string;      // game id
  m: Mode;        // training mode
  s: string;      // session id (one run)
  k: string;      // question type, e.g. "int:×", "seq:medium", "quant:prob"
  d?: string;     // difficulty if the game has one
  q: string;      // question text
  a: string;      // correct answer (display form)
  u: string;      // what the player answered ('' = skipped / timed out)
  ok: boolean;
  ms: number;     // response time in milliseconds
  c?: string;     // config label (results are compared within one config)
  h?: 1;          // a hint was used
  x?: Record<string, number>; // extra numbers (market trades: edge, pnl, qty, px, fair, settle)
}
export interface Agg { day: string; g: string; m: Mode; k: string; n: number; ok: number; ms: number }

const KEY = 'spreaddesk.v1.attempts';
const AGG = 'spreaddesk.v1.attempts.agg';
const MAX = 8000;

let cache: Attempt[] | null = null;
const subs = new Set<() => void>();
let version = 0;

export function loadAttempts(): Attempt[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { cache = []; }
  if (!Array.isArray(cache)) cache = [];
  return cache!;
}
export function loadAgg(): Agg[] {
  try { const a = JSON.parse(localStorage.getItem(AGG) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
const day = (ts: number) => new Date(ts).toISOString().slice(0, 10);

let timer: ReturnType<typeof setTimeout> | undefined;
function persist() {
  clearTimeout(timer);
  timer = setTimeout(flush, 300);
}
/** Writes the attempts to storage. Returns false when storage is full (the rows stay in memory for this session). */
export function flush(): boolean {
  const all = loadAttempts();
  if (all.length > MAX) {
    const old = all.splice(0, all.length - MAX);
    const agg = loadAgg();
    const idx = new Map(agg.map((a, i) => [`${a.day}|${a.g}|${a.m}|${a.k}`, i]));
    for (const r of old) {
      const key = `${day(r.ts)}|${r.g}|${r.m}|${r.k}`;
      let i = idx.get(key);
      if (i === undefined) { i = agg.push({ day: day(r.ts), g: r.g, m: r.m, k: r.k, n: 0, ok: 0, ms: 0 }) - 1; idx.set(key, i); }
      agg[i].n++; if (r.ok) agg[i].ok++; agg[i].ms += r.ms;
    }
    try { localStorage.setItem(AGG, JSON.stringify(agg)); } catch { /* full */ }
  }
  try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; /* full: kept in memory for this session */ }
}
/** Drop the in-memory copy so the next read comes from storage (used after a backup snapshot is put back). */
export function reloadAttempts() { cache = null; version++; subs.forEach((f) => f()); }
if (typeof window !== 'undefined') window.addEventListener('beforeunload', flush);

export function logAttempt(a: Attempt) {
  loadAttempts().push(a);
  version++;
  persist();
  subs.forEach((f) => f());
}
export const subscribeAttempts = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const attemptsVersion = () => version;

export const newSession = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Replace or merge (by ts+g+q) imported attempts. */
/** Adds rows not already present (same time, game and question). Returns how many rows and day-aggregates were new. */
export function mergeAttempts(rows: Attempt[], agg?: Agg[]): number {
  const cur = loadAttempts(); let added = 0;
  const seen = new Set(cur.map((r) => `${r.ts}|${r.g}|${r.q}`));
  for (const r of rows) { const k = r && `${r.ts}|${r.g}|${r.q}`; if (r && typeof r.ts === 'number' && !seen.has(k)) { cur.push(r); seen.add(k); added++; } }
  cur.sort((a, b) => a.ts - b.ts);
  if (agg?.length) {
    const mine = loadAgg();
    const keys = new Set(mine.map((a) => `${a.day}|${a.g}|${a.m}|${a.k}`));
    for (const a of agg) { const k = `${a.day}|${a.g}|${a.m}|${a.k}`; if (!keys.has(k)) { mine.push(a); keys.add(k); added++; } }
    try { localStorage.setItem(AGG, JSON.stringify(mine)); } catch { throw new Error('storage full'); }
  }
  if (added) { version++; const ok = flush(); subs.forEach((f) => f()); if (!ok) throw new Error('storage full'); }
  return added;
}
export function clearAttempts(gameId?: string) {
  const cur = loadAttempts();
  cache = gameId ? cur.filter((r) => r.g !== gameId) : [];
  version++; flush(); subs.forEach((f) => f());
}

// ---------- statistics ----------
export const quantile = (xs: number[], p: number) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
export interface Stats {
  n: number; ok: number; acc: number; meanMs: number; medMs: number; p90Ms: number; fastOk: number; slowOk: number;
  qpm: number; cpm: number; sdMs: number;
}
/** Metrics over a set of attempts. Rates per minute use the summed response time (time actually spent answering). */
export function stats(rows: Attempt[]): Stats {
  const n = rows.length; const okRows = rows.filter((r) => r.ok); const ms = rows.filter((r) => r.ms > 0).map((r) => r.ms);
  const total = ms.reduce((a, b) => a + b, 0);
  const meanMs = ms.length ? total / ms.length : NaN;
  const sd = ms.length > 1 ? Math.sqrt(ms.reduce((a, b) => a + (b - meanMs) ** 2, 0) / (ms.length - 1)) : NaN;
  const okMs = okRows.filter((r) => r.ms > 0).map((r) => r.ms);
  return {
    n, ok: okRows.length, acc: n ? okRows.length / n : NaN, meanMs, medMs: quantile(ms, 0.5), p90Ms: quantile(ms, 0.9),
    fastOk: okMs.length ? Math.min(...okMs) : NaN, slowOk: okMs.length ? Math.max(...okMs) : NaN,
    qpm: total ? n / (total / 60000) : NaN, cpm: total ? okRows.length / (total / 60000) : NaN, sdMs: sd,
  };
}
export function groupBy<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) { const k = key(r); (m.get(k) || m.set(k, []).get(k)!).push(r); }
  return m;
}

/** Weak spots: question types with at least `minN` attempts, ranked by a score mixing error rate and slowness
 *  relative to the player's own median for that game. Purely from local data. */
export function weaknesses(rows: Attempt[], minN = 6) {
  const byGame = groupBy(rows, (r) => r.g);
  const out: { g: string; k: string; n: number; acc: number; medMs: number; rel: number; score: number }[] = [];
  for (const [g, rs] of byGame) {
    const gMed = quantile(rs.map((r) => r.ms), 0.5);
    for (const [k, ks] of groupBy(rs, (r) => r.k)) {
      if (ks.length < minN) continue;
      const st = stats(ks.slice(-60));
      const rel = st.medMs / gMed;
      out.push({ g, k, n: ks.length, acc: st.acc, medMs: st.medMs, rel, score: (1 - st.acc) * 2 + Math.max(0, rel - 1) });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
