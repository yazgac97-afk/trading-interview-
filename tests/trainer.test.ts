import { describe, expect, it } from 'vitest';
import { trainerCorrect } from '../src/lib/trainer';
import { PRESET, genQRaw } from '../src/lib/mathgen';
import data from '../src/content/library/trainer.json';
import qs from '../src/content/library/questions.json';

describe('Interview Questions Trainer', () => {
  it('checks typed answers exactly, with rounding tolerance for decimals', () => {
    expect(trainerCorrect('2.718', '2.718')).toBe(true);
    expect(trainerCorrect('2.7182', '2.718')).toBe(true);
    expect(trainerCorrect('2.72', '2.718')).toBe(false);
    expect(trainerCorrect('1/6', '1/6')).toBe(true);
    expect(trainerCorrect('2/12', '1/6')).toBe(true);
    expect(trainerCorrect('0.1667', '1/6')).toBe(false);
    expect(trainerCorrect('25%', '25%')).toBe(true);
    expect(trainerCorrect('25', '25%')).toBe(true);
    expect(trainerCorrect('0.25', '25%')).toBe(true);
    expect(trainerCorrect('80', '80')).toBe(true);
    expect(trainerCorrect('81', '80')).toBe(false);
    expect(trainerCorrect('', '80')).toBe(false);
    expect(trainerCorrect('1,300', '1300')).toBe(true);
    expect(trainerCorrect('2,718', '2.718')).toBe(true);
    expect(trainerCorrect('5 1/2', '11/2')).toBe(true);
    expect(trainerCorrect('0.66', '0.64279', 0.05)).toBe(true);
    expect(trainerCorrect('0.68', '0.64279', 0.05)).toBe(false);
  });
  it('every trainer question is in the bank and every multiple-choice answer is one of its options', () => {
    const slugs = new Set((qs as unknown as { questions: { s: string }[] }).questions.map((q) => q.s));
    const items = (data as unknown as { items: { s: string; mc?: { o: string[]; a: string }; op?: string; len: string; d: number }[] }).items;
    for (const i of items) {
      expect(slugs.has(i.s)).toBe(true);
      expect(['short', 'long']).toContain(i.len);
      expect([1, 2, 3]).toContain(i.d);
      if (i.mc) { expect(i.mc.o).toContain(i.mc.a); expect(new Set(i.mc.o).size).toBe(i.mc.o.length); }
      expect(!!i.mc || !!i.op).toBe(true);
    }
  });
});

describe('Flow Traders Math Test, Hong Kong and New York', () => {
  it('draws integers, decimals and fractions, no percentages', () => {
    const kinds = new Set<string>();
    for (let k = 0; k < 400; k++) { const q = genQRaw(PRESET.firmhk); kinds.add(q.kind); expect(q.text).not.toMatch(/%/); expect(Number.isFinite(q.answer)).toBe(true); }
    expect(kinds.has('int')).toBe(true); expect(kinds.has('dec')).toBe(true); expect(kinds.has('frac')).toBe(true);
  });
});
