/** @jsxImportSource ../mathjsx */
// Cards Market Making Game: a market on the sum of face-down cards from a depleting deck.
// Take a side, watch the brief reveal, then book your own P&L from memory.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { type Card, deck, rankLabel, rankVal } from '../lib/cards';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { chance, clamp, fmt, gauss, parseNum, pick, randInt, round, shuffle, signed } from '../lib/util';
import { Check, Field, NumBox, PlayingCard, Quote, ResultScreen, Seg, Tiles } from '../ui/kit';
import { useMode } from '../lib/mode';
import { ModeNote } from '../ui/train';
import { Blotter, TradeAnalysis, type TradeRow } from '../ui/trades';

type Preset = 'easy' | 'medium' | 'hard' | 'custom';
interface Prefs { preset: Preset; n: number; rounds: number; events: boolean; aceHigh: boolean; revealSec: number; hint: boolean }
const PRESETS: Record<Exclude<Preset, 'custom'>, Omit<Prefs, 'preset' | 'aceHigh' | 'revealSec' | 'hint'>> = {
  easy: { n: 3, rounds: 5, events: false }, medium: { n: 3, rounds: 7, events: true }, hard: { n: 5, rounds: 9, events: true },
};

export interface MktEvent { kind: 'override' | 'blackNeg' | 'evenOnly' | 'minX' | 'noRange'; r?: number; x?: number; a?: number; b?: number; en: string; tr: string }
export function makeEvent(aceHigh: boolean): MktEvent {
  const k = pick(['override', 'blackNeg', 'evenOnly', 'minX', 'noRange'] as const);
  if (k === 'override') { const r = pick([11, 12, 13, 14]); const x = pick([0, 1, 3, 5, 20, 25]); return { kind: k, r, x, en: `Every ${rankLabel(r)} is worth ${x} this round`, tr: `Bu tur her ${rankLabel(r)} ${x} değerinde` }; }
  if (k === 'blackNeg') return { kind: k, en: 'Black face cards (J, Q, K of ♠ ♣) count negative', tr: 'Siyah resimli kartlar (♠ ♣ J, Q, K) negatif sayılır' };
  if (k === 'evenOnly') return { kind: k, en: 'Only even-valued cards count; odd ones are worth 0', tr: 'Sadece çift değerli kartlar sayılır; tekler 0' };
  if (k === 'minX') { const x = pick([5, 6, 7, 8]); return { kind: k, x, en: `Only cards worth ${x} or more count; the rest are 0`, tr: `Sadece ${x} ve üstü kartlar sayılır; diğerleri 0` }; }
  const a = randInt(2, 6), b = a + randInt(2, 4);
  void aceHigh;
  return { kind: 'noRange', a, b, en: `Cards ${a}–${b} are worth 0 this round`, tr: `Bu tur ${a}–${b} arası kartlar 0 değerinde` };
}
export function cardValue(c: Card, aceHigh: boolean, ev: MktEvent | null): number {
  const base = rankVal(c, aceHigh);
  if (!ev) return base;
  switch (ev.kind) {
    case 'override': return c.r === ev.r ? ev.x! : base;
    case 'blackNeg': return c.r >= 11 && c.r <= 13 && (c.s === 0 || c.s === 3) ? -base : base;
    case 'evenOnly': return base % 2 === 0 ? base : 0;
    case 'minX': return base >= ev.x! ? base : 0;
    case 'noRange': return base >= ev.a! && base <= ev.b! ? 0 : base;
  }
}
/** Value of seeing the first card before a forced trade (per lot): E[best edge after] − best edge now. */
export function valueOfFirstCard(rem: Card[], n: number, bid: number, ask: number, val: (c: Card) => number): number {
  const vals = rem.map(val); const S = vals.reduce((a, b) => a + b, 0); const N = vals.length;
  const mu = (n * S) / N;
  const blind = Math.max(mu - ask, bid - mu);
  let tot = 0;
  for (const v of vals) { const rest = ((S - v) / (N - 1)) * (n - 1); const x = v + rest; tot += Math.max(x - ask, bid - x); }
  return tot / N - blind;
}

