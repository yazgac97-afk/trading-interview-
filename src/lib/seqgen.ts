// Sequence generator: number, fraction and letter sequences at three difficulty levels.
// Every question carries its rule in English and Turkish, shown in the review.
import { gcd, pick, rand, randInt, shuffle } from './util';
import { fresh } from './fresh';

export type Level = 'easy' | 'medium' | 'hard';
export interface SeqQ {
  terms: string[];
  answer: string;
  rule: [string, string];
  kind: 'num' | 'frac' | 'letter';
  level: Level;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113];
const S = (a: number[]) => a.map(String);
const L = (n: number) => String.fromCharCode(64 + (((n - 1) % 26) + 26) % 26 + 1);

type Gen = () => { seq: number[]; rule: [string, string] } | null;

const easy: Gen[] = [
  () => { const a = randInt(1, 30), d = pick([2, 3, 4, 5, 6, 7, 9, 11, 12, -3, -4, -7]); const s = Array.from({ length: 7 }, (_, i) => a + i * d + (d < 0 ? 60 : 0)); return { seq: s, rule: [`Add ${d} each time.`, `Her adımda ${d} ekle.`] }; },
  () => { const a = randInt(1, 5), r = pick([2, 3]); const s = Array.from({ length: 6 }, (_, i) => a * r ** i); return { seq: s, rule: [`Multiply by ${r} each time.`, `Her adımda ${r} ile çarp.`] }; },
  () => { const o = randInt(1, 6); const s = Array.from({ length: 6 }, (_, i) => (i + o) ** 2); return { seq: s, rule: ['Consecutive squares.', 'Ardışık kareler.'] }; },
  () => { const o = randInt(0, 4); const s = PRIMES.slice(o, o + 7); return { seq: s, rule: ['Consecutive prime numbers.', 'Ardışık asal sayılar.'] }; },
  () => { const a = randInt(1, 4), b = randInt(1, 5); const s = [a, b]; while (s.length < 8) s.push(s[s.length - 1] + s[s.length - 2]); return { seq: s, rule: ['Each term is the sum of the two before it.', 'Her terim kendinden önceki iki terimin toplamı.'] }; },
  () => { const o = randInt(1, 3); const s = Array.from({ length: 6 }, (_, i) => (i + o) ** 3); return { seq: s, rule: ['Consecutive cubes.', 'Ardışık küpler.'] }; },
  () => { const a = randInt(1, 6), d = randInt(1, 3); const s = [a]; for (let i = 1; i < 7; i++) s.push(s[i - 1] + d * i); return { seq: s, rule: [`Differences grow by ${d}: +${d}, +${2 * d}, +${3 * d}, …`, `Farklar ${d} artar: +${d}, +${2 * d}, +${3 * d}, …`] }; },
  () => { const a = randInt(10, 40), u = randInt(3, 9), dn = randInt(1, u - 1); const s = [a]; for (let i = 1; i < 8; i++) s.push(s[i - 1] + (i % 2 ? u : -dn)); return { seq: s, rule: [`Alternate +${u} and −${dn}.`, `Sırayla +${u} ve −${dn}.`] }; },
  () => { const a = randInt(1, 5); const s = [a]; for (let i = 1; i < 7; i++) s.push(s[i - 1] * 2 + 1); return { seq: s, rule: ['Double and add 1.', 'İki katını al, 1 ekle.'] }; },
  () => { const o = randInt(1, 5); const s = Array.from({ length: 7 }, (_, i) => ((i + o) * (i + o + 1)) / 2); return { seq: s, rule: ['Triangular numbers: n(n+1)/2.', 'Üçgen sayılar: n(n+1)/2.'] }; },
  () => { const a = randInt(80, 200), d = pick([3, 4, 6, 7, 8, 9, 11, 13]); const s = Array.from({ length: 7 }, (_, i) => a - i * d); return { seq: s, rule: [`Subtract ${d} each time.`, `Her adımda ${d} çıkar.`] }; },
  () => { const o = randInt(1, 4), c = pick([-1, 1]); const s = Array.from({ length: 6 }, (_, i) => 2 ** (i + o) + c); return { seq: s, rule: [`Powers of 2 ${c > 0 ? 'plus' : 'minus'} 1.`, `2'nin kuvvetleri ${c > 0 ? 'artı' : 'eksi'} 1.`] }; },
  () => { const a = randInt(1, 9), m = pick([4, 5, 10]); const s = Array.from({ length: 5 }, (_, i) => a * m ** i); return { seq: s, rule: [`Multiply by ${m} each time.`, `Her adımda ${m} ile çarp.`] }; },
];

