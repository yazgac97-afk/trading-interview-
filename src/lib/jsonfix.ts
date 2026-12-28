// 3.3.12 — reading JSON that a language model wrote. Models often put the JSON inside a ```json fence, write LaTeX
// with single backslashes ("\frac", "\sigma" — invalid or silently wrong JSON escapes) and, when an answer hits the
// token limit, stop half way through. This repairs all three so a Reasoning Map can still be read.

/** Turn model output into parseable JSON text: drop fences and prose around it, fix LaTeX backslashes, close what a cut-off answer left open. */
export function repairJson(raw: string): { text: string; cut: boolean } {
  let s = raw.replace(/```[a-zA-Z]*\s*/g, '').replace(/```/g, '');
  const a = s.indexOf('{'); if (a < 0) return { text: '', cut: false };
  s = s.slice(a);
  let out = ''; let inStr = false; const stack: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (c === '\\') {
        const n = s[i + 1] ?? '';
        if (n === '"' || n === '\\' || n === '/') { out += c + n; i++; continue; }
        if (n === 'u' && /^[0-9a-fA-F]{4}$/.test(s.slice(i + 2, i + 6))) { out += c; continue; }
        // \b \f \n \r \t are valid escapes; when a letter follows they were almost surely LaTeX (\frac, \beta, \times, \nu, \right),
        // which fixTex() restores after parsing — other backslashes (\sigma, \sum, \cdot, \(, \[) are doubled here
        if ('bfnrt'.includes(n) && n !== '') { out += c; continue; }
        out += '\\\\'; continue;
      }
      if (c === '"') { inStr = false; out += c; continue; }
      if (c === '\n') { out += '\\n'; continue; }
      if (c === '\r') continue;
      if (c === '\t') { out += '\\t'; continue; }
      out += c; continue;
    }
    if (c === '"') { inStr = true; out += c; continue; }
    if (c === '{' || c === '[') stack.push(c === '{' ? '}' : ']');
    else if (c === '}' || c === ']') { stack.pop(); out += c; if (!stack.length) return { text: out, cut: false }; continue; }
    out += c;
  }
  // cut off: close the open string, drop a dangling key or comma, then close every open bracket
  if (inStr) out += '"';
  for (let k = 0; k < 4; k++) {
    const before = out;
    out = out.replace(/\s+$/, '').replace(/,$/, '').replace(/,?\s*"(?:[^"\\]|\\.)*"\s*:\s*$/, '').replace(/:\s*$/, ': null');
    if (out === before) break;
  }
  // a string that ended exactly at a key position inside an object ({"text": "a", "sta"}) — remove the lone key
  out = out.replace(/,\s*"(?:[^"\\]|\\.)*"\s*$/, (m0) => (stack[stack.length - 1] === '}' ? '' : m0));
  return { text: out + stack.reverse().join(''), cut: true };
}

/** After JSON.parse: control characters that were really LaTeX commands (\f+rac, \t+imes, \b+eta, \n+u, \r+ight) become backslashes again. */
export function fixTex(t: string): string {
  return t
    .replace(/\f(?=[A-Za-z])/g, '\\f').replace(/\x08(?=[A-Za-z])/g, '\\b').replace(/\t(?=[A-Za-z])/g, '\\t')
    .replace(/\n(?=(?:eq|e\b|abla|u\b|otin|ot\b|ewline|leq|geq|mid|parallel|exists|i\b)(?![a-z]))/g, '\\n')
    .replace(/\r(?=(?:ight|ho|angle|brace|brack|floor|ceil|m\b|vert|Vert)(?![a-z]))/g, '\\r');
}
const deep = (v: unknown): unknown => (typeof v === 'string' ? fixTex(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, deep(x)])) : v);

/** Parse JSON a model wrote, repairing it if needed. `cut` is true when the answer stopped half way and had to be closed. */
export function parseLoose(raw: string): { value: unknown; cut: boolean } | null {
  const fenced = raw.replace(/```[a-zA-Z]*\s*/g, '').replace(/```/g, '');
  const a = fenced.indexOf('{'); const b = fenced.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return { value: deep(JSON.parse(fenced.slice(a, b + 1))), cut: false }; } catch { /* repair below */ } }
  const fixed = repairJson(raw); if (!fixed.text) return null;
  try { return { value: deep(JSON.parse(fixed.text)), cut: fixed.cut }; } catch { return null; }
}
