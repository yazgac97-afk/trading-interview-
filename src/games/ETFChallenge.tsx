/** @jsxImportSource ../mathjsx */
// ETF Challenge: eight ETFs and their component stocks. Execute the package (ETF vs basket) whenever the
// executable sides cross; bots hunt the same gaps; news knocks one side out of line.
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { chance, fmt, gauss, pick, randInt, round, signed, sum } from '../lib/util';
import { Check, Field, ResultScreen, Seg, Tiles, useNow } from '../ui/kit';
import { TradeAnalysis, type TradeRow } from '../ui/trades';
import { packageCash, type EtfQuote, type Pkg } from '../lib/etfpkg';

interface Prefs { bots: number; botLevel: 'easy' | 'medium' | 'hard'; tick: 0.01 | 0.05; update: number; minutes: number; news: boolean; showSums: boolean }
const SHARES = 100; // each package trades 100 ETF units against 100 of each stock

const ETF_DEFS: [string, string, string[]][] = [
  ['TECH', 'Tech Leaders', ['NOVA', 'BYTE', 'CHIP', 'CLDX']], ['BANK', 'Big Banks', ['MRGN', 'CITX', 'WLFG']],
  ['ENRG', 'Energy', ['PETR', 'GASX']], ['HLTH', 'Healthcare', ['PFZR', 'MEDX', 'GENO']],
  ['CONS', 'Consumer', ['SHOP', 'BRND', 'FOOD', 'DRNK']], ['INDU', 'Industrials', ['RAIL', 'AERO']],
  ['UTIL', 'Utilities', ['GRID', 'WATR', 'POWR']], ['RETL', 'Retail', ['MART', 'OUTL']],
];
export interface Stock { tk: string; fair: number; half: number }
export interface Etf { tk: string; name: string; stocks: Stock[]; mis: number; half: number; news?: { text: string; until: number }; fixed?: EtfQuote }
/** One package: the quotes it used (snapshot), the price version they belonged to and the cash of every leg. */
interface Fill { at: number; etf: string; dir: 'buyETF' | 'sellETF'; edge: number; pnl: number; who: string; ver: number; snap: EtfQuote; pkg: Pkg }

export const q = (x: number, tick: number) => round(Math.round(x / tick) * tick, 2);
export function quotes(e: Etf, tick: number) {
  if (e.fixed) return { stocks: e.fixed.stocks.map((x) => ({ ...x })), bid: e.fixed.bid, ask: e.fixed.ask };
  const s = e.stocks.map((st) => { const bid = q(st.fair - st.half, tick); return { tk: st.tk, bid, ask: round(bid + Math.max(tick, q(2 * st.half, tick)), 2) }; });
  const fairE = sum(e.stocks.map((st) => st.fair)) + e.mis;
  const ebid = q(fairE - e.half, tick);
  return { stocks: s, bid: ebid, ask: round(ebid + Math.max(tick, q(2 * e.half, tick)), 2) };
}
/** Executable edge per unit: buy ETF & sell stocks = Σ stock bids − ETF ask; sell ETF & buy stocks = ETF bid − Σ stock asks. */
export function etfEdges(qq: ReturnType<typeof quotes>) {
  return { buyETF: round(sum(qq.stocks.map((s) => s.bid)) - qq.ask, 2), sellETF: round(qq.bid - sum(qq.stocks.map((s) => s.ask)), 2) };
}

