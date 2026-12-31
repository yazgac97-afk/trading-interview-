/** @jsxImportSource ../mathjsx */
// Generic online-assessment runner for the Company Assessments: sections with their own clock (whole section or
// per question), free or one-way navigation, typed or multiple-choice answers, +1 / −1 / 0 scoring and a full
// review with solutions.
import { usePractice } from '../lib/practice';
import { ruleText, tally } from '../lib/firmscore';
import { answerNow } from '../lib/gameplay';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { B, GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { fmt, mmss } from '../lib/util';
import { Check, Countdown, MathText, NumBox, ResultScreen, Seg, useNow } from '../ui/kit';
import { AnswerLine, BigPad, PlayStage, StageClock } from '../ui/PlayStage';
import { useAttemptLog, useMode } from '../lib/mode';
import { CoachCard, ModeNote, SavedConfigs } from '../ui/train';
import { FIRMS, type FirmConf, type Item, type SectionDef } from './firms';

interface Opts { timeMul: number; limit: number; noPenalty: boolean; coach: boolean; include: boolean[] }

export default function Assessment({ gameId, onFinish }: GameProps) {
  const t = useT();
  const mode = useMode();
  const firm = FIRMS[gameId];
  const [prefs, setPrefs] = useState(() => loadPrefs(gameId, { mode: firm.modes ? firm.modes[0].id : 'full', timeMul: 1, limit: 0, noPenalty: false, coachEach: true, include: [] as boolean[] }));
  const fmode = prefs.mode;
  const [run, setRun] = useState(0);
  const conf: FirmConf = useMemo(() => (firm.modes ? { ...firm, sections: firm.modes.find((m) => m.id === fmode)!.sections } : firm), [firm, fmode]);
  const inc = conf.sections.map((_, i) => prefs.include[i] ?? true);
  const opts: Opts = mode === 'custom' ? { timeMul: prefs.timeMul, limit: prefs.limit, noPenalty: prefs.noPenalty, coach: prefs.coachEach, include: inc }
    : mode === 'coach' ? { timeMul: 0, limit: 0, noPenalty: false, coach: true, include: conf.sections.map(() => true) }
      : { timeMul: 1, limit: 0, noPenalty: false, coach: false, include: conf.sections.map(() => true) };
  const label = (firm.modes ? fmode : 'full') + (mode === 'custom' ? `${opts.timeMul !== 1 ? ` · time×${opts.timeMul || '∞'}` : ''}${opts.limit ? ` · ≤${opts.limit}q` : ''}${opts.noPenalty ? ' · no penalty' : ''}${inc.some((x) => !x) ? ` · ${inc.filter(Boolean).length}/${inc.length} sections` : ''}` : '');
  if (!run) {
    return (
      <div className="col" style={{ maxWidth: 820 }}>
        <ModeNote />
        <div className="panel col o-setup" data-h={t('Online Assessment', 'Çevrimiçi Değerlendirme')}>
          {firm.modes && <Seg value={fmode} options={firm.modes.map((m) => ({ v: m.id, label: t(m.label[0], m.label[1]) }))} onChange={(v) => setPrefs({ ...prefs, mode: v, include: [] })} />}
          {conf.sections.map((s, i) => (
            <div key={i} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
              <b>{mode === 'custom' ? <Check checked={inc[i]} onChange={(b) => { const x = [...inc]; x[i] = b; if (x.some(Boolean)) setPrefs({ ...prefs, include: x }); }}>{t(s.title[0], s.title[1])}</Check> : t(s.title[0], s.title[1])}</b>
              <span className="muted" data-plain="1">{s.count} {t('questions', 'soru')} · {s.clock.kind === 'per' ? t(`${s.clock.secs} s each`, `soru başı ${s.clock.secs} sn`) : mmss(s.clock.secs)} · {s.mc ? t('multiple choice', 'çoktan seçmeli') : t('typed', 'yazarak')} · {s.nav === 'free' ? t('free navigation', 'serbest gezinme') : t('no going back', 'geri dönüş yok')} · {ruleText(s, t('en', 'tr') === 'tr')}</span>
            </div>
          ))}
          {conf.note && <p className="muted" style={{ fontSize: 12.5 }}>{t(conf.note[0], conf.note[1])}</p>}
          {mode === 'coach' && <p className="muted">{t('Coach: untimed, one question at a time, the worked solution after every answer.', 'Koç: süresiz, tek tek, her cevaptan sonra çözüm.')}</p>}
          {mode === 'custom' && <>
            <div className="row"><span className="muted tip" title={t('Multiplies every clock of the original format. ∞ = untimed.', 'Orijinal formattaki tüm süreleri çarpar. ∞ = süresiz.')}>{t('Time', 'Süre')}</span><Seg value={prefs.timeMul} options={[0.5, 0.75, 1, 1.5, 2, 0].map((v) => ({ v, label: v ? `×${v}` : '∞' }))} onChange={(v) => setPrefs({ ...prefs, timeMul: v })} /></div>
            <div className="row"><span className="muted">{t('Questions per section (0 = original)', 'Bölüm başına soru (0 = orijinal)')}</span><NumBox value={String(prefs.limit)} onChange={(v) => setPrefs({ ...prefs, limit: Math.max(0, Math.round(+v || 0)) })} width={80} />
              <Check checked={prefs.noPenalty} onChange={(b) => setPrefs({ ...prefs, noPenalty: b })}>{t('No penalty for wrong answers', 'Yanlışa ceza yok')}</Check>
              <Check checked={prefs.coachEach} onChange={(b) => setPrefs({ ...prefs, coachEach: b })}>{t('Solution after each answer', 'Her cevaptan sonra çözüm')}</Check></div>
            <SavedConfigs family={`assess-${gameId}`} current={prefs} onLoad={(c) => setPrefs({ ...prefs, ...c })} />
          </>}
          <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, prefs); setRun(1); }}>▶ {t('Start Test', 'Testi başlat')}</button></div>
        </div>
      </div>
    );
  }
  return <Runner key={run} conf={conf} opts={opts} label={label} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

