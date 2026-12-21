// Shared in-game hotkeys for every game, so play needs no mouse:
//  • multiple choice: 1–9 or A–E pick the n-th choice; Y/N and T/F pick Yes/No and True/False choices
//  • trading: B buy, S sell, P pass (buttons marked .buy / .sell / .pass)
//  • Enter with nothing focused: the game's main button (Start / Again)
// Keys never fire while you type in a text field or the AI panel. In a number box letters are only used when a
// matching button is on screen and the box does not accept letters (e.g. Fermi answers like 2.5M).
import { loadGameplay } from './gameplay';

const visible = (el: Element) => (el as HTMLElement).offsetParent !== null;
const enabled = (el: Element) => !(el as HTMLButtonElement).disabled;
const WORDS: Record<string, RegExp> = {
  y: /^(yes|evet)\b/i, n: /^(no|hay[ıi]r)\b/i, t: /^(true|do[gğ]ru)\b/i, f: /^(false|yanl[ıi][sş])\b/i,
};

export function handleGameHotkey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return false;
  const gp = loadGameplay();
  const tgt = e.target as HTMLElement | null;
  const tag = tgt?.tagName;
  const inNum = tag === 'INPUT' && tgt!.classList.contains('num') && !tgt!.dataset.letters;
  const typing = (tag === 'INPUT' && !inNum) || tag === 'TEXTAREA' || tag === 'SELECT' || !!tgt?.isContentEditable;
  if (typing) return false;
  if (document.querySelector('.overlay')) return false; // palette, help, watch-and-learn own the keyboard
  // the full-screen play stage (a portal on <body>) owns the keys while a round runs
  const main = document.querySelector('.stage') || document.querySelector('.main'); if (!main) return false;
  const k = e.key.toLowerCase();
  const click = (b: Element | undefined) => { if (!b) return false; e.preventDefault(); (b as HTMLButtonElement).click(); return true; };

  if (gp.instantChoice) {
    const box = [...main.querySelectorAll('.choices, .stage-choices')].find(visible);
    if (box) {
      const btns = [...box.querySelectorAll(':scope > button')].filter((b) => visible(b) && enabled(b));
      if (!inNum && /^[1-9]$/.test(k)) return click(btns[+k - 1]);
      if (!inNum && /^[a-e]$/.test(k) && !WORDS[k]) return click(btns[k.charCodeAt(0) - 97]);
      if (WORDS[k]) { const b = btns.find((x) => WORDS[k].test((x.textContent || '').trim())); if (b) return click(b); }
    }
  }
  if (gp.tradeKeys && (k === 'b' || k === 's' || k === 'p')) {
    const sel = k === 'b' ? '.btn.buy' : k === 's' ? '.btn.sell' : '.btn.pass';
    // games with several markets on screen (ETF) mark each market as a trade scope: the key acts on the selected
    // one only, and does nothing at all while no market is selected
    const scopes = [...main.querySelectorAll('[data-trade-scope]')].filter(visible);
    let root: Element = main;
    if (scopes.length) {
      const chosen = scopes.find((x) => x.getAttribute('data-selected') === '1');
      if (!chosen) { e.preventDefault(); main.dispatchEvent(new CustomEvent('trade-needs-selection')); return true; }
      root = chosen;
    }
    const b = [...root.querySelectorAll(sel)].find((x) => visible(x) && enabled(x));
    if (b) return click(b);
  }
  // Enter with nothing focused presses the game's main button (Start, Again, New scenario…)
  if ((k === 'enter') && (!tgt || tgt === document.body || tgt === document.documentElement) && !main.querySelector('.coach-card')) {
    const b = [...main.querySelectorAll('.board .btn.primary.lg')].find((x) => visible(x) && enabled(x));
    if (b) return click(b);
  }
  return false;
}
