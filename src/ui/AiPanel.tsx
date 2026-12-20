// TRADING INTERVIEW AI Copilot — docked drawer, full page (AI Workspace) or detached window.
// Modes: Copilot (contextual), Tutor (teaches a topic from the beginning), Interviewer (realistic mock interview).
// Streaming answers with Stop, Short/Medium/Long/XL depth and reasoning styles, internal sources as clickable
// links, typed app actions with preview + Apply, Reasoning Map, conversation tabs with search and pins.
import { useEffect, useMemo, useRef, useState } from 'react';
import { explainError, keyInfo, providerNeedsKey, saveAi, streamChat, useAi, type Depth, type Msg, type Style } from '../lib/ai';
import { apply, check, extractActions, type Checked } from '../lib/aiactions';
import { buildContext, DEPTHS, STYLES, type AiCtx } from '../lib/aicontext';
import { examLocked } from '../lib/examlock';
import { close, parseAnswer, evaluate } from '../lib/evalexpr';
import { addCards } from '../lib/flashcards';
import type { SourceRef } from '../lib/knowledge';
import { loadPrefs, savePrefs, useT, type History } from '../lib/store';
import { Md } from './Md';
import { ReasoningMapView, REASONING_PROMPT, parseReasoning } from './ReasoningMap';

export type { AiCtx } from '../lib/aicontext';
export type AiMode = 'copilot' | 'tutor' | 'interview';
type Mode = AiMode;
interface Src { n: number; ref: SourceRef; title: string; where: string }
interface QKey { answer: number; tol: number; verified: boolean }
interface M extends Msg { sources?: Src[]; sent?: string[]; meta?: string; reasoning?: boolean; check?: { ok: boolean; expected: string; verified: boolean }; qkey?: QKey }
interface Thread { id: string; title: string; mode: Mode; ctxTitle: string; pinned?: boolean; ts: number; msgs: M[]; cfg?: Record<string, unknown> }
export interface AiHost { openGame: (id: string) => void; openRef: (r: SourceRef) => void; go: (page: string) => void; popOut?: () => void; fullPage?: () => void }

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

