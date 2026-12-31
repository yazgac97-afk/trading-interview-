// ETF Challenge — rebuilt to match tradinginterview.com's own "ETF Trading Challenge" (archive runs 01–05):
// settings card (Players: bot players 0–8 and difficulty; Pricing: tick size & spread, price update interval
// 1–5 s; Timing: 5–60 min; News events on/off) with a 7-step tutorial; the board in three columns — Stocks by
// ETF (bid blue, symbol, ask red), ETF Prices aligned with them, Trading Panel (Sell ETF / Buy ETF) and the
// Leaderboard — with the news bar and the expandable Trade History; and the end: "You Won!" / final standings,
// Results Overview (P&L, trades, news P&L, normal P&L, accuracy), P&L Over Time and a board replay.
// One click trades one unit of the ETF against one of each component (the site's P&L is per unit).
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { gauss, pick, randInt, round, sum } from '../lib/util';
import { packageCash, type EtfQuote } from '../lib/etfpkg';

type Level = 'easy' | 'medium' | 'hard';
interface Prefs { bots: number; level: Level; tick: 0.01 | 0.05; update: number; minutes: number; news: boolean }
export interface Stock { tk: string; fair: number; half: number }
export interface Etf { tk: string; name: string; stocks: Stock[]; mis: number; half: number; fixed?: EtfQuote }

export const q = (x: number, tick: number) => round(Math.round(x / tick) * tick, 2);
/** Executable quotes: every price on the tick grid and every ask at least one tick above its bid. */
export function quotes(e: Etf, tick: number) {
  if (e.fixed) return { stocks: e.fixed.stocks.map((x) => ({ ...x })), bid: e.fixed.bid, ask: e.fixed.ask };
  const s = e.stocks.map((st) => { const bid = q(st.fair - st.half, tick); return { tk: st.tk, bid, ask: round(bid + Math.max(tick, q(2 * st.half, tick)), 2) }; });
  const fairE = sum(e.stocks.map((st) => st.fair)) + e.mis;
  const ebid = q(fairE - e.half, tick);
  return { stocks: s, bid: ebid, ask: round(ebid + Math.max(tick, q(2 * e.half, tick)), 2) };
}
/** Edge per unit: buy ETF & sell stocks = Σ stock bids − ETF ask; sell ETF & buy stocks = ETF bid − Σ stock asks. */
export function etfEdges(qq: ReturnType<typeof quotes>) {
  return { buyETF: round(sum(qq.stocks.map((s) => s.bid)) - qq.ask, 2), sellETF: round(qq.bid - sum(qq.stocks.map((s) => s.ask)), 2) };
}

