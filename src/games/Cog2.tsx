/** @jsxImportSource ../mathjsx */
// Cognitive tests, part 2: NeurOlympics Memory Grid, Cannon Interception and the Full Run.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { fmt, pick, randInt, sample } from '../lib/util';
import { ResultScreen, Seg, Tiles } from '../ui/kit';
import { RtRun } from './Cog1';

type Done = (r: { score: number; label: string; detail?: string }) => void;

// ================= Memory Grid =================
const DIFF = { easy: { start: 4, flash: 900, blank: 600 }, medium: { start: 5, flash: 700, blank: 900 }, hard: { start: 6, flash: 550, blank: 1200 } };
export function MemoryGrid({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState(() => loadPrefs(gameId, { diff: 'medium' as keyof typeof DIFF, rounds: 12 }));
  const [run, setRun] = useState(0);
  if (!run) return (
    <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}>
      <p>{t('Part 1: blue cells flash on a 5 × 5 grid (sometimes with yellow distractors); click every blue cell back — a yellow or empty cell ends the round. Part 2: blue triangles flash, then come back with one turned; click it. A perfect round adds an item to the next one, anything less removes one.', '1. bölüm: 5 × 5 ızgarada mavi hücreler yanar (bazen sarı çeldiricilerle); her mavi hücreye tıklayın — sarı veya boş hücre turu bitirir. 2. bölüm: mavi üçgenler yanar, sonra biri dönmüş olarak geri gelir; ona tıklayın. Kusursuz tur sonrakine bir öğe ekler, eksik tur bir öğe çıkarır.')}</p>
      <Seg value={p.diff} options={[{ v: 'easy', label: t('Easy', 'Kolay') }, { v: 'medium', label: t('Medium', 'Orta') }, { v: 'hard', label: t('Hard', 'Zor') }]} onChange={(v) => setP({ ...p, diff: v })} />
      <Seg value={p.rounds} options={[{ v: 12, label: t('Full run · 12 + 12', 'Tam · 12 + 12') }, { v: 30, label: t('Long run · 30 + 30', 'Uzun · 30 + 30') }]} onChange={(v) => setP({ ...p, rounds: v })} />
      <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, p); setRun(1); }}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div>
    </div>
  );
  return <MemoryRun key={run} diff={p.diff} rounds={p.rounds} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
