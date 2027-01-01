// Goal, state of every module (new, in progress, solid), the weakest ones, and the level test. Everything is read from the answers already kept.
import { L, h, store } from '../core.js'; import * as Dn from './done.js'; import * as St from './state.js'; import { CHAP, coreOf, idsOf, chProg, status, passed } from './path.js'; import { byId } from './skills.js'; import * as Fm from './fast/fm.js'; import { byD } from './rep/decks.js'; import * as Rs from './rep/store.js'; import { oldDone } from './old.js';
const P = (a, b) => [a, b];
export const GOALS = [['zero', P('From zero', 'Sıfırdan'), P('Physics first, mathematics only where it is needed', 'Önce fizik, matematik yalnız gerektiği kadar')], ['atom', P('Atoms and particles', 'Atom ve parçacık'), P('Light, atoms, nuclei, forces', 'Işık, atom, çekirdek, kuvvet')], ['calc', P('Calculating quantum mechanics', 'Kuantum hesabı'), P('Arrows, matrices, wave functions, spin', 'Ok, matris, dalga fonksiyonu, spin')]];
export const goal = () => store.get('lab.goal', ''); export const setGoal = (g) => store.set('lab.goal', g);
const share = (l, f) => (l.length ? l.filter(f).length / l.length : 0);
const raw = (k) => { const i = k.indexOf(':'), t = k.slice(0, i), x = k.slice(i + 1); if (t === 's') return status(x); if (t === 'path') { const p = chProg(CHAP.find((c) => c.id === x)); return p.done ? 'ok' : p.seen ? 'work' : 'new'; } if (t === 'deck') { const s = Rs.stat(byD[x]); return s.firm >= s.n * 0.8 ? 'ok' : s.seen ? 'work' : 'new'; } if (t === 'les') return oldDone(x) ? 'ok' : 'new';
  if (t === 'fast') { const d = store.get('lab.fast', {}), l = Fm.T.filter((y) => y.m === x); if (l.length) return l.every((y) => { const r = d.tr?.[y.id]?.r || []; return r.length >= 8 && r.slice(-10).filter(Boolean).length >= 8; }) ? 'ok' : l.some((y) => d.tr?.[y.id]) ? 'work' : 'new'; return 'new'; }
  if (k === 'tool:arith') return Object.keys(store.get('lab.ar.st', {})).length ? 'work' : 'new'; return 'new'; };
export const statOf = (k) => { if (Dn.get(k)) return 'ok'; let s = 'new'; try { s = raw(k); } catch { s = 'new'; } return s === 'new' && (store.get('lab.tr', {})[k] || store.get('lab.rd', {})[k]) ? 'work' : s; };
export const STN = { new: P('New', 'Yeni'), work: P('In progress', 'Çalışılıyor'), ok: P('Solid', 'Oturdu') };
export const sdot = (k) => { const s = statOf(k); return h('span.sdot.' + s, L(...STN[s])); };
export const tried = (k) => !!store.get('lab.tr', {})[k] || raw(k) !== 'new';
export function weakest() { const a = St.all(), o = []; for (const id of Object.keys(a)) if (byId[id] && St.isWeak(a[id])) o.push(['s:' + id, St.acc(a[id], 10)]); return o.sort((x, y) => x[1] - y[1]); } void share;
// ---- level test: three minutes. One question of a chapter; right: a second one; wrong: the next chapter
const EASY = (c) => coreOf(c).filter((id) => byId[id].lv <= 2); const sh = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const placeStart = (order) => ({ q: order.filter((c) => !passed(c)).map((c) => ({ c: c.id, l: sh(EASY(c).length > 1 ? EASY(c) : idsOf(c)).slice(0, 2), r: [] })), at: 0 });
export function placeNext(pl, last) { let o = pl.q[pl.at]; if (o && last !== undefined) { o.r.push(last ? 1 : 0); if (!last || o.r.length >= 2) { pl.at++; o = pl.q[pl.at]; } } return o ? { id: o.l[o.r.length], c: o.c } : null; }
export function placeSave(pl) { const p = store.get('lab.path', {}), ex = (p.ex = p.ex || {}), done = pl.q.filter((o) => o.r.length === 2 && o.r.every(Boolean)).map((o) => o.c); for (const c of done) if (!(ex[c]?.best >= 0.75)) ex[c] = { best: 0.75, last: ex[c]?.last ?? 0.75, t: Date.now(), pl: 1 }; store.set('lab.path', p); store.set('lab.plc', { t: Date.now(), done, seen: pl.q.filter((o) => o.r.length).map((o) => o.c) }); return done; }
export function placeUndo() { const p = store.get('lab.path', {}); for (const [c, x] of Object.entries(p.ex || {})) if (x.pl && x.last === 0.75) delete p.ex[c]; store.set('lab.path', p); }
