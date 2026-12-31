/** @jsxImportSource ../mathjsx */
// Derivatives Exercises: quick sets of 10 with instant feedback and a worked solution after every answer.
import { usePractice } from '../lib/practice';
import { answerNow } from '../lib/gameplay';
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { DERIV_SETS, type DQ } from '../lib/derivgen';
import { fresh } from '../lib/fresh';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { parseNum, pick } from '../lib/util';
import { Countdown, Field, MathText, NumBox, ResultScreen, Seg, useNow } from '../ui/kit';
import { AnswerLine, BigPad, PlayStage, StageClock } from '../ui/PlayStage';
import { useAttemptLog, useMode } from '../lib/mode';
import { ModeNote, SavedConfigs } from '../ui/train';

export const derivCorrect = (q: DQ, s: string) => {
  if (typeof q.ans === 'string') return s === q.ans;
  const v = parseNum(s); if (v === null) return false;
  return Math.abs(v - q.ans) <= Math.max(Math.abs(q.ans) * (q.tol ?? 0.005), 0.011);
};

interface XConf { n: number; perQ: number; retry: boolean }

export default function Exercises({ gameId, onFinish }: GameProps) {
  const t = useT();
  const mode = useMode();
  const sets = DERIV_SETS[gameId];
  const [p, setP] = useState(() => loadPrefs(gameId, { set: 'mix', x: { n: 10, perQ: 0, retry: true } as XConf }));
  const set = p.set;
  const [run, setRun] = useState(0);
  if (!run) {
    return (
      <div className="col" style={{ maxWidth: 760 }}>
        <ModeNote />
        <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}>
          <Seg value={set} options={[{ v: 'mix', label: t('Mixed', 'Karışık') }, ...sets.map((s) => ({ v: s.id, label: t(s.name[0], s.name[1]) }))]} onChange={(v) => setP({ ...p, set: v })} />
          {mode === 'reference' && <p className="muted">{t('10 questions, untimed, with the solution after every answer. Target: 100%.', '10 soru, süresiz, her cevaptan sonra çözüm. Hedef: %100.')}</p>}
          {mode === 'coach' && <p className="muted">{t('10 questions with the solution after each one; every miss comes back at the end until you get it right (only first attempts count for the score).', 'Her birinden sonra çözümüyle 10 soru; her yanlış, doğru yapana kadar sonda tekrar gelir (skora yalnızca ilk denemeler sayılır).')}</p>}
          {mode === 'custom' && <>
            <div className="grid2">
              <Field label={t('Questions', 'Soru sayısı')}><NumBox value={String(p.x.n)} onChange={(v) => setP({ ...p, x: { ...p.x, n: Math.max(1, Math.min(60, Math.round(+v || 1))) } })} width={90} /></Field>
              <Field label={<span className="tip" title={t('0 = untimed. When time runs out the question counts as wrong.', '0 = süresiz. Süre biterse soru yanlış sayılır.')}>{t('Seconds per question', 'Soru başına saniye')}</span>}><NumBox value={String(p.x.perQ)} onChange={(v) => setP({ ...p, x: { ...p.x, perQ: Math.max(0, +v || 0) } })} width={90} /></Field>
            </div>
            <SavedConfigs family={`deriv-${gameId}`} current={p} onLoad={(c) => setP({ ...p, ...c })} />
          </>}
          <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, p); setRun(1); }}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div>
        </div>
      </div>
    );
  }
  const conf: XConf = mode === 'custom' ? { ...p.x, retry: false } : { n: 10, perQ: 0, retry: mode === 'coach' };
  return <Run key={run} conf={conf} gen={() => { const st = set === 'mix' ? pick(sets) : sets.find((s) => s.id === set)!; return fresh(`deriv:${gameId}:${st.id}`, () => st.gen(), (q) => q.q[0]); }} label={mode === 'custom' ? `${set} · ${conf.n}q${conf.perQ ? ` · ${conf.perQ}s/q` : ''}` : set} setId={set} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

