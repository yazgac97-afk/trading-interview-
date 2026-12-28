// TRADING INTERVIEW AI Copilot — docked drawer, full page (AI Workspace) or detached window.
// Modes: Copilot (contextual), Tutor (teaches a topic from the beginning), Interviewer (realistic mock interview).
// Streaming answers with Stop, Short/Medium/Long/XL depth and reasoning styles, internal sources as clickable
// links, typed app actions with preview + Apply, Reasoning Map, conversation tabs with search and pins.
import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { cutOff, explainError, keyInfo, providerNeedsKey, saveAi, streamChat, TOKENS_FOR, useAi, type Depth, type Msg, type Style } from '../lib/ai';
import { apply, check, extractActions, type Checked } from '../lib/aiactions';
import { buildContext, DEPTHS, STYLES, type AiCtx } from '../lib/aicontext';
import { examLocked } from '../lib/examlock';
import { close, parseAnswer, evaluate } from '../lib/evalexpr';
import { addCards } from '../lib/flashcards';
import type { SourceRef } from '../lib/knowledge';
import { loadPrefs, savePrefs, useT, type History } from '../lib/store';
import { BlocksMd, Md, StreamMd, streamBlocks } from './Md';
import { ReasoningMapView, REASONING_PROMPT, parseReasoning, reasoningProgress } from './ReasoningMap';
import { Ico } from './siteIcons';
import { addImage, getImage, imagesIn, MAX_IMAGES, type AiImage } from '../lib/aiImages';
import { clearAiSel, removeAiSel, setSnipping, takeAsk, textWithTex, useAiSel } from '../lib/aiSel';

export type { AiCtx } from '../lib/aicontext';
export type AiMode = 'copilot' | 'tutor' | 'interview';
type Mode = AiMode;
interface Src { n: number; ref: SourceRef; title: string; where: string }
interface QKey { answer: number; tol: number; verified: boolean }
/** 3.3.13: a question asked about one part of an answer; it is shown inside that answer, under the part (block b). */
interface Ask { id: string; b: number; quote: string; q: string; a: string; live?: boolean; cut?: boolean; err?: string }
interface M extends Msg { asks?: Ask[]; cut?: boolean; sel?: string; imgs?: AiImage[]; act?: string; depth?: Depth; sources?: Src[]; sent?: string[]; meta?: string; reasoning?: boolean; check?: { ok: boolean; expected: string; verified: boolean }; qkey?: QKey }
interface Thread { id: string; title: string; mode: Mode; ctxTitle: string; pinned?: boolean; ts: number; msgs: M[]; cfg?: Record<string, unknown> }
export interface AiHost { openGame: (id: string) => void; openRef: (r: SourceRef) => void; go: (page: string) => void; popOut?: () => void; fullPage?: () => void }

/** 3.3.12: the docked panel's width — dragged at its left edge, saved, kept between the screen's edges. */
const W_MIN = 340, W_DEF = 440;
const wMax = () => Math.max(W_MIN, Math.min(1200, window.innerWidth - 360));
const clampW = (w: number) => Math.round(Math.min(wMax(), Math.max(W_MIN, w)));
// on a phone-size screen the panel stays full width (no stored width applies)
const applyW = (w: number) => { if (window.innerWidth <= 760) document.documentElement.style.removeProperty('--ai-w'); else document.documentElement.style.setProperty('--ai-w', `${w}px`); };
function DockResizer() {
  const t = useT();
  const [w, setW] = useState(() => clampW(Number(loadPrefs('ai.width', { w: W_DEF }).w) || W_DEF));
  useEffect(() => { applyW(w); }, [w]);
  useEffect(() => { const f = () => setW((x) => { const c = clampW(x); applyW(c); return c; }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const save = (x: number) => { const c = clampW(x); setW(c); savePrefs('ai.width', { w: c }); };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; e.preventDefault();
    const el = e.currentTarget; el.setPointerCapture(e.pointerId); document.body.classList.add('ai-resizing');
    const move = (ev: PointerEvent) => setW(clampW(window.innerWidth - ev.clientX));
    const up = (ev: PointerEvent) => { el.releasePointerCapture(ev.pointerId); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); document.body.classList.remove('ai-resizing'); save(window.innerWidth - ev.clientX); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  const key = (e: ReactKeyboardEvent) => {
    const step = e.shiftKey ? 80 : 24;
    if (e.key === 'ArrowLeft') { e.preventDefault(); save(w + step); } else if (e.key === 'ArrowRight') { e.preventDefault(); save(w - step); }
    else if (e.key === 'Home') { e.preventDefault(); save(wMax()); } else if (e.key === 'End') { e.preventDefault(); save(W_MIN); } else if (e.key === 'Enter') { e.preventDefault(); save(W_DEF); }
  };
  return <div className="mg-resize" role="separator" aria-orientation="vertical" tabIndex={0} aria-valuenow={w} aria-valuemin={W_MIN} aria-valuemax={wMax()}
    aria-label={t('Panel width — drag, or use the arrow keys', 'Panel genişliği — sürükle ya da ok tuşlarını kullan')}
    title={t('Drag to widen or narrow the AI panel · double-click: default width', 'AI panelini genişletmek/daraltmak için sürükle · çift tık: varsayılan genişlik')}
    onPointerDown={down} onKeyDown={key} onDoubleClick={() => save(W_DEF)}><span /></div>;
}

/** Two-step "delete everything": the first click asks, the second deletes (and Undo is still offered). */
function ClearAll({ n, onClear, label }: { n: number; onClear: () => void; label?: string }) {
  const t = useT(); const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const id = setTimeout(() => setAsk(false), 5000); return () => clearTimeout(id); }, [ask]);
  return ask ? <div className="mg-clearask"><span>{t(`Delete all ${n}?`, `${n} sohbetin hepsi silinsin mi?`)}</span><button className="mg-act danger" onClick={() => { setAsk(false); onClear(); }}><Ico k="trash" size={13} />{t('Yes, delete all', 'Evet, hepsini sil')}</button><button className="mg-act" onClick={() => setAsk(false)}>{t('Cancel', 'Vazgeç')}</button></div>
    : <button className="mg-act mg-clear" onClick={() => setAsk(true)}><Ico k="trash" size={13} />{label ?? t('Delete all conversations', 'Tüm sohbetleri sil')}</button>;
}
/** 3.3.13 — the docked panel's conversation list (Marginalia-style): search, open, rename, pin, delete, delete a page's or all. */
function HistoryMenu({ threads, currentId, pageTitle, onOpen, onDelete, onRename, onPin, onClose }: { threads: Thread[]; currentId?: string; pageTitle: string; onOpen: (x: Thread) => void; onDelete: (ids: string[], label: string) => void; onRename: (id: string, v: string) => void; onPin: (x: Thread) => void; onClose: () => void }) {
  const t = useT(); const [q, setQ] = useState(''); const [edit, setEdit] = useState<{ id: string; v: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: MouseEvent) => { const el = e.target as HTMLElement; if (box.current && !box.current.contains(el) && !el.closest('.mg-histbtn, .mg-undo')) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !edit) { e.stopPropagation(); onClose(); } };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key, true); };
  }, [onClose, edit]);
  const MODE: Record<string, [string, string]> = { copilot: ['Copilot', 'Copilot'], tutor: ['Tutor', 'Öğretmen'], interview: ['Interviewer', 'Mülakatçı'] };
  const list = threads.filter((x) => !q || `${x.title} ${x.ctxTitle} ${x.msgs.map((m) => m.content).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.ts - a.ts);
  const onPage = threads.filter((x) => x.ctxTitle === pageTitle);
  return <div className="mg-hist" ref={box} role="dialog" aria-label={t('Conversations', 'Sohbetler')}>
    <div className="mg-hist-h"><b>{t('Conversations', 'Sohbetler')}</b><span className="faint">{threads.length}</span><span style={{ flex: 1 }} /><button className="mg-icon sm" onClick={onClose} aria-label={t('Close', 'Kapat')}><Ico k="x" size={14} /></button></div>
    <input className="field mg-hist-q" autoFocus placeholder={t('Search titles and answers', 'Başlıklarda ve cevaplarda ara')} value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="mg-hist-list">
      {list.length === 0 && <div className="faint mg-hist-empty">{t('No conversation matches.', 'Eşleşen sohbet yok.')}</div>}
      {list.map((x) => { const nAns = x.msgs.filter((m) => m.role === 'assistant').length; return (
        <div key={x.id} className={`mg-hist-row ${x.id === currentId ? 'on' : ''}`}>
          {edit?.id === x.id
            ? <input className="field mg-hist-edit" autoFocus value={edit.v} onChange={(e) => setEdit({ id: x.id, v: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { onRename(x.id, edit.v); setEdit(null); } if (e.key === 'Escape') { e.stopPropagation(); setEdit(null); } }} onBlur={() => { onRename(x.id, edit.v); setEdit(null); }} aria-label={t('New name', 'Yeni ad')} />
            : <button className="mg-hist-t" onClick={() => { onOpen(x); onClose(); }}>{x.pinned && <Ico k="pin" size={11} />}<span>{x.title}</span>
              <small>{t(MODE[x.mode]?.[0] ?? x.mode, MODE[x.mode]?.[1] ?? x.mode)} · {x.ctxTitle} · {new Date(x.ts).toLocaleDateString()} · {nAns} {t(nAns === 1 ? 'answer' : 'answers', 'cevap')}</small></button>}
          <button className={`mg-icon sm ${x.pinned ? 'on' : ''}`} onClick={() => onPin(x)} title={x.pinned ? t('Unpin', 'Sabitlemeyi kaldır') : t('Pin to the top (pinned chats are never trimmed)', 'En üste sabitle (sabitlenen sohbetler hiç kırpılmaz)')} aria-label={x.pinned ? t('Unpin', 'Sabitlemeyi kaldır') : t('Pin', 'Sabitle')}><Ico k="pin" size={13} /></button>
          <button className="mg-icon sm" onClick={() => setEdit({ id: x.id, v: x.title })} title={t('Rename', 'Yeniden adlandır')} aria-label={t('Rename', 'Yeniden adlandır')}><Ico k="edit" size={13} /></button>
          <button className="mg-icon sm mg-del" onClick={() => onDelete([x.id], t('Conversation deleted', 'Sohbet silindi'))} title={t('Delete (Undo right after)', 'Sil (hemen ardından Geri al)')} aria-label={t('Delete', 'Sil')}><Ico k="trash" size={13} /></button>
        </div>); })}
    </div>
    <div className="mg-hist-f">
      {onPage.length > 0 && <button className="mg-act mg-clear" onClick={() => onDelete(onPage.map((x) => x.id), t(`${onPage.length} conversation(s) of this page deleted`, `Bu sayfanın ${onPage.length} sohbeti silindi`))}><Ico k="trash" size={13} />{t(`This page's conversations (${onPage.length})`, `Bu sayfanın sohbetleri (${onPage.length})`)}</button>}
      <ClearAll n={threads.length} onClear={() => onDelete(threads.map((x) => x.id), t('All conversations deleted', 'Tüm sohbetler silindi'))} />
    </div>
  </div>;
}

const loadThreads = (): Thread[] => loadPrefs('ai.conv', { list: [] as Thread[] }).list;
const saveThreads = (l: Thread[]) => { const keep = [...l.filter((x) => x.pinned), ...l.filter((x) => !x.pinned).sort((a, b) => b.ts - a.ts).slice(0, 80)]; savePrefs('ai.conv', { list: keep.map((x) => ({ ...x, msgs: x.msgs.slice(-80) })) }); };

