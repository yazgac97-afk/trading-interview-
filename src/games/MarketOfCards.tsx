// Market of Cards – Group Market Making Game — rebuilt to match tradinginterview.com's own game (archive runs
// 01–05): settings (bot players 0–5; quoting time 10–40 s, reaction time 5–25 s, bot quoting time 0–30 s, time
// between rounds 60–450 s; ace value highest ±140 or lowest +10; 4–6 rounds; trading language) with a 7-step
// tutorial; the table: an oval table with every player's seat and position, the centre cards (one flips each
// round) and the revealed value; Your Market (bid / ask, size per side up to the number of other players,
// spread at most 20, quick quotes), the live quote (bid ×left · who is quoting · ask ×left) with Sell / Pass /
// Buy, your hand and its value, game settings; a missed quote deadline costs 50 unless a market is pre-filled;
// the end: Game Over (table value, your rank and final P/L, final rankings with every player's activity, centre
// cards, all hands).
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { type Card, deck, cardLabel, isRed } from '../lib/cards';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { gauss, randInt, shuffle } from '../lib/util';
import { OCard } from '../orig/O';

interface Prefs { bots: number; quoteSec: number; reactSec: number; botSec: number; betweenSec: number; aceHighest: boolean; rounds: number; lingo: boolean }
export const mocValue = (c: Card, aceHighest: boolean) => {
  if (c.r <= 10) return 10 * c.r;
  if (c.r <= 13) return (isRed(c) ? 1 : -1) * (c.r === 11 ? 110 : c.r === 12 ? 120 : 130);
  return aceHighest ? (isRed(c) ? 140 : -140) : 10;
};
const MAXSPREAD = 20, PENALTY = 50;

type Ev = { round: number; kind: 'quote'; by: number; bid: number; ask: number; id: number } | { round: number; kind: 'trade'; q: number; who: number; side: 'buy' | 'sell'; px: number } | { round: number; kind: 'penalty'; who: number } | { round: number; kind: 'reveal'; card: Card };
interface Live { id: number; by: number; bid: number; ask: number; bidLeft: number; askLeft: number; done: Set<number> }
interface G {
  round: number; turn: number; phase: 'prep' | 'react' | 'quote' | 'others' | 'between' | 'done'; deadline: number;
  live: Live | null; evs: Ev[]; pos: number[]; cash: number[]; pen: number[]; est: number[][]; qid: number; msg: string;
}

