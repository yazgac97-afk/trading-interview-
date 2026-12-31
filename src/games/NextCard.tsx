// Next Card Betting — rebuilt to match tradinginterview.com's own game (archive runs 01–05):
// settings card (Number of Suits, Ace Value, Round Timer, Starting Balance) with a 7-step "How to play";
// the green CARD TABLE with every dealt card (cycles split by a thin divider, green / red rings for won / lost
// bets); each cycle asks Higher/Lower against the starting card, Inside/Outside the range of the first two
// cards (Same or Different when both have the same value) and, while the deck allows, New Suit; even money;
// the bet slider with 10% / 25% / 50% / 75% / All; Bet History; and the end: "Game Over!" with the Skill Score
// (Decision Quality 0–3 + Sizing Efficiency 0–7 + Cycle Bonus) and the Game Review (Score / Performance / Cycles).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { type Card, deck, rankLabel, SUITS } from '../lib/cards';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { shuffle } from '../lib/util';
import { OCard, OModal, OTimer } from '../orig/O';

interface Prefs { suits: number; aceHigh: boolean; timer: boolean }
type Kind = 'hl' | 'io' | 'sd' | 'ns';
interface Q { kind: Kind; cycle: number; ref: Card[]; sides: [string, string]; probs: [number, number, number]; win: [(c: Card) => boolean, (c: Card) => boolean] }
interface Bet { q: Q; side: 0 | 1 | null; stake: number; balBefore: number; card: Card; won: boolean | null }

const START = 1000;
const lab = (c: Card, hi: boolean) => `${rankLabel(c.r === 14 && !hi ? 1 : c.r)}${SUITS[c.s]}`;

/** Exact probabilities from the cards still in the deck; ties ("Same") lose a Higher/Lower or Inside/Outside bet. */
export function makeQ(kind: Kind, cycle: number, ref: Card[], rem: Card[], hi: boolean): Q {
  const v = (c: Card) => (c.r === 14 ? (hi ? 14 : 1) : c.r); const N = rem.length || 1;
  const frac = (f: (c: Card) => boolean) => rem.filter(f).length / N;
  if (kind === 'hl') { const r = v(ref[0]); const a = (c: Card) => v(c) > r, b = (c: Card) => v(c) < r; return { kind, cycle, ref, sides: ['Higher', 'Lower'], probs: [frac(a), frac(b), frac((c) => v(c) === r)], win: [a, b] }; }
  if (kind === 'io' || kind === 'sd') {
    const lo = Math.min(v(ref[0]), v(ref[1])), hi2 = Math.max(v(ref[0]), v(ref[1]));
    if (lo === hi2) { const a = (c: Card) => v(c) === lo, b = (c: Card) => v(c) !== lo; return { kind: 'sd', cycle, ref, sides: ['Same', 'Different'], probs: [frac(a), frac(b), 0], win: [a, b] }; }
    const a = (c: Card) => v(c) > lo && v(c) < hi2, b = (c: Card) => v(c) < lo || v(c) > hi2;
    return { kind: 'io', cycle, ref, sides: ['Inside', 'Outside'], probs: [frac(a), frac(b), frac((c) => v(c) === lo || v(c) === hi2)], win: [a, b] };
  }
  const seen = new Set(ref.map((c) => c.s)); const a = (c: Card) => !seen.has(c.s), b = (c: Card) => seen.has(c.s);
  return { kind: 'ns', cycle, ref, sides: ['New Suit', 'Seen Suit'], probs: [frac(a), frac(b), 0], win: [a, b] };
}
/** Skill score as the site grades it: Decision Quality (0–3) + Sizing Efficiency (0–7) + Cycle Bonus (+1 per suit above one). */
export function skillScore(bets: Bet[], suits: number) {
  const ev = bets.filter((b) => Math.max(b.q.probs[0], b.q.probs[1]) > 0.5);
  const best = (b: Bet) => (b.q.probs[0] >= b.q.probs[1] ? 0 : 1);
  const good = ev.filter((b) => b.side !== null && b.side === best(b));
  const placed = bets.filter((b) => b.side !== null);
  const eff = (b: Bet) => { if (b.side === null || !ev.includes(b) || b.side !== best(b)) return 0; const k = (2 * b.q.probs[best(b)] - 1) * b.balBefore; return k <= 0 ? 0 : Math.max(0, 1 - Math.abs(b.stake - k) / k); };
  const dq = ev.length ? (3 * good.length) / ev.length : 3;
  const avg = placed.length ? placed.reduce((s, b) => s + eff(b), 0) / placed.length : ev.length ? 0 : 1;
  const sz = 7 * avg * (ev.length ? good.length / ev.length : 1);
  const bonus = Math.max(0, suits - 1);
  return { dq, sz, bonus, skill: Math.round((dq + sz + bonus) * 10) / 10, eff };
}