/** P&L of one round: BUY pays the ask, SELL receives the bid, PASS changes nothing. Settled at the card sum. */
export function cardsPnl(side: 'buy' | 'sell' | 'pass', bid: number, ask: number, actual: number, size: number): number {
  return side === 'buy' ? (actual - ask) * size : side === 'sell' ? (bid - actual) * size : 0;
}

interface RoundLog { cards: Card[]; ev: MktEvent | null; bid: number; ask: number; fair: number; side: 'buy' | 'sell' | 'pass'; size: number; actual: number; pnl: number; said: number | null; booked: number }

export default function CardsMM({ gameId, onFinish }: GameProps) {
  const t = useT();
  const mode = useMode();
  const [p, setP] = useState<Prefs>(() => loadPrefs(gameId, { preset: 'easy', n: 3, rounds: 5, events: false, aceHigh: true, revealSec: 3, hint: false } as Prefs));
  const [run, setRun] = useState(0);
  const setPreset = (pr: Preset) => setP(pr === 'custom' ? { ...p, preset: pr } : { ...p, preset: pr, ...PRESETS[pr] });
  if (!run) {
    return (
      <div className="col" style={{ maxWidth: 760 }}><ModeNote extra={mode === 'coach' ? <span>{t('Here: fair value shown before each trade, live blotter with edge and P&L.', 'Burada: her işlemden önce adil değer, avantaj ve K/Z ile canlı işlem defteri.')}</span> : mode === 'reference' ? <span>{t('Here: no EV hint, P&L from memory as in the original.', 'Burada: BD ipucu yok, orijinaldeki gibi K/Z hafızadan.')}</span> : undefined} />
      <div className="panel col">
        <div className="panel-h">{t('Setup', 'Ayarlar')}</div>
        <Field label={t('Difficulty', 'Zorluk')}><Seg value={p.preset} options={[{ v: 'easy', label: t('Easy', 'Kolay') }, { v: 'medium', label: t('Medium', 'Orta') }, { v: 'hard', label: t('Hard', 'Zor') }, { v: 'custom', label: t('Custom', 'Özel') }]} onChange={setPreset} /></Field>
        <p className="muted">{p.n} {t('cards', 'kart')} · {p.rounds} {t('rounds', 'tur')} · {p.events ? t('market events on', 'piyasa olayları açık') : t('no events', 'olay yok')}</p>
        {p.preset === 'custom' && (
          <div className="grid2">
            <Field label={`${t('Cards per round', 'Tur başına kart')}: ${p.n}`}><input type="range" min={2} max={6} value={p.n} onChange={(e) => setP({ ...p, n: +e.target.value })} style={{ width: '100%' }} /></Field>
            <Field label={`${t('Rounds', 'Tur')}: ${p.rounds}`}><input type="range" min={3} max={12} value={p.rounds} onChange={(e) => setP({ ...p, rounds: +e.target.value })} style={{ width: '100%' }} /></Field>
            <Check checked={p.events} onChange={(b) => setP({ ...p, events: b })}>{t('Market events', 'Piyasa olayları')}</Check>
          </div>
        )}
        <div className="grid2">
          <Field label={t('Ace', 'As')}><Seg value={p.aceHigh} options={[{ v: true, label: t('High = 14', 'Yüksek = 14') }, { v: false, label: t('Low = 1', 'Düşük = 1') }]} onChange={(v) => setP({ ...p, aceHigh: v })} /><span className="faint" data-plain="1" style={{ fontSize: 12 }}>{p.aceHigh ? t('Full-deck average card: 8 (values 2–14)', 'Tam destede ortalama kart: 8 (değerler 2–14)') : t('Full-deck average card: 7 (values 1–13)', 'Tam destede ortalama kart: 7 (değerler 1–13)')}</span></Field>
          <Field label={`${t('Reveal time', 'Gösterim süresi')}: ${p.revealSec}s`}><input type="range" min={1} max={8} value={p.revealSec} onChange={(e) => setP({ ...p, revealSec: +e.target.value })} style={{ width: '100%' }} /></Field>
        </div>
        {mode === 'custom' && <Check checked={p.hint} onChange={(b) => setP({ ...p, hint: b })}>{t('Show EV hint (practice)', 'BD ipucunu göster (pratik)')}</Check>}
        <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, p); setRun(1); }}>{t('Start', 'Başla')}</button></div>
      </div></div>
    );
  }
  return <Game key={run} p={mode === 'coach' ? { ...p, hint: true } : mode === 'reference' ? { ...p, hint: false } : p} coach={mode === 'coach'} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

