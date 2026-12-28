import { describe, expect, it } from 'vitest';
import { choices, genPreset, genQ, isCorrect, PRESET } from '../src/lib/mathgen';
import { genSeq, seqChoices } from '../src/lib/seqgen';
import { EVENTS, probability, makeOffers, pnlDistribution } from '../src/lib/probevents';
import { fermiPoints } from '../src/lib/bank';
import { parseNum, kelly } from '../src/lib/util';

/** Evaluate a generated question's text independently (a op b, a op ? = c, p% × y, fractions). */
function evalText(text: string): number {
  const frac = (s: string) => { const m = s.match(/^(-?\d+) (\d+)\/(\d+)$/); if (m) return +m[1] + +m[2] / +m[3]; const f = s.match(/^(-?[\d.]+)\/([\d.]+)$/); if (f) return +f[1] / +f[2]; return Number(s); };
  const op = (a: number, o: string, b: number) => (o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b);
  const sq = text.match(/^(\d+)²$/); if (sq) return +sq[1] * +sq[1];
  const rt = text.match(/^√(\d+)$/); if (rt) return Math.sqrt(+rt[1]);
  const fd = text.match(/^(\d+)\/(\d+) = \? \(decimal\)$/); if (fd) return +fd[1] / +fd[2];
  const ofm = text.match(/^(\d+) = \?% × (\d+)$/); if (ofm) return (+ofm[1] / +ofm[2]) * 100;
  const chain = text.match(/^(\d+) \+ (\d+) × (\d+)$/); if (chain) return +chain[1] + +chain[2] * +chain[3];
  const par = text.match(/^\((\d+) − (\d+)\) × (\d+)$/); if (par) return (+par[1] - +par[2]) * +par[3];
  const pctm = text.match(/^([\d.]+)% × ([\d.]+)$/);
  if (pctm) return (+pctm[1] * +pctm[2]) / 100;
  const miss = text.match(/^(.+?) ([+−×÷]) \? = (.+)$/);
  if (miss) { const a = frac(miss[1]), c = frac(miss[3]); const o = miss[2]; return o === '+' ? c - a : o === '−' ? a - c : o === '×' ? c / a : a / c; }
  const m = text.match(/^(.+?) ([+−×÷]) (.+)$/);
  if (!m) throw new Error('bad ' + text);
  return op(frac(m[1]), m[2], frac(m[3]));
}

describe('mental math generator', () => {
  it('every preset question has the right answer', () => {
    for (const p of ['int', 'dec', 'frac', 'full', 'firm'] as const) {
      for (let i = 0; i < 2000; i++) {
        const q = genPreset(p);
        const v = evalText(q.text);
        expect(Math.abs(v - q.answer)).toBeLessThan(1e-6 * Math.max(1, Math.abs(v)));
        expect(isCorrect(q, parseNum(q.display))).toBe(true);
        const ch = choices(q);
        expect(new Set(ch).size).toBe(4);
        expect(ch).toContain(q.display);
        expect(ch.filter((c) => isCorrect(q, parseNum(c))).length).toBe(1);
      }
    }
  });
  it('custom options respect the operator list', () => {
    for (let i = 0; i < 500; i++) {
      const q = genQ({ ...PRESET.int, ops: ['×'], percent: false, missing: false, fractions: false, decShare: 0 });
      expect(q.op).toBe('×');
      expect(q.text).not.toMatch(/[+−÷%]/);
    }
  });
  it('rarely repeats a question', () => {
    const texts = Array.from({ length: 300 }, () => genPreset('int').text);
    expect(new Set(texts).size).toBeGreaterThan(295);
  });
  it('parses typed numbers', () => {
    expect(parseNum('5 1/2')).toBe(5.5);
    expect(parseNum('3/4')).toBe(0.75);
    expect(parseNum('1,234.5')).toBe(1234.5);
    expect(parseNum('2.5M')).toBe(2_500_000);
    expect(parseNum('−7')).toBe(-7);
  });
});

describe('sequence generator', () => {
  it('produces distinct choices containing the answer', () => {
    for (const lv of ['easy', 'medium', 'hard'] as const) {
      for (let i = 0; i < 1500; i++) {
        const q = genSeq(lv, { letters: true });
        expect(q.terms.length).toBeGreaterThanOrEqual(4);
        expect(q.answer).not.toBe('');
        expect(q.answer).not.toContain('NaN');
        const ch = seqChoices(q);
        expect(new Set(ch).size).toBe(4);
        expect(ch).toContain(q.answer);
      }
    }
  });
});

describe('probability betting', () => {
  const ev = (id: string) => Object.values(EVENTS).flat().find((e) => e.id === id)!;
  it('computes exact probabilities', () => {
    expect(probability(ev('sum=7'), true)).toBeCloseTo(1 / 6, 10);
    expect(probability(ev('bothblack'), true)).toBeCloseTo((26 / 52) * (25 / 51), 10);
    expect(probability(ev('3h'), true)).toBeCloseTo(1 / 8, 10);
    expect(probability(ev('one5+'), true)).toBeCloseTo(5 / 9, 10);
    expect(probability(ev('pair'), true)).toBeCloseTo(3 / 51, 10);
  });
  it('quotes are fair, generous or stingy and edges are consistent', () => {
    for (let i = 0; i < 50; i++) for (const o of makeOffers(3, true)) { if (o.edge !== 0) { expect(o.edge).toBeCloseTo(o.odds / o.fair - 1, 10); expect(Math.abs(o.edge)).toBeGreaterThan(0.05); } }
  });
  it('P&L distribution sums to 1', () => {
    const offers = makeOffers(2, true);
    const d = pnlDistribution(offers.map((offer) => ({ offer, stake: 10 })), true);
    expect([...d.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
  });
  it('kelly', () => { expect(kelly(1 / 3, 2.59)).toBeCloseTo((2.59 / 3 - 2 / 3) / 2.59, 10); });
});

describe('fermi scoring', () => {
  it('log-scale points', () => {
    expect(fermiPoints(100, 100).pts).toBe(10);
    expect(fermiPoints(110, 100).pts).toBe(10);
    expect(fermiPoints(200, 100).pts).toBe(4);
    expect(fermiPoints(50, 100).pts).toBe(4);
    expect(fermiPoints(1000, 100).pts).toBe(1);
    expect(fermiPoints(2000, 100).pts).toBe(0);
  });
});

import { genSeq as _gen, seqChoices as _ch } from '../src/lib/seqgen';
describe('sequence practice choices', () => {
  it('gives five distinct options with the answer for the practice tests', () => {
    for (const lv of ['easy', 'medium', 'hard'] as const) for (let k = 0; k < 150; k++) { const q = _gen(lv, { letters: true }); const ch = _ch(q, 5); expect(new Set(ch).size).toBe(5); expect(ch).toContain(q.answer); }
  });
});
