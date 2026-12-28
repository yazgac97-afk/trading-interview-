// Optional AI layer. Off by default; works only after Eray switches it on and saves a key for a provider.
// Windows app: keys are encrypted by the OS and requests are made by the main process (the page never sees a key).
// Browser / single-file: the key stays in this browser only (never in backups) and the page calls the provider.
import { useSyncExternalStore } from 'react';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { desktop } from './persist';
import { loadPrefs, savePrefs } from './store';
import { examLocked } from './examlock';

export type Provider = 'anthropic' | 'openai' | 'compatible' | 'local';
export const PROVIDERS: { id: Provider; en: string; tr: string; base: string; needsKey: boolean }[] = [
  { id: 'anthropic', en: 'Anthropic (Claude)', tr: 'Anthropic (Claude)', base: 'https://api.anthropic.com', needsKey: true },
  { id: 'openai', en: 'OpenAI', tr: 'OpenAI', base: 'https://api.openai.com/v1', needsKey: true },
  { id: 'compatible', en: 'OpenAI-compatible endpoint', tr: 'OpenAI uyumlu uç nokta', base: '', needsKey: false },
  { id: 'local', en: 'Local model (OpenAI-compatible, e.g. Ollama)', tr: 'Yerel model (OpenAI uyumlu, ör. Ollama)', base: 'http://localhost:11434/v1', needsKey: false },
];
/** Model IDs confirmed in Anthropic's model overview (Dec 2026). Other providers: load the list from the provider. */
export const ANTHROPIC_SUGGESTED = ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'];

export type Depth = 'short' | 'medium' | 'long' | 'xl';
export type Style = 'step' | 'intuitive' | 'math' | 'shortcut' | 'trading' | 'socratic' | 'expert';
export interface Share { page: boolean; question: boolean; lesson: boolean; notes: boolean; mistakes: boolean; stats: boolean; goals: boolean }
export interface AiPrefs {
  enabled: boolean; provider: Provider; model: string; models: Partial<Record<Provider, string>>; baseUrl: Partial<Record<Provider, string>>;
  maxTokens: number; timeoutSec: number; depth: Depth; style: Style; lang: 'auto' | 'en' | 'tr'; share: Share; sendPage?: boolean;
}
const DEF: AiPrefs = {
  enabled: false, provider: 'anthropic', model: 'claude-sonnet-5-5', models: { anthropic: 'claude-sonnet-5-5' }, baseUrl: {},
  maxTokens: 2000, timeoutSec: 120, depth: 'medium', style: 'step', lang: 'auto',
  share: { page: true, question: true, lesson: true, notes: false, mistakes: true, stats: true, goals: true },
};
let cache: AiPrefs | null = null; let ver = 0; const subs = new Set<() => void>();
export const loadAi = (): AiPrefs => {
  if (cache) return cache;
  const raw = loadPrefs('ai', {} as Partial<AiPrefs>);
  const p: AiPrefs = { ...DEF, ...raw, share: { ...DEF.share, ...(raw.share ?? {}) }, models: { ...DEF.models, ...(raw.models ?? {}) }, baseUrl: { ...(raw.baseUrl ?? {}) } };
  if (raw.sendPage === false) p.share.page = false; // 2.1 setting
  p.model = p.models[p.provider] ?? (p.provider === 'anthropic' ? raw.model ?? DEF.model : '');
  return (cache = p);
};
export const saveAi = (p: Partial<AiPrefs>) => {
  const cur = loadAi(); const next = { ...cur, ...p };
  if (p.model !== undefined) next.models = { ...next.models, [next.provider]: p.model };
  if (p.provider && p.model === undefined) next.model = next.models[p.provider] ?? '';
  cache = next; savePrefs('ai', cache); ver++; subs.forEach((f) => f());
};
export const useAi = () => { useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ver); return loadAi(); };
export const baseFor = (p: AiPrefs) => p.baseUrl[p.provider] || PROVIDERS.find((x) => x.id === p.provider)!.base;

