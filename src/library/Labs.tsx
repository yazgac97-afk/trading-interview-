// KNOWLEDGE CENTER → Interactive labs. Each lab changes its inputs live and shows the formula it uses;
// all numbers come from src/lib/labmath.ts (unit-tested).
import { useMemo, useState, type ReactNode } from 'react';
import { bayes, blackScholes, bond, ev, fairFuture, impliedRate, mmSimulate, payoff, type Leg } from '../lib/labmath';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { fmt } from '../lib/util';
import { LineChart, Tex } from '../ui/kit';

type LabId = 'ev' | 'bayes' | 'options' | 'greeks' | 'futures' | 'bond' | 'mm';
const LABS: [LabId, string, string][] = [['ev', 'Expected value', 'Beklenen değer'], ['bayes', 'Bayes’ theorem', 'Bayes teoremi'], ['options', 'Option payoffs', 'Opsiyon getirileri'], ['greeks', 'Black–Scholes and Greeks', 'Black–Scholes ve Greekler'], ['futures', 'Futures basis and carry', 'Vadeli baz ve taşıma'], ['bond', 'Bond duration and convexity', 'Tahvil durasyon ve konveksite'], ['mm', 'Market-making inventory', 'Piyasa yapıcı envanter']];

function Slider({ label, v, set, min, max, step, show }: { label: ReactNode; v: number; set: (x: number) => void; min: number; max: number; step: number; show?: (x: number) => string }) {
  return <label>{label}<output>{show ? show(v) : fmt(v, step < 1 ? 2 : 0)}</output><input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} /></label>;
}
const pct = (x: number) => `${fmt(x * 100, 1)}%`;
const grid = (lo: number, hi: number, n = 81) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));

function EvLab() {
  const t = useT();
  const [rows, setRows] = useState([{ x: 10, p: 0.2 }, { x: 0, p: 0.5 }, { x: -5, p: 0.3 }]);
  const r = ev(rows);
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <div className="row faint" style={{ fontSize: 12 }}><span style={{ width: 80 }}>{t('Outcome x', 'Sonuç x')}</span><span style={{ width: 80 }}>{t('Probability p', 'Olasılık p')}</span></div>
      {rows.map((o, i) => <div key={i} className="row"><input className="field sm" type="number" value={o.x} onChange={(e) => setRows(rows.map((y, j) => j === i ? { ...y, x: +e.target.value } : y))} aria-label="x" style={{ width: 80 }} /><input className="field sm" type="number" step="0.05" min="0" value={o.p} onChange={(e) => setRows(rows.map((y, j) => j === i ? { ...y, p: Math.max(0, +e.target.value) } : y))} aria-label="p" style={{ width: 80 }} /><button className="btn sm ghost" onClick={() => setRows(rows.filter((_, j) => j !== i))} disabled={rows.length < 2}>×</button></div>)}
      <div className="row" data-plain="1" style={{ fontSize: 12.5 }}><span style={{ width: 80 }} className="faint">{t('Total', 'Toplam')}</span><b className={r.valid ? 'up' : 'down'}>{fmt(r.total, 2)}</b></div>
      <button className="btn sm" onClick={() => setRows([...rows, { x: 0, p: 0.1 }])}>+ {t('Outcome', 'Sonuç')}</button>
      {!r.valid && <div className="banner bad" role="alert" data-plain="1">{t(`Not a valid distribution: the probabilities add to ${fmt(r.total, 3)} (they must be non-negative and add to 1). Nothing is computed until they do.`, `Geçerli bir dağılım değil: olasılıkların toplamı ${fmt(r.total, 3)} (negatif olmamalı ve toplamı 1 olmalı). Düzeltilene kadar hesap yapılmaz.`)}</div>}
    </div>
    <div className="col">
      <Tex block src={'E[X]=\\sum_i x_i\\,p_i,\\qquad \\operatorname{Var}(X)=\\sum_i (x_i-E[X])^2 p_i'} />
      <div className="tiles"><div className="tile"><b>{r.valid ? fmt(r.mean, 4) : '—'}</b><small>E[X]</small></div><div className="tile"><b>{r.valid ? fmt(r.variance, 4) : '—'}</b><small>Var</small></div><div className="tile"><b>{r.valid ? fmt(r.sd, 4) : '—'}</b><small>σ</small></div></div>
    </div>
  </div>;
}

