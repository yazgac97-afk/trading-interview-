// The Marble Olympics — rebuilt to match tradinginterview.com's own game (archive runs 01–05):
// settings card (Match Length 10 / 20 / 30 min ≈ 5 / 10 / 15 shots per goal) with a 7-step "How to play"; the
// bracket ("Road to the final": 1/16-final, 1/8-final, Quarterfinal, Semifinal with orange / red / total) and
// "I'm Ready"; the match: clock, the green pitch with each team's orange and red marbles, goal banners, the Main
// Market (settles at Team A total × Team B total; bid / ask; size 1x / 5x / 10x; position and PnL) with stale
// quotes after a goal ("Sniped!"), Side Bets arriving in batches every minute (each live 60 s, one trade each),
// Trades and Live PnL (you and two other players); and the end: Final Results, side-bet settlements and the
// Match Playback chart with every goal and fill.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { randInt, shuffle } from '../lib/util';

type Len = 10 | 20 | 30;
interface Team { name: string; accO: number; accR: number }
interface Shot { at: number; team: 0 | 1; goal: 'o' | 'r'; hit: boolean }
interface Score { o: [number, number]; r: [number, number] }
interface Fill { at: number; side: 'buy' | 'sell'; px: number; size: number; snipe?: boolean }
interface SideDef { id: number; label: [string, string]; expr: string; f: (s: Score) => number; born: number; until: number; px: number; fair: number }
interface SideFill { def: SideDef; side: 'buy' | 'sell'; size: number; px: number; at: number }

const NAMES = ['Thunder Spheres', 'Magma Marbles', 'Crimson Rollers', 'Bronze Bullets', 'Azure Avalanche', 'Onyx Outlaws', 'Pearl Pistons', 'Emerald Comets', 'Ember Enforcers', 'Sapphire Slingers', 'Solar Smashers', 'Emerald Eagles', 'Blazing Boulders', 'Quartz Quakers', 'Amber Accelerators', 'Iron Islanders', 'Cobalt Cannons', 'Velvet Vortex', 'Granite Giants', 'Silver Strikers'];
const STAGES = ['1/16-final', '1/8-final', 'Quarterfinal', 'Semifinal'];
const LAG_MS = 2000;
const binom = (n: number, p: number) => { let k = 0; for (let i = 0; i < n; i++) if (Math.random() < p) k++; return k; };
const tot = (s: Score, i: 0 | 1) => s.o[i] + s.r[i];
const acc = () => 0.62 + Math.random() * 0.34;

/** Expected final total of a team given its score now and the expected share of shots left. */
export const expTotal = (t: Team, now: number, perGoal: number, left: number) => now + perGoal * left * (t.accO + t.accR);

function makeMatch(len: Len) {
  const names = shuffle(NAMES); const perGoal = len / 2;
  const teams: [Team, Team] = [{ name: names[0], accO: acc(), accR: acc() }, { name: names[1], accO: acc(), accR: acc() }];
  // the bracket: each finalist won four earlier rounds with the same accuracies and shot counts
  const roads = teams.map((tm, k) => STAGES.map((st, i) => {
    for (;;) {
      const o = binom(perGoal, tm.accO), r = binom(perGoal, tm.accR); const oa = acc() * 0.92, ra = acc() * 0.92;
      const oo = binom(perGoal, oa), or = binom(perGoal, ra);
      if (o + r > oo + or) return { stage: st, team: tm.name, o, r, opp: names[2 + k * 4 + i], oo, or };
    }
  }));
  // shots: perGoal per team per goal, at random game minutes
  const shots: Shot[] = [];
  for (const team of [0, 1] as const) for (const goal of ['o', 'r'] as const) for (let i = 0; i < perGoal; i++) { const tm = teams[team]; shots.push({ at: 1 + Math.random() * 88.5, team, goal, hit: Math.random() < (goal === 'o' ? tm.accO : tm.accR) }); }
  shots.sort((a, b) => a.at - b.at);
  return { teams, roads, shots, perGoal };
}

