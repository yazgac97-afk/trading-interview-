// Probability Betting Game — rebuilt to match tradinginterview.com's own game (archive runs 01–02):
// settings card (Number of Rounds, Events per Category, Round Timer, Ace Value, Bet Type, Starting Balance) with a
// 7-step "How to play"; the "Game starting in…" countdown; each round's board with the controls bar (Selected,
// Total Bet, Remaining, Clear All, Skip round / Submit Bets), the Dice / Cards / Coins columns of events quoted at
// net odds X:1 with −50 / −10 / +10 / +50 sizing, and the Special Bets (Insurance, Boost); the round results with
// the dice, cards and coins revealed; the "Tab switch detected" rule; and the Game Review with Score Breakdown
// (Decision Quality 0–7, Sizing Efficiency 0–3, Arbitrage Bonus, Round Bonus), Performance and Round Review.
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { makeOffers, pnlDistribution, rollOutcome, SITE_EVENTS, type Cat, type Offer, type Outcome } from '../lib/probevents';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { OCard, ODie, OTimer } from '../orig/O';

interface Prefs { rounds: number; perCat: number; timer: boolean; aceHigh: boolean; fixed: boolean }
interface Special { odds: number }
interface RoundLog { offers: Offer[]; stakes: number[]; ins: number; boost: number; insOdds: number; boostOdds: number; outcome: Outcome; pnl: number; balBefore: number; arb: boolean; tabbed: boolean }
const START = 1000, FIXED = 50, ROUND_SEC = 60;
const money = (x: number) => `$${Math.round(x).toLocaleString('en-US')}`;
const oddsTxt = (o: number) => `${o.toFixed(2)}:1`;
/** Edge bucket as the review groups it: Small (1–10%), Medium (10–20%), Large (>20%). */
const bucket = (e: number) => { const a = Math.abs(e); return a < 0.005 ? 0 : a <= 0.1 ? 1 : a <= 0.2 ? 2 : 3; };
/** Kelly fraction at net odds b: f* = (b·p − (1 − p)) / b. */
const kellyF = (p: number, b: number) => Math.max(0, (b * p - (1 - p)) / b);

/** Score as the site breaks it down: Decision Quality (0–7), Sizing Efficiency (0–3), Arbitrage Bonus (+0.5 per round), Round Bonus. */
export function pbScore(logs: RoundLog[], rounds: number, fixed: boolean) {
  let avail = 0, earned = 0; const effs: number[] = []; let arb = 0;
  for (const l of logs) {
    if (l.tabbed) continue;
    l.offers.forEach((o, i) => {
      const b = bucket(o.edge);
      if (o.edge > 0.005) { avail += b; if (l.stakes[i] > 0) { earned += b; const k = kellyF(o.p, o.odds) * l.balBefore; effs.push(k > 0 ? Math.max(0, 1 - Math.abs(l.stakes[i] - k) / k) : 0); } }
      else if (o.edge < -0.005 && l.stakes[i] > 0) earned -= b;
    });
    if (l.arb) arb += 0.5;
  }
  const dq = avail ? Math.max(0, (7 * earned) / avail) : 0;
  const sz = fixed ? 0 : effs.length ? (3 * effs.reduce((a, b) => a + b, 0)) / effs.length : 0;
  const rb = rounds >= 9 ? 1.5 : rounds >= 7 ? 1 : rounds >= 5 ? 0.5 : 0;
  return { dq, sz, arb, rb, avail, earned: Math.max(0, earned), effAvg: effs.length ? effs.reduce((a, b) => a + b, 0) / effs.length : 0, total: Math.round((dq + sz + arb + rb) * 10) / 10 };
}