function Run({ gen, conf, label, setId, onDone, onAgain, onSetup }: { gen: () => DQ; conf: XConf; label: string; setId: string; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const practice = usePractice();
  const t = useT();
  const log$ = useAttemptLog();
  const [qs, setQs] = useState(() => Array.from({ length: conf.n }, gen));
  const first = conf.n;
  const [i, setI] = useState(0);
  const [val, setVal] = useState('');
  const [res, setRes] = useState<{ given: string; ok: boolean; ms: number }[]>([]);
  const [shown, setShown] = useState<{ given: string; ok: boolean; ms: number } | null>(null);
  const [shownAt, setShownAt] = useState(Date.now());
  const [endAt, setEndAt] = useState(() => (conf.perQ ? Date.now() + conf.perQ * 1000 : Infinity));
  const now = useNow(200, !!conf.perQ && !shown);
  const reported = useRef(false);
  const done = res.length >= qs.length;
  const answer = (s: string, timeout = false) => {
    if (shown || (!s.trim() && !timeout)) return;
    const ok = !timeout && derivCorrect(qs[i], s); ok ? sfx.good() : sfx.bad();
    const ms = answerNow() - shownAt;
    setShown({ given: s, ok, ms });
    if (i < first) log$({ k: `deriv:${setId}`, q: qs[i].q[0].slice(0, 140), a: String(qs[i].ans), u: s, ok, ms, c: label });
  };
  useEffect(() => { if (!practice && conf.perQ && !shown && now >= endAt) answer(val, true); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => {
    if (!shown) return;
    if (conf.retry && !shown.ok) setQs((q) => [...q, q[i]]); // the miss comes back at the end
    setRes((r) => [...r, shown]); setShown(null); setVal(''); setI(i + 1); setShownAt(Date.now());
    if (conf.perQ) setEndAt(Date.now() + conf.perQ * 1000);
  };
  const firstRes = res.slice(0, first);
  const score = Math.round((firstRes.filter((r) => r.ok).length / first) * 100);
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score, label, detail: `${firstRes.filter((r) => r.ok).length}/${first}` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <ResultScreen score={`${score}%`} tiles={[{ k: t('First-try correct', 'İlk denemede doğru'), v: `${firstRes.filter((r) => r.ok).length} / ${first}` }, { k: t('Retries', 'Tekrarlar'), v: res.length - first }, { k: t('Sec / question', 'Sn / soru'), v: (firstRes.reduce((a, r) => a + r.ms, 0) / first / 1000).toFixed(1) }]} onAgain={onAgain} onSetup={onSetup} />;
  const q = qs[i];
  const label$ = (c: string) => (c === 'Buy ETF, sell stocks' ? t(c, 'ETF al, hisse sat') : c === 'Sell ETF, buy stocks' ? t(c, 'ETF sat, hisse al') : c === 'No arbitrage' ? t(c, 'Arbitraj yok') : c);
  return (
    <PlayStage
      time={conf.perQ ? <StageClock endAt={endAt} now={shown ? endAt : now} warn={5} /> : undefined}
      score={<span data-plain="1">{res.filter((r) => r.ok).length + (shown?.ok ? 1 : 0)}</span>} scoreLabel={t('CORRECT', 'DOĞRU')}
      onExit={() => { const n = res.length + (shown ? 1 : 0); if (shown) setRes((r) => [...r, shown]); setShown(null); setQs((x) => x.slice(0, n)); }}
      countdown={!!conf.perQ}
      progress={conf.perQ ? (endAt - (shown ? endAt : now)) / (conf.perQ * 1000) : i / qs.length}
      qLabel={`${t('Question', 'Soru')} ${i + 1} / ${qs.length}${i >= first ? ` · ${t('retry', 'tekrar')}` : ''}`}
    >
      <div className="stage-text"><MathText dfrac text={t(q.q[0], q.q[1])} /></div>
      {shown ? (
        <div className="stage-card">
          <div className={`banner ${shown.ok ? 'good' : 'bad'}`}>{shown.ok ? t('Correct', 'Doğru') : t(`Not quite — answer: ${q.ans}${q.unit ? ` ${q.unit}` : ''}`, `Tam değil — cevap: ${q.ans}${q.unit ? ` ${q.unit}` : ''}`)}</div>
          <div className="muted" style={{ margin: '10px 0' }}><MathText dfrac text={t(q.sol[0], q.sol[1])} /></div>
          <button className="btn primary" onClick={next} autoFocus>{i + 1 < qs.length || (conf.retry && !shown.ok) ? t('Next', 'Sonraki') : t('Results', 'Sonuçlar')}</button>
        </div>
      ) : q.choices ? (
        <div className="stage-choices">{q.choices.map((c, k) => <button key={c} className="stage-key" onClick={() => answer(c)}><span className="stage-kn" data-plain="1">{k + 1}</span>{label$(c)}</button>)}</div>
      ) : (<>
        <AnswerLine value={val}><NumBox value={val} onChange={setVal} onEnter={() => answer(val)} autoFocus big padOnly placeholder="?" /></AnswerLine>
        <div className="stage-note" data-plain="1">{q.unit ? `${t('unit', 'birim')}: ${q.unit}` : ''}</div>
        <BigPad value={val} onChange={setVal} onEnter={() => answer(val)} />
      </>)}
    </PlayStage>
  );
}
