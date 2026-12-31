/** @jsxImportSource ../mathjsx */
// Fruit Market Making Game — rebuilt to match tradinginterview.com's own game (archive runs 01–06):
// the "Fruit Market Game" settings card (Preset, Game Duration, Show Update Timer, Max Fruit per Type per Bag,
// Market Events, Live Score) with its 8-step "How to play" tutorial; the game screen with Bag A / Bag B,
// Market Prices (red bid "Market buys at", green ask "Market sells at"), the Next Market Update bar and the big
// SELL / BUY buttons; the right column with Market Event, My Stats, Game Settings and Trade History; and the
// end: "Practice Complete!", "Game Over!" and the market-by-market Game Replay.
import { usePractice } from '../lib/practice';
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { randInt } from '../lib/util';
import { useNow } from '../ui/kit';
import { OModal } from '../orig/O';

type Preset = 'easy' | 'medium' | 'hard' | 'custom';
interface Prefs { preset: Preset; minutes: number; timer: boolean; max: number; events: boolean; live: boolean }
/** Presets (run 04–06): Easy max 15, no events, timer, live score; Medium max 20, events, timer; Hard max 25, events, no timer. */
const PRE: Record<Exclude<Preset, 'custom'>, Omit<Prefs, 'preset' | 'minutes'>> = {
  easy: { max: 15, events: false, timer: true, live: true }, medium: { max: 20, events: true, timer: true, live: false }, hard: { max: 25, events: true, timer: false, live: false },
};
const WINDOW = 15_000, GAP = 1_500;

export type EvKind = 'appleInf' | 'orangeInf' | 'appleDef' | 'orangeDef' | 'noApplesA' | 'noOrangesA' | 'noApplesB' | 'noOrangesB' | 'round10';
const EV: Record<EvKind, { n: [string, string]; d: [string, string]; i: string }> = {
  appleInf: { n: ['Apple Inflation', 'Elma Enflasyonu'], d: ['Apples count double this market.', 'Bu piyasada elmalar iki kat sayılır.'], i: '🍎' },
  orangeInf: { n: ['Orange Inflation', 'Portakal Enflasyonu'], d: ['Oranges count double this market.', 'Bu piyasada portakallar iki kat sayılır.'], i: '🍊' },
  appleDef: { n: ['Apple Deflation', 'Elma Deflasyonu'], d: ['Apples count half (rounded up).', 'Elmalar yarım sayılır (yukarı yuvarlanır).'], i: '🍎' },
  orangeDef: { n: ['Orange Deflation', 'Portakal Deflasyonu'], d: ['Oranges count half (rounded up).', 'Portakallar yarım sayılır (yukarı yuvarlanır).'], i: '🍊' },
  noApplesA: { n: ['No Apples in Bag A', 'A Torbasında Elma Yok'], d: ['The apples in Bag A are worth zero!', 'A torbasındaki elmalar sıfır değerinde!'], i: '🍎' },
  noOrangesA: { n: ['No Oranges in Bag A', 'A Torbasında Portakal Yok'], d: ['The oranges in Bag A are worth zero!', 'A torbasındaki portakallar sıfır değerinde!'], i: '🍊' },
  noApplesB: { n: ['No Apples in Bag B', 'B Torbasında Elma Yok'], d: ['The apples in Bag B are worth zero!', 'B torbasındaki elmalar sıfır değerinde!'], i: '🍎' },
  noOrangesB: { n: ['No Oranges in Bag B', 'B Torbasında Portakal Yok'], d: ['The oranges in Bag B are worth zero!', 'B torbasındaki portakallar sıfır değerinde!'], i: '🍊' },
  round10: { n: ['Market Value Rounding', 'Piyasa Değeri Yuvarlama'], d: ['The value is rounded to the nearest 10 (5 rounds up).', 'Değer en yakın 10\'a yuvarlanır (5 yukarı).'], i: '🔟' },
};
interface Bags { aA: number; oA: number; aB: number; oB: number }
/** Events are applied to the counts before multiplying; rounding rounds the final value (225 → 230). */
export function fruitValue(b: Bags, ev: EvKind | null): number {
  let ap = (ev === 'noApplesA' ? 0 : b.aA) + (ev === 'noApplesB' ? 0 : b.aB);
  let or = (ev === 'noOrangesA' ? 0 : b.oA) + (ev === 'noOrangesB' ? 0 : b.oB);
  if (ev === 'appleInf') ap *= 2; if (ev === 'orangeInf') or *= 2;
  if (ev === 'appleDef') ap = Math.ceil(ap / 2); if (ev === 'orangeDef') or = Math.ceil(or / 2);
  const v = ap * or;
  return ev === 'round10' ? Math.floor((v + 5) / 10) * 10 : v;
}
interface Market { id: number; bags: Bags; ev: EvKind | null; value: number; bid: number; ask: number; openAt: number; closeAt: number }
interface Fill { market: number; side: 'buy' | 'sell'; px: number; pnl: number; first: boolean; right: boolean }

