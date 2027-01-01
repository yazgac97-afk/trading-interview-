// Lab maths engine: pure functions, no DOM, no app state. Everything the lab grades comes from here.
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const C = (n, k) => { if (k < 0 || k > n || n < 0) return 0; k = Math.min(k, n - k); let r = 1; for (let i = 1; i <= k; i++) r = Math.round((r * (n - k + i)) / i); return r; };
export const fact = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const mean = (a) => sum(a) / a.length;
export const varP = (a) => { const m = mean(a); return sum(a.map((x) => (x - m) ** 2)) / a.length; };
// seeded generator: a question is reproduced from (skill, seed, level, options)
export function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const o = { f, int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: (a) => a[Math.floor(f() * a.length)], chance: (p) => f() < p, shuffle: (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  o.sample = (a, n) => o.shuffle(a).slice(0, n); o.normal = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * f()); }; return o; }

// ---------- cards ----------
export const valOf = (rank, ace = 1) => (rank === 1 ? ace : rank); // rank 1..13
export const deck = ({ ace = 1, suits = ['♠', '♥', '♦', '♣'], decks = 1 } = {}) => { const o = []; for (let k = 0; k < decks; k++) for (const s of suits) for (let r = 1; r <= 13; r++) o.push({ r, s, v: valOf(r, ace) }); return o; };
export const without = (d, cards) => { const o = d.slice(); for (const c of cards) { const i = o.findIndex((x) => x.r === c.r && x.s === c.s); if (i < 0) throw new Error('card not in deck'); o.splice(i, 1); } return o; };
export const count = (d, f) => d.filter(f).length;
export const pOf = (d, f) => count(d, f) / d.length;
// exact distribution of the total of k cards drawn without replacement (choose k of the physical cards): Map total -> number of hands
export function cardTotals(d, k) { let dp = Array.from({ length: k + 1 }, () => new Map()); dp[0].set(0, 1); const g = new Map(); for (const c of d) g.set(c.v, (g.get(c.v) || 0) + 1);
  for (const [v, m] of g) { const nx = dp.map((x) => new Map(x)); for (let j = 1; j <= Math.min(m, k); j++) for (let b = 0; b + j <= k; b++) for (const [t, w] of dp[b]) nx[b + j].set(t + j * v, (nx[b + j].get(t + j * v) || 0) + w * C(m, j)); dp = nx; } return dp[k]; }
export const hyper = (N, K, n, k) => (C(K, k) * C(N - K, n - k)) / C(N, n);
export const cardSumVar = (d, k) => (k * varP(d.map((c) => c.v)) * (d.length - k)) / (d.length - 1);
export const bjValue = (ranks) => { let t = sum(ranks.map((r) => (r > 10 ? 10 : r))); if (ranks.includes(1) && t + 10 <= 21) t += 10; return t; };
export const POKER = { pair: 13 * 6 * C(12, 3) * 64, twopair: C(13, 2) * 36 * 44, trips: 13 * 4 * C(12, 2) * 16, straight: 10 * 1020, flush: 4 * C(13, 5) - 40, full: 13 * 4 * 12 * 6, quads: 13 * 48, sflush: 40 };

// ---------- dice ----------
export function diceDist(n, faces = [1, 2, 3, 4, 5, 6], w = null) { const p = w ? w.map((x) => x / sum(w)) : faces.map(() => 1 / faces.length); let d = new Map([[0, 1]]); for (let i = 0; i < n; i++) { const e = new Map(); for (const [t, q] of d) faces.forEach((f, j) => e.set(t + f, (e.get(t + f) || 0) + q * p[j])); d = e; } return d; }
export const pick2 = (f, m = 6) => { let c = 0; for (let a = 1; a <= m; a++) for (let b = 1; b <= m; b++) if (f(a, b)) c++; return c; };
export const E2 = (f, m = 6) => { let s = 0; for (let a = 1; a <= m; a++) for (let b = 1; b <= m; b++) s += f(a, b); return s / (m * m); };
// optimal stopping: value with n rolls left, each new roll costs c
export function rollValue(n, m = 6, c = 0) { let v = (m + 1) / 2; for (let i = 1; i < n; i++) { let s = 0; for (let x = 1; x <= m; x++) s += Math.max(x, v - c); v = s / m; } return v; }
export const coupon = (m, have = 0) => { let s = 0; for (let i = have; i < m; i++) s += m / (m - i); return s; };