export default function ETFChallenge({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => loadPrefs(gameId, { bots: 3, botLevel: 'medium', tick: 0.01, update: 2, minutes: 5, news: true, showSums: false } as Prefs));
  const [run, setRun] = useState(0);
  if (!run) {
    return (
      <div className="panel col" style={{ maxWidth: 760 }}>
        <div className="panel-h">{t('Setup', 'Ayarlar')}</div>
        <div className="grid2">
          <Field label={`${t('Bots', 'Bot')}: ${p.bots}`}><input type="range" min={0} max={8} value={p.bots} onChange={(e) => setP({ ...p, bots: +e.target.value })} style={{ width: '100%' }} /></Field>
          <Field label={t('Bot speed', 'Bot hızı')}><Seg value={p.botLevel} options={[{ v: 'easy', label: t('Easy', 'Kolay') }, { v: 'medium', label: t('Medium', 'Orta') }, { v: 'hard', label: t('Hard', 'Zor') }]} onChange={(v) => setP({ ...p, botLevel: v })} /></Field>
          <Field label={t('Tick size', 'Fiyat adımı')}><Seg value={p.tick} options={[{ v: 0.01, label: '1¢' }, { v: 0.05, label: '5¢' }]} onChange={(v) => setP({ ...p, tick: v })} /></Field>
          <Field label={`${t('Price update every', 'Fiyat güncelleme')}: ${p.update} s`}><input type="range" min={1} max={5} value={p.update} onChange={(e) => setP({ ...p, update: +e.target.value })} style={{ width: '100%' }} /></Field>
        </div>
        <Field label={t('Duration', 'Süre')}><Seg value={p.minutes} options={[2, 5, 10, 20, 30, 60].map((m) => ({ v: m, label: `${m} ${t('min', 'dk')}` }))} onChange={(v) => setP({ ...p, minutes: v })} /></Field>
        <div className="row"><Check checked={p.news} onChange={(b) => setP({ ...p, news: b })}>{t('News events', 'Haber olayları')}</Check><Check checked={p.showSums} onChange={(b) => setP({ ...p, showSums: b })}>{t('Show basket sums (practice — the round counts as assisted, never as your best)', 'Sepet toplamlarını göster (pratik — tur yardımlı sayılır, en iyi skorunuz olmaz)')}</Check></div>
        <p className="muted" style={{ fontSize: 12.5 }}>{t(`Each click trades a full package: ${SHARES} ETF units against ${SHARES} of each component.`, `Her tıklama tam paket işler: ${SHARES} ETF birimine karşı her bileşenden ${SHARES} adet.`)}</p>
        <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, p); setRun(1); }}>{t('Start', 'Başla')}</button></div>
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} onSetup={() => setRun(0)} />;
}

function initEtfs(tick: number): Etf[] {
  // test profile only: fixed quotes from spreaddesk.v1.fixture.etf freeze the market so a package can be checked to the cent
  try {
    const fx = JSON.parse(localStorage.getItem('spreaddesk.v1.fixture.etf') || 'null') as EtfQuote[] | null;
    if (Array.isArray(fx) && fx.length) return fx.map((f) => ({ tk: f.tk, name: ETF_DEFS.find((d) => d[0] === f.tk)?.[1] ?? f.tk, mis: 0, half: tick, stocks: f.stocks.map((x) => ({ tk: x.tk, fair: (x.bid + x.ask) / 2, half: tick })), fixed: f }));
  } catch { /* no fixture */ }
  return ETF_DEFS.map(([tk, name, sts]) => ({
    tk, name, mis: 0, half: tick * randInt(1, 2),
    stocks: sts.map((s) => ({ tk: s, fair: round(15 + Math.random() * 140, 2), half: tick * (chance(0.6) ? 0.5 : 1) })),
  }));
}
const dirText = (dir: 'buyETF' | 'sellETF', t: (en: string, tr: string) => string) => (dir === 'buyETF' ? t('Buy ETF · sell basket', 'ETF al · sepeti sat') : t('Sell ETF · buy basket', 'ETF sat · sepeti al'));

