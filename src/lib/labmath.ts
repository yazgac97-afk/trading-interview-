// Maths behind the Interactive Labs. Pure functions, covered by tests/labmath.test.ts.

/** Standard normal CDF (Abramowitz–Stegun 7.1.26 via erf, |error| < 1.5e-7). */
export function normCdf(x: number): number {
  const z = Math.abs(x) / Math.SQRT2; const t = 1 / (1 + 0.3275911 * z);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
export const normPdf = (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

export interface BsIn { S: number; K: number; T: number; r: number; q?: number; vol: number; call: boolean }
export interface BsOut { price: number; delta: number; gamma: number; vega: number; theta: number; rho: number; d1: number; d2: number }
/** Black–Scholes–Merton with continuous dividend yield q. Vega per 1.00 vol, theta per year, rho per 1.00 rate. */
export function blackScholes({ S, K, T, r, q = 0, vol, call }: BsIn): BsOut {
  if (T <= 0 || vol <= 0) {
    const intrinsic = Math.max(0, call ? S - K : K - S);
    return { price: intrinsic, delta: call ? (S > K ? 1 : 0) : (S < K ? -1 : 0), gamma: 0, vega: 0, theta: 0, rho: 0, d1: NaN, d2: NaN };
  }
  const sq = vol * Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r - q + 0.5 * vol * vol) * T) / sq; const d2 = d1 - sq;
  const dq = Math.exp(-q * T), dr = Math.exp(-r * T);
  const price = call ? S * dq * normCdf(d1) - K * dr * normCdf(d2) : K * dr * normCdf(-d2) - S * dq * normCdf(-d1);
  const delta = call ? dq * normCdf(d1) : dq * (normCdf(d1) - 1);
  const gamma = (dq * normPdf(d1)) / (S * sq);
  const vega = S * dq * normPdf(d1) * Math.sqrt(T);
  const theta = call
    ? -(S * dq * normPdf(d1) * vol) / (2 * Math.sqrt(T)) - r * K * dr * normCdf(d2) + q * S * dq * normCdf(d1)
    : -(S * dq * normPdf(d1) * vol) / (2 * Math.sqrt(T)) + r * K * dr * normCdf(-d2) - q * S * dq * normCdf(-d1);
  const rho = call ? K * T * dr * normCdf(d2) : -K * T * dr * normCdf(-d2);
  return { price, delta, gamma, vega, theta, rho, d1, d2 };
}

export interface Leg { call: boolean; K: number; qty: number; premium: number }
/** Expiry P&L of an option position (qty > 0 long). */
export const payoff = (legs: Leg[], S: number) => legs.reduce((a, l) => a + l.qty * (Math.max(0, l.call ? S - l.K : l.K - S) - l.premium), 0);

/** Bayes: posterior P(H|E) from prior and the two likelihoods. */
export function bayes(prior: number, pEgivenH: number, pEgivenNotH: number): number {
  const num = prior * pEgivenH; const den = num + (1 - prior) * pEgivenNotH;
  return den === 0 ? NaN : num / den;
}

/** Expected value and variance of a discrete distribution. A distribution whose probabilities are negative or do not add
 *  to 1 is invalid: nothing is computed (no silent normalisation, E08: 0.2 + 0.5 + 0.2 = 0.9). */
export function ev(outcomes: { x: number; p: number }[]): { mean: number; variance: number; sd: number; total: number; valid: boolean } {
  const total = outcomes.reduce((a, o) => a + o.p, 0);
  const valid = outcomes.length > 0 && outcomes.every((o) => Number.isFinite(o.p) && o.p >= 0 && Number.isFinite(o.x)) && Math.abs(total - 1) <= 1e-9;
  if (!valid) return { mean: NaN, variance: NaN, sd: NaN, total, valid };
  const mean = outcomes.reduce((a, o) => a + o.x * o.p, 0);
  const variance = outcomes.reduce((a, o) => a + (o.x - mean) ** 2 * o.p, 0);
  return { mean, variance, sd: Math.sqrt(variance), total, valid };
}

/** Cost-of-carry fair futures price with continuous rates: F = S·e^{(r−q)T}. */
export const fairFuture = (S: number, r: number, q: number, T: number) => S * Math.exp((r - q) * T);
/** Implied carry rate (annualised, continuous) from a futures price. */
export const impliedRate = (S: number, F: number, q: number, T: number) => (T > 0 && S > 0 && F > 0 ? Math.log(F / S) / T + q : NaN);

export interface BondOut { price: number; macaulay: number; modified: number; convexity: number; dv01: number }
/** Fixed-coupon bond priced at yield y (annual, compounded `freq` times a year); face 100. */
export function bond(coupon: number, y: number, years: number, freq = 1): BondOut {
  const n = Math.max(1, Math.round(years * freq)); const c = (100 * coupon) / freq; const i = y / freq;
  let price = 0, wt = 0, cx = 0;
  for (let k = 1; k <= n; k++) {
    const cf = c + (k === n ? 100 : 0); const df = (1 + i) ** -k; const pv = cf * df;
    price += pv; wt += (k / freq) * pv; cx += (k * (k + 1) * cf) / (1 + i) ** (k + 2);
  }
  const macaulay = wt / price; const modified = macaulay / (1 + i);
  const convexity = cx / (price * freq * freq);
  return { price, macaulay, modified, convexity, dv01: (modified * price) / 10000 };
}

/** Market maker quoting around fair ± half-spread, skewed against inventory: mid = fair − skew·inventory. */
export function mmQuote(fair: number, halfSpread: number, skewPerLot: number, inventory: number): { bid: number; ask: number; mid: number } {
  const mid = fair - skewPerLot * inventory; return { bid: mid - halfSpread, ask: mid + halfSpread, mid };
}
/** Deterministic pseudo-random walk for the inventory simulation (seeded, reproducible). */
export function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export interface MmStep { t: number; fair: number; inv: number; pnl: number; cash: number }
/** Simulate: each step the fair value moves ±move; a buyer lifts the ask if it is below fair+noise, a seller hits the bid if above fair−noise. */
export function mmSimulate(o: { steps: number; halfSpread: number; skew: number; move: number; noise: number; limit: number; seed: number }): MmStep[] {
  const rnd = mulberry(o.seed); let fair = 100, inv = 0, cash = 0; const out: MmStep[] = [];
  for (let t = 0; t < o.steps; t++) {
    const q = mmQuote(fair, o.halfSpread, o.skew, inv);
    const buyerVal = fair + (rnd() * 2 - 1) * o.noise; const sellerVal = fair + (rnd() * 2 - 1) * o.noise;
    if (buyerVal > q.ask && inv > -o.limit) { inv -= 1; cash += q.ask; }
    if (sellerVal < q.bid && inv < o.limit) { inv += 1; cash -= q.bid; }
    fair += (rnd() < 0.5 ? -1 : 1) * o.move;
    out.push({ t, fair, inv, cash, pnl: cash + inv * fair });
  }
  return out;
}
