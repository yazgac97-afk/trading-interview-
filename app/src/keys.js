// Central keyboard-shortcut manager: one listener, customisable bindings, conflict detection, import/export,
// a reference panel, and a fixed priority: dialog > text entry > active game > page > global.
import { L, LL, h, clear, store, toast } from './core.js';

// id: [default combo, label, context]   context: global | game | lobby
export const ACTIONS = {
  palette: ['Ctrl+K', ['Command palette', 'Komut paleti'], 'global'],
  sidebar: ['Ctrl+B', ['Toggle sidebar', 'Kenar çubuğunu aç/kapa'], 'global'],
  settings: ['Ctrl+,', ['Settings', 'Ayarlar'], 'global'],
  back: ['Alt+ArrowLeft', ['Navigate back', 'Geri git'], 'global'],
  fwd: ['Alt+ArrowRight', ['Navigate forward', 'İleri git'], 'global'],
  start: ['Ctrl+Enter', ['Start practice on this page', 'Bu sayfadaki alıştırmayı başlat'], 'lobby'],
  fullscreen: ['Ctrl+Shift+F', ['Toggle fullscreen', 'Tam ekran'], 'global'],
  shortcuts: ['?', ['Show keyboard shortcuts', 'Klavye kısayollarını göster'], 'global'],
  dashboard: ['Ctrl+Shift+D', ['Dashboard', 'Kontrol paneli'], 'global'],
  mistakes: ['Ctrl+Shift+E', ['Mistake notebook', 'Hata defteri'], 'global'],
  flashcards: ['Ctrl+Shift+Y', ['Flashcards due', 'Zamanı gelen kartlar'], 'global'],
  ai: ['Ctrl+I', ['Open AI coach', 'AI koçu aç'], 'global'],
  calc: ['Ctrl+J', ['Calculator', 'Hesap makinesi'], 'global'],
  snip: ['S', ['Select an area for the AI chat', 'AI sohbeti için alan seç'], 'global'],
};
const RESERVED = new Set(['Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+A', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+Shift+Z', 'Alt+F4', 'Ctrl+W', 'Ctrl+N', 'Ctrl+T', 'Ctrl+Shift+I', 'F12', 'F11']);
export const binding = (id) => (store.get('keys', {})[id] ?? ACTIONS[id][0]);
export const setBinding = (id, combo) => { const k = store.get('keys', {}); if (combo === ACTIONS[id][0] || combo == null) delete k[id]; else k[id] = combo; store.set('keys', k); };
export const resetBindings = () => store.set('keys', {});
export function exportBindings() { return JSON.stringify({ app: 'quantum-from-zero-keys', v: 1, keys: store.get('keys', {}), gameKeys: store.get('gameKeys', {}) }, null, 1); }
export function importBindings(txt) { const o = JSON.parse(txt); if (o.app !== 'quantum-from-zero-keys') throw new Error(L('Not a shortcut profile.', 'Kısayol profili değil.')); const k = {}; for (const [id, c] of Object.entries(o.keys || {})) if (ACTIONS[id] && typeof c === 'string') k[id] = c; store.set('keys', k); if (o.gameKeys && typeof o.gameKeys === 'object') store.set('gameKeys', o.gameKeys); }
// conflicts: same combo in overlapping contexts, or an OS / editing combo
export function conflicts() { const out = {}; const by = {}; for (const id of Object.keys(ACTIONS)) { const c = binding(id); if (!c) continue; (by[c] = by[c] || []).push(id); }
  for (const [c, ids] of Object.entries(by)) { if (ids.length > 1) for (const id of ids) out[id] = L('Same keys as ', 'Şununla aynı: ') + ids.filter((x) => x !== id).map((x) => LL(ACTIONS[x][1])).join(', '); if (RESERVED.has(c)) for (const id of ids) out[id] = L('Reserved by Windows or text editing', 'Windows ya da metin düzenleme için ayrılmış'); }
  return out; }
// key name, independent of Turkish Q/F, US and UK layouts for letters (uses the physical code as a fallback)
const TRMAP = { 'ı': 'I', 'i': 'I', 'İ': 'I', 'ğ': 'Ğ', 'ü': 'Ü', 'ş': 'Ş', 'ö': 'Ö', 'ç': 'Ç' };
export function comboOf(e, useCode) {
  let k = e.key; if (k === ' ') k = 'Space'; if (k === 'Esc') k = 'Escape';
  if (useCode) { if (/^Key[A-Z]$/.test(e.code)) k = e.code.slice(3); else if (/^Digit\d$/.test(e.code)) k = e.code.slice(5); else if (/^Numpad\d$/.test(e.code)) k = e.code.slice(6); else if (e.code === 'Comma') k = ','; }
  if (k.length === 1) k = TRMAP[k] || k.toUpperCase();
  if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta') return '';
  const shiftMatters = k.length > 1 || /[A-ZĞÜŞÖÇ0-9]/.test(k);
  return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.shiftKey && shiftMatters ? 'Shift+' : '') + (e.altKey ? 'Alt+' : '') + k;
}
const norm = (c) => c.replace(/\+([a-z])$/, (m, x) => '+' + x.toUpperCase());
const typing = (el) => el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(button|checkbox|radio|range|submit)$/i.test(el.type)) || el.tagName === 'SELECT');
let ctx = { game: null, lobby: null }; // set by the app: active game controller / lobby controller
let handlers = {};
export function initKeys(h0) { handlers = h0; }
export const getContext = () => ctx;
export function setContext(c) { ctx = Object.assign({ game: null, lobby: null }, c); }
export function onKey(e) {
  if (e.defaultPrevented) return;
  const c1 = comboOf(e, false), c2 = comboOf(e, true); if (!c1 && !c2) return;
  const dlg = document.querySelector('.dlg,.pal,.modal');
  if (dlg) { if (e.key === 'Escape') { const close = dlg.querySelector('[data-close]'); e.preventDefault(); if (close) close.click(); else dlg.remove(); restoreFocus(); } return; }
  const el = document.activeElement; const inText = typing(el); const inAi = el && el.closest && el.closest('.ai-panel,.ai-dock,.aip');
  for (const id of Object.keys(ACTIONS)) {
    const b = norm(binding(id) || ''); if (!b || (b !== c1 && b !== c2)) continue;
    const [, , scope] = ACTIONS[id];
    if (id === 'snip' && inText && !el.matches('.lb-in,.cc-a input')) return; if (inAi && id !== 'palette' && id !== 'snip') return; // never steal keys from the AI chat input
    if (inText && id !== 'snip' && !/^(Ctrl|Alt|F\d)/.test(b)) return; // plain keys stay with the field (answer entry, search, notes)
    if (scope === 'game' && !ctx.game) continue; if (scope === 'lobby' && !ctx.lobby) continue;
    const fn = handlers[id] || (id.startsWith('pin') ? () => handlers.pin(+id.slice(3)) : null); if (!fn) continue;
    if (e.repeat && !/^(nextTab|prevTab|back|fwd)$/.test(id)) { e.preventDefault(); return; }
    if (fn(e) !== false) { e.preventDefault(); e.stopPropagation(); }
    return;
  }
}
let lastFocus = null;
export const rememberFocus = () => { lastFocus = document.activeElement; };
export const restoreFocus = () => { const f = lastFocus; lastFocus = null; if (f && f.isConnected) setTimeout(() => f.focus({ preventScroll: true }), 0); };
// ---------- dialogs ----------
import { watchMath } from './tex.js';
export function dialog(title, body, actions = []) {
  rememberFocus(); const box = h('div.dlg', { role: 'dialog', 'aria-modal': 'true', onclick: (e) => { if (e.target === box) close(); } });
  const close = () => { box.remove(); restoreFocus(); };
  const acts = h('div.act', actions.map(([lab, fn, cls]) => h('button.btn' + (cls ? '.' + cls : ''), { onclick: () => { close(); fn && fn(); } }, lab)), h('button.btn', { 'data-close': '1', onclick: close }, L('Close', 'Kapat') + ' (Esc)'));
  box.appendChild(h('div', h('button.xbtn.dlg-x', { type: 'button', title: L('Close', 'Kapat'), 'aria-label': L('Close', 'Kapat'), onclick: close }, '✕'), h('h3', title), body, acts)); document.body.appendChild(box); if (body && body.nodeType === 1) watchMath(body);
  setTimeout(() => (box.querySelector('.act .btn.pri') || box.querySelector('input,button:not(.dlg-x)'))?.focus(), 0); return { close, box };
}
export function confirmDlg(title, text, yesLabel, onYes) { return dialog(title, h('div', text), [[yesLabel, onYes, 'pri']]); }
// ---------- reference panel ----------
export function shortcutPanel(gameKeys) {
  const rows = Object.entries(ACTIONS).map(([id, [, lab, sc]]) => h('tr', h('td', LL(lab)), h('td', h('span.kbd', binding(id) || '—')), h('td.dimc', { style: { fontSize: '11px' } }, { global: L('everywhere', 'her yerde'), game: '', lobby: L('topic pages', 'konu sayfaları') }[sc])));
  const ans = [['Enter / Numpad Enter', L('submit the answer; continue after feedback', 'cevabı gönder; geri bildirimden sonra devam')], ['Enter ↵ (boş / empty)', L('skip the question when the box is empty', 'kutu boşken soruyu geç')], ['Esc', L('skip the question / close a dialog', 'soruyu geç / pencereyi kapat')], ['1–9, A–I', L('choose an option (instant in Instant mode)', 'seçenek seç (Anında modunda hemen gönderir)')], ['Y / N, T / F, B / S', L('yes/no, true/false, buy/sell where a game uses them', 'evet/hayır, doğru/yanlış, al/sat (oyun kullanıyorsa)')], ['↑ ↓ ← →', L('move between options, menu items and table rows', 'seçenekler, menü öğeleri ve tablo satırları arasında gez')], ['Tab / Shift+Tab', L('next / previous control', 'sonraki / önceki kontrol')], ['Space', L('activate the focused control', 'odaktaki kontrolü çalıştır')]];
  return dialog(L('Keyboard shortcuts', 'Klavye kısayolları'), h('div', h('table.keys', h('tbody', rows)), h('h3', { style: { marginTop: '12px' } }, L('Answering', 'Cevaplama')), h('table.keys', h('tbody', ans.map(([k, v]) => h('tr', h('td', h('span.kbd', k)), h('td', v))))), gameKeys ? h('div', h('h3', { style: { marginTop: '12px' } }, L('This game', 'Bu oyun')), h('div.note', gameKeys)) : null,
    h('div.note', { style: { marginTop: '8px' } }, L('Change any binding in Settings → Keyboard shortcuts.', 'Her kısayolu Ayarlar → Klavye kısayolları bölümünden değiştirebilirsin.'))));
}
// ---------- binding editor (used by the settings centre) ----------
export function bindingEditor(onChange) {
  const wrap = h('div'); const draw = () => { clear(wrap); const cf = conflicts();
    wrap.appendChild(h('table.keys', h('tbody', Object.entries(ACTIONS).map(([id, [def, lab]]) => { const cap = h('button.btn.sm.kcap', { onclick: () => rec(id, cap) }, binding(id) || '—');
      return h('tr', h('td', LL(lab)), h('td', cap, cf[id] ? h('div.conf', '⚠ ' + cf[id]) : null), h('td', binding(id) !== def ? h('button.btn.sm', { onclick: () => { setBinding(id, null); draw(); onChange && onChange(); } }, L('Default', 'Varsayılan') + ' (' + def + ')') : h('span.dimc', L('default', 'varsayılan')))); })))); };
  const rec = (id, cap) => { cap.classList.add('rec'); cap.textContent = L('Press keys… (Esc cancels, Backspace clears)', 'Tuşlara bas… (Esc iptal, Backspace temizler)');
    const f = (e) => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { done(); return; } if (e.key === 'Backspace') { const k = store.get('keys', {}); k[id] = ''; store.set('keys', k); done(); return; } const c = comboOf(e, false); if (!c) return; setBinding(id, c); done(); };
    const done = () => { window.removeEventListener('keydown', f, true); draw(); onChange && onChange(); }; window.addEventListener('keydown', f, true); };
  draw(); return wrap;
}
export const noteKeys = (t) => toast(t);
