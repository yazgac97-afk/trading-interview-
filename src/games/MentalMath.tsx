/** @jsxImportSource ../mathjsx */
// Mental Math Practice (Integers / Decimals / Fractions / Full / Custom) and the firm Math Tests
// (Akuna Capital, All Options, Flow Traders).
// Reference mode: one question at a time, no skipping, +1 / −1, the original durations and counts.
// Coach mode (enhancement): fastest method after each answer, clock paused while reading, hints, adaptive ranges.
// Custom mode (enhancement): every parameter open, saved configurations.
import { usePractice } from '../lib/practice';
import { answerNow } from '../lib/gameplay';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { choices, genPreset, genQ, isCorrectText, PRESET, type GenOpts, type MathQ, type Op } from '../lib/mathgen';
import { explainMath } from '../lib/mathexplain';
import { TestComplete } from '../orig/TestComplete';
import { loadAttempts } from '../lib/attempts';
import { useAttemptLog, useMode } from '../lib/mode';
import { loadPrefs, savePrefs, useLang, useT } from '../lib/store';
import { draftNote, parseExact } from '../lib/rational';
import { sfx } from '../lib/sound';
import { fmt, mean, mmss, parseNum } from '../lib/util';
import { Check, Countdown, Field, M, NumBox, ResultScreen, Seg, useNow, MathText } from '../ui/kit';
import { AnswerLine, BigPad, PlayStage, StageClock, useDeskStage } from '../ui/PlayStage';
import { CoachCard, ModeNote, SavedConfigs } from '../ui/train';

type Fmt = 'open' | 'mc';
type Feedback = 'end' | 'each' | 'coach';
interface Conf {
  minutes: number;            // 0 = no overall clock (then count must be set)
  format: Fmt; count?: number; target?: number; custom?: GenOpts; preset?: keyof typeof PRESET;
  perQ?: number;              // seconds per question, 0 = none
  penalty?: number;           // points lost per wrong answer (original: 1)
  feedback?: Feedback;
  adaptive?: boolean;
  autoNext?: number;          // coach card: continue automatically after n seconds (0 = wait for Enter)
  review?: MathQ[];           // replay these questions (mistake review)
  pausable?: boolean;         // practice and coach rounds may pause; reference tests may not
  hideScore?: boolean;        // "Show live score" switched off: the score stays hidden until the end, as on the site
}

const TARGETS: Record<string, Record<number, number>> = {
  'mm-int': { 2: 30, 6: 90, 8: 120 }, 'mm-dec': { 2: 10, 6: 30, 8: 40 }, 'mm-frac': { 2: 10, 6: 30, 8: 40 }, 'mm-full': { 2: 15, 6: 45, 8: 60 },
};
const FIRM: Record<string, Conf> = {
  'mt-akuna': { minutes: 8, format: 'open', count: 80, target: 56, preset: 'firm' },
  'mt-ao': { minutes: 8, format: 'mc', count: 80, preset: 'firm' },
  'mt-flow': { minutes: 6, format: 'mc', count: 60, preset: 'firm' },
  'mt-flow-hk': { minutes: 8, format: 'mc', count: 80, preset: 'firmhk' },
};
const PRESET_OF: Record<string, keyof typeof PRESET> = { 'mm-int': 'int', 'mm-dec': 'dec', 'mm-frac': 'frac', 'mm-full': 'full', 'mm-custom': 'int' };
const MATH_GAMES = ['mm-int', 'mm-dec', 'mm-frac', 'mm-full', 'mm-custom', 'mt-akuna', 'mt-ao', 'mt-flow', 'mt-flow-hk'];

interface Answered { q: MathQ; given: string; ok: boolean; ms: number; timedOut?: boolean; opts?: string[] }

/** Wrong answers from all mental-math games that were never answered correctly afterwards. */
function mistakeQueue(): MathQ[] {
  const rows = loadAttempts().filter((r) => MATH_GAMES.includes(r.g));
  const last = new Map<string, (typeof rows)[number]>();
  for (const r of rows) last.set(r.q, r);
  return [...last.values()].filter((r) => !r.ok).slice(-60).reverse().map((r) => {
    const [kind, op] = r.k.split(':') as [MathQ['kind'], MathQ['op']];
    const v = parseNum(r.a);
    return { text: r.q, answer: v ?? NaN, display: r.a, kind: kind || 'int', op: op || '+', frac: r.a.includes('/') };
  }).filter((q) => Number.isFinite(q.answer));
}

const scaleOpts = (o: GenOpts, lvl: number): GenOpts => lvl === 1 ? o : ({
  ...o,
  addRange: [o.addRange[0], Math.max(o.addRange[0] + 9, Math.round(o.addRange[1] * lvl))],
  mulRange: [o.mulRange[0], Math.max(o.mulRange[0] + 3, Math.round(o.mulRange[1] * lvl))],
});

