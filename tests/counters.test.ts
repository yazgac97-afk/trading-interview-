import { autoMath, valueTex } from '../src/lib/automath';
import { it, expect } from 'vitest';
it('counters', () => {
  expect(autoMath('1 / 15 · 0 answered').every((x) => !x.tex)).toBe(true);
  expect(autoMath('Round 3 / 10').every((x) => !x.tex)).toBe(true);
  expect(autoMath('2 / 6 / 8 min').every((x) => !x.tex)).toBe(true);
  expect(autoMath('3/8 + 1/8 = 1/2').some((x) => x.tex)).toBe(true);
  expect(autoMath('304 / 19 = 16').some((x) => x.tex)).toBe(true);
  expect(valueTex('1 / 15')).toBe(null);
});
it('signed score rules stay text', () => {
  expect(autoMath('questions in 30 minutes; +1 / −1 / 0.').every((x) => !x.tex)).toBe(true);
  expect(autoMath('Scoring +1 / −1').every((x) => !x.tex)).toBe(true);
  expect(autoMath('6 / 3 × 2 = 4').some((x) => x.tex)).toBe(true);
});

import raw from '../src/content/library/questions.json';
describe('13_mulakat_sorulari bank reconciles', () => {
  it('428 easy + 506 medium + 137 hard = 1,071 (TR 1.071)', () => {
    const qs = (raw as unknown as { questions: { d: string }[] }).questions;
    const c = (d: string) => qs.filter((q) => q.d === d).length;
    expect([c('Easy'), c('Medium'), c('Hard')]).toEqual([428, 506, 137]);
    expect(qs.length).toBe(1071);
    expect((1071).toLocaleString('tr-TR')).toBe('1.071');
    expect((1071).toLocaleString('en-US')).toBe('1,071');
  });
});