const bkey = (p: Provider) => (p === 'anthropic' ? 'ti-ai-key' : `ti-ai-key-${p}`); // outside the app's data prefix: never mirrored, exported or backed up
export async function setKey(key: string, provider = loadAi().provider): Promise<boolean> {
  const d = desktop(); let ok = false;
  if (d?.aiSetKey) ok = await d.aiSetKey(provider, key.trim());
  else { try { if (key.trim()) localStorage.setItem(bkey(provider), key.trim()); else localStorage.removeItem(bkey(provider)); ok = true; } catch { ok = false; } }
  // saving a key is the explicit switch-on: AI no longer stays off because a separate tick was missed
  saveAi(ok && key.trim() ? { enabled: true } : {}); return ok;
}
export async function keyInfo(provider = loadAi().provider): Promise<{ set: boolean; tail?: string; where: 'desktop' | 'browser'; encrypted?: boolean }> {
  const d = desktop();
  if (d?.aiKeyInfo) return { ...(await d.aiKeyInfo(provider)), where: 'desktop' };
  const k = localStorage.getItem(bkey(provider)) || '';
  return { set: !!k, tail: k.slice(-4), where: 'browser' };
}
export const providerNeedsKey = (p: Provider) => PROVIDERS.find((x) => x.id === p)!.needsKey;

export interface Msg { role: 'user' | 'assistant'; content: string; images?: string[] }
/** Provider wire format for one message; pictures (data URLs) go first for Anthropic, after the text for OpenAI-style APIs. */
export function wireMsg(m: Msg, anth: boolean): { role: string; content: unknown } {
  if (!m.images?.length || m.role !== 'user') return { role: m.role, content: m.content };
  if (anth) return { role: 'user', content: [...m.images.map((u) => { const [, mt, data] = /^data:([^;]+);base64,(.*)$/s.exec(u) ?? []; return { type: 'image', source: { type: 'base64', media_type: mt || 'image/png', data: data || '' } }; }), { type: 'text', text: m.content || ' ' }] };
  return { role: 'user', content: [{ type: 'text', text: m.content || ' ' }, ...m.images.map((u) => ({ type: 'image_url', image_url: { url: u } }))] };
}
export interface StreamDone { error?: string; kind?: string; usage?: { input?: number; output?: number }; ms?: number; partial?: boolean; attempts?: number; stop?: string }
/** True when the provider stopped because the answer reached the token limit (Anthropic: max_tokens, OpenAI-style: length). */
export const cutOff = (d: StreamDone) => d.stop === 'max_tokens' || d.stop === 'length';
/** 3.3.12: the room an answer gets grows with the chosen length, so Long/XL answers and Reasoning Maps are not cut off half way.
 * The setting in AI providers stays the lower bound. */
export const TOKENS_FOR: Record<Depth, number> = { short: 1500, medium: 3000, long: 6000, xl: 10000 };
export interface StreamHandle { cancel: () => void; done: Promise<StreamDone> }

/** Plain-language explanation of a provider error. */
export function explainError(kind: string | undefined, msg: string, tr: boolean): string {
  const T = (en: string, t: string) => (tr ? t : en);
  switch (kind) {
    case 'no-key': return T('No API key saved for this provider: Settings → AI providers.', 'Bu sağlayıcı için kayıtlı API anahtarı yok: Ayarlar → AI sağlayıcıları.');
    case 'auth': return T(`The provider rejected the key (${msg}). Check or replace it in Settings → AI providers.`, `Sağlayıcı anahtarı reddetti (${msg}). Ayarlar → AI sağlayıcıları’ndan kontrol edin veya değiştirin.`);
    case 'model': return T(`Model not available for this key (${msg}). Load the model list and pick another.`, `Model bu anahtarla kullanılamıyor (${msg}). Model listesini yükleyip başka bir model seçin.`);
    case 'rate': return T('Rate limit reached; the app retried twice. Wait a minute and try again.', 'Kullanım sınırına ulaşıldı; uygulama iki kez yeniden denedi. Bir dakika bekleyip tekrar deneyin.');
    case 'overloaded': case 'server': return T('The provider is busy or failing right now (retried twice). Try again shortly.', 'Sağlayıcı şu an yoğun veya hata veriyor (iki kez yeniden denendi). Biraz sonra tekrar deneyin.');
    case 'context': return T('The request is too long for this model. Turn off some shared context or clear the chat.', 'İstek bu model için çok uzun. Paylaşılan bağlamın bir kısmını kapatın veya sohbeti temizleyin.');
    case 'network': return T(`No connection to the provider (${msg}). Check the internet connection; the rest of the app keeps working offline.`, `Sağlayıcıya bağlanılamadı (${msg}). İnternet bağlantısını kontrol edin; uygulamanın geri kalanı çevrimdışı çalışmaya devam eder.`);
    case 'timeout': return T('The request timed out (Settings → AI providers → timeout).', 'İstek zaman aşımına uğradı (Ayarlar → AI sağlayıcıları → zaman aşımı).');
    case 'cancelled': return T('Stopped.', 'Durduruldu.');
    case 'config': return msg;
    case 'locked': return T('AI is paused while a Reference run is in progress. It is back as soon as you finish.', 'Bir Referans oyunu sürerken AI duraklatılır. Bitirince geri gelir.');
    default: return msg;
  }
}

