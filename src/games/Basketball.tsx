// Basketball Market Making Game — rebuilt to match tradinginterview.com's own game (archive runs 01–03):
// "Select Mode" (Easy: see P&L and expected values / Hard: hidden P&L during gameplay) and Start Test; the game:
// Q1 · Break · Q2 · Break · Q3 · Break · Q4 progress bar, game clock and Pause Game, Lions Stats (strength,
// 3PT / 2PT / FT precision, fitness), the court (scores, possession share, per-quarter 3PT / 2PT / FT made /
// attempted and possession), Tigers Stats, one market at a time with "Market closes in" (bid / ask, SELL / BUY
// one unit), the market's position panel, All Positions and All Trades (with market filters); the end: "Final
// Time - Game Finished", the game replay (speed, market at this time, P&L at this time, open risk), All Positions
// settled, P&L Over Time per market, Trading Edge per trade and the full trade log.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { gauss } from '../lib/util';
import { copy, expected, GLEN, KINDS, makeTeams, newGame, playTo, QLEN, quarterOf, settlesAt, startsAt, value, type BState, type BTeam, type Kind } from '../lib/bball';

type Mode = 'easy' | 'hard';
const QREAL = 80, BREAL = 15, SPEED = QLEN / QREAL; // real seconds per quarter / break
const SEG = [0, 80, 95, 175, 190, 270, 285, 365]; const TOTAL = 365; const WINDOW = 16; const LIMIT = 10;
const NAMES: Record<Kind, [string, string, string, string, string, string]> = {
  // short name EN/TR, title EN/TR, description EN/TR
  game: ['Game Total', 'Maç Toplamı', 'Total Score at Final Time', 'Maç Sonu Toplam Skor', 'Sum of both teams\u2019 final scores', 'İki takımın maç sonu skorlarının toplamı'],
  h1: ['First Half Total', 'İlk Yarı Toplamı', 'First Half Total Score', 'İlk Yarı Toplam Skor', 'Sum of both teams\u2019 points in Q1 and Q2', 'İki takımın Ç1 ve Ç2 sayılarının toplamı'],
  h2: ['Second Half Total', 'İkinci Yarı Toplamı', 'Second Half Total Score', 'İkinci Yarı Toplam Skor', 'Sum of both teams\u2019 points in Q3 and Q4', 'İki takımın Ç3 ve Ç4 sayılarının toplamı'],
  q1: ['Q1 Total', 'Ç1 Toplamı', 'Q1 Total Score', 'Ç1 Toplam Skor', 'Sum of both teams\u2019 points in Q1', 'İki takımın Ç1 sayılarının toplamı'],
  q2: ['Q2 Total', 'Ç2 Toplamı', 'Q2 Total Score', 'Ç2 Toplam Skor', 'Sum of both teams\u2019 points in Q2', 'İki takımın Ç2 sayılarının toplamı'],
  q3: ['Q3 Total', 'Ç3 Toplamı', 'Q3 Total Score', 'Ç3 Toplam Skor', 'Sum of both teams\u2019 points in Q3', 'İki takımın Ç3 sayılarının toplamı'],
  q4: ['Q4 Total', 'Ç4 Toplamı', 'Q4 Total Score', 'Ç4 Toplam Skor', 'Sum of both teams\u2019 points in Q4', 'İki takımın Ç4 sayılarının toplamı'],
  lions: ['Lions Total', 'Lions Toplamı', 'Lions Score at Final Time', 'Lions Maç Sonu Skoru', 'Lions\u2019 final score', 'Lions\'ın maç sonu skoru'],
  tigers: ['Tigers Total', 'Tigers Toplamı', 'Tigers Score at Final Time', 'Tigers Maç Sonu Skoru', 'Tigers\u2019 final score', 'Tigers\'ın maç sonu skoru'],
  diff: ['Absolute Difference', 'Mutlak Fark', 'Final Score Difference', 'Maç Sonu Skor Farkı', 'Absolute difference between teams at final time', 'Maç sonunda takımlar arasındaki mutlak fark'],
  lead: ['Biggest Lead', 'En Büyük Fark', 'Biggest Lead', 'En Büyük Fark', 'Largest lead held by either team during the game', 'Maç boyunca herhangi bir takımın en büyük önü'],
  shots: ['Total Shots', 'Toplam Şut', 'Total Shots Taken', 'Toplam Şut Denemesi', 'Shot attempts by both teams (3PT, 2PT and free throws)', 'İki takımın şut denemeleri (3 sayı, 2 sayı ve serbest atış)'],
};
const GROUP: Record<Kind, string> = { game: 'Game Total', h1: 'Half Total', h2: 'Half Total', q1: 'Quarter Total', q2: 'Quarter Total', q3: 'Quarter Total', q4: 'Quarter Total', lions: 'Team Total', tigers: 'Team Total', diff: 'Absolute Difference', lead: 'Biggest Lead', shots: 'Total Shots' };
const GROUPS: [string, string][] = [['Game Total', 'Maç Toplamı'], ['Half Total', 'Yarı Toplamı'], ['Quarter Total', 'Çeyrek Toplamı'], ['Team Total', 'Takım Toplamı'], ['Absolute Difference', 'Mutlak Fark'], ['Biggest Lead', 'En Büyük Fark'], ['Total Shots', 'Toplam Şut']];

