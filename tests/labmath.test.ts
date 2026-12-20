import { describe, expect, it } from 'vitest';
import { bayes, blackScholes, bond, ev, fairFuture, impliedRate, mmQuote, mmSimulate, normCdf, payoff } from '../src/lib/labmath';
import { buildCurriculum, dayProgress } from '../src/lib/curriculum';

describe('lab maths', () => {
  it('normal CDF', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 7);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normCdf(-1)).toBeCloseTo(0.158655, 5);
  });
  it('Black–Scholes textbook value and put–call parity', () => {
    // Hull: S=42, K=40, r=10%, σ=20%, T=0.5 → call 4.76, put 0.81
    const c = blackScholes({ S: 42, K: 40, T: 0.5, r: 0.1, vol: 0.2, call: true });
    const p = blackScholes({ S: 42, K: 40, T: 0.5, r: 0.1, vol: 0.2, call: false });
    expect(c.price).toBeCloseTo(4.76, 2); expect(p.price).toBeCloseTo(0.81, 2);
    expect(c.price - p.price).toBeCloseTo(42 - 40 * Math.exp(-0.05), 8);
    expect(c.delta - p.delta).toBeCloseTo(1, 8);
    // greeks against finite differences
    const h = 1e-4; const up = blackScholes({ S: 42 + h, K: 40, T: 0.5, r: 0.1, vol: 0.2, call: true }).price, dn = blackScholes({ S: 42 - h, K: 40, T: 0.5, r: 0.1, vol: 0.2, call: true }).price;
    expect(c.delta).toBeCloseTo((up - dn) / (2 * h), 5);
    expect(c.gamma).toBeCloseTo((up - 2 * c.price + dn) / (h * h), 3);
    const vu = blackScholes({ S: 42, K: 40, T: 0.5, r: 0.1, vol: 0.2 + h, call: true }).price;
    expect(c.vega).toBeCloseTo((vu - c.price) / h, 2);
  });
  it('payoff', () => {
    const straddle = [{ call: true, K: 100, qty: 1, premium: 5 }, { call: false, K: 100, qty: 1, premium: 5 }];
    expect(payoff(straddle, 100)).toBe(-10); expect(payoff(straddle, 120)).toBe(10); expect(payoff(straddle, 80)).toBe(10);
  });
  it('Bayes and EV', () => {
    expect(bayes(0.01, 0.99, 0.05)).toBeCloseTo(0.0099 / (0.0099 + 0.0495), 10);
    const d = ev([1, 2, 3, 4, 5, 6].map((x) => ({ x, p: 1 / 6 })));
    expect(d.mean).toBeCloseTo(3.5, 10); expect(d.variance).toBeCloseTo(35 / 12, 10);
  });
  it('futures carry', () => {
    const F = fairFuture(100, 0.4, 0, 0.25); expect(F).toBeCloseTo(100 * Math.exp(0.1), 10);
    expect(impliedRate(100, F, 0, 0.25)).toBeCloseTo(0.4, 10);
  });
  it('bond duration and convexity', () => {
    const par = bond(0.05, 0.05, 10, 1); expect(par.price).toBeCloseTo(100, 8);
    // annuity-due identity for par bond: modified duration = (1 - (1+y)^-n)/y
    expect(par.modified).toBeCloseTo((1 - 1.05 ** -10) / 0.05, 8);
    const zero = bond(0, 0.04, 5, 1); expect(zero.macaulay).toBeCloseTo(5, 10);
    // price change approximation with duration and convexity
    const dy = 0.001; const b2 = bond(0.05, 0.05 + dy, 10, 1);
    expect(b2.price).toBeCloseTo(par.price * (1 - par.modified * dy + 0.5 * par.convexity * dy * dy), 4);
    const semi = bond(0.06, 0.06, 2, 2); expect(semi.price).toBeCloseTo(100, 8);
  });
  it('market making', () => {
    expect(mmQuote(100, 0.5, 0.1, 5)).toEqual({ bid: 99, ask: 100, mid: 99.5 });
    const a = mmSimulate({ steps: 200, halfSpread: 0.3, skew: 0.05, move: 0.2, noise: 1, limit: 10, seed: 7 });
    const b = mmSimulate({ steps: 200, halfSpread: 0.3, skew: 0.05, move: 0.2, noise: 1, limit: 10, seed: 7 });
    expect(a).toEqual(b); expect(Math.max(...a.map((s) => Math.abs(s.inv)))).toBeLessThanOrEqual(10);
  });
});

describe('curriculum', () => {
  const skills = [{ id: 'a', score: 300, games: ['g1', 'g2'] }, { id: 'b', score: null, games: ['g3'] }, { id: 'c', score: 900, games: ['g4'] }, { id: 'd', score: 700, games: ['g5'] }];
  it('prioritises weak skills, fills minutes, benchmarks weekly', () => {
    const c = buildCurriculum({ goal: 'x', days: 14, minPerDay: 30, start: '2026-01-01', skills });
    expect(c.plan).toHaveLength(14); expect(c.skills[0]).toBe('a');
    for (const d of c.plan) expect(d.items.reduce((a, i) => a + i.min, 0)).toBe(30);
    expect(c.plan[6].items.every((i) => i.kind === 'benchmark')).toBe(true);
    expect(c.plan[2].items.some((i) => i.kind === 'review')).toBe(true);
    expect(c.plan[13].date).toBe('2026-01-14');
  });
  it('progress only from recorded answers on that day', () => {
    const c = buildCurriculum({ goal: '', days: 7, minPerDay: 20, start: '2026-01-01', skills });
    const d = c.plan[0]; const g = d.items[0].game;
    const ts = new Date(2026, 0, 1, 10).getTime();
    expect(dayProgress(d, []).done).toBe(0);
    const rows = Array.from({ length: 60 }, (_, i) => ({ ts: ts + i, g, m: 'coach' as const, s: 's', k: 'k', q: 'q', a: '1', u: '1', ok: true, ms: 20000 }));
    const p = dayProgress(d, rows); expect(p.items[0].ok).toBe(true);
    const otherDay = rows.map((r) => ({ ...r, ts: r.ts + 86400000 }));
    expect(dayProgress(d, otherDay).items[0].ok).toBe(false);
  });
});