export default function MarketOfCards({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => loadPrefs<Prefs>(`${gameId}.o`, { bots: 3, quoteSec: 25, reactSec: 15, botSec: 10, betweenSec: 60, aceHighest: true, rounds: 4, lingo: false }));
  const [run, setRun] = useState(0); const [tut, setTut] = useState(-1);
  const TUT: [string, string, string, string, string][] = [
    ['GOAL', 'Trade against a hidden total', 'Every card in play has a value: your 2 private cards, each bot\'s 2 private cards and the centre cards. The true value of the table is the sum of all of them. Your P&L against that total is your score.', 'Gizli bir toplama karşı işlem', 'Oyundaki her kartın bir değeri var: sizin 2 gizli kartınız, her botun 2 gizli kartı ve ortadaki kartlar. Masanın gerçek değeri hepsinin toplamıdır. Bu toplama karşı K/Z\'niz puanınızdır.'],
    ['YOUR HAND', 'Your private information', 'Your hand is the only private information you have. A strong hand pulls the true value up, a weak hand pulls it down.', 'Gizli bilginiz', 'Eliniz sahip olduğunuz tek gizli bilgidir. Güçlü el gerçek değeri yukarı, zayıf el aşağı çeker.'],
    ['CARD VALUES', 'What each card is worth', '2–10 of any suit = card × 10. Jack: red +110 / black −110, Queen ±120, King ±130, Ace ±140 (or +10 when aces are lowest).', 'Kartların değeri', 'Her renkten 2–10 = kart × 10. Vale: kırmızı +110 / siyah −110, Kız ±120, Papaz ±130, As ±140 (aslar en düşükse +10).'],
    ['YOUR TURN: QUOTE', 'Make a market with bid and ask', 'When it is your turn, post a market: a bid you\'ll buy at and an ask you\'ll sell at, each with its own size. Bid < Ask, spread at most 20, size per side 1 up to the number of other players. The bots trade against your prices. You can pre-fill your market during other turns — when the timer runs out a pre-filled market is submitted, otherwise you pay a 50-point penalty. Centre your market around your best estimate of the true value.', 'Sıra sizde: kotasyon', 'Sıra size gelince bir piyasa verin: alacağınız bir alış ve satacağınız bir satış, her biri kendi miktarıyla. Alış < Satış, fark en çok 20, taraf başına miktar 1 ile diğer oyuncu sayısı arası. Botlar fiyatlarınıza karşı işlem yapar. Piyasanızı diğer turlarda önceden doldurabilirsiniz — süre dolunca dolu piyasa gönderilir, değilse 50 puan ceza ödersiniz. Piyasanızı gerçek değer tahmininizin çevresine kurun.'],
    ['THEIR TURN: RESPOND', 'Buy, sell, or pass — fast', 'When a bot quotes, you choose: Buy at their Ask, Sell at their Bid, or pass. You get first shot — if you pass or the timer runs out, the bots take their turn at the trade. Value > Ask → Buy; Value < Bid → Sell; Bid ≤ Value ≤ Ask → Pass. One trade per player per market. Pre-calculate your fair value before they quote.', 'Onların sırası: yanıt', 'Bir bot kotasyon verince seçersiniz: satışından alın, alışından satın ya da pas geçin. İlk hak sizde — pas geçerseniz ya da süre dolarsa botlar işlem sırası alır. Değer > Satış → Al; Değer < Alış → Sat; arada → Pas. Her piyasada oyuncu başına tek işlem. Adil değerinizi onlar kotasyon vermeden hesaplayın.'],
    ['ROUNDS', 'A centre card flips each round', 'After every round one more centre card is revealed. Re-estimate the true value after each reveal — and read the other players\' hands from the markets they make.', 'Her turda bir orta kart açılır', 'Her turdan sonra bir orta kart daha açılır. Her açılıştan sonra gerçek değeri yeniden tahmin edin — diğer oyuncuların ellerini verdikleri piyasalardan okuyun.'],
    ['SCORING', 'How you score', 'Buy profit = table value − price; sell profit = price − table value; −50 for every missed quote. Your total P&L is your final score.', 'Puanlama', 'Alış kârı = masa değeri − fiyat; satış kârı = fiyat − masa değeri; kaçırılan her kotasyon −50. Toplam K/Z\'niz son puanınızdır.'],
  ];
  const Slide = ({ k, label, sub, min, max, step = 1, unit }: { k: keyof Prefs; label: string; sub: string; min: number; max: number; step?: number; unit: string }) => <div className="fr-slide"><span><b>{label}</b><small>{sub}</small></span><b className="fr-big">{p[k] as number} <small>{unit}</small></b><input type="range" min={min} max={max} step={step} value={p[k] as number} onChange={(e) => setP({ ...p, [k]: +e.target.value })} aria-label={label} /><span className="fr-ends"><small>{min}s</small><small>{max}s</small></span></div>;
  if (!run) {
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>Market of Cards</h3><p>{t('Quote bid-ask markets on a hidden card total and trade against bot opponents.', 'Gizli bir kart toplamında alış-satış kotasyonu verin ve bot rakiplere karşı işlem yapın.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(0)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the game rules before starting', 'Başlamadan önce oyun kurallarını ayarlayın')}</small></div>
            <div className="fr-sec">{t('PLAYERS', 'OYUNCULAR')}</div>
            <div className="fr-two"><div className="fr-row"><span><b>{t('Bot Players', 'Bot Oyuncular')}</b><small>{t('Add AI opponents (max 5)', 'Yapay rakip ekleyin (en çok 5)')}</small></span><select className="o-select fr-sel" value={p.bots} onChange={(e) => setP({ ...p, bots: +e.target.value })} aria-label={t('Bot Players', 'Bot Oyuncular')}>{[0, 1, 2, 3, 4, 5].map((k) => <option key={k} value={k}>{k === 0 ? t('No bots', 'Bot yok') : `${k} ${k === 1 ? 'bot' : 'bots'}`}</option>)}</select></div><div /></div>
            <div className="fr-sec">{t('TIMING', 'ZAMANLAMA')}</div>
            <div className="fr-two"><Slide k="quoteSec" label={t('Quoting Time', 'Kotasyon Süresi')} sub={t('Time to submit your market quote', 'Piyasa kotasyonunuzu gönderme süresi')} min={10} max={40} unit="sec" /><Slide k="reactSec" label={t('Reaction Time', 'Tepki Süresi')} sub={t('Time to respond to quotes', 'Kotasyonlara yanıt süresi')} min={5} max={25} unit="sec" /></div>
            <div className="fr-two"><Slide k="botSec" label={t('Bot Quoting Time', 'Bot Kotasyon Süresi')} sub={t('Delay before a bot makes its market (0 = instant)', 'Botun piyasasını vermeden önceki bekleme (0 = anında)')} min={0} max={30} unit="sec" /><Slide k="betweenSec" label={t('Between Rounds Time', 'Turlar Arası Süre')} sub={t('Time between rounds to review new card', 'Yeni kartı incelemek için turlar arası süre')} min={60} max={450} step={10} unit="sec" /></div>
            <div className="fr-sec">{t('GAME RULES', 'OYUN KURALLARI')}</div>
            <div className="fr-two">
              <div className="fr-row"><span><b>{t('Ace Value', 'As Değeri')}</b><small>{t('How aces are valued in the game', 'Asların oyundaki değeri')}</small></span><select className="o-select fr-sel" value={p.aceHighest ? 'h' : 'l'} onChange={(e) => setP({ ...p, aceHighest: e.target.value === 'h' })} aria-label={t('Ace Value', 'As Değeri')}><option value="h">{t('Highest (Red +140, Black -140)', 'En yüksek (Kırmızı +140, Siyah -140)')}</option><option value="l">{t('Lowest (+10)', 'En düşük (+10)')}</option></select></div>
              <div className="fr-row"><span><b>{t('Number of Rounds', 'Tur Sayısı')}</b><small>{t('Rounds', 'Turlar')}</small></span><select className="o-select fr-sel" value={p.rounds} onChange={(e) => setP({ ...p, rounds: +e.target.value })} aria-label={t('Number of Rounds', 'Tur Sayısı')}>{[4, 5, 6].map((k) => <option key={k} value={k}>{k} {t('rounds', 'tur')}</option>)}</select></div>
            </div>
            <label className="fr-sw" style={{ maxWidth: 'calc(50% - 13px)' }}><span><b>{t('Trading Language', 'Trader Dili')}</b><small>{p.lingo ? t('Using trading language "Mine" and "Yours"', 'Trader dili kullanılıyor: "Mine" ve "Yours"') : t('Using simple language "Buy" and "Sell"', 'Basit dil kullanılıyor: "Al" ve "Sat"')}</small></span><button role="switch" aria-checked={p.lingo} className={`fr-switch ${p.lingo ? 'on' : ''}`} onClick={() => setP({ ...p, lingo: !p.lingo })}><i /></button></label>
          </div>
          <button className="o-btn o-go fr-start" data-go="1" onClick={() => { savePrefs(`${gameId}.o`, p); setRun((k) => k + 1); }}>{t('Start Game', 'Oyunu Başlat')}</button>
        </div>
        {tut >= 0 && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal fr-tut"><div className="o-mhead"><span className="fr-tstep">{String(tut + 1).padStart(2, '0')} / {String(TUT.length).padStart(2, '0')} {TUT[tut][0]}</span><button className="o-x" onClick={() => setTut(-1)} aria-label={t('Close', 'Kapat')}>×</button></div>
          <div className="o-mbody"><b>{t(TUT[tut][1], TUT[tut][3])}</b><p>{t(TUT[tut][2], TUT[tut][4])}</p></div>
          <div className="o-mfoot fr-tfoot"><span className="fr-dots">{TUT.map((_, k) => <i key={k} className={k === tut ? 'on' : ''} />)}</span>{tut > 0 && <button className="o-btn fr-ghost" onClick={() => setTut(tut - 1)}>← {t('Back', 'Geri')}</button>}<button className="o-btn o-primary" autoFocus onClick={() => setTut(tut + 1 < TUT.length ? tut + 1 : -1)}>{tut + 1 < TUT.length ? t('Next →', 'İleri →') : t('Finish ✓', 'Bitir ✓')}</button></div></div></div>}
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onReset={() => setRun(0)} />;
}

function Game({ p, onDone, onAgain, onReset }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void; onReset: () => void }) {
  const practice = usePractice();
  const t = useT();
  const N = p.bots + 1; const R = p.rounds; const C = R - 1;
  const val = (c: Card) => mocValue(c, p.aceHighest);
  const avg = (p.aceHighest ? 2160 : 2200) / 52;
  const names = ['You', ...Array.from({ length: p.bots }, (_, k) => `Bot ${k + 1}`)];
  const nm = (i: number) => (i === 0 ? t('You', 'Siz') : names[i]);
  const deal = useMemo(() => { const d = shuffle(deck()); return { hands: Array.from({ length: N }, (_, i) => [d[2 * i], d[2 * i + 1]]), centre: d.slice(2 * N, 2 * N + C) }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const bots = useMemo(() => Array.from({ length: N }, () => ({ noise: 4 + Math.random() * 10, th: 3 + Math.random() * 8, learn: 0.35 + Math.random() * 0.6, spread: 2 * randInt(5, 10) })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const hand = (i: number) => val(deal.hands[i][0]) + val(deal.hands[i][1]);
  const table = useMemo(() => deal.hands.reduce((a, h) => a + val(h[0]) + val(h[1]), 0) + deal.centre.reduce((a, c) => a + val(c), 0), []); // eslint-disable-line react-hooks/exhaustive-deps
  const g = useRef<G>({ round: 0, turn: 0, phase: 'prep', deadline: 0, live: null, evs: [], pos: Array(N).fill(0), cash: Array(N).fill(0), pen: Array(N).fill(0), est: Array.from({ length: N }, () => Array(N).fill(2 * avg)), qid: 0, msg: '' });
  const [, force] = useState(0); const rerender = () => force((k) => k + 1);
  const [bid, setBid] = useState(''); const [ask, setAsk] = useState(''); const [bs, setBs] = useState(1); const [asz, setAsz] = useState(1); const [err, setErr] = useState('');
  const [modal, setModal] = useState(false); const [openP, setOpenP] = useState<number | null>(null); const [tab, setTab] = useState<'hand' | 'settings'>('hand');
  const reported = useRef(false); const timers = useRef<number[]>([]);
  const G0 = g.current;
  const revealedN = Math.min(C, G0.round);
  const revealed = deal.centre.slice(0, G0.phase === 'done' ? C : revealedN);
  const revSum = (n = revealedN) => deal.centre.slice(0, n).reduce((a, c) => a + val(c), 0);
  const order = (round: number) => Array.from({ length: N }, (_, k) => (round + k) % N);
  const later = (ms: number, f: () => void) => { const id = window.setTimeout(f, ms); timers.current.push(id); };
  useEffect(() => () => timers.current.forEach((id) => clearTimeout(id)), []);

  const unknownFor = (i: number) => 2 * N + C - 2 - revealedN; // cards player i cannot see
  const fairOf = (i: number) => { const G = g.current; let f = hand(i) + revSum(); for (let j = 0; j < N; j++) if (j !== i) f += G.est[i][j]; return f + (C - revealedN) * avg; };
  const myNaive = hand(0) + revSum() + unknownFor(0) * avg;
  const trade = (q: Live, who: number, side: 'buy' | 'sell') => {
    const G = g.current; const px = side === 'buy' ? q.ask : q.bid; const d = side === 'buy' ? 1 : -1;
    G.pos[who] += d; G.cash[who] -= d * px; G.pos[q.by] -= d; G.cash[q.by] += d * px;
    if (side === 'buy') q.askLeft--; else q.bidLeft--; q.done.add(who);
    G.evs.push({ round: G.round, kind: 'trade', q: q.id, who, side, px });
  };
  const learn = (by: number, bidv: number, askv: number) => { const G = g.current; const mid = (bidv + askv) / 2; const inferred = mid - revSum() - (2 * N + C - 2 - revealedN) * avg; /* the quoter's hand, read from its mid */ for (let i = 1; i < N; i++) if (i !== by) G.est[i][by] = G.est[i][by] * (1 - bots[i].learn) + inferred * bots[i].learn; };
  const botsRespond = (q: Live, then: () => void) => {
    const list = shuffle(Array.from({ length: N - 1 }, (_, k) => k + 1).filter((i) => i !== q.by && !q.done.has(i)));
    const step = (k: number) => {
      if (k >= list.length) { then(); return; }
      const i = list[k]; const f = fairOf(i); const b = bots[i];
      if (q.askLeft > 0 && f - q.ask > b.th) { trade(q, i, 'buy'); sfx.fill(); }
      else if (q.bidLeft > 0 && q.bid - f > b.th) { trade(q, i, 'sell'); sfx.fill(); }
      rerender(); later(450, () => step(k + 1));
    };
    later(350, () => step(0));
  };
  const startTurn = () => {
    const G = g.current; const who = order(G.round)[G.turn]; G.live = null;
    if (who === 0) { G.phase = 'quote'; G.deadline = Date.now() + p.quoteSec * 1000; G.msg = t('Your turn — make a market!', 'Sıra sizde — piyasa verin!'); }
    else { G.phase = 'prep'; G.deadline = Date.now() + p.botSec * 1000; G.msg = t(`${names[who]} is making a market…`, `${names[who]} piyasa hazırlıyor…`); }
    rerender();
  };
  const nextTurn = () => {
    const G = g.current; G.live = null;
    if (G.turn + 1 < N) { G.turn++; startTurn(); return; }
    if (G.round + 1 < R) { const card = deal.centre[G.round]; G.evs.push({ round: G.round, kind: 'reveal', card }); G.phase = 'between'; G.deadline = Date.now() + p.betweenSec * 1000; G.msg = t(`Card revealed: ${cardLabel(card)} (${val(card) > 0 ? '+' : ''}${val(card)})`, `Açılan kart: ${cardLabel(card)} (${val(card) > 0 ? '+' : ''}${val(card)})`); sfx.news(); rerender(); return; }
    G.phase = 'done'; G.msg = t('Game over', 'Oyun bitti'); sfx.end(); setModal(true); rerender();
  };
  const nextRound = () => { const G = g.current; G.round++; G.turn = 0; startTurn(); };
  const postBot = (who: number) => {
    const G = g.current; const b = bots[who]; const mid = hand(who) + revSum() + unknownFor(who) * avg + gauss() * b.noise; /* bots quote on their own hand; they trade on what they read from others */ const bidv = Math.round(mid - b.spread / 2); const askv = bidv + b.spread;
    const q: Live = { id: G.qid++, by: who, bid: bidv, ask: askv, bidLeft: randInt(1, Math.max(1, N - 1)), askLeft: randInt(1, Math.max(1, N - 1)), done: new Set() };
    G.live = q; G.evs.push({ round: G.round, kind: 'quote', by: who, bid: bidv, ask: askv, id: q.id }); learn(who, bidv, askv);
    G.phase = 'react'; G.deadline = Date.now() + p.reactSec * 1000; G.msg = t('Respond to the market!', 'Piyasaya yanıt verin!'); sfx.tick(); rerender();
  };
  const respond = (side: 'buy' | 'sell' | 'pass') => {
    const G = g.current; const q = G.live; if (G.phase !== 'react' || !q) return;
    if (side !== 'pass') { if ((side === 'buy' ? q.askLeft : q.bidLeft) <= 0) return; trade(q, 0, side); sfx.fill(); }
    q.done.add(0); G.phase = 'others'; G.msg = t('Bots are trading…', 'Botlar işlem yapıyor…'); rerender();
    botsRespond(q, () => later(500, nextTurn));
  };
  const valid = () => { const b = Number(bid), a = Number(ask); if (bid.trim() === '' || ask.trim() === '' || !Number.isFinite(b) || !Number.isFinite(a)) return t('Enter a bid and an ask.', 'Alış ve satış girin.'); if (b >= a) return t('Bid must be below ask.', 'Alış satıştan küçük olmalı.'); if (a - b > MAXSPREAD) return t(`Spread is at most ${MAXSPREAD}.`, `Fark en çok ${MAXSPREAD}.`); return ''; };
  const submit = (auto = false) => {
    const G = g.current; if (G.phase !== 'quote') return;
    const e = valid();
    if (e) { if (!auto) { setErr(e); return; } G.pen[0]++; G.evs.push({ round: G.round, kind: 'penalty', who: 0 }); sfx.bad(); G.phase = 'others'; rerender(); later(700, nextTurn); return; }
    setErr(''); const b = Math.round(Number(bid)), a = Math.round(Number(ask));
    const q: Live = { id: G.qid++, by: 0, bid: b, ask: a, bidLeft: bs, askLeft: asz, done: new Set([0]) };
    G.live = q; G.evs.push({ round: G.round, kind: 'quote', by: 0, bid: b, ask: a, id: q.id }); learn(0, b, a);
    G.phase = 'others'; G.msg = t('Bots are trading on your market…', 'Botlar piyasanızda işlem yapıyor…'); rerender();
    botsRespond(q, () => later(500, nextTurn));
  };
  const submitRef = useRef(submit); submitRef.current = submit; // the clock reads the latest inputs
  // the clock: deadlines for bot quoting, reacting, quoting and the break between rounds
  useEffect(() => { later(600, startTurn); const id = setInterval(() => { const G = g.current; if (practice && (G.phase === 'react' || G.phase === 'quote' || G.phase === 'between')) return; if (Date.now() < G.deadline) { if (G.phase === 'react' || G.phase === 'quote' || G.phase === 'between' || G.phase === 'prep') rerender(); return; }
    if (G.phase === 'prep') postBot(order(G.round)[G.turn]); else if (G.phase === 'react') respond('pass'); else if (G.phase === 'quote') submitRef.current(true); else if (G.phase === 'between') nextRound(); }, 250);
  return () => clearInterval(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const G = g.current; const done = G.phase === 'done';
  const pnl = (i: number) => G.cash[i] + G.pos[i] * table - G.pen[i] * PENALTY;
  const ranked = Array.from({ length: N }, (_, i) => i).sort((a, b) => pnl(b) - pnl(a));
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: pnl(0), label: `${p.bots} bots · ${R} rounds · ace ${p.aceHighest ? '±140' : '+10'}`, detail: `table ${table} · rank ${ranked.indexOf(0) + 1}/${N} · ${G.evs.filter((e) => e.kind === 'trade' && e.who === 0).length} trades` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const left: number | string = practice && (G.phase === 'react' || G.phase === 'quote' || G.phase === 'between') ? '∞' : Math.max(0, Math.ceil((G.deadline - Date.now()) / 1000));
  const whose = G.phase === 'done' ? -1 : order(G.round)[G.turn];
  const buyL = p.lingo ? 'Mine' : t('Buy', 'Al'), sellL = p.lingo ? 'Yours' : t('Sell', 'Sat');
  const q = G.live;
  const qc = Math.round(myNaive / 10) * 10;
  const quick = [-100, -50, 0, 50, 100].map((d) => [qc + d - 10, qc + d + 10]);
  const medal = (k: number) => (k === 0 ? '🥇' : k === 1 ? '🥈' : k === 2 ? '🥉' : `#${k + 1}`);
  const sv = (v: number) => `${v > 0 ? '+' : ''}${v}`;

  const Activity = ({ i }: { i: number }) => {
    const byRound: Ev[][] = Array.from({ length: R }, () => []);
    for (const e of G.evs) {
      if (e.kind === 'reveal') byRound[e.round].push(e);
      else if (e.kind === 'penalty' && e.who === i) byRound[e.round].push(e);
      else if (e.kind === 'quote') { const tr = G.evs.filter((x) => x.kind === 'trade' && x.q === e.id); if (e.by === i || tr.some((x) => x.kind === 'trade' && x.who === i)) byRound[e.round].push(e); }
    }
    return <div className="mc-act">{byRound.map((evs, r) => evs.length ? <div key={r}><small className="mc-rh">{t('ROUND', 'TUR')} {r + 1}</small>{evs.map((e, k) => {
      if (e.kind === 'reveal') return <div key={k} className="mc-rev">🂠 {t('Card revealed', 'Kart açıldı')}: <b className={isRed(e.card) ? 'red' : ''}>{cardLabel(e.card)}</b> <span className="o-up">{sv(val(e.card))}</span></div>;
      if (e.kind === 'penalty') return <div key={k} className="mc-pen">{nm(e.who)} {t('quoted too slow', 'kotasyonda geç kaldı')}<small>⏱ {t('Penalty', 'Ceza')}: −{PENALTY}</small></div>;
      if (e.kind !== 'quote') return null;
      const tr = G.evs.filter((x) => x.kind === 'trade' && x.q === e.id) as Extract<Ev, { kind: 'trade' }>[];
      return <div key={k} className={`mc-q ${e.by === 0 ? 'me' : ''}`}><small>{nm(e.by)} {t('quoted', 'kotasyon verdi')}</small><div className="mc-qb"><span className="o-up">{e.bid}</span><i /><span className="o-down">{e.ask}</span></div>
        {tr.map((x, m) => <small key={m} className={x.who === 0 ? 'mc-me' : ''}>└ {nm(x.who)} {x.side === 'buy' ? t('bought', 'aldı') : t('sold', 'sattı')} @ {x.px}</small>)}</div>;
    })}</div> : null).reverse()}</div>;
  };

  // seats around the oval: you at the top, the others clockwise
  const seat = (i: number) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / N; return { left: `${50 + 46 * Math.cos(a)}%`, top: `${50 + 44 * Math.sin(a)}%` }; };
  return (
    <div className="fr-game mc-game">
      <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onReset}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
      <div className="fr-head"><div><h3>Market of Cards</h3><small>{done ? t('Game Over', 'Oyun Bitti') : `${t('Round', 'Tur')} ${G.round + 1} / ${R} · ${t('Turn', 'Sıra')} ${G.turn + 1} / ${N}`}</small></div><div className="mc-hp"><small>{t('Your Position', 'Pozisyonunuz')}</small><b className={G.pos[0] >= 0 ? 'o-up' : 'o-down'}>{sv(G.pos[0])}</b>{done && <button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button>}</div></div>
      <div className="mc-grid">
        <div className="mc-left">
          <div className={`mc-banner ${G.phase === 'quote' || G.phase === 'react' ? 'hot' : ''}`}>{G.msg}{(G.phase === 'react' || G.phase === 'quote' || G.phase === 'prep') && <b> {left}s</b>}{G.phase === 'between' && <><b> {left}s</b> <button className="o-btn o-primary sm" onClick={nextRound}>{t('Start next round', 'Sonraki tura başla')}</button></>}</div>
          <div className="mc-table"><div className="mc-felt">
            <div className="mc-centre">{Array.from({ length: C }, (_, k) => <div key={k} className="mc-cc">{k < revealed.length ? <OCard card={revealed[k]} size="sm" /> : <span className="mc-hid">?</span>}</div>)}</div>
            <div className="mc-rv">{t('Revealed value', 'Açılan değer')}: <b className="o-up">{sv(revealed.reduce((a, c) => a + val(c), 0))}</b></div>
          </div>
            {Array.from({ length: N }, (_, i) => <div key={i} className={`mc-seat ${whose === i ? 'turn' : ''} ${i === 0 ? 'me' : ''}`} style={seat(i)}>
              {whose === i && <span className="mc-tt">{t('TURN', 'SIRA')}</span>}
              <div className="mc-hc">{(i === 0 || done ? deal.hands[i] : [undefined, undefined]).map((c, k) => <OCard key={k} card={c} back={!c} size="sm" />)}</div>
              <div className="mc-who"><i>{i === 0 ? 'Y' : 'B'}</i><span><b>{nm(i)}</b><small>Pos: {sv(G.pos[i])}</small></span></div>
            </div>)}
          </div>
          {done && <div className="fr-card"><b>{t('All Hands', 'Tüm Eller')}</b><div className="mc-hands">{Array.from({ length: N }, (_, i) => <div key={i} className="mc-hcol"><div className="mc-hh"><b>{nm(i)}</b><span>{deal.hands[i].map((c, k) => <OCard key={k} card={c} size="sm" />)}</span><small>{t('Hand', 'El')} {sv(hand(i))} · P/L <b className={pnl(i) >= 0 ? 'o-up' : 'o-down'}>{sv(Math.round(pnl(i)))}</b></small></div><Activity i={i} /></div>)}</div></div>}
        </div>
        <div className="mc-right">
          {!done && <>
            <div className={`fr-card mc-ym ${G.phase === 'quote' ? 'hot' : ''}`}><div className="mc-ymh"><b>{t('Your Market', 'Piyasanız')}</b>{G.phase === 'quote' && <span className="mc-badge">{t('Your turn — submit!', 'Sıra sizde — gönderin!')}</span>}</div>
              <div className="mc-in"><label><small>{t('Bid', 'Alış')}</small><input inputMode="numeric" placeholder="e.g., 450" value={bid} onChange={(e) => setBid(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} /></label><label><small>{t('Ask', 'Satış')}</small><input inputMode="numeric" placeholder="e.g., 470" value={ask} onChange={(e) => setAsk(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} /></label></div>
              <div className="mc-in">{[[bs, setBs], [asz, setAsz]].map(([v, set], k) => <div key={k} className="mc-step"><small>{t('Size', 'Miktar')}</small><button onClick={() => (set as (n: number) => void)(Math.max(1, (v as number) - 1))} aria-label={t('Smaller size', 'Daha az')}>−</button><b>{v as number}</b><button onClick={() => (set as (n: number) => void)(Math.min(Math.max(1, N - 1), (v as number) + 1))} aria-label={t('Larger size', 'Daha çok')}>+</button></div>)}</div>
              <small className="mc-spr">{t('Spread', 'Fark')}: {bid && ask && Number.isFinite(Number(ask) - Number(bid)) ? Number(ask) - Number(bid) : '—'} ({t('max', 'en çok')} {MAXSPREAD})</small>
              <button className="o-btn mc-sub" data-enter="1" disabled={G.phase !== 'quote'} onClick={() => submit()}>{t('Submit Quote', 'Kotasyonu Gönder')}</button>{err && <small className="o-down">{err}</small>}
              <small className="faint">{t('Quick quotes (spread 20):', 'Hızlı kotasyonlar (fark 20):')}</small><div className="mc-qq">{quick.map(([b, a]) => <button key={b} onClick={() => { setBid(String(b)); setAsk(String(a)); }}>{b}/{a}</button>)}</div>
              {G.phase !== 'quote' && <small className="faint">{t('You can pre-fill your market now; it is submitted when your turn\u2019s timer runs out.', 'Piyasanızı şimdiden doldurabilirsiniz; sıranızın süresi dolunca gönderilir.')}</small>}</div>
            <div className={`fr-card mc-lq ${q ? 'on' : ''}`}>{q ? <><div><small>{t('BID', 'ALIŞ')}</small><b>{q.bid}</b><small>×{q.bidLeft} {t('left', 'kaldı')}</small></div><span><b>{nm(q.by)}</b><small>{t('is quoting', 'kotasyon veriyor')}</small></span><div><small>{t('ASK', 'SATIŞ')}</small><b>{q.ask}</b><small>×{q.askLeft} {t('left', 'kaldı')}</small></div></> : <small className="faint">{t('No live market', 'Canlı piyasa yok')}</small>}</div>
            <div className="mc-act3"><button className="fr-sell" disabled={G.phase !== 'react' || !q || q.bidLeft <= 0} onClick={() => respond('sell')}>{sellL}{q && q.by !== 0 && <small>@ {q.bid} (×{q.bidLeft})</small>}</button><button className="mc-pass" disabled={G.phase !== 'react'} onClick={() => respond('pass')}>{t('Pass', 'Pas')}</button><button className="fr-buy" disabled={G.phase !== 'react' || !q || q.askLeft <= 0} onClick={() => respond('buy')}>{buyL}{q && q.by !== 0 && <small>@ {q.ask} (×{q.askLeft})</small>}</button></div>
          </>}
          <div className="fr-card mc-tabs"><div className="mc-tb"><button className={tab === 'hand' ? 'on' : ''} onClick={() => setTab('hand')}>{t('Your Hand', 'Eliniz')}</button><button className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>{t('Game Settings', 'Oyun Ayarları')}</button></div>
            {tab === 'hand' ? <><div className="mc-mh">{deal.hands[0].map((c, k) => <div key={k}><OCard card={c} size="md" /><b className={val(c) >= 0 ? 'o-up' : 'o-down'}>{sv(val(c))}</b></div>)}</div><div className="mc-hv">{t('Hand value', 'El değeri')}: <b className={hand(0) >= 0 ? 'o-up' : 'o-down'}>{sv(hand(0))}</b></div></>
              : <div className="mc-set">{[[t('Ace', 'As'), p.aceHighest ? t('Highest (±140)', 'En yüksek (±140)') : t('Lowest (+10)', 'En düşük (+10)')], [t('Max Spread', 'En Büyük Fark'), String(MAXSPREAD)], [t('Centre Cards', 'Orta Kartlar'), String(C)], [t('Players', 'Oyuncular'), String(N)], [t('Language', 'Dil'), p.lingo ? t('Trading', 'Trader') : t('Standard', 'Standart')]].map(([a, b]) => <div key={a}><span>{a}</span><b>{b}</b></div>)}</div>}</div>
          {done && <div className="fr-card"><b>{t('Final Rankings', 'Son Sıralama')}</b>{ranked.map((i, k) => <div key={i} className={`mc-rk ${i === 0 ? 'me' : ''}`}><span>{medal(k)}</span><b>{nm(i)}</b><span className="grow" /><b className={pnl(i) >= 0 ? 'o-up' : 'o-down'}>{sv(Math.round(pnl(i)))}</b></div>)}</div>}
        </div>
      </div>
      {modal && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal mc-over">
        <div className="mc-oh"><h3>{t('Game Over!', 'Oyun Bitti!')}</h3><small>{t('Table Value', 'Masa Değeri')}: <b>{table}</b></small></div>
        <div className="o-mbody"><div className="mc-res"><small>{t('Your Result', 'Sonucunuz')}</small><b>{ranked[0] === 0 ? `🥇 ${t('Winner!', 'Kazandınız!')}` : `${medal(ranked.indexOf(0))} ${t('Rank', 'Sıra')} ${ranked.indexOf(0) + 1}`}</b><span className={pnl(0) >= 0 ? 'o-up' : 'o-down'}>{t('Final P/L', 'Son K/Z')}: {sv(Math.round(pnl(0)))}</span>{G.pen[0] > 0 && <small className="o-down">{t(`Includes ${G.pen[0]} × −${PENALTY} for missed quotes`, `Kaçırılan kotasyonlar için ${G.pen[0]} × −${PENALTY} dahil`)}</small>}</div>
          <b>{t('Final Rankings', 'Son Sıralama')}</b><small className="faint" style={{ display: 'block', marginBottom: 6 }}>{t('Click on a player to see their activity', 'Etkinliğini görmek için bir oyuncuya tıklayın')}</small>
          {ranked.map((i, k) => <div key={i}><button className={`mc-rk mc-rkb ${i === 0 ? 'me' : ''}`} onClick={() => setOpenP(openP === i ? null : i)} aria-expanded={openP === i}><span>{medal(k)}</span><span className="mc-rn"><b>{nm(i)}</b>{i === 0 && <small> ({t('You', 'Siz')})</small>}<span className="mc-hc">{deal.hands[i].map((c, m) => <OCard key={m} card={c} size="sm" />)}</span></span><span className="grow" /><b className={pnl(i) >= 0 ? 'o-up' : 'o-down'}>{sv(Math.round(pnl(i)))}</b><span>{openP === i ? '▲' : '▼'}</span></button>{openP === i && <Activity i={i} />}</div>)}
          <b style={{ display: 'block', marginTop: 10 }}>{t('Center Cards', 'Orta Kartlar')}</b><div className="mc-mh">{deal.centre.map((c, k) => <div key={k}><OCard card={c} size="sm" /><b className={val(c) >= 0 ? 'o-up' : 'o-down'}>{sv(val(c))}</b></div>)}</div></div>
        <div className="o-mfoot"><button className="o-btn o-primary" style={{ width: '100%' }} autoFocus onClick={() => setModal(false)}>{t('Review Game', 'Oyunu İncele')}</button></div></div></div>}
    </div>
  );
}
