// Progress per skill, adaptive selection, mistakes, sessions. Everything lives under tol.lab.* and never touches the older game records.
import { store } from '../core.js';
import { SK, byId, AC } from './skills.js';
import { rulesOf } from './deep.js';
import { update, levelOf, chance } from './adapt.js';
export const DAY = 86400000; export const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
export const DEF = { tol: 'auto', ask: 'app', preset: 'mental', ace: 0, f10: false, auto: 0, autoOpt: true, autoBy: {}, timer: true, forms: true, focus: AC.map((a) => a[0]) };
const NEWAC = ['gx', 'copt', 'cprob']; export const set = () => { const o = { ...DEF, ...store.get('lab.set', {}) }; if (!o.ac2 && !NEWAC.some((x) => o.focus.includes(x)) && ['greeks', 'pos', 'cards', 'dice'].every((x) => o.focus.includes(x))) o.focus = [...o.focus, ...NEWAC]; return o; }; export const save = (o) => store.set('lab.set', { ...store.get('lab.set', {}), ...o });
export const all = () => store.get('lab.st', {}); export const stat = (id) => all()[id] || { n: 0, c: 0, r: [], lv: 1 };
const REV = [1, 3, 7, 14, 30];
export const ET = { sign: ['Sign', 'İşaret'], dec: ['Decimal place', 'Ondalık yeri'], con: ['Concept', 'Kavram'], den: ['Denominator', 'Payda'], calc: ['Arithmetic', 'Aritmetik'], unit: ['Unit or scale', 'Birim ya da ölçek'], pick: ['Wrong choice', 'Yanlış seçim'], time: ['Out of time', 'Süre bitti'], oth: ['Unclassified', 'Sınıflanmamış'] };
export function classify(q, y, late) { if (late) return { et: 'time' }; if (q.opt) return { et: 'pick' }; if (!Number.isFinite(y)) return { et: 'oth' }; const near = (a, b) => Math.abs(a - b) <= Math.min(Math.max(q.tol, Math.abs(b) * 0.004), Math.max(Math.abs(b) * 0.025, 1e-9));
  const hit = (q.e || []).find(([v]) => near(y, v)); if (hit) { const w = hit[1][0]; return { et: /sign|reversed/i.test(w) ? 'sign' : /denominator|divide by|divided by|÷|over/i.test(w) && q.prob ? 'den' : /per 100|per point|percent|unit|multiplier/i.test(w) ? 'unit' : 'con', why: hit[1] }; }
  if (q.a && near(-y, q.a)) return { et: 'sign', why: ['The size is right, the sign is reversed.', 'Büyüklük doğru, işaret ters.'] };
  if (q.a) for (const k of [10, 100, 1000, 0.1, 0.01, 0.001]) if (near(y, q.a * k)) return { et: k === 100 || k === 0.01 ? 'unit' : 'dec', why: ['The digits are right, the decimal place is off by a factor of ' + (k > 1 ? k : Math.round(1 / k)) + '.', 'Rakamlar doğru, ondalık yeri ' + (k > 1 ? k : Math.round(1 / k)) + ' kat kaymış.'] };
  if (q.prob && near(y, 1 - q.a)) return { et: 'con', why: ['This is the probability of the opposite event.', 'Bu, tersinin olasılığı.'] };
  const st = (q.s || []).slice(0, -1).find(([, , v]) => Math.abs(v) > 1e-9 && near(y, v)); if (st) return { et: 'con', why: [`You stopped at an intermediate step: ${st[0][0]}.`, `Ara adımda kaldın: ${st[0][1]}.`] };
  if (q.a && Math.abs(y / q.a - 1) < 0.12) return { et: 'calc', why: ['The method looks right; an arithmetic step slipped.', 'Yöntem doğru görünüyor; bir aritmetik adımı kaymış.'] }; return { et: 'oth' }; }
// one answered question. ok: true/false, help: hints used (counts as half)
export function record(id, { ok, ms, help, et, lv = 1, hl = help ? 1 : 0, fm, guide }) { if (!byId[id]) return; const a = all(); const s = a[id] || { n: 0, c: 0, r: [], lv: 1, rv: -1 }; const now = Date.now(); const good = ok && !help; const due = s.due && now >= s.due;
  s.n++; if (ok) s.c++; s.r.push([ok ? (help ? 0.5 : 1) : 0, Math.round(ms), dayKey(now), lv, due ? 1 : 0]); s.r = s.r.slice(-40); s.t = now; if (et && !ok) { s.e = s.e || {}; s.e[et] = (s.e[et] || 0) + 1; }
  if (!ok) { s.rv = 0; s.due = now + DAY; } else if (good && (due || !s.due)) { s.rv = Math.min(REV.length - 1, (s.rv ?? -1) + 1); s.due = now + REV[s.rv] * DAY; }
  update(s, id, { ok, hl, ms, lv, fm, guide }); a[id] = s; const want = levelOf(id, a), run = s.r.slice(-3); if (want > s.lv && s.n >= 3 && run.every((x) => x[0] === 1)) { s.lv++; s.up = now; } else if (want < s.lv && run.length >= 2 && run.slice(-2).some((x) => !x[0]) && chance(id, s.lv, a) < 0.45) { s.lv--; s.dn = now; }
  a[id] = s; if (!ok) dueRules(id); store.set('lab.st', a); return s; }
