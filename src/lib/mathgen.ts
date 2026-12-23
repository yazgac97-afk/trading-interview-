// Mental-arithmetic question generator (integers, decimals, fractions, percentages, missing operands).
import { gcd, pick, randInt, rand, shuffle, round } from './util';
import { fresh } from './fresh';
import { parseCanonical, parseExact, eq } from './rational';

export type Op = '+' | '-' | '×' | '÷';
export type QKind = 'int' | 'dec' | 'frac' | 'pct';
export interface MathQ {
  text: string;       // what is shown, e.g. "36 × 7", "1.6 ÷ ? = 0.4"
  answer: number;     // numeric answer
  display: string;    // canonical answer text ("252", "3/4", "5 1/2")
  kind: QKind;
  op: Op | '%';
  frac?: boolean;     // answer is a fraction (accept a/b, mixed or equal decimal)
}

const fracText = (n: number, d: number) => {
  const g = gcd(n, d); n /= g; d /= g;
  if (d < 0) { n = -n; d = -d; }
  return d === 1 ? String(n) : `${n}/${d}`;
};
const mixedText = (n: number, d: number) => {
  const g = gcd(n, d); n /= g; d /= g;
  if (d === 1) return String(n);
  if (Math.abs(n) < d) return `${n}/${d}`;
  const w = Math.trunc(n / d); const r = Math.abs(n % d);
  return `${w} ${r}/${d}`;
};
const decText = (x: number) => String(round(x, 6));

export interface GenOpts {
  ops: Op[];
  addRange: [number, number];
  mulRange: [number, number];   // first factor range; second factor 2..12 (or same range when big)
  decShare: number;             // 0..1 share of questions with decimals
  decPlaces: 1 | 2;
  fractions: boolean;
  missing: boolean;             // allow "a ○ ? = c"
  percent: boolean;
  extras?: boolean;             // squares, ×11/×25 tricks, two-step expressions, "x is ?% of y"
  negatives?: boolean;          // allow negative results in subtraction (enhancement, Custom mode)
}

export const PRESET: Record<'int' | 'dec' | 'frac' | 'full' | 'firm' | 'firmhk', GenOpts> = {
  int: { ops: ['+', '-', '×', '÷'], addRange: [10, 999], mulRange: [2, 99], decShare: 0, decPlaces: 1, fractions: false, missing: true, percent: true, extras: true },
  dec: { ops: ['+', '-', '×', '÷'], addRange: [1, 99], mulRange: [2, 50], decShare: 1, decPlaces: 2, fractions: false, missing: true, percent: false },
  frac: { ops: ['+', '-', '×', '÷'], addRange: [1, 12], mulRange: [1, 12], decShare: 0, decPlaces: 1, fractions: true, missing: true, percent: false },
  full: { ops: ['+', '-', '×', '÷'], addRange: [10, 999], mulRange: [2, 99], decShare: 0.35, decPlaces: 2, fractions: true, missing: true, percent: true, extras: true },
  firm: { ops: ['+', '-', '×', '÷'], addRange: [10, 999], mulRange: [2, 99], decShare: 0.3, decPlaces: 2, fractions: true, missing: true, percent: true, extras: true },
  // Flow Traders Hong Kong / New York: integers, decimals and fractions with missing terms; no percentages or extra tricks
  firmhk: { ops: ['+', '-', '×', '÷'], addRange: [10, 999], mulRange: [2, 49], decShare: 0.36, decPlaces: 2, fractions: true, missing: true, percent: false, extras: false },
};