export function MemoryRun({ diff, rounds, onDone, onAgain, embedded }: { diff: keyof typeof DIFF; rounds: number; onDone: Done; onAgain?: () => void; embedded?: boolean }) {
  const t = useT();
  const cfg = DIFF[diff];
  const [part, setPart] = useState<1 | 2>(1);
  const [round, setRound] = useState(0);
  const [load, setLoad] = useState(cfg.start);
  const [phase, setPhase] = useState<'flash' | 'blank' | 'answer' | 'fb'>('flash');
  const [pts, setPts] = useState([0, 0]);
  const [peak, setPeak] = useState([0, 0]);
  const [picked, setPicked] = useState<number[]>([]);
  const [fb, setFb] = useState<'good' | 'bad' | null>(null);
  const trial = useMemo(() => {
    const cells = sample(Array.from({ length: 25 }, (_, i) => i), Math.min(24, load + 4));
    const blue = cells.slice(0, load);
    const yellow = part === 1 && Math.random() < 0.5 ? cells.slice(load, load + randInt(1, 3)) : [];
    const dirs = Object.fromEntries(blue.map((c) => [c, randInt(0, 3)])) as Record<number, number>;
    const turned = pick(blue);
    return { blue, yellow, dirs, turned };
  }, [part, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = part === 2 && round >= rounds;
  const reported = useRef(false);
  useEffect(() => {
    if (done) return;
    setPicked([]); setFb(null); setPhase('flash');
    const a = setTimeout(() => setPhase('blank'), Math.max(450, cfg.flash - round * 15));
    const b = setTimeout(() => setPhase('answer'), Math.max(450, cfg.flash - round * 15) + cfg.blank);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [part, round, done]); // eslint-disable-line react-hooks/exhaustive-deps
  const endRound = (perfect: boolean, gained: number) => {
    setPts((p) => p.map((x, k) => (k === part - 1 ? x + gained : x)));
    if (perfect) setPeak((p) => p.map((x, k) => (k === part - 1 ? Math.max(x, load) : x)));
    setFb(perfect ? 'good' : 'bad'); perfect ? sfx.good() : sfx.bad(); setPhase('fb');
    setTimeout(() => {
      setLoad((l) => Math.max(2, Math.min(part === 1 ? 13 : 12, l + (perfect ? 1 : -1))));
      if (round + 1 >= rounds && part === 1) { setPart(2); setRound(0); setLoad(Math.max(cfg.start, 6)); } else setRound((r) => r + 1);
    }, 700);
  };
  const click = (c: number) => {
    if (phase !== 'answer') return;
    if (part === 2) { const ok = c === trial.turned; endRound(ok, ok ? 50 * load : 0); return; }
    if (picked.includes(c)) return;
    if (!trial.blue.includes(c)) { endRound(false, picked.length * 100); return; }
    const np = [...picked, c]; setPicked(np);
    if (np.length === trial.blue.length) endRound(true, np.length * 150);
  };
  const total = pts[0] + pts[1];
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: total, label: `${diff} · ${rounds}`, detail: `peak ${peak[0]} cells / ${peak[1]} triangles` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return embedded ? <div className="banner good">{t('Memory grid', 'Hafıza ızgarası')}: {fmt(total)}</div> : <ResultScreen score={fmt(total)} onAgain={onAgain!} tiles={[{ k: t('Part 1', '1. bölüm'), v: fmt(pts[0]) }, { k: t('Part 2', '2. bölüm'), v: fmt(pts[1]) }, { k: t('Peak cells', 'Zirve hücre'), v: peak[0] }, { k: t('Peak triangles', 'Zirve üçgen'), v: peak[1] }]} />;
  const tri = (dir: number, color: string) => <polygon points="20,6 34,32 6,32" fill={color} transform={`rotate(${dir * 90} 20 20)`} />;
  return (
    <div className="col" style={{ maxWidth: 460, margin: '0 auto', alignItems: 'center' }}>
      <Tiles items={[{ k: t('Part', 'Bölüm'), v: part }, { k: t('Round', 'Tur'), v: `${round + 1} / ${rounds}` }, { k: t('Load', 'Yük'), v: load }, { k: t('Points', 'Puan'), v: fmt(total) }]} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 56px)', gap: 6, padding: 10, background: 'var(--panel2)', borderRadius: 8, outline: fb ? `3px solid var(--${fb === 'good' ? 'up' : 'down'})` : 'none' }}>
        {Array.from({ length: 25 }, (_, c) => {
          const isBlue = trial.blue.includes(c), isY = trial.yellow.includes(c);
          let content = null; let bg = 'var(--panel3)';
          if (part === 1) { if (phase === 'flash' && isBlue) bg = '#2f6fc4'; if (phase === 'flash' && isY) bg = '#f2c230'; if (picked.includes(c)) bg = '#2f6fc4'; }
          else if (isBlue && phase !== 'blank') content = <svg width="40" height="40" viewBox="0 0 40 40">{tri(phase === 'flash' ? trial.dirs[c] : c === trial.turned ? (trial.dirs[c] + 1) % 4 : trial.dirs[c], '#2f6fc4')}</svg>;
          return <button key={c} onClick={() => click(c)} style={{ width: 56, height: 56, borderRadius: 6, border: '1px solid var(--line)', background: bg, display: 'grid', placeItems: 'center', cursor: phase === 'answer' ? 'pointer' : 'default' }}>{content}</button>;
        })}
      </div>
      <div className="muted">{phase === 'flash' ? t('Memorise…', 'Ezberleyin…') : phase === 'blank' ? t('Hold…', 'Bekleyin…') : phase === 'answer' ? (part === 1 ? t('Click the blue cells', 'Mavi hücrelere tıklayın') : t('Click the triangle that turned', 'Dönen üçgene tıklayın')) : ''}</div>
    </div>
  );
}

// ================= Cannon Interception =================
const FALL = { blue: 4.3, yellow: 2.9, red: 2.2 } as const;
type Ball = { id: number; lane: number; col: keyof typeof FALL; born: number; dead?: boolean };
type Shot = { id: number; cannon: 'L' | 'R' | 'Q' | 'O'; t0: number };
const H = 6, HOLD = 1.0, HSPEED = 12, DSPEED = 9;
const ballY = (b: Ball, t: number) => { const s = (t - b.born) / 1000; if (s < HOLD) return H; return H - ((s - HOLD) / FALL[b.col]) * H; };
export function Cannon({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [n, setN] = useState(() => loadPrefs(gameId, { n: 25 }).n);
  const [run, setRun] = useState(0);
  if (!run) return (
    <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}>
      <p>{t('Six spouts drop balls; colour tells the speed (blue slow, yellow faster, red fastest). Horizontal cannons 1 (left) and 0 (right) shoot low across their three lanes: 100 a hit. Diagonal cannons Q (left corner) and O (right corner) meet each lane at one height — higher the further away — and pay 100 more per lane away (up to 500). A miss costs 50 and reloads that cannon for 1.5 s.', 'Altı ağızdan top düşer; renk hızı söyler (mavi yavaş, sarı hızlı, kırmızı en hızlı). Yatay toplar 1 (sol) ve 0 (sağ) kendi üç şeritlerinde alçaktan atar: isabet başına 100. Çapraz toplar Q (sol köşe) ve O (sağ köşe) her şeridi tek bir yükseklikte keser — uzaklaştıkça daha yüksek — ve uzaklaşılan her şerit için 100 fazla öder (500\'e kadar). Iska 50 kaybettirir ve o topu 1,5 sn doldurur.')}</p>
      <Seg value={n} options={[25, 50, 75].map((v) => ({ v, label: `${v} ${t('balls', 'top')}` }))} onChange={setN} />
      <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, { n }); setRun(1); }}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div>
    </div>
  );
  return <CannonRun key={run} n={n} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