// rules of a missed topic come up again in the next rule drill
function dueRules(id) { const fc = store.get('lab.fc', {}); for (const x of rulesOf(id)) fc[x.k] = { iv: 0, due: Date.now() }; store.set('lab.fc', fc); }
export const acc = (s, k = 20) => { const r = (s.r || []).slice(-k); return r.length ? r.reduce((p, x) => p + x[0], 0) / r.length : null; };
export const med = (s) => { const x = (s.r || []).filter((y) => y[0] > 0).map((y) => y[1]).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : null; };
export const mastery = (s) => { const a = acc(s); if (a == null) return 0; const reach = Math.min(1, s.r.length / 12); const lvl = (s.lv - 1) / 3; return Math.max(0, Math.min(1, a * reach * (0.62 + lvl) + (s.rv > 0 ? 0.05 * s.rv : 0))); };
export const isDue = (id, a = all()) => { const s = a[id]; return !!(s && s.due && s.due <= Date.now()); }; export const tomorrow = (id) => { const a = all(); const s = a[id] || { n: 0, c: 0, r: [], lv: 1, rv: 0 }; s.due = Date.now() + DAY * 0.6; s.rv = 0; a[id] = s; store.set('lab.st', a); };
export const isWeak = (s) => s && s.r.length >= 3 && acc(s, 10) < 0.75;
// adaptive list of n skill ids: due reviews, weak skills, then new skills in teaching order; no skill twice in a row
export function pick(n, acs = null, R = Math.random) { const a = all(); const f = acs && acs.length ? acs : set().focus; const pool = SK.filter((s) => f.includes(s.ac)); const sh = (x) => x.map((v) => [R(), v]).sort((p, q) => p[0] - q[0]).map((v) => v[1]);
  const due = sh(pool.filter((s) => isDue(s.id, a))), weak = pool.filter((s) => isWeak(a[s.id])).sort((p, q) => acc(a[p.id], 10) - acc(a[q.id], 10)), known = sh(pool.filter((s) => a[s.id] && !due.includes(s) && !weak.includes(s)));
  const byAc = f.map((id) => pool.filter((s) => s.ac === id && !a[s.id]).sort((p, q) => p.lv - q.lv)); const fresh = []; for (let i = 0; byAc.some((x) => x[i]); i++) for (const x of byAc) if (x[i]) fresh.push(x[i]); fresh.sort((p, q) => p.lv - q.lv);
  const want = [[due, 0.4], [weak, 0.35], [fresh.slice(0, Math.max(3, Math.ceil(n * 0.3))), 0.25], [known, 0.1]].filter((x) => x[0].length); if (!want.length) return []; const tw = want.reduce((p, x) => p + x[1], 0); const out = [];
  for (const [list, w] of want) { const k = Math.max(1, Math.round((n * w) / tw)); for (let i = 0; i < k; i++) out.push(list[i % list.length].id); }
  while (out.length < n) { const l = want[Math.floor(R() * want.length)][0]; out.push(l[Math.floor(R() * l.length)].id); }
  const o = sh(out).slice(0, n); for (let i = 1; i < o.length; i++) if (o[i] === o[i - 1]) { const j = o.findIndex((x, k) => k > i && x !== o[i]); if (j > 0) [o[i], o[j]] = [o[j], o[i]]; } return o; }
export const levelFor = (id, want = 'auto') => (want === 'auto' ? stat(id).lv || 1 : +want);
// ---- mistakes ----
export const mis = () => store.get('lab.mis', []); export const setMis = (m) => store.set('lab.mis', m.slice(-400));
const mk = (x) => x.key || `${x.id}|${x.seed}|${x.d}|${JSON.stringify(x.opts || {})}`;
export function addMis(x) { const m = mis(); const k = mk(x); const o = m.find((y) => mk(y) === k); if (o) { o.n = (o.n || 1) + 1; o.y = x.y; o.t = Date.now(); o.et = x.et; o.ok = 0; delete o.done; } else m.push({ ...x, t: Date.now(), n: 1, ok: 0 }); setMis(m); }
export function fixMis(x) { const m = mis(); const k = mk(x); const o = m.find((y) => mk(y) === k); if (!o) return; const d = dayKey(); if (o.okd !== d) { o.ok = (o.ok || 0) + 1; o.okd = d; } if (o.ok >= 2) o.done = Date.now(); setMis(m); }
export const dropMis = (x) => { const k = mk(x); setMis(mis().filter((y) => mk(y) !== k)); };
export const openMis = () => mis().filter((x) => !x.done);
// ---- sessions ----
export const log = () => store.get('lab.log', []); export const addLog = (r) => store.set('lab.log', [...log(), r].slice(-300));
export function totals() { const l = log(); const today = dayKey(); const days = new Set(l.map((x) => dayKey(x.t))); let streak = 0; for (let t = Date.now(); ; t -= DAY) { if (days.has(dayKey(t))) streak++; else if (streak || dayKey(t) !== today) break; if (streak > 3000) break; } return { today: l.filter((x) => dayKey(x.t) === today).reduce((p, x) => p + x.n, 0), week: l.filter((x) => Date.now() - x.t < 7 * DAY).reduce((p, x) => p + x.n, 0), all: l.reduce((p, x) => p + x.n, 0), streak, due: SK.filter((s) => isDue(s.id)).length }; }
// ---- data-based recommendation: strongest contrast inside one group, or the weakest skill ----
export function advice() { const a = all(); const rows = SK.filter((s) => a[s.id] && a[s.id].r.length >= 4).map((s) => { const r = a[s.id].r.slice(-20); return { s, n: r.length, ok: r.filter((x) => x[0] === 1).length, v: acc(a[s.id]) }; }); const w = rows.filter((x) => x.v < 0.8).sort((p, q) => p.v - q.v)[0]; if (!w) return null; const g = rows.filter((x) => x.s.ac === w.s.ac && x.v >= 0.85).sort((p, q) => q.v - p.v)[0]; return { weak: w, good: g }; }
export const qOpts = () => { const s = set(); return { real: s.preset === 'real', ...(s.ace ? { ace: s.ace } : {}), ...(s.f10 ? { f10: true } : {}) }; };
