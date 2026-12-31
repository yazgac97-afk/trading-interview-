/** @jsxImportSource ../mathjsx */
// Dice and Cards Market Making Game — rebuilt to match tradinginterview.com's own game (archive runs 01–06):
// settings (Number of Cards, Number of Dice, Ace Value, Rounds, Card/Dice Visibility Duration, Show EV Hint),
// three pre-game questions (standard deviation, its change with the other Ace value, value of the first card),
// rounds quoted as "Buy at X, Sell at Y" on the PRODUCT of cards and dice, the P&L question with the site's
// scoring, "You started with 500,000 points. What is your final score?", Extra Information and the Game Review.
import { usePractice } from '../lib/practice';
import { useMemo, useRef, useState, useEffect } from 'react';
import type { GameProps } from '../catalog';
import { type Card, deck } from '../lib/cards';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { parseNum, randInt, shuffle } from '../lib/util';
import { OAnswer, OBoard, OCard, ODie, OHead, OModal, OQuote, OReview, OSelect, OSettings, OShares, OSlider, OTrade, type Preset, yesNo } from '../orig/O';

interface Prefs { preset: Preset; cards: 1 | 2; dice: 1 | 2; ace: 14 | 1; rounds: number; visSec: number; hint: boolean }
const BASE: Omit<Prefs, 'preset'> = { cards: 1, dice: 1, ace: 14, rounds: 4, visSec: 2, hint: false };
/** The site's presets (run 01): Easy 1 card 1 die 4 rounds; Medium 1 card 2 dice 6 rounds; Hard 2 cards 2 dice 8 rounds. */
const PRESETS: Record<Exclude<Preset, 'custom'>, Omit<Prefs, 'preset'>> = { easy: { ...BASE }, medium: { ...BASE, dice: 2, rounds: 6 }, hard: { ...BASE, cards: 2, dice: 2, rounds: 8 } };
const START = 500000;

/** Standard deviation of the product: cards uniform on the 13 ranks (independent), fair dice — as the site scores it (91.31, 743.42, 885.91). */
export function productSD(cards: number, dice: number, aceHigh: boolean) {
  const ranks = Array.from({ length: 13 }, (_, i) => (aceHigh ? i + 2 : i + 1));
  const m1 = ranks.reduce((a, b) => a + b, 0) / 13, m2 = ranks.reduce((a, b) => a + b * b, 0) / 13;
  const e1 = m1 ** cards * 3.5 ** dice, e2 = m2 ** cards * (91 / 6) ** dice;
  return Math.sqrt(e2 - e1 * e1);
}
/** E[product of k cards drawn without replacement] = e_k / C(N, k) (elementary symmetric polynomial). */
export function expectedCardProduct(vals: number[], k: number): number {
  if (k === 0) return 1;
  const e = new Array(k + 1).fill(0); e[0] = 1;
  for (const v of vals) for (let j = k; j >= 1; j--) e[j] += e[j - 1] * v;
  let c = 1; for (let j = 0; j < k; j++) c = (c * (vals.length - j)) / (j + 1);
  return e[k] / c;
}
/** Value of seeing the first card before a forced trade, as the site scores it (run 02: 531/13 − 26). */
export function firstCardValue(cards: number, dice: number, ace: number, bid: number, ask: number): number {
  const ranks = Array.from({ length: 13 }, (_, i) => (ace === 14 ? i + 2 : i + 1)); const m = ranks.reduce((a, b) => a + b, 0) / 13;
  const other = m ** (cards - 1) * 3.5 ** dice; const ev = m * other;
  const blind = Math.max(ev - ask, bid - ev);
  return ranks.reduce((s, c) => s + Math.max(c * other - ask, bid - c * other), 0) / 13 - blind;
}

interface RoundLog { cards: Card[]; dice: number[]; bid: number; ask: number; fair: number; side: 'buy' | 'sell'; size: number; product: number; pnl: number; said: number | null; ok: boolean; booked: number }

