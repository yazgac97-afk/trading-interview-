// "From one mistake to a new skill": the pure parts of a fix round.
// A round has three measurements that are never mixed: the first attempt (from the log), an exact retry of the
// same question, and three new questions of the same skill. Explanations are built only from the numbers of the
// question and the answer given; no cause (carelessness, stress) is assumed.
import { parseCanonical, parseExact, sameValue, show } from './rational';
import { loadAttempts, type Attempt } from './attempts';
import { randInt, pick } from './util';

export type Lang = 'en' | 'tr';
export interface Q2 { q: string; a: string }
export interface FixRound {
  id: string; g: string; k: string; q: string; a: string;
  first: { u: string; ts: number };                // the attempt the round starts from (already in the log)
  retry?: { u: string; ok: boolean; ms: number };
  sims: Q2[]; simAns: ({ u: string; ok: boolean; ms: number } | null)[];
  startedAt: number; finishedAt?: number; applied?: boolean;
}

const OPS: Record<string, [string, string]> = { '+': ['addition', 'toplama'], '-': ['subtraction', 'çıkarma'], '−': ['subtraction', 'çıkarma'], '×': ['multiplication', 'çarpma'], '÷': ['division', 'bölme'], '%': ['percentages', 'yüzde'] };
const FAM: Record<string, [string, string]> = { int: ['Integer', 'Tam sayı'], dec: ['Decimal', 'Ondalık'], frac: ['Fraction', 'Kesir'], pct: ['Percent', 'Yüzde'] };
/** "int:÷" → "Tam sayı bölme" / "Integer division". */
export function skillName(k: string, lang: Lang): string {
  const [f, op] = k.split(':'); const i = lang === 'tr' ? 1 : 0;
  if (f === 'pct') return FAM.pct[i];
  return `${FAM[f]?.[i] ?? f}${op && OPS[op] ? ` ${OPS[op][i]}` : ''}`;
}

/** Split "126 ÷ 21" into its operands; only plain two-operand questions are explained step by step. */
export function parseBinary(q: string): { a: number; op: string; b: number } | null {
  const m = q.replace(/−/g, '-').match(/^\s*(-?\d+(?:\.\d+)?)\s*([+\-×÷*/])\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!m) return null; const op = m[2] === '*' ? '×' : m[2] === '/' ? '÷' : m[2];
  return { a: +m[1], op, b: +m[3] };
}
const smallestCommonPrime = (a: number, b: number) => { for (const p of [2, 3, 5, 7, 11, 13]) if (a % p === 0 && b % p === 0) return p; return 0; };
/** Turkish dative suffix for a number, by the last word it is read with: 126 → ’ya (altı), 3 → ’e (üç), 21 → ’e (bir). */
export function dat(n: number): string {
  const x = Math.abs(Math.trunc(n));
  const U: Record<number, string> = { 1: '’e', 2: '’ye', 3: '’e', 4: '’e', 5: '’e', 6: '’ya', 7: '’ye', 8: '’e', 9: '’a' };
  const T: Record<number, string> = { 1: '’a', 2: '’ye', 3: '’a', 4: '’a', 5: '’ye', 6: '’a', 7: '’e', 8: '’e', 9: '’a' };
  if (x === 0) return '’a';
  if (x % 10) return U[x % 10];
  if (x % 100) return T[(x % 100) / 10];
  if (x % 1000) return '’e';            // yüz
  if (x % 1_000_000) return '’e';       // bin
  return '’a';                          // milyon
}
const fmtN = (x: number, lang: Lang) => (lang === 'tr' ? String(x).replace('.', ',') : String(x));

/** What the given answer actually computes, and how far it is from the target. Only facts from the numbers. */
export function evidence(q: string, a: string, u: string, lang: Lang): string[] {
  const tr = lang === 'tr'; const out: string[] = [];
  const pu = parseExact(u); const ca = parseCanonical(a);
  if (pu.kind !== 'ok' || !ca) return out;
  const uv = Number(pu.value.n) / Number(pu.value.d); const av = Number(ca.n) / Number(ca.d);
  out.push(tr ? `Cevabın ${u} · Doğru cevap ${a}` : `Your answer ${u} · Correct answer ${a}`);
  const bin = parseBinary(q);
  if (bin && bin.op === '÷' && Number.isInteger(uv) && Number.isInteger(bin.b)) {
    const back = uv * bin.b; const gap = bin.a - back;
    if (gap > 0 && gap % bin.b === 0) {
      const n = gap / bin.b;
      out.push(tr ? `${u} × ${bin.b} = ${back}. ${bin.a}${dat(bin.a)} ulaşmak için ${n === 1 ? `bir ${bin.b}` : `${n} tane ${bin.b}`} daha gerekiyor.` : `${u} × ${bin.b} = ${back}. Reaching ${bin.a} needs ${n === 1 ? `one more ${bin.b}` : `${n} more ${bin.b}s`}.`);
    } else if (gap < 0) {
      out.push(tr ? `${u} × ${bin.b} = ${back}. Hedef ${bin.a}; ${-gap} fazla.` : `${u} × ${bin.b} = ${back}. The target is ${bin.a}; that is ${-gap} too much.`);
    } else out.push(tr ? `${u} × ${bin.b} = ${back}, hedef ${bin.a}.` : `${u} × ${bin.b} = ${back}, the target is ${bin.a}.`);
    return out;
  }
  if (bin && bin.op === '×') {
    out.push(tr ? `${fmtN(bin.a, lang)} × ${fmtN(bin.b, lang)} = ${a}; cevabın ${fmtN(Math.abs(Math.round((uv - av) * 1e6) / 1e6), lang)} ${uv > av ? 'fazla' : 'eksik'}.` : `${bin.a} × ${bin.b} = ${a}; your answer is ${Math.abs(Math.round((uv - av) * 1e6) / 1e6)} too ${uv > av ? 'high' : 'low'}.`);
    return out;
  }
  const diff = Math.round((uv - av) * 1e9) / 1e9;
  if (diff !== 0) {
    if (Math.abs(diff) >= 10 && Math.log10(Math.abs(diff)) % 1 === 0) out.push(tr ? `Fark tam ${Math.abs(diff)}: bir basamakta elde veya ödünç alma.` : `The difference is exactly ${Math.abs(diff)}: a carry or borrow in one column.`);
    else if (uv === -av) out.push(tr ? 'Değer doğru, işaret ters.' : 'Right size, wrong sign.');
    else out.push(tr ? `Fark ${fmtN(Math.abs(diff), lang)} (${uv > av ? 'fazla' : 'eksik'}).` : `Off by ${Math.abs(diff)} (too ${uv > av ? 'high' : 'low'}).`);
  }
  return out;
}