/** Bags update by 0–3 fruit per type; a bag above the maximum resets to 3–8 (tutorial step 8). */
function nextBags(prev: Bags | null, max: number): Bags {
  const step = (x: number) => { const y = x + randInt(0, 3); return y > max ? randInt(3, 8) : y; };
  if (!prev) return { aA: randInt(3, 8), oA: randInt(3, 8), aB: randInt(3, 8), oB: randInt(3, 8) };
  return { aA: step(prev.aA), oA: step(prev.oA), aB: step(prev.aB), oB: step(prev.oB) };
}
function makeMarket(id: number, prev: Market | null, p: Prefs, at: number): Market {
  const bags = nextBags(prev?.bags ?? null, p.max);
  // an event usually holds for two markets in a row (runs 03, 05, 06)
  const keep = prev?.ev && Math.random() < 0.65;
  const ev: EvKind | null = !p.events || id === 1 ? null : keep ? prev!.ev : Math.random() < 0.3 ? (Object.keys(EV) as EvKind[])[randInt(0, 8)] : null;
  const value = fruitValue(bags, ev);
  const d = randInt(1, 9); // quotes are 2 wide and the value sits outside them (run 04)
  const bid = Math.random() < 0.5 ? value + d : value - d - 2;
  return { id, bags, ev, value, bid, ask: bid + 2, openAt: at, closeAt: at + WINDOW };
}
/** First correct trade: edge × share of the market window left; each later trade pays 85% of the previous; a wrong side costs the full difference. */
export function fruitPayoff(side: 'buy' | 'sell', m: Pick<Market, 'value' | 'bid' | 'ask'>, leftShare: number, prior: number): number {
  const px = side === 'buy' ? m.ask : m.bid; const edge = side === 'buy' ? m.value - px : px - m.value;
  if (edge <= 0) return edge;
  return Math.round(edge * Math.max(0, Math.min(1, leftShare)) * 0.85 ** prior * 100) / 100;
}

