// Facts & guesstimates bank (595 scenarios with answers, final spreads, worked guesstimates and news lines).
import raw from '../content/bank.json';

export interface Scenario { id: number; c: string; k: 'f' | 'g'; title: string; q: string; a: number; s: number; g: string; n: string; nn: string }
export const BANK = raw as Scenario[];
export const BANK_CATS = [...new Set(BANK.map((x) => x.c))].sort();

export const CAT_TR: Record<string, string> = {
  'Animals & Nature': 'Hayvanlar ve doğa', 'Business & Economy': 'İş ve ekonomi', 'Everyday Life': 'Gündelik hayat', 'Food & Drink': 'Yiyecek ve içecek',
  'Geography & Places': 'Coğrafya ve yerler', 'Human Body': 'İnsan vücudu', 'Infrastructure & Transport': 'Altyapı ve ulaşım', 'Landmarks & Architecture': 'Simge yapılar ve mimari',
  'Space & Astronomy': 'Uzay ve astronomi', 'Sports & Games': 'Spor ve oyunlar', 'Technology & Internet': 'Teknoloji ve internet',
};

/** Keep only <strong>, <em>, <br> from the stored explanation; everything else is escaped. */
export function safeHtml(s: string): string {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc.replace(/&lt;(\/?)(strong|em|b|i)&gt;/g, '<$1$2>').replace(/&lt;br\s*\/?&gt;/g, '<br>');
}

/** Points on a log scale: ≤12% off = 10, 2× off = 4, 10× off = 1, beyond = 0. */
/** The site's log-scale points: within ~12% = 10, ~26% = 8, 1.4x = 6, 2x = 4, 3.2x = 2, 10x = 1, more = 0. */
export function fermiPoints(guess: number, truth: number): { pts: number; factor: number } {
  if (!(guess > 0) || !(truth > 0)) return { pts: 0, factor: Infinity };
  const factor = Math.max(guess / truth, truth / guess);
  const steps: [number, number][] = [[1.12, 10], [1.26, 8], [1.4, 6], [2, 4], [3.2, 2], [10, 1]];
  const hit = steps.find(([f]) => factor <= f * (1 + 1e-9));
  return { pts: hit ? hit[1] : 0, factor };
}

export function compact(x: number): string {
  const a = Math.abs(x);
  if (a >= 1e12) return `${+(x / 1e12).toPrecision(3)}T`;
  if (a >= 1e9) return `${+(x / 1e9).toPrecision(3)}B`;
  if (a >= 1e6) return `${+(x / 1e6).toPrecision(3)}M`;
  if (a >= 1e4) return `${+(x / 1e3).toPrecision(3)}k`;
  return x.toLocaleString('en-US', { maximumFractionDigits: 3 });
}
