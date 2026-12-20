import { describe, expect, it } from 'vitest';
import { autoMath, fracs, valueTex } from '../src/lib/automath';

describe('maths formatting in games', () => {
  it('fractions become \\frac, nested left to right', () => {
    expect(fracs('3/8')).toBe('\\frac{3}{8}');
    expect(fracs('(1+2)/(3+4)')).toBe('\\frac{1+2}{3+4}');
    expect(fracs('1/2/3')).toBe('\\frac{\\frac{1}{2}}{3}');
  });
  it('a spaced "a / b" counter keeps its slash', () => {
    expect(valueTex('1 / 5')).toBe(null); // counters stay plain text
    expect(valueTex('3 / 10')).toBe(null);
    expect(valueTex('1 / 6 + 1 / 6')).toContain('\\frac{1}{6}');
  });
  it('values: signs, money, percent, thousands, powers, clocks', () => {
    expect(valueTex('-12.5%')).toBe('-12.5\\%');
    expect(valueTex('+$1.16')).toBe('+\\$1.16');
    expect(valueTex('1,234,567')).toBe('1{,}234{,}567');
    expect(valueTex('2^10')).toBe('2^{10}');
    expect(valueTex('2:58')).toBe('2{:}58');
    expect(valueTex('12 × 7 = ?')).toBe('12 \\times 7 = ?');
    expect(valueTex('Seven')).toBeNull();
  });
  it('prose keeps words, typesets numbers and calculations', () => {
    const segs = autoMath('The answer is 3/8 and 1/2 + 1/4 = 3/4 with 50% odds, +3 each');
    expect(segs.filter((s) => s.tex).map((s) => s.v)).toEqual(['\\frac{3}{8}', '\\frac{1}{2} + \\frac{1}{4} = \\frac{3}{4}']);
    expect(segs.filter((s) => s.num).map((s) => s.v)).toEqual(['50%', '+3']);
    expect(segs.filter((s) => !s.tex && !s.num).map((s) => s.v).join('')).toContain('The answer is');
  });
});
