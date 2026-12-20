// Exact answers. Typed answers and canonical answers are compared as fractions of big integers, never as floats,
// so 6/15 equals 2/5, 5 1/2 equals 11/2 and 0,1 equals 1/10 exactly. Nothing here evaluates code.
//
// A typed answer has one of these states:
//   empty       nothing typed
//   incomplete  a draft that is still being written ("1/", "5 1/", "-", "0,"): it is kept and never scored
//   invalid     not a number in a format this field accepts
//   zero        a fraction with denominator 0 ("1/0"): rejected, never turned into 0
//   ambiguous   "1.200" or "1,200": could be 1.2 or 1200; the field shows both readings and waits
//   ok          an exact value, with the form it was written in

export interface Q { n: bigint; d: bigint } // d > 0, reduced
export type Form = 'int' | 'dec' | 'frac' | 'mixed';
export type Parsed =
  | { kind: 'empty' }
  | { kind: 'incomplete' }
  | { kind: 'invalid' }
  | { kind: 'zero' }
  | { kind: 'ambiguous'; options: Q[] }
  | { kind: 'ok'; value: Q; form: Form };

const abs = (x: bigint) => (x < 0n ? -x : x);
function gcd(a: bigint, b: bigint): bigint { a = abs(a); b = abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1n; }
export function q(n: bigint, d: bigint = 1n): Q {
  if (d === 0n) throw new Error('zero denominator');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d); return { n: n / g, d: d / g };
}
export const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
export const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
export const div = (a: Q, b: Q) => { if (b.n === 0n) throw new Error('division by zero'); return q(a.n * b.d, a.d * b.n); };
export const toNumber = (a: Q) => Number(a.n) / Number(a.d);

/** "12.375" → 12375/1000 (exact). */
function decimal(intPart: string, frac: string, neg: boolean): Q {
  const n = BigInt((intPart || '0') + frac); const d = 10n ** BigInt(frac.length);
  return q(neg ? -n : n, d);
}
const clean = (s: string) => s.replace(/[−–]/g, '-').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

/** A plain number: integer, decimal with "." or ",", or thousands groups. `ambiguous` when one separator with exactly three digits after it. */
function plainNumber(s: string): Parsed {
  let neg = false; let t = s;
  if (t.startsWith('-')) { neg = true; t = t.slice(1).trim(); } else if (t.startsWith('+')) t = t.slice(1).trim();
  if (!t) return { kind: 'incomplete' };
  if (/^\d+$/.test(t)) return { kind: 'ok', value: q(neg ? -BigInt(t) : BigInt(t)), form: 'int' };
  if (/^\d+[.,]$/.test(t) || /^[.,]$/.test(t)) return { kind: 'incomplete' };
  if (/^[.,]\d+$/.test(t)) return { kind: 'ok', value: decimal('0', t.slice(1), neg), form: 'dec' };
  // 1.200.000 or 1,200,000 (two or more groups): thousands
  if (/^\d{1,3}(\.\d{3}){2,}$/.test(t) || /^\d{1,3}(,\d{3}){2,}$/.test(t)) return { kind: 'ok', value: q(BigInt(t.replace(/[.,]/g, '')) * (neg ? -1n : 1n)), form: 'int' };
  // 1,200.50 (EN) or 1.200,50 (TR): grouping plus decimals
  let m = t.match(/^(\d{1,3}(?:,\d{3})+)\.(\d+)$/); if (m) return { kind: 'ok', value: decimal(m[1].replace(/,/g, ''), m[2], neg), form: 'dec' };
  m = t.match(/^(\d{1,3}(?:\.\d{3})+),(\d+)$/); if (m) return { kind: 'ok', value: decimal(m[1].replace(/\./g, ''), m[2], neg), form: 'dec' };
  m = t.match(/^(\d+)[.,](\d+)$/);
  if (m) {
    const asDec = decimal(m[1], m[2], neg);
    if (m[2].length === 3 && m[1].length <= 3 && m[1] !== '0') {
      const asInt = q(BigInt(m[1] + m[2]) * (neg ? -1n : 1n));
      return { kind: 'ambiguous', options: [asDec, asInt] };
    }
    return { kind: 'ok', value: asDec, form: 'dec' };
  }
  return { kind: 'invalid' };
}