/** Real seconds → game seconds (frozen during breaks). */
export function gameT(r: number) { for (let k = 0; k < 4; k++) { const s = SEG[2 * k], e = s + QREAL; if (r < e) return k * QLEN + Math.max(0, r - s) * SPEED; if (k < 3 && r < SEG[2 * k + 2]) return (k + 1) * QLEN; } return GLEN; }
const seg = (r: number) => { let i = 0; while (i < 6 && r >= SEG[i + 1]) i++; return Math.min(i, 6); };
const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
/** Clock shown in the game: quarter clock 12:00 → 0:00, break clock 2:00 → 0:00. */
const clockOf = (r: number) => { const i = seg(r); if (i % 2 === 0) return mmss(QLEN - (gameT(r) - (i / 2) * QLEN)); return mmss(120 * (1 - (r - SEG[i]) / BREAL)); };
const gameLabel = (r: number) => { const i = seg(r); if (r >= TOTAL) return 'Final'; return i % 2 === 0 ? `Q${i / 2 + 1} - ${clockOf(r)}` : `Break ${(i + 1) / 2} - ${clockOf(r)}`; };
const elapsedLabel = (r: number) => { const i = seg(r); const full = Math.floor(i / 2) * 14 * 60 + (i % 2 === 0 ? gameT(r) - (i / 2) * QLEN : 720 + ((r - SEG[i]) / BREAL) * 120); return mmss(r >= TOTAL ? 54 * 60 : full); };

interface Trade { r: number; wall: string; game: string; k: Kind; side: 'buy' | 'sell'; px: number; ev: number }
interface Pos { pos: number; avg: number; realized: number }
interface Snap { r: number; s: BState; ev: Record<Kind, number>; mkt: Kind | null }

