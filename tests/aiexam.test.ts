// 30_ai_saglayicilari: with a test provider and a fake key, a Reference run blocks every request at the transport
// (nothing is sent, not even from another window), and the fake key never appears in a request body, a backup or a log line.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class Mem { m = new Map<string, string>(); get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; } setItem(k: string, v: string) { this.m.set(k, String(v)); } removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } }
(globalThis as unknown as { localStorage: Mem }).localStorage = new Mem();

import { saveAi, setKey, streamChat } from '../src/lib/ai';
import { exportAll } from '../src/lib/backup';

const FAKE = 'sk-ant-TEST-not-a-real-key-123';
let calls: { url: string; body: string; headers: Record<string, string> }[] = [];
const logs: string[] = [];
beforeEach(async () => {
  localStorage.clear(); calls = []; logs.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => { calls.push({ url: String(url), body: String(init.body), headers: init.headers as Record<string, string> }); return new Response('{"error":{"message":"test provider"}}', { status: 500 }); }));
  for (const k of ['log', 'warn', 'error', 'info'] as const) vi.spyOn(console, k).mockImplementation((...a: unknown[]) => { logs.push(a.map(String).join(' ')); });
  saveAi({ enabled: true, provider: 'anthropic', model: 'test-model' });
  await setKey(FAKE, 'anthropic');
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('AI exam lock at the transport', () => {
  it('during a Reference run nothing is sent', async () => {
    localStorage.setItem('spreaddesk.v1.active', JSON.stringify({ g: 'co-citadel', m: 'reference', ts: Date.now() }));
    const r = await streamChat('system', [{ role: 'user', content: 'Soru 3: 0.559 mi?' }], () => {}).done;
    expect(r.kind).toBe('locked');
    expect(calls.length).toBe(0);
  });
  it('outside a run the request carries only what the caller passed; the key is a header, never in the body', async () => {
    await streamChat('sys-text', [{ role: 'user', content: 'hello' }], () => {}).done;
    expect(calls.length).toBe(1);
    const body = JSON.parse(calls[0].body);
    expect(body.system).toBe('sys-text');
    expect(body.messages).toEqual([{ role: 'user', content: 'hello' }]);
    expect(calls[0].body).not.toContain(FAKE);
    expect(exportAll()).not.toContain(FAKE);
    expect(logs.join('\n')).not.toContain(FAKE);
  });
});

import { check } from '../src/lib/aiactions';
describe('AI cannot write a score', () => {
  it('score, history and settings actions do not exist', () => {
    for (const type of ['set_score', 'log_attempt', 'edit_history', 'save_settings', 'set_key', 'delete'])
      expect(check({ type, score: 99 }, []).ok).toBe(false);
  });
});