let seq = 0;
/** Stream an answer. Text arrives through onChunk; the promise resolves when the answer is complete, stopped or failed. */
export function streamChat(system: string, messages: Msg[], onChunk: (d: string) => void, onStatus?: (s: string) => void, opts: { maxTokens?: number } = {}): StreamHandle {
  const p = loadAi();
  if (!p.enabled) return { cancel: () => {}, done: Promise.resolve({ error: 'AI is switched off in Settings.', kind: 'config' }) };
  // the exam lock sits at the transport, under every caller (panel, workspace, generator, detached window): during a
  // Reference run no request is built and nothing leaves the device, whatever the screen asked for
  if (examLocked()) return { cancel: () => {}, done: Promise.resolve({ error: 'AI is paused during a Reference run.', kind: 'locked' }) };
  const req = { provider: p.provider, model: p.model, baseUrl: p.baseUrl[p.provider], max_tokens: Math.min(16000, Math.max(p.maxTokens, opts.maxTokens ?? 0)), timeoutSec: p.timeoutSec, system, messages };
  const d = desktop();
  if (d?.aiStream) {
    const id = `s${Date.now()}-${++seq}`;
    const done = new Promise<StreamDone>((resolve) => { d.aiStream!(id, req, onChunk, resolve, (m: { status: string }) => onStatus?.(m.status)); });
    return { cancel: () => { d.aiCancel?.(id); }, done };
  }
  // phone (Android app): the request goes through Android's own HTTP client, not the WebView — no browser
  // CORS rules, real error messages, automatic retries; the answer appears in one piece when it is complete
  if (Capacitor.isNativePlatform()) {
    const st = { cancelled: false };
    let resolveCancel: (d: StreamDone) => void = () => {};
    const cancelled = new Promise<StreamDone>((r) => { resolveCancel = r; });
    const done = Promise.race([nativeChat(req, onChunk, st, onStatus), cancelled]);
    return { cancel: () => { st.cancelled = true; resolveCancel({ error: 'stopped', kind: 'cancelled', partial: false }); }, done };
  }
  const ac = new AbortController();
  return { cancel: () => ac.abort('cancelled'), done: browserStream(req, onChunk, ac) };
}

type Req = { provider: Provider; model: string; baseUrl?: string; max_tokens: number; timeoutSec: number; system: string; messages: Msg[] };
const errKind = (status: number, msg: string) => status === 401 || status === 403 ? 'auth' : status === 404 ? 'model' : status === 429 ? 'rate' : status === 529 ? 'overloaded' : /too long|context|maximum/i.test(msg) ? 'context' : status >= 500 ? 'server' : 'other';

