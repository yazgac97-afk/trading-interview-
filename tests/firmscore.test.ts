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