const TUT: [string, string, string, string][] = [
  ['Balance, cycles and the deck', 'You start with $1,000. The deck has 13 cards per suit and the game runs 4 cycles per suit. Cards are not reshuffled between cycles.', 'Bakiye, döngüler ve deste', '1.000 $ ile başlarsınız. Destede her renkten 13 kart var ve oyun renk başına 4 döngü sürer. Kartlar döngüler arasında karılmaz.'],
  ['Every card dealt stays visible', 'Dealt cards stack on the card table, grouped by cycle and separated by thin dividers. Green ring: your bet won. Red ring: your bet lost.', 'Dağıtılan her kart görünür kalır', 'Dağıtılan kartlar masada döngü döngü birikir ve ince çizgilerle ayrılır. Yeşil halka: bahsiniz kazandı. Kırmızı halka: kaybetti.'],
  ['Bet 1: predict the next card', 'Each cycle starts with one card dealt face up. Decide whether the next card is higher or lower. Payout is 1:1 (bet $100 to win $100, lose $100).', 'Bahis 1: sonraki kartı tahmin et', 'Her döngü açık bir kartla başlar. Sonraki kartın büyük mü küçük mü olacağına karar verin. Ödeme 1:1\'dir (100 $ yatırıp 100 $ kazanırsınız ya da kaybedersiniz).'],
  ['Count what is left', 'Use the table as your card counter: subtract what you have seen from the original deck to get the exact probability.', 'Kalanları sayın', 'Masayı kart sayacı olarak kullanın: gördüklerinizi orijinal desteden çıkararak kesin olasılığı bulun.'],
  ['Size with the Kelly criterion', 'At even money the Kelly stake is f* = 2P − 1 of your balance. P = 60% → bet 20%, P = 75% → bet 50%, P = 100% → bet everything.', 'Kelly kriteriyle boyutlayın', 'Eşit ödemede Kelly payı bakiyenizin f* = 2P − 1 kadarıdır. P = %60 → %20, P = %75 → %50, P = %100 → hepsi.'],
  ['Lock in your bet', 'Pick a side, set the amount and press Bet. Without the Round Timer there is no time limit.', 'Bahsinizi kilitleyin', 'Bir taraf seçin, tutarı ayarlayın ve Bet\'e basın. Tur sayacı kapalıyken süre sınırı yoktur.'],
  ['Score rewards decisions, not just luck', 'Skill score = decision (0–3) + sizing (0–7), plus a cycle bonus for more suits. Skipping a +EV bet hurts your decision score.', 'Puan şansı değil kararı ödüllendirir', 'Beceri puanı = karar (0–3) + boyutlama (0–7), daha çok renk için döngü bonusu. +EV bahsi atlamak karar puanınızı düşürür.'],
];