/** The legs of one package: which price cell was used, the cash of each leg and the total. */
function PackageTable({ pkg, t }: { pkg: Pkg; t: (en: string, tr: string) => string }) {
  return (
    <table className="t dense etf-review" data-plain="1">
      <thead><tr><th>{t('Leg', 'Bacak')}</th><th>{t('Side', 'Yön')}</th><th className="r">{t('Price used', 'Kullanılan fiyat')}</th><th className="r">{t('Qty', 'Adet')}</th><th className="r">{t('Cash $', 'Nakit $')}</th></tr></thead>
      <tbody>
        {pkg.legs.map((l, i) => <tr key={i}><td className="mono">{l.tk}</td><td>{l.side === 'buy' ? t(`buy at the ask`, `satış fiyatından al`) : t(`sell at the bid`, `alış fiyatından sat`)}</td><td className="r mono">{l.px.toFixed(2)}</td><td className="r mono">{l.qty}</td><td className={`r mono ${l.cash >= 0 ? 'up' : 'down'}`}>{signed(l.cash, 2)}</td></tr>)}
        <tr><td colSpan={4}><b>{t('Gross', 'Brüt')}</b> <span className="faint">{t(`basket bid ${pkg.basketBid.toFixed(2)} · basket ask ${pkg.basketAsk.toFixed(2)}`, `sepet alış ${pkg.basketBid.toFixed(2)} · sepet satış ${pkg.basketAsk.toFixed(2)}`)}</span></td><td className={`r mono ${pkg.gross > 0 ? 'up' : pkg.gross < 0 ? 'down' : ''}`}><b>{signed(pkg.gross, 2)}</b></td></tr>
        <tr><td colSpan={4}>{t('Costs (commission, slippage, extra cash)', 'Masraf (komisyon, kayma, ek nakit)')}</td><td className="r mono">{signed(-pkg.cost, 2)}</td></tr>
        <tr><td colSpan={4}><b>{t('Net', 'Net')}</b></td><td className={`r mono ${pkg.net > 0 ? 'up' : pkg.net < 0 ? 'down' : ''}`}><b>{signed(pkg.net, 2)}</b></td></tr>
      </tbody>
    </table>
  );
}

