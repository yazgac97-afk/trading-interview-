// ===== Core: i18n, DOM helper, RNG, storage, shared UI =====
export const S = {
  lang: safeGet('qz.lang', 'tr'),
  theme: safeGet('qz.theme', 'tradermath'),
  density: safeGet('qz.density', 'compact'),
};
try { document.documentElement.lang = S.lang === 'en' || S.lang === '"en"' ? 'en' : 'tr'; } catch {}
function safeGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

export const L = (en, tr) => (S.lang === 'tr' ? (tr ?? en) : en);
export const LL = (pair) => (Array.isArray(pair) ? L(pair[0], pair[1]) : pair);
export function setLang(l) { S.lang = l; safeSet('qz.lang', l); try { document.documentElement.lang = l; } catch {} }
export function setDensity(d) { S.density = d; safeSet('qz.density', d); document.documentElement.dataset.density = d; }
export function setTheme(t) { S.theme = t; safeSet('qz.theme', t); document.documentElement.dataset.theme = t; }

// h('div.cls#id', {onclick, style, ...}, children...)
export function h(sel, props, ...kids) {
  let tag = 'div', id = null; const cls = [];
  sel.replace(/([.#]?)([^.#]+)/g, (_, p, n) => { if (p === '.') cls.push(n); else if (p === '#') id = n; else tag = n; });
  const el = document.createElement(tag);
  if (id) el.id = id;
  if (cls.length) el.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b); }
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list' && k !== 'type') { try { el[k] = v; } catch { el.setAttribute(k, v); } }
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids) {
    if (k == null || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
export const put = (el, ...kids) => { add(el, kids); return el; };
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

// ---------- RNG ----------
// seedable PRNG (mulberry32) so sessions and tests are reproducible
let _seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
function rnd() { _seed = (_seed + 0x6d2b79f5) >>> 0; let t = _seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const R = {
  seed(n) { _seed = n >>> 0; },
  state: () => _seed,
  f: () => rnd(),
  int: (a, b) => a + Math.floor(rnd() * (b - a + 1)),
  pick: (a) => a[Math.floor(rnd() * a.length)],
  chance: (p) => rnd() < p,
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  sample(a, n) { return R.shuffle(a).slice(0, n); },
  normal() { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); },
  weighted(items, w) { const s = w.reduce((a, b) => a + b, 0); let x = rnd() * s; for (let i = 0; i < items.length; i++) { x -= w[i]; if (x <= 0) return items[i]; } return items[items.length - 1]; },
};

// ---------- math helpers ----------
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
export const fact = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const round = (x, d = 2) => { const m = 10 ** d; return Math.round(x * m) / m; };
// number formatting: always a decimal point (also in Turkish)
export function fmt(x, d = 2, opts = {}) {
  if (x == null || !isFinite(x)) return '–';
  const neg = x < 0; let s = Math.abs(x).toFixed(d);
  if (opts.trim && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  let [i, f] = s.split('.');
  if (opts.sep !== false) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const out = f ? i + '.' + f : i;
  return (neg ? '−' : (opts.plus && x > 0 ? '+' : '')) + out;
}
export const money = (x, d = 0) => (x < 0 ? '−$' : '$') + fmt(Math.abs(x), d);
export const pct = (x, d = 0) => fmt(x * 100, d) + '%';
// parse user number input: accepts comma or point as decimal, a/b fractions, k/m suffix
export function num(s) { return parseNumCore(s); }
function numOld(s) {
  if (s == null) return NaN; s = String(s).trim().replace(/\s/g, '').replace(/−/g, '-');
  if (!s) return NaN;
  if (/^-?\d+\/\d+$/.test(s)) { const [a, b] = s.split('/').map(Number); return a / b; }
  let mult = 1; const m = s.match(/([kmb])$/i);
  if (m) { mult = { k: 1e3, m: 1e6, b: 1e9 }[m[1].toLowerCase()]; s = s.slice(0, -1); }
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  if (/e/i.test(s)) return Number(s) * mult;
  return /^-?\d*\.?\d+$/.test(s) ? Number(s) * mult : NaN;
}

// ---------- storage / history ----------
export const store = {
  get(k, d) { try { const v = localStorage.getItem('qz.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('qz.' + k, JSON.stringify(v)); } catch {} },
};
export function history(gameId) { return store.get('hist.' + gameId, []); }
// detailed trial/round data is kept for the most recent 25 sessions per game; older sessions keep their summary
export function saveResult(gameId, rec) {
  const hst = history(gameId); hst.push({ t: Date.now(), ...rec }); while (hst.length > 300) hst.shift();
  for (let i = 0; i < hst.length - 25; i++) { delete hst[i].trials; delete hst[i].rounds; }
  try { localStorage.setItem('qz.hist.' + gameId, JSON.stringify(hst)); }
  catch { for (const r of hst.slice(0, -1)) { delete r.trials; delete r.rounds; } try { localStorage.setItem('qz.hist.' + gameId, JSON.stringify(hst)); } catch { const last = hst.at(-1); delete last.trials; delete last.rounds; store.set('hist.' + gameId, hst); } }
}

// ---------- timing ----------
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Managed timers that are auto-cancelled when a game is closed.
export class Clock {
  constructor() { this.ids = new Set(); this.rafs = new Set(); this.dead = false; this.keys = []; }
  after(ms, fn) { const id = setTimeout(() => { this.ids.delete(id); if (!this.dead) fn(); }, ms); this.ids.add(id); return id; }
  every(ms, fn) { const id = setInterval(() => { if (!this.dead) fn(); }, ms); this.ids.add(id); return id; }
  cancel(id) { clearTimeout(id); clearInterval(id); this.ids.delete(id); }
  frame(fn) { const loop = (t) => { if (this.dead) return; if (fn(t) !== false) this.rafs.add(requestAnimationFrame(loop)); }; this.rafs.add(requestAnimationFrame(loop)); }
  wait(ms) { return new Promise((r) => this.after(ms, r)); }
  // one active key handler at a time (a new call replaces the previous one)
  key(fn) { for (const f of this.keys) window.removeEventListener('keydown', f); this.keys = []; const born = performance.now(); const f = (e) => { if (e.timeStamp && e.timeStamp <= born) return; /* ignore the key press that created this handler */ if (!this.dead && !(e.target && e.target.tagName === 'INPUT' && !/^(Enter|Escape)$/.test(e.key) && !fn.inputsOk)) fn(e); }; window.addEventListener('keydown', f); this.keys.push(f); }
  kill() { this.dead = true; for (const id of this.ids) { clearTimeout(id); clearInterval(id); } for (const r of this.rafs) cancelAnimationFrame(r); for (const f of this.keys) window.removeEventListener('keydown', f); }
}

// countdown bar element; returns {el, start(sec,onEnd), stop(), left()}
export function timeBar(clock) {
  const fill = h('div.tb-fill'), txt = h('span.tb-txt');
  const el = h('div.timebar', fill, txt);
  let end = 0, total = 1, on = null, running = false;
  const tick = () => {
    if (!running) return false;
    const left = Math.max(0, end - performance.now());
    fill.style.width = (100 * left / total) + '%';
    fill.classList.toggle('warn', left < total * 0.25);
    txt.textContent = (left / 1000).toFixed(left < 10000 ? 1 : 0) + 's';
    if (left <= 0) { running = false; on && on(); return false; }
  };
  return {
    el,
    start(sec, onEnd) { total = sec * 1000; end = performance.now() + total; on = onEnd; if (!running) { running = true; clock.frame(tick); } },
    stop() { running = false; },
    left() { return Math.max(0, end - performance.now()) / 1000; },
    hide(b) { el.style.visibility = b ? 'hidden' : ''; },
  };
}

// ---------- shared UI bits ----------
export function seg(options, value, onChange, cls = '') {
  const wrap = h('div.seg' + (cls ? '.' + cls : ''));
  const draw = () => {
    clear(wrap);
    for (const o of options) {
      const v = typeof o === 'object' && !Array.isArray(o) ? o.v : o;
      const lab = typeof o === 'object' && !Array.isArray(o) ? LL(o.l) : String(o);
      wrap.appendChild(h('button.seg-b' + (v === value ? '.on' : ''), { onclick: () => { value = v; draw(); onChange(v); } }, lab));
    }
  };
  draw();
  return wrap;
}
export function btn(label, onclick, cls = '') { return h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { onclick }, label); }
export function numInput(placeholder, onEnter, opts = {}) {
  const i = h('input.inp', { type: 'text', inputMode: opts.mode || 'decimal', placeholder: placeholder || '', autocomplete: 'off' });
  i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter && onEnter(i.value); } });
  return i;
}
export function toast(msg, kind = '') {
  const t = h('div.toast' + (kind ? '.' + kind : ''), msg); document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 1600); setTimeout(() => t.remove(), 2100);
}
export function flash(el, kind) { el.classList.remove('fl-good', 'fl-bad'); void el.offsetWidth; el.classList.add(kind === 'good' ? 'fl-good' : 'fl-bad'); }
export function stat(label, value, cls = '') { return h('div.stat' + (cls ? '.' + cls : ''), h('div.stat-v', value), h('div.stat-l', label)); }
export function panel(title, ...kids) { return h('div.panel', title ? h('div.panel-h', title) : null, ...kids); }
export function note(...kids) { return h('div.note', ...kids); }
export function kbd(k) { return h('span.kbd', k); }

// ---------- playing cards & dice ----------
export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankLabel = (v) => RANKS[v] || String(v);
export function cardEl(v, suit, opts = {}) {
  if (opts.hidden) return h('div.card.back', h('div.card-back-pat'));
  const red = suit === '♥' || suit === '♦';
  return h('div.card' + (red ? '.red' : '') + (opts.small ? '.sm' : ''),
    h('div.c-tl', rankLabel(v), h('br'), suit), h('div.c-mid', suit), opts.value != null ? h('div.c-val', String(opts.value)) : null);
}
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
export function dieEl(v, opts = {}) {
  if (opts.hidden) return h('div.die.hid', '?');
  const d = h('div.die' + (opts.small ? '.sm' : ''));
  for (let i = 1; i <= 9; i++) d.appendChild(h('span' + ((PIPS[v] || []).includes(i) ? '.pip' : '')));
  return d;
}

// Simple sparkline svg of scores
export function sparkline(values, w = 260, hgt = 54) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`); svg.setAttribute('class', 'spark');
  if (values.length < 2) { const t = document.createElementNS(ns, 'text'); t.setAttribute('x', 4); t.setAttribute('y', hgt / 2); t.textContent = L('Your first sessions start the chart.', 'İlk oturumların grafiği başlatır.'); svg.appendChild(t); return svg; }
  const mn = Math.min(...values), mx = Math.max(...values), sp = mx - mn || 1;
  const pts = values.map((v, i) => [4 + i * (w - 8) / (values.length - 1), hgt - 6 - (v - mn) / sp * (hgt - 12)]);
  const p = document.createElementNS(ns, 'polyline'); p.setAttribute('points', pts.map((q) => q.join(',')).join(' ')); svg.appendChild(p);
  const c = document.createElementNS(ns, 'circle'); const last = pts[pts.length - 1]; c.setAttribute('cx', last[0]); c.setAttribute('cy', last[1]); c.setAttribute('r', 3); svg.appendChild(c);
  return svg;
}

// result table helper: rows = [[cells...], ...]
export function table(head, rows, cls = '') {
  return h('table.tbl' + (cls ? '.' + cls : ''), head ? h('thead', h('tr', head.map((c) => h('th', c)))) : null,
    h('tbody', rows.map((r) => h('tr', r.map((c) => (c instanceof Node ? h('td', c) : h('td', c == null ? '' : String(c))))))));
}

export const sideL = (s) => ({ buy: L('buy', 'al'), sell: L('sell', 'sat'), skip: L('skip', 'geç'), timeout: '—', aside: '—', hi: L('higher', 'büyük'), lo: L('lower', 'küçük') }[s] ?? s);

// reaction-time statistics (ms)
export function rtStats(a) {
  const x = a.filter((v) => isFinite(v)).slice().sort((p, q) => p - q); const n = x.length; if (!n) return null;
  const q = (p) => x[Math.min(n - 1, Math.max(0, Math.ceil(p * n) - 1))]; const mean = x.reduce((s, v) => s + v, 0) / n;
  const variance = x.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  return { n, mean, median: n % 2 ? x[(n - 1) / 2] : (x[n / 2 - 1] + x[n / 2]) / 2, p90: q(0.9), p95: q(0.95), sd: Math.sqrt(variance), variance };
}
export function rtRow(a) { const r = rtStats(a); if (!r) return null; const f = (v) => fmt(v / 1000, 3) + 's';
  return h('div.row', { style: { justifyContent: 'center', gap: '14px', marginTop: '6px', fontSize: '12px' } }, ...[[L('Mean RT', 'Ort. RT'), f(r.mean)], [L('Median', 'Medyan'), f(r.median)], ['P90', f(r.p90)], ['P95', f(r.p95)], [L('SD', 'SS'), f(r.sd)], ['n', String(r.n)]].map(([k, v]) => h('span', h('span.dimc', k + ' '), h('b.mono', v)))); }
export const favs = { all: () => store.get('favs', []), has: (id) => store.get('favs', []).includes(id), toggle(id) { const a = store.get('favs', []); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); store.set('favs', a); } };
// cognitive-session detail: trials = [{rt (ms), ok, cond?}], prem = responses before the stimulus
export function cogDetail(trials, prem = 0, conds = null) {
  const ok = trials.filter((t) => t.ok && isFinite(t.rt)); const all = ok.map((t) => t.rt); if (!all.length) return null;
  const antic = trials.filter((t) => isFinite(t.rt) && t.rt < 150).length; const half = Math.floor(ok.length / 2);
  const m1 = rtStats(ok.slice(0, half).map((t) => t.rt)), m2 = rtStats(ok.slice(half).map((t) => t.rt));
  const rows = conds ? conds.map(([k, n]) => { const tt = trials.filter((t) => t.cond === k); const r = rtStats(tt.filter((t) => t.ok).map((t) => t.rt)); return [LL(n), String(tt.length), tt.length ? Math.round((100 * tt.filter((t) => t.ok).length) / tt.length) + '%' : '–', r ? fmt(r.median, 0) : '–', r ? fmt(r.p90, 0) : '–', r ? fmt(r.sd, 0) : '–']; }) : null;
  return h('div', { style: { marginTop: '8px' } }, rtRow(all),
    h('div.row', { style: { justifyContent: 'center', gap: '14px', fontSize: '12px', marginTop: '4px' } },
      h('span', h('span.dimc', L('Premature presses ', 'Erken basış ')), h('b.mono', String(prem))), h('span', h('span.dimc', L('Anticipations (<150 ms) ', 'Öngörü (<150 ms) ')), h('b.mono', String(antic))),
      m1 && m2 ? h('span', h('span.dimc', L('Fatigue (2nd-half − 1st-half median) ', 'Yorgunluk (2. yarı − 1. yarı medyan) ')), h('b.mono' + (m2.median - m1.median > 30 ? '.bad' : ''), (m2.median - m1.median >= 0 ? '+' : '') + fmt(m2.median - m1.median, 0) + ' ms')) : null),
    rows ? table([L('Condition', 'Koşul'), 'n', L('Accuracy', 'İsabet'), L('Median ms', 'Medyan ms'), 'P90 ms', L('SD ms', 'SS ms')], rows, 'nums') : null);
}
// ex-ante decision quality vs outcome (never judged by hindsight). good: true/false/null(no decision); out: realised P&L
export function dq(good, out) {
  if (good == null) return h('span.dimc', '—');
  const fav = out > 0; const [c, en, tr] = good ? (fav ? ['good', 'Good decision · favourable outcome', 'İyi karar · olumlu sonuç'] : ['good', 'Good decision · unfavourable outcome', 'İyi karar · olumsuz sonuç']) : fav ? ['warn', 'Poor decision · lucky outcome', 'Zayıf karar · şanslı sonuç'] : ['bad', 'Poor decision · unfavourable outcome', 'Zayıf karar · olumsuz sonuç'];
  return h('span.' + c, { style: { fontFamily: 'var(--sans)', fontSize: '11.5px' } }, L(en, tr));
}
export function dqChips(items) { const c = {}; for (const [g, o] of items) { if (g == null) continue; const k = dq(g, o).textContent; c[k] = (c[k] || 0) + 1; }
  return h('div', h('div.note', { style: { textAlign: 'center', marginTop: '6px' } }, L('Decisions are judged ex ante (with the information you had), never by the revealed outcome.', 'Kararlar sonuca göre değil, elindeki bilgiyle (ex ante) değerlendirilir.')), h('div.chips', { style: { justifyContent: 'center' } }, Object.entries(c).map(([k, v]) => h('span.chip', `${k}: ${v}`)))); }

// shared number parser (also used by the answer engine): Turkish/English separators, fractions, %, scientific, k/m/b
export function parseNumCore(raw) {
  if (raw == null) return NaN; let s = String(raw).trim().replace(/\s/g, '').replace(/−/g, '-').replace(/[×x]10\^/i, 'e');
  if (!s) return NaN; let mult = 1;
  if (s.endsWith('%')) { mult = 0.01; s = s.slice(0, -1); }
  const sfx = s.match(/([kmb])$/i); if (sfx) { mult *= { k: 1e3, m: 1e6, b: 1e9 }[sfx[1].toLowerCase()]; s = s.slice(0, -1); }
  if (/^-?\d+(?:[.,]\d+)?\/-?\d+(?:[.,]\d+)?$/.test(s)) { const [a, b] = s.split('/').map((x) => Number(x.replace(',', '.'))); return b === 0 ? NaN : (a / b) * mult; }
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  // v1.8: "0,375" / "-0,375" is always a decimal; in Turkish a single comma is the decimal separator ("1,375" = 1.375); English grouping needs a non-zero lead
  else if (/^-?0,\d+$/.test(s) || (S.lang === 'tr' && /^-?\d+,\d+$/.test(s))) s = s.replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
  return Number(s) * mult;
}

// v1.8: dates follow the interface language (tr-TR / en-GB), never the OS default
window.__loc = () => (S.lang === 'tr' ? 'tr-TR' : 'en-GB');
// v1.8: durations as m:ss (never 0.6 vs 0.7 min)
export const durTxt = (ms) => { if (!(ms > 0)) return '–'; const s = Math.round(ms / 1000); return s < 60 ? s + (S.lang === 'tr' ? ' sn' : ' s') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