function intQ(o: GenOpts): MathQ {
  const op = pick(o.ops);
  const [lo, hi] = o.addRange; const [mlo, mhi] = o.mulRange;
  let a: number, b: number, c: number;
  switch (op) {
    case '+': a = randInt(lo, hi); b = randInt(lo, hi); c = a + b; break;
    case '-': a = randInt(lo, hi); b = randInt(lo, hi); if (b > a && !o.negatives) [a, b] = [b, a]; c = a - b; break;
    case '×': a = randInt(mlo, mhi); b = mhi > 20 ? randInt(2, rand() < 0.6 ? 9 : 19) : randInt(mlo, mhi); c = a * b; break;
    default: b = randInt(Math.max(2, mlo), Math.min(mhi, 25)); c = randInt(2, mhi > 20 ? 40 : mhi); a = b * c; // a ÷ b = c
  }
  if (o.missing && rand() < 0.25) {
    // a op ? = c  (or ? op b = c)
    if (op === '+') return { text: `${a} + ? = ${c}`, answer: b, display: String(b), kind: 'int', op };
    if (op === '-') return { text: `${a} − ? = ${c}`, answer: b, display: String(b), kind: 'int', op };
    if (op === '×') return { text: `${a} × ? = ${c}`, answer: b, display: String(b), kind: 'int', op };
    return { text: `${a} ÷ ? = ${c}`, answer: b, display: String(b), kind: 'int', op };
  }
  return { text: `${a} ${op === '-' ? '−' : op} ${b}`, answer: c, display: String(c), kind: 'int', op };
}

function decQ(o: GenOpts): MathQ {
  const op = pick(o.ops);
  const p = o.decPlaces;
  const f = 10 ** p;
  let a: number, b: number, c: number;
  const [lo, hi] = o.addRange;
  switch (op) {
    case '+': a = randInt(lo * f, hi * f) / f; b = randInt(lo * f / 10, hi * f) / f; c = a + b; break;
    case '-': a = randInt(lo * f, hi * f) / f; b = randInt(lo * f / 10, hi * f) / f; if (b > a && !o.negatives) [a, b] = [b, a]; c = a - b; break;
    case '×': {
      // one decimal factor × small integer, or two one-place decimals
      if (rand() < 0.5) { a = randInt(11, 99) / 10 ** randInt(1, p); b = randInt(2, 12); }
      else { a = randInt(2, 19) / 10; b = randInt(2, 19) / (rand() < 0.5 ? 10 : 1); }
      c = a * b; break;
    }
    default: { // exact decimal division: a ÷ b = c with c and b "nice"
      b = pick([0.2, 0.25, 0.4, 0.5, 0.8, 1.5, 2, 4, 5, 8, 0.05, 0.1]);
      c = randInt(2, 60) / (rand() < 0.5 ? 10 : 1);
      a = round(b * c, 6);
    }
  }
  a = round(a, 6); b = round(b, 6); c = round(c, 6);
  if (o.missing && rand() < 0.25) {
    const sym = op === '-' ? '−' : op;
    return { text: `${decText(a)} ${sym} ? = ${decText(c)}`, answer: b, display: decText(b), kind: 'dec', op };
  }
  return { text: `${decText(a)} ${op === '-' ? '−' : op} ${decText(b)}`, answer: c, display: decText(c), kind: 'dec', op };
}

function fracQ(o: GenOpts): MathQ {
  const op = pick(o.ops);
  const den = () => pick([2, 3, 4, 5, 6, 8, 9, 10, 12]);
  let b1 = den(), b2 = den();
  let a1 = randInt(1, b1 * 2 - 1), a2 = randInt(1, b2 * 2 - 1);
  if (rand() < 0.6) { a1 = randInt(1, b1 - 1); a2 = randInt(1, b2 - 1); }
  let n: number, d: number;
  switch (op) {
    case '+': n = a1 * b2 + a2 * b1; d = b1 * b2; break;
    case '-': if (a1 / b1 < a2 / b2) { [a1, a2] = [a2, a1]; [b1, b2] = [b2, b1]; } n = a1 * b2 - a2 * b1; d = b1 * b2; break;
    case '×': n = a1 * a2; d = b1 * b2; break;
    default: n = a1 * b2; d = b1 * a2;
  }
  const g = gcd(n, d) || 1; n /= g; d /= g;
  const sym = op === '-' ? '−' : op;
  const A = fracText(a1, b1), Bt = fracText(a2, b2);
  if (o.missing && rand() < 0.3) {
    return { text: `${A} ${sym} ? = ${mixedText(n, d)}`, answer: a2 / b2, display: fracText(a2, b2), kind: 'frac', op, frac: true };
  }
  return { text: `${A} ${sym} ${Bt}`, answer: n / d, display: mixedText(n, d), kind: 'frac', op, frac: true };
}

