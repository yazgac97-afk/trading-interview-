// Selecting things on the page for the AI (3.3.9), as in Marginalia:
//  · S (or "Select an area" in the AI panel): drag a box over any part of the page — its text, with formulas as TeX,
//    goes to the AI; on the desktop a picture of the box goes too.
//  · Highlight text with the mouse or a finger: a small bar offers "Ask AI" and "Explain".
import { useEffect, useRef, useState } from 'react';
import { useT } from '../lib/store';
import { desktop } from '../lib/persist';
import { examLocked } from '../lib/examlock';
import { addImage } from '../lib/aiImages';
import { addAiSel, askAboutSel, isSnipping, MAX_SEL, removeLastAiSel, selCount, setSnipping, textWithTex, useAiSel } from '../lib/aiSel';

const SKIP = '.ai-drawer, .topbar, .statusbar, .mg-snip, .selpop, [data-ai-skip]';

/** Text inside a screen rectangle, in reading order, formulas as $TeX$. */
function textInRect(r: DOMRect): string {
  const hit = (b: DOMRect) => b.width > 0 && b.height > 0 && b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom;
  const items: { s: string; top: number; h: number }[] = [];
  const seenTex = new Set<Element>();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const p = n.parentElement; if (!p || !n.textContent?.trim()) return NodeFilter.FILTER_REJECT;
      if (p.closest(SKIP) || p.closest('script,style,.katex-mathml,input,textarea,select')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const range = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const kx = n.parentElement!.closest('.katex-display, .katex');
    if (kx) {
      if (seenTex.has(kx)) continue;
      const b = kx.getBoundingClientRect();
      if (!hit(b)) continue;
      seenTex.add(kx); items.push({ s: textWithTex(kx), top: b.top, h: b.height }); continue;
    }
    range.selectNodeContents(n);
    const rects = Array.from(range.getClientRects()).filter(hit);
    if (!rects.length) continue;
    const st = getComputedStyle(n.parentElement!); if (st.visibility === 'hidden' || st.opacity === '0') continue;
    items.push({ s: n.textContent!.replace(/\s+/g, ' '), top: rects[0].top, h: rects[0].height });
  }
  let out = '', last: { top: number; h: number } | null = null;
  for (const it of items) {
    if (last && it.top > last.top + Math.max(6, last.h * 0.6)) out = out.replace(/ +$/, '') + '\n';
    else if (out && !/\s$/.test(out) && !/^\s/.test(it.s)) out += ' ';
    out += it.s; last = it;
  }
  return out.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

export default function AiSelect({ openAi }: { openAi: () => void }) {
  const t = useT();
  const { snipping, items } = useAiSel();
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  // areas picked in this round (screen boxes, numbered); they vanish once the page scrolls
  const [done, setDone] = useState<{ id: string; n: number; x: number; y: number; w: number; h: number }[]>([]);
  const [msg, setMsg] = useState('');
  const startCount = useRef(0);
  useEffect(() => { if (snipping) { startCount.current = selCount(); setDone([]); setMsg(''); } }, [snipping]);
  const close = (open: boolean) => { setSnipping(false); setBox(null); setDone([]); if (open && selCount() > startCount.current) openAi(); };
  const [hide, setHide] = useState(false);
  const [pop, setPop] = useState<{ x: number; y: number; text: string } | null>(null);

  // S toggles area selection (not while typing, not in games that use letter keys, not during a Reference run)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (isSnipping() && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); closeRef.current(e.key === 'Enter' || selCount() > startCount.current); return; }
      if (isSnipping() && (e.key === 'Backspace' || (e.key === 'z' && (e.ctrlKey || e.metaKey)))) { e.preventDefault(); e.stopPropagation(); if (selCount() > startCount.current) { removeLastAiSel(); setDone((d) => d.slice(0, -1)); } return; }
      if (e.ctrlKey || e.altKey || e.metaKey || (e.key !== 's' && e.key !== 'S')) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.closest('input, textarea, select, [contenteditable="true"]'))) return;
      if (document.querySelector('[data-keys-own]') || examLocked()) return;
      e.preventDefault(); if (isSnipping()) closeRef.current(true); else { setSnipping(true); setBox(null); setPop(null); }
    };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, []);

  // highlighted text → small bar
  useEffect(() => {
    let tm = 0;
    const check = () => {
      window.clearTimeout(tm);
      tm = window.setTimeout(() => {
        if (isSnipping() || examLocked()) return setPop(null);
        const s = window.getSelection();
        if (!s || s.isCollapsed || !s.rangeCount) return setPop(null);
        const r = s.getRangeAt(0);
        const host = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement) as HTMLElement | null;
        if (!host || host.closest('input, textarea, [contenteditable="true"], .ai-drawer, .selpop, .topbar, .overlay')) return setPop(null);
        const text = textWithTex(r.cloneContents()).trim();
        if (text.length < 2) return setPop(null);
        const rects = Array.from(r.getClientRects()); const b = rects[rects.length - 1] ?? r.getBoundingClientRect();
        const y = b.bottom + 46 > window.innerHeight ? Math.max(8, b.top - 44) : b.bottom + 8;
        setPop({ x: Math.min(Math.max(8, b.left), window.innerWidth - 260), y, text: text.slice(0, 6000) });
      }, 30);
    };
    const hideIt = (e: Event) => { if (!(e.target as HTMLElement | null)?.closest?.('.selpop')) { const s = window.getSelection(); if (!s || s.isCollapsed) setPop(null); } };
    document.addEventListener('mouseup', check); document.addEventListener('touchend', check); document.addEventListener('keyup', check);
    document.addEventListener('mousedown', hideIt); const onScroll = (e: Event) => { const el = e.target as HTMLElement | null; if (el?.closest?.('.ai-drawer, .selpop')) return; setPop(null); };
    document.addEventListener('scroll', onScroll, true);
    return () => { document.removeEventListener('mouseup', check); document.removeEventListener('touchend', check); document.removeEventListener('keyup', check); document.removeEventListener('mousedown', hideIt); document.removeEventListener('scroll', onScroll, true); };
  }, []);

  const finish = async (b: { x0: number; y0: number; x1: number; y1: number }) => {
    const r = new DOMRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0));
    if (r.width < 12 || r.height < 10) { setBox(null); return; }
    const text = textInRect(r);
    let image;
    const d = desktop();
    if (d?.capture) {
      // take the picture without the selection overlay on it
      setHide(true);
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 60))));
      try { const url = await d.capture({ x: r.left, y: r.top, width: r.width, height: r.height }); if (url) image = await addImage(url); } catch { /* text only */ }
      setHide(false);
    }
    setBox(null);
    if (!text && !image) { setMsg(t('Nothing readable there — try a bigger area.', 'Orada okunacak bir şey yok — daha büyük bir alan dene.')); return; }
    if (!addAiSel({ text, image, from: 'area' })) { setMsg(t(`Up to ${MAX_SEL} selections at once.`, `Bir seferde en çok ${MAX_SEL} seçim.`)); return; }
    setMsg(''); setDone((d) => [...d, { id: String(Date.now()), n: selCount(), x: r.left, y: r.top, w: r.width, h: r.height }]);
  };
  const closeRef = useRef(close); closeRef.current = close;
  // the wheel still scrolls the page under the overlay, so areas further down can be picked too
  const wheel = (e: React.WheelEvent) => {
    const under = document.elementsFromPoint(e.clientX, e.clientY).find((x) => !x.closest('.mg-snip'));
    for (let el: Element | null = under ?? null; el; el = el.parentElement) {
      const st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight) { el.scrollBy({ top: e.deltaY, left: e.deltaX }); setDone([]); return; }
    }
    window.scrollBy({ top: e.deltaY }); setDone([]);
  };

  const drag = useRef(false);
  return <>
    {snipping && (
      <div className={`mg-snip ${hide ? 'hide' : ''}`} role="dialog" aria-label={t('Select an area for the AI', 'AI için alan seç')}
        onPointerDown={(e) => { if (e.button > 0) return; e.preventDefault(); (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = true; setBox({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY }); }}
        onPointerMove={(e) => { if (drag.current) setBox((b) => (b ? { ...b, x1: e.clientX, y1: e.clientY } : b)); }}
        onPointerUp={() => { drag.current = false; if (box) void finish(box); }}
        onPointerCancel={() => { drag.current = false; setBox(null); }} onWheel={wheel}>
        <div className="mg-snip-hint" onPointerDown={(e) => e.stopPropagation()}>
          <span>{msg || t('Drag over each part the AI should look at — as many as you like', 'AI’ın bakacağı her yerin üzerinden sürükle — istediğin kadar')}</span>
          <b className="mg-snip-n">{items.length}/{MAX_SEL}</b>
          {items.length > startCount.current && <button onClick={() => { removeLastAiSel(); setDone((d) => d.slice(0, -1)); }} title="Backspace">{t('Undo last', 'Sonuncuyu geri al')}</button>}
          <button className="go" onClick={() => close(true)} title="Enter">{t('Done', 'Bitti')}</button>
          <button onClick={() => close(false)} title="Esc">{t('Close', 'Kapat')}</button>
        </div>
        {done.map((b) => <div key={b.id} className="mg-snip-box done" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}><span>{b.n}</span></div>)}
        {box && <div className="mg-snip-box" style={{ left: Math.min(box.x0, box.x1), top: Math.min(box.y0, box.y1), width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }} />}
      </div>
    )}
    {pop && !snipping && (
      <div className="selpop" style={{ left: pop.x, top: pop.y }} onMouseDown={(e) => e.preventDefault()}>
        <button className="on" onClick={() => { addAiSel({ text: pop.text, from: 'text' }); setPop(null); openAi(); window.getSelection()?.removeAllRanges(); }}><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M8 1.5l1.6 3.9 3.9 1.6-3.9 1.6L8 12.5 6.4 8.6 2.5 7l3.9-1.6z" /></svg>{t('Ask AI', 'AI’a sor')}</button>
        <button onClick={() => { addAiSel({ text: pop.text, from: 'text' }); askAboutSel(t('Explain this.', 'Bunu açıkla.'), t('Explain the selection', 'Seçimi açıkla')); setPop(null); openAi(); window.getSelection()?.removeAllRanges(); }}>{t('Explain', 'Açıkla')}</button>
        <button onClick={() => { addAiSel({ text: pop.text, from: 'text' }); askAboutSel(t('Solve this step by step.', 'Bunu adım adım çöz.'), t('Solve the selection', 'Seçimi çöz')); setPop(null); openAi(); window.getSelection()?.removeAllRanges(); }}>{t('Solve', 'Çöz')}</button>
      </div>
    )}
  </>;
}
