// Keyboard play for every game (3.4.3). One listener around the board:
//   Enter        confirms / goes on: OK in a result box, Next, Continue, Start, Submit, Play again …
//   B or A       Buy        S  Sell        N or P  No Trade / Pass
//   1–9 / A–E    picks the n-th answer card where a game shows answer cards
//   digits       go into the answer or shares box even when it is not focused
// Keys typed in the AI chat (or any box outside the board) never reach the game, and a game's own shortcuts win.
import { useEffect, useRef, type ReactNode } from 'react';

const visible = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).getClientRects().length > 0 && !(el as HTMLButtonElement).disabled;
const pick = (roots: Element[], sel: string) => { for (const r of roots) for (const el of Array.from(r.querySelectorAll(sel))) if (visible(el)) return el as HTMLElement; return null; };
const pickAll = (roots: Element[], sel: string) => roots.flatMap((r) => Array.from(r.querySelectorAll(sel))).filter(visible) as HTMLElement[];
// buttons Enter must never press by itself: ending a test or a round, leaving, deleting
const NO_ENTER = /submit test|testi gönder|teslim|^\W*(end|bitir|finish|quit|çık|sil|delete|reset)\b|end the|turu bitir|testi bitir|sıfırla|reset|how to play|nasıl oynanır|ayarlar|settings|bracket|eşleşme/i;
const ADVANCE = [
  '.o-modal .o-btn.o-primary', '.stage-cover .stage-ok', '[data-enter]', '.coach-card .btn.primary',
  '.o-btn.o-primary', '.sd-submit', '.stage-ok', '[data-go]', '.o-go', '.fr-start', '.sd-start', '.btn.primary',
];
// when no primary button is on screen: Start / Next / Continue / OK / Submit / I'm Ready by their label
const GO_TEXT = /^\W*(start|begin|başla|oyunu başlat|testi başlat|play|oyna|next|sonraki|continue|devam|ok|tamam|submit|gönder|ready|hazırım|i'm ready|new round|yeni tur|sonraki tur)/i;
const NEXT_LINK = /^\W*(next|sonraki|skip|atla|geç)\b/i;
const PREV_LINK = /^\W*(previous|önceki)\b/i;
const TRADE: Record<string, string[]> = {
  buy: ['.o-buy', '.fr-buy'],
  sell: ['.o-sell', '.fr-sell'],
  pass: ['.o-pass', '.mc-pass', '.fr-pass'],
};
const TRADE_BTN = '.o-buy, .o-sell, .o-pass, .fr-buy, .fr-sell, .mc-pass, .o-chipbtn, .mo-bb, .mo-s, .stage-key';

export function GameKeys({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const root = box.current;
      if (!root || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!root.parentElement?.getClientRects().length && !document.querySelector('.stage')) return; // the board is hidden (Rules tab)
      const tgt = e.target as HTMLElement | null;
      // the AI chat, menus, dialogs and every box outside the game keep their keys
      if (tgt?.closest('.ai-drawer, .overlay, .palette, .ref-ask, .g-prac-ask, dialog')) return;
      const stage = document.querySelector('.stage');
      const inGame = !!tgt && (root.contains(tgt) || !!stage?.contains(tgt));
      const editable = !!tgt?.closest('input, textarea, select, [contenteditable="true"]');
      if (editable && !inGame) return;
      let roots: Element[] = [root, ...(stage && !root.contains(stage) ? [stage] : [])];
      const modal = pick(roots, '.o-modal-bg, .o-modal, .stage-cover');
      if (modal) roots = [modal]; // a result box on screen takes every key
      const k = e.key;
      const lettersOk = !editable || (tgt as HTMLInputElement).inputMode === 'numeric' || (tgt as HTMLInputElement).inputMode === 'decimal';

      if (k === 'Enter') {
        if (editable) return; // answer boxes submit themselves
        const onBtn = tgt?.closest('button, a, summary, [role="button"]');
        if (onBtn && !onBtn.matches(TRADE_BTN) && root.contains(onBtn)) return; // a focused button keeps its native Enter
        const ok = (b: HTMLElement) => !NO_ENTER.test(b.textContent || '') && !b.matches('[data-noenter], .sd-stop, .o-buy, .o-sell, .o-pass, .fr-buy, .fr-sell');
        const press = (el: HTMLElement) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur?.(); el.click(); };
        for (const sel of ADVANCE) { const el = pickAll(roots, sel).find(ok); if (el) { press(el); return; } }
        const link = pickAll(roots, '.stage-link').find((b) => NEXT_LINK.test(b.textContent || ''));
        if (link) { press(link); return; }
        const byText = pickAll(roots, 'button').find((b) => ok(b) && GO_TEXT.test(b.textContent || ''));
        if (byText) { press(byText); return; }
        return;
      }
      // buttons that name their own key (data-key="ArrowUp h")
      if (!editable || k.startsWith('Arrow')) {
        const own = pickAll(roots, '[data-key]').find((b) => (b.dataset.key || '').split(' ').some((x) => x === k || (x.length === 1 && x.toLowerCase() === k.toLowerCase())));
        if (own && !editable) { e.preventDefault(); own.click(); return; }
      }
      // ← / → move between questions in tests with a question strip
      if (!editable && (k === 'ArrowRight' || k === 'ArrowLeft')) {
        const l = pickAll(roots, '.stage-link').find((b) => (k === 'ArrowRight' ? NEXT_LINK : PREV_LINK).test(b.textContent || ''));
        if (l) { e.preventDefault(); l.click(); return; }
      }
      // answer cards: 1–9 or A–E press the n-th card
      const cards = pickAll(roots, '.stage-choices .stage-key, .choices > button');
      if (cards.length && !editable) {
        const n = /^[1-9]$/.test(k) ? +k : /^[a-eA-E]$/.test(k) && cards.length <= 5 ? k.toLowerCase().charCodeAt(0) - 96 : 0;
        if (n && n <= cards.length) { e.preventDefault(); cards[n - 1].click(); return; }
      }
      if (lettersOk && k.length === 1) {
        const l = k.toLowerCase();
        const side = l === 'b' || l === 'a' ? 'buy' : l === 's' ? 'sell' : l === 'n' || l === 'p' ? 'pass' : null;
        if (side) {
          const btn = pick(roots, TRADE[side].join(', '));
          if (btn) { e.preventDefault(); btn.click(); return; }
        }
      }
      // digits, minus and the decimal point go into the answer / shares box when nothing is focused
      if (!editable && /^[0-9.,\-−]$/.test(k)) {
        const inp = pick(roots, 'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="search"])') as HTMLInputElement | null;
        if (inp) inp.focus(); // the browser then types the key into it
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <div ref={box} className="game-keys">{children}</div>;
}
