// Small helpers for the live charts. Pure functions, no DOM.
import { N, npdf, bs, nice, fmt } from './math.js'
import { plot, bars, range } from './plot.js'
export { N, npdf, bs, nice, fmt, plot, bars, range }
export const n = (k, l, a, b, s, v, u = '') => ({ k, l, a, b, s, v, u })
export const o = (k, l, opts, v) => ({ k, l, o: opts, v: v ?? opts[0][0] })
export const act = (l = 'New sample') => ({ k: 'seed', act: l, v: 2 })
export const W = {}
export const def = (id, title, c, f, ...g) => { (W[id] ||= []).push({ title, c, f, g: g.map(([q, ok, hint]) => ({ q, ok, hint })) }) }
export const pc = (x, d = 1) => nice(x * 100, d) + '%'
export const usd = (x, d = 2) => (x < 0 ? '−$' : '$') + nice(Math.abs(x), d)
export const sg = (x, d = 2) => (x > 0 ? '+' : '') + nice(x, d)
export function Ni(p) { // inverse normal (Acklam)
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  if (p > 0.97575) return -Ni(1 - p)
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}
export function lnG(x) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + 0.5) * Math.log(t); for (const c of g) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x) }
export const C = (a, k) => k < 0 || k > a ? 0 : Math.round(Math.exp(lnG(a + 1) - lnG(k + 1) - lnG(a - k + 1)))
const lC = (a, k) => lnG(a + 1) - lnG(k + 1) - lnG(a - k + 1)
export const bin = (a, k, p) => k < 0 || k > a ? 0 : p === 0 ? +(k === 0) : p === 1 ? +(k === a) : Math.exp(lC(a, k) + k * Math.log(p) + (a - k) * Math.log(1 - p))
export const poi = (k, l) => k < 0 ? 0 : l === 0 ? +(k === 0) : Math.exp(k * Math.log(l) - l - lnG(k + 1))
export const betaPdf = (x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp(lnG(a + b) - lnG(a) - lnG(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x))
export function betaQ(q, a, b) { let s = 0; const m = 4000; for (let i = 0; i < m; i++) { s += betaPdf((i + 0.5) / m, a, b) / m; if (s >= q) return (i + 0.5) / m } return 1 }
export const gamPdf = (x, k, l) => x <= 0 ? 0 : Math.exp(k * Math.log(l) + (k - 1) * Math.log(x) - l * x - lnG(k))
export function rng(seed) { let a = (seed * 2654435761) >>> 0; const u = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; u.g = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return u }
export const sum = a => a.reduce((x, y) => x + y, 0), mean = a => sum(a) / a.length
export const sd = (a, k = 1) => { const m = mean(a); return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / Math.max(1, a.length - k)) }
export const cummax = a => Math.max(...a)
export const line = (f, a, b, k = 120) => range(a, b, k).map(x => [x, f(x)])
export const ymax = (pts, m = 1.1) => Math.max(1e-9, ...pts.map(p => p[1]).filter(isFinite)) * m
/** curve(s) with sensible axes */
export function curve(fs, a, b, s = {}) {
  const L = fs.map(([f, x = {}]) => ({ pts: Array.isArray(f) ? f : line(f, a, b), ...x })), ys = L.flatMap(l => l.pts.map(p => p[1])).concat((s.dots || []).map(d => d.y), (s.hlines || []).map(h => h.y)).filter(isFinite)
  let lo = s.lo ?? Math.min(...ys), hi = s.hi ?? Math.max(...ys); if (hi - lo < 1e-9) { hi += Math.abs(hi) * 0.1 || 1; lo -= Math.abs(lo) * 0.1 || 1 } const pad = (hi - lo) * 0.08
  return plot({ x: [a, b], y: [s.lo ?? (lo >= 0 && lo < pad * 2 ? 0 : lo - pad), s.hi ?? hi + pad], lines: L, ...s })
}
/** histogram of a sample with an optional curve on top */
export function histo(v, a, b, k, over, s = {}) {
  const h = Array(k).fill(0), w = (b - a) / k; for (const x of v) { const i = Math.floor((x - a) / w); if (i >= 0 && i < k) h[i]++ }
  const d = h.map(c => c / v.length / w), pts = [[a, 0]]; d.forEach((y, i) => pts.push([a + i * w, y], [a + (i + 1) * w, y])); pts.push([b, 0])
  return curve([[pts, { fill: true }], ...(over ? [[line(over, a, b), { accent: true }]] : [])], a, b, { lo: 0, yticks: [], ...s })
}
/** a small matrix as HTML: rows of cells; a cell is a string or [string, class] */
export const grid = (head, rows) => `<table class="wg"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => { const [t, k] = Array.isArray(c) ? c : [c]; return `<${i ? 'td' : 'th'}${k ? ` class="${k}"` : ''}>${t}</${i ? 'td' : 'th'}>` }).join('')}</tr>`).join('')}</tbody></table>`
export const near = (x, y, t = 0.005) => Math.abs(x - y) <= t
/** density / CDF tool used in several lessons */
export const DIST = {
  norm: ['Normal', x => npdf(x), x => N(x), [-4, 4]], exp: ['Exponential', x => x < 0 ? 0 : Math.exp(-x), x => x < 0 ? 0 : 1 - Math.exp(-x), [0, 5]], unif: ['Uniform', x => x >= 0 && x <= 1 ? 1 : 0, x => Math.min(1, Math.max(0, x)), [0, 1]],
  tri: ['f(x) = 2x', x => x >= 0 && x <= 1 ? 2 * x : 0, x => x <= 0 ? 0 : x >= 1 ? 1 : x * x, [0, 1]], logn: ['Lognormal', x => x <= 0 ? 0 : npdf(Math.log(x) / 0.5) / (0.5 * x), x => x <= 0 ? 0 : N(Math.log(x) / 0.5), [0, 4]],
}
export const distW = (d0, a0, b0) => [[o('d', 'Distribution', Object.entries(DIST).map(([k, v]) => [k, v[0]]), d0), n('a', 'Lower bound a', -4, 5, 0.05, a0), n('b', 'Upper bound b', -4, 5, 0.05, b0)], p => {
  const [, f, F, [x0, x1]] = DIST[p.d], a = Math.min(p.a, p.b), b = Math.max(p.a, p.b), P = F(b) - F(a), pts = line(f, x0, x1, 200)
  return { r: [['P(X ≤ a)', nice(F(a), 3)], ['P(a ≤ X ≤ b)', nice(P, 3), 'good'], ['P(X > b)', nice(1 - F(b), 3)]], x: { P, Fa: F(a), up: 1 - F(b), a, b }, chart: plot({ x: [x0, x1], y: [0, ymax(pts)], lines: [{ pts, accent: true }], band: { x0: Math.min(x1, Math.max(x0, a)), x1: Math.min(x1, Math.max(x0, b)), label: nice(P, 3) }, xlabel: 'x', ylabel: 'density', yticks: [] }), note: 'The shaded area on the density and the climb of the CDF from a to b are the same number.' }
}]