const UNIVERSE: [string, string, [string, number][][]][] = [
  ['CARS', 'Auto Sector ETF', [[['GM', 35.1], ['RIVN', 14.9]], [['F', 11.95], ['RIVN', 14.95], ['GM', 34.95]]]],
  ['ENRG', 'Energy Select ETF', [[['SHEL', 65], ['BP', 35], ['XOM', 104.9]], [['CVX', 150.1], ['BP', 34.95], ['XOM', 105]]]],
  ['CHIP', 'Chip Leaders ETF', [[['INTC', 24.9], ['NVDA', 130.1], ['TSM', 169.9]], [['AMD', 120], ['TSM', 169.95]]]],
  ['TECH', 'Tech Giants ETF', [[['GOOG', 192.2], ['AAPL', 208.6], ['MSFT', 461]], [['META', 559.9], ['AAPL', 190]]]],
  ['BANK', 'Financial Sector ETF', [[['V', 294.6], ['JPM', 210.6], ['MA', 494.4]], [['V', 302.7], ['MA', 508.3], ['GS', 551.6]]]],
  ['HLTH', 'Healthcare ETF', [[['UNH', 530], ['PFE', 27.97]], [['PFE', 28], ['JNJ', 154.9]]]],
  ['RTIL', 'Retail Sector ETF', [[['AMZN', 184.8], ['COST', 890.2]], [['AMZN', 185], ['COST', 889.9], ['WMT', 165]]]],
  ['JETS', 'Airlines ETF', [[['UAL', 74.9], ['LUV', 29.9]], [['DAL', 50], ['LUV', 30], ['UAL', 74.9]]]],
];
const NEWS: Record<string, [string, string][]> = {
  CARS: [['AUTO SECTOR: EV deliveries beat expectations across major makers', 'OTOMOTİV: Büyük üreticilerde elektrikli araç teslimatları beklentiyi aştı'], ['AUTO SECTOR: Supply chain disruption hits vehicle production', 'OTOMOTİV: Tedarik zinciri aksaması araç üretimini vurdu']],
  ENRG: [['ENERGY SECTOR: Oil prices spike on supply cut announcement', 'ENERJİ: Arz kesintisi duyurusuyla petrol fiyatları fırladı'], ['ENERGY SECTOR: Crude inventories build far above forecasts', 'ENERJİ: Ham petrol stokları tahminlerin çok üzerinde arttı']],
  CHIP: [['CHIP SECTOR: AI chip demand surges beyond all industry forecasts', 'ÇİP: Yapay zekâ çipi talebi tüm sektör tahminlerini aştı'], ['CHIP SECTOR: New export restrictions weigh on chipmakers', 'ÇİP: Yeni ihracat kısıtları çip üreticilerine baskı yapıyor']],
  TECH: [['TECH SECTOR: Strategic acquisition strengthens software market position', 'TEKNOLOJİ: Stratejik satın alma yazılım pazarındaki konumu güçlendirdi'], ['TECH SECTOR: Antitrust probe widens against big tech', 'TEKNOLOJİ: Büyük teknoloji şirketlerine yönelik rekabet soruşturması genişledi']],
  BANK: [['FINANCE SECTOR: Trading revenue hits record high on market volatility', 'FİNANS: Piyasa oynaklığıyla işlem gelirleri rekor kırdı'], ['FINANCE SECTOR: Credit quality remains strong with declining loan defaults', 'FİNANS: Kredi kalitesi güçlü, temerrütler azalıyor']],
  HLTH: [['HEALTHCARE SECTOR: Breakthrough drug approval lifts outlook', 'SAĞLIK: Çığır açan ilaç onayı beklentileri yükseltti'], ['HEALTHCARE SECTOR: Drug pricing reform pressures margins', 'SAĞLIK: İlaç fiyatlama reformu marjlara baskı yapıyor']],
  RTIL: [['RETAIL SECTOR: Holiday sales smash records', 'PERAKENDE: Tatil satışları rekor kırdı'], ['RETAIL SECTOR: Consumer confidence drops sharply', 'PERAKENDE: Tüketici güveni sert düştü']],
  JETS: [['AIRLINE SECTOR: Travel demand hits all-time high', 'HAVAYOLU: Seyahat talebi tüm zamanların zirvesinde'], ['AIRLINE SECTOR: Jet fuel costs surge on refinery outages', 'HAVAYOLU: Rafineri arızalarıyla jet yakıtı maliyeti fırladı']],
};
interface Player { name: string; bot: boolean; pnl: number; trades: number; news: number; normal: number; wins: number; curve: { s: number; v: number }[] }
interface Trade { at: number; who: string; etf: string; dir: 'buyETF' | 'sellETF'; px: number; legs: { tk: string; px: number }[]; total: number; pnl: number; news: boolean }
type Board = { tk: string; name: string; bid: number; ask: number; stocks: { tk: string; bid: number; ask: number; mv: number }[]; mv: number }[];
/** Phone and folded screens: one card per ETF (its stocks, its own quote, Sell / Buy) instead of three columns. */
function useNarrow(q = '(max-width: 980px)') { const [n, setN] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(q).matches); useEffect(() => { if (!window.matchMedia) return; const m = window.matchMedia(q); const f = () => setN(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]); return n; }
const fmt2 = (x: number) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = (x: number) => `${x < 0 ? '-' : '+'}$${fmt2(Math.abs(x))}`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function ETFChallenge({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => loadPrefs<Prefs>(`${gameId}.o`, { bots: 3, level: 'medium', tick: 0.01, update: 2, minutes: 10, news: true }));
  const [run, setRun] = useState(0); const [tut, setTut] = useState(-1);
  const TUT: [string, string, string, string, string][] = [
    ['OVERVIEW', 'Timer and your P&L', 'The header shows elapsed time and your running profit & loss. Prices update every few seconds — the game is real-time. Find mispricings between ETFs and their stocks to profit.', 'Süre ve K/Z\'niz', 'Başlık geçen süreyi ve anlık kâr/zararınızı gösterir. Fiyatlar birkaç saniyede bir güncellenir — oyun gerçek zamanlıdır. Kâr için ETF\'lerle hisseleri arasındaki yanlış fiyatlamaları bulun.'],
    ['STOCKS', 'Stock prices by ETF', 'Stocks are grouped under the ETF they belong to. Each row shows the market\'s bid (blue, left) and ask (red, right). Bid = market buys from you; Ask = market sells to you; Spread = Ask − Bid.', 'ETF\'e göre hisse fiyatları', 'Hisseler ait oldukları ETF\'in altında gruplanır. Her satır piyasanın alışını (mavi, sol) ve satışını (kırmızı, sağ) gösterir. Alış = piyasa sizden alır; Satış = piyasa size satar; Fark = Satış − Alış.'],
    ['ETFS', 'ETF prices', 'Each ETF\'s own quote is aligned with its stocks so you can compare them side by side. An ETF is worth the total of the stocks inside it.', 'ETF fiyatları', 'Her ETF\'in kendi kotasyonu hisseleriyle aynı hizadadır, yan yana karşılaştırabilirsiniz. Bir ETF, içindeki hisselerin toplamı kadar eder.'],
    ['ARBITRAGE', 'Spotting the opportunity', 'Buy ETF: pay the ETF ask, sell the stocks at their bids — profit when Σ stock bids > ETF ask. Sell ETF: receive the ETF bid, buy the stocks at their asks — profit when ETF bid > Σ stock asks. Scan all 8 ETFs constantly: small but frequent profits add up fast.', 'Fırsatı yakalamak', 'ETF Al: ETF satışını ödeyin, hisseleri alışlarından satın — Σ hisse alışları > ETF satışı ise kâr. ETF Sat: ETF alışını alın, hisseleri satışlarından alın — ETF alışı > Σ hisse satışları ise kâr. 8 ETF\'i sürekli tarayın: küçük ama sık kârlar hızla birikir.'],
    ['TRADING', 'Execute trades instantly', 'Click "Buy ETF" to buy the ETF and simultaneously sell its stocks, or "Sell ETF" to do the reverse. One click executes the full trade at current prices. Speed matters — prices shift every few seconds.', 'Anında işlem', '"ETF Al" ETF\'i alıp hisselerini aynı anda satar, "ETF Sat" tersini yapar. Tek tıklama tüm paketi güncel fiyatlardan işler. Hız önemli — fiyatlar birkaç saniyede bir değişir.'],
    ['NEWS', 'News events create big opportunities', 'Breaking news moves both the ETF and its stocks, but one side overreacts randomly. This creates a large mispricing — the biggest profit opportunity in the game. Check the numbers to find the right direction, and react fast: the gap closes as prices gradually adjust.', 'Haberler büyük fırsat yaratır', 'Son dakika haberi hem ETF\'i hem hisselerini oynatır, ama taraflardan biri rastgele aşırı tepki verir. Bu, oyundaki en büyük kâr fırsatı olan büyük bir yanlış fiyatlama yaratır. Doğru yönü rakamlardan bulun ve hızlı davranın: fiyatlar ayarlandıkça fark kapanır.'],
    ['LEADERBOARD', 'Track your performance', 'The leaderboard tracks your total P&L — and ranks you against the bots if you added any. After the game ends, you can review all trades, replay price history, and analyze performance. Consistency beats one lucky trade: hunt every small arbitrage.', 'Performansınızı izleyin', 'Sıralama toplam K/Z\'nizi izler — bot eklediyseniz sizi onlarla sıralar. Oyun bitince tüm işlemleri inceleyebilir, fiyat geçmişini yeniden oynatabilir ve performansınızı analiz edebilirsiniz. İstikrar tek şanslı işlemi yener: her küçük arbitrajı avlayın.'],
  ];
  const Switch = ({ on, onChange, label, sub }: { on: boolean; onChange: (b: boolean) => void; label: string; sub: string }) => <label className="fr-sw"><span><b>{label}</b><small>{sub}</small></span><button role="switch" aria-checked={on} className={`fr-switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /></button></label>;
  if (!run) {
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>ETF Trading Challenge</h3><p>{t('Spot mispricings between ETFs and their underlying stocks, and trade the arbitrage before it closes.', 'ETF\'lerle dayanak hisseleri arasındaki yanlış fiyatlamaları bulun ve arbitraj kapanmadan işlem yapın.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(0)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the game rules before starting', 'Başlamadan önce oyun kurallarını ayarlayın')}</small></div>
            <div className="fr-sec">{t('PLAYERS', 'OYUNCULAR')}</div>
            <div className="fr-two">
              <div className="fr-row"><span><b>{t('Bot Players', 'Bot Oyuncular')}</b><small>{t('AI opponents (max 8)', 'Yapay rakipler (en çok 8)')}</small></span>
                <select className="o-select fr-sel" value={p.bots} onChange={(e) => setP({ ...p, bots: +e.target.value })} aria-label={t('Bot Players', 'Bot Oyuncular')}>{Array.from({ length: 9 }, (_, k) => <option key={k} value={k}>{k === 0 ? t('No bots', 'Bot yok') : `${k} ${k === 1 ? 'bot' : 'bots'}`}</option>)}</select></div>
              {p.bots > 0 && <div className="fr-row"><span><b>{t('Bot Difficulty', 'Bot Zorluğu')}</b><small>{t('How aggressively bots trade opportunities', 'Botların fırsatlarda ne kadar agresif işlem yaptığı')}</small></span>
                <select className="o-select fr-sel" value={p.level} onChange={(e) => setP({ ...p, level: e.target.value as Level })} aria-label={t('Bot Difficulty', 'Bot Zorluğu')}><option value="easy">{t('Easy', 'Kolay')}</option><option value="medium">{t('Medium', 'Orta')}</option><option value="hard">{t('Hard', 'Zor')}</option></select></div>}
            </div>
            <div className="fr-sec">{t('PRICING', 'FİYATLAMA')}</div>
            <div className="fr-two">
              <div className="fr-row"><span><b>{t('Tick Size & Spread', 'Fiyat Adımı ve Fark')}</b><small>{p.tick === 0.01 ? t('Stock spread: 2c, ETF spread: 4c', 'Hisse farkı: 2c, ETF farkı: 4c') : t('Stock spread: 5c, ETF spread: 20c', 'Hisse farkı: 5c, ETF farkı: 20c')}</small></span>
                <select className="o-select fr-sel" value={p.tick} onChange={(e) => setP({ ...p, tick: +e.target.value as 0.01 | 0.05 })} aria-label={t('Tick Size & Spread', 'Fiyat Adımı ve Fark')}><option value={0.01}>{t('1 cent', '1 sent')}</option><option value={0.05}>{t('5 cents', '5 sent')}</option></select></div>
              <div className="fr-slide"><span><b>{t('Price Update Interval', 'Fiyat Güncelleme Aralığı')}</b><small>{t('How often prices change', 'Fiyatların ne sıklıkla değiştiği')}</small></span><b className="fr-big">{p.update} <small>sec</small></b>
                <input type="range" min={1} max={5} value={p.update} onChange={(e) => setP({ ...p, update: +e.target.value })} aria-label={t('Price Update Interval', 'Fiyat Güncelleme Aralığı')} /><span className="fr-ends"><small>1s</small><small>5s</small></span></div>
            </div>
            <div className="fr-sec">{t('TIMING', 'ZAMANLAMA')}</div>
            <div className="fr-two"><div className="fr-slide"><span><b>{t('Game Duration', 'Oyun Süresi')}</b><small>{t('Total game time', 'Toplam oyun süresi')}</small></span><b className="fr-big">{p.minutes} <small>min</small></b>
              <input type="range" min={5} max={60} step={5} value={p.minutes} onChange={(e) => setP({ ...p, minutes: +e.target.value })} aria-label={t('Game Duration', 'Oyun Süresi')} /><span className="fr-ends"><small>5 min</small><small>60 min</small></span></div><div /></div>
            <div className="fr-sec">{t('NEWS EVENTS', 'HABER OLAYLARI')}</div>
            <div className="fr-two"><Switch on={p.news} onChange={(news) => setP({ ...p, news })} label={t('Include News Events', 'Haber Olaylarını Dahil Et')} sub={t('Random news that creates trading opportunities', 'İşlem fırsatı yaratan rastgele haberler')} /><div /></div>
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
  const tick = p.tick; const total = p.minutes * 60;
  const sHalf = tick === 0.01 ? 0.01 : 0.025, eHalf = tick === 0.01 ? 0.02 : 0.1; // spreads 2c / 4c or 5c / 20c
  const etfs = useMemo<Etf[]>(() => UNIVERSE.map(([tk, name, sets]) => { const set = pick(sets); return { tk, name, mis: 0, half: eHalf, stocks: set.map(([s, px]) => ({ tk: s, fair: px * (1 + gauss() * 0.01), half: sHalf })) }; }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const newsLeft = useRef<Record<string, number>>({}); // etf → update steps of news gap left
  const [board, setBoard] = useState<Board>(() => snap(etfs, null));
  const [elapsed, setElapsed] = useState(0);
  const [news, setNews] = useState<{ at: number; text: [string, string] }[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [flash, setFlash] = useState<Record<string, 'Bought!' | 'Sold!'>>({});
  const [open, setOpen] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [modal, setModal] = useState(false);
  const players = useRef<Player[]>([{ name: 'You', bot: false, pnl: 0, trades: 0, news: 0, normal: 0, wins: 0, curve: [{ s: 0, v: 0 }] }, ...Array.from({ length: p.bots }, (_, k) => ({ name: `Bot ${k + 1}`, bot: true, pnl: 0, trades: 0, news: 0, normal: 0, wins: 0, curve: [{ s: 0, v: 0 }] }))]);
  const history = useRef<{ s: number; b: Board }[]>([{ s: 0, b: board }]);
  const start = useRef(Date.now()); const reported = useRef(false);
  // practice: Pause freezes the clock, the prices and the bots; the game clock moves on by the paused time
  const [paused, setPaused] = useState(false); const pausedRef = useRef(false); const pausedAt = useRef(0);
  const togglePause = () => { if (pausedRef.current) { start.current += Date.now() - pausedAt.current; pausedRef.current = false; setPaused(false); } else { pausedAt.current = Date.now(); pausedRef.current = true; setPaused(true); } };
  const [replay, setReplay] = useState<number | null>(null); const [playing, setPlaying] = useState(false);
  const narrow = useNarrow();

  function snap(es: Etf[], prev: Board | null): Board {
    return es.map((e, i) => { const qq = quotes(e, tick); const pe = prev?.[i]; return { tk: e.tk, name: e.name, bid: qq.bid, ask: qq.ask, mv: pe ? Math.sign(qq.bid - pe.bid) : 0, stocks: qq.stocks.map((s, j) => ({ ...s, mv: pe ? Math.sign(s.bid - pe.stocks[j].bid) : 0 })) }; });
  }
  const book = (who: Player, i: number, dir: 'buyETF' | 'sellETF', s: number) => {
    const e = etfs[i]; const qq = quotes(e, tick);
    const pkg = packageCash({ tk: e.tk, bid: qq.bid, ask: qq.ask, stocks: qq.stocks }, dir, 1);
    const isNews = (newsLeft.current[e.tk] ?? 0) > 0; const pnl = pkg.gross;
    who.pnl = round(who.pnl + pnl, 2); who.trades++; if (pnl > 0) who.wins++; if (isNews) who.news = round(who.news + pnl, 2); else who.normal = round(who.normal + pnl, 2);
    who.curve.push({ s, v: who.pnl });
    const tr: Trade = { at: s, who: who.name, etf: e.tk, dir, px: dir === 'buyETF' ? qq.ask : qq.bid, legs: qq.stocks.map((x) => ({ tk: x.tk, px: dir === 'buyETF' ? x.bid : x.ask })), total: round(dir === 'buyETF' ? pkg.basketBid : pkg.basketAsk, 2), pnl, news: isNews };
    // the package trade takes the gap: shared prices move back towards fair
    e.mis *= 0.3; if (Math.abs(e.mis) < tick) e.mis = 0;
    return tr;
  };

  // the market: every update interval prices move, gaps open, news hits, bots hunt
  useEffect(() => {
    if (over) return;
    const react = { easy: 0.08, medium: 0.25, hard: 0.55 }[p.level];
    const id = setInterval(() => {
      if (pausedRef.current) return;
      const s = Math.min(total, (Date.now() - start.current) / 1000);
      for (const e of etfs) {
        for (const st of e.stocks) st.fair = Math.max(1, st.fair * (1 + gauss() * 0.0009));
        if ((newsLeft.current[e.tk] ?? 0) > 0) { newsLeft.current[e.tk]--; e.mis *= 0.8; }
        else e.mis = e.mis * 0.4 + gauss() * (tick === 0.01 ? 0.028 : 0.12) * Math.sqrt(e.stocks.length);
      }
      if (p.news && Math.random() < p.update / 25) {
        const i = randInt(0, etfs.length - 1); const e = etfs[i]; const up = Math.random() < 0.5; const [en, tr] = NEWS[e.tk][up ? 0 : 1];
        const mv = (up ? 1 : -1) * (0.01 + Math.random() * 0.02); const basket = sum(e.stocks.map((x) => x.fair));
        for (const st of e.stocks) st.fair *= 1 + mv;
        e.mis = basket * mv * (Math.random() < 0.5 ? 1 : -1) * (0.0012 / 0.02) * (0.6 + Math.random()); // one side overreacts
        newsLeft.current[e.tk] = 6; setNews((n) => [{ at: s, text: [en, tr] as [string, string] }, ...n].slice(0, 3));
      }
      const fresh: Trade[] = [];
      for (const b of players.current.slice(1)) etfs.forEach((e, i) => {
        const ed = etfEdges(quotes(e, tick)); const dir = ed.buyETF > 0 ? 'buyETF' : ed.sellETF > 0 ? 'sellETF' : null;
        if (dir && Math.random() < react / Math.max(1, p.bots / 3)) fresh.push(book(b, i, dir, s));
      });
      setBoard((prev) => { const nb = snap(etfs, prev); history.current.push({ s, b: nb }); return nb; });
      for (const pl of players.current) if (pl.bot && pl.curve[pl.curve.length - 1].s < s - 5) pl.curve.push({ s, v: pl.pnl });
      if (fresh.length) setTrades((x) => [...fresh, ...x]);
    }, p.update * 1000);
    const clk = setInterval(() => { if (pausedRef.current) return; const s = (Date.now() - start.current) / 1000; setElapsed(Math.min(total, s)); if (s >= total) { setOver(true); setModal(true); } }, 250);
    return () => { clearInterval(id); clearInterval(clk); };
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const me = players.current[0];
  const trade = (i: number, dir: 'buyETF' | 'sellETF') => {
    if (over || pausedRef.current) return;
    const tr = book(me, i, dir, elapsed); setTrades((x) => [tr, ...x]); setBoard((prev) => snap(etfs, prev));
    if (tr.pnl > 0) sfx.fill(); else sfx.bad();
    const k = `${etfs[i].tk}:${dir}`; setFlash((f) => ({ ...f, [k]: dir === 'buyETF' ? 'Bought!' : 'Sold!' })); setTimeout(() => setFlash((f) => { const n = { ...f }; delete n[k]; return n; }), 900);
  };
  const ranked = [...players.current].sort((a, b) => b.pnl - a.pnl);
  const rank = ranked.indexOf(me) + 1;
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; me.curve.push({ s: total, v: me.pnl }); onDone({ score: me.pnl, label: `${p.minutes} min · ${p.bots} ${p.bots ? p.level : ''} bots · ${tick === 0.01 ? '1¢' : '5¢'}`, detail: `${me.trades} trades · #${rank} of ${players.current.length}` }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!playing) return; const id = setInterval(() => setReplay((r) => { const v = Math.min(total, (r ?? 0) + total / 60); if (v >= total) setPlaying(false); return v; }), 250); return () => clearInterval(id); }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown: Board = over && replay !== null ? (history.current.filter((h) => h.s <= replay).pop() ?? history.current[0]).b : board;
  const acc = (pl: Player) => (pl.trades ? `${Math.round((100 * pl.wins) / pl.trades)}%` : '-');
  const myTrades = trades.filter((x) => x.who === 'You');
  const histRows = myTrades;

  const Leader = <div className="fr-card et-lb"><b>{t('Leaderboard', 'Sıralama')}</b>{ranked.map((pl, i) => <div key={pl.name} className={`et-lr ${pl.bot ? '' : 'me'}`}><span>#{i + 1}</span><b>{pl.bot ? pl.name : t('You', 'Siz')}</b><small>{pl.bot ? '(Bot)' : t('(You)', '(Siz)')}</small><span className="grow" /><small>{pl.trades} {t('trades', 'işlem')}</small><b className={pl.pnl >= 0 ? 'o-up' : 'o-down'}>{usd(pl.pnl)}</b></div>)}</div>;
  const gh = (e: Board[number]) => ({ height: 36 + e.stocks.length * 22 });
  const lineCls = (mv: number) => (mv > 0 ? 'up' : mv < 0 ? 'dn' : '');

  return (
    <div className="fr-game et-game">
      <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onReset}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
      <div className="fr-head"><div><h3>ETF Trading Challenge</h3><small>{over ? t('Game Finished!', 'Oyun Bitti!') : t('Find and trade arbitrage opportunities', 'Arbitraj fırsatlarını bulun ve işlem yapın')}</small></div>
        <div className="et-hd">{!over && <div><small>{t('Time', 'Süre')}</small><b className={total - elapsed < 30 ? 'o-down' : ''}>{mmss(elapsed)} <span>/ {mmss(total)}</span></b></div>}<div><small>{t('Your P&L', 'K/Z\'niz')}</small><b className={me.pnl >= 0 ? 'o-up' : 'o-down'}>{usd(me.pnl)}</b></div>{practice && !over && <button className={`o-btn sm mo-pause ${paused ? 'on' : ''}`} onClick={togglePause}>{paused ? t('Resume', 'Devam') : t('Pause', 'Duraklat')}</button>}{over && <button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button>}</div></div>
      {paused && <div className="o-event" role="status"><span className="o-etext">{t('Paused — the clock, prices and bots are frozen.', 'Duraklatıldı — saat, fiyatlar ve botlar durdu.')}</span></div>}
      {p.news && <div className="et-news"><span>NEWS</span><div>{news.length ? news.map((n, i) => <div key={i}><small>[{mmss(n.at)}]</small> {t(n.text[0], n.text[1])}</div>) : <div className="faint">{t('No news yet', 'Henüz haber yok')}</div>}</div></div>}
      {over && <>
        <div className="fr-card"><b>{t('Results Overview', 'Sonuç Özeti')}</b><table className="o-rtable"><thead><tr><th>#</th><th>{t('Player', 'Oyuncu')}</th><th>P&L</th><th>{t('Trades', 'İşlem')}</th><th>{t('News P&L', 'Haber K/Z')}</th><th>{t('Normal P&L', 'Normal K/Z')}</th><th>{t('Accuracy', 'İsabet')}</th></tr></thead>
          <tbody>{ranked.map((pl, i) => <tr key={pl.name} className={pl.bot ? '' : 'pb-pos'}><td>{i === 0 ? '🏆' : i + 1}</td><td>{pl.bot ? `${pl.name} (Bot)` : t('You', 'Siz')}</td><td className={pl.pnl >= 0 ? 'o-up' : 'o-down'}>{usd(pl.pnl)}</td><td>{pl.trades}</td><td>{usd(pl.news)}</td><td>{usd(pl.normal)}</td><td>{acc(pl)}</td></tr>)}</tbody></table></div>
        <div className="fr-card"><b>{t('P&L Over Time', 'Zaman İçinde K/Z')}</b><PnlChart players={players.current} total={total} cursor={replay ?? total} />
          <div className="fr-rnav et-rnav"><button className="o-btn fr-ghost sm" onClick={() => { setPlaying(false); setReplay(0); }} aria-label={t('Rewind', 'Başa sar')}>«</button><button className="o-btn o-primary sm" onClick={() => { if ((replay ?? total) >= total) setReplay(0); setPlaying(!playing); }} aria-label={playing ? t('Pause', 'Duraklat') : t('Play', 'Oynat')}>{playing ? '❚❚' : '▷'}</button><button className="o-btn fr-ghost sm" onClick={() => { setPlaying(false); setReplay(total); }} aria-label={t('End', 'Sona git')}>»</button><small>{mmss(replay ?? total)}</small><input type="range" min={0} max={total} step={1} value={replay ?? total} onChange={(e) => { setPlaying(false); setReplay(+e.target.value); }} aria-label={t('Replay time', 'Tekrar zamanı')} /><small>{mmss(total)}</small></div>
          <small className="et-state">● {(replay ?? total) >= total ? t('Showing final state', 'Son durum gösteriliyor') : t(`Replaying ${mmss(replay ?? 0)}`, `${mmss(replay ?? 0)} oynatılıyor`)}</small></div>
      </>}
      {narrow && !over ? <div className="et-phone">{shown.map((e, i) => <div key={e.tk} className="fr-card et-pc"><div className="et-gh"><b>{e.tk}</b><small>{e.name}</small></div>
        {e.stocks.map((s) => <div key={s.tk} className="et-q"><span className="bid">{fmt2(s.bid)}</span><b className={lineCls(s.mv)}>{s.tk}</b><span className="ask">{fmt2(s.ask)}</span></div>)}
        <div className="et-q et-eq"><span className="bid">{fmt2(e.bid)}</span><b className={lineCls(e.mv)}>{e.tk}</b><span className="ask">{fmt2(e.ask)}</span></div>
        <div className="et-tb"><button className="fr-sell" onClick={() => trade(i, 'sellETF')}>{flash[`${e.tk}:sellETF`] ? t('Sold!', 'Satıldı!') : t('Sell ETF', 'ETF Sat')}</button><button className="fr-buy" onClick={() => trade(i, 'buyETF')}>{flash[`${e.tk}:buyETF`] ? t('Bought!', 'Alındı!') : t('Buy ETF', 'ETF Al')}</button></div></div>)}{Leader}</div> :
      <div className={`et-grid ${over ? 'done' : ''}`}>
        <div className="fr-card et-col"><b className="et-h">{t('Stocks by ETF', 'ETF\'e Göre Hisseler')}</b>{shown.map((e) => <div key={e.tk} className="et-grp" style={gh(e)}><div className="et-gh"><b>{e.tk}</b><small>{e.name}</small></div>{e.stocks.map((s) => <div key={s.tk} className="et-q"><span className="bid">{fmt2(s.bid)}</span><b className={lineCls(s.mv)}>{s.tk}</b><span className="ask">{fmt2(s.ask)}</span></div>)}</div>)}</div>
        <div className="fr-card et-col"><b className="et-h">{t('ETF Prices', 'ETF Fiyatları')}</b>{shown.map((e) => <div key={e.tk} className="et-grp" style={gh(e)}><div className="et-gh"><b>{e.tk}</b><small>{e.name}</small></div><div className="et-q"><span className="bid">{fmt2(e.bid)}</span><b className={lineCls(e.mv)}>{e.tk}</b><span className="ask">{fmt2(e.ask)}</span></div></div>)}</div>
        {!over && <div className="et-col3">
          <div className="fr-card et-col"><b className="et-h">{t('Trading Panel', 'İşlem Paneli')}</b>{shown.map((e, i) => <div key={e.tk} className="et-grp" style={gh(e)}><div className="et-gh"><b>{e.tk}</b><small>{e.name}</small></div><div className="et-tb"><button className="fr-sell" onClick={() => trade(i, 'sellETF')}>{flash[`${e.tk}:sellETF`] ? t('Sold!', 'Satıldı!') : t('Sell ETF', 'ETF Sat')}</button><button className="fr-buy" onClick={() => trade(i, 'buyETF')}>{flash[`${e.tk}:buyETF`] ? t('Bought!', 'Alındı!') : t('Buy ETF', 'ETF Al')}</button></div></div>)}</div>
          {Leader}
        </div>}
      </div>}
      <div className="fr-card"><b>{t('Trade History', 'İşlem Geçmişi')}</b> <small className="faint">({histRows.length} {t('trades', 'işlem')})</small>
        {histRows.length === 0 ? <p className="faint" style={{ fontSize: 12 }}>{t('No trades yet — find a gap and click Buy ETF or Sell ETF.', 'Henüz işlem yok — bir fark bulun ve ETF Al ya da ETF Sat\'a tıklayın.')}</p> :
          <div className="et-hist">{histRows.slice(0, 300).map((x, k) => <div key={k} className={`et-tr ${x.dir === 'buyETF' ? 'b' : 's'}`}>
            <button className="et-trh" onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k}><small>{mmss(x.at)}</small><b>{t('You', 'Siz')}</b><span className={`et-side ${x.dir === 'buyETF' ? 'b' : 's'}`}>{x.dir === 'buyETF' ? t('BUY', 'AL') : t('SELL', 'SAT')}</span>{x.news && <span className="et-nb">NEWS</span>}<span>{x.etf} @ <code>${fmt2(x.px)}</code></span><span className="grow" /><b className={x.pnl >= 0 ? 'o-up' : 'o-down'}>{usd(x.pnl)}</b><span>{open === k ? '▼' : '▶'}</span></button>
            {open === k && <div className="et-legs"><small>{x.dir === 'buyETF' ? t('Sold stocks at bid:', 'Hisseler alıştan satıldı:') : t('Bought stocks at ask:', 'Hisseler satıştan alındı:')}</small>{x.legs.map((l) => <div key={l.tk}><span>{l.tk}</span><code>${fmt2(l.px)}</code></div>)}<div className="et-tot"><span>{t('Stock total:', 'Hisse toplamı:')}</span><code>${fmt2(x.total)}</code></div></div>}
          </div>)}</div>}
      </div>
      {modal && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal et-end">
        <div className="o-mbody"><h3>{rank === 1 ? `🏆 ${t('You Won!', 'Kazandınız!')}` : t('Game Over', 'Oyun Bitti')}</h3><small className="faint">{trades.length} {t(`total trades in ${p.minutes} minutes`, `toplam işlem, ${p.minutes} dakikada`)}</small>
          <div className="et-res"><small>{t('Your Result', 'Sonucunuz')}</small><b>#{rank}</b><b className={me.pnl >= 0 ? 'o-up' : 'o-down'}>{usd(me.pnl)}</b><small>{me.trades} {t('trades', 'işlem')}</small></div>
          <b>{t('Final Standings', 'Son Sıralama')}</b>{ranked.map((pl, i) => <div key={pl.name} className={`et-lr ${pl.bot ? '' : 'me'}`}><span>#{pl.trades || !pl.bot ? i + 1 : '-'}</span><b>{pl.bot ? pl.name : t('You', 'Siz')}</b><span className="grow" /><b className={pl.pnl >= 0 ? 'o-up' : 'o-down'}>{usd(pl.pnl)}</b></div>)}</div>
        <div className="o-mfoot"><button className="o-btn o-primary" style={{ width: '100%' }} autoFocus onClick={() => setModal(false)}>{t('Review Game', 'Oyunu İncele')}</button></div></div></div>}
    </div>
  );
}

function PnlChart({ players, total, cursor }: { players: Player[]; total: number; cursor: number }) {
  const all = players.flatMap((pl) => pl.curve.map((c) => c.v)); const lo = Math.min(0, ...all), hi = Math.max(0.01, ...all);
  const X = (s: number) => 46 + (s / total) * 630, Y = (v: number) => 186 - ((v - lo) / (hi - lo)) * 170;
  const cols = ['var(--o-navy)', '#e11d48', '#f59e0b', '#10b981', '#8b5cf6', '#0ea5e9', '#f97316', '#64748b', '#84cc16'];
  return <svg viewBox="0 0 700 210" className="mo-chart" role="img" aria-label="P&L over time">
    <line x1={46} x2={676} y1={Y(0)} y2={Y(0)} stroke="var(--line)" />
    {[lo, (lo + hi) / 2, hi].map((v, i) => <text key={i} x={40} y={Y(v) + 3} fontSize="10" textAnchor="end" fill="var(--muted)">{`$${v.toFixed(2)}`}</text>)}
    {players.map((pl, k) => <polyline key={pl.name} fill="none" stroke={cols[k % cols.length]} strokeWidth={k ? 1.3 : 2.2} points={pl.curve.filter((c) => c.s <= cursor).flatMap((c, i, a) => (i ? [`${X(c.s)},${Y(a[i - 1].v)}`, `${X(c.s)},${Y(c.v)}`] : [`${X(c.s)},${Y(c.v)}`])).join(' ')} />)}
    <line x1={X(cursor)} x2={X(cursor)} y1={12} y2={190} stroke="var(--muted)" strokeDasharray="3 3" />
    {players.slice(0, 6).map((pl, k) => <g key={k}><circle cx={56 + k * 100} cy={204} r={4} fill={cols[k % cols.length]} /><text x={64 + k * 100} y={207} fontSize="10" fill="var(--muted)">{pl.bot ? pl.name : 'You'} {usd(pl.pnl)}</text></g>)}
  </svg>;
}
