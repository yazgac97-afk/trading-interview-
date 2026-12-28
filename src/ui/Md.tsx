// Markdown + LaTeX renderer for the library texts (questions, lessons, articles captured from the site).
// Math is cut out before Markdown runs, so underscores and asterisks inside formulas survive, then rendered with KaTeX.
import { memo, useMemo, type ReactNode } from 'react';
import { Marked } from 'marked';
import katex from 'katex';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const md = new Marked({ gfm: true, breaks: false });
/** Figures copied from the site, by id. Each library module registers its own set when it loads. */
const IMAGES: Record<string, string> = {};
export const registerImages = (m: Record<string, string>) => { Object.assign(IMAGES, m); };
/** The image behind an img:<id> reference, if it is registered. */
export const imageOf = (id: string): string | undefined => IMAGES[id];
md.use({
  renderer: {
    // Raw HTML in a captured text is shown as text, never run.
    html(token) { return esc(token.text); },
    link(token) {
      const href = /^https?:\/\//.test(token.href) ? token.href : '';
      const text = this.parser.parseInline(token.tokens);
      return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : text;
    },
    image(token) {
      const id = token.href.startsWith('img:') ? token.href.slice(4) : '';
      const src = IMAGES[id];
      return src ? `<img class="md-img" src="${src}" alt="${esc(token.text || '')}" loading="lazy">` : `<span class="md-fig">${esc(token.text || 'image')}</span>`;
    },
  },
});

// 3.3.12: a formula is typeset once and reused — a streaming answer re-renders its text many times, and the same
// formulas appear again and again across cards
const TEX = new Map<string, string>();
function texHtml(src: string, display: boolean): string {
  const tex = src.replace(/@@DOLLAR@@/g, '\\$').replace(/\\_/g, '_').replace(/\\\*/g, '*').replace(/\\#/g, '\\#').trim();
  const k = (display ? 'D' : 'I') + tex; const hit = TEX.get(k); if (hit !== undefined) return hit;
  let html: string;
  try { html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore' }); }
  catch { return esc(src); }
  if (TEX.size > 4000) TEX.delete(TEX.keys().next().value as string);
  TEX.set(k, html); return html;
}

/**
 * A "$" right before a number is money unless it opens a real formula. It opens one when the next "$" on the line
 * closes a short span that reads as math: no spaces ("$7:1$", "$5$"), or TeX / operators with no plain words
 * ("$0.4 \\times 12.5 - 5 = 0$"). Words inside ("$5 and pays $12") or no closing "$" mean money.
 */
export function protectMoney(src: string): string {
  let out = '', i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '$' && src[i + 1] === '$') { const j = src.indexOf('$$', i + 2); if (j < 0) { out += src.slice(i); break; } out += src.slice(i, j + 2); i = j + 2; continue; }
    if (c !== '$') { out += c; i++; continue; }
    const eol = src.indexOf('\n', i); const end = eol < 0 ? src.length : eol;
    const j = src.indexOf('$', i + 1);
    const body = j > 0 && j < end ? src.slice(i + 1, j) : null;
    const digitAfterClose = body !== null && /\d/.test(src[j + 1] ?? '');
    const numList = body !== null && /,/.test(body) && /^[\d\s,.]+$/.test(body) && /\d$/.test(body); // "$1, 3, 9, 27$": a list of numbers in math
    const money = !numList && /\d/.test(src[i + 1] ?? '') && (body === null || digitAfterClose || (/\s/.test(body) && (/(^|[^\\a-zA-Z])[a-zA-Z]{3,}/.test(body.replace(/\\[a-zA-Z]+/g, ' ')) || !/[\\^_=+*/<>×÷]/.test(body))));
    if (money) { out += '@@DOLLAR@@'; i++; continue; }
    if (body === null) { out += c; i++; continue; }
    out += src.slice(i, j + 1); i = j + 1; // a formula: copy it whole so its closing "$" is not mistaken for money
  }
  return out;
}