const TUTORIAL: [string, string, string, string][] = [
  ['Read the bags first', 'Two bags, each filled with apples and oranges. Count the apples across both bags, then the oranges.', 'Önce torbaları okuyun', 'Her biri elma ve portakal dolu iki torba var. İki torbadaki elmaları, sonra portakalları toplayın.'],
  ['Calculate the real value', 'The real value is total apples × total oranges, for example 12 × 11 = 132.', 'Gerçek değeri hesaplayın', 'Gerçek değer toplam elma × toplam portakaldır; örneğin 12 × 11 = 132.'],
  ['Bid and ask', 'The market buys at the bid and sells at the ask. Your edge is a real value outside that range.', 'Alış ve satış', 'Piyasa bid fiyatından alır, ask fiyatından satar. Avantajınız, gerçek değerin bu aralığın dışında olmasıdır.'],
  ['When to buy vs sell', 'Value above the ask: BUY. Value below the bid: SELL. In between: skip.', 'Ne zaman al, ne zaman sat', 'Değer ask\'in üstündeyse AL. Bid\'in altındaysa SAT. Arasındaysa geçin.'],
  ['Being early sets your ceiling', 'Your first correct trade locks in its value: the edge times the share of the market window still left. Every next trade pays 85% of the previous one. Wrong-direction trades always cost the full amount.', 'Erken olmak tavanınızı belirler', 'İlk doğru işleminiz değerini kilitler: avantaj × piyasa penceresinin kalan payı. Her sonraki işlem bir öncekinin %85\'ini öder. Yanlış yönlü işlemler her zaman tam tutarı kaybettirir.'],
  ['Market events change the formula', 'Apple or orange inflation (×2), deflation (½, rounded up), no fruit of a kind in a bag, and the final value rounded to the nearest 10.', 'Piyasa olayları formülü değiştirir', 'Elma ya da portakal enflasyonu (×2), deflasyonu (½, yukarı yuvarlanır), bir torbada bir meyvenin olmaması ve değerin en yakın 10\'a yuvarlanması.'],
  ['Scoring', 'Final score = profit × first-click accuracy.', 'Puanlama', 'Final skoru = kâr × ilk tıklama isabeti.'],
  ['A new market every 15 seconds', 'The bags get updated (0–3 fruit added per type). A bag above the maximum resets to 3–8 fruit.', 'Her 15 saniyede yeni piyasa', 'Torbalar güncellenir (her türe 0–3 meyve eklenir). Üst sınırı aşan torba 3–8 meyveye sıfırlanır.'],
];
function Tutorial({ onClose }: { onClose: () => void }) {
  const t = useT(); const [i, setI] = useState(0); const s = TUTORIAL[i];
  return (
    <div className="o-modal-bg" role="dialog" aria-modal="true" aria-label={t('How to play', 'Nasıl oynanır')}>
      <div className="o-modal fr-tut"><div className="o-mhead"><span className="fr-tstep">{String(i + 1).padStart(2, '0')} / {TUTORIAL.length}</span><button className="o-x" onClick={onClose} aria-label={t('Close', 'Kapat')}>×</button></div>
        <div className="o-mbody"><b>{t(s[0], s[2])}</b><p>{t(s[1], s[3])}</p></div>
        <div className="o-mfoot fr-tfoot"><span className="fr-dots">{TUTORIAL.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</span>
          {i > 0 && <button className="o-btn fr-ghost" onClick={() => setI(i - 1)}>← {t('Back', 'Geri')}</button>}
          <button className="o-btn o-primary" onClick={() => (i + 1 < TUTORIAL.length ? setI(i + 1) : onClose())} autoFocus>{i + 1 < TUTORIAL.length ? t('Next →', 'İleri →') : t('Done', 'Bitti')}</button></div>
      </div>
    </div>
  );
}
function Switch({ on, onChange, label, sub }: { on: boolean; onChange: (b: boolean) => void; label: string; sub: string }) {
  return <label className="fr-sw"><span><b>{label}</b><small>{sub}</small></span><button role="switch" aria-checked={on} className={`fr-switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /></button></label>;
}

export default function Fruit({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => ({ preset: 'easy', minutes: 4, ...PRE.easy, ...loadPrefs<Partial<Prefs>>(`${gameId}.o`, {}) }));
  const [run, setRun] = useState(0);
  const [tut, setTut] = useState(false);
  if (!run) {
    const set = (x: Partial<Prefs>) => setP({ ...p, ...x, preset: 'custom' });
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>{t('Fruit Market Game', 'Meyve Piyasası Oyunu')}</h3><p>{t('Two bags of fruit, one market price. Work out what the bags are really worth and hit buy or sell before the market updates again.', 'İki torba meyve, bir piyasa fiyatı. Torbaların gerçek değerini bulun ve piyasa yeniden güncellenmeden al ya da sat.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(true)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the game rules before starting', 'Başlamadan önce oyun kurallarını ayarlayın')}</small></div>
            <div className="fr-sec">{t('DIFFICULTY', 'ZORLUK')}</div>
            <div className="fr-row"><span><b>{t('Preset', 'Hazır ayar')}</b><small>{t('Choose a difficulty preset or customize', 'Bir zorluk seçin ya da özelleştirin')}</small></span>
              <select className="o-select fr-sel" value={p.preset} onChange={(e) => { const v = e.target.value as Preset; setP(v === 'custom' ? { ...p, preset: v } : { ...p, preset: v, ...PRE[v] }); }}>
                {(['easy', 'medium', 'hard', 'custom'] as Preset[]).map((x) => <option key={x} value={x}>{t({ easy: 'Easy', medium: 'Medium', hard: 'Hard', custom: 'Custom' }[x], { easy: 'Kolay', medium: 'Orta', hard: 'Zor', custom: 'Özel' }[x])}</option>)}
              </select></div>
            <div className="fr-sec">{t('TIMING', 'ZAMANLAMA')}</div>
            <div className="fr-two">
              <div className="fr-slide"><span><b>{t('Game Duration', 'Oyun Süresi')}</b><small>{t('How long the game lasts', 'Oyunun ne kadar sürdüğü')}</small></span><b className="fr-big">{p.minutes} <small>{t('min', 'dk')}</small></b>
                <input type="range" min={2} max={10} value={p.minutes} onChange={(e) => setP({ ...p, minutes: +e.target.value })} aria-label={t('Game Duration', 'Oyun Süresi')} /><span className="fr-ends"><small>2 {t('min', 'dk')}</small><small>10 {t('min', 'dk')}</small></span></div>
              <Switch on={p.timer} onChange={(timer) => set({ timer })} label={t('Show Update Timer', 'Güncelleme Sayacını Göster')} sub={t('Display countdown to next market update', 'Bir sonraki piyasa güncellemesine geri sayım')} />
            </div>
            <div className="fr-sec">{t('GAME RULES', 'OYUN KURALLARI')}</div>
            <div className="fr-two">
              <div className="fr-slide"><span><b>{t('Max Fruit per Type per Bag', 'Torba Başına Türe Göre En Fazla Meyve')}</b><small>{t('When exceeded, bag resets to random 3-8', 'Aşılınca torba rastgele 3-8\'e sıfırlanır')}</small></span><b className="fr-big">{p.max}</b>
                <input type="range" min={10} max={60} value={p.max} onChange={(e) => set({ max: +e.target.value })} aria-label={t('Max Fruit per Type per Bag', 'Torba başına en fazla meyve')} /><span className="fr-ends"><small>10</small><small>60</small></span></div>
              <Switch on={p.events} onChange={(events) => set({ events })} label={t('Market Events', 'Piyasa Olayları')} sub={t('Enable special events (inflation, deflation, etc.)', 'Özel olayları aç (enflasyon, deflasyon vb.)')} />
            </div>
            <Switch on={p.live} onChange={(live) => set({ live })} label={t('Live Score', 'Canlı Skor')} sub={t('Show your profit in real-time (practice mode only)', 'Kârınızı anlık gösterir (yalnızca pratik modu)')} />
          </div>
          <button className="o-btn o-go fr-start" data-go="1" onClick={() => { savePrefs(`${gameId}.o`, p); setRun(1); }}>{t('Start Game', 'Oyunu Başlat')}</button>
        </div>
        {tut && <Tutorial onClose={() => setTut(false)} />}
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onReset={() => setRun(0)} />;
}

function Game({ p, onDone, onAgain, onReset }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void; onReset: () => void }) {
  const practice = usePractice();
  const t = useT();
  const [t0, setT0] = useState(() => Date.now());
  const end = t0 + p.minutes * 60_000;
  // practice: Pause stops the clock; on Resume every deadline moves on by the paused time
  const [paused, setPaused] = useState(false); const pausedAt = useRef(0);
  const [markets, setMarkets] = useState<Market[]>(() => [makeMarket(1, null, p, t0)]);
  const [fills, setFills] = useState<Fill[]>([]);
  const [flash, setFlash] = useState<string>('');
  const [over, setOver] = useState(false);
  const [modal, setModal] = useState(false);
  const [replay, setReplay] = useState<number | null>(null);
  const now = useNow(100, !over && !paused);
  const togglePause = () => { if (paused) { const d = Date.now() - pausedAt.current; setT0((x) => x + d); setMarkets((l) => l.map((mk) => ({ ...mk, openAt: mk.openAt + d, closeAt: mk.closeAt + d }))); setPaused(false); } else { pausedAt.current = Date.now(); setPaused(true); } };
  const reported = useRef(false);
  const m = markets[markets.length - 1];
  useEffect(() => {
    if (over || paused) return;
    if (now >= end) { setOver(true); setModal(true); return; }
    if (now >= m.closeAt + GAP && m.closeAt + GAP < end) setMarkets((l) => [...l, makeMarket(m.id + 1, m, p, m.closeAt + GAP)]);
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const updating = now >= m.closeAt;
  const raw = Math.round(fills.reduce((s, f) => s + f.pnl, 0) * 100) / 100;
  const firsts = fills.filter((f) => f.first); const acc = firsts.length ? firsts.filter((f) => f.right).length / firsts.length : 0;
  const score = Math.round(raw * acc * 100) / 100;
  const trade = (side: 'buy' | 'sell') => {
    if (over || paused || updating) { setFlash(t('Trading is disabled during the market update', 'Piyasa güncellenirken işlem yapılamaz')); return; }
    const mine = fills.filter((f) => f.market === m.id); const goodBefore = mine.filter((f) => f.right).length;
    const pnl = fruitPayoff(side, m, (m.closeAt - Date.now()) / WINDOW, goodBefore);
    const right = (side === 'buy' ? m.value - m.ask : m.bid - m.value) > 0;
    setFills((l) => [...l, { market: m.id, side, px: side === 'buy' ? m.ask : m.bid, pnl, first: mine.length === 0, right }]);
    right ? sfx.fill() : sfx.bad(); setFlash('');
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.closest('input,textarea,select')) return; const k = e.key.toLowerCase(); if (k === 'b' || k === 'a') { e.preventDefault(); trade('buy'); } if (k === 's') { e.preventDefault(); trade('sell'); } };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score, label: `${p.preset} · ${p.minutes} min`, detail: `raw ${raw.toFixed(2)} × ${Math.round(acc * 100)}% · ${fills.length} ${t('trades', 'işlem')}` }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(0, end - now); const mm = Math.floor(left / 60000); const ss = Math.floor((left % 60000) / 1000);
  const sign = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
  const view = replay !== null ? markets[replay] : m;
  const marketsShown = replay !== null;
  const diff = { easy: 'Easy', medium: 'Medium', hard: 'Hard', custom: 'Custom' }[p.preset];
  const byMarket = markets.map((x) => fills.filter((f) => f.market === x.id)).map((l, i) => ({ id: markets[i].id, l })).filter((x) => x.l.length).reverse();

  const Bag = ({ name, a, o }: { name: string; a: number; o: number }) => <div className="fr-bag"><b>{name}</b><div><span>🍎 {t('Apples', 'Elma')}</span><b>{a}</b></div><div><span>🍊 {t('Oranges', 'Portakal')}</span><b>{o}</b></div></div>;
  return (
    <div className="fr-game" data-keys-own="b s">
      <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onReset}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
      <div className="fr-head">
        <div><h3>{t('Fruit Market Game', 'Meyve Piyasası Oyunu')}</h3><small>{t(`Market #${view.id} · Practice Mode`, `Piyasa #${view.id} · Pratik Modu`)}</small></div>
        <div className="fr-clock"><small>{t('Time Remaining', 'Kalan Süre')}</small><b className={left === 0 ? 'zero' : ''}>{mm}:{String(ss).padStart(2, '0')}</b>{(p.live || over) && <span className={raw >= 0 ? 'o-up' : 'o-down'}>{sign(raw)}</span>}{!p.live && !over && <span className="faint">---</span>}{practice && !over && <button className={`o-btn sm mo-pause ${paused ? 'on' : ''}`} onClick={togglePause}>{paused ? t('Resume', 'Devam') : t('Pause', 'Duraklat')}</button>}</div>
      </div>
      {paused && <div className="o-event" role="status"><span className="o-etext">{t('Paused — the clock and the market are frozen; trading is off.', 'Duraklatıldı — saat ve piyasa durdu; işlem kapalı.')}</span></div>}
      <div className="fr-grid">
        <div className="fr-main">
          {over && <div className="fr-card fr-over"><b>{t('Game Over!', 'Oyun Bitti!')}</b><span className="grow" /><button className="o-btn fr-ghost sm" onClick={() => setReplay(0)}>{t('Review Game', 'Oyunu İncele')}</button><button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button></div>}
          {marketsShown && <div className="fr-card fr-replay">
            <b>{t('Game Replay', 'Oyun Tekrarı')}</b><small>{t(`Review market ${replay! + 1} of ${markets.length}`, `${markets.length} piyasadan ${replay! + 1}. piyasa`)}</small>
            <div className="fr-rnav"><button className="o-icon" onClick={() => setReplay(Math.max(0, replay! - 1))} aria-label="previous">←</button><input type="range" min={0} max={markets.length - 1} value={replay!} onChange={(e) => setReplay(+e.target.value)} aria-label={t('Market', 'Piyasa')} /><button className="o-icon" onClick={() => setReplay(Math.min(markets.length - 1, replay! + 1))} aria-label="next">→</button></div>
            <div className="fr-rdots">{markets.map((x, i) => <button key={i} className={`${i === replay ? 'on' : ''} ${x.ev ? 'ev' : ''} ${fills.some((f) => f.market === x.id) ? 'tr' : ''}`} onClick={() => setReplay(i)} aria-label={`${t('Market', 'Piyasa')} ${i + 1}`} />)}</div>
            <div className="fr-rsec"><small>{t('Market Event', 'Piyasa Olayı')}</small>{view.ev ? <span>{t(EV[view.ev].n[0], EV[view.ev].n[1])}: {t(EV[view.ev].d[0], EV[view.ev].d[1])}</span> : <i>{t('No active event this round', 'Bu turda aktif olay yok')}</i>}</div>
            <div className="fr-rsec"><small>{t('Your Trades This Market', 'Bu Piyasadaki İşlemleriniz')}</small>{fills.filter((f) => f.market === view.id).length ? fills.filter((f) => f.market === view.id).map((f, k) => <span key={k}>{f.side === 'buy' ? t('Buy', 'Al') : t('Sell', 'Sat')} @ {f.px} <b className={f.pnl >= 0 ? 'o-up' : 'o-down'}>{sign(f.pnl)}</b></span>) : <i>{t('No trades this market', 'Bu piyasada işlem yok')}</i>}</div>
          </div>}
          <div className="fr-bags"><Bag name={t('Bag A', 'A Torbası')} a={view.bags.aA} o={view.bags.oA} /><Bag name={t('Bag B', 'B Torbası')} a={view.bags.aB} o={view.bags.oB} /></div>
          <div className="fr-card fr-prices"><b>{t('Market Prices', 'Piyasa Fiyatları')}</b>
            <div className="fr-px"><div><small>{t('Bid', 'Alış')}</small><b className="o-down">{view.bid.toLocaleString('en-US')}</b><small>{t('Market buys at', 'Piyasa bu fiyattan alır')}</small></div>
              {view.ev && !marketsShown && <span className="fr-evmark">⚡<small>{t('Event', 'Olay')}</small></span>}
              <div><small>{t('Ask', 'Satış')}</small><b className="o-up">{view.ask.toLocaleString('en-US')}</b><small>{t('Market sells at', 'Piyasa bu fiyattan satar')}</small></div></div>
            {(marketsShown || over) && <div className="fr-real"><small>{t('Real Value', 'Gerçek Değer')}</small><b>{view.value.toLocaleString('en-US')}</b><small>= {t('Total Apples × Total Oranges', 'Toplam Elma × Toplam Portakal')}</small></div>}
          </div>
          {!over && <>
            {p.timer && <div className="fr-card fr-next"><div><span>{t('Next Market Update', 'Sonraki Piyasa Güncellemesi')}</span><b>{updating ? t('updating…', 'güncelleniyor…') : `${Math.ceil((m.closeAt - now) / 1000)}s`}</b></div><div className="o-track"><div className="o-fill" style={{ width: `${updating ? 0 : (100 * (m.closeAt - now)) / WINDOW}%` }} /></div></div>}
            <div className="fr-btns">
              <button className="fr-sell" onClick={() => trade('sell')} disabled={updating}>{t('SELL', 'SAT')}<small>{t('at', '')} {m.bid.toLocaleString('en-US')}</small></button>
              <button className="fr-buy" onClick={() => trade('buy')} disabled={updating}>{t('BUY', 'AL')}<small>{t('at', '')} {m.ask.toLocaleString('en-US')}</small></button>
            </div>
            {flash && <div className="faint" style={{ textAlign: 'center', fontSize: 12 }}>{flash}</div>}
          </>}
        </div>
        <aside className="fr-side">
          <div className={`fr-card fr-ev ${view.ev ? 'on' : ''}`}><small>{t('Market Event', 'Piyasa Olayı')}</small>{view.ev ? <div><span aria-hidden="true">{EV[view.ev].i}</span><div><b>{t(EV[view.ev].n[0], EV[view.ev].n[1])}</b><p>{t(EV[view.ev].d[0], EV[view.ev].d[1])}</p></div></div> : <i>{t('No active event this round', 'Bu turda aktif olay yok')}</i>}</div>
          <div className="fr-card fr-kv"><small>{t('My Stats', 'İstatistiklerim')}</small><div><span>{t('Trades', 'İşlemler')}:</span><b>{fills.length}</b></div>{over && <div><span>{t('First Click Accuracy', 'İlk Tıklama İsabeti')}:</span><b>{Math.round(acc * 100)}%</b></div>}<div><span>{t('Raw Profit', 'Ham Kâr')}:</span><b className={p.live || over ? (raw >= 0 ? 'o-up' : 'o-down') : ''}>{p.live || over ? sign(raw) : '---'}</b></div><div><span>{t('Final Score', 'Final Skoru')}:</span><b className="o-up">{over ? score.toFixed(2) : '0.00'}</b></div></div>
          <div className="fr-card fr-kv"><small>{t('Game Settings', 'Oyun Ayarları')}</small><div><span>{t('Mode', 'Mod')}:</span><b>{t('Single Player', 'Tek Oyuncu')}</b></div><div><span>{t('Difficulty', 'Zorluk')}:</span><b>{diff}</b></div><div><span>{t('Market Events', 'Piyasa Olayları')}:</span><b>{p.events ? t('Enabled', 'Açık') : t('Disabled', 'Kapalı')}</b></div><div><span>{t('Max Fruit/Bag', 'En Fazla Meyve/Torba')}:</span><b>{p.max}</b></div><div><span>{t('Duration', 'Süre')}:</span><b>{p.minutes} {t('min', 'dk')}</b></div></div>
          <div className="fr-card fr-hist"><small>{t(`Trade History (${fills.length} trades)`, `İşlem Geçmişi (${fills.length} işlem)`)}</small>
            {byMarket.length === 0 ? <i>{t('No trades yet', 'Henüz işlem yok')}</i> : byMarket.map((x) => { const f0 = x.l[0]; const tot = x.l.reduce((s, f) => s + f.pnl, 0); const nb = x.l.filter((f) => f.side === 'buy').length, ns = x.l.length - nb;
              return <div key={x.id} className="fr-hrow"><div><span>{t('Market', 'Piyasa')} {x.id}</span>{nb > 0 && <em className="b">{nb} {t('buy', 'al')}</em>}{ns > 0 && <em className="s">{ns} {t('sell', 'sat')}</em>}<b className={tot >= 0 ? 'o-up' : 'o-down'}>{sign(tot)}</b></div><small>★ {t('First Trade', 'İlk İşlem')}: <em className={f0.side === 'buy' ? 'b' : 's'}>{f0.side}</em> @ {f0.px}</small></div>; })}
          </div>
        </aside>
      </div>
      {modal && <OModal title={t('Practice Complete!', 'Pratik Tamamlandı!')} onOk={() => setModal(false)}>
        <div className="fr-res"><small>{t('Your Results', 'Sonuçlarınız')}</small><b className={score >= 0 ? 'o-up' : 'o-down'}>{sign(score)}</b><small>{t('Final Score', 'Final Skoru')}</small>
          <div><span><b>{raw.toFixed(2)}</b><small>{t('Raw Profit', 'Ham Kâr')}</small></span><span><b>{Math.round(acc * 100)}%</b><small>{t('1st Click Acc.', '1. Tıklama İsabeti')}</small></span><span><b>{fills.length}</b><small>{t('Trades', 'İşlemler')}</small></span></div>
          <button className="o-btn o-primary" style={{ width: '100%' }} onClick={() => { setModal(false); setReplay(0); }}>{t('Review Game', 'Oyunu İncele')}</button></div>
      </OModal>}
    </div>
  );
}