const medium: Gen[] = [
  () => { const a = randInt(1, 5), b = randInt(-3, 5), c = randInt(-5, 10); const s = Array.from({ length: 6 }, (_, i) => a * (i + 1) ** 2 + b * (i + 1) + c); return { seq: s, rule: [`Quadratic: second differences are constant (${2 * a}).`, `İkinci dereceden: ikinci farklar sabit (${2 * a}).`] }; },
  () => { const a = randInt(1, 10), d0 = randInt(1, 3); const s = [a]; for (let i = 0; i < 6; i++) s.push(s[i] + d0 * 2 ** i); return { seq: s, rule: [`Differences double: +${d0}, +${2 * d0}, +${4 * d0}, …`, `Farklar ikiye katlanır: +${d0}, +${2 * d0}, +${4 * d0}, …`] }; },
  () => { const a = randInt(1, 5), m = pick([2, 3]), k = pick([-1, 1, 2, -2, 3]); const s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] * m + k); return { seq: s, rule: [`Multiply by ${m}, then ${k > 0 ? 'add' : 'subtract'} ${Math.abs(k)}.`, `${m} ile çarp, sonra ${Math.abs(k)} ${k > 0 ? 'ekle' : 'çıkar'}.`] }; },
  () => { const a = randInt(1, 9), d = randInt(2, 6), b = randInt(20, 60), e = -randInt(2, 6); const s: number[] = []; for (let i = 0; i < 8; i++) s.push(i % 2 === 0 ? a + (i / 2) * d : b + ((i - 1) / 2) * e); return { seq: s, rule: [`Two interleaved series: odd positions +${d}, even positions ${e}.`, `İç içe iki seri: tek sıralar +${d}, çift sıralar ${e}.`] }; },
  () => { const a = randInt(1, 6), m = pick([2, 3]), k = randInt(1, 5); const s = [a]; for (let i = 1; i < 7; i++) s.push(i % 2 ? s[i - 1] * m : s[i - 1] + k); return { seq: s, rule: [`Alternate ×${m} and +${k}.`, `Sırayla ×${m} ve +${k}.`] }; },
  () => { const o = randInt(1, 5), c = pick([-1, 1, 2, -2]); const s = Array.from({ length: 6 }, (_, i) => (i + o) ** 2 + c); return { seq: s, rule: [`Squares ${c > 0 ? 'plus' : 'minus'} ${Math.abs(c)}.`, `Kareler ${c > 0 ? 'artı' : 'eksi'} ${Math.abs(c)}.`] }; },
  () => { const s = [randInt(0, 2), randInt(1, 3), randInt(1, 4)]; while (s.length < 8) s.push(s[s.length - 1] + s[s.length - 2] + s[s.length - 3]); return { seq: s, rule: ['Each term is the sum of the three before it.', 'Her terim önceki üç terimin toplamı.'] }; },
  () => { const a = randInt(1, 20), o = randInt(0, 3); const s = [a]; for (let i = 0; i < 6; i++) s.push(s[i] + PRIMES[o + i]); return { seq: s, rule: ['The differences are consecutive primes.', 'Farklar ardışık asal sayılar.'] }; },
  () => { const o = randInt(1, 4); const s = Array.from({ length: 6 }, (_, i) => (i + o) * (i + o + 1)); return { seq: s, rule: ['n(n+1): products of consecutive integers.', 'n(n+1): ardışık tam sayıların çarpımı.'] }; },
  () => { const o = randInt(0, 4); const s = PRIMES.slice(o, o + 6).map((p) => p * 2 + 1); return { seq: s, rule: ['2p + 1 for consecutive primes p.', 'Ardışık asallar p için 2p + 1.'] }; },
  () => { const a = randInt(2, 6); const s = [a]; for (let i = 1; i < 7; i++) s.push(s[i - 1] * 3 - 2 * (i % 2 ? 1 : 0)); return { seq: s, rule: ['Alternate ×3 − 2 and ×3.', 'Sırayla ×3 − 2 ve ×3.'] }; },
  () => { const o = randInt(1, 3); const s = Array.from({ length: 6 }, (_, i) => (i + o) ** 2 + (i + o) ** 3); return { seq: s, rule: ['n² + n³.', 'n² + n³.'] }; },
  () => { const a = randInt(60, 120), d0 = randInt(1, 4); const s = [a]; for (let i = 0; i < 6; i++) s.push(s[i] - d0 * (i + 1)); return { seq: s, rule: [`Subtract ${d0}, ${2 * d0}, ${3 * d0}, …`, `Sırayla ${d0}, ${2 * d0}, ${3 * d0}, … çıkar.`] }; },
  () => { const s = [1, 2]; while (s.length < 8) s.push(s[s.length - 1] * s[s.length - 2] - s[s.length - 2] + 1); const o = randInt(0, 1); return s.every((x) => x < 2e6) ? { seq: s.slice(o, o + 7), rule: ['t(n) = t(n−1)·t(n−2) − t(n−2) + 1.', 't(n) = t(n−1)·t(n−2) − t(n−2) + 1.'] } : null; },
  () => { const k = randInt(2, 4), o = randInt(1, 3); const s = Array.from({ length: 6 }, (_, i) => k * (i + o) ** 2 - (i + o)); return { seq: s, rule: [`${k}n² − n.`, `${k}n² − n.`] }; },
];

