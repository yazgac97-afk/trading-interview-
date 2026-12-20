import { describe, expect, it } from 'vitest';
import { cardsPnl } from '../src/games/CardsMM';

describe('cards market making P&L (44_kart_piyasa)', () => {
  it('BUY 20 costs the ask, SELL 18 earns the bid, PASS is zero', () => {
    expect(cardsPnl('buy', 18, 20, 25, 1)).toBe(5);
    expect(cardsPnl('buy', 18, 20, 15, 2)).toBe(-10);
    expect(cardsPnl('sell', 18, 20, 15, 1)).toBe(3);
    expect(cardsPnl('sell', 18, 20, 25, 3)).toBe(-21);
    expect(cardsPnl('pass', 18, 20, 40, 9)).toBe(0);
  });
});
describe('44_kart_piyasa_kurulum', () => {
  it('full-deck average card is 8 with ace high, 7 with ace low', () => {
    const avg = (lo: number) => { const v = Array.from({ length: 13 }, (_, i) => lo + i); return v.reduce((a, b) => a + b, 0) / 13; };
    expect(avg(2)).toBe(8); expect(avg(1)).toBe(7);
  });
});
