// Trading Interview — AI provider layer (main process only).
// Keys are encrypted with the operating system's credential protection (Electron safeStorage: DPAPI on Windows)
// and never leave this process: the page sends a request, this module adds the key, streams the answer back,
// and supports cancellation, retries, rate limits and clear error messages. Providers: Anthropic, OpenAI,
// any OpenAI-compatible endpoint and local OpenAI-compatible servers (e.g. Ollama, LM Studio).
const { app, ipcMain, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');

const PROVIDERS = ['anthropic', 'openai', 'compatible', 'local'];
const DEFAULT_BASE = { anthropic: 'https://api.anthropic.com', openai: 'https://api.openai.com/v1', compatible: '', local: 'http://localhost:11434/v1' };

const keyFile = (p) => path.join(app.getPath('userData'), p === 'anthropic' ? 'ai-key.bin' : `ai-key-${p}.bin`); // 2.1 stored the Anthropic key as ai-key.bin
function readKey(p) {
  try { const b = fs.readFileSync(keyFile(p)); return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : b.toString('utf8'); } catch { return ''; }
}
function writeKey(p, key) {
  if (!key) { fs.rmSync(keyFile(p), { force: true }); return true; }
  fs.writeFileSync(keyFile(p), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(key.trim()) : Buffer.from(key.trim(), 'utf8'));
  return true;
}
const prov = (p) => (PROVIDERS.includes(p) ? p : 'anthropic');
function baseUrl(p, b) {
  const u = String(b || DEFAULT_BASE[p] || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(u)) throw Object.assign(new Error('Base URL must start with http:// or https://'), { kind: 'config' });
  if (/^http:\/\//i.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(u)) throw Object.assign(new Error('Plain http is only allowed for a local server (localhost)'), { kind: 'config' });
  return u;
}

/** Map an HTTP failure to a kind the page can explain. */
function classify(status, msg) {
  const m = String(msg || '').toLowerCase();
  if (status === 401 || status === 403) return 'auth';
  if (status === 404 || /model.*(not found|does not exist)|not_found/.test(m)) return 'model';
  if (status === 429) return 'rate';
  if (status === 529 || status === 503 || /overloaded/.test(m)) return 'overloaded';
  if (status === 413 || /context|too long|maximum.*tokens|prompt is too long/.test(m)) return 'context';
  if (status === 400) return 'request';
  if (status >= 500) return 'server';
  return 'other';
}
const retryable = (kind) => kind === 'rate' || kind === 'overloaded' || kind === 'server' || kind === 'network';

function buildRequest(p, req, key) {
  const base = baseUrl(p, req.baseUrl);
  const max = Math.min(16000, Math.max(128, Number(req.max_tokens) || 2000));
  const messages = (Array.isArray(req.messages) ? req.messages : []).slice(-60)
    .map((m) => {
      const role = m.role === 'assistant' ? 'assistant' : 'user', text = String(m.content || '').slice(0, 60000);
      // 3.3.9: pictures (data URLs, ≤ 6 per message, ≤ 8 MB each) in each provider's own format
      const imgs = role === 'user' && Array.isArray(m.images) ? m.images.filter((u) => typeof u === 'string' && /^data:image\/[a-z+]+;base64,/.test(u) && u.length < 8e6).slice(0, 6) : [];
      if (!imgs.length) return { role, content: text };
      if (p === 'anthropic') return { role, content: [...imgs.map((u) => { const [, mt, data] = /^data:([^;]+);base64,(.*)$/s.exec(u); return { type: 'image', source: { type: 'base64', media_type: mt, data } }; }), { type: 'text', text: text || ' ' }] };
      return { role, content: [{ type: 'text', text: text || ' ' }, ...imgs.map((u) => ({ type: 'image_url', image_url: { url: u } }))] };
    });
  const system = String(req.system || '').slice(0, 120000);
  const model = String(req.model || '').trim();
  if (!model) throw Object.assign(new Error('Choose a model first (Settings → AI providers → Load models).'), { kind: 'config' });
  if (p === 'anthropic') {
    return { url: `${base}/v1/messages`, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: { model, max_tokens: max, system, messages, stream: true } };
  }
  const headers = { 'content-type': 'application/json' };
  if (key) headers.authorization = `Bearer ${key}`;
  return { url: `${base}/chat/completions`, headers,
    body: { model, max_tokens: max, stream: true, stream_options: { include_usage: true }, messages: [{ role: 'system', content: system }, ...messages] } };
}

/** Parse a server-sent-events stream and hand text deltas to onDelta. */
async function readStream(p, res, onDelta, onBytes = () => {}) {
  const usage = {}; let buf = ''; let stop = '';
  const dec = new TextDecoder();
  for await (const chunk of res.body) {
    onBytes(); buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      let j; try { j = JSON.parse(data); } catch { continue; }
      if (p === 'anthropic') {
        if (j.type === 'content_block_delta' && j.delta?.type === 'text_delta') onDelta(j.delta.text);
        else if (j.type === 'message_start') usage.input = j.message?.usage?.input_tokens;
        else if (j.type === 'message_delta') { usage.output = j.usage?.output_tokens; stop = j.delta?.stop_reason || stop; }
        else if (j.type === 'error') throw Object.assign(new Error(j.error?.message || 'stream error'), { kind: classify(0, j.error?.type + ' ' + j.error?.message) });
      } else {
        const d = j.choices?.[0]?.delta?.content; if (d) onDelta(d);
        if (j.choices?.[0]?.finish_reason) stop = j.choices[0].finish_reason;
        if (j.usage) { usage.input = j.usage.prompt_tokens; usage.output = j.usage.completion_tokens; }
        if (j.error) throw Object.assign(new Error(j.error.message || 'stream error'), { kind: classify(0, j.error.message) });
      }
    }
  }
  return { usage, stop };
}

const running = new Map(); // id → AbortController

async function stream(sender, id, req) {
  const p = prov(req.provider);
  const key = readKey(p);
  if (!key && p !== 'local' && p !== 'compatible') return sender.send('ti:ai-done', { id, error: 'No API key saved for this provider.', kind: 'no-key' });
  const ac = new AbortController(); running.set(id, ac);
  const timeoutMs = Math.min(600, Math.max(10, Number(req.timeoutSec) || 120)) * 1000;
  // 3.3.12: the timeout counts silence (no bytes from the provider), not the whole answer: a long answer that keeps
  // arriving is never cut off, while a stalled connection still ends with a clear "timed out"
  let timer = setTimeout(() => ac.abort('timeout'), timeoutMs);
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort('timeout'), timeoutMs); };
  let attempt = 0; let gotText = false; const t0 = Date.now();
  try {
    const r = buildRequest(p, req, key);
    for (;;) {
      attempt++;
      let res;
      try { res = await fetch(r.url, { method: 'POST', headers: r.headers, body: JSON.stringify(r.body), signal: ac.signal }); }
      catch (err) {
        if (ac.signal.aborted) throw err;
        if (attempt <= 2) { await new Promise((ok) => setTimeout(ok, 800 * attempt)); continue; }
        throw Object.assign(new Error(`Network error: ${err.message}`), { kind: 'network' });
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        const msg = j?.error?.message || j?.message || `HTTP ${res.status}`;
        const kind = classify(res.status, msg);
        if (retryable(kind) && attempt <= 2) {
          const ra = Number(res.headers.get('retry-after')); const wait = Number.isFinite(ra) && ra > 0 ? Math.min(20, ra) * 1000 : 1200 * attempt;
          sender.send('ti:ai-status', { id, status: kind === 'rate' ? 'rate-limited, retrying' : 'busy, retrying', wait });
          await new Promise((ok) => setTimeout(ok, wait)); continue;
        }
        throw Object.assign(new Error(msg), { kind, status: res.status });
      }
      const out = await readStream(p, res, (d) => { gotText = true; sender.send('ti:ai-chunk', { id, delta: d }); }, alive);
      sender.send('ti:ai-done', { id, usage: out.usage, stop: out.stop, ms: Date.now() - t0, attempts: attempt });
      return;
    }
  } catch (err) {
    const aborted = ac.signal.aborted;
    const reason = aborted ? (ac.signal.reason === 'timeout' ? 'timeout' : 'cancelled') : (err.kind || 'other');
    sender.send('ti:ai-done', { id, error: aborted ? (reason === 'timeout' ? 'The request timed out.' : 'Cancelled.') : String(err.message || err), kind: reason, partial: gotText, status: err.status });
  } finally { clearTimeout(timer); running.delete(id); }
}