/** Android: one non-streaming request through the native HTTP client, with up to two retries on 429/5xx. */
async function nativeChat(req: Req, onChunk: (d: string) => void, st: { cancelled: boolean }, onStatus?: (s: string) => void): Promise<StreamDone> {
  const key = (localStorage.getItem(bkey(req.provider)) || '').trim();
  if (!key && providerNeedsKey(req.provider)) return { error: 'no key', kind: 'no-key' };
  if (!req.model) return { error: 'No model selected (Settings → AI providers).', kind: 'config' };
  const base = (req.baseUrl || PROVIDERS.find((x) => x.id === req.provider)!.base).replace(/\/+$/, '');
  const anth = req.provider === 'anthropic';
  const t0 = Date.now();
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (st.cancelled) return { error: 'stopped', kind: 'cancelled' };
    let res;
    try {
      res = await CapacitorHttp.request({
        url: anth ? `${base}/v1/messages` : `${base}/chat/completions`, method: 'POST',
        headers: anth ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' } : { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
        data: anth ? { model: req.model, max_tokens: req.max_tokens, system: req.system, messages: req.messages.map((m) => wireMsg(m, true)) }
          : { model: req.model, max_tokens: req.max_tokens, messages: [{ role: 'system', content: req.system }, ...req.messages.map((m) => wireMsg(m, false))] },
        connectTimeout: 20000, readTimeout: Math.max(req.timeoutSec, 360) * 1000, responseType: 'json', // one piece: the whole answer must fit in the wait
      });
    } catch (e) {
      const m = (e as Error).message || String(e);
      if (/timeout|timed out/i.test(m)) return { error: m, kind: 'timeout' };
      if (attempt < 3) { onStatus?.(`retry ${attempt}…`); await new Promise((r) => setTimeout(r, 1500 * attempt)); continue; }
      return { error: m, kind: 'network' };
    }
    if (st.cancelled) return { error: 'stopped', kind: 'cancelled' };
    let j = res.data as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    if (typeof j === 'string') { try { j = JSON.parse(j); } catch { /* keep text */ } }
    if (res.status >= 200 && res.status < 300) {
      const text = anth ? (j?.content || []).filter((c: { type: string }) => c.type === 'text').map((c: { text: string }) => c.text).join('') : j?.choices?.[0]?.message?.content ?? '';
      if (text) onChunk(text);
      const u = j?.usage || {};
      return { usage: anth ? { input: u.input_tokens, output: u.output_tokens } : { input: u.prompt_tokens, output: u.completion_tokens }, ms: Date.now() - t0, attempts: attempt, stop: anth ? j?.stop_reason : j?.choices?.[0]?.finish_reason };
    }
    const msg = (typeof j === 'object' && (j?.error?.message || j?.message)) || `HTTP ${res.status}`;
    const kind = errKind(res.status, msg);
    if ((kind === 'rate' || kind === 'overloaded' || kind === 'server') && attempt < 3) {
      const ra = Number((res.headers || {})['retry-after'] ?? (res.headers || {})['Retry-After']);
      onStatus?.(`${kind} — retry ${attempt}…`);
      await new Promise((r) => setTimeout(r, Math.min(20, Number.isFinite(ra) && ra > 0 ? ra : 2 * attempt) * 1000));
      continue;
    }
    return { error: msg, kind };
  }
  return { error: 'failed', kind: 'other' };
}

