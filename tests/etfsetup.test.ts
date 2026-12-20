// 43_etf_kurulum: 1¢ and 5¢ steps, the 100 multiplier applied exactly once, assisted rounds never the best.
import { describe, expect, it } from 'vitest';
import { quotes, type Etf } from '../src/games/ETFChallenge';
import { packageCash } from '../src/lib/etfpkg';

const etf = (tick: number): Etf => ({ tk: 'BANK', name: 'Banks', mis: 0.013, half: tick, stocks: [{ tk: 'A', fair: 101.237, half: tick }, { tk: 'B', fair: 55.551, half: tick / 2 }, { tk: 'C', fair: 18.004, half: tick }] });
const onGrid = (x: number, tick: number) => Math.abs(Math.round(x / tick) * tick - x) < 1e-9;

describe('ETF tick sizes', () => {
  for (const tick of [0.01, 0.05]) it(`every price is on the ${Math.round(tick * 100)}¢ grid and ask > bid`, () => {
    const qq = quotes(etf(tick), tick);
    for (const px of [qq.bid, qq.ask, ...qq.stocks.flatMap((s) => [s.bid, s.ask])]) expect(onGrid(px, tick)).toBe(true);
    expect(qq.ask).toBeGreaterThan(qq.bid);
    for (const s of qq.stocks) expect(s.ask - s.bid).toBeGreaterThanOrEqual(tick - 1e-9);
  });
});

describe('package multiplier', () => {
  it('100 units are applied once: gross = 100 × per-unit edge', () => {
    const qq = { tk: 'BANK', bid: 100.05, ask: 100.1, stocks: [{ tk: 'A', bid: 50, ask: 50.02 }, { tk: 'B', bid: 50.04, ask: 50.06 }] };
    const pkg = packageCash(qq, 'sellETF', 100);
    expect(pkg.gross).toBeCloseTo(100 * (100.05 - (50.02 + 50.06)), 6); // -3.00 $, not -300 or -0.03
    for (const l of pkg.legs) expect(l.qty).toBe(100);
  });
});