export default function DiceCards({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => ({ preset: 'easy', ...PRESETS.easy, ...loadPrefs<Partial<Prefs>>(`${gameId}.o`, {}) }));
  const [run, setRun] = useState(0);
  if (!run) {
    const off = p.preset !== 'custom'; const set = (x: Partial<Prefs>) => setP({ ...p, ...x });
    return (
      <OSettings preset={p.preset} onPreset={(pr) => setP(pr === 'custom' ? { ...p, preset: pr } : { preset: pr, ...PRESETS[pr] })} onStart={() => { savePrefs(`${gameId}.o`, p); setRun(1); }}
        groups={[
          { title: t('Cards & Dice', 'Kartlar ve Zarlar'), items: [
            <OSelect key="c" label={t('Number of Cards', 'Kart Sayısı')} value={p.cards} options={[{ v: 1 as const, label: t('1 Card', '1 Kart') }, { v: 2 as const, label: t('2 Cards', '2 Kart') }]} onChange={(cards) => set({ cards })} disabled={off} />,
            <OSelect key="d" label={t('Number of Dice', 'Zar Sayısı')} value={p.dice} options={[{ v: 1 as const, label: t('1 Die', '1 Zar') }, { v: 2 as const, label: t('2 Dice', '2 Zar') }]} onChange={(dice) => set({ dice })} disabled={off} />,
            <OSelect key="a" label={t('Ace Value', 'As Değeri')} help={t('Whether the Ace is the highest (14) or the lowest (1) card', 'Asın en yüksek (14) mi en düşük (1) mi olduğu')} value={p.ace} options={[{ v: 14 as const, label: t('14 (Highest)', '14 (En yüksek)') }, { v: 1 as const, label: t('1 (Lowest)', '1 (En düşük)') }]} onChange={(ace) => set({ ace })} disabled={off} />,
          ] },
          { title: t('Gameplay', 'Oynanış'), items: [
            <OSlider key="r" label={t('Rounds', 'Turlar')} min={1} max={12} value={p.rounds} onChange={(rounds) => set({ rounds })} unit={(v) => t(`${v} rounds`, `${v} tur`)} disabled={off} />,
            <OSlider key="v" label={t('Card/Dice Visibility Duration', 'Kart/Zar Görünme Süresi')} help={t('How long the cards and dice stay face up', 'Kartların ve zarların açık kaldığı süre')} min={1} max={10} value={p.visSec} onChange={(visSec) => set({ visSec })} unit={(v) => t(`${v} seconds`, `${v} saniye`)} disabled={off} />,
          ] },
          { title: t('Assistance', 'Yardım'), items: [
            <OSelect key="h" label={t('Show EV Hint', 'Beklenen Değer İpucu')} help={t('Shows the expected value next to the quote', 'Kotasyonun yanında beklenen değeri gösterir')} value={p.hint} options={yesNo(t)} onChange={(hint) => set({ hint })} disabled={off} />,
          ] },
        ]} />
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

function Game({ p, onDone, onAgain, onSetup }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const practice = usePractice();
  const t = useT();
  const val = (c: Card) => (c.r === 14 ? p.ace : c.r);
  const [rem, setRem] = useState<Card[]>(() => shuffle(deck()));
  const [logs, setLogs] = useState<RoundLog[]>([]);
  const [phase, setPhase] = useState<'q1' | 'q2' | 'q3' | 'trade' | 'reveal' | 'pnl' | 'final' | 'done'>('q1');
  const [size, setSize] = useState('10'); const [ans, setAns] = useState('');
  const [modal, setModal] = useState<{ title?: string; text: string; next: () => void } | null>(null);
  const [cur, setCur] = useState<RoundLog | null>(null);
  const [pre, setPre] = useState<{ k: string; ok: boolean; said: number | null; right: number }[]>([]);
  const [fin, setFin] = useState<{ ok: boolean; said: number | null } | null>(null);
  const reported = useRef(false);
  const roundIdx = logs.length;
  const balance = START + logs.reduce((s, l) => s + l.booked, 0);
  const spreadOf = (ev: number) => Math.max(2, Math.round(ev > 150 ? ev / 20 : ev / 10));
  const market = useMemo(() => {
    let pool = rem; if (pool.length < p.cards) pool = shuffle(deck());
    const cards = pool.slice(0, p.cards); const dice = Array.from({ length: p.dice }, () => randInt(1, 6));
    const vals = pool.map(val);
    const shown = roundIdx === 0 ? 1 : 0;
    const restVals = shown ? pool.slice(1).map(val) : vals;
    const fair = (shown ? val(cards[0]) * expectedCardProduct(restVals, p.cards - 1) : expectedCardProduct(vals, p.cards)) * 3.5 ** p.dice;
    const base = (roundIdx === 0 ? (Math.pow(p.ace === 14 ? 8 : 7, p.cards) * 3.5 ** p.dice) : fair);
    const sp = spreadOf(base); const mid = base * (0.6 + Math.random() * 0.7);
    const bid = Math.max(0, Math.round(mid - sp / 2)); const ask = bid + sp;
    return { pool, cards, dice, fair, bid, ask, shown };
  }, [roundIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  const sd = productSD(p.cards, p.dice, p.ace === 14);
  const sd2 = productSD(p.cards, p.dice, p.ace !== 14) - sd;
  const ev0 = Math.pow(p.ace === 14 ? 8 : 7, p.cards) * 3.5 ** p.dice;
  const voi = firstCardValue(p.cards, p.dice, p.ace, market.bid, market.ask);
  const f2 = (x: number) => (Math.round(x * 100) / 100).toFixed(2);
  const fmtN = (x: number) => Math.round(x).toLocaleString('en-US');

  const answerPre = (k: 'q1' | 'q2' | 'q3', right: number) => {
    const v = parseNum(ans); const ok = v !== null && Math.abs(v - right) <= 0.011;
    setPre((l) => [...l, { k, ok, said: v, right }]); setAns(''); ok ? sfx.good() : sfx.bad();
    setModal({ text: ok ? t('Correct!', 'Doğru!') : t(`Incorrect. The correct answer was ${f2(right)}.`, `Yanlış. Doğru cevap ${f2(right)} idi.`), next: () => { setModal(null); setPhase(k === 'q1' ? 'q2' : k === 'q2' ? 'q3' : 'trade'); } });
  };
  const trade = (side: 'buy' | 'sell') => {
    const sz = Math.max(1, Math.round(parseNum(size) ?? 1));
    const product = market.cards.reduce((s, c) => s * val(c), 1) * market.dice.reduce((s, d) => s * d, 1);
    const pnl = side === 'buy' ? (product - market.ask) * sz : (market.bid - product) * sz;
    setRem(market.pool.slice(p.cards));
    setCur({ cards: market.cards, dice: market.dice, bid: market.bid, ask: market.ask, fair: market.fair, side, size: sz, product, pnl, said: null, ok: false, booked: 0 });
    sfx.fill(); setPhase('reveal'); setTimeout(() => setPhase((ph) => (ph === 'reveal' ? 'pnl' : ph)), p.visSec * 1000);
  };
  const submitPnl = () => {
    if (!cur) return;
    const v = parseNum(ans); const ok = v !== null && Math.abs(v - cur.pnl) < 1e-9;
    const b = cur.pnl >= 0 ? (ok ? cur.pnl : 0) : ok ? cur.pnl : 2 * cur.pnl;
    const P = Math.abs(cur.pnl); ok ? sfx.good() : sfx.bad();
    const text = ok ? (cur.pnl >= 0 ? t(`Correct! We will add your profit of ${fmtN(P)} to the total.`, `Doğru! ${fmtN(P)} kârınızı toplama ekliyoruz.`) : t(`Correct! We will subtract your loss of ${fmtN(P)} from the total.`, `Doğru! ${fmtN(P)} zararınızı toplamdan düşüyoruz.`))
      : cur.pnl >= 0 ? t(`Incorrect. Your profit was ${fmtN(P)}. Nothing is added to your total.`, `Yanlış. Kârınız ${fmtN(P)} idi. Toplamınıza bir şey eklenmez.`) : t(`Incorrect. Your loss was ${fmtN(P)}. Double the loss, ${fmtN(2 * P)}, is subtracted from your total.`, `Yanlış. Zararınız ${fmtN(P)} idi. Zararın iki katı, ${fmtN(2 * P)}, toplamınızdan düşülür.`);
    const log = { ...cur, said: v, ok, booked: b };
    setModal({ text, next: () => { setModal(null); setLogs((l) => [...l, log]); setCur(null); setAns(''); setPhase(roundIdx + 1 >= p.rounds ? 'final' : 'trade'); } });
  };
  const submitFinal = () => {
    const v = parseNum(ans); const ok = v !== null && Math.abs(v - balance) < 0.5; setFin({ ok, said: v }); setAns(''); ok ? sfx.good() : sfx.bad();
    setModal({ title: ok ? t('Congratulations!', 'Tebrikler!') : t('Result', 'Sonuç'), text: ok ? t('Well done, you correctly calculated your points!', 'Tebrikler, puanınızı doğru hesapladınız!') : t(`Not quite: your final score is ${fmtN(balance)}.`, `Tam değil: final skorunuz ${fmtN(balance)}.`), next: () => { setModal(null); setPhase('done'); } });
  };
  useEffect(() => {
    if (phase === 'done' && !reported.current) { reported.current = true; onDone({ score: balance, label: `${p.preset}${p.preset === 'custom' ? ` ${p.cards}c${p.dice}d` : ''}${p.hint ? ' · EV hint' : ''}`, detail: `${logs.filter((l) => l.ok).length}/${logs.length} ${t('correct', 'doğru')}` }); }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = `${t('Round', 'Tur')}: ${phase.startsWith('q') ? 0 : Math.min(roundIdx + 1, p.rounds)} / ${p.rounds}`;
  const quote = (ev: number) => t(`The computer quotes: Buy at ${market.bid}, Sell at ${market.ask}.`, `Bilgisayarın kotasyonu: ${market.bid}'den alır, ${market.ask}'den satar.`) + (p.hint ? t(` The expected value is ${+ev.toFixed(2)}.`, ` Beklenen değer ${+ev.toFixed(2)}.`) : '');

  if (phase === 'done') {
    const correct = logs.filter((l) => l.ok).length; const net = balance - START;
    return (
      <div className="o-play">
        <OHead title={title} onRestart={onSetup} />
        <div className="o-evalwrap">
          <div className="o-extra"><h3>{t('Extra Information', 'Ek Bilgi')}</h3><p>{t('The interviewer could ask you what you would have been willing to pay for the first card, if you could change the volume of the trade. Some people would say: “A very large sum, because as soon as your new EV is higher or lower than the provided quotes I could make an infinite amount of gains!” However, you need to take into account that there are also possible outcomes where you don’t make money, for example when the total ends up exactly at the quotes, or within the quotes. In this case, you would lose all your money. Therefore, you need to say: “I’m prepared to take more risk, because the odds are higher that the information will lead me to a profitable decision, however I need to limit my risks not to go bankrupt.”',
            'Mülakatçı, işlemin hacmini değiştirebilseydiniz ilk kart için ne ödemeye razı olacağınızı sorabilir. Bazıları "Çok büyük bir tutar, çünkü yeni beklenen değerim kotasyonların dışına çıktığı anda sınırsız kazanırım!" der. Ancak para kazanamadığınız sonuçlar da var: toplam tam kotasyonlarda ya da arasında biterse bütün paranızı kaybedersiniz. Bu yüzden şöyle demelisiniz: "Daha fazla risk almaya hazırım, çünkü bilginin beni kârlı bir karara götürme olasılığı yüksek; ama iflas etmemek için riskimi sınırlamalıyım."')}</p></div>
          <OReview tiles={[{ k: t('Final Score', 'Final Skoru'), v: fmtN(balance) }, { k: t('Net P&L', 'Net K/Z'), v: `${net >= 0 ? '+' : ''}${fmtN(net)}`, tone: net >= 0 ? 'up' : 'down' }, { k: t('Correct Answers', 'Doğru Cevaplar'), v: `${correct}/${logs.length}` }, { k: t('Accuracy', 'İsabet'), v: `${logs.length ? Math.round((100 * correct) / logs.length) : 0}%` }]}
            head={[t('Round', 'Tur'), t('Cards', 'Kartlar'), t('Dice', 'Zarlar'), t('Product', 'Çarpım'), t('Market', 'Piyasa'), t('Action', 'İşlem'), t('Shares', 'Hisse'), t('Your answer', 'Cevabınız'), t('Correct answer', 'Doğru cevap'), t('Result', 'Sonuç'), t('Points change', 'Puan değişimi')]}
            rows={logs.map((l, i) => [i + 1, l.cards.map((c) => (c.r === 14 ? (p.ace === 14 ? 'A' : 'A') : c.r > 10 ? ['J', 'Q', 'K'][c.r - 11] : c.r)).join(' × '), l.dice.join(' × '), fmtN(l.product), `${l.bid} / ${l.ask}`,
              <span key="a" className={l.side === 'buy' ? 'o-up' : 'o-down'}>{l.side === 'buy' ? t('Buy', 'Al') : t('Sell', 'Sat')}</span>, l.size, l.said ?? '—', fmtN(l.pnl), <span key="r" className={l.ok ? 'o-up' : 'o-down'}>{l.ok ? '✓' : '✗'}</span>,
              <span key="p" className={l.booked >= 0 ? 'o-up' : 'o-down'}>{l.booked >= 0 ? '+' : ''}{fmtN(l.booked)}</span>])} />
          <OReview tiles={[]} head={[t('Pre-game question', 'Oyun öncesi soru'), t('Your answer', 'Cevabınız'), t('Correct answer', 'Doğru cevap'), t('Result', 'Sonuç')]}
            rows={pre.map((x) => [x.k === 'q1' ? t('Standard deviation', 'Standart sapma') : x.k === 'q2' ? t('Change in standard deviation', 'Standart sapmadaki değişim') : t('Value of the first card', 'İlk kartın değeri'), x.said ?? '—', f2(x.right), <span key="r" className={x.ok ? 'o-up' : 'o-down'}>{x.ok ? '✓' : '✗'}</span>])} />
          {fin && !fin.ok && <div className="o-box o-bad">{t(`Your final-score answer ${fin.said ?? '—'} was not correct.`, `Final skor cevabınız ${fin.said ?? '—'} doğru değildi.`)}</div>}
        </div>
        <div className="o-start"><button className="o-btn o-primary o-lg" data-go="1" onClick={onAgain} autoFocus>{t('Play again', 'Tekrar oyna')}</button></div>
      </div>
    );
  }

  const up = phase === 'reveal';
  const showCards = phase !== 'final';
  return (
    <div className="o-play">
      <OHead title={title} onRestart={onSetup} />
      <OBoard>
        {showCards && <>
          <div className="o-cards">{(up && cur ? cur.cards : market.cards).map((c, i) => <OCard key={i} card={c} back={!(up || (phase === 'trade' && i < market.shown))} aceLow={p.ace === 1} />)}</div>
          <div className="o-dice">{(up && cur ? cur.dice : market.dice).map((d, i) => <ODie key={i} value={d} back={!up} />)}</div>
          {phase === 'reveal' && practice && <div style={{ textAlign: 'center', margin: '6px 0' }}><button className="o-btn o-primary" data-enter="1" onClick={() => setPhase((ph) => (ph === 'reveal' ? 'pnl' : ph))}>{t('Continue', 'Devam')} ↵</button></div>}
        </>}
        {phase === 'q1' && <><div className="o-q">{t('What is the standard deviation with these settings?', 'Bu ayarlarla standart sapma nedir?')}</div><OAnswer value={ans} onChange={setAns} onSubmit={() => answerPre('q1', sd)} placeholder={t('Your answer (2 decimals)', 'Cevabınız (2 ondalık)')} decimals /></>}
        {phase === 'q2' && <><div className="o-q">{p.ace === 14 ? t('How much does the standard deviation change if the Ace counts as 1 instead of 14?', 'As 14 yerine 1 sayılırsa standart sapma ne kadar değişir?') : t('How much does the standard deviation change if the Ace counts as 14 instead of 1?', 'As 1 yerine 14 sayılırsa standart sapma ne kadar değişir?')}</div><div className="o-sub">{t('Write a minus (-) sign for a decrease.', 'Azalma için eksi (-) işareti yazın.')}</div><OAnswer value={ans} onChange={setAns} onSubmit={() => answerPre('q2', sd2)} placeholder={t('Your answer (2 decimals)', 'Cevabınız (2 ondalık)')} decimals /></>}
        {phase === 'q3' && <><OQuote>{t(`Let's say the computer quotes: Buy at ${market.bid}, Sell at ${market.ask}.`, `Diyelim ki bilgisayarın kotasyonu: ${market.bid}'den alır, ${market.ask}'den satar.`)}{p.hint ? t(` The expected value is ${+ev0.toFixed(2)}.`, ` Beklenen değer ${+ev0.toFixed(2)}.`) : ''}</OQuote><div className="o-q">{t('How much would you pay to show the first card?', 'İlk kartı görmek için ne kadar ödersiniz?')}</div><OAnswer value={ans} onChange={setAns} onSubmit={() => answerPre('q3', voi)} placeholder={t('Your offer (2 decimals)', 'Teklifiniz (2 ondalık)')} decimals /></>}
        {phase === 'trade' && <><OQuote>{quote(market.fair)}</OQuote><OShares value={size} onChange={setSize} /><OTrade onBuy={() => trade('buy')} onSell={() => trade('sell')} /></>}
        {phase === 'pnl' && <><div className="o-q">{t('What is your profit or loss?', 'Kârınız ya da zararınız ne?')}</div><div className="o-sub">{t('Write a minus (-) sign before the number in case of a loss.', 'Zarar varsa sayının önüne eksi (-) işareti koyun.')}</div><OAnswer value={ans} onChange={setAns} onSubmit={submitPnl} placeholder={t('Profit or Loss (integer)', 'Kâr ya da Zarar (tam sayı)')} /></>}
        {phase === 'final' && <><div className="o-q">{t('You started with 500,000 points. What is your final score?', '500.000 puanla başladınız. Final skorunuz kaç?')}</div><OAnswer value={ans} onChange={setAns} onSubmit={submitFinal} placeholder={t('Your points (integer)', 'Puanınız (tam sayı)')} /></>}
      </OBoard>
      <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>{t('The market is on the product of all cards and dice.', 'Piyasa tüm kartların ve zarların çarpımı üzerinedir.')} {t('Card values', 'Kart değerleri')}: 2–10, J=11, Q=12, K=13, A={p.ace}. {t('Cards are not replaced during the game.', 'Kartlar oyun boyunca desteye geri konmaz.')}</div>
      {modal && <OModal title={modal.title} onOk={modal.next}>{modal.text}</OModal>}
    </div>
  );
}
