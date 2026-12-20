import { describe, expect, it } from 'vitest';
import { tally, ruleText } from '../src/lib/firmscore';
import { autoMath } from '../src/lib/automath';
describe('firm scoring', () => {
  it('+1 / −1 / 0 with 9 right, 4 wrong, 2 blank scores 5 (acceptance M23)', () => {
    const oks = [...Array(9).fill(true), ...Array(4).fill(false), null, null];
    expect(tally(oks, { right: 1, wrong: -1 })).toEqual({ right: 9, wrong: 4, blank: 2, score: 5 });
  });
  it('no-penalty rule', () => { expect(tally([true, false, null], { right: 1, wrong: 0 }).score).toBe(1); });
  it('the rule line has no slash and never typesets as a fraction', () => {
    for (const tr of [true, false]) { const s = ruleText({ right: 1, wrong: -1 }, tr); expect(s).not.toContain('/'); expect(autoMath(s).some((x) => x.tex && x.v.includes('frac'))).toBe(false); }
    expect(ruleText({ right: 1, wrong: 0 }, true)).toBe('doğru +1 · yanlış 0 · boş 0');
  });
});

import { ev } from '../src/lib/labmath';
describe('E08 invalid distribution', () => {
  it('0.2 + 0.5 + 0.2 = 0.9 is refused, not normalised', () => {
    const r = ev([{ x: 10, p: 0.2 }, { x: 0, p: 0.5 }, { x: -5, p: 0.2 }]);
    expect(r.valid).toBe(false); expect(r.total).toBeCloseTo(0.9, 12); expect(Number.isNaN(r.mean)).toBe(true);
    const ok = ev([{ x: 10, p: 0.1 }, { x: 0, p: 0.2 }, { x: -5, p: 0.7 }]);
    expect(ok.valid).toBe(true); expect(ok.mean).toBeCloseTo(-2.5, 12);
  });
});
describe('45_citadel_kurulum tally', () => {
  it('+1 / −1 / 0 with 9 right, 4 wrong, 2 blank = 5', async () => {
    const { tally } = await import('../src/lib/firmscore');
    const oks = [...Array(9).fill(true), ...Array(4).fill(false), ...Array(2).fill(null)];
    expect(tally(oks, { right: 1, wrong: -1, blank: 0 } as never).score).toBe(5);
  });
});
describe('19_etkilesimli_laboratuvarlar default EV', () => {
  it('10 @ 0.2, 0 @ 0.5, −5 @ 0.3 → mean 0.5, variance 27.25', () => {
    const r = ev([{ x: 10, p: 0.2 }, { x: 0, p: 0.5 }, { x: -5, p: 0.3 }]);
    expect(r.mean).toBeCloseTo(0.5, 12); expect(r.variance).toBeCloseTo(27.25, 12);
  });
});
