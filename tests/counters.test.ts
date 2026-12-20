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