export default function MentalMath({ gameId, onFinish }: GameProps) {
  const t = useT();
  const mode = useMode();
  const firm = FIRM[gameId];
  const isCustomGame = gameId === 'mm-custom';
  const baseCustom: GenOpts = { ...PRESET.int, ops: ['+', '-', '×', '÷'] as Op[], addRange: [10, 999], mulRange: [2, 99], decShare: 0.2, decPlaces: 1, fractions: false, missing: false, percent: false, extras: false };
  const [prefs, setPrefs] = useState(() => loadPrefs(gameId, {
    minutes: isCustomGame ? 3 : 2, format: 'open' as Fmt,
    custom: isCustomGame ? baseCustom : { ...(PRESET[PRESET_OF[gameId] ?? 'firm']) },
    count: 0, perQ: 0, penalty: 1, feedback: 'end' as Feedback, adaptive: true, autoNext: 0, live: true,
  }));
  const desk = useDeskStage();
  const [phase, setPhase] = useState<'setup' | 'play'>('setup');
  const [conf, setConf] = useState<Conf | null>(null);
  const [runKey, setRunKey] = useState(0);
  const mistakes = useMemo(() => mistakeQueue(), [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  // a retry handed over from Mistakes / Session replay starts immediately as a review (never changes history)
  useEffect(() => {
    if (gameId !== 'mm-custom') return;
    let qs: { text: string; display: string }[] = [];
    try { qs = JSON.parse(sessionStorage.getItem('ti.pendingReview') || '[]'); sessionStorage.removeItem('ti.pendingReview'); } catch { /* none */ }
    const review: MathQ[] = qs.map((q) => ({ text: q.text, display: q.display, answer: parseNum(q.display) ?? NaN, frac: q.display.includes('/'), kind: (q.display.includes('/') ? 'frac' : q.display.includes('.') ? 'dec' : q.text.includes('%') ? 'pct' : 'int') as MathQ['kind'], op: (q.text.match(/[+−×÷%]/)?.[0]?.replace('−', '-') ?? '+') as MathQ['op'] })).filter((q) => Number.isFinite(q.answer));
    if (review.length) start(review);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (review?: MathQ[]) => {
    savePrefs(gameId, prefs);
    let c: Conf;
    if (mode === 'custom') c = { minutes: prefs.minutes, format: prefs.format, custom: prefs.custom, count: prefs.count || undefined, perQ: prefs.perQ, penalty: prefs.penalty, feedback: prefs.feedback };
    else if (firm) c = { ...firm };
    else if (isCustomGame) c = { minutes: prefs.minutes, format: prefs.format, custom: prefs.custom };
    else c = { minutes: prefs.minutes, format: prefs.format, target: TARGETS[gameId]?.[prefs.minutes], preset: PRESET_OF[gameId] };
    if (mode === 'coach') { c.feedback = 'coach'; c.adaptive = prefs.adaptive; c.autoNext = prefs.autoNext; c.target = undefined; }
    if (review) { c = { minutes: 0, format: 'open', review, count: review.length, feedback: mode === 'reference' ? 'each' : c.feedback === 'end' ? 'each' : c.feedback, penalty: 1 }; }
    c.pausable = mode !== 'reference';
    if (prefs.live === false) c.hideScore = true;
    setConf(c);
    setPhase('play');
  };

  if (phase === 'setup') {
    const c = prefs.custom;
    const setC = (p: Partial<GenOpts>) => setPrefs({ ...prefs, custom: { ...c, ...p } });
    const toggleOp = (op: Op) => setC({ ops: c.ops.includes(op) ? (c.ops.length > 1 ? c.ops.filter((x) => x !== op) : c.ops) : [...c.ops, op] });
    const builder = mode === 'custom' || isCustomGame;
    // wide screen, Reference mode: the setup screen of the site's math tests (duration cards, question type, live score, Start Test)
    if (desk && mode === 'reference' && !builder) {
      const durs = firm ? [{ m: firm.minutes, name: t('Full Practice', 'Tam deneme'), foot: `${firm.count} ${t('questions', 'soru')}`, icon: 'q' }]
        : [2, 6, 8].map((m, i) => ({ m, name: [t('Quick Practice', 'Hızlı pratik'), t('Standard Practice', 'Standart pratik'), t('Extended Practice', 'Uzun pratik')][i], foot: TARGETS[gameId]?.[m] !== undefined ? `${t('Target', 'Hedef')}: ${TARGETS[gameId][m]}` : '', icon: 't' }));
      const sel = firm ? firm.minutes : prefs.minutes;
      return (
        <div className="sd-setup">
          <h3 className="sd-h">{t('Select Duration', 'Süre seç')}</h3>
          <div className="sd-durs" role="radiogroup" aria-label={t('Duration', 'Süre')}>{durs.map((d) => (
            <button key={d.m} role="radio" aria-checked={sel === d.m} className={`sd-dur ${sel === d.m ? 'on' : ''}`} onClick={() => { if (!firm) setPrefs({ ...prefs, minutes: d.m }); }}>
              <b data-plain="1">{d.m} {t('min', 'dk')}</b><span>{d.name}</span>
              {d.foot && <small data-plain="1">{d.icon === 'q'
                ? <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2" /><path d="M5 8l2 2 4-4" /></svg>
                : <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 2h6v4a3 3 0 01-6 0V2zM5 3.5H2.5a2.5 2.5 0 002.7 2.5M11 3.5h2.5a2.5 2.5 0 01-2.7 2.5M8 9v3M5.5 14h5" /></svg>}{d.foot}</small>}
            </button>))}</div>
          {!firm && <>
            <h3 className="sd-h">{t('Question Type', 'Soru tipi')}</h3>
            <select className="sd-select" value={prefs.format} onChange={(e) => setPrefs({ ...prefs, format: e.target.value as Fmt })} aria-label={t('Question type', 'Soru tipi')}>
              <option value="open">{t('Open Ended', 'Açık uçlu (yaz)')}</option>
              <option value="mc">{t('Multiple choice', 'Çoktan seçmeli')}</option>
            </select>
          </>}
          <div className="sd-startbar">
            <label className="sd-live"><span>{t('Show live score', 'Canlı skoru göster')}</span><input type="checkbox" role="switch" checked={prefs.live !== false} onChange={(e) => setPrefs({ ...prefs, live: e.target.checked })} /><i aria-hidden="true" /></label>
            <button className="sd-start" data-go="1" onClick={() => start()}><svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.5v13L14 8z" /></svg>{t('Start Test', 'Testi başlat')}</button>
          </div>
          <div className="sd-foot">
            <span data-plain="1">{firm ? t(`${firm.count} questions in ${firm.minutes} minutes, one at a time, no going back · +1 right, −1 wrong`, `${firm.minutes} dakikada ${firm.count} soru, tek tek, geri dönüş yok · doğru +1, yanlış −1`) : t('Endless stream, no skipping · +1 right, −1 wrong', 'Sınırsız akış, atlama yok · doğru +1, yanlış −1')} · {t('fractions as 3/4 or 5 1/2, Enter submits, keys 1–4 pick a choice', 'kesirler 3/4 veya 5 1/2, Enter gönderir, 1–4 tuşları şık seçer')}</span>
            <button className="sd-link" disabled={!mistakes.length} onClick={() => start(mistakes)}>{t('Review my mistakes', 'Hatalarımı tekrar et')} ({mistakes.length})</button>
          </div>
        </div>
      );
    }
    return (
      <div className="col" style={{ maxWidth: 820 }}>
        <ModeNote />
        <div className="panel col">
          <div className="panel-h">{t('Setup', 'Ayarlar')}</div>
          {firm && mode !== 'custom' ? (
            <p>{t(
              `${firm.count} questions in ${firm.minutes} minutes, ${firm.format === 'open' ? 'typed answers' : 'four answer choices'}, one at a time with no going back. +1 for a right answer, −1 for a wrong one, 0 for questions you do not reach.${firm.target ? ` Target: ${firm.target}.` : ''}`,
              `${firm.minutes} dakikada ${firm.count} soru, ${firm.format === 'open' ? 'cevabı kendiniz yazıyorsunuz' : 'dört şıklı'}, tek tek ve geri dönüş yok. Doğru +1, yanlış −1, ulaşamadığınız soru 0.${firm.target ? ` Hedef: ${firm.target}.` : ''}`)}</p>
          ) : (
            <>
              <Field label={t('Duration', 'Süre')}>
                {builder ? (
                  <div className="row"><input type="range" min={mode === 'custom' ? 0 : 1} max={30} value={prefs.minutes} onChange={(e) => setPrefs({ ...prefs, minutes: +e.target.value })} style={{ flex: 1 }} /><span className="mono">{prefs.minutes ? `${prefs.minutes} ${t('min', 'dk')}` : t('no clock', 'süresiz')}</span></div>
                ) : <Seg value={prefs.minutes} options={[2, 6, 8].map((m) => ({ v: m, label: `${m} ${t('min', 'dk')}` }))} onChange={(v) => setPrefs({ ...prefs, minutes: v })} />}
              </Field>
              <Field label={t('Answer format', 'Cevap biçimi')}>
                <Seg value={prefs.format} options={[{ v: 'open', label: t('Open ended (type)', 'Açık uçlu (yaz)') }, { v: 'mc', label: t('Multiple choice', 'Çoktan seçmeli') }]} onChange={(v) => setPrefs({ ...prefs, format: v })} />
              </Field>
              {!builder && TARGETS[gameId] && mode === 'reference' && <p className="muted">{t('Target', 'Hedef')}: <b className="mono">{TARGETS[gameId][prefs.minutes]}</b> · {t('endless stream, no skipping, +1 / −1', 'sınırsız akış, atlama yok, +1 / −1')}</p>}
              {builder && (
                <>
                  <Field label={t('Operators', 'İşlemler')}>
                    <div className="row">{(['+', '-', '×', '÷'] as Op[]).map((op) => <button key={op} className={`btn sm ${c.ops.includes(op) ? 'sel' : ''}`} onClick={() => toggleOp(op)}>{op === '-' ? '−' : op}</button>)}</div>
                  </Field>
                  <div className="grid2">
                    <Field label={<span className="tip" title={t('Both operands of + and − are drawn from this range.', '+ ve − işlemlerinin iki terimi bu aralıktan seçilir.')}>{t('+ / − range', '+ / − aralığı')}</span>}>
                      <div className="row"><NumBox value={String(c.addRange[0])} onChange={(s) => setC({ addRange: [Math.max(0, +s || 0), c.addRange[1]] })} width={90} /> – <NumBox value={String(c.addRange[1])} onChange={(s) => setC({ addRange: [c.addRange[0], Math.max(1, +s || 1)] })} width={90} /></div>
                    </Field>
                    <Field label={<span className="tip" title={t('The first factor of × (and the quotient of ÷) is drawn from this range.', '× işleminin ilk çarpanı (ve ÷ bölümü) bu aralıktan seçilir.')}>{t('× / ÷ range', '× / ÷ aralığı')}</span>}>
                      <div className="row"><NumBox value={String(c.mulRange[0])} onChange={(s) => setC({ mulRange: [Math.max(1, +s || 1), c.mulRange[1]] })} width={90} /> – <NumBox value={String(c.mulRange[1])} onChange={(s) => setC({ mulRange: [c.mulRange[0], Math.max(2, +s || 2)] })} width={90} /></div>
                    </Field>
                  </div>
                  <Field label={`${t('Share with decimals', 'Ondalıklı soru payı')}: ${Math.round(c.decShare * 100)}%`}>
                    <input type="range" min={0} max={100} step={5} value={Math.round(c.decShare * 100)} onChange={(e) => setC({ decShare: +e.target.value / 100 })} style={{ width: '100%' }} />
                  </Field>
                  <div className="row">
                    <span className="muted">{t('Decimal places', 'Ondalık basamak')}</span>
                    <Seg value={c.decPlaces} options={[{ v: 1, label: '1' }, { v: 2, label: '2' }]} onChange={(v) => setC({ decPlaces: v })} />
                    <Check checked={c.fractions} onChange={(b) => setC({ fractions: b })}>{t('Fractions', 'Kesirler')}</Check>
                    <Check checked={c.missing} onChange={(b) => setC({ missing: b })}>{t('Missing operand', 'Eksik terim')}</Check>
                    <Check checked={c.percent} onChange={(b) => setC({ percent: b })}>{t('Percentages', 'Yüzdeler')}</Check>
                    {mode === 'custom' && <Check checked={!!c.extras} onChange={(b) => setC({ extras: b })}>{t('Squares, ×11, ×25, two-step', 'Kareler, ×11, ×25, iki adımlı')}</Check>}
                    {mode === 'custom' && <Check checked={!!c.negatives} onChange={(b) => setC({ negatives: b })}>{t('Negative results', 'Negatif sonuçlar')}</Check>}
                  </div>
                </>
              )}
              {mode === 'custom' && (
                <>
                  <div className="grid2">
                    <Field label={<span className="tip" title={t('0 = keep going until the clock ends.', '0 = süre bitene kadar devam.')}>{t('Number of questions', 'Soru sayısı')}</span>}>
                      <NumBox value={String(prefs.count)} onChange={(s) => setPrefs({ ...prefs, count: Math.max(0, Math.round(+s || 0)) })} width={90} />
                    </Field>
                    <Field label={<span className="tip" title={t('A question not answered in time counts as wrong. 0 = no limit.', 'Süresinde cevaplanmayan soru yanlış sayılır. 0 = limit yok.')}>{t('Seconds per question', 'Soru başına saniye')}</span>}>
                      <NumBox value={String(prefs.perQ)} onChange={(s) => setPrefs({ ...prefs, perQ: Math.max(0, +s || 0) })} width={90} />
                    </Field>
                    <Field label={<span className="tip" title={t('Points taken off for each wrong answer. The original tests use 1.', 'Her yanlış için düşülen puan. Orijinal testlerde 1.')}>{t('Penalty per wrong', 'Yanlış başına ceza')}</span>}>
                      <Seg value={prefs.penalty} options={[0, 0.25, 0.5, 1, 2].map((v) => ({ v, label: String(v) }))} onChange={(v) => setPrefs({ ...prefs, penalty: v })} />
                    </Field>
                    <Field label={t('Feedback', 'Geri bildirim')}>
                      <Seg value={prefs.feedback} options={[{ v: 'end', label: t('At the end', 'Sonda') }, { v: 'each', label: t('After each', 'Her sorudan sonra') }, { v: 'coach', label: t('With method', 'Yöntemiyle') }]} onChange={(v) => setPrefs({ ...prefs, feedback: v })} />
                    </Field>
                  </div>
                  {prefs.minutes === 0 && !prefs.count && <div className="banner">{t('With no clock, set a number of questions.', 'Süre yoksa soru sayısı girin.')}</div>}
                  <SavedConfigs family="mental" current={prefs} onLoad={(c) => setPrefs({ ...prefs, ...c })} />
                </>
              )}
              {mode === 'coach' && (
                <div className="row">
                  <Check checked={prefs.adaptive} onChange={(b) => setPrefs({ ...prefs, adaptive: b })}>{t('Adaptive difficulty (ranges grow when you are fast and right)', 'Uyarlanabilir zorluk (hızlı ve doğruysanız aralıklar büyür)')}</Check>
                  <span className="muted">{t('Continue after', 'Şu süre sonra devam')}</span>
                  <Seg value={prefs.autoNext} options={[{ v: 0, label: 'Enter' }, { v: 3, label: '3 s' }, { v: 6, label: '6 s' }]} onChange={(v) => setPrefs({ ...prefs, autoNext: v })} />
                </div>
              )}
            </>
          )}
          <div className="muted" style={{ fontSize: 12.5 }}>{t('Fractions can be typed as 3/4 or 5 1/2. Enter submits. With multiple choice, keys 1–4 pick an answer. No calculator; pen and paper are fine.', 'Kesirleri 3/4 veya 5 1/2 olarak yazabilirsiniz. Enter gönderir. Çoktan seçmelide 1–4 tuşları şık seçer. Hesap makinesi yok; kâğıt kalem serbest.')}</div>
          <div className="row">
            <button className="btn primary lg" data-go="1" disabled={mode === 'custom' && prefs.minutes === 0 && !prefs.count} onClick={() => start()}>{t('Start', 'Başla')}</button>
            <Check checked={prefs.live !== false} onChange={(b) => setPrefs({ ...prefs, live: b })}>{t('Show live score', 'Canlı skoru göster')}</Check>
            <button className="btn" disabled={!mistakes.length} onClick={() => start(mistakes)} title={t('Replays questions you got wrong in any mental math game and have not yet answered correctly.', 'Herhangi bir zihinden matematik oyununda yanlış yapıp henüz doğru cevaplamadığınız soruları tekrar sorar.')}>{t('Review my mistakes', 'Hatalarımı tekrar et')} ({mistakes.length})</button>
          </div>
        </div>
      </div>
    );
  }
  return <Runner key={runKey} conf={conf!} onDone={onFinish} onAgain={() => setRunKey((k) => k + 1)} onSetup={() => setPhase('setup')} onReview={(qs) => { setConf({ minutes: 0, format: 'open', review: qs, count: qs.length, feedback: 'each', penalty: 1 }); setRunKey((k) => k + 1); }} />;
}

function Runner({ conf, onDone, onAgain, onSetup, onReview }: { conf: Conf; onDone: (r: { score: number; label: string; detail: string }) => void; onAgain: () => void; onSetup: () => void; onReview: (qs: MathQ[]) => void }) {
  const practice = usePractice();
  const t = useT();
  const log$ = useAttemptLog();
  const [lvl, setLvl] = useState(1);
  const reviewIdx = useRef(0);
  const gen = useCallback((): MathQ => {
    if (conf.review) return conf.review[Math.min(reviewIdx.current++, conf.review.length - 1)];
    if (conf.custom) return genQ(scaleOpts(conf.custom, lvl));
    if (lvl !== 1 && conf.preset !== 'frac') return genQ(scaleOpts(PRESET[conf.preset!], lvl));
    return genPreset(conf.preset!);
  }, [conf, lvl]);
  const startedAt = useRef(Date.now());
  const [endAt, setEndAt] = useState(() => (conf.minutes ? Date.now() + conf.minutes * 60_000 : Infinity));
  const [q, setQ] = useState<MathQ>(gen);
  const [opts, setOpts] = useState<string[]>(() => []);
  const [val, setVal] = useState('');
  const [log, setLog] = useState<Answered[]>([]);
  const [shownAt, setShownAt] = useState(Date.now());
  const [flash, setFlash] = useState<'' | 'flash-up' | 'flash-down'>('');
  const pickIdx = useRef(-1); // the answer card that was clicked: the wide layout rings it green or red for a moment, as the site does
  const desk = useDeskStage();
  const [over, setOver] = useState(false);
  const [card, setCard] = useState<{ a: Answered; at: number } | null>(null);
  const [hint, setHint] = useState(false);
  const [tried, setTried] = useState(false); // Enter pressed on a draft: show why it was not sent
  const answeredQ = useRef<MathQ | null>(null); // one answer per question, whatever fires (Enter + click, double tap, timeout)
  const lang = useLang();
  const [paused, setPaused] = useState(false);
  const pausedAt = useRef(0);
  const now = useNow(100, !over && !card && !paused);
  const togglePause = () => {
    if (!paused) { pausedAt.current = Date.now(); setPaused(true); return; }
    // the clock, the question timer and the answer time all skip the pause
    const dt = Date.now() - pausedAt.current;
    setEndAt((e) => (Number.isFinite(e) ? e + dt : e)); startedAt.current += dt; setShownAt((x) => x + dt); setPaused(false);
  };
  const reported = useRef(false);
  const penalty = conf.penalty ?? 1;
  const coach = conf.feedback === 'coach';
  const refUI = useMode() === 'reference';

  useEffect(() => { if (conf.format === 'mc') setOpts(choices(q)); }, [q, conf.format]);
  const finished = over || (!practice && now >= endAt) || (conf.count !== undefined && log.length >= conf.count);
  useEffect(() => { if (finished && !over && !card) setOver(true); }, [finished, over, card]);

  const nOk = log.filter((a) => a.ok).length;
  const score = Math.round((nOk - penalty * (log.length - nOk)) * 100) / 100;
  const label = conf.review ? 'mistake review'
    : conf.custom ? `${conf.minutes ? `${conf.minutes} min` : 'untimed'} · ${conf.count ? `${conf.count}q · ` : ''}${conf.format} · ${conf.custom.ops.join('')}${conf.custom.fractions ? ' frac' : ''}${conf.custom.decShare ? ` dec${Math.round(conf.custom.decShare * 100)}%` : ''}${conf.perQ ? ` · ${conf.perQ}s/q` : ''}${penalty !== 1 ? ` · pen ${penalty}` : ''}`
      : `${conf.count ? `${conf.count}q · ` : ''}${conf.minutes} min · ${conf.format === 'open' ? 'open' : 'multiple choice'}`;

  useEffect(() => {
    if (over && !reported.current) {
      reported.current = true;
      const ok = log.filter((a) => a.ok).length;
      onDone({ score, label, detail: `${ok} ✓ / ${log.length - ok} ✗ · ${fmt(mean(log.map((a) => a.ms)) / 1000, 1)} s/q${conf.target ? ` · target ${conf.target}` : ''}` });
    }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = useCallback(() => {
    setCard((c) => {
      if (c) setEndAt((e) => (Number.isFinite(e) ? e + (Date.now() - c.at) : e)); // the clock did not run while the card was open
      return null;
    });
    setVal(''); setHint(false); setTried(false); setQ(gen()); setShownAt(Date.now());
  }, [gen]);

  const submit = (given: string, timedOut = false) => {
    if (over || card || paused || (!given.trim() && !timedOut)) return;
    if (answeredQ.current === q) return;
    // a draft ("1/", "5 1/"), a zero denominator or an ambiguous "1.200" is kept, not scored
    if (!timedOut && conf.format === 'open') { const p = parseExact(given); if (p.kind !== 'ok') { setTried(true); return; } }
    answeredQ.current = q;
    const ok = !timedOut && isCorrectText(q, given);
    ok ? sfx.good() : sfx.bad();
    const ms = answerNow() - shownAt;
    const a: Answered = { q, given, ok, ms, timedOut, opts: conf.format === 'mc' ? opts : undefined };
    setLog((l) => [...l, a]);
    log$({ k: `${q.kind}:${q.op}`, d: conf.preset ?? 'custom', q: q.text, a: q.display, u: given, ok, ms, c: label, ...(hint ? { h: 1 as const } : {}) });
    // adaptive difficulty: last five answers decide
    if (conf.adaptive) {
      const last = [...log, a].slice(-5);
      if (last.length === 5) {
        const acc = last.filter((x) => x.ok).length;
        if (acc === 5 && mean(last.map((x) => x.ms)) < 6000) setLvl((v) => Math.min(3, v * 1.25));
        else if (acc <= 3) setLvl((v) => Math.max(0.4, v / 1.25));
      }
    }
    pickIdx.current = conf.format === 'mc' ? opts.indexOf(given) : -1;
    setFlash(ok ? 'flash-up' : 'flash-down');
    setTimeout(() => setFlash(''), 400);
    if (coach) { setCard({ a, at: Date.now() }); return; }
    setVal(''); setHint(false); setTried(false); setQ(gen()); setShownAt(Date.now());
  };

  // per-question time limit
  useEffect(() => { if (conf.perQ && !card && !over && now - shownAt > conf.perQ * 1000) submit(val, true); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  // number keys pick multiple-choice answers: handled for every game by the shared choice hotkeys (lib/hotkeys)

  if (over) {
    const ok = log.filter((a) => a.ok).length;
    const byOp = new Map<string, Answered[]>();
    for (const a of log) { const k = `${a.q.kind}:${a.q.op}`; (byOp.get(k) || byOp.set(k, []).get(k)!).push(a); }
    const wrong = log.filter((a) => !a.ok).map((a) => a.q);
    const typeName = (k: string) => k.replace('int:', t('integer ', 'tam sayı ')).replace('dec:', t('decimal ', 'ondalık ')).replace('frac:', t('fraction ', 'kesir ')).replace('pct:%', t('percent', 'yüzde'));
    if (refUI) {
      const used = Number.isFinite(endAt) ? Math.min(conf.minutes * 60_000, Date.now() - (endAt - conf.minutes * 60_000)) : Date.now() - startedAt.current;
      return (
        <TestComplete score={score} right={ok} wrong={log.length - ok} total={conf.count || log.length} usedMs={used} limitMs={conf.minutes ? conf.minutes * 60_000 : undefined} onBack={onSetup} onAgain={onAgain}
          rows={log.map((a) => { const ex = explainMath(a.q.text, a.q.display); return {
            q: <M v={`${a.q.text}${a.q.text.includes('?') ? '' : ' = ?'}`} />, ok: a.ok, ms: a.ms,
            your: a.timedOut ? t('time ran out', 'süre doldu') : <M v={a.given || '—'} />, correct: <M v={a.q.display} />,
            options: a.opts?.length ? a.opts.map((o) => ({ label: o, chosen: o === a.given, right: isCorrectText(a.q, o) })) : undefined,
            explain: ex ? <MathText dfrac text={t(ex.fast[0], ex.fast[1])} /> : undefined }; })}>
          {wrong.length > 0 && <div className="tc-btns"><button className="o-btn fr-ghost sm" onClick={() => onReview(wrong)}>{t('Practise the ones I missed', 'Kaçırdıklarımı çalış')} ({wrong.length})</button></div>}
        </TestComplete>
      );
    }
    return (
      <ResultScreen
        score={score} scoreLabel={conf.target ? `${t('Target', 'Hedef')} ${conf.target} · ${score >= conf.target ? t('target reached', 'hedefe ulaşıldı') : t('below target', 'hedefin altında')}` : undefined}
        tiles={[{ k: t('Correct', 'Doğru'), v: ok, cls: 'up' }, { k: t('Wrong', 'Yanlış'), v: log.length - ok, cls: 'down' }, { k: t('Answered', 'Cevaplanan'), v: log.length },
          { k: t('Accuracy', 'İsabet'), v: log.length ? `${fmt((ok / log.length) * 100, 0)}%` : '—' },
          { k: t('Sec / question', 'Sn / soru'), v: fmt(mean(log.map((a) => a.ms)) / 1000, 2) },
          { k: t('Correct / min', 'Doğru / dk'), v: log.length ? fmt(ok / (log.reduce((s, a) => s + a.ms, 0) / 60000), 1) : '—' }]}
        onAgain={onAgain} onSetup={onSetup}
      >
        {wrong.length > 0 && <div><button className="btn" onClick={() => onReview(wrong)}>{t('Practise the ones I missed', 'Kaçırdıklarımı çalış')} ({wrong.length})</button></div>}
        <div className="panel scroll-x">
          <div className="panel-h">{t('By question type', 'Soru tipine göre')}</div>
          <table className="t"><thead><tr><th>{t('Type', 'Tip')}</th><th className="r">n</th><th className="r">{t('Accuracy', 'İsabet')}</th><th className="r">{t('Avg s', 'Ort. sn')}</th><th className="r">{t('Median s', 'Medyan sn')}</th></tr></thead>
            <tbody>{[...byOp.entries()].sort((a, b) => mean(b[1].map((x) => x.ms)) - mean(a[1].map((x) => x.ms))).map(([k, as]) => {
              const ms = as.map((x) => x.ms).sort((a, b) => a - b);
              return <tr key={k}><td>{typeName(k)}</td><td className="r"><M v={as.length} /></td><td className="r"><M v={`${fmt((as.filter((x) => x.ok).length / as.length) * 100, 0)}%`} /></td><td className="r"><M v={fmt(mean(ms) / 1000, 1)} /></td><td className="r"><M v={fmt(ms[Math.floor(ms.length / 2)] / 1000, 1)} /></td></tr>;
            })}</tbody></table>
        </div>
        <div className="panel scroll-x">
          <div className="panel-h">{t('Review with the fastest method', 'En hızlı yöntemle inceleme')}</div>
          <table className="t"><thead><tr><th>#</th><th>{t('Question', 'Soru')}</th><th className="r">{t('You', 'Siz')}</th><th className="r">{t('Answer', 'Cevap')}</th><th className="r">s</th><th>{t('Fastest way', 'En hızlı yol')}</th></tr></thead>
            <tbody>{log.map((a, i) => { const ex = explainMath(a.q.text, a.q.display); return <tr key={i}><td className="faint">{i + 1}</td><td><M v={a.q.text} /></td><td className={`r ${a.ok ? 'up' : 'down'}`}>{a.timedOut ? t('time', 'süre') : <M v={a.given} />}</td><td className="r"><M v={a.q.display} /></td><td className="r faint"><M v={fmt(a.ms / 1000, 1)} /></td><td className="muted" style={{ fontSize: 12.5, minWidth: 260 }}>{ex ? <MathText dfrac text={t(ex.fast[0], ex.fast[1])} /> : ''}</td></tr>; })}</tbody></table>
        </div>
      </ResultScreen>
    );
  }

  const ex = card || hint ? explainMath((card ? card.a.q : q).text, (card ? card.a.q : q).display) : null;
  const elapsed = (Number.isFinite(endAt) ? now - (endAt - conf.minutes * 60_000) : now - startedAt.current) / 1000;
  const last = log[log.length - 1];
  const shownQ = card ? card.a.q : q;
  return (
    <PlayStage
      time={Number.isFinite(endAt) ? <StageClock endAt={endAt} now={card ? card.at : now} /> : <StageClock now={now} elapsed={elapsed} />}
      score={conf.hideScore ? undefined : <span data-plain="1" className={score >= 0 ? '' : 'neg'}>{score}{conf.target ? <small data-plain="1"> / {conf.target}</small> : null}</span>}
      countdown={Number.isFinite(endAt)}
      progress={Number.isFinite(endAt) ? (endAt - (card ? card.at : now)) / (conf.minutes * 60_000) : conf.count ? log.length / conf.count : undefined}
      onExit={() => { setCard(null); setOver(true); }}
      pause={conf.pausable && !card ? { paused, toggle: togglePause } : undefined}
      qLabel={conf.count ? `${t('Question', 'Soru')} ${Math.min(log.length + 1, conf.count)} / ${conf.count}` : desk ? undefined : `${t('Question', 'Soru')} ${log.length + 1}`}
      sub={(conf.perQ || conf.adaptive) ? <>
        {conf.perQ ? <span data-plain="1">{Math.max(0, conf.perQ - (now - shownAt) / 1000).toFixed(1)} s</span> : null}
        {conf.adaptive && <span data-plain="1">{t('level', 'seviye')} ×{fmt(lvl, 2)}</span>}
      </> : undefined}
    >
      <div className={`stage-q ${flash}`}><M big v={shownQ.text} /></div>
      {card ? (
        <div className="stage-card"><CoachCard ok={card.a.ok} given={card.a.timedOut ? '' : card.a.given} answer={card.a.q.display} fast={ex?.fast} std={ex?.std} rule={ex?.rule} onNext={next} autoNext={conf.autoNext} /></div>
      ) : conf.format === 'open' ? (<>
        <div className={`sd-answer-wrap ${desk ? flash : ''}`}><AnswerLine value={val}><NumBox value={val} onChange={(v) => { setVal(v); setTried(false); }} onEnter={() => submit(val)} big autoFocus padOnly placeholder={desk ? t('Submit your answer', 'Cevabını yaz') : '?'} /></AnswerLine></div>
        {(() => { const p = parseExact(val); const note = val.trim() && (tried || p.kind === 'zero' || p.kind === 'ambiguous' || p.kind === 'invalid') ? draftNote(p, lang) : ''; return <div className="stage-note" role="status" data-plain="1">{note}</div>; })()}
        {coach && (hint && ex ? <div className="stage-hint"><MathText dfrac text={t(ex.fast[0].split(':')[0], ex.fast[1].split(':')[0])} />…</div>
          : <button className="stage-link" onClick={() => setHint(true)}>{t('Hint', 'İpucu')}</button>)}
        {conf.feedback === 'each' && last && <div className={`stage-last ${last.ok ? 'up' : 'down'}`}>{last.ok ? '✓' : '✗'} <M v={`${last.q.text} = ${last.q.display}`} />{!last.ok && <span> · {t('you', 'siz')}: {last.timedOut ? t('time', 'süre') : <M v={last.given} />}</span>}</div>}
        <BigPad value={val} onChange={(v) => { setVal(v); setTried(false); }} onEnter={() => submit(val)} allowFrac={!!q.frac || q.kind === 'frac' || conf.preset === 'full' || !!conf.custom?.fractions} allowSpace={!!q.frac || q.kind === 'frac' || conf.preset === 'full' || !!conf.custom?.fractions} />
      </>) : (<>
        {conf.feedback === 'each' && last && <div className={`stage-last ${last.ok ? 'up' : 'down'}`}>{last.ok ? '✓' : '✗'} <M v={`${last.q.text} = ${last.q.display}`} /></div>}
        <div className="stage-choices">{opts.map((o, i) => <button key={o + i} className={`stage-key ${desk && flash && pickIdx.current === i ? flash : ''}`} onClick={() => submit(o)}><span className="stage-kn">{i + 1}</span><M v={o} big /></button>)}</div>
      </>)}
    </PlayStage>
  );
}