function BayesLab() {
  const t = useT();
  const [prior, setPrior] = useState(0.01), [tp, setTp] = useState(0.95), [fp, setFp] = useState(0.05);
  const post = bayes(prior, tp, fp);
  const N = 10000; const sick = prior * N, pos = sick * tp + (N - sick) * fp;
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <Slider label={t('Prior P(H)', 'Ön olasılık P(H)')} v={prior} set={setPrior} min={0.001} max={0.5} step={0.001} show={pct} />
      <Slider label={t('P(E | H) — true positive', 'P(E | H) — doğru pozitif')} v={tp} set={setTp} min={0.5} max={1} step={0.005} show={pct} />
      <Slider label={t('P(E | not H) — false positive', 'P(E | H değil) — yanlış pozitif')} v={fp} set={setFp} min={0} max={0.5} step={0.005} show={pct} />
    </div>
    <div className="col">
      <Tex block src={'P(H\\mid E)=\\frac{P(E\\mid H)\\,P(H)}{P(E\\mid H)\\,P(H)+P(E\\mid \\neg H)\\,(1-P(H))}'} />
      <div className="tiles"><div className="tile"><b>{pct(post)}</b><small>P(H | E)</small></div></div>
      <p className="muted">{t('Natural frequencies, out of', 'Doğal frekanslarla, her')} {N.toLocaleString()}: {fmt(sick, 0)} {t('have H; of the', 'kişide H var;')} {fmt(pos, 0)} {t('positives,', 'pozitifin')} {fmt(sick * tp, 0)} {t('are true.', 'tanesi gerçek.')}</p>
    </div>
  </div>;
}

const PRESETS: Record<string, [string, string, Leg[]]> = {
  call: ['Long call', 'Alım opsiyonu (long)', [{ call: true, K: 100, qty: 1, premium: 5 }]],
  put: ['Long put', 'Satım opsiyonu (long)', [{ call: false, K: 100, qty: 1, premium: 5 }]],
  straddle: ['Straddle', 'Straddle', [{ call: true, K: 100, qty: 1, premium: 5 }, { call: false, K: 100, qty: 1, premium: 5 }]],
  strangle: ['Strangle', 'Strangle', [{ call: true, K: 110, qty: 1, premium: 2 }, { call: false, K: 90, qty: 1, premium: 2 }]],
  bull: ['Bull call spread', 'Boğa alım spreadi', [{ call: true, K: 95, qty: 1, premium: 8 }, { call: true, K: 105, qty: -1, premium: 3 }]],
  butterfly: ['Butterfly', 'Kelebek', [{ call: true, K: 90, qty: 1, premium: 12 }, { call: true, K: 100, qty: -2, premium: 5 }, { call: true, K: 110, qty: 1, premium: 1.5 }]],
  collar: ['Collar (with stock)', 'Collar (hisseyle)', [{ call: false, K: 95, qty: 1, premium: 2 }, { call: true, K: 110, qty: -1, premium: 2 }]],
};
function OptionsLab() {
  const t = useT();
  const [legs, setLegs] = useState<Leg[]>(PRESETS.straddle[2]); const [stock, setStock] = useState(0);
  const S = grid(60, 140);
  const pl = S.map((s) => payoff(legs, s) + stock * (s - 100));
  const be = S.filter((s, i) => i > 0 && Math.sign(pl[i]) !== Math.sign(pl[i - 1]));
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <div className="ai-topics">{Object.entries(PRESETS).map(([k, [en, tr, l]]) => <button key={k} className="btn sm" onClick={() => { setLegs(l); setStock(k === 'collar' ? 1 : 0); }}>{t(en, tr)}</button>)}</div>
      {legs.map((l, i) => <div key={i} className="row" style={{ flexWrap: 'wrap' }}>
        <select className="field sm" value={l.call ? 'c' : 'p'} onChange={(e) => setLegs(legs.map((y, j) => j === i ? { ...y, call: e.target.value === 'c' } : y))}><option value="c">Call</option><option value="p">Put</option></select>
        <input className="field sm" type="number" value={l.qty} style={{ width: 56 }} aria-label="qty" onChange={(e) => setLegs(legs.map((y, j) => j === i ? { ...y, qty: +e.target.value } : y))} />
        <span className="faint">K</span><input className="field sm" type="number" value={l.K} style={{ width: 64 }} onChange={(e) => setLegs(legs.map((y, j) => j === i ? { ...y, K: +e.target.value } : y))} />
        <span className="faint">{t('prem.', 'prim')}</span><input className="field sm" type="number" step="0.5" value={l.premium} style={{ width: 64 }} onChange={(e) => setLegs(legs.map((y, j) => j === i ? { ...y, premium: +e.target.value } : y))} />
        <button className="btn sm ghost" onClick={() => setLegs(legs.filter((_, j) => j !== i))}>×</button>
      </div>)}
      <div className="row"><button className="btn sm" onClick={() => setLegs([...legs, { call: true, K: 100, qty: 1, premium: 5 }])}>+ {t('Leg', 'Bacak')}</button><span className="faint">{t('Stock (bought at 100)', 'Hisse (100’den alındı)')}</span><input className="field sm" type="number" value={stock} style={{ width: 56 }} onChange={(e) => setStock(+e.target.value)} /></div>
    </div>
    <div className="col">
      <Tex block src={'\\text{P\\&L}(S_T)=\\sum_i q_i\\big(\\max(0,\\,\\pm(S_T-K_i))-c_i\\big)'} />
      <LineChart series={[{ name: 'P&L', pts: pl }]} xLabel={(i) => fmt(S[i], 0)} height={220} />
      <div className="tiles"><div className="tile"><b>{fmt(Math.max(...pl), 2)}</b><small>{t('Max on grid', 'Izgarada en yüksek')}</small></div><div className="tile"><b>{fmt(Math.min(...pl), 2)}</b><small>{t('Min on grid', 'Izgarada en düşük')}</small></div><div className="tile"><b>{be.map((x) => fmt(x, 0)).join(', ') || '—'}</b><small>{t('Break-even (≈)', 'Başabaş (≈)')}</small></div></div>
    </div>
  </div>;
}

