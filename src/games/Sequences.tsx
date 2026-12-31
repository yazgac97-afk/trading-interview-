/** @jsxImportSource ../mathjsx */
// Sequences Practice (Easy / Medium / Hard) and the firm Sequences Tests (Akuna Capital typed with letters,
// All Options and Flow Traders multiple choice). Free navigation, skip = 0, +1 / −1.
import { usePractice } from '../lib/practice';
import { answerNow } from '../lib/gameplay';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { genSeq, normSeqAnswer, reduceFrac, seqChoices, type Level, type SeqQ } from '../lib/seqgen';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { pick } from '../lib/util';
import { Check, Countdown, Field, NumBox, ResultScreen, Seg, useNow } from '../ui/kit';
import { AnswerLine, BigPad, PlayStage, StageClock, useDeskStage } from '../ui/PlayStage';
import { useAttemptLog, useMode } from '../lib/mode';
import { CoachCard, ModeNote, SavedConfigs } from '../ui/train';
import { TestComplete } from '../orig/TestComplete';

interface Conf { count: number; minutes: number; typed: boolean; levels: Level[]; letters: boolean; target?: number; penalty?: number; drill?: boolean; adaptive?: boolean; firm?: boolean }
const FIRM: Record<string, Conf> = {
  'st-akuna': { count: 24, minutes: 12, typed: true, levels: ['medium', 'medium', 'hard', 'easy'], letters: true, target: 14 },
  'st-ao': { count: 26, minutes: 25, typed: false, levels: ['easy', 'medium', 'medium', 'hard'], letters: false },
  'st-flow': { count: 26, minutes: 25, typed: false, levels: ['easy', 'medium', 'hard', 'hard'], letters: false },
};
const LEVEL: Record<string, Level> = { 'seq-easy': 'easy', 'seq-med': 'medium', 'seq-hard': 'hard' };
const TARGET: Record<Level, [number, number]> = { easy: [12, 24], medium: [11, 21], hard: [8, 16] };

/** Differences (and ratios) of the visible terms: the first thing to look at. Used as the coach hint. */
export function seqHint(q: SeqQ): [string, string] {
  if (q.kind === 'letter') {
    const pos = q.terms.map((x) => x.split('').map((c) => c.charCodeAt(0) - 64).join('·'));
    return [`Letters as numbers (A = 1): ${pos.join(', ')}. Now look at the gaps.`, `Harfleri sayıya çevir (A = 1): ${pos.join(', ')}. Şimdi aralıklara bak.`];
  }
  const v = q.terms.map((x) => { const m = x.match(/^(-?\d+)\/(\d+)$/); return m ? +m[1] / +m[2] : Number(x); });
  if (v.some((x) => !Number.isFinite(x))) return ['Split numerators and denominators and look at each on its own.', 'Payları ve paydaları ayırıp her birine ayrı bakın.'];
  const d1 = v.slice(1).map((x, i) => +(x - v[i]).toFixed(4));
  const d2 = d1.slice(1).map((x, i) => +(x - d1[i]).toFixed(4));
  const ratios = v.every((x) => x !== 0) ? v.slice(1).map((x, i) => +(x / v[i]).toFixed(3)) : null;
  const en = `Differences: ${d1.join(', ')}. Second differences: ${d2.join(', ')}.${ratios ? ` Ratios: ${ratios.join(', ')}.` : ''} Also check alternate terms.`;
  const tr = `Farklar: ${d1.join(', ')}. İkinci farklar: ${d2.join(', ')}.${ratios ? ` Oranlar: ${ratios.join(', ')}.` : ''} Bir atlayarak terimlere de bakın.`;
  return [en, tr];
}