function quick(ctx: AiCtx, t: (a: string, b: string) => string): [string, string][] {
  const c = ctx.kind === 'library' ? ctx.libKind : ctx.kind;
  const common: [string, string][] = [[t('Explain this', 'Bunu açıkla'), t('Explain what is on this page clearly.', 'Bu sayfadakini net bir şekilde açıkla.')]];
  const cards: [string, string] = [t('Turn into flashcards', 'Karta dönüştür'), t('Turn the key facts of this page into 6–10 flashcards (add_flashcards action).', 'Bu sayfanın önemli bilgilerini 6–10 karta dönüştür (add_flashcards eylemi).')];
  if (c === 'game') return [
    [t('Explain the rules', 'Kuralları açıkla'), t('Explain this game’s rules simply, with one small worked example.', 'Bu oyunun kurallarını sade bir dille, küçük bir çözümlü örnekle anlat.')],
    [t('Fastest strategy', 'En hızlı strateji'), t('Teach me the fastest strategy and mental shortcuts for this game.', 'Bu oyun için en hızlı stratejiyi ve zihinsel kısayolları öğret.')],
    [t('Explain my last mistake', 'Son hatamı açıkla'), t('Explain my most recent wrong answer in this game: what went wrong, the fastest correct method, and a drill to fix it.', 'Bu oyundaki en son yanlış cevabımı açıkla: hata neydi, en hızlı doğru yöntem ne, düzeltmek için bir alıştırma.')],
    [t('5 similar problems', '5 benzer problem'), t('Give me five similar problems without answers; after I answer, check me. If they are pure arithmetic also add a practice_questions action.', 'Cevapsız beş benzer problem ver; cevaplayınca kontrol et. Saf aritmetikse bir practice_questions eylemi de ekle.')],
    [t('Compare methods', 'Yöntemleri karşılaştır'), t('Compare alternative calculation methods for this game’s typical question and say when each is fastest.', 'Bu oyunun tipik sorusu için farklı hesaplama yöntemlerini karşılaştır, hangisi ne zaman en hızlı söyle.')],
    [t('Targeted drill', 'Hedefli alıştırma'), t('From my recorded answers, recommend one targeted drill in this app and propose it as an action.', 'Kayıtlı cevaplarıma bakarak bu uygulamada tek bir hedefli alıştırma öner ve eylem olarak sun.')],
  ];
  if (c === 'lesson') return [...common,
    [t('Summarise', 'Özetle'), t('Summarise this lesson in the points I must remember.', 'Bu dersi hatırlamam gereken noktalar halinde özetle.')],
    [t('Intuitive example', 'Sezgisel örnek'), t('Show an intuitive example of the main concept.', 'Ana kavramın sezgisel bir örneğini göster.')],
    [t('Derive the formula', 'Formülü türet'), t('Derive the key formula of this lesson step by step.', 'Bu dersin temel formülünü adım adım türet.')],
    [t('Prerequisites', 'Ön koşullar'), t('Which prerequisites does this lesson assume? Point me to internal sources for each.', 'Bu ders hangi ön bilgileri varsayıyor? Her biri için iç kaynak göster.')],
    [t('Quiz me', 'Beni sına'), t('Quiz me on this lesson with 5 short questions, one at a time.', 'Bu ders hakkında beni 5 kısa soruyla, birer birer sına.')],
    [t('Exercise', 'Alıştırma'), t('Generate one exercise on this lesson (answer hidden until I reply).', 'Bu dersle ilgili bir alıştırma üret (cevabı ben yazana kadar gizli).')], cards];
  if (c === 'article') return [...common,
    [t('Summarise', 'Özetle'), t('Summarise this article.', 'Bu makaleyi özetle.')],
    [t('Explain terms', 'Terimleri açıkla'), t('Explain the technical terms used here.', 'Burada kullanılan teknik terimleri açıkla.')],
    [t('Key numbers', 'Önemli sayılar'), t('Extract the key numerical findings and what they imply.', 'Önemli sayısal bulguları ve ne anlama geldiklerini çıkar.')],
    [t('Explain the model', 'Modeli açıkla'), t('Explain any mathematical model used here, with its assumptions.', 'Burada kullanılan matematiksel modeli varsayımlarıyla açıkla.')],
    [t('Interview quiz', 'Mülakat sınavı'), t('Turn this article into a 5-question interview quiz, one question at a time.', 'Bu makaleyi birer birer sorulan 5 soruluk bir mülakat sınavına çevir.')], cards];
  if (c === 'question') return [
    [t('Hint (no answer)', 'İpucu (cevapsız)'), t('Give me one hint for this question without revealing the answer.', 'Bu soru için cevabı söylemeden tek bir ipucu ver.')],
    [t('Step by step', 'Adım adım'), t('Solve this question step by step.', 'Bu soruyu adım adım çöz.')],
    [t('Faster method', 'Daha hızlı yol'), t('Show the fastest mental method for this question.', 'Bu soru için en hızlı zihinsel yöntemi göster.')],
    [t('Challenge my answer', 'Cevabımı sına'), t('I will give my answer next; challenge it like an interviewer would.', 'Sıradaki mesajda cevabımı vereceğim; bir mülakatçı gibi sına.')],
    [t('Similar question', 'Benzer soru'), t('Give me a new question similar to this one (no answer yet).', 'Buna benzer yeni bir soru ver (henüz cevapsız).')],
    [t('Open related formulas', 'İlgili formüller'), t('Which formulas from the app are relevant here? Propose open_formulas with a search word.', 'Burada uygulamadaki hangi formüller ilgili? Bir arama kelimesiyle open_formulas öner.')], cards];
  if (c === 'performance' || c === 'home') return [
    [t('Performance patterns', 'Performans kalıpları'), t('Identify the patterns in my statistics and recurring mistakes, with the evidence.', 'İstatistiklerimdeki ve tekrarlayan hatalarımdaki kalıpları kanıtlarıyla göster.')],
    [t('Skill bottleneck', 'Darboğaz beceri'), t('Which skill is limiting my progress most? Show the numbers.', 'İlerlememi en çok hangi beceri sınırlıyor? Sayılarla göster.')],
    [t('Recurring mistakes', 'Tekrarlayan hatalar'), t('Explain my recurring mistakes across games and how to fix each, citing the examples.', 'Oyunlar arası tekrarlayan hatalarımı örnekleriyle açıkla ve her birinin çaresini söyle.')],
    [t('Most useful exercises', 'En faydalı alıştırmalar'), t('Recommend the three most useful exercises in this app now, as actions.', 'Şu an bu uygulamadaki en faydalı üç alıştırmayı eylem olarak öner.')],
    [t('Training plan', 'Antrenman planı'), t('Build a personalised 30-minute plan for today (build_plan action) and explain why.', 'Bugün için kişisel 30 dakikalık bir plan kur (build_plan eylemi) ve nedenini açıkla.')],
  ];
  return [...common, [t('How to use this page', 'Bu sayfa nasıl kullanılır'), t('How do I use this page well?', 'Bu sayfayı en iyi nasıl kullanırım?')]];
}