function Game({ p, coach, onDone, onAgain, onSetup }: { p: Prefs; coach?: boolean; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const t = useT();
  const [rem, setRem] = useState<Card[]>(() => shuffle(deck()));
  const [balance, setBalance] = useState(500);
  const [logs, setLogs] = useState<RoundLog[]>([]);
  const [phase, setPhase] = useState<'voi' | 'trade' | 'reveal' | 'pnl' | 'final' | 'done'>(p.n >= 3 && p.events ? 'voi' : 'trade');
  const [size, setSize] = useState('1');
  const [ans, setAns] = useState('');
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const [cur, setCur] = useState<RoundLog | null>(null);
  const [reshuffled, setReshuffled] = useState(false);
  const [bonus, setBonus] = useState({ voi: 0, final: 0 });
  const reported = useRef(false);

  const maxSize = Math.max(1, Math.floor(balance / 55));
  // ---- set up the current round's market ----
  const roundIdx = logs.length;
  const market = useMemo(() => {
    let pool = rem;
    let resh = false;
    if (pool.length < p.n) { pool = shuffle(deck()); resh = true; }
    const ev = p.events && chance(0.55) ? makeEvent(p.aceHigh) : null;
    const val = (c: Card) => cardValue(c, p.aceHigh, ev);
    const vals = pool.map(val); const N = vals.length; const m = vals.reduce((a, b) => a + b, 0) / N;
    const sd = Math.sqrt(vals.reduce((a, v) => a + (v - m) ** 2, 0) / N);
    const fair = p.n * m;
    const off = chance(0.3) ? gauss() * 0.4 : (chance(0.5) ? 1 : -1) * (0.25 + Math.random() * 0.6) * sd * Math.sqrt(p.n);
    const mid = Math.round(fair + off);
    const half = p.n >= 5 ? 2 : 1;
    return { pool, resh, ev, fair, bid: mid - half, ask: mid + half };
  }, [roundIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (market.resh) { setRem(market.pool); setReshuffled(true); } }, [market]);

  const voiAnswer = useMemo(() => valueOfFirstCard(market.pool, p.n, market.bid, market.ask, (c) => cardValue(c, p.aceHigh, market.ev)), [market, p]);

  const trade = (side: 'buy' | 'sell' | 'pass') => {
    const sz = side === 'pass' ? 0 : clamp(Math.round(parseNum(size) ?? 1), 1, maxSize);
    const cards = market.pool.slice(0, p.n);
    setRem(market.pool.slice(p.n));
    const actual = cards.reduce((s, c) => s + cardValue(c, p.aceHigh, market.ev), 0);
    const pnl = cardsPnl(side, market.bid, market.ask, actual, sz);
    setCur({ cards, ev: market.ev, bid: market.bid, ask: market.ask, fair: market.fair, side, size: sz, actual, pnl, said: null, booked: 0 });
    setPhase('reveal'); setMsg(null); setReshuffled(false);
    sfx.fill();
    setTimeout(() => setPhase(side === 'pass' ? 'pnl' : 'pnl'), p.revealSec * 1000);
  };

  const book = (skipQ: boolean) => {
    if (!cur) return;
    let booked = 0; let said: number | null = null;
    if (cur.side !== 'pass' && !skipQ) {
      said = parseNum(ans);
      const ok = said !== null && Math.abs(said - cur.pnl) < 1e-9;
      if (cur.pnl > 0) booked = ok ? cur.pnl : 0;
      else if (cur.pnl < 0) booked = ok ? cur.pnl : 2 * cur.pnl;
      else booked = 0;
      setMsg(ok ? { text: t(`Correct: ${signed(cur.pnl)} booked.`, `Doğru: ${signed(cur.pnl)} yazıldı.`), tone: 'good' } : { text: t(`Wrong: the P&L was ${signed(cur.pnl)}. ${cur.pnl < 0 ? 'A missed loss costs double.' : cur.pnl > 0 ? 'The profit is lost.' : ''}`, `Yanlış: K/Z ${signed(cur.pnl)} idi. ${cur.pnl < 0 ? 'Yanlış zarar iki kat yazılır.' : cur.pnl > 0 ? 'Kâr kaybedildi.' : ''}`), tone: 'bad' });
      ok ? sfx.good() : sfx.bad();
    }
    const log = { ...cur, said, booked };
    setLogs((l) => [...l, log]);
    setBalance((b) => b + booked);
    setAns(''); setCur(null);
    setPhase(logs.length + 1 >= p.rounds ? 'final' : 'trade');
  };

  const submitFinal = () => {
    const v = parseNum(ans);
    const ok = v !== null && Math.abs(v - balance) < 0.5;
    if (ok) { setBonus((b) => ({ ...b, final: round(balance * 0.1, 1) })); sfx.good(); } else sfx.bad();
    setAns(''); setPhase('done');
  };
  const submitVoi = () => {
    const v = parseNum(ans);
    const ok = v !== null && Math.abs(v - voiAnswer) <= Math.max(0.05, Math.abs(voiAnswer) * 0.05);
    setBonus((b) => ({ ...b, voi: ok ? 10 : 0 }));
    setMsg(ok ? { text: t(`Correct (${fmt(voiAnswer, 2)} per lot). +10`, `Doğru (lot başına ${fmt(voiAnswer, 2)}). +10`), tone: 'good' } : { text: t(`The value was ${fmt(voiAnswer, 2)} per lot.`, `Değer lot başına ${fmt(voiAnswer, 2)} idi.`), tone: 'bad' });
    setAns(''); setPhase('trade');
  };

  const finalScore = round(balance + bonus.voi + bonus.final, 1);
  const rows: TradeRow[] = logs.map((l, i) => ({ when: `R${i + 1}`, market: `Σ ${l.cards.length}`, side: l.side, qty: l.size, px: l.side === 'buy' ? l.ask : l.bid, fair: l.fair, settle: l.actual, bid: l.bid, ask: l.ask }));
  useEffect(() => {
    if (phase === 'done' && !reported.current) {
      reported.current = true;
      onDone({ score: finalScore, label: `${p.preset === 'custom' ? `custom ${p.n}c/${p.rounds}r` : p.preset} · ace ${p.aceHigh ? 'high' : 'low'}${p.hint ? ' · hint' : ''}`, detail: `${logs.filter((l) => l.said !== null && l.booked === l.pnl).length}/${logs.filter((l) => l.side !== 'pass').length} P&L right` });
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'done') {
    return (
      <ResultScreen score={fmt(finalScore, 1)} scoreLabel={t('Final score (start 500)', 'Son skor (başlangıç 500)')} onAgain={onAgain} onSetup={onSetup}
        tiles={[{ k: t('Balance', 'Bakiye'), v: fmt(balance) }, { k: t('Value-of-info bonus', 'Bilgi değeri bonusu'), v: `+${bonus.voi}` }, { k: t('Final-score bonus', 'Son skor bonusu'), v: `+${fmt(bonus.final, 1)}` }]}>
        <div className="panel scroll-x"><table className="t">
          <thead><tr><th>#</th><th>{t('Cards', 'Kartlar')}</th><th>{t('Event', 'Olay')}</th><th className="r">{t('Market', 'Piyasa')}</th><th className="r">{t('Fair', 'Adil')}</th><th>{t('You', 'Siz')}</th><th className="r">{t('Sum', 'Toplam')}</th><th className="r">P&L</th><th className="r">{t('Booked', 'Yazılan')}</th></tr></thead>
          <tbody>{logs.map((l, i) => <tr key={i}><td className="faint">{i + 1}</td><td className="mono">{l.cards.map((c) => rankLabel(c.r)).join(' ')}</td><td className="muted" style={{ fontSize: 12 }}>{l.ev ? t(l.ev.en, l.ev.tr) : '—'}</td><td className="r mono">{l.bid}–{l.ask}</td><td className="r mono">{fmt(l.fair, 1)}</td><td>{l.side === 'pass' ? t('pass', 'pas') : `${l.side === 'buy' ? t('buy', 'al') : t('sell', 'sat')} ${l.size}`}</td><td className="r mono">{l.actual}</td><td className="r mono">{signed(l.pnl)}</td><td className={`r mono ${l.booked >= 0 ? 'up' : 'down'}`}>{signed(l.booked)}</td></tr>)}</tbody>
        </table></div>
        <TradeAnalysis rows={rows} d={1} />
      </ResultScreen>
    );
  }

  return (
    <div className="col" style={{ maxWidth: 820 }}>
      <Tiles items={[{ k: t('Round', 'Tur'), v: `${Math.min(roundIdx + 1, p.rounds)} / ${p.rounds}` }, { k: t('Balance', 'Bakiye'), v: fmt(balance) }, { k: t('Cards left in deck', 'Destede kalan'), v: (phase === 'trade' || phase === 'voi') ? market.pool.length : rem.length }, { k: t('Max size', 'Maks. miktar'), v: maxSize }]} />
      {reshuffled && <div className="banner warn">{t('Deck ran out: a fresh 52-card deck was shuffled.', 'Deste bitti: yeni 52 kartlık deste karıldı.')}</div>}
      {market.ev && (phase === 'trade' || phase === 'voi') && <div className="banner warn">⚡ {t(market.ev.en, market.ev.tr)}</div>}
      {msg && <div className={`banner ${msg.tone}`}>{msg.text}</div>}
      <div className="felt row" style={{ justifyContent: 'center', minHeight: 110 }}>
        {(phase === 'reveal' && cur ? cur.cards : Array.from({ length: p.n }, () => undefined)).map((c, i) => <PlayingCard key={i} card={c} back={!c} />)}
      </div>
      {phase === 'voi' && (
        <div className="panel col">
          <div className="panel-h">{t('Pre-game question', 'Oyun öncesi soru')}</div>
          <div>{t(`The market on the sum of ${p.n} cards is ${market.bid} – ${market.ask}. You must trade one lot. How much would you pay to see the first card before you choose a side? (per lot)`, `${p.n} kartın toplamı için piyasa ${market.bid} – ${market.ask}. Bir lot işlem yapmak zorundasınız. Yön seçmeden önce ilk kartı görmek için lot başına ne ödersiniz?`)}</div>
          <div className="row"><div className="grow"><NumBox value={ans} onChange={setAns} onEnter={submitVoi} autoFocus /></div><button className="btn primary" onClick={submitVoi}>{t('Answer', 'Cevapla')}</button><button className="btn ghost" onClick={() => { setPhase('trade'); setAns(''); }}>{t('Skip', 'Geç')}</button></div>
        </div>
      )}
      {phase === 'trade' && (
        <div className="panel col">
          <Quote bid={market.bid} ask={market.ask} sides />
          {p.hint && <div className="muted">{t('EV hint', 'BD ipucu')}: <b className="mono">{fmt(market.fair, 2)}</b></div>}
          <div className="row">
            <div style={{ width: 110 }}><label className="lbl">{t('Size', 'Miktar')} (1–{maxSize})</label><NumBox value={size} onChange={setSize} /></div>
            <button className="btn sell lg grow col-btn" onClick={() => trade('sell')} aria-label={t(`Sell at the bid ${market.bid}`, `Bid fiyatından sat ${market.bid}`)}><span>{t('SELL', 'SAT')} {market.bid}</span><small data-plain="1">{t(`at the bid · you receive ${market.bid} per lot`, `bid'e · lot başına ${market.bid} alırsınız`)}</small></button>
            <button className="btn buy lg grow col-btn" onClick={() => trade('buy')} aria-label={t(`Buy at the ask ${market.ask}`, `Ask fiyatından al ${market.ask}`)}><span>{t('BUY', 'AL')} {market.ask}</span><small data-plain="1">{t(`at the ask · you pay ${market.ask} per lot`, `ask'tan · lot başına ${market.ask} ödersiniz`)}</small></button>
            <button className="btn lg pass col-btn" onClick={() => trade('pass')}><span>{t('Pass', 'Pas')}</span><small data-plain="1">{t('no trade · balance unchanged', 'işlem yok · bakiye değişmez')}</small></button>
          </div>
        </div>
      )}
      {phase === 'reveal' && <div className="banner info">{t('Memorise the cards…', 'Kartları ezberleyin…')}</div>}
      {phase === 'pnl' && cur && (
        <div className="panel col">
          {cur.side === 'pass' ? (
            <><div>{t('You passed. The cards are gone from the deck — keep counting.', 'Pas geçtiniz. Kartlar desteden çıktı; saymaya devam edin.')}</div><div><button className="btn primary" onClick={() => book(true)} autoFocus>{t('Next round', 'Sonraki tur')}</button></div></>
          ) : (
            <>
              <div>{t(`You ${cur.side === 'buy' ? `bought ${cur.size} at ${cur.ask}` : `sold ${cur.size} at ${cur.bid}`}. What is your P&L? (negative for a loss)`, `${cur.side === 'buy' ? `${cur.ask}'dan ${cur.size} aldınız` : `${cur.bid}'dan ${cur.size} sattınız`}. K/Z'niz ne? (zarar için eksi)`)}</div>
              <div className="row"><div className="grow"><NumBox value={ans} onChange={setAns} onEnter={() => book(false)} autoFocus big /></div><button className="btn primary lg" onClick={() => book(false)}>{t('Book', 'Yaz')}</button></div>
            </>
          )}
        </div>
      )}
      {phase === 'final' && (
        <div className="panel col">
          <div>{t('Last question: what is your final balance? A correct answer adds a 10% bonus.', 'Son soru: son bakiyeniz kaç? Doğru cevap %10 bonus ekler.')}</div>
          <div className="row"><div className="grow"><NumBox value={ans} onChange={setAns} onEnter={submitFinal} autoFocus big /></div><button className="btn primary lg" onClick={submitFinal}>{t('Answer', 'Cevapla')}</button></div>
        </div>
      )}
      {coach && logs.length > 0 && <div className="panel"><div className="panel-h">{t('Blotter (coach)', 'İşlem defteri (koç)')}</div><Blotter rows={rows} d={1} compact /></div>}
      <div className="faint" style={{ fontSize: 12 }}>{t('Card values', 'Kart değerleri')}: 2–10, J=11, Q=12, K=13, A={p.aceHigh ? 14 : 1}. {t('Cards are not replaced between rounds.', 'Kartlar turlar arasında desteye dönmez.')}</div>
    </div>
  );
}
