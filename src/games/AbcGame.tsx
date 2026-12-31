/** @jsxImportSource ../mathjsx */
// Akuna Capital ABC Game: a 13 × 2 letter grid (A–M, N–Z). A plus bet X+ pays row(X) − winning row; a minus bet
// X− pays winning row − row(X). 18 questions, each on its own 25–60 s clock; later questions scramble or hide the
// letters (original positions still count). +1 right, 0 wrong or timed out.
import { usePractice } from '../lib/practice';
import { answerNow } from '../lib/gameplay';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { B, GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { useAttemptLog, useMode } from '../lib/mode';
import { CoachCard, ModeNote } from '../ui/train';
import { sfx } from '../lib/sound';
import { parseNum, pick, randInt, sample, shuffle } from '../lib/util';
import { Check, Seg, Countdown, NumBox, ResultScreen, useNow } from '../ui/kit';

const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const row = (c: string) => (LET.indexOf(c) % 13) + 1;
type View = 'plain' | 'scrambled' | 'hidden';
interface Q { text: B; ans: string; num?: number; choices?: string[]; secs: number; view: View; sol: B }
const bet = () => `${pick(LET)}${pick(['+', '−'])}`;
const ev = (b: string, w = 7) => (b.endsWith('+') ? row(b[0]) - w : w - row(b[0]));

function makeQs(): Q[] {
  const qs: Q[] = [];
  for (let i = 0; i < 18; i++) {
    const view: View = i < 6 ? 'plain' : i < 12 ? 'scrambled' : 'hidden';
    const secs = 25 + Math.round((i / 17) * 35);
    const kind = pick(['pay', 'ev', 'best', 'combo'] as const);
    if (kind === 'pay') {
      const b = bet(), w = randInt(1, 13); const a = ev(b, w);
      qs.push({ view, secs, text: [`The winning row is ${w}. What does the bet ${b} pay?`, `Kazanan satır ${w}. ${b} bahsi ne öder?`], ans: String(a), num: a, sol: [`row(${b[0]}) = ${row(b[0])}; ${b.endsWith('+') ? `${row(b[0])} − ${w}` : `${w} − ${row(b[0])}`} = ${a}.`, `satır(${b[0]}) = ${row(b[0])}; ${b.endsWith('+') ? `${row(b[0])} − ${w}` : `${w} − ${row(b[0])}`} = ${a}.`] });
    } else if (kind === 'ev') {
      const b = bet(); const a = ev(b);
      qs.push({ view, secs, text: [`The winning row is uniformly random (1–13). What is the expected payout of ${b}?`, `Kazanan satır rastgele (1–13). ${b} bahsinin beklenen ödemesi nedir?`], ans: String(a), num: a, sol: [`Mean winning row is 7: ${a}.`, `Ortalama kazanan satır 7: ${a}.`] });
    } else if (kind === 'best') {
      const bs = sample(LET, 4).map((c) => `${c}${pick(['+', '−'])}`);
      const best = bs.reduce((m, b) => (ev(b) > ev(m) ? b : m), bs[0]);
      if (bs.filter((b) => ev(b) === ev(best)).length > 1) { i--; continue; }
      qs.push({ view, secs, text: [`With a random winning row, which bet has the highest expected payout?`, `Kazanan satır rastgeleyken hangi bahsin beklenen ödemesi en yüksek?`], ans: best, choices: bs, sol: [bs.map((b) => `${b}: ${ev(b)}`).join(', '), bs.map((b) => `${b}: ${ev(b)}`).join(', ')] });
    } else {
      const b1 = bet(), b2 = bet(); const a = ev(b1) + ev(b2);
      qs.push({ view, secs, text: [`With a random winning row, what is the expected total payout of ${b1} and ${b2} together?`, `Kazanan satır rastgeleyken ${b1} ve ${b2} birlikte beklenen toplam ödeme nedir?`], ans: String(a), num: a, sol: [`${ev(b1)} + ${ev(b2)} = ${a}.`, `${ev(b1)} + ${ev(b2)} = ${a}.`] });
    }
  }
  return qs;
}

export default function AbcGame({ onFinish }: GameProps) {
  const t = useT();
  const mode = useMode();
  const [p, setP] = useState(() => loadPrefs('co-akuna-abc', { timeMul: 1, coachEach: false }));
  const [run, setRun] = useState(0);
  const conf = mode === 'reference' ? { timeMul: 1, coach: false } : mode === 'coach' ? { timeMul: 2, coach: true } : { timeMul: p.timeMul, coach: p.coachEach };
  if (!run) {
    return (
      <div className="col" style={{ maxWidth: 760 }}>
        <ModeNote />
        <div className="panel col o-setup" data-h={t('Online Assessment', 'Çevrimiçi Değerlendirme')}>
          <p>{t('18 questions, each on its own clock (25–60 s), no going back. Memorise the grid: questions 7–12 scramble the letters and 13–18 hide them, but the ORIGINAL positions always count. +1 right, 0 wrong or timed out.', '18 soru, her biri kendi saatinde (25–60 sn), geri dönüş yok. Izgarayı ezberleyin: 7–12. sorular harfleri karıştırır, 13–18 gizler, ama her zaman ORİJİNAL konumlar geçerlidir. Doğru +1, yanlış veya süre bitimi 0.')}</p>
          {mode === 'coach' && <p className="muted">{t('Coach: double time on every question, the working after each answer; the clock stops while you read.', 'Koç: her soruda iki kat süre, her cevaptan sonra çözüm; okurken saat durur.')}</p>}
          {mode === 'custom' && <div className="row">
            <span className="muted">{t('Time per question', 'Soru başına süre')}</span><Seg value={p.timeMul} options={[0.5, 0.75, 1, 1.5, 2, 3].map((v) => ({ v, label: `×${v}` }))} onChange={(v) => setP({ ...p, timeMul: v })} />
            <Check checked={p.coachEach} onChange={(b) => setP({ ...p, coachEach: b })}>{t('Working after each answer', 'Her cevaptan sonra çözüm')}</Check>
          </div>}
          <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs('co-akuna-abc', p); setRun(1); }}>▶ {t('Start Test', 'Testi başlat')}</button></div>
        </div>
      </div>
    );
  }
  return <Game key={run} conf={conf} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}