function pctQ(): MathQ {
  const p = rand() < 0.5 ? pick([5, 10, 12, 15, 20, 25, 30, 40, 45, 60, 75, 2, 4, 8, 9, 11, 35, 125, 150]) : pick([1, 3, 6, 7, 13, 14, 16, 18, 22, 24, 28, 32, 36, 55, 65, 70, 80, 85, 90, 95, 110, 120, 175, 200, 250]);
  const y = rand() < 0.5 ? pick([20, 40, 48, 60, 64, 80, 120, 160, 240, 360, 400, 640, 800, 1200]) : randInt(2, 90) * pick([10, 20, 25, 50]);
  const c = round((p * y) / 100, 6);
  return { text: `${p}% × ${y}`, answer: c, display: decText(c), kind: 'pct', op: '%' };
}

/** Interview-style variations on integer arithmetic. Every answer is a whole number. */
function extraQ(o: GenOpts): MathQ | null {
  const I = (text: string, answer: number, op: Op | '%'): MathQ => ({ text, answer, display: String(answer), kind: op === '%' ? 'pct' : 'int', op });
  if (!o.ops.includes('×')) return null;
  // only forms that use the operators the person chose
  const ok = [0, 1, 2, 6, 7, 8, ...(o.ops.includes('÷') ? [9] : []), ...(o.ops.includes('+') ? [3] : []), ...(o.ops.includes('-') ? [4] : []), ...(o.percent ? [5] : [])];
  switch (pick(ok)) {
    case 0: { const n = randInt(11, 99); return I(`${n}²`, n * n, '×'); }
    case 1: { const a = randInt(12, 99); return I(`${a} × 11`, a * 11, '×'); }
    case 2: { const a = randInt(4, 160); return I(`${a} × 25`, a * 25, '×'); }
    case 3: { const a = randInt(10, 99), b = randInt(2, 12), c = randInt(2, 40); return I(`${a} + ${b} × ${c}`, a + b * c, '×'); }
    case 4: { const a = randInt(30, 99), b = randInt(2, 29), c = randInt(2, 12); return I(`(${a} − ${b}) × ${c}`, (a - b) * c, '×'); }
    case 5: { const pc = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 120, 150]); const x = randInt(2, 40) * 20; const y = (pc * x) / 100; return I(`${y} = ?% × ${x}`, pc, '%'); }
    case 6: { const a = randInt(2, 9) * 100 + randInt(1, 99), b = randInt(2, 9); return I(`${a} × ${b}`, a * b, '×'); }
    case 8: { const n = randInt(11, 40); return I(`√${n * n}`, n, '×'); }
    case 9: { // fraction to decimal with a terminating expansion
      const d = pick([4, 5, 8, 16, 20, 25, 40]); let n = randInt(1, d - 1); while (gcd(n, d) !== 1) n = randInt(1, d - 1);
      const v = round(n / d, 6); return { text: `${n}/${d} = ? (decimal)`, answer: v, display: decText(v), kind: 'dec', op: '÷' };
    }
    default: { const b = randInt(11, 29), c = randInt(11, 29); return I(`${b} × ${c}`, b * c, '×'); }
  }
}

export function genQRaw(o: GenOpts): MathQ {
  const r = rand();
  if (o.fractions && r < 0.22) return fracQ(o);
  if (o.percent && r < 0.32) return pctQ();
  if (o.extras && r < 0.47) { const x = extraQ(o); if (x) return x; }
  if (rand() < o.decShare) return decQ(o);
  return intQ(o);
}
const poolOf = (o: GenOpts) => `math:${o.ops.join('')}:${o.addRange}:${o.mulRange}:${o.decShare}:${o.fractions}:${o.percent}:${o.extras ?? false}${o.negatives ? ':neg' : ''}`;