// ---------- coins ----------
export const binom = (n, k, p = 0.5) => C(n, k) * p ** k * (1 - p) ** (n - k);
export const binomGE = (n, k, p = 0.5) => { let s = 0; for (let i = k; i <= n; i++) s += binom(n, i, p); return s; };
export function runProb(n, k, p = 0.5) { let st = Array(k).fill(0); st[0] = 1; let hit = 0; for (let i = 0; i < n; i++) { const nx = Array(k).fill(0); st.forEach((q, j) => { nx[0] += q * (1 - p); if (j + 1 === k) hit += q * p; else nx[j + 1] += q * p; }); st = nx; } return hit; }
const pat = (s) => [...s]; // 'H'/'T'
export function patternWait(s, p = 0.5) { const a = pat(s); let e = 0; for (let k = 1; k <= a.length; k++) if (a.slice(0, k).join('') === a.slice(-k).join('')) e += 1 / a.slice(0, k).reduce((q, c) => q * (c === 'H' ? p : 1 - p), 1); return e; }
const lead = (a, b) => { let v = 0; for (let k = 1; k <= Math.min(a.length, b.length); k++) if (a.slice(-k) === b.slice(0, k)) v += 2 ** k; return v; };
export const patternRace = (a, b) => { const x = lead(b, b) - lead(b, a), y = lead(a, a) - lead(a, b); return x / (x + y); }; // P(a before b), fair coin (Conway)
export const ruin = (i, N, p = 0.5) => { if (Math.abs(p - 0.5) < 1e-12) return i / N; const r = (1 - p) / p; return (1 - r ** i) / (1 - r ** N); };

// ---------- normal ----------
export const pdf = (x) => Math.exp(-x * x / 2) / 2.5066282746310002;
export function cdf(x) { if (x < 0) return 1 - cdf(-x) < 1e-3 ? tail(-x) : 1 - cdf(-x); if (x > 3) return 1 - tail(x); let s = x, t = x; for (let i = 1; i < 200; i++) { t *= x * x / (2 * i + 1); s += t; if (t < 1e-18) break; } return 0.5 + s * pdf(x); }
function tail(x) { if (x > 38) return 0; if (x < 3) return 1 - cdf(x); let f = 0; for (let k = 160; k > 0; k--) f = k / (x + f); return pdf(x) / (x + f); } // continued fraction
export function inv(p) { if (p <= 0) return -Infinity; if (p >= 1) return Infinity; let lo = -40, hi = 40; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }

