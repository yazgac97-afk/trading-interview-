// E07 and 31_yedekleme: same backup twice → 0 new records; truncated file and full storage change nothing; no AI key in a backup.
import { beforeEach, describe, expect, it } from 'vitest';

class Mem { m = new Map<string, string>(); quota = Infinity; get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { const size = [...this.m.entries()].reduce((s, [a, b]) => s + (a === k ? 0 : a.length + b.length), 0) + k.length + String(v).length; if (size > this.quota) throw new Error('QuotaExceededError'); this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } }
const mem = new Mem();
(globalThis as unknown as { localStorage: Mem }).localStorage = mem;

import { exportAll, importAll } from '../src/lib/backup';
import { clearAttempts, flush, loadAttempts, logAttempt, type Attempt } from '../src/lib/attempts';

const A = (p: Partial<Attempt>): Attempt => ({ ts: Date.now(), g: 'mm-int', m: 'coach', k: 'int:+', q: '2 + 2', a: '4', u: '4', ok: true, ms: 900, ...p } as Attempt);
beforeEach(() => { mem.quota = Infinity; clearAttempts(); localStorage.clear(); });

function makeBackup() {
  for (let i = 0; i < 12; i++) logAttempt(A({ ts: 1_700_000_000_000 + i, q: `${i} + 1` }));
  flush();
  localStorage.setItem('spreaddesk.v1.history', JSON.stringify({ 'mm-int': [{ ts: 1, score: 5 }, { ts: 2, score: 7 }] }));
  localStorage.setItem('spreaddesk.v1.qmarks', JSON.stringify({ 21: { s: 'solved', ts: 5 } }));
  localStorage.setItem('ti-ai-key', 'sk-test-FAKE-0000'); // outside the data prefix
  const json = exportAll();
  clearAttempts(); localStorage.clear();
  return json;
}

describe('backup import (E07)', () => {
  it('first import adds the records, the same backup again adds 0', () => {
    const json = makeBackup();
    const r1 = importAll(json);
    expect(r1.ok).toBe(true); expect(r1.added).toBeGreaterThanOrEqual(12 + 2 + 1);
    const r2 = importAll(json);
    expect(r2).toEqual({ ok: true, added: 0, updated: 0 });
    expect(loadAttempts().length).toBe(12);
    expect(JSON.parse(localStorage.getItem('spreaddesk.v1.history')!)['mm-int'].length).toBe(2);
  });
  it('the AI key never travels in a backup', () => {
    const json = makeBackup();
    expect(json).not.toContain('sk-test-FAKE');
    expect(json).not.toContain('ti-ai-key');
  });
  it('a truncated file changes nothing', () => {
    const json = makeBackup();
    logAttempt(A({ ts: 1_800_000_000_000 })); flush();
    const before = exportAll();
    const r = importAll(json.slice(0, Math.floor(json.length / 2)));
    expect(r.ok).toBe(false);
    expect(exportAll().replace(/"exported":"[^"]+"/, '')).toBe(before.replace(/"exported":"[^"]+"/, ''));
  });
  it('storage filling up half way puts everything back', () => {
    const json = makeBackup();
    localStorage.setItem('spreaddesk.v1.history', JSON.stringify({ 'mm-int': [{ ts: 99, score: 1 }] }));
    const before = localStorage.getItem('spreaddesk.v1.history');
    mem.quota = [...mem.m.entries()].reduce((s, [a, b]) => s + a.length + b.length, 0) * 2 + json.length / 3; // snapshot fits, the merge does not
    const r = importAll(json);
    mem.quota = Infinity;
    expect(r.ok).toBe(false);
    expect(localStorage.getItem('spreaddesk.v1.history')).toBe(before);
  });
});