interface Ans { given: string; ok: boolean | null; secs: number }

function Runner({ conf, opts, label, onDone, onAgain, onSetup }: { conf: FirmConf; opts: Opts; label: string; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const practice = usePractice();
  const t = useT();
  const log$ = useAttemptLog();
  const sections = useMemo(() => conf.sections.filter((_, i) => opts.include[i] !== false).map((s0) => {
    const s: SectionDef = { ...s0, clock: { ...s0.clock, secs: opts.timeMul ? s0.clock.secs * opts.timeMul : 1e9 }, wrong: opts.noPenalty ? 0 : s0.wrong, ...(opts.coach ? { nav: 'seq' as const, feedback: true } : {}) };
    const items = s0.make();
    return { def: s, items: opts.limit ? items.slice(0, opts.limit) : items };
  }), [conf, opts]);
  const [card, setCard] = useState<{ k: number; ok: boolean; given: string } | null>(null);
  const [si, setSi] = useState(0);
  const [answers, setAnswers] = useState<Ans[][]>(() => sections.map((s) => s.items.map(() => ({ given: '', ok: null, secs: 0 }))));
  const [cur, setCur] = useState(0);
  const [draft, setDraft] = useState('');
  const [endAt, setEndAt] = useState(() => Date.now() + (sections[0].def.clock.kind === 'global' ? sections[0].def.clock.secs : sections[0].def.clock.secs) * 1000);
  const [shownAt, setShownAt] = useState(Date.now());
  const [done, setDone] = useState(false);
  const now = useNow(250, !done);
  const reported = useRef(false);
  const closed = useRef(-1);          // the section index that has been handed in: a timeout and a click at the same moment close it once
  const [confirmOpen, setConfirmOpen] = useState(false);
  const sec = sections[si];
  const def = sec.def;

  const judge = (it: Item, s: string): boolean | null => (s.trim() ? it.check(s) : null);
  const setAnswer = (k: number, s: string) => setAnswers((A) => A.map((row, r) => (r !== si ? row : row.map((a, j) => (j === k ? { given: s, ok: judge(sec.items[k], s), secs: a.secs + (answerNow() - shownAt) / 1000 } : a)))));

  const nextSection = () => {
    if (closed.current >= si) return;
    closed.current = si; setConfirmOpen(false);
    if (si + 1 >= sections.length) { setDone(true); return; }
    const n = si + 1; setSi(n); setCur(0); setDraft('');
    setEndAt(Date.now() + sections[n].def.clock.secs * 1000); setShownAt(Date.now());
  };
  const advance = () => {
    // one-way sections move on; the per-question clock restarts
    if (cur + 1 >= sec.items.length) { nextSection(); return; }
    setCur(cur + 1); setDraft(''); setShownAt(Date.now());
    if (def.clock.kind === 'per') setEndAt(Date.now() + def.clock.secs * 1000);
  };
  // timeouts
  useEffect(() => {
    if (practice || done || card || now < endAt) return;
    if (def.clock.kind === 'per') advance(); else nextSection();
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitTyped = () => {
    if (def.nav === 'free') { setAnswer(cur, draft); if (cur + 1 < sec.items.length) { setCur(cur + 1); setDraft(answers[si][cur + 1]?.given ?? ''); } return; }
    setAnswer(cur, draft); const ok = judge(sec.items[cur], draft); if (def.feedback) ok ? sfx.good() : sfx.bad();
    if (opts.coach) { setCard({ k: cur, ok: !!ok, given: draft }); return; }
    advance();
  };
  const coachNext = () => { setCard(null); advance(); };
  const choose = (c: string) => {
    if (def.nav === 'free') { setAnswer(cur, answers[si][cur].given === c ? '' : c); return; }
    setAnswer(cur, c);
    if (opts.coach) { const ok = judge(sec.items[cur], c); ok ? sfx.good() : sfx.bad(); setCard({ k: cur, ok: !!ok, given: c }); return; }
    advance();
  };

  const tallies = sections.map((s, r) => tally(answers[r].map((a) => a.ok), s.def));
  const scores = tallies.map((x) => x.score);
  const total = scores.reduce((a, b) => a + b, 0);
  const all = tally(answers.flat().map((a) => a.ok), { right: 1, wrong: 0 });
  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true;
      const right = answers.flat().filter((a) => a.ok).length, wrong = answers.flat().filter((a) => a.ok === false).length;
      sections.forEach((s, r) => s.items.forEach((it, k) => { const a = answers[r][k]; if (a.given.trim()) log$({ k: it.tag ? it.tag[0] : s.def.title[0], d: s.def.title[0], q: it.text[0].slice(0, 160), a: it.answer, u: a.given, ok: a.ok === true, ms: Math.round(a.secs * 1000), c: label }); }));
      onDone({ score: total, label, detail: `${right} ✓ / ${wrong} ✗ · ${sections.map((s, r) => `${s.def.title[0]} ${scores[r]}`).join(' · ')}` });
    }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  if (done) {
    return (
      <ResultScreen score={fmt(total)} scoreLabel={conf.target ? `${t('Target', 'Hedef')}: ${conf.target}` : undefined} onAgain={onAgain} onSetup={onSetup}
        tiles={[{ k: t('Right', 'Doğru'), v: all.right, cls: 'up' }, { k: t('Wrong', 'Yanlış'), v: all.wrong, cls: 'down' }, { k: t('Blank', 'Boş'), v: all.blank },
          ...sections.map((s, r) => ({ k: `${t(s.def.title[0], s.def.title[1])} · ${ruleText(s.def, t('en', 'tr') === 'tr')}`, v: t(`${fmt(scores[r])} of ${s.items.length * s.def.right}`, `${s.items.length * s.def.right} üzerinden ${fmt(scores[r])}`) }))]}>
        {sections.map((s, r) => (
          <div className="panel" key={r}>
            <div className="panel-h">{t(s.def.title[0], s.def.title[1])}</div>
            {s.items.map((it, k) => { const a = answers[r][k]; return (
              <details key={k} style={{ borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
                <summary style={{ cursor: 'pointer' }}><span className={a.ok === true ? 'up' : a.ok === false ? 'down' : 'faint'}>{a.ok === true ? '✓' : a.ok === false ? '✗' : '–'}</span> <b>{k + 1}.</b> <MathText dfrac text={t(it.text[0], it.text[1]).slice(0, 140) + (t(it.text[0], it.text[1]).length > 140 ? '…' : '')} /></summary>
                <div className="col" style={{ gap: 4, padding: '6px 0 4px 18px' }}>
                  <div><MathText dfrac text={t(it.text[0], it.text[1])} /></div>
                  <div>{t('You', 'Siz')}: <b className="mono">{a.given || '—'}</b> · {t('Answer', 'Cevap')}: <b className="mono gold">{it.answer}</b></div>
                  {it.sol && <div className="muted" style={{ whiteSpace: 'pre-wrap' }}><MathText dfrac text={t(it.sol[0], it.sol[1])} /></div>}
                </div>
              </details>); })}
          </div>
        ))}
      </ResultScreen>
    );
  }

  const it = sec.items[cur];
  const answered = answers[si].filter((a) => a.given.trim()).length;
  const numeric = /^[-−\d.,/ %]+$/.test(String(it.answer ?? ''));
  const goTo = (k: number) => { if (!def.mc) setAnswer(cur, draft); setCur(k); setDraft(answers[si][k].given); };
  return (
    <PlayStage
      time={opts.timeMul ? <StageClock endAt={endAt} now={card ? endAt - 1 : now} warn={def.clock.kind === 'per' ? 8 : 30} /> : undefined}
      score={<span data-plain="1">{answered}<small data-plain="1"> / {sec.items.length}</small></span>} scoreLabel={t('ANSWERED', 'CEVAPLI')}
      onExit={() => { if (!def.mc) setAnswer(cur, draft); nextSection(); }}
      countdown={!!opts.timeMul}
      progress={opts.timeMul ? (endAt - (card ? endAt - 1 : now)) / (def.clock.secs * 1000) : answered / sec.items.length}
      sub={<div className="col" style={{ alignItems: 'center', gap: 8 }}>
        <span data-plain="1">{t(def.title[0], def.title[1])}{sections.length > 1 ? ` · ${t('section', 'bölüm')} ${si + 1} / ${sections.length}` : ''} · {t('Question', 'Soru')} {cur + 1} / {sec.items.length}</span>
        {def.nav === 'free' && <div className="stage-qnav">{sec.items.map((_, k) => <button key={k} data-plain="1" aria-label={`${t('Question', 'Soru')} ${k + 1}${answers[si][k].given.trim() ? ` · ${t('answered', 'cevaplı')}` : ` · ${t('blank', 'boş')}`}`} aria-current={k === cur ? 'step' : undefined} className={`${k === cur ? 'cur' : ''} ${answers[si][k].given.trim() ? 'ans' : ''}`} onClick={() => goTo(k)}>{k + 1}</button>)}</div>}
      </div>}
    >
      {confirmOpen && def.nav === 'free' && (
        <div className="stage-cover" role="alertdialog" aria-label={t('Submit section', 'Bölümü teslim et')} data-plain="1">
          <div className="stage-cover-t">{t('Hand in this section?', 'Bölüm teslim edilsin mi?')}</div>
          <div className="stage-cover-s" data-plain="1">{t(`${answered} answered, ${sec.items.length - answered} blank. Your choices are drafts until you hand in; after that they are final.`, `${answered} cevaplı, ${sec.items.length - answered} boş. Seçimleriniz teslime kadar taslaktır; teslimden sonra kesinleşir.`)}</div>
          <div className="row" style={{ gap: 12, justifyContent: 'center' }}><button className="stage-key" onClick={() => setConfirmOpen(false)} autoFocus>{t('Keep working', 'Çalışmaya devam')}</button><button className="stage-ok" onClick={() => { if (!def.mc) setAnswer(cur, draft); nextSection(); }}>{t('Hand in', 'Teslim et')}</button></div>
        </div>
      )}
      {it.tag && <div className="stage-tag" data-plain="1">{t(it.tag[0], it.tag[1])}</div>}
      <div className={it.big ? 'stage-q' : 'stage-text'}><MathText dfrac text={t(it.text[0], it.text[1])} /></div>
      {card ? <div className="stage-card"><CoachCard ok={card.ok} given={card.given} answer={it.answer} fast={it.sol} onNext={coachNext} /></div> : def.mc && it.choices ? (<>
        <div className="stage-navrow">
          {def.nav === 'free' ? <button className="stage-link" disabled={cur === 0} onClick={() => goTo(cur - 1)}>← {t('Previous', 'Önceki')}</button> : <span />}
          {def.nav === 'free' && <button className="stage-link" onClick={() => setConfirmOpen(true)}>{t('Submit section', 'Bölümü teslim et')}</button>}
          {def.nav === 'free' ? <button className="stage-link" disabled={cur === sec.items.length - 1} onClick={() => goTo(cur + 1)}>{t('Next', 'Sonraki')} →</button> : <button className="stage-link" onClick={advance}>{t('Skip', 'Geç')}</button>}
        </div>
        <div className="stage-choices">{it.choices.map((c, k) => <button key={c} className={`stage-key ${answers[si][cur].given === c ? 'sel' : ''}`} aria-pressed={answers[si][cur].given === c} onClick={() => choose(c)}><span className="stage-kn" data-plain="1">{k + 1}</span><MathText dfrac text={c} /></button>)}</div>
      </>) : (<>
        <AnswerLine value={draft}><NumBox value={draft} onChange={setDraft} onEnter={submitTyped} autoFocus big padOnly={numeric} placeholder={it.placeholder ? t(it.placeholder[0], it.placeholder[1]) : '?'} /></AnswerLine>
        <div className="stage-navrow">
          {def.nav === 'free' ? <button className="stage-link" disabled={cur === 0} onClick={() => goTo(cur - 1)}>← {t('Previous', 'Önceki')}</button> : <span />}
          {def.nav === 'free' && <button className="stage-link" onClick={() => setConfirmOpen(true)}>{t('Submit section', 'Bölümü teslim et')}</button>}
          {def.nav === 'free' ? <button className="stage-link" disabled={cur === sec.items.length - 1} onClick={() => goTo(cur + 1)}>{t('Next', 'Sonraki')} →</button> : <span />}
        </div>
        {numeric ? <BigPad value={draft} onChange={setDraft} onEnter={submitTyped} /> : <button className="stage-ok" style={{ marginTop: 'auto', marginBottom: 24 }} onClick={submitTyped}>{def.nav === 'free' ? t('Save', 'Kaydet') : t('Save and proceed', 'Kaydet ve ilerle')}</button>}
      </>)}
    </PlayStage>
  );
}
export type { SectionDef, B };