export default function Marble({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [len, setLen] = useState<Len>(() => loadPrefs<{ len: Len }>(`${gameId}.o`, { len: 10 }).len);
  const [run, setRun] = useState(0); const [tut, setTut] = useState(-1);
  const TUT: [string, string, string, string][] = [
    ['Team strength is hidden', 'Each team has a hidden accuracy at the orange and at the red goal. Read the bracket of earlier rounds: the same accuracies and shot counts produced those scores.', 'Takım gücü gizli', 'Her takımın turuncu ve kırmızı kalede gizli bir isabeti var. Önceki turların sonuçlarını okuyun: bu skorlar aynı isabet ve şut sayılarıyla oluştu.'],
    ['A marble football final', 'Both teams shoot marbles at the orange goal (top) and the red goal (bottom) over 90 game minutes. A team\'s score is its orange + red marbles combined.', 'Bilye futbolu finali', 'İki takım 90 oyun dakikası boyunca turuncu (üst) ve kırmızı (alt) kaleye bilye atar. Takımın skoru turuncu + kırmızı bilyelerinin toplamıdır.'],
    ['Trade the product of the totals', 'The main market settles at Team A\'s total × Team B\'s total. Buy at the ask or sell at the bid as often as you like, in 1x, 5x or 10x, before full time. The spread is about 1 point.', 'Toplamların çarpımında işlem yapın', 'Ana piyasa A takımının toplamı × B takımının toplamında uzlaşır. Maç bitmeden 1x, 5x ya da 10x ile istediğiniz kadar ask\'ten alın ya da bid\'den satın. Fark yaklaşık 1 puandır.'],
    ['Goal sniping', 'After a goal the quote lags fair value for a moment. Trade before it catches up.', 'Gol avcılığı', 'Bir golden sonra kotasyon bir an adil değerin gerisinde kalır. Yetişmeden işlem yapın.'],
    ['A fresh batch every minute', 'Side bets on the final marble counts arrive in batches, each live for 60 seconds. One trade per bet, at your chosen size.', 'Her dakika yeni parti', 'Son bilye sayıları üzerine yan bahisler partiler hâlinde gelir, her biri 60 saniye açık kalır. Her bahiste seçtiğiniz büyüklükte tek işlem.'],
    ['Convexity', 'E[X²] = E[X]² + Var(X): a square of an uncertain total is worth more than the square of its mean.', 'Konvekslik', 'E[X²] = E[X]² + Var(X): belirsiz bir toplamın karesi, ortalamasının karesinden daha değerlidir.'],
    ['Everything settles at full time', 'At 90:00 the main market and every side bet settle on the actual final counts. Then replay the match.', 'Her şey maç sonunda uzlaşır', '90:00\'da ana piyasa ve tüm yan bahisler gerçek son sayılarla uzlaşır. Sonra maçı yeniden izleyin.'],
  ];
  if (!run) {
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>The Marble Olympics</h3><p>{t('Trade the total goals of a simulated marble football final: study the bracket, quote the main market and pick off mispriced side bets.', 'Simüle edilmiş bilye futbolu finalinin toplam gollerinde işlem yapın: eşleşmeleri inceleyin, ana piyasada işlem yapın ve yanlış fiyatlanmış yan bahisleri yakalayın.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(0)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the Marble Olympics final before starting', 'Başlamadan önce Marble Olympics finalini ayarlayın')}</small></div>
            <div className="fr-sec">{t('MATCH', 'MAÇ')}</div>
            <div className="pb-opt"><b>{t('Match Length', 'Maç Süresi')}</b><small>{t('Real time for the 90 game minutes. Longer matches mean more shots per goal and more side bets.', '90 oyun dakikasının gerçek süresi. Uzun maçlarda gol başına daha çok şut ve daha çok yan bahis olur.')}</small>
              <div className="pb-seg mo-len">{([10, 20, 30] as Len[]).map((m) => <button key={m} className={len === m ? 'on' : ''} onClick={() => setLen(m)}>{m} min<small>~{m / 2} {t('shots/goal', 'şut/kale')}</small></button>)}</div></div>
          </div>
          <button className="o-btn o-go fr-start" data-go="1" onClick={() => { savePrefs(`${gameId}.o`, { len }); setRun(1); }}>{t('Start Game', 'Oyunu Başlat')}</button>
        </div>
        {tut >= 0 && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal fr-tut"><div className="o-mhead"><span className="fr-tstep">{String(tut + 1).padStart(2, '0')} / {TUT.length}</span><button className="o-x" onClick={() => setTut(-1)} aria-label={t('Close', 'Kapat')}>×</button></div>
          <div className="o-mbody"><b>{t(TUT[tut][0], TUT[tut][2])}</b><p>{t(TUT[tut][1], TUT[tut][3])}</p></div>
          <div className="o-mfoot fr-tfoot"><span className="fr-dots">{TUT.map((_, k) => <i key={k} className={k === tut ? 'on' : ''} />)}</span>{tut > 0 && <button className="o-btn fr-ghost" onClick={() => setTut(tut - 1)}>← {t('Back', 'Geri')}</button>}<button className="o-btn o-primary" autoFocus onClick={() => setTut(tut + 1 < TUT.length ? tut + 1 : -1)}>{tut + 1 < TUT.length ? t('Next →', 'İleri →') : t('Done', 'Bitti')}</button></div></div></div>}
      </div>
    );
  }
  return <Game key={run} len={len} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onReset={() => setRun(0)} />;
}

