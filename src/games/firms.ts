// Firm assessment formats (Company Assessments) built from the question generators.
import type { B } from '../catalog';
import { BANK, compact } from '../lib/bank';
import { choices as mathChoices, genPreset, isCorrectText as mathOk } from '../lib/mathgen';
import { genQuant, quantChoices, quantCorrect, type QQ, type Topic } from '../lib/quantgen';
import { genSeq, normSeqAnswer, reduceFrac, seqChoices, type Level } from '../lib/seqgen';
import { parseNum, pick, sample, shuffle } from '../lib/util';
import imc from '../content/imc.json';
import { pickFresh, sampleFresh } from '../lib/fresh';

export interface Item { text: B; answer: string; check: (s: string) => boolean; choices?: string[]; sol?: B; tag?: B; big?: boolean; placeholder?: B }
export interface SectionDef {
  title: B; count: number; mc: boolean; right: number; wrong: number;
  clock: { kind: 'global' | 'per'; secs: number }; nav: 'free' | 'seq'; feedback?: boolean;
  make: () => Item[];
}
export interface FirmConf { sections: SectionDef[]; modes?: { id: string; label: B; sections: SectionDef[] }[]; note?: B; target?: string }

const quantItem = (q: QQ, mc: boolean, tag?: B): Item => ({
  text: q.q, answer: q.disp.includes('/') ? `${q.disp} ≈ ${+q.ans.toFixed(4)}` : q.disp, sol: q.sol, tag,
  check: (s) => quantCorrect(q, parseNum(s)), choices: mc ? quantChoices(q) : undefined,
  placeholder: q.est ? ['estimate (within 5%)', 'tahmin (%5 içinde)'] : ['number, fraction or %', 'sayı, kesir veya %'],
});
const quantItems = (n: number, mix: Partial<Record<Topic, number>>, mc: boolean): Item[] => {
  const out: Item[] = []; const seen = new Set<string>(); let g = 0;
  while (out.length < n && g++ < 400) { const q = genQuant(mix); if (seen.has(q.q[0])) continue; seen.add(q.q[0]); out.push(quantItem(q, mc)); }
  return out;
};
const seqItems = (n: number, levels: Level[], typed: boolean, letters: boolean): Item[] => {
  const out: Item[] = []; const seen = new Set<string>(); let g = 0;
  while (out.length < n && g++ < 400) {
    const q = genSeq(pick(levels), { letters }); const key = q.terms.join(','); if (seen.has(key)) continue; seen.add(key);
    out.push({ text: [`${q.terms.join(', ')}, ?`, `${q.terms.join(', ')}, ?`], answer: q.answer, sol: q.rule, big: true, tag: ['Sequence', 'Dizi'],
      check: (s) => (q.kind === 'frac' ? reduceFrac(normSeqAnswer(s)) === reduceFrac(normSeqAnswer(q.answer)) : normSeqAnswer(s) === normSeqAnswer(q.answer)),
      choices: typed ? undefined : seqChoices(q), placeholder: ['next term', 'sonraki terim'] });
  }
  return out;
};
const mathItems = (n: number, mc: boolean, preset: 'firm' | 'full' | 'int' = 'firm'): Item[] => Array.from({ length: n }, () => {
  const q = genPreset(preset);
  return { text: [q.text.includes('?') ? q.text : `${q.text} = ?`, q.text.includes('?') ? q.text : `${q.text} = ?`], answer: q.display, big: true, check: (s) => mathOk(q, s), choices: mc ? mathChoices(q) : undefined };
});
const imcItems = (n: number): Item[] => sampleFresh('imc', imc as { q: string; a: string; sol: string }[], n, (x) => x.q).map((x) => {
  const isPct = x.a.trim().endsWith('%');
  const target = parseNum(x.a.replace('%', ''))!;
  const dp = (x.a.replace('%', '').split('.')[1] || '').length;
  return {
    text: [x.q, x.q], answer: x.a, sol: [x.sol, x.sol], placeholder: ['number', 'sayı'],
    check: (s) => { let v = parseNum(s.replace('%', '')); if (v === null) return false; if (isPct && !s.includes('%') && v < 1) v *= 100; return Math.abs(v - target) <= Math.max(0.5 * 10 ** -dp + 1e-9, Math.abs(target) * 0.005); },
  };
});
const ciItem = (): Item => {
  const s = pickFresh('firm-bank', BANK.filter((x) => x.k === 'g' || x.a >= 100), (x) => String(x.id));
  return {
    text: [`${s.q} Give a range you are 90% sure contains the value, as "low - high" (k / M / bn allowed). The upper bound may be at most 10× the lower bound.`, `${s.q} Değeri %90 ihtimalle içeren bir aralığı "alt - üst" biçiminde verin (k / M / bn kullanılabilir). Üst sınır alt sınırın en fazla 10 katı olabilir.`],
    answer: compact(s.a), sol: [s.g ? s.g.replace(/<[^>]+>/g, ' ') : `Value: ${compact(s.a)}`, s.g ? s.g.replace(/<[^>]+>/g, ' ') : `Değer: ${compact(s.a)}`], placeholder: ['e.g. 2k - 20k', 'örn. 2k - 20k'],
    check: (txt) => {
      const m = txt.replace(/bn/gi, 'B').split(/\s*(?:–|—| to |-(?=\s*\d))\s*/i).filter(Boolean);
      if (m.length !== 2) return false;
      const lo = parseNum(m[0]), hi = parseNum(m[1]);
      return lo !== null && hi !== null && lo > 0 && hi >= lo && hi <= 10 * lo && lo <= s.a && s.a <= hi;
    },
  };
};

