import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { packageCash } from '../src/lib/etfpkg';
const kabul = JSON.parse(readFileSync(new URL('../docs/gelistirme/Kabul-Verileri.json', import.meta.url), 'utf8'));
describe('ETF package (acceptance data, 8 baskets × 2 directions)', () => {
  for (const r of kabul.etf.quotes) {
    it(r.symbol, () => {
      const qq = { tk: r.symbol, bid: +r.bid, ask: +r.ask, stocks: r.components.map((x: { symbol: string; bid: string; ask: string }) => ({ tk: x.symbol, bid: +x.bid, ask: +x.ask })) };
      const s = packageCash(qq, 'sellETF', kabul.etf.unitsEach); const b = packageCash(qq, 'buyETF', kabul.etf.unitsEach);
      expect(s.basketBid).toBeCloseTo(+r.expected.basketBid, 9); expect(s.basketAsk).toBeCloseTo(+r.expected.basketAsk, 9);
      expect(s.gross).toBe(r.expected.sellEtfBuyBasketGrossUSD);
      expect(b.gross).toBe(r.expected.buyEtfSellBasketGrossUSD);
      expect(s.legs.length).toBe(1 + r.components.length);
    });
  }
  it('BANK: S gives +1 gross, cost 1 gives net 0 (not shown as an opportunity)', () => {
    const r = kabul.etf.quotes.find((x: { symbol: string }) => x.symbol === 'BANK');
    const qq = { tk: 'BANK', bid: +r.bid, ask: +r.ask, stocks: r.components.map((x: { symbol: string; bid: string; ask: string }) => ({ tk: x.symbol, bid: +x.bid, ask: +x.ask })) };
    expect(packageCash(qq, 'sellETF', 100, 1).net).toBe(0);
    expect(packageCash(qq, 'buyETF', 100).gross).toBe(-6);
  });
});