function GreeksLab() {
  const t = useT();
  const [S, setS] = useState(100), [K, setK] = useState(100), [T, setT] = useState(0.5), [vol, setVol] = useState(0.25), [r, setR] = useState(0.05), [q, setQ] = useState(0), [call, setCall] = useState(true);
  const o = blackScholes({ S, K, T, r, q, vol, call });
  const xs = grid(S * 0.6, S * 1.4);
  const [show, setShow] = useState<'price' | 'delta' | 'gamma' | 'vega' | 'theta'>('price');
  const curve = xs.map((s) => blackScholes({ S: s, K, T, r, q, vol, call })[show]);
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <div className="seg"><button className={call ? 'on' : ''} onClick={() => setCall(true)}>Call</button><button className={!call ? 'on' : ''} onClick={() => setCall(false)}>Put</button></div>
      <Slider label="S" v={S} set={setS} min={50} max={150} step={1} />
      <Slider label="K" v={K} set={setK} min={50} max={150} step={1} />
      <Slider label={t('T (years)', 'T (yıl)')} v={T} set={setT} min={0.01} max={3} step={0.01} />
      <Slider label="σ" v={vol} set={setVol} min={0.01} max={1.5} step={0.01} show={pct} />
      <Slider label="r" v={r} set={setR} min={0} max={0.6} step={0.0025} show={pct} />
      <Slider label="q" v={q} set={setQ} min={0} max={0.2} step={0.0025} show={pct} />
    </div>
    <div className="col">
      <Tex block src={'C=S e^{-qT}N(d_1)-K e^{-rT}N(d_2),\\quad d_{1,2}=\\frac{\\ln(S/K)+(r-q\\pm\\tfrac12\\sigma^2)T}{\\sigma\\sqrt T}'} />
      <div className="tiles">
        {([['price', t('Price', 'Fiyat'), o.price], ['delta', 'Δ', o.delta], ['gamma', 'Γ', o.gamma], ['vega', t('Vega (per 1 vol pt)', 'Vega (1 vol puanı)'), o.vega / 100], ['theta', t('Θ (per day)', 'Θ (günlük)'), o.theta / 365], ['rho', t('ρ (per 1%)', 'ρ (%1 için)'), o.rho / 100]] as const).map(([k, l, v]) => <button key={k} className={`tile ${show === k ? 'on' : ''}`} onClick={() => k !== 'rho' && setShow(k)}><b>{fmt(v, 4)}</b><small>{l}</small></button>)}
      </div>
      <LineChart series={[{ name: show, pts: curve }]} xLabel={(i) => `S=${fmt(xs[i], 1)}`} height={200} fmtY={(v) => fmt(v, 3)} />
      <p className="faint">{t('The chart shows the selected value against the underlying price; theta in the curve is per year.', 'Grafik seçili değeri dayanak fiyatına göre gösterir; eğrideki theta yıllıktır.')}</p>
    </div>
  </div>;
}

