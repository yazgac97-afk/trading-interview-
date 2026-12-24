// Tradermath Course — every live simulator, by type. A workbook PDF names a type and its recorded settings
// (tm-sims.json attachment); the panel builds the controls, and compute() redraws on every slider move.
import { bs, carryF, nice, fmt } from './math.js'
import { plot, bars, range } from './plot.js'

const num = (key, label, min, max, step, unit = '') => ({ key, label, min, max, step, unit })
const pick = (key, label, options) => ({ key, label, options })
const pct = v => v / 100
const sgn = v => (v > 0 ? '+' : '') + v
const money = v => v.toLocaleString('en-US', { maximumFractionDigits: 2 })

export const SIMS = {
  // ───────────────────────── futures & carry ─────────────────────────
  basis: {
    controls: [num('S', 'Spot S', 1000, 8000, 10), num('carry', 'Net carry r − q', -8, 12, 0.1, '%'), num('tau', 'Time to delivery τ', 0, 2, 0.01, 'yr')],
    compute(p) {
      const F = carryF(p.S, pct(p.carry), p.tau, p.mode), basis = p.sign === 'F-S' ? F - p.S : p.S - F
      const pts = range(0, Math.max(p.tau, 0.01), 60).map(t => [t, carryF(p.S, pct(p.carry), Math.max(0, p.tau - t), p.mode)])
      const lo = Math.min(p.S, F), hi = Math.max(p.S, F), pad = Math.max(20, (hi - lo) * 0.25)
      return {
        readouts: [[p.sign === 'F-S' ? 'Basis (F − S)' : 'Basis (S − F)', nice(basis, 2)], ['Future', nice(F, 2)], ['Spot', nice(p.S, 2)]],
        chart: plot({ x: [0, Math.max(p.tau, 0.01)], y: [lo - pad, hi + pad], xlabel: 'time from now (years) → delivery', ylabel: 'price',
          lines: [{ pts, accent: true, label: 'future' }, { pts: [[0, p.S], [Math.max(p.tau, 0.01), p.S]], dash: true, label: 'spot', below: F > p.S }] }),
        note: 'Shrink τ towards zero and the basis closes with it: at delivery the future is the spot.',
      }
    },
  },
  carryLegs: {
    controls: [num('S', 'Spot S', 1000, 8000, 10), num('r', 'Financing r', 0, 12, 0.1, '%'), num('q', 'Dividend yield q', 0, 10, 0.1, '%'), num('T', 'Time to delivery T', 0, 2, 0.01, 'yr')],
    compute(p) {
      const fin = p.S * pct(p.r) * p.T, div = p.S * pct(p.q) * p.T, F = carryF(p.S, pct(p.r - p.q), p.T, p.mode), d = p.mode === 'lin' ? 2 : 0
      return {
        readouts: [['Future', nice(F, d)], ['Basis (F − S)', nice(F - p.S, d)], ['Net carry', nice(p.r - p.q, 2) + '%'], ['Financing leg', sgn(nice(fin))], ['Dividend leg', sgn(nice(-div))], ['Net (points)', nice(fin - div)]],
        chart: bars([{ label: 'Financing', value: fin, accent: true }, { label: 'Dividends', value: -div }, { label: 'Net carry', value: fin - div, accent: true }], { fmt: v => nice(v) }),
        note: 'Financing is money going out, the yield is money coming in; the future sits above or below spot according to which is larger.',
      }
    },
  },
  fairValue: {
    controls: [num('S', 'Spot S', 1000, 8000, 10), num('r', 'Financing r', 0, 12, 0.1, '%'), num('c', 'Storage c', 0, 10, 0.1, '%'), num('y', 'Yield y (dividend / convenience)', 0, 12, 0.1, '%'), num('q', 'Dividend yield q', 0, 10, 0.1, '%'), num('T', 'Time to delivery T', 0, 2, 0.01, 'yr')],
    compute(p) {
      const net = p.r + (p.c || 0) - (p.y || 0) - (p.q || 0), F = carryF(p.S, pct(net), p.T, p.mode)
      const pts = range(0, 2, 40).map(t => [t, carryF(p.S, pct(net), t, p.mode)])
      const ys = pts.map(q => q[1]).concat(p.S)
      return {
        readouts: [['Fair value', nice(F, p.mode === 'lin' ? 2 : 1)], ['Basis (F − S)', nice(F - p.S, p.mode === 'lin' ? 2 : 1)], ['Net carry', nice(net, 2) + '%']],
        chart: plot({ x: [0, 2], y: [Math.min(...ys) * 0.995, Math.max(...ys) * 1.005], xlabel: 'time to delivery (years)', ylabel: 'fair value',
          lines: [{ pts, accent: true }, { pts: [[0, p.S], [2, p.S]], dash: true, label: 'spot' }], dots: [{ x: p.T, y: F, label: nice(F, 1) }] }),
        note: net < 0 ? 'Yield above financing: the future sits below spot.' : 'The future is not a forecast: it is spot plus the cost of carrying it.',
      }
    },
  },
  reverseCC: {
    controls: [num('S', 'Spot S', 500, 6000, 10), num('r', 'Financing r', 0, 12, 0.1, '%'), num('q', 'Dividend yield q', 0, 10, 0.1, '%'), num('disc', 'Future discount to fair', 0, 20, 0.5), num('T', 'Time to delivery T', 0.05, 2, 0.05, 'yr')],
    compute(p) {
      const fair = carryF(p.S, pct(p.r - p.q), p.T, p.mode), d = p.mode === 'lin' ? 2 : 1
      const fin = p.S * pct(p.r) * p.T, div = p.S * pct(p.q) * p.T
      return {
        readouts: [['Fair value', nice(fair, d)], ['Cheap future', nice(fair - p.disc, d)], ['Finance earned on cash', sgn(nice(fin))], ['Dividends paid on short', sgn(nice(-div))], ['Locked gross profit (before costs)', nice(p.disc)]],
        chart: bars([{ label: 'Finance earned', value: fin, accent: true }, { label: 'Dividends paid', value: -div }, { label: 'Net carry (basis)', value: fin - div }, { label: 'Locked', value: p.disc, accent: true }], { fmt: v => nice(v) }),
        note: 'Buy the cheap future, short the basket, invest the proceeds. The net carry is the basis; the discount is the locked profit.',
      }
    },
  },
  curve: {
    controls: [num('S', 'Spot S', 1000, 8000, 10), num('carry', 'Net carry r − q', -8, 12, 0.1, '%')],
    compute(p) {
      const T = [0.25, 0.5, 0.75, 1], F = T.map(t => carryF(p.S, pct(p.carry), t, p.mode)), d = p.mode === 'lin' ? 0 : 0
      const roll = F[0] - F[1]
      return {
        readouts: [['Curve shape', p.carry > 0 ? 'Contango' : p.carry < 0 ? 'Backwardation' : 'Flat'], ['Net carry', nice(p.carry, 2) + '%'], ['Roll 3mo → 6mo (long)', sgn(nice(roll, 1))], ...T.map((t, i) => [`${t * 12}mo future`, nice(F[i], p.mode === 'lin' ? 2 : 1)])],
        chart: bars(T.map((t, i) => ({ label: `${t * 12}mo`, value: F[i] - p.S, accent: true })), { fmt: v => (v >= 0 ? '+' : '') + nice(v, 1) }),
        note: 'Bars are each future minus spot. Positive carry is contango and rolling a long costs the gap; negative carry is backwardation and the roll pays.',
      }
    },
  },
  hedgeSizer: {
    controls: [num('V', 'Book value V', 100000, 20000000, 50000, '$'), num('beta', 'Beta', 0, 2.5, 0.05), num('F', 'Index future F', 500, 8000, 10), num('mult', 'Multiplier ($/pt)', 1, 250, 1)],
    compute(p) {
      const notional = p.F * p.mult, n = p.beta * p.V / notional
      return {
        readouts: [['Contract notional', money(notional)], ['Contracts (exact)', nice(n, 2)], ['Hedge', `sell ${Math.round(n)} contracts`]],
        chart: bars([{ label: 'Book × beta', value: p.beta * p.V, accent: true }, { label: `${Math.round(n)} contracts`, value: Math.round(n) * notional }], { fmt: v => money(Math.round(v)) }),
        note: 'Beta scales the size: dropping it leaves you under- or over-hedged in proportion to how far the book’s sensitivity differs from 1.',
      }
    },
  },
  cashCarry: {
    controls: [num('S', 'Spot S', 500, 6000, 10), num('T', 'Time to delivery T', 0.05, 2, 0.05, 'yr'), num('carry', 'Net carry r − q', -8, 12, 0.1, '%'), num('mis', 'Quoted future vs fair', -20, 20, 0.5, 'pts')],
    compute(p) {
      const fair = carryF(p.S, pct(p.carry), p.T, p.mode), d = p.mode === 'lin' ? 2 : 1, q = fair + p.mis
      const verdict = p.mis > 0 ? `sell the future, buy the basket, carry to delivery, lock ${nice(p.mis)}` : p.mis < 0 ? `buy the future, short the basket, invest the proceeds, lock ${nice(-p.mis)}` : 'fair: no trade'
      return {
        readouts: [['Fair value', nice(fair, d)], ['Quoted future', nice(q, d)], ['Locked gross profit (before costs)', nice(Math.abs(p.mis))], ['Trade', verdict]],
        chart: plot({ x: [0, 1], y: [Math.min(fair, q) - 10, Math.max(fair, q) + 10], xticks: [], ylabel: 'price', hlines: [{ y: fair, label: 'fair ' + nice(fair, d) }], dots: [{ x: 0.5, y: q, label: 'quoted ' + nice(q, d) }] }),
        note: 'The profit is fixed at entry: both legs are held to delivery and the mispricing is the whole return.',
      }
    },
  },
  calendar: {
    controls: [num('S', 'Spot S', 500, 6000, 10), pick('near', 'Near expiry', [1, 3, 6, 9, 12].map(m => [m, m + 'mo'])), pick('far', 'Far expiry', [3, 6, 9, 12, 18, 24].map(m => [m, m + 'mo'])), num('carry', 'Net carry r − q', -8, 12, 0.1, '%')],
    compute(p) {
      const n = carryF(p.S, pct(p.carry), p.near / 12, p.mode), f = carryF(p.S, pct(p.carry), p.far / 12, p.mode), d = p.mode === 'lin' ? 2 : 1
      return {
        readouts: [['Near future', nice(n, d)], ['Far future', nice(f, d)], ['Spread (roll cost)', nice(f - n, d)]],
        chart: bars([{ label: `${p.near}mo`, value: n - p.S }, { label: `${p.far}mo`, value: f - p.S, accent: true }], { fmt: v => (v >= 0 ? '+' : '') + nice(v, 1) }),
        note: 'Both legs carry off the same spot, so the spread is the carry over the gap. Move spot a long way and the spread barely reacts; move carry and it moves at once.',
      }
    },
  },
  futEtf: {
    controls: [num('S', 'Index / ETF level S', 500, 6000, 10), num('mis', 'Future mispricing vs fair', -10, 10, 0.5), num('carry', 'Net carry r − q', -8, 12, 0.1, '%'), num('mult', 'Multiplier (ETF units)', 1, 100, 1), num('T', 'Time to delivery T', 0.05, 2, 0.05, 'yr')],
    compute(p) {
      const fair = carryF(p.S, pct(p.carry), p.T, p.mode)
      const verdict = p.mis > 0 ? `sell 1 future, buy ${p.mult} ETF units, carry to delivery` : p.mis < 0 ? `buy 1 future, short ${p.mult} ETF units, invest the proceeds` : 'fair: no trade'
      return { readouts: [['Fair value', nice(fair, 2)], ['Quoted future', nice(fair + p.mis, 2)], ['Gross profit per contract (before costs)', nice(Math.abs(p.mis) * p.mult)], ['Trade', verdict]], note: 'One basket, two prices: profit per contract is the mispricing times the multiplier.' }
    },
  },
  futQuote: {
    controls: [num('S', 'Spot S', 500, 8000, 10), num('T', 'Time to delivery T', 0.05, 2, 0.05, 'yr'), num('carry', 'Net carry r − q', -8, 12, 0.1, '%'), num('e', 'Edge (half-spread)', 0, 20, 0.5)],
    compute(p) {
      const F = carryF(p.S, pct(p.carry), p.T, p.mode)
      return { readouts: [['Bid', nice(F - p.e, 2)], ['Fair value', nice(F, 2)], ['Ask', nice(F + p.e, 2)]], note: 'Quote around carry fair value, not spot; hedge any fill in the basket at once.' }
    },
  },
  quote: {
    controls: [num('F', 'Fair value F', 0.5, 200, 0.05), num('e', 'Required edge e', 0, 10, 0.05)],
    compute(p) { return { readouts: [['Bid', fmt(p.F - p.e)], ['Ask', fmt(p.F + p.e)], ['Spread', fmt(2 * p.e)]], note: 'Fair minus edge, fair plus edge.' } },
  },

  // ───────────────────────── ETFs ─────────────────────────
  nav: {
    controls: [num('p0', 'Price AAA', 1, 60, 0.5), num('p1', 'Price BBB', 1, 60, 0.5), num('p2', 'Price CCC', 1, 60, 0.5), num('L', 'Liabilities L', 0, 100, 1), num('N', 'Shares outstanding N', 1, 50, 1)],
    compute(p) {
      const sh = p.shares || [10, 8, 5], names = p.names || ['AAA', 'BBB', 'CCC'], v = [p.p0, p.p1, p.p2].map((x, i) => x * sh[i]), A = v.reduce((a, b) => a + b, 0)
      return {
        readouts: [['Assets A', nice(A)], ['Liabilities L', nice(p.L)], [p.nLabel || 'Shares N', nice(p.N)], [p.navLabel || 'NAV per share', nice((A - p.L) / p.N)]],
        chart: bars(names.map((n, i) => ({ label: `${n} (${sh[i]} sh)`, value: v[i], accent: true })), { fmt: x => nice(x) }),
        note: 'Move a holding and the NAV moves with it immediately: that is the live value a market maker quotes around.',
      }
    },
  },
  creationUnit: {
    controls: [num('c0', 'AAA market cap', 0, 1500, 10), num('c1', 'BBB market cap', 0, 1500, 10), num('c2', 'CCC market cap', 0, 1500, 10), num('ratio', 'Index ratio (units the basket backs)', 1, 20, 1)],
    compute(p) {
      const caps = [p.c0, p.c1, p.c2], tot = caps.reduce((a, b) => a + b, 0)
      return {
        readouts: [['Basket mcap', nice(tot)], ['Fair value per unit', nice(tot / p.ratio)], ...['AAA', 'BBB', 'CCC'].map((n, i) => [`${n} in one unit`, nice(caps[i] / p.ratio)])],
        chart: bars(['AAA', 'BBB', 'CCC'].map((n, i) => ({ label: n, value: caps[i] / p.ratio, accent: true })), { fmt: x => nice(x) }),
        note: 'Each stock contributes market cap / ratio to a unit: one unit is a scaled copy of the whole basket.',
      }
    },
  },
  premium: {
    controls: [num('fair', 'Fair value', 50, 400, 1), num('price', 'ETF market price', 50, 400, 0.5)],
    compute(p) {
      const g = p.price - p.fair, pc = g / p.fair * 100
      const msg = g > 0 ? `Premium of ${nice(g)} (${nice(pc, 2)}%). The ETF is rich: an AP creates units from the basket at ${nice(p.fair)} and sells the ETF at ${nice(p.price)}, taking ${nice(g)} per unit.`
        : g < 0 ? `Discount of ${nice(-g)} (${nice(-pc, 2)}%). The ETF is cheap: an AP buys it at ${nice(p.price)}, redeems for the basket and sells the stocks for ${nice(p.fair)}.` : 'At fair value: no arbitrage.'
      return {
        readouts: [['Premium / discount', (g >= 0 ? '+' : '') + nice(g)], ['In percent', nice(pc, 2) + '%'], ['Arbitrage', g > 0 ? 'create and sell' : g < 0 ? 'buy and redeem' : 'none']],
        chart: plot({ x: [p.fair - Math.max(6, Math.abs(g) * 1.5), p.fair + Math.max(6, Math.abs(g) * 1.5)], y: [0, 1], yticks: [], vlines: [{ x: p.fair, label: 'fair ' + nice(p.fair) }], dots: [{ x: p.price, y: 0.5, label: 'ETF ' + nice(p.price) }] }),
        note: msg,
      }
    },
  },
  gapTrade: {
    controls: [num('fair', 'Fair value (iNAV)', 50, 400, 1), num('price', 'ETF market price', 50, 400, 0.5), num('cost', 'Basket spread + fees + legging risk', 0, 10, 0.1)],
    compute(p) {
      const gross = Math.abs(p.price - p.fair), net = gross - p.cost
      return {
        readouts: [['Gross gap', nice(gross)], ['Cost to capture', fmt(p.cost)], ['Net per unit', fmt(net)], ['Verdict', net > 0 ? 'a trade' : 'no trade']],
        chart: bars([{ label: 'Gross gap', value: gross, accent: true }, { label: 'Cost', value: -p.cost }, { label: 'Net', value: net, accent: net > 0 }], { fmt: x => fmt(x) }),
        note: net > 0 ? `The gap clears the hurdle by ${fmt(net)} per unit.` : 'The gap does not clear the cost of capturing it: that is why it is still on the screen.',
      }
    },
  },
  stockMap: {
    controls: [pick('sel', 'Stock', ['AAPL', 'MSFT', 'JPM', 'WING', 'DECK', 'CROX', 'GPRO', 'DNUT', 'SHAK'].map(s => [s, s]))],
    compute(p) {
      const G = { LC: ['AAPL', 'MSFT', 'JPM'], MC: ['WING', 'DECK', 'CROX'], SC: ['GPRO', 'DNUT', 'SHAK'] }
      const sub = Object.keys(G).find(k => G[k].includes(p.sel))
      const box = (k, x) => `<rect x="${x}" y="70" width="160" height="110" class="${k === sub ? 'sim-box-a' : 'sim-box'}"/><text x="${x + 8}" y="90" class="sim-small">${{ LC: 'Large-cap (LC)', MC: 'Mid-cap (MC)', SC: 'Small-cap (SC)' }[k]}</text>` +
        G[k].map((s, i) => `<text x="${x + 80}" y="${118 + i * 20}" text-anchor="middle" class="${s === p.sel ? 'sim-lab-a' : 'sim-tick'}">${s}</text>`).join('')
      const svg = `<svg class="sim-plot" viewBox="0 0 560 200"><rect x="10" y="20" width="540" height="172" class="sim-box-a"/><text x="20" y="42" class="sim-lab">Total ETF (TW) holds every name</text>${box('LC', 30)}${box('MC', 200)}${box('SC', 370)}</svg>`
      return { readouts: [['Held by', `TW and ${sub}`], ['Not held by', ['LC', 'MC', 'SC'].filter(k => k !== sub).join(', ')]], chart: svg, note: `${p.sel} is held by the total ETF (TW) and the ${sub} sub-ETF, and nowhere else. Two handles on the same stock is what makes hedging across instruments possible.` }
    },
  },
  exposure: {
    controls: [pick('sub', 'Sub-ETF held', [['LC', 'LC'], ['MC', 'MC'], ['SC', 'SC']]), pick('hedge', 'Hedge', [['none', 'No hedge'], ['tw', 'Total ETF only'], ['full', 'Full hedge']]), num('units', 'Long units of the sub-ETF', 0, 400, 5)],
    compute(p) {
      const r = { TW: 10, LC: 9, MC: 5, SC: 2 }, caps = p.caps, k = p.units / r[p.sub]
      const legs = { TW: 0, LC: 0, MC: 0, SC: 0 }; legs[p.sub] = p.units
      if (p.hedge !== 'none') legs.TW = -k * r.TW
      if (p.hedge === 'full') for (const g of ['LC', 'MC', 'SC']) if (g !== p.sub) legs[g] = k * r[g]
      const ex = Object.entries(caps).map(([s, [g, cap]]) => ({ label: `${s} (${g})`, value: legs[g] * cap / r[g] + legs.TW * cap / r.TW, accent: g === p.sub }))
      return {
        readouts: [['TW leg', nice(legs.TW, 1)], ['LC leg', nice(legs.LC, 1)], ['MC leg', nice(legs.MC, 1)], ['SC leg', nice(legs.SC, 1)], ['k = units / ratio', nice(k, 2)]],
        chart: bars(ex, { fmt: x => nice(x, 0) }),
        note: (p.hedge === 'none' ? 'Holding the sub-ETF leaves you long every one of its stocks.' : p.hedge === 'tw' ? 'The total ETF removes your own names but leaves you short every other name.' : 'Full hedge: every stock nets to zero.') + ' ' + (p.capsNote || ''),
      }
    },
  },
  propagation: {
    controls: [pick('mode', 'Mode', [['reprice', 'Reprice'], ['flat', 'Hold flat']]), num('mult', 'Mid-cap stock multiplier', 0, 4, 0.1, 'x')],
    compute(p) {
      const d = p.cap * (p.mult - 1), E = [['TW', 10, 300, true], ['LC', 9, 200, false], ['MC', 5, 200, true], ['SC', 2, 100, false]]
      if (p.mode === 'flat') {
        const rest = 200 * 5 - p.cap
        return { readouts: [['Stock cap change', sgn(nice(d))], ['Rest of MC must move', nice(-d / rest * 100, 2) + '%']], note: `To hold MC flat, the other MC names (cap ${nice(rest)}) must fall by exactly the stock’s gain.` }
      }
      return {
        readouts: [['Stock cap change', sgn(nice(d))], ...E.map(([n, r, base, holds]) => [`${n} (ratio ${r})`, holds ? `${nice(base + d / r, 2)} (${sgn(nice(d / r, 2))})` : `${base} (does not hold it)`])],
        chart: bars(E.map(([n, r, , holds]) => ({ label: n, value: holds ? d / r : 0, accent: holds })), { fmt: x => sgn(nice(x, 2)) }),
        note: 'Only the ETFs that hold the stock move, each by Δcap / ratio.',
      }
    },
  },
  limiting: {
    controls: [num('tw', 'TW available', 0, 1000, 10), num('lc', 'LC available', 0, 1000, 10), num('mc', 'MC available', 0, 1000, 10)],
    compute(p) {
      const L = [['TW', p.tw / 10], ['LC', p.lc / 9], ['MC', p.mc / 5]], m = L.reduce((a, b) => (b[1] < a[1] ? b : a))
      return {
        readouts: [['Binding leg', m[0]], ['Max SC size', nice(m[1] * 2, 2)], ...L.map(([n, v]) => [`${n} available / ratio`, nice(v, 2)])],
        chart: bars(L.map(([n, v]) => ({ label: n, value: v, accent: n === m[0] })), { fmt: x => nice(x, 1) }),
        note: `The smallest available-over-ratio binds: max size = ${nice(m[1], 2)} × 2 = ${nice(m[1] * 2, 2)} SC.`,
      }
    },
  },
  quotePrice: {
    controls: [pick('side', 'Side', [['ask', 'Ask (sell SC)'], ['bid', 'Bid (buy SC)']]), num('tw', 'TW fill vs fair', -0.1, 0.1, 0.005), num('lc', 'LC fill vs fair', -0.1, 0.1, 0.005), num('mc', 'MC fill vs fair', -0.1, 0.1, 0.005)],
    compute(p) {
      const s = p.side === 'ask' ? 1 : -1 // selling SC: buy 5 TW, sell 4.5 LC, sell 2.5 MC
      const pnl = -s * 5 * p.tw + s * 4.5 * p.lc + s * 2.5 * p.mc
      const q = p.side === 'ask' ? p.fair - pnl : p.fair + pnl
      return {
        readouts: [['Fair value', nice(p.fair)], ['Hedge P&L per unit', fmt(pnl, 3)], [p.side === 'ask' ? 'Ask quote' : 'Bid quote', fmt(q, 3)], ['Relative to fair', pnl > 0 ? 'inside' : pnl < 0 ? 'outside' : 'at fair']],
        note: (pnl < 0 ? 'Hedge P&L is a cost, so the quote sits outside fair value.' : pnl > 0 ? 'Hedge profit lets you quote inside fair value.' : 'Hedges fill at fair: quote at fair.') + ' The size does not change the quote.',
      }
    },
  },
  idioArb: {
    controls: [num('move', 'Stock B idiosyncratic move (mcap)', -30, 30, 1), num('units', 'MC units bought / sold', 0, 500, 10)],
    compute(p) {
      const e = Math.abs(p.move) / 5
      return { readouts: [['MC fair value', `200 → ${nice(200 + p.move / 5, 2)}`], ['Book still at', '200'], ['Edge per unit', nice(e, 2)], ['Gross edge', nice(e * p.units)], ['Then', 'hedge the market with TW, unwind stock B in its own market']], note: `The recording shows ${p.recorded || ''} of realised P&L after the two hedge legs; their fill prices are not shown, so only the gross edge is computed here.` }
    },
  },

  // ───────────────────────── options ─────────────────────────
  payoff: {
    controls: [pick('type', 'Option type', [['call', 'Call'], ['put', 'Put']]), num('K', 'Strike K', 60, 140, 1), num('ST', 'Spot at expiry S_T', 60, 140, 1)],
    compute(p) {
      const f = s => p.type === 'call' ? Math.max(s - p.K, 0) : Math.max(p.K - s, 0)
      return {
        readouts: [['Strike', nice(p.K)], ['Spot at expiry', nice(p.ST)], ['Payoff', nice(f(p.ST))]],
        chart: plot({ x: [60, 140], y: [-3, 82], xlabel: 'spot at expiry', ylabel: 'payoff', lines: [{ pts: range(60, 140, 160).map(s => [s, f(s)]), accent: true }], vlines: [{ x: p.K, label: 'K' }], dots: [{ x: p.ST, y: f(p.ST), label: nice(f(p.ST)) }] }),
        note: 'The kink sits at the strike: flat on one side, the underlying’s full exposure on the other.',
      }
    },
  },
  intrinsic: {
    controls: [num('S', 'Spot S', 60, 140, 1), num('K', 'Strike K', 60, 140, 1), num('TV', 'Time value', 0, 20, 0.5)],
    compute(p) {
      const iv = Math.max(p.S - p.K, 0)
      return {
        readouts: [['Premium', nice(iv + p.TV)], ['Intrinsic', nice(iv)], ['Time value', nice(p.TV)], ['Moneyness', p.S > p.K ? 'ITM' : p.S === p.K ? 'ATM' : 'OTM']],
        chart: bars([{ label: 'Intrinsic', value: iv, accent: true }, { label: 'Time value', value: p.TV }], { fmt: x => nice(x) }),
        note: 'A call is never worth less than its intrinsic value; out of the money, the whole premium is time value.',
      }
    },
  },
  parity: {
    controls: [num('S', 'Spot S', 50, 150, 1), num('K', 'Strike K', 50, 150, 1), num('P', 'Put price P', 0, 40, 0.25), num('C', 'Market call price', 0, 40, 0.25)],
    compute(p) {
      const fair = p.P + p.S - p.K, edge = p.C - fair
      return { readouts: [['Fair call (parity)', nice(fair, 2)], ['Edge vs market', sgn(nice(edge, 2))], ['Verdict', Math.abs(edge) < 1e-9 ? 'Fair' : edge > 0 ? 'Call rich: sell call, buy put, buy stock' : 'Call cheap: buy call, sell put, short stock']], note: 'C − P = S − K with the rate at zero.' }
    },
  },
  vertical: {
    controls: [num('K1', 'Lower strike K1 (buy)', 80, 120, 1), num('c1', 'c1', 0, 20, 0.25), num('K2', 'Upper strike K2 (sell)', 80, 130, 1), num('c2', 'c2', 0, 20, 0.25)],
    compute(p) {
      const debit = p.c1 - p.c2, w = p.K2 - p.K1, f = s => Math.max(s - p.K1, 0) - Math.max(s - p.K2, 0) - debit
      return {
        readouts: [['Net debit', fmt(debit)], ['Breakeven', fmt(p.K1 + debit)], ['Max profit', fmt(w - debit)], ['Max loss', fmt(debit)]],
        chart: plot({ x: [p.K1 - 15, p.K2 + 15], y: [-debit - 2, w - debit + 2], xlabel: 'S_T', ylabel: 'P&L', lines: [{ pts: range(p.K1 - 15, p.K2 + 15, 120).map(s => [s, f(s)]), accent: true }], dots: [{ x: p.K1 + debit, y: 0, label: 'BE ' + fmt(p.K1 + debit) }] }),
        note: 'Widen the strikes and both the cost and the maximum profit rise together.',
      }
    },
  },
  straddle: {
    controls: [num('K', 'Strike K', 60, 140, 1), num('prem', 'Straddle premium', 0, 40, 0.5)],
    compute(p) {
      const f = s => Math.abs(s - p.K) - p.prem
      return {
        readouts: [['Lower breakeven', nice(p.K - p.prem)], ['Upper breakeven', nice(p.K + p.prem)]],
        chart: plot({ x: [p.K - 60, p.K + 60], y: [-p.prem - 8, 60 - p.prem], xlabel: 'spot', ylabel: 'P&L', lines: [{ pts: [[p.K - 60, f(p.K - 60)], [p.K, -p.prem], [p.K + 60, f(p.K + 60)]], accent: true }], dots: [{ x: p.K - p.prem, y: 0, label: nice(p.K - p.prem), anchor: 'end' }, { x: p.K + p.prem, y: 0, label: nice(p.K + p.prem) }] }),
        note: `Profit when spot ends below ${nice(p.K - p.prem)} or above ${nice(p.K + p.prem)}: a bet on movement, not direction.`,
      }
    },
  },
  straddleRule: {
    controls: [pick('T', 'Time to expiry', [[0.25, '3M'], [0.5, '6M'], [1, '1Y']]), num('S', 'Spot S', 10, 400, 1), num('sigma', 'Volatility σ', 5, 100, 1, '%')],
    compute(p) {
      const st = 0.8 * p.S * pct(p.sigma) * Math.sqrt(p.T), ex = bs('call', p.S, p.S, pct(p.sigma), p.T).price
      return { readouts: [['ATM straddle (rule)', nice(st, 2)], ['Per leg (~half)', nice(st / 2, 2)], ['Exact Black–Scholes call (r = 0)', nice(ex, 2)]], note: 'straddle ≈ 0.8 × S × σ × √T; the 0.8 is √(2/π).' }
    },
  },
  binomial: {
    controls: [num('S', 'Spot S', 50, 150, 1), num('K', 'Strike K', 50, 150, 1), num('Su', 'Up price S_u', 50, 200, 1), num('Sd', 'Down price S_d', 10, 150, 1), num('r', 'Risk-free rate r', 0, 10, 0.1, '%'), num('dt', 'Step length Δt', 0.1, 2, 0.05, 'yr')],
    compute(p) {
      const cu = Math.max(p.Su - p.K, 0), cd = Math.max(p.Sd - p.K, 0), g = Math.exp(pct(p.r) * p.dt)
      if (!(p.Su > p.Sd)) return { readouts: [['Error', 'S_u must exceed S_d']] }
      const D = (cu - cd) / (p.Su - p.Sd), B = (cd - D * p.Sd) / g, pp = (p.S * g - p.Sd) / (p.Su - p.Sd)
      const svg = `<svg class="sim-plot" viewBox="0 0 560 170"><path d="M150,85 L380,35 M150,85 L380,135" class="sim-line"/>
        <rect x="40" y="65" width="150" height="40" class="sim-box"/><text x="115" y="90" text-anchor="middle" class="sim-lab">S=${nice(p.S)} C=${nice(D * p.S + B, 3)}</text>
        <rect x="370" y="15" width="170" height="40" class="sim-box-a"/><text x="455" y="40" text-anchor="middle" class="sim-lab">S_u=${nice(p.Su)} c_u=${nice(cu)}</text>
        <rect x="370" y="115" width="170" height="40" class="sim-box"/><text x="455" y="140" text-anchor="middle" class="sim-lab">S_d=${nice(p.Sd)} c_d=${nice(cd)}</text></svg>`
      return {
        readouts: [['Payoff up c_u', nice(cu)], ['Payoff down c_d', nice(cd)], ['Cash B', nice(B, 2)], ['Up probability p', fmt(pp, 3)], ['Call value', nice(D * p.S + B, 3)], ['Delta', fmt(D, 3)]],
        chart: svg, note: pp < 0 || pp > 1 ? 'Warning: p is outside [0, 1], so this tree allows an arbitrage.' : 'Hold Δ shares funded with B in cash and you match the option in both states; the real probability of an up move never enters.',
      }
    },
  },
  greeks: {
    controls: [pick('type', 'Option', [['call', 'Call'], ['put', 'Put']]), pick('greek', 'Greek shown', [['delta', 'Delta'], ['gamma', 'Gamma'], ['theta', 'Theta'], ['vega', 'Vega'], ['rho', 'Rho']]), num('K', 'Strike K', 50, 150, 1), num('S', 'Spot S', 50, 150, 1), num('sigma', 'Implied vol σ', 5, 100, 1, '%'), num('T', 'Time to expiry T', 0.02, 2, 0.01, 'yr'), num('r', 'Rate r', 0, 10, 0.1, '%')],
    compute(p) {
      const g = bs(p.type, p.S, p.K, pct(p.sigma), p.T, pct(p.r)), xs = range(p.K * 0.5, p.K * 1.5, 120)
      const ys = xs.map(s => [s, bs(p.type, s, p.K, pct(p.sigma), p.T, pct(p.r))[p.greek]]), vals = ys.map(v => v[1])
      const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), pad = (hi - lo) * 0.08 || 0.01
      const CAP = { delta: 'The hedge ratio, and roughly the chance of finishing in the money.', gamma: 'How fast delta moves. Peaks at the money, and it is what you re-hedge against.', theta: 'Value lost per day. Negative for anything you are long, and the rent you pay on gamma.', vega: 'Change per one point of implied vol. Largest at the money and for longer expiries.', rho: 'Change per one point of rate. Small for short-dated options, material for long-dated ones.' }
      return {
        readouts: [['Price', fmt(g.price)], ['Delta', fmt(g.delta, 3)], ['Gamma', fmt(g.gamma, 4)], ['Vega (per vol pt)', fmt(g.vega, 3)], ['Theta (per day)', fmt(g.theta, 3)], ['Rho (per rate pt)', fmt(g.rho, 3)]],
        chart: plot({ x: [xs[0], xs.at(-1)], y: [lo - pad, hi + pad], xlabel: 'spot', ylabel: p.greek, lines: [{ pts: ys, accent: true }], vlines: [{ x: p.K, label: 'K' }], dots: [{ x: p.S, y: g[p.greek], label: fmt(g[p.greek], 3) }] }),
        note: CAP[p.greek],
      }
    },
  },
  deltaHedge: {
    controls: [num('n', 'Options / contracts held (signed)', -50, 200, 1), num('delta', 'Per-option delta', -1, 1, 0.01)],
    compute(p) {
      const pos = p.n * p.delta * (p.mult || 1), hedge = -pos
      return {
        readouts: [['Position delta', nice(pos, 2)], ['Hedge', hedge > 0 ? `buy ${nice(hedge, 2)} shares` : hedge < 0 ? `sell ${nice(-hedge, 2)} shares` : 'none']],
        chart: bars([{ label: 'Book', value: pos, accent: true }, { label: 'Hedge', value: hedge }, { label: 'After hedge', value: 0 }], { fmt: x => nice(x, 0) }),
        note: `Share delta = n × Δ${p.mult > 1 ? ' × ' + p.mult : ''}, then trade the opposite in stock. Move the delta without touching the size: that is what gamma does between rebalances.`,
      }
    },
  },
}
