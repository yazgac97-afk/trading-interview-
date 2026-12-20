import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseExact, parseCanonical, sameValue, q, eq, show } from '../src/lib/rational';

const kabul = JSON.parse(readFileSync(new URL('../docs/gelistirme/Kabul-Verileri.json', import.meta.url), 'utf8'));

describe('exact answers', () => {
  it('equal fractions, mixed numbers and both decimal separators are the same value', () => {
    expect(sameValue('6/15', '2/5')).toBe(true);
    expect(sameValue('2/5', '6/15')).toBe(true);
    expect(sameValue('5 1/2', '11/2')).toBe(true);
    expect(sameValue('5,5', '11/2')).toBe(true);
    expect(sameValue('5.5', '5 1/2')).toBe(true);
    expect(sameValue('-2 1/3', '-7/3')).toBe(true);
    expect(sameValue('0,1', '1/10')).toBe(true);
    expect(sameValue('0.1', '1/10')).toBe(true);
    expect(sameValue('1/10', '0.1')).toBe(true);
    expect(sameValue('−96.06', '-96.06')).toBe(true);
    expect(sameValue('2430', '2,430')).toBe(true);
    expect(sameValue('19000000', '19,000,000')).toBe(true);
    expect(sameValue('144/14', '72/7')).toBe(true);
    expect(sameValue('3/21', '1/7')).toBe(true);
  });
  it('no float tolerance: close is not equal', () => {
    expect(sameValue('0.3333', '1/3')).toBe(false);
    expect(sameValue('4', '40')).toBe(false);
    expect(sameValue('5', '6')).toBe(false);
  });
  it('drafts, zero denominators and ambiguous input are never scored', () => {
    expect(parseExact('1/').kind).toBe('incomplete');      // E01
    expect(parseExact('5 1/').kind).toBe('incomplete');
    expect(parseExact('-').kind).toBe('incomplete');
    expect(parseExact('0,').kind).toBe('incomplete');
    expect(parseExact('1/0').kind).toBe('zero');           // E02
    expect(parseExact('5 1/0').kind).toBe('zero');
    expect(parseExact('1.200').kind).toBe('ambiguous');    // E05
    expect(parseExact('1,200').kind).toBe('ambiguous');
    expect(parseExact('abc').kind).toBe('invalid');
    expect(sameValue('1/', '1')).toBe(false);
    expect(sameValue('1/0', '0')).toBe(false);
  });
  it('acceptance data M01–M14: expected value and the listed equivalent form', () => {
    const ids = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M09', 'M10', 'M11', 'M12', 'M13', 'M14'];
    for (const m of kabul.math.filter((x: { id: string }) => ids.includes(x.id))) {
      const exp = parseCanonical(m.expectedRational)!;
      const alt = parseExact(m.equivalent);
      expect(alt.kind, m.id).toBe('ok');
      if (alt.kind === 'ok') expect(eq(alt.value, exp), m.id).toBe(true);
    }
  });
  it('shows exact values readably', () => {
    expect(show(q(11n, 2n))).toBe('5.5');
    expect(show(q(11n, 2n), 'tr')).toBe('5,5');
    expect(show(q(1n, 3n))).toBe('1/3');
    expect(show(q(-109n, 4n))).toBe('-27.25');
  });
});

import { choices, genPreset } from '../src/lib/mathgen';
import { parseCanonical as pc } from '../src/lib/rational';
describe('E04 multiple choice never has two equivalent right answers', () => {
  it('2000 generated fraction and decimal questions: options are distinct values with exactly one equal to the answer', () => {
    for (let i = 0; i < 2000; i++) {
      const q = genPreset((['frac', 'dec', 'full', 'int'] as const)[i % 4]);
      const opts = choices(q);
      const vals = opts.map((o) => { const v = pc(o); return v ? `${v.n}/${v.d}` : o; });
      expect(new Set(vals).size).toBe(vals.length);
      const a = pc(q.display); const key = a ? `${a.n}/${a.d}` : q.display;
      expect(vals.filter((v) => v === key).length).toBe(1);
    }
  });
});

import { genSeq } from '../src/lib/seqgen';
describe('47_diziler: sum-of-three rule shows its last step', () => {
  it('3, 2, 6, 11, 19, 36 → 66 by the rule, and generated questions show the numbers', () => {
    const s = [3, 2, 6]; while (s.length < 7) s.push(s[s.length - 1] + s[s.length - 2] + s[s.length - 3]);
    expect(s).toEqual([3, 2, 6, 11, 19, 36, 66]);
    let seen = 0;
    for (let i = 0; i < 3000 && seen < 5; i++) { const q = genSeq((['easy', 'medium', 'hard'] as const)[i % 3]); if (/three before/.test(q.rule[0])) { seen++; expect(q.rule[0]).toMatch(/Last step: \d+ \+ \d+ \+ \d+ = /); expect(q.rule[0]).toContain(`= ${q.answer}.`); } }
    expect(seen).toBeGreaterThan(0);
  });
});