export default function Sequences({ gameId, onFinish }: GameProps) {
  const t = useT();
  const mode = useMode();
  const firm = FIRM[gameId];
  const level = LEVEL[gameId];
  const [prefs, setPrefs] = useState(() => loadPrefs(gameId, { full: false, c: { count: 20, minutes: 15, typed: false, levels: [level ?? 'medium'] as Level[], letters: !!firm?.letters, penalty: 1, drill: false }, adaptive: true }));
  const [conf, setConf] = useState<Conf | null>(null);
  const [runKey, setRunKey] = useState(0);
  const base = (): Conf => firm ? { ...firm, firm: true } : { count: prefs.full ? 26 : 13, minutes: prefs.full ? 25 : 12.5, typed: false, levels: [level], letters: false, target: TARGET[level][prefs.full ? 1 : 0] };
  const start = () => {
    savePrefs(gameId, prefs);
    if (mode === 'custom') setConf({ ...prefs.c, target: undefined });
    else if (mode === 'coach') setConf({ ...base(), drill: true, adaptive: prefs.adaptive && !firm, target: undefined, minutes: 0 });
    else setConf(base());
  };
  const c = prefs.c;
  const setC = (p: Partial<typeof c>) => setPrefs({ ...prefs, c: { ...c, ...p } });
  const desk = useDeskStage();
  if (!conf && desk && mode === 'reference') {
    // wide screen, Reference mode: the site's own start screen (duration cards, Start Test)
    const durs = firm ? [{ full: true, m: firm.minutes, name: t('Full Practice', 'Tam deneme'), n: firm.count }] : [{ full: false, m: 12.5, name: t('Quick Practice', 'Hızlı pratik'), n: 13 }, { full: true, m: 25, name: t('Full Practice', 'Tam deneme'), n: 26 }];
    return (
      <div className="sd-setup">
        <h3 className="sd-h">{t('Select Duration', 'Süre seç')}</h3>
        <div className="sd-durs" role="radiogroup" aria-label={t('Duration', 'Süre')}>{durs.map((d) => (
          <button key={d.m} role="radio" aria-checked={firm ? true : prefs.full === d.full} className={`sd-dur ${firm || prefs.full === d.full ? 'on' : ''}`} onClick={() => { if (!firm) setPrefs({ ...prefs, full: d.full }); }}>
            <b data-plain="1">{d.m} {t('min', 'dk')}</b><span>{d.name}</span>
            <small data-plain="1"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2" /><path d="M5 8l2 2 4-4" /></svg>{d.n} {t('questions', 'soru')}</small>
          </button>))}</div>
        <div className="sd-startbar"><button className="sd-start" data-go="1" onClick={start}><svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.5v13L14 8z" /></svg>{t('Start Test', 'Testi başlat')}</button></div>
        <div className="sd-foot"><span data-plain="1">{firm ? t(`${firm.count} questions in ${firm.minutes} minutes, ${firm.typed ? 'typed answers' : 'multiple choice'} · move freely between questions · +1 right, −1 wrong, skipped 0`, `${firm.minutes} dakikada ${firm.count} soru, ${firm.typed ? 'yazarak' : 'çoktan seçmeli'} · sorular arasında serbest gezinme · doğru +1, yanlış −1, boş 0`) : t(`Five options per question · move freely between questions, skip and come back · Target ${TARGET[level][prefs.full ? 1 : 0]}`, `Soru başına beş seçenek · sorular arasında serbest gezinme, atlayıp geri dönme · Hedef ${TARGET[level][prefs.full ? 1 : 0]}`)}</span></div>
      </div>
    );
  }
  if (!conf) {
    return (
      <div className="col" style={{ maxWidth: 760 }}>
        <ModeNote />
        <div className="panel col">
          <div className="panel-h">{t('Setup', 'Ayarlar')}</div>
          {mode === 'custom' ? (
            <>
              <div className="grid2">
                <Field label={t('Questions', 'Soru sayısı')}><NumBox value={String(c.count)} onChange={(v) => setC({ count: Math.max(1, Math.min(100, Math.round(+v || 1))) })} width={90} /></Field>
                <Field label={<span className="tip" title={t('0 = no clock', '0 = süresiz')}>{t('Minutes', 'Dakika')}</span>}><NumBox value={String(c.minutes)} onChange={(v) => setC({ minutes: Math.max(0, +v || 0) })} width={90} /></Field>
              </div>
              <Field label={t('Levels', 'Seviyeler')}>
                <div className="row">{(['easy', 'medium', 'hard'] as Level[]).map((lv) => <button key={lv} className={`btn sm ${c.levels.includes(lv) ? 'sel' : ''}`} onClick={() => setC({ levels: c.levels.includes(lv) ? (c.levels.length > 1 ? c.levels.filter((x) => x !== lv) : c.levels) : [...c.levels, lv] })}>{lv === 'easy' ? t('Easy', 'Kolay') : lv === 'medium' ? t('Medium', 'Orta') : t('Hard', 'Zor')}</button>)}</div>
              </Field>
              <Field label={t('Answer format', 'Cevap biçimi')}><Seg value={c.typed} options={[{ v: false, label: t('Multiple choice', 'Çoktan seçmeli') }, { v: true, label: t('Typed', 'Yazarak') }]} onChange={(v) => setC({ typed: v })} /></Field>
              <Field label={<span className="tip" title={t('Points taken off for each wrong answer (original: 1).', 'Her yanlış için düşülen puan (orijinal: 1).')}>{t('Penalty per wrong', 'Yanlış başına ceza')}</span>}><Seg value={c.penalty} options={[0, 0.5, 1].map((v) => ({ v, label: String(v) }))} onChange={(v) => setC({ penalty: v })} /></Field>
              <div className="row">
                <Check checked={c.letters} onChange={(b) => setC({ letters: b })}>{t('Include letter sequences', 'Harf dizilerini dahil et')}</Check>
                <Check checked={c.drill} onChange={(b) => setC({ drill: b })}>{t('One at a time with the rule after each answer', 'Tek tek, her cevaptan sonra kural')}</Check>
              </div>
              <SavedConfigs family="sequences" current={c} onLoad={(x) => setPrefs({ ...prefs, c: { ...c, ...x } })} />
            </>
          ) : firm ? (
            <p>{t(
              `${firm.count} questions in ${firm.minutes} minutes, ${firm.typed ? 'typed answers (numbers and letters)' : 'multiple choice'}. Move freely between questions; a skipped question scores 0, a right answer +1, a wrong one −1.${firm.target ? ` Aim for ${firm.target}+.` : ''}`,
              `${firm.minutes} dakikada ${firm.count} soru, ${firm.typed ? 'cevabı yazarak (sayı ve harf)' : 'çoktan seçmeli'}. Sorular arasında serbestçe gezinin; boş soru 0, doğru +1, yanlış −1.${firm.target ? ` Hedef ${firm.target}+.` : ''}`)}</p>
          ) : (
            <>
              <Seg value={prefs.full} options={[{ v: false, label: t('Quick · 13 q · 12:30', 'Kısa · 13 soru · 12:30') }, { v: true, label: t('Full · 26 q · 25:00', 'Tam · 26 soru · 25:00') }]} onChange={(v) => setPrefs({ ...prefs, full: v })} />
              {mode === 'reference' && <p className="muted">{t('Target', 'Hedef')}: <b className="mono">{TARGET[level][prefs.full ? 1 : 0]}</b> · {t('multiple choice, free navigation, skip = 0', 'çoktan seçmeli, serbest gezinme, boş = 0')}</p>}
            </>
          )}
          {mode === 'coach' && <div className="row"><span className="muted">{t('Untimed, one at a time: a hint (differences and ratios) on request, the rule after every answer.', 'Süresiz, tek tek: istenirse ipucu (farklar ve oranlar), her cevaptan sonra kural.')}</span>{!firm && <Check checked={prefs.adaptive} onChange={(b) => setPrefs({ ...prefs, adaptive: b })}>{t('Adaptive level', 'Uyarlanabilir seviye')}</Check>}</div>}
          <div><button className="btn primary lg" data-go="1" onClick={start}>{t('Start', 'Başla')}</button></div>
        </div>
      </div>
    );
  }
  return conf.drill
    ? <Drill key={runKey} conf={conf} onDone={onFinish} onAgain={() => setRunKey((k) => k + 1)} onSetup={() => setConf(null)} />
    : <Test key={runKey} conf={conf} onDone={onFinish} onAgain={() => setRunKey((k) => k + 1)} onSetup={() => setConf(null)} />;
}

