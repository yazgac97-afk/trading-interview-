// Pictures inside a question: none are needed, the live figures stand in fig.js.
import { h } from '../core.js';
const NS = 'http://www.w3.org/2000/svg'; export const sv = (t, a = {}, ...k) => { const e = document.createElementNS(NS, t); for (const [x, v] of Object.entries(a)) if (v != null) { if (x.startsWith('on')) e.addEventListener(x.slice(2), v); else e.setAttribute(x, v); } for (const c of k.flat()) if (c != null) e.append(c); return e; };
export const viz = () => null; void h;