export default function AiPanel({ ctx, history, lang: appLang, onClose, openSettings, host, layout = 'dock', initialMode }: {
  ctx: AiCtx; history: History; lang: string; onClose?: () => void; openSettings: () => void; host: AiHost; layout?: 'dock' | 'page' | 'window'; initialMode?: Mode;
}) {
  const t = useT(); const ai = useAi();
  const lang: 'tr' | 'en' = ai.lang === 'auto' ? (appLang === 'tr' ? 'tr' : 'en') : ai.lang;
  const [threads, setThreads] = useState<Thread[]>(loadThreads);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(initialMode ?? 'copilot');
  useEffect(() => { if (initialMode) { setMode(initialMode); setActiveId(null); } }, [initialMode]);
  const [input, setInput] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [status, setStatus] = useState('');
  const [key, setKey] = useState<{ set: boolean } | null>(null);
  const [filter, setFilter] = useState('');
  const [h1, setH1] = useState('');
  const handle = useRef<{ cancel: () => void } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [iv, setIv] = useState(() => loadPrefs('ai.ivcfg', { firm: 'Any firm', topics: ['prob', 'mental'], persona: 'professional', n: 6, minutes: 20, diff: 'graduate', follow: 'medium', hints: 'request', feedback: 'each' }));
  const [tutor, setTutor] = useState(() => loadPrefs('ai.tutorcfg', { topic: '', level: 'some' }));
  useEffect(() => { savePrefs('ai.ivcfg', iv); }, [iv]);
  useEffect(() => { savePrefs('ai.tutorcfg', tutor); }, [tutor]);
  useEffect(() => { keyInfo(ai.provider).then(setKey); }, [ai]);
  useEffect(() => { const id = setTimeout(() => setH1((document.querySelector('.main h1')?.textContent ?? '').replace(/[☆★]/g, '').trim()), 250); return () => clearTimeout(id); }, [ctx.key]);
  // a detached AI window writes the same store: pick its changes up
  useEffect(() => { const h = (e: StorageEvent) => { if (e.key?.endsWith('prefs.ai.conv')) setThreads(loadThreads()); }; window.addEventListener('storage', h); return () => window.removeEventListener('storage', h); }, []);
  // another page can hand over a prompt (e.g. Brainteaser lab → "Ask the AI tutor")
  useEffect(() => { const take = () => { try { const p = sessionStorage.getItem('ti.aiPrompt'); if (p) { sessionStorage.removeItem('ti.aiPrompt'); setInput(p); setTimeout(() => (document.querySelector('.ai-input textarea') as HTMLTextAreaElement | null)?.focus(), 50); } } catch { /* ignore */ } }; take(); window.addEventListener('ti-ai-prompt', take); return () => window.removeEventListener('ti-ai-prompt', take); }, []);
  const sub = h1 || ctx.sub || '';
  const title = ctx.kind === 'game' || !sub || ctx.title.includes(sub) ? ctx.title : `${ctx.title} · ${sub}`;
  const thread = useMemo(() => threads.find((x) => x.id === activeId) ?? (mode === 'copilot' && activeId === null ? threads.filter((x) => x.mode === 'copilot' && x.ctxTitle === title).sort((a, b) => b.ts - a.ts)[0] : undefined), [threads, activeId, mode, title]);
  const msgs = thread?.msgs ?? [];
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs.length, msgs[msgs.length - 1]?.content.length]);
  const locked = examLocked();
  const off = !ai.enabled || !ai.model || (key && !key.set && providerNeedsKey(ai.provider));

  const upsert = (th: Thread) => setThreads((l) => { const n = [th, ...l.filter((x) => x.id !== th.id)]; saveThreads(n); return n; });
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

  const send = async (text: string, opts: { reasoning?: boolean; depth?: Depth; base?: Thread | null } = {}) => {
    if (!text.trim() || busy) return;
    if (examLocked()) { setErr(t('AI is paused while a Reference run is in progress. It is back as soon as you finish.', 'Bir Referans oyunu sürerken AI duraklatılır. Bitirince geri gelir.')); return; }
    const base = opts.base === undefined ? thread : opts.base ?? undefined;
    const m: Mode = base?.mode ?? mode;
    const th = base ?? newThread(m, text, m === 'interview' ? { ...iv } : m === 'tutor' ? { ...tutor } : undefined);
    let userMsg: M = { role: 'user', content: text.trim(), reasoning: opts.reasoning };
    const lastQ = [...th.msgs].reverse().find((x) => x.role === 'assistant')?.qkey;
    if (m === 'interview' && lastQ) {
      const tok = text.match(/[-−]?\d[\d.,/ ]*%?/)?.[0]?.trim() ?? '';
      const v = parseAnswer(tok);
      if (v !== null) userMsg = { ...userMsg, check: { ok: close(v, lastQ.answer, lastQ.tol), expected: String(lastQ.answer), verified: lastQ.verified } };
    }
    const hist = [...th.msgs, userMsg];
    const pending: Thread = { ...th, ts: Date.now(), msgs: [...hist, { role: 'assistant', content: '' }] };
    upsert(pending); setActiveId(pending.id); setInput(''); setBusy(true); setErr(''); setStatus('');
    const extra = m === 'interview' ? ivSystem((th.cfg as typeof iv) ?? iv) : m === 'tutor' ? tutorSystem((th.cfg as typeof tutor) ?? tutor) : opts.reasoning ? REASONING_PROMPT : undefined;
    const built = await buildContext(ctx, text, history, { depth: opts.depth ?? ai.depth, style: ai.style, mode: m === 'interview' ? 'interview' : 'copilot', extra, lang });
    if (built.refused) { setBusy(false); setErr(t('AI is paused while a Reference run is in progress.', 'Referans oyunu sürerken AI duraklatılır.')); upsert({ ...th, msgs: hist.slice(0, -1) }); return; }
    const wire: Msg[] = hist.map((x) => ({ role: x.role, content: x.check ? `${x.content}\n[app check: ${x.check.ok ? 'correct' : 'incorrect'}]` : x.reasoning && x.role === 'user' ? `${x.content}\n(Answer with the Reasoning Map JSON only.)` : x.content }));
    let acc = ''; const t0 = Date.now();
    const h = streamChat(built.system, wire, (d) => {
      acc += d;
      setThreads((l) => l.map((x) => (x.id === pending.id ? { ...x, msgs: [...hist, { role: 'assistant', content: acc, sources: built.sources, sent: built.sent, reasoning: opts.reasoning }] } : x)));
    }, (s) => setStatus(s));
    handle.current = h;
    const r = await h.done; handle.current = null;
    let qkey: QKey | undefined;
    const content = acc.replace(/```ti-q\s*([\s\S]*?)```/g, (_m0, body: string) => {
      try { const j = JSON.parse(body); const ans = Number(j.answer); let verified = false;
        if (typeof j.expr === 'string') { try { verified = close(evaluate(j.expr), ans, Number(j.tol) || 1e-6); } catch { verified = false; } }
        if (Number.isFinite(ans)) qkey = { answer: ans, tol: Number(j.tol) || Math.max(1e-6, Math.abs(ans) * 1e-4), verified };
      } catch { /* ignore a malformed key */ }
      return '';
    }).trim();
    const meta = [`${((r.ms ?? Date.now() - t0) / 1000).toFixed(1)} s`, r.usage?.input !== undefined ? `${r.usage.input} → ${r.usage.output ?? '?'} tokens` : '', `${ai.provider} · ${ai.model}`, r.attempts && r.attempts > 1 ? `${r.attempts} attempts` : ''].filter(Boolean).join(' · ');
    const final: M = { role: 'assistant', content, sources: built.sources, sent: built.sent, meta, reasoning: opts.reasoning, qkey };
    if (r.error && !(r.kind === 'cancelled' && acc)) { setErr(explainError(r.kind, r.error, lang === 'tr')); upsert({ ...pending, msgs: acc ? [...hist, final] : hist }); }
    else upsert({ ...pending, msgs: [...hist, final] });
    setBusy(false); setStatus('');
  };
  const stop = () => handle.current?.cancel();
  const regenerate = (d: Depth) => {
    if (!thread || busy) return;
    let i = thread.msgs.length - 1; while (i >= 0 && thread.msgs[i].role !== 'user') i--;
    if (i < 0) return;
    const u = thread.msgs[i]; const base = { ...thread, msgs: thread.msgs.slice(0, i) };
    saveAi({ depth: d });
    void send(u.content, { depth: d, reasoning: u.reasoning, base });
  };
  const filtered = threads.filter((x) => !filter || `${x.title} ${x.msgs.map((mm) => mm.content).join(' ')}`.toLowerCase().includes(filter.toLowerCase()));
  const startNew = () => { setActiveId(''); };

  return (
    <aside className={`ai-drawer ai-${layout}`} role="complementary" aria-label="AI Copilot"
      // plain keys typed in the copilot never reach a game running behind it; Ctrl/Alt shortcuts and F-keys still work
      onKeyDown={(e) => { if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d+$/.test(e.key)) e.stopPropagation(); }}>
      {layout !== 'page' && <div className="ai-head">
        <b>AI Copilot</b>
        <div className="seg sm">{([['copilot', 'Copilot', 'Copilot'], ['tutor', 'Tutor', 'Öğretmen'], ['interview', 'Interviewer', 'Mülakatçı']] as const).map(([v, en, tr]) => <button key={v} className={mode === v ? 'on' : ''} onClick={() => { setMode(v); setActiveId(v === 'copilot' ? null : ''); }}>{t(en, tr)}</button>)}</div>
        <span style={{ flex: 1 }} />
        {layout === 'dock' && host.fullPage && <button className="btn sm ghost" onClick={host.fullPage} title={t('Open the AI workspace as a full page', 'AI çalışma alanını tam sayfa aç')} aria-label={t('Full page', 'Tam sayfa')}>⤢</button>}
        {layout !== 'window' && host.popOut && <button className="btn sm ghost" onClick={host.popOut} title={t('Detach into its own window (e.g. another monitor)', 'Ayrı pencereye al (ör. başka monitör)')} aria-label={t('Detach', 'Ayır')}>⧉</button>}
        {onClose && <button className="btn sm ghost" onClick={onClose} aria-label={t('Close', 'Kapat')} title="Ctrl+J">×</button>}
      </div>}
      <div className="ai-body">
        {layout !== 'dock' && (
          <nav className="ai-threads" aria-label={t('Conversations', 'Sohbetler')}>
            <input className="field" placeholder={t('Search conversations', 'Sohbetlerde ara')} value={filter} onChange={(e) => setFilter(e.target.value)} />
            <button className="btn sm" onClick={startNew}>+ {t('New conversation', 'Yeni sohbet')}</button>
            {[...filtered].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.ts - a.ts).map((x) => (
              <div key={x.id} className={`ai-thread ${thread?.id === x.id ? 'on' : ''}`}>
                <button className="ai-thread-t" onClick={() => { setMode(x.mode); setActiveId(x.id); }}>{x.pinned ? '● ' : ''}{x.title}<small>{x.mode} · {x.ctxTitle} · {new Date(x.ts).toLocaleDateString()}</small></button>
                <button className="btn sm ghost" title={x.pinned ? t('Unpin', 'Sabitlemeyi kaldır') : t('Pin', 'Sabitle')} onClick={() => upsert({ ...x, pinned: !x.pinned })}>{x.pinned ? '−' : '+'}</button>
                <button className="btn sm ghost" title={t('Delete conversation', 'Sohbeti sil')} onClick={() => { if (confirm(t('Delete this conversation?', 'Bu sohbet silinsin mi?'))) setThreads((l) => { const n = l.filter((y) => y.id !== x.id); saveThreads(n); return n; }); }}>×</button>
              </div>))}
          </nav>
        )}
        <div className="ai-main">
          {mode === 'copilot' && <div className="ai-ctx faint">{title}</div>}
          <div className="ai-opts">
            <div className="seg sm" title={t('Explanation depth', 'Açıklama derinliği')}>{DEPTHS.map(([v, en, tr]) => <button key={v} className={ai.depth === v ? 'on' : ''} onClick={() => saveAi({ depth: v })}>{t(en, tr)}</button>)}</div>
            <select className="field sm" value={ai.style} onChange={(e) => saveAi({ style: e.target.value as Style })} aria-label={t('Style', 'Stil')}>{STYLES.map(([v, en, tr]) => <option key={v} value={v}>{t(en, tr)}</option>)}</select>
            {layout === 'dock' && threads.length > 0 && <select className="field sm" value={thread?.id ?? ''} onChange={(e) => { const x = threads.find((y) => y.id === e.target.value); if (x) { setMode(x.mode); setActiveId(x.id); } }} aria-label={t('Conversation', 'Sohbet')}>
              <option value="">{t('Conversations…', 'Sohbetler…')}</option>{threads.slice(0, 30).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>}
            {msgs.length > 0 && <button className="btn sm ghost" onClick={startNew}>{t('New', 'Yeni')}</button>}
          </div>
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
            {mode === 'interview' && !msgs.length && <InterviewSetup iv={iv} setIv={setIv} onStart={() => send(t('Start the interview.', 'Mülakatı başlat.'), { base: null })} />}
            {mode === 'tutor' && !msgs.length && (
              <div className="ai-mock col">
                <label>{t('What should I teach you?', 'Size ne öğreteyim?')}<input className="field" value={tutor.topic} placeholder={t('e.g. conditional probability, put-call parity, duration', 'ör. koşullu olasılık, put-call paritesi, durasyon')} onChange={(e) => setTutor({ ...tutor, topic: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && tutor.topic.trim()) send(t(`Teach me ${tutor.topic}.`, `Bana ${tutor.topic} öğret.`), { base: null }); }} /></label>
                <label>{t('What I already know', 'Ne biliyorum')}<select className="field" value={tutor.level} onChange={(e) => setTutor({ ...tutor, level: e.target.value })}><option value="none">{t('Nothing yet', 'Henüz hiçbir şey')}</option><option value="some">{t('Some basics', 'Biraz temel')}</option><option value="solid">{t('Solid, want depth', 'Sağlam, derinlik istiyorum')}</option></select></label>
                <button className="btn primary" disabled={!tutor.topic.trim()} onClick={() => send(t(`Teach me ${tutor.topic}.`, `Bana ${tutor.topic} öğret.`), { base: null })}>{t('Start lesson', 'Derse başla')}</button>
              </div>
            )}
            <div className="ai-msgs" aria-live="polite">
              {msgs.map((m, i) => <Message key={i} m={m} last={i === msgs.length - 1} busy={busy} host={host} onRegen={regenerate} onReasoning={() => { const q = msgs.slice(0, i).reverse().find((x) => x.role === 'user'); if (q) void send(q.content, { reasoning: true }); }} />)}
              {status && <div className="faint">{status}</div>}
              {err && <div className="banner warn">{err}</div>}
              <div ref={endRef} />
            </div>
            {mode === 'copilot' && <div className="ai-quick">{quick({ ...ctx, title }, t).map(([l, p]) => <button key={l} className="btn sm" disabled={busy} onClick={() => send(p)}>{l}</button>)}
              <button className="btn sm" disabled={busy} onClick={() => send(input.trim() || t('Build a Reasoning Map for what is on this page.', 'Bu sayfadaki için bir Akıl Yürütme Haritası çıkar.'), { reasoning: true })} title={t('Evidence → assumptions → relations → conclusion', 'Kanıt → varsayımlar → ilişkiler → sonuç')}>{t('Reasoning Map', 'Akıl Yürütme Haritası')}</button></div>}
            {mode === 'interview' && msgs.length > 0 && <div className="ai-quick"><button className="btn sm" disabled={busy} onClick={() => send(t('Finish now and give me the full report.', 'Şimdi bitir ve tam raporu ver.'))}>{t('Finish and report', 'Bitir ve raporla')}</button>{iv.hints !== 'none' && <button className="btn sm" disabled={busy} onClick={() => send(t('Can I have a hint?', 'İpucu alabilir miyim?'))}>{t('Hint', 'İpucu')}</button>}</div>}
            <div className="ai-input">
              <textarea className="field" rows={2} value={input} placeholder={mode === 'interview' ? t('Your answer… (Enter sends, Shift+Enter new line)', 'Cevabınız… (Enter gönderir, Shift+Enter yeni satır)') : t('Ask anything… (Enter sends, Shift+Enter new line, Esc stops)', 'Her şeyi sorun… (Enter gönderir, Shift+Enter yeni satır, Esc durdurur)')}
                onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(input); } if (e.key === 'Escape' && busy) { e.preventDefault(); e.stopPropagation(); stop(); } }} />
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="faint" style={{ fontSize: 11 }}>{ai.provider} · {ai.model || '—'}</span>
                {busy ? <button className="btn sm" onClick={stop}>{t('Stop', 'Durdur')}</button> : <button className="btn sm primary" disabled={!input.trim()} onClick={() => send(input)}>{t('Send', 'Gönder')}</button>}
              </div>
            </div>
          </>}
        </div>
      </div>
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

