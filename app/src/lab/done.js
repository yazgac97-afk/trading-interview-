// Finished modules: kept with their dates, part of every backup, and brought back for review after 3, 10, 30 and 90 days.
import { store } from '../core.js';
const D = 86400000, GAP = [3, 10, 30, 90]; export const all = () => store.get('lab.done', {}); export const get = (k) => all()[k] || null;
export const mark = (k) => { const a = all(), o = a[k], now = Date.now(); const due = o && o.t + GAP[Math.min(o.n, 3)] * D <= now; a[k] = o ? { f: o.f, t: due ? now : o.t, n: due ? o.n + 1 : o.n } : { f: now, t: now, n: 0 }; store.set('lab.done', a); return !o; };
export const unmark = (k) => { const a = all(); delete a[k]; store.set('lab.done', a); }; export const isDue = (k) => { const o = get(k); return !!o && o.t + GAP[Math.min(o.n, 3)] * D <= Date.now(); };
