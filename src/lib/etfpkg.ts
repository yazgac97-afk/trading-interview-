// ETF package arithmetic, separate from the screen so it can be tested against fixed quotes.
// A package trades `units` of the ETF against `units` of every component (weights 1), all at once, at the
// executable side of every quote: buy at the ask, sell at the bid. Costs, slippage and extra cash are zero
// unless given. Prices are in dollars; results are in cents internally to avoid float drift.
export interface Px { tk: string; bid: number; ask: number }
export interface EtfQuote { tk: string; bid: number; ask: number; stocks: Px[] }
export type Dir = 'buyETF' | 'sellETF';
export interface Leg { tk: string; side: 'buy' | 'sell'; px: number; qty: number; cash: number }
export interface Pkg { dir: Dir; legs: Leg[]; gross: number; cost: number; net: number; basketBid: number; basketAsk: number }
const c = (x: number) => Math.round(x * 100);   // dollars → cents
const d = (x: number) => x / 100;               // cents → dollars

export function basket(qq: EtfQuote) {
  return { bid: d(qq.stocks.reduce((s, x) => s + c(x.bid), 0)), ask: d(qq.stocks.reduce((s, x) => s + c(x.ask), 0)) };
}
/** Legs, cash flows and gross result of one package. Positive cash = money received. */
export function packageCash(qq: EtfQuote, dir: Dir, units = 100, cost = 0): Pkg {
  const legs: Leg[] = [];
  if (dir === 'buyETF') {
    legs.push({ tk: qq.tk, side: 'buy', px: qq.ask, qty: units, cash: -d(c(qq.ask) * units) });
    for (const s of qq.stocks) legs.push({ tk: s.tk, side: 'sell', px: s.bid, qty: units, cash: d(c(s.bid) * units) });
  } else {
    legs.push({ tk: qq.tk, side: 'sell', px: qq.bid, qty: units, cash: d(c(qq.bid) * units) });
    for (const s of qq.stocks) legs.push({ tk: s.tk, side: 'buy', px: s.ask, qty: units, cash: -d(c(s.ask) * units) });
  }
  const gross = d(legs.reduce((s, l) => s + Math.round(l.cash * 100), 0));
  const b = basket(qq);
  return { dir, legs, gross, cost, net: d(Math.round(gross * 100) - Math.round(cost * 100)), basketBid: b.bid, basketAsk: b.ask };
}
