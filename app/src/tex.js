// Centralised, locally bundled KaTeX rendering.
// tex(src, display) -> element. mathify(root) renders \( ... \) and \[ ... \] inside text nodes.
// (Plain $ is not used as a delimiter in app content because prices are written with $.)
import katex from 'katex';

export function tex(src, display = false) {
  const el = document.createElement(display ? 'div' : 'span');
  el.className = display ? 'mathd' : 'mathi'; el.dataset.tx = String(src); // the source, for copying
  try { katex.render(String(src), el, { displayMode: display, throwOnError: false, output: 'html', strict: 'ignore' }); }
  catch { el.textContent = String(src); }
  return el;
}
export const texHTML = (src, display = false) => { try { return katex.renderToString(String(src), { displayMode: display, throwOnError: false, output: 'html', strict: 'ignore' }).replace(/^<span /, () => `<span data-tx="${String(src).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}" `); } catch { return String(src); } };

const RX = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;
export function mathify(root) {
  if (!root) return root;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => {
    const p = n.parentElement; if (!p) return NodeFilter.FILTER_REJECT;
    if (p.closest('.katex, code, pre, textarea, input, script, style')) return NodeFilter.FILTER_REJECT;
    return RX.test(n.nodeValue) ? (RX.lastIndex = 0, NodeFilter.FILTER_ACCEPT) : (RX.lastIndex = 0, NodeFilter.FILTER_REJECT);
  } });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const s = n.nodeValue; const frag = document.createDocumentFragment(); let last = 0; RX.lastIndex = 0; let m;
    while ((m = RX.exec(s))) { if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index))); frag.appendChild(tex(m[1] ?? m[2], m[1] != null)); last = RX.lastIndex; }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    n.replaceWith(frag);
  }
  return root;
}
// AI answers: $$...$$ and $...$ (a $ followed by a digit is treated as currency, not maths)
export function mathifyAI(html) {
  return html.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => texHTML(unesc(m), true)).replace(/\$([^$\n<]+?)\$/g, (all, m) => (/^\d/.test(m) && !/[\\^_={}]/.test(m) && !/^[\d.,]+(?:\s*[-+×=%/()]\s*[\d.,]*)*$/.test(m) ? all : texHTML(unesc(m), false)))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => texHTML(unesc(m), true)).replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => texHTML(unesc(m), false));
}
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/<br>/g, ' ');