function FuturesLab() {
  const t = useT();
  const [S, setS] = useState(100), [r, setR] = useState(0.4), [q, setQ] = useState(0.02), [days, setDays] = useState(90), [F, setF] = useState(110);
  const T = days / 365; const fair = fairFuture(S, r, q, T); const imp = impliedRate(S, F, q, T);
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <Slider label={t('Spot S', 'Spot S')} v={S} set={setS} min={50} max={200} step={0.5} />
      <Slider label={t('Funding rate r', 'Fonlama faizi r')} v={r} set={setR} min={0} max={0.8} step={0.0025} show={pct} />
      <Slider label={t('Dividend / foreign yield q', 'Temettü / yabancı getiri q')} v={q} set={setQ} min={0} max={0.3} step={0.0025} show={pct} />
      <Slider label={t('Days to expiry', 'Vadeye gün')} v={days} set={setDays} min={1} max={365} step={1} />
      <Slider label={t('Market futures F', 'Piyasa vadeli F')} v={F} set={setF} min={50} max={260} step={0.1} />
    </div>
    <div className="col">
      <Tex block src={'F^{*}=S\\,e^{(r-q)T},\\qquad r_{\\text{impl}}=\\frac{\\ln(F/S)}{T}+q'} />
      <div className="tiles"><div className="tile"><b>{fmt(fair, 3)}</b><small>{t('Fair F*', 'Adil F*')}</small></div><div className="tile"><b>{fmt(F - S, 3)}</b><small>{t('Basis F − S', 'Baz F − S')}</small></div><div className="tile"><b>{fmt(F - fair, 3)}</b><small>F − F*</small></div><div className="tile"><b>{pct(imp)}</b><small>{t('Implied carry (cont.)', 'Zımni taşıma (sürekli)')}</small></div></div>
      <p className="muted">{F > fair ? t('The future is rich to carry: cash-and-carry (buy spot, sell the future) earns the difference if you can fund at r.', 'Vadeli, taşımaya göre pahalı: r’den fonlanabiliyorsanız cash-and-carry (spot al, vadeli sat) farkı kazandırır.') : F < fair ? t('The future is cheap to carry: reverse cash-and-carry (sell spot, buy the future) — needs borrow of the underlying.', 'Vadeli, taşımaya göre ucuz: ters cash-and-carry (spot sat, vadeli al) — dayanağın ödünç alınmasını gerektirir.') : t('Priced exactly at carry.', 'Tam taşıma fiyatında.')}</p>
    </div>
  </div>;
}

function BondLab() {
  const t = useT();
  const [c, setC] = useState(0.05), [y, setY] = useState(0.06), [n, setN] = useState(10), [f, setF] = useState(1);
  const b = bond(c, y, n, f);
  const ys = grid(Math.max(0.001, y - 0.04), y + 0.04, 41);
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <Slider label={t('Coupon', 'Kupon')} v={c} set={setC} min={0} max={0.3} step={0.0025} show={pct} />
      <Slider label={t('Yield', 'Getiri')} v={y} set={setY} min={0.001} max={0.4} step={0.0025} show={pct} />
      <Slider label={t('Years', 'Yıl')} v={n} set={setN} min={1} max={30} step={1} />
      <div className="seg">{[1, 2, 4].map((x) => <button key={x} className={f === x ? 'on' : ''} onClick={() => setF(x)}>{x}×/{t('yr', 'yıl')}</button>)}</div>
    </div>
    <div className="col">
      <Tex block src={'P=\\sum_{k=1}^{n}\\frac{CF_k}{(1+y/m)^k},\\quad D_{mod}=\\frac{D_{mac}}{1+y/m},\\quad \\frac{\\Delta P}{P}\\approx -D_{mod}\\Delta y+\\tfrac12 C\\,\\Delta y^2'} />
      <div className="tiles"><div className="tile"><b>{fmt(b.price, 3)}</b><small>{t('Price (per 100)', 'Fiyat (100 başına)')}</small></div><div className="tile"><b>{fmt(b.macaulay, 3)}</b><small>Macaulay</small></div><div className="tile"><b>{fmt(b.modified, 3)}</b><small>{t('Modified', 'Düzeltilmiş')}</small></div><div className="tile"><b>{fmt(b.convexity, 2)}</b><small>{t('Convexity', 'Konveksite')}</small></div><div className="tile"><b>{fmt(b.dv01, 4)}</b><small>DV01</small></div></div>
      <LineChart series={[{ name: t('Price', 'Fiyat'), pts: ys.map((v) => bond(c, v, n, f).price) }, { name: t('Duration line', 'Durasyon doğrusu'), pts: ys.map((v) => b.price * (1 - b.modified * (v - y))) }]} xLabel={(i) => pct(ys[i])} height={200} fmtY={(v) => fmt(v, 2)} />
      <p className="faint">{t('The gap between the curve and the straight duration line is convexity.', 'Eğri ile düz durasyon doğrusu arasındaki fark konveksitedir.')}</p>
    </div>
  </div>;
}