/** A short method derived from the question itself (division: cancel a common factor first). */
export function fastPath(q: string, a: string, lang: Lang): string | null {
  const bin = parseBinary(q); const tr = lang === 'tr';
  if (bin && bin.op === '÷' && Number.isInteger(bin.a) && Number.isInteger(bin.b)) {
    const p = smallestCommonPrime(bin.a, bin.b);
    if (p) return tr ? `İki sayıyı da ${p}${dat(p)} böl. ${bin.a / p} ÷ ${bin.b / p} = ${a}.` : `Divide both by ${p}. ${bin.a / p} ÷ ${bin.b / p} = ${a}.`;
  }
  if (bin && bin.op === '×' && Number.isInteger(bin.a) && Number.isInteger(bin.b) && bin.b >= 11) {
    const t = Math.floor(bin.b / 10) * 10, r = bin.b - t;
    return tr ? `${bin.a} × ${bin.b} = ${bin.a} × ${t} + ${bin.a} × ${r} = ${bin.a * t} + ${bin.a * r} = ${a}.` : `${bin.a} × ${bin.b} = ${bin.a} × ${t} + ${bin.a} × ${r} = ${bin.a * t} + ${bin.a * r} = ${a}.`;
  }
  return null;
}

/** Three new questions of the same skill and difficulty (same digit counts, different numbers).
 *  A test profile can fix them with localStorage spreaddesk.v1.fixture.similar = [{q,a},…]. */
export function similar(q: string, n = 3): Q2[] {
  try { const fx = JSON.parse(localStorage.getItem('spreaddesk.v1.fixture.similar') || 'null'); if (Array.isArray(fx) && fx.length >= n) return fx.slice(0, n); } catch { /* none */ }
  const bin = parseBinary(q); const out: Q2[] = []; const seen = new Set([q.replace(/\s+/g, ' ').trim()]);
  const digits = (x: number) => String(Math.abs(Math.trunc(x))).length;
  const inDigits = (d: number) => randInt(d === 1 ? 2 : 10 ** (d - 1), 10 ** d - 1);
  for (let guard = 0; out.length < n && guard < 200; guard++) {
    let item: Q2 | null = null;
    if (bin && bin.op === '÷' && Number.isInteger(bin.a) && Number.isInteger(bin.b)) {
      const quo = bin.a / bin.b; const b = inDigits(digits(bin.b)); const k = Number.isInteger(quo) ? randInt(Math.max(2, Math.min(quo, 9) - 3), Math.max(4, Math.min(quo, 9) + 3)) : randInt(2, 9);
      item = { q: `${b * k} ÷ ${b}`, a: String(k) };
    } else if (bin && bin.op === '×') { const a = inDigits(digits(bin.a)), b = inDigits(digits(bin.b)); item = { q: `${a} × ${b}`, a: String(a * b) }; }
    else if (bin && (bin.op === '+' || bin.op === '-')) { const a = inDigits(digits(bin.a)), b = inDigits(digits(bin.b)); item = bin.op === '+' ? { q: `${a} + ${b}`, a: String(a + b) } : { q: `${a} − ${b}`, a: String(a - b) }; }
    else { const a = randInt(12, 99), b = pick([3, 4, 6, 7, 8, 9]); item = { q: `${a * b} ÷ ${b}`, a: String(a) }; }
    const key = item.q.replace(/\s+/g, ' ').trim();
    if (!seen.has(key)) { seen.add(key); out.push(item); }
  }
  return out;
}

export const correct = (u: string, a: string) => sameValue(u, a);
export const valueText = (u: string, lang: Lang) => { const p = parseExact(u); return p.kind === 'ok' ? show(p.value, lang) : u; };

/** The newest open maths mistake: a question whose last attempt is wrong. */
export function latestOpenMathMistake(rows: Attempt[] = loadAttempts()): Attempt | null {
  const last = new Map<string, Attempt>();
  for (const r of rows) if (/^(int|dec|frac|pct):/.test(r.k)) last.set(`${r.g}|${r.q}`, r);
  const open = [...last.values()].filter((r) => !r.ok && r.u.trim());
  open.sort((a, b) => b.ts - a.ts);
  return open[0] ?? null;
}

const KEY = 'spreaddesk.v1.fixround';
export function loadRound(): FixRound | null { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
export function saveRound(r: FixRound | null) { try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY); } catch { /* full */ } }