function Game({ conf, onDone, onAgain }: { conf: { timeMul: number; coach: boolean }; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const practice = usePractice();
  const t = useT();
  const log$ = useAttemptLog();
  const qs = useMemo(makeQs, []);
  const scr = useMemo(() => shuffle(LET.slice()), []);
  const [i, setI] = useState(0);
  const [val, setVal] = useState('');
  const [res, setRes] = useState<{ given: string; ok: boolean }[]>([]);
  const [card, setCard] = useState<{ given: string; ok: boolean } | null>(null);
  const [endAt, setEndAt] = useState(() => Date.now() + qs[0].secs * 1000 * conf.timeMul);
  const [shownAt, setShownAt] = useState(Date.now());
  const done = i >= qs.length;
  const now = useNow(250, !done && !card);
  const reported = useRef(false);
  const advance = () => { setCard(null); setVal(''); setI((x) => x + 1); setShownAt(Date.now()); if (i + 1 < qs.length) setEndAt(Date.now() + qs[i + 1].secs * 1000 * conf.timeMul); };
  const submit = (given: string) => {
    if (done || card) return;
    const q = qs[i];
    const ok = q.num !== undefined ? parseNum(given.replace('−', '-')) === q.num : given === q.ans;
    ok ? sfx.good() : sfx.bad();
    log$({ k: `abc:${q.view}`, d: q.view, q: q.text[0], a: q.ans, u: given, ok, ms: answerNow() - shownAt, c: conf.timeMul === 1 ? '18 questions' : `time×${conf.timeMul}` });
    setRes((r) => [...r, { given, ok }]);
    if (conf.coach) { setCard({ given, ok }); return; }
    advance();
  };
  useEffect(() => { if (!practice && !done && !card && now >= endAt) submit(''); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const score = res.filter((r) => r.ok).length;
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score, label: conf.timeMul === 1 ? '18 questions' : `18 questions · time×${conf.timeMul}`, detail: `${score}/18` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) {
    return (
      <ResultScreen score={`${score} / 18`} onAgain={onAgain}>
        <div className="panel scroll-x"><table className="t"><tbody>{qs.map((q, k) => <tr key={k}><td className={res[k].ok ? 'up' : 'down'}>{res[k].ok ? '✓' : '✗'}</td><td>{t(q.text[0], q.text[1])}</td><td className="mono">{res[k].given || '—'}</td><td className="mono gold">{q.ans}</td><td className="muted">{t(q.sol[0], q.sol[1])}</td></tr>)}</tbody></table></div>
      </ResultScreen>
    );
  }
  const q = qs[i];
  const cell = (r: number, col: number) => { const idx = col * 13 + r; return q.view === 'hidden' ? '·' : q.view === 'scrambled' ? scr[idx] : LET[idx]; };
  return (
    <div className="grid2" style={{ alignItems: 'start' }}>
      <div className="panel">
        <div className="panel-h"><span>{q.view === 'plain' ? t('Grid', 'Izgara') : q.view === 'scrambled' ? t('Grid (scrambled — original positions count)', 'Izgara (karışık — orijinal konumlar geçerli)') : t('Grid (letters hidden)', 'Izgara (harfler gizli)')}</span></div>
        <table className="t mono" style={{ maxWidth: 260 }}><thead><tr><th>{t('Row', 'Satır')}</th><th>1</th><th>2</th></tr></thead>
          <tbody>{Array.from({ length: 13 }, (_, r) => <tr key={r}><td className="faint">{r + 1}</td><td>{cell(r, 0)}</td><td>{cell(r, 1)}</td></tr>)}</tbody></table>
      </div>
      <div className="col">
        <div className="row" style={{ justifyContent: 'space-between' }}><span className="mono">{i + 1} / 18</span><Countdown endAt={endAt} now={now} warn={8} /><span className="mono">{t('Score', 'Skor')} {score}</span></div>
        <div className="panel col">
          <div style={{ fontSize: 16.5 }}>{t(q.text[0], q.text[1])}</div>
          <div className="faint" style={{ fontSize: 12.5 }}>{t('X+ pays row(X) − winning row; X− pays winning row − row(X).', 'X+ satır(X) − kazanan satır öder; X− kazanan satır − satır(X) öder.')}</div>
          {card ? <CoachCard ok={card.ok} given={card.given} answer={q.ans} fast={q.sol} onNext={advance} /> : q.choices ? <div className="choices">{q.choices.map((c) => <button key={c} className="btn" onClick={() => submit(c)}>{c}</button>)}</div>
            : <div className="row"><div className="grow"><NumBox value={val} onChange={setVal} onEnter={() => submit(val)} autoFocus big /></div><button className="btn primary lg" onClick={() => submit(val)}>{t('Submit', 'Gönder')}</button></div>}
        </div>
      </div>
    </div>
  );
}
