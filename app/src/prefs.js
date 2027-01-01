// Design-system preferences: typography, themes (semantic tokens), interface density and answer-engine options.
// Everything is applied as CSS custom properties on :root, so every component (dialogs, charts, AI chat, KaTeX) follows.
import { store, S, setTheme } from './core.js';

export const THEMES = [['tradermath', ['Classic', 'Klasik']], ['tt-dark', ['Dark orange', 'Koyu turuncu']], ['tt-black', ['Black orange', 'Siyah turuncu']], ['tt-bluegrid', ['Blue grid', 'Mavi ızgara']], ['tt-slate', ['Slate', 'Arduvaz']], ['tt-light', ['Light grey', 'Açık gri']], ['dark', ['Classic dark', 'Klasik koyu']], ['graphite', ['Graphite', 'Grafit']], ['oled', ['Pure black', 'Tam siyah']], ['bbg', ['Black and amber', 'Siyah kehribar']], ['hc', ['High contrast', 'Yüksek kontrast']], ['custom', ['Custom', 'Özel']]];
export const FONTS = {
  ui: [['Inter Variable', 'Inter'], ['Roboto Variable', 'Roboto'], ['IBM Plex Sans Variable', 'IBM Plex Sans'], ['system-ui', 'System']],
  edu: [['IBM Plex Sans Variable', 'IBM Plex Sans'], ['Newsreader Variable', 'Newsreader (serif)'], ['Inter Variable', 'Inter'], ['Roboto Variable', 'Roboto'], ['Georgia', 'Georgia (serif)']],
  mono: [['IBM Plex Mono', 'IBM Plex Mono'], ['JetBrains Mono Variable', 'JetBrains Mono'], ['Cascadia Mono', 'Cascadia Mono (Windows)'], ['Consolas', 'Consolas (Windows)'], ['Roboto Mono', 'Roboto Mono (system)']],
};
export const PREF_DEF = {
  fontUi: 'Inter Variable', fontEdu: 'IBM Plex Sans Variable', fontMono: 'JetBrains Mono Variable',
  fs: 13, qfs: 40, numfs: 32, edufs: 15.5, fw: 400, fwStrong: 560, lh: 1.45,
  custom: { acc: '#FFAA00', bg: '#101215', pn: '#191C20', tx: '#E8EAF0', bd: '#363C44', good: '#24C78B', bad: '#FF5263' },
  chart: 'tt', reduceMotion: false, cardScale: 1,
};
// the TraderMath theme brings its own type defaults (Plex Mono labels/numbers, Newsreader headings) unless the user picked fonts
const TM_DEF = { fontMono: 'IBM Plex Mono', chart: 'tm' };
export const pref = (k) => { const p = store.get('prefs', {}); return p[k] ?? (S.theme === 'tradermath' ? TM_DEF[k] : undefined) ?? PREF_DEF[k]; };
export function setPref(k, v) { const p = store.get('prefs', {}); if (v === undefined) delete p[k]; else p[k] = v; store.set('prefs', p); applyPrefs(); }
export function resetPrefs(keys) { const p = store.get('prefs', {}); for (const k of keys || Object.keys(p)) delete p[k]; store.set('prefs', p); applyPrefs(); }
const CHART = { tm: ['#B11405', '#3A5A8C', '#2F7A46', '#C08A2E', '#6B4FA0', '#2B7F86'], tt: ['#FFAA00', '#338BFF', '#24C78B', '#FF5263', '#a98bff', '#3fd0d4'], cb: ['#E69F00', '#56B4E9', '#009E73', '#D55E00', '#CC79A7', '#0072B2'], mono: ['#e8eaf0', '#a0a8b5', '#6c7480', '#ffaa00', '#4e5560', '#c9ced6'] };
export function applyPrefs() {
  const r = document.documentElement.style; const q = (n) => `'${n}'`;
  const fam = (n, fb) => (n === 'system-ui' || n === 'Georgia' ? n : q(n)) + ',' + fb;
  r.setProperty('--sans', fam(pref('fontUi'), "'Segoe UI',Roboto,system-ui,sans-serif"));
  r.setProperty('--edu', fam(pref('fontEdu'), "'Segoe UI',system-ui,sans-serif"));
  r.setProperty('--mono', fam(pref('fontMono'), "'Cascadia Mono',Consolas,monospace"));
  r.setProperty('--fs', pref('fs') + 'px'); r.setProperty('--q-fs', pref('qfs') + 'px'); r.setProperty('--num-fs', pref('numfs') + 'px'); r.setProperty('--edu-fs', pref('edufs') + 'px');
  r.setProperty('--fw', String(pref('fw'))); r.setProperty('--fw-strong', String(pref('fwStrong'))); r.setProperty('--lh', String(pref('lh'))); r.setProperty('--card-scale', String(pref('cardScale')));
  const c = pref('chart'); (CHART[c] || CHART.tt).forEach((v, i) => r.setProperty('--c' + (i + 1), v));
  document.documentElement.dataset.motion = pref('reduceMotion') ? 'reduce' : 'full';
  if (S.theme === 'custom') { const cu = Object.assign({}, PREF_DEF.custom, pref('custom')); r.setProperty('--acc', cu.acc); r.setProperty('--acc2', cu.acc); r.setProperty('--bg', cu.bg); r.setProperty('--bg2', cu.bg); r.setProperty('--pn', cu.pn); r.setProperty('--pn2', cu.pn); r.setProperty('--tx', cu.tx); r.setProperty('--bd', cu.bd); r.setProperty('--bd2', cu.bd); r.setProperty('--grn', cu.good); r.setProperty('--red', cu.bad); }
  else for (const k of ['--acc', '--acc2', '--bg', '--bg2', '--pn', '--pn2', '--tx', '--bd', '--bd2', '--grn', '--red']) r.removeProperty(k);
}
export function useTheme(t) { setTheme(t); applyPrefs(); }

// ---- answer-engine options (shared by every question/answer game and by flashcards) ----
export const ANS_DEF = { mode: 'enter', inact: 750, autoAdvance: true, autoClear: true, autoFocus: true, showCorrect: true, explainWrong: true, feedback: 250, skipKey: true, sound: false, stats: ['time', 'q', 'c', 'w', 's', 'acc', 'streak', 'rt'], grid: false, layout: 'standard', keypad: 'auto' };
export const ans = (k) => { const a = store.get('answer', {}); return a[k] ?? ANS_DEF[k]; };
export const setAns = (k, v) => { const a = store.get('answer', {}); if (v === undefined) delete a[k]; else a[k] = v; store.set('answer', a); };
