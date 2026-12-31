import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CATEGORIES, GAMES, catById, gameById, type GameMeta } from './catalog';
import { RULES } from './content/rules';
import type { Rules } from './content/types';
import type { B } from './catalog';
import { THEMES, LangCtx, useLang, addResult, clearHistory, loadHistory, loadSettings, saveSettings, useT, type History, type Result, type Settings } from './lib/store';
import { setSound, sfx } from './lib/sound';
import { fmt, fmtAuto, mean } from './lib/util';
import { Check, GameHistoryCtx, LineChart, M, MathText, Seg, Tex, Tiles } from './ui/kit';
import { OrigRules, OrigScoring, TopScores, hasSite } from './orig/Overview';
import { App as CapApp } from '@capacitor/app';
import { installAiProbe, installKeyboardFix } from './lib/mobile';
import iconUrl from './assets/icon.png';
import type { LibNav, LibView } from './library/nav';
import { zoom, useZoom } from './lib/zoom';
import AiSelect from './ui/AiSelect';
import { setSnipping } from './lib/aiSel';
import { applyTypo, DEFAULT_COLS as DEFAULT_COLS_UI, loadBookmarks as loadBm, DENSITIES, applyWorkspace, cycleDensity, deleteWorkspace, saveWorkspace, setUi, togglePanel, togglePin, toggleBookmark, useBookmarks, useUi, type ColId } from './lib/ui';
import { MODES, ModeCtx, withMode, type Mode } from './lib/mode';
import { attemptsVersion, clearAttempts, loadAttempts, stats, subscribeAttempts } from './lib/attempts';
import { loadPrefs, savePrefs } from './lib/store';
import { ContextMenu, Palette, type Cmd, type MenuItem } from './ui/Palette';
import { DiceDefs, TableDefs } from './ui/table';
import { loadNotes } from './library/Notes';
import { HubHead, PracticeHub, MmGamesHub } from './ui/Hubs';
import { WatchLearn } from './ui/WatchLearn';
import { dueCards } from './lib/flashcards';
import { loadGameplay, saveGameplay, useGameplay } from './lib/gameplay';
import { handleGameHotkey } from './lib/hotkeys';
import type { AiCtx, AiHost } from './ui/AiPanel';
import type { SourceRef } from './lib/knowledge';
import { useAi } from './lib/ai';
const AiPanel = lazy(() => import('./ui/AiPanel'));
const FlashcardsPage = lazy(() => import('./library/Flashcards'));
const AiWorkspace = lazy(() => import('./ai/Workspace'));
const Labs = lazy(() => import('./library/Labs'));
const Briefing = lazy(() => import('./ai/Briefing'));
const BtLab = lazy(() => import('./library/IQ').then((m) => ({ default: m.BrainteaserLab })));
const AiSettingsPanel = lazy(() => import('./ui/AiSettings'));
const GameplaySettingsPanel = lazy(() => import('./ui/GameplaySettings'));
import { dailyPlan, typeLabel } from './Analytics';
import { exportAll, importAll, restoreSnapshot, runMigrations, snapshotInfo, storageReport } from './lib/backup';
import FixRoundPage, { startRound } from './FixRound';
import { latestOpenMathMistake, loadRound, skillName } from './lib/fixround';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { PRACTICE_TAG, PracticeCtx, isPracticeLabel, loadPractice, savePractice } from './lib/practice';
import { GameKeys } from './ui/GameKeys';
import { clearActive, collectInterrupted, dailyDiskBackup, desktop, loadNav, mirrorToIdb, recoverFromIdb, saveNav } from './lib/persist';

runMigrations();

const Analytics = lazy(() => import('./Analytics'));
const Appearance = lazy(() => import('./Appearance'));
const Perf = { Index: lazy(() => import('./Performance').then((m) => ({ default: m.IndexPage }))), Plan: lazy(() => import('./Performance').then((m) => ({ default: m.PlanPage }))),
  Mistakes: lazy(() => import('./Performance').then((m) => ({ default: m.MistakesPage }))), Calendar: lazy(() => import('./Performance').then((m) => ({ default: m.CalendarPage }))),
  Records: lazy(() => import('./Performance').then((m) => ({ default: m.RecordsPage }))), Reports: lazy(() => import('./Performance').then((m) => ({ default: m.ReportsPage }))),
  Score: lazy(() => import('./Performance').then((m) => ({ default: m.ScorePanel }))) };
const Formulas = lazy(() => import('./library/Extras').then((m) => ({ default: m.FormulaLibrary })));
const MShort = lazy(() => import('./library/Extras').then((m) => ({ default: m.MentalShortcuts })));

const IQ = lazy(() => import('./library/IQ'));
const Courses = lazy(() => import('./library/Courses'));
const Reading = lazy(() => import('./library/Reading'));
const FirmsHub = lazy(() => import('./ui/FirmsHub'));
const LIB_PAGES = { iq: 'iq', q: 'iq', plans: 'plans', plan: 'plans', courses: 'courses', course: 'courses', lesson: 'courses', read: 'read', article: 'read' } as const;
type LibSection = 'iq' | 'plans' | 'courses' | 'read';
const libSection = (v: View): LibSection | undefined => (LIB_PAGES as Record<string, LibSection>)[v.page];

type Tab = 'play' | 'rules' | 'scoring' | 'top' | 'history';
/** index of "Company Preparation Courses" in courses.json (the Practice page links to it) */
const COMPANY_COURSE = 0;
const SYS_PAGES = ['settings', 'appearance', 'keys', 'workspaces', 'aiprov', 'backup'];
type Simple = 'dash' | 'mmgames' | 'firms' | 'fix' | 'flash' | 'labs' | 'btlab' | 'aiprov' | 'home' | 'progress' | 'settings' | 'bookmarks' | 'daily' | 'favorites' | 'recent' | 'formulas' | 'mshort' | 'mistakes' | 'index' | 'calendar' | 'records' | 'reports' | 'appearance' | 'workspaces' | 'backup' | 'keys';
type AiView = { page: 'ai'; mode?: 'copilot' | 'tutor' | 'interview' | 'generator' | 'reports' | 'curriculum' | 'mistakes' };
type TopSec = 'questions' | 'firms' | 'practice' | 'mm' | 'courses' | 'blog' | 'account';
type View = { page: Simple } | AiView | { page: 'cat'; cat: string } | { page: 'game'; id: string; tab: Tab; mode?: Mode } | { page: 'analytics'; tab?: string } | LibView;

// ---- small drawn glyphs for the categories ----
const G = (d: ReactNode) => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;

