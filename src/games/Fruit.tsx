/** @jsxImportSource ../mathjsx */
// Fruit Market Making Game: value = (all apples) × (all oranges) after any market event. A new market about
// every 15 s; hit the wrong side early, skip when there is no edge. Score = raw profit × first-click accuracy.
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { chance, clamp, fmt, pick, randInt, round, signed } from '../lib/util';
import { Bar, Field, ResultScreen, Seg, Tiles, useNow } from '../ui/kit';
import { TradeAnalysis, type TradeRow } from '../ui/trades';

type Preset = 'easy' | 'medium' | 'hard';
interface Prefs { preset: Preset; minutes: number }
const PRE = { easy: { max: 15, events: false, timer: true }, medium: { max: 20, events: true, timer: true }, hard: { max: 25, events: true, timer: false } };
const WINDOW = 15_000, GAP = 1_500;

type EvKind = 'appleInf' | 'orangeInf' | 'appleDef' | 'orangeDef' | 'noApplesA' | 'noOrangesA' | 'noApplesB' | 'noOrangesB' | 'round10';
const EV_TEXT: Record<EvKind, [string, string]> = {
  appleInf: ['Apple inflation: every apple counts double', 'Elma enflasyonu: her elma iki sayılır'],
  orangeInf: ['Orange inflation: every orange counts double', 'Portakal enflasyonu: her portakal iki sayılır'],
  appleDef: ['Apple deflation: apples count half (rounded up)', 'Elma deflasyonu: elmalar yarım sayılır (yukarı yuvarla)'],
  orangeDef: ['Orange deflation: oranges count half (rounded up)', 'Portakal deflasyonu: portakallar yarım sayılır (yukarı yuvarla)'],
  noApplesA: ['No apples in bag A count', 'A torbasındaki elmalar sayılmaz'],
  noOrangesA: ['No oranges in bag A count', 'A torbasındaki portakallar sayılmaz'],
  noApplesB: ['No apples in bag B count', 'B torbasındaki elmalar sayılmaz'],
  noOrangesB: ['No oranges in bag B count', 'B torbasındaki portakallar sayılmaz'],
  round10: ['Rounding: the value is rounded to the nearest 10 (5 rounds up)', 'Yuvarlama: değer en yakın 10\'a yuvarlanır (5 yukarı)'],
};
interface Bags { aA: number; oA: number; aB: number; oB: number }
export function fruitValue(b: Bags, ev: EvKind | null): number {
  let ap = (ev === 'noApplesA' ? 0 : b.aA) + (ev === 'noApplesB' ? 0 : b.aB);
  let or = (ev === 'noOrangesA' ? 0 : b.oA) + (ev === 'noOrangesB' ? 0 : b.oB);
  if (ev === 'appleInf') ap *= 2; if (ev === 'orangeInf') or *= 2;
  if (ev === 'appleDef') ap = Math.ceil(ap / 2); if (ev === 'orangeDef') or = Math.ceil(or / 2);
  const v = ap * or;
  return ev === 'round10' ? Math.floor((v + 5) / 10) * 10 : v;
}
interface Market { id: number; bags: Bags; ev: EvKind | null; value: number; bid: number; ask: number; openAt: number; closeAt: number }
interface Fill { market: number; side: 'buy' | 'sell'; px: number; pnl: number; first: boolean }

export default function Fruit({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => loadPrefs(gameId, { preset: 'easy', minutes: 3 }));
  const [run, setRun] = useState(0);
  if (!run) {
    return (
      <div className="panel col" style={{ maxWidth: 720 }}>
        <div className="panel-h">{t('Setup', 'Ayarlar')}</div>
        <Field label={t('Difficulty', 'Zorluk')}><Seg value={p.preset} options={[{ v: 'easy', label: t('Easy', 'Kolay') }, { v: 'medium', label: t('Medium', 'Orta') }, { v: 'hard', label: t('Hard', 'Zor') }]} onChange={(v) => setP({ ...p, preset: v })} /></Field>
        <p className="muted">{t(`Up to ${PRE[p.preset].max} fruit per kind in a bag · ${PRE[p.preset].events ? 'market events' : 'no events'} · ${PRE[p.preset].timer ? 'market timer shown' : 'no market timer'}`, `Torbada türü başına en fazla ${PRE[p.preset].max} meyve · ${PRE[p.preset].events ? 'piyasa olayları var' : 'olay yok'} · ${PRE[p.preset].timer ? 'piyasa sayacı görünür' : 'piyasa sayacı yok'}`)}</p>
        <Field label={`${t('Duration', 'Süre')}: ${p.minutes} ${t('min', 'dk')}`}><input type="range" min={2} max={10} value={p.minutes} onChange={(e) => setP({ ...p, minutes: +e.target.value })} style={{ width: '100%' }} /></Field>
        <p className="muted" style={{ fontSize: 12.5 }}>{t('Keyboard: B = buy, S = sell. Skipping a market costs nothing.', 'Klavye: B = al, S = sat. Piyasayı geçmek bedava.')}</p>
        <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, p); setRun(1); }}>{t('Start', 'Başla')}</button></div>
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