async function listModels(req) {
  const p = prov(req.provider); const key = readKey(p);
  const base = baseUrl(p, req.baseUrl);
  const url = p === 'anthropic' ? `${base}/v1/models?limit=100` : `${base}/models`;
  const headers = p === 'anthropic' ? { 'x-api-key': key, 'anthropic-version': '2023-06-01' } : key ? { authorization: `Bearer ${key}` } : {};
  if (!key && p !== 'local' && p !== 'compatible') return { error: 'No API key saved for this provider.', kind: 'no-key' };
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: j?.error?.message || `HTTP ${r.status}`, kind: classify(r.status, j?.error?.message) };
    const ids = (j.data || j.models || []).map((m) => m.id || m.name).filter(Boolean);
    return { models: ids };
  } catch (err) { return { error: String(err.message || err), kind: 'network' }; }
}

function register() {
  ipcMain.handle('ti:ai-key-set', (_e, p, key) => {
    // 2.1 called this with the key only (Anthropic)
    if (key === undefined) { key = p; p = 'anthropic'; }
    try { if (key && (typeof key !== 'string' || key.length > 500)) return false; return writeKey(prov(p), key); } catch { return false; }
  });
  ipcMain.handle('ti:ai-key-info', (_e, p) => { const k = readKey(prov(p || 'anthropic')); return k ? { set: true, tail: k.slice(-4), encrypted: safeStorage.isEncryptionAvailable() } : { set: false, encrypted: safeStorage.isEncryptionAvailable() }; });
  ipcMain.handle('ti:ai-models', (_e, req) => listModels(req || {}));
  ipcMain.handle('ti:ai-stream', (e, id, req) => { stream(e.sender, String(id), req || {}); return true; });
  ipcMain.handle('ti:ai-cancel', (_e, id) => { const ac = running.get(String(id)); if (ac) ac.abort('cancelled'); return !!ac; });
  // 2.1 compatibility: one-shot request (used by "Test connection" in older builds)
  ipcMain.handle('ti:ai-chat', async (e, req) => new Promise((resolve) => {
    const id = `once-${Date.now()}-${Math.random()}`; let text = '';
    const sender = { send: (ch, m) => { if (m.id !== id) return; if (ch === 'ti:ai-chunk') text += m.delta; if (ch === 'ti:ai-done') resolve(m.error ? { error: m.kind === 'no-key' ? 'no-key' : m.error, status: m.status } : { text, usage: m.usage }); } };
    stream(sender, id, { provider: 'anthropic', model: 'claude-sonnet-5-5', ...req });
  }));
}

module.exports = { register, _test: { classify, buildRequest, readStream, baseUrl, stream, running } };