const hard: Gen[] = [
  () => { const k = pick([2, 3]); const s = [randInt(0, 2), randInt(1, 3)]; while (s.length < 8) s.push(s[s.length - 1] + k * s[s.length - 2]); return { seq: s, rule: [`t(n) = t(n−1) + ${k}·t(n−2).`, `t(n) = t(n−1) + ${k}·t(n−2).`] }; },
  () => { const s = [randInt(0, 2), 1]; while (s.length < 8) s.push(2 * s[s.length - 1] + s[s.length - 2]); return { seq: s, rule: ['Pell-type: t(n) = 2·t(n−1) + t(n−2).', 'Pell tipi: t(n) = 2·t(n−1) + t(n−2).'] }; },
  () => { const s = [2, 1]; while (s.length < 10) s.push(s[s.length - 1] + s[s.length - 2]); const o = randInt(0, 2); return { seq: s.slice(o, o + 8), rule: ['Lucas numbers: sum of the previous two, starting 2, 1.', 'Lucas sayıları: önceki ikisinin toplamı, 2, 1 ile başlar.'] }; },
  () => { const a = randInt(1, 3), r = pick([2, 3]), b = randInt(5, 30), d = randInt(3, 9); const s: number[] = []; for (let i = 0; i < 9; i++) s.push(i % 2 === 0 ? a * r ** (i / 2) : b + ((i - 1) / 2) * d); return { seq: s, rule: [`Interleaved: odd positions ×${r}, even positions +${d}.`, `İç içe: tek sıralar ×${r}, çift sıralar +${d}.`] }; },
  () => { const a = randInt(2, 9), ops = shuffle([['+', randInt(2, 6)], ['×', 2], ['−', randInt(1, 4)]] as [string, number][]); const s = [a]; for (let i = 0; i < 7; i++) { const [o, v] = ops[i % 3]; const x = s[i]; s.push(o === '+' ? x + v : o === '×' ? x * v : x - v); } return { seq: s, rule: [`Repeating cycle of operations: ${ops.map(([o, v]) => o + v).join(', ')}.`, `Tekrarlayan işlem döngüsü: ${ops.map(([o, v]) => o + v).join(', ')}.`] }; },
  () => { const a = randInt(10, 60); const s = [a]; for (let i = 1; i < 7; i++) s.push(s[i - 1] + String(s[i - 1]).split('').reduce((x, c) => x + +c, 0)); return { seq: s, rule: ['Add the digit sum of the previous term.', 'Önceki terimin rakamları toplamını ekle.'] }; },
  () => { const a = randInt(1, 30), o = randInt(1, 3); const s = [a]; for (let i = 0; i < 6; i++) s.push(s[i] + (i + o) ** 2); return { seq: s, rule: ['The differences are consecutive squares.', 'Farklar ardışık kareler.'] }; },
  () => { const o = randInt(2, 5); const s = Array.from({ length: 6 }, (_, i) => (i + o) ** 3 - (i + o)); return { seq: s, rule: ['n³ − n.', 'n³ − n.'] }; },
  () => { const a = randInt(1, 3); const s = [a]; for (let i = 1; i < 7; i++) s.push(s[i - 1] * (i + 1) - i); return { seq: s, rule: ['t(n) = t(n−1)·n − (n−1).', 't(n) = t(n−1)·n − (n−1).'] }; },
  () => { const a = randInt(1, 5), m = -2; const s = [a]; for (let i = 1; i < 7; i++) s.push(s[i - 1] * m + (i % 2)); return { seq: s, rule: ['Multiply by −2, adding 1 on every other step.', '−2 ile çarp, iki adımda bir 1 ekle.'] }; },
  () => { const o = randInt(1, 3); const f = (n: number) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }; const s = Array.from({ length: 6 }, (_, i) => f(i + o) + (i + o)); return { seq: s, rule: ['n! + n.', 'n! + n.'] }; },
  () => { const o = randInt(0, 3); const s = PRIMES.slice(o, o + 6).map((p) => p * p); return { seq: s, rule: ['Squares of consecutive primes.', 'Ardışık asalların kareleri.'] }; },
  () => { const a = randInt(1, 4), b = randInt(2, 5); const s = [a, b]; while (s.length < 8) s.push(s[s.length - 1] * 2 - s[s.length - 2] + 3); return { seq: s, rule: ['t(n) = 2·t(n−1) − t(n−2) + 3 (second differences are 3).', 't(n) = 2·t(n−1) − t(n−2) + 3 (ikinci farklar 3).'] }; },
  () => { const a = randInt(2, 5); const s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] ** 2 - s[i - 1] * (i + 1)); return s.every((x) => Math.abs(x) < 2e6) ? { seq: s, rule: ['t(n) = t(n−1)² − n·t(n−1).', 't(n) = t(n−1)² − n·t(n−1).'] } : null; },
  () => { const o = randInt(2, 6); const s = Array.from({ length: 6 }, (_, i) => { const n = i + o; let d = 0; for (let k = 1; k <= n; k++) if (n % k === 0) d += k; return d; }); return { seq: s, rule: ['σ(n): the sum of the divisors of consecutive integers.', 'σ(n): ardışık tam sayıların bölenleri toplamı.'] }; },
];