function newBags(prev: Bags | null, max: number): Bags {
  const step = (x: number) => { const y = x + randInt(-3, 3); return y > max || y < 0 ? randInt(3, 8) : y; };
  if (!prev) return { aA: randInt(3, max - 2), oA: randInt(3, max - 2), aB: randInt(3, max - 2), oB: randInt(3, max - 2) };
  return { aA: step(prev.aA), oA: step(prev.oA), aB: step(prev.aB), oB: step(prev.oB) };
}
function makeMarket(id: number, prev: Bags | null, preset: Preset, at: number): Market {
  const cfg = PRE[preset];
  const bags = newBags(prev, cfg.max);
  const ev: EvKind | null = cfg.events && chance(0.4) ? pick(Object.keys(EV_TEXT) as EvKind[]) : null;
  const value = fruitValue(bags, ev);
  const spread = randInt(4, 10);
  const r = Math.random();
  let bid: number;
  if (r < 0.3) bid = value - randInt(1, spread - 1);                              // value inside: skip
  else if (r < 0.65) bid = value - randInt(3, Math.max(4, Math.round(value * 0.15))) - spread; // ask below value: buy
  else bid = value + randInt(3, Math.max(4, Math.round(value * 0.15)));           // bid above value: sell
  return { id, bags, ev, value, bid, ask: bid + spread, openAt: at, closeAt: at + WINDOW };
}

