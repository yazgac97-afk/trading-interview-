import { describe, expect, it } from 'vitest';
import { productSD, expectedCardProduct, firstCardValue } from '../src/games/DiceCards';
import { allowed, booked, cardValue, type MktEvent, valueOfFirstCard } from '../src/games/CardsMM';
import { fruitValue } from '../src/games/Fruit';
import { mocValue } from '../src/games/MarketOfCards';
import { deck } from '../src/lib/cards';
import { newState, newTeams, playOut, GAME } from '../src/lib/basketball';
import { makeTeams, makeSide, priceSide } from '../src/lib/marble';

describe('dice and cards', () => {
  it('matches the known standard deviations', () => {
    expect(productSD(1, 1, true)).toBeCloseTo(19.97, 1);
    expect(productSD(1, 2, true)).toBeCloseTo(91.31, 1);
    expect(productSD(2, 1, true)).toBeCloseTo(205.18, 1);
    expect(productSD(2, 2, true)).toBeCloseTo(885.91, 1);
    expect(productSD(2, 2, false)).toBeCloseTo(743.42, 1);
  });
  it('expected product of two cards without replacement', () => {
    const vals = deck().map((c) => c.r);
    let s = 0, n = 0;
    for (let i = 0; i < vals.length; i++) for (let j = 0; j < vals.length; j++) if (i !== j) { s += vals[i] * vals[j]; n++; }
    expect(expectedCardProduct(vals, 2)).toBeCloseTo(s / n, 9);
    expect(expectedCardProduct(vals, 1)).toBeCloseTo(8, 9);
  });
});

describe('cards market making (checked against the site runs)', () => {
  const full = deck(); const v14 = full.map((c) => cardValue(c, 14, null));
  it('card values and the first-card question', () => {
    expect(v14.reduce((a, b) => a + b, 0) / 52).toBe(8);
    // run 04 (Easy, 3 cards, 18 at 20): 54/13 − 4
    expect(valueOfFirstCard(v14, 3, 18, 20)).toBeCloseTo(54 / 13 - 4, 9);
    // run 02 (5 cards, 40 at 42): 30/13
    expect(valueOfFirstCard(v14, 5, 40, 42)).toBeCloseTo(30 / 13, 9);
    // run 03 (low cards 2–7, 17 at 19): 0
    const low = full.filter((c) => c.r <= 7).map((c) => cardValue(c, 14, null));
    expect(valueOfFirstCard(low, 3, 17, 19)).toBeCloseTo(0, 9);
  });
  it('market events reproduce the expected values the site showed', () => {
    const ev = (e: Partial<MktEvent>, n: number) => { const ok = full.filter((c) => allowed(c, 14, e as MktEvent)); return (n * ok.reduce((s, c) => s + cardValue(c, 14, e as MktEvent), 0)) / ok.length; };
    expect(ev({ kind: 'min', x: 5 }, 3)).toBeCloseTo(28.5, 9);
    expect(ev({ kind: 'even' }, 3)).toBeCloseTo(24, 9);
    expect(ev({ kind: 'noRange', a: 6, b: 10 }, 3)).toBeCloseTo(24, 9);
    expect(ev({ kind: 'max', x: 10 }, 5)).toBeCloseTo(30, 9);
    expect(ev({ kind: 'worth', r: 14, v: 7 }, 5)).toBeCloseTo(37.31, 2);
    expect(ev({ kind: 'blackNeg' }, 5)).toBeCloseTo(20.77, 2);
    expect(ev({ kind: 'worth', r: 2, v: -10 }, 5)).toBeCloseTo(35.38, 2);
  });
  it('scoring: +P, −L, 0, −2L', () => {
    expect(booked(20, true)).toBe(20); expect(booked(-40, true)).toBe(-40);
    expect(booked(20, false)).toBe(0); expect(booked(-40, false)).toBe(-80);
  });
});

describe('fruit', () => {
  it('applies events before multiplying', () => {
    const b = { aA: 7, oA: 5, aB: 2, oB: 4 };
    expect(fruitValue(b, null)).toBe(81);
    expect(fruitValue(b, 'appleInf')).toBe(162);
    expect(fruitValue(b, 'orangeDef')).toBe(9 * 5);
    expect(fruitValue({ aA: 5, oA: 5, aB: 0, oB: 4 }, 'round10')).toBe(50); // 45 → 50
  });
});

describe('market of cards', () => {
  it('deck averages', () => {
    const d = deck();
    expect(d.reduce((a, c) => a + mocValue(c, true), 0) / 52).toBeCloseTo(41.538, 3);
    expect(d.reduce((a, c) => a + mocValue(c, false), 0) / 52).toBeCloseTo(42.308, 3);
  });
});

describe('basketball', () => {
  it('produces realistic totals and finishes', () => {
    const totals: number[] = [];
    for (let k = 0; k < 60; k++) { const s = playOut(newState(), newTeams()); expect(s.t).toBe(GAME); totals.push(s.score[0] + s.score[1]); }
    const m = totals.reduce((a, b) => a + b, 0) / totals.length;
    expect(m).toBeGreaterThan(140);
    expect(m).toBeLessThan(240);
  });
});

describe('marble', () => {
  it('side bets are priced near their payout mean', () => {
    const [a, b] = makeTeams(10);
    const bet = makeSide(0, 'sqA', 0, 0, a, b, 90);
    const fv = priceSide(bet, 0, 0, a, b, 90, 20000);
    const mu = a.rate * a.acc * 90;
    expect(fv).toBeGreaterThan(mu * mu); // convexity: E[X²] > E[X]²
  });
});

describe('dice and cards (checked against the site runs)', () => {
  it('standard deviations and the first-card value the site accepted', () => {
    expect(productSD(1, 2, true)).toBeCloseTo(91.31, 2);
    expect(productSD(2, 2, false)).toBeCloseTo(743.42, 2);
    expect(productSD(2, 2, true)).toBeCloseTo(885.91, 2);
    expect(productSD(1, 2, false) - productSD(1, 2, true)).toBeCloseTo(-6.82, 2);
    expect(firstCardValue(1, 2, 14, 62, 72)).toBeCloseTo(531 / 13 - 26, 9);
  });
});

import { makeQ, skillScore } from '../src/games/NextCard';
import { deck as fullDeck } from '../src/lib/cards';
describe('next card betting (checked against the site runs)', () => {
  it('counts exact probabilities from the cards left (run 04)', () => {
    const d = fullDeck().filter((c) => c.s < 2); const ten = d.find((c) => c.r === 10 && c.s === 0)!;
    const q = makeQ('hl', 1, [ten], d.filter((c) => c !== ten), false);
    expect(q.probs[1]).toBeCloseTo(18 / 25, 9);
  });
  it('a Kelly-sized +EV bet scores full decision and sizing; skipping a fair spot is free', () => {
    const d = fullDeck().filter((c) => c.s < 2); const ten = d.find((c) => c.r === 10 && c.s === 0)!;
    const q = makeQ('hl', 1, [ten], d.filter((c) => c !== ten), false);
    const k = Math.round((2 * q.probs[1] - 1) * 1000);
    const s = skillScore([{ q, side: 1, stake: k, balBefore: 1000, card: d[0], won: true }], 2);
    expect(s.dq).toBe(3); expect(s.sz).toBeCloseTo(7, 1); expect(s.bonus).toBe(1);
  });
});