const TUT: [string, string, string, string][] = [
  ['Your starting balance', 'You start with $1,000. The goal is to grow it over the rounds; do not go all-in early.', 'Başlangıç bakiyeniz', '1.000 $ ile başlarsınız. Amaç bunu turlar boyunca büyütmek; erken her şeyi riske atmayın.'],
  ['Three categories of events', 'Each round quotes events on two dice, two cards dealt from a fresh deck and three coins. Be selective.', 'Üç olay kategorisi', 'Her tur iki zar, yeni desteden çekilen iki kart ve üç para üzerine olaylar sunar. Seçici olun.'],
  ['How odds work', 'Odds are net: a winning bet pays bet × odds. The odds can be mispriced against the true probability.', 'Oranlar nasıl işler', 'Oranlar nettir: kazanan bahis bahis × oran öder. Oranlar gerçek olasılığa göre yanlış fiyatlanmış olabilir.'],
  ['Select events and size your bets', 'Click an event to select it, then use −50 / −10 / +10 / +50 or type the amount. Click again to deselect. Size by your edge (Kelly).', 'Olay seçin ve bahsi boyutlayın', 'Bir olaya tıklayıp seçin, sonra −50 / −10 / +10 / +50 ile ya da yazarak tutarı ayarlayın. Kaldırmak için tekrar tıklayın. Avantajınıza göre boyutlayın (Kelly).'],
  ['Submit your bets', 'The controls bar shows how many events are selected, the total bet and what remains. Submit Bets, or Skip round.', 'Bahisleri gönderin', 'Kontrol çubuğu seçili olay sayısını, toplam bahsi ve kalanı gösterir. Submit Bets ya da Skip round.'],
  ['Outcomes are revealed', 'A win pays bet × odds; a loss costs the bet. Insurance pays if your other bets lose overall, Boost if they make money.', 'Sonuçlar açılır', 'Kazanç bahis × oran öder; kayıp bahsi götürür. Insurance diğer bahisleriniz toplamda kaybederse, Boost kazanırsa öder.'],
  ['How you are scored', 'Score = decision quality (0–7) + sizing (0–3), +0.5 for every arbitrage round and a bonus for longer games.', 'Puanlama', 'Puan = karar kalitesi (0–7) + boyutlama (0–3), her arbitraj turu için +0,5 ve uzun oyunlar için bonus.'],
];
const CAT: Record<Cat, { en: string; tr: string; i: string }> = { dice: { en: 'Dice', tr: 'Zarlar', i: '🎲' }, cards: { en: 'Cards', tr: 'Kartlar', i: '🃏' }, coins: { en: 'Coins', tr: 'Paralar', i: '🪙' } };

export default function ProbBetting({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => ({ rounds: 5, perCat: 2, timer: false, aceHigh: true, fixed: false, ...loadPrefs<Partial<Prefs>>(`${gameId}.o`, {}) }));
  const [run, setRun] = useState(0); const [tut, setTut] = useState(-1); const [count, setCount] = useState(0);
  useEffect(() => { if (count <= 0) return; const id = setTimeout(() => { if (count === 1) setRun((r) => r + 1); setCount(count - 1); }, 700); return () => clearTimeout(id); }, [count]);
  if (!run) {
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>Probability Betting</h3><p>{t('Spot mispriced odds on dice, cards and coins, bet on the good ones and size them well to grow your balance.', 'Zar, kart ve paralardaki yanlış fiyatlanmış oranları bulun, iyilerine bahis yapın ve bakiyenizi büyütmek için iyi boyutlayın.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(0)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the game rules before starting', 'Başlamadan önce oyun kurallarını ayarlayın')}</small></div>
            <div className="fr-sec">{t('GAME RULES', 'OYUN KURALLARI')}</div>
            <div className="fr-two">
              <div className="fr-slide"><span><b>{t('Number of Rounds', 'Tur Sayısı')}</b><small>{t('Betting rounds to play', 'Oynanacak bahis turu')}</small></span><b className="fr-big">{p.rounds} <small>{t('rounds', 'tur')}</small></b>
                <input type="range" min={3} max={10} value={p.rounds} onChange={(e) => setP({ ...p, rounds: +e.target.value })} aria-label={t('Number of Rounds', 'Tur Sayısı')} /><span className="fr-ends"><small>3</small><small>10</small></span><small>{t(`Total events: ${p.perCat * 3} per round`, `Toplam olay: tur başına ${p.perCat * 3}`)}</small></div>
              <div className="fr-slide"><span><b>{t('Events per Category', 'Kategori Başına Olay')}</b><small>{t('Betting options per dice/cards/coins', 'Zar/kart/para başına bahis seçeneği')}</small></span><b className="fr-big">{p.perCat} <small>{t('events', 'olay')}</small></b>
                <input type="range" min={1} max={5} value={p.perCat} onChange={(e) => setP({ ...p, perCat: +e.target.value })} aria-label={t('Events per Category', 'Kategori Başına Olay')} /><span className="fr-ends"><small>1</small><small>5</small></span></div>
            </div>
            <label className="fr-sw"><span><b>{t('Round Timer', 'Tur Sayacı')}</b><small>{t('Put a time limit on each round, like in multiplayer', 'Her tura çok oyunculudaki gibi süre sınırı koy')}</small></span><button role="switch" aria-checked={p.timer} className={`fr-switch ${p.timer ? 'on' : ''}`} onClick={() => setP({ ...p, timer: !p.timer })}><i /></button></label>
            <div className="fr-sec">{t('OPTIONS', 'SEÇENEKLER')}</div>
            <div className="pb-opt"><b>{t('Ace Value', 'As Değeri')}</b><small>{t('Value of Ace in card events', 'Kart olaylarında asın değeri')}</small><div className="pb-seg">{[false, true].map((h) => <button key={String(h)} className={p.aceHigh === h ? 'on' : ''} onClick={() => setP({ ...p, aceHigh: h })}>{h ? t('High (14)', 'Yüksek (14)') : t('Low (1)', 'Düşük (1)')}</button>)}</div></div>
            <div className="pb-opt"><b>{t('Bet Type', 'Bahis Türü')}</b><small>{p.fixed ? t(`Every bet is a fixed ${money(FIXED)} (tests decisions only)`, `Her bahis sabit ${money(FIXED)} (yalnızca kararları ölçer)`) : t('Players choose their own bet amounts (tests sizing skill)', 'Oyuncular bahis tutarını kendi seçer (boyutlama becerisini ölçer)')}</small><div className="pb-seg">{[false, true].map((f) => <button key={String(f)} className={p.fixed === f ? 'on' : ''} onClick={() => setP({ ...p, fixed: f })}>{f ? t('Fixed', 'Sabit') : t('Variable', 'Değişken')}</button>)}</div></div>
            <div className="nc-start"><span><b>{t('Starting Balance', 'Başlangıç Bakiyesi')}</b><small>{t('Each player starts with this amount', 'Her oyuncu bu tutarla başlar')}</small></span><b className="fr-big">$1000</b></div>
          </div>
          <button className="o-btn o-go fr-start" data-go="1" onClick={() => { savePrefs(`${gameId}.o`, p); setCount(3); }}>{t('Start Game', 'Oyunu Başlat')}</button>
        </div>
        {count > 0 && <div className="o-modal-bg"><div className="pb-count"><small>{t('Game starting in...', 'Oyun başlıyor...')}</small><b>{count}</b></div></div>}
        {tut >= 0 && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal fr-tut"><div className="o-mhead"><span className="fr-tstep">{String(tut + 1).padStart(2, '0')} / {TUT.length}</span><button className="o-x" onClick={() => setTut(-1)} aria-label={t('Close', 'Kapat')}>×</button></div>
          <div className="o-mbody"><b>{t(TUT[tut][0], TUT[tut][2])}</b><p>{t(TUT[tut][1], TUT[tut][3])}</p></div>
          <div className="o-mfoot fr-tfoot"><span className="fr-dots">{TUT.map((_, k) => <i key={k} className={k === tut ? 'on' : ''} />)}</span>{tut > 0 && <button className="o-btn fr-ghost" onClick={() => setTut(tut - 1)}>← {t('Back', 'Geri')}</button>}<button className="o-btn o-primary" autoFocus onClick={() => setTut(tut + 1 < TUT.length ? tut + 1 : -1)}>{tut + 1 < TUT.length ? t('Next →', 'İleri →') : t('Done', 'Bitti')}</button></div></div></div>}
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun(0)} />;
}