/** A question that has not been asked recently (the last ~1,500 are remembered across sessions). */
export function genQ(o: GenOpts): MathQ {
  return fresh(poolOf(o), () => genQRaw(o), (q) => q.text);
}

/** Generator for the topic presets. */
export function genPreset(p: keyof typeof PRESET): MathQ {
  const raw = (): MathQ => {
    if (p === 'frac') return fracQ(PRESET.frac);
    if (p === 'dec') return decQ(PRESET.dec);
    if (p === 'int') { const r = rand(); return r < 0.12 ? pctQ() : r < 0.32 ? extraQ(PRESET.int)! : intQ(PRESET.int); }
    return genQRaw(PRESET[p]);
  };
  return fresh(`math:${p}`, raw, (q) => q.text);
}

/** Four answer choices with typical distractors (power-of-ten slips, near misses). */
export function choices(q: MathQ): string[] {
  const out = new Set<string>([q.display]);
  const a = q.answer;
  const cands: string[] = [];
  if (q.frac) {
    const m = q.display.match(/^(-?\d+)(?: (\d+))?\/(\d+)$/);
    const fr = (x: number) => { // nearby fractions
      const den = m ? +m[3] : 6; const num = Math.round(x * den);
      return [fracText(num + 1, den), fracText(Math.max(1, num - 1), den), fracText(num, den + 1), fracText(num * 2, den), fracText(den, Math.max(1, num))];
    };
    cands.push(...fr(a).map((s) => { const [n, d] = s.split('/').map(Number); return d ? mixedText(n, d) : s; }));
  } else {
    const dp = (q.display.split('.')[1] || '').length;
    const r = (x: number) => decText(round(x, Math.max(dp, 0) + (Math.abs(x) < 1 ? 2 : 0)));
    cands.push(r(a * 10), r(a / 10), r(a + (dp ? 10 ** -dp : 1)), r(a - (dp ? 10 ** -dp : 1)), r(a + (dp ? 10 ** -dp * 10 : 10)), r(a - (dp ? 10 ** -dp * 10 : 10)), r(a * 1.1), r(a + 2));
  }
  // options must be different VALUES, not just different strings: 6/15 next to 2/5 would be two right answers
  const val = (x: string) => { const v = parseCanonical(x); return v ? `${v.n}/${v.d}` : x; };
  const seen = new Set([...out].map(val));
  const put = (c: string) => { const k = val(c); if (seen.has(k)) return; seen.add(k); out.add(c); };
  for (const c of shuffle(cands)) { if (out.size >= 4) break; if (c !== 'NaN' && !c.includes('Infinity')) put(c); }
  let k = 1;
  while (out.size < 4) { put(decText(round(a + k * 3, 6))); k++; }
  return shuffle([...out]);
}

/** Exact check of a typed or chosen answer against the canonical answer: a/b, unreduced fractions, mixed "5 1/2",
 *  decimals with "." or ",". Drafts ("1/"), zero denominators and ambiguous "1.200" are never correct. */
export function isCorrectText(q: MathQ, given: string): boolean {
  const c = parseCanonical(q.display); const p = parseExact(given);
  if (c && p.kind === 'ok') return eq(c, p.value);
  if (c) return false;
  return isCorrect(q, p.kind === 'ok' ? Number(p.value.n) / Number(p.value.d) : null);
}

/** Does a typed answer match? Accepts a/b, mixed "5 1/2" and equal decimals. */
export function isCorrect(q: MathQ, typed: number | null): boolean {
  if (typed === null) return false;
  return Math.abs(typed - q.answer) < 1e-6 * Math.max(1, Math.abs(q.answer));
}