export default function NextCard({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => ({ suits: 1, aceHigh: true, timer: false, ...loadPrefs<Partial<Prefs>>(`${gameId}.o`, {}) }));
  const [run, setRun] = useState(0); const [tut, setTut] = useState(-1);
  if (!run) {
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>Next Card Betting</h3><p>{t('Predict whether the next card is higher or lower, inside or outside the range, and size your bets with the Kelly criterion to grow your balance.', 'Sonraki kartın büyük mü küçük mü, aralığın içinde mi dışında mı olacağını tahmin edin ve bakiyenizi büyütmek için bahislerinizi Kelly kriteriyle boyutlayın.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(0)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the game rules before starting', 'Başlamadan önce oyun kurallarını ayarlayın')}</small></div>
            <div className="fr-sec">{t('GAME RULES', 'OYUN KURALLARI')}</div>
            <div className="fr-two">
              <div className="fr-slide"><span><b>{t('Number of Suits', 'Renk Sayısı')} <span className="fr-big" style={{ fontSize: 14 }}>{p.suits}</span> {t(p.suits === 1 ? 'suit' : 'suits', 'renk')}</b><small>{t(`More suits = more cards & cycles · ${4 * p.suits} cycles, ${13 * p.suits} cards in deck`, `Daha çok renk = daha çok kart ve döngü · ${4 * p.suits} döngü, destede ${13 * p.suits} kart`)}</small></span><span />
                <input type="range" min={1} max={4} value={p.suits} onChange={(e) => setP({ ...p, suits: +e.target.value })} aria-label={t('Number of Suits', 'Renk Sayısı')} /><span className="fr-ends"><small>1</small><small>4</small></span></div>
              <div className="fr-slide"><span><b>{t('Ace Value', 'As Değeri')}</b><small>{t('Value of Ace in the deck', 'Destede asın değeri')}</small></span>
                <span className="nc-seg">{[false, true].map((h) => <button key={String(h)} className={p.aceHigh === h ? 'on' : ''} onClick={() => setP({ ...p, aceHigh: h })}>{h ? t('High (14)', 'Yüksek (14)') : t('Low (1)', 'Düşük (1)')}</button>)}</span></div>
            </div>
            <label className="fr-sw"><span><b>{t('Round Timer', 'Tur Sayacı')}</b><small>{t('Put a time limit on each bet, like in multiplayer', 'Her bahse çok oyunculudaki gibi süre sınırı koy')}</small></span><button role="switch" aria-checked={p.timer} className={`fr-switch ${p.timer ? 'on' : ''}`} onClick={() => setP({ ...p, timer: !p.timer })}><i /></button></label>
            <div className="nc-start"><span><b>{t('Starting Balance', 'Başlangıç Bakiyesi')}</b><small>{t('Each player starts with this amount', 'Her oyuncu bu tutarla başlar')}</small></span><b className="fr-big">$1000</b></div>
          </div>
          <button className="o-btn o-go fr-start" data-go="1" onClick={() => { savePrefs(`${gameId}.o`, p); setRun(1); }}>{t('Start Game', 'Oyunu Başlat')}</button>
        </div>
        {tut >= 0 && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal fr-tut"><div className="o-mhead"><span className="fr-tstep">{String(tut + 1).padStart(2, '0')} / {TUT.length}</span><button className="o-x" onClick={() => setTut(-1)} aria-label={t('Close', 'Kapat')}>×</button></div>
          <div className="o-mbody"><b>{t(TUT[tut][0], TUT[tut][2])}</b><p>{t(TUT[tut][1], TUT[tut][3])}</p></div>
          <div className="o-mfoot fr-tfoot"><span className="fr-dots">{TUT.map((_, k) => <i key={k} className={k === tut ? 'on' : ''} />)}</span>{tut > 0 && <button className="o-btn fr-ghost" onClick={() => setTut(tut - 1)}>← {t('Back', 'Geri')}</button>}<button className="o-btn o-primary" autoFocus onClick={() => setTut(tut + 1 < TUT.length ? tut + 1 : -1)}>{tut + 1 < TUT.length ? t('Next →', 'İleri →') : t('Finish ✓', 'Bitir ✓')}</button></div></div></div>}
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}

function Game({ p, onDone, onAgain }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const t = useT();
  const cycles = 4 * p.suits;
  const [rem, setRem] = useState<Card[]>(() => shuffle(deck().filter((c) => c.s < p.suits)));
  const [table, setTable] = useState<{ c: Card; cycle: number; ring?: 'win' | 'loss' }[]>([]);
  const [cycle, setCycle] = useState(1);
  const [cyc, setCyc] = useState<Card[]>([]); // this cycle's cards
  const [kind, setKind] = useState<Kind>('hl');
  const [bets, setBets] = useState<Bet[]>([]);
  const [bal, setBal] = useState(START);
  const [side, setSide] = useState<0 | 1 | null>(null);
  const [amt, setAmt] = useState(0);
  const [skipArm, setSkipArm] = useState(false);
  const [over, setOver] = useState(false);
  const [modal, setModal] = useState(false);
  const [review, setReview] = useState<'score' | 'perf' | 'cycles' | null>(null);
  const reported = useRef(false);

  // deal the starting card of a cycle
  useEffect(() => {
    if (over || cyc.length) return;
    if (cycle > cycles || rem.length < 3) { setOver(true); setModal(true); return; }
    const c = rem[0]; setRem(rem.slice(1)); setCyc([c]); setTable((l) => [...l, { c, cycle }]); setKind('hl');
  }, [cycle, cyc.length, over]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = useMemo(() => (cyc.length ? makeQ(kind, cycle, kind === 'hl' ? [cyc[0]] : kind === 'ns' ? cyc : [cyc[0], cyc[1]], rem, p.aceHigh) : null), [cyc, kind, rem]); // eslint-disable-line react-hooks/exhaustive-deps
  const cyclesLeft = cycles - cycle; // after this one
  // New Suit is asked only while the deck can still give every later cycle its three cards (it showed up in the first cycles)
  const nsAllowed = () => p.suits > 1 && rem.length - 1 >= 3 * cyclesLeft + 1;

  const resolve = (s: 0 | 1 | null, stake: number) => {
    if (!q || over) return;
    const c = rem[0]; const nrem = rem.slice(1);
    const won = s === null ? null : q.win[s](c);
    const nb = s === null || stake <= 0 ? bal : bal + (won ? stake : -stake);
    setBets((l) => [...l, { q, side: s, stake: s === null ? 0 : stake, balBefore: bal, card: c, won }]);
    setBal(nb); setRem(nrem); setTable((l) => [...l, { c, cycle, ring: won === null ? undefined : won ? 'win' : 'loss' }]);
    if (won !== null) (won ? sfx.good : sfx.bad)();
    setSide(null); setAmt(0); setSkipArm(false);
    const ncyc = [...cyc, c];
    if (kind === 'hl') { setCyc(ncyc); setKind('io'); }
    else if (kind === 'io' || kind === 'sd') { if (nsAllowed()) { setCyc(ncyc); setKind('ns'); } else { setCyc([]); setCycle((x) => x + 1); } }
    else { setCyc([]); setCycle((x) => x + 1); }
    if (nb <= 0) { setOver(true); setModal(true); }
  };
  const sc = skillScore(bets, p.suits);
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score: Math.round((bal * sc.skill) / 10), label: `${p.suits} ${p.suits === 1 ? 'suit' : 'suits'} · A-${p.aceHigh ? 'High' : 'Low'}`, detail: `$${bal.toLocaleString('en-US')} · skill ${sc.skill.toFixed(1)}` }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const C = (c: Card, ring?: 'win' | 'loss', latest?: boolean) => <span className={`nc-c ${ring ?? ''} ${latest ? 'latest' : ''}`}><OCard card={c} size="sm" aceLow={!p.aceHigh} /></span>;
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  const qText = (x: Q) => x.kind === 'hl' ? [t(`The starting card is ${lab(x.ref[0], p.aceHigh)}`, `Başlangıç kartı ${lab(x.ref[0], p.aceHigh)}`), t(`Is the next card higher or lower than ${lab(x.ref[0], p.aceHigh)}?`, `Sonraki kart ${lab(x.ref[0], p.aceHigh)} kartından büyük mü küçük mü?`)]
    : x.kind === 'io' ? [t(`The range is ${lab(x.ref[0], p.aceHigh)} – ${lab(x.ref[1], p.aceHigh)}`, `Aralık ${lab(x.ref[0], p.aceHigh)} – ${lab(x.ref[1], p.aceHigh)}`), t('Is the next card inside or outside the range?', 'Sonraki kart aralığın içinde mi dışında mı?')]
      : x.kind === 'sd' ? [t(`Both cards have the same value (${rankLabel(x.ref[0].r === 14 && !p.aceHigh ? 1 : x.ref[0].r)})`, `İki kart da aynı değerde (${rankLabel(x.ref[0].r === 14 && !p.aceHigh ? 1 : x.ref[0].r)})`), t('Is the next card the same value or different?', 'Sonraki kart aynı değerde mi farklı mı?')]
        : [t(`Suits seen this cycle: ${[...new Set(x.ref.map((c) => SUITS[c.s]))].join(' ')}`, `Bu döngüde görülen renkler: ${[...new Set(x.ref.map((c) => SUITS[c.s]))].join(' ')}`), t('Is the next card a new suit or a suit already seen in this cycle?', 'Sonraki kart yeni bir renk mi, yoksa bu döngüde görülmüş bir renk mi?')];
  const sideTr: Record<string, string> = { Higher: 'Büyük', Lower: 'Küçük', Inside: 'İçinde', Outside: 'Dışında', Same: 'Aynı', Different: 'Farklı', 'New Suit': 'Yeni Renk', 'Seen Suit': 'Görülmüş Renk' };
  const kindName = (k: Kind) => ({ hl: 'Higher/Lower', io: 'Inside/Outside', sd: 'Same/Different', ns: 'New Suit' }[k]);
  const latestIdx = table.length - 1;

  const tableView = (
    <div className="nc-table"><div className="nc-th"><span>{t('CARD TABLE', 'KART MASASI')}</span><span>{t(`Cycle ${Math.min(cycle, cycles)} / ${cycles}`, `Döngü ${Math.min(cycle, cycles)} / ${cycles}`)}</span></div>
      <div className="nc-cards">{table.map((x, i) => <span key={i} className="nc-slot">{i > 0 && table[i - 1].cycle !== x.cycle && <i className="nc-div" />}{C(x.c, x.ring, i === latestIdx)}</span>)}</div></div>
  );
  const history = (
    <div className="fr-card nc-hist"><small>{t('BET HISTORY', 'BAHİS GEÇMİŞİ')}</small>
      {bets.length === 0 ? <i>{t('No bets yet', 'Henüz bahis yok')}</i> : Array.from(new Set(bets.map((b) => b.q.cycle))).map((cy) => <div key={cy}><div className="nc-hc">{t('Cycle', 'Döngü')} {cy}</div>
        {bets.filter((b) => b.q.cycle === cy).map((b, i) => <div key={i} className={`nc-hrow ${b.won === null ? 'skip' : b.won ? 'win' : 'loss'}`}><span>{kindName(b.q.kind)}</span>{b.side === null ? <span>{t('Skipped', 'Atlandı')}</span> : <><span>{t(b.q.sides[b.side], sideTr[b.q.sides[b.side]])}</span><span>${b.stake.toLocaleString('en-US')}</span></>}<span className="grow" /><span>{lab(b.card, p.aceHigh)}</span>{b.side !== null && <b>{b.won ? '+' : '−'}{b.stake.toLocaleString('en-US')}</b>}</div>)}</div>)}
    </div>
  );

  if (review) {
    const cyNums = Array.from(new Set(bets.map((b) => b.q.cycle)));
    const pts = [START, ...bets.map((b) => (b.side === null ? b.balBefore : b.balBefore + (b.won ? b.stake : -b.stake)))];
    const mx = Math.max(...pts), mn = Math.min(...pts, 0);
    return (
      <div className="fr-game">
        <div className="fr-card nc-rev">
          <div className="nc-rhead"><b>{t('Game Review', 'Oyun İncelemesi')}</b><span className="grow" /><button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button></div>
          <div className="nc-tabs" role="tablist">{(['score', 'perf', 'cycles'] as const).map((k) => <button key={k} role="tab" aria-selected={review === k} className={review === k ? 'on' : ''} onClick={() => setReview(k)}>{{ score: t('Score', 'Puan'), perf: t('Performance', 'Performans'), cycles: t('Cycles', 'Döngüler') }[k]}</button>)}</div>
          {review === 'score' && <div className="nc-score"><div className="nc-skill"><small>{t('Your Skill Score', 'Beceri Puanınız')}</small><b>{sc.skill.toFixed(1)}</b></div>
            {[[t('Decision Quality', 'Karar Kalitesi'), `${sc.dq.toFixed(1)} ${t('out of', '/')} 3`], [t('Sizing Efficiency', 'Boyutlama Verimliliği'), `${sc.sz.toFixed(1)} ${t('out of', '/')} 7`], [t('Cycle Bonus', 'Döngü Bonusu'), `+${sc.bonus}`], [t('Final Balance', 'Son Bakiye'), `$${bal.toLocaleString('en-US')}`], [t('Top Scores entry (balance × skill ÷ 10)', 'En İyi Skorlar kaydı (bakiye × beceri ÷ 10)'), Math.round((bal * sc.skill) / 10).toLocaleString('en-US')]].map(([k, v]) => <div key={k} className="o-frow"><span>{k}</span><span>{v}</span></div>)}</div>}
          {review === 'perf' && <div className="nc-perf"><svg viewBox="0 0 600 180" className="nc-chart" role="img" aria-label={t('Balance after each bet', 'Her bahisten sonra bakiye')}><polyline fill="none" stroke="var(--o-navy)" strokeWidth="2" points={pts.map((v, i) => `${(i / Math.max(1, pts.length - 1)) * 590 + 5},${170 - ((v - mn) / Math.max(1, mx - mn)) * 160}`).join(' ')} /></svg>
            <div className="o-rtiles">{[[t('Bets placed', 'Yapılan bahis'), bets.filter((b) => b.side !== null).length], [t('Won', 'Kazanılan'), bets.filter((b) => b.won).length], [t('Skipped', 'Atlanan'), bets.filter((b) => b.side === null).length], [t('Final balance', 'Son bakiye'), `$${bal.toLocaleString('en-US')}`]].map(([k, v]) => <div key={String(k)}><span>{k}</span><b>{v}</b></div>)}</div></div>}
          {review === 'cycles' && cyNums.map((cy) => { const bs = bets.filter((b) => b.q.cycle === cy); const tot = bs.reduce((s, b) => s + (b.side === null ? 0 : b.won ? b.stake : -b.stake), 0);
            return <div key={cy} className="nc-cyc"><div className="nc-cychead"><b>{t('Cycle', 'Döngü')} {cy}</b><span className="nc-mini">{[bs[0].q.ref[0], ...bs.map((b) => b.card)].map((c, i) => <OCard key={i} card={c} size="sm" aceLow={!p.aceHigh} />)}</span><span className="grow" /><b className={tot >= 0 ? 'o-up' : 'o-down'}>{tot >= 0 ? '+' : '−'}${Math.abs(tot).toLocaleString('en-US')}</b></div>
              {bs.map((b, i) => { const k = b.side !== null ? Math.round(Math.max(0, 2 * b.q.probs[b.side] - 1) * b.balBefore) : 0; const best = b.q.probs[0] >= b.q.probs[1] ? 0 : 1;
                return <div key={i} className="nc-qa"><div className="nc-qh"><b>{kindName(b.q.kind)}</b><span className="grow" /><span>{t('Revealed', 'Açılan')}: {lab(b.card, p.aceHigh)}</span></div>
                  <div className="nc-probs">{b.q.sides.map((sd, j) => <span key={sd} className={j === best && b.q.probs[j] > 0.5 ? 'best' : ''}>{t(sd, sideTr[sd])}: {pct(b.q.probs[j])}</span>)}{b.q.probs[2] > 0 && <span>{t('Same', 'Aynı')}: {pct(b.q.probs[2])}</span>}</div>
                  <div className={`nc-bet ${b.side === null ? 'skip' : b.won ? 'win' : 'loss'}`}>{b.side === null ? <span>{t('Skipped (no bet)', 'Atlandı (bahis yok)')}</span> : <><span>{t(`Bet $${b.stake.toLocaleString('en-US')} on ${b.q.sides[b.side]}`, `${t(b.q.sides[b.side], sideTr[b.q.sides[b.side]])} için $${b.stake.toLocaleString('en-US')}`)} ({((100 * b.stake) / b.balBefore).toFixed(1)}% {t('of', '/')} ${b.balBefore.toLocaleString('en-US')})</span><b>{b.won ? '+' : '−'}{b.stake.toLocaleString('en-US')}</b></>}
                    <small>{t('Kelly optimal', 'Kelly optimumu')}: ${Math.round(Math.max(0, 2 * Math.max(b.q.probs[0], b.q.probs[1]) - 1) * b.balBefore).toLocaleString('en-US')}{b.side !== null && <> | {t('Efficiency', 'Verimlilik')}: {Math.round(sc.eff(b) * 100)}%</>}{b.side !== null && k === 0 && <> · {t('no edge on this side', 'bu tarafta avantaj yok')}</>}</small></div></div>; })}
            </div>; })}
        </div>
      </div>
    );
  }

  const quick = [0.1, 0.25, 0.5, 0.75, 1];
  const texts = q ? qText(q) : ['', ''];
  return (
    <div className="fr-game nc-game">
      <div className="nc-top"><span className="o-chips"><span>{t(`Cycle ${Math.min(cycle, cycles)}/${cycles}`, `Döngü ${Math.min(cycle, cycles)}/${cycles}`)}</span><span>{p.suits} {t(p.suits === 1 ? 'Suit' : 'Suits', 'Renk')}</span><span>A-{p.aceHigh ? 'High' : 'Low'}</span></span><span className="grow" /><b>{t('Balance', 'Bakiye')}: ${bal.toLocaleString('en-US')}</b></div>
      {tableView}
      {over ? <div className="fr-card nc-done"><b>{t('Game Complete!', 'Oyun Tamamlandı!')}</b><div><button className="o-btn o-primary" onClick={() => setReview('score')}>{t('Review Game', 'Oyunu İncele')}</button><button className="o-btn fr-ghost" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button></div></div>
        : q && <div className="nc-grid">
          <div className="fr-card nc-q">
            <small>{texts[0]}</small><b className="nc-qt">{texts[1]}</b>
            <div className="nc-sides">{q.sides.map((s, i) => <button key={s} className={side === i ? 'on' : ''} data-key={i === 0 ? 'ArrowUp ArrowLeft h' : 'ArrowDown ArrowRight l'} title={i === 0 ? '↑' : '↓'} onClick={() => { setSide(i as 0 | 1); setSkipArm(false); }}>{t(s, sideTr[s])}</button>)}
              <button className={skipArm ? 'arm' : ''} data-key="n" title="N" onClick={() => (skipArm ? resolve(null, 0) : (setSkipArm(true), setSide(null)))}>{skipArm ? t('Skip (No Bet)', 'Atla (Bahis Yok)') : t('Skip', 'Atla')}</button></div>
            {p.timer && <OTimer seconds={15} k={`${cycle}-${kind}-${bets.length}`} onEnd={() => resolve(null, 0)} />}
            <div className="nc-amt"><span>{t('Bet Amount', 'Bahis Tutarı')}</span><b>${amt.toLocaleString('en-US')} <small>/ ${bal.toLocaleString('en-US')}</small></b></div>
            <input type="range" min={0} max={bal} value={amt} onChange={(e) => setAmt(+e.target.value)} aria-label={t('Bet Amount', 'Bahis Tutarı')} className="nc-range" />
            <div className="nc-quick">{quick.map((f, qi) => <button key={f} data-key={String(qi + 1)} title={String(qi + 1)} onClick={() => setAmt(Math.round(bal * f))}>{f === 1 ? t('All', 'Hepsi') : `${f * 100}%`}</button>)}</div>
            <button className="o-btn o-primary nc-betbtn" disabled={side === null || amt <= 0} onClick={() => side !== null && resolve(side, amt)}>{side === null ? t('Choose a side', 'Bir taraf seçin') : t(`Bet $${amt.toLocaleString('en-US')} on ${q.sides[side]}`, `${t(q.sides[side], sideTr[q.sides[side]])} için $${amt.toLocaleString('en-US')} yatır`)}</button>
          </div>
          {history}
        </div>}
      {over && history}
      {modal && <OModal title={t('Game Over!', 'Oyun Bitti!')} onOk={() => setModal(false)}>
        <div className="nc-skillbox"><small>{t('Your Skill Score', 'Beceri Puanınız')}</small><b>{sc.skill.toFixed(1)}</b>
          <div><span>{t('Decision Quality', 'Karar Kalitesi')}</span><span>{sc.dq.toFixed(1)} {t('out of 3', '/ 3')}</span></div><div><span>{t('Sizing Efficiency', 'Boyutlama Verimliliği')}</span><span>{sc.sz.toFixed(1)} {t('out of 7', '/ 7')}</span></div><div><span>{t('Cycle Bonus', 'Döngü Bonusu')}</span><span className="o-up">+{sc.bonus}</span></div>
          <small>{t('Final Balance', 'Son Bakiye')}: ${bal.toLocaleString('en-US')}</small></div>
        <button className="o-btn o-primary" style={{ width: '100%', marginTop: 12 }} onClick={() => { setModal(false); setReview('score'); }}>{t('Review Game', 'Oyunu İncele')}</button>
      </OModal>}
    </div>
  );
}