function fracSeq(level: Level): SeqQ {
  // numerator and denominator follow separate rules
  const variants = [
    () => { const n = (i: number) => i + 1, d = (i: number) => i + 2; return { n, d, rule: ['Numerator +1, denominator +1.', 'Pay +1, payda +1.'] as [string, string] }; },
    () => { const n = (i: number) => 2 * i + 1, d = (i: number) => 2 ** (i + 1); return { n, d, rule: ['Numerators odd numbers, denominators powers of 2.', 'Paylar tek sayılar, paydalar 2\'nin kuvvetleri.'] as [string, string] }; },
    () => { const fib = [1, 2, 3, 5, 8, 13, 21, 34, 55]; const n = (i: number) => (i + 1) ** 3, d = (i: number) => fib[i]; return { n, d, rule: ['Numerators cubes, denominators Fibonacci numbers.', 'Paylar küpler, paydalar Fibonacci sayıları.'] as [string, string] }; },
    () => { const n = (i: number) => PRIMES[i], d = (i: number) => (i + 2) ** 2; return { n, d, rule: ['Numerators primes, denominators squares.', 'Paylar asallar, paydalar kareler.'] as [string, string] }; },
  ];
  const v = (level === 'hard' ? pick(variants.slice(1)) : pick(variants.slice(0, 2)))();
  const show = (i: number) => `${v.n(i)}/${v.d(i)}`; // shown unreduced on purpose: the parts carry the pattern
  const terms = Array.from({ length: 5 }, (_, i) => show(i));
  return { terms, answer: show(5), rule: v.rule, kind: 'frac', level };
}

function letterSeq(level: Level): SeqQ {
  const variants: (() => { pos: number[]; rule: [string, string] })[] = [
    () => { const a = randInt(1, 6), d = pick([2, 3, 4, 5]); return { pos: Array.from({ length: 7 }, (_, i) => a + i * d), rule: [`Skip ${d - 1} letter(s) each step (+${d}).`, `Her adımda ${d - 1} harf atla (+${d}).`] }; },
    () => { const a = randInt(1, 4); const pos = [a]; for (let i = 1; i < 7; i++) pos.push(pos[i - 1] + i); return { pos, rule: ['Steps grow: +1, +2, +3, …', 'Adımlar büyür: +1, +2, +3, …'] }; },
    () => ({ pos: [2, 3, 5, 7, 11, 13, 17, 19, 23], rule: ['Letters at prime positions (B=2, C=3, E=5, …).', 'Asal sıradaki harfler (B=2, C=3, E=5, …).'] }),
    () => { const a = randInt(1, 5), b = randInt(20, 26); const pos: number[] = []; for (let i = 0; i < 8; i++) pos.push(i % 2 === 0 ? a + i : b - i); return { pos, rule: ['Two interleaved series: one moves forward, the other backward.', 'İç içe iki seri: biri ileri, biri geri gider.'] }; },
    () => ({ pos: [1, 4, 9, 16, 25], rule: ['Letters at square positions (A=1, D=4, I=9, …).', 'Kare sıradaki harfler (A=1, D=4, I=9, …).'] }),
  ];
  const v = level === 'easy' ? variants[0]() : pick(variants)();
  const len = v.pos.length >= 7 ? 6 : 4;
  const off = v.pos.length > len + 1 ? randInt(0, v.pos.length - len - 1) : 0;
  const w = v.pos.slice(off, off + len + 1);
  return { terms: w.slice(0, -1).map(L), answer: L(w[w.length - 1]), rule: v.rule, kind: 'letter', level };
}