const PROB_MIX = { prob: 6, ev: 3, comb: 2, stat: 1 };
export const FIRMS: Record<string, FirmConf> = {
  'co-akuna-tt': {
    target: '30 (15 per part)',
    note: ['Part 1: 30 sequences (numbers and letters); part 2: 30 probability and expected-value questions. One shared 28-minute clock; type a number, fraction or % (3 significant figures).', 'Bölüm 1: 30 dizi (sayı ve harf); bölüm 2: 30 olasılık ve beklenen değer sorusu. Ortak 28 dakikalık saat; sayı, kesir veya % yazın (3 anlamlı basamak).'],
    sections: [{ title: ['Sequences + probability', 'Diziler + olasılık'], count: 60, mc: false, right: 1, wrong: -1, clock: { kind: 'global', secs: 28 * 60 }, nav: 'free',
      make: () => [...seqItems(30, ['easy', 'medium', 'hard'], true, true), ...quantItems(30, { prob: 7, ev: 4 }, false).map((x) => ({ ...x, tag: ['Probability', 'Olasılık'] as B }))] }],
  },
  'co-citadel': {
    note: ['15 multiple-choice probability, expected-value, combinatorics and statistics questions in 30 minutes; +1 / −1 / 0.', '30 dakikada 15 çoktan seçmeli olasılık, beklenen değer, kombinatorik ve istatistik sorusu; +1 / −1 / 0.'],
    sections: [{ title: ['Online assessment', 'Online değerlendirme'], count: 15, mc: true, right: 1, wrong: -1, clock: { kind: 'global', secs: 30 * 60 }, nav: 'free', make: () => quantItems(15, PROB_MIX, true) }],
  },
  'co-drw': {
    note: ['6 harder probability questions in 45 minutes; no negative marking, so answer everything.', '45 dakikada 6 zor olasılık sorusu; eksi puan yok, hepsini cevaplayın.'],
    sections: [{ title: ['Online assessment', 'Online değerlendirme'], count: 6, mc: true, right: 1, wrong: 0, clock: { kind: 'global', secs: 45 * 60 }, nav: 'free', make: () => quantItems(6, { prob: 3, ev: 4, game: 1 }, true) }],
  },
  'co-davinci': {
    note: ['20 multiple-choice questions in 12 minutes (36 s each): quick probability, puzzles and mental arithmetic; +1 / −1 / 0.', '12 dakikada 20 çoktan seçmeli soru (her biri 36 sn): hızlı olasılık, bulmaca ve zihinden işlem; +1 / −1 / 0.'],
    sections: [{ title: ['Online assessment', 'Online değerlendirme'], count: 20, mc: true, right: 1, wrong: -1, clock: { kind: 'global', secs: 12 * 60 }, nav: 'free', make: () => shuffle([...quantItems(13, { prob: 5, ev: 3, comb: 2, word: 2 }, true), ...mathItems(7, true)]) }],
  },
  'co-fiverings': {
    note: ['17 typed questions, one fixed minute each, no going back; press Save and proceed (an unsaved answer does not count). Estimation questions count within 5%.', '17 yazılı soru, her biri sabit 1 dakika, geri dönüş yok; Kaydet ve ilerle\'ye basın (kaydedilmeyen cevap sayılmaz). Tahmin soruları %5 içinde sayılır.'],
    sections: [{ title: ['Online assessment', 'Online değerlendirme'], count: 17, mc: false, right: 1, wrong: 0, clock: { kind: 'per', secs: 60 }, nav: 'seq', make: () => shuffle([...quantItems(7, { est: 1 }, false), ...quantItems(10, { comb: 3, prob: 3, ev: 2, game: 1 }, false)]) }],
  },
  'co-imc': {
    note: ['Typed answers, each question on its own 3-minute clock; +1 correct, 0 wrong. Questions and worked solutions from the captured IMC practice bank (English).', 'Yazılı cevap, her soru kendi 3 dakikalık saatinde; doğru +1, yanlış 0. Sorular ve çözümler yakalanan IMC pratik bankasından (İngilizce).'],
    sections: [],
    modes: [4, 10, 20].map((n) => ({ id: String(n), label: [n === 4 ? 'Full test · 4 questions' : n === 10 ? 'Extended · 10' : 'Long · 20', n === 4 ? 'Tam test · 4 soru' : n === 10 ? 'Uzun · 10' : 'Çok uzun · 20'] as B,
      sections: [{ title: ['HackerRank test', 'HackerRank testi'] as B, count: n, mc: false, right: 1, wrong: 0, clock: { kind: 'per' as const, secs: 180 }, nav: 'seq' as const, make: () => imcItems(n) }] })),
  },
  'co-mako': {
    note: ['37 multiple-choice questions in 15 minutes (under 25 s each): quick maths, logic and probability; no negative marking.', '15 dakikada 37 çoktan seçmeli soru (her biri 25 sn altı): hızlı matematik, mantık ve olasılık; eksi puan yok.'],
    sections: [{ title: ['Aptitude test', 'Yetenek testi'], count: 37, mc: true, right: 1, wrong: 0, clock: { kind: 'global', secs: 15 * 60 }, nav: 'seq', make: () => shuffle([...quantItems(25, { prob: 4, comb: 3, word: 3, stat: 1, game: 1 }, true), ...mathItems(12, true)]) }],
  },
  'co-maven': {
    target: '101 maximum',
    note: ['Four sections with their own clocks: Probability (20 MC, 10 min, −1 wrong), Speed Maths (50 typed, 5 min), Sequences (30 MC, 6 min, −1 wrong), Confidence interval (1).', 'Kendi saatleri olan dört bölüm: Olasılık (20 ÇS, 10 dk, yanlış −1), Hızlı Matematik (50 yazılı, 5 dk), Diziler (30 ÇS, 6 dk, yanlış −1), Güven aralığı (1).'],
    sections: [
      { title: ['Probability', 'Olasılık'], count: 20, mc: true, right: 1, wrong: -1, clock: { kind: 'global', secs: 600 }, nav: 'seq', make: () => quantItems(20, { prob: 6, ev: 3, comb: 1 }, true) },
      { title: ['Speed maths', 'Hızlı matematik'], count: 50, mc: false, right: 1, wrong: 0, clock: { kind: 'global', secs: 300 }, nav: 'seq', make: () => mathItems(50, false, 'int') },
      { title: ['Sequences', 'Diziler'], count: 30, mc: true, right: 1, wrong: -1, clock: { kind: 'global', secs: 360 }, nav: 'seq', make: () => seqItems(30, ['easy', 'easy', 'medium'], false, true) },
      { title: ['Confidence interval', 'Güven aralığı'], count: 1, mc: false, right: 1, wrong: 0, clock: { kind: 'global', secs: 120 }, nav: 'seq', make: () => [ciItem()] },
    ],
  },
  'co-sig': {
    note: ['17 typed questions in 60 minutes, any order, harder towards the end: rates, game theory, probability and logic. Calculator, pen and paper allowed; +1 / −1 / 0.', '60 dakikada 17 yazılı soru, istenen sırada, sona doğru zorlaşır: hızlar, oyun teorisi, olasılık ve mantık. Hesap makinesi, kâğıt kalem serbest; +1 / −1 / 0.'],
    sections: [{ title: ['Problem solving', 'Problem çözme'], count: 17, mc: false, right: 1, wrong: -1, clock: { kind: 'global', secs: 3600 }, nav: 'free', make: () => [...quantItems(5, { word: 3, comb: 1 }, false), ...quantItems(6, { prob: 4, ev: 2 }, false), ...quantItems(6, { game: 3, ev: 2, prob: 2 }, false)] }],
  },
};
