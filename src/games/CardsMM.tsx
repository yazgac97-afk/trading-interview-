/** @jsxImportSource ../mathjsx */
// Cards Market Making Game — rebuilt to match tradinginterview.com's own game (archive runs 01–06, Dec 2026):
// Game Settings (Easy / Medium / Hard / Custom), the pre-game "pay to see the first card" question, rounds with a
// market on the sum of face-down cards, Shares 1 / 5 / 10, Buy / Sell / No Trade, the timed reveal, the P&L question
// with the site's scoring (+P, −L, 0, −2L), the final-score bonus question, the per-round Evaluation and Final Score.
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { type Card, deck, rankLabel } from '../lib/cards';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { parseNum, randInt, shuffle } from '../lib/util';
import { useContext } from 'react';
import { GameHistoryCtx } from '../ui/kit';
import { OAnswer, OBal, OBoard, OBox, OCard, OEnd, OEvalRound, OEvent, OFinal, OHead, OInfo, OLeader, OModal, OQuote, OSelect, OSettings, OShares, OSlider, OTimer, OTrade, type Preset, yesNo } from '../orig/O';

type Range = 'full' | 'low';
interface Prefs { preset: Preset; n: number; range: Range; ace: 14 | 1; replace: boolean; rounds: number; answerSec: number; visSec: number; events: boolean; hint: boolean; showBal: boolean }
const BASE: Omit<Prefs, 'preset'> = { n: 3, range: 'full', ace: 14, replace: true, rounds: 5, answerSec: 30, visSec: 5, events: false, hint: false, showBal: false };
/** The site's presets (run 01): Easy 3 cards / 5 rounds / 30 s / 5 s; Medium 3 / 7 / 25 s / 4 s + events; Hard 5 / 9 / 25 s / 5 s + events. */
export const PRESETS: Record<Exclude<Preset, 'custom'>, Omit<Prefs, 'preset'>> = {
  easy: { ...BASE },
  medium: { ...BASE, rounds: 7, answerSec: 25, visSec: 4, events: true },
  hard: { ...BASE, n: 5, rounds: 9, answerSec: 25, visSec: 5, events: true },
};
const RANGE_RANKS: Record<Range, number[]> = { full: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], low: [2, 3, 4, 5, 6, 7] };

/* ---------- market events (as seen in runs 02, 05 and 06) ---------- */
// Filter events change which cards can be dealt this round; value events change what a card is worth.
export interface MktEvent { kind: 'min' | 'max' | 'noRange' | 'even' | 'worth' | 'blackNeg'; x?: number; a?: number; b?: number; r?: number; v?: number; en: string; tr: string }
const RL = (r: number, ace: number) => rankLabel(r === 14 && ace === 1 ? 1 : r);
export function makeEvent(ranks: number[], ace: number): MktEvent {
  const k = (['min', 'max', 'noRange', 'even', 'worth', 'worth', 'blackNeg'] as const)[randInt(0, 6)];
  const val = (r: number) => (r === 14 ? ace : r);
  if (k === 'min') { const x = [5, 6, 7, 8, 9][randInt(0, 4)]; return { kind: k, x, en: `Only cards worth ${x} or more this round`, tr: `Bu tur yalnızca ${x} ve üzeri değerdeki kartlar` }; }
  if (k === 'max') { const x = [8, 9, 10][randInt(0, 2)]; return { kind: k, x, en: `Only cards worth ${x} or less this round`, tr: `Bu tur yalnızca ${x} ve altı değerdeki kartlar` }; }
  if (k === 'noRange') { const a = randInt(3, 7); const b = a + 4; return { kind: k, a, b, en: `No cards ${a}-${b} this round`, tr: `Bu tur ${a}-${b} arası kart yok` }; }
  if (k === 'even') return { kind: k, en: 'Only even cards this round', tr: 'Bu tur yalnızca çift kartlar' };
  if (k === 'worth') { const r = ranks[randInt(0, ranks.length - 1)]; let v = randInt(-10, 15); if (v === val(r)) v = -v || 3; return { kind: k, r, v, en: `${RL(r, ace)} is worth ${v} this round`, tr: `Bu tur ${RL(r, ace)} ${v} değerinde` }; }
  return { kind: 'blackNeg', en: 'Black J, Q, K, A have negative values this round', tr: 'Bu tur siyah J, Q, K, A negatif değerde' };
}
export function cardValue(c: Card, ace: number, ev: MktEvent | null): number {
  const base = c.r === 14 ? ace : c.r;
  if (ev?.kind === 'worth' && c.r === ev.r) return ev.v!;
  if (ev?.kind === 'blackNeg' && c.r >= 11 && (c.s === 0 || c.s === 3)) return -base;
  return base;
}
/** Whether a card can be dealt this round (filter events restrict the deck, as the site's EVs show). */
export function allowed(c: Card, ace: number, ev: MktEvent | null): boolean {
  const v = c.r === 14 ? ace : c.r;
  if (!ev) return true;
  if (ev.kind === 'min') return v >= ev.x!;
  if (ev.kind === 'max') return v <= ev.x!;
  if (ev.kind === 'noRange') return v < ev.a! || v > ev.b!;
  if (ev.kind === 'even') return v % 2 === 0;
  return true;
}
/**
 * Value of seeing the first card before a forced one-lot trade, the way the site scores it (runs 03, 04, 06):
 * E_c[ max(c + (n−1)·μ − ask, bid − c − (n−1)·μ) ] − max(n·μ − ask, bid − n·μ), with μ the mean card value.
 */