export function CannonRun({ n, onDone, onAgain, embedded }: { n: number; onDone: Done; onAgain?: () => void; embedded?: boolean }) {
  const t = useT();
  const st = useRef({ balls: [] as Ball[], shots: [] as Shot[], spawned: 0, next: Date.now() + 800, reload: { L: 0, R: 0, Q: 0, O: 0 } as Record<string, number>, score: 0, hits: 0, misses: 0, landed: 0, id: 0 });
  const [, force] = useState(0);
  const [over, setOver] = useState(false);
  const reported = useRef(false);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const s = st.current; const now = Date.now();
      if (s.spawned < n && now >= s.next) { s.balls.push({ id: s.id++, lane: randInt(0, 5), col: pick(['blue', 'blue', 'yellow', 'yellow', 'red'] as const), born: now }); s.spawned++; s.next = now + 1400 + Math.random() * 900; }
      for (const b of s.balls) if (!b.dead && ballY(b, now) <= 0) { b.dead = true; s.landed++; }
      // resolve shots
      for (const sh of s.shots) {
        const el = (now - sh.t0) / 1000;
        const lanes = sh.cannon === 'L' ? [0, 1, 2] : sh.cannon === 'R' ? [5, 4, 3] : sh.cannon === 'Q' ? [0, 1, 2, 3, 4] : [5, 4, 3, 2, 1];
        let hit = false;
        for (const ln of lanes) {
          const dist = sh.cannon === 'L' || sh.cannon === 'Q' ? ln + 0.5 : 6 - (ln + 0.5);
          const arrive = (sh.cannon === 'L' || sh.cannon === 'R') ? dist / HSPEED : (dist * Math.SQRT2) / DSPEED;
          if (el < arrive) continue;
          const h = sh.cannon === 'L' || sh.cannon === 'R' ? 0.8 : dist;
          const target = s.balls.find((b) => !b.dead && b.lane === ln && Math.abs(ballY(b, sh.t0 + arrive * 1000) - h) < 0.5);
          if (target) { target.dead = true; hit = true; const away = Math.abs(lanes.indexOf(ln)); s.score += sh.cannon === 'L' || sh.cannon === 'R' ? 100 : 100 + 100 * away; s.hits++; sfx.good(); break; }
          if (ln === lanes[lanes.length - 1] && el >= arrive) { s.score -= 50; s.misses++; s.reload[sh.cannon] = now + 1500; sfx.bad(); hit = true; }
        }
        if (hit) sh.t0 = -1;
      }
      s.shots = s.shots.filter((x) => x.t0 > 0);
      if (s.spawned >= n && s.balls.every((b) => b.dead) && !s.shots.length) { setOver(true); return; }
      force((x) => x + 1); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [n]);
  const fire = (c: 'L' | 'R' | 'Q' | 'O') => { const s = st.current; if (over || Date.now() < s.reload[c] || s.shots.some((x) => x.cannon === c)) return; s.shots.push({ id: s.id++, cannon: c, t0: Date.now() }); sfx.tick(); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.repeat) return; const m: Record<string, 'L' | 'R' | 'Q' | 'O'> = { '1': 'L', '0': 'R', q: 'Q', Q: 'Q', o: 'O', O: 'O' }; if (m[e.key]) fire(m[e.key]); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
  const s = st.current;
  useEffect(() => { if (over && !reported.current) { reported.current = true; onDone({ score: s.score, label: `${n} balls`, detail: `${s.hits} hits · ${s.misses} misses · ${s.landed} landed` }); } }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  if (over) return embedded ? <div className="banner good">{t('Cannon', 'Top')}: {fmt(s.score)}</div> : <ResultScreen score={fmt(s.score)} onAgain={onAgain!} tiles={[{ k: t('Hits', 'İsabet'), v: s.hits }, { k: t('Missed shots', 'Boş atış'), v: s.misses }, { k: t('Landed', 'Yere düşen'), v: s.landed }, { k: t('Avg per hit', 'İsabet başı'), v: s.hits ? fmt(s.score / s.hits) : '—' }]} />;
  const now = Date.now(); const W = 360, HH = 300, ux = W / 6, uy = HH / H;
  const colOf = { blue: '#2f6fc4', yellow: '#f2c230', red: '#e5484d' };
  return (
    <div className="col" style={{ maxWidth: 420, margin: '0 auto', alignItems: 'center' }}>
      <Tiles items={[{ k: t('Score', 'Skor'), v: fmt(s.score) }, { k: t('Balls', 'Top'), v: `${s.spawned} / ${n}` }]} />
      <svg width={W} height={HH + 20} viewBox={`0 0 ${W} ${HH + 20}`} style={{ background: 'var(--panel2)', borderRadius: 8 }}>
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={k * ux + ux / 2 - 8} y={0} width={16} height={8} fill="var(--line2)" />)}
        {s.balls.filter((b) => !b.dead).map((b) => <circle key={b.id} cx={b.lane * ux + ux / 2} cy={HH - ballY(b, now) * uy + 10} r={10} fill={colOf[b.col]} />)}
        {s.shots.map((sh) => { const el = (now - sh.t0) / 1000; if (sh.cannon === 'L' || sh.cannon === 'R') { const x = Math.min(3, el * HSPEED) * ux; return <circle key={sh.id} cx={sh.cannon === 'L' ? x : W - x} cy={HH - 0.8 * uy + 10} r={5} fill="var(--text)" />; } const d = (el * DSPEED) / Math.SQRT2; return <circle key={sh.id} cx={sh.cannon === 'Q' ? d * ux : W - d * ux} cy={HH - d * uy + 10} r={5} fill="var(--text)" />; })}
        {(['Q', 'L', 'R', 'O'] as const).map((c) => { const x = c === 'Q' || c === 'L' ? 14 : W - 14; const y = c === 'L' || c === 'R' ? HH - 0.8 * uy + 10 : HH + 6; return <rect key={c} x={x - 9} y={y - 9} width={18} height={18} rx={3} fill={now < s.reload[c] ? 'var(--faint)' : 'var(--accent)'} />; })}
      </svg>
      <div className="row" style={{ width: '100%' }}>{(['Q', 'L', 'R', 'O'] as const).map((c) => <button key={c} className="btn grow" onClick={() => fire(c)}>{c === 'L' ? '1 ↦' : c === 'R' ? '↤ 0' : c === 'Q' ? 'Q ↗' : '↖ O'}</button>)}</div>
    </div>
  );
}