// ---------- option models (a = +1 call, −1 put; T years, s/r/q decimals) ----------
export function bsm(S, K, T, s, r = 0, q = 0, a = 1, full = false) {
  const D = Math.exp(-r * T), Q = Math.exp(-q * T), F = (S * Q) / D, x = s * Math.sqrt(T);
  if (!(T > 0) || !(s > 0)) { const v = Math.max(0, a * (S * Q - K * D)); const itm = a * (F - K) > 0 ? 1 : 0; return { price: v, delta: a * Q * itm, gamma: 0, vega: 0, theta: 0, rho: 0, pITM: itm, F, D, Q, x: 0, d1: NaN, d2: NaN, degenerate: true }; }
  const d1 = Math.log(F / K) / x + x / 2, d2 = d1 - x, n1 = pdf(d1); const price = a * (S * Q * cdf(a * d1) - K * D * cdf(a * d2)), delta = a * Q * cdf(a * d1), gamma = (Q * n1) / (S * x), vega = (S * Q * n1 * Math.sqrt(T)) / 100;
  const thY = r * price - (r - q) * S * delta - 0.5 * s * s * S * S * gamma;
  const o = { price: Math.max(0, price), delta, gamma, vega, thetaY: thY, theta: thY / 365, rho: (a * K * T * D * cdf(a * d2)) / 100, rhoQ: (-a * S * T * Q * cdf(a * d1)) / 100, pITM: cdf(a * d2), F, D, Q, x, d1, d2, deltaF: a * D * cdf(a * d1), vanna: (-Q * n1 * d2) / s / 100, vomma: (vega * d1 * d2) / s / 100, speed: (-gamma / S) * (d1 / x + 1), zomma: (gamma * (d1 * d2 - 1)) / s / 100 };
  if (full) { const h = Math.min(1 / 3650, T / 20); const u = bsm(S, K, T + h, s, r, q, a), v = bsm(S, K, T - h, s, r, q, a); const dt = (k) => -(u[k] - v[k]) / (2 * h) / 365; o.charm = dt('delta'); o.color = dt('gamma'); o.veta = dt('vega'); } // per calendar day, time moving forward
  return o; }
export const black76 = (F, K, T, s, r, a = 1) => { const D = Math.exp(-r * T), x = s * Math.sqrt(T), d1 = Math.log(F / K) / x + x / 2, d2 = d1 - x; return { price: a * D * (F * cdf(a * d1) - K * cdf(a * d2)), delta: a * D * cdf(a * d1), gamma: (D * pdf(d1)) / (F * x), vega: (D * F * pdf(d1) * Math.sqrt(T)) / 100, pITM: cdf(a * d2), d1, d2, x, D, F }; };
// normal (Bachelier) model: sN in price points per square-root year; the forward may be negative
export const bachelier = (F, K, T, sN, r, a = 1) => { const D = Math.exp(-r * T), A = sN * Math.sqrt(T), d = (F - K) / A; return { price: D * (a * (F - K) * cdf(a * d) + A * pdf(d)), delta: a * D * cdf(a * d), gamma: (D * pdf(d)) / A, vega: D * Math.sqrt(T) * pdf(d), pITM: cdf(a * d), d1: d, d2: d, x: A, D, F }; };
// American option: Leisen–Reimer binomial tree (odd steps)
export function american(S, K, T, s, r, q, a, N = 301) { if (!(T > 0)) return Math.max(0, a * (S - K)); const dt = T / N, x = s * Math.sqrt(T), d1 = (Math.log(S / K) + (r - q + s * s / 2) * T) / x, d2 = d1 - x;
  const pp = (z) => 0.5 + Math.sign(z) * 0.5 * Math.sqrt(1 - Math.exp(-((z / (N + 1 / 3 + 0.1 / (N + 1))) ** 2) * (N + 1 / 6))); const p = pp(d2), p1 = pp(d1), g = Math.exp((r - q) * dt), u = (g * p1) / p, d = (g - p * u) / (1 - p), D = Math.exp(-r * dt);
  const v = []; for (let i = 0; i <= N; i++) v.push(Math.max(0, a * (S * u ** i * d ** (N - i) - K))); for (let n = N - 1; n >= 0; n--) for (let i = 0; i <= n; i++) v[i] = Math.max(D * (p * v[i + 1] + (1 - p) * v[i]), a * (S * u ** i * d ** (n - i) - K)); return v[0]; }
export function impVol(px, S, K, T, r, q, a) { const lo0 = Math.max(0, a * (S * Math.exp(-q * T) - K * Math.exp(-r * T))), hi0 = a > 0 ? S * Math.exp(-q * T) : K * Math.exp(-r * T); if (!(px > lo0 + 1e-12) || !(px < hi0 - 1e-12) || !(T > 0)) return NaN; let lo = 1e-5, hi = 10; for (let i = 0; i < 120; i++) { const m = (lo + hi) / 2; if (bsm(S, K, T, m, r, q, a).price < px) lo = m; else hi = m; } return (lo + hi) / 2; }
export const fwdVol = (s1, t1, s2, t2) => Math.sqrt((s2 * s2 * t2 - s1 * s1 * t1) / (t2 - t1));
// local-normal value of an option z sigmas out of the money, in units of the movement scale
export const otmUnit = (z) => pdf(z) - z * cdf(-z);