// ============ Automatic maths typesetting (v1.6) ============
// autoMath(root) finds numbers and arithmetic in plain text (fractions, ×, ÷, −, powers, roots, %, ≈, currency, lists)
// and replaces them with KaTeX. Controls, timers, key legends, inputs, cards and charts are skipped.
// watchMath(root) keeps doing it for content games add later; elements whose text changes more than 3× a second
// (timers, live prices) are marked data-live and left as tabular numbers so the game stays fast.
const SKIP = '.katex, .numpad, .in-prev, code, pre, textarea, input, select, option, script, style, svg, .kbd, .kcap, .qa-keys, .opt .k, .ibar, .ib, .gtop, .crumbs, .card, .die, .seg, .chip, .tbtn, nav.sb, .top, .statusbar, [data-nomath], [data-live], [contenteditable], .mathd, .mathi, .mtx, .fx-src';
const isL = (c) => !!c && /\p{L}/u.test(c);
const isD = (c) => !!c && c >= '0' && c <= '9';
const OPS = '×÷·*+−-=≈≠≤≥<>±∩∪|/';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// returns [[start, end], …] of maths runs inside s
export function mathRuns(s) {
  const out = []; let i = 0; const n = s.length;
  const numAt = (j) => { // number token at j (with thousands/decimal comma), returns end or -1
    let k = j; if (s[k] === '.' && isD(s[k + 1])) k++; if (!isD(s[k])) return -1;
    while (isD(s[k])) k++;
    while ((s[k] === ',' || s[k] === '.') && isD(s[k + 1])) { k++; while (isD(s[k])) k++; }
    return k;
  };
  const closeOf = (k) => { let d = 0; for (let t = k; t < n && t < k + 60; t++) { if (s[t] === '(') d++; else if (s[t] === ')') { d--; if (!d) return t + 1; } } return -1; };
  const supAt = (k) => { for (;;) { if (s[k] === '²' || s[k] === '³' || SUP.includes(s[k])) k++; else if (s[k] === '^' && (isD(s[k + 1]) || s[k + 1] === '(' || s[k + 1] === '-' || s[k + 1] === '−' || (isL(s[k + 1]) && !isL(s[k + 2])))) { k++; if (s[k] === '-' || s[k] === '−') k++; if (s[k] === '(') { const c = closeOf(k); k = c > 0 ? c : k + 1; } else if (isL(s[k])) k++; else { const e2 = numAt(k); k = e2 > 0 ? e2 : k; } } else return k; } };
  const operandAt = (j) => { // [currency] [%] number [%|²|³|^n|!] [/number]  |  single-letter variable [ (…) ]
    let k = j;
    if ((s[k] === '?' || s[k] === '□') && !isL(s[k - 1]) && /^ ?[×÷+\-−=·]/.test(s.slice(k + 1, k + 3))) return k + 1; // missing operand: ? × 0.35 = 14
    if (isL(s[k]) && !isL(s[k - 1]) && !isL(s[k + 1]) && !isD(s[k - 1]) && !isD(s[k + 1])) { // x, k, P(A), E[X], σ
      k++; if (s[k] === '[') { const c = s.indexOf(']', k); if (c > 0 && c - k < 26) k = c + 1; } else if (s[k] === '(') { const c = closeOf(k); if (c > 0 && c - k < 40) k = c; }
      k = supAt(k); while (s[k] === '!') k++; return k;
    }
    if ('$€£₺'.includes(s[k]) && (isD(s[k + 1]) || s[k + 1] === '.')) k++;
    if (s[k] === '%' && isD(s[k + 1]) && !isL(s[k - 1])) k++;
    if (s[k] === '√') { k++; if (s[k] === '(') return k; }
    const e = numAt(k); if (e < 0) return -1; if (isL(s[j - 1]) && j === k) return -1; k = e;
    if (s[k] === '/' && numAt(k + 1) > 0) k = numAt(k + 1);
    for (;;) { if (s[k] === '%' || s[k] === '!') k++; else { const k2 = supAt(k); if (k2 === k) break; k = k2; } }
    if (isL(s[k]) && !('knxpqrtyab'.includes(s[k]) && !isL(s[k + 1]) && !isD(s[k + 1]))) return -1; // 3D, mp4, 2nd, 10am: not maths; 2k, 3x: implicit product
    if (isL(s[k])) k = supAt(k + 1);
    return k;
  };
  while (i < n) {
    // start of a run: operand, or unary minus / root / open paren that leads to an operand
    let st = -1;
    const c = s[i], prev = s[i - 1];
    const lead = (j) => { let k = j; while (s[k] === '(' || s[k] === '√' || ((s[k] === '-' || s[k] === '−') && !isD(s[k - 1]) && !isL(s[k - 1]))) k++; return operandAt(k) > 0 ? k : -1; };
    const combo = (prev === '+' || prev === '-') && isL(s[i - 2]);
    if ((isD(c) || c === '.' || '$€£₺%'.includes(c)) && !isL(prev) && !(isD(prev)) && !combo) { if (operandAt(i) > 0) st = i; }
    else if (isL(c) && !isL(prev) && !isL(s[i + 1]) && !isD(prev) && !isD(s[i + 1]) && /[=+×÷·−\-<>≈(|√]/.test(s.slice(i + 1, i + 30).replace(/^[(\[][^)\]]*[)\]]/, '').trimStart()[0] || 'z')) st = i;
    else if ((c === '(' || c === '√' || c === '-' || c === '−') && !isL(prev) && !isD(prev) && lead(i) > 0) st = i;
    else if ('×÷+'.includes(c) && !isL(prev) && !isD(prev) && operandAt(i + 1) > 0) st = i;
    else if (c === 'Σ' && !isL(s[i + 1]) && /^ ?\p{L}/u.test(s.slice(i + 1, i + 3))) st = i;
    else if ((c === '?' || c === '□') && operandAt(i) > 0) st = i;
    if (st < 0) { i++; continue; }
    let k = st, depth = 0, last = st, operands = 0;
    for (;;) {
      while (s[k] === '(' ) { depth++; k++; }
      while (s[k] === '-' || s[k] === '−' || s[k] === '√' || ('+×÷'.includes(s[k]) && k === st)) k++;
      if (s[k] === 'Σ') { k++; while (s[k] === ' ') k++; }
      while (s[k] === '(') { depth++; k++; }
      const e = operandAt(k); if (e < 0) { k = last; break; }
      k = e; operands++; last = k;
      while (s[k] === ')' && depth > 0) { depth--; k++; k = supAt(k); while (s[k] === '!') k++; last = k; }
      if (s[k] === '√' || (s[k] === '(' && k > st)) { continue; }
      if (isL(s[k]) && !isL(s[k + 1]) && operandAt(k) > 0 && (s[k + 1] === '(' || s[k + 1] === '[')) { continue; }
      // continue with: [space] op [space] operand | ", " number (list) | " = ?" | "…"
      let j = k; while (s[j] === ' ') j++;
      if (OPS.includes(s[j]) && !(s[j] === '-' && j === k && isD(s[k - 1]))) {
        // "-" glued to a digit on the left is a range (1-4), not a minus
        let t = j + 1; while (s[t] === ' ') t++;
        if (s[t] === '?' || s[t] === '□' || (s[t] === '_' && s[t + 1] === '_')) { let u = t; while (s[u] === '?' || s[u] === '□' || s[u] === '_') u++; last = u; k = u; break; }
        if (t >= n || (s[t] === ' ' || s[t] === undefined)) { if (s[j] === '=') { last = j + 1; k = last; } break; }
        if (lead(t) > 0 || operandAt(t) > 0) { k = t; continue; }
        if ('×÷'.includes(s[t]) && operandAt(t + 1) > 0) { k = t + 1; continue; }
        if (s[j] === '=') { last = j + 1; k = last; }
        break;
      }
      if (s[k] === ',' && s[k + 1] === ' ') { let t = k + 2; if (lead(t) > 0 || operandAt(t) > 0) { k = t; continue; } if (s.slice(t, t + 1) === '…' || s.slice(t, t + 3) === '...' || s[t] === '?' || s[t] === '□') { last = t + (s[t] === '.' ? 3 : 1); k = last; } break; }
      break;
    }
    while (depth > 0 && s[last - 1] === '(') { last--; depth--; }
    const seg = s.slice(st, last);
    const formula = !/\d/.test(seg) && operands >= 2 && /[=·×÷^√/!]/.test(seg);
    if (operands > 0 && last > st && (/\d/.test(seg) || formula) && (operands > 1 || isD(s[st]) || '.$€£₺%√-−(+×÷?□Σ'.includes(s[st]))) { out.push([st, last]); i = last; } else i = st + 1;
  }
  return out;
}
// X(…balanced…) → open…close, e.g. ^((r−q)T) → ^{(r−q)T}
function groupArg(t, mark, open, close) { let out = '', i = 0; while (i < t.length) { if (t[i] === mark && t[i + 1] === '(') { let d = 0, j = i + 1; for (; j < t.length; j++) { if (t[j] === '(') d++; else if (t[j] === ')') { d--; if (!d) break; } } if (j < t.length) { out += open + t.slice(i + 2, j) + close; i = j + 1; continue; } } out += t[i]; i++; } return out; }
export function toTeX(run) {
  let t = run;
  t = t.replace(/\\/g, '\\backslash ');
  t = t.replace(/(\d),(?=\d)/g, '$1{,}');
  t = groupArg(t, '√', '\\sqrt{', '}').replace(/√(\d+(?:[.{},]+\d+)*)/g, '\\sqrt{$1}').replace(/√(\p{L})/gu, '\\sqrt{$1}');
  t = t.replace(/(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/g, '\\frac{$1}{$2}').replace(/\(([^()]*)\)\/(\d+(?:\.\d+)?|\\frac\{[^}]*\}\{[^}]*\})/g, '\\frac{$1}{$2}').replace(/(\d+(?:\.\d+)?)\/\(([^()]*)\)/g, '\\frac{$1}{$2}');
  t = groupArg(t, '^', '^{', '}').replace(/\^([−-]?\d+(?:\.\d+)?)/g, '^{$1}');
  t = t.replace(/²/g, '^{2}').replace(/³/g, '^{3}').replace(/[⁰¹⁴⁵⁶⁷⁸⁹]+/g, (m) => '^{' + [...m].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('') + '}');
  t = t.replace(/σ/g, '\\sigma ').replace(/μ/g, '\\mu ').replace(/λ/g, '\\lambda ').replace(/π/g, '\\pi ').replace(/Σ/g, '\\sum ').replace(/Δ/g, '\\Delta ').replace(/θ/g, '\\theta ').replace(/ρ/g, '\\rho ').replace(/∞/g, '\\infty ').replace(/∩/g, '\\cap ').replace(/∪/g, '\\cup ').replace(/\|/g, '\\mid ');
  t = t.replace(/×|\*/g, '\\times ').replace(/÷/g, '\\div ').replace(/·/g, '\\cdot ').replace(/−/g, '-').replace(/≈/g, '\\approx ').replace(/≠/g, '\\neq ').replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ').replace(/±/g, '\\pm ');
  t = t.replace(/%/g, '\\%').replace(/\$/g, '\\$').replace(/€/g, '\\text{€}').replace(/£/g, '\\pounds ').replace(/₺/g, '\\text{₺}');
  t = t.replace(/\.\.\.|…/g, '\\ldots').replace(/, /g, ',\\ ').replace(/□|__+/g, '\\square ').replace(/</g, '\\lt ').replace(/>/g, '\\gt ');
  t = t.replace(/(\p{L}|\d+)! ?\/ ?\(([^()]*)\)!/gu, '\\frac{$1!}{($2)!}');
  if (/\\frac/.test(t) && (t.match(/\(/g) || []).length === (t.match(/\)/g) || []).length) t = t.replace(/\(/g, '\\left(').replace(/\)/g, '\\right)');
  return t;
}
// strict render: returns null if the TeX would not compile, so broken source is never shown
function texStrict(src) { const el = document.createElement('span'); el.className = 'mtx'; try { katex.render(src, el, { throwOnError: true, output: 'html', strict: 'ignore' }); return el; } catch { return null; } }
function convertText(node, display) {
  const s = node.nodeValue; if (!/\d/.test(s)) return false;
  // keep dates, clock times and version numbers as they are
  const mask = []; s.replace(/\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?|\b\d{1,2}[./]\d{1,2}[./]\d{2,4}\b|\b\d{1,2}:\d{2}(?::\d{2})?\b|\bv\d+(?:\.\d+)+/g, (m, off) => { mask.push([off, off + m.length]); return m; });
  const runs = mathRuns(s).filter(([a, b]) => !mask.some(([x, y]) => a < y && b > x));
  if (!runs.length) return false;
  const frag = document.createDocumentFragment(); let last = 0;
  const before = (a) => { let t = s.slice(0, a); let el = node; for (let lv = 0; lv < 3 && t.trim().length < 2; lv++) { let sib = el.previousSibling; while (sib && !(sib.textContent || '').trim()) sib = sib.previousSibling; if (sib) { t = sib.textContent + ' ' + t; break; } el = el.parentNode; if (!el || el.nodeType !== 1) break; } return t.trimEnd().slice(-40); };
  const COUNTER = /(rounds?|boards?|questions?|lessons?|steps?|levels?|trials?|hands?|turns?|games?|items?|cards?|decks?|sessions?|pages?|sets?|puzzles?|bets?|problems?|tasks?|blocks?|attempts?|waves?|patterns?|figures?|sequences?|drills?|cases?|tur|soru|ders|adım|seviye|el|oyun|kart|deneme|bölüm|sayfa|oturum|bulmaca|bahis|görev|dizi|desen|vaka)\s*$|[:·#]$/i;
  for (const [a, b] of runs) { if (a > last) frag.appendChild(document.createTextNode(s.slice(last, a))); const src = s.slice(a, b); const counter = /^\d+\/\d+$/.test(src) && !display && !node.parentElement.closest('.opt, .qfrac, [data-mathd]') && (!!node.parentElement.closest('.hud, .lob-subs, .tut-steps') || COUNTER.test(before(a))); const el = texStrict((display ? '\\displaystyle ' : '') + (counter ? src : toTeX(src))); if (!el) { frag.appendChild(document.createTextNode(src)); last = b; continue; } el.classList.add('am'); el.dataset.src = src; frag.appendChild(el); last = b; }
  if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
  node.replaceWith(frag); return true;
}
export function autoMath(root) {
  if (!root || root.nodeType !== 1 || root.closest?.(SKIP)) return root;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => { const p = n.parentElement; if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT; return /\d/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) { const p = n.parentElement; const display = !!p.closest('.q-big, [data-mathd]'); try { convertText(n, display); } catch {} }
  return root;
}
const rate = new WeakMap();
export function watchMath(root) {
  if (!root || root.__mathObs) return root; autoMath(root);
  let queue = new Set(), pending = false;
  const flush = () => { pending = false; obs.disconnect(); const now = performance.now();
    for (const el of queue) { if (!el.isConnected) continue; const r = rate.get(el) || { n: 0, t: now }; if (now - r.t > 1000) { r.n = 0; r.t = now; } r.n++; rate.set(el, r);
      if (r.n > 3 && el !== root && !el.children.length) { el.setAttribute('data-live', ''); continue; } /* v2.0: only a single ticking number is frozen as plain text, never the whole game area */ autoMath(el); }
    queue.clear(); obs.observe(root, OPT); };
  const OPT = { childList: true, subtree: true, characterData: true };
  const obs = new MutationObserver((ms) => { for (const m of ms) { const el = m.type === 'characterData' ? m.target.parentElement : m.target; if (el && !el.closest(SKIP)) queue.add(el); } if (!pending) { pending = true; requestAnimationFrame(flush); } });
  obs.observe(root, OPT); root.__mathObs = obs; return root;
}
// live preview of what is typed into an answer box (3/8 → stacked fraction)
export function inputPreview(inp) {
  const box = document.createElement('div'); box.className = 'in-prev'; box.setAttribute('aria-hidden', 'true');
  const upd = () => { const v = inp.value.trim(); box.textContent = ''; if (!v || !/\d/.test(v) || /^-?\d+([.,]\d*)?$/.test(v)) return; /* v1.8: a plain number needs no second rendering */ const runs = mathRuns(v); if (!runs.length) return; const el = texStrict('\\displaystyle ' + toTeX(v)); if (el) box.appendChild(el); };
  inp.addEventListener('input', upd); box.update = upd; return box;
}
