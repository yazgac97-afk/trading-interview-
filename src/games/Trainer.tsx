/** @jsxImportSource ../mathjsx */
// Interview Questions Trainer: the site's "create your own assessment" tool, offline. Timed sessions drawn from the
// interview question bank, configured by timer, number of questions, question length, difficulty, topics and answer
// type (multiple choice or typed). +1 for a right answer, 0 for wrong, skipped or unanswered. Each session ends with
// accuracy, correct answers per minute, pace per question and a full review with worked solutions; every attempt
// goes to the progress chart and to your own top scores per difficulty mode (Easy, Medium, Hard, Mixed).
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import raw from '../content/library/trainer.json';
import { QS, CAT_TR } from '../library/IQ';
import { loadPrefs, savePrefs, useLang, useT } from '../lib/store';
import { sampleFresh } from '../lib/fresh';
import { trainerCorrect } from '../lib/trainer';
import { shuffle } from '../lib/util';
import { answerNow } from '../lib/gameplay';
import { useAttemptLog } from '../lib/mode';
import { sfx } from '../lib/sound';
import { Md } from '../ui/Md';
import { NumBox, useNow } from '../ui/kit';
import { AnswerLine, BigPad, PlayStage, StageClock } from '../ui/PlayStage';

type Len = 'short' | 'long';
type Kind = 'mc' | 'open';
export interface TItem { s: string; len: Len; d: 1 | 2 | 3; top: string; sub: string; mc?: { o: string[]; a: string }; op?: string; tol?: number; q?: string; x?: string }
const DATA = raw as unknown as { updated: string; items: TItem[] };
const BANK = new Map(QS.map((q) => [q.s, q]));
export const TRAINER_ITEMS = DATA.items.filter((i) => BANK.has(i.s));
const TOPICS = [...new Set(TRAINER_ITEMS.map((i) => i.top))];
const SUBS = (top: string) => [...new Set(TRAINER_ITEMS.filter((i) => i.top === top).map((i) => i.sub))].sort();
const DIFF: Record<number, [string, string]> = { 1: ['Easy', 'Kolay'], 2: ['Medium', 'Orta'], 3: ['Hard', 'Zor'] };
const SUB_TR: Record<string, string> = {
  'Betting and Sizing': 'Bahis ve pozisyon boyutu', 'Combinatorial Analysis': 'Kombinatorik', 'Conditional Probability': 'Koşullu olasılık', 'Expected Value': 'Beklenen değer',
  'Game Puzzle': 'Oyun bulmacası', 'Game Theory': 'Oyun teorisi', General: 'Genel', 'Markov Chain Probability': 'Markov zinciri olasılığı', Estimation: 'Tahmin',
  'Solving Unknowns': 'Bilinmeyen çözme', Logical: 'Mantık', Modular: 'Modüler aritmetik', 'Out of the Box': 'Kalıp dışı', 'Pigeonhole Principle': 'Güvercin yuvası ilkesi',
  Simplification: 'Sadeleştirme', Summation: 'Toplam', Symmetry: 'Simetri', 'Economic Factors': 'Ekonomik etkenler', 'Financial Instruments': 'Finansal araçlar',
};

interface Settings {
  timer: number; count: number;
  lens: Len[]; lenAdv: boolean; lenShare: Record<Len, number>;
  diffs: number[]; diffAdv: boolean; diffShare: Record<number, number>;
  kind: Kind; off: string[]; // switched-off subtopics, "Topic::Sub"
  live: boolean;
}
const DEFAULTS: Settings = { timer: 15, count: 10, lens: ['short', 'long'], lenAdv: false, lenShare: { short: 80, long: 20 }, diffs: [1, 2], diffAdv: false, diffShare: { 1: 50, 2: 50, 3: 0 }, kind: 'mc', off: [], live: true };
const key = (i: TItem) => `${i.top}::${i.sub}`;
const usable = (i: TItem, k: Kind) => (k === 'mc' ? !!i.mc : !!i.op);

