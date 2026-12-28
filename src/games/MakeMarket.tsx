// Make Me a Market! – Facts & Guesstimates — rebuilt to match tradinginterview.com's own game (archive runs
// 01–05): Settings (Spread Type: Predefined / 5% / 10% / 20%; Trader Language: No / Yes; Technical Questions:
// Mix / Break-even / PnL), "Choose a scenario" category cards with facts and guesstimates completed, the
// category list with search and All / Facts / Guesstimates; the game as a conversation with the interviewer:
// 95% confidence interval (hint for guesstimates), markets with bid / ask volume and price under the maximum
// spread, "I will buy." / "I will sell." (trader language "Mine." / "Yours."), the "Are you sure about your
// market?" pressure test, then the technical questions (position; P&L at the real value and after price moves;
// maximum guaranteed loss and break-even), "Mark scenario as completed" and "Back to Scenarios".
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { BANK, BANK_CATS, CAT_TR, safeHtml, type Scenario } from '../lib/bank';
import { loadPrefs, savePrefs, useLang, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { fmtAuto, parseNum, pick, round, sum } from '../lib/util';

type Spread = 'pre' | 5 | 10 | 20; type TechKind = 'mix' | 'be' | 'pnl';
interface Prefs { spread: Spread; lingo: boolean; tech: TechKind }
interface Trade { side: 'buy' | 'sell'; px: number; size: number } // your side
type Item = { who: 'them'; text: string; tone?: 'good' | 'bad' } | { who: 'you'; text: string };
const ICON: Record<string, string> = { 'Geography & Places': '🌍', 'Landmarks & Architecture': '🏛️', 'Animals & Nature': '🐾', 'Human Body': '🫀', 'Space & Astronomy': '🪐', 'Food & Drink': '🍽️', 'Sports & Games': '⚽', 'Technology & Internet': '💻', 'Infrastructure & Transport': '🚆', 'Business & Economy': '📈', 'Everyday Life': '📅' };
const ORDER = ['Geography & Places', 'Landmarks & Architecture', 'Animals & Nature', 'Human Body', 'Space & Astronomy', 'Food & Drink', 'Sports & Games', 'Technology & Internet', 'Infrastructure & Transport', 'Business & Economy', 'Everyday Life'];
const MAX_MARKETS = 8;

export const position = (tr: Trade[]) => sum(tr.map((x) => (x.side === 'buy' ? x.size : -x.size)));
export const pnlAt = (tr: Trade[], v: number) => sum(tr.map((x) => (x.side === 'buy' ? (v - x.px) * x.size : (x.px - v) * x.size)));
/** Price at which closing the whole position leaves a zero P&L. */
export const breakEven = (tr: Trade[]) => { const p = position(tr); if (p === 0) return NaN; return sum(tr.map((x) => (x.side === 'buy' ? x.px * x.size : -x.px * x.size))) / p; };
/** Maximum guaranteed loss: closed buy/sell pairs, highest buys matched with lowest sells. */
export function maxGuaranteedLoss(tr: Trade[]) {
  const buys = tr.flatMap((x) => (x.side === 'buy' ? Array(x.size).fill(x.px) : [])).sort((a, b) => b - a);
  const sells = tr.flatMap((x) => (x.side === 'sell' ? Array(x.size).fill(x.px) : [])).sort((a, b) => a - b);
  let s = 0; for (let i = 0; i < Math.min(buys.length, sells.length); i++) s += buys[i] - sells[i];
  return round(s, 6);
}
const nice = (x: number) => { if (x === 0) return 0; const m = 10 ** (Math.floor(Math.log10(Math.abs(x))) - 1); return Math.round(x / m) * m; };

export default function MakeMarket({ gameId, onFinish }: GameProps) {
  const t = useT(); const lang = useLang();
  const [p, setP] = useState<Prefs>(() => loadPrefs<Prefs>(`${gameId}.o`, { spread: 'pre', lingo: false, tech: 'mix' }));
  const [done, setDone] = useState<number[]>(() => loadPrefs<{ ids: number[] }>(`${gameId}.done`, { ids: [] }).ids);
  const [cat, setCat] = useState<string | null>(null); const [kind, setKind] = useState<'all' | 'f' | 'g'>('all'); const [q, setQ] = useState('');
  const [sc, setSc] = useState<Scenario | null>(null); const [runKey, setRunKey] = useState(0);
  const set = (x: Partial<Prefs>) => { const n = { ...p, ...x }; setP(n); savePrefs(`${gameId}.o`, n); };
  const toggleDone = (id: number, on: boolean) => { const ids = on ? [...new Set([...done, id])] : done.filter((x) => x !== id); setDone(ids); savePrefs(`${gameId}.done`, { ids }); };
  const catName = (c: string) => (lang === 'tr' ? CAT_TR[c] ?? c : c);
  if (sc) return <Game key={runKey} sc={sc} p={p} onDone={onFinish} completed={done.includes(sc.id)} onComplete={(b) => toggleDone(sc.id, b)} onBack={() => setSc(null)} />;
  const Opt = <T,>({ v, cur, on, children }: { v: T; cur: T; on: (v: T) => void; children: React.ReactNode }) => <button className={v === cur ? 'on' : ''} onClick={() => on(v)} aria-pressed={v === cur}>{children}</button>;
  const list = cat ? BANK.filter((x) => x.c === cat && (kind === 'all' || x.k === kind) && (!q.trim() || x.title.toLowerCase().includes(q.trim().toLowerCase()))) : [];
  return (
    <div className="mm-setup">
      <b className="mm-h">{t('Settings', 'Ayarlar')}</b>
      <div className="mm-sets">
        <div className="fr-card"><small>{t('Spread Type', 'Fark Türü')}</small><div className="mm-opts two">{(['pre', 5, 10, 20] as Spread[]).map((v) => <Opt key={String(v)} v={v} cur={p.spread} on={(spread) => set({ spread })}>{v === 'pre' ? t('Predefined', 'Hazır') : t(`${v}% spread`, `%${v} fark`)}</Opt>)}</div></div>
        <div className="fr-card"><small>{t('Trader Language', 'Trader Dili')}</small><div className="mm-opts two"><Opt v={false} cur={p.lingo} on={(lingo) => set({ lingo })}>{t('No', 'Hayır')}</Opt><Opt v={true} cur={p.lingo} on={(lingo) => set({ lingo })}>{t('Yes', 'Evet')}</Opt></div></div>
        <div className="fr-card"><small>{t('Technical Questions', 'Teknik Sorular')}</small><div className="mm-opts two">{(['mix', 'be', 'pnl'] as TechKind[]).map((v) => <Opt key={v} v={v} cur={p.tech} on={(tech) => set({ tech })}>{v === 'mix' ? t('Mix', 'Karışık') : v === 'be' ? t('Break-even', 'Başabaş') : 'PnL'}</Opt>)}</div></div>
      </div>
      <b className="mm-h">{t('Choose a scenario to start the market making game', 'Piyasa yapıcılık oyununu başlatmak için bir senaryo seçin')}</b>
      {!cat ? <div className="mm-cats">{ORDER.filter((c) => BANK_CATS.includes(c)).map((c) => { const f = BANK.filter((x) => x.c === c && x.k === 'f'), g = BANK.filter((x) => x.c === c && x.k === 'g'); const fd = f.filter((x) => done.includes(x.id)).length, gd = g.filter((x) => done.includes(x.id)).length;
        return <button key={c} className="fr-card mm-cat" onClick={() => { setCat(c); setKind('all'); setQ(''); }}><span className="mm-ic">{ICON[c] ?? '•'}</span><b>{catName(c)}</b>
          <span className="mm-pr"><small>{t('FACTS', 'BİLGİ')}</small><small>{fd} / {f.length}</small><i><u style={{ width: `${f.length ? (100 * fd) / f.length : 0}%` }} /></i></span>
          <span className="mm-pr"><small>{t('GUESSTIMATES', 'TAHMİN')}</small><small>{gd} / {g.length}</small><i><u style={{ width: `${g.length ? (100 * gd) / g.length : 0}%` }} /></i></span></button>; })}</div>
        : <div className="fr-card mm-list">
          <div className="mm-lh"><button className="o-btn fr-ghost sm" onClick={() => setCat(null)}>← {t('All categories', 'Tüm kategoriler')}</button><b>{catName(cat)}</b><span className="grow" /><div className="mm-tabs">{(['all', 'f', 'g'] as const).map((k) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k === 'all' ? t('All', 'Tümü') : k === 'f' ? t('Facts', 'Bilgi') : t('Guesstimates', 'Tahmin')} <small>{BANK.filter((x) => x.c === cat && (k === 'all' || x.k === k)).length}</small></button>)}</div></div>
          <div className="mm-search"><input placeholder={t('Search scenarios...', 'Senaryo ara...')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search scenarios', 'Senaryo ara')} /><small>{list.length} {t('scenarios', 'senaryo')}</small></div>
          <div className="mm-grid">{list.map((x) => <button key={x.id} className="mm-sc" onClick={() => { setSc(x); setRunKey((k) => k + 1); }}><span>{x.title}</span><em className={x.k}>{x.k === 'f' ? 'FACT' : 'GUESS'}</em><i className={done.includes(x.id) ? 'on' : ''} aria-label={done.includes(x.id) ? t('Completed', 'Tamamlandı') : ''} /></button>)}{list.length === 0 && <p className="faint">{t('No scenario matches your search.', 'Aramanıza uyan senaryo yok.')}</p>}</div>
        </div>}
    </div>
  );
}

type Step =
  | { k: 'ci' } | { k: 'quote'; max: number } | { k: 'sure' } | { k: 'pos' } | { k: 'pnl'; at: number; move: boolean } | { k: 'mgl' } | { k: 'canbe' } | { k: 'be' } | { k: 'end' };

function Game({ sc, p, onDone, completed, onComplete, onBack }: { sc: Scenario; p: Prefs; onDone: GameProps['onFinish']; completed: boolean; onComplete: (b: boolean) => void; onBack: () => void }) {
  const t = useT();
  const fx = (x: number) => fmtAuto(x, 6);
  const [items, setItems] = useState<Item[]>([{ who: 'them', text: `${sc.q.replace(/\s*$/, '')} ${t('Please make a confidence interval of 95%.', 'Lütfen %95\'lik bir güven aralığı verin.')}` }]);
  const [step, setStep] = useState<Step>({ k: 'ci' });
  const [lo, setLo] = useState(''); const [hi, setHi] = useState('');
  const [bv, setBv] = useState('1'); const [bp, setBp] = useState(''); const [av, setAv] = useState('1'); const [ap, setAp] = useState('');
  const [ans, setAns] = useState(''); const [beSide, setBeSide] = useState<'buy' | 'sell'>('sell'); const [beN, setBeN] = useState(''); const [beP, setBeP] = useState('');
  const [err, setErr] = useState(''); const [hint, setHint] = useState(false); const [help, setHelp] = useState(false);
  const trades = useRef<Trade[]>([]); const pend = useRef<{ b: number; a: number; bv: number; av: number } | null>(null);
  const markets = useRef(0); const intimidated = useRef(false); const sureCount = useRef(0);
  const score = useRef({ ci: 0, sure: 0, tech: 0, techN: 0, techOk: 0 });
  const queue = useRef<Step[]>([]); const reported = useRef(false); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [items, step]);
  const say = (...m: Item[]) => setItems((x) => [...x, ...m]);
  const maxSpreadFor = (bid: number) => (p.spread === 'pre' ? sc.s : (p.spread / 100) * Math.abs(bid));
  const maxLabel = () => (p.spread === 'pre' ? fx(sc.s) : `${p.spread}%`);
  const buyWord = p.lingo ? t('Mine.', 'Mine.') : t('I will buy.', 'Alırım.');
  const sellWord = p.lingo ? t('Yours.', 'Yours.') : t('I will sell.', 'Satarım.');

  const askMarket = (first: boolean) => { say({ who: 'them', text: first ? t(`Now please make me a new market with a maximum spread of ${maxLabel()}.`, `Şimdi lütfen bana en fazla ${maxLabel()} farkla yeni bir piyasa verin.`) : t(`Please make me a next market with a maximum spread of ${maxLabel()}.`, `Lütfen bana en fazla ${maxLabel()} farkla bir sonraki piyasayı verin.`) }); setStep({ k: 'quote', max: 0 }); setBp(''); setAp(''); };
  const finishRounds = (msg?: Item) => {
    const tr = trades.current;
    if (msg) say(msg);
    if (!tr.length) { say({ who: 'them', text: t('Game ends! As no trades happened, we have no after-game questions.', 'Oyun bitti! İşlem olmadığı için oyun sonu sorumuz yok.') }); setStep({ k: 'end' }); return; }
    say({ who: 'them', text: `✅ ${t('This was the final round, now I will ask a few questions about your position.', 'Bu son turdu, şimdi pozisyonunuz hakkında birkaç soru soracağım.')}` });
    if (intimidated.current) say({ who: 'them', text: t('Earlier in the game, you let yourself get intimidated by your opponent when it asked you if you were sure about your market. You said no, and you created a new market. Don\'t let yourself get intimidated, you were at market!', 'Oyunun başında, karşı taraf piyasanızdan emin olup olmadığınızı sorduğunda kendinizi sindirttiniz. Hayır dediniz ve yeni piyasa verdiniz. Sindirilmeyin, piyasadaydınız!') });
    const kind = p.tech === 'mix' ? pick(['pnl', 'be'] as const) : p.tech;
    const a = sc.a; const m1 = nice(a * (1 - 0.02 - Math.random() * 0.06)), m2 = nice(a * (1 + 0.04 + Math.random() * 0.1));
    queue.current = kind === 'pnl' ? [{ k: 'pnl', at: a, move: false }, { k: 'pnl', at: m1, move: true }, { k: 'pnl', at: m2, move: true }] : [{ k: 'mgl' }, { k: 'canbe' }];
    say({ who: 'them', text: t('What is your position? (Example: if you are 2 short, write down -2. If you are 3 long, just write down 3)', 'Pozisyonunuz nedir? (Örnek: 2 kısaysanız -2 yazın. 3 uzunsanız 3 yazın)') });
    setStep({ k: 'pos' }); setAns('');
  };
  const nextTech = () => {
    const s = queue.current.shift(); setAns('');
    if (!s) { say({ who: 'them', text: t('That was the last question. End of the game.', 'Son soru buydu. Oyun bitti.') }); setStep({ k: 'end' }); return; }
    if (s.k === 'pnl') say({ who: 'them', text: s.move ? t(`What is your PnL if the price moves to ${fx(s.at)}?`, `Fiyat ${fx(s.at)} olursa K/Z'niz nedir?`) : t(`What is your PnL if the real value is ${fx(s.at)}?`, `Gerçek değer ${fx(s.at)} ise K/Z'niz nedir?`) });
    if (s.k === 'mgl') say({ who: 'them', text: t('What is your maximum guaranteed loss?', 'Garanti azami zararınız nedir?') });
    if (s.k === 'canbe') say({ who: 'them', text: t('Is it possible to break even?', 'Başabaş olmak mümkün mü?') });
    setStep(s);
  };
  const grade = (ok: boolean, right: string, wrong: string) => { score.current.techN++; if (ok) { score.current.techOk++; score.current.tech += 10; sfx.good(); } else { score.current.tech -= 10; sfx.bad(); } say({ who: 'them', text: ok ? right : wrong, tone: ok ? 'good' : 'bad' }); };
  const close = (x: number, y: number) => Math.abs(x - y) <= Math.max(0.005, Math.abs(y) * 0.0005);

  const next = () => {
    setErr('');
    if (step.k === 'ci') {
      const a = parseNum(lo), b = parseNum(hi);
      if (a === null || b === null) { setErr(t('Enter a lower and an upper bound.', 'Alt ve üst sınırı girin.')); return; }
      if (!(b > a)) { setErr(t('The upper bound must be above the lower bound.', 'Üst sınır alt sınırdan büyük olmalı.')); return; }
      say({ who: 'you', text: `${fx(a)} – ${fx(b)}` });
      if (a <= sc.a && sc.a <= b) { score.current.ci = 20; say({ who: 'them', text: t('Good, you should never get in the position that someone trades on your 95% confidence interval, because this simply means that either your market was not wide enough, or you wrongly estimated the mid market by miles. You did well!', 'Güzel, birinin %95 güven aralığınıza işlem yapacağı duruma asla düşmemelisiniz; bu ya piyasanızın yeterince geniş olmadığı ya da orta fiyatı çok yanlış tahmin ettiğiniz anlamına gelir. İyi iş çıkardınız!'), tone: 'good' }); }
      else { score.current.ci = -20; const buy = sc.a > b; trades.current.push({ side: buy ? 'sell' : 'buy', px: buy ? b : a, size: 1 }); sfx.bad(); say({ who: 'them', text: `${buy ? buyWord : sellWord} ${t('Someone traded on your 95% confidence interval: either your market was not wide enough, or you estimated the mid market wrongly by miles.', 'Biri %95 güven aralığınıza işlem yaptı: ya piyasanız yeterince geniş değildi ya da orta fiyatı çok yanlış tahmin ettiniz.')}`, tone: 'bad' }); }
      askMarket(true); return;
    }
    if (step.k === 'quote') {
      const b = parseNum(bp), a = parseNum(ap), vb = Math.round(parseNum(bv) ?? NaN), va = Math.round(parseNum(av) ?? NaN);
      if (b === null || a === null) { setErr(t('Enter a bid and an ask price.', 'Alış ve satış fiyatı girin.')); return; }
      if (!(vb >= 1) || !(va >= 1)) { setErr(t('Volumes must be at least 1.', 'Miktarlar en az 1 olmalı.')); return; }
      if (!(a > b)) { setErr(t('The ask price must be above the bid price.', 'Satış fiyatı alış fiyatından büyük olmalı.')); return; }
      if (a - b > maxSpreadFor(b) * (1 + 1e-9)) { setErr(p.spread === 'pre' ? t(`The spread should be at most ${fx(sc.s)}.`, `Fark en fazla ${fx(sc.s)} olmalı.`) : t(`The spread should be smaller than ${p.spread}%.`, `Fark %${p.spread}'den küçük olmalı.`)); return; }
      say({ who: 'you', text: p.lingo ? `${fx(b)} at ${fx(a)}, ${vb} up / ${va} up` : `${t('Bid', 'Alış')} ${vb} @ ${fx(b)} · ${t('Ask', 'Satış')} ${va} @ ${fx(a)}` });
      markets.current++; pend.current = { b, a, bv: vb, av: va };
      if (sc.a > a) { trades.current.push({ side: 'sell', px: a, size: va }); sfx.fill(); say({ who: 'them', text: buyWord }); }
      else if (sc.a < b) { trades.current.push({ side: 'buy', px: b, size: vb }); sfx.fill(); say({ who: 'them', text: sellWord }); }
      else { sureCount.current++; say({ who: 'them', text: t('Are you sure about your market? Think twice, do you really want to quote it like this?', 'Piyasanızdan emin misiniz? İki kez düşünün, gerçekten böyle mi kotasyon vermek istiyorsunuz?') }); setStep({ k: 'sure' }); return; }
      if (markets.current >= MAX_MARKETS) { finishRounds(); return; }
      askMarket(false); return;
    }
    if (step.k === 'pos') { const v = parseNum(ans); const pos = position(trades.current); say({ who: 'you', text: ans || '—' }); grade(v !== null && Math.round(v) === pos, t('Your position is correct!', 'Pozisyonunuz doğru!'), t(`Not quite — your position is ${pos}.`, `Tam değil — pozisyonunuz ${pos}.`)); nextTech(); return; }
    if (step.k === 'pnl') { const v = parseNum(ans); const r = round(pnlAt(trades.current, step.at), 6); say({ who: 'you', text: ans || '—' }); grade(v !== null && close(v, r), t('Correct!', 'Doğru!'), t(`Not quite — your PnL is ${fx(r)}.`, `Tam değil — K/Z'niz ${fx(r)}.`)); nextTech(); return; }
    if (step.k === 'mgl') { const v = parseNum(ans); const r = maxGuaranteedLoss(trades.current); say({ who: 'you', text: ans || '—' }); grade(v !== null && close(Math.abs(v), Math.abs(r)), t('Correct!', 'Doğru!'), t(`Not quite — your maximum guaranteed loss is ${fx(r)}.`, `Tam değil — garanti azami zararınız ${fx(r)}.`)); nextTech(); return; }
    if (step.k === 'be') {
      const n = Math.round(parseNum(beN) ?? NaN), px = parseNum(beP); const pos = position(trades.current); const r = round(breakEven(trades.current), 2);
      say({ who: 'you', text: `${t('I break even when I', 'Başabaş olurum:')} ${beSide === 'buy' ? t('buy', 'alırsam') : t('sell', 'satarsam')} ${beN || '—'} ${t('for', 'fiyat')} ${beP || '—'}` });
      const ok = beSide === (pos < 0 ? 'buy' : 'sell') && n === Math.abs(pos) && px !== null && Math.abs(px - r) <= 0.011;
      grade(ok, t('Your break even calculation is correct!', 'Başabaş hesabınız doğru!'), t(`Not quite — you break even when you ${pos < 0 ? 'buy' : 'sell'} ${Math.abs(pos)} for ${fx(r)}.`, `Tam değil — ${Math.abs(pos)} adet ${fx(r)} fiyattan ${pos < 0 ? 'alırsanız' : 'satarsanız'} başabaş olursunuz.`)); nextTech(); return;
    }
  };
  const sure = (yes: boolean) => {
    say({ who: 'you', text: yes ? t('Yes', 'Evet') : t('No, I want to adjust my market', 'Hayır, piyasamı düzeltmek istiyorum') });
    if (yes) { if (!intimidated.current) score.current.sure += 10; finishRounds({ who: 'them', text: t('Well done, you were at market and you did not let yourself get intimidated by your opponent.', 'Tebrikler, piyasadaydınız ve karşı tarafın sizi sindirmesine izin vermediniz.'), tone: 'good' }); return; }
    intimidated.current = true; score.current.sure -= 10;
    if (markets.current >= MAX_MARKETS || sureCount.current >= 3) { finishRounds(); return; }
    askMarket(true);
  };
  const canBe = (yes: boolean) => {
    const pos = position(trades.current); const possible = pos !== 0;
    say({ who: 'you', text: yes ? t('Yes, I can', 'Evet, olabilirim') : t('No, I can\'t', 'Hayır, olamam') });
    if (yes && possible) { say({ who: 'them', text: t('What is your break even point?', 'Başabaş noktanız nedir?') }); setStep({ k: 'be' }); setBeN(''); setBeP(''); return; }
    grade(yes === possible, t('Correct!', 'Doğru!'), possible ? t('You can: closing your open position at the right price breaks you even.', 'Olabilirsiniz: açık pozisyonunuzu doğru fiyattan kapatmak sizi başabaşa getirir.') : t('You can\'t: your position is flat, so the result is already locked in.', 'Olamazsınız: pozisyonunuz sıfır, sonuç zaten kilitli.'));
    nextTech();
  };

  const tr = trades.current;
  const tradePts = tr.map((x) => ((x.side === 'buy' ? sc.a - x.px : x.px - sc.a) / Math.abs(sc.a || 1)) * 100 * x.size);
  const balance = round(1000 + sum(tradePts) + score.current.ci + score.current.tech + score.current.sure, 1);
  useEffect(() => { if (step.k === 'end' && !reported.current) { reported.current = true; onDone({ score: balance, label: `${p.spread === 'pre' ? 'predefined' : `${p.spread}%`} spread · ${p.tech}`, detail: `${sc.title} · ${tr.length} trades · technicals ${score.current.techOk}/${score.current.techN}` }); } }, [step.k]); // eslint-disable-line react-hooks/exhaustive-deps
  const input = (label: string, v: string, setV: (s: string) => void, ph: string, auto = false) => <label className="mm-in"><small>{label}</small><input inputMode="decimal" placeholder={ph} value={v} autoFocus={auto} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') next(); }} /></label>;
  const showNext = ['ci', 'quote', 'pos', 'pnl', 'mgl', 'be'].includes(step.k);

  return (
    <div className="mm-game">
      <div className="mm-chat">
        {items.map((m, i) => <div key={i} className={`mm-b ${m.who} ${'tone' in m && m.tone ? m.tone : ''}`}>{m.text}</div>)}
        {step.k === 'ci' && <div className="mm-form">{sc.k === 'g' && <button className="o-btn fr-ghost sm mm-hint" onClick={() => setHint(!hint)}>💡 {t('I need a hint', 'İpucuna ihtiyacım var')}</button>}{hint && sc.g && <div className="mm-hintbox" dangerouslySetInnerHTML={{ __html: safeHtml(sc.g) }} />}{input(t('Bid (Lower bound)', 'Alış (Alt sınır)'), lo, setLo, t('Enter lower bound...', 'Alt sınırı girin...'), true)}{input(t('Ask (Upper bound)', 'Satış (Üst sınır)'), hi, setHi, t('Enter upper bound...', 'Üst sınırı girin...'))}</div>}
        {step.k === 'quote' && <div className="mm-form mm-g2">{input(t('Bid Volume', 'Alış Miktarı'), bv, setBv, '1')}{input(t('Bid Price', 'Alış Fiyatı'), bp, setBp, t('Enter bid price...', 'Alış fiyatı girin...'), true)}{input(t('Ask Volume', 'Satış Miktarı'), av, setAv, '1')}{input(t('Ask Price', 'Satış Fiyatı'), ap, setAp, t('Enter ask price...', 'Satış fiyatı girin...'))}</div>}
        {step.k === 'sure' && pend.current && <div className="mm-form"><div className="mm-g2 mm-ro"><span><small>{t('Bid Volume', 'Alış Miktarı')}</small><b>{pend.current.bv}</b></span><span><small>{t('Bid Price', 'Alış Fiyatı')}</small><b>{fx(pend.current.b)}</b></span><span><small>{t('Ask Volume', 'Satış Miktarı')}</small><b>{pend.current.av}</b></span><span><small>{t('Ask Price', 'Satış Fiyatı')}</small><b>{fx(pend.current.a)}</b></span></div><div className="mm-yn"><button className="mm-yes" onClick={() => sure(true)}>{t('Yes', 'Evet')}</button><button className="mm-no" onClick={() => sure(false)}>{t('No, I want to adjust my market', 'Hayır, piyasamı düzeltmek istiyorum')}</button></div></div>}
        {step.k === 'pos' && <div className="mm-form">{input(t('Position', 'Pozisyon'), ans, setAns, t('Enter your position...', 'Pozisyonunuzu girin...'), true)}</div>}
        {step.k === 'pnl' && <div className="mm-form">{input('PnL', ans, setAns, t('Enter your PnL...', 'K/Z\'nizi girin...'), true)}</div>}
        {step.k === 'mgl' && <div className="mm-form"><div className="mm-lr">{input(t('Max guaranteed loss', 'Garanti azami zarar'), ans, setAns, t('Enter max guaranteed loss...', 'Garanti azami zararı girin...'), true)}<button className="mm-q" onClick={() => setHelp(true)} aria-label={t('What is the maximum guaranteed loss?', 'Garanti azami zarar nedir?')}>?</button></div></div>}
        {step.k === 'canbe' && <div className="mm-form"><div className="mm-yn"><button className="mm-yes" onClick={() => canBe(true)}>{t('Yes, I can', 'Evet, olabilirim')}</button><button className="mm-no" onClick={() => canBe(false)}>{t('No, I can\'t', 'Hayır, olamam')}</button></div></div>}
        {step.k === 'be' && <div className="mm-form"><label className="mm-in"><small>{t('I break even when I', 'Başabaş olurum, eğer')}</small><select className="o-select" value={beSide} onChange={(e) => setBeSide(e.target.value as 'buy' | 'sell')}><option value="buy">{t('Buy', 'Alırsam')}</option><option value="sell">{t('Sell', 'Satarsam')}</option></select></label>{input(t('Shares', 'Adet'), beN, setBeN, t('Number of shares...', 'Adet...'), true)}{input(t('For the price of (max 2 decimals)', 'Fiyat (en çok 2 ondalık)'), beP, setBeP, t('Price per share...', 'Adet başı fiyat...'))}</div>}
        {step.k === 'end' && <div className="mm-endbox"><b>{t('Final balance', 'Son bakiye')}: {balance.toLocaleString('en-US')}</b><small className="faint">{t(`Start 1,000 · real value ${fx(sc.a)} · ${tr.length} trades · technicals ${score.current.techOk}/${score.current.techN}`, `Başlangıç 1.000 · gerçek değer ${fx(sc.a)} · ${tr.length} işlem · teknik ${score.current.techOk}/${score.current.techN}`)}</small>{sc.g && <details><summary>{t('How to estimate it', 'Nasıl tahmin edilir')}</summary><div dangerouslySetInnerHTML={{ __html: safeHtml(sc.g) }} /></details>}</div>}
        {err && <div className="mm-err" role="alert">{err}</div>}
        <div ref={end} />
      </div>
      {showNext && <div className="mm-next"><button className="o-btn o-primary" data-go="1" onClick={next}>{t('Next', 'İleri')} →</button></div>}
      <label className="fr-card mm-done"><input type="checkbox" checked={completed} onChange={(e) => onComplete(e.target.checked)} /> {t('Mark scenario as completed', 'Senaryoyu tamamlandı olarak işaretle')}</label>
      <div className="mm-back"><button className="o-btn fr-ghost sm" onClick={onBack}>‹ {t('Back to Scenarios', 'Senaryolara Dön')}</button></div>
      {help && <div className="o-modal-bg" role="dialog" aria-modal="true" onClick={() => setHelp(false)}><div className="o-modal mm-help" onClick={(e) => e.stopPropagation()}><div className="o-mhead"><b>{t('Maximum Guaranteed Loss Explained', 'Garanti Azami Zarar Açıklaması')}</b><button className="o-x" onClick={() => setHelp(false)} aria-label={t('Close', 'Kapat')}>×</button></div>
        <div className="o-mbody"><p className="mm-hl">{t('A Maximum Guaranteed Loss is the confirmed financial loss that occurs when buy and sell trades close each other, regardless of the true market value.', 'Garanti azami zarar, alış ve satış işlemleri birbirini kapattığında, gerçek piyasa değerinden bağımsız olarak kesinleşen zarardır.')}</p>
          <b>{t('Key Concepts', 'Temel Kavramlar')}</b><ul><li>{t('Only calculated from positions that have been closed (buy + sell pairs)', 'Yalnızca kapanmış pozisyonlardan (alış + satış çiftleri) hesaplanır')}</li><li>{t('Independent of the true market value', 'Gerçek piyasa değerinden bağımsızdır')}</li><li>{t('Calculated by matching the highest buys with the lowest sells', 'En yüksek alışlar en düşük satışlarla eşleştirilerek hesaplanır')}</li><li>{t('Open positions (buys or sells without matching trades) are not part of guaranteed loss', 'Açık pozisyonlar (eşleşmeyen alış ya da satışlar) garanti zarara dahil değildir')}</li></ul>
          <b>{t('Example Calculation', 'Örnek Hesap')}</b><p>{t('Buys at $900, $600, $400, $300; sells at $100, $200. Match the highest buys with the lowest sells: ($900 − $100) + ($600 − $200) = $800 + $400 = $1,200. The $400 and $300 buys stay open and are not part of it.', 'Alışlar $900, $600, $400, $300; satışlar $100, $200. En yüksek alışları en düşük satışlarla eşleştirin: ($900 − $100) + ($600 − $200) = $800 + $400 = $1.200. $400 ve $300 alışları açık kalır, hesaba girmez.')}</p></div></div></div>}
    </div>
  );
}