export function valueOfFirstCard(vals: number[], n: number, bid: number, ask: number): number {
  const mu = vals.reduce((a, b) => a + b, 0) / vals.length; const rest = (n - 1) * mu;
  const blind = Math.max(n * mu - ask, bid - n * mu);
  return vals.reduce((s, c) => s + Math.max(c + rest - ask, bid - c - rest), 0) / vals.length - blind;
}
export function cardsPnl(side: 'buy' | 'sell' | 'pass', bid: number, ask: number, actual: number, size: number): number {
  return side === 'buy' ? (actual - ask) * size : side === 'sell' ? (bid - actual) * size : 0;
}
/** The site's scoring: correct profit +P, correct loss −L, incorrect profit 0, incorrect loss −2L. */
export function booked(pnl: number, ok: boolean): number { return pnl >= 0 ? (ok ? pnl : 0) : ok ? pnl : 2 * pnl; }

interface RoundLog { cards: Card[]; shown: number; ev: MktEvent | null; bid: number; ask: number; fair: number; side: 'buy' | 'sell' | 'pass'; size: number; actual: number; pnl: number; ok: boolean; booked: number; start: number }

export default function CardsMM({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => ({ preset: 'easy', ...PRESETS.easy, ...loadPrefs<Partial<Prefs>>(gameId, {}) }));
  const [run, setRun] = useState(0);
  if (!run) {
    const custom = p.preset === 'custom'; const off = !custom;
    const set = (x: Partial<Prefs>) => setP({ ...p, ...x });
    return (
      <OSettings preset={p.preset} onPreset={(pr) => setP(pr === 'custom' ? { ...p, preset: pr } : { preset: pr, ...PRESETS[pr] })} onStart={() => { savePrefs(gameId, p); setRun(1); }}
        groups={[
          { title: t('Cards', 'Kartlar'), items: [
            <OSlider key="n" label={t('Number of Cards', 'Kart Sayısı')} min={2} max={6} value={p.n} onChange={(n) => set({ n })} unit={(v) => t(`${v} cards`, `${v} kart`)} disabled={off} />,
            <OSelect key="r" label={t('Card Range', 'Kart Aralığı')} help={t('Which ranks are in the deck', 'Destede hangi kartlar var')} value={p.range} options={[{ v: 'full' as Range, label: t('Full deck (2–A)', 'Tam deste (2–A)') }, { v: 'low' as Range, label: t('Low cards (2–7)', 'Küçük kartlar (2–7)') }]} onChange={(range) => set({ range })} disabled={off} />,
            <OSelect key="a" label={t('Ace Value', 'As Değeri')} value={p.ace} options={[{ v: 14 as const, label: '14' }, { v: 1 as const, label: '1' }]} onChange={(ace) => set({ ace })} disabled={off} />,
            <OSelect key="pb" label={t('Place Cards Back in Deck', 'Kartları Desteye Geri Koy')} value={p.replace} options={yesNo(t)} onChange={(replace) => set({ replace })} disabled={off} />,
          ] },
          { title: t('Gameplay', 'Oynanış'), items: [
            <OSlider key="ro" label={t('Rounds', 'Turlar')} min={1} max={15} value={p.rounds} onChange={(rounds) => set({ rounds })} unit={(v) => t(`${v} rounds`, `${v} tur`)} disabled={off} />,
            <OSlider key="ta" label={t('Time to Answer', 'Cevap Süresi')} min={10} max={60} step={5} value={p.answerSec} onChange={(answerSec) => set({ answerSec })} unit={(v) => t(`${v} seconds`, `${v} saniye`)} disabled={off} />,
            <OSlider key="cv" label={t('Card Visibility Duration', 'Kart Görünme Süresi')} help={t('How long the cards stay face up after your trade', 'İşlemden sonra kartların açık kaldığı süre')} min={1} max={10} value={p.visSec} onChange={(visSec) => set({ visSec })} unit={(v) => t(`${v} seconds`, `${v} saniye`)} disabled={off} />,
            <OSelect key="me" label={t('Market Events', 'Piyasa Olayları')} help={t('A rule change for one round: some cards are left out of the deck, or a card is worth something else', 'Bir turluk kural değişikliği: bazı kartlar desteden çıkar ya da bir kartın değeri değişir')} value={p.events} options={yesNo(t)} onChange={(events) => set({ events })} disabled={off} />,
          ] },
          { title: t('Assistance', 'Yardım'), items: [
            <OSelect key="h" label={t('Show EV Hint', 'Beklenen Değer İpucu')} help={t('Shows the expected value next to the quote; the run is then not added to the leaderboard', 'Kotasyonun yanında beklenen değeri gösterir; bu oyun skor tablosuna eklenmez')} value={p.hint} options={yesNo(t)} onChange={(hint) => set({ hint })} disabled={off} />,
            <OSelect key="b" label={t('Show Balance', 'Bakiyeyi Göster')} value={p.showBal} options={yesNo(t)} onChange={(showBal) => set({ showBal })} disabled={off} />,
          ] },
        ]} />
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

function Game({ p, onDone, onAgain, onSetup }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const practice = usePractice();
  const t = useT();
  const hist = useContext(GameHistoryCtx);
  const ranks = RANGE_RANKS[p.range];
  const fresh = () => shuffle(deck().filter((c) => ranks.includes(c.r)));
  const [rem, setRem] = useState<Card[]>(fresh);
  const [balance, setBalance] = useState(500);
  const [logs, setLogs] = useState<RoundLog[]>([]);
  const [phase, setPhase] = useState<'pre' | 'trade' | 'reveal' | 'pnl' | 'final' | 'done'>('pre');
  const [size, setSize] = useState('10');
  const [ans, setAns] = useState('');
  const [modal, setModal] = useState<{ text: string; next: () => void } | null>(null);
  const [cur, setCur] = useState<RoundLog | null>(null);
  const [evOpen, setEvOpen] = useState(true);
  const [pre, setPre] = useState<{ ok: boolean; value: number; said: number | null } | null>(null);
  const [fin, setFin] = useState<{ ok: boolean; bonus: number; said: number | null } | null>(null);
  const reported = useRef(false);

  const roundIdx = logs.length;
  const val = (c: Card, ev: MktEvent | null) => cardValue(c, p.ace, ev);
  const market = useMemo(() => {
    const ev = p.events && roundIdx > 0 && Math.random() < 0.6 ? makeEvent(ranks, p.ace) : null;
    let pool = p.replace ? fresh() : rem;
    let ok = pool.filter((c) => allowed(c, p.ace, ev));
    if (ok.length < p.n) { pool = fresh(); ok = pool.filter((c) => allowed(c, p.ace, ev)); }
    const dealt = shuffle(ok).slice(0, p.n);
    const vals = ok.map((c) => val(c, ev)); const mu = vals.reduce((a, b) => a + b, 0) / vals.length;
    const fair = p.n * mu;
    const bid = Math.round(fair) + randInt(-6, 4);
    return { ev, pool, okVals: vals, dealt, fair, bid, ask: bid + 2 };
  }, [roundIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setEvOpen(true), [roundIdx]);
  const shownFirst = roundIdx === 0 ? 1 : 0; // the pre-game question opens the first card of round 1
  // EV hint with the first card face up: that card + (n−1) × mean of the rest
  const hintEv = shownFirst ? (() => { const c0 = market.dealt[0]; const rest = market.pool.filter((c) => c !== c0 && allowed(c, p.ace, market.ev)).map((c) => val(c, market.ev)); return val(c0, market.ev) + (p.n - 1) * (rest.reduce((a, b) => a + b, 0) / rest.length); })() : market.fair;
  const voi = useMemo(() => valueOfFirstCard(market.okVals, p.n, market.bid, market.ask), [market]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxSize = Math.max(1, Math.floor(balance / 50));
  const f2 = (x: number) => (Math.round(x * 100) / 100).toString();

  const submitPre = () => {
    const v = parseNum(ans); const ok = v !== null && Math.abs(v - voi) <= 0.01 + 1e-9;
    setPre({ ok, value: voi, said: v }); setAns('');
    if (ok) setBalance((b) => b + 50);
    ok ? sfx.good() : sfx.bad();
    setModal({ text: ok ? t('Correct! 50 points are added to your total.', 'Doğru! Toplamınıza 50 puan eklendi.') : t(`Incorrect. The value of seeing the first card was ${f2(voi)}.`, `Yanlış. İlk kartı görmenin değeri ${f2(voi)} idi.`), next: () => { setModal(null); setPhase('trade'); } });
  };
  const trade = (side: 'buy' | 'sell' | 'pass') => {
    if (phase !== 'trade') return;
    const sz = side === 'pass' ? 0 : Math.min(maxSize, Math.max(1, Math.round(parseNum(size) ?? 1)));
    if (side !== 'pass' && (parseNum(size) ?? 0) > maxSize) { setModal({ text: t(`You can trade at most ${maxSize} shares with your current balance.`, `Mevcut bakiyenizle en çok ${maxSize} hisse işlem yapabilirsiniz.`), next: () => setModal(null) }); return; }
    const cards = market.dealt; const actual = cards.reduce((s, c) => s + val(c, market.ev), 0);
    if (!p.replace) setRem(market.pool.filter((c) => !cards.includes(c)));
    const pnl = cardsPnl(side, market.bid, market.ask, actual, sz);
    const log: RoundLog = { cards, shown: shownFirst, ev: market.ev, bid: market.bid, ask: market.ask, fair: market.fair, side, size: sz, actual, pnl, ok: true, booked: 0, start: balance };
    if (side === 'pass') {
      setModal({ text: t('You chose not to trade this round. Your points remain unchanged.', 'Bu tur işlem yapmadınız. Puanınız değişmedi.'), next: () => { setModal(null); next(log); } });
      return;
    }
    sfx.fill(); setCur(log); setPhase('reveal');
    setTimeout(() => setPhase((ph) => (ph === 'reveal' ? 'pnl' : ph)), p.visSec * 1000);
  };
  const next = (log: RoundLog) => {
    setLogs((l) => [...l, log]); setBalance(log.start + log.booked); setCur(null); setAns('');
    setPhase(roundIdx + 1 >= p.rounds ? (p.showBal ? 'done' : 'final') : 'trade');
  };
  const submitPnl = (timedOut = false) => {
    if (!cur) return;
    const v = timedOut ? null : parseNum(ans); const ok = v !== null && Math.abs(v - cur.pnl) < 1e-9;
    const b = booked(cur.pnl, ok); const log = { ...cur, ok, booked: b };
    ok ? sfx.good() : sfx.bad();
    const P = Math.abs(cur.pnl);
    const text = ok ? (cur.pnl >= 0 ? t(`Correct! We will add your profit of ${P} to the total.`, `Doğru! ${P} kârınızı toplama ekliyoruz.`) : t(`Correct! We will subtract your loss of ${P} from the total.`, `Doğru! ${P} zararınızı toplamdan düşüyoruz.`))
      : cur.pnl >= 0 ? t(`Incorrect. Your profit was ${cur.pnl}. Nothing is added to your total.`, `Yanlış. Kârınız ${cur.pnl} idi. Toplamınıza bir şey eklenmez.`)
        : t(`Incorrect. Your loss was ${P}. Double the loss, ${2 * P}, is subtracted from your total.`, `Yanlış. Zararınız ${P} idi. Zararın iki katı, ${2 * P}, toplamınızdan düşülür.`);
    setModal({ text, next: () => { setModal(null); next(log); } });
  };
  const submitFinal = () => {
    const v = parseNum(ans); const ok = v !== null && Math.abs(v - balance) < 0.5;
    setFin({ ok, bonus: ok ? Math.round(balance * 0.1) : 0, said: v }); setAns(''); ok ? sfx.good() : sfx.bad(); setPhase('done');
  };

  const finalScore = balance + (fin?.bonus ?? 0);
  const leader = !p.hint && p.preset !== 'custom';
  useEffect(() => {
    if (phase === 'done' && !reported.current) {
      reported.current = true;
      onDone({ score: finalScore, label: `${p.preset}${p.preset === 'custom' ? ` ${p.n}c/${p.rounds}r` : ''}${p.hint ? ' · EV hint' : ''}`, detail: `${logs.filter((l) => l.ok).length}/${logs.length} ${t('correct', 'doğru')}` });
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const chips = [t(`Cards in deck: ${p.range === 'full' ? '2 - A' : '2 - 7'}`, `Destedeki kartlar: ${p.range === 'full' ? '2 - A' : '2 - 7'}`), `A = ${p.ace}`];
  const title = phase === 'pre' ? t('Pre-Game', 'Oyun Öncesi') : phase === 'final' || phase === 'done' ? t('Game Ended', 'Oyun Bitti')
    : `${t('Round', 'Tur')} ${Math.min(roundIdx + 1, p.rounds)}/${p.rounds}${p.showBal ? ` - ${t('Balance', 'Bakiye')}: ${balance}` : ''}`;

  if (phase === 'done') {
    const start = 500 + (pre?.ok ? 50 : 0);
    const correct = logs.filter((l) => l.ok).length;
    return (
      <div className="o-play">
        <OHead title={title} chips={chips} onRestart={onSetup} />
        {fin && (fin.ok ? <OInfo tone="good">{t(`Well done, you correctly calculated your points! You've earned a 10% bonus, bringing your total to ${finalScore} points!`, `Tebrikler, puanınızı doğru hesapladınız! %10 bonus kazandınız; toplamınız ${finalScore} puan oldu!`)}</OInfo>
          : <OInfo tone="bad">{t(`Your answer ${fin.said ?? '—'} was not correct: your points were ${balance}. No bonus this time.`, `Cevabınız ${fin.said ?? '—'} doğru değildi: puanınız ${balance} idi. Bu sefer bonus yok.`)}</OInfo>)}
        {!leader && <OInfo>{p.hint ? t(`Your final score ${finalScore} was not added to the leaderboard as you were playing with the expected value as a hint.`, `Beklenen değer ipucuyla oynadığınız için ${finalScore} final skorunuz skor tablosuna eklenmedi.`) : t(`Your final score ${finalScore} was not added to the leaderboard as you were playing with custom settings.`, `Özel ayarlarla oynadığınız için ${finalScore} final skorunuz skor tablosuna eklenmedi.`)}</OInfo>}
        <OEnd onAgain={onAgain}>
          <div className="o-evalwrap">
            <h3>{t('Evaluation', 'Değerlendirme')}</h3>
            {logs.map((l, i) => {
              const sideEn = l.side === 'buy' ? `bought ${l.size} shares at ${l.ask}` : `sold ${l.size} shares at ${l.bid}`;
              const sideTr = l.side === 'buy' ? `${l.ask}'den ${l.size} hisse aldınız` : `${l.bid}'den ${l.size} hisse sattınız`;
              const per = Math.abs(l.side === 'buy' ? l.actual - l.ask : l.bid - l.actual); const P = Math.abs(l.pnl);
              const verb = l.side === 'buy' ? 'bought' : 'sold';
              const msg = l.side === 'pass' ? t('You chose not to trade this round. Your points remain unchanged.', 'Bu tur işlem yapmadınız. Puanınız değişmedi.')
                : t(`You ${sideEn}. The total value of cards was ${l.actual}. You made a ${l.pnl >= 0 ? 'profit' : 'loss'} of ${per} per share. You ${verb} ${l.size} shares resulting in a ${P} point ${l.pnl >= 0 ? 'profit' : 'loss'}. Your answer was ${l.ok ? 'correct' : 'incorrect'}. ${l.ok ? (l.pnl >= 0 ? `The full ${P} points are added to your total.` : `The full loss of ${P} points is subtracted from your total.`) : (l.pnl >= 0 ? 'No points are added to your total.' : `Double the loss, ${2 * P} points, is subtracted from your total.`)}`,
                  `${sideTr}. Kartların toplam değeri ${l.actual} idi. Hisse başına ${per} ${l.pnl >= 0 ? 'kâr' : 'zarar'} ettiniz. ${l.size} hisseyle toplam ${P} puan ${l.pnl >= 0 ? 'kâr' : 'zarar'}. Cevabınız ${l.ok ? 'doğruydu' : 'yanlıştı'}. ${l.ok ? (l.pnl >= 0 ? `${P} puanın tamamı toplamınıza eklendi.` : `${P} puanlık zararın tamamı toplamınızdan düşüldü.`) : (l.pnl >= 0 ? 'Toplamınıza puan eklenmedi.' : `Zararın iki katı, ${2 * P} puan, toplamınızdan düşüldü.`)}`);
              return (
                <OEvalRound key={i} n={i + 1}>
                  {l.side === 'pass' ? <OBox>{t('No cards shown this round.', 'Bu tur kart gösterilmedi.')}</OBox> : <OBox tone="cards">{l.cards.map((c, k) => <OCard key={k} card={c} size="sm" aceLow={p.ace === 1} />)}</OBox>}
                  {l.ev && <OBox tone="warn">{t('Market Event', 'Piyasa Olayı')}: {t(l.ev.en, l.ev.tr)}</OBox>}
                  <OBox>{t(`The market maker quoted ${l.bid} at ${l.ask}.`, `Piyasa yapıcı ${l.bid} - ${l.ask} kotasyon verdi.`)}</OBox>
                  <OBox tone={l.ok ? 'good' : 'bad'}>{msg}</OBox>
                  <OBal start={l.start} end={l.start + l.booked} />
                </OEvalRound>
              );
            })}
            <OFinal rows={[
              { k: t('Starting Balance', 'Başlangıç Bakiyesi'), v: start },
              { k: t('Ending Balance', 'Bitiş Bakiyesi'), v: balance },
              { k: t('Total Profit/Loss', 'Toplam Kâr/Zarar'), v: `${balance - start >= 0 ? '+' : ''}${balance - start}`, tone: balance - start >= 0 ? 'up' : 'down' },
              ...(fin ? [{ k: t('Bonus PnL Question', 'Bonus K/Z Sorusu'), v: fin.bonus }] : []),
              { k: t('Final Score', 'Final Skoru'), v: finalScore, strong: true },
              { k: t('Correct Answers', 'Doğru Cevaplar'), v: t(`${correct} out of ${logs.length}`, `${logs.length} içinden ${correct}`) },
            ]} />
            {pre && <OFinal title={t('Pre-Game Question', 'Oyun Öncesi Soru')} rows={[{ k: t('Pre-game: value of seeing the first card', 'Oyun öncesi: ilk kartı görmenin değeri'), v: f2(pre.value) }, { k: t('Your answer', 'Cevabınız'), v: pre.said ?? '—', tone: pre.ok ? 'up' : 'down' }]} />}
            <OLeader scores={hist.scores} current={finalScore} />
            <div className="o-extra"><h3>{t('Extra Information', 'Ek Bilgi')}</h3><p>{t('The interviewer could ask you what you would have been willing to pay for the first card, if you could change the volume of the trade. Some people would say: “A very large sum, because as soon as your new EV is higher or lower than the provided quotes I could make an infinite amount of gains!” However, you need to take into account that there are also possible outcomes where you don’t make money, for example when the total ends up exactly at the quotes, or within the quotes. In this case, you would lose all your money. Therefore, you need to say: “I’m prepared to take more risk, because the odds are higher that the information will lead me to a profitable decision, however I need to limit my risks not to go bankrupt.”',
              'Mülakatçı, işlemin hacmini değiştirebilseydiniz ilk kart için ne kadar ödemeye razı olacağınızı sorabilir. Bazıları "Çok büyük bir tutar, çünkü yeni beklenen değerim kotasyonların üstünde ya da altında kaldığı anda sınırsız kazanç sağlarım!" der. Ancak para kazanamadığınız sonuçlar da var: örneğin toplam tam kotasyonlarda ya da kotasyonların arasında biterse. Bu durumda bütün paranızı kaybedersiniz. Bu yüzden şöyle demelisiniz: "Daha fazla risk almaya hazırım, çünkü bilginin beni kârlı bir karara götürme olasılığı daha yüksek; ama iflas etmemek için riskimi sınırlamam gerekir."')}</p></div>
          </div>
        </OEnd>
      </div>
    );
  }

  const faceUp = phase === 'reveal';
  return (
    <div className="o-play">
      <OHead title={title} chips={chips} onRestart={onSetup} />
      {phase === 'trade' && <OTimer seconds={p.answerSec} k={`t${roundIdx}`} onEnd={() => trade('pass')} paused={!!modal} />}
      {phase === 'pnl' && <OTimer seconds={p.answerSec} k={`p${roundIdx}`} onEnd={() => submitPnl(true)} paused={!!modal} />}
      {phase === 'reveal' && practice && <div style={{ textAlign: 'center', margin: '6px 0' }}><button className="o-btn o-primary" data-enter="1" onClick={() => setPhase((ph) => (ph === 'reveal' ? 'pnl' : ph))}>{t('Continue', 'Devam')} ↵</button></div>}
      {market.ev && evOpen && (phase === 'trade' || phase === 'reveal') && <OEvent onClose={() => setEvOpen(false)}>{t('Market Event', 'Piyasa Olayı')}: {t(market.ev.en, market.ev.tr)}</OEvent>}
      <OBoard>
        <div className="o-cards">
          {(phase === 'final' ? [] : (faceUp ? (cur?.cards ?? market.dealt) : market.dealt)).map((c, i) => <OCard key={i} card={c} back={!(faceUp || (phase === 'trade' && i < shownFirst))} aceLow={p.ace === 1} />)}
        </div>
        {phase === 'pre' && <>
          <OQuote>{t(`The market maker quotes ${market.bid} at ${market.ask}.`, `Piyasa yapıcı ${market.bid} - ${market.ask} kotasyon veriyor.`)}{p.hint ? t(` Hint: The expected value is ${f2(market.fair)}`, ` İpucu: Beklenen değer ${f2(market.fair)}`) : ''}</OQuote>
          <div className="o-q">{t('How much would you pay to show the first card, assuming you have to trade?', 'İşlem yapmak zorunda olduğunuzu varsayarsak, ilk kartı görmek için ne kadar ödersiniz?')}</div>
          <OAnswer value={ans} onChange={setAns} onSubmit={submitPre} placeholder={t('Your offer (2 decimals)', 'Teklifiniz (2 ondalık)')} decimals />
        </>}
        {phase === 'trade' && <>
          <OQuote>{t(`The market maker quotes ${market.bid} at ${market.ask}.`, `Piyasa yapıcı ${market.bid} - ${market.ask} kotasyon veriyor.`)}{p.hint ? t(` Hint: The expected value is ${f2(hintEv)}`, ` İpucu: Beklenen değer ${f2(hintEv)}`) : ''}</OQuote>
          <OShares value={size} onChange={setSize} />
          <OTrade onBuy={() => trade('buy')} onSell={() => trade('sell')} onPass={() => trade('pass')} />
        </>}
        {phase === 'pnl' && <>
          <div className="o-q">{t('What is your profit or loss?', 'Kârınız ya da zararınız ne?')}</div>
          <div className="o-sub">{t('Write a minus (-) sign before the number in case of a loss.', 'Zarar varsa sayının önüne eksi (-) işareti koyun.')}</div>
          <OAnswer value={ans} onChange={setAns} onSubmit={() => submitPnl()} placeholder={t('Profit or Loss (integer)', 'Kâr ya da Zarar (tam sayı)')} />
        </>}
        {phase === 'final' && <>
          <div className="o-q">{t('What is your final score?', 'Final skorunuz kaç?')}</div>
          <div className="o-sub">{t('Answer correctly to earn a 10% bonus.', 'Doğru cevap %10 bonus kazandırır.')}</div>
          <OAnswer value={ans} onChange={setAns} onSubmit={submitFinal} placeholder={t('Final score (integer)', 'Final skoru (tam sayı)')} />
        </>}
      </OBoard>
      <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>{t('Card values', 'Kart değerleri')}: {p.range === 'full' ? <>2–10, J=11, Q=12, K=13, A={p.ace}</> : '2–7'}. {p.replace ? t('Cards are placed back in the deck after each round.', 'Kartlar her turdan sonra desteye geri konur.') : t('Cards are not placed back: the deck depletes.', 'Kartlar geri konmaz: deste azalır.')}</div>
      {modal && <OModal onOk={modal.next}>{modal.text}</OModal>}
    </div>
  );
}
export { rankLabel };