/** Whole numbers that add up to n, in proportion to the weights (largest remainder). */
function split(n: number, w: number[]): number[] {
  const tot = w.reduce((a, b) => a + b, 0) || 1;
  const raw = w.map((x) => (n * x) / tot); const out = raw.map(Math.floor);
  let left = n - out.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

function pool(s: Settings) { return TRAINER_ITEMS.filter((i) => usable(i, s.kind) && s.lens.includes(i.len) && s.diffs.includes(i.d) && !s.off.includes(key(i))); }

/** The session's questions: lengths by their share (default one in five long), difficulties by theirs (default equal),
 *  unseen questions first; a bucket that runs short is topped up from the rest of the selection. */
function draw(s: Settings): TItem[] {
  const P = pool(s); const n = Math.min(s.count, P.length);
  const lenW = s.lens.map((l) => (s.lenAdv ? s.lenShare[l] : l === 'short' ? 80 : 20));
  const diffW = s.diffs.map((d) => (s.diffAdv ? s.diffShare[d] ?? 0 : 1));
  const picked: TItem[] = [];
  split(n, s.lens.length === 1 ? [1] : lenW).forEach((nl, li) => {
    split(nl, diffW).forEach((nd, di) => {
      const b = P.filter((i) => i.len === s.lens[li] && i.d === s.diffs[di] && !picked.includes(i));
      picked.push(...sampleFresh(`trainer:${s.kind}`, b, Math.min(nd, b.length), (i) => i.s));
    });
  });
  if (picked.length < n) picked.push(...sampleFresh(`trainer:${s.kind}`, P.filter((i) => !picked.includes(i)), n - picked.length, (i) => i.s));
  return shuffle(picked);
}

interface Ans { given: string; ok: boolean; ms: number; skipped?: boolean }
interface Attempt { ts: number; correct: number; total: number; answered: number; perMin: number; acc: number; secs: number; kind: Kind; mode: string; timer: number }
const HKEY = 'trainer-history';
const modeOf = (s: Settings) => (s.diffs.length === 1 ? DIFF[s.diffs[0]][0] : 'Mixed');

export default function Trainer({ onFinish }: GameProps) {
  const t = useT(); const tr = useLang() === 'tr';
  const [s, setS0] = useState<Settings>(() => ({ ...DEFAULTS, ...loadPrefs('trainer-settings', DEFAULTS) }));
  const setS = (p: Partial<Settings>) => { const n = { ...s, ...p }; setS0(n); savePrefs('trainer-settings', n); };
  const [run, setRun] = useState<{ k: number; qs: TItem[] } | null>(null);
  const [hist, setHist] = useState<Attempt[]>(() => { const h = loadPrefs(HKEY, { list: [] as Attempt[] }).list; return Array.isArray(h) ? h : []; });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const P = useMemo(() => pool(s), [s]);
  const start = () => { const qs = draw(s); if (qs.length) setRun({ k: Date.now(), qs }); };

  if (run) return <Session key={run.k} qs={run.qs} s={s} onDone={(a, label) => { const h = [...hist, a].slice(-400); setHist(h); savePrefs(HKEY, { list: h }); onFinish({ score: a.correct, label, detail: `${a.correct}/${a.total} · ${a.perMin.toFixed(2)}/min · ${a.acc.toFixed(0)}%` }); }} onAgain={start} onSetup={() => setRun(null)} hist={hist} />;

  const tog = <T,>(arr: T[], v: T) => (arr.includes(v) ? (arr.length > 1 ? arr.filter((x) => x !== v) : arr) : [...arr, v]);
  const count = (top: string, sub?: string) => TRAINER_ITEMS.filter((i) => i.top === top && (!sub || i.sub === sub) && usable(i, s.kind) && s.lens.includes(i.len) && s.diffs.includes(i.d)).length;
  const topicOn = (top: string) => SUBS(top).some((x) => !s.off.includes(`${top}::${x}`));
  const setTopic = (top: string, on: boolean) => { const ks = SUBS(top).map((x) => `${top}::${x}`); setS({ off: on ? s.off.filter((k) => !ks.includes(k)) : [...new Set([...s.off, ...ks])] }); };
  const share = (shares: Record<string, number>, keys: string[], k: string, v: number, set: (r: Record<string, number>) => void) => {
    // moving one slider gives the difference to the others, so the shares always add up to 100 %
    const others = keys.filter((x) => x !== k); const rest = 100 - v; const cur = others.reduce((a, x) => a + (shares[x] ?? 0), 0);
    const out: Record<string, number> = { ...shares, [k]: v };
    const parts = split(rest, others.map((x) => (cur ? shares[x] ?? 0 : 1)));
    others.forEach((x, i) => { out[x] = parts[i]; });
    set(out);
  };
  const n = Math.min(s.count, P.length);
  const lenCounts = split(n, s.lens.length === 1 ? [1] : s.lens.map((l) => (s.lenAdv ? s.lenShare[l] : l === 'short' ? 80 : 20)));
  const diffCounts = split(n, s.diffs.map((d) => (s.diffAdv ? s.diffShare[d] ?? 0 : 1)));
  const name = (top: string) => (tr ? CAT_TR[top] ?? top : top);
  return (
    <div className="col trainer" style={{ maxWidth: 980 }}>
      <p className="muted" style={{ margin: 0 }}>{t('Timed sessions drawn from the interview question bank. Pen and paper are fine; leave the calculator alone.', 'Mülakat soru bankasından süreli oturumlar. Kâğıt kalem serbest, hesap makinesi yok.')}</p>
      <div className="tg-grid">
        <section className="panel col">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{t('Timer', 'Süre')}</b><b className="mono">{s.timer ? `${s.timer} ${t('min', 'dk')}` : t('Untimed', 'Süresiz')}</b></div>
          <input type="range" min={0} max={30} value={s.timer} onChange={(e) => setS({ timer: +e.target.value })} aria-label={t('Timer in minutes', 'Dakika olarak süre')} />
          <div className="row faint" style={{ justifyContent: 'space-between', fontSize: 12 }}><span>{t('Untimed', 'Süresiz')}</span><span>30 {t('min', 'dk')}</span></div>
        </section>
        <section className="panel col">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{t('Number of questions', 'Soru sayısı')}</b><b className="mono">{s.count}</b></div>
          <input type="range" min={1} max={30} value={s.count} onChange={(e) => setS({ count: +e.target.value })} aria-label={t('Number of questions', 'Soru sayısı')} />
          <div className="row faint" style={{ justifyContent: 'space-between', fontSize: 12 }}><span>1</span><span>30</span></div>
        </section>
        <section className="panel col">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{t('Question length', 'Soru uzunluğu')}</b>
            <span className="seg sm"><button className={!s.lenAdv ? 'on' : ''} onClick={() => setS({ lenAdv: false })}>{t('Default', 'Varsayılan')}</button><button className={s.lenAdv ? 'on' : ''} onClick={() => setS({ lenAdv: true })}>{t('Advanced', 'Gelişmiş')}</button></span></div>
          <div className="row">{(['short', 'long'] as Len[]).map((l) => <button key={l} className={`btn ${s.lens.includes(l) ? 'sel' : ''}`} aria-pressed={s.lens.includes(l)} onClick={() => setS({ lens: tog(s.lens, l) })}>{l === 'short' ? t('Short', 'Kısa') : t('Long', 'Uzun')}</button>)}</div>
          {s.lenAdv && s.lens.length > 1 && s.lens.map((l) => <label key={l} className="row" style={{ gap: 8 }}><span style={{ width: 60 }}>{l === 'short' ? t('Short', 'Kısa') : t('Long', 'Uzun')}</span><input type="range" min={0} max={100} step={5} value={s.lenShare[l]} style={{ flex: 1 }} onChange={(e) => share(s.lenShare, s.lens, l, +e.target.value, (r) => setS({ lenShare: r as Record<Len, number> }))} /><span className="mono" style={{ width: 44, textAlign: 'right' }}>{s.lenShare[l]}%</span></label>)}
          <p className="faint" style={{ margin: 0, fontSize: 12.5 }}>{t('Short questions are quick checks like the ones in online assessments; long ones are multi-step problems from later rounds. By default about one in five is long.', 'Kısa sorular online testlerdeki gibi hızlı kontrollerdir; uzunlar sonraki turlardan çok adımlı problemlerdir. Varsayılan olarak yaklaşık beşte biri uzundur.')}</p>
          {s.lens.length > 1 && <p className="faint" style={{ margin: 0, fontSize: 12.5 }}>{t(`In a session of ${n}: ${lenCounts[0]} short, ${lenCounts[1]} long.`, `${n} soruluk oturumda: ${lenCounts[0]} kısa, ${lenCounts[1]} uzun.`)}</p>}
        </section>
        <section className="panel col">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{t('Difficulty', 'Zorluk')}</b>
            <span className="seg sm"><button className={!s.diffAdv ? 'on' : ''} onClick={() => setS({ diffAdv: false })}>{t('Default', 'Varsayılan')}</button><button className={s.diffAdv ? 'on' : ''} onClick={() => setS({ diffAdv: true })}>{t('Advanced', 'Gelişmiş')}</button></span></div>
          <div className="row">{[1, 2, 3].map((d) => <button key={d} className={`btn diffbtn d${d} ${s.diffs.includes(d) ? 'sel' : ''}`} aria-pressed={s.diffs.includes(d)} onClick={() => { const diffs = tog(s.diffs, d).sort(); const ds = { ...s.diffShare }; split(100, diffs.map(() => 1)).forEach((v, i) => { ds[diffs[i]] = v; }); setS({ diffs, diffShare: ds }); }}>{t(DIFF[d][0], DIFF[d][1])}</button>)}</div>
          {s.diffAdv && s.diffs.length > 1 && s.diffs.map((d) => <label key={d} className="row" style={{ gap: 8 }}><span style={{ width: 60 }}>{t(DIFF[d][0], DIFF[d][1])}</span><input type="range" min={0} max={100} step={5} value={s.diffShare[d] ?? 0} style={{ flex: 1 }} onChange={(e) => share(s.diffShare as unknown as Record<string, number>, s.diffs.map(String), String(d), +e.target.value, (r) => setS({ diffShare: Object.fromEntries(Object.entries(r).map(([k, v]) => [+k, v])) }))} /><span className="mono" style={{ width: 44, textAlign: 'right' }}>{s.diffShare[d] ?? 0}%</span></label>)}
          <p className="faint" style={{ margin: 0, fontSize: 12.5 }}>{t('By default the selected difficulties share the questions equally; choose Advanced to set your own mix.', 'Varsayılan olarak seçilen zorluklar soruları eşit paylaşır; kendi karışımınız için Gelişmiş\'i seçin.')}</p>
          {s.diffs.length > 1 && <p className="faint" style={{ margin: 0, fontSize: 12.5 }}>{t(`In a session of ${n}: `, `${n} soruluk oturumda: `)}{s.diffs.map((d, i) => `${diffCounts[i]} ${t(DIFF[d][0], DIFF[d][1]).toLowerCase()}`).join(', ')}.</p>}
        </section>
      </div>
      <section className="panel col">
        <b>{t('Answer type', 'Cevap tipi')}</b>
        <div className="seg"><button className={s.kind === 'mc' ? 'on' : ''} onClick={() => setS({ kind: 'mc' })}>{t('Multiple choice', 'Çoktan seçmeli')}</button><button className={s.kind === 'open' ? 'on' : ''} onClick={() => setS({ kind: 'open' })}>{t('Open answer', 'Açık cevap')}</button></div>
        <p className="faint" style={{ margin: 0, fontSize: 12.5 }}>{t('Open answers use questions with a numeric answer only, so fewer topics qualify.', 'Açık cevapta yalnızca sayısal cevaplı sorular kullanılır, bu yüzden daha az konu uygun.')}</p>
      </section>
      <section className="panel col">
        <b>{t('Topics', 'Konular')}</b>
        {TOPICS.map((top) => {
          const c = count(top); if (!c) return null;
          return (
            <div key={top} className="tg-topic">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={topicOn(top)} onChange={(e) => setTopic(top, e.target.checked)} /><b>{name(top)}</b><span className="faint">{c} {t('questions', 'soru')}</span></label>
                {SUBS(top).length > 1 && <button className="btn ghost sm" aria-expanded={!!open[top]} onClick={() => setOpen({ ...open, [top]: !open[top] })}>{open[top] ? t('Hide subtopics', 'Alt konuları gizle') : t('Subtopics', 'Alt konular')}</button>}
              </div>
              {open[top] && <div className="tg-subs">{SUBS(top).map((sub) => { const k = `${top}::${sub}`; const cs = count(top, sub); return (
                <label key={sub} className={`row ${cs ? '' : 'faint'}`} style={{ gap: 8 }}><input type="checkbox" disabled={!cs} checked={!s.off.includes(k)} onChange={(e) => setS({ off: e.target.checked ? s.off.filter((x) => x !== k) : [...s.off, k] })} />{tr ? SUB_TR[sub] ?? sub : sub}<span className="faint">{cs}</span></label>); })}</div>}
            </div>
          );
        })}
      </section>
      <section className="panel row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <span className="muted">{P.length ? `${n} ${t('questions', 'soru')} · ${s.timer ? `${s.timer} ${t('min', 'dk')}` : t('untimed', 'süresiz')} · ~${P.length} ${t('available', 'uygun soru')}${s.lenAdv || s.diffAdv ? ` · ${t('custom mix', 'özel karışım')}` : ''}` : t('Select at least one topic.', 'En az bir konu seçin.')}</span>
        <span className="row" style={{ gap: 12 }}>
          <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={s.live} onChange={(e) => setS({ live: e.target.checked })} />{t('Show live score', 'Canlı skoru göster')}</label>
          <button className="btn primary lg" data-go="1" disabled={!P.length} onClick={start}>{t('Start Test', 'Testi başlat')}</button>
        </span>
      </section>
      <History hist={hist} />
    </div>
  );
}

function Session({ qs, s, onDone, onAgain, onSetup, hist }: { qs: TItem[]; s: Settings; onDone: (a: Attempt, label: string) => void; onAgain: () => void; onSetup: () => void; hist: Attempt[] }) {
  const practice = usePractice();
  const t = useT(); const tr = useLang() === 'tr';
  const log$ = useAttemptLog();
  const [i, setI] = useState(0);
  const [val, setVal] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [ans, setAns] = useState<Ans[]>([]);
  const [startedAt] = useState(() => Date.now());
  const [shownAt, setShownAt] = useState(() => Date.now());
  const [endAt] = useState(() => (s.timer ? Date.now() + s.timer * 60000 : Infinity));
  const [paused, setPaused] = useState<number | null>(null);
  const [pausedMs, setPausedMs] = useState(0);
  const [over, setOver] = useState<number | null>(null);
  const now = useNow(250, over === null && paused === null);
  const reported = useRef(false);
  const options = useMemo(() => qs.map((q) => (q.mc ? q.mc.o : [])), [qs]);
  const q = qs[i];
  const record = (given: string, skipped = false) => {
    if (over !== null || paused !== null) return;
    const right = q.mc ? q.mc.a : q.op!;
    const ok = !skipped && (s.kind === 'mc' ? given === right : trainerCorrect(given, right, q.tol));
    if (!skipped) (ok ? sfx.good() : sfx.bad());
    const ms = answerNow() - shownAt;
    const bank = BANK.get(q.s)!;
    log$({ k: `trainer:${q.top}:${q.sub}`, q: bank.t, a: right, u: skipped ? '' : given, ok, ms, c: `${s.kind} · ${modeOf(s)}` });
    const next = [...ans, { given, ok, ms, skipped }];
    setAns(next); setVal(''); setSel(null); setShownAt(Date.now());
    if (i + 1 >= qs.length) setOver(Date.now()); else setI(i + 1);
  };
  useEffect(() => { if (!practice && over === null && paused === null && now >= endAt) setOver(endAt); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const correct = ans.filter((a) => a.ok).length;
  const activeMs = (over ?? now) - startedAt - pausedMs;
  const stats = useMemo(() => {
    const secs = Math.max(1, ((over ?? Date.now()) - startedAt - pausedMs) / 1000);
    const answered = ans.filter((a) => !a.skipped).length;
    return { correct, total: qs.length, answered, secs, perMin: correct / (secs / 60), acc: (correct / qs.length) * 100 };
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (over === null || reported.current) return; reported.current = true;
    const a: Attempt = { ts: Date.now(), correct: stats.correct, total: stats.total, answered: stats.answered, perMin: stats.perMin, acc: stats.acc, secs: stats.secs, kind: s.kind, mode: modeOf(s), timer: s.timer };
    onDone(a, `${s.kind === 'mc' ? 'MC' : 'Open'} · ${modeOf(s)} · ${qs.length}q${s.timer ? ` · ${s.timer} min` : ''}`);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  if (over !== null) return <Results qs={qs} ans={ans} s={s} stats={stats} onAgain={onAgain} onSetup={onSetup} hist={hist} />;
  const bank = BANK.get(q.s)!;
  const text = q.q ?? bank.q ?? '';
  const meta = `${t(DIFF[q.d][0], DIFF[q.d][1])} · ${q.len === 'short' ? t('Short', 'Kısa') : t('Long', 'Uzun')} · ${tr ? SUB_TR[q.sub] ?? q.sub : q.sub}`;
  return (
    <PlayStage
      time={<StageClock endAt={s.timer ? endAt + pausedMs + (paused !== null ? now - paused : 0) : undefined} elapsed={s.timer ? undefined : activeMs / 1000} now={paused ?? now} warn={60} />}
      score={s.live ? <span data-plain="1">{correct}</span> : <span data-plain="1">{ans.length}</span>} scoreLabel={s.live ? t('SCORE', 'SKOR') : t('ANSWERED', 'CEVAPLANAN')}
      pause={s.timer ? undefined : { paused: paused !== null, toggle: () => { if (paused === null) setPaused(Date.now()); else { setPausedMs((p) => p + Date.now() - paused); setPaused(null); setShownAt((x) => x + Date.now() - paused); } } }}
      onExit={() => setOver(Date.now())}
      countdown={!!s.timer}
      progress={s.timer ? (endAt + pausedMs - now) / (s.timer * 60000) : i / qs.length}
      qLabel={`${t('Question', 'Soru')} ${i + 1} / ${qs.length}`}
      sub={<span data-plain="1">{meta}</span>}
    >
      <div className="stage-text trainer-q"><h3 className="trainer-title">{bank.t}</h3><Md text={text} nums /></div>
      {s.kind === 'mc' ? (
        <div className="stage-choices">{options[i].map((o, k) => <button key={o + k} className={`stage-key ${sel === o ? 'sel' : ''}`} aria-pressed={sel === o} onClick={() => setSel(o)}><span className="stage-kn" data-plain="1">{k + 1}</span><Md text={o} className="opt" nums /></button>)}</div>
      ) : (<>
        <AnswerLine value={val}><NumBox value={val} onChange={setVal} onEnter={() => val.trim() && record(val)} autoFocus big padOnly placeholder="?" /></AnswerLine>
        <BigPad value={val} onChange={setVal} onEnter={() => val.trim() && record(val)} allowFrac allowSpace />
      </>)}
      <div className="stage-navrow trainer-nav">
        <button className="stage-key" onClick={() => record('', true)}>{t('Skip', 'Atla')}</button>
        {s.kind === 'mc' && <button className="stage-ok" disabled={!sel} onClick={() => sel && record(sel)}>{t('Submit', 'Gönder')}</button>}
      </div>
    </PlayStage>
  );
}

function Results({ qs, ans, s, stats, onAgain, onSetup, hist }: { qs: TItem[]; ans: Ans[]; s: Settings; stats: { correct: number; total: number; answered: number; secs: number; perMin: number; acc: number }; onAgain: () => void; onSetup: () => void; hist: Attempt[] }) {
  const t = useT();
  const [show, setShow] = useState<Record<number, boolean>>({});
  const pace = stats.answered ? stats.secs / Math.max(1, ans.length) : 0;
  const mins = Math.floor(stats.secs / 60); const secs = Math.round(stats.secs % 60);
  return (
    <div className="col fade-in" style={{ maxWidth: 980 }}>
      <section className="panel">
        <div className="result-hero">
          <div><div className="muted" style={{ fontSize: 13 }}>{t('Session score', 'Oturum skoru')}</div><div className="score">{stats.correct} / {stats.total}</div><div className="lbl2">{t('correct answers', 'doğru cevap')}</div></div>
          <div className="vs">
            <div>{t('Correct / min', 'Doğru / dk')}<b className="gold">{stats.perMin.toFixed(2)}</b></div>
            <div>{t('Accuracy', 'Doğruluk')}<b>{stats.acc.toFixed(0)}%</b></div>
            <div>{t('Pace', 'Tempo')}<b>{pace < 10 ? pace.toFixed(1) : pace.toFixed(0)} {t('s / question', 'sn / soru')}</b></div>
            <div>{t('Time used', 'Kullanılan süre')}<b>{mins}:{String(secs).padStart(2, '0')}</b></div>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" onClick={onSetup}>{t('Change settings', 'Ayarları değiştir')}</button>
            <button className="btn primary lg" data-go="1" onClick={onAgain}>{t('New session', 'Yeni oturum')}</button>
          </div>
        </div>
        {stats.total < 10 && <p className="faint" style={{ margin: '8px 0 0' }}>{t('Sessions of fewer than 10 questions count for your progress but not for your top scores.', '10 sorudan kısa oturumlar ilerlemenize sayılır ama en iyi skorlarınıza girmez.')}</p>}
      </section>
      <section className="panel col">
        <div className="panel-h">{t('Review', 'İnceleme')}</div>
        {qs.map((q, k) => {
          const a = ans[k]; const bank = BANK.get(q.s)!; const right = q.mc ? q.mc.a : q.op! + (q.tol ? ` (±${q.tol * 100}%)` : '');
          const st = !a ? 'none' : a.skipped ? 'skip' : a.ok ? 'ok' : 'bad';
          return (
            <div key={q.s} className={`tg-rev ${st}`}>
              <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
                <b><span>{k + 1}.</span> {bank.t}</b>
                <span className={`pill ${st === 'ok' ? 'up' : st === 'bad' ? 'down' : ''}`}>{st === 'ok' ? t('Correct', 'Doğru') : st === 'bad' ? t('Wrong', 'Yanlış') : st === 'skip' ? t('Skipped', 'Atlandı') : t('Unanswered', 'Cevaplanmadı')}</span>
              </div>
              <Md text={q.q ?? bank.q ?? ''} nums />
              <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
                <span>{t('Your answer', 'Cevabınız')}: {a && !a.skipped ? <Md className="inline" text={a.given} nums /> : <span className="faint">–</span>}</span>
                <span>{t('Correct answer', 'Doğru cevap')}: <Md className="inline" text={right} nums /></span>
                {a && <span className="faint">{(a.ms / 1000).toFixed(1)} {t('s', 'sn')}</span>}
              </div>
              <div className="row">
                <button className="btn sm" aria-expanded={!!show[k]} onClick={() => setShow({ ...show, [k]: !show[k] })}>{show[k] ? t('Hide solution', 'Çözümü gizle') : t('Worked solution', 'Adım adım çözüm')}</button>
                <button className="btn sm ghost" onClick={() => window.dispatchEvent(new CustomEvent('ti-open-question', { detail: bank.id }))}>{t('Open in the question bank', 'Soru bankasında aç')}</button>
              </div>
              {show[k] && <div className="tg-sol"><Md text={q.x ?? bank.sol ?? ''} nums /></div>}
            </div>
          );
        })}
      </section>
      <History hist={hist} />
    </div>
  );
}

/** Progress chart (correct answers per minute and accuracy, last 30 attempts) and your own top scores per mode. */
function History({ hist }: { hist: Attempt[] }) {
  const t = useT(); const tr = useLang() === 'tr';
  const [mode, setMode] = useState<'All' | 'Easy' | 'Medium' | 'Hard' | 'Mixed'>('All');
  if (!hist.length) return <section className="panel"><div className="panel-h">{t('Your progress', 'İlerlemeniz')}</div><p className="faint" style={{ margin: 0 }}>{t('Your progress chart appears here after your first attempt.', 'İlk denemenizden sonra ilerleme grafiğiniz burada görünür.')}</p></section>;
  const last = hist.slice(-30);
  const W = 640, H = 170, pad = 28;
  const maxR = Math.max(1, ...last.map((a) => a.perMin));
  const x = (k: number) => pad + (last.length === 1 ? (W - 2 * pad) / 2 : (k * (W - 2 * pad)) / (last.length - 1));
  const yR = (v: number) => H - pad - (v / maxR) * (H - 2 * pad);
  const yA = (v: number) => H - pad - (v / 100) * (H - 2 * pad);
  const top = hist.filter((a) => a.total >= 10 && (mode === 'All' || a.mode === mode)).sort((a, b) => b.perMin - a.perMin).slice(0, 10);
  const d = (ts: number) => new Date(ts).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: '2-digit', month: 'short' });
  return (
    <section className="panel col">
      <div className="panel-h">{t('Your progress', 'İlerlemeniz')}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="tg-chart" role="img" aria-label={t('Correct answers per minute and accuracy over your last attempts', 'Son denemelerinizde dakikada doğru ve doğruluk')}>
        <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} className="ax" />
        <polyline className="acc" points={last.map((a, k) => `${x(k)},${yA(a.acc)}`).join(' ')} />
        <polyline className="rate" points={last.map((a, k) => `${x(k)},${yR(a.perMin)}`).join(' ')} />
        {last.map((a, k) => <circle key={k} cx={x(k)} cy={yR(a.perMin)} r={3} className="rate"><title>{`${d(a.ts)} · ${a.perMin.toFixed(2)}/min · ${a.acc.toFixed(0)}%`}</title></circle>)}
      </svg>
      <div className="row faint" style={{ gap: 16, fontSize: 12.5 }}><span className="tg-key rate">{t('Correct / min', 'Doğru / dk')}</span><span className="tg-key acc">{t('Accuracy', 'Doğruluk')}</span><span>{last.length} {t('attempts shown', 'deneme gösteriliyor')}</span></div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <b>{t('Your top scores', 'En iyi skorlarınız')}</b>
        <span className="seg sm">{(['All', 'Easy', 'Medium', 'Hard', 'Mixed'] as const).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m === 'All' ? t('All', 'Tümü') : m === 'Mixed' ? t('Mixed', 'Karışık') : t(m, DIFF[m === 'Easy' ? 1 : m === 'Medium' ? 2 : 3][1])}</button>)}</span>
      </div>
      {top.length ? (
        <table className="tbl"><thead><tr><th>#</th><th>{t('Correct / min', 'Doğru / dk')}</th><th>{t('Accuracy', 'Doğruluk')}</th><th>{t('Questions', 'Soru')}</th><th>{t('Type', 'Tip')}</th><th>{t('Mode', 'Mod')}</th><th>{t('Date', 'Tarih')}</th></tr></thead>
          <tbody>{top.map((a, k) => <tr key={a.ts}><td>{k + 1}</td><td className="mono">{a.perMin.toFixed(2)}</td><td>{a.acc.toFixed(0)}%</td><td>{a.total}</td><td>{a.kind === 'mc' ? t('Multiple choice', 'Çoktan seçmeli') : t('Open', 'Açık')}</td><td>{a.mode === 'Mixed' ? t('Mixed', 'Karışık') : t(a.mode, DIFF[a.mode === 'Easy' ? 1 : a.mode === 'Medium' ? 2 : 3][1])}</td><td>{d(a.ts)}</td></tr>)}</tbody></table>
      ) : <p className="faint" style={{ margin: 0 }}>{t('Sessions of at least 10 questions appear here, ranked by correct answers per minute.', 'En az 10 soruluk oturumlar burada, dakikadaki doğru sayısına göre sıralanır.')}</p>}
    </section>
  );
}