function Game({ p, onDone, onAgain, onSetup }: { p: Prefs; onDone: GameProps['onFinish']; onAgain: () => void; onSetup: () => void }) {
  const t = useT();
  const [start] = useState(() => Date.now());
  const endAt = start + p.minutes * 60_000;
  const [etfs, setEtfs] = useState<Etf[]>(() => initEtfs(p.tick));
  const frozen = etfs.some((e) => e.fixed);
  const [fills, setFills] = useState<Fill[]>([]);
  const [feed, setFeed] = useState<string[]>([]);
  const [sel, setSel] = useState<number | null>(null);         // the market B / S act on; none = no trade
  const [needSel, setNeedSel] = useState(false);
  const [ver, setVer] = useState(1);                            // price version: +1 every time quotes move
  const used = useRef(new Set<string>());                       // "etf|version": a quote set can be traded once
  const boxRef = useRef<HTMLDivElement>(null);
  const nextNews = useRef(Date.now() + 25_000 + Math.random() * 30_000);
  const now = useNow(200, true);
  const over = now >= endAt;
  const reported = useRef(false);
  const botP = { easy: 0.12, medium: 0.3, hard: 0.6 }[p.botLevel];
  const push = (s: string) => setFeed((f) => [s, ...f].slice(0, 30));

  // price engine (frozen in the fixed-quote test profile)
  useEffect(() => {
    if (over || frozen) return;
    const id = setInterval(() => {
      setEtfs((prev) => {
        const nx = prev.map((e) => ({ ...e, stocks: e.stocks.map((s) => ({ ...s, fair: Math.max(1, s.fair * (1 + gauss() * 0.0015)) })) }));
        for (const e of nx) {
          if (e.news && Date.now() < e.news.until) e.mis *= 0.8;                 // news gap closes gradually
          else if (chance(0.22)) e.mis = gauss() * p.tick * 2.2 * e.stocks.length; // small dislocation
          else e.mis *= 0.55;
          if (e.news && Date.now() >= e.news.until) e.news = undefined;
        }
        // bots arbitrage any crossing gap
        for (let b = 0; b < p.bots; b++) {
          if (!chance(botP)) continue;
          const crossing = nx.filter((e) => { const ed = etfEdges(quotes(e, p.tick)); return ed.buyETF > 0 || ed.sellETF > 0; });
          if (!crossing.length) continue;
          const e = pick(crossing); const ed = etfEdges(quotes(e, p.tick));
          setTimeout(() => push(`🤖 Bot ${b + 1} ${t('arbs', 'arbitraj:')} ${e.tk} (${fmt(Math.max(ed.buyETF, ed.sellETF) * 100)}¢)`), 0);
          e.mis = 0;
        }
        // news
        if (p.news && Date.now() >= nextNews.current) {
          nextNews.current = Date.now() + 40_000 + Math.random() * 50_000;
          const e = pick(nx); const s = pick(e.stocks);
          const up = chance(0.5); const move = s.fair * (0.02 + Math.random() * 0.03) * (up ? 1 : -1);
          s.fair += move;
          const over = (0.35 + Math.random() * 0.35) * Math.abs(move) * (up ? 1 : -1);
          e.mis = chance(0.5) ? over : -over; // one side over-reacts
          e.news = { text: `${s.tk} ${up ? t('jumps on earnings beat', 'bilanço sürpriziyle yükseldi') : t('falls on profit warning', 'kâr uyarısıyla düştü')}`, until: Date.now() + 15_000 };
          setTimeout(() => { push(`📰 ${e.tk}: ${e.news!.text}`); sfx.news(); }, 0);
        }
        return nx;
      });
      setVer((v) => v + 1);
    }, p.update * 1000);
    return () => clearInterval(id);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // selection keys: 1–8 pick a market, arrows move, Esc clears. B / S (shared hotkeys) then act on the selected market only.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable))) return;
      if (document.querySelector('.overlay')) return;
      if (/^[1-8]$/.test(e.key) && +e.key <= etfs.length) { setSel(+e.key - 1); setNeedSel(false); e.preventDefault(); return; }
      const cols = Math.max(1, Math.round((boxRef.current?.clientWidth ?? 900) / 320));
      const mv: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
      if (e.key in mv) { setSel((v) => (v === null ? 0 : Math.max(0, Math.min(etfs.length - 1, v + mv[e.key])))); setNeedSel(false); e.preventDefault(); return; }
      if (e.key === 'Escape' && sel !== null) { setSel(null); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    const need = () => setNeedSel(true);
    const main = document.querySelector('.main'); main?.addEventListener('trade-needs-selection', need);
    return () => { window.removeEventListener('keydown', onKey); main?.removeEventListener('trade-needs-selection', need); };
  }, [etfs.length, sel]);

  const trade = (i: number, dir: 'buyETF' | 'sellETF') => {
    if (over) return;
    const e = etfs[i]; const key = `${e.tk}|${ver}`;
    if (used.current.has(key)) { push(t(`${e.tk}: these quotes were already traded — wait for the next price update`, `${e.tk}: bu fiyatlar zaten işlendi; sonraki fiyat güncellemesini bekleyin`)); return; }
    used.current.add(key);
    const qq = quotes(e, p.tick); const snap: EtfQuote = { tk: e.tk, bid: qq.bid, ask: qq.ask, stocks: qq.stocks.map((x) => ({ ...x })) };
    const pkg = packageCash(snap, dir, SHARES); const edge = round(pkg.gross / SHARES, 4); const pnl = pkg.net;
    setFills((f) => [...f, { at: Date.now(), etf: e.tk, dir, edge, pnl, who: 'you', ver, snap, pkg }]);
    if (!frozen) setEtfs((prev) => prev.map((x, k) => (k === i ? { ...x, mis: 0 } : x)));
    pnl > 0 ? sfx.good() : sfx.bad();
    push(`${t('You', 'Siz')}: ${dirText(dir, t)} · ${e.tk} · ${t('gross', 'brüt')} ${signed(pkg.gross, 2)} $`);
  };

  const total = round(fills.reduce((s, f) => s + f.pnl, 0), 2);
  useEffect(() => {
    if (over && !reported.current) { reported.current = true; onDone({ score: total, label: `${p.minutes} min · ${p.bots} ${p.botLevel} bots · ${p.tick === 0.01 ? '1c' : '5c'} · ${p.update}s · news ${p.news ? 'on' : 'off'}${p.showSums ? ' · sums shown' : ''}`, detail: `${fills.length} packages · ${fills.filter((f) => f.pnl > 0).length} profitable${p.showSums ? ' · with help (sums shown)' : ''}`, extra: { assisted: p.showSums ? 1 : 0 } }); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  if (over) {
    return (
      <ResultScreen score={`${signed(total, 2)} $`} scoreLabel={t('Total net P&L (game score)', 'Toplam net K/Z (oyun puanı)')} onAgain={onAgain} onSetup={onSetup}
        tiles={[{ k: t('Packages', 'Paket'), v: fills.length }, { k: t('Profitable', 'Kârlı'), v: fills.filter((f) => f.pnl > 0).length, cls: 'up' }, { k: t('Zero or losing', 'Sıfır veya zararlı'), v: fills.filter((f) => f.pnl <= 0).length, cls: 'down' }, { k: t('Avg gross per unit', 'Birim başı ort. brüt'), v: fills.length ? `${fmt((fills.reduce((s, f) => s + f.edge, 0) / fills.length) * 100, 1)}¢` : '—' }]}>
        <PackageReview fills={fills} start={start} t={t} />
        <TradeAnalysis d={2} rows={fills.map((f): TradeRow => ({ when: `${Math.round((f.at - start) / 1000)}s`, market: f.etf, side: f.dir === 'buyETF' ? 'buy' : 'sell', qty: 1, px: NaN, fair: NaN, settle: NaN, edge: f.edge, realized: f.pnl }))} />
      </ResultScreen>
    );
  }

  const left = Math.max(0, endAt - now);
  return (
    <div className="col">
      <Tiles items={[{ k: t('Time left', 'Kalan süre'), v: `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` }, { k: t('Net P&L $', 'Net K/Z $'), v: signed(total, 2), cls: total >= 0 ? 'up' : 'down' }, { k: t('Packages', 'Paket'), v: fills.length }, { k: t('Selected', 'Seçili'), v: sel === null ? '—' : etfs[sel].tk }]} />
      <div className="muted" style={{ fontSize: 12.5 }} data-plain="1">{t('Select a market with 1–8, the arrows or a click; then B buys the ETF and sells the basket, S sells the ETF and buys the basket. Esc clears the selection. Keys are off while you type.', 'Pazarı 1–8, oklar veya tıklamayla seçin; sonra B ETF alıp sepeti satar, S ETF satıp sepeti alır. Esc seçimi kaldırır. Yazı yazarken tuşlar kapalıdır.')}{frozen ? ` · ${t('Fixed test quotes', 'Sabit test fiyatları')}` : ''}</div>
      {needSel && sel === null && <div className="banner warn" role="status">{t('No market selected: nothing was traded. Pick one with 1–8 or a click.', 'Seçili pazar yok: işlem yapılmadı. 1–8 veya tıklamayla birini seçin.')}</div>}
      <div ref={boxRef} className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }} role="radiogroup" aria-label={t('Markets', 'Pazarlar')}>
        {etfs.map((e, i) => {
          const qq = quotes(e, p.tick); const on = sel === i;
          return (
            <div key={e.tk} className="panel tight trade-scope" data-trade-scope="1" data-selected={on ? '1' : '0'} role="radio" aria-checked={on} tabIndex={0}
              onClick={() => { setSel(i); setNeedSel(false); }} onFocus={() => setSel(i)}
              style={e.news && !on ? { borderColor: 'var(--gold)' } : undefined}>
              <table className="t" style={{ fontSize: 12.5 }}>
                <thead><tr><th><span className="faint">{i + 1}</span> {e.tk} {on && <span className="sel-badge">▶ {t('selected', 'seçili')}</span>} <span className="faint" style={{ textTransform: 'none', letterSpacing: 0 }}>{e.name}</span></th><th className="r">{t('Bid', 'Alış')}</th><th className="r">{t('Ask', 'Satış')}</th></tr></thead>
                <tbody>
                  <tr className="hl"><td><b>ETF</b></td><td className="r mono" style={{ color: 'var(--bid)' }}><b>{qq.bid.toFixed(2)}</b></td><td className="r mono" style={{ color: 'var(--ask)' }}><b>{qq.ask.toFixed(2)}</b></td></tr>
                  {qq.stocks.map((s) => <tr key={s.tk}><td className="mono">{s.tk}</td><td className="r mono">{s.bid.toFixed(2)}</td><td className="r mono">{s.ask.toFixed(2)}</td></tr>)}
                  {p.showSums && <tr><td className="faint">Σ</td><td className="r mono faint">{sum(qq.stocks.map((s) => s.bid)).toFixed(2)}</td><td className="r mono faint">{sum(qq.stocks.map((s) => s.ask)).toFixed(2)}</td></tr>}
                </tbody>
              </table>
              <div className="row" style={{ marginTop: 6, gap: 6 }}>
                <button className="btn buy sm grow" tabIndex={on ? 0 : -1} onClick={(ev) => { ev.stopPropagation(); setSel(i); trade(i, 'buyETF'); }}>{dirText('buyETF', t)}</button>
                <button className="btn sell sm grow" tabIndex={on ? 0 : -1} onClick={(ev) => { ev.stopPropagation(); setSel(i); trade(i, 'sellETF'); }}>{dirText('sellETF', t)}</button>
              </div>
            </div>
          );
        })}
      </div>
      {fills.length > 0 && <PackageReview fills={fills.slice(-1)} start={start} t={t} title={t('Last package', 'Son paket')} />}
      <div className="panel" style={{ maxHeight: 200, overflowY: 'auto' }}>
        <div className="panel-h">{t('Feed', 'Akış')}</div>
        {feed.map((f, i) => <div key={i} className="mono" style={{ fontSize: 12.5 }}>{f}</div>)}
      </div>
    </div>
  );
}

/** Every package with the price cells used, the cash of each leg, the price version and the total.
 *  "Other direction" is computed from the same snapshot and never changes the recorded trade. */
function PackageReview({ fills, start, t, title }: { fills: Fill[]; start: number; t: (en: string, tr: string) => string; title?: string }) {
  const [alt, setAlt] = useState<Record<number, boolean>>({});
  return (
    <div className="panel">
      <div className="panel-h">{title ?? t('Package review', 'Paket incelemesi')}</div>
      {fills.map((f, i) => {
        const other = packageCash(f.snap, f.dir === 'buyETF' ? 'sellETF' : 'buyETF', SHARES);
        return (
          <details key={i} open={fills.length === 1} style={{ borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
            <summary data-plain="1"><b>{f.etf}</b> · {dirText(f.dir, t)} · {t('price version', 'fiyat sürümü')} {f.ver} · {Math.round((f.at - start) / 1000)} s · {t('gross', 'brüt')} <b className={f.pkg.gross > 0 ? 'up' : f.pkg.gross < 0 ? 'down' : ''}>{signed(f.pkg.gross, 2)} $</b></summary>
            <PackageTable pkg={f.pkg} t={t} />
            <label className="row" style={{ gap: 6, marginTop: 4 }}><input type="checkbox" checked={!!alt[i]} onChange={(e) => setAlt({ ...alt, [i]: e.target.checked })} />{t('What would the other direction have given? (comparison only)', 'Ters yönde ne olurdu? (yalnızca karşılaştırma)')}</label>
            {alt[i] && <div className="faint"><PackageTable pkg={other} t={t} /></div>}
          </details>
        );
      })}
    </div>
  );
}