// ================= NeurOlympics Full Run =================
export function FullRun({ onFinish }: GameProps) {
  const t = useT();
  const [stage, setStage] = useState(-1);
  const [scores, setScores] = useState<number[]>([]);
  const names: [string, string][] = [['Memory Grid', 'Hafıza Izgarası'], ['Cannon Interception', 'Top Yakalama'], ['Connect', 'Bağla'], ['Attention', 'Dikkat']];
  const add = (r: { score: number }) => { setScores((s) => [...s, r.score]); setTimeout(() => setStage((k) => k + 1), 900); };
  const reported = useRef(false);
  useEffect(() => { if (stage === 4 && !reported.current) { reported.current = true; onFinish({ score: scores.reduce((a, b) => a + b, 0), label: 'full run', detail: scores.map((s, i) => `${names[i][0]} ${s}`).join(' · ') }); } }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  if (stage < 0) return <div className="panel col" style={{ maxWidth: 760 }}><p>{t('The four NeurOlympics games back to back (about 10 minutes): Memory Grid (12 + 12 rounds), Cannon Interception (25 balls), Connect (64 balls) and Attention (32 rows).', 'Dört NeurOlympics oyunu arka arkaya (~10 dakika): Hafıza Izgarası (12 + 12 tur), Top Yakalama (25 top), Bağla (64 top) ve Dikkat (32 sıra).')}</p><div><button className="btn primary lg" data-go="1" onClick={() => setStage(0)}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div></div>;
  if (stage >= 4) return <ResultScreen score={fmt(scores.reduce((a, b) => a + b, 0))} onAgain={() => { reported.current = false; setScores([]); setStage(0); }} tiles={scores.map((s, i) => ({ k: t(names[i][0], names[i][1]), v: fmt(s) }))} />;
  return (
    <div className="col">
      <div className="row" style={{ gap: 6 }}>{names.map((nm, i) => <span key={i} className={`pill ${i === stage ? 'acc' : ''}`}>{i + 1}. {t(nm[0], nm[1])}{scores[i] !== undefined ? ` · ${fmt(scores[i])}` : ''}</span>)}</div>
      {stage === 0 && <MemoryRun diff="medium" rounds={12} onDone={add} embedded />}
      {stage === 1 && <CannonRun n={25} onDone={add} embedded />}
      {stage === 2 && <RtRun kind="connect" n={64} onDone={add} embedded />}
      {stage === 3 && <RtRun kind="attention" n={32} onDone={add} embedded />}
    </div>
  );
}
