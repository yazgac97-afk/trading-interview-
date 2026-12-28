// Finds calculations written as plain text ("P&L = (105−100) + 2·(110−100) = 30") and turns them into LaTeX,
// so formulas and worked numbers render as typeset maths everywhere MathText is used.
// Only spans with a real operator and a digit are converted; ranges (1–9), dates, times and lists stay text.

export type Seg = { tex: boolean; v: string; num?: boolean };

const OPS = '+−×·÷/=^≈≤≥<>';
const isDigit = (c: string) => c >= '0' && c <= '9';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SPAN_CH = new Set([...'0123456789.,()[] ', ...OPS, '%', '-', '√', '!', '?', '→', ...SUP]);

/** LaTeX for one detected span. */
export function spanToTex(s: string, label?: string): string {
  let t = s.trim()
    .replace(/(\d),(\d{3})(?!\d)/g, '$1{,}$2')
    .replace(/(\d),(\d)/g, '$1{,}$2')
    .replace(/%/g, '\\%')
    .replace(/−|(?<=\s|\(|^|=)-(?=\s*[\d(])|\s-\s/g, (m) => (m.trim() === '-' && m.length === 3 ? ' - ' : '-'))
    .replace(/→/g, '\\to ')
    .replace(/×/g, '\\times ').replace(/·/g, '\\cdot ').replace(/÷/g, '\\div ')
    .replace(/≈/g, '\\approx ').replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^{${[...m].map((c) => SUP.indexOf(c)).join('')}}`)
    .replace(/√\s*(\d[\d.{},]*|\([^)]*\))/g, (_m, a: string) => `\\sqrt{${a.replace(/^\(|\)$/g, '')}}`)
    .replace(/\^\s*(\(?[−-]?\d[\d.]*\)?)/g, (_m, e: string) => `^{${e.replace(/^\(|\)$/g, '')}}`);
  t = fracs(t).replace(/\s+/g, ' ');
  if (label) t = `\\text{${label.replace(/([&%$#_{}])/g, '\\$1')}} ${t.startsWith('=') ? '' : '= '}${t}`;
  return t;
}

/** a/b → \frac{a}{b} for numbers, bracketed groups and an existing \frac (so 1/2/3 nests left to right). */
const OPERAND = String.raw`(\\frac\{[^{}]*\}\{[^{}]*\}|\d+(?:\{,\}\d{3})*(?:\.\d+)?|\([^()]*\)|\\sqrt\{[^{}]*\})`;
export function fracs(t: string): string {
  // "3 / 10" with spaces and nothing else is a counter ("3 of 10"), not a fraction: keep the slash
  if (/^\s*[^/]*\s\/\s[^/]*$/.test(t) && !/\\times|\\div|\\cdot|[+=^<>]|\s-\s|\\approx|\(/.test(t)) return t.replace(/\s*\/\s*/, '\\,/\\,');
  const re = new RegExp(`${OPERAND}\\s*\\/\\s*${OPERAND}`);
  for (let i = 0; i < 8; i++) {
    const m = re.exec(t); if (!m) break;
    const un = (x: string) => (/^\(.*\)$/.test(x) ? x.slice(1, -1) : x);
    t = t.slice(0, m.index) + `\\frac{${un(m[1])}}{${un(m[2])}}` + t.slice(m.index + m[0].length);
  }
  return t;
}

/** LaTeX for a short value: a number, a fraction, a percentage, a signed amount, a small expression.
 *  Returns null when the text is prose (two or more letters in a row that are not a maths function). */
export function valueTex(v: string | number): string | null {
  let s = String(v).trim();
  if (!s) return null;
  const words = s.replace(/\b(ln|log|exp|sin|cos|tan|sqrt|max|min|E|Var|P|N)\b/g, '').match(/[A-Za-zÀ-ž]{2,}/);
  if (words) return null;
  if (!/[0-9xyzn?]/.test(s)) return null;
  if (/^\d+(?: \/ \d+)+$/.test(s)) return null; // counter, not a fraction
  s = s.replace(/(\d):(\d)/g, '$1{:}$2'); // clock times 2:58
  s = s.replace(/#/g, '\\#'); // 3.3.12: a market or item number ("#1") — '#' is a TeX parameter sign
  s = s.replace(/\$/g, '\\$').replace(/€/g, '\\text{€}').replace(/£/g, '\\pounds ')
    .replace(/±/g, '\\pm ').replace(/∞/g, '\\infty ').replace(/π/g, '\\pi ').replace(/σ/g, '\\sigma ').replace(/μ/g, '\\mu ').replace(/Δ/g, '\\Delta ');
  return spanToTex(s);
}
const balanced = (s: string) => { let d = 0; for (const c of s) { if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') { d--; if (d < 0) return false; } } return d === 0; };

function trimSpan(s: string): string {
  // drop sentence punctuation and unmatched brackets at the edges
  let t = s;
  for (let i = 0; i < 6; i++) {
    const before = t;
    t = t.replace(/^[\s.,]+|[\s.,→]+$/g, '');
    if (!balanced(t)) {
      if (/^[([]/.test(t) && !/[)\]]$/.test(t)) t = t.slice(1);
      else if (/[)\]]$/.test(t) && !/^[([]/.test(t)) t = t.slice(0, -1);
      else if (/^[([]/.test(t)) t = t.slice(1);
    }
    if (t === before) break;
  }
  return t;
}

/** "2 / 6 / 8", "110/+120/+130", "5 / 10 / 20%": slash-separated alternatives, not division. */
const optionList = (s: string) => /\//.test(s) && !/[+×·÷=^≈≤≥√−]/.test(s.replace(/\/\s*\+/g, '/')) && (/\s\/|\/\s/.test(s) || (s.match(/\//g) ?? []).length > 1);
const hasOp = (s: string) => /[+×·÷=^≈≤≥√]|−|\d\s*\/\s*\(?\d|\d\s*[<>]\s*\d|\s-\s\d|\(\s*-\d|=\s*-\d/.test(s);

/** Split plain text into text and LaTeX segments. Standalone numbers are marked (num) so they can share the maths font. */
export function autoMath(text: string): Seg[] {
  const out: Seg[] = [];
  let i = 0; let buf = '';
  const flush = () => { if (buf) { out.push(...markNums(buf)); buf = ''; } };
  while (i < text.length) {
    const c = text[i];
    // a candidate span must start at a digit, a bracket, a minus sign or a root
    const prev = i > 0 ? text[i - 1] : ' ';
    const startOk = (isDigit(c) || c === '(' || c === '−' || c === '√' || ((c === '-' || c === '×' || c === '÷' || c === '·') && isDigit(text[i + 1] ?? ''))) && !/[A-Za-z0-9_$£€]/.test(prev === '(' ? ' ' : prev);
    // "1 / 15", "2 / 6 / 8": counters and option lists written with spaced slashes stay plain text, never fractions
    const counter = startOk && (isDigit(c) || ((c === '−' || c === '-') && isDigit(text[i + 1] ?? ''))) ? text.slice(i).match(/^[−-]?\d+(?: \/ [+−-]?\d+)+(?![\d.,]|\s*[×÷*+^=−-]\s*\d)/) : null;
    if (counter) { buf += counter[0]; i += counter[0].length; continue; }
    if (startOk) {
      let j = i;
      while (j < text.length && SPAN_CH.has(text[j])) {
        if (text[j] === '-' && !(text[j - 1] === ' ' || text[j - 1] === '(' || text[j - 1] === '=') ) break; // hyphenated words / ranges
        j++;
      }
      // lists ("2, 4, 8") are never one formula: a comma followed by a space ends the span
      const cut = text.slice(i, j).search(/,\s/); if (cut >= 0) j = i + cut;
      // a span directly followed by a letter belongs to a word ("3rd", "10x") — stop before that word's number
      let raw = text.slice(i, j);
      if (j < text.length && /[A-Za-zÀ-ž]/.test(text[j]) && /\S$/.test(raw)) { const k = raw.search(/\S+$/); raw = k > 0 ? raw.slice(0, k) : ''; }
      const span = trimSpan(raw);
      const digits = (span.match(/\d+/g) ?? []).length;
      if (span && digits >= 2 && hasOp(span) && balanced(span) && !/^\d{1,2}[./]\d{1,2}[./]\d{2,4}$/.test(span) && !optionList(span)) {
        const lead = raw.indexOf(span);
        buf += raw.slice(0, lead);
        // "ln 2 = 0.693", "log 10 = 2.303": keep the function name inside the formula
        let fn = '';
        const fm = buf.match(/\b(ln|log|exp|sin|cos|tan)\s*$/);
        if (fm) { fn = `\\${fm[1]} `; buf = buf.slice(0, buf.length - fm[0].length); }
        // "(112 − 72) × size": an expression ending in an operator takes the next word as a quantity
        let tail = ''; let extra = 0;
        if (/[+−×·÷/=-]\s*$/.test(span)) {
          const wm = text.slice(i + lead + span.length).match(/^(\s*)([\p{L}][\p{L}\p{N}'’\-]{0,20})(?=\s*(?:[.,;:)]|$))/u);
          if (wm) { tail = ` \\text{${wm[2]}}`; extra = wm[0].length; }
        }
        // "Position = 1 − 1" → pull the word before "=" into the formula as \text{…}
        let label: string | undefined;
        if (/^=/.test(span) || /^\s*$/.test(buf.slice(-1))) {
          const m = buf.match(/([\p{L}][\p{L}\p{N}&'’\-]{0,24})\s*(=\s*)?$/u);
          if (m && (m[2] || /^=/.test(span))) { label = m[1]; buf = buf.slice(0, buf.length - m[0].length); }
        }
        flush();
        if (fn && label) { out.push({ tex: false, v: '' }); }
        const body = spanToTex(span, label);
        out.push({ tex: true, v: (fn && !label ? fn + body : body) + tail });
        i += lead + span.length + extra;
        continue;
      }
      buf += text.slice(i, j || i + 1); i = j > i ? j : i + 1; continue;
    }
    buf += c; i++;
  }
  flush();
  return out;
}

/** Standalone numbers in prose (not part of words such as "3rd" or names such as "NeurOlympics 2"). */
function markNums(s: string): Seg[] {
  const out: Seg[] = []; let last = 0;
  const re = /(?<![\w$£€.,:/\-–])[−+-]?\d+(?:[.,]\d+)?%?(?![\w:/–]|[.,]\d)/g;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m.index > last) out.push({ tex: false, v: s.slice(last, m.index) });
    out.push({ tex: false, v: m[0], num: true }); last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ tex: false, v: s.slice(last) });
  return out;
}
