// Tradermath Course — the explanation under each live simulator.
// For every simulator type: the idea in plain words, the formula, what the current numbers say (recomputed
// on every move), a few one-click experiments, and how to say it in an interview.
// Text is Markdown with $…$ / $$…$$ maths (rendered with KaTeX by the panel).
import { bs, carryF, nice, fmt } from './math.js'

const pct = v => v / 100
const R = String.raw
const carryTex = p => p.mode === 'lin' ? R`F = S\,\bigl(1 + (r-q)\,T\bigr)` : R`F = S\,e^{(r-q)\,T}`
const ptsOf = () => 2 // 8.14: the same rounding as the readouts

export const EXPLAIN = {
  // ───────────────────────── futures & carry ─────────────────────────
  basis: p => {
    const F = carryF(p.S, pct(p.carry), p.tau, p.mode), gap = F - p.S, perTenth = p.S * pct(p.carry) * 0.1
    return {
      idea: 'A future is spot carried forward to delivery. The gap between the two, the **basis**, is the carry that is still to run. As delivery gets closer there is less carry left, so the basis shrinks and is exactly zero on delivery day. That is **convergence**.',
      formula: R`$$${carryTex(p).replace('T', R`\tau`).replace('T', R`\tau`)}, \qquad \text{basis} = ${p.sign === 'F-S' ? 'F - S' : 'S - F'}$$`,
      read: [
        `With **${nice(p.tau, 2)} yr** to delivery and net carry **${nice(p.carry, 2)}%**, the future is **${nice(F, ptsOf(p))}**, ${gap >= 0 ? 'above' : 'below'} spot by **${nice(Math.abs(gap), ptsOf(p))}** points.`,
        gap > 0 ? 'Future above spot: positive carry, **contango**. Financing costs more than the asset yields.' : gap < 0 ? 'Future below spot: negative carry, **backwardation**. The asset yields more than it costs to finance.' : 'Future equals spot: no carry left (or zero net carry).',
        `Every 0.1 yr of time is worth about **${nice(Math.abs(perTenth), 1)}** points of basis at this carry.`,
      ],
      tries: [['Halve the time to delivery', { tau: p.tau / 2 }], ['Delivery day (τ = 0)', { tau: 0 }], ['Make carry negative (−3%)', { carry: -3 }]],
      interview: '“Why does the basis go to zero?” At delivery you can buy spot and deliver it against the future, so any gap would be a free profit. Before that, the gap is only the remaining carry.',
    }
  },
  carryLegs: p => {
    const fin = p.S * pct(p.r) * p.T, div = p.S * pct(p.q) * p.T
    return {
      idea: 'The cost of carry has two legs. To hold the asset you tie up money and pay **financing** at r. While you hold it you receive the **dividends** at q. The future prices in the difference, so it sits above spot when financing is larger and below spot when the yield is larger.',
      formula: R`$$F - S \;\approx\; \underbrace{S\,r\,T}_{\text{financing}} \;-\; \underbrace{S\,q\,T}_{\text{dividends}} \;=\; S\,(r-q)\,T$$`,
      read: [
        `Financing: $${nice(p.S)} \\times ${nice(p.r, 2)}\\% \\times ${nice(p.T, 2)} = ${nice(fin, 1)}$ points paid.`,
        `Dividends: $${nice(p.S)} \\times ${nice(p.q, 2)}\\% \\times ${nice(p.T, 2)} = ${nice(div, 1)}$ points received.`,
        `Net carry **${nice(fin - div, 1)}** points, so the future is ${fin > div ? 'above' : fin < div ? 'below' : 'equal to'} spot.`,
      ],
      tries: [['No dividends (q = 0)', { q: 0 }], ['Yield equals financing (q = r)', { q: p.r }], ['Double the time (T = 2)', { T: 2 }]],
      interview: 'Decompose the basis out loud: “I pay r on the money tied up, I receive q from holding the stock, and the future prices in the difference.” Interviewers want both legs named.',
    }
  },
  fairValue: p => {
    const net = p.r + (p.c || 0) - (p.y || 0) - (p.q || 0), F = carryF(p.S, pct(net), p.T, p.mode)
    const parts = [`r ${nice(p.r, 2)}%`, 'c' in p ? `+ storage ${nice(p.c, 2)}%` : '', 'y' in p ? `− yield ${nice(p.y, 2)}%` : '', 'q' in p ? `− dividends ${nice(p.q, 2)}%` : ''].filter(Boolean).join(' ')
    return {
      idea: 'Fair value is what it costs to own the asset today and carry it to delivery. **Financing** and **storage** add to that cost. **Dividends** and the **convenience yield** (the value of having the physical good on hand) take away from it. A future is not a forecast of where the price is going; it is spot plus the net cost of carrying it.',
      formula: p.mode === 'lin' ? R`$$F = S\,\bigl(1 + (r + c - y - q)\,T\bigr)$$` : R`$$F = S\,e^{(r + c - y - q)\,T}$$`,
      read: [
        `Net carry = ${parts} = **${nice(net, 2)}%**.`,
        `Fair value at T = ${nice(p.T, 2)} yr is **${nice(F, ptsOf(p))}**, ${F >= p.S ? 'above' : 'below'} spot by ${nice(Math.abs(F - p.S), ptsOf(p))}.`,
        net < 0 ? 'The yield terms win, so the curve slopes down: **backwardation**.' : 'The cost terms win, so the curve slopes up: **contango**.',
      ],
      tries: [['Expensive storage (c = 5%)', { c: 5 }], ['Tight supply: yield 12%', { y: 12 }], ['Longest delivery (T = 2)', { T: 2 }]],
      interview: 'Commodity backwardation is usually a convenience-yield story: holders value having the physical good now, so they will not lend it out cheaply.',
    }
  },
  reverseCC: p => {
    const fair = carryF(p.S, pct(p.r - p.q), p.T, p.mode)
    return {
      idea: 'When the future trades **below** fair value: buy the cheap future, short the basket, and invest the cash from the short. At delivery you take the basket under the future and use it to close the short. The cash leg earns r and the short pays away the dividends. What is left over is the discount, locked in on day one.',
      formula: R`$$\text{profit} = F_{\text{fair}} - F_{\text{quoted}}, \qquad F_{\text{fair}} = ${carryTex(p).slice(4)}$$`,
      read: [
        `Fair value **${nice(fair, ptsOf(p))}**, the future trades at **${nice(fair - p.disc, ptsOf(p))}**.`,
        `Cash from the short earns $${nice(p.S)} \\times ${nice(p.r, 2)}\\% \\times ${nice(p.T, 2)} = ${nice(p.S * pct(p.r) * p.T, 1)}$; dividends owed on the short cost ${nice(p.S * pct(p.q) * p.T, 1)}.`,
        p.disc > 0 ? `Locked profit: **${nice(p.disc)}** per unit, whatever spot does.` : 'No discount: the trade is flat. There is nothing to lock.',
      ],
      tries: [['Remove the discount', { disc: 0 }], ['Big discount (10)', { disc: 10 }], ['No dividends (q = 0)', { q: 0 }]],
      interview: 'Mention the frictions: borrow cost and availability on the short, and the rate you actually earn on the proceeds. They are why the lower arbitrage bound is softer than the upper one.',
    }
  },
  curve: p => {
    const F = [0.25, 0.5, 0.75, 1].map(t => carryF(p.S, pct(p.carry), t, p.mode))
    return {
      idea: 'The futures curve lists the same spot carried to different delivery dates. A positive net carry tilts the curve **up**, which is contango. A negative one tilts it **down**, which is backwardation. Someone who holds a long position by rolling it lives on that slope.',
      formula: p.mode === 'lin' ? R`$$F(T) = S\,(1 + c\,T), \qquad \text{roll cost} = F(T_2) - F(T_1)$$` : R`$$F(T) = S\,e^{c\,T}, \qquad \text{roll cost} = F(T_2) - F(T_1)$$`,
      read: [
        `3mo **${nice(F[0], 1)}**, 12mo **${nice(F[3], 1)}**: the curve ${p.carry > 0 ? 'rises' : p.carry < 0 ? 'falls' : 'is flat'} by ${nice(Math.abs(F[3] - F[0]), 1)} over nine months.`,
        p.carry > 0 ? `Rolling a long from 3mo to 6mo **costs ${nice(F[1] - F[0], 1)}**: you sell the cheaper contract and buy the dearer one.` : p.carry < 0 ? `Rolling a long from 3mo to 6mo **earns ${nice(F[0] - F[1], 1)}**: you sell the dearer contract and buy the cheaper one.` : 'Flat curve: rolling costs nothing.',
      ],
      tries: [['Backwardation (−4%)', { carry: -4 }], ['Flat (0%)', { carry: 0 }], ['Steep contango (10%)', { carry: 10 }]],
      interview: '“Roll yield”: a long that keeps rolling futures in contango gives up the gap at every roll; in backwardation it collects it. That is why commodity index returns differ from spot returns.',
    }
  },
  hedgeSizer: p => {
    const notional = p.F * p.mult, n = p.beta * p.V / notional, nr = Math.round(n), resid = p.beta * p.V - nr * notional
    return {
      idea: 'To strip the market out of a stock book, sell enough index futures to offset its **beta-weighted** value. Beta scales the size up or down to match how strongly the book moves with the index.',
      formula: R`$$N = \frac{\beta\,V}{F \times m}$$`,
      read: [
        `One contract controls $${nice(p.F)} \\times ${nice(p.mult)} = ${nice(notional)}$ of index.`,
        `$N = ${nice(p.beta, 2)} \\times ${nice(p.V)} / ${nice(notional)} = **${nice(n, 2)}**$, so **sell ${nr}**.`,
        `Rounding leaves **${nice(resid, 0)}** of beta-weighted exposure unhedged (${resid >= 0 ? 'still long' : 'net short'}).`,
      ],
      tries: [['Beta 1', { beta: 1 }], ['High-beta book (1.5)', { beta: 1.5 }], ['Smaller contract (m = 50)', { mult: 50 }]],
      interview: 'State the formula, then the rounding residual. Then add that beta is an estimate and drifts over time, so the hedge is only as good as the beta.',
    }
  },
  cashCarry: p => {
    const fair = carryF(p.S, pct(p.carry), p.T, p.mode)
    return {
      idea: 'If the quoted future is **above** fair value: sell it, borrow to buy the basket, hold the basket to delivery and deliver it. If it is **below** fair, do the reverse. Either way both legs are held to expiry, so the mispricing at entry is the whole profit.',
      formula: R`$$\text{profit} = \bigl|F_{\text{quoted}} - F_{\text{fair}}\bigr|, \qquad F_{\text{fair}} = ${carryTex(p).slice(4)}$$`,
      read: [
        `Fair **${nice(fair, ptsOf(p))}**, quoted **${nice(fair + p.mis, ptsOf(p))}**.`,
        p.mis > 0 ? `Future rich by ${nice(p.mis)}: **sell the future, buy the basket**, carry it to delivery.` : p.mis < 0 ? `Future cheap by ${nice(-p.mis)}: **buy the future, short the basket**, invest the proceeds.` : 'Future at fair: no trade.',
      ],
      tries: [['At fair (0)', { mis: 0 }], ['Cheap future (−8)', { mis: -8 }], ['Long dated (T = 2)', { T: 2 }]],
      interview: 'Spell out all four legs and when the cash moves: borrow at r, buy the basket, receive the dividends, deliver at expiry. Then say the profit was known on day one.',
    }
  },
  calendar: p => {
    const n = carryF(p.S, pct(p.carry), p.near / 12, p.mode), f = carryF(p.S, pct(p.carry), p.far / 12, p.mode)
    return {
      idea: 'A calendar spread is long one expiry and short another. Both legs carry off the same spot, so the spread is the **carry over the gap** between the two dates. It trades rates minus dividends, not the level of the index.',
      formula: R`$$F_{\text{far}} - F_{\text{near}} \;\approx\; S\,(r-q)\,(T_{\text{far}} - T_{\text{near}})$$`,
      read: [
        `Near (${p.near}mo) **${nice(n, ptsOf(p))}**, far (${p.far}mo) **${nice(f, ptsOf(p))}**, spread **${nice(f - n, ptsOf(p))}**.`,
        `That is about **${nice((f - n) / Math.max(1, p.far - p.near), 2)}** points of carry per month of gap.`,
        p.far <= p.near ? 'Note: “far” is not later than “near”, so the spread is reversed.' : 'Move spot and the spread barely changes. Move carry and it changes straight away.',
      ],
      tries: [['Negative carry (−2%)', { carry: -2 }], ['Wider gap (far 24mo)', { far: 24 }], ['Spot +20%', { S: p.S * 1.2 }]],
      interview: '“What does a calendar spread trade?” The financing rate minus the dividend yield over the gap. A dividend surprise or a rate move shows up here first.',
    }
  },
  futEtf: p => ({
    idea: 'An index future and an ETF on the same index are **one basket with two prices**. If the future strays from its carry fair value against the ETF, sell the dear one, buy the cheap one, and hold both to delivery.',
    formula: R`$$\text{profit per contract} = \bigl|F_{\text{quoted}} - F_{\text{fair}}\bigr| \times m$$`,
    read: [
      `Mispricing **${nice(p.mis, 2)}** × multiplier **${nice(p.mult)}** = **${nice(Math.abs(p.mis) * p.mult)}** per contract.`,
      p.mis > 0 ? `Sell 1 future, buy ${nice(p.mult)} ETF units.` : p.mis < 0 ? `Buy 1 future, short ${nice(p.mult)} ETF units and invest the proceeds.` : 'No mispricing, no trade.',
    ],
    tries: [['Cheap future (−4)', { mis: -4 }], ['Bigger multiplier (100)', { mult: 100 }], ['Fair (0)', { mis: 0 }]],
    interview: 'Point out that the ETF has its own carry: its expense ratio and the dividends it passes on change the fair value you should compare against.',
  }),
  futQuote: p => {
    const F = carryF(p.S, pct(p.carry), p.T, p.mode)
    return {
      idea: 'A futures market maker quotes around **carry fair value**, not around spot or the last trade. Any fill is hedged straight away in the basket, so the edge is the profit and the carry model is the anchor.',
      formula: R`$$\text{bid} = F - e,\quad \text{ask} = F + e,\qquad ${carryTex(p)}$$`,
      read: [
        `Fair **${nice(F, 2)}** (${nice(F - p.S, 2)} over spot), quote **${nice(F - p.e, 2)} / ${nice(F + p.e, 2)}**, width ${nice(2 * p.e, 2)}.`,
        `If spot ticks up 1 point, fair moves by about **${nice(F / p.S, 4)}**, so the whole quote moves with it.`,
      ],
      tries: [['Tight edge (0.5)', { e: 0.5 }], ['Zero carry', { carry: 0 }], ['Long dated (T = 2)', { T: 2 }]],
      interview: 'Say the fair value first, then the edge, then the quote. And say it is re-priced from fair every time spot moves.',
    }
  },
  quote: p => ({
    idea: 'A two-sided quote is your fair value with an edge on each side: you buy below fair and sell above it. The edge pays for the risk of being picked off and of holding inventory.',
    formula: R`$$\text{bid} = F - e, \qquad \text{ask} = F + e, \qquad \text{width} = 2e$$`,
    read: [`Quote **${fmt(p.F - p.e)} / ${fmt(p.F + p.e)}**: the edge is ${nice(p.e / p.F * 100, 2)}% of fair on each side.`],
    tries: [['No edge', { e: 0 }], ['Double the edge', { e: p.e * 2 }]],
    interview: 'Widen when you are less sure of fair value or when you already hold inventory. Skew the quote (not just its width) to work inventory off.',
  }),

  // ───────────────────────── ETFs ─────────────────────────
  nav: p => {
    const sh = p.shares || [10, 8, 5], A = [p.p0, p.p1, p.p2].reduce((a, x, i) => a + x * sh[i], 0)
    return {
      idea: 'NAV is what one ETF share is worth on paper: the fund’s assets, minus its liabilities, divided by the shares outstanding. A market maker quotes the ETF around the live NAV (the iNAV).',
      formula: R`$$\text{NAV} = \frac{A - L}{N}, \qquad A = \sum_i P_i \times \text{shares}_i$$`,
      read: [`Assets **${nice(A)}**, liabilities **${nice(p.L)}**, shares **${nice(p.N)}**, so NAV = **${nice((A - p.L) / p.N, 2)}**.`],
      tries: [['AAA up 10%', { p0: p.p0 * 1.1 }], ['Add liabilities (20)', { L: 20 }], ['Double the shares', { N: p.N * 2 }]],
      interview: 'The ETF price hugs NAV because of creation and redemption. Name who does it (the authorised participants) and in which direction.',
    }
  },
  creationUnit: p => {
    const tot = p.c0 + p.c1 + p.c2
    return {
      idea: 'One ETF unit is a scaled copy of the whole basket. Each stock contributes its market cap divided by the index ratio, so the unit’s fair value is the basket’s total cap divided by the ratio.',
      formula: R`$$\text{fair per unit} = \frac{\sum \text{mcap}_i}{\text{ratio}}$$`,
      read: [`Basket **${nice(tot)}** ÷ ratio **${nice(p.ratio)}** = **${nice(tot / p.ratio, 2)}** per unit.`],
      tries: [['Ratio 10', { ratio: 10 }], ['AAA doubles', { c0: p.c0 * 2 }], ['CCC goes to zero', { c2: 0 }]],
      interview: 'Be quick with the ratio: “a 1% move in the basket is a 1% move in the unit, and in points that is Δcap / ratio”.',
    }
  },
  premium: p => {
    const g = p.price - p.fair
    return {
      idea: 'When the ETF trades away from fair value, authorised participants close the gap. At a **premium** they buy the basket, create new ETF units and sell them. At a **discount** they buy the ETF, redeem it for the basket and sell the stocks.',
      formula: R`$$\text{premium} = P - \text{NAV}, \qquad \% = \frac{P - \text{NAV}}{\text{NAV}}$$`,
      read: [g > 0 ? `ETF rich by **${nice(g)}** (${nice(g / p.fair * 100, 2)}%): create and sell.` : g < 0 ? `ETF cheap by **${nice(-g)}** (${nice(-g / p.fair * 100, 2)}%): buy and redeem.` : 'At fair: no arbitrage.'],
      tries: [['Premium of 5', { price: p.fair + 5 }], ['Discount of 5', { price: p.fair - 5 }], ['At fair', { price: p.fair }]],
      interview: 'Always give the direction of the flow: a premium means creations, which add ETF shares; a discount means redemptions, which remove them.',
    }
  },
  gapTrade: p => {
    const gross = Math.abs(p.price - p.fair), net = gross - p.cost
    return {
      idea: 'A visible gap is only a trade if it is bigger than what it costs to capture: the basket’s bid-ask spread, fees, and the risk of the legs not filling together (legging risk).',
      formula: R`$$\text{net} = \bigl|P - \text{iNAV}\bigr| - \text{cost}$$`,
      read: [`Gross **${nice(gross, 2)}** − cost **${fmt(p.cost)}** = net **${fmt(net)}** per unit: ${net > 0 ? '**a trade**' : '**not a trade**'}.`],
      tries: [['Cheap to capture (0.5)', { cost: 0.5 }], ['Expensive (5)', { cost: 5 }], ['Tiny gap (1)', { price: p.fair + 1 }]],
      interview: 'If a gap is still on the screen, assume someone has already priced it. Ask yourself what cost you are missing before calling it free money.',
    }
  },
  stockMap: p => ({
    idea: 'Each stock is held by the total ETF (TW) and by exactly **one** sub-ETF (LC, MC or SC). Those two handles on the same stock are what make cross-instrument hedging possible.',
    formula: R`$$\text{stock} \in \text{TW} \;\text{and exactly one of}\; \{\text{LC}, \text{MC}, \text{SC}\}$$`,
    read: [`**${p.sel}** sits in TW and in its own sub-ETF. Nothing else moves when it moves.`],
    tries: [['AAPL', { sel: 'AAPL' }], ['GPRO', { sel: 'GPRO' }], ['DECK', { sel: 'DECK' }]],
    interview: 'Map before you trade: which instruments hold the name tells you which hedges exist.',
  }),
  exposure: p => {
    const r = { TW: 10, LC: 9, MC: 5, SC: 2 }, k = p.units / r[p.sub]
    return {
      idea: 'Being long a sub-ETF means being long every stock in it. Selling the total ETF removes those names but leaves you **short every other name** in TW. Buying the other sub-ETFs as well gives back those names, so every stock nets to zero: the **perfect hedge**.',
      formula: R`$$k = \frac{\text{units}}{\text{ratio}_{\text{sub}}}, \qquad \text{TW leg} = -10\,k, \qquad \text{other sub-ETF } g\text{: } +\text{ratio}_g\,k$$`,
      read: [
        `Long **${nice(p.units)}** ${p.sub} units, so $k = ${nice(p.units)}/${r[p.sub]} = ${nice(k, 2)}$.`,
        p.hedge === 'none' ? 'No hedge: you are long every stock in the sub-ETF.' : p.hedge === 'tw' ? `Sell ${nice(10 * k, 1)} TW: your own names are flat, but you are now short the other sub-ETFs’ names.` : `Sell ${nice(10 * k, 1)} TW and buy the other sub-ETFs at ratio × k: every stock nets to zero.`,
      ],
      tries: [['No hedge', { hedge: 'none' }], ['Total ETF only', { hedge: 'tw' }], ['Full hedge', { hedge: 'full' }]],
      interview: 'Work in k (position over its ratio) and you will never get lost: each leg is its ratio times k with the right sign.',
    }
  },
  propagation: p => {
    const d = p.cap * (p.mult - 1)
    return {
      idea: 'When one stock moves, only the ETFs that hold it move, each by the change in its market cap divided by that ETF’s ratio.',
      formula: R`$$\Delta \text{ETF} = \frac{\Delta \text{mcap}}{\text{ratio}}$$`,
      read: p.mode === 'flat' ? ['In hold-flat mode the rest of the MC basket has to fall by exactly the stock’s gain for MC to stay unchanged.'] : [`Cap change **${nice(d)}**: TW moves ${nice(d / 10, 2)}, MC moves ${nice(d / 5, 2)}; LC and SC do not move.`],
      tries: [['Stock doubles (×2)', { mult: 2 }], ['Stock halves (×0.5)', { mult: 0.5 }], ['Hold MC flat', { mode: 'flat' }]],
      interview: 'Say which instruments move and by how much before you say what you would trade.',
    }
  },
  limiting: p => {
    const L = [['TW', p.tw / 10], ['LC', p.lc / 9], ['MC', p.mc / 5]], m = L.reduce((a, b) => (b[1] < a[1] ? b : a))
    return {
      idea: 'To quote the SC ETF you need hedge liquidity in every other leg. Your size is capped by the leg with the least depth **relative to its ratio**, not the one with the least raw depth.',
      formula: R`$$\text{max SC} = 2 \times \min\!\left(\frac{\text{TW}}{10}, \frac{\text{LC}}{9}, \frac{\text{MC}}{5}\right)$$`,
      read: [`Binding leg **${m[0]}** at ${nice(m[1], 2)}, so the most you can quote is **${nice(m[1] * 2, 2)}** SC.`],
      tries: [['Thin LC (200)', { lc: 200 }], ['Thin MC (100)', { mc: 100 }], ['Deep TW (1000)', { tw: 1000 }]],
      interview: 'The binding constraint is a ratio question. Divide each depth by its ratio before you compare.',
    }
  },
  quotePrice: p => ({
    idea: 'Your quote is fair value adjusted by what the hedge will cost or earn. If the hedge legs fill worse than fair, that cost pushes your quote **outside** fair; if they fill better, you can quote **inside**.',
    formula: R`$$\text{ask} = \text{fair} - \text{hedge P\&L}, \qquad \text{bid} = \text{fair} + \text{hedge P\&L}$$`,
    read: [`Selling SC means buying 5 TW, selling 4.5 LC and selling 2.5 MC. Each leg’s fill against fair, times its size, adds up to the hedge P&L.`],
    tries: [['TW fills 0.02 worse', { tw: 0.02 }], ['All legs at fair', { tw: 0, lc: 0, mc: 0 }], ['Switch to the bid', { side: 'bid' }]],
    interview: 'Size does not change the quote here: the hedge P&L is per unit. Say that explicitly.',
  }),
  idioArb: p => ({
    idea: 'A stock-specific move changes MC’s fair value by move / 5. If the MC book has not updated yet, trade against the stale book, hedge the market move with TW, and unwind the stock in its own market.',
    formula: R`$$\text{edge per unit} = \frac{|\Delta \text{mcap}|}{5}, \qquad \text{gross} = \text{edge} \times \text{units}$$`,
    read: [`Edge **${nice(Math.abs(p.move) / 5, 2)}** per unit × **${nice(p.units)}** units = **${nice(Math.abs(p.move) / 5 * p.units)}** gross.`],
    tries: [['Bigger move (+20)', { move: 20 }], ['Down move (−10)', { move: -10 }], ['More units (400)', { units: 400 }]],
    interview: 'Mention why the edge is not free: the TW hedge and the stock unwind cost spread, and the stale book can update before you fill.',
  }),

  // ───────────────────────── options ─────────────────────────
  payoff: p => ({
    idea: 'At expiry an option is worth only what it pays out. A call pays S_T − K above the strike and nothing below it; a put is the mirror image. The kink sits at the strike.',
    formula: p.type === 'call' ? R`$$\text{call payoff} = \max(S_T - K,\, 0)$$` : R`$$\text{put payoff} = \max(K - S_T,\, 0)$$`,
    read: [`K = ${nice(p.K)}, S_T = ${nice(p.ST)}: payoff **${nice(p.type === 'call' ? Math.max(p.ST - p.K, 0) : Math.max(p.K - p.ST, 0))}**.`],
    tries: [['Switch to the put', { type: p.type === 'call' ? 'put' : 'call' }], ['Finish at the strike', { ST: p.K }], ['20 in the money', { ST: p.type === 'call' ? p.K + 20 : p.K - 20 }]],
    interview: 'Draw the hockey stick and label it: slope 0 on one side, slope 1 (or −1) on the other, kink at K.',
  }),
  intrinsic: p => {
    const iv = Math.max(p.S - p.K, 0)
    return {
      idea: 'A premium has two parts: **intrinsic value**, what the option pays if exercised now, and **time value**, what you pay for the chance of more. Out of the money, all of it is time value.',
      formula: R`$$\text{premium} = \underbrace{\max(S - K, 0)}_{\text{intrinsic}} + \text{time value}$$`,
      read: [`Intrinsic **${nice(iv)}** + time value **${nice(p.TV)}** = premium **${nice(iv + p.TV)}** (${p.S > p.K ? 'in' : p.S === p.K ? 'at' : 'out of'} the money).`],
      tries: [['At the money', { S: p.K }], ['Out of the money', { S: p.K - 10 }], ['No time left (TV = 0)', { TV: 0 }]],
      interview: 'Time value is largest at the money and decays towards expiry. Say both in one breath.',
    }
  },
  parity: p => {
    const fair = p.P + p.S - p.K
    return {
      idea: 'A call minus a put with the same strike is a forward. So once you know the put, the stock and the strike, the call price is fixed. If the market call is away from that, you can lock in the difference.',
      formula: R`$$C - P = S - K e^{-rT} \;\xrightarrow{\;r=0\;}\; C - P = S - K$$`,
      read: [`Parity call = $${nice(p.P, 2)} + ${nice(p.S)} - ${nice(p.K)} = **${nice(fair, 2)}**$; the market shows **${nice(p.C, 2)}**, edge **${nice(p.C - fair, 2)}**.`],
      tries: [['Call 1 rich', { C: fair + 1 }], ['Call 1 cheap', { C: Math.max(0, fair - 1) }], ['Make it fair', { C: fair }]],
      interview: 'Always say the three legs of the conversion or reversal. Then say what would make it not free: borrow costs, dividends, and early exercise on American options.',
    }
  },
  vertical: p => {
    const debit = p.c1 - p.c2, w = p.K2 - p.K1
    return {
      idea: 'A bull call spread buys the lower-strike call and sells the higher-strike call. The call you sell pays for part of the one you buy, so the trade is cheaper, but your upside stops at K2. It is a bounded bet: the maximum loss and maximum profit are both known when you put it on.',
      formula: R`$$\text{debit} = c_1 - c_2,\quad \text{max profit} = (K_2 - K_1) - \text{debit},\quad \text{BE} = K_1 + \text{debit}$$`,
      read: [
        `Debit $${fmt(p.c1)} - ${fmt(p.c2)} = **${fmt(debit)}**$; width ${nice(w)}.`,
        `Max profit **${fmt(w - debit)}** above ${nice(p.K2)}, max loss **${fmt(debit)}** below ${nice(p.K1)}, breakeven **${fmt(p.K1 + debit)}**.`,
        `Reward-to-risk **${nice((w - debit) / Math.max(debit, 1e-9), 2)} : 1**.`,
      ],
      tries: [['Wider (K2 = 120, c2 = 1)', { K2: 120, c2: 1 }], ['Narrow (K2 = 105, c2 = 4)', { K2: 105, c2: 4 }], ['Free spread (c2 = c1)', { c2: p.c1 }]],
      interview: 'Price it out loud: “I pay debit, I can make width minus debit, I break even at K1 plus debit.” Interviewers want those three numbers.',
    }
  },
  straddle: p => ({
    idea: 'A long straddle is a call plus a put at the same strike. It makes money if the price moves far enough **in either direction**: you are betting on movement, not on direction. You are long volatility.',
    formula: R`$$\text{BE} = K \pm \text{premium}, \qquad \text{P\&L} = |S_T - K| - \text{premium}$$`,
    read: [`Paid **${nice(p.prem)}**: you need spot below **${nice(p.K - p.prem)}** or above **${nice(p.K + p.prem)}** at expiry to profit.`],
    tries: [['Cheaper straddle (5)', { prem: 5 }], ['Expensive (20)', { prem: 20 }]],
    interview: 'Compare the premium with the move you expect: a straddle wins only if the realised move is bigger than what you paid.',
  }),
  straddleRule: p => {
    const st = 0.8 * p.S * pct(p.sigma) * Math.sqrt(p.T), ex = 2 * bs('call', p.S, p.S, pct(p.sigma), p.T).price
    return {
      idea: 'A quick mental-maths rule: an at-the-money straddle costs about 0.8 × S × σ × √T. Each leg is about half of that. The 0.8 is √(2/π), the expected absolute size of a standard normal move.',
      formula: R`$$\text{straddle} \approx \sqrt{\tfrac{2}{\pi}}\; S\,\sigma\sqrt{T} \approx 0.8\,S\,\sigma\sqrt{T}$$`,
      read: [`$0.8 \\times ${nice(p.S)} \\times ${nice(p.sigma)}\\% \\times \\sqrt{${p.T}} = **${nice(st, 2)}**$; exact Black–Scholes straddle (r = 0) **${nice(ex, 2)}**.`],
      tries: [['Vol 40%', { sigma: 40 }], ['One year', { T: 1 }], ['Spot 200', { S: 200 }]],
      interview: 'Do it in your head: √T first (√0.25 = 0.5), then 0.8 × S × σ. Say “roughly” and give the per-leg number too.',
    }
  },
  binomial: p => {
    const cu = Math.max(p.Su - p.K, 0), cd = Math.max(p.Sd - p.K, 0), D = (cu - cd) / (p.Su - p.Sd), g = Math.exp(pct(p.r) * p.dt), B = (cd - D * p.Sd) / g
    return {
      idea: 'In a one-step tree you can copy the option exactly with Δ shares plus B in cash. If the copy pays the same in both states, it must cost the same today. The real probability of an up move never enters the price.',
      formula: R`$$\Delta = \frac{c_u - c_d}{S_u - S_d}, \qquad B = \frac{c_d - \Delta S_d}{e^{r\Delta t}}, \qquad C = \Delta S + B$$`,
      read: [
        `Δ = (${nice(cu)} − ${nice(cd)}) / (${nice(p.Su)} − ${nice(p.Sd)}) = **${fmt(D, 3)}**; B = **${nice(B, 2)}**.`,
        `Call = ${fmt(D, 3)} × ${nice(p.S)} + (${nice(B, 2)}) = **${nice(D * p.S + B, 3)}**.`,
      ],
      tries: [['Zero rate', { r: 0 }], ['Strike above S_u', { K: p.Su + 5 }], ['Wider tree (S_u 130, S_d 70)', { Su: 130, Sd: 70 }]],
      interview: 'Lead with replication, not probabilities: “I can build this payoff from stock and cash, so its price is the cost of that portfolio.”',
    }
  },
  greeks: p => {
    const g = bs(p.type, p.S, p.K, pct(p.sigma), p.T, pct(p.r))
    const F = { delta: R`$$\Delta_{\text{call}} = N(d_1),\qquad \Delta_{\text{put}} = N(d_1) - 1$$`, gamma: R`$$\Gamma = \frac{\varphi(d_1)}{S\,\sigma\sqrt{T}}$$`, theta: R`$$\Theta \approx -\frac{S\,\varphi(d_1)\,\sigma}{2\sqrt{T}} \mp r K e^{-rT} N(\pm d_2) \quad (\text{per year; shown per day})$$`, vega: R`$$\mathcal{V} = S\,\varphi(d_1)\sqrt{T} \quad (\text{shown per vol point})$$`, rho: R`$$\rho_{\text{call}} = K\,T\,e^{-rT}N(d_2) \quad (\text{shown per rate point})$$`}
    const MEAN = {
      delta: `Delta **${fmt(g.delta, 3)}**: the option moves about ${fmt(Math.abs(g.delta), 2)} per 1 move in spot; hedge with **${fmt(-g.delta, 2)}** shares per option.`,
      gamma: `Gamma **${fmt(g.gamma, 4)}**: after a 1-point move, delta changes by ${fmt(g.gamma, 4)}. After a 5-point move, by about ${fmt(g.gamma * 5, 3)}.`,
      theta: `Theta **${fmt(g.theta, 3)}** per day: holding this option overnight costs about ${fmt(Math.abs(g.theta), 3)} if nothing else moves.`,
      vega: `Vega **${fmt(g.vega, 3)}**: a 1-point rise in implied vol adds about ${fmt(g.vega, 3)} to the price.`,
      rho: `Rho **${fmt(g.rho, 3)}**: a 1-point rise in rates changes the price by about ${fmt(g.rho, 3)}.`,
    }
    return {
      idea: { delta: 'Delta is the hedge ratio: how much the option moves per unit of spot, and roughly the chance of finishing in the money.', gamma: 'Gamma is how fast delta changes. It peaks at the money and jumps as expiry approaches. That is what you are re-hedging against.', theta: 'Theta is the value lost per day. It is negative for anything you are long, and it is the rent you pay for gamma.', vega: 'Vega is the sensitivity to implied volatility. It is largest at the money and for longer expiries.', rho: 'Rho is the sensitivity to the interest rate. It is small for short-dated options and material for long-dated ones.' }[p.greek],
      formula: F[p.greek],
      read: [`${p.type === 'call' ? 'Call' : 'Put'} K ${nice(p.K)}, S ${nice(p.S)}, σ ${nice(p.sigma)}%, T ${nice(p.T, 2)} yr: price **${fmt(g.price)}**.`, MEAN[p.greek]],
      tries: p.greek === 'gamma' ? [['A week to expiry (T = 0.02)', { T: 0.02 }], ['Spot at the strike', { S: p.K }], ['High vol (50%)', { sigma: 50 }]]
        : [['Show gamma', { greek: 'gamma' }], ['Spot at the strike', { S: p.K }], ['Near expiry (T = 0.05)', { T: 0.05 }]],
      interview: 'Tie the Greeks together: long gamma means paying theta; gamma and vega are both largest at the money; delta moves by gamma times the spot move.',
    }
  },
  deltaHedge: p => {
    const pos = p.n * p.delta * (p.mult || 1)
    return {
      idea: 'To neutralise an option book, add up its delta in shares and trade the opposite in stock. Delta then drifts as spot moves (that is gamma), so the hedge needs re-balancing.',
      formula: R`$$\text{share delta} = n \times \Delta \times m, \qquad \text{hedge} = -\,\text{share delta}$$`,
      read: [`${nice(p.n)} × ${fmt(p.delta, 2)}${p.mult > 1 ? ' × ' + p.mult : ''} = **${nice(pos, 2)}** shares of delta, so **${pos > 0 ? 'sell' : 'buy'} ${nice(Math.abs(pos), 2)}** shares.`],
      tries: [['Deeper in the money (Δ 0.8)', { delta: 0.8 }], ['Short options (n = −50)', { n: -50 }], ['Put-like delta (−0.4)', { delta: -0.4 }]],
      interview: 'After the hedge, say what happens next: a spot move changes delta by gamma, and you re-hedge. Long gamma buys low and sells high when it re-hedges; short gamma does the opposite.',
    }
  },
}