/** Browser version (no main process): stream straight from the provider. */
async function browserStream(req: { provider: Provider; model: string; baseUrl?: string; max_tokens: number; timeoutSec: number; system: string; messages: Msg[] }, onChunk: (d: string) => void, ac: AbortController): Promise<StreamDone> {
  const key = localStorage.getItem(bkey(req.provider)) || '';
  if (!key && providerNeedsKey(req.provider)) return { error: 'no key', kind: 'no-key' };
  const base = (req.baseUrl || PROVIDERS.find((x) => x.id === req.provider)!.base).replace(/\/+$/, '');
  // 3.3.12: the timeout counts silence, not the whole answer — a long answer that keeps arriving is never cut off
  let timer = setTimeout(() => ac.abort('timeout'), req.timeoutSec * 1000);
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort('timeout'), req.timeoutSec * 1000); };
  const t0 = Date.now(); let got = false; let stop = '';
  try {
    const anth = req.provider === 'anthropic';
    const res = await fetch(anth ? `${base}/v1/messages` : `${base}/chat/completions`, {
      method: 'POST', signal: ac.signal,
      headers: anth ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }
        : { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify(anth ? { model: req.model, max_tokens: req.max_tokens, system: req.system, messages: req.messages.map((m) => wireMsg(m, true)), stream: true }
        : { model: req.model, max_tokens: req.max_tokens, stream: true, messages: [{ role: 'system', content: req.system }, ...req.messages.map((m) => wireMsg(m, false))] }),
    });
    if (!res.ok || !res.body) {
      const j = await res.json().catch(() => ({}));
      const msg = j?.error?.message || `HTTP ${res.status}`;
      const kind = res.status === 401 || res.status === 403 ? 'auth' : res.status === 404 ? 'model' : res.status === 429 ? 'rate' : res.status >= 500 ? 'server' : /too long|context/i.test(msg) ? 'context' : 'other';
      return { error: msg, kind };
    }
    const usage: StreamDone['usage'] = {};
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      alive(); buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim(); if (!data || data === '[DONE]') continue;
        let j: any; try { j = JSON.parse(data); } catch { continue; } // eslint-disable-line @typescript-eslint/no-explicit-any
        if (anth) {
          if (j.type === 'content_block_delta' && j.delta?.text) { got = true; onChunk(j.delta.text); }
          else if (j.type === 'message_start') usage.input = j.message?.usage?.input_tokens;
          else if (j.type === 'message_delta') { usage.output = j.usage?.output_tokens; stop = j.delta?.stop_reason || stop; }
        } else {
          const d = j.choices?.[0]?.delta?.content; if (d) { got = true; onChunk(d); }
          if (j.choices?.[0]?.finish_reason) stop = j.choices[0].finish_reason;
          if (j.usage) { usage.input = j.usage.prompt_tokens; usage.output = j.usage.completion_tokens; }
        }
      }
    }
    return { usage, ms: Date.now() - t0, stop };
  } catch (e) {
    if (ac.signal.aborted) return { error: 'stopped', kind: ac.signal.reason === 'timeout' ? 'timeout' : 'cancelled', partial: got };
    return { error: (e as Error).message, kind: 'network', partial: got };
  } finally { clearTimeout(timer); }
}

/** One-shot helper built on the stream (used by connection tests and generators). */
export async function chat(system: string, messages: Msg[]): Promise<string> {
  let text = '';
  const h = streamChat(system, messages, (d) => { text += d; });
  const r = await h.done;
  if (r.error && !(r.partial && r.kind === 'cancelled')) throw Object.assign(new Error(r.kind === 'no-key' ? 'no-key' : r.error), { kind: r.kind });
  return text;
}

export async function listModels(): Promise<{ models?: string[]; error?: string; kind?: string }> {
  const p = loadAi(); const d = desktop();
  if (d?.aiModels) return d.aiModels({ provider: p.provider, baseUrl: p.baseUrl[p.provider] });
  const key = (localStorage.getItem(bkey(p.provider)) || '').trim();
  const base = baseFor(p).replace(/\/+$/, '');
  if (Capacitor.isNativePlatform()) {
    const anth = p.provider === 'anthropic';
    try {
      const r = await CapacitorHttp.request({ url: anth ? `${base}/v1/models?limit=100` : `${base}/models`, method: 'GET', headers: anth ? { 'x-api-key': key, 'anthropic-version': '2023-06-01' } : key ? { authorization: `Bearer ${key}` } : {}, responseType: 'json', connectTimeout: 15000, readTimeout: 30000 });
      let j = r.data as any; if (typeof j === 'string') { try { j = JSON.parse(j); } catch { /* text */ } } // eslint-disable-line @typescript-eslint/no-explicit-any
      if (r.status < 200 || r.status >= 300) return { error: j?.error?.message || `HTTP ${r.status}`, kind: errKind(r.status, '') };
      return { models: (j?.data || []).map((m: { id: string }) => m.id) };
    } catch (e) { return { error: (e as Error).message, kind: 'network' }; }
  }
  try {
    const anth = p.provider === 'anthropic';
    const r = await fetch(anth ? `${base}/v1/models?limit=100` : `${base}/models`, { headers: anth ? { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } : key ? { authorization: `Bearer ${key}` } : {} });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: j?.error?.message || `HTTP ${r.status}`, kind: r.status === 401 ? 'auth' : 'other' };
    return { models: (j.data || []).map((m: { id: string }) => m.id) };
  } catch (e) { return { error: (e as Error).message, kind: 'network' }; }
}