const seqOk = (q: SeqQ, a: string) => (q.kind === 'frac' ? reduceFrac(normSeqAnswer(a)) === reduceFrac(normSeqAnswer(q.answer)) : normSeqAnswer(a) === normSeqAnswer(q.answer));
const LV: Level[] = ['easy', 'medium', 'hard'];

/** Coach / custom drill: one sequence at a time, the rule after every answer, optional adaptive level. */
function Drill({ conf, onDone, onAgain, onSetup }: { conf: Conf; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const practice = usePractice();
  const t = useT();
  const log$ = useAttemptLog();
  const [lvl, setLvl] = useState<Level>(conf.levels[0]);
  const make = (lv: Level) => { const q = genSeq(conf.levels.length > 1 && !conf.adaptive ? pick(conf.levels) : lv, { letters: conf.letters }); return { q, opts: conf.typed ? [] : seqChoices(q) }; };
  const [cur, setCur] = useState(() => make(conf.levels[0]));
  const [val, setVal] = useState('');
  const [hint, setHint] = useState(false);
  const [card, setCard] = useState<{ ok: boolean; given: string } | null>(null);
  const [log, setLog] = useState<{ q: SeqQ; given: string; ok: boolean; ms: number }[]>([]);
  const [shownAt, setShownAt] = useState(Date.now());
  const [endAt] = useState(() => (conf.minutes ? Date.now() + conf.minutes * 60_000 : Infinity));
  const [over, setOver] = useState(false);
  const now = useNow(500, !over);
  const reported = useRef(false);
  const pen = conf.penalty ?? 1;
  const nOk = log.filter((x) => x.ok).length;
  const score = nOk - pen * (log.length - nOk);
  useEffect(() => { if (!over && !card && (log.length >= conf.count || (!practice && now >= endAt))) setOver(true); }, [log.length, now, card]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score, label: `drill · ${conf.count}q · ${conf.levels.join('/')}${conf.letters ? ' · letters' : ''}${conf.typed ? ' · typed' : ' · MC'}`, detail: `${nOk} ✓ / ${log.length - nOk} ✗` }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = (a: string) => {
    if (card || !a.trim()) return;
    const ok = seqOk(cur.q, a); ok ? sfx.good() : sfx.bad();
    const ms = answerNow() - shownAt;
    const next = [...log, { q: cur.q, given: a, ok, ms }];
    setLog(next);
    log$({ k: `seq:${cur.q.level}${cur.q.kind !== 'num' ? `:${cur.q.kind}` : ''}`, d: cur.q.level, q: cur.q.terms.join(', '), a: cur.q.answer, u: a, ok, ms, c: `${conf.levels.join('/')}`, ...(hint ? { h: 1 as const } : {}) });
    if (conf.adaptive) {
      const last = next.slice(-4);
      if (last.length === 4 && last.every((x) => x.ok)) setLvl((l) => LV[Math.min(2, LV.indexOf(l) + 1)]);
      else if (last.slice(-2).length === 2 && last.slice(-2).every((x) => !x.ok)) setLvl((l) => LV[Math.max(0, LV.indexOf(l) - 1)]);
    }
    setCard({ ok, given: a });
  };
  const next = () => { setCard(null); setVal(''); setHint(false); setCur(make(lvl)); setShownAt(Date.now()); };
  if (over) {
    return (
      <ResultScreen score={score} tiles={[{ k: t('Correct', 'Doğru'), v: nOk, cls: 'up' }, { k: t('Wrong', 'Yanlış'), v: log.length - nOk, cls: 'down' }, { k: t('Sec / question', 'Sn / soru'), v: log.length ? (log.reduce((s, x) => s + x.ms, 0) / log.length / 1000).toFixed(1) : '—' }]} onAgain={onAgain} onSetup={onSetup}>
        <div className="panel scroll-x"><table className="t dense"><thead><tr><th>#</th><th>{t('Sequence', 'Dizi')}</th><th className="r">{t('You', 'Siz')}</th><th className="r">{t('Answer', 'Cevap')}</th><th className="r">s</th><th>{t('Rule', 'Kural')}</th></tr></thead>
          <tbody>{log.map((x, i) => <tr key={i}><td className="faint">{i + 1}</td><td className="mono">{x.q.terms.join(', ')}, ?</td><td className={`r mono ${x.ok ? 'up' : 'down'}`}>{x.given}</td><td className="r mono">{x.q.answer}</td><td className="r mono faint">{(x.ms / 1000).toFixed(1)}</td><td className="muted">{t(x.q.rule[0], x.q.rule[1])} <span className="pill">{x.q.level}</span></td></tr>)}</tbody></table></div>
      </ResultScreen>
    );
  }
  const { q, opts } = cur;
  const h = seqHint(q);
  return (
    <PlayStage
      time={Number.isFinite(endAt) ? <StageClock endAt={endAt} now={now} warn={60} /> : undefined}
      score={<span data-plain="1" className={score >= 0 ? '' : 'neg'}>{score}</span>}
      onExit={() => setOver(true)}
      countdown={Number.isFinite(endAt)}
      progress={Number.isFinite(endAt) ? (endAt - now) / (conf.minutes * 60_000) : log.length / conf.count}
      qLabel={`${t('Question', 'Soru')} ${Math.min(log.length + (card ? 0 : 1), conf.count)} / ${conf.count}`}
      sub={<>
        {conf.adaptive && <span data-plain="1">{t('level', 'seviye')}: {lvl === 'easy' ? t('easy', 'kolay') : lvl === 'medium' ? t('medium', 'orta') : t('hard', 'zor')}</span>}
      </>}
    >
      <div className="stage-q seq">{conf.typed ? `${q.terms.join(',  ')},  ?` : <span data-plain="1" className="sq-terms">{q.terms.map((x, i) => <span key={i}>{x}</span>)}<span className="sq-blank">__</span></span>}</div>
      {card ? <div className="stage-card"><CoachCard ok={card.ok} given={card.given} answer={q.answer} fast={q.rule} rule={undefined} onNext={next} /></div>
        : conf.typed ? <>
          <AnswerLine value={val}><NumBox value={val} onChange={setVal} onEnter={() => submit(val)} big autoFocus padOnly={q.kind !== 'letter'} letters={q.kind === 'letter'} placeholder="?" /></AnswerLine>
          {hint ? <div className="stage-hint">{t(h[0], h[1])}</div> : <button className="stage-link" onClick={() => setHint(true)}>{t('Hint', 'İpucu')}</button>}
          {q.kind !== 'letter' && <BigPad value={val} onChange={setVal} onEnter={() => submit(val)} allowFrac={q.kind === 'frac'} />}
        </> : <>
          {hint ? <div className="stage-hint">{t(h[0], h[1])}</div> : <button className="stage-link" onClick={() => setHint(true)}>{t('Hint', 'İpucu')}</button>}
          <div className="stage-choices">{opts.map((o, k) => <button key={o} className="stage-key" onClick={() => submit(o)}><span className="stage-kn" data-plain="1">{k + 1}</span>{o}</button>)}</div>
        </>}
    </PlayStage>
  );
}

function Test({ conf, onDone, onAgain, onSetup }: { conf: Conf; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const practice = usePractice();
  const t = useT();
  const qs = useMemo<{ q: SeqQ; opts: string[] }[]>(() => {
    const seen = new Set<string>();
    const out: { q: SeqQ; opts: string[] }[] = [];
    let guard = 0;
    while (out.length < conf.count && guard++ < 500) {
      const lv = conf.levels.length === 1 ? conf.levels[0] : pick(conf.levels);
      const q = genSeq(lv, { letters: conf.letters });
      const key = q.terms.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ q, opts: conf.typed ? [] : seqChoices(q, conf.firm ? 4 : 5) });
    }
    // easier first, like the real tests
    const rank = { easy: 0, medium: 1, hard: 2 } as const;
    return out.sort((a, b) => rank[a.q.level] - rank[b.q.level]);
  }, [conf]);
  const [endAt] = useState(() => (conf.minutes ? Date.now() + conf.minutes * 60_000 : Infinity));
  const [ans, setAns] = useState<string[]>(() => qs.map(() => ''));
  const [cur, setCurRaw] = useState(0);
  const [over, setOver] = useState(false);
  const now = useNow(500, !over);
  const reported = useRef(false);
  const log$ = useAttemptLog();
  // time spent on each question (navigation is free, so time is added up per visit)
  const spent = useRef<number[]>(qs.map(() => 0));
  const since = useRef(Date.now());
  const setCur = (n: number | ((c: number) => number)) => setCurRaw((c) => { spent.current[c] += Date.now() - since.current; since.current = Date.now(); return typeof n === 'function' ? n(c) : n; });
  useEffect(() => { if (!practice && !over && now >= endAt) setOver(true); }, [now, endAt, over, practice]);

  const correct = (i: number) => {
    const a = ans[i]; if (!a.trim()) return null;
    const q = qs[i].q;
    if (q.kind === 'frac') return reduceFrac(normSeqAnswer(a)) === reduceFrac(normSeqAnswer(q.answer));
    return normSeqAnswer(a) === normSeqAnswer(q.answer);
  };
  const results = qs.map((_, i) => correct(i));
  const nOk = results.filter((r) => r === true).length, nBad = results.filter((r) => r === false).length;
  const score = nOk - (conf.penalty ?? 1) * nBad;
  useEffect(() => {
    if (over && !reported.current) {
      reported.current = true;
      spent.current[cur] += Date.now() - since.current;
      qs.forEach(({ q }, i) => { if (ans[i].trim()) log$({ k: `seq:${q.level}${q.kind !== 'num' ? `:${q.kind}` : ''}`, d: q.level, q: q.terms.join(', '), a: q.answer, u: ans[i], ok: results[i] === true, ms: spent.current[i], c: `${conf.count}q` }); });
      onDone({ score, label: `${conf.count}q · ${conf.minutes} min · ${conf.typed ? 'typed' : 'MC'}${conf.levels.length > 1 && !conf.firm ? ` · ${conf.levels.join('/')}` : ''}${conf.penalty !== undefined && conf.penalty !== 1 ? ` · pen ${conf.penalty}` : ''}`, detail: `${nOk} ✓ / ${nBad} ✗ / ${conf.count - nOk - nBad} skipped${conf.target ? ` · target ${conf.target}` : ''}` });
      score >= (conf.target ?? Infinity) ? sfx.good() : undefined;
    }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  if (over) {
    const used = Math.min(conf.minutes ? conf.minutes * 60_000 : Infinity, spent.current.reduce((x, y) => x + y, 0) + (Date.now() - since.current));
    return (
      <TestComplete score={score} right={nOk} wrong={nBad} total={conf.count} usedMs={used} limitMs={conf.minutes ? conf.minutes * 60_000 : undefined} onBack={onSetup} onAgain={onAgain}
        rows={qs.map(({ q, opts }, i) => ({
          q: <span className="sq-terms" data-plain="1">{q.terms.map((x, k) => <span key={k}>{x}</span>)}<span className="sq-blank">__</span></span>,
          ok: results[i], ms: spent.current[i], your: ans[i] || '—', correct: q.answer,
          options: opts.length ? opts.map((o) => ({ label: o, chosen: ans[i] === o, right: normSeqAnswer(o) === normSeqAnswer(q.answer) })) : undefined,
          explain: <>{t(q.rule[0], q.rule[1])}{conf.typed ? '' : ` → ${q.answer}`}</>,
        }))} />
    );
  }

  const { q, opts } = qs[cur];
  const setA = (v: string) => setAns((a) => a.map((x, i) => (i === cur ? v : x)));
  const answered = ans.filter((a) => a.trim()).length;
  return (
    <PlayStage
      time={Number.isFinite(endAt) ? <StageClock endAt={endAt} now={now} warn={60} /> : undefined}
      score={<span data-plain="1">{answered}<small data-plain="1"> / {conf.count}</small></span>} scoreLabel={t('ANSWERED', 'CEVAPLI')}
      onExit={() => setOver(true)}
      countdown={Number.isFinite(endAt)}
      progress={Number.isFinite(endAt) ? (endAt - now) / (conf.minutes * 60_000) : answered / conf.count}
      qLabel={`${t('Question', 'Soru')} ${cur + 1} / ${conf.count}`}
      sub={!conf.typed ? undefined : <div className="stage-qnav" role="navigation" aria-label={t('Questions', 'Sorular')}>{qs.map((_, i) => <button key={i} data-plain="1" aria-current={i === cur ? 'true' : undefined} className={`${i === cur ? 'cur' : ''} ${ans[i].trim() ? 'ans' : ''}`} onClick={() => setCur(i)}>{i + 1}</button>)}</div>}
    >
      <div className="stage-q seq">{conf.typed ? `${q.terms.join(',  ')},  ?` : <span data-plain="1" className="sq-terms">{q.terms.map((x, i) => <span key={i}>{x}</span>)}<span className="sq-blank">__</span></span>}</div>
      {conf.typed ? <>
        <AnswerLine value={ans[cur]}><NumBox value={ans[cur]} onChange={setA} onEnter={() => setCur((c) => Math.min(qs.length - 1, c + 1))} big autoFocus padOnly={q.kind !== 'letter'} letters={q.kind === 'letter'} placeholder="?" /></AnswerLine>
        <div className="stage-navrow">
          <button className="stage-link" disabled={cur === 0} onClick={() => setCur(cur - 1)}>← {t('Previous', 'Önceki')}</button>
          {ans[cur] && <button className="stage-link" onClick={() => setA('')}>{t('Clear (skip)', 'Temizle (boş bırak)')}</button>}
          <button className="stage-link" disabled={cur === qs.length - 1} onClick={() => setCur(cur + 1)}>{t('Next', 'Sonraki')} →</button>
        </div>
        {q.kind !== 'letter' && <BigPad value={ans[cur]} onChange={setA} onEnter={() => setCur((c) => Math.min(qs.length - 1, c + 1))} allowFrac={q.kind === 'frac'} />}
      </> : <>
        <div className="stage-choices sq-five">{opts.map((o) => <button key={o} className={`stage-key ${ans[cur] === o ? 'sel' : ''}`} aria-pressed={ans[cur] === o} onClick={() => setA(ans[cur] === o ? '' : o)}>{o}</button>)}</div>
        <div className="sq-nav" role="navigation" aria-label={t('Questions', 'Sorular')}>
          <button className="stage-link" disabled={cur === 0} onClick={() => setCur(cur - 1)}>‹ {t('Previous', 'Önceki')}</button>
          <span className="sq-nums">{qs.map((_, i) => <button key={i} data-plain="1" aria-current={i === cur ? 'true' : undefined} className={`${i === cur ? 'cur' : ''} ${ans[i].trim() ? 'ans' : ''}`} onClick={() => setCur(i)}>{i + 1}</button>)}</span>
          <button className="stage-link" onClick={() => setCur((c) => (c + 1) % qs.length)}>{ans[cur] ? t('Next', 'Sonraki') : t('Skip', 'Atla')} ›</button>
        </div>
        <div className="sq-submit"><button className="sd-start" onClick={() => setOver(true)}>✓ {t('Submit Test', 'Testi Gönder')}</button></div>
      </>}
    </PlayStage>
  );
}