export const TOPICS: [string, string, string][] = [
  ['mental', 'Mental mathematics', 'Zihinden matematik'], ['prob', 'Probability', 'Olasılık'], ['ev', 'Expected value', 'Beklenen değer'], ['mm', 'Market making', 'Piyasa yapıcılık'],
  ['risk', 'Risk management', 'Risk yönetimi'], ['options', 'Options', 'Opsiyonlar'], ['futures', 'Futures', 'Vadeli işlemler'], ['fi', 'Fixed income', 'Sabit getirili'],
  ['finmath', 'Financial mathematics', 'Finansal matematik'], ['bt', 'Brain teasers', 'Beyin jimnastiği'], ['logic', 'Logic', 'Mantık'], ['quant', 'Quantitative problem solving', 'Kantitatif problem çözme'],
];
const PERSONAS: [string, string, string, string][] = [
  ['supportive', 'Supportive', 'Destekleyici', 'warm and encouraging, gives a nudge when the candidate is stuck'],
  ['professional', 'Professional', 'Profesyonel', 'neutral and efficient like a typical first-round interviewer'],
  ['challenging', 'Challenging', 'Zorlayıcı', 'pushes back, asks “are you sure?”, probes edge cases'],
  ['strict', 'Strict', 'Sert', 'terse, time-pressured, no hints, expects precise numbers'],
];

/** One action of the "Ask the AI to…" console: label, prompt, a short "what you get" line and an icon (Marginalia layout). */
interface QA { l: string; p: string; s: string; i: string; lg?: 'tr' }
function quick(ctx: AiCtx, t: (a: string, b: string) => string): QA[] { return [...quick0(ctx, t), TR_EXPLAIN]; }
/** 3.3.13: on every page — the page (often English source material) explained in Turkish, whatever the app's language. */
const TR_EXPLAIN: QA = { l: 'Türkçe anlat', p: 'Bu sayfadakini Türkçe, adım adım ve sade bir dille anlat; terimlerin İngilizcesini parantez içinde ver; her formülü LaTeX ile yaz.', s: 'Türkçe · adım adım', i: 'globe', lg: 'tr' };
function quick0(ctx: AiCtx, t: (a: string, b: string) => string): QA[] {
  const c = ctx.kind === 'library' ? ctx.libKind : ctx.kind;
  const q = (l: [string, string], p: [string, string], sub: [string, string], i: string): QA => ({ l: t(...l), p: t(...p), s: t(...sub), i });
  const explain = q(['Explain this', 'Bunu açıkla'], ['Explain what is on this page clearly.', 'Bu sayfadakini net bir şekilde açıkla.'], ['idea → steps → example', 'fikir → adımlar → örnek'], 'help');
  const cards = q(['Turn into flashcards', 'Karta dönüştür'], ['Turn the key facts of this page into 6–10 flashcards (add_flashcards action).', 'Bu sayfanın önemli bilgilerini 6–10 karta dönüştür (add_flashcards eylemi).'], ['6–10 cards → review', '6–10 kart → tekrar'], 'cardsm');
  if (c === 'game') return [
    q(['Explain the rules', 'Kuralları açıkla'], ['Explain this game’s rules simply, with one small worked example.', 'Bu oyunun kurallarını sade bir dille, küçük bir çözümlü örnekle anlat.'], ['rules → small example → scoring', 'kurallar → küçük örnek → puanlama'], 'bookopen'),
    q(['Fastest strategy', 'En hızlı strateji'], ['Teach me the fastest strategy and mental shortcuts for this game.', 'Bu oyun için en hızlı stratejiyi ve zihinsel kısayolları öğret.'], ['method → shortcuts → traps', 'yöntem → kısayollar → tuzaklar'], 'zap'),
    q(['Explain my last mistake', 'Son hatamı açıkla'], ['Explain my most recent wrong answer in this game: what went wrong, the fastest correct method, and a drill to fix it.', 'Bu oyundaki en son yanlış cevabımı açıkla: hata neydi, en hızlı doğru yöntem ne, düzeltmek için bir alıştırma.'], ['mistake → right way → drill', 'hata → doğru yol → alıştırma'], 'tgt'),
    q(['5 similar problems', '5 benzer problem'], ['Give me five similar problems without answers; after I answer, check me. If they are pure arithmetic also add a practice_questions action.', 'Cevapsız beş benzer problem ver; cevaplayınca kontrol et. Saf aritmetikse bir practice_questions eylemi de ekle.'], ['no answers → you solve → check', 'cevapsız → sen çöz → kontrol'], 'list'),
    q(['Compare methods', 'Yöntemleri karşılaştır'], ['Compare alternative calculation methods for this game’s typical question and say when each is fastest.', 'Bu oyunun tipik sorusu için farklı hesaplama yöntemlerini karşılaştır, hangisi ne zaman en hızlı söyle.'], ['', ''], 'columns'),
    q(['Targeted drill', 'Hedefli alıştırma'], ['From my recorded answers, recommend one targeted drill in this app and propose it as an action.', 'Kayıtlı cevaplarıma bakarak bu uygulamada tek bir hedefli alıştırma öner ve eylem olarak sun.'], ['', ''], 'todo'),
  ];
  if (c === 'lesson') return [explain,
    q(['Summarise', 'Özetle'], ['Summarise this lesson in the points I must remember.', 'Bu dersi hatırlamam gereken noktalar halinde özetle.'], ['points to remember', 'hatırlanacak noktalar'], 'sparkles'),
    q(['Derive the formula', 'Formülü türet'], ['Derive the key formula of this lesson step by step.', 'Bu dersin temel formülünü adım adım türet.'], ['formula → pieces → why', 'formül → parçalar → neden'], 'function'),
    q(['Quiz me', 'Beni sına'], ['Quiz me on this lesson with 5 short questions, one at a time.', 'Bu ders hakkında beni 5 kısa soruyla, birer birer sına.'], ['5 questions, one at a time', '5 soru, birer birer'], 'check'),
    q(['Intuitive example', 'Sezgisel örnek'], ['Show an intuitive example of the main concept.', 'Ana kavramın sezgisel bir örneğini göster.'], ['', ''], 'bulb'),
    q(['Prerequisites', 'Ön koşullar'], ['Which prerequisites does this lesson assume? Point me to internal sources for each.', 'Bu ders hangi ön bilgileri varsayıyor? Her biri için iç kaynak göster.'], ['', ''], 'map'),
    q(['Exercise', 'Alıştırma'], ['Generate one exercise on this lesson (answer hidden until I reply).', 'Bu dersle ilgili bir alıştırma üret (cevabı ben yazana kadar gizli).'], ['', ''], 'todo'), cards];
  if (c === 'article') return [explain,
    q(['Summarise', 'Özetle'], ['Summarise this article.', 'Bu makaleyi özetle.'], ['main points in short', 'ana noktalar kısaca'], 'sparkles'),
    q(['Key numbers', 'Önemli sayılar'], ['Extract the key numerical findings and what they imply.', 'Önemli sayısal bulguları ve ne anlama geldiklerini çıkar.'], ['numbers → what they mean', 'sayılar → ne anlama gelir'], 'chart'),
    q(['Interview quiz', 'Mülakat sınavı'], ['Turn this article into a 5-question interview quiz, one question at a time.', 'Bu makaleyi birer birer sorulan 5 soruluk bir mülakat sınavına çevir.'], ['5 questions → your answers → check', '5 soru → cevapların → kontrol'], 'check'),
    q(['Explain terms', 'Terimleri açıkla'], ['Explain the technical terms used here.', 'Burada kullanılan teknik terimleri açıkla.'], ['', ''], 'bookopen'),
    q(['Explain the model', 'Modeli açıkla'], ['Explain any mathematical model used here, with its assumptions.', 'Burada kullanılan matematiksel modeli varsayımlarıyla açıkla.'], ['', ''], 'function'), cards];
  if (c === 'question') return [
    q(['Hint (no answer)', 'İpucu (cevapsız)'], ['Give me one hint for this question without revealing the answer.', 'Bu soru için cevabı söylemeden tek bir ipucu ver.'], ['one nudge, answer stays hidden', 'tek ipucu, cevap gizli kalır'], 'bulb'),
    q(['Step by step', 'Adım adım'], ['Solve this question step by step.', 'Bu soruyu adım adım çöz.'], ['setup → steps → result', 'kurulum → adımlar → sonuç'], 'list'),
    q(['Faster method', 'Daha hızlı yol'], ['Show the fastest mental method for this question.', 'Bu soru için en hızlı zihinsel yöntemi göster.'], ['shortcut → why it works', 'kısayol → neden çalışır'], 'zap'),
    q(['Challenge my answer', 'Cevabımı sına'], ['I will give my answer next; challenge it like an interviewer would.', 'Sıradaki mesajda cevabımı vereceğim; bir mülakatçı gibi sına.'], ['you answer → interviewer pushes back', 'sen cevapla → mülakatçı sorgular'], 'users'),
    q(['Similar question', 'Benzer soru'], ['Give me a new question similar to this one (no answer yet).', 'Buna benzer yeni bir soru ver (henüz cevapsız).'], ['', ''], 'question'),
    q(['Open related formulas', 'İlgili formüller'], ['Which formulas from the app are relevant here? Propose open_formulas with a search word.', 'Burada uygulamadaki hangi formüller ilgili? Bir arama kelimesiyle open_formulas öner.'], ['', ''], 'sigma'), cards];
  if (c === 'performance' || c === 'home') return [
    q(['Performance patterns', 'Performans kalıpları'], ['Identify the patterns in my statistics and recurring mistakes, with the evidence.', 'İstatistiklerimdeki ve tekrarlayan hatalarımdaki kalıpları kanıtlarıyla göster.'], ['statistics → patterns → evidence', 'istatistik → kalıplar → kanıt'], 'chart'),
    q(['Skill bottleneck', 'Darboğaz beceri'], ['Which skill is limiting my progress most? Show the numbers.', 'İlerlememi en çok hangi beceri sınırlıyor? Sayılarla göster.'], ['weakest skill, with numbers', 'en zayıf beceri, sayılarla'], 'tgt'),
    q(['Recurring mistakes', 'Tekrarlayan hatalar'], ['Explain my recurring mistakes across games and how to fix each, citing the examples.', 'Oyunlar arası tekrarlayan hatalarımı örnekleriyle açıkla ve her birinin çaresini söyle.'], ['mistake → example → fix', 'hata → örnek → çare'], 'history'),
    q(['Training plan', 'Antrenman planı'], ['Build a personalised 30-minute plan for today (build_plan action) and explain why.', 'Bugün için kişisel 30 dakikalık bir plan kur (build_plan eylemi) ve nedenini açıkla.'], ['30 minutes for today', 'bugün için 30 dakika'], 'todo'),
    q(['Most useful exercises', 'En faydalı alıştırmalar'], ['Recommend the three most useful exercises in this app now, as actions.', 'Şu an bu uygulamadaki en faydalı üç alıştırmayı eylem olarak öner.'], ['', ''], 'zap'),
  ];
  return [explain, q(['How to use this page', 'Bu sayfa nasıl kullanılır'], ['How do I use this page well?', 'Bu sayfayı en iyi nasıl kullanırım?'], ['what is here → how to use it', 'burada ne var → nasıl kullanılır'], 'map')];
}
const TILE = ['info', 'destr', 'success', 'warning'];
const SHORT: Record<Depth, string> = { short: 'S', medium: 'M', long: 'L', xl: 'XL' };