function numSeq(level: Level): SeqQ {
  const pool = level === 'easy' ? easy : level === 'medium' ? medium : hard;
  for (let tries = 0; tries < 30; tries++) {
    const g = pick(pool)();
    if (!g) continue;
    const { seq } = g;
    if (seq.some((x) => !Number.isFinite(x) || Math.abs(x) > 2_000_000)) continue;
    const show = Math.min(seq.length - 1, level === 'easy' ? 5 : 6);
    const start = Math.max(0, seq.length - 1 - show);
    const w = seq.slice(start, start + show + 1);
    // show the last step of the rule with the actual numbers (e.g. 11 + 19 + 36 = 66)
    const n = w.length; let rule = g.rule;
    if (/sum of the three before/.test(g.rule[0]) && n >= 4) { const st = `${w[n - 4]} + ${w[n - 3]} + ${w[n - 2]} = ${w[n - 1]}`; rule = [`${g.rule[0]} Last step: ${st}.`, `${g.rule[1]} Son adım: ${st}.`]; }
    else if (/sum of the two before/.test(g.rule[0]) && n >= 3) { const st = `${w[n - 3]} + ${w[n - 2]} = ${w[n - 1]}`; rule = [`${g.rule[0]} Last step: ${st}.`, `${g.rule[1]} Son adım: ${st}.`]; }
    return { terms: S(w.slice(0, -1)), answer: String(w[w.length - 1]), rule, kind: 'num', level };
  }
  return numSeq('easy');
}

export function genSeq(level: Level, opts: { letters?: boolean; fractions?: boolean } = {}): SeqQ {
  return fresh(`seq:${level}:${!!opts.letters}`, () => genSeqRaw(level, opts), (q) => q.terms.join(','));
}
function genSeqRaw(level: Level, opts: { letters?: boolean; fractions?: boolean }): SeqQ {
  const r = rand();
  if (opts.letters && r < 0.2) return letterSeq(level);
  if ((opts.fractions ?? level !== 'easy') && r > 0.9) return fracSeq(level);
  return numSeq(level);
}

/** Four choices: the answer plus plausible wrong continuations. */
export function seqChoices(q: SeqQ, count = 4): string[] {
  const out = new Set<string>([q.answer]);
  if (q.kind === 'letter') {
    const p = q.answer.charCodeAt(0) - 64;
    for (const d of shuffle([1, -1, 2, -2, 3, -3])) { if (out.size >= count) break; out.add(L(p + d)); }
  } else if (q.kind === 'frac') {
    const [n, d] = q.answer.split('/').map(Number);
    for (const c of shuffle([`${n + 1}/${d}`, `${n}/${d + 1}`, `${n - 1}/${d + 1}`, `${n + 2}/${d + 2}`, `${n}/${d - 1}`, `${n + 1}/${d + 1}`])) { if (out.size >= count) break; out.add(c); }
  } else {
    const a = Number(q.answer);
    const t = q.terms.map(Number);
    const last = t[t.length - 1], prevDiff = last - t[t.length - 2];
    const cands = [last + prevDiff, a + 1, a - 1, a + 2, a - 2, a + Math.max(2, Math.round(Math.abs(a) * 0.05)), last * 2, a + prevDiff].filter((x) => x !== a);
    for (const c of shuffle(cands)) { if (out.size >= count) break; out.add(String(c)); }
  }
  let k = 3;
  while (out.size < count) out.add(String(Number(q.answer) + k++ || `${q.answer}${k}`));
  return shuffle([...out]);
}

export const normSeqAnswer = (s: string) => s.trim().toUpperCase().replace(/\s+/g, '').replace(/−/g, '-');
export const reduceFrac = (s: string) => { const m = s.match(/^(-?\d+)\/(-?\d+)$/); if (!m) return s; const g = gcd(+m[1], +m[2]) || 1; return `${+m[1] / g}/${+m[2] / g}`; };