// ---------- expiry payoff of any position. leg = [type C|P|S, strike or entry, premium, signed quantity] ----------
export const legPnl = (x, [t, k, p, n], m = 1) => n * (t === 'S' ? x - k : m * ((t === 'C' ? Math.max(x - k, 0) : Math.max(k - x, 0)) - p));
export function payoff(legs, m = 1, fee = 0) { const fn = (x) => sum(legs.map((l) => legPnl(x, l, m))) - fee; const ks = [...new Set([0, ...legs.filter((l) => l[0] !== 'S').map((l) => l[1])])].sort((a, b) => a - b); const roots = [], flats = []; let sl = 0;
  ks.forEach((x, i) => { const e = ks[i + 1] ?? Infinity, y = fn(x); sl = sum(legs.map(([t, k, , n]) => n * (t === 'S' ? 1 : t === 'C' && x >= k ? m : t === 'P' && x < k ? -m : 0)));
    if (Math.abs(sl) < 1e-10) { if (Math.abs(y) < 1e-8) { const l = flats.at(-1); if (l && l[1] === x) l[1] = e; else flats.push([x, e]); } } else { const r = x - y / sl; if (r >= x - 1e-9 && r <= e + 1e-9 && !roots.some((z) => Math.abs(z - r) < 1e-8)) roots.push(Math.max(0, r)); } });
  const vs = ks.map(fn); return { fn, ks, roots: roots.filter((z) => !flats.some(([a, b]) => z >= a - 1e-8 && z <= b + 1e-8)), flats, max: sl > 1e-9 ? Infinity : Math.max(...vs), min: sl < -1e-9 ? -Infinity : Math.min(...vs), credit: -sum(legs.map(([t, , p, n]) => (t === 'S' ? 0 : p * n * m))) }; }

// ---------- delta hedging: explicit cash account, so hedge gains are never counted twice ----------
export function hedgeRun({ S = 100, K = 100, T = 0.25, iv = 0.2, r = 0, q = 0, n = 100, side = 1, a = 1, every = 1, costBp = 0, path, dt }) { let cash = -side * n * bsm(S, K, T, iv, r, q, a).price, pos = 0, costs = 0, trades = 0; const rows = []; const N = path.length - 1; const rate = Math.exp(r * dt), carry = Math.exp(q * dt) - 1;
  for (let i = 0; i <= N; i++) { const s = path[i], left = Math.max(0, T - i * dt); if (i) { cash = cash * rate + pos * s * carry; } const o = bsm(s, K, left, iv, r, q, a); if (i < N && i % every === 0) { const tgt = -side * n * o.delta, d = tgt - pos; if (Math.abs(d) > 1e-12) { const c = (Math.abs(d) * s * costBp) / 1e4; cash -= d * s + c; costs += c; trades++; pos = tgt; } } rows.push({ i, s, delta: side * n * o.delta, pos, pnl: cash + pos * s + side * n * o.price }); }
  return { rows, pnl: rows.at(-1).pnl, costs, trades }; }
export function gbm(R, { S = 100, rv = 0.2, mu = 0, N = 63, dt = 1 / 252 }) { const p = [S]; for (let i = 0; i < N; i++) p.push(p[i] * Math.exp((mu - rv * rv / 2) * dt + rv * Math.sqrt(dt) * R.normal())); return p; }
export const realized = (p, perYear) => { const l = []; for (let i = 1; i < p.length; i++) l.push(Math.log(p[i] / p[i - 1])); return Math.sqrt(sum(l.map((x) => x * x)) / l.length * perYear); };