function MmLab() {
  const t = useT();
  const [hs, setHs] = useState(0.3), [skew, setSkew] = useState(0.05), [move, setMove] = useState(0.2), [noise, setNoise] = useState(1), [limit, setLimit] = useState(10), [seed, setSeed] = useState(1);
  const sim = useMemo(() => mmSimulate({ steps: 300, halfSpread: hs, skew, move, noise, limit, seed }), [hs, skew, move, noise, limit, seed]);
  const last = sim[sim.length - 1];
  return <div className="lab-grid">
    <div className="lab-ctl panel">
      <Slider label={t('Half-spread', 'Yarım spread')} v={hs} set={setHs} min={0.05} max={1.5} step={0.05} />
      <Slider label={t('Inventory skew per lot', 'Lot başına envanter kaydırması')} v={skew} set={setSkew} min={0} max={0.3} step={0.01} />
      <Slider label={t('Fair-value step', 'Adil değer adımı')} v={move} set={setMove} min={0} max={1} step={0.05} />
      <Slider label={t('Customer noise', 'Müşteri gürültüsü')} v={noise} set={setNoise} min={0.1} max={3} step={0.1} />
      <Slider label={t('Position limit', 'Pozisyon limiti')} v={limit} set={setLimit} min={1} max={50} step={1} />
      <button className="btn sm" onClick={() => setSeed((s) => s + 1)}>{t('New random path', 'Yeni rastgele yol')} (#{seed})</button>
    </div>
    <div className="col">
      <Tex block src={'\\text{mid}=F-\\kappa\\,\\text{inv},\\qquad \\text{bid}=\\text{mid}-h,\\ \\text{ask}=\\text{mid}+h'} />
      <div className="tiles"><div className="tile"><b>{fmt(last.pnl, 2)}</b><small>{t('Final P&L (marked to fair)', 'Son K/Z (adil değerle)')}</small></div><div className="tile"><b>{last.inv}</b><small>{t('Final inventory', 'Son envanter')}</small></div><div className="tile"><b>{Math.max(...sim.map((s) => Math.abs(s.inv)))}</b><small>{t('Max |inventory|', 'En yüksek |envanter|')}</small></div></div>
      <LineChart series={[{ name: 'P&L', pts: sim.map((s) => s.pnl) }]} xLabel={(i) => `t=${i}`} height={170} fmtY={(v) => fmt(v, 1)} />
      <LineChart series={[{ name: t('Inventory', 'Envanter'), pts: sim.map((s) => s.inv), color: 'var(--gold)' }]} xLabel={(i) => `t=${i}`} height={130} />
      <p className="faint">{t('A simplified, reproducible simulation for intuition: wider spreads trade less but earn more per trade; more skew keeps inventory near zero at the cost of edge.', 'Sezgi için basitleştirilmiş, tekrarlanabilir bir simülasyon: geniş spread daha az işlem görür ama işlem başına daha çok kazanır; fazla kaydırma envanteri sıfıra yakın tutar ama avantajdan yer.')}</p>
    </div>
  </div>;
}

export default function Labs() {
  const t = useT();
  const [lab, setLabS] = useState<LabId>(() => loadPrefs('labs', { lab: 'ev' as LabId }).lab);
  const setLab = (l: LabId) => { setLabS(l); savePrefs('labs', { lab: l }); };
  return (
    <div className="col">
      <h1>{t('Interactive labs', 'Etkileşimli laboratuvarlar')}</h1>
      <div className="tabs" role="tablist">{LABS.map(([id, en, tr]) => <button key={id} role="tab" aria-selected={lab === id} className={`tab ${lab === id ? 'on' : ''}`} onClick={() => setLab(id)}>{t(en, tr)}</button>)}</div>
      {lab === 'ev' && <EvLab />}{lab === 'bayes' && <BayesLab />}{lab === 'options' && <OptionsLab />}{lab === 'greeks' && <GreeksLab />}{lab === 'futures' && <FuturesLab />}{lab === 'bond' && <BondLab />}{lab === 'mm' && <MmLab />}
    </div>
  );
}