const specOdds = () => Math.round((0.8 + Math.random() * 0.4) * 100) / 100;

function Game({ p, onDone, onAgain }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const t = useT();
  const fresh = () => ({ offers: makeOffers(p.perCat, p.aceHigh, SITE_EVENTS), ins: { odds: specOdds() } as Special, boost: { odds: specOdds() } as Special });
  const [cur, setCur] = useState(fresh);
  const [sel, setSel] = useState<Record<string, number>>({}); // key → stake (offer index or 'ins' / 'boost')
  const [bal, setBal] = useState(START);
  const [logs, setLogs] = useState<RoundLog[]>([]);
  const [shown, setShown] = useState<RoundLog | null>(null);
  const [review, setReview] = useState<'score' | 'perf' | 'rounds' | null>(null);
  const [tabbed, setTabbed] = useState(false);
  const reported = useRef(false);
  const roundNo = logs.length + (shown ? 0 : 1);
  useEffect(() => { const h = () => { if (document.hidden && !shown) setTabbed(true); }; document.addEventListener('visibilitychange', h); return () => document.removeEventListener('visibilitychange', h); }, [shown]);

  const keys = Object.keys(sel); const total = keys.reduce((s, k) => s + sel[k], 0); const remaining = bal - total;
  const toggle = (k: string) => setSel((s) => { const n = { ...s }; if (k in n) delete n[k]; else n[k] = Math.min(p.fixed ? FIXED : 50, Math.max(0, bal - total)); return n; });
  const adj = (k: string, d: number) => setSel((s) => ({ ...s, [k]: Math.max(0, Math.min(s[k] + d, s[k] + (bal - total))) }));
  const setAmt = (k: string, v: number) => setSel((s) => { const other = total - s[k]; return { ...s, [k]: Math.max(0, Math.min(Math.round(v) || 0, bal - other)) }; });

  const submit = (skip: boolean) => {
    const st = cur.offers.map((_, i) => (skip ? 0 : sel[String(i)] ?? 0));
    const insS = skip ? 0 : sel.ins ?? 0, boostS = skip ? 0 : sel.boost ?? 0;
    const o = rollOutcome();
    const reg = cur.offers.reduce((s, of, i) => s + (st[i] ? (of.ev.test(o, p.aceHigh) ? st[i] * of.odds : -st[i]) : 0), 0);
    const insP = insS ? (reg < 0 ? insS * cur.ins.odds : -insS) : 0, boostP = boostS ? (reg > 0 ? boostS * cur.boost.odds : -boostS) : 0;
    const pnl = Math.round((reg + insP + boostP) * 100) / 100;
    let arb = false;
    if ((insS || boostS) && st.some((x) => x > 0)) {
      const dist = pnlDistribution(cur.offers.map((offer, i) => ({ offer, stake: st[i] })), p.aceHigh);
      arb = [...dist.keys()].every((v) => v + (insS ? (v < 0 ? insS * cur.ins.odds : -insS) : 0) + (boostS ? (v > 0 ? boostS * cur.boost.odds : -boostS) : 0) > 0);
    }
    const log: RoundLog = { offers: cur.offers, stakes: st, ins: insS, boost: boostS, insOdds: cur.ins.odds, boostOdds: cur.boost.odds, outcome: o, pnl, balBefore: bal, arb, tabbed };
    setLogs((l) => [...l, log]); setBal((b) => Math.round((b + pnl) * 100) / 100); setShown(log); setSel({}); setTabbed(false);
    if (!skip && st.some((x) => x > 0)) (pnl >= 0 ? sfx.good : sfx.bad)();
  };
  const next = () => { setShown(null); setCur(fresh()); };
  const over = logs.length >= p.rounds && !shown;
  const sc = pbScore(logs, p.rounds, p.fixed);
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score: Math.round(sc.total * (bal - START) * 100) / 100, label: `${p.rounds} rounds · ${p.perCat}/cat · ${p.fixed ? 'fixed' : 'variable'}`, detail: `skill ${sc.total.toFixed(1)} · ${money(bal)}` }); setReview('score'); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const outcomeBox = (cat: Cat, o: Outcome | null) => (
    <div className="pb-res">{!o ? <><small>{t('Awaiting result...', 'Sonuç bekleniyor...')}</small><div className="pb-q">{Array.from({ length: cat === 'coins' ? 3 : 2 }, (_, i) => <span key={i}>?</span>)}</div></>
      : cat === 'dice' ? <><small>{t('Sum', 'Toplam')}: {o.dice[0] + o.dice[1]}</small><div className="pb-q">{o.dice.map((d, i) => <ODie key={i} value={d} size="sm" />)}</div></>
        : cat === 'cards' ? <><small>{t('Sum', 'Toplam')}: {[o.cards[0], o.cards[2]].reduce((s, r) => s + (r === 14 && !p.aceHigh ? 1 : r), 0)}</small><div className="pb-q">{[0, 2].map((k) => <OCard key={k} card={{ r: o.cards[k], s: o.cards[k + 1] as 0 | 1 | 2 | 3 }} size="sm" aceLow={!p.aceHigh} />)}</div></>
          : <><small>{o.coins.filter(Boolean).length}H / {o.coins.filter((x) => !x).length}T</small><div className="pb-q">{o.coins.map((c, i) => <span key={i} className={`pb-coin ${c ? 'h' : ''}`}>{c ? 'H' : 'T'}</span>)}</div></>}</div>
  );
  const evCard = (o: Offer, i: number, log: RoundLog | null) => {
    const k = String(i); const on = !log && k in sel; const won = log ? o.ev.test(log.outcome, p.aceHigh) : null; const bet = log ? log.stakes[i] : 0;
    return (
      <div key={i} className={`pb-ev ${on ? 'on' : ''} ${log ? (bet ? (won ? 'won' : 'lost') : won ? 'hit' : '') : ''}`} role={log ? undefined : 'button'} tabIndex={log ? undefined : 0} onClick={() => !log && toggle(k)} onKeyDown={(e) => { if (!log && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(k); } }} aria-pressed={log ? undefined : on}>
        <div className="pb-evh"><span>{CAT[o.ev.cat].i} {t(CAT[o.ev.cat].en, CAT[o.ev.cat].tr).toUpperCase()}</span><span><small>{t('ODDS', 'ORAN')}</small> <b>{oddsTxt(o.odds)}</b></span></div>
        <div className="pb-evt">{t(o.ev.en, o.ev.tr)}</div>
        {on && stakeUI(k)}
        {log && bet > 0 && <div className="pb-evr">{t('Bet', 'Bahis')} {money(bet)} → <b className={won ? 'o-up' : 'o-down'}>{won ? `+${money(bet * o.odds)}` : `−${money(bet)}`}</b></div>}
      </div>
    );
  };
  const stakeUI = (k: string) => {
    if (p.fixed) return <div className="pb-stake" onClick={(e) => e.stopPropagation()}><span>{t('Fixed bet', 'Sabit bahis')} {money(FIXED)}</span></div>;
    return <div className="pb-stake" onClick={(e) => e.stopPropagation()}>{[-50, -10].map((d) => <button key={d} onClick={() => adj(k, d)}>{d}</button>)}<input inputMode="numeric" value={sel[k]} onChange={(e) => setAmt(k, +e.target.value.replace(/[^\d]/g, ''))} aria-label={t('Bet amount', 'Bahis tutarı')} />{[10, 50].map((d) => <button key={d} onClick={() => adj(k, d)}>+{d}</button>)}<b>{t('BET', 'BAHİS')} {money(sel[k])}</b></div>;
  };
  const special = (k: 'ins' | 'boost', log: RoundLog | null) => {
    const odds = log ? (k === 'ins' ? log.insOdds : log.boostOdds) : cur[k].odds; const on = !log && k in sel;
    const stake = log ? (k === 'ins' ? log.ins : log.boost) : 0;
    const reg = log ? log.offers.reduce((s, of, i) => s + (log.stakes[i] ? (of.ev.test(log.outcome, p.aceHigh) ? log.stakes[i] * of.odds : -log.stakes[i]) : 0), 0) : 0;
    const won = log ? (k === 'ins' ? reg < 0 : reg > 0) : null;
    return (
      <div className={`pb-ev pb-sp ${on ? 'on' : ''} ${log && stake ? (won ? 'won' : 'lost') : ''}`} role={log ? undefined : 'button'} tabIndex={log ? undefined : 0} onClick={() => !log && toggle(k)} onKeyDown={(e) => { if (!log && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(k); } }} aria-pressed={log ? undefined : on}>
        <div className="pb-evh"><span>⚡ {t('SPECIAL', 'ÖZEL')}</span><span><small>{t('ODDS', 'ORAN')}</small> <b>{oddsTxt(odds)}</b></span></div>
        <div className="pb-evt">{k === 'ins' ? t('Insurance: Win if your other bets result in a net loss', 'Insurance: Diğer bahisleriniz toplamda zararla biterse kazanır') : t('Boost: Win if your other bets result in a net profit', 'Boost: Diğer bahisleriniz toplamda kârla biterse kazanır')}</div>
        {on && stakeUI(k)}
        {log && stake > 0 && <div className="pb-evr">{t('Bet', 'Bahis')} {money(stake)} → <b className={won ? 'o-up' : 'o-down'}>{won ? `+${money(stake * odds)}` : `−${money(stake)}`}</b></div>}
      </div>
    );
  };

  if (review) {
    const opp = logs.flatMap((l) => l.offers.map((o, i) => ({ o, bet: l.stakes[i] })));
    const won = logs.reduce((s, l) => s + l.offers.filter((o, i) => l.stakes[i] && o.ev.test(l.outcome, p.aceHigh)).length, 0);
    const placed = opp.filter((x) => x.bet > 0).length;
    const B = ['', t('Small (1-10%)', 'Küçük (%1-10)'), t('Medium (10-20%)', 'Orta (%10-20)'), t('Large (>20%)', 'Büyük (>%20)')];
    return (
      <div className="fr-game">
        <div className="fr-card nc-rev">
          <div className="nc-rhead"><b>{t('Game Review', 'Oyun İncelemesi')}</b><span className="grow" /><button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button></div>
          <div className="nc-tabs" role="tablist">{(['score', 'perf', 'rounds'] as const).map((k) => <button key={k} role="tab" aria-selected={review === k} className={review === k ? 'on' : ''} onClick={() => setReview(k)}>{{ score: t('Score Breakdown', 'Puan Dökümü'), perf: t('Performance', 'Performans'), rounds: t('Round Review', 'Tur İncelemesi') }[k]}</button>)}</div>
          {review === 'score' && <div className="pb-score">
            {[[t('Decision Quality', 'Karar Kalitesi'), t('You earn points for making correct betting decisions. Each event has a fair probability, and the offered odds may be better or worse than fair. Favorable odds (+edge): earn points for betting on these opportunities. Unfavorable odds (−edge): lose points for betting on them. Fair odds (0% edge): no impact on score. Your score is scaled to 7 points based on the percentage of maximum available points earned.', 'Doğru bahis kararları için puan kazanırsınız. Her olayın adil bir olasılığı var; sunulan oranlar adilden iyi ya da kötü olabilir. Lehte oranlar (+avantaj): bunlara bahis yapınca puan kazanırsınız. Aleyhte oranlar (−avantaj): bahis yaparsanız puan kaybedersiniz. Adil oranlar (%0): puana etkisi yok. Puanınız, alınabilecek en yüksek puanın yüzdesine göre 7 üzerinden ölçeklenir.'), sc.dq, 7, t(`${sc.earned} / ${sc.avail} points earned (bet on opportunities, avoided bad bets)`, `${sc.avail} puandan ${sc.earned} puan (fırsatlara bahis, kötü bahislerden kaçınma)`)],
              [t('Sizing Efficiency (Kelly Criterion)', 'Boyutlama Verimliliği (Kelly Kriteri)'), t('The Kelly Criterion determines the optimal bet size based on your edge. Betting too much risks going broke, while betting too little leaves profit on the table. Your efficiency measures how close your stakes were to the mathematically optimal size. 100% efficiency means perfect sizing; lower scores indicate over- or under-betting.', 'Kelly kriteri avantajınıza göre en iyi bahis büyüklüğünü belirler. Fazla bahis iflas riski taşır, az bahis kârı masada bırakır. Verimliliğiniz bahislerinizin matematiksel en iyi büyüklüğe ne kadar yakın olduğunu ölçer. %100 kusursuz boyutlama demektir.'), sc.sz, 3, p.fixed ? t('Not graded with fixed bets', 'Sabit bahislerde ölçülmez') : t(`${Math.round(sc.effAvg * 100)}% average Kelly efficiency across ${opp.filter((x) => x.bet > 0 && x.o.edge > 0.005).length} bets on opportunities`, `Fırsatlardaki ${opp.filter((x) => x.bet > 0 && x.o.edge > 0.005).length} bahiste ortalama %${Math.round(sc.effAvg * 100)} Kelly verimliliği`)],
              [t('Arbitrage Bonus', 'Arbitraj Bonusu'), t('Arbitrage occurs when you combine Insurance bets with regular bets in a way that guarantees profit regardless of the outcome: if the regular bets win, the profit exceeds the insurance cost; if they lose, the insurance payout exceeds the losses. Each round where you create an arbitrage position earns +0.5 bonus points.', 'Arbitraj, Insurance bahsini normal bahislerle sonuç ne olursa olsun kâr garanti edecek şekilde birleştirdiğinizde oluşur: normal bahisler kazanırsa kâr sigorta maliyetini aşar; kaybederse sigorta ödemesi zararı aşar. Arbitraj kurduğunuz her tur +0,5 bonus kazandırır.'), sc.arb, null, sc.arb ? t(`${sc.arb * 2} arbitrage round(s)`, `${sc.arb * 2} arbitraj turu`) : t('No arbitrage opportunities exploited', 'Arbitraj fırsatı kullanılmadı')],
              [t('Round Bonus', 'Tur Bonusu'), t('Longer games require sustained concentration and skill: 5–6 rounds +0.5, 7–8 rounds +1.0, 9–10 rounds +1.5.', 'Uzun oyunlar sürekli dikkat ve beceri ister: 5–6 tur +0,5, 7–8 tur +1,0, 9–10 tur +1,5.'), sc.rb, 1.5, t(`+${sc.rb} bonus for playing ${p.rounds} rounds`, `${p.rounds} tur oynadığınız için +${sc.rb} bonus`)]].map(([h, d, v, m, n]) => (
              <div key={String(h)} className="pb-sec"><b>{h}</b><p>{d}</p><div className="pb-bar"><span>{h}</span><b>{(v as number).toFixed(1)}{m ? ` / ${m}` : ''}</b></div>{m ? <div className="o-track"><div className="o-fill" style={{ width: `${(100 * (v as number)) / (m as number)}%`, background: 'var(--o-buy)' }} /></div> : null}<small>{n}</small></div>))}
            <div className="pb-tot"><span><small>{t('Total Score', 'Toplam Puan')}</small><b>{sc.total.toFixed(1)}</b></span><span><small>{t('Final Balance', 'Son Bakiye')}</small><b>{money(bal)}</b></span></div>
          </div>}
          {review === 'perf' && <div className="pb-perf">
            <b>{t('Overall Performance', 'Genel Performans')}</b>
            <div className="o-rtiles pb-6">{[[t('Starting Balance', 'Başlangıç Bakiyesi'), money(START)], [t('End Balance', 'Son Bakiye'), money(bal)], [t('Total Profit', 'Toplam Kâr'), `${bal - START >= 0 ? '' : '−'}${money(Math.abs(bal - START))}`], [t('Total Bets', 'Toplam Bahis'), placed], [t('Wins / Losses', 'Kazanç / Kayıp'), `${won} / ${placed - won}`], [t('Win Rate', 'Kazanma Oranı'), `${placed ? Math.round((100 * won) / placed) : 0}%`]].map(([k, v]) => <div key={String(k)}><span>{k}</span><b>{v}</b></div>)}</div>
            <b>{t('Opportunities Taken vs Missed', 'Alınan ve Kaçırılan Fırsatlar')}</b><small>{t('Events where the odds offered were better than fair. Taking these bets is expected to be profitable in the long run.', 'Sunulan oranın adilden iyi olduğu olaylar. Bu bahisler uzun vadede kârlı olur.')}</small>
            <div className="pb-cats">{(['dice', 'cards', 'coins'] as Cat[]).map((c) => <div key={c}><b>{t(CAT[c].en, CAT[c].tr)}</b>{[1, 2, 3].map((bk) => { const xs = opp.filter((x) => x.o.ev.cat === c && x.o.edge > 0.005 && bucket(x.o.edge) === bk); return xs.length ? <div key={bk}><span>{B[bk]}</span><span className={xs.some((x) => x.bet) ? 'o-up' : 'o-down'}>{xs.filter((x) => x.bet).length}/{xs.length} ({Math.round((100 * xs.filter((x) => x.bet).length) / xs.length)}%)</span></div> : null; })}</div>)}</div>
            <b>{t('Bad Bets Taken vs Avoided', 'Alınan ve Kaçınılan Kötü Bahisler')}</b><small>{t('Events where the odds offered were worse than fair. Avoiding these bets is expected to be profitable in the long run.', 'Sunulan oranın adilden kötü olduğu olaylar. Bunlardan kaçınmak uzun vadede kârlıdır.')}</small>
            <div className="pb-cats">{(['dice', 'cards', 'coins'] as Cat[]).map((c) => <div key={c}><b>{t(CAT[c].en, CAT[c].tr)}</b>{[1, 2, 3].map((bk) => { const xs = opp.filter((x) => x.o.ev.cat === c && x.o.edge < -0.005 && bucket(x.o.edge) === bk); return xs.length ? <div key={bk}><span>{B[bk]}</span><span className="o-up">{xs.filter((x) => !x.bet).length}/{xs.length} {t('avoided', 'kaçınıldı')} ({Math.round((100 * xs.filter((x) => !x.bet).length) / xs.length)}%)</span></div> : null; })}</div>)}</div>
          </div>}
          {review === 'rounds' && logs.map((l, r) => <details key={r} className="pb-rr" open={r === 0}><summary><b>{t('Round', 'Tur')} {r + 1}</b> <span className={l.pnl >= 0 ? 'o-up' : 'o-down'}>{l.pnl >= 0 ? '' : '−'}{money(Math.abs(l.pnl))}</span>{l.tabbed && <em> · {t('tab switch: no skill points', 'sekme değişti: beceri puanı yok')}</em>}{l.arb && <em> · {t('arbitrage', 'arbitraj')}</em>}</summary>
            <div className="pb-out">{(['dice', 'cards', 'coins'] as Cat[]).map((c) => <div key={c}><small>{t(CAT[c].en, CAT[c].tr)}</small>{outcomeBox(c, l.outcome)}</div>)}</div>
            <table className="o-rtable"><thead><tr><th>{t('Event', 'Olay')}</th><th>{t('Odds', 'Oran')}</th><th>{t('Fair', 'Adil')}</th><th>{t('Edge', 'Avantaj')}</th><th>{t('Your bet', 'Bahsiniz')}</th><th>{t('Result', 'Sonuç')}</th></tr></thead>
              <tbody>{l.offers.map((o, i) => <tr key={i} className={o.edge > 0.005 ? 'pb-pos' : o.edge < -0.005 ? 'pb-neg' : ''}><td>{t(o.ev.en, o.ev.tr)}</td><td>{oddsTxt(o.odds)}</td><td>{oddsTxt(o.fair)}</td><td className={o.edge > 0.005 ? 'o-up' : o.edge < -0.005 ? 'o-down' : ''}>{o.edge > 0 ? '+' : ''}{Math.round(o.edge * 100)}%</td><td>{l.stakes[i] ? money(l.stakes[i]) : '—'}</td><td>{o.ev.test(l.outcome, p.aceHigh) ? t('Happened', 'Oldu') : t('Did not happen', 'Olmadı')}</td></tr>)}</tbody></table></details>)}
        </div>
      </div>
    );
  }

  const log = shown;
  const offers = log ? log.offers : cur.offers;
  return (
    <div className="fr-game pb-game">
      <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onAgain}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
      <div className="fr-card pb-head">
        <div className="pb-hrow"><div><h3>{log ? t(`Round ${logs.length}/${p.rounds} Results`, `Tur ${logs.length}/${p.rounds} Sonuçları`) : t(`Round ${roundNo}/${p.rounds}`, `Tur ${roundNo}/${p.rounds}`)}</h3><small>{log ? (log.stakes.some((x) => x) || log.ins || log.boost ? t(`${log.stakes.filter((x) => x).length + (log.ins ? 1 : 0) + (log.boost ? 1 : 0)} bets placed`, `${log.stakes.filter((x) => x).length + (log.ins ? 1 : 0) + (log.boost ? 1 : 0)} bahis yapıldı`) : t('No bets placed', 'Bahis yapılmadı')) : t('Select events and place your bets', 'Olayları seçin ve bahislerinizi yapın')}</small></div>
          {log && <span className="pb-delta">{money(log.balBefore)} → <b>{money(bal)}</b> ({log.pnl >= 0 ? '+' : '−'}{Math.abs(Math.round(log.pnl)).toLocaleString('en-US')})</span>}
          <div className="pb-bal"><small>{t('Balance', 'Bakiye')}</small><b>{money(bal)}</b></div></div>
        <div className="pb-bar2">
          {log ? <><span><small>{t('Bets Placed', 'Bahisler')}</small><b>{log.stakes.filter((x) => x).length + (log.ins ? 1 : 0) + (log.boost ? 1 : 0)} {t('events', 'olay')}</b></span><span><small>{t('Wagered', 'Yatırılan')}</small><b>{money(log.stakes.reduce((a, b) => a + b, 0) + log.ins + log.boost)}</b></span><span><small>{t('Result', 'Sonuç')}</small><b>{log.offers.filter((o, i) => log.stakes[i] && o.ev.test(log.outcome, p.aceHigh)).length}W / {log.offers.filter((o, i) => log.stakes[i] && !o.ev.test(log.outcome, p.aceHigh)).length}L</b></span><span className="grow" /><span className={log.pnl >= 0 ? 'o-up' : 'o-down'}>{log.pnl >= 0 ? '+' : '−'}{money(Math.abs(log.pnl))} {t('this round', 'bu tur')}</span>
            <button className="o-btn o-primary sm" onClick={next} autoFocus>{logs.length >= p.rounds ? t('See Results', 'Sonuçları Gör') : t('Next Round', 'Sonraki Tur')}</button></>
            : <><span><small>{t('Selected', 'Seçili')}</small><b>{keys.length} {t('events', 'olay')}</b></span><span><small>{t('Total Bet', 'Toplam Bahis')}</small><b>{money(total)}</b></span><span><small>{t('Remaining', 'Kalan')}</small><b>{money(remaining)}</b></span><span className="grow" />
              <button className="o-btn fr-ghost sm" onClick={() => setSel({})} disabled={!keys.length}>{t('Clear All', 'Hepsini Temizle')}</button>
              {keys.length && total > 0 ? <button className="o-btn o-primary sm" onClick={() => submit(false)}>{t('Submit Bets', 'Bahisleri Gönder')}</button> : <button className="o-btn o-primary sm" onClick={() => submit(true)}>{t('Skip round', 'Turu atla')}</button>}</>}
        </div>
        {!log && p.timer && <OTimer seconds={ROUND_SEC} k={`r${logs.length}`} onEnd={() => submit(!(keys.length && total > 0))} />}
      </div>
      {tabbed && !log && <div className="pb-tab">{t('Tab switch detected — this round won\'t earn skill points', 'Sekme değişikliği algılandı — bu tur beceri puanı kazandırmaz')}</div>}
      <div className="pb-cols">{(['dice', 'cards', 'coins'] as Cat[]).map((c) => <div key={c} className={`pb-col ${c}`}><div className="pb-ch">{CAT[c].i} {t(CAT[c].en, CAT[c].tr)}</div>{outcomeBox(c, log ? log.outcome : null)}{offers.map((o, i) => (o.ev.cat === c ? evCard(o, i, log) : null))}</div>)}</div>
      <div className="pb-col special"><div className="pb-ch">⚡ {t('Special Bets', 'Özel Bahisler')}</div><div className="pb-sps">{special('ins', log)}{special('boost', log)}</div></div>
    </div>
  );
}