function Message({ m, last, busy, host, onRegen, onReasoning }: { m: M; last: boolean; busy: boolean; host: AiHost; onRegen: (d: Depth) => void; onReasoning: () => void }) {
  const t = useT();
  const [applied, setApplied] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState('');
  if (m.role === 'user') return <div className="ai-msg user"><div className="ai-user">{m.content}</div>{m.check && <div className={`ai-check ${m.check.ok ? 'up' : 'down'}`}>{m.check.ok ? '✓' : '✗'} {t('App check', 'Uygulama kontrolü')}: {m.check.ok ? t('correct', 'doğru') : `${t('incorrect — expected', 'yanlış — beklenen')} ${m.check.expected}`}{m.check.verified ? t(' (key verified by the app)', ' (anahtar uygulamaca doğrulandı)') : t(' (answer key from the AI, not independently verified)', ' (cevap anahtarı AI’dan, bağımsız doğrulanmadı)')}</div>}</div>;
  const streaming = busy && last;
  const { clean, raw } = extractActions(m.content);
  const checked: Checked[] = streaming ? [] : raw.map((r) => check(r, m.sources ?? []));
  const rm = m.reasoning && !streaming ? parseReasoning(clean) : null;
  const cited = new Set([...clean.matchAll(/\[S(\d+)\]/g)].map((x) => +x[1]));
  return (
    <div className="ai-msg assistant">
      {rm ? <ReasoningMapView map={rm} /> : <Md text={clean.replace(/\[S(\d+)\]/g, '⟨S$1⟩') || (streaming ? '…' : '')} />}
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
      {!streaming && (
        <div className="ai-foot">
          <span className="faint">{cited.size ? t('Cited parts come from the app’s own material; the rest is AI explanation.', 'Atıflı kısımlar uygulamanın kendi içeriğinden; geri kalanı AI açıklamasıdır.') : t('AI explanation — no internal source cited.', 'AI açıklaması — iç kaynak gösterilmedi.')}</span>
          <span style={{ flex: 1 }} />
          <button className="btn sm ghost" onClick={() => { void navigator.clipboard?.writeText(clean); setSaved(t('Copied', 'Kopyalandı')); }}>{t('Copy', 'Kopyala')}</button>
          <button className="btn sm ghost" onClick={() => { const n = addCards([{ front: (clean.split('\n').find((l) => l.trim()) ?? 'AI answer').replace(/^#+\s*/, '').slice(0, 200), back: clean.slice(0, 1200), kind: 'concept', deck: 'AI cards', source: { kind: 'ai' } }]); setSaved(n ? t('Saved as a card', 'Kart yapıldı') : t('Already a card', 'Zaten kart')); }}>{t('Save as card', 'Kart yap')}</button>
          {last && <>{DEPTHS.map(([d, en, tr]) => <button key={d} className="btn sm ghost" onClick={() => onRegen(d)} title={t('Answer again at this depth', 'Bu derinlikte yeniden cevapla')}>{t(en, tr)}</button>)}
            {!m.reasoning && <button className="btn sm ghost" onClick={onReasoning}>{t('Reasoning Map', 'Akıl Yürütme Haritası')}</button>}</>}
          {saved && <span className="faint">{saved}</span>}
        </div>
      )}
      {(m.sent?.length || m.meta) && !streaming && <div className="ai-sent faint">{t('Sent context', 'Gönderilen bağlam')}: {m.sent?.join(' · ') || t('your messages only', 'yalnızca mesajlarınız')}{m.meta ? ` — ${m.meta}` : ''}</div>}
    </div>
  );
}
