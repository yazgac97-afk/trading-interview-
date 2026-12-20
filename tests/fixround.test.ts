import { describe, expect, it } from 'vitest';
import { evidence, fastPath, skillName, dat, correct, similar } from '../src/lib/fixround';
describe('fix round (flow A)', () => {
  it('names the skill', () => { expect(skillName('int:÷', 'tr')).toBe('Tam sayı bölme'); expect(skillName('int:÷', 'en')).toBe('Integer division'); });
  it('Turkish dative suffix', () => { expect(dat(126)).toBe('’ya'); expect(dat(3)).toBe('’e'); expect(dat(144)).toBe('’e'); expect(dat(2)).toBe('’ye'); expect(dat(90)).toBe('’a'); expect(dat(100)).toBe('’e'); });
  it('126 ÷ 21 answered 5: evidence from the numbers only', () => {
    expect(evidence('126 ÷ 21', '6', '5', 'tr')).toEqual(['Cevabın 5 · Doğru cevap 6', '5 × 21 = 105. 126’ya ulaşmak için bir 21 daha gerekiyor.']);
    expect(fastPath('126 ÷ 21', '6', 'tr')).toBe('İki sayıyı da 3’e böl. 42 ÷ 7 = 6.');
  });
  it('144 ÷ 18 answered 9: overshoot shown against the target', () => {
    expect(evidence('144 ÷ 18', '8', '9', 'tr')[1]).toBe('9 × 18 = 162. Hedef 144; 18 fazla.');
  });
  it('similar questions keep the skill and size, and never repeat the original', () => {
    const s = similar('126 ÷ 21', 3); expect(s.length).toBe(3);
    for (const x of s) { const [a, b] = x.q.split(' ÷ ').map(Number); expect(String(b).length).toBe(2); expect(a % b).toBe(0); expect(String(a / b)).toBe(x.a); expect(x.q).not.toBe('126 ÷ 21'); }
  });
  it('fixed acceptance answers 6, 7, 9 against 6, 7, 8: two right', () => {
    const qs = [['156 ÷ 26', '6'], ['168 ÷ 24', '7'], ['144 ÷ 18', '8']]; const given = ['6', '7', '9'];
    expect(qs.filter(([, a], i) => correct(given[i], a)).length).toBe(2);
  });
});