/** Parse a typed answer exactly. Accepts integers, decimals (. or ,), a/b, -a/b, mixed "5 1/2" and "-2 1/3". */
export function parseExact(raw: string): Parsed {
  const s = clean(raw);
  if (!s) return { kind: 'empty' };
  if (/^[-+]$/.test(s)) return { kind: 'incomplete' };
  // mixed number: w n/d
  let m = s.match(/^([-+]?)\s*(\d+) (\d*)\s*(\/?)\s*(\d*)$/);
  if (m && (m[3] || m[4] || m[5])) {
    if (!m[3] || !m[4] || !m[5]) return { kind: 'incomplete' };
    const d = BigInt(m[5]); if (d === 0n) return { kind: 'zero' };
    const w = BigInt(m[2]); const n = BigInt(m[3]);
    const v = q(w * d + n, d); return { kind: 'ok', value: m[1] === '-' ? q(-v.n, v.d) : v, form: 'mixed' };
  }
  if (/^[-+]?\s*\d+\s$/.test(raw.replace(/[−–]/g, '-'))) return { kind: 'incomplete' }; // "5 " before the fraction part
  // fraction a/b where a and b may be decimals; a leading minus on either side
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length !== 2) return { kind: 'invalid' };
    const [a, b] = parts.map((x) => x.trim());
    if (!b) return a ? { kind: 'incomplete' } : { kind: 'invalid' };
    if (!a) return { kind: 'invalid' };
    const pa = plainNumber(a), pb = plainNumber(b);
    if (pa.kind === 'incomplete' || pb.kind === 'incomplete') return { kind: 'incomplete' };
    if (pa.kind !== 'ok' || pb.kind !== 'ok') return pa.kind === 'ambiguous' || pb.kind === 'ambiguous' ? { kind: 'invalid' } : { kind: 'invalid' };
    if (pb.value.n === 0n) return { kind: 'zero' };
    return { kind: 'ok', value: div(pa.value, pb.value), form: 'frac' };
  }
  return plainNumber(s);
}

/** Canonical answers written by the generators ("11/32", "5 1/2", "-96.06", "35,350", "19,000,000"). Always English style. */
export function parseCanonical(s: string): Q | null {
  const t = clean(s).replace(/(\d),(\d{3})(?=\D|$)/g, '$1$2').replace(/(\d),(\d{3})(?=\D|$)/g, '$1$2');
  const p = parseExact(t);
  if (p.kind === 'ok') return p.value;
  if (p.kind === 'ambiguous') return p.options[0];
  return null;
}

/** True when the typed answer has the same exact value as the canonical answer. Drafts and invalid input are never correct. */
export function sameValue(typed: string, canonical: string): boolean {
  const p = parseExact(typed); const c = parseCanonical(canonical);
  return !!c && p.kind === 'ok' && eq(p.value, c);
}

/** Readable form of an exact value: integer, finite decimal or a/b. */
export function show(v: Q, lang: 'en' | 'tr' = 'en'): string {
  if (v.d === 1n) return v.n.toString();
  let d = v.d; let k = 0; while (d % 2n === 0n) { d /= 2n; k++; } let j = 0; while (d % 5n === 0n) { d /= 5n; j++; }
  if (d === 1n && Math.max(k, j) <= 6) {
    const places = Math.max(k, j); const scaled = (abs(v.n) * 10n ** BigInt(places)) / v.d;
    const str = scaled.toString().padStart(places + 1, '0');
    const out = `${v.n < 0n ? '-' : ''}${str.slice(0, -places)}${lang === 'tr' ? ',' : '.'}${str.slice(-places)}`;
    return out;
  }
  return `${v.n}/${v.d}`;
}

/** Short status line for the answer box (shown under the input while typing). */
export function draftNote(p: Parsed, lang: 'en' | 'tr'): string {
  const tr = lang === 'tr';
  switch (p.kind) {
    case 'incomplete': return tr ? 'Taslak: tamamlayıp gönderin' : 'Draft: finish it, then send';
    case 'invalid': return tr ? 'Geçersiz biçim' : 'Not a number this field accepts';
    case 'zero': return tr ? 'Payda sıfır olamaz' : 'The denominator cannot be 0';
    case 'ambiguous': return tr ? `Belirsiz: ${show(p.options[0], lang)} mi, ${show(p.options[1], lang)} mi? Ondalık için tek ayraç ve 1–2 basamak, binlik için ayraçsız yazın.` : `Ambiguous: ${show(p.options[0], lang)} or ${show(p.options[1], lang)}? Write it without the separator, or with the decimals you mean.`;
    default: return '';
  }
}
