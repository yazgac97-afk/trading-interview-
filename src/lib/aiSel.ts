// What the user selected on the page for the AI (3.3.9): a dragged area (S key / "Select an area") or highlighted text.
import { useSyncExternalStore } from 'react';
import type { AiImage } from './aiImages';

// 3.3.10: several selections at once — each dragged area or highlighted text is one item (up to 6); they all go
// with the next message and are cleared once sent.
export interface AiSelItem { id: string; text: string; image?: AiImage; from: 'area' | 'text' }
export const MAX_SEL = 6;
let items: AiSelItem[] = [];
let selV = 0;
let snipping = false;
let ask: { q: string; act?: string } | null = null;
let ver = 0;
const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach((f) => f()); };
export const useAiSel = () => { useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ver); return { items, selV, snipping, ask }; };
export const selCount = () => items.length;
/** Add one selection; false when the limit is reached. */
export const addAiSel = (it: Omit<AiSelItem, 'id'>): boolean => {
  if (items.length >= MAX_SEL) return false;
  items = [...items, { ...it, id: `sel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` }]; selV = Date.now(); emit(); return true;
};
export const removeAiSel = (id: string) => { items = items.filter((x) => x.id !== id); selV = Date.now(); emit(); };
export const removeLastAiSel = () => { if (!items.length) return; items = items.slice(0, -1); selV = Date.now(); emit(); };
export const clearAiSel = () => { if (!items.length) return; items = []; selV = Date.now(); emit(); };
export const setSnipping = (on: boolean) => { snipping = on; emit(); };
export const isSnipping = () => snipping;
/** Ask the AI about the selection right away (e.g. "Explain" in the selection bar); the panel takes it when it is open. */
export const askAboutSel = (q: string, act?: string) => { ask = { q, act }; emit(); };
export const takeAsk = () => { const a = ask; ask = null; if (a) emit(); return a; };

/** Text of a DOM range or element with formulas written as $TeX$ (KaTeX keeps the source in an annotation). */
export function textWithTex(root: Node): string {
  const out: string[] = [];
  const walk = (n: Node) => {
    if (n.nodeType === 3) { out.push(n.textContent ?? ''); return; }
    if (n.nodeType === 11) { n.childNodes.forEach(walk); return; } // a copied range (DocumentFragment)
    if (n.nodeType !== 1) return;
    const el = n as HTMLElement;
    if (el.classList.contains('katex-display') || el.classList.contains('katex')) {
      const tex = el.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
      if (tex) { out.push(el.classList.contains('katex-display') ? `\n$$${tex}$$\n` : `$${tex}$`); return; }
    }
    if (el.classList.contains('katex-mathml') || el.getAttribute('aria-hidden') === 'true' && el.closest('.katex')) return;
    if (['SCRIPT', 'STYLE', 'BUTTON', 'svg'].includes(el.tagName) || el.closest('[data-ai-skip]')) return;
    const block = /^(DIV|P|LI|TR|H[1-6]|SECTION|ARTICLE|TABLE|UL|OL|PRE|BLOCKQUOTE)$/.test(el.tagName);
    if (block) out.push('\n');
    if (el.tagName === 'TD' || el.tagName === 'TH') out.push(' | ');
    el.childNodes.forEach(walk);
    if (block) out.push('\n');
  };
  walk(root);
  return out.join('').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