/** Markdown with $…$, $$…$$, \(…\), \[…\] and equation environments. */
export function renderMd(src: string, nums = false): string {
  if (!src) return '';
  const store: string[] = [];
  const hold = (html: string) => `@@M${store.push(html) - 1}@@`;
  // a written-out dollar (\$) and money amounts ("$1,000", "$1 staked", "$12.50,") are text, not the start of a formula
  let s = protectMoney(src.replace(/\\\$/g, '@@DOLLAR@@'));
  s = s.replace(/^[ \t]*•[ \t]*/gm, '- ');
  s = s.replace(/\[IMG ([^\]\s]+)\]/g, (_m, u: string) => hold(`<span class="md-fig">${esc(decodeURIComponent(u.split('/').pop() || 'figure'))}</span>`));
  s = s.replace(/\[image: ([^\]]*)\]/g, (_m, a: string) => hold(`<span class="md-fig">${esc(a || 'image')}</span>`));
  s = s.replace(/\\begin\{(equation\*?|align\*?|aligned|gather\*?)\}([\s\S]*?)\\end\{\1\}/g, (_m, env: string, body: string) =>
    hold(texHtml(env.startsWith('equation') ? body : `\\begin{aligned}${body}\\end{aligned}`, true)));
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_m, t: string) => hold(texHtml(t, true)));
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_m, t: string) => hold(texHtml(t, true)));
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_m, t: string) => hold(texHtml(t, false)));
  s = s.replace(/\$(?=\S)([^$\n]*?\S)\$(?!\d)/g, (_m, t: string) => hold(texHtml(t, false)));
  // games typeset every bare number as math too ("0.6", "20%", "1,000"); list markers, words like Q1 and figure ids stay text
  if (nums) s = s.split(/(@@M\d+@@|!\[[^\]]*\]\([^)]*\))/).map((part, i) => (i % 2 ? part : part.replace(/(^|[^\w.\/$-])(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?)(%?)(?![\w.]\w|\.\d)/gm, (m0, pre: string, n: string, pc: string, off: number, all: string) => {
    const lineStart = all.lastIndexOf('\n', off) + 1; const before = all.slice(lineStart, off + pre.length);
    if (/^\s*$/.test(before) && /^\.\s/.test(all.slice(off + m0.length, off + m0.length + 2))) return m0; // ordered-list marker "1. "
    return pre + hold(texHtml(n.replace(/,/g, '{,}') + (pc ? '\\%' : ''), false));
  }))).join('');
  let html = md.parse(s, { async: false }) as string;
  html = html.replace(/@@M(\d+)@@/g, (_m, i: string) => store[+i]).replace(/@@DOLLAR@@/g, '$');
  return html;
}

export const Md = memo(function Md({ text, className, nums }: { text: string; className?: string; nums?: boolean }) {
  const html = useMemo(() => renderMd(text, nums), [text, nums]);
  return <div className={`md ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Split an answer into blocks (blank-line separated, never inside a ``` fence or an open $$…$$; an indented part — a list item's continuation — stays with the block above). */
export function streamBlocks(text: string): string[] {
  const parts = text.split(/\n{2,}/); const out: string[] = []; let cur = '';
  for (const p of parts) {
    if (!cur && out.length && /^[ \t]+\S/.test(p)) { cur = out.pop()!; }
    cur = cur ? `${cur}\n\n${p}` : p;
    const fences = (cur.match(/^\s*```/gm) ?? []).length; const dd = (cur.match(/\$\$/g) ?? []).length;
    const env = (cur.match(/\\begin\{/g) ?? []).length - (cur.match(/\\end\{/g) ?? []).length;
    if (fences % 2 === 0 && dd % 2 === 0 && env <= 0) { out.push(cur); cur = ''; }
  }
  if (cur) out.push(cur);
  return out;
}
/** 3.3.13 — a finished answer as numbered blocks, so a question asked about one part can be answered right under that part. */
export function BlocksMd({ text, after }: { text: string; after?: (i: number) => ReactNode }) {
  const blocks = streamBlocks(text);
  return <div className="md md-stream">{blocks.map((b, i) => <div key={i} data-b={i} className="md-bwrap"><Md text={b} className="md-block" />{after?.(i)}</div>)}</div>;
}
/**
 * 3.3.12 — the same rendering while an answer is still arriving: finished paragraphs are typeset once and kept,
 * only the last one (the one still growing) renders again, so long answers with many formulas stay smooth.
 */
export function StreamMd({ text, className }: { text: string; className?: string }) {
  const blocks = streamBlocks(text);
  return <div className={`md md-stream ${className ?? ''}`}>{blocks.map((b, i) => <div key={i} data-b={i} className="md-bwrap"><Md text={b} className="md-block" /></div>)}</div>;
}