export default function AiPanel({ ctx, history, lang: appLang, onClose, openSettings, host, layout = 'dock', initialMode }: {
  ctx: AiCtx; history: History; lang: string; onClose?: () => void; openSettings: () => void; host: AiHost; layout?: 'dock' | 'page' | 'window'; initialMode?: Mode;
}) {
  const t = useT(); const ai = useAi();
  const lang: 'tr' | 'en' = ai.lang === 'auto' ? (appLang === 'tr' ? 'tr' : 'en') : ai.lang;
  const [threads, setThreads] = useState<Thread[]>(loadThreads);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(initialMode ?? 'copilot');
  useEffect(() => { if (initialMode) { setMode(initialMode); setActiveId(null); } }, [initialMode]);
  const [started, setStarted] = useState(0);
  const [input, setInput] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [status, setStatus] = useState('');
  const [key, setKey] = useState<{ set: boolean } | null>(null);
  const [filter, setFilter] = useState('');
  const [h1, setH1] = useState('');
  const handle = useRef<{ cancel: () => void } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // 3.3.9: pictures waiting in the composer, and what was selected on the page (S / highlighted text)
  const [att, setAtt] = useState<AiImage[]>([]);
  const [dropping, setDropping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { items: selItems, selV, ask } = useAiSel();
  const [useSel, setUseSel] = useState(true);
  useEffect(() => { if (selItems.length) setUseSel(true); }, [selV]); // eslint-disable-line react-hooks/exhaustive-deps
  const selLive = selItems.length > 0 && useSel;
  // all selections together: numbered when there are several; pictures of areas go along as images
  const selText = selItems.map((x, i) => (selItems.length > 1 ? `[${i + 1}] ${x.text || '(picture only)'}` : x.text)).filter(Boolean).join('\n\n');
  const selImgs = selItems.flatMap((x) => (x.image ? [x.image] : []));
  const addFiles = async (files: (File | Blob | string)[]) => {
    const room = MAX_IMAGES - att.length - (selLive ? selImgs.length : 0); if (room <= 0) { setErr(t(`Up to ${MAX_IMAGES} pictures per message.`, `Bir mesajda en çok ${MAX_IMAGES} resim.`)); return; }
    const out: AiImage[] = [];
    for (const f of files.slice(0, room)) { try { out.push(await addImage(f)); } catch { setErr(t('That picture could not be read.', 'Bu resim okunamadı.')); } }
    if (out.length) { setAtt((a) => [...a, ...out].slice(0, MAX_IMAGES)); setErr(''); inputRef.current?.focus(); }
  };
  const [viewImg, setViewImg] = useState<string | null>(null);
  const showImg = (im: AiImage) => { setViewImg(im.thumb); void getImage(im.id).then((u) => { if (u) setViewImg(u); }); };
  // "Explain" / "Solve" from the selection bar: ask as soon as the panel can
  useEffect(() => { if (!ask || busy || off || locked) return; const a = takeAsk(); if (a) { if (mode !== 'copilot') setMode('copilot'); void send(a.q, { act: a.act, base: mode === 'copilot' ? undefined : null, search: '' }); } }, [ask, busy]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ctrl+V of a picture anywhere while the panel is open (not into another text box of the page)
  useEffect(() => { const h = (e: ClipboardEvent) => { const el = e.target as HTMLElement | null; if (el?.closest('input, textarea, [contenteditable="true"]') && !el.closest('.ai-drawer')) return; if (el?.closest('.ai-drawer textarea')) return; const f = imagesIn(e.clipboardData); if (f.length) { e.preventDefault(); void addFiles(f); } }; document.addEventListener('paste', h); return () => document.removeEventListener('paste', h); }); // eslint-disable-line react-hooks/exhaustive-deps
  const startSnip = () => { if (layout === 'dock' && window.innerWidth < 760) onClose?.(); setSnipping(true); };
  const selLabel = (x?: string, n = 70) => (x ? (x.length > n ? `${x.slice(0, n).trim()}…` : x).replace(/\s+/g, ' ') : '');
  const [collapsed, setCollapsedRaw] = useState(() => loadPrefs('ai.ui', { collapsed: false }).collapsed);
  const setCollapsed = (v: boolean) => { setCollapsedRaw(v); savePrefs('ai.ui', { collapsed: v }); };
  const [iv, setIv] = useState(() => loadPrefs('ai.ivcfg', { firm: 'Any firm', topics: ['prob', 'mental'], persona: 'professional', n: 6, minutes: 20, diff: 'graduate', follow: 'medium', hints: 'request', feedback: 'each' }));
  const [tutor, setTutor] = useState(() => loadPrefs('ai.tutorcfg', { topic: '', level: 'some' }));
  useEffect(() => { savePrefs('ai.ivcfg', iv); }, [iv]);
  useEffect(() => { savePrefs('ai.tutorcfg', tutor); }, [tutor]);
  useEffect(() => { keyInfo(ai.provider).then(setKey); }, [ai]);
  useEffect(() => { const id = setTimeout(() => setH1((document.querySelector('.main h1')?.textContent ?? '').replace(/[☆★]/g, '').trim()), 250); return () => clearTimeout(id); }, [ctx.key]);
  // a detached AI window writes the same store: pick its changes up
  useEffect(() => { const h = (e: StorageEvent) => { if (e.key?.endsWith('prefs.ai.conv')) setThreads(loadThreads()); }; window.addEventListener('storage', h); return () => window.removeEventListener('storage', h); }, []);
  // another page can hand over a prompt (e.g. Brainteaser lab → "Ask the AI tutor")
  useEffect(() => { const take = () => { try { const p = sessionStorage.getItem('ti.aiPrompt'); if (p) { sessionStorage.removeItem('ti.aiPrompt'); setInput(p); setTimeout(() => inputRef.current?.focus(), 50); } } catch { /* ignore */ } }; take(); window.addEventListener('ti-ai-prompt', take); return () => window.removeEventListener('ti-ai-prompt', take); }, []);
  const sub = h1 || ctx.sub || '';
  const title = ctx.kind === 'game' || !sub || ctx.title.includes(sub) ? ctx.title : `${ctx.title} · ${sub}`;
  const thread = useMemo(() => threads.find((x) => x.id === activeId) ?? (mode === 'copilot' && activeId === null ? threads.filter((x) => x.mode === 'copilot' && x.ctxTitle === title).sort((a, b) => b.ts - a.ts)[0] : undefined), [threads, activeId, mode, title]);
  const msgs = thread?.msgs ?? [];
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs.length, msgs[msgs.length - 1]?.content.length]);
  const locked = examLocked();
  const off = !ai.enabled || !ai.model || (key && !key.set && providerNeedsKey(ai.provider));

  const upsert = (th: Thread) => setThreads((l) => { const n = [th, ...l.filter((x) => x.id !== th.id)]; saveThreads(n); return n; });
  // 3.3.13 — deleting, as in Marginalia: one answer (with its question), a conversation, a page's conversations or all of them,
  // always with "Undo" for a few seconds instead of a confirmation box
  const [undo, setUndo] = useState<{ label: string; prev: Thread[]; active: string | null } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const offerUndo = (label: string, prev: Thread[], active: string | null) => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo({ label, prev, active }); undoTimer.current = setTimeout(() => setUndo(null), 8000);
  };
  const doUndo = () => { if (!undo) return; setThreads(undo.prev); saveThreads(undo.prev); setActiveId(undo.active); setUndo(null); if (undoTimer.current) clearTimeout(undoTimer.current); };
  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);
  const removeThreads = (ids: string[], label: string) => {
    if (!ids.length) return;
    if (busy && thread && ids.includes(thread.id)) handle.current?.cancel();
    const prev = threads; const n = threads.filter((x) => !ids.includes(x.id));
    setThreads(n); saveThreads(n); if (!n.length) setHistOpen(false);
    if (!thread || ids.includes(thread.id)) setActiveId(''); // an empty new chat — never the next older one, which would look as if nothing was deleted
    offerUndo(label, prev, thread?.id ?? activeId);
  };
  const removeAnswer = (m: M) => {
    const th = threads.find((x) => x.msgs.includes(m)); if (!th) return;
    if (busy && th.msgs[th.msgs.length - 1] === m) handle.current?.cancel();
    const i = th.msgs.indexOf(m); const from = th.msgs[i - 1]?.role === 'user' ? i - 1 : i;
    const msgs2 = [...th.msgs.slice(0, from), ...th.msgs.slice(i + 1)];
    const prev = threads;
    const n = msgs2.length ? threads.map((x) => (x.id === th.id ? { ...x, msgs: msgs2 } : x)) : threads.filter((x) => x.id !== th.id);
    setThreads(n); saveThreads(n);
    if (!msgs2.length) setActiveId(''); else setActiveId(th.id);
    offerUndo(t('Answer deleted', 'Cevap silindi'), prev, th.id);
  };
  const renameThread = (id: string, title: string) => { const v = title.trim(); if (!v) return; setThreads((l) => { const n = l.map((x) => (x.id === id ? { ...x, title: v.slice(0, 80) } : x)); saveThreads(n); return n; }); };
  const [histOpen, setHistOpen] = useState(false);
  // 3.3.13 — asking about a part of an answer: the reply streams into that answer, under the selected part
  const [inlineBusy, setInlineBusy] = useState(false);
  const askInside = async (m: M, b: number, quote: string, q: string) => {
    if (busy || inlineBusy || !q.trim()) return;
    const th = threads.find((x) => x.msgs.includes(m)); if (!th) return;
    const i = th.msgs.indexOf(m); const id = `k${Date.now().toString(36)}`;
    const patch = (fn: (a: Ask) => Ask, save = false) => setThreads((l) => { const n = l.map((x) => (x.id !== th.id ? x : { ...x, msgs: x.msgs.map((mm, k) => (k !== i ? mm : { ...mm, asks: (mm.asks ?? []).map((a) => (a.id === id ? fn(a) : a)) })) })); if (save) saveThreads(n); return n; });
    setThreads((l) => l.map((x) => (x.id !== th.id ? x : { ...x, msgs: x.msgs.map((mm, k) => (k !== i ? mm : { ...mm, asks: [...(mm.asks ?? []), { id, b, quote, q: q.trim(), a: '', live: true }] })) })));
    setInlineBusy(true); setErr('');
    const dep: Depth = (m.depth === 'long' || m.depth === 'xl') ? 'medium' : (m.depth ?? 'short');
    const built = await buildContext(ctx, `${q} ${quote.slice(0, 300)}`, history, { depth: dep, style: ai.style, mode: th.mode === 'interview' ? 'interview' : 'copilot', lang });
    if (built.refused) { patch((a) => ({ ...a, live: false, err: 'locked' }), true); setInlineBusy(false); return; }
    const wire: Msg[] = [...th.msgs.slice(0, i + 1).map((x) => ({ role: x.role, content: x.content })),
      { role: 'user', content: `About this part of your answer above:\n"""\n${quote.slice(0, 3000)}\n"""\n\n${q.trim()}\n\nAnswer only about this part, directly and concisely — the reply is shown inside your answer, right under that part. Do not repeat the rest of the answer. Write every formula in LaTeX.` }];
    let acc = ''; let tick: ReturnType<typeof setTimeout> | null = null;
    const h = streamChat(built.system, wire, (d) => { acc += d; if (!tick) tick = setTimeout(() => { tick = null; const snap = acc; patch((a) => ({ ...a, a: snap })); }, 70); }, undefined, { maxTokens: TOKENS_FOR[dep] });
    handle.current = h; const r = await h.done; handle.current = null; if (tick) clearTimeout(tick);
    const bad = r.error && !(r.kind === 'cancelled' && acc) ? explainError(r.kind, r.error, lang === 'tr') : undefined;
    patch((a) => ({ ...a, a: acc, live: false, cut: cutOff(r), ...(bad ? { err: bad } : {}) }), true);
    setInlineBusy(false);
  };
  const removeAsk = (m: M, askId: string) => {
    const th = threads.find((x) => x.msgs.includes(m)); if (!th) return;
    const prev = threads; const n = threads.map((x) => (x.id !== th.id ? x : { ...x, msgs: x.msgs.map((mm) => (mm !== m ? mm : { ...mm, asks: (mm.asks ?? []).filter((a) => a.id !== askId) })) }));
    setThreads(n); saveThreads(n); offerUndo(t('Question removed from the answer', 'Soru cevaptan kaldırıldı'), prev, th.id);
  };
  const newThread = (m: Mode, ttl: string, cfg?: Record<string, unknown>): Thread => ({ id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, title: ttl.slice(0, 60), mode: m, ctxTitle: m === 'copilot' ? title : m === 'tutor' ? 'Tutor' : 'Interview', ts: Date.now(), msgs: [], cfg });

  const ivSystem = (cfg: typeof iv) => {
    const persona = PERSONAS.find((p) => p[0] === cfg.persona) ?? PERSONAS[1];
    return `You are now a ${cfg.firm === 'Any firm' ? 'proprietary trading firm' : `${cfg.firm}-style`} interviewer (independent practice — never claim it is an official or leaked interview).
Personality: ${persona[1]} — ${persona[3]}. Level: ${cfg.diff}. Topics: ${cfg.topics.map((x: string) => TOPICS.find((y) => y[0] === x)?.[1]).join(', ')}. Total ${cfg.n} main questions in about ${cfg.minutes} minutes.
Ask exactly ONE question per message and wait. Follow-up frequency: ${cfg.follow} (base follow-ups on the candidate's answer, challenge wrong assumptions, increase difficulty gradually). Hints: ${cfg.hints === 'none' ? 'never give hints' : cfg.hints === 'request' ? 'only when asked' : 'offer a hint when the candidate is clearly stuck'}. Feedback: ${cfg.feedback === 'each' ? 'brief feedback after each answer, with the fastest method in LaTeX' : 'no feedback until the end'}.
When a question has a single numerical answer, append after it a block \`\`\`ti-q\n{"answer": 0.375, "expr": "3/8", "tol": 0.001}\n\`\`\` where "expr" is a pure arithmetic expression (+ - * / ^ C(n,k) sqrt) that evaluates to the answer; the app hides this block and grades the candidate's number itself and tells you "[app check: correct/incorrect]".
At the end (after the last question or when the candidate says finish) give a report with SEPARATE scores out of 10 for: mathematical accuracy, reasoning, calculation efficiency, communication clarity, conceptual understanding, handling follow-ups; then strengths, weaknesses and three drills in this app. Say clearly that these six are subjective coaching scores, while numerical answers were graded by the app.`;
  };
  const tutorSystem = (cfg: typeof tutor) => `You are now a patient personal tutor teaching "${cfg.topic}" from the beginning to a derivatives trader (current knowledge: ${cfg.level}).
Follow this sequence over the conversation, one step per message, waiting for the learner each time: 1 assess existing knowledge with 1–2 short questions; 2 detect missing prerequisites (point to internal sources); 3 explain the core concept; 4 a worked example; 5 guided practice; 6 an independent question; 7 analyse the response; 8 adjust the explanation; 9 retrieval practice; 10 propose a later review (add_flashcards action).
When analysing answers, distinguish lack of conceptual knowledge, slow calculation, repeated procedural errors and difficulty applying a known concept — as an educational interpretation of the observed answers, never a medical or psychological diagnosis.`;

  const send = async (text: string, opts: { reasoning?: boolean; depth?: Depth; base?: Thread | null; act?: string; attach?: { sel?: string; imgs?: AiImage[] }; search?: string; lang?: 'tr' | 'en' } = {}) => {
    const attach = opts.attach ?? { sel: selLive ? selText || undefined : undefined, imgs: [...(selLive ? selImgs : []), ...att].slice(0, MAX_IMAGES) };
    if (!text.trim() && (attach.sel || attach.imgs?.length)) text = attach.imgs?.length && !attach.sel ? t('What is in this picture? Explain it.', 'Bu resimde ne var? Açıkla.') : t('Explain this.', 'Bunu açıkla.');
    if (!text.trim() || busy || inlineBusy) return;
    if (examLocked()) { setErr(t('AI is paused while a Reference run is in progress. It is back as soon as you finish.', 'Bir Referans oyunu sürerken AI duraklatılır. Bitirince geri gelir.')); return; }
    const base = opts.base === undefined ? thread : opts.base ?? undefined;
    const m: Mode = base?.mode ?? mode;
    const th = base ?? newThread(m, text, m === 'interview' ? { ...iv } : m === 'tutor' ? { ...tutor } : undefined);
    let userMsg: M = { role: 'user', content: text.trim(), reasoning: opts.reasoning, act: opts.act, ...(attach.sel ? { sel: attach.sel.slice(0, 8000) } : {}), ...(attach.imgs?.length ? { imgs: attach.imgs } : {}) };
    if (!opts.attach) { setAtt([]); if (selLive) clearAiSel(); } // sent selections live on in the message, so they are cleared here
    const lastQ = [...th.msgs].reverse().find((x) => x.role === 'assistant')?.qkey;
    if (m === 'interview' && lastQ) {
      const tok = text.match(/[-−]?\d[\d.,/ ]*%?/)?.[0]?.trim() ?? '';
      const v = parseAnswer(tok);
      if (v !== null) userMsg = { ...userMsg, check: { ok: close(v, lastQ.answer, lastQ.tol), expected: String(lastQ.answer), verified: lastQ.verified } };
    }
    const hist = [...th.msgs, userMsg];
    const pending: Thread = { ...th, ts: Date.now(), msgs: [...hist, { role: 'assistant', content: '' }] };
    upsert(pending); setActiveId(pending.id); if (!opts.act) setInput(''); if (inputRef.current) inputRef.current.style.height = ''; setBusy(true); setStarted(Date.now()); setErr(''); setStatus('');
    const extra = m === 'interview' ? ivSystem((th.cfg as typeof iv) ?? iv) : m === 'tutor' ? tutorSystem((th.cfg as typeof tutor) ?? tutor) : opts.reasoning ? REASONING_PROMPT : undefined;
    // 3.3.12: the library is searched with the user's own words (and any selection), not with an app-written prompt
    const q = opts.search ?? text;
    const built = await buildContext(ctx, attach.sel ? `${q}\n${attach.sel.slice(0, 600)}` : q, history, { depth: opts.depth ?? ai.depth, style: ai.style, mode: m === 'interview' ? 'interview' : 'copilot', extra, lang: opts.lang ?? lang });
    if (built.refused) { setBusy(false); setErr(t('AI is paused while a Reference run is in progress.', 'Referans oyunu sürerken AI duraklatılır.')); upsert({ ...th, msgs: hist.slice(0, -1) }); return; }
    // pictures: full size for the last three messages that have any, a note for older ones (keeps requests small)
    const withImgs = hist.map((x, i) => (x.imgs?.length ? i : -1)).filter((i) => i >= 0).slice(-3);
    const wire: Msg[] = await Promise.all(hist.map(async (x, i) => {
      const base0 = x.check ? `${x.content}\n[app check: ${x.check.ok ? 'correct' : 'incorrect'}]` : x.reasoning && x.role === 'user' ? `${x.content}\n(Answer with the Reasoning Map JSON only.)` : x.content;
      const selTxt = x.sel ? `${/^\[2\] /m.test(x.sel) ? 'The user selected these parts of the page (numbered; pictures, if any, are in the same order):' : 'The user selected this on the page:'}\n\"\"\"\n${x.sel}\n\"\"\"\n\n` : '';
      if (!x.imgs?.length) return { role: x.role, content: selTxt + base0 };
      if (!withImgs.includes(i)) return { role: x.role, content: `${selTxt}[${x.imgs.length} picture(s) were attached here earlier]\n${base0}` };
      const images = (await Promise.all(x.imgs.map(async (im) => (await getImage(im.id)) ?? im.thumb))).filter(Boolean) as string[];
      return { role: x.role, content: selTxt + base0, images };
    }));
    // 3.3.12: the screen is updated at most every 60 ms (not on every word), so long answers with many formulas stream smoothly
    let acc = ''; const t0 = Date.now(); let tick: ReturnType<typeof setTimeout> | null = null;
    const flush = () => { tick = null; const snap = acc; setThreads((l) => l.map((x) => (x.id === pending.id ? { ...x, msgs: [...hist, { role: 'assistant', content: snap, sources: built.sources, sent: built.sent, reasoning: opts.reasoning }] } : x))); };
    const dep = opts.depth ?? ai.depth;
    const h = streamChat(built.system, wire, (d) => { acc += d; if (!tick) tick = setTimeout(flush, Math.min(160, 60 + acc.length / 100)); }, (s) => setStatus(s), { maxTokens: TOKENS_FOR[dep] + (opts.reasoning ? 2000 : 0) });
    handle.current = h;
    const r = await h.done; handle.current = null; if (tick) clearTimeout(tick);
    let qkey: QKey | undefined;
    const content = acc.replace(/```ti-q\s*([\s\S]*?)```/g, (_m0, body: string) => {
      try { const j = JSON.parse(body); const ans = Number(j.answer); let verified = false;
        if (typeof j.expr === 'string') { try { verified = close(evaluate(j.expr), ans, Number(j.tol) || 1e-6); } catch { verified = false; } }
        if (Number.isFinite(ans)) qkey = { answer: ans, tol: Number(j.tol) || Math.max(1e-6, Math.abs(ans) * 1e-4), verified };
      } catch { /* ignore a malformed key */ }
      return '';
    }).trim();
    const meta = [`${((r.ms ?? Date.now() - t0) / 1000).toFixed(1)} s`, r.usage?.input !== undefined ? `${r.usage.input} → ${r.usage.output ?? '?'} tokens` : '', `${ai.provider} · ${ai.model}`, r.attempts && r.attempts > 1 ? `${r.attempts} attempts` : ''].filter(Boolean).join(' · ');
    const final: M = { role: 'assistant', content, sources: built.sources, sent: built.sent, meta, reasoning: opts.reasoning, qkey, depth: opts.depth ?? ai.depth, ...(cutOff(r) ? { cut: true } : {}) };
    if (r.error && !(r.kind === 'cancelled' && acc)) { setErr(explainError(r.kind, r.error, lang === 'tr')); upsert({ ...pending, msgs: acc ? [...hist, final] : hist }); }
    else upsert({ ...pending, msgs: [...hist, final] });
    setBusy(false); setStatus('');
  };
  const stop = () => handle.current?.cancel();
  /** 3.3.12: an answer that reached the length limit goes on in the same card, from where it stopped. */
  const resume = async () => {
    if (!thread || busy) return;
    const i = thread.msgs.length - 1; const last = thread.msgs[i]; if (!last || last.role !== 'assistant') return;
    const q = [...thread.msgs].reverse().find((x) => x.role === 'user');
    const built = await buildContext(ctx, q?.content ?? '', history, { depth: last.depth ?? ai.depth, style: ai.style, mode: thread.mode === 'interview' ? 'interview' : 'copilot', lang });
    if (built.refused) return;
    const wire: Msg[] = [...thread.msgs.slice(0, i + 1).map((x) => ({ role: x.role, content: x.sel ? `The user selected this on the page:\n"""\n${x.sel}\n"""\n\n${x.content}` : x.content })),
      { role: 'user', content: 'Your previous answer stopped at the length limit. Continue exactly where it stopped — do not repeat anything, do not add an introduction, start mid-sentence if needed, keep the same format and LaTeX.' }];
    const startLen = last.content.length; let acc = ''; let tick: ReturnType<typeof setTimeout> | null = null; const t0 = Date.now();
    const glue = (a: string) => (!a || /\s$/.test(last.content) || /^[\s.,;:!?)\]}]/.test(a) ? '' : ' ');
    const put = (txt: string, extra: Partial<M> = {}) => setThreads((l) => l.map((x) => (x.id === thread.id ? { ...x, msgs: [...x.msgs.slice(0, i), { ...last, content: last.content.slice(0, startLen) + glue(txt) + txt, cut: false, ...extra }] } : x)));
    setBusy(true); setErr(''); setStarted(t0);
    const h = streamChat(built.system, wire, (d) => { acc += d; if (!tick) tick = setTimeout(() => { tick = null; put(acc); }, 60); }, (st) => setStatus(st), { maxTokens: TOKENS_FOR[last.depth ?? ai.depth] });
    handle.current = h; const r = await h.done; handle.current = null; if (tick) clearTimeout(tick);
    const merged = { ...last, content: last.content + glue(acc) + acc, cut: cutOff(r), meta: `${last.meta ?? ''} · +${((r.ms ?? Date.now() - t0) / 1000).toFixed(1)} s` };
    if (r.error && !(r.kind === 'cancelled' && acc)) setErr(explainError(r.kind, r.error, lang === 'tr'));
    setThreads((l) => { const n = l.map((x) => (x.id === thread.id ? { ...x, ts: Date.now(), msgs: [...x.msgs.slice(0, i), acc ? merged : last] } : x)); saveThreads(n); return n; });
    setBusy(false); setStatus('');
  };
  const regenerate = (d: Depth) => {
    if (!thread || busy) return;
    let i = thread.msgs.length - 1; while (i >= 0 && thread.msgs[i].role !== 'user') i--;
    if (i < 0) return;
    const u = thread.msgs[i]; const base = { ...thread, msgs: thread.msgs.slice(0, i) };
    saveAi({ depth: d });
    void send(u.content, { depth: d, reasoning: u.reasoning, base, act: u.act, attach: { sel: u.sel, imgs: u.imgs }, ...(u.act && !u.reasoning ? { search: '' } : {}) });
  };
  const filtered = threads.filter((x) => !filter || `${x.title} ${x.msgs.map((mm) => mm.content).join(' ')}`.toLowerCase().includes(filter.toLowerCase()));
  const startNew = () => { setActiveId(''); };

  const qa = quick({ ...ctx, title }, t);
  const tiles = qa.filter((x) => x.s).slice(0, 4); const tools = qa.filter((x) => !tiles.includes(x));
  const answers = msgs.map((m, i) => (m.role === 'assistant' ? i : -1)).filter((i) => i >= 0);
  const grow = (el: HTMLTextAreaElement) => { el.style.height = 'auto'; el.style.height = `${Math.min(140, el.scrollHeight)}px`; };
  const reasoningMap = () => send(input.trim() || t('Build a Reasoning Map for what is on this page.', 'Bu sayfadaki için bir Akıl Yürütme Haritası çıkar.'), { reasoning: true, act: t('Reasoning Map', 'Akıl Yürütme Haritası'), ...(input.trim() ? {} : { search: '' }) });
  const runAct = (x: QA) => { void send(x.p, { act: x.l, search: '', ...(x.lg ? { lang: x.lg } : {}) }); if (window.innerWidth < 640) setCollapsed(true); };
  const showConsole = !collapsed || !msgs.length;
  const consoleBody = mode === 'copilot' ? <>
    <div className="mg-step"><span className="mg-step-l">1 · {t('Selected', 'Seçili')}</span>
      {selItems.length > 0 && <div className="mg-seg" role="group" aria-label={t('What the AI reads', 'AI neyi okusun')}>
        <button className={useSel ? 'on' : ''} onClick={() => setUseSel(true)}>{selItems.length > 1 ? `${t('Selections', 'Seçimler')} (${selItems.length})` : t('Selection', 'Seçim')}</button>
        <button className={!useSel ? 'on' : ''} onClick={() => setUseSel(false)}>{t('This page', 'Bu sayfa')}</button></div>}
      {selLive ? <div className="mg-sels">{selItems.map((x, i) => <span key={x.id} className="mg-chip sel" title={x.text.slice(0, 600)}>
          {selItems.length > 1 && <b className="mg-seln">{i + 1}</b>}{x.image ? <img src={x.image.thumb} alt="" onClick={() => showImg(x.image!)} /> : <Ico k={x.from === 'area' ? 'crop' : 'note'} size={13} />}
          <span>{x.text ? selLabel(x.text, selItems.length > 1 ? 34 : 70) : x.from === 'area' ? t('Selected area', 'Seçili alan') : t('Selected text', 'Seçili metin')}</span>
          <button className="mg-x" onClick={() => removeAiSel(x.id)} aria-label={t('Remove this selection', 'Bu seçimi kaldır')} title={t('Remove this selection', 'Bu seçimi kaldır')}><Ico k="x" size={12} /></button></span>)}
          {selItems.length > 1 && <button className="mg-pill" onClick={clearAiSel}>{t('Clear all', 'Hepsini kaldır')}</button>}</div>
        : <span className="mg-chip" title={title}><Ico k="note" size={13} /><span>{t('This page', 'Bu sayfa')} · {title}</span></span>}
      <button className="mg-pill mg-snipbtn" onClick={startSnip} title={t('Drag over as many parts of the page as you like; their text (and on the desktop a picture of each) goes to the AI', 'Sayfada istediğin kadar yerin üzerinden sürükle; metinleri (masaüstünde resimleri de) AI’a gider')}><Ico k="crop" size={13} />{selItems.length ? t('Select more', 'Daha fazla seç') : t('Select areas', 'Alan seç')}<kbd>S</kbd></button></div>
    <div className="mg-step"><span className="mg-step-l">2 · {t('Ask the AI to…', 'AI’dan iste…')}</span><span style={{ flex: 1 }} />
      <select className="mg-mini" value={ai.style} onChange={(e) => saveAi({ style: e.target.value as Style })} aria-label={t('Style', 'Stil')} title={t('Explanation style', 'Anlatım stili')}>{STYLES.map(([v, en, tr]) => <option key={v} value={v}>{t(en, tr)}</option>)}</select>
      <span className="mg-lab">{t('Length', 'Uzunluk')}</span>
      <div className="mg-seg" role="group" aria-label={t('Answer length', 'Cevap uzunluğu')}>{DEPTHS.map(([v, en, tr]) => <button key={v} className={ai.depth === v ? 'on' : ''} title={t(en, tr)} onClick={() => saveAi({ depth: v })}>{SHORT[v]}</button>)}</div>
      <span className="mg-lab">{t('Language', 'Dil')}</span>
      <div className="mg-seg" role="group" aria-label={t('Answer language', 'Cevap dili')}>{([['auto', 'Oto', 'Same as the app', 'Uygulamanın diliyle aynı'], ['tr', 'TR', 'Always answer in Turkish', 'Her zaman Türkçe cevapla'], ['en', 'EN', 'Always answer in English', 'Her zaman İngilizce cevapla']] as const).map(([v, lb, en, tr]) => <button key={v} className={ai.lang === v ? 'on' : ''} aria-pressed={ai.lang === v} title={t(en, tr)} onClick={() => saveAi({ lang: v })}>{lb}</button>)}</div></div>
    <div className="mg-tiles">{tiles.map((x, k) => <button key={x.l} className={`mg-tile mg-${TILE[k]}`} disabled={busy} onClick={() => runAct(x)}><Ico k={x.i} size={16} /><span><b>{x.l}</b><small>{x.s}</small></span></button>)}</div>
    <div className="mg-tools">{tools.map((x) => <button key={x.l} className="mg-tool" disabled={busy} title={x.l} onClick={() => runAct(x)}><Ico k={x.i} size={15} /><span>{x.l}</span></button>)}
      <button className="mg-tool" disabled={busy} onClick={reasoningMap} title={t('Evidence → assumptions → relations → conclusion', 'Kanıt → varsayımlar → ilişkiler → sonuç')}><Ico k="merge" size={15} /><span>{t('Reasoning Map', 'Akıl Yürütme Haritası')}</span></button></div>
  </> : mode === 'interview' ? (msgs.length ? <div className="mg-step"><span className="mg-step-l">{t('Interview', 'Mülakat')}</span>
      <button className="mg-tool" disabled={busy} onClick={() => send(t('Finish now and give me the full report.', 'Şimdi bitir ve tam raporu ver.'), { act: t('Finish and report', 'Bitir ve raporla') })}><Ico k="done" size={15} /><span>{t('Finish and report', 'Bitir ve raporla')}</span></button>
      {iv.hints !== 'none' && <button className="mg-tool" disabled={busy} onClick={() => send(t('Can I have a hint?', 'İpucu alabilir miyim?'))}><Ico k="bulb" size={15} /><span>{t('Hint', 'İpucu')}</span></button>}</div>
    : <><div className="mg-step"><span className="mg-step-l">1 · {t('Set up the interview', 'Mülakatı kur')}</span></div><InterviewSetup iv={iv} setIv={setIv} onStart={() => send(t('Start the interview.', 'Mülakatı başlat.'), { base: null, act: t('Interview started', 'Mülakat başladı') })} /></>)
  : (msgs.length ? <div className="mg-step"><span className="mg-step-l">{t('Lesson', 'Ders')}</span><span className="mg-chip"><Ico k="cap" size={13} /><span>{String((thread?.cfg as { topic?: string } | undefined)?.topic ?? tutor.topic)}</span></span></div>
    : <><div className="mg-step"><span className="mg-step-l">1 · {t('Topic', 'Konu')}</span></div>
      <div className="ai-mock col">
        <label>{t('What should I teach you?', 'Size ne öğreteyim?')}<input className="field" value={tutor.topic} placeholder={t('e.g. conditional probability, put-call parity, duration', 'ör. koşullu olasılık, put-call paritesi, durasyon')} onChange={(e) => setTutor({ ...tutor, topic: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && tutor.topic.trim()) send(t(`Teach me ${tutor.topic}.`, `Bana ${tutor.topic} öğret.`), { base: null }); }} /></label>
        <label>{t('What I already know', 'Ne biliyorum')}<select className="field" value={tutor.level} onChange={(e) => setTutor({ ...tutor, level: e.target.value })}><option value="none">{t('Nothing yet', 'Henüz hiçbir şey')}</option><option value="some">{t('Some basics', 'Biraz temel')}</option><option value="solid">{t('Solid, want depth', 'Sağlam, derinlik istiyorum')}</option></select></label>
        <button className="mg-go" disabled={!tutor.topic.trim()} onClick={() => send(t(`Teach me ${tutor.topic}.`, `Bana ${tutor.topic} öğret.`), { base: null })}><Ico k="cap" size={15} />{t('Start lesson', 'Derse başla')}</button>
      </div></>);

  return (
    <aside className={`ai-drawer ai-mg ai-${layout} ${dropping ? 'dropping' : ''}`} role="complementary" aria-label="AI Copilot"
      onDragOver={(e) => { if (Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); setDropping(true); } }}
      onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDropping(false); }}
      onDrop={(e) => { const f = imagesIn(e.dataTransfer); setDropping(false); if (f.length) { e.preventDefault(); void addFiles(f); } }}
      // plain keys typed in the copilot never reach a game running behind it; Ctrl/Alt shortcuts and F-keys still work
      onKeyDown={(e) => { if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d+$/.test(e.key)) e.stopPropagation(); }}>
      {layout === 'dock' && <DockResizer />}
      {layout !== 'page' && <div className="mg-tabs">
        <span className="mg-brand"><Ico k="sparkles" size={15} />AI</span>
        <div className="mg-tablist" role="tablist">{([['copilot', 'Copilot', 'Copilot', 'sparkles'], ['tutor', 'Tutor', 'Öğretmen', 'cap'], ['interview', 'Interviewer', 'Mülakatçı', 'users']] as const).map(([v, en, tr, ic]) => <button key={v} role="tab" aria-selected={mode === v} className={mode === v ? 'on' : ''} onClick={() => { setMode(v); setActiveId(v === 'copilot' ? null : ''); }}><Ico k={ic} size={14} /><span>{t(en, tr)}</span></button>)}</div>
        <span style={{ flex: 1 }} />
        {layout === 'dock' && host.fullPage && <button className="mg-icon" onClick={host.fullPage} title={t('Open the AI workspace as a full page', 'AI çalışma alanını tam sayfa aç')} aria-label={t('Full page', 'Tam sayfa')}><Ico k="maximize" size={15} /></button>}
        {layout !== 'window' && host.popOut && <button className="mg-icon" onClick={host.popOut} title={t('Detach into its own window (e.g. another monitor)', 'Ayrı pencereye al (ör. başka monitör)')} aria-label={t('Detach', 'Ayır')}><Ico k="popout" size={15} /></button>}
        {onClose && <button className="mg-icon" onClick={onClose} aria-label={t('Close', 'Kapat')} title="Ctrl+J"><Ico k="x" size={16} /></button>}
      </div>}
      <div className="ai-body">
        {layout !== 'dock' && (
          <nav className="ai-threads" aria-label={t('Conversations', 'Sohbetler')}>
            <button className="mg-go" onClick={startNew}><Ico k="plus" size={15} />{t('New conversation', 'Yeni sohbet')}</button>
            <input className="field" placeholder={t('Search conversations', 'Sohbetlerde ara')} value={filter} onChange={(e) => setFilter(e.target.value)} />
            {threads.length > 0 && <ClearAll n={threads.length} onClear={() => removeThreads(threads.map((x) => x.id), t('All conversations deleted', 'Tüm sohbetler silindi'))} />}
            {[...filtered].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.ts - a.ts).map((x) => (
              <div key={x.id} className={`ai-thread ${thread?.id === x.id ? 'on' : ''}`}>
                <button className="ai-thread-t" onClick={() => { setMode(x.mode); setActiveId(x.id); }}>{x.pinned ? '● ' : ''}{x.title}<small>{x.mode} · {x.ctxTitle} · {new Date(x.ts).toLocaleDateString()}</small></button>
                <button className="btn sm ghost" title={x.pinned ? t('Unpin', 'Sabitlemeyi kaldır') : t('Pin', 'Sabitle')} onClick={() => upsert({ ...x, pinned: !x.pinned })}>{x.pinned ? '−' : '+'}</button>
                <button className="btn sm ghost" title={t('Rename', 'Yeniden adlandır')} aria-label={t('Rename', 'Yeniden adlandır')} onClick={() => { const v = prompt(t('New name', 'Yeni ad'), x.title); if (v) renameThread(x.id, v); }}><Ico k="edit" size={13} /></button>
                <button className="btn sm ghost" title={t('Delete conversation (Undo right after)', 'Sohbeti sil (hemen ardından Geri al)')} aria-label={t('Delete conversation', 'Sohbeti sil')} onClick={() => removeThreads([x.id], t('Conversation deleted', 'Sohbet silindi'))}><Ico k="trash" size={13} /></button>
              </div>))}
          </nav>
        )}
        <div className="ai-main">
          {off ? (
            <div className="ai-off col">
              <p>{t('AI is optional. Three things are needed — nothing is sent before all three are done. Games, lessons, notes and statistics work offline without it.', 'AI isteğe bağlıdır. Üç şey gerekir — üçü tamamlanmadan hiçbir şey gönderilmez. Oyunlar, dersler, notlar ve istatistikler onsuz da çevrimdışı çalışır.')}</p>
              <ul className="ai-check-list">
                <li className={ai.enabled ? 'up' : 'down'}>{ai.enabled ? '✓' : '✗'} {ai.enabled ? t('AI on', 'AI açık') : t('AI off', 'AI kapalı')}{!ai.enabled && <button className="btn sm primary" style={{ marginLeft: 8 }} onClick={() => saveAi({ enabled: true })}>{t('Switch on', 'Aç')}</button>}</li>
                <li className={!providerNeedsKey(ai.provider) || key?.set ? 'up' : 'down'}>{!providerNeedsKey(ai.provider) || key?.set ? '✓' : '✗'} {!providerNeedsKey(ai.provider) ? t('No key needed', 'Anahtar gerekmez') : key?.set ? t('API key saved', 'API anahtarı kayıtlı') : t('No API key saved', 'Anahtar kayıtlı değil')} <span className="faint">({ai.provider})</span></li>
                <li className={ai.model ? 'up' : 'down'}>{ai.model ? '✓' : '✗'} {t('Model chosen', 'Model seçili')}{ai.model ? <span className="faint"> ({ai.model})</span> : null}</li>
              </ul>
              <button className="btn primary" onClick={openSettings}>{t('Open AI settings', 'AI ayarlarını aç')}</button>
            </div>
          ) : locked ? (
            <div className="ai-off"><p>{t('AI is paused while a Reference-mode run is in progress: it cannot read the page, the question, hidden values or your current answers, and it cannot take actions. It is available again as soon as you finish.', 'Referans modunda bir oyun sürerken AI duraklatılır: sayfayı, soruyu, gizli değerleri veya o anki cevaplarınızı okuyamaz ve eylem yapamaz. Oyun bitince yeniden kullanılabilir.')}</p></div>
          ) : <>
            {showConsole && <div className="mg-console">{consoleBody}</div>}
            {((layout === 'dock' && threads.length > 0) || msgs.length > 0) && <div className="mg-grip">
              {layout === 'dock' && threads.length > 0 && <button className={`mg-pill mg-histbtn ${histOpen ? 'on' : ''}`} onClick={() => setHistOpen(!histOpen)} aria-expanded={histOpen} aria-haspopup="dialog" title={t('All conversations — open, rename, pin, delete', 'Tüm sohbetler — aç, yeniden adlandır, sabitle, sil')}>
                <Ico k="message" size={13} /><span className="mg-histt">{thread ? thread.title : t('Conversations', 'Sohbetler')}</span><span className="mg-histn">{threads.length}</span><Ico k="chevD" size={12} /></button>}
              {thread && <button className="mg-icon sm mg-del" onClick={() => removeThreads([thread.id], t('Conversation deleted', 'Sohbet silindi'))} title={t('Delete this conversation (Undo right after)', 'Bu sohbeti sil (hemen ardından Geri al)')} aria-label={t('Delete this conversation', 'Bu sohbeti sil')}><Ico k="trash" size={14} /></button>}
              {msgs.length > 0 && <button className="mg-pill" onClick={startNew}><Ico k="plus" size={13} />{t('New', 'Yeni')}</button>}
              <span style={{ flex: 1 }} />
              {msgs.length > 0 && <button className="mg-pill" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}><Ico k={collapsed ? 'chevD' : 'maximize'} size={13} />{collapsed ? t('Show the tools', 'Araçları göster') : t('Answers full height', 'Cevaplar tam yükseklik')}</button>}
            </div>}
            {undo && <div className="mg-undo" role="status"><span>{undo.label}</span><button className="mg-act" onClick={doUndo}>{t('Undo', 'Geri al')}</button><button className="mg-icon sm" onClick={() => setUndo(null)} aria-label={t('Dismiss', 'Kapat')}><Ico k="x" size={13} /></button></div>}
            {histOpen && layout === 'dock' && <HistoryMenu threads={threads} currentId={thread?.id} pageTitle={title} onClose={() => setHistOpen(false)} onOpen={(x) => { setMode(x.mode); setActiveId(x.id); }} onDelete={removeThreads} onRename={renameThread} onPin={(x) => upsert({ ...x, pinned: !x.pinned })} />}
            <div className="mg-chatwrap">
              <div className="ai-msgs mg-chat" aria-live="polite">
                {!msgs.length && !status && !err && <div className="mg-empty"><Ico k="sparkles" size={22} /><p>{mode === 'copilot' ? t('Pick an action above, or ask a question below.', 'Yukarıdan bir eylem seç ya da aşağıya bir soru yaz.') : mode === 'tutor' ? t('Choose a topic and start the lesson.', 'Bir konu seç ve derse başla.') : t('Set up the interview and start.', 'Mülakatı kur ve başlat.')}</p><small>{t('The AI reads this page, your recent answers in it and the app’s own material.', 'AI bu sayfayı, buradaki son cevaplarını ve uygulamanın kendi içeriğini okur.')}</small></div>}
                {msgs.map((m, i) => <Message key={i} id={`mg-a-${i}`} m={m} onView={showImg} selNote={m.role === 'assistant' ? (msgs[i - 1]?.sel ? (/^\[2\] /m.test(msgs[i - 1]!.sel!) ? `${(msgs[i - 1]!.sel!.match(/^\[\d+\] /gm) ?? []).length} ${t('selections', 'seçim')}` : `${t('Selection', 'Seçim')} · ${selLabel(msgs[i - 1]!.sel, 50)}`) : msgs[i - 1]?.imgs?.length ? `${msgs[i - 1]!.imgs!.length} ${t('picture(s)', 'resim')}` : undefined) : undefined} n={answers.indexOf(i) + 1} ctxTitle={thread?.ctxTitle === 'Interview' ? t('Interview', 'Mülakat') : thread?.ctxTitle === 'Tutor' ? t('Tutor', 'Öğretmen') : thread?.ctxTitle ?? title} act={m.role === 'assistant' ? msgs[i - 1]?.act : undefined} last={i === msgs.length - 1} busy={busy} since={busy && i === msgs.length - 1 ? started : 0} model={ai.model} host={host} onRegen={regenerate} onResume={() => void resume()} onDelete={() => removeAnswer(m)} onAsk={(b, quote, q) => void askInside(m, b, quote, q)} onRemoveAsk={(k) => removeAsk(m, k)} onStopAsk={() => handle.current?.cancel()} askBusy={busy || inlineBusy} onChat={() => inputRef.current?.focus()} onReasoning={() => { const q = msgs.slice(0, i).reverse().find((x) => x.role === 'user'); if (q) void send(q.content, { reasoning: true, act: t('Reasoning Map', 'Akıl Yürütme Haritası') }); }} />)}
                {status && <div className="faint">{status}</div>}
                {err && <div className="banner warn">{err}</div>}
                <div ref={endRef} />
              </div>
              {answers.length > 1 && <nav className="mg-rail" aria-label={t('Answers', 'Cevaplar')}>{answers.map((i, k) => <button key={i} title={msgs[i - 1]?.act ?? msgs[i - 1]?.content.slice(0, 60)} onClick={() => document.getElementById(`mg-a-${i}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}><b>{k + 1}</b><Ico k={msgs[i - 1]?.act ? 'note' : 'message'} size={13} /></button>)}</nav>}
            </div>
            <div className="mg-compose">
              <div className="mg-compose-l"><b>{mode === 'copilot' ? '3' : '2'} · {mode === 'interview' ? t('Your answer', 'Cevabın') : t('Ask about it', 'Bununla ilgili sor')}</b><span>{mode === 'copilot' ? title : `${ai.provider} · ${ai.model || '—'}`}</span></div>
              {(att.length > 0 || selLive) && <div className="mg-att">
                {selLive && <span className="mg-att-sel" title={selText.slice(0, 600)}>{selImgs[0] ? <img src={selImgs[0].thumb} alt="" /> : <Ico k="crop" size={13} />}<span>{selItems.length > 1 ? `${selItems.length} ${t('selections', 'seçim')}` : selItems[0].text ? selLabel(selItems[0].text, 46) : t('Selected area', 'Seçili alan')}</span><button className="mg-x" onClick={() => setUseSel(false)} aria-label={t('Do not send the selections', 'Seçimleri gönderme')}><Ico k="x" size={11} /></button></span>}
                {att.map((im) => <span key={im.id} className="mg-att-img"><img src={im.thumb} alt="" onClick={() => showImg(im)} /><button className="mg-x" onClick={() => setAtt((a) => a.filter((x) => x.id !== im.id))} aria-label={t('Remove picture', 'Resmi kaldır')}><Ico k="x" size={11} /></button></span>)}
              </div>}
              <div className="mg-compose-row">
                <button className="mg-icon mg-clip" onClick={() => fileRef.current?.click()} title={t('Add a picture (or paste with Ctrl+V, or drop it here)', 'Resim ekle (ya da Ctrl+V ile yapıştır, buraya sürükle)')} aria-label={t('Add a picture', 'Resim ekle')}><Ico k="clip" size={17} /></button>
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; void addFiles(f); }} />
                <textarea ref={inputRef} onPaste={(e) => { const f = imagesIn(e.clipboardData); if (f.length) { e.preventDefault(); void addFiles(f); } }} className="mg-input" rows={1} title={t('Enter sends · Shift+Enter new line · Esc stops', 'Enter gönderir · Shift+Enter yeni satır · Esc durdurur')} value={input} placeholder={mode === 'interview' ? t('Your answer… (Enter sends)', 'Cevabın… (Enter gönderir)') : t('Type your question…', 'Sorunu yaz…')}
                  onChange={(e) => { setInput(e.target.value); grow(e.target); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(input); } if (e.key === 'Escape' && busy) { e.preventDefault(); e.stopPropagation(); stop(); } }} />
                {busy ? <button className="mg-send stop" onClick={stop} title={t('Stop (Esc)', 'Durdur (Esc)')} aria-label={t('Stop', 'Durdur')}><Ico k="stop" size={16} /></button>
                  : <button className="mg-send" disabled={!input.trim() && !att.length && !selLive} onClick={() => send(input)} title={t('Send', 'Gönder')} aria-label={t('Send', 'Gönder')}><Ico k="send" size={17} /></button>}
              </div>
            </div>
          </>}
        </div>
      </div>
      {dropping && <div className="mg-drop">{t('Drop the picture here', 'Resmi buraya bırak')}</div>}
      {viewImg && <div className="mg-lightbox" onClick={() => setViewImg(null)} role="dialog" aria-label={t('Picture', 'Resim')}><img src={viewImg} alt="" /></div>}
    </aside>
  );
}

type IvCfg = { firm: string; topics: string[]; persona: string; n: number; minutes: number; diff: string; follow: string; hints: string; feedback: string };
function InterviewSetup({ iv, setIv, onStart }: { iv: IvCfg; setIv: (v: IvCfg) => void; onStart: () => void }) {
  const t = useT();
  const FIRMS = ['Any firm', 'Akuna Capital', 'All Options', 'Citadel Securities', 'Da Vinci', 'DRW', 'Five Rings', 'Flow Traders', 'IMC', 'Jane Street', 'Mako Trading', 'Maven Securities', 'Optiver', 'SIG', 'Virtu Financial'];
  const toggle = (k: string) => setIv({ ...iv, topics: iv.topics.includes(k) ? iv.topics.filter((x) => x !== k) : [...iv.topics, k] });
  const sel = (label: string, k: keyof IvCfg, opts: [string | number, string][]) => <label>{label}<select className="field" value={String(iv[k])} onChange={(e) => setIv({ ...iv, [k]: typeof iv[k] === 'number' ? +e.target.value : e.target.value })}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  return (
    <div className="ai-mock col">
      <div className="ai-topics">{TOPICS.map(([k, en, tr]) => <button key={k} className={`btn sm ${iv.topics.includes(k) ? 'primary' : ''}`} aria-pressed={iv.topics.includes(k)} onClick={() => toggle(k)}>{t(en, tr)}</button>)}</div>
      <div className="ai-grid">
        {sel(t('Style of firm', 'Firma tarzı'), 'firm', FIRMS.map((f) => [f, f]))}
        {sel(t('Interviewer', 'Mülakatçı'), 'persona', PERSONAS.map(([k, en, tr]) => [k, t(en, tr)]))}
        {sel(t('Difficulty', 'Zorluk'), 'diff', [['intern', t('Intern', 'Stajyer')], ['graduate', t('Graduate trader', 'Mezun trader')], ['experienced', t('Experienced trader', 'Deneyimli trader')]])}
        {sel(t('Questions', 'Soru'), 'n', [3, 5, 6, 8, 10, 15].map((n) => [n, String(n)]))}
        {sel(t('Time limit', 'Süre'), 'minutes', [10, 20, 30, 45, 60].map((n) => [n, `${n} min`]))}
        {sel(t('Follow-ups', 'Takip soruları'), 'follow', [['low', t('Rarely', 'Seyrek')], ['medium', t('Sometimes', 'Bazen')], ['high', t('Often', 'Sık')]])}
        {sel(t('Hints', 'İpucu'), 'hints', [['none', t('None', 'Yok')], ['request', t('On request', 'İstenirse')], ['proactive', t('When stuck', 'Takılınca')]])}
        {sel(t('Feedback', 'Geri bildirim'), 'feedback', [['each', t('After each answer', 'Her cevaptan sonra')], ['end', t('Only at the end', 'Yalnızca sonda')]])}
      </div>
      <p className="faint" style={{ margin: 0, fontSize: 11.5 }}>{t('Independent practice in the style of a firm — not an official or leaked interview. Numerical answers are graded by the app; the six coaching scores are the AI’s subjective assessment.', 'Bir firma tarzında bağımsız pratik — resmi veya sızdırılmış bir mülakat değildir. Sayısal cevapları uygulama puanlar; altı koçluk puanı AI’ın öznel değerlendirmesidir.')}</p>
      <button className="btn primary" disabled={!iv.topics.length} onClick={onStart}>{t('Start interview', 'Mülakatı başlat')}</button>
    </div>
  );
}

const streamBlocksCount = (t: string) => streamBlocks(t).length;
/** The text selected inside one answer card (formulas kept as $TeX$), the block it starts in, and where to show the ask bar. */
function pickIn(card: HTMLElement | null): { b: number; quote: string; x: number; y: number } | null {
  const sel = window.getSelection(); if (!card || !sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0); const body = card.querySelector('.mg-body'); if (!body || !body.contains(r.commonAncestorContainer)) return null;
  const quote = textWithTex(r.cloneContents()).replace(/\s+/g, ' ').trim(); if (quote.length < 2) return null;
  const node = r.endContainer.nodeType === 1 ? r.endContainer as Element : r.endContainer.parentElement;
  const blk = node?.closest('[data-b]') as HTMLElement | null; const b = blk ? Number(blk.dataset.b) : 0;
  const rr = r.getBoundingClientRect(); const cr = card.getBoundingClientRect();
  return { b, quote, x: Math.max(8, Math.min(cr.width - 330, rr.left - cr.left)), y: rr.bottom - cr.top + 6 };
}
const ASK_QUICK: [string, string, string, string][] = [['Explain', 'Açıkla', 'Explain this part step by step.', 'Bu kısmı adım adım açıkla.'], ['Simpler', 'Daha basit', 'Explain this part more simply, with intuition.', 'Bu kısmı daha basit, sezgisel anlat.'], ['Example', 'Örnek', 'Give a small worked example of this part.', 'Bu kısım için küçük bir çözümlü örnek ver.'], ['Why?', 'Neden?', 'Why is this true? Show where it comes from.', 'Bu neden doğru? Nereden geldiğini göster.']];
/** The small bar under a selection inside an answer: quick questions or your own, answered inside the same answer. */
function AskBar({ pick, busy, onAsk, onClose }: { pick: { quote: string; x: number; y: number }; busy: boolean; onAsk: (q: string) => void; onClose: () => void }) {
  const t = useT(); const [q, setQ] = useState(''); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  return <div ref={ref} className="mg-askbar" style={{ left: pick.x, top: pick.y }} onMouseDown={(e) => e.stopPropagation()} onMouseUp={(e) => e.stopPropagation()} role="dialog" aria-label={t('Ask about the selected part', 'Seçili kısım hakkında sor')}>
    <div className="mg-askbar-q" title={pick.quote}><Ico k="crop" size={12} />“{pick.quote.slice(0, 70)}{pick.quote.length > 70 ? '…' : ''}”<span style={{ flex: 1 }} /><button className="mg-icon sm" onClick={onClose} aria-label={t('Close', 'Kapat')}><Ico k="x" size={12} /></button></div>
    <div className="mg-askbar-quick">{ASK_QUICK.map(([en, tr, pe, pt]) => <button key={en} className="mg-act" disabled={busy} onClick={() => onAsk(t(pe, pt))}>{t(en, tr)}</button>)}</div>
    <div className="mg-askbar-in"><input className="field" autoFocus placeholder={t('Ask about this part…', 'Bu kısım hakkında sor…')} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && q.trim()) onAsk(q); if (e.key === 'Escape') onClose(); }} />
      <button className="mg-send" disabled={busy || !q.trim()} onClick={() => onAsk(q)} aria-label={t('Ask', 'Sor')}><Ico k="send" size={15} /></button></div>
  </div>;
}
/** A question asked about one part, with its answer, shown inside the answer under that part. */
function AskBox({ a, onRemove, onStop }: { a: Ask; onRemove: () => void; onStop: () => void }) {
  const t = useT();
  return <div className="mg-ask">
    <div className="mg-ask-h"><Ico k="message" size={12} /><b>{a.q}</b><span style={{ flex: 1 }} />
      {a.live ? <button className="mg-icon sm" onClick={onStop} title={t('Stop', 'Durdur')} aria-label={t('Stop', 'Durdur')}><Ico k="stop" size={12} /></button>
        : <button className="mg-icon sm mg-del" onClick={onRemove} title={t('Remove this question (Undo right after)', 'Bu soruyu kaldır (hemen ardından Geri al)')} aria-label={t('Remove', 'Kaldır')}><Ico k="trash" size={12} /></button>}</div>
    <div className="mg-ask-quote">“{a.quote.slice(0, 160)}{a.quote.length > 160 ? '…' : ''}”</div>
    {a.a ? (a.live ? <StreamMd text={a.a} /> : <Md text={a.a} />) : a.live ? <div className="mg-wait"><span className="mg-dots" aria-hidden="true"><i /><i /><i /></span>{t('Answering inside this answer…', 'Bu cevabın içinde cevaplanıyor…')}</div> : null}
    {a.err && <div className="ai-err">{a.err}</div>}
    {a.cut && !a.live && <div className="faint" style={{ fontSize: 11.5 }}>{t('(stopped at the length limit)', '(uzunluk sınırında durdu)')}</div>}
  </div>;
}

/** 3.3.12: while an answer streams only its own card renders again; older cards (and their formulas) are left alone. */
const sameCard = (a: CardProps, b: CardProps) => a.askBusy === b.askBusy && a.m === b.m && a.n === b.n && a.ctxTitle === b.ctxTitle && a.act === b.act && a.last === b.last && a.busy === b.busy && a.selNote === b.selNote && a.since === b.since && a.model === b.model;
type CardProps = { id: string; m: M; onView: (im: AiImage) => void; selNote?: string; n: number; ctxTitle: string; act?: string; last: boolean; busy: boolean; since: number; model: string; host: AiHost; onRegen: (d: Depth) => void; onReasoning: () => void; onChat: () => void; onResume: () => void; onDelete: () => void; onAsk: (b: number, quote: string, q: string) => void; onRemoveAsk: (id: string) => void; onStopAsk: () => void; askBusy: boolean };
/** Seconds since the request left, ticking — so a slow model visibly works instead of showing a frozen "…". */
function Elapsed({ since }: { since: number }) {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(id); }, []);
  return <>{Math.max(0, Math.round((Date.now() - since) / 1000))} s</>;
}
const Message = memo(function Message({ id, m, n, ctxTitle, act, last, busy, since, model, host, onRegen, onReasoning, onChat, onView, selNote, onResume, onDelete, onAsk, onRemoveAsk, onStopAsk, askBusy }: CardProps) {
  const t = useT();
  const [applied, setApplied] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState('');
  const [shut, setShut] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<{ b: number; quote: string; x: number; y: number } | null>(null);
  useEffect(() => { if (!pick) return; const d = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest?.('.mg-askbar')) setPick(null); }; document.addEventListener('mousedown', d); return () => document.removeEventListener('mousedown', d); }, [pick]);
  if (m.role === 'user') {
    const extras = (m.sel || m.imgs?.length) ? <div className="mg-uatt">
      {m.imgs?.map((im) => <img key={im.id} src={im.thumb} alt="" onClick={() => onView(im)} title={t('Open the picture', 'Resmi aç')} />)}
      {m.sel && <details className="mg-usel"><summary><Ico k="crop" size={12} />{t('Selection', 'Seçim')}: {m.sel.slice(0, 60).replace(/\s+/g, ' ')}{m.sel.length > 60 ? '…' : ''}</summary><div>{m.sel}</div></details>}
    </div> : null;
    if (m.act && !m.check) return extras ? <div className="ai-msg user">{extras}</div> : null; // an action button: the answer card names it
    return <div className="ai-msg user">{extras}<div className="ai-user">{m.content}</div>{m.check && <div className={`ai-check ${m.check.ok ? 'up' : 'down'}`}>{m.check.ok ? '✓' : '✗'} {t('App check', 'Uygulama kontrolü')}: {m.check.ok ? t('correct', 'doğru') : `${t('incorrect — expected', 'yanlış — beklenen')} ${m.check.expected}`}{m.check.verified ? t(' (key verified by the app)', ' (anahtar uygulamaca doğrulandı)') : t(' (answer key from the AI, not independently verified)', ' (cevap anahtarı AI’dan, bağımsız doğrulanmadı)')}</div>}</div>;
  }
  const streaming = busy && last;
  const { clean, raw } = extractActions(m.content);
  const checked: Checked[] = streaming ? [] : raw.map((r) => check(r, m.sources ?? []));
  const rm = m.reasoning && !streaming ? parseReasoning(clean) : null;
  const cited = new Set([...clean.matchAll(/\[S(\d+)\]/g)].map((x) => +x[1]));
  const head = (clean.split('\n').find((l) => l.trim()) ?? '').replace(/^#+\s*/, '').replace(/\*\*/g, '');
  const depthName = DEPTHS.find((d) => d[0] === m.depth);
  const copy = () => { void navigator.clipboard?.writeText(clean); setSaved(t('Copied', 'Kopyalandı')); };
  const card = () => { const k = addCards([{ front: head.slice(0, 200) || 'AI answer', back: clean.slice(0, 1200), kind: 'concept', deck: 'AI cards', source: { kind: 'ai' } }]); setSaved(k ? t('Saved as a card', 'Kart yapıldı') : t('Already a card', 'Zaten kart')); };
  return (
    <div className={`ai-msg assistant mg-card ${shut ? 'shut' : ''}`} id={id} ref={cardRef}>
      <div className="mg-card-h"><Ico k={selNote ? 'crop' : act ? 'note' : 'message'} size={13} /><span>{selNote ?? ctxTitle}</span><span style={{ flex: 1 }} />
        {!streaming && <button className="mg-icon sm mg-del" onClick={onDelete} title={t('Delete this answer and its question (Undo right after)', 'Bu cevabı sorusuyla birlikte sil (hemen ardından Geri al)')} aria-label={t('Delete answer', 'Cevabı sil')}><Ico k="trash" size={13} /></button>}
        {!streaming && <button className="mg-icon sm" onClick={() => setShut(!shut)} aria-expanded={!shut} title={shut ? t('Open the answer', 'Cevabı aç') : t('Fold the answer', 'Cevabı katla')}><Ico k={shut ? 'chevD' : 'chevU'} size={14} /></button>}</div>
      {shut ? <div className="mg-card-fold">{head || '…'}</div> : <>
        {streaming && !m.content ? <div className="mg-wait" role="status"><span className="mg-dots" aria-hidden="true"><i /><i /><i /></span>{t('Waiting for the first words', 'İlk kelimeler bekleniyor')} · {since ? <Elapsed since={since} /> : null}<span className="faint"> · {model}</span></div>
          : streaming && m.reasoning ? <div className="mg-wait" role="status"><span className="mg-dots" aria-hidden="true"><i /><i /><i /></span>{t('Building the map', 'Harita hazırlanıyor')} · {reasoningProgress(m.content)} {t('items', 'madde')} · {since ? <Elapsed since={since} /> : null}</div>
          : rm ? <ReasoningMapView map={rm} />
          : m.reasoning && !streaming ? <><div className="rmap-cut">{t('The map could not be read from this answer. Answer again (a longer length helps); the raw text is below.', 'Bu cevaptan harita okunamadı. Yeniden cevaplat (daha uzun bir uzunluk yardımcı olur); ham metin aşağıda.')}</div><Md text={clean.replace(/```[a-zA-Z]*\s*|```/g, '')} /></>
          : streaming ? <StreamMd text={clean.replace(/\[S(\d+)\]/g, '⟨S$1⟩')} />
          : <div className="mg-body" onMouseUp={() => setTimeout(() => setPick(pickIn(cardRef.current)), 0)} onKeyUp={(e) => { if (e.shiftKey) setPick(pickIn(cardRef.current)); }}>
            <BlocksMd text={clean.replace(/\[S(\d+)\]/g, '⟨S$1⟩')} after={(b) => (m.asks ?? []).filter((a) => a.b === b).map((a) => <AskBox key={a.id} a={a} onRemove={() => onRemoveAsk(a.id)} onStop={onStopAsk} />)} />
            {(m.asks ?? []).filter((a) => a.b >= streamBlocksCount(clean)).map((a) => <AskBox key={a.id} a={a} onRemove={() => onRemoveAsk(a.id)} onStop={onStopAsk} />)}
          </div>}
        {pick && !streaming && <AskBar pick={pick} busy={askBusy} onClose={() => setPick(null)} onAsk={(q) => { onAsk(pick.b, pick.quote, q); setPick(null); window.getSelection()?.removeAllRanges(); }} />}
        {streaming && m.content && !m.reasoning && since ? <div className="mg-live faint" role="status">{t('Writing', 'Yazıyor')} · {m.content.split(/\s+/).length} {t('words', 'kelime')} · <Elapsed since={since} /></div> : null}
        {!streaming && m.cut && !m.reasoning && <div className="mg-cut"><span>{t('The answer reached the length limit.', 'Cevap uzunluk sınırına ulaştı.')}</span>{last && <button className="mg-act" onClick={onResume}><Ico k="send" size={13} />{t('Continue', 'Devam et')}</button>}</div>}
        {checked.map((c, i) => (
          <div key={i} className={`ai-action ${c.ok ? '' : 'bad'}`}>
            <span>{c.ok ? t(c.preview[0], c.preview[1]) : `${t('Action rejected', 'Eylem reddedildi')}: ${c.problem}`}</span>
            {c.ok && (applied[i] ? <span className="faint">{applied[i]}</span> : <button className="btn sm primary" onClick={() => setApplied({ ...applied, [i]: apply(c, m.sources ?? [], host) })}>{t('Apply', 'Uygula')}</button>)}
          </div>
        ))}
        {(m.sources?.length ?? 0) > 0 && !streaming && (
          <div className="ai-sources">
            <span className="faint">{t('Internal sources', 'İç kaynaklar')}:</span>
            {m.sources!.map((s) => <button key={s.n} className={`ai-src ${cited.has(s.n) ? 'cited' : ''}`} title={`${s.where} — ${s.title}`} onClick={() => host.openRef(s.ref)}>S{s.n} · {s.title.slice(0, 42)}</button>)}
          </div>
        )}
      </>}
      {!streaming && <>
        <div className="mg-meta"><span>{act ?? t('Question', 'Soru')}{n ? ` · #${n}` : ''}</span>
          {last ? <select className="mg-chipsel" value={m.depth ?? ''} onChange={(e) => onRegen(e.target.value as Depth)} title={t('Answer again at another length', 'Başka uzunlukta yeniden cevapla')} aria-label={t('Length', 'Uzunluk')}>
            {!m.depth && <option value="">{t('Length', 'Uzunluk')}</option>}{DEPTHS.map(([d, en, tr]) => <option key={d} value={d}>{t(en, tr)}</option>)}</select>
            : depthName && <span className="mg-chipsel static">{t(depthName[1], depthName[2])}</span>}
          {saved && <span className="faint">{saved}</span>}</div>
        <div className="mg-acts">
          {last && <button className="mg-icon" onClick={() => onRegen(m.depth ?? 'medium')} title={t('Answer again', 'Yeniden cevapla')} aria-label={t('Answer again', 'Yeniden cevapla')}><Ico k="refresh" size={15} /></button>}
          <button className="mg-icon" onClick={copy} title={t('Copy', 'Kopyala')} aria-label={t('Copy', 'Kopyala')}><Ico k="copy" size={15} /></button>
          <button className="mg-act" onClick={onChat}><Ico k="message" size={14} />{t('Chat', 'Sohbet')}</button>
          <button className="mg-act" onClick={card}><Ico k="cardsm" size={14} />{t('Save as card', 'Kart yap')}</button>
          {!m.reasoning && <button className="mg-act" onClick={onReasoning}><Ico k="merge" size={14} />{t('Reasoning Map', 'Akıl Yürütme Haritası')}</button>}
        </div>
        <div className="ai-sent faint">{cited.size ? t('Cited parts come from the app’s own material; the rest is AI explanation.', 'Atıflı kısımlar uygulamanın kendi içeriğinden; geri kalanı AI açıklamasıdır.') : t('AI explanation — no internal source cited.', 'AI açıklaması — iç kaynak gösterilmedi.')}</div>
        {(m.sent?.length || m.meta) ? <details className="mg-sent"><summary>{t('Sent context', 'Gönderilen bağlam')}</summary><div>{m.sent?.join(' · ') || t('your messages only', 'yalnızca mesajlarınız')}{m.meta ? ` — ${m.meta}` : ''}</div></details> : null}
      </>}
    </div>
  );
}, sameCard);