function Game({ len, onDone, onAgain, onReset }: { len: Len; onDone: GameProps['onFinish']; onAgain: () => void; onReset: () => void }) {
  const t = useT();
  const M = useMemo(() => makeMatch(len), [len]);
  const [A, B] = M.teams;
  const [phase, setPhase] = useState<'bracket' | 'live' | 'done'>('bracket');
  const [showBracket, setShowBracket] = useState(false);
  const [paused, setPaused] = useState(false);
  const [minute, setMinute] = useState(0);
  const [sc, setSc] = useState<Score>({ o: [0, 0], r: [0, 0] });
  const [banner, setBanner] = useState<string>('');
  const [quote, setQuote] = useState({ bid: 0, ask: 0, stale: 0 });
  const [fills, setFills] = useState<Fill[]>([]);
  const [size, setSize] = useState(10); const [sSize, setSSize] = useState(1);
  const [sides, setSides] = useState<SideDef[]>([]);
  const [sfills, setSfills] = useState<SideFill[]>([]);
  const [toast, setToast] = useState('');
  const [hist, setHist] = useState<{ m: number; mid: number }[]>([]);
  const [goals, setGoals] = useState<{ m: number; team: 0 | 1; goal: 'o' | 'r' }[]>([]);
  const [bots] = useState(() => [{ name: 'Maya', pnl: 0, vol: 6 + Math.random() * 8 }, { name: 'Tom', pnl: 0, vol: 4 + Math.random() * 8 }]);
  const [, force] = useState(0);
  const [replay, setReplay] = useState(90);
  const clock = useRef({ last: 0, m: 0, next: 0, sid: 0, batchAt: 0 });
  const scRef = useRef(sc); scRef.current = sc;
  const reported = useRef(false);
  const gpm = 90 / (len * 60); // game minutes per real second
  const fair = (s: Score, m: number) => { const left = Math.max(0, 90 - m) / 90; return expTotal(A, tot(s, 0), M.perGoal, left) * expTotal(B, tot(s, 1), M.perGoal, left); };
  const fresh = (s: Score, m: number) => { const f = fair(s, m) + (Math.random() - 0.5) * 0.4; const half = 0.5 + Math.random() * 0.15; return { bid: Math.round((f - half) * 100) / 100, ask: Math.round((f + half) * 100) / 100, stale: 0 }; };
  useEffect(() => { setQuote(fresh(sc, 0)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Monte Carlo price of a side bet from the current score and the true accuracies. */
  const simPrice = (f: (s: Score) => number, s: Score, m: number) => {
    const rem = M.shots.filter((x) => x.at > m); let sum = 0; const N = 1200;
    for (let k = 0; k < N; k++) { const z: Score = { o: [...s.o] as [number, number], r: [...s.r] as [number, number] }; for (const x of rem) { const tm = M.teams[x.team]; if (Math.random() < (x.goal === 'o' ? tm.accO : tm.accR)) z[x.goal][x.team]++; } sum += f(z); }
    return sum / N;
  };
  const makeBatch = (s: Score, m: number, now: number): SideDef[] => {
    const a = A.name, b = B.name; const out: SideDef[] = [];
    const X: { l: [string, string]; f: (z: Score) => number }[] = [
      { l: ['X = total marbles of both teams combined', 'X = iki takımın toplam bilyesi'], f: (z) => tot(z, 0) + tot(z, 1) },
      { l: [`X = ${a}'s total marbles at full time`, `X = ${a} maç sonu toplam bilyesi`], f: (z) => tot(z, 0) },
      { l: [`X = ${b}'s total marbles at full time`, `X = ${b} maç sonu toplam bilyesi`], f: (z) => tot(z, 1) },
      { l: [`X = ${a}'s red marbles at full time`, `X = ${a} maç sonu kırmızı bilyesi`], f: (z) => z.r[0] },
      { l: [`X = ${b}'s orange marbles`, `X = ${b} turuncu bilyesi`], f: (z) => z.o[1] },
      { l: [`X = ${a}'s orange minus red marbles`, `X = ${a} turuncu eksi kırmızı bilyesi`], f: (z) => z.o[0] - z.r[0] },
      { l: ['X = total red marbles (both teams)', 'X = toplam kırmızı bilye (iki takım)'], f: (z) => z.r[0] + z.r[1] },
      { l: ['X = total orange marbles (both teams)', 'X = toplam turuncu bilye (iki takım)'], f: (z) => z.o[0] + z.o[1] },
      { l: ['X = the absolute difference between the two teams\' totals', 'X = iki takımın toplamları arasındaki mutlak fark'], f: (z) => Math.abs(tot(z, 0) - tot(z, 1)) },
      { l: [`X = total marbles of both teams EXCEPT ${b}'s red marbles`, `X = ${b} kırmızıları HARİÇ iki takımın toplam bilyesi`], f: (z) => tot(z, 0) + z.o[1] },
    ];
    const n = 4 + randInt(0, 2);
    for (const x of shuffle(X).slice(0, n)) {
      const e = Math.round(simPrice(x.f, s, m));
      const forms = [`X + ${randInt(5, 30)}`, `${Math.max(e + randInt(5, 40), 10)} − X`, 'X²', `${randInt(2, 5)}·X`, 'X'];
      const expr0 = forms[randInt(0, forms.length - 1)];
      let g: (v: number) => number; let expr = expr0;
      if (expr.startsWith('X + ')) { const c = +expr.slice(4); g = (v) => v + c; }
      else if (expr.includes('− X')) { const c = +expr.split(' − ')[0]; g = (v) => c - v; }
      else if (expr === 'X²') g = (v) => v * v;
      else if (expr.includes('·X')) { const c = +expr.split('·')[0]; g = (v) => c * v; }
      else { g = (v) => v; expr = 'X'; }
      const f = (z: Score) => g(x.f(z));
      const fv = simPrice(f, s, m); const px = Math.round(fv * (1 + (Math.random() - 0.5) * 0.3) * 100) / 100;
      out.push({ id: clock.current.sid++, label: x.l, expr, f, born: now, until: now + 60_000, px, fair: fv });
    }
    return out;
  };

  // match engine
  useEffect(() => {
    if (phase !== 'live') return;
    const c = clock.current; c.last = Date.now(); c.batchAt = Date.now() + 8000;
    const id = setInterval(() => {
      const now = Date.now();
      if (paused) { c.last = now; return; }
      const target = Math.min(90, c.m + ((now - c.last) / 1000) * gpm); c.last = now;
      let s = scRef.current; let goal = false;
      while (c.next < M.shots.length && M.shots[c.next].at <= target) {
        const x = M.shots[c.next++];
        if (x.hit) {
          s = { o: [...s.o] as [number, number], r: [...s.r] as [number, number] }; s[x.goal][x.team]++; goal = true;
          const mm = Math.floor(x.at), ss = Math.floor((x.at % 1) * 60);
          setBanner(`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} — ${M.teams[x.team].name} ${t('scores', 'gol attı')} ${x.goal === 'o' ? t('ORANGE', 'TURUNCU') : t('RED', 'KIRMIZI')}!`);
          setGoals((g) => [...g, { m: x.at, team: x.team, goal: x.goal }]);
        }
      }
      c.m = target; setMinute(target); setSc(s);
      if (goal) { sfx.news(); setQuote((q) => ({ ...q, stale: now + LAG_MS })); setTimeout(() => setQuote(fresh(scRef.current, clock.current.m)), LAG_MS); }
      else setQuote((q) => (now < q.stale || Math.random() > 0.3 ? q : fresh(s, target)));
      setHist((h) => (h.length && target - h[h.length - 1].m < 0.25 ? h : [...h, { m: target, mid: fair(s, target) }]));
      for (const b of bots) b.pnl += (Math.random() - 0.48) * b.vol;
      if (now >= c.batchAt && target < 86) { c.batchAt = now + 60_000; setSides((l) => [...l, ...makeBatch(s, target, now)]); }
      if (target >= 90) setPhase('done');
      force((k) => k + 1);
    }, 200);
    return () => clearInterval(id);
  }, [phase, paused]); // eslint-disable-line react-hooks/exhaustive-deps

  const mid = (quote.bid + quote.ask) / 2;
  const pos = fills.reduce((s, f) => s + (f.side === 'buy' ? f.size : -f.size), 0);
  const mainPnl = (v: number) => fills.reduce((s, f) => s + (f.side === 'buy' ? (v - f.px) * f.size : (f.px - v) * f.size), 0);
  const sidePnl = (z: Score) => sfills.reduce((s, f) => { const pay = f.def.f(z); return s + (f.side === 'buy' ? pay - f.px : f.px - pay) * f.size; }, 0);
  const final = tot(sc, 0) * tot(sc, 1);
  const liveSide = sfills.reduce((s, f) => s + (f.side === 'buy' ? f.def.fair - f.px : f.px - f.def.fair) * f.size, 0);
  const livePnl = phase === 'done' ? mainPnl(final) + sidePnl(sc) : mainPnl(mid) + liveSide;
  const tradeMain = (side: 'buy' | 'sell') => {
    if (phase !== 'live' || paused) return;
    const snipe = Date.now() < quote.stale;
    setFills((f) => [...f, { at: minute, side, px: side === 'buy' ? quote.ask : quote.bid, size, snipe }]); sfx.fill();
    if (snipe) { setToast(t('Sniped! Your trade snapped the market back to fair.', 'Yakaladınız! İşleminiz piyasayı adil değere geri çekti.')); setQuote(fresh(sc, minute)); setTimeout(() => setToast(''), 2500); }
  };
  const tradeSide = (d: SideDef, side: 'buy' | 'sell') => { if (paused || Date.now() > d.until || sfills.some((f) => f.def.id === d.id)) return; setSfills((l) => [...l, { def: d, side, size: sSize, px: d.px, at: minute }]); sfx.fill(); };
  useEffect(() => {
    if (phase === 'done' && !reported.current) { reported.current = true; onDone({ score: Math.round((mainPnl(final) + sidePnl(sc)) * 100) / 100, label: `${len} min`, detail: `${tot(sc, 0)} × ${tot(sc, 1)} = ${final} · ${fills.length + sfills.length} trades` }); }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const f2 = (x: number) => x.toFixed(2);
  const sgn = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
  const clk = (m: number) => `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;
  const marbles = (n: number, k: 'o' | 'r') => <span className={`mo-dots ${k}`}>{Array.from({ length: Math.min(n, 30) }, (_, i) => <i key={i} />)}</span>;
  const Bracket = (
    <div className="mo-br">{M.teams.map((tm, k) => <div key={k} className="fr-card"><b>{tm.name}</b><small>{t('Road to the final', 'Finale giden yol')}</small>
      <table className="mo-bt"><thead><tr><th>{t('TEAM', 'TAKIM')}</th><th>{t('ORANGE / RED', 'TURUNCU / KIRMIZI')}</th><th>{t('TOTAL', 'TOPLAM')}</th></tr></thead>
        <tbody>{M.roads[k].map((r, i) => [<tr key={`s${i}`} className="mo-st"><td colSpan={3}>{r.stage}</td></tr>, <tr key={`a${i}`}><td><b>{r.team}</b></td><td><span className="o">{r.o}</span> / <span className="r">{r.r}</span></td><td><b>{r.o + r.r}</b></td></tr>, <tr key={`b${i}`}><td>{r.opp}</td><td><span className="o">{r.oo}</span> / <span className="r">{r.or}</span></td><td>{r.oo + r.or}</td></tr>])}</tbody></table></div>)}</div>
  );

  if (phase === 'bracket') {
    return (
      <div className="fr-game">
        <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onReset}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
        <div className="fr-head"><div><h3>The Marble Olympics</h3><small>{A.name} vs {B.name} — {t('study the bracket', 'eşleşmeleri inceleyin')}</small></div></div>
        <div className="mo-intro"><h2>{A.name} vs {B.name}</h2><p>{t(`Each game takes 90 game-minutes. You're playing a game with a duration of ${len} real minutes. You can expect on average ${M.perGoal} shots per goal per team, so on average ${M.perGoal * 4} in total.`, `Her maç 90 oyun dakikası sürer. ${len} gerçek dakikalık bir maç oynuyorsunuz. Takım başına kale başına ortalama ${M.perGoal} şut bekleyebilirsiniz; toplamda ortalama ${M.perGoal * 4}.`)}</p><p>{t('Team strengths are hidden — these past results (orange / red marbles, total) are your only signal of how accurate each team shoots on each goal.', 'Takım güçleri gizli — bu geçmiş sonuçlar (turuncu / kırmızı bilye, toplam) her takımın her kalede ne kadar isabetli attığına dair tek işaretinizdir.')}</p></div>
        {Bracket}
        <div className="o-start"><button className="o-btn o-primary o-lg" onClick={() => setPhase('live')} autoFocus>{t("I'm Ready", 'Hazırım')}</button></div>
      </div>
    );
  }

  const nowMs = Date.now();
  const activeSides = sides.filter((d) => d.until > nowMs || sfills.some((f) => f.def.id === d.id && d.until > nowMs - 5000));
  const scoreLine = (k: 0 | 1) => `${sc.o[k]} ${t('orange', 'turuncu')} · ${sc.r[k]} ${t('red', 'kırmızı')}`;
  const allTrades = [...fills.map((f) => ({ at: f.at, m: t('Main market', 'Ana piyasa'), side: f.side, px: f.px, size: f.size, pnl: (f.side === 'buy' ? (phase === 'done' ? final : mid) - f.px : f.px - (phase === 'done' ? final : mid)) * f.size })),
    ...sfills.map((f) => ({ at: f.at, m: `${t(f.def.label[0], f.def.label[1])} · ${f.def.expr}`, side: f.side, px: f.px, size: f.size, pnl: phase === 'done' ? (f.side === 'buy' ? f.def.f(sc) - f.px : f.px - f.def.f(sc)) * f.size : (f.side === 'buy' ? f.def.fair - f.px : f.px - f.def.fair) * f.size }))].sort((a, b) => b.at - a.at);
  const players = [{ name: t('You (you)', 'Siz (siz)'), pnl: livePnl, me: true }, ...bots.map((b) => ({ name: b.name, pnl: b.pnl, me: false }))].sort((a, b) => b.pnl - a.pnl);

  if (phase === 'done') {
    const mp = mainPnl(final), sp = sidePnl(sc);
    const H = hist.length ? hist : [{ m: 0, mid: 0 }]; const ys = H.map((h) => h.mid); const lo = Math.min(...ys, ...fills.map((f) => f.px)), hi = Math.max(...ys, ...fills.map((f) => f.px));
    const X = (m: number) => 40 + (m / 90) * 640, Y = (v: number) => 210 - ((v - lo) / Math.max(1, hi - lo)) * 190;
    return (
      <div className="fr-game">
        <div className="fr-head"><div><h3>The Marble Olympics</h3><small>{A.name} vs {B.name} — {t('full time', 'maç sonu')}</small></div><div className="mo-hchips"><span className={livePnl >= 0 ? 'mo-pnl' : 'mo-pnl neg'}>{sgn(livePnl)}</span><button className="o-btn fr-ghost sm" onClick={() => setShowBracket(true)}>{t('Bracket', 'Eşleşmeler')}</button><button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button></div></div>
        <div className="fr-card mo-fin"><b>🏁 {t("You've finished the Marble Olympics!", 'Marble Olympics\'i bitirdiniz!')}</b><span className={livePnl >= 0 ? 'o-up' : 'o-down'}>{sgn(livePnl)} PnL</span></div>
        <div className="fr-card mo-ft"><div><b>{A.name}</b><small>{scoreLine(0)}</small></div><div className="mo-fts"><small>{t('FULL TIME', 'MAÇ SONU')}</small><b>{tot(sc, 0)} – {tot(sc, 1)}</b></div><div><b>{B.name}</b><small>{scoreLine(1)}</small></div><small className="mo-set">{t(`Main market settled at ${tot(sc, 0)} × ${tot(sc, 1)} = ${final}`, `Ana piyasa ${tot(sc, 0)} × ${tot(sc, 1)} = ${final} üzerinden uzlaştı`)}</small></div>
        <div className="fr-card"><b>{t('Final Results', 'Final Sonuçları')}</b><table className="o-rtable"><thead><tr><th>#</th><th>{t('Player', 'Oyuncu')}</th><th>{t('Total PnL', 'Toplam K/Z')}</th><th>{t('Main PnL', 'Ana K/Z')}</th><th>{t('Side bets PnL', 'Yan bahis K/Z')}</th><th>{t('Trades', 'İşlemler')}</th></tr></thead>
          <tbody>{players.map((pl, i) => <tr key={pl.name} className={pl.me ? 'pb-pos' : ''}><td>{i + 1}</td><td>{pl.name}</td><td className={pl.pnl >= 0 ? 'o-up' : 'o-down'}>{sgn(pl.pnl)}</td><td>{pl.me ? f2(mp) : '—'}</td><td>{pl.me ? f2(sp) : '—'}</td><td>{pl.me ? fills.length + sfills.length : '—'}</td></tr>)}</tbody></table><small className="faint">{t('Ranked by settled PnL — the main market plus your side bets.', 'Uzlaşmış K/Z\'ye göre sıralı — ana piyasa artı yan bahisleriniz.')}</small></div>
        <details className="fr-card"><summary><b>{t(`Side bet settlements (${sides.length})`, `Yan bahis uzlaşmaları (${sides.length})`)}</b></summary><table className="o-rtable"><thead><tr><th>{t('Bet', 'Bahis')}</th><th>{t('Price', 'Fiyat')}</th><th>{t('Settled', 'Uzlaşma')}</th><th>{t('Your trade', 'İşleminiz')}</th><th>PnL</th></tr></thead>
          <tbody>{sides.map((d) => { const fl = sfills.find((f) => f.def.id === d.id); const v = d.f(sc); return <tr key={d.id}><td>{t(d.label[0], d.label[1])} · {d.expr}</td><td>{f2(d.px)}</td><td>{f2(v)}</td><td>{fl ? `${fl.side === 'buy' ? t('Buy', 'Al') : t('Sell', 'Sat')} ${fl.size}x` : '—'}</td><td className={fl ? ((fl.side === 'buy' ? v - fl.px : fl.px - v) >= 0 ? 'o-up' : 'o-down') : ''}>{fl ? sgn((fl.side === 'buy' ? v - fl.px : fl.px - v) * fl.size) : '—'}</td></tr>; })}</tbody></table></details>
        <div className="fr-card"><b>{t('Match Playback', 'Maç Tekrarı')}</b><small className="faint" style={{ display: 'block' }}>{t('Fair value of the main market over the match · dashed lines: goals (orange / red) · ▲ buy, ▼ sell', 'Maç boyunca ana piyasanın adil değeri · kesik çizgiler: goller (turuncu / kırmızı) · ▲ alış, ▼ satış')}</small>
          <svg viewBox="0 0 700 230" className="mo-chart" role="img" aria-label={t('Match playback chart', 'Maç tekrarı grafiği')}>
            {goals.filter((g) => g.m <= replay).map((g, i) => <line key={i} x1={X(g.m)} x2={X(g.m)} y1={15} y2={212} stroke={g.goal === 'o' ? '#f59e0b' : '#ef4444'} strokeDasharray="3 3" strokeWidth="1" />)}
            <polyline fill="none" stroke="var(--o-navy)" strokeWidth="1.8" points={H.filter((h) => h.m <= replay).map((h) => `${X(h.m)},${Y(h.mid)}`).join(' ')} />
            {fills.filter((f) => f.at <= replay).map((f, i) => <text key={i} x={X(f.at)} y={Y(f.px) + 4} textAnchor="middle" fontSize="11" fill={f.side === 'buy' ? '#16a34a' : '#dc2626'}>{f.side === 'buy' ? '▲' : '▼'}</text>)}
            <text x="40" y="226" fontSize="10" fill="var(--muted)">0:00</text><text x="680" y="226" fontSize="10" fill="var(--muted)" textAnchor="end">90:00</text>
          </svg>
          <div className="fr-rnav"><span className="o-btn o-primary sm" style={{ cursor: 'default' }}>{t('Replay', 'Tekrar')}</span><input type="range" min={0} max={90} step={0.5} value={replay} onChange={(e) => setReplay(+e.target.value)} aria-label={t('Replay minute', 'Tekrar dakikası')} /><span className="faint" style={{ fontSize: 12 }}>{clk(replay)}</span></div>
        </div>
        <div className="fr-card"><b>{t('Trades', 'İşlemler')}</b>{tradesTable(allTrades)}</div>
        {showBracket && <div className="o-modal-bg" onClick={() => setShowBracket(false)}><div className="mo-brmodal" onClick={(e) => e.stopPropagation()}>{Bracket}<button className="o-btn o-primary" onClick={() => setShowBracket(false)}>OK</button></div></div>}
      </div>
    );
  }
  function tradesTable(rows: { at: number; m: string; side: 'buy' | 'sell'; px: number; size: number; pnl: number }[]) {
    return rows.length === 0 ? <p className="faint" style={{ fontSize: 12 }}>{t('No trades yet', 'Henüz işlem yok')}</p> : <table className="o-rtable"><thead><tr><th>{t('Time', 'Zaman')}</th><th>{t('Market', 'Piyasa')}</th><th>{t('Side', 'Yön')}</th><th>{t('Price', 'Fiyat')}</th><th>{t('Size', 'Boyut')}</th><th>{t('Live PnL', 'Anlık K/Z')}</th></tr></thead>
      <tbody>{rows.slice(0, 40).map((r, i) => <tr key={i}><td>{clk(r.at)}</td><td style={{ whiteSpace: 'normal' }}>{r.m}<br /><small className="faint">{t('You', 'Siz')}</small></td><td className={r.side === 'buy' ? 'o-up' : 'o-down'}>{r.side === 'buy' ? t('BUY', 'AL') : t('SELL', 'SAT')}</td><td>{f2(r.px)}</td><td>{r.size}</td><td className={r.pnl >= 0 ? 'o-up' : 'o-down'}>{sgn(r.pnl)}</td></tr>)}</tbody></table>;
  }

  return (
    <div className="fr-game mo-game">
      {toast && <div className="mo-toast" role="status">🎯 {toast}</div>}
      <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onReset}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
      <div className="fr-head"><div><h3>The Marble Olympics</h3><small>{A.name} vs {B.name}</small></div><div className="mo-hchips"><span className="mo-clk">{clk(minute)}</span><span className={livePnl >= 0 ? 'mo-pnl' : 'mo-pnl neg'}>{sgn(livePnl)}</span><button className="o-btn fr-ghost sm" onClick={() => setShowBracket(true)}>{t('Bracket', 'Eşleşmeler')}</button><button className={`o-btn sm mo-pause ${paused ? 'on' : ''}`} onClick={() => setPaused(!paused)}>{paused ? t('Resume', 'Devam') : t('Pause', 'Duraklat')}</button></div></div>
      <div className="mo-grid">
        <div className="mo-left">
          <div className="fr-card mo-pitchwrap"><div className="mo-clock"><b>{clk(minute)}</b><small>/ 90:00</small></div><div className="o-track"><div className="o-fill" style={{ width: `${(100 * minute) / 90}%` }} /></div>
            <div className="mo-pitch"><i className="mo-goal o" /><div className="mo-teams"><b>{A.name}</b><span>vs</span><b>{B.name}</b></div>
              <div className="mo-sides">{[0, 1].map((k) => <div key={k}><div><i className="mo-b o" /><b>{sc.o[k]}</b>{marbles(sc.o[k], 'o')}</div><div><i className="mo-b r" /><b>{sc.r[k]}</b>{marbles(sc.r[k], 'r')}</div></div>)}</div><i className="mo-goal r" /></div></div>
          <div className={`mo-banner ${banner ? 'goal' : ''}`}>{paused ? t('Paused — trading is disabled', 'Duraklatıldı — işlem kapalı') : banner ? `⚽ ${banner}` : t('Game is in progress', 'Oyun sürüyor')}</div>
          <div className="fr-card"><b>{t('Trades', 'İşlemler')}</b>{tradesTable(allTrades)}</div>
          <div className="fr-card"><b>{t('Live PnL', 'Anlık K/Z')}</b>{players.map((pl, i) => <div key={pl.name} className={`mo-lp ${pl.me ? 'me' : ''}`}><span>{i + 1}. {pl.name}</span><b className={pl.pnl >= 0 ? 'o-up' : 'o-down'}>{sgn(pl.pnl)}</b></div>)}</div>
        </div>
        <div className="mo-right">
          <div className="fr-card mo-main"><div className="mo-mh"><b>{t('Main Market', 'Ana Piyasa')}</b><small>{t('unlimited trades', 'sınırsız işlem')}</small></div><small className="faint">{t(`Settles at (${A.name} total) × (${B.name} total)`, `(${A.name} toplamı) × (${B.name} toplamı) üzerinden uzlaşır`)}</small>
            <div className="mo-q"><div className="bid"><small>{t('BID', 'ALIŞ')}</small><b>{f2(quote.bid)}</b></div><div className="ask"><small>{t('ASK', 'SATIŞ')}</small><b>{f2(quote.ask)}</b></div></div>
            <div className="mo-size"><span>{t('Size', 'Boyut')}</span>{[1, 5, 10].map((s) => <button key={s} className={size === s ? 'on' : ''} onClick={() => setSize(s)}>{s}×</button>)}</div>
            <div className="fr-btns"><button className="fr-sell" onClick={() => tradeMain('sell')} disabled={paused}>{t('SELL', 'SAT')} {size}× @ {f2(quote.bid)}</button><button className="fr-buy" onClick={() => tradeMain('buy')} disabled={paused}>{t('BUY', 'AL')} {size}× @ {f2(quote.ask)}</button></div>
            <div className="mo-pos"><span>{t('Position', 'Pozisyon')} <b>{pos}</b></span><span>PnL <b className={mainPnl(mid) >= 0 ? 'o-up' : 'o-down'}>{sgn(mainPnl(mid))}</b></span></div></div>
          <div className="fr-card mo-sides2"><div className="mo-mh"><b>{t('Side Bets', 'Yan Bahisler')}</b><small>{activeSides.length} {t('in this batch', 'bu partide')}</small><span className="grow" /><b>{activeSides.length ? `${Math.max(0, Math.ceil((Math.max(...activeSides.map((d) => d.until)) - nowMs) / 1000))}s` : ''}</b></div>
            <div className="o-track"><div className="o-fill" style={{ width: `${activeSides.length ? Math.max(0, (100 * (Math.max(...activeSides.map((d) => d.until)) - nowMs)) / 60000) : 0}%` }} /></div>
            <small className="faint">{t('One trade per bet, at your chosen size. A new batch lands every minute.', 'Her bahiste seçtiğiniz büyüklükte tek işlem. Her dakika yeni parti gelir.')}</small>
            <div className="mo-size"><span>{t('Size', 'Boyut')}</span>{[1, 5, 10].map((s) => <button key={s} className={sSize === s ? 'on' : ''} onClick={() => setSSize(s)}>{s}×</button>)}</div>
            {activeSides.length === 0 ? <p className="faint" style={{ fontSize: 12 }}>{t('The first batch lands shortly.', 'İlk parti birazdan gelir.')}</p> : activeSides.map((d) => { const fl = sfills.find((f) => f.def.id === d.id);
              return <div key={d.id} className="mo-sb"><small>{t(d.label[0], d.label[1])}</small><div><code>{d.expr}</code><b>{f2(d.px)}</b>{fl ? <span className="mo-done">{fl.side === 'buy' ? t('Bought', 'Alındı') : t('Sold', 'Satıldı')} {fl.size}× @ {f2(fl.px)}</span> : <><button className="mo-s" onClick={() => tradeSide(d, 'sell')} disabled={paused}>{t('SELL', 'SAT')} {sSize}×</button><button className="mo-bb" onClick={() => tradeSide(d, 'buy')} disabled={paused}>{t('BUY', 'AL')} {sSize}×</button></>}</div></div>; })}
          </div>
        </div>
      </div>
      {showBracket && <div className="o-modal-bg" onClick={() => setShowBracket(false)}><div className="mo-brmodal" onClick={(e) => e.stopPropagation()}>{Bracket}<button className="o-btn o-primary" onClick={() => setShowBracket(false)}>OK</button></div></div>}
    </div>
  );
}
