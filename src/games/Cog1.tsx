/** @jsxImportSource ../mathjsx */
// Cognitive tests, part 1: All Options Reaction Test, Arctic Shores Arrow / Balloon / Security Door,
// NeurOlympics Connect and Attention. Keyboard and touch both work.
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAttemptLog } from '../lib/mode';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { fmt, mean, pick, randInt, round, shuffle } from '../lib/util';
import { Countdown, ResultScreen, Seg, Tiles, useNow } from '../ui/kit';

const median = (a: number[]) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
function useKeys(h: (k: string) => void, deps: unknown[]) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.repeat) return; h(e.key); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
function Intro({ text, onStart, children }: { text: [string, string]; onStart: () => void; children?: React.ReactNode }) {
  const t = useT();
  return <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}><p>{t(text[0], text[1])}</p>{children}<div><button className="btn primary lg" data-go="1" onClick={onStart}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div></div>;
}

// ================= All Options Reaction Test =================
interface Fig { shape: number; inner: number; rot: number; col: number }
const COLS = ['#2e9bda', '#e5484d', '#2dbe6c', '#f2c230'];
function FigSvg({ f, size = 64 }: { f: Fig; size?: number }) {
  const outer = [<rect key="o" x="8" y="8" width="48" height="48" rx="3" />, <circle key="o" cx="32" cy="32" r="25" />, <polygon key="o" points="32,6 58,56 6,56" />, <polygon key="o" points="32,4 60,32 32,60 4,32" />][f.shape];
  const inner = [<circle key="i" cx="32" cy="22" r="6" />, <rect key="i" x="26" y="16" width="12" height="12" />, <polygon key="i" points="32,14 40,28 24,28" />, <rect key="i" x="22" y="20" width="20" height="5" />][f.inner];
  return <svg width={size} height={size} viewBox="0 0 64 64"><g transform={`rotate(${f.rot * 90} 32 32)`}><g fill="none" stroke={COLS[f.col]} strokeWidth="3">{outer}</g><g fill={COLS[f.col]}>{inner}</g></g></svg>;
}
const randFig = (): Fig => ({ shape: randInt(0, 3), inner: randInt(0, 3), rot: randInt(0, 3), col: randInt(0, 3) });
const same = (a: Fig, b: Fig) => a.shape === b.shape && a.inner === b.inner && a.rot === b.rot && a.col === b.col;
function reactionTrial() {
  const refs: Fig[] = []; while (refs.length < 4) { const f = randFig(); if (!refs.some((r) => same(r, f))) refs.push(f); }
  const match = Math.random() < 0.5;
  let target: Fig;
  if (match) target = { ...pick(refs) };
  else { do { const base = pick(refs); const k = randInt(0, 3); target = { ...base, ...(k === 0 ? { rot: (base.rot + randInt(1, 3)) % 4 } : k === 1 ? { inner: (base.inner + randInt(1, 3)) % 4 } : k === 2 ? { col: (base.col + randInt(1, 3)) % 4 } : { shape: (base.shape + randInt(1, 3)) % 4 }) }; } while (refs.some((r) => same(r, target))); }
  return { refs, target, match };
}
export function ReactionTest({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [mins, setMins] = useState(() => loadPrefs(gameId, { mins: 2 }).mins);
  const [run, setRun] = useState(0);
  if (!run) return <Intro text={['Four reference figures on top, one target below. Press M (Match) if the target is identical to one of the four — same shape, inner mark, colour and rotation — or Z (No match). 2.5 s per figure; consecutive timeouts cost more and more (−1, −3, −6, −10 …).', 'Üstte dört referans şekil, altta bir hedef. Hedef dördünden biriyle aynıysa — şekil, iç işaret, renk ve dönüş — M (Eşleşme), değilse Z (Eşleşme yok). Şekil başına 2,5 sn; art arda süre aşımı giderek daha çok kaybettirir (−1, −3, −6, −10 …).']} onStart={() => { savePrefs(gameId, { mins }); setRun(1); }}><Seg value={mins} options={[2, 5, 10].map((m) => ({ v: m, label: `${m} ${t('min', 'dk')} · ${t('target', 'hedef')} ${m * 60}` }))} onChange={setMins} /></Intro>;
  return <ReactionRun key={run} mins={mins} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
function ReactionRun({ mins, onDone, onAgain }: { mins: number; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const practice = usePractice();
  const t = useT();
  const log$ = useAttemptLog();
  const [endAt] = useState(() => Date.now() + mins * 60_000);
  const [tr, setTr] = useState(reactionTrial);
  const [shown, setShown] = useState(Date.now());
  const [st, setSt] = useState({ score: 0, ok: 0, bad: 0, miss: 0, streak: 0, rts: [] as number[] });
  const now = useNow(100, true);
  const [stop, setStop] = useState(false);
  const over = stop || (!practice && now >= endAt);
  const reported = useRef(false);
  const next = () => { setTr(reactionTrial()); setShown(Date.now()); };
  const answer = (m: boolean) => {
    if (over) return;
    const ok = m === tr.match;
    log$({ k: `reaction:${tr.match ? 'match' : 'no-match'}`, q: 'figure match', a: tr.match ? 'yes' : 'no', u: m ? 'yes' : 'no', ok, ms: Date.now() - shown, c: `${mins} min` });
    setSt((s) => ({ ...s, score: s.score + (ok ? 1 : 0), ok: s.ok + (ok ? 1 : 0), bad: s.bad + (ok ? 0 : 1), streak: 0, rts: [...s.rts, Date.now() - shown] }));
    ok ? sfx.tick() : sfx.bad(); next();
  };
  useEffect(() => { if (!practice && !over && now - shown > 2500) { setSt((s) => { const k = s.streak + 1; return { ...s, score: s.score - (k * (k + 1)) / 2, miss: s.miss + 1, streak: k }; }); next(); } }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  useKeys((k) => { if (k === 'm' || k === 'M') answer(true); if (k === 'z' || k === 'Z') answer(false); }, [tr, over]);
  useEffect(() => { if (over && !reported.current) { reported.current = true; onDone({ score: st.score, label: `${mins} min`, detail: `${st.ok} ✓ / ${st.bad} ✗ / ${st.miss} timeouts · target ${mins * 60}` }); } }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  if (over) return <ResultScreen score={st.score} scoreLabel={`${t('Target', 'Hedef')} ${mins * 60}`} onAgain={onAgain} tiles={[{ k: t('Correct', 'Doğru'), v: st.ok, cls: 'up' }, { k: t('Wrong', 'Yanlış'), v: st.bad, cls: 'down' }, { k: t('Timeouts', 'Süre aşımı'), v: st.miss }, { k: t('Median ms', 'Medyan ms'), v: fmt(median(st.rts)) }]} />;
  return (
    <div className="col" style={{ maxWidth: 560, margin: '0 auto' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><Countdown endAt={endAt} now={now} />{practice && <button className="btn sm" data-noenter="1" onClick={() => setStop(true)}>{t('Finish', 'Bitir')}</button>}<span className="mono">{t('Score', 'Skor')} {st.score} / {mins * 60}</span></div>
      <div className="panel col" style={{ alignItems: 'center' }}>
        <div className="row" style={{ justifyContent: 'center' }}>{tr.refs.map((f, i) => <div key={i} style={{ background: 'var(--panel2)', borderRadius: 6, padding: 6 }}><FigSvg f={f} /></div>)}</div>
        <div style={{ background: 'var(--panel3)', borderRadius: 8, padding: 10, marginTop: 10 }}><FigSvg f={tr.target} size={84} /></div>
        <div style={{ width: '100%' }} className="bar"><i style={{ width: `${Math.max(0, 1 - (now - shown) / 2500) * 100}%` }} /></div>
        <div className="row" style={{ width: '100%' }}><button className="btn lg grow" onClick={() => answer(false)}>Z · {t('No match', 'Eşleşme yok')}</button><button className="btn primary lg grow" onClick={() => answer(true)}>M · {t('Match', 'Eşleşme')}</button></div>
      </div>
    </div>
  );
}

// ================= Arctic Shores Arrow (flanker / no-go) =================
type ArrowTrial = { kind: 'cong' | 'incong' | 'nogo'; dir: 'L' | 'R' };
export function ArrowGame({ gameId, onFinish }: GameProps) {
  const [mode, setMode] = useState(() => loadPrefs(gameId, { mode: 'full' }).mode);
  const [run, setRun] = useState(0);
  const t = useT();
  if (!run) return <Intro text={['A 3 × 5 grid of arrows: only the centre arrow of the middle row counts. Press ← (or Q) / → (or P) to match it. A grid of crosses means do not press. 1.5 s per round.', '3 × 5 ok ızgarası: sadece orta satırın ortasındaki ok sayılır. Ona göre ← (veya Q) / → (veya P). Çarpılardan oluşan ızgara basma demektir. Tur başına 1,5 sn.']} onStart={() => { savePrefs(gameId, { mode }); setRun(1); }}><Seg value={mode} options={[{ v: 'full', label: t('Full run · 80', 'Tam · 80') }, { v: 'warm', label: t('Warm-up · 20', 'Isınma · 20') }, { v: 'conflict', label: t('Conflict only · 40', 'Sadece çatışma · 40') }]} onChange={setMode} /></Intro>;
  return <ArrowRun key={run} mode={mode} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
function ArrowRun({ mode, onDone, onAgain }: { mode: string; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const t = useT();
  const log$ = useAttemptLog();
  const n = mode === 'full' ? 80 : mode === 'warm' ? 20 : 40;
  const trials = useMemo<ArrowTrial[]>(() => Array.from({ length: n }, () => ({ kind: mode === 'conflict' ? 'incong' : pick(['cong', 'cong', 'incong', 'incong', 'nogo'] as const), dir: pick(['L', 'R'] as const) })), [n, mode]);
  const [i, setI] = useState(0);
  const [start, setStart] = useState(Date.now());
  const [res, setRes] = useState<{ ok: boolean; rt: number | null }[]>([]);
  const answered = useRef(false);
  const now = useNow(50, i < n);
  const done = i >= n;
  const reported = useRef(false);
  const finish = (k: 'L' | 'R' | null) => {
    const tr = trials[i]; const rt = k ? Date.now() - start : null;
    const ok = tr.kind === 'nogo' ? k === null : k === tr.dir;
    if (rt !== null || tr.kind !== 'nogo') log$({ k: `arrow:${tr.kind}`, q: `${tr.kind} ${tr.dir}`, a: tr.kind === 'nogo' ? '—' : tr.dir, u: k ?? '', ok, ms: rt ?? 1500, c: mode });
    setRes((r) => [...r, { ok, rt }]); answered.current = false; setI(i + 1); setStart(Date.now());
  };
  useEffect(() => { if (!done && now - start >= 1500) finish(null); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  useKeys((k) => { if (done || answered.current) return; const d = k === 'ArrowLeft' || k === 'q' || k === 'Q' ? 'L' : k === 'ArrowRight' || k === 'p' || k === 'P' ? 'R' : null; if (d) { answered.current = true; finish(d); } }, [i, done]);
  const acc = res.length ? res.filter((r) => r.ok).length / res.length : 0;
  const rts = res.filter((r) => r.ok && r.rt !== null).map((r) => r.rt!);
  const avg = mean(rts);
  const score = Math.max(0, Math.round((1500 - (avg || 1500) / Math.max(acc, 0.01)) * acc));
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score, label: mode, detail: `accuracy ${round(acc * 100)}% · ${fmt(avg)} ms` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <ResultScreen score={score} scoreLabel={t('(1500 − avg ms ÷ accuracy) × accuracy', '(1500 − ort. ms ÷ doğruluk) × doğruluk')} onAgain={onAgain} tiles={[{ k: t('Accuracy', 'Doğruluk'), v: `${round(acc * 100)}%` }, { k: t('Avg ms', 'Ort. ms'), v: fmt(avg) }]} />;
  const tr = trials[i];
  const ch = (r: number, c: number) => (tr.kind === 'nogo' ? '✕' : r === 1 && c === 2 ? (tr.dir === 'L' ? '←' : '→') : tr.kind === 'cong' ? (tr.dir === 'L' ? '←' : '→') : (tr.dir === 'L' ? '→' : '←'));
  return (
    <div className="col" style={{ maxWidth: 520, margin: '0 auto', alignItems: 'center' }}>
      <div className="mono">{i + 1} / {n}</div>
      <div className="panel" style={{ fontSize: 34, lineHeight: 1.2, fontFamily: 'var(--font-num)', textAlign: 'center', minWidth: 300 }}>{[0, 1, 2].map((r) => <div key={r}>{[0, 1, 2, 3, 4].map((c) => <span key={c} style={{ display: 'inline-block', width: 46 }}>{ch(r, c)}</span>)}</div>)}</div>
      <div className="row" style={{ width: '100%' }}><button className="btn lg grow" onClick={() => { if (!answered.current) { answered.current = true; finish('L'); } }}>← Q</button><button className="btn lg grow" onClick={() => { if (!answered.current) { answered.current = true; finish('R'); } }}>P →</button></div>
    </div>
  );
}

// ================= Arctic Shores Balloon (BART) =================
const BAL = [{ c: '#2dbe6c', lo: 5, hi: 7, en: 'green', tr: 'yeşil' }, { c: '#f2c230', lo: 9, hi: 12, en: 'yellow', tr: 'sarı' }, { c: '#e5484d', lo: 14, hi: 17, en: 'red', tr: 'kırmızı' }];
export function BalloonGame({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [short, setShort] = useState(() => loadPrefs(gameId, { short: false }).short);
  const [run, setRun] = useState(0);
  if (!run) return <Intro text={['Each pump adds $5 to the balloon; Enter (Collect) banks it; a burst loses that balloon\'s money. The first five balloons are green; after that each group of five has one colour, and bursts within a group stay within one pump of each other.', 'Her pompa balona $5 ekler; Enter (Topla) parayı kasaya koyar; patlarsa o balonun parası gider. İlk beş balon yeşil; sonra her beşli grup tek renktir ve grup içindeki patlama noktaları birbirinden en fazla bir pompa farklıdır.']} onStart={() => { savePrefs(gameId, { short }); setRun(1); }}><Seg value={short} options={[{ v: false, label: t('Full · 45 balloons', 'Tam · 45 balon') }, { v: true, label: t('Short · 15', 'Kısa · 15') }]} onChange={setShort} /></Intro>;
  return <BalloonRun key={run} n={short ? 15 : 45} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
function BalloonRun({ n, onDone, onAgain }: { n: number; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const t = useT();
  const plan = useMemo(() => { const groups = n / 5; const cols = [0, ...shuffle(Array.from({ length: groups - 1 }, (_, i) => (i % 3) as 0 | 1 | 2))]; return cols.flatMap((c) => { const b = BAL[c]; const base = randInt(b.lo, b.hi - 1); return Array.from({ length: 5 }, () => ({ col: c, burst: Math.min(b.hi, Math.max(b.lo, base + randInt(0, 1))) })); }); }, [n]);
  const [i, setI] = useState(0); const [pumps, setPumps] = useState(0); const [bank, setBank] = useState(0);
  const [log, setLog] = useState<{ pumps: number; burst: number; banked: boolean }[]>([]);
  const [pop, setPop] = useState(false);
  const done = i >= n; const reported = useRef(false);
  const pump = () => { if (done || pop) return; const p = pumps + 1; if (p >= plan[i].burst) { setPop(true); sfx.bad(); setTimeout(() => { setLog((l) => [...l, { pumps: p, burst: plan[i].burst, banked: false }]); setPumps(0); setPop(false); setI(i + 1); }, 450); } else { setPumps(p); sfx.tick(); } };
  const collect = () => { if (done || pop || pumps === 0) return; setBank((b) => b + pumps * 5); sfx.good(); setLog((l) => [...l, { pumps, burst: plan[i].burst, banked: true }]); setPumps(0); setI(i + 1); };
  useKeys((k) => { if (k === ' ') pump(); if (k === 'Enter') collect(); }, [i, pumps, pop, done]);
  const max = plan.reduce((s, b) => s + (b.burst - 1) * 5, 0);
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: bank, label: `${n} balloons`, detail: `${round((bank / max) * 100)}% of max $${max}` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <ResultScreen score={`$${bank}`} scoreLabel={`${t('Maximum possible', 'Mümkün maksimum')} $${max}`} onAgain={onAgain}><div className="panel scroll-x"><table className="t"><thead><tr><th>#</th><th>{t('Colour', 'Renk')}</th><th className="r">{t('Pumps', 'Pompa')}</th><th className="r">{t('Burst at', 'Patlama')}</th><th>{t('Result', 'Sonuç')}</th></tr></thead><tbody>{log.map((l, k) => <tr key={k}><td>{k + 1}</td><td style={{ color: BAL[plan[k].col].c }}>{t(BAL[plan[k].col].en, BAL[plan[k].col].tr)}</td><td className="r mono">{l.pumps}</td><td className="r mono">{l.burst}</td><td className={l.banked ? 'up' : 'down'}>{l.banked ? `+$${l.pumps * 5}` : t('burst', 'patladı')}</td></tr>)}</tbody></table></div></ResultScreen>;
  const b = BAL[plan[i].col]; const r = 30 + pumps * 5;
  return (
    <div className="col" style={{ maxWidth: 520, margin: '0 auto', alignItems: 'center' }}>
      <Tiles items={[{ k: t('Balloon', 'Balon'), v: `${i + 1} / ${n}` }, { k: t('Banked', 'Kasada'), v: `$${bank}` }, { k: t('This balloon', 'Bu balon'), v: `$${pumps * 5}` }]} />
      <svg width="260" height="260" viewBox="0 0 260 260">{pop ? <text x="130" y="140" textAnchor="middle" fontSize="40" fill="var(--down)">POP!</text> : <><ellipse cx="130" cy={140 - r * 0.3} rx={r} ry={r * 1.15} fill={b.c} opacity="0.9" /><line x1="130" y1={140 - r * 0.3 + r * 1.15} x2="130" y2="250" stroke="var(--muted)" /></>}</svg>
      <div className="row" style={{ width: '100%' }}><button className="btn lg grow" onClick={pump}>{t('Pump (Space)', 'Pompala (Boşluk)')}</button><button className="btn primary lg grow" onClick={collect} disabled={pumps === 0}>{t('Collect (Enter)', 'Topla (Enter)')}</button></div>
    </div>
  );
}

// ================= Arctic Shores Security Door =================
const LOCKS = [{ w: 108, speed: 140, pattern: 'steady' }, { w: 72, speed: 170, pattern: 'pulse' }, { w: 36, speed: 150, pattern: 'reverse' }, { w: 36, speed: 190, pattern: 'jitter' }];
export function SecurityDoor({ onFinish }: GameProps) {
  const [run, setRun] = useState(0);
  if (!run) return <Intro text={['A ten-number dial with one number highlighted. Press Space (or the button) when the blue segment covers it. Five hits open a lock; a miss resets that lock. Locks A–D get narrower segments and less predictable movement. Lower total time is better.', 'Bir sayı vurgulanmış on sayılık kadran. Mavi parça onu örttüğünde Boşluk\'a (veya düğmeye) basın. Beş isabet bir kilidi açar; ıska o kilidi sıfırlar. A–D kilitlerinde parça daralır ve hareket öngörülemez olur. Toplam süre ne kadar azsa o kadar iyi.']} onStart={() => setRun(1)} />;
  return <DoorRun key={run} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
function DoorRun({ onDone, onAgain }: { onDone: GameProps['onFinish']; onAgain: () => void }) {
  const t = useT();
  const [start] = useState(Date.now());
  const [lock, setLock] = useState(0); const [digits, setDigits] = useState(0); const [target, setTarget] = useState(randInt(0, 9));
  const [presses, setPresses] = useState({ hit: 0, miss: 0 });
  const ang = useRef(0); const dir = useRef(1); const last = useRef(performance.now()); const [, force] = useState(0);
  const done = lock >= 4; const reported = useRef(false);
  useEffect(() => {
    if (done) return; let raf = 0;
    const loop = (ts: number) => {
      const dt = (ts - last.current) / 1000; last.current = ts; const L = LOCKS[lock];
      let sp = L.speed; if (L.pattern === 'pulse') sp *= 0.6 + 0.8 * Math.abs(Math.sin(ts / 700)); if (L.pattern === 'jitter') sp *= 0.5 + Math.random();
      if (L.pattern === 'reverse' && Math.random() < dt * 0.6) dir.current *= -1;
      ang.current = (ang.current + dir.current * sp * dt + 360) % 360; force((x) => x + 1); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [lock, done]);
  const press = () => {
    if (done) return; const w = LOCKS[lock].w; const tc = target * 36 + 18; const d = Math.abs(((ang.current - tc + 540) % 360) - 180);
    if (d <= w / 2 - 6) { sfx.good(); setPresses((p) => ({ ...p, hit: p.hit + 1 })); if (digits + 1 >= 5) { setLock(lock + 1); setDigits(0); } else setDigits(digits + 1); setTarget(randInt(0, 9)); }
    else { sfx.bad(); setPresses((p) => ({ ...p, miss: p.miss + 1 })); setDigits(0); }
  };
  useKeys((k) => { if (k === ' ') press(); }, [lock, digits, target, done]);
  const secs = round((Date.now() - start) / 1000, 1);
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: secs, label: 'full door', detail: `${presses.hit} hits / ${presses.miss} misses` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <ResultScreen score={`${secs} s`} scoreLabel={t('Time to open the door (lower is better)', 'Kapıyı açma süresi (düşük daha iyi)')} onAgain={onAgain} tiles={[{ k: t('Hits', 'İsabet'), v: presses.hit }, { k: t('Misses', 'Iska'), v: presses.miss }, { k: t('Accuracy', 'Doğruluk'), v: `${round((presses.hit / Math.max(1, presses.hit + presses.miss)) * 100)}%` }]} />;
  const w = LOCKS[lock].w; const a0 = ang.current - w / 2, a1 = ang.current + w / 2;
  const P = (a: number, r: number) => [130 + r * Math.sin((a * Math.PI) / 180), 130 - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = P(a0, 110), [x1, y1] = P(a1, 110);
  return (
    <div className="col" style={{ maxWidth: 520, margin: '0 auto', alignItems: 'center' }}>
      <Tiles items={[{ k: t('Lock', 'Kilit'), v: 'ABCD'[lock] }, { k: t('Digits', 'Hane'), v: `${digits} / 5` }, { k: t('Time', 'Süre'), v: `${secs}s` }]} />
      <svg width="260" height="260" viewBox="0 0 260 260">
        <circle cx="130" cy="130" r="118" fill="var(--panel2)" stroke="var(--line2)" />
        <path d={`M130,130 L${x0},${y0} A110,110 0 ${w > 180 ? 1 : 0} 1 ${x1},${y1} Z`} fill="#2f6fc4" opacity="0.55" />
        {Array.from({ length: 10 }, (_, k) => { const [x, y] = P(k * 36 + 18, 92); return <text key={k} x={x} y={y + 7} textAnchor="middle" fontSize="20" style={{ fontFamily: 'var(--font-num)' }} fill={k === target ? 'var(--gold)' : 'var(--text)'} fontWeight={k === target ? 700 : 400}>{k}</text>; })}
        <circle cx="130" cy="130" r="22" fill="var(--panel3)" />
      </svg>
      <button className="btn primary lg block" onClick={press}>{t('Stop (Space)', 'Durdur (Boşluk)')}</button>
    </div>
  );
}

// ================= NeurOlympics Connect & Attention =================
export function ConnectTest({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [n, setN] = useState(() => loadPrefs(gameId, { n: 64 }).n);
  const [run, setRun] = useState(0);
  if (!run) return <Intro text={['Two balls appear, one blue and one red; 0.2 s later a central ball appears. Press 1 if the LEFT ball has its colour, 0 if the RIGHT one does. Points per ball: (1000 − reaction ms) / 3. Keys before the central ball do not count.', 'Biri mavi biri kırmızı iki top çıkar; 0,2 sn sonra ortada bir top belirir. Rengi SOLDAKİ ile aynıysa 1, SAĞDAKİ ile aynıysa 0\'a basın. Top başına puan: (1000 − tepki ms) / 3. Orta top gelmeden basılan tuş sayılmaz.']} onStart={() => { savePrefs(gameId, { n }); setRun(1); }}><Seg value={n} options={[64, 128, 192].map((v) => ({ v, label: String(v) }))} onChange={setN} /></Intro>;
  return <RtRun key={run} kind="connect" n={n} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
export function AttentionTest({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [n, setN] = useState(() => loadPrefs(gameId, { n: 64 }).n);
  const [run, setRun] = useState(0);
  if (!run) return <Intro text={['A red cue flashes, then a row of five arrows appears 0.4 s later. Press 1 if the MIDDLE arrow points left, 0 if right. Points: (1000 − ms) / 3; no key within 1 s costs 999; a key before the row loses it.', 'Kırmızı işaret yanar, 0,4 sn sonra beş okluk sıra çıkar. ORTADAKİ ok sola bakıyorsa 1, sağa bakıyorsa 0. Puan: (1000 − ms) / 3; 1 sn içinde tuş yoksa −999; sıradan önce basılan tuş o sırayı yakar.']} onStart={() => { savePrefs(gameId, { n }); setRun(1); }}><Seg value={n} options={[32, 64, 96].map((v) => ({ v, label: String(v) }))} onChange={setN} /></Intro>;
  return <RtRun key={run} kind="attention" n={n} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
export function RtRun({ kind, n, onDone, onAgain, embedded }: { kind: 'connect' | 'attention'; n: number; onDone: GameProps['onFinish']; onAgain?: () => void; embedded?: boolean }) {
  const t = useT();
  const log$ = useAttemptLog();
  const pre = kind === 'connect' ? 200 : 400; const limit = kind === 'connect' ? 1500 : 1000;
  const [i, setI] = useState(0);
  const mk = () => kind === 'connect' ? { leftBlue: Math.random() < 0.5, centreBlue: Math.random() < 0.5 } : { left: Math.random() < 0.5, cong: Math.random() < 0.5, above: Math.random() < 0.5 };
  const [tr, setTr] = useState(mk);
  const [t0, setT0] = useState(Date.now());
  const [res, setRes] = useState<{ pts: number; rt: number | null; ok: boolean; early?: boolean }[]>([]);
  const now = useNow(30, i < n); const lock = useRef(false);
  const done = i >= n; const reported = useRef(false);
  const shownAt = t0 + pre;
  const correctKey = kind === 'connect' ? ((tr as { leftBlue: boolean; centreBlue: boolean }).leftBlue === (tr as { centreBlue: boolean }).centreBlue ? '1' : '0') : ((tr as { left: boolean }).left ? '1' : '0');
  const record = (r: { pts: number; rt: number | null; ok: boolean; early?: boolean }) => { setRes((x) => [...x, r]); lock.current = false; setTimeout(() => { setI((k) => k + 1); setTr(mk()); setT0(Date.now()); }, 350); };
  const key = (k: string) => {
    if (done || lock.current || (k !== '1' && k !== '0')) return; lock.current = true;
    const nowMs = Date.now();
    if (nowMs < shownAt) { record({ pts: 0, rt: null, ok: false, early: true }); sfx.bad(); return; }
    const rt = nowMs - shownAt; const ok = k === correctKey;
    ok ? sfx.tick() : sfx.bad();
    log$({ k: `${kind}${kind === 'attention' ? `:${(tr as { cong: boolean }).cong ? 'congruent' : 'incongruent'}` : ''}`, q: kind, a: correctKey, u: k, ok, ms: rt, c: `${n}` });
    record({ pts: ok ? Math.max(0, Math.round((1000 - rt) / 3)) : 0, rt, ok });
  };
  useEffect(() => { if (!done && !lock.current && now - shownAt > limit) { lock.current = true; record({ pts: kind === 'attention' ? -999 : 0, rt: null, ok: false }); } }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  useKeys(key, [i, tr, t0, done]);
  const total = res.reduce((s, r) => s + r.pts, 0);
  const rts = res.filter((r) => r.ok && r.rt !== null).map((r) => r.rt!);
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: total, label: `${n}`, detail: `${res.filter((r) => r.ok).length}/${n} · median ${fmt(median(rts))} ms` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return embedded ? <div className="banner good">{t('Done', 'Bitti')}: {total}</div> : <ResultScreen score={fmt(total)} onAgain={onAgain!} tiles={[{ k: t('Correct', 'Doğru'), v: `${res.filter((r) => r.ok).length} / ${n}` }, { k: t('Median ms', 'Medyan ms'), v: fmt(median(rts)) }, { k: t('Early presses', 'Erken basış'), v: res.filter((r) => r.early).length }]} />;
  const visible = now >= shownAt;
  const blue = '#2f6fc4', red = '#e5484d';
  return (
    <div className="col" style={{ maxWidth: 520, margin: '0 auto', alignItems: 'center' }}>
      <div className="mono">{i + 1} / {n} · {fmt(total)}</div>
      <svg width="300" height="220" viewBox="0 0 300 220" style={{ background: 'var(--panel2)', borderRadius: 10 }}>
        {kind === 'connect' ? (() => { const c = tr as { leftBlue: boolean; centreBlue: boolean }; return <>
          <circle cx="70" cy="160" r="24" fill={c.leftBlue ? blue : red} /><circle cx="230" cy="160" r="24" fill={c.leftBlue ? red : blue} />
          {visible && <circle cx="150" cy="70" r="24" fill={c.centreBlue ? blue : red} />}</>; })() : (() => { const a = tr as { left: boolean; cong: boolean; above: boolean }; const y = a.above ? 60 : 165; const mid = a.left ? '←' : '→'; const fl = a.cong ? mid : (a.left ? '→' : '←'); return <>
          <circle cx="150" cy="112" r="12" fill={!visible && now - t0 < 200 ? red : 'var(--muted)'} />
          {visible && <text x="150" y={y} textAnchor="middle" fontSize="38" style={{ fontFamily: 'var(--font-num)' }} fill="var(--text)">{`${fl}${fl}${mid}${fl}${fl}`}</text>}</>; })()}
      </svg>
      <div className="row" style={{ width: '100%' }}><button className="btn lg grow" onClick={() => key('1')}>1 · {kind === 'connect' ? t('left', 'sol') : '←'}</button><button className="btn lg grow" onClick={() => key('0')}>0 · {kind === 'connect' ? t('right', 'sağ') : '→'}</button></div>
    </div>
  );
}