function Game({ p, onDone, onAgain, onSetup }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const t = useT();
  const [start] = useState(() => Date.now());
  const endAt = start + p.minutes * 60_000;
  const [mkt, setMkt] = useState<Market>(() => makeMarket(0, null, p.preset, Date.now()));
  const [history, setHistory] = useState<Market[]>([]);
  const [fills, setFills] = useState<Fill[]>([]);
  const [flash, setFlash] = useState<{ text: string; good: boolean } | null>(null);
  const now = useNow(100, true);
  const over = now >= endAt;
  const reported = useRef(false);
  const inGap = now < mkt.openAt;

  useEffect(() => {
    if (over) return;
    if (now >= mkt.closeAt) {
      setHistory((h) => [...h, mkt]);
      const at = Date.now() + GAP;
      setMkt(makeMarket(mkt.id + 1, mkt.bags, p.preset, at));
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  const trade = (side: 'buy' | 'sell') => {
    if (over || inGap || now >= mkt.closeAt) return;
    const mine = fills.filter((f) => f.market === mkt.id);
    const px = side === 'buy' ? mkt.ask : mkt.bid;
    const edge = side === 'buy' ? mkt.value - px : px - mkt.value;
    let pnl: number;
    if (edge > 0) {
      const correctBefore = mine.filter((f) => f.pnl > 0).length;
      const left = clamp((mkt.closeAt - Date.now()) / WINDOW, 0, 1);
      pnl = round(edge * left * 0.85 ** correctBefore, 2);
    } else pnl = edge; // wrong way (or no edge): full cost
    setFills((f) => [...f, { market: mkt.id, side, px, pnl, first: mine.length === 0 }]);
    pnl > 0 ? sfx.good() : sfx.bad();
    setFlash({ text: `${side === 'buy' ? t('Bought', 'Alındı') : t('Sold', 'Satıldı')} @ ${px} · ${signed(pnl, 2)}`, good: pnl > 0 });
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'b' || e.key === 'B') trade('buy'); if (e.key === 's' || e.key === 'S') trade('sell'); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });

  const raw = fills.reduce((s, f) => s + f.pnl, 0);
  const tradedMarkets = [...new Set(fills.map((f) => f.market))];
  const firstOk = tradedMarkets.filter((m) => (fills.find((f) => f.market === m && f.first)?.pnl ?? 0) > 0).length;
  const acc = tradedMarkets.length ? firstOk / tradedMarkets.length : 0;
  const score = round(raw * acc, 2);
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score, label: `${p.preset} · ${p.minutes} min`, detail: `raw ${fmt(raw, 1)} × accuracy ${fmt(acc * 100)}%` }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  if (over) {
    const all = [...history, mkt];
    return (
      <ResultScreen score={fmt(score, 2)} scoreLabel={t('Raw profit × first-click accuracy', 'Ham kâr × ilk tık doğruluğu')} onAgain={onAgain} onSetup={onSetup}
        tiles={[{ k: t('Raw profit', 'Ham kâr'), v: fmt(raw, 2), cls: raw >= 0 ? 'up' : 'down' }, { k: t('First-click accuracy', 'İlk tık doğruluğu'), v: `${fmt(acc * 100)}%` }, { k: t('Markets traded', 'İşlem yapılan piyasa'), v: `${tradedMarkets.length} / ${all.length}` }]}>
        <div className="panel scroll-x"><table className="t">
          <thead><tr><th>#</th><th>{t('Apples', 'Elma')}</th><th>{t('Oranges', 'Portakal')}</th><th>{t('Event', 'Olay')}</th><th className="r">{t('Value', 'Değer')}</th><th className="r">{t('Market', 'Piyasa')}</th><th>{t('Right call', 'Doğru karar')}</th><th className="r">P&L</th></tr></thead>
          <tbody>{all.map((m) => { const f = fills.filter((x) => x.market === m.id); const call = m.value > m.ask ? t('buy', 'al') : m.value < m.bid ? t('sell', 'sat') : t('skip', 'geç'); return (
            <tr key={m.id}><td className="faint">{m.id + 1}</td><td className="mono">{m.bags.aA}+{m.bags.aB}</td><td className="mono">{m.bags.oA}+{m.bags.oB}</td><td className="muted" style={{ fontSize: 12 }}>{m.ev ? t(EV_TEXT[m.ev][0], EV_TEXT[m.ev][1]) : '—'}</td><td className="r mono">{m.value}</td><td className="r mono">{m.bid}–{m.ask}</td><td>{call}</td><td className={`r mono ${f.reduce((s, x) => s + x.pnl, 0) >= 0 ? 'up' : 'down'}`}>{f.length ? signed(f.reduce((s, x) => s + x.pnl, 0), 2) : '—'}</td></tr>); })}</tbody>
        </table></div>
        <TradeAnalysis d={2} rows={[...all.flatMap((m): TradeRow[] => { const f = fills.filter((x) => x.market === m.id); return f.length ? f.map((x) => ({ when: `#${m.id + 1}`, side: x.side, qty: 1, px: x.px, fair: m.value, settle: m.value })) : [{ when: `#${m.id + 1}`, side: 'pass', qty: 0, px: NaN, fair: m.value, settle: m.value, bid: m.bid, ask: m.ask }]; })]} />
      </ResultScreen>
    );
  }

  const live = PRE[p.preset];
  const Bag = ({ name, a, o, noA, noO }: { name: string; a: number; o: number; noA: boolean; noO: boolean }) => (
    <div className="panel" style={{ flex: 1, minWidth: 220 }}>
      <div className="panel-h">{t('Bag', 'Torba')} {name}</div>
      <div style={{ fontSize: 22, lineHeight: 1.25, letterSpacing: 2, opacity: noA ? 0.3 : 1, wordBreak: 'break-all' }}>{'🍎'.repeat(a) || '—'}</div>
      <div className="sep" />
      <div style={{ fontSize: 22, lineHeight: 1.25, letterSpacing: 2, opacity: noO ? 0.3 : 1, wordBreak: 'break-all' }}>{'🍊'.repeat(o) || '—'}</div>
    </div>
  );
  const leftFrac = (mkt.closeAt - now) / WINDOW;
  return (
    <div className="col" data-keys-own="b s">
      <Tiles items={[
        { k: t('Time left', 'Kalan süre'), v: `${Math.floor((endAt - now) / 60000)}:${String(Math.floor(((endAt - now) % 60000) / 1000)).padStart(2, '0')}` },
        { k: t('Market', 'Piyasa'), v: `#${mkt.id + 1}` },
        ...(live.timer ? [{ k: t('Score (live)', 'Skor (canlı)'), v: fmt(score, 1) }] : []),
        { k: t('Raw P&L', 'Ham K/Z'), v: fmt(raw, 1), cls: raw >= 0 ? 'up' : 'down' },
      ]} />
      {mkt.ev && !inGap && <div className="banner warn">⚡ {t(EV_TEXT[mkt.ev][0], EV_TEXT[mkt.ev][1])}</div>}
      <div className="row" style={{ alignItems: 'stretch' }}>
        <Bag name="A" a={inGap ? 0 : mkt.bags.aA} o={inGap ? 0 : mkt.bags.oA} noA={mkt.ev === 'noApplesA'} noO={mkt.ev === 'noOrangesA'} />
        <Bag name="B" a={inGap ? 0 : mkt.bags.aB} o={inGap ? 0 : mkt.bags.oB} noA={mkt.ev === 'noApplesB'} noO={mkt.ev === 'noOrangesB'} />
      </div>
      <div className="panel col">
        {inGap ? <div className="banner info">{t('Market updating…', 'Piyasa güncelleniyor…')}</div> : (
          <>
            {live.timer && <Bar frac={leftFrac} />}
            <div className="row" style={{ alignItems: 'stretch' }}>
              <button className="btn sell lg grow" onClick={() => trade('sell')} style={{ flexDirection: 'column', minHeight: 78 }}><span style={{ fontSize: 12, opacity: 0.85 }}>{t('SELL at bid', 'ALIŞA SAT')} (S)</span><span className="mono" style={{ fontSize: 28 }}>{mkt.bid}</span></button>
              <button className="btn buy lg grow" onClick={() => trade('buy')} style={{ flexDirection: 'column', minHeight: 78 }}><span style={{ fontSize: 12, opacity: 0.85 }}>{t('BUY at ask', 'SATIŞTAN AL')} (B)</span><span className="mono" style={{ fontSize: 28 }}>{mkt.ask}</span></button>
            </div>
          </>
        )}
        {flash && <div className={`banner ${flash.good ? 'good' : 'bad'}`}>{flash.text}</div>}
      </div>
    </div>
  );
}
