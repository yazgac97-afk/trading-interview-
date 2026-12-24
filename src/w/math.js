// Tradermath Course — the numbers behind the live simulators. Pure functions, no DOM.
export const N = x => { // standard normal CDF (Abramowitz–Stegun 7.1.26, |err| < 7.5e-8)
  const s = x < 0 ? -1 : 1, z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)
  return 0.5 * (1 + s * y)
}
export const npdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)

// Black–Scholes with continuous dividend yield q. sigma, r, q as decimals, T in years.
// 8.13.0: T = 0 uses the payoff at expiry; T > 0 with σ = 0 uses the discounted forward intrinsic
//   A = S·e^{−qT}, B = K·e^{−rT}: call = max(A − B, 0), put = max(B − A, 0) — not the undiscounted S − K.
// Invalid inputs (T < 0, σ < 0, S ≤ 0, K ≤ 0, not a number) are refused with a reason instead of a made-up price.
// Sensitivities that do not exist at a kink (at the money on the expiry day / with zero vol) come back as NaN
// and are listed in `undefinedAt`, so the screen can say so. Greeks: vega per 1 vol point, rho per 1 rate point,
// theta per calendar day.
export function bsCheck(S, K, sigma, T, r = 0, q = 0) {
  const bad = []
  for (const [n, v] of [['S', S], ['K', K], ['σ', sigma], ['T', T], ['r', r], ['q', q]]) if (typeof v !== 'number' || !isFinite(v)) bad.push(`${n} is not a number`)
  if (bad.length) return bad.join('; ')
  if (S <= 0) return 'Spot S must be above 0'
  if (K <= 0) return 'Strike K must be above 0'
  if (T < 0) return 'Time to expiry T cannot be negative'
  if (sigma < 0) return 'Volatility σ cannot be negative'
  return null
}
export function bs(type, S, K, sigma, T, r = 0, q = 0) {
  const call = type === 'call'
  const err = bsCheck(S, K, sigma, T, r, q)
  if (err) return { error: err, price: NaN, delta: NaN, gamma: NaN, vega: NaN, theta: NaN, rho: NaN, undefinedAt: [] }
  if (T === 0) { // expiry day: the payoff
    const atm = S === K
    return { price: call ? Math.max(S - K, 0) : Math.max(K - S, 0), delta: atm ? NaN : call ? (S > K ? 1 : 0) : (S < K ? -1 : 0), gamma: atm ? NaN : 0, vega: 0, theta: 0, rho: 0, undefinedAt: atm ? ['delta', 'gamma'] : [], note: 'At expiry: value = payoff' }
  }
  if (sigma === 0) { // no uncertainty: the discounted forward decides
    const A = S * Math.exp(-q * T), B = K * Math.exp(-r * T), dq = Math.exp(-q * T)
    const kink = Math.abs(A - B) < 1e-12 * Math.max(A, B)
    const inn = call ? A > B : B > A
    const price = call ? Math.max(A - B, 0) : Math.max(B - A, 0)
    const thetaY = inn ? (call ? q * A - r * B : r * B - q * A) : 0
    return { price, delta: kink ? NaN : inn ? (call ? dq : -dq) : 0, gamma: kink ? NaN : 0, vega: kink ? NaN : 0, theta: kink ? NaN : thetaY / 365, rho: kink ? NaN : inn ? (call ? T * B : -T * B) / 100 : 0, undefinedAt: kink ? ['delta', 'gamma', 'vega', 'theta', 'rho'] : [], note: 'Zero volatility: value = discounted forward intrinsic' }
  }
  const sq = Math.sqrt(T)
  const d1 = (Math.log(S / K) + (r - q + sigma * sigma / 2) * T) / (sigma * sq), d2 = d1 - sigma * sq
  const dq = Math.exp(-q * T), dr = Math.exp(-r * T)
  const price = call ? S * dq * N(d1) - K * dr * N(d2) : K * dr * N(-d2) - S * dq * N(-d1)
  const delta = call ? dq * N(d1) : -dq * N(-d1)
  const gamma = dq * npdf(d1) / (S * sigma * sq)
  const vega = S * dq * npdf(d1) * sq / 100 // per vol point
  const thetaY = call
    ? -S * dq * npdf(d1) * sigma / (2 * sq) - r * K * dr * N(d2) + q * S * dq * N(d1)
    : -S * dq * npdf(d1) * sigma / (2 * sq) + r * K * dr * N(-d2) - q * S * dq * N(-d1)
  const rho = (call ? K * T * dr * N(d2) : -K * T * dr * N(-d2)) / 100 // per rate point
  return { price, delta, gamma, vega, theta: thetaY / 365, rho, undefinedAt: [] }
}

// cost of carry: 'exp' = S·e^{cT} (Asset Classes), 'lin' = S·(1 + cT) (Futures & Basis trainer)
export const carryF = (S, c, T, mode) => mode === 'lin' ? S * (1 + c * T) : S * Math.exp(c * T)

export const fmt = (x, d = 2) => {
  if (x == null || !isFinite(x)) return '—'
  const v = Math.abs(x) < 1e-12 ? 0 : x
  return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}
// "nice" rounding the way the course screens show numbers: drop trailing zeros
export const nice = (x, d = 2) => {
  if (x == null || !isFinite(x)) return '—'
  const r = Math.round(x * 10 ** d) / 10 ** d
  return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', { maximumFractionDigits: d })
}