/** Consistent stroke icon set (16 px grid, 1.5 px stroke). */
const IC = {
  dash: G(<><rect x="2" y="2" width="5" height="5" /><rect x="9" y="2" width="5" height="5" /><rect x="2" y="9" width="5" height="5" /><rect x="9" y="9" width="5" height="5" /></>),
  play: G(<path d="M5 3l8 5-8 5z" />), plan: G(<><rect x="2.5" y="3" width="11" height="11" rx="1" /><path d="M2.5 6.5h11M5.5 1.5v3M10.5 1.5v3M5 9.5l1.5 1.5L10 8" /></>),
  star: G(<path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3 4.3 13.3l.8-4.1L2 6.3l4.2-.5z" />), clock: G(<><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></>),
  firm: G(<><path d="M2.5 14V4l5-2v12M7.5 14V6.5l6 2V14M1.5 14h13" /><path d="M4.5 6v.01M4.5 9v.01M10 10v.01M10 12v.01" /></>),
  bookmark: G(<path d="M4 2h8v12l-4-3-4 3z" />), sigma: G(<path d="M12 3H4l4.5 5L4 13h8" />), bolt: G(<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z" />),
  chart: G(<><path d="M2 14h12" /><path d="M4 11V7M8 11V3M12 11V8" /></>), trophy: G(<><path d="M5 2.5h6v3.5a3 3 0 01-6 0z" /><path d="M5 4H2.5a2 2 0 002.6 2.4M11 4h2.5a2 2 0 01-2.6 2.4M8 9v2.5M5.5 14h5M6.5 11.5h3V14h-3z" /></>),
  list: G(<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01" />), x: G(<><circle cx="8" cy="8" r="6" /><path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" /></>),
  gauge: G(<><path d="M2.5 11a5.5 5.5 0 1111 0" /><path d="M8 11l3-4" /></>), cal: G(<><rect x="2.5" y="3" width="11" height="11" rx="1" /><path d="M2.5 6.5h11M5.5 1.5v3M10.5 1.5v3M5 9h1M7.5 9h1M10 9h1M5 11.5h1M7.5 11.5h1" /></>),
  replay: G(<><path d="M2.5 8a5.5 5.5 0 105.5-5.5H5" /><path d="M6.5 1L5 2.5 6.5 4" /><path d="M7 6v4l3-2z" /></>), doc: G(<><path d="M4 1.5h5.5l3 3V14.5H4z" /><path d="M9.5 1.5v3h3M6 8h5M6 10.5h5" /></>),
  gear: G(<><circle cx="8" cy="8" r="2.2" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" /></>),
  palette: G(<><path d="M8 2a6 6 0 100 12c1 0 1.3-.8.9-1.5-.6-1 .1-2 1.2-2H12a2 2 0 002-2A6 6 0 008 2z" /><path d="M5 7h.01M7 4.5h.01M10.5 5h.01" /></>),
  layout: G(<><rect x="2" y="2.5" width="12" height="11" rx="1" /><path d="M6 2.5v11M6 7.5h8" /></>), save: G(<><path d="M3 2.5h8l2 2v9H3z" /><path d="M5.5 2.5v3.5h5V2.5M5.5 13.5V9.5h5v4" /></>),
  key: G(<><circle cx="5.5" cy="10.5" r="3" /><path d="M7.6 8.4L13.5 2.5M11.5 4.5l1.5 1.5M10 6l1.2 1.2" /></>),
  spark: G(<><path d="M8 1.5l1.6 3.9 3.9 1.6-3.9 1.6L8 12.5 6.4 8.6 2.5 7l3.9-1.6z" /></>), tutor: G(<><path d="M1.5 6L8 3l6.5 3L8 9z" /><path d="M4 7.3v3.2c1.2 1.2 6.8 1.2 8 0V7.3" /></>),
  mic: G(<><rect x="6" y="1.5" width="4" height="8" rx="2" /><path d="M3.5 7.5a4.5 4.5 0 009 0M8 12v2.5" /></>), wand: G(<><path d="M2.5 13.5l8-8M9 3l1-1.5L11 3l1.5 1L11 5l-1 1.5L9 5 7.5 4z" /></>),
  route: G(<><circle cx="4" cy="12" r="1.8" /><circle cx="12" cy="4" r="1.8" /><path d="M5.8 12H10a2 2 0 000-4H6a2 2 0 010-4h4.2" /></>), flask: G(<><path d="M6 1.5h4M6.5 1.5v4L3 13a1 1 0 00.9 1.5h8.2A1 1 0 0013 13L9.5 5.5v-4" /><path d="M4.5 10h7" /></>),
  cards: G(<><rect x="2" y="3.5" width="9" height="11" rx="1" /><path d="M5 3.5V2.5a1 1 0 011-1h7a1 1 0 011 1v9a1 1 0 01-1 1h-2" /></>), puzzle: G(<path d="M3 3h3.5a1.5 1.5 0 113 0H13v3.5a1.5 1.5 0 110 3V13H9.5a1.5 1.5 0 10-3 0H3V9.5a1.5 1.5 0 100-3z" />),
  queue: G(<><path d="M2.5 4h11M2.5 8h11M2.5 12h7" /><path d="M12 11l2 1.5-2 1.5z" /></>), skill: G(<><path d="M8 2l5.5 3.2v5.6L8 14l-5.5-3.2V5.2z" /><path d="M8 5l2.6 1.5v3L8 11l-2.6-1.5v-3z" /></>),
};
/** Training section names (same eight categories as before). */
const TRAIN_NAME: Record<string, [string, string]> = { prep: ['Interview Questions Trainer', 'Mülakat soruları antrenörü'], mm: ['Market making', 'Piyasa yapıcılık'], mental: ['Mental mathematics', 'Zihinden matematik'], mathtest: ['Mathematical assessments', 'Matematik testleri'], seqprac: ['Sequences', 'Diziler'], seqtest: ['Sequence assessments', 'Dizi testleri'], company: ['Firm assessments', 'Firma testleri'], deriv: ['Derivatives', 'Türevler'], cog: ['Cognitive training', 'Bilişsel antrenman'] };
const CAT_ICON: Record<string, ReactNode> = {
  prep: G(<><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.4 1.6" /><path d="M6.4 1.5h3.2" /></>),
  mm: G(<><path d="M2 4h6M2 7h4M2 10h5" /><path d="M14 6h-5M14 9h-3M14 12h-4" /></>),
  mental: G(<><path d="M3 5h4M5 3v4M9 11h4M10 4l3 3M13 4l-3 3M3 11h4" /></>),
  mathtest: G(<><circle cx="8" cy="9" r="5" /><path d="M8 9V6.5M6.5 2h3" /></>),
  seqprac: G(<><circle cx="3" cy="11" r="1.2" /><circle cx="7" cy="8" r="1.2" /><circle cx="11" cy="5" r="1.2" /></>),
  seqtest: G(<><circle cx="3" cy="11" r="1.2" /><circle cx="7" cy="8" r="1.2" /><path d="M10 9l1.8 1.8L14.5 7" /></>),
  company: G(<><path d="M3 14V3h6v11M9 7h4v7M5 6h2M5 9h2M2 14h12" /></>),
  deriv: G(<><path d="M2 12h6l6-7" /><path d="M2 4v10h12" opacity=".4" /></>),
  cog: G(<><circle cx="4" cy="5" r="1.6" /><circle cx="12" cy="5" r="1.6" /><circle cx="8" cy="12" r="1.6" /><path d="M5.5 5h5M5 6.4l2.2 4.2M11 6.4l-2.2 4.2" /></>),
};
const LIB_ICON: Record<LibSection, ReactNode> = {
  iq: G(<><circle cx="8" cy="8" r="6" /><path d="M6.3 6.2a1.8 1.8 0 113 1.4c-.6.4-1.3.8-1.3 1.6M8 11.3v.2" /></>),
  plans: G(<><path d="M3 3.5h10M3 8h10M3 12.5h6" /><path d="M11.5 11l1.3 1.3L15 10" /></>),
  courses: G(<><path d="M2 4l6-2.5L14 4 8 6.5z" /><path d="M4.5 5.2v4.3c0 1 1.6 2 3.5 2s3.5-1 3.5-2V5.2" /></>),
  read: G(<><path d="M2 3h4.5A1.5 1.5 0 018 4.5V14a1.5 1.5 0 00-1.5-1.5H2zM14 3H9.5A1.5 1.5 0 008 4.5V14a1.5 1.5 0 011.5-1.5H14z" /></>),
};
const SearchIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="7" cy="7" r="5" /><path d="M11 11l3.5 3.5" /></svg>;
const Chevron = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>;

/** Best independent result: a round played with practice help (e.g. ETF basket sums shown) never becomes the best. */
const bestOf = (g: GameMeta, all: Result[]) => { const rs = all.filter((r) => !r.extra?.assisted); return rs.length ? (g.higherIsBetter === false ? Math.min(...rs.map((r) => r.score)) : Math.max(...rs.map((r) => r.score))) : null; };
const ago = (ts: number, tr: boolean) => {
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return tr ? 'bugün' : 'today';
  if (d === 1) return tr ? 'dün' : 'yesterday';
  return tr ? `${d} gün önce` : `${d} days ago`;
};

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  // the place you were last is restored at start-up (a game opens on its setup screen, never mid-run)
  // a saved page that no longer exists (a game or category renamed or removed in an update) is dropped instead of breaking the start-up
  const [stack, setStack] = useState<View[]>(() => { const ok = (v: View) => !!v && typeof v === 'object' && (v.page === 'game' ? !!gameById((v as { id: string }).id) : v.page === 'cat' ? !!catById((v as { cat: string }).cat) : true); const s = (loadNav<View[]>() ?? []).filter(ok); return s.length ? s : [{ page: 'home' }]; });
  useEffect(() => { saveNav(stack); }, [stack]);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const it = collectInterrupted();
    if (it) setNotice(`${gameById(it.g)?.name ?? it.g} · ${new Date(it.ts).toLocaleString()}`);
    recoverFromIdb().then((n) => { if (n) location.reload(); });
    const mirror = () => { mirrorToIdb(); };
    const id = setInterval(mirror, 60_000); window.addEventListener('beforeunload', mirror);
    setTimeout(() => { mirror(); dailyDiskBackup(); }, 4000);
    return () => { clearInterval(id); window.removeEventListener('beforeunload', mirror); };
  }, []);
  const [history, setHistory] = useState<History>(loadHistory);
  const [playKey, setPlayKey] = useState(0);
  const [query, setQuery] = useState('');
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [mnav, setMnav] = useState(false); // phone: the full menu as a drawer
  const [mq, setMq] = useState(''); // phone menu search
  // the drawer covers the ☰ button, so Escape and the ✕ in the drawer close it too (not only Back and the dimmed area)
  useEffect(() => { if (!mnav) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMnav(false); } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); }, [mnav]);
  const [toast, setToastRaw] = useState(''); const toastT = useRef(0);
  const setToast = (m: string) => { setToastRaw(m); window.clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToastRaw(''), 2600); };
  // desktop zoom: show the new level briefly (not for the level restored when the window opens)
  // keys reach the page only if the desktop shell did not already take them (it normally does); then zoom from here
  useEffect(() => { const h = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const op = e.key === '+' || e.key === '=' || e.code === 'NumpadAdd' ? 'in' : e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract' ? 'out' : e.key === '0' || e.code === 'Numpad0' ? 'reset' : null; if (!op) return; e.preventDefault(); e.stopPropagation(); zoom(op); }; window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true); }, []);
  // Ctrl+R / Cmd+R / F5 (and the Refresh buttons) always ask first: the page reloads and the game in progress starts again from its first screen; saved scores, history and settings stay
  const [refreshAsk, setRefreshAsk] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const isR = (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR');
      if (!isR && e.key !== 'F5') return;
      e.preventDefault(); e.stopPropagation(); setRefreshAsk(true);
    };
    const ask = () => setRefreshAsk(true);
    window.addEventListener('keydown', k, true); window.addEventListener('ti:refresh-ask', ask);
    try { if (sessionStorage.getItem('ti.refreshed')) { sessionStorage.removeItem('ti.refreshed'); setToast(loadSettings().lang === 'tr' ? 'Sayfa yenilendi — oyun baştan başladı' : 'Page refreshed — the game started over'); } } catch { /* storage unavailable */ }
    return () => { window.removeEventListener('keydown', k, true); window.removeEventListener('ti:refresh-ask', ask); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const doRefresh = () => { try { sessionStorage.setItem('ti.refreshed', '1'); } catch { /* storage unavailable */ } window.location.reload(); };
  useEffect(() => { const d = desktop(); if (!d?.onZoom) return; const since = Date.now(); return d.onZoom((z) => { if (Date.now() - since > 1500) setToast(`${loadSettings().lang === 'tr' ? 'Yakınlaştırma' : 'Zoom'}: ${Math.round(z * 100)}%`); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const restartArm = useRef(0);
  const ai = useAi();
  // the AI panel reopens by itself only on wide screens; on the phone it would cover the page you opened
  const [aiOpen, setAiOpenRaw] = useState(() => { try { return localStorage.getItem('spreaddesk.v1.aiOpen') === '1' && window.innerWidth > 1100; } catch { return false; } });
  const setAiOpen = (f: boolean | ((o: boolean) => boolean)) => setAiOpenRaw((o) => { const n = typeof f === 'function' ? f(o) : f; try { localStorage.setItem('spreaddesk.v1.aiOpen', n ? '1' : '0'); } catch { /* ignore */ } return n; });
  // drop-down menus (Display, View) close on a click elsewhere or Esc, like any menu
  useEffect(() => {
    const close = (keep?: Node | null) => document.querySelectorAll('details.view-menu[open]').forEach((d) => { if (!keep || !d.contains(keep)) d.removeAttribute('open'); });
    const down = (e: PointerEvent) => close(e.target as Node);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && document.querySelector('details.view-menu[open]')) { close(); e.stopPropagation(); } };
    const click = (e: MouseEvent) => { const b = (e.target as HTMLElement).closest('.view-menu-pop .menu-row'); if (b) close(); };
    document.addEventListener('pointerdown', down); window.addEventListener('keydown', key, true); document.addEventListener('click', click);
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key, true); document.removeEventListener('click', click); };
  }, []);
  // Esc closes the AI panel (it used to stay over the page until its own ✕ was found)
  useEffect(() => { if (!aiOpen) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.overlay, .stage')) { setAiOpen(false); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [aiOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const ui = useUi(); const gp = useGameplay();
  const scaleSeen = useRef(ui.type.scale);
  useEffect(() => { if (desktop()?.zoom || scaleSeen.current === ui.type.scale) return; scaleSeen.current = ui.type.scale; setToast(`${loadSettings().lang === 'tr' ? 'Yakınlaştırma' : 'Zoom'}: ${Math.round(ui.type.scale * 100)}%`); }, [ui.type.scale]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = stack[stack.length - 1];
  useEffect(() => { const on = aiOpen && view.page === 'game'; document.body.classList.toggle('ai-game', on); return () => document.body.classList.remove('ai-game'); }, [aiOpen, view.page]);


  useEffect(() => { document.documentElement.dataset.theme = settings.theme; document.documentElement.lang = settings.lang; saveSettings(settings); setSound(settings.sound); }, [settings]);
  useEffect(() => { document.documentElement.dataset.density = ui.density; applyTypo(ui.type, ui.density); }, [ui.density, ui.type]);
  useEffect(() => { document.documentElement.dataset.felt = ui.table.felt; }, [ui.table.felt]);
  // custom theme: start from a base theme and override CSS variables
  useEffect(() => {
    const st = document.documentElement.style;
    for (const k of Object.keys(ui.customVars)) st.removeProperty(k);
    if (settings.theme === 'custom') { document.documentElement.dataset.theme = ui.customBase; for (const [k, v] of Object.entries(ui.customVars)) st.setProperty(k, v); }
  }, [settings.theme, ui.customBase, ui.customVars]);

  // A new page starts at the top; going back returns to where you were on the previous page.
  const scrolls = useRef<number[]>([]);
  const depth = useRef(stack.length);
  useEffect(() => {
    const el = document.querySelector('.main'); if (!el) return;
    const back_ = stack.length < depth.current; depth.current = stack.length;
    if (back_) { const y = scrolls.current[stack.length - 1] ?? 0; requestAnimationFrame(() => { el.scrollTo(0, y); setTimeout(() => el.scrollTo(0, y), 120); }); }
    else el.scrollTo(0, 0);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const fwd = useRef<View[]>([]);
  const go = useCallback((v: View) => { fwd.current = []; setStack((s) => { scrolls.current[s.length - 1] = document.querySelector('.main')?.scrollTop ?? 0; return [...s, v]; }); }, []);
  const replace = useCallback((v: View) => setStack((s) => [...s.slice(0, -1), v]), []);
  // tabs and sub-menus are recorded in the back history, so the phone's back gesture (and Alt+←) returns to the
  // previous tab; going back and forth between two tabs does not pile up entries
  const switchTab = useCallback((v: View) => setStack((s) => {
    const k = (x: View | undefined) => JSON.stringify(x);
    if (k(s[s.length - 1]) === k(v)) return s;
    if (s.length > 1 && k(s[s.length - 2]) === k(v)) return s.slice(0, -1);
    fwd.current = [];
    return [...s, v];
  }), []);
  const back = useCallback(() => setStack((s) => { if (s.length <= 1) return s; fwd.current = [s[s.length - 1], ...fwd.current].slice(0, 30); return s.slice(0, -1); }), []);
  const forward = useCallback(() => { const v = fwd.current.shift(); if (v) setStack((s) => [...s, v]); }, []);
  const home = () => { fwd.current = []; setStack([{ page: 'home' }]); };
  const root = useCallback((v: View) => { fwd.current = []; setStack([{ page: 'home' }, v]); }, []);
  // games link to a question of the bank (the Interview Questions Trainer review): pushed on top, Back returns to the results
  useEffect(() => { const f = (e: Event) => { const id = (e as CustomEvent<number>).detail; if (typeof id === 'number') go({ page: 'q', id }); }; window.addEventListener('ti-open-question', f); return () => window.removeEventListener('ti-open-question', f); }, [go]);
  // site pages linked from inside the library (Questions → MM games, Firms)
  useEffect(() => { const f = (e: Event) => { const v = (e as CustomEvent<View>).detail; if (v && typeof v === 'object') go(v); }; window.addEventListener('ti-open-page', f); return () => window.removeEventListener('ti-open-page', f); }, [go]);

  // Android back button / back gesture: close what is open on top first, then go to the previous menu, tab or
  // page; on the start page a second back within 2 s closes the app (the first one only says so)
  useEffect(() => installKeyboardFix(), []);
  const [probe, setProbe] = useState('');
  useEffect(() => installAiProbe(setProbe), []);
  const backState = useRef({ palette: false, help: false, ai: false, mnav: false, exitArm: 0 });
  backState.current.mnav = mnav; backState.current.palette = palette; backState.current.help = help; backState.current.ai = aiOpen;
  useEffect(() => {
    let remove: (() => void) | undefined;
    CapApp.addListener('backButton', () => {
      const st = backState.current;
      if (st.mnav) { setMnav(false); return; }
      if (st.palette) { setPalette(false); return; }
      if (st.help) { setHelp(false); return; }
      // any dialog or overlay inside a page closes the way Esc closes it
      const dlg = [...document.querySelectorAll<HTMLElement>('.overlay, [role="dialog"], .modal')].find((e) => e.offsetParent !== null && !e.closest('.ai-drawer'));
      if (dlg) { (document.activeElement as HTMLElement | null)?.blur?.(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return; }
      if (st.ai) { setAiOpen(false); return; }
      setStack((s) => {
        if (s.length > 1) { st.exitArm = 0; return s.slice(0, -1); }
        if (s[0]?.page !== 'home') return [{ page: 'home' }];
        if (Date.now() - st.exitArm < 2000) { void CapApp.exitApp(); return s; }
        st.exitArm = Date.now(); setToast(loadSettings().lang === 'tr' ? 'Çıkmak için tekrar geri' : 'Back again to exit');
        return s;
      });
    }).then((h) => { remove = () => h.remove(); }).catch(() => { /* not on Android */ });
    return () => remove?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const runStart = useRef<Record<string, number>>({});
  const onFinish = useCallback((gameId: string, mode: Mode, r: Omit<Result, 'ts'>) => {
    // session length: from the first recorded answer of this run (or from game start) to the finish
    let dur = 0;
    try { const a = JSON.parse(localStorage.getItem('spreaddesk.v1.active') || 'null'); if (a?.g === gameId && a.ts) dur = (Date.now() - a.ts) / 1000; } catch { /* none */ }
    if (!dur && runStart.current[gameId]) dur = (Date.now() - runStart.current[gameId]) / 1000;
    clearActive(gameId);
    setHistory(addResult(gameId, { ...r, label: withMode(mode, r.label), ts: Date.now(), extra: dur > 0 && dur < 6 * 3600 ? { ...(r.extra ?? {}), dur: Math.round(dur) } : r.extra }));
    runStart.current[gameId] = Date.now();
    sfx.end();
  }, []);


  const lang = settings.lang;
  const t = (en: string, tr: string) => (lang === 'tr' ? tr : en);
  // ---- what the AI coach sees: the module you are in (the page text itself is read when you ask) ----
  const aiCtx = useMemo((): AiCtx => {
    const v = view as { page: string; id?: string | number; c?: number; i?: number; cat?: string; tab?: string; name?: string };
    const PERF = ['analytics', 'index', 'mistakes', 'calendar', 'records', 'reports', 'daily', 'progress'];
    const LIB = ['iq', 'q', 'plans', 'plan', 'courses', 'course', 'lesson', 'read', 'article', 'formulas', 'mshort', 'bookmarks', 'labs', 'btlab', 'flash'];
    if (v.page === 'game') {
      const g = gameById(String(v.id)); let locked = false;
      try { const a = JSON.parse(localStorage.getItem('spreaddesk.v1.active') || 'null'); locked = !!a && a.g === v.id && a.m === 'reference' && Date.now() - a.ts < 20 * 60000 && v.tab === 'play'; } catch { /* none */ }
      return { key: `g:${v.id}`, kind: 'game', title: `${t('Game', 'Oyun')}: ${g?.name ?? v.id}`, gameId: String(v.id), locked };
    }
    if (v.page === 'cat') { const c = CATEGORIES.find((x) => x.id === v.cat); return { key: `cat:${v.cat}`, kind: 'home', title: `${t('Category', 'Kategori')}: ${c ? t(c.name, c.tr) : v.cat}` }; }
    if (LIB.includes(v.page)) return { key: `lib:${v.page}:${v.id ?? v.c ?? ''}:${v.i ?? v.name ?? v.tab ?? ''}`, kind: 'library', libKind: v.page === 'q' || v.page === 'btlab' ? 'question' : v.page === 'lesson' ? 'lesson' : v.page === 'article' ? 'article' : 'other', title: t('Knowledge Center', 'Bilgi Merkezi') };
    if (PERF.includes(v.page)) return { key: `perf:${v.page}`, kind: 'performance', title: t('Performance', 'Performans') };
    if (v.page === 'home' || v.page === 'favorites' || v.page === 'recent') return { key: `home:${v.page}`, kind: 'home', title: t('Dashboard', 'Kontrol paneli') };
    return { key: `sys:${v.page}`, kind: 'system', title: t('System', 'Sistem') };
  }, [view, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const openRef = (r: SourceRef) => {
    if (r.kind === 'question') root({ page: 'q', id: r.id }); else if (r.kind === 'lesson') root({ page: 'lesson', c: r.c, i: r.i }); else if (r.kind === 'article') root({ page: 'article', i: r.i });
    else if (r.kind === 'game') openGame(r.id, undefined, 'rules'); else if (r.kind === 'formula') { try { sessionStorage.setItem('ti.formulaQuery', gameById(r.id.replace(/-\d+$/, ''))?.name ?? ''); } catch { /* ignore */ } root({ page: 'formulas' }); }
    else if (r.kind === 'note') root({ page: 'bookmarks' });
  };
  const aiHost: AiHost = {
    openGame: (id) => openGame(id), openRef, go: (page) => root({ page } as View),
    fullPage: () => { setAiOpen(false); root({ page: 'ai', mode: 'copilot' }); },
    popOut: desktop()?.openWindow ? () => { void desktop()!.openWindow!('window=ai'); setAiOpen(false); } : undefined,
  };
  // a detached AI window asks this window to open things
  useEffect(() => { const h = (e: StorageEvent) => { if (e.key !== 'ti.nav' || !e.newValue) return; try { const m = JSON.parse(e.newValue); if (m.ref) openRef(m.ref); else if (m.game) openGame(m.game); else if (m.page) root({ page: m.page } as View); } catch { /* ignore */ } }; window.addEventListener('storage', h); return () => window.removeEventListener('storage', h); });
  // detached windows read what module this window is on
  useEffect(() => { const id = setTimeout(() => { try { const sub = (document.querySelector('.main h1')?.textContent ?? '').replace(/[☆★]/g, '').trim(); localStorage.setItem('ti.aiCtx', JSON.stringify({ ...aiCtx, sub })); } catch { /* ignore */ } }, 300); return () => clearTimeout(id); }, [aiCtx]);
  const activeCat = view.page === 'cat' ? view.cat : view.page === 'game' ? gameById(view.id)?.cat : undefined;
  // 3.4.0: like the site, a game opens on its overview (Rules) with Play Now; a chosen mode still opens the board
  const openGame = useCallback((id: string, mode?: Mode, tab?: Tab) => { setQuery(''); runStart.current[id] = Date.now(); go({ page: 'game', id, tab: tab ?? (!mode && hasSite(id) ? 'rules' : 'play'), mode }); }, [go]);
  const libNav: LibNav = useMemo(() => ({ go: (v) => go(v), replace: (v) => replace(v), tab: (v) => switchTab(v), openGame: (id) => go({ page: 'game', id, tab: hasSite(id) ? 'rules' : 'play' }), back }), [go, replace, switchTab, back]);
  const sec = libSection(view);
  const libRoot = (v: LibView) => root(v);
  const cycleTab = (d: 1 | -1) => {
    const g = view.page === 'game' ? view : null; if (!g) return;
    const tabs: Tab[] = ['rules', 'scoring', 'top', 'history', 'play']; const i = tabs.indexOf(g.tab);
    switchTab({ ...g, tab: tabs[(i + d + tabs.length) % tabs.length] });
  };
  const toggleFull = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch { /* not allowed here */ } };

  /** A targeted session for a weak question type: mental math types open the custom builder set to that type. */
  const train = useCallback((g: string, k: string) => {
    const [kind, op] = k.split(':');
    if (['mm-int', 'mm-dec', 'mm-frac', 'mm-full', 'mm-custom', 'mt-akuna', 'mt-ao', 'mt-flow', 'mt-flow-hk'].includes(g) && kind) {
      const cur = loadPrefs('mm-custom', {} as Record<string, unknown>);
      const ops = ['+', '-', '×', '÷'].includes(op) ? [op] : ['+', '-', '×', '÷'];
      savePrefs('mm-custom', { ...cur, minutes: 3, format: 'open', count: 0, perQ: 0, penalty: 1, feedback: 'coach',
        custom: { ops, addRange: [10, 999], mulRange: [2, 99], decShare: kind === 'dec' ? 1 : 0, decPlaces: 2, fractions: kind === 'frac', missing: true, percent: kind === 'pct', extras: kind === 'int', negatives: false } });
      savePrefs('mode.mm-custom', { m: 'custom' });
      setStack([{ page: 'home' }, { page: 'game', id: 'mm-custom', tab: 'play', mode: 'custom' }]);
    } else setStack([{ page: 'home' }, { page: 'game', id: g, tab: 'play', mode: 'coach' }]);
  }, []);

  // ---- command palette entries ----
  const cmds: Cmd[] = useMemo(() => {
    const G_ = t('Games', 'Oyunlar'), P_ = t('Go to', 'Git'), A_ = t('Actions', 'Eylemler');
    return [
      ...GAMES.map((g) => ({ id: `g-${g.id}`, label: g.name, sub: lang === 'tr' ? catById(g.cat).tr : catById(g.cat).name, group: G_, run: () => openGame(g.id) })),
      ...GAMES.map((g) => ({ id: `gc-${g.id}`, label: `${g.name} · ${t('Coach mode', 'Koç modu')}`, group: G_, run: () => openGame(g.id, 'coach') })),
      ...ui.pinned.map((id) => gameById(id)).filter(Boolean).map((g) => ({ id: `fav-${g!.id}`, label: g!.name, group: t('Favorites', 'Favoriler'), run: () => openGame(g!.id) })),
      ...GAMES.flatMap((g) => (RULES[g.id]?.formulas ?? []).map((f, i) => ({ id: `f-${g.id}-${i}`, label: `${f.note ? t(f.note[0], f.note[1]) : ''} ${f.tex}`.trim(), sub: `${t('Formula', 'Formül')} · ${g.name}`, group: t('Formulas', 'Formüller'), run: () => root({ page: 'formulas' }) }))),
      { id: 'p-home', label: t('Dashboard', 'Kontrol paneli'), group: P_, keys: 'Alt+H', run: home },
      { id: 'p-daily', label: t('Daily training plan', 'Günlük antrenman planı'), group: P_, keys: 'Alt+P', run: () => root({ page: 'daily' }) },
      { id: 'p-cont', label: t('Continue training', 'Antrenmana devam'), group: P_, keys: 'Alt+C', run: () => { const g = lastGameId(); if (g) openGame(g); else root({ page: 'daily' }); } },
      { id: 'p-fav', label: t('Favorites', 'Favoriler'), group: P_, run: () => root({ page: 'favorites' }) },
      { id: 'p-recent', label: t('Recent games', 'Son oyunlar'), group: P_, run: () => root({ page: 'recent' }) },
      { id: 'p-index', label: t('Performance index and skills', 'Performans endeksi ve beceriler'), group: P_, run: () => root({ page: 'index' }) },
      { id: 'p-mist', label: t('Mistake analysis', 'Hata analizi'), group: P_, keys: 'Alt+M', run: () => root({ page: 'mistakes' }) },
      { id: 'p-cal', label: t('Training calendar', 'Antrenman takvimi'), group: P_, run: () => root({ page: 'calendar' }) },
      { id: 'p-rec', label: t('Personal records', 'Kişisel rekorlar'), group: P_, run: () => root({ page: 'records' }) },
      { id: 'p-rep', label: t('Progress reports and exports', 'İlerleme raporları ve dışa aktarma'), group: P_, run: () => root({ page: 'reports' }) },
      { id: 'p-replay', label: t('Session replay', 'Oturum tekrarı'), group: P_, run: () => root({ page: 'analytics', tab: 'replay' }) },
      { id: 'p-form', label: t('Formula library', 'Formül kütüphanesi'), group: P_, run: () => root({ page: 'formulas' }) },
      { id: 'p-short', label: t('Mental shortcuts', 'Zihinsel kısayollar'), group: P_, run: () => root({ page: 'mshort' }) },
      { id: 'p-theme', label: t('Themes and appearance', 'Temalar ve görünüm'), group: P_, run: () => root({ page: 'appearance' }) },
      { id: 'p-keys', label: t('Keyboard shortcuts', 'Klavye kısayolları'), group: P_, run: () => root({ page: 'keys' }) },
      { id: 'p-backup', label: t('Backup and restore', 'Yedekleme ve geri yükleme'), group: P_, run: () => root({ page: 'backup' }) },
      { id: 'p-labs', label: t('Interactive labs: EV, Bayes, options, Greeks, futures, bonds, market making', 'Etkileşimli laboratuvarlar: BD, Bayes, opsiyon, Greekler, vadeli, tahvil, piyasa yapıcılık'), group: P_, run: () => root({ page: 'labs' }) },
      { id: 'p-btlab', label: t('Brainteaser library and lab', 'Bulmaca kütüphanesi ve laboratuvarı'), group: P_, run: () => root({ page: 'btlab' }) },
      { id: 'p-flash', label: t('Flashcards and learning queue', 'Kartlar ve öğrenme kuyruğu'), group: P_, keys: 'Alt+K', run: () => root({ page: 'flash' }) },
      { id: 'p-aiprov', label: t('AI providers and privacy', 'AI sağlayıcıları ve gizlilik'), group: P_, run: () => root({ page: 'aiprov' }) },
      { id: 'ai-copilot', label: t('AI copilot (full page)', 'AI copilot (tam sayfa)'), group: 'AI', run: () => root({ page: 'ai', mode: 'copilot' }) },
      { id: 'ai-dock', label: t('AI coach on this page', 'Bu sayfada AI koç'), group: 'AI', keys: 'Ctrl+J', run: () => setAiOpen(true) },
      { id: 'ai-snip', label: t('Select an area for the AI', 'AI için alan seç'), group: 'AI', keys: 'S', run: () => setSnipping(true) },
      { id: 'ai-tutor', label: t('AI tutor: teach me a topic', 'AI öğretmen: bana bir konu öğret'), group: 'AI', run: () => root({ page: 'ai', mode: 'tutor' }) },
      { id: 'ai-iv', label: t('AI mock interview', 'AI deneme mülakatı'), group: 'AI', run: () => root({ page: 'ai', mode: 'interview' }) },
      { id: 'ai-gen', label: t('AI question generator', 'AI soru üretici'), group: 'AI', run: () => root({ page: 'ai', mode: 'generator' }) },
      { id: 'ai-cur', label: t('Personalized curriculum', 'Kişisel müfredat'), group: 'AI', run: () => root({ page: 'ai', mode: 'curriculum' }) },
      { id: 'ai-mist', label: t('AI mistake analysis', 'AI hata analizi'), group: 'AI', run: () => root({ page: 'ai', mode: 'mistakes' }) },
      { id: 'ai-rep', label: t('AI study report (weekly / monthly)', 'AI çalışma raporu (haftalık / aylık)'), group: 'AI', run: () => root({ page: 'ai', mode: 'reports' }) },
      ...CATEGORIES.map((c) => ({ id: `c-${c.id}`, label: lang === 'tr' ? c.tr : c.name, group: P_, run: () => root({ page: 'cat', cat: c.id }) })),
      { id: 'p-iq', label: t('Interview questions', 'Mülakat soruları'), group: P_, run: () => root({ page: 'iq', tab: 'cats' }) },
      { id: 'p-plans', label: t('Study plans', 'Çalışma planları'), group: P_, run: () => root({ page: 'plans' }) },
      { id: 'p-courses', label: t('Courses', 'Kurslar'), group: P_, run: () => root({ page: 'courses' }) },
      { id: 'p-read', label: t('Firms and articles', 'Firmalar ve makaleler'), group: P_, run: () => root({ page: 'read', tab: 'profiles' }) },
      { id: 'p-an', label: t('Analytics', 'Analiz'), group: P_, keys: 'Alt+A', run: () => root({ page: 'analytics' }) },
      { id: 'p-bm', label: t('Bookmarks', 'Yer imleri'), group: P_, run: () => root({ page: 'bookmarks' }) },
      { id: 'p-prog', label: t('Progress', 'İlerleme'), group: P_, run: () => root({ page: 'progress' }) },
      { id: 'p-set', label: t('Settings & backup', 'Ayarlar ve yedek'), group: P_, run: () => root({ page: 'settings' }) },
      { id: 'a-lang', label: t('Switch to Türkçe', 'Switch to English'), group: A_, keys: 'Alt+L', run: () => setSettings((s) => ({ ...s, lang: s.lang === 'tr' ? 'en' : 'tr' })) },
      ...THEMES.map((th) => ({ id: `th-${th.id}`, label: `${t('Theme', 'Tema')}: ${t(th.en, th.tr)}`, group: A_, run: () => setSettings((s) => ({ ...s, theme: th.id })) })),
      ...DENSITIES.map((d) => ({ id: `d-${d}`, label: `${t('Density', 'Yoğunluk')}: ${d === 'compact' ? t('compact', 'sıkı') : d === 'normal' ? t('normal', 'normal') : t('comfortable', 'rahat')}`, group: A_, run: () => setUi({ density: d }) })),
      { id: 'a-focus', label: t('Focus mode on/off', 'Odak modu aç/kapat'), group: A_, keys: 'Alt+F', run: () => setUi((u) => ({ focus: !u.focus })) },
      { id: 'a-full', label: t('Full screen on/off', 'Tam ekran aç/kapat'), group: A_, keys: 'F11', run: toggleFull },
      { id: 'a-side', label: t('Collapse / expand sidebar', 'Kenar çubuğunu daralt / genişlet'), group: A_, keys: 'Alt+B', run: () => setUi((u) => ({ sidebarCollapsed: !u.sidebarCollapsed })) },
      { id: 'a-insp', label: t('Game inspector pane on/off', 'Oyun inceleme paneli aç/kapat'), group: A_, run: () => setUi((u) => ({ inspector: !u.inspector })) },
      { id: 'a-help', label: t('Keyboard shortcuts', 'Klavye kısayolları'), group: A_, keys: '?', run: () => setHelp(true) },
      { id: 'a-zin', label: t('Zoom in', 'Yakınlaştır'), group: A_, keys: 'Ctrl++', run: () => zoom('in') },
      { id: 'a-zout', label: t('Zoom out', 'Uzaklaştır'), group: A_, keys: 'Ctrl+−', run: () => zoom('out') },
      { id: 'a-z0', label: t('Zoom to 100%', 'Yakınlaştırmayı %100 yap'), group: A_, keys: 'Ctrl+0', run: () => zoom('reset') },
      ...ui.workspaces.map((w) => ({ id: `w-${w.name}`, label: `${t('Workspace', 'Çalışma alanı')}: ${w.name}`, group: A_, run: () => { const th = applyWorkspace(w.name); if (th) setSettings((s) => ({ ...s, theme: th as Settings['theme'] })); } })),
    ];
  }, [lang, ui.workspaces, ui.pinned, openGame, root]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- in-game hotkeys: choices (1–9, A–E, Y/N, T/F) and trades (B/S/P) ----
  useEffect(() => { const h = (e: KeyboardEvent) => { handleGameHotkey(e); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);

  // ---- keyboard shortcuts (configurable in System → Keyboard shortcuts) ----
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable);
      if (e.key === 'Escape') { if (palette) setPalette(false); else if (help) setHelp(false); else if (ui.focus) setUi({ focus: false }); return; }
      const combo = keyCombo(e); if (!combo) return;
      const act = keyMap()[combo];
      if (!act) { if (!typing && e.key === '/') { e.preventDefault(); setPalette(true); } return; }
      if (typing && !e.altKey && !e.ctrlKey && !e.metaKey) return; // plain keys type into fields
      const g = view.page === 'game' ? view : null;
      const run: Record<string, () => void> = {
        palette: () => setPalette((p) => !p), ai: () => setAiOpen((o) => !o), help: () => setHelp((x) => !x), home, analytics: () => root({ page: 'analytics' }), plan: () => root({ page: 'daily' }), mistakes: () => root({ page: 'mistakes' }),
        continue: continueTraining, back, focus: () => setUi((u) => ({ focus: !u.focus })), sidebar: () => setUi((u) => ({ sidebarCollapsed: !u.sidebarCollapsed })), density: cycleDensity, glayout: () => { const L = ['focus', 'professional', 'terminal'] as const; const n = L[(L.indexOf(loadGameplay().layout) + 1) % 3]; saveGameplay({ layout: n }); setToast(`${t('Game layout', 'Oyun düzeni')}: ${n === 'focus' ? t('Focus', 'Odak') : n === 'terminal' ? 'Terminal' : t('Professional', 'Profesyonel')}`); },
        lang: () => setSettings((s) => ({ ...s, lang: s.lang === 'tr' ? 'en' : 'tr' })),
        tab1: () => g && switchTab({ ...g, tab: 'play' }), tab2: () => g && switchTab({ ...g, tab: 'rules' }), tab3: () => g && switchTab({ ...g, tab: 'history' }), dock: () => g && setUi((u) => ({ rulesDock: !u.rulesDock })),
        forward, settings: () => root({ page: 'settings' }), flash: () => root({ page: 'flash' }),
        search: () => setPalette(true),
        nextTab: () => cycleTab(1), prevTab: () => cycleTab(-1),
        restart: () => { if (!g || g.tab !== 'play') return; const btn = [...document.querySelectorAll('.tabs button')].find((b) => /Restart|Yeniden/.test(b.textContent || '')) as HTMLButtonElement | undefined;
          let active = false; try { const a = JSON.parse(localStorage.getItem('spreaddesk.v1.active') || 'null'); active = !!a && a.g === g.id && a.m === 'reference'; } catch { /* none */ }
          if (active && Date.now() - restartArm.current > 1500) { restartArm.current = Date.now(); setToast(t('Press Ctrl+R again to abandon this Reference run', 'Bu Referans oyunundan çıkmak için Ctrl+R\'ye tekrar basın')); return; }
          restartArm.current = 0; btn?.click(); },
        ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`pin${n}`, () => { const id = ui.pinned[n - 1]; if (id) openGame(id); }])),
      };
      if (run[act]) { e.preventDefault(); run[act](); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [palette, help, ui.focus, ui.pinned, view, back, forward, replace, root, history]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- sidebar resize ----
  const dragging = useRef(false);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (dragging.current) setUi({ sidebarW: Math.min(420, Math.max(180, e.clientX)) }); };
    const up = () => { dragging.current = false; document.body.classList.remove('resizing'); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, []);
  const sideW = ui.sidebarCollapsed ? 52 : ui.sidebarW;
  const bm = useBookmarks();
  const nb = Object.keys(bm).length;
  const dueN = useMemo(() => dueCards().length, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sideOpen, setSideOpen] = useState<string>(() => loadPrefs('side-open', { g: 'train' }).g);
  /** an accordion section of the rail: its heading is a real button, only one section is open, the current one opens itself */
  const sideGroup = (id: string, ico: ReactNode, title: string, here: boolean, body: ReactNode) => {
    const open = (mnav && mq.trim()) || sideOpen === id || (here && sideOpen !== `-${id}`);
    const toggle = () => { const v = open ? `-${id}` : id; setSideOpen(v); savePrefs('side-open', { g: v }); };
    return (<div className={`side-group ${open ? 'open' : ''} ${here ? 'here' : ''}`}>
      {!(mnav && mq.trim()) && <button className="side-head" onClick={() => { if (ui.sidebarCollapsed) setUi({ sidebarCollapsed: false }); toggle(); }} aria-expanded={!!open} title={ui.sidebarCollapsed ? title : undefined}>
        <span className="ico">{ico}</span><span className="lbl">{title}</span><span className="chev" aria-hidden="true">{open ? '▾' : '▸'}</span></button>}
      {open && !ui.sidebarCollapsed && <div className="side-items">{body}</div>}
    </div>);
  };
  const group = (id: string, title: string, body: ReactNode) => (<>
    {!(mnav && mq.trim()) && <h6 className="sec" onClick={() => togglePanel(`side-${id}`)}>{title}<span>{ui.collapsed[`side-${id}`] ? '+' : '−'}</span></h6>}
    {(!ui.collapsed[`side-${id}`] || (mnav && mq.trim())) && body}
  </>);
  const lastGameId = () => { let best = ''; let ts = 0; for (const [g, rs] of Object.entries(history)) { const x = rs[rs.length - 1]?.ts ?? 0; if (x > ts) { ts = x; best = g; } } return best; };
  /** Replay given maths questions in a mental-math review (history is never touched). */
  const retryMath = (qs: { text: string; display: string }[]) => { try { sessionStorage.setItem('ti.pendingReview', JSON.stringify(qs)); } catch { /* ignore */ } setStack([{ page: 'home' }, { page: 'game', id: 'mm-custom', tab: 'play' }]); };
  const continueTraining = () => { const g = lastGameId(); if (g) openGame(g); else root({ page: 'daily' }); };
  const fold = (x: string) => x.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const nav = (active: boolean, ico: ReactNode, label: string, count: ReactNode, onClick: () => void, extra?: ReactNode) => (mnav && mq.trim() && !fold(label).includes(fold(mq.trim())) ? null :
    <button className={`navitem ${active ? 'active' : ''}`} onClick={() => { setMnav(false); onClick(); }} title={ui.sidebarCollapsed ? label : undefined}><span className="ico">{ico}</span><span className="lbl">{label}</span><span className="count">{count}</span>{extra}</button>
  );

  // ---- navigation laid out like tradinginterview.com: six sections across the top, everything personal under "My account" ----
  const topOf = (v: View): TopSec | undefined => {
    if (v.page === 'home') return 'practice';
    if (v.page === 'cat') return v.cat === 'mm' ? 'mm' : 'practice';
    if (v.page === 'game') return gameById(v.id)?.cat === 'mm' ? 'mm' : 'practice';
    if (v.page === 'mmgames') return 'mm';
    if (v.page === 'firms') return 'firms';
    if (v.page === 'iq' || v.page === 'plans' || v.page === 'plan' || v.page === 'q' || v.page === 'btlab') return 'questions';
    if (v.page === 'courses' || v.page === 'course' || v.page === 'lesson') return 'courses';
    if (v.page === 'read') return ['articles', 'videos', 'site'].includes(v.tab) ? 'blog' : 'firms';
    if (v.page === 'article') return undefined; // an article belongs to the section it was opened from
    return 'account';
  };
  const topRef = useRef<TopSec>('practice');
  const tsec: TopSec = topOf(view) ?? topRef.current;
  topRef.current = tsec;
  const TOP: [TopSec, string, () => void][] = [
    ['questions', t('Questions', 'Sorular'), () => libRoot({ page: 'iq', tab: 'cats' })],
    ['firms', t('Firms', 'Firmalar'), () => root({ page: 'firms' })],
    ['practice', t('Practice', 'Pratik'), home],
    ['mm', t('MM Games', 'MM oyunları'), () => root({ page: 'mmgames' })],
    ['courses', t('Courses', 'Kurslar'), () => libRoot({ page: 'courses' })],
    ['blog', t('Blog', 'Blog'), () => libRoot({ page: 'read', tab: 'articles' })],
  ];
  const vt = (view as { tab?: string }).tab;
  const ACCOUNT: [string, [boolean, string, () => void, ReactNode?][]][] = [
    [t('Today', 'Bugün'), [
      [view.page === 'dash', t('Dashboard', 'Kontrol paneli'), () => root({ page: 'dash' })],
      [false, t('Continue', 'Devam et'), continueTraining],
      [view.page === 'daily', t('Daily plan', 'Günlük plan'), () => root({ page: 'daily' })],
      [view.page === 'favorites', t('Favorites', 'Favoriler'), () => root({ page: 'favorites' }), ui.pinned.length || ''],
      [view.page === 'recent', t('Recently played', 'Son oynananlar'), () => root({ page: 'recent' })],
    ]],
    [t('Study tools', 'Çalışma araçları'), [
      [view.page === 'btlab', t('Brainteaser lab', 'Bulmaca laboratuvarı'), () => root({ page: 'btlab' })],
      [view.page === 'flash', t('Flashcards and review queue', 'Kartlar ve tekrar sırası'), () => root({ page: 'flash' }), dueN || ''],
      [view.page === 'formulas', t('Formula library', 'Formül kütüphanesi'), () => root({ page: 'formulas' })],
      [view.page === 'mshort', t('Mental shortcuts', 'Zihinsel kısayollar'), () => root({ page: 'mshort' })],
      [view.page === 'labs', t('Interactive labs', 'Etkileşimli laboratuvarlar'), () => root({ page: 'labs' })],
      [view.page === 'bookmarks', t('Notes and bookmarks', 'Notlar ve yer imleri'), () => root({ page: 'bookmarks' }), nb || ''],
    ]],
    [t('Progress', 'İlerleme'), [
      [view.page === 'analytics' && !vt, t('Analytics', 'Analitik'), () => root({ page: 'analytics' })],
      [view.page === 'mistakes', t('Mistake review', 'Hata tekrarı'), () => root({ page: 'mistakes' })],
      [view.page === 'index', t('Skill map', 'Beceri haritası'), () => root({ page: 'index' })],
      [view.page === 'records', t('Records', 'Rekorlar'), () => root({ page: 'records' })],
      [view.page === 'calendar', t('Calendar', 'Takvim'), () => root({ page: 'calendar' })],
      [view.page === 'analytics' && vt === 'sessions', t('Sessions', 'Oturumlar'), () => root({ page: 'analytics', tab: 'sessions' })],
      [view.page === 'analytics' && vt === 'replay', t('Session replay', 'Oturum tekrarı'), () => root({ page: 'analytics', tab: 'replay' })],
      [view.page === 'reports' || view.page === 'progress', t('Reports', 'Raporlar'), () => root({ page: 'reports' })],
    ]],
    [t('AI coach', 'AI koç'), [
      [view.page === 'ai' && (view.mode ?? 'copilot') === 'copilot', t('Copilot', 'Copilot'), () => root({ page: 'ai', mode: 'copilot' })],
      [view.page === 'ai' && view.mode === 'tutor', t('Tutor', 'Öğretmen'), () => root({ page: 'ai', mode: 'tutor' })],
      [view.page === 'ai' && view.mode === 'interview', t('Interviewer', 'Mülakatçı'), () => root({ page: 'ai', mode: 'interview' })],
      [view.page === 'ai' && view.mode === 'curriculum', t('Personalized curriculum', 'Kişisel müfredat'), () => root({ page: 'ai', mode: 'curriculum' })],
      [view.page === 'ai' && view.mode === 'mistakes', t('AI mistake analysis', 'AI hata analizi'), () => root({ page: 'ai', mode: 'mistakes' })],
      [view.page === 'ai' && view.mode === 'generator', t('AI question generator', 'AI soru üretici'), () => root({ page: 'ai', mode: 'generator' })],
      [view.page === 'ai' && view.mode === 'reports', t('AI study reports', 'AI çalışma raporları'), () => root({ page: 'ai', mode: 'reports' })],
    ]],
    [t('Settings', 'Ayarlar'), [
      [view.page === 'settings', t('General', 'Genel'), () => root({ page: 'settings' })],
      [view.page === 'appearance', t('Themes', 'Temalar'), () => root({ page: 'appearance' })],
      [view.page === 'keys', t('Keyboard shortcuts', 'Klavye kısayolları'), () => root({ page: 'keys' })],
      [view.page === 'workspaces', t('Workspaces', 'Çalışma alanları'), () => root({ page: 'workspaces' })],
      [view.page === 'aiprov', t('AI providers', 'AI sağlayıcıları'), () => root({ page: 'aiprov' })],
      [view.page === 'backup', t('Backup and privacy', 'Yedek ve gizlilik'), () => root({ page: 'backup' })],
      [false, t('Display density', 'Görünüm yoğunluğu'), cycleDensity, ui.density === 'compact' ? t('Compact', 'Sıkı') : ui.density === 'normal' ? t('Balanced', 'Dengeli') : t('Comfortable', 'Rahat')],
      [false, t('Full screen', 'Tam ekran'), toggleFull, 'F11'],
    ]],
  ];
  const LIGHT_THEMES = ['ti', 'tt-light', 'pro-light', 'tt-mono'];
  const baseTheme = settings.theme === 'custom' ? ui.customBase : settings.theme;
  const dark = !LIGHT_THEMES.includes(baseTheme);
  /** the moon / sun of the site: each theme switches to its own light or dark partner; themes without one use Trading Interview light / dark */
  const PAIR: Record<string, Settings['theme']> = { ti: 'ti-dark', 'ti-dark': 'ti', 'tt-light': 'tt-dark', 'tt-dark': 'tt-light', 'tt-mono': 'tt-black', 'tt-black': 'tt-mono', 'pro-light': 'navy', navy: 'pro-light' };
  // site colours for dark themes (tile and company colours switch to their light-on-dark values)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  const toggleDark = () => setSettings({ ...settings, theme: PAIR[settings.theme] ?? (dark ? 'ti' : 'ti-dark') });
  const pickTheme = (id: Settings['theme']) => setSettings({ ...settings, theme: id });
  const themeList = (onPick: (id: Settings['theme']) => void) => (['light', 'dark'] as const).map((grp) => (
    <div key={grp} className="tn-theme-grp">
      <h6>{grp === 'light' ? t('Light themes', 'Açık temalar') : t('Dark themes', 'Koyu temalar')}</h6>
      <div className="tn-theme-grid">{THEMES.filter((th) => th.id !== 'custom' && LIGHT_THEMES.includes(th.id) === (grp === 'light')).map((th) => (
        <button key={th.id} className={`tn-theme-it ${settings.theme === th.id ? 'on' : ''}`} onClick={() => onPick(th.id)} aria-pressed={settings.theme === th.id} title={t(th.en, th.tr)}>
          <span className="tn-theme-sw" style={{ background: th.sw[0] }}><i style={{ background: th.sw[1] }} /><i style={{ background: th.sw[2] }} /><i style={{ background: th.sw[3] }} /></span>
          <span className="tn-theme-nm">{t(th.en, th.tr)}</span>
        </button>))}</div>
    </div>));

  return (
    <LangCtx.Provider value={lang}>
      <div className={`app ${ui.focus ? 'focus' : ''} ${aiOpen ? 'ai-on' : ''} ${view.page === 'game' ? 'in-game' : ''}`} data-glayout={gp.layout} style={{ ['--side-w' as string]: `${sideW}px` }}>
        {refreshAsk && <RefreshAsk inGame={view.page === 'game'} onCancel={() => setRefreshAsk(false)} onOk={doRefresh} />}
        <header className="topbar tnav">
          <div className="tn-brand" onClick={home} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') home(); }} title={t('Practice', 'Pratik')}>
            <span className="tn-logo">TRADING INTERVIEW</span>
            <span className="tn-sub">{t('The interview guide for quants and traders', 'Quant ve trader’lar için mülakat rehberi')}</span>
          </div>
          <nav className="tn-menu" aria-label={t('Main menu', 'Ana menü')}>
            {TOP.map(([k, label, go_]) => <button key={k} className={tsec === k ? 'on' : ''} aria-current={tsec === k ? 'page' : undefined} onClick={go_}>{label}</button>)}
          </nav>
          <div className="tn-tools">
            <button className="tn-icon" onClick={() => setPalette(true)} title={`${t('Search everything', 'Her yerde ara')} (Ctrl+K)`} aria-label={t('Search everything', 'Her yerde ara')}><SearchIcon /></button>
            <div className="tn-lang tn-langseg" role="group" aria-label={t('App language', 'Uygulama dili')}>{(['tr', 'en'] as const).map((l) => <button key={l} className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => setSettings({ ...settings, lang: l })} title={l === 'tr' ? 'Türkçe' : 'English'}>{l.toUpperCase()}</button>)}</div>
            <button className={`tn-ai ${aiOpen ? 'on' : ''}`} onClick={() => setAiOpen((o) => !o)} title={`${t('AI coach on this page', 'Bu sayfada AI koç')} (Ctrl+J)`} aria-pressed={aiOpen}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 1.5l1.6 3.9 3.9 1.6-3.9 1.6L8 12.5 6.4 8.6 2.5 7l3.9-1.6z" /></svg>AI{!ai.enabled && <span className="ai-dot" title={t('switched off', 'kapalı')} />}</button>
            <details className="view-menu tn-acct">
              <summary className={`tn-user ${tsec === 'account' ? 'on' : ''}`} title={t('My account: dashboard, progress, tools, AI and settings', 'Hesabım: kontrol paneli, ilerleme, araçlar, AI ve ayarlar')}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="8" cy="5.5" r="3" /><path d="M2.5 14.5c.8-2.8 3-4.2 5.5-4.2s4.7 1.4 5.5 4.2" /></svg>
                <span>{settings.name?.trim() || t('My account', 'Hesabım')}</span>
              </summary>
              <div className="view-menu-pop tn-acct-pop">{ACCOUNT.map(([gt, items]) => <div key={gt} className="tn-acct-col"><h6>{gt}</h6>{items.map(([on, lb, fn, cnt]) => <button key={lb} className={`menu-row ${on ? 'on' : ''}`} onClick={fn}>{lb}{cnt ? <span className="faint">{cnt}</span> : null}</button>)}</div>)}</div>
            </details>
            {view.page === 'game' && <button className={`tn-icon ${ui.focus ? 'on' : ''}`} onClick={() => setUi((u) => ({ focus: !u.focus }))} title={`${ui.focus ? t('Exit focus mode', 'Odak modundan çık') : t('Enter focus mode', 'Odak moduna gir')} (Alt+F)`} aria-pressed={ui.focus}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M6 2.5v11" /></svg></button>}
            <details className="view-menu tn-theme" onToggle={(e) => { const d = e.currentTarget; if (d.open) { const close = (ev: MouseEvent) => { if (!d.contains(ev.target as Node)) { d.open = false; document.removeEventListener('mousedown', close); } }; document.addEventListener('mousedown', close); } }}>
              <summary className="tn-icon" title={t('Zoom and theme', 'Yakınlaştırma ve tema')} aria-label={t('Zoom and theme', 'Yakınlaştırma ve tema')}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 1.8a6.2 6.2 0 100 12.4c.9 0 1.3-.6 1.3-1.2 0-.8-.7-1-.7-1.8 0-.7.6-1.2 1.3-1.2h1.5a2.8 2.8 0 002.8-2.8C14.2 4.3 11.4 1.8 8 1.8z" /><circle cx="4.8" cy="7.2" r=".9" fill="currentColor" /><circle cx="7" cy="4.6" r=".9" fill="currentColor" /><circle cx="10.2" cy="4.8" r=".9" fill="currentColor" /></svg></summary>
              <div className="view-menu-pop tn-theme-pop">
                <ZoomCtl cls="tn-zoom" label={t('Zoom', 'Yakınlaştırma')} />
                {themeList((id) => pickTheme(id))}
                <button className="menu-row tn-theme-more" onClick={(e) => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; root({ page: 'appearance' }); }}>{t('Custom theme, fonts and colours…', 'Özel tema, yazı tipi ve renkler…')}</button>
              </div>
            </details>
            <button className="tn-icon" onClick={toggleDark} title={dark ? t('Light mode', 'Açık mod') : t('Dark mode', 'Koyu mod')} aria-label={dark ? t('Light mode', 'Açık mod') : t('Dark mode', 'Koyu mod')}>{dark
              ? <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="3" /><path d="M8 1v1.8M8 13.2V15M1 8h1.8M13.2 8H15M3 3l1.3 1.3M11.7 11.7L13 13M3 13l1.3-1.3M11.7 4.3L13 3" /></svg>
              : <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13.5 9.6A5.8 5.8 0 016.4 2.5a5.8 5.8 0 107.1 7.1z" /></svg>}</button>
            <button className="tn-icon tn-burger" onClick={() => setMnav((o) => !o)} aria-label={t('Menu', 'Menü')} aria-expanded={mnav}><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M2.5 4h11M2.5 8h11M2.5 12h11" /></svg></button>
          </div>
          {mnav && <div className="tn-drop" role="dialog" aria-label={t('Menu', 'Menü')}>
            {TOP.map(([k, label, go_]) => <button key={k} className={`tn-drop-item tn-drop-top ${tsec === k ? 'on' : ''}`} onClick={() => { setMnav(false); go_(); }}>{label}</button>)}
            <div className="tn-drop-sep" />
            {ACCOUNT.map(([gt, items]) => <details key={gt} className="tn-drop-group"><summary>{gt}</summary>{items.map(([on, lb, fn, cnt]) => <button key={lb} className={`tn-drop-sub ${on ? 'on' : ''}`} onClick={() => { setMnav(false); fn(); }}>{lb}{cnt ? <span>{cnt}</span> : null}</button>)}</details>)}
            <ZoomCtl cls="tn-zoom tn-drop-zoom" label={t('Zoom', 'Yakınlaştırma')} />
            <div className="tn-drop-lang" role="group" aria-label={t('App language', 'Uygulama dili')}><span>{t('Language', 'Dil')}</span>{(['tr', 'en'] as const).map((l) => <button key={l} className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => setSettings({ ...settings, lang: l })}>{l === 'tr' ? 'Türkçe' : 'English'}</button>)}</div>
            <details className="tn-drop-group tn-drop-theme"><summary>{t('Theme', 'Tema')}</summary><div className="tn-drop-themes">{themeList((id) => pickTheme(id))}</div></details>
            <div className="tn-drop-sep" />
            <div className="tn-drop-row">
              <button className="tn-drop-item" onClick={() => { setMnav(false); setPalette(true); }}>{t('Search', 'Ara')}</button>
              <button className="tn-drop-item" onClick={() => { setMnav(false); setRefreshAsk(true); }}>{t('Refresh', 'Yenile')}</button>
              <button className="tn-drop-item" onClick={toggleDark}>{dark ? t('Light mode', 'Açık mod') : t('Dark mode', 'Koyu mod')}</button>
              <button className="tn-drop-item" onClick={() => setSettings({ ...settings, lang: lang === 'tr' ? 'en' : 'tr' })}>{lang === 'tr' ? 'English' : 'Türkçe'}</button>
            </div>
          </div>}
        </header>
        <div className="body">
          {mnav && <div className="mnav-scrim" onClick={() => setMnav(false)} />}
          <main className="main">
            <ErrorBoundary resetKey={JSON.stringify(view)} lang={lang} onHome={home}>
            {stack.length > 1 && <button className="page-back" onClick={back} aria-label={t('Back', 'Geri')} title={`${t('Back', 'Geri')} (Alt+←)`}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M13 8H3M7 4L3 8l4 4" /></svg></button>}
            {notice && <div className="banner warn" style={{ marginBottom: 12 }}>{t('The app was closed during a session. It is kept as an interrupted session; no extra time was added to the test.', 'Uygulama bir oturum sırasında kapandı. Oturum yarıda kalmış olarak saklandı; teste ek süre verilmedi.')} <span className="muted">{notice}</span> <button className="btn sm ghost" onClick={() => setNotice(null)}>×</button></div>}
            {view.page === 'home' && <PracticeHub history={history} open={(id) => openGame(id)} openQuestions={() => libRoot({ page: 'iq', tab: 'cats' })} openCompanyCourse={() => { const c = COMPANY_COURSE; if (c >= 0) libRoot({ page: 'course', c }); else libRoot({ page: 'courses' }); }} openDash={() => root({ page: 'dash' })} />}
            {view.page === 'mmgames' && <MmGamesHub history={history} open={(id) => openGame(id)} />}
            {view.page === 'firms' && <Suspense fallback={<div className="muted">{t('Loading…', 'Yükleniyor…')}</div>}><FirmsHub openArticle={(i) => go({ page: 'article', i })} openRead={(tab) => libRoot({ page: 'read', tab })} /></Suspense>}
            {view.page === 'dash' && <HubHead eyebrow={t('My account', 'Hesabım')} title={t('Dashboard', 'Kontrol paneli')} lead={t('Your daily plan, review queue and progress in one place', 'Günlük planın, tekrar sıran ve ilerlemen tek yerde')} />}
            {view.page === 'dash' && <Home history={history} query={query} open={openGame} openLib={libRoot} openAnalytics={() => root({ page: 'analytics' })} openPage={(p) => p === 'curriculum' ? root({ page: 'ai', mode: 'curriculum' }) : p === 'fix' ? go({ page: 'fix' }) : root({ page: p } as View)} openDue={(ids) => go({ page: 'q', id: ids[0], list: ids, session: true })} />}
            {view.page === 'fix' && <FixRoundPage openMistake={(key) => { try { sessionStorage.setItem('ti.openMistake', key); } catch { /* ignore */ } go({ page: 'mistakes' }); }} done={() => root({ page: 'home' })} />}
            {view.page === 'cat' && <CategoryPage key={view.cat} cat={view.cat} history={history} open={openGame} />}
            {view.page === 'game' && (
              <>
                <GamePage
                  key={view.id}
                  meta={gameById(view.id)!} tab={view.tab} setTab={(tab) => switchTab({ ...view, tab })} history={history[view.id] || []} initialMode={view.mode}
                  playKey={playKey} restart={() => setPlayKey((k) => k + 1)} onFinish={(m, r) => onFinish(view.id, m, r)}
                  onClear={() => { clearHistory(view.id); clearAttempts(view.id); setHistory(loadHistory()); }}
                  openCat={(cat) => root({ page: 'cat', cat })} openBrowse={() => (gameById(view.id)?.cat === 'mm' ? root({ page: 'mmgames' }) : home())}
                  openAi={() => setAiOpen(true)} openAnalytics={() => root({ page: 'analytics' })}
                />
              </>
            )}
            {view.page === 'progress' && <Progress history={history} open={(id) => go({ page: 'game', id, tab: 'history' })} />}
            {view.page === 'analytics' && (
              <Suspense fallback={<div className="muted">{t('Loading…', 'Yükleniyor…')}</div>}>
                <Analytics key={(view as { tab?: string }).tab ?? 'o'} initialTab={(view as { tab?: string }).tab} history={history} openGame={(id) => openGame(id)} train={train} retryMath={retryMath} openDue={(ids) => go({ page: 'q', id: ids[0], list: ids, session: true })} />
              </Suspense>
            )}
            {view.page === 'bookmarks' && <BookmarksPage open={(k) => {
              const [kind, a, b] = k.split(':');
              if (kind === 'q') go({ page: 'q', id: +a }); else if (kind === 'l') go({ page: 'lesson', c: +a, i: +b }); else if (kind === 'a') go({ page: 'article', i: +a }); else if (kind === 'g') openGame(a);
            }} />}
            {sec && (
              <Suspense fallback={<div className="muted">{t('Loading…', 'Yükleniyor…')}</div>}>
                {(sec === 'iq' || sec === 'plans') && <IQ view={view as LibView} nav={libNav} />}
                {sec === 'courses' && <Courses view={view as LibView} nav={libNav} />}
                {sec === 'read' && <Reading view={view as LibView} nav={libNav} />}
              </Suspense>
            )}
            {SYS_PAGES.includes(view.page) && <div className="sys-tabs" role="tablist" aria-label={t('Settings sections', 'Ayar bölümleri')}>
              {([['settings', t('General', 'Genel')], ['appearance', t('Themes', 'Temalar')], ['keys', t('Keyboard shortcuts', 'Klavye kısayolları')], ['workspaces', t('Workspaces', 'Çalışma alanları')], ['aiprov', t('AI providers', 'AI sağlayıcıları')], ['backup', t('Backup and privacy', 'Yedek ve gizlilik')]] as [Simple, string][]).map(([pg, lb]) =>
                <button key={pg} role="tab" aria-selected={view.page === pg} className={view.page === pg ? 'on' : ''} onClick={() => replace({ page: pg })}>{lb}</button>)}
            </div>}
            {view.page === 'settings' && <SettingsPage section="general" settings={settings} setSettings={setSettings} onImported={() => setHistory(loadHistory())} openPage={(p) => root({ page: p } as View)} />}
            {view.page === 'workspaces' && <SettingsPage section="workspaces" settings={settings} setSettings={setSettings} onImported={() => setHistory(loadHistory())} openPage={(p) => root({ page: p } as View)} />}
            {view.page === 'backup' && <SettingsPage section="backup" settings={settings} setSettings={setSettings} onImported={() => setHistory(loadHistory())} openPage={(p) => root({ page: p } as View)} />}
            {view.page === 'keys' && <KeysPage />}
            {view.page === 'favorites' && <FavoritesPage history={history} open={openGame} />}
            {view.page === 'recent' && <RecentPage history={history} open={openGame} />}
            <Suspense fallback={<div className="muted">{t('Loading…', 'Yükleniyor…')}</div>}>
              {view.page === 'appearance' && <Appearance settings={settings} setSettings={setSettings} />}
              {view.page === 'index' && <Perf.Index history={history} />}
              {view.page === 'daily' && <Perf.Plan history={history} openGame={openGame} train={train} openDue={(ids) => go({ page: 'q', id: ids[0], list: ids, session: true })} openCourse={(c) => go({ page: 'course', c } as LibView)} />}
              {view.page === 'mistakes' && <Perf.Mistakes train={train} retryMath={retryMath} startFix={(a) => { startRound(a); go({ page: 'fix' }); }} />}
              {view.page === 'calendar' && <Perf.Calendar history={history} />}
              {view.page === 'records' && <Perf.Records history={history} openGame={openGame} />}
              {view.page === 'reports' && <Perf.Reports history={history} />}
              {view.page === 'flash' && <FlashcardsPage />}
              {view.page === 'labs' && <Labs />}
              {view.page === 'aiprov' && <div className="col"><h1>{t('AI providers', 'AI sağlayıcıları')}</h1><AiSettingsPanel /></div>}
              {view.page === 'btlab' && <BtLab openQuestion={(id) => go({ page: 'q', id })} openLesson={(v) => go(v as View)} openFlash={() => go({ page: 'flash' })} askAi={(p) => { try { sessionStorage.setItem('ti.aiPrompt', p); } catch { /* ignore */ } setAiOpen(true); window.dispatchEvent(new Event('ti-ai-prompt')); }} />}
              {view.page === 'ai' && <AiWorkspace tab={view.mode ?? 'copilot'} setTab={(m) => switchTab({ page: 'ai', mode: m })} ctx={{ key: 'ai-ws', kind: 'home', title: t('AI workspace', 'AI çalışma alanı') }} history={history} lang={lang} host={aiHost} openSettings={() => root({ page: 'aiprov' })} retryMath={retryMath} />}
              {view.page === 'formulas' && <Formulas openGame={openGame} />}
              {view.page === 'mshort' && <MShort practise={() => openGame('mm-full', 'coach')} />}
            </Suspense>
            </ErrorBoundary>
          </main>
        </div>
        <TableDefs /><DiceDefs />
        <AiSelect openAi={() => setAiOpen(true)} />
        {aiOpen && view.page !== 'ai' && <Suspense fallback={null}><AiPanel ctx={aiCtx} history={history} lang={lang} onClose={() => setAiOpen(false)} openSettings={() => root({ page: 'aiprov' })} host={aiHost} /></Suspense>}
        {probe && <div className="probe-line" role="status">{probe}</div>}
        {toast && <div className="toast" role="status">{toast}</div>}
        <StatusBar history={history} view={view} />
        <Palette open={palette} onClose={() => setPalette(false)} cmds={cmds}
          openQuestion={(id) => root({ page: 'q', id })} openLesson={(c, i) => root({ page: 'lesson', c, i })} openArticle={(i) => root({ page: 'article', i })} askAi={(q) => { try { sessionStorage.setItem('ti.aiPrompt', q); } catch { /* ignore */ } setAiOpen(true); window.dispatchEvent(new Event('ti-ai-prompt')); }} />
        {help && <ShortcutHelp onClose={() => setHelp(false)} />}
      </div>
    </LangCtx.Provider>
  );
}

function ShortcutHelp({ onClose }: { onClose: () => void }) {
  const t = useT();
  const about = t('Every practice game from the site, rebuilt to run offline. Each game has its rules, tricks and your history one tab away.', 'Sitedeki tüm pratik oyunları, çevrimdışı çalışacak şekilde yeniden yazıldı. Her oyunun kuralları, taktikleri ve geçmişiniz bir sekme uzakta.');
  const rows: [string, string][] = [
    ['Ctrl/⌘ K  ·  /', t('Command palette: search games, questions, lessons, articles, commands', 'Komut paleti: oyun, soru, ders, makale, komut ara')],
    ['?', t('This list', 'Bu liste')],
    ['Alt H', t('All games', 'Tüm oyunlar')], ['Alt A', t('Analytics', 'Analiz')], ['Alt ←', t('Back', 'Geri')],
    ['Alt 1 / 2 / 3', t('In a game: Play / Rules / History tab', 'Oyunda: Oyna / Kurallar / Geçmiş sekmesi')],
    ['Alt R', t('In a game: rules docked next to the game', 'Oyunda: kurallar oyunun yanında')],
    ['Alt F', t('Focus mode (hides everything but the work)', 'Odak modu (iş dışındaki her şeyi gizler)')], ['F11', t('Full screen', 'Tam ekran')],
    ['Alt B', t('Collapse / expand sidebar', 'Kenar çubuğunu daralt / genişlet')], ['Alt D', t('Cycle density', 'Yoğunluğu değiştir')], ['Alt L', t('English / Türkçe', 'English / Türkçe')],
    ['Enter', t('Submit an answer; on a coach card, go to the next question', 'Cevabı gönder; koç kartında sonraki soruya geç')],
    ['1 – 4', t('Pick a multiple-choice answer', 'Çoktan seçmeli şık seç')], ['Esc', t('Close a dialog, leave focus mode', 'Pencereyi kapat, odak modundan çık')],
    [t('Right-click', 'Sağ tık'), t('Context menu on game rows and column headers', 'Oyun satırları ve sütun başlıklarında bağlam menüsü')],
  ];
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="dialog" role="dialog" aria-label={t('Keyboard shortcuts', 'Klavye kısayolları')} onMouseDown={(e) => e.stopPropagation()}>
        <div className="panel-h">{t('Keyboard shortcuts', 'Klavye kısayolları')}<button className="btn sm ghost" onClick={onClose}>×</button></div>
        <p className="muted" style={{ margin: '0 0 8px', maxWidth: 640 }}>{about}</p>
        <table className="t dense"><tbody>{rows.map(([k, d]) => <tr key={k}><td style={{ whiteSpace: 'nowrap' }}><kbd>{k}</kbd></td><td>{d}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}

function BookmarksPage({ open }: { open: (k: string) => void }) {
  const t = useT();
  const bm = useBookmarks();
  const rows = Object.entries(bm).sort((a, b) => b[1].ts - a[1].ts);
  const notes = Object.entries(loadNotes()).sort((a, b) => b[1].ts - a[1].ts);
  const kindName = (k: string) => ({ q: t('Question', 'Soru'), l: t('Lesson', 'Ders'), a: t('Article', 'Makale'), g: t('Game', 'Oyun') } as Record<string, string>)[k.split(':')[0]] ?? '';
  return (
    <div className="col">
      <h1>{t('Bookmarks', 'Yer imleri')}</h1>
      {!rows.length && <div className="banner info">{t('Nothing bookmarked yet. Use the ☆ button on a question, lesson, article or game.', 'Henüz yer imi yok. Soru, ders, makale veya oyundaki ☆ düğmesini kullanın.')}</div>}
      {rows.length > 0 && <div className="panel" style={{ padding: 0 }}><table className="t dense">
        <thead><tr><th>{t('Type', 'Tür')}</th><th>{t('Title', 'Başlık')}</th><th>{t('Added', 'Eklendi')}</th><th /></tr></thead>
        <tbody>{rows.map(([k, v]) => <tr key={k} className="click" onClick={() => open(k)}><td className="muted">{kindName(k)}</td><td>{v.t}</td><td className="muted">{new Date(v.ts).toLocaleDateString()}</td><td className="r"><button className="btn sm ghost" onClick={(e) => { e.stopPropagation(); toggleBookmark(k, v.t); }}>{t('Remove', 'Kaldır')}</button></td></tr>)}</tbody>
      </table></div>}
      {notes.length > 0 && <><h2>{t('My notes and highlights', 'Notlarım ve vurgularım')}</h2>
      <div className="panel" style={{ padding: 0 }}><table className="t dense">
        <thead><tr><th>{t('Type', 'Tür')}</th><th>{t('Title', 'Başlık')}</th><th>{t('Note', 'Not')}</th><th className="r">{t('Highlights', 'Vurgu')}</th><th>{t('Updated', 'Güncellendi')}</th></tr></thead>
        <tbody>{notes.map(([k, v]) => <tr key={k} className="click" onClick={() => open(k)}><td className="muted">{kindName(k)}</td><td>{v.title}</td><td className="muted" style={{ maxWidth: 420, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.text}</td><td className="r mono">{v.hl.length}</td><td className="muted">{new Date(v.ts).toLocaleDateString()}</td></tr>)}</tbody>
      </table></div></>}
    </div>
  );
}

/** TT-style status bar: connection (offline, local data), what is open, mode, answers today, clock. */
/** − 100% + zoom buttons: status bar (desktop), the theme/view menu and the phone menu. */
function ZoomCtl({ cls = 'sb-zoom', label }: { cls?: string; label?: string }) {
  const t = useT(); const { z, min, max } = useZoom();
  return (
    <span className={cls} role="group" aria-label={t('Zoom', 'Yakınlaştırma')}>
      {label && <span className="zoom-lab">{label}</span>}
      <button onClick={() => zoom('out')} disabled={z <= min + 1e-3} title={t('Zoom out (Ctrl −)', 'Uzaklaştır (Ctrl −)')} aria-label={t('Zoom out', 'Uzaklaştır')}>−</button>
      <button className="sb-zoom-v" onClick={() => zoom('reset')} title={t('Back to 100% (Ctrl 0)', '%100’e döndür (Ctrl 0)')}>{Math.round(z * 100)}%</button>
      <button onClick={() => zoom('in')} disabled={z >= max - 1e-3} title={t('Zoom in (Ctrl +)', 'Yakınlaştır (Ctrl +)')} aria-label={t('Zoom in', 'Yakınlaştır')}>+</button>
    </span>
  );
}

function StatusBar({ history, view }: { history: History; view: View }) {
  const aiOn = useAi().enabled;
  const t = useT(); const ui = useUi();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  const today = Object.values(history).flat().filter((r) => Date.now() - r.ts < 86400000).length;
  const where = view.page === 'game' ? gameById(view.id)?.name : view.page === 'cat' ? catById(view.cat).name : view.page === 'progress' ? t('Progress', 'İlerleme') : view.page === 'settings' ? t('Settings', 'Ayarlar') : view.page === 'analytics' ? t('Analytics', 'Analiz') : view.page === 'bookmarks' ? t('Bookmarks', 'Yer imleri') : libSection(view) ? ({ iq: t('Interview questions', 'Mülakat soruları'), plans: t('Study plans', 'Çalışma planları'), courses: t('Courses', 'Kurslar'), read: ['articles', 'videos', 'site'].includes((view as { tab?: string }).tab ?? '') ? 'Blog' : t('Firms library', 'Firma kütüphanesi') } as Record<LibSection, string>)[libSection(view)!] : view.page === 'home' ? t('Practice', 'Pratik') : view.page === 'mmgames' ? t('MM Games', 'MM oyunları') : view.page === 'firms' ? t('Firms', 'Firmalar') : view.page === 'dash' ? t('Dashboard', 'Kontrol paneli') : t('All games', 'Tüm oyunlar');
  return (
    <footer className="statusbar">
      <span><i className="dot" />{t('Offline · data on this device', 'Çevrimdışı · veriler bu cihazda')}{aiOn ? t(' · AI coach on request', ' · AI koç istek üzerine') : ''}</span>
      <span className="hide-m">{where}</span>
      <span className="sp" />
      <span className="hide-m faint">{t('Density', 'Yoğunluk')}: {ui.density === 'compact' ? t('compact', 'sıkı') : ui.density === 'normal' ? t('balanced', 'dengeli') : t('comfortable', 'rahat')} · {t('Ctrl K search · ? shortcuts', 'Ctrl K arama · ? kısayollar')}</span>
      <span className="hide-m">{t('Runs today', 'Bugünkü oyun')}: {today}</span>
      {desktop()?.zoom && <ZoomCtl />}
      <span className="mono">{now.toLocaleTimeString('en-GB')}</span>
    </footer>
  );
}

const COLS: Record<ColId, { en: string; tr: string; w: string; r?: boolean }> = {
  name: { en: 'Game', tr: 'Oyun', w: 'minmax(200px, 2.2fr)' }, trains: { en: 'What it trains', tr: 'Neyi çalıştırır', w: 'minmax(160px, 2.4fr)' },
  length: { en: 'Length', tr: 'Süre', w: '110px' }, runs: { en: 'Runs', tr: 'Oyun', w: '56px', r: true }, best: { en: 'Your best', tr: 'En iyiniz', w: '84px', r: true },
  avg: { en: 'Average', tr: 'Ortalama', w: '84px', r: true }, last: { en: 'Last', tr: 'Son', w: '76px', r: true }, lastPlayed: { en: 'Last played', tr: 'Son oynama', w: '96px', r: true },
  cat: { en: 'Category', tr: 'Kategori', w: '150px' },
};

/** One category as a watchlist: each game is a row, like an instrument on a trading screen.
 *  Columns can be shown/hidden and dragged into a new order (saved); right-click a row for actions. */
function Watchlist({ catId, games, history, open, showHead = true, title, onHover }: { catId: string; games: GameMeta[]; history: History; open: (id: string, mode?: Mode, tab?: Tab) => void; showHead?: boolean; title?: string; onHover?: (id: string) => void }) {
  const t = useT(); const lang = useLang(); const ui = useUi();
  const c = catId === 'pinned' ? null : catById(catId);
  const played = games.filter((g) => history[g.id]?.length).length;
  const [menu, setMenu] = useState<{ at: { x: number; y: number }; items: MenuItem[] } | null>(null);
  const [drag, setDrag] = useState<ColId | null>(null);
  const cols = ui.wlCols.filter((x) => x.on).map((x) => x.id);
  const grid = `${cols.map((id) => COLS[id].w).join(' ')} 30px`;
  const colMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenu({ at: { x: e.clientX, y: e.clientY }, items: [
      ...ui.wlCols.map((x) => ({ label: t(COLS[x.id].en, COLS[x.id].tr), checked: x.on, disabled: x.id === 'name', run: () => setUi((u) => ({ wlCols: u.wlCols.map((y) => (y.id === x.id ? { ...y, on: !y.on } : y)) })) })),
      { sep: true, label: '' }, { label: t('Reset columns', 'Sütunları sıfırla'), run: () => setUi({ wlCols: DEFAULT_COLS_UI }) },
    ] });
  };
  const rowMenu = (e: React.MouseEvent, g: GameMeta) => {
    e.preventDefault();
    setMenu({ at: { x: e.clientX, y: e.clientY }, items: [
      { label: t('Play (Reference)', 'Oyna (Referans)'), run: () => open(g.id, 'reference') },
      { label: t('Play in Coach mode', 'Koç modunda oyna'), run: () => open(g.id, 'coach') },
      { label: t('Play in Custom mode', 'Özel modda oyna'), run: () => open(g.id, 'custom') },
      { sep: true, label: '' },
      { label: t('Rules & tricks', 'Kurallar ve taktikler'), run: () => open(g.id, undefined, 'rules') },
      { label: t('History', 'Geçmiş'), run: () => open(g.id, undefined, 'history') },
      { sep: true, label: '' },
      { label: ui.pinned.includes(g.id) ? t('Unpin', 'Sabitlemeyi kaldır') : t('Pin to top', 'Üste sabitle'), run: () => togglePin(g.id) },
      { label: t('Bookmark', 'Yer imi'), checked: !!loadBm()[`g:${g.id}`], run: () => toggleBookmark(`g:${g.id}`, g.name) },
    ] });
  };
  const onDrop = (target: ColId) => {
    if (!drag || drag === target) return;
    setUi((u) => { const arr = [...u.wlCols]; const from = arr.findIndex((x) => x.id === drag); const [it] = arr.splice(from, 1); arr.splice(arr.findIndex((x) => x.id === target), 0, it); return { wlCols: arr }; });
    setDrag(null);
  };
  const cell = (id: ColId, g: GameMeta, rs: Result[]) => {
    const sc = rs.map((r) => r.score);
    switch (id) {
      case 'name': return <span key={id} className="nm">{ui.pinned.includes(g.id) && <span className="pin" title={t('Pinned', 'Sabit')}>▪ </span>}{g.name}</span>;
      case 'trains': return <span key={id} className="ms">{g.measures.map((m) => t(m[0], m[1])).join(', ')}</span>;
      case 'length': return <span key={id} className="tm">{t(g.time[0], g.time[1])}</span>;
      case 'runs': return <span key={id} className="rn r">{rs.length || '–'}</span>;
      case 'best': { const b = bestOf(g, rs.filter((r) => !isPracticeLabel(r.label))); return <span key={id} className="best r">{b !== null ? fmtAuto(b, 1) : <span className="faint">–</span>}</span>; }
      case 'avg': return <span key={id} className="r">{sc.length ? fmtAuto(mean(sc), 1) : '–'}</span>;
      case 'last': return <span key={id} className="r">{sc.length ? fmtAuto(sc[sc.length - 1], 1) : '–'}</span>;
      case 'lastPlayed': return <span key={id} className="lp">{rs.length ? ago(rs[rs.length - 1].ts, lang === 'tr') : '–'}</span>;
      case 'cat': return <span key={id} className="tm">{lang === 'tr' ? catById(g.cat).tr : catById(g.cat).name}</span>;
    }
  };
  return (
    <section className="wl">
      {showHead && (
        <div className="wl-head">
          <span className="ico">{c ? CAT_ICON[catId] : G(<path d="M4 2h8v12l-4-3-4 3z" />)}</span>
          <div><h2>{title ?? (lang === 'tr' ? c!.tr : c!.name)}</h2>{c && <p>{t(c.blurb[0], c.blurb[1])}</p>}</div>
          <span className="meta">{played} / {games.length} {t('played', 'oynandı')}</span>
          <button className="btn sm ghost col-btn" onClick={colMenu} title={t('Choose columns', 'Sütunları seç')} aria-label={t('Choose columns', 'Sütunları seç')}>⋮</button>
        </div>
      )}
      <div className="wl-cols" style={{ gridTemplateColumns: grid }} onContextMenu={colMenu}>
        {cols.map((id) => <span key={id} className={`${COLS[id].r ? 'r' : ''} ${drag === id ? 'dragging' : ''}`} draggable onDragStart={() => setDrag(id)} onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(id)} title={t('Drag to reorder · right-click to choose columns', 'Sıralamak için sürükleyin · sütun seçmek için sağ tıklayın')}>{t(COLS[id].en, COLS[id].tr)}</span>)}<span />
      </div>
      {games.map((g) => {
        const rs = history[g.id] || [];
        return (
          <button key={g.id} className="wl-row" style={{ gridTemplateColumns: grid }} onClick={() => open(g.id)} onContextMenu={(e) => rowMenu(e, g)} onMouseEnter={() => onHover?.(g.id)} onFocus={() => onHover?.(g.id)}>
            {cols.map((id) => cell(id, g, rs))}
            <span className="go"><Chevron /></span>
          </button>
        );
      })}
      <ContextMenu at={menu?.at ?? null} items={menu?.items ?? []} onClose={() => setMenu(null)} />
    </section>
  );
}

/** Linked inspector: shows the game under the pointer in the watchlist. */
function Inspector({ id, history, open }: { id: string; history: History; open: (id: string, mode?: Mode, tab?: Tab) => void }) {
  const t = useT(); const lang = useLang();
  const g = gameById(id); if (!g) return null;
  const rs = history[id] || []; const r = RULES[id]; const sc = rs.map((x) => x.score);
  return (
    <aside className="inspector panel">
      <div className="panel-h">{t('Inspector', 'İnceleme')}</div>
      <b>{g.name}</b>
      <div className="muted" style={{ fontSize: 12 }}>{lang === 'tr' ? catById(g.cat).tr : catById(g.cat).name} · {t(g.time[0], g.time[1])}</div>
      {r && <p style={{ fontSize: 12.5 }}><MathText text={t(r.summary[0], r.summary[1])} /></p>}
      <table className="t dense"><tbody>
        <tr><td>{t('Runs', 'Oyun')}</td><td className="r">{rs.length}</td></tr>
        <tr><td>{t('Best', 'En iyi')}</td><td className="r gold">{rs.some((r) => !isPracticeLabel(r.label)) ? fmtAuto(bestOf(g, rs.filter((r) => !isPracticeLabel(r.label)))!, 2) : '–'}</td></tr>
        <tr><td>{t('Last 5 average', 'Son 5 ortalama')}</td><td className="r">{sc.length ? fmtAuto(mean(sc.slice(-5)), 2) : '–'}</td></tr>
      </tbody></table>
      {sc.length > 1 && <LineChart series={[{ name: 's', pts: sc.slice(-30), color: 'var(--gold)' }]} height={90} />}
      <div className="row" style={{ gap: 6 }}>{MODES.map((m) => <button key={m.id} className={`btn sm ${m.id === 'reference' ? 'primary' : ''}`} onClick={() => open(id, m.id)} title={t(m.desc[0], m.desc[1])}>{t(m.name[0], m.name[1])}</button>)}</div>
    </aside>
  );
}

function Home({ history, query, open, openLib, openAnalytics, openPage, openDue }: { history: History; query: string; open: (id: string, mode?: Mode, tab?: Tab) => void; openLib: (v: LibView) => void; openAnalytics: () => void; openPage: (p: string) => void; openDue: (ids: number[]) => void }) {
  const t = useT(); const lang = useLang(); const ui = useUi();
  const [hover, setHover] = useState<string>('mmm');
  const all = Object.entries(history).flatMap(([id, rs]) => rs.map((r) => ({ id, ...r }))).sort((a, b) => b.ts - a.ts);
  const last = all[0];
  const lastGame = last ? gameById(last.id) : undefined;
  const today = all.filter((r) => Date.now() - r.ts < 86400000).length;
  const tried = GAMES.filter((g) => history[g.id]?.length).length;
  const q = query.trim().toLowerCase();
  const match = (g: GameMeta) => !q || g.name.toLowerCase().includes(q) || g.measures.some((m) => m[0].toLowerCase().includes(q) || m[1].toLowerCase().includes(q)) || catById(g.cat).name.toLowerCase().includes(q) || catById(g.cat).tr.toLowerCase().includes(q);
  const cats = CATEGORIES.map((c) => ({ c, games: GAMES.filter((g) => g.cat === c.id && match(g)) })).filter((x) => x.games.length);
  const pinned = GAMES.filter((g) => ui.pinned.includes(g.id) && match(g));
  const plan = useMemo(() => dailyPlan(history), [history]);
  // the dashboard is one calm column; the game preview pane stays on the category pages
  return (
    <div className="home">
      <div className="col" style={{ gap: 14, minWidth: 0, maxWidth: 1100 }}>
        {!q && (
          <>
            <h1 className="sr-only">{t('Your trading interview desk', 'Trading mülakat masanız')}</h1>
            <TodayCard history={history} plan={plan} open={open} openPage={openPage} openDue={openDue} />
            <div className="strip counters" data-plain="1">
              <div><span className="k">{t('Different games tried', 'Denenen farklı oyun')}</span><div className="v">{tried}<span className="faint" style={{ fontSize: 14 }}> {t(`of ${GAMES.length}`, `/ ${GAMES.length} oyun`)}</span></div></div>
              <div><span className="k">{t('Sessions today', 'Bugünkü oturum')}</span><div className="v">{today}</div></div>
              <div><span className="k">{t('All sessions', 'Toplam oturum')}</span><div className="v">{all.length}</div></div>
              {lastGame && <div className="resume" style={{ minWidth: 0 }}><div style={{ minWidth: 0 }}><span className="k">{t('Last finished game', 'Son biten oyun')}</span><b>{lastGame.name}</b><span className="faint" style={{ fontSize: 12.5 }}>{ago(last.ts, lang === 'tr')}, {t('score', 'skor')} {fmtAuto(last.score, 1)}</span></div><button className="btn sm" onClick={() => open(lastGame.id)}>{t('Play again', 'Tekrar oyna')}</button></div>}
            </div>
            <div className="plan-strip">
              <span className="k">{t('Today', 'Bugün')}</span>
              <span>{t('Library review', 'Kütüphane tekrarı')}: {plan.due.length} {t('due', 'soru')}</span>
              <span>{t('Open maths mistakes', 'Açık matematik yanlışı')}: {plan.mistakes}</span>
              {plan.weak[0] && <span>{t('weakest', 'en zayıf')}: <b>{typeLabel(plan.weak[0].k, t)}</b></span>}
              <button className="btn sm" onClick={openAnalytics}>{t('Open plan and analytics', 'Plan ve analizi aç')}</button>
            </div>
            <Suspense fallback={null}><Briefing history={history} openFlash={() => openPage('flash')} openAiPage={() => openPage('curriculum')} /></Suspense>
            <div className="lib-tiles">
              {([['iq', t('Interview questions', 'Mülakat soruları'), t('1,071 questions with solutions, by category and firm', '1.071 soru ve çözümü, kategori ve firmaya göre'), { page: 'iq', tab: 'cats' }],
                ['plans', t('Study plans', 'Çalışma planları'), t('Cards, coins, dice and the Quant Guide', 'Kartlar, yazı-tura, zarlar ve Quant Guide'), { page: 'plans' }],
                ['courses', t('Courses', 'Kurslar'), t('13 courses, 237 lessons and topics', '13 kurs, 237 ders ve konu'), { page: 'courses' }],
                ['read', t('Firms and articles', 'Firmalar ve makaleler'), t('Firm profiles, interview guides, articles', 'Firma profilleri, mülakat rehberleri, makaleler'), { page: 'read', tab: 'profiles' }]] as [LibSection, string, string, LibView][]).map(([k, h, d, v]) => (
                <button key={k} className="lib-tile" onClick={() => openLib(v)}><span className="ico">{LIB_ICON[k]}</span><span><b>{h}</b><small>{d}</small></span><Chevron /></button>
              ))}
            </div>
          </>
        )}
        {q && <div className="muted">{cats.reduce((s, x) => s + x.games.length, 0)} {t(`games match “${query}”`, `oyun “${query}” ile eşleşti`)}</div>}
        {pinned.length > 0 && <Watchlist catId="pinned" title={t('Pinned', 'Sabitlenenler')} games={pinned} history={history} open={open} onHover={setHover} />}
        {cats.map(({ c, games }) => <Watchlist key={c.id} catId={c.id} games={games} history={history} open={open} onHover={setHover} />)}
        {q && !cats.length && <div className="banner info">{t('No game matches that. Try a firm name (Citadel, IMC) or a skill (Kelly, sequences). Ctrl K also searches the library.', 'Eşleşen oyun yok. Bir firma adı (Citadel, IMC) veya beceri (Kelly, dizi) deneyin. Ctrl K kütüphanede de arar.')}</div>}
      </div>

    </div>
  );
}

/** Today: one recommended task, why, how long, and one main action (Enter or one tap). */
function TodayCard({ history, plan, open, openPage, openDue }: { history: History; plan: ReturnType<typeof dailyPlan>; open: (id: string, mode?: Mode, tab?: Tab) => void; openPage: (p: string) => void; openDue: (ids: number[]) => void }) {
  const t = useT(); const lang = useLang();
  const round = loadRound();
  const miss = latestOpenMathMistake();
  const played = Object.values(history).some((rs) => rs.length);
  let task: { title: string; why: string; min: number; act: () => void; label: string };
  if (round && !round.finishedAt) task = { title: `${skillName(round.k, lang)} · ${t('fix round', 'hata turu')}`, why: t(`In progress: ${round.q}`, `Devam ediyor: ${round.q}`), min: 5, act: () => openPage('fix'), label: t('Continue', 'Devam et') };
  else if (miss) task = { title: `${skillName(miss.k, lang)}`, why: t(`Last attempt: you wrote ${miss.u} for ${miss.q}`, `Son denemede ${miss.q} için ${miss.u} yazdın`), min: 5, act: () => { startRound(miss); openPage('fix'); }, label: t('Start practising', 'Çalışmaya başla') };
  else if (plan.due.length) task = { title: t('Library review', 'Kütüphane tekrarı'), why: t(`${plan.due.length} questions are due today`, `Bugün ${plan.due.length} sorunun tekrar zamanı geldi`), min: Math.min(15, Math.ceil(plan.due.length * 1.2)), act: () => openDue(plan.due), label: t('Start practising', 'Çalışmaya başla') };
  else if (!played) task = { title: t('Mental maths · integers', 'Zihinden matematik · tam sayı'), why: t('A short first measurement: it shows where to start.', 'Kısa bir ilk ölçüm: nereden başlayacağınızı gösterir.'), min: 2, act: () => open('mm-int'), label: t('Start practising', 'Çalışmaya başla') };
  else { const g = gameById(plan.stale ?? 'mmm')!; task = { title: g.name, why: t('Market making you have not practised for the longest time.', 'En uzun süredir çalışmadığınız piyasa yapıcılık oyunu.'), min: 10, act: () => open(g.id), label: t('Start practising', 'Çalışmaya başla') }; }
  return (
    <section className="today-card panel" aria-label={t('Today', 'Bugün')}>
      <div className="today-k" data-plain="1">{t('Today', 'Bugün')} · {task.min} {t('min', 'dk')}</div>
      <div className="today-title" data-plain="1">{task.title}</div>
      <div className="today-why"><MathText text={task.why} /></div>
      <div className="row">
        <button className="btn primary lg" data-go="1" autoFocus onClick={task.act}>{task.label}</button>
        <button className="btn ghost sm" onClick={() => openPage('daily')}>{t('Choose another task', 'Başka görev seç')}</button>
      </div>
    </section>
  );
}

function CategoryPage({ cat, history, open }: { cat: string; history: History; open: (id: string, mode?: Mode, tab?: Tab) => void }) {
  const t = useT(); const lang = useLang(); const ui = useUi();
  const c = catById(cat);
  const games = GAMES.filter((g) => g.cat === cat);
  const [hover, setHover] = useState(games[0].id);
  // the inspector only ever shows a game of THIS list: moving from one category to another never leaves the
  // previous category's game in the pane (33_turevler, 34_firma_testleri, 35_diziler)
  const shown = games.some((g) => g.id === hover) ? hover : games[0].id;
  return (
    <div className={`home ${ui.inspector ? 'with-insp' : ''}`}>
      <div className="col" style={{ gap: 14, minWidth: 0 }}>
        <div><h1>{lang === 'tr' ? c.tr : c.name}</h1><p className="muted" style={{ margin: 0 }}>{t(c.blurb[0], c.blurb[1])}{lang === 'tr' && <span className="faint"> ({c.name})</span>}</p></div>
        <Watchlist catId={cat} games={games} history={history} open={open} showHead={false} onHover={setHover} />
      </div>
      {ui.inspector && <div className="insp-col"><Inspector id={shown} history={history} open={open} /></div>}
    </div>
  );
}

/** Games whose own code implements Coach and Custom behaviour. The rest get the generic treatment:
 *  Coach docks the rules and strategy next to the game; Custom uses the game's own setup parameters. */
/** Games with one way to play (the Trainer is configured on its own setup screen): no mode bar. */
const NO_MODES = new Set(['iq-trainer']);
/** 3.4.0: games rebuilt as tradinginterview.com's own screens — their presets replace the Reference / Coach / Custom modes. */
const ORIG_UI = new Set(['cards', 'dicecards', 'fruit', 'nextcard', 'probbet', 'marble', 'etf', 'basketball', 'moc', 'mmm', 'fermi']);
function FocusSwitch() {
  const t = useT(); const ui = useUi();
  return <button className={`g-focus ${ui.focus ? 'on' : ''}`} role="switch" aria-checked={ui.focus} onClick={() => setUi((u) => ({ focus: !u.focus }))} title={t('Focus mode hides the menus so you can concentrate on the test (Alt+F)', 'Odak modu menüleri gizler, teste odaklanırsınız (Alt+F)')}><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M6 2.5v11" /></svg>{t('Focus mode', 'Odak modu')}<span className="g-sw"><i /></span></button>;
}
/** the one grey pill next to the time on a game page, as on the site ("Online Assessment") */
const TYPE_PILL: Record<string, [string, string]> = { prep: ['Trainer', 'Antrenör'], mm: ['Market Making', 'Piyasa yapıcılık'], mental: ['Practice', 'Pratik'], mathtest: ['Online Assessment', 'Online test'], seqprac: ['Practice', 'Pratik'], seqtest: ['Online Assessment', 'Online test'], company: ['Online Assessment', 'Online test'], deriv: ['Exercises', 'Egzersiz'], cog: ['Cognitive Test', 'Bilişsel test'] };
const MODE_DEDICATED = new Set(['mm-int', 'mm-dec', 'mm-frac', 'mm-full', 'mm-custom', 'mt-akuna', 'mt-ao', 'mt-flow', 'mt-flow-hk', 'seq-easy', 'seq-med', 'seq-hard', 'st-akuna', 'st-ao', 'st-flow',
  'co-akuna-tt', 'co-akuna-abc', 'co-citadel', 'co-drw', 'co-davinci', 'co-fiverings', 'co-imc', 'co-mako', 'co-maven', 'co-sig', 'dv-etf', 'dv-fut', 'dv-be', 'dv-omm', 'cards', 'dicecards', 'fermi']);

function GamePage({ meta, tab, setTab, history, playKey, restart, onFinish, onClear, openCat, openBrowse, initialMode }: {
  meta: GameMeta; tab: Tab; setTab: (t: Tab) => void; history: Result[]; playKey: number; restart: () => void;
  onFinish: (m: Mode, r: Omit<Result, 'ts'>) => void; onClear: () => void; openCat: (c: string) => void; openBrowse: () => void; initialMode?: Mode; openAi?: () => void; openAnalytics?: () => void;
}) {
  const t = useT(); const lang = useLang(); const ui = useUi(); const bm = useBookmarks();
  const c = catById(meta.cat);
  const Comp = meta.Comp;
  const [mode, setModeState] = useState<Mode>(() => initialMode ?? loadPrefs(`mode.${meta.id}`, { m: 'reference' as Mode }).m);
  const [modeKey, setModeKey] = useState(0);
  const setMode = (m: Mode) => { if (m === mode) return; setModeState(m); savePrefs(`mode.${meta.id}`, { m }); setModeKey((k) => k + 1); };
  useEffect(() => { if (initialMode) savePrefs(`mode.${meta.id}`, { m: initialMode }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Practice (3.4.3): every game; no time limits, Pause in real-time games, results kept apart from the scored runs
  const [practice, setPracticeState] = useState(() => loadPractice(meta.id));
  const [askPractice, setAskPractice] = useState(false);
  const setPractice = (on: boolean) => { setAskPractice(false); if (on === practice) return; setPracticeState(on); savePractice(meta.id, on); setModeKey((k) => k + 1); };
  const modeHist = history.filter((r) => isPracticeLabel(r.label) === practice && (mode === 'reference' ? !/^(Coach|Custom) · /.test(r.label) : r.label.startsWith(`${mode === 'coach' ? 'Coach' : 'Custom'} · `)));
  const best = bestOf(meta, modeHist);
  const last = modeHist[modeHist.length - 1];
  const bkey = `g:${meta.id}`;
  const generic = !MODE_DEDICATED.has(meta.id) && mode !== 'reference';
  const dock = (ui.rulesDock || (generic && mode === 'coach')) && tab === 'play' && !!RULES[meta.id];
  const dragging = useRef<false | 'rules' | 'stats'>(false);
  const side = !dock && ui.statsPane && tab === 'play';
  const [watch, setWatch] = useState(false);
  const [since, setSince] = useState(() => Date.now());
  useEffect(() => setSince(Date.now()), [playKey, modeKey]);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (!dragging.current) return; const w = Math.min(900, Math.max(220, window.innerWidth - e.clientX - 12)); setUi(dragging.current === 'stats' ? { statsW: w } : { rulesW: w }); };
    const up = () => { dragging.current = false; document.body.classList.remove('resizing'); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, []);
  const m = MODES.find((x) => x.id === mode)!;
  // Play mode: once a round is under way (no Start / Play again button on the board, no full-screen math stage),
  // the menus, header, mode bar and tabs step aside and the board gets the whole screen. "Show menus" brings them back.
  const boardRef = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [chrome, setChrome] = useState(false);
  useEffect(() => {
    const el = boardRef.current; if (!el || tab !== 'play') { setRunning(false); return; }
    const check = () => { const r = !el.querySelector('[data-go]') && !document.querySelector('.stage') && el.childElementCount > 0 && !!el.textContent?.trim(); setRunning(r); if (!r) setChrome(false); };
    check();
    const mo = new MutationObserver(() => window.requestAnimationFrame(check));
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [tab, playKey, modeKey]);
  const focusPlay = false && running && !chrome; // 3.4.0: like the site, the page stays as it is while you play
  useEffect(() => { document.body.classList.toggle('playing-generic', focusPlay); return () => document.body.classList.remove('playing-generic'); }, [focusPlay]);
  return (
    <div className={`gamepage ${ui.boardMax ? 'board-max' : ''} ${focusPlay ? 'running' : ''}`}>
      {focusPlay && <div className="run-strip">
        <b>{meta.name}</b><span className="faint">{t(m.name[0], m.name[1])}</span>
        <span className="grow" />
        <button className="btn sm ghost" onClick={restart}>{t('Restart', 'Yeniden başlat')}</button>
        <button className="btn sm" onClick={() => setChrome(true)}>{t('Show menus', 'Menüleri göster')}</button>
      </div>}
      <div className="g-head">
        <div className="g-eyebrow"><span aria-hidden="true">{CAT_ICON[meta.cat]}</span>{lang === 'tr' ? c.tr : c.name}</div>
        <h1 className="g-title">{meta.name} <button className={`star ${bm[bkey] ? 'on' : ''}`} onClick={() => toggleBookmark(bkey, meta.name)} title={t('Bookmark', 'Yer imi')} aria-label={t('Bookmark', 'Yer imi')}>{bm[bkey] ? '★' : '☆'}</button></h1>
      </div>
      <nav className="g-crumb" aria-label={t('Breadcrumb', 'Konum')}><button onClick={() => openCat(meta.cat)}>{lang === 'tr' ? c.tr : c.name}</button><Chevron /><span lang="en">{meta.name}</span></nav>
      <div className="g-bar">
        <button className="btn g-browse" onClick={openBrowse}><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" /></svg>{t('Browse Games', 'Tüm oyunlar')}</button>
        <span className="grow" />
        <span className="g-type">{t(TYPE_PILL[meta.cat]?.[0] ?? 'Game', TYPE_PILL[meta.cat]?.[1] ?? 'Oyun')}</span>
        <span className="g-time"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></svg>{t(meta.time[0], meta.time[1])}</span>
        {modeHist.length === 0 ? <span className="g-stats g-stats-empty">{t('Not played yet in this mode', 'Bu modda henüz oynanmadı')}</span> : <span className="g-stats" title={t('Your rounds in this mode', 'Bu moddaki turlarınız')}>{t('Runs', 'Oyun')} <b>{modeHist.length || '–'}</b><i />{t('Best', 'En iyi')} <b className="gold">{best !== null ? fmtAuto(best, 1) : '–'}</b><i />{t('Last', 'Son')} <b>{last ? fmtAuto(last.score, 1) : '–'}</b></span>}
      </div>
      {tab === 'play' ? <div className="g-tabsrow g-playbar">
        <button className="btn g-overview" onClick={() => setTab('rules')}><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4" /></svg>{t('Game Overview', 'Oyun Tanıtımı')}</button>
        <span className="grow" />
        {!NO_MODES.has(meta.id) && !ORIG_UI.has(meta.id) && <div className="g-modes" role="radiogroup" aria-label={t('Training mode', 'Çalışma modu')}>
          {MODES.map((x) => <button key={x.id} role="radio" aria-checked={mode === x.id} className={`mode-btn m-${x.id} ${mode === x.id ? 'on' : ''}`} onClick={() => setMode(x.id)} title={t(x.desc[0], x.desc[1])}>{t(x.name[0], x.name[1])}</button>)}
        </div>}
        <div className="g-prac-wrap">
          <button className={`btn sm g-prac ${practice ? 'on' : ''}`} role="switch" aria-checked={practice} onClick={() => (running ? setAskPractice(true) : setPractice(!practice))} title={t('Practice mode: no time limits, Pause in real-time games; results are not added to Best or Top Scores. Switching starts the game over.', 'Pratik modu: süre sınırı yok, gerçek zamanlı oyunlarda Duraklat var; sonuçlar En iyi ve En İyi Skorlar’a eklenmez. Değiştirince oyun baştan başlar.')}>
            <span className="g-prac-dot" aria-hidden="true" />{t('Practice', 'Pratik')}
          </button>
          {askPractice && <div className="g-prac-ask" role="alertdialog" aria-label={t('Start over?', 'Baştan başlasın mı?')}>
            <b>⚠ {practice ? t('Leave practice mode?', 'Pratik modundan çıkılsın mı?') : t('Switch to practice mode?', 'Pratik moduna geçilsin mi?')}</b>
            <span>{t('The game starts over from its first screen; the current round is not saved.', 'Oyun ilk ekranından baştan başlar; devam eden tur kaydedilmez.')}</span>
            <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}><button className="btn sm ghost" onClick={() => setAskPractice(false)}>{t('Cancel', 'Vazgeç')}</button><button className="btn sm primary" autoFocus onClick={() => setPractice(!practice)}>{t('Switch', 'Değiştir')}</button></div>
          </div>}
        </div>
        <details className="view-menu hide-m">
          <summary className="btn ghost sm">{t('View', 'Görünüm')} ▾</summary>
          <div className="view-menu-pop" role="group" aria-label={t('Table layout', 'Masa düzeni')}>
            {RULES[meta.id] && <label><input type="checkbox" checked={ui.rulesDock} onChange={() => setUi((u) => ({ rulesDock: !u.rulesDock }))} />{t('Rules alongside (Alt+R)', 'Kurallar yanda (Alt+R)')}</label>}
            <label><input type="checkbox" checked={ui.statsPane} onChange={() => setUi((u) => ({ statsPane: !u.statsPane }))} />{t('Live statistics on the right', 'Sağda canlı istatistik')}</label>
            <label><input type="checkbox" checked={ui.blotter} onChange={() => setUi((u) => ({ blotter: !u.blotter }))} />{t('Answer blotter under the board', 'Tahtanın altında cevap defteri')}</label>
            <label><input type="checkbox" checked={ui.boardMax} onChange={() => setUi((u) => ({ boardMax: !u.boardMax }))} />{t('Wide table', 'Geniş masa')}</label>
          </div>
        </details>
        <button className="btn ghost sm g-refresh" onClick={() => window.dispatchEvent(new Event('ti:refresh-ask'))} title={t('Refresh the page and start the game over (Ctrl+R)', 'Sayfayı yenile ve oyunu baştan başlat (Ctrl+R)')} aria-label={t('Refresh', 'Yenile')}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" /></svg></button>
        <FocusSwitch />
      </div> : <div className="g-tabsrow">
        <div className="g-tabs" role="tablist" aria-label={t('Game sections', 'Oyun bölümleri')}>
          {([['rules', 'Rules', 'Kurallar', 'M3 2.5h10v11H3zM5.5 5.5h5M5.5 8h5M5.5 10.5h3'], ['scoring', 'Scoring', 'Puanlama', 'M5 2.5h6v3a3 3 0 0 1-6 0zM8 8.5v3M5.5 13.5h5M5 3.5H3a2 2 0 0 0 2 2.5M11 3.5h2a2 2 0 0 1-2 2.5'], ['top', 'Top Scores', 'En İyi Skorlar', 'M5 2.5h6v3a3 3 0 0 1-6 0zM8 8.5v3M5.5 13.5h5'], ['history', 'History', 'Geçmiş', 'M3 13V8M7 13V4M11 13V9M2 13.5h12']] as const).map(([id, en, tr, d], i) =>
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)} ><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d={d} /></svg>{t(en, tr)}</button>)}
        </div>
        <span className="grow" />
        {RULES[meta.id] && <button className="btn sm ghost" onClick={() => setWatch(true)} title={t('Animated walkthrough of the rules, scoring and strategy', 'Kuralların, puanlamanın ve stratejinin animasyonlu anlatımı')}>▶ {t('Watch & learn', 'İzle ve öğren')}</button>}
        <button className="btn g-play" onClick={() => setTab('play')}><svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.5v13L14 8z" /></svg>{t('Play Now', 'Şimdi Oyna')}</button>
      </div>}
      {practice && tab === 'play' && <div className="mode-note m-practice" style={{ marginBottom: 10 }}><b>{t('Practice', 'Pratik')}</b><span>{t('No time limits on your answers and decisions; real-time games can be paused. Results are kept in History as “Practice” and are not added to Best or Top Scores. Keyboard: Enter confirms / goes on, B or A = Buy, S = Sell, N = No Trade, digits = shares.', 'Cevap ve kararlarında süre sınırı yok; gerçek zamanlı oyunlar duraklatılabilir. Sonuçlar Geçmiş’te “Pratik” olarak saklanır, En iyi ve En İyi Skorlar’a eklenmez. Klavye: Enter onaylar / ilerler, B veya A = Al, S = Sat, N = İşlem yok, rakamlar = adet.')}</span></div>}
      {generic && tab === 'play' && <div className={`mode-note m-${mode}`} style={{ marginBottom: 10 }}><b>{t(m.name[0], m.name[1])}</b><span>{mode === 'coach'
        ? t('In this game Coach mode keeps the rules, formulas and strategy docked next to the board and adds the decision analysis at the end; the game itself runs with its original rules.', 'Bu oyunda Koç modu kuralları, formülleri ve stratejiyi tahtanın yanında açık tutar ve sonda karar analizini ekler; oyunun kendisi orijinal kurallarıyla çalışır.')
        : t('In this game Custom mode uses every parameter of the game’s own setup screen; results are stored separately from Reference runs.', 'Bu oyunda Özel mod, oyunun kendi ayar ekranındaki tüm parametreleri kullanır; sonuçlar Referans oyunlarından ayrı saklanır.')}</span></div>}
      {/* The game stays mounted while you read the rules, so a running game is not lost. */}
      <div className={dock || side ? 'dock' : ''} style={dock ? { gridTemplateColumns: `minmax(0, 1fr) 6px ${ui.rulesW}px` } : side ? { gridTemplateColumns: `minmax(0, 1fr) 6px ${ui.statsW}px` } : undefined}>
        <div className="board" ref={boardRef} style={{ display: tab === 'play' ? 'block' : 'none', minWidth: 0 }}>
          {Comp ? (
            <ModeCtx.Provider value={{ mode, gameId: meta.id }}>
              <GameHistoryCtx.Provider value={{ scores: modeHist.map((r) => r.score), lower: meta.higherIsBetter === false }}>
              <Suspense fallback={<div className="muted">{t('Loading…', 'Yükleniyor…')}</div>}>
                <PracticeCtx.Provider value={practice}><GameKeys>
                <Comp key={`${playKey}-${modeKey}`} gameId={meta.id} onFinish={(r) => onFinish(mode, practice ? { ...r, label: PRACTICE_TAG + r.label } : r)} />
                </GameKeys></PracticeCtx.Provider>
              </Suspense>
              </GameHistoryCtx.Provider>
            </ModeCtx.Provider>
          ) : <div className="banner">{t('Not available yet.', 'Henüz yok.')}</div>}
        </div>
        {dock && <div className="dock-resizer" onPointerDown={(e) => { dragging.current = 'rules'; document.body.classList.add('resizing'); e.preventDefault(); }} />}
        {dock && <aside className="dock-rules panel"><RulesView id={meta.id} meta={meta} compact /></aside>}
        {side && <div className="dock-resizer" onPointerDown={(e) => { dragging.current = 'stats'; document.body.classList.add('resizing'); e.preventDefault(); }} />}
        {side && <aside className="dock-rules panel"><LiveStats gameId={meta.id} since={since} history={modeHist} lower={meta.higherIsBetter === false} /></aside>}
      </div>
      {tab === 'play' && ui.blotter && <Blotter gameId={meta.id} since={since} />}
      {watch && RULES[meta.id] && <WatchLearn rules={RULES[meta.id]} gameId={meta.id} onClose={() => setWatch(false)} takeControl={() => setTab('play')} />}
      {tab === 'rules' && <>{hasSite(meta.id) && <OrigRules id={meta.id} />}<RulesView id={meta.id} meta={meta} /></>}
      {tab === 'scoring' && (hasSite(meta.id) ? <OrigScoring id={meta.id} /> : <RulesView id={meta.id} meta={meta} />)}
      {tab === 'top' && <TopScores history={history} lower={meta.higherIsBetter === false} />}
      {tab === 'history' && <><Suspense fallback={null}><Perf.Score gameId={meta.id} history={history} lower={meta.higherIsBetter === false} /></Suspense><HistoryView history={history} onClear={onClear} lower={meta.higherIsBetter === false} /></>}
    </div>
  );
}

function RulesView({ id, meta, compact }: { id: string; meta?: GameMeta; compact?: boolean }) {
  const t = useT(); const ui = useUi();
  const r = RULES[id];
  const [find, setFind] = useState('');
  const box = useRef<HTMLDivElement>(null);
  // the search hides sections whose rendered text does not contain the words (works on both languages)
  useEffect(() => {
    const words = find.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    box.current?.querySelectorAll<HTMLElement>('.rsec').forEach((el) => { const tx = (el.textContent || '').toLocaleLowerCase(); el.style.display = words.every((w) => tx.includes(w)) ? '' : 'none'; });
  });
  if (!r) return <div className="muted">—</div>;
  const Sec = ({ k, title, children }: { k: string; title: string; children: ReactNode }) => {
    const shut = ui.collapsed[`rules-${k}`];
    return <section className="rsec"><h2 onClick={() => togglePanel(`rules-${k}`)} className="rsec-h">{title}<span>{shut ? '+' : '−'}</span></h2>{!shut && children}</section>;
  };
  const L = (xs: B[]) => <ul>{xs.map((s, i) => <li key={i}><MathText text={t(s[0], s[1])} /></li>)}</ul>;
  return (
    <div ref={box} className={`rules col ${compact ? 'compact' : ''}`} style={{ gap: 4 }}>
      {!compact && <input className="field" style={{ maxWidth: 320 }} placeholder={t('Find in these rules…', 'Bu kurallarda ara…')} value={find} onChange={(e) => setFind(e.target.value)} />}
      <div className="lead"><MathText text={t(r.summary[0], r.summary[1])} /></div>
      {r.origin && <div className="origin-note"><b>{t('Original vs enhancement', 'Orijinal ve geliştirme')}</b> <MathText text={t(r.origin[0], r.origin[1])} /></div>}
      {(r.why || meta) && <Sec k="why" title={t('What it tests and why firms use it', 'Neyi ölçer, firmalar neden kullanır')}>
        {meta && <ul>{meta.measures.map((x, i) => <li key={i}>{t(x[0], x[1])}</li>)}</ul>}
        {r.why && <p><MathText text={t(r.why[0], r.why[1])} /></p>}
      </Sec>}
      <Sec k="steps" title={t('How to play', 'Nasıl oynanır')}>
        {r.steps.map((s, i) => (
          <div className="step" key={i}><b className="n">{i + 1}</b><div><b><MathText text={t(s.t[0], s.t[1])} /></b><div className="muted"><MathText text={t(s.d[0], s.d[1])} /></div></div></div>
        ))}
      </Sec>
      {r.params && r.params.length > 0 && <Sec k="params" title={t('Parameters', 'Parametreler')}>
        <table className="t dense"><tbody>{r.params.map((p, i) => <tr key={i}><td><b>{t(p.n[0], p.n[1])}</b></td><td><M v={p.v} /></td><td className="muted"><MathText text={t(p.d[0], p.d[1])} /></td></tr>)}</tbody></table>
      </Sec>}
      <Sec k="scoring" title={t('Scoring', 'Puanlama')}>{L(r.scoring)}</Sec>
      {r.formulas && r.formulas.length > 0 && <Sec k="formulas" title={t('Key formulas', 'Temel formüller')}>
        {r.formulas.map((f, i) => <div key={i}><Tex src={f.tex} block />{f.note && <div className="muted" style={{ marginTop: -2, marginBottom: 6, fontSize: 13 }}><MathText text={t(f.note[0], f.note[1])} /></div>}</div>)}
      </Sec>}
      {r.vars && r.vars.length > 0 && <Sec k="vars" title={t('Variables', 'Değişkenler')}>
        <table className="t dense"><tbody>{r.vars.map((v, i) => <tr key={i}><td style={{ width: 90 }}><Tex src={v.s} /></td><td><MathText text={t(v.d[0], v.d[1])} /></td></tr>)}</tbody></table>
      </Sec>}
      {r.derivation && <Sec k="deriv" title={t('Derivation', 'Türetme')}><div className="panel"><MathText text={t(r.derivation[0], r.derivation[1])} /></div></Sec>}
      <Sec k="tricks" title={t('Strategy and tricks', 'Strateji ve taktikler')}>{L(r.tricks)}</Sec>
      {r.levels && <Sec k="levels" title={t('Strategy by level', 'Seviyeye göre strateji')}>
        <div className="levels">{(['beginner', 'intermediate', 'advanced'] as const).map((lv) => r.levels![lv] && <div key={lv}><b>{lv === 'beginner' ? t('Beginner', 'Başlangıç') : lv === 'intermediate' ? t('Intermediate', 'Orta') : t('Advanced', 'İleri')}</b>{L(r.levels![lv]!)}</div>)}</div>
      </Sec>}
      {r.time && <Sec k="time" title={t('Time management', 'Zaman yönetimi')}>{L(r.time)}</Sec>}
      {r.mistakes && r.mistakes.length > 0 && <Sec k="mistakes" title={t('Common mistakes', 'Sık yapılan hatalar')}>{L(r.mistakes)}</Sec>}
      {r.edge && r.edge.length > 0 && <Sec k="edge" title={t('Edge cases', 'Uç durumlar')}>{L(r.edge)}</Sec>}
      {r.example && <Sec k="example" title={t('Worked example', 'Çözümlü örnek')}><div className="panel"><MathText text={t(r.example[0], r.example[1])} /></div></Sec>}
      {r.practice && r.practice.length > 0 && <Sec k="practice" title={t('Try it', 'Kendiniz deneyin')}><PracticeCards items={r.practice} /></Sec>}
    </div>
  );
}

/** Small self-check questions inside the rules page: type an answer, see if it matches, reveal the working. */
function PracticeCards({ items }: { items: NonNullable<Rules['practice']> }) {
  const t = useT();
  const [val, setVal] = useState<Record<number, string>>({});
  const [shown, setShown] = useState<Record<number, boolean>>({});
  return (
    <div className="col">{items.map((p, i) => {
      const v = val[i] ?? ''; const num = Number(v.replace(',', '.'));
      const ok = v.trim() !== '' && (p.a.some((a) => a.toLowerCase() === v.trim().toLowerCase()) || (Number.isFinite(num) && p.a.some((a) => Math.abs(Number(a) - num) <= (p.tol ?? 1e-9) * Math.max(1, Math.abs(Number(a))))));
      return (
        <div key={i} className="practice">
          <div><MathText text={t(p.q[0], p.q[1])} /></div>
          <div className="row"><input className="field mono" style={{ width: 160 }} value={v} onChange={(e) => setVal({ ...val, [i]: e.target.value })} placeholder={t('your answer', 'cevabınız')} />
            {v.trim() && <b className={ok ? 'up' : 'down'}>{ok ? '✓' : '✗'}</b>}
            <button className="btn sm ghost" onClick={() => setShown({ ...shown, [i]: !shown[i] })}>{shown[i] ? t('Hide working', 'Çözümü gizle') : t('Show working', 'Çözümü göster')}</button></div>
          {shown[i] && <div className="muted"><b className="gold"><M v={p.a[0]} /></b> — <MathText text={t(p.w[0], p.w[1])} /></div>}
        </div>
      );
    })}</div>
  );
}

function HistoryView({ history, onClear, lower }: { history: Result[]; onClear: () => void; lower?: boolean }) {
  const t = useT();
  const labels = useMemo(() => [...new Set(history.map((r) => r.label))], [history]);
  const [label, setLabel] = useState<string>(labels[labels.length - 1] ?? '');
  useEffect(() => { if (!labels.includes(label) && labels.length) setLabel(labels[labels.length - 1]); }, [labels, label]);
  if (!history.length) return <div className="banner info">{t('No runs yet. Finish one game and its result shows up here, grouped by the settings you played.', 'Henüz oyun yok. Bir oyunu bitirdiğinizde sonucu, oynadığınız ayara göre gruplanmış olarak burada görünür.')}</div>;
  const rs = history.filter((r) => r.label === label);
  const scores = rs.map((r) => r.score);
  return (
    <div className="col">
      <div className="row">
        <span className="muted">{t('Settings played', 'Oynanan ayar')}</span>
        <select className="field" style={{ maxWidth: 420 }} value={label} onChange={(e) => setLabel(e.target.value)}>
          {labels.map((l) => <option key={l} value={l}>{l} ({history.filter((r) => r.label === l).length})</option>)}
        </select>
      </div>
      <Tiles items={[
        { k: t('Runs', 'Oyun'), v: rs.length },
        { k: t('Best', 'En iyi'), v: fmtAuto(lower ? Math.min(...scores) : Math.max(...scores), 2), cls: 'gold' },
        { k: t('Average', 'Ortalama'), v: fmtAuto(mean(scores), 2) },
        { k: t('Last', 'Son'), v: fmtAuto(scores[scores.length - 1], 2) },
      ]} />
      <div className="panel"><div className="panel-h">{t('Score by attempt', 'Denemeye göre skor')}</div><LineChart series={[{ name: 'score', pts: scores, color: 'var(--gold)' }]} /></div>
      <div className="panel scroll-x" style={{ padding: 0 }}>
        <table className="t">
          <thead><tr><th>{t('Date', 'Tarih')}</th><th className="r">{t('Score', 'Skor')}</th><th>{t('Details', 'Detay')}</th></tr></thead>
          <tbody>{rs.slice().reverse().slice(0, 50).map((r) => (
            <tr key={r.ts}><td style={{ whiteSpace: 'nowrap' }}>{new Date(r.ts).toLocaleString()}</td><td className="r"><M v={fmtAuto(r.score, 2)} /></td><td className="muted"><MathText text={r.detail ?? ""} /></td></tr>
          ))}</tbody>
        </table>
      </div>
      <div><button className="btn sm ghost" onClick={() => { if (confirm(t('Delete this game\'s history?', 'Bu oyunun geçmişi silinsin mi?'))) onClear(); }}>{t('Clear this game\'s history', 'Bu oyunun geçmişini temizle')}</button></div>
    </div>
  );
}

function Progress({ history, open }: { history: History; open: (id: string) => void }) {
  const t = useT(); const lang = useLang();
  const rows = GAMES.filter((g) => history[g.id]?.length);
  return (
    <div className="col">
      <h1>{t('Progress', 'İlerleme')}</h1>
      {!rows.length && <div className="banner info">{t('Nothing played yet. Your best and last score for every game you play will collect here.', 'Henüz oyun yok. Oynadığınız her oyunun en iyi ve son skoru burada toplanır.')}</div>}
      {rows.length > 0 && (
        <div className="panel scroll-x" style={{ padding: 0 }}>
          <table className="t">
            <thead><tr><th>{t('Game', 'Oyun')}</th><th>{t('Category', 'Kategori')}</th><th className="r">{t('Runs', 'Oyun')}</th><th className="r">{t('Best', 'En iyi')}</th><th className="r">{t('Last', 'Son')}</th><th className="r">{t('Last played', 'Son oynama')}</th></tr></thead>
            <tbody>{rows.map((g) => {
              const h = history[g.id]; const last = h[h.length - 1]; const c = catById(g.cat);
              return (
                <tr key={g.id} style={{ cursor: 'pointer' }} onClick={() => open(g.id)}>
                  <td>{g.name}</td><td className="muted">{lang === 'tr' ? c.tr : c.name}</td><td className="r">{h.length}</td><td className="r gold">{h.some((r) => !isPracticeLabel(r.label)) ? fmtAuto(bestOf(g, h.filter((r) => !isPracticeLabel(r.label)))!, 2) : '–'}</td>
                  <td className="r">{fmtAuto(last.score, 2)}</td><td className="r muted">{ago(last.ts, lang === 'tr')}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const SET_PAGES: { page: string; en: string; tr: string; k: string[] }[] = [
  { page: 'appearance', en: 'Themes and appearance', tr: 'Temalar ve görünüm', k: ['theme', 'tema', 'font', 'yazı', 'color', 'renk', 'card', 'kart', 'dice', 'zar', 'felt', 'contrast', 'kontrast', 'light', 'açık', 'dark', 'koyu', 'density', 'yoğunluk', 'typography'] },
  { page: 'keys', en: 'Keyboard shortcuts', tr: 'Klavye kısayolları', k: ['key', 'tuş', 'kısayol', 'shortcut', 'hotkey', 'ctrl', 'alt', 'klavye', 'keyboard'] },
  { page: 'aiprov', en: 'AI providers', tr: 'AI sağlayıcıları', k: ['ai', 'api', 'key', 'anahtar', 'model', 'anthropic', 'claude', 'openai', 'ollama', 'local', 'yerel', 'privacy', 'gizlilik', 'provider', 'sağlayıcı'] },
  { page: 'backup', en: 'Backup and privacy', tr: 'Yedek ve gizlilik', k: ['backup', 'yedek', 'restore', 'geri', 'import', 'export', 'aktar', 'privacy', 'gizlilik', 'data', 'veri', 'storage', 'depolama'] },
  { page: 'workspaces', en: 'Workspaces', tr: 'Çalışma alanları', k: ['workspace', 'çalışma alanı', 'layout', 'düzen', 'monitor', 'monitör'] },
];
function SettingsPage({ settings, setSettings, onImported, section, openPage }: { settings: Settings; setSettings: (s: Settings) => void; onImported: () => void; section: 'general' | 'workspaces' | 'backup'; openPage: (p: string) => void }) {
  const t = useT(); const ui = useUi();
  const [msg, setMsg] = useState(() => { try { const m = sessionStorage.getItem('ti.importMsg') || ''; sessionStorage.removeItem('ti.importMsg'); return m; } catch { return ''; } });
  const [text, setText] = useState('');
  const [wsName, setWsName] = useState('');
  const [sq, setSq] = useState(''); const [hits, setHits] = useState(-1); const wrap = useRef<HTMLDivElement>(null);
  // settings search: hide rows and panels that do not match (labels and help text are searched in both languages shown)
  useEffect(() => {
    const root = wrap.current; if (!root) return;
    const q = sq.trim().toLocaleLowerCase('tr'); let n = 0;
    const rows = [...root.querySelectorAll<HTMLElement>('.ticket-row, .set-grid > span, .set-grid > span + *, #ai-settings > *')];
    rows.forEach((r) => { r.style.display = ''; });
    root.querySelectorAll<HTMLElement>('.panel').forEach((p) => { p.style.display = ''; });
    if (!q) { setHits(-1); return; }
    root.querySelectorAll<HTMLElement>('.ticket-row').forEach((r) => { const ok = (r.textContent ?? '').toLocaleLowerCase('tr').includes(q); r.style.display = ok ? '' : 'none'; if (ok) n++; });
    root.querySelectorAll<HTMLElement>('.set-grid > span').forEach((l) => { const v = l.nextElementSibling as HTMLElement | null; const ok = `${l.textContent} ${v?.textContent ?? ''}`.toLocaleLowerCase('tr').includes(q); l.style.display = ok ? '' : 'none'; if (v) v.style.display = ok ? '' : 'none'; if (ok) n++; });
    root.querySelectorAll<HTMLElement>('.panel').forEach((p) => {
      const head = (p.querySelector('.panel-h')?.textContent ?? '').toLocaleLowerCase('tr').includes(q);
      if (head) { p.querySelectorAll<HTMLElement>('.ticket-row, .set-grid > *').forEach((x) => { x.style.display = ''; }); n++; return; }
      const any = [...p.querySelectorAll<HTMLElement>('.ticket-row, .set-grid > span')].some((x) => x.style.display !== 'none');
      const text = (p.textContent ?? '').toLocaleLowerCase('tr').includes(q);
      p.style.display = any || (text && !p.querySelector('.ticket-row, .set-grid')) ? '' : 'none';
      if (text && !p.querySelector('.ticket-row, .set-grid')) n++;
    });
    setHits(n);
  }, [sq]);
  const [, force] = useState(0);
  const download = (data: string, name: string) => {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      return true;
    } catch { return false; }
  };
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  const doExport = async () => {
    const data = exportAll();
    const ok = download(data, `trading-interview-backup-${stamp()}.json`);
    try { await navigator.clipboard.writeText(data); setMsg(t('Full backup saved as a file and copied to the clipboard.', 'Tam yedek dosya olarak kaydedildi ve panoya kopyalandı.')); }
    catch { if (!ok) { setText(data); setMsg(t('Copy the text below to keep your backup.', 'Yedeği saklamak için aşağıdaki metni kopyalayın.')); } else setMsg(t('Full backup saved as a file.', 'Tam yedek dosya olarak kaydedildi.')); }
  };
  const doImport = (s: string) => {
    download(exportAll(), `trading-interview-before-import-${stamp()}.json`); // a copy of what is here now, always, before anything changes
    const r = importAll(s);
    const m = r.ok
      ? (r.added + r.updated === 0 ? t('Backup checked: nothing new — every record in it is already here (0 new records).', 'Yedek kontrol edildi: yeni bir şey yok — içindeki her kayıt zaten burada (0 yeni kayıt).')
        : t(`Backup merged: ${r.added} new records, ${r.updated} updated. Nothing already here was removed; a snapshot of the previous state was kept and also downloaded.`, `Yedek birleştirildi: ${r.added} yeni kayıt, ${r.updated} güncellendi. Buradaki hiçbir veri silinmedi; önceki durumun anlık görüntüsü saklandı ve ayrıca indirildi.`))
      : r.msg === 'storage full' ? t('Not enough storage: the import was stopped and everything was put back as it was.', 'Depolama dolu: içe alma durduruldu ve her şey eski haline getirildi.')
      : t('That is not a complete Trading Interview backup (file cut short or another file). Nothing was changed.', 'Bu eksiksiz bir Trading Interview yedeği değil (dosya yarım kalmış ya da başka bir dosya). Hiçbir şey değişmedi.');
    setMsg(m);
    if (r.ok && r.added + r.updated > 0) { try { sessionStorage.setItem('ti.importMsg', m); } catch { /* ignore */ } onImported(); setTimeout(() => location.reload(), 600); }
  };
  const snap = snapshotInfo();
  const rep = storageReport();
  const Row = ({ label, children }: { label: string; children: ReactNode }) => <div className="ticket-row"><span className="lbl">{label}</span><div>{children}</div></div>;
  return (
    <div className="col" style={{ maxWidth: 820 }} ref={wrap}>
      <h1>{section === 'general' ? t('Settings', 'Ayarlar') : section === 'workspaces' ? t('Workspaces', 'Çalışma alanları') : t('Backup and restore', 'Yedekleme ve geri yükleme')}</h1>
      {section === 'general' && <div className="col" style={{ gap: 4 }}>
        <input className="field" type="search" placeholder={t('Search settings (e.g. auto-submit, theme, key, privacy)…', 'Ayarlarda ara (ör. otomatik gönder, tema, anahtar, gizlilik)…')} value={sq} onChange={(e) => setSq(e.target.value)} aria-label={t('Search settings', 'Ayarlarda ara')} />
        {sq.trim() && <div className="row faint" style={{ fontSize: 12 }}>{t('Also on other pages', 'Diğer sayfalarda da')}: {SET_PAGES.filter((p) => p.k.some((k) => k.includes(sq.trim().toLocaleLowerCase('tr')))).map((p) => <button key={p.page} className="btn sm ghost" onClick={() => openPage(p.page)}>{t(p.en, p.tr)}</button>)}{!SET_PAGES.some((p) => p.k.some((k) => k.includes(sq.trim().toLocaleLowerCase('tr')))) && '—'}{hits === 0 && <span className="down"> · {t('nothing on this page', 'bu sayfada yok')}</span>}</div>}
      </div>}
      {section === 'general' && <>
      <div className="panel" style={{ paddingTop: 6, paddingBottom: 6 }}>
        <Row label={t('Language', 'Dil')}><Seg value={settings.lang} options={[{ v: 'en', label: 'English' }, { v: 'tr', label: 'Türkçe' }]} onChange={(v) => setSettings({ ...settings, lang: v })} /></Row>
        <Row label={t('Theme', 'Tema')}>
          <div className="themes">{THEMES.map((th) => (
            <button key={th.id} className={`swatch ${settings.theme === th.id ? 'on' : ''}`} onClick={() => setSettings({ ...settings, theme: th.id })}>
              <div className="pv" style={{ background: th.sw[0] }}><i style={{ background: th.sw[1] }} /><i style={{ background: th.sw[2] }} /><i style={{ background: th.sw[3], gridColumn: '1 / 3', height: 6 }} /></div>
              <div className="nm">{t(th.en, th.tr)}</div>
            </button>))}</div>
        </Row>
        <Row label={t('Density', 'Yoğunluk')}><Seg value={ui.density} options={[{ v: 'compact', label: t('Compact Terminal', 'Sıkı Terminal') }, { v: 'normal', label: t('Balanced Professional', 'Dengeli Profesyonel') }, { v: 'comfortable', label: t('Comfortable Learning', 'Rahat Öğrenme') }]} onChange={(v) => setUi({ density: v })} /></Row>
        <Row label={t('Panels', 'Paneller')}>
          <div className="row">
            <Check checked={ui.inspector} onChange={(b) => setUi({ inspector: b })}>{t('Game inspector next to the game list (wide screens)', 'Oyun listesinin yanında inceleme paneli (geniş ekran)')}</Check>
            <Check checked={ui.rulesDock} onChange={(b) => setUi({ rulesDock: b })}>{t('Rules alongside the game', 'Kurallar oyunun yanında')}</Check>
            <Check checked={ui.sidebarCollapsed} onChange={(b) => setUi({ sidebarCollapsed: b })}>{t('Narrow sidebar', 'Dar kenar çubuğu')}</Check>
          </div>
        </Row>
        <Row label={t('Sound', 'Ses')}><Seg value={settings.sound} options={[{ v: true, label: t('On', 'Açık') }, { v: false, label: t('Off', 'Kapalı') }]} onChange={(v) => setSettings({ ...settings, sound: v })} /></Row>
      </div>
      </>}
      {section === 'workspaces' && <div className="panel col">
        <div className="panel-h">{t('Workspaces', 'Çalışma alanları')}</div>
        <p className="muted" style={{ margin: 0 }}>{t('A workspace stores the layout: density, sidebar width, panels, columns, pinned games and the theme.', 'Çalışma alanı düzeni saklar: yoğunluk, kenar çubuğu genişliği, paneller, sütunlar, sabitlenen oyunlar ve tema.')}</p>
        <div className="row">
          {ui.workspaces.map((w) => <span key={w.name} className="cfg-chip"><button className="btn sm" onClick={() => { const th = applyWorkspace(w.name); if (th) setSettings({ ...settings, theme: th as Settings['theme'] }); }}>{w.name}</button><button className="btn sm ghost" onClick={() => deleteWorkspace(w.name)} aria-label={t('Delete', 'Sil')}>×</button></span>)}
          <input className="field" style={{ width: 180 }} placeholder={t('Name for current layout', 'Mevcut düzen için ad')} value={wsName} onChange={(e) => setWsName(e.target.value)} />
          <button className="btn sm" disabled={!wsName.trim()} onClick={() => { saveWorkspace(wsName.trim(), settings.theme); setWsName(''); }}>{t('Save layout', 'Düzeni kaydet')}</button>
        </div>
      </div>}
      {section === 'backup' && <div className="panel col">
        <div className="panel-h">{t('Backup and restore', 'Yedekleme ve geri yükleme')}</div>
        <p className="muted" style={{ margin: 0 }}>{t('Everything lives only on this device: results, every logged answer, library progress, bookmarks, spaced-repetition schedule, settings and layouts. The backup file contains all of it. Importing merges: nothing already here is removed, and before every import the current state is downloaded and kept as a snapshot.', 'Her şey yalnızca bu cihazda durur: sonuçlar, kaydedilen her cevap, kütüphane ilerlemesi, yer imleri, aralıklı tekrar takvimi, ayarlar ve düzenler. Yedek dosyası hepsini içerir. İçe aktarma birleştirir: buradaki hiçbir şey silinmez ve her içe aktarmadan önce mevcut durum indirilir ve anlık görüntü olarak saklanır.')}</p>
        <div className="row">
          <button className="btn primary" onClick={doExport}>{t('Export full backup', 'Tam yedeği dışa aktar')}</button>
          <label className="btn">{t('Import from file', 'Dosyadan içe aktar')}<input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) doImport(await f.text()); }} /></label>
          {snap && <button className="btn" onClick={() => { if (confirm(t('Put back the snapshot from before the last import? The current state becomes the new snapshot, so this can be undone.', 'Son içe aktarmadan önceki anlık görüntü geri yüklensin mi? Mevcut durum yeni anlık görüntü olur, yani geri alınabilir.'))) { restoreSnapshot(); location.reload(); } }}>{t('Restore snapshot', 'Anlık görüntüyü geri yükle')} ({new Date(snap.ts).toLocaleString()})</button>}
        </div>
        <textarea className="field mono" rows={3} placeholder={t('…or paste a backup here', '…veya yedeği buraya yapıştırın')} value={text} onChange={(e) => setText(e.target.value)} />
        <div><button className="btn sm" disabled={!text.trim()} onClick={() => doImport(text)}>{t('Import pasted text', 'Yapıştırılanı içe aktar')}</button></div>
        {msg && <div className="banner info">{msg}</div>}
        <details>
          <summary className="muted">{t('Storage on this device', 'Bu cihazdaki depolama')}: {fmt(rep.total / 1024, 0)} KB{rep.snap ? ` + ${t('snapshot', 'anlık görüntü')} ${fmt(rep.snap / 1024, 0)} KB` : ''}</summary>
          <table className="t dense"><tbody>{rep.rows.map((r) => <tr key={r.k}><td className="mono">{r.k}</td><td className="r mono">{fmt(r.bytes / 1024, 1)} KB</td></tr>)}</tbody></table>
        </details>
        <DiskBackups onRestore={(json) => doImport(json)} />
        <p className="faint" style={{ margin: 0, fontSize: 12 }}>{t('Also automatic: every answer is saved the moment it is given; all data is mirrored to a second local store (IndexedDB) every minute and restored from it if the main store is ever lost; the Windows app writes a daily backup file to disk (14 kept). Importing the same backup twice never duplicates anything.', 'Ayrıca otomatik: her cevap verildiği anda kaydedilir; tüm veriler dakikada bir ikinci bir yerel depoya (IndexedDB) kopyalanır ve ana depo kaybolursa oradan geri yüklenir; Windows uygulaması diske günlük yedek dosyası yazar (14 tanesi saklanır). Aynı yedeği iki kez içe aktarmak hiçbir şeyi çoğaltmaz.')}</p>
      </div>}
      {section === 'general' && <Suspense fallback={null}><GameplaySettingsPanel /><AiSettingsPanel /></Suspense>}
      {section === 'general' && <div className="panel col">
        <div className="panel-h">{t('Privacy', 'Gizlilik')}</div>
        <p className="muted" style={{ margin: 0 }}>{t('Trading Interview makes no network requests: no analytics, tracking, telemetry, cloud sync or AI services. Fonts, maths rendering and images are bundled. The only way out is a link you click yourself (the YouTube videos open in your browser).', 'Trading Interview hiçbir ağ isteği yapmaz: analiz, izleme, telemetri, bulut senkronizasyonu veya yapay zekâ servisi yok. Yazı tipleri, matematik gösterimi ve görseller pakete dahil. Dışarı çıkmanın tek yolu kendiniz tıkladığınız bağlantılardır (YouTube videoları tarayıcınızda açılır).')}</p>
        <div><button className="btn sm ghost" onClick={() => { if (confirm(t('Delete every logged answer (analytics)? Game results stay. Export a backup first if unsure.', 'Kaydedilen tüm cevaplar (analiz) silinsin mi? Oyun sonuçları kalır. Emin değilseniz önce yedek alın.'))) { download(exportAll(), `trading-interview-before-clear-${stamp()}.json`); clearAttempts(); force((x) => x + 1); } }}>{t('Clear answer log', 'Cevap kaydını temizle')}</button></div>
      </div>}
      <div className="faint" style={{ fontSize: 12 }}>Trading Interview {__APP_VERSION__}, {GAMES.length} {t('games', 'oyun')} · {t('data schema', 'veri şeması')} 2</div>
    </div>
  );
}

/** Windows app only: daily disk backups in the app's data folder, with restore (merge). */
function DiskBackups({ onRestore }: { onRestore: (json: string) => void }) {
  const t = useT();
  const [list, setList] = useState<string[] | null>(null);
  const [dir, setDir] = useState('');
  const d = desktop();
  useEffect(() => { if (d) { d.listBackups().then(setList); d.backupDir().then(setDir); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="row"><b>{t('Disk backups', 'Disk yedekleri')}</b><span className="faint mono" style={{ fontSize: 12 }}>{dir}</span>
        <button className="btn sm" onClick={async () => { await dailyDiskBackup(true); d.listBackups().then(setList); }}>{t('Back up now', 'Şimdi yedekle')}</button></div>
      {list?.slice(0, 14).map((n) => <div key={n} className="row" style={{ gap: 8 }}><span className="mono" style={{ fontSize: 12 }}>{n}</span><button className="btn sm ghost" onClick={async () => { const j = await d.readBackup(n); if (j) onRestore(j); }}>{t('Restore (merge)', 'Geri yükle (birleştir)')}</button></div>)}
    </div>
  );
}

const KEY_ACTIONS: { id: string; en: string; tr: string; def: string }[] = [
  { id: 'palette', en: 'Command palette', tr: 'Komut paleti', def: 'Ctrl+K' }, { id: 'ai', en: 'AI Copilot on this page', tr: 'Bu sayfada AI Copilot', def: 'Ctrl+J' },
  { id: 'search', en: 'Search', tr: 'Ara', def: 'Ctrl+F' }, { id: 'sidebar', en: 'Toggle sidebar', tr: 'Kenar çubuğunu aç/kapat', def: 'Ctrl+B|Alt+B' },
  { id: 'settings', en: 'Settings', tr: 'Ayarlar', def: 'Ctrl+,' }, { id: 'help', en: 'Contextual help / shortcut list', tr: 'Bağlama göre yardım / kısayollar', def: 'F1|?' },
  { id: 'back', en: 'Back', tr: 'Geri', def: 'Alt+ArrowLeft' }, { id: 'forward', en: 'Forward', tr: 'İleri', def: 'Alt+ArrowRight' },
  { id: 'nextTab', en: 'Next tab', tr: 'Sonraki sekme', def: 'Ctrl+Tab' }, { id: 'prevTab', en: 'Previous tab', tr: 'Önceki sekme', def: 'Ctrl+Shift+Tab' },
  { id: 'focus', en: 'Focus mode', tr: 'Odak modu', def: 'Ctrl+M|Alt+F' }, { id: 'restart', en: 'Restart game (press twice during a Reference run)', tr: 'Oyunu yeniden başlat (Referans oyununda iki kez basın)', def: 'Ctrl+R' },
  { id: 'home', en: 'Dashboard', tr: 'Kontrol paneli', def: 'Alt+H' }, { id: 'analytics', en: 'Performance overview', tr: 'Performans genel bakış', def: 'Alt+A' },
  { id: 'plan', en: 'Daily plan', tr: 'Günlük plan', def: 'Alt+P' }, { id: 'mistakes', en: 'Mistake review', tr: 'Hata incelemesi', def: 'Alt+M' },
  { id: 'flash', en: 'Flashcard review', tr: 'Kart tekrarı', def: 'Alt+K' }, { id: 'continue', en: 'Continue training', tr: 'Antrenmana devam', def: 'Alt+C' },
  { id: 'density', en: 'Cycle density', tr: 'Yoğunluğu değiştir', def: 'Alt+D' }, { id: 'glayout', en: 'Game layout: Focus / Professional / Terminal', tr: 'Oyun düzeni: Odak / Profesyonel / Terminal', def: 'Alt+G' }, { id: 'lang', en: 'English / Türkçe', tr: 'English / Türkçe', def: 'Alt+L' },
  { id: 'tab1', en: 'Game: Play tab', tr: 'Oyun: Oyna sekmesi', def: 'Alt+1' }, { id: 'tab2', en: 'Game: Rules tab', tr: 'Oyun: Kurallar sekmesi', def: 'Alt+2' },
  { id: 'tab3', en: 'Game: History tab', tr: 'Oyun: Geçmiş sekmesi', def: 'Alt+3' }, { id: 'dock', en: 'Game: rules alongside', tr: 'Oyun: kurallar yanda', def: 'Alt+R' },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ id: `pin${n}`, en: `Favorite game ${n}`, tr: `Favori oyun ${n}`, def: `Ctrl+${n}` })),
];
export const keyCombo = (e: KeyboardEvent) => { let k = e.key.length === 1 ? e.key.toLocaleUpperCase('en') : e.key;
  // Turkish (or other) layouts: a modified key that produces a non-ASCII letter or an AltGr symbol is matched by its physical key
  if ((e.ctrlKey || e.altKey || e.metaKey) && k.length === 1 && !/[A-Z0-9,.\/;'\[\]\-=`?]/.test(k)) { const m = /^Key([A-Z])$/.exec(e.code); if (m) k = m[1]; } if (['Control', 'Alt', 'Shift', 'Meta'].includes(k)) return ''; return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey && k.length > 1 ? 'Shift+' : ''}${/^Digit\d$/.test(e.code) && e.altKey ? e.code.slice(5) : k}`; };
export const keyMap = (): Record<string, string> => { const m: Record<string, string> = {}; const custom = loadPrefs('keys', {} as Record<string, string>); for (const a of KEY_ACTIONS) for (const c of (custom[a.id] ?? a.def).split('|')) m[c] = a.id; return m; };

function KeysPage() {
  const t = useT();
  const [custom, setCustom] = useState<Record<string, string>>(() => loadPrefs('keys', {} as Record<string, string>));
  const [rec, setRec] = useState<string | null>(null);
  useEffect(() => {
    if (!rec) return;
    const h = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { setRec(null); return; } const c = keyCombo(e); if (!c) return; const n = { ...custom, [rec]: c }; setCustom(n); savePrefs('keys', n); setRec(null); };
    window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true);
  }, [rec, custom]);
  const combo = (id: string) => custom[id] ?? KEY_ACTIONS.find((a) => a.id === id)!.def;
  const parts = (id: string) => combo(id).split('|').map((x) => x.trim().toLowerCase());
  const clash = (id: string) => KEY_ACTIONS.some((a) => a.id !== id && parts(a.id).some((c) => parts(id).includes(c)));
  // single keys without a modifier are used inside games (answers, choices, trading)
  const GAME_KEYS = /^(?:[0-9a-z]|enter|numpadenter|escape|space|arrowup|arrowdown|arrowleft|arrowright|backspace|tab|-|\.|,|\/)$/;
  const gameClash = (id: string) => parts(id).some((c) => GAME_KEYS.test(c));
  return (
    <div className="col" style={{ maxWidth: 760 }}>
      <h1>{t('Keyboard shortcuts', 'Klavye kısayolları')}</h1>
      <p className="faint" style={{ margin: '0 0 6px' }}>{t('S (fixed): drag over part of the page to hand it to the AI, with a picture of it on the desktop; Esc cancels. Highlighting text shows Ask AI / Explain / Solve. In the AI box, Ctrl+V pastes a picture; you can also drop one on the panel or use the paper clip.', 'S (sabit): sayfanın bir kısmının üzerinden sürükle, AI’a gitsin (masaüstünde resmiyle birlikte); Esc iptal eder. Metin seçince AI’a sor / Açıkla / Çöz çıkar. AI kutusunda Ctrl+V resmi yapıştırır; resmi panele sürükleyebilir ya da ataçla ekleyebilirsin.')}</p>
      <p className="faint" style={{ margin: '0 0 10px' }}>{t('Zoom (fixed): Ctrl + zooms in, Ctrl − zooms out, Ctrl 0 goes back to 100%. The − 100% + buttons are in the theme menu at the top (the palette icon), in the phone menu and, on the desktop, in the status bar; Ctrl + mouse wheel and touchpad pinch also work there.', 'Yakınlaştırma (sabit): Ctrl + yakınlaştırır, Ctrl − uzaklaştırır, Ctrl 0 %100’e döndürür. − %100 + düğmeleri üstteki tema menüsünde (palet simgesi), telefon menüsünde ve masaüstünde durum çubuğunda; masaüstünde Ctrl + fare tekerleği ve dokunmatik yüzeyde iki parmak da çalışır.')}</p>
      <p className="muted" style={{ margin: 0 }}>{t('Click Change, then press the new combination (Esc cancels). Inside games Enter / Numpad Enter submit, 1–9 and A–E pick a choice, Y/N and T/F answer, B/S/P buy, sell and pass, ↑/↓ step a number and Esc closes — those keys are fixed and are never taken while you type. Letters are matched as typed; a key that types a Turkish letter (ç, ğ, ı, ö, ş, ü) or an AltGr symbol is matched by its physical position.', 'Değiştir’e tıklayın, sonra yeni tuş birleşimine basın (Esc iptal eder). Oyunlarda Enter / Numpad Enter gönderir, 1–9 ve A–E seçeneği seçer, Y/N ve T/F cevaplar, B/S/P al, sat ve pas, ↑/↓ sayıyı değiştirir, Esc kapatır — bu tuşlar sabittir ve siz yazarken asla kullanılmaz. Harfler yazıldığı gibi eşleşir; Türkçe harf (ç, ğ, ı, ö, ş, ü) veya AltGr sembolü üreten tuş fiziksel konumuna göre eşleşir.')}</p>
      <div className="panel" style={{ padding: 0 }}><table className="t dense"><tbody>{KEY_ACTIONS.map((a) => (
        <tr key={a.id}><td>{t(a.en, a.tr)}</td><td><kbd className={clash(a.id) ? 'down' : ''}>{rec === a.id ? t('press keys…', 'tuşlara basın…') : combo(a.id)}</kbd>{clash(a.id) && <span className="down" style={{ fontSize: 12, marginLeft: 6 }}>{t('used twice', 'iki kez kullanılmış')}</span>}{gameClash(a.id) && <span className="gold" style={{ fontSize: 12, marginLeft: 6 }}>{t('also a key inside games — add Ctrl or Alt', 'oyun içinde de kullanılan tuş — Ctrl veya Alt ekleyin')}</span>}</td>
          <td className="r"><button className="btn sm" onClick={() => setRec(a.id)}>{t('Change', 'Değiştir')}</button>{custom[a.id] && <button className="btn sm ghost" onClick={() => { const n = { ...custom }; delete n[a.id]; setCustom(n); savePrefs('keys', n); }}>{t('Default', 'Varsayılan')}</button>}</td></tr>
      ))}</tbody></table></div>
    </div>
  );
}

function FavoritesPage({ history, open }: { history: History; open: (id: string) => void }) {
  const t = useT(); const ui = useUi(); const bm = useBookmarks();
  const ids = [...new Set([...ui.pinned, ...Object.keys(bm).filter((k) => k.startsWith('g:')).map((k) => k.slice(2))])];
  return (
    <div className="col">
      <h1>{t('Favorites', 'Favoriler')}</h1>
      {!ids.length && <div className="banner info">{t('Pin a game (right-click a game row) or star it on its page to keep it here.', 'Bir oyunu sabitleyin (oyun satırına sağ tıklayın) veya sayfasında yıldızlayın; burada durur.')}</div>}
      {ids.length > 0 && <Watchlist catId="pinned" title={t('Favorite games', 'Favori oyunlar')} games={ids.map((i) => gameById(i)!).filter(Boolean)} history={history} open={open} />}
    </div>
  );
}
function RecentPage({ history, open }: { history: History; open: (id: string) => void }) {
  const t = useT();
  const last = Object.entries(history).map(([g, rs]) => ({ g, ts: rs[rs.length - 1]?.ts ?? 0 })).filter((x) => x.ts).sort((a, b) => b.ts - a.ts).slice(0, 20);
  return (
    <div className="col">
      <h1>{t('Recent games', 'Son oyunlar')}</h1>
      {!last.length && <div className="banner info">{t('Nothing played yet.', 'Henüz oyun oynanmadı.')}</div>}
      {last.length > 0 && <Watchlist catId="pinned" title={t('Last played first', 'En son oynanan önce')} games={last.map((x) => gameById(x.g)!).filter(Boolean)} history={history} open={open} />}
    </div>
  );
}

/** Live statistics of the run in progress (read from the answer log, so nothing is recomputed or invented). */
function LiveStats({ gameId, since, history, lower }: { gameId: string; since: number; history: Result[]; lower: boolean }) {
  const t = useT(); useSyncExternalStore(subscribeAttempts, attemptsVersion);
  const rows = loadAttempts().filter((r) => r.g === gameId && r.ts >= since);
  const st = stats(rows);
  const ok = rows.filter((r) => r.ok).length;
  const scores = history.map((r) => r.score);
  const best = scores.length ? (lower ? Math.min(...scores) : Math.max(...scores)) : null;
  const last5 = scores.slice(-5); const avg5 = last5.length ? last5.reduce((a, b) => a + b, 0) / last5.length : null;
  return (
    <div className="col" style={{ gap: 10 }}>
      <div className="panel-h" style={{ margin: 0 }}>{t('This run', 'Bu oyun')}</div>
      <table className="t dense"><tbody>
        <tr><td>{t('Answers', 'Cevap')}</td><td className="r mono">{rows.length}</td></tr>
        <tr><td>{t('Correct', 'Doğru')}</td><td className="r mono up">{ok}</td></tr>
        <tr><td>{t('Wrong / skipped', 'Yanlış / boş')}</td><td className="r mono down">{rows.length - ok}</td></tr>
        <tr><td>{t('Accuracy', 'İsabet')}</td><td className="r mono">{rows.length ? `${fmt(st.acc * 100, 0)}%` : '–'}</td></tr>
        <tr><td>{t('Median time', 'Medyan süre')}</td><td className="r mono">{Number.isFinite(st.medMs) ? `${fmt(st.medMs / 1000, 2)} s` : '–'}</td></tr>
        <tr><td>P90</td><td className="r mono">{Number.isFinite(st.p90Ms) ? `${fmt(st.p90Ms / 1000, 2)} s` : '–'}</td></tr>
        <tr><td>{t('Correct per minute', 'Dakikada doğru')}</td><td className="r mono">{Number.isFinite(st.cpm) ? fmt(st.cpm, 1) : '–'}</td></tr>
      </tbody></table>
      <div className="panel-h" style={{ margin: 0 }}>{t('This mode', 'Bu mod')}</div>
      <table className="t dense"><tbody>
        <tr><td>{t('Runs', 'Oyun')}</td><td className="r mono">{scores.length}</td></tr>
        <tr><td>{t('Personal record', 'Kişisel rekor')}</td><td className="r mono gold">{best !== null ? fmtAuto(best, 1) : '–'}</td></tr>
        <tr><td>{t('Last 5 average', 'Son 5 ortalama')}</td><td className="r mono">{avg5 !== null ? fmtAuto(avg5, 1) : '–'}</td></tr>
      </tbody></table>
      <div className="rt-strip">{rows.slice(-40).map((r, i) => <i key={i} title={`${r.q} · ${fmt(r.ms / 1000, 2)} s`} style={{ height: `${Math.min(100, 10 + r.ms / 150)}%`, background: r.ok ? 'var(--up)' : 'var(--down)' }} />)}</div>
      <p className="faint" style={{ fontSize: 11.5, margin: 0 }}>{t('Bars: response time of the last 40 answers (green correct, red wrong).', 'Çubuklar: son 40 cevabın süresi (yeşil doğru, kırmızı yanlış).')}</p>
    </div>
  );
}
function Blotter({ gameId, since }: { gameId: string; since: number }) {
  const t = useT(); useSyncExternalStore(subscribeAttempts, attemptsVersion);
  const rows = loadAttempts().filter((r) => r.g === gameId && r.ts >= since).slice(-60).reverse();
  return (
    <div className="panel blotter" style={{ padding: 0, marginTop: 10 }}>
      <div className="panel-h" style={{ margin: 0 }}>{t('Blotter', 'Defter')} · {rows.length}</div>
      {!rows.length ? <div className="faint" style={{ padding: 10 }}>{t('Answers and trades of this run appear here as you play.', 'Bu oyunun cevapları ve işlemleri oynadıkça burada görünür.')}</div> :
        <div style={{ maxHeight: 220, overflow: 'auto' }}><table className="t dense"><thead><tr><th>{t('time', 'saat')}</th><th>{t('Type', 'Tip')}</th><th>{t('Question', 'Soru')}</th><th className="r">{t('You', 'Siz')}</th><th className="r">{t('Answer', 'Cevap')}</th><th className="r">s</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}><td className="mono faint">{new Date(r.ts).toLocaleTimeString()}</td><td className="faint">{r.k}</td><td className="mono">{r.q}</td><td className={`r mono ${r.ok ? 'up' : 'down'}`}>{r.u || '—'}</td><td className="r mono">{r.a}</td><td className="r mono">{r.ms > 0 ? fmt(r.ms / 1000, 2) : '–'}</td></tr>)}</tbody></table></div>}
    </div>
  );
}

/** Asked on Ctrl+R / F5 / Refresh: reloading starts the current game over, so it is never done without a yes. */
function RefreshAsk({ inGame, onCancel, onOk }: { inGame: boolean; onCancel: () => void; onOk: () => void }) {
  const t = useT();
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onCancel(); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onOk(); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [onCancel, onOk]);
  return (
    <div className="o-modal-bg ref-ask" role="alertdialog" aria-modal="true" aria-labelledby="ref-ask-h" onClick={onCancel}>
      <div className="o-modal" onClick={(e) => e.stopPropagation()}>
        <div className="o-mhead"><b id="ref-ask-h">⚠ {t('Refresh the page?', 'Sayfa yenilensin mi?')}</b><button className="o-x" onClick={onCancel} aria-label={t('Cancel', 'Vazgeç')}>×</button></div>
        <div className="o-mbody"><p>{inGame ? t('The page reloads and the game you are playing starts over from its first screen. The current round is not saved.', 'Sayfa yeniden yüklenir ve oynadığın oyun ilk ekranından baştan başlar. Devam eden tur kaydedilmez.') : t('The page reloads.', 'Sayfa yeniden yüklenir.')}</p><p className="faint">{t('Your saved scores, history, notes and settings are kept.', 'Kayıtlı skorların, geçmişin, notların ve ayarların korunur.')}</p></div>
        <div className="o-mfoot"><button className="o-btn fr-ghost" onClick={onCancel}>{t('Cancel', 'Vazgeç')} <small>Esc</small></button><button className="o-btn o-primary" autoFocus onClick={onOk}>↻ {t('Refresh', 'Yenile')} <small>Enter</small></button></div>
      </div>
    </div>
  );
}