export default function Basketball({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [mode, setMode] = useState<Mode | null>(() => loadPrefs<{ mode: Mode | null }>(`${gameId}.o`, { mode: null }).mode);
  const [run, setRun] = useState(0);
  if (!run) {
    return (
      <div className="fr-setup bb-setup">
        <b className="bb-selh">{t('Select Mode', 'Mod Seçin')}</b>
        <div className="bb-modes">
          {(['easy', 'hard'] as Mode[]).map((m) => <button key={m} className={`bb-mode ${mode === m ? 'on' : ''}`} data-key={m === 'easy' ? '1' : '2'} {...(!mode && m === 'easy' ? { 'data-enter': '1' } : {})} onClick={() => setMode(m)} aria-pressed={mode === m}><b>{m === 'easy' ? t('Easy Mode', 'Kolay Mod') : t('Hard Mode', 'Zor Mod')}</b><small>{m === 'easy' ? t('See P&L and expected values', 'K/Z ve beklenen değerleri görün') : t('Hidden P&L during gameplay', 'Oyun sırasında K/Z gizli')}</small></button>)}
        </div>
        <div className="fr-card bb-startbox"><button className="o-btn o-go" data-go="1" disabled={!mode} onClick={() => { savePrefs(`${gameId}.o`, { mode }); setRun(1); }}>▷ {t('Start Test', 'Testi Başlat')}</button><small>{mode ? (mode === 'easy' ? t('Easy mode: live P&L and expected values.', 'Kolay mod: canlı K/Z ve beklenen değerler.') : t('Hard mode: P&L is revealed at the final whistle.', 'Zor mod: K/Z maç sonunda açıklanır.')) : t('Select a mode to begin.', 'Başlamak için bir mod seçin.')}</small></div>
      </div>
    );
  }
  return <Game key={run} mode={mode ?? 'easy'} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}

function Game({ mode, onDone, onAgain }: { mode: Mode; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const t = useT(); const lang = t('en', 'tr');
  const N = (k: Kind, i: 0 | 2 | 4) => NAMES[k][i + (lang === 'tr' ? 1 : 0)];
  const teams = useMemo<[BTeam, BTeam]>(() => makeTeams(), []);
  const st = useRef<BState>(newGame());
  const [r, setR] = useState(0); const rRef = useRef(0);
  const [paused, setPaused] = useState(false);
  const [ev, setEv] = useState<Record<Kind, number>>(() => expected(st.current, teams));
  const [mkt, setMkt] = useState<{ k: Kind; open: number; close: number; bias: number; mid: number } | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [flash, setFlash] = useState<'buy' | 'sell' | null>(null);
  const [warn, setWarn] = useState('');
  const snaps = useRef<Snap[]>([]); const opened = useRef<Record<string, number>>({}); const reported = useRef(false);
  const over = r >= TOTAL;

  const pickMarket = (now: number, g: number): Kind | null => {
    const ok = KINDS.filter((k) => settlesAt(k) - g > 60 && (k === 'q1' ? g < 300 : true) && now + 4 < TOTAL);
    if (!ok.length) return null;
    const least = Math.min(...ok.map((k) => opened.current[k] ?? 0));
    const pool = ok.filter((k) => (opened.current[k] ?? 0) === least && (!startsAt(k) || g >= startsAt(k) - QLEN));
    const choose = (pool.length ? pool : ok)[Math.floor(Math.random() * (pool.length ? pool : ok).length)];
    opened.current[choose] = (opened.current[choose] ?? 0) + 1;
    return choose;
  };

  // the clock: 4 ticks a second, one market update and one snapshot each second
  useEffect(() => {
    if (over) return;
    let last = Date.now(); let acc = 0;
    const id = setInterval(() => {
      const now = Date.now(); const dt = (now - last) / 1000; last = now;
      if (paused) return;
      const nr = Math.min(TOTAL, rRef.current + dt); rRef.current = nr; setR(nr);
      playTo(st.current, teams, gameT(nr));
      acc += dt; if (acc < 1 && nr < TOTAL) return; acc = 0;
      const e = expected(st.current, teams, 220); setEv(e);
      const g = gameT(nr);
      setMkt((m) => {
        let cur = m;
        if (!cur || nr >= cur.close || settlesAt(cur.k) - g <= 30) { const k = pickMarket(nr, g); cur = k ? { k, open: nr, close: Math.min(TOTAL - 1, nr + WINDOW), bias: gauss() * Math.max(1, 0.04 * e[k]), mid: e[k] } : null; if (k) sfx.tick(); }
        if (!cur) return null;
        const target = e[cur.k] + cur.bias + gauss() * 0.2;
        return { ...cur, mid: Math.round((cur.mid * 0.55 + target * 0.45) * 10) / 10 };
      });
      snaps.current.push({ r: nr, s: copy(st.current), ev: e, mkt: null });
      if (nr >= TOTAL) { setMkt(null); sfx.end(); }
    }, 250);
    return () => clearInterval(id);
  }, [paused, over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (snaps.current.length) snaps.current[snaps.current.length - 1].mkt = mkt?.k ?? null; }, [mkt]);

  const book = (list: Trade[], upto = Infinity) => {
    const P = {} as Record<Kind, Pos>;
    for (const x of list) {
      if (x.r > upto) continue;
      const p = (P[x.k] ??= { pos: 0, avg: 0, realized: 0 }); const d = x.side === 'buy' ? 1 : -1;
      if (p.pos === 0 || Math.sign(p.pos) === d) { p.avg = (p.avg * Math.abs(p.pos) + x.px) / (Math.abs(p.pos) + 1); p.pos += d; }
      else { p.realized += (x.px - p.avg) * -d; p.pos += d; if (p.pos === 0) p.avg = 0; }
    }
    return P;
  };
  const positions = book(trades);
  const settled = (k: Kind, at = r) => gameT(at) >= settlesAt(k) || at >= TOTAL;
  const vOf = (k: Kind, s: BState, e: Record<Kind, number>, at: number) => (gameT(at) >= settlesAt(k) || at >= TOTAL ? value(k, s) : e[k]);
  const pnlOf = (k: Kind, p: Pos, v: number) => p.realized + (v - p.avg) * p.pos;
  const totalPnl = (P: Record<Kind, Pos>, s: BState, e: Record<Kind, number>, at: number) => (Object.keys(P) as Kind[]).reduce((a, k) => a + pnlOf(k, P[k], vOf(k, s, e, at)), 0);

  const trade = (side: 'buy' | 'sell') => {
    if (!mkt || paused || over) return;
    const p = positions[mkt.k]?.pos ?? 0;
    if ((side === 'buy' && p >= LIMIT) || (side === 'sell' && p <= -LIMIT)) { setWarn(t(`Position limit is ±${LIMIT} lots per market.`, `Piyasa başına pozisyon sınırı ±${LIMIT} lot.`)); setTimeout(() => setWarn(''), 1800); return; }
    const px = side === 'buy' ? mkt.mid + 0.5 : mkt.mid - 0.5;
    setTrades((x) => [...x, { r, wall: new Date().toLocaleTimeString('en-GB'), game: gameLabel(r), k: mkt.k, side, px: Math.round(px * 10) / 10, ev: ev[mkt.k] }]);
    sfx.fill(); setFlash(side); setTimeout(() => setFlash(null), 400);
  };
  const final = useMemo(() => (over ? totalPnl(positions, st.current, ev, TOTAL) : 0), [over, trades.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score: Math.round(final * 100) / 100, label: mode === 'easy' ? 'Easy' : 'Hard', detail: `Lions ${st.current.score[0]} – Tigers ${st.current.score[1]} · ${trades.length} trades · ${Object.keys(positions).length} markets` }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // ----- review state (replay) -----
  const [rep, setRep] = useState(TOTAL); const [playing, setPlaying] = useState(false); const [speed, setSpeed] = useState(2);
  const [chartK, setChartK] = useState<'all' | Kind>('all'); const [chip, setChip] = useState('All');
  useEffect(() => { if (!playing) return; const id = setInterval(() => setRep((x) => { const v = Math.min(TOTAL, x + speed); if (v >= TOTAL) setPlaying(false); return v; }), 250); return () => clearInterval(id); }, [playing, speed]);
  const snapAt = (at: number) => { const a = snaps.current; let lo = 0; for (let i = 0; i < a.length; i++) if (a[i].r <= at + 1e-6) lo = i; return a[lo] ?? { r: 0, s: newGame(), ev, mkt: null }; };
  const view = over ? snapAt(rep) : { r, s: st.current, ev, mkt: mkt?.k ?? null };
  const at = over ? rep : r;
  const P = over ? book(trades, rep) : positions;
  const hide = mode === 'hard' && !over;
  const H = t('Hidden', 'Gizli');
  const sgn = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
  const s = view.s; const q = quarterOf(Math.min(GLEN - 1, gameT(at))); const sg = seg(at);

  const Stats = ({ i }: { i: 0 | 1 }) => { const tm = teams[i]; const rows: [string, number, boolean][] = [[t('Strength', 'Güç'), tm.str, false], [t('3PT Precision', '3 Sayı İsabeti'), tm.p3, false], [t('2PT Precision', '2 Sayı İsabeti'), tm.p2, false], [t('FT Precision', 'Serbest Atış İsabeti'), tm.pft, false], [t('Fitness', 'Kondisyon'), s.fit[i] / 100, true]];
    return <div className="fr-card bb-stats"><b>{tm.name} {t('Stats', 'İstatistikleri')}</b>{rows.map(([l, v, fit], k) => <div key={k} className={`bb-bar ${fit ? 'fit' : ''}`}><small>{l}</small><div><i style={{ width: `${Math.round(v * 100)}%` }} /></div><b>{Math.round(v * 100)}%</b></div>)}</div>; };
  const possShare = (i: 0 | 1) => { const a = s.q.reduce((x, l) => x + l[i].poss, 0), b = s.q.reduce((x, l) => x + l[0].poss + l[1].poss, 0); return b ? Math.round((100 * a) / b) : 50; };
  const Half = ({ i }: { i: 0 | 1 }) => <div className="bb-half">
    <div className="bb-score"><span>{teams[i].name}</span><b>{s.score[i]}</b></div>
    <div className="bb-poss"><i style={{ width: `${possShare(i)}%` }}>{possShare(i)}%</i></div>
    <table className="bb-tab"><thead><tr><th /><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th></tr></thead><tbody>
      {([['3PT', 'm3', 'a3'], ['2PT', 'm2', 'a2'], ['FT', 'mft', 'aft']] as const).map(([lb, m, a]) => <tr key={lb}><th>{lb}:</th>{s.q.map((l, k) => <td key={k} className={k === q && sg % 2 === 0 && at < TOTAL ? 'cur' : ''}>{l[i][m]}/{l[i][a]}</td>)}</tr>)}
      <tr className="bb-pr"><th>Poss:</th>{s.q.map((l, k) => { const tt = l[0].poss + l[1].poss; return <td key={k} className={k === q && sg % 2 === 0 && at < TOTAL ? 'cur' : ''}>{tt ? Math.round((100 * l[i].poss) / tt) : 50}%</td>; })}</tr></tbody></table>
  </div>;
  const Court = <div className="bb-court"><Half i={0} /><span className="bb-circle" /><Half i={1} /></div>;
  const Phases = <div className="bb-phases">{['Q1', 'Break', 'Q2', 'Break', 'Q3', 'Break', 'Q4'].map((x, i) => <span key={i} className={i < sg || at >= TOTAL ? 'done' : i === sg ? 'on' : ''}>{x === 'Break' ? t('Break', 'Ara') : x}</span>)}</div>;

  const traded = KINDS.filter((k) => P[k]);
  const statusOf = (k: Kind) => (settled(k, at) ? t('Settled', 'Uzlaştı') : !over && mkt?.k === k ? t('Open', 'Açık') : t('Closed', 'Kapandı'));
  const Positions = <div className="fr-card"><div className="bb-ph"><b>{t('All Positions', 'Tüm Pozisyonlar')}</b>{over && <span className="bb-live">● {rep >= TOTAL ? t('LIVE AT FINAL', 'MAÇ SONU') : `LIVE AT ${gameLabel(rep).toUpperCase()}`}</span>}</div>
    {traded.length === 0 ? <p className="faint" style={{ fontSize: 12 }}>{t('No positions yet.', 'Henüz pozisyon yok.')}</p> : <div className="bb-tl"><table className="o-rtable bb-pt"><thead><tr><th>{t('Market', 'Piyasa')}</th><th>{t('Open Position', 'Açık Pozisyon')}</th><th>{t('Avg Price Open Positions', 'Açık Pozisyon Ort. Fiyatı')}</th><th>{t('(Expected) Value', '(Beklenen) Değer')}</th><th>{t('Total P&L', 'Toplam K/Z')}</th><th>{t('Status', 'Durum')}</th></tr></thead>
      <tbody>{traded.map((k) => { const p = P[k]; const v = vOf(k, view.s, view.ev, at); const pl = pnlOf(k, p, v); return <tr key={k}><td>{N(k, 0)}</td><td>{p.pos}</td><td>{hide ? H : p.pos ? p.avg.toFixed(2) : '-'}</td><td>{hide ? H : v.toFixed(1)}</td><td className={hide ? 'faint' : pl >= 0 ? 'o-up' : 'o-down'}>{hide ? H : sgn(pl)}</td><td><span className={`bb-st ${settled(k, at) ? 's' : statusOf(k) === t('Open', 'Açık') ? 'o' : 'c'}`}>{statusOf(k)}</span></td></tr>; })}</tbody></table></div>}
    {over && <small className="faint bb-note">{t('Follows the replay: only the markets you had traded by that point, priced at the value they had then.', 'Tekrarı izler: yalnızca o ana kadar işlem yaptığınız piyasalar, o andaki değerleriyle.')}</small>}</div>;
  const shownTrades = trades.filter((x) => (chip === 'All' || GROUP[x.k] === chip) && (!over || x.r <= rep)).slice().reverse();
  const Trades = <div className="fr-card"><b className="bb-c">{t('All Trades', 'Tüm İşlemler')}</b>
    <div className="bb-chips">{[['All', 'Tümü'] as [string, string], ...GROUPS].map(([g, gt]) => <button key={g} className={chip === g ? 'on' : ''} onClick={() => setChip(g)}>{t(g, gt)}</button>)}</div>
    {shownTrades.length === 0 ? <p className="faint" style={{ fontSize: 12 }}>{t('No trades yet.', 'Henüz işlem yok.')}</p> : <div className="bb-tl"><table className="o-rtable"><thead><tr><th>{t('Time', 'Saat')}</th><th>{t('Game Time', 'Oyun Zamanı')}</th><th>{t('Market', 'Piyasa')}</th><th>{t('Side', 'Yön')}</th><th>{t('Price', 'Fiyat')}</th><th>{t('(Expected) Value', '(Beklenen) Değer')}</th><th>P&L</th></tr></thead>
      <tbody>{shownTrades.slice(0, 400).map((x, i) => { const v = vOf(x.k, view.s, view.ev, at); const pl = (v - x.px) * (x.side === 'buy' ? 1 : -1); return <tr key={i}><td>{x.wall}</td><td>{x.game}</td><td>{N(x.k, 0)}</td><td className={x.side === 'buy' ? 'o-up' : 'o-down'}><b>{x.side === 'buy' ? t('BUY', 'AL') : t('SELL', 'SAT')}</b></td><td>{x.px.toFixed(1)}</td><td>{hide ? H : x.ev.toFixed(1)}</td><td className={hide ? 'faint' : pl >= 0 ? 'o-up' : 'o-down'}>{hide ? H : sgn(pl)}</td></tr>; })}</tbody></table></div>}</div>;

  if (over) {
    const snapMkt = view.mkt; const Pr = book(trades, rep);
    const risk = (Object.keys(Pr) as Kind[]).filter((k) => !settled(k, rep)).reduce((a, k) => a + Math.abs(Pr[k].pos), 0);
    // P&L over time from the snapshots, for all markets or one
    const series = snaps.current.map((x) => { const B = book(trades, x.r); const ks = chartK === 'all' ? (Object.keys(B) as Kind[]) : B[chartK] ? [chartK] : []; return { r: x.r, v: ks.reduce((a, k) => a + pnlOf(k, B[k], vOf(k, x.s, x.ev, x.r)), 0) }; });
    const lo = Math.min(0, ...series.map((x) => x.v)), hi = Math.max(1, ...series.map((x) => x.v));
    const X = (rr: number) => 44 + (rr / TOTAL) * 400, Y = (v: number) => 176 - ((v - lo) / (hi - lo)) * 160;
    const edges = trades.map((x) => ({ k: x.k, e: (x.ev - x.px) * (x.side === 'buy' ? 1 : -1) })).filter((x) => chartK === 'all' || x.k === chartK);
    const emax = Math.max(1, ...edges.map((x) => Math.abs(x.e)));
    return (
      <div className="fr-game bb-game">
        {Phases}
        <h2 className="bb-final">{t('Final Time - Game Finished', 'Maç Sonu - Oyun Bitti')}</h2>
        <div className="fr-card bb-replay">
          <div className="bb-rr"><b>{t('Game Replay', 'Maç Tekrarı')}</b><button className="bb-play" onClick={() => { if (rep >= TOTAL) setRep(0); setPlaying(!playing); }} aria-label={playing ? t('Pause', 'Duraklat') : t('Play', 'Oynat')}>{playing ? '❚❚' : '▶'}</button>
            <input type="range" min={0} max={TOTAL} step={1} value={rep} onChange={(e) => { setPlaying(false); setRep(+e.target.value); }} aria-label={t('Replay time', 'Tekrar zamanı')} />
            <small>{rep >= TOTAL ? 'Final' : gameLabel(rep)} / {elapsedLabel(rep)}</small>
            <select className="o-select" value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label={t('Replay speed', 'Tekrar hızı')}>{[1, 2, 4, 8].map((x) => <option key={x} value={x}>{x}x</option>)}</select>
            <span className="bb-mat"><small>{t('Market at this time:', 'Bu andaki piyasa:')}</small><b>{snapMkt ? N(snapMkt, 0) : '-'}</b></span></div>
          <div className="bb-rr2"><span><small>{t('P&L at this time:', 'Bu andaki K/Z:')}</small><b className={totalPnl(Pr, view.s, view.ev, rep) >= 0 ? 'o-up' : 'o-down'}>{totalPnl(Pr, view.s, view.ev, rep).toFixed(2)}</b></span><span><small>{t('Open risk:', 'Açık risk:')}</small><b>{risk} {t('lots', 'lot')}</b></span><span className="grow" /><b className={final >= 0 ? 'o-up' : 'o-down'}>{t('Total P&L', 'Toplam K/Z')} {sgn(final)}</b><button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button></div>
        </div>
        <div className="bb-grid"><div className="bb-left"><Stats i={0} />{Court}<Stats i={1} /></div>
          <div className="bb-right">{Positions}
            <div className="fr-card bb-charts"><div className="bb-ph"><b>{t('P&L Over Time', 'Zaman İçinde K/Z')}</b><select className="o-select" value={chartK} onChange={(e) => setChartK(e.target.value as 'all' | Kind)} aria-label={t('Market', 'Piyasa')}><option value="all">{t('All Markets (Total)', 'Tüm Piyasalar (Toplam)')}</option>{KINDS.filter((k) => positions[k]).map((k) => <option key={k} value={k}>{N(k, 0)}</option>)}</select></div>
              <svg viewBox="0 0 460 190" className="mo-chart" role="img" aria-label={t('P&L over time chart', 'Zaman içinde K/Z grafiği')}><line x1={44} x2={444} y1={Y(0)} y2={Y(0)} stroke="var(--line)" />{[lo, hi].map((v, i) => <text key={i} x={38} y={Y(v) + 3} fontSize="10" textAnchor="end" fill="var(--muted)">{v.toFixed(1)}</text>)}
                {SEG.slice(1, 7).map((x, i) => <line key={i} x1={X(x)} x2={X(x)} y1={14} y2={178} stroke="var(--line)" strokeDasharray="2 3" />)}
                <polyline fill="none" stroke="var(--o-navy)" strokeWidth="2" points={series.map((x) => `${X(x.r)},${Y(x.v)}`).join(' ')} /><line x1={X(rep)} x2={X(rep)} y1={14} y2={178} stroke="var(--muted)" />
                {['Q1', 'Q2', 'Q3', 'Q4'].map((x, i) => <text key={x} x={X(SEG[2 * i] + 40)} y={188} fontSize="10" textAnchor="middle" fill="var(--muted)">{x}</text>)}</svg>
              <div className="bb-ph"><b>{t('Trading Edge', 'İşlem Avantajı')}</b><small className="faint">{t('Expected value at the trade minus the price paid (buys) or plus the price received (sells), per trade', 'Her işlemde: işlem anındaki beklenen değer eksi ödenen fiyat (alış) ya da alınan fiyat eksi beklenen değer (satış)')}</small></div>
              <svg viewBox="0 0 460 130" className="mo-chart" role="img" aria-label={t('Trading edge per trade', 'İşlem başına avantaj')}><line x1={10} x2={450} y1={65} y2={65} stroke="var(--line)" />{edges.map((x, i) => { const w = Math.max(1, 440 / Math.max(1, edges.length) - 1); const h = (Math.abs(x.e) / emax) * 58; return <rect key={i} x={10 + i * (440 / Math.max(1, edges.length))} y={x.e >= 0 ? 65 - h : 65} width={w} height={h} fill={x.e >= 0 ? 'var(--o-buy)' : 'var(--o-sell)'} />; })}</svg>
              <small className="faint">{t(`Average edge ${edges.length ? (edges.reduce((a, x) => a + x.e, 0) / edges.length).toFixed(2) : '0.00'} per trade over ${edges.length} trades.`, `${edges.length} işlemde işlem başına ortalama avantaj ${edges.length ? (edges.reduce((a, x) => a + x.e, 0) / edges.length).toFixed(2) : '0.00'}.`)}</small></div>
          </div></div>
        {Trades}
      </div>
    );
  }

  const mp = mkt ? P[mkt.k] : undefined;
  const others = (Object.keys(P) as Kind[]).filter((k) => k !== mkt?.k).reduce((a, k) => a + pnlOf(k, P[k], vOf(k, s, ev, r)), 0);
  const unreal = mkt && mp ? (ev[mkt.k] - mp.avg) * mp.pos : 0;
  const totalNow = totalPnl(P, s, ev, r);
  return (
    <div className="fr-game bb-game">
      {Phases}
      <div className="bb-clock"><b>{clockOf(r)}</b><button className="o-btn o-primary sm" onClick={() => setPaused(!paused)}>{paused ? t('Resume Game', 'Oyuna Devam') : t('Pause Game', 'Oyunu Duraklat')}</button>{paused && <small className="faint">{t('Paused — the clock and the market are frozen.', 'Duraklatıldı — saat ve piyasa durdu.')}</small>}</div>
      <div className="bb-grid"><div className="bb-left"><Stats i={0} />{Court}<Stats i={1} /></div>
        <div className="bb-right">
          <div className="fr-card bb-mkt">{mkt ? <>
            <h3>{N(mkt.k, 2)}</h3><small>{N(mkt.k, 4)}</small><div className="bb-closes">{t('Market closes in', 'Piyasa kapanıyor')}: {Math.max(0, Math.ceil(mkt.close - r))}s</div>
            <div className="bb-q"><div><small>{t('BID', 'ALIŞ')}</small><b className="o-down">{(mkt.mid - 0.5).toFixed(1)}</b><button className={`fr-sell ${flash === 'sell' ? 'hit' : ''}`} onClick={() => trade('sell')} disabled={paused}>{t('SELL', 'SAT')}</button></div>
              <div><small>{t('ASK', 'SATIŞ')}</small><b className="o-up">{(mkt.mid + 0.5).toFixed(1)}</b><button className={`fr-buy ${flash === 'buy' ? 'hit' : ''}`} onClick={() => trade('buy')} disabled={paused}>{t('BUY', 'AL')}</button></div></div>
            {warn && <div className="bb-warn" role="status">{warn}</div>}
            <div className="bb-posbox"><small className="bb-pt2">{N(mkt.k, 0)} {t('Position', 'Pozisyonu')}</small>
              <div className="bb-p3"><span><small>{t('Position', 'Pozisyon')}</small><b>{mp?.pos ?? 0}</b></span><span><small>{t('Avg Price Open Positions', 'Açık Pozisyon Ort. Fiyatı')}</small><b>{hide ? H : mp?.pos ? mp.avg.toFixed(2) : '-'}</b></span><span><small>{t('Unrealized P&L', 'Gerçekleşmemiş K/Z')}</small><b className={hide ? 'faint' : unreal >= 0 ? 'o-up' : 'o-down'}>{hide ? H : sgn(unreal)}</b></span></div>
              <div className="bb-p3 bb-boxes"><span><small>{t('Realized P&L', 'Gerçekleşen K/Z')}</small><b className={hide ? 'faint' : ''}>{hide ? H : sgn(mp?.realized ?? 0)}</b></span><span><small>{t('Total P&L Other Markets', 'Diğer Piyasalar Toplam K/Z')}</small><b className={hide ? 'faint' : ''}>{hide ? H : sgn(others)}</b></span><span><small>{t('Total P&L', 'Toplam K/Z')}</small><b className={hide ? 'faint' : totalNow >= 0 ? 'o-up' : 'o-down'}>{hide ? H : sgn(totalNow)}</b></span></div>
              {mode === 'easy' && <small className="faint bb-ev">{t('Expected value now', 'Şu anki beklenen değer')}: <b>{ev[mkt.k].toFixed(1)}</b></small>}</div>
          </> : <p className="faint">{r < 1 ? t('Tip-off — the first market opens in a moment.', 'Başlama atışı — ilk piyasa birazdan açılıyor.') : t('No market open right now.', 'Şu anda açık piyasa yok.')}</p>}</div>
          {Positions}
        </div></div>
      {Trades}
    </div>
  );
}
