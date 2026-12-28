// Event library for the Probability Betting game. Every probability is computed by exact enumeration.
import { pick, round, sample, shuffle } from './util';

export type Cat = 'dice' | 'cards' | 'coins';
export interface Outcome { dice: [number, number]; cards: [number, number, number, number]; coins: [boolean, boolean, boolean] } // cards: r1,s1,r2,s2 (r 2..14)
export interface EventDef { id: string; cat: Cat; en: string; tr: string; test: (o: Outcome, aceHigh: boolean) => boolean }

const R = (r: number, aceHigh: boolean) => (r === 14 && !aceHigh ? 1 : r);
const isRedS = (s: number) => s === 1 || s === 2;
const face = (r: number) => r >= 11 && r <= 13;

function diceEvents(): EventDef[] {
  const ev: EventDef[] = [];
  for (const k of [5, 6, 7, 8, 9, 10]) ev.push({ id: `sum=${k}`, cat: 'dice', en: `Sum is exactly ${k}`, tr: `Toplam tam ${k}`, test: (o) => o.dice[0] + o.dice[1] === k });
  for (const k of [4, 8, 9, 10, 11]) ev.push({ id: `sum>=${k}`, cat: 'dice', en: `Sum is ${k} or more`, tr: `Toplam ${k} veya daha fazla`, test: (o) => o.dice[0] + o.dice[1] >= k });
  for (const k of [5, 6]) ev.push({ id: `sum<=${k}`, cat: 'dice', en: `Sum is ${k} or less`, tr: `Toplam ${k} veya daha az`, test: (o) => o.dice[0] + o.dice[1] <= k });
  ev.push(
    { id: 'botheven', cat: 'dice', en: 'Both dice are even', tr: 'İki zar da çift', test: (o) => o.dice[0] % 2 === 0 && o.dice[1] % 2 === 0 },
    { id: 'one6', cat: 'dice', en: 'At least one six', tr: 'En az bir altı', test: (o) => o.dice.includes(6) },
    { id: 'doubles', cat: 'dice', en: 'Doubles', tr: 'Çift gelme (aynı sayı)', test: (o) => o.dice[0] === o.dice[1] },
    { id: 'div3', cat: 'dice', en: 'Sum divisible by 3', tr: 'Toplam 3\'e bölünür', test: (o) => (o.dice[0] + o.dice[1]) % 3 === 0 },
    { id: 'prodeven', cat: 'dice', en: 'Product is even', tr: 'Çarpım çift', test: (o) => (o.dice[0] * o.dice[1]) % 2 === 0 },
    { id: 'one5+', cat: 'dice', en: 'At least one die is 5 or higher', tr: 'En az bir zar 5 veya üstü', test: (o) => Math.max(...o.dice) >= 5 },
    { id: 'diff2', cat: 'dice', en: 'Dice differ by 2 or more', tr: 'Zarlar arasında en az 2 fark', test: (o) => Math.abs(o.dice[0] - o.dice[1]) >= 2 },
    { id: 'sumodd', cat: 'dice', en: 'Sum is odd', tr: 'Toplam tek', test: (o) => (o.dice[0] + o.dice[1]) % 2 === 1 },
    { id: 'both<=3', cat: 'dice', en: 'Both dice show 3 or less', tr: 'İki zar da 3 veya altı', test: (o) => Math.max(...o.dice) <= 3 },
    { id: 'prime', cat: 'dice', en: 'Sum is prime', tr: 'Toplam asal', test: (o) => [2, 3, 5, 7, 11].includes(o.dice[0] + o.dice[1]) },
    { id: 'prod>12', cat: 'dice', en: 'Product is greater than 12', tr: 'Çarpım 12\'den büyük', test: (o) => o.dice[0] * o.dice[1] > 12 },
  );
  return ev;
}

function cardEvents(): EventDef[] {
  return [
    { id: 'bothblack', cat: 'cards', en: 'Both cards are black', tr: 'İki kart da siyah', test: (o) => !isRedS(o.cards[1]) && !isRedS(o.cards[3]) },
    { id: 'bothred', cat: 'cards', en: 'Both cards are red', tr: 'İki kart da kırmızı', test: (o) => isRedS(o.cards[1]) && isRedS(o.cards[3]) },
    { id: 'mixcol', cat: 'cards', en: 'One red and one black', tr: 'Bir kırmızı bir siyah', test: (o) => isRedS(o.cards[1]) !== isRedS(o.cards[3]) },
    { id: 'samesuit', cat: 'cards', en: 'Same suit', tr: 'Aynı renk grubu (suit)', test: (o) => o.cards[1] === o.cards[3] },
    { id: 'pair', cat: 'cards', en: 'A pair (same rank)', tr: 'Per (aynı değer)', test: (o) => o.cards[0] === o.cards[2] },
    { id: 'oneface', cat: 'cards', en: 'At least one face card (J, Q, K)', tr: 'En az bir resimli kart (J, Q, K)', test: (o) => face(o.cards[0]) || face(o.cards[2]) },
    { id: 'oneace', cat: 'cards', en: 'At least one ace', tr: 'En az bir as', test: (o) => o.cards[0] === 14 || o.cards[2] === 14 },
    { id: 'oneheart', cat: 'cards', en: 'At least one heart', tr: 'En az bir kupa', test: (o) => o.cards[1] === 1 || o.cards[3] === 1 },
    { id: 'bothhearts', cat: 'cards', en: 'Both cards are hearts', tr: 'İki kart da kupa', test: (o) => o.cards[1] === 1 && o.cards[3] === 1 },
    { id: 'both>10', cat: 'cards', en: 'Both cards are higher than 10', tr: 'İki kart da 10\'dan büyük', test: (o, a) => R(o.cards[0], a) > 10 && R(o.cards[2], a) > 10 },
    { id: 'sum>=20', cat: 'cards', en: 'Card values sum to 20 or more', tr: 'Kart değerleri toplamı 20 veya fazla', test: (o, a) => R(o.cards[0], a) + R(o.cards[2], a) >= 20 },
    { id: 'sum<=10', cat: 'cards', en: 'Card values sum to 10 or less', tr: 'Kart değerleri toplamı 10 veya az', test: (o, a) => R(o.cards[0], a) + R(o.cards[2], a) <= 10 },
    { id: 'firsthigher', cat: 'cards', en: 'Second card is higher than the first', tr: 'İkinci kart birinciden yüksek', test: (o, a) => R(o.cards[2], a) > R(o.cards[0], a) },
    { id: 'bothnum', cat: 'cards', en: 'Both are number cards (2–10)', tr: 'İkisi de sayı kartı (2–10)', test: (o) => o.cards[0] <= 10 && o.cards[2] <= 10 },
  ];
}

function coinEvents(): EventDef[] {
  const h = (o: Outcome) => o.coins.filter(Boolean).length;
  return [
    { id: '3h', cat: 'coins', en: 'All three heads', tr: 'Üçü de tura', test: (o) => h(o) === 3 },
    { id: '2h', cat: 'coins', en: 'Exactly two heads', tr: 'Tam iki tura', test: (o) => h(o) === 2 },
    { id: '1h', cat: 'coins', en: 'Exactly one head', tr: 'Tam bir tura', test: (o) => h(o) === 1 },
    { id: '>=2h', cat: 'coins', en: 'At least two heads', tr: 'En az iki tura', test: (o) => h(o) >= 2 },
    { id: '>=1t', cat: 'coins', en: 'At least one tail', tr: 'En az bir yazı', test: (o) => h(o) < 3 },
    { id: 'same', cat: 'coins', en: 'All three the same', tr: 'Üçü de aynı', test: (o) => h(o) === 0 || h(o) === 3 },
    { id: 'HxT', cat: 'coins', en: 'First is heads and last is tails', tr: 'İlki tura, sonuncusu yazı', test: (o) => o.coins[0] && !o.coins[2] },
    { id: 'noHH', cat: 'coins', en: 'No two heads in a row', tr: 'Art arda iki tura yok', test: (o) => !(o.coins[0] && o.coins[1]) && !(o.coins[1] && o.coins[2]) },
  ];
}

export const EVENTS: Record<Cat, EventDef[]> = { dice: diceEvents(), cards: cardEvents(), coins: coinEvents() };

/** 3.4.0: the events exactly as tradinginterview.com words them (archive runs 01–02); the game quotes only these. */
function siteEvents(): EventDef[] {
  const S = (o: Outcome) => o.dice[0] + o.dice[1]; const h = (o: Outcome) => o.coins.filter(Boolean).length;
  const even = (r: number, a: boolean) => R(r, a) % 2 === 0;
  return [
    { id: 's:sum>7', cat: 'dice', en: 'Sum of dice is greater than 7', tr: 'Zarların toplamı 7\'den büyük', test: (o) => S(o) > 7 },
    { id: 's:prime', cat: 'dice', en: 'Sum of dice is a prime number (2,3,5,7,11)', tr: 'Zarların toplamı asal sayı (2,3,5,7,11)', test: (o) => [2, 3, 5, 7, 11].includes(S(o)) },
    { id: 's:one5', cat: 'dice', en: 'At least one die is 5 or higher', tr: 'En az bir zar 5 veya üstü', test: (o) => Math.max(...o.dice) >= 5 },
    { id: 's:double', cat: 'dice', en: 'One die is exactly double the other', tr: 'Bir zar diğerinin tam iki katı', test: (o) => o.dice[0] === 2 * o.dice[1] || o.dice[1] === 2 * o.dice[0] },
    { id: 's:odd', cat: 'dice', en: 'Sum of dice is an odd number', tr: 'Zarların toplamı tek sayı', test: (o) => S(o) % 2 === 1 },
    { id: 's:7', cat: 'dice', en: 'Sum of dice is exactly 7', tr: 'Zarların toplamı tam 7', test: (o) => S(o) === 7 },
    { id: 's:div3', cat: 'dice', en: 'Sum of dice is divisible by 3', tr: 'Zarların toplamı 3\'e bölünür', test: (o) => S(o) % 3 === 0 },
    { id: 's:same', cat: 'dice', en: 'Both dice show the same number', tr: 'İki zar da aynı sayıyı gösterir', test: (o) => o.dice[0] === o.dice[1] },
    { id: 's:sum>=7', cat: 'dice', en: 'Sum of both dice is 7 or more', tr: 'İki zarın toplamı 7 veya fazla', test: (o) => S(o) >= 7 },
    { id: 's:face', cat: 'cards', en: 'At least one card is a face card (J,Q,K)', tr: 'En az bir kart resimli (J,Q,K)', test: (o) => face(o.cards[0]) || face(o.cards[2]) },
    { id: 's:sum<10', cat: 'cards', en: 'Card values sum to less than 10', tr: 'Kart değerlerinin toplamı 10\'dan az', test: (o, a) => R(o.cards[0], a) + R(o.cards[2], a) < 10 },
    { id: 's:ace', cat: 'cards', en: 'At least one card is an Ace', tr: 'En az bir kart as', test: (o) => o.cards[0] === 14 || o.cards[2] === 14 },
    { id: 's:black', cat: 'cards', en: 'Both cards are black (clubs or spades)', tr: 'İki kart da siyah (sinek veya maça)', test: (o) => !isRedS(o.cards[1]) && !isRedS(o.cards[3]) },
    { id: 's:suit', cat: 'cards', en: 'Both cards are the same suit', tr: 'İki kart da aynı renkten (suit)', test: (o) => o.cards[1] === o.cards[3] },
    { id: 's:even', cat: 'cards', en: 'Both cards are even', tr: 'İki kart da çift', test: (o, a) => even(o.cards[0], a) && even(o.cards[2], a) },
    { id: 's:sum>20', cat: 'cards', en: 'Card values sum to more than 20', tr: 'Kart değerlerinin toplamı 20\'den fazla', test: (o, a) => R(o.cards[0], a) + R(o.cards[2], a) > 20 },
    { id: 's:alt', cat: 'coins', en: 'No two adjacent coins are the same', tr: 'Yan yana iki para aynı değil', test: (o) => o.coins[0] !== o.coins[1] && o.coins[1] !== o.coins[2] },
    { id: 's:<=1h', cat: 'coins', en: 'At most one coin shows heads', tr: 'En fazla bir para tura', test: (o) => h(o) <= 1 },
    { id: 's:>=1h', cat: 'coins', en: 'At least one coin shows heads', tr: 'En az bir para tura', test: (o) => h(o) >= 1 },
    { id: 's:lastT', cat: 'coins', en: 'Last coin shows tails', tr: 'Son para yazı', test: (o) => !o.coins[2] },
    { id: 's:firstH', cat: 'coins', en: 'First coin shows heads', tr: 'İlk para tura', test: (o) => o.coins[0] },
    { id: 's:3h', cat: 'coins', en: 'All three coins show heads', tr: 'Üç para da tura', test: (o) => h(o) === 3 },
    { id: 's:1t', cat: 'coins', en: 'Exactly one coin shows tails', tr: 'Tam bir para yazı', test: (o) => h(o) === 2 },
    { id: 's:not2t', cat: 'coins', en: 'Not exactly two tails', tr: 'Tam iki yazı değil', test: (o) => h(o) !== 1 },
    { id: 's:sameside', cat: 'coins', en: 'All three coins show the same side', tr: 'Üç para da aynı yüzü gösterir', test: (o) => h(o) === 0 || h(o) === 3 },
    { id: 's:maj', cat: 'coins', en: 'Majority heads (2 or 3 heads)', tr: 'Çoğunluk tura (2 veya 3 tura)', test: (o) => h(o) >= 2 },
  ];
}
export const SITE_EVENTS: Record<Cat, EventDef[]> = { dice: siteEvents().filter((e) => e.cat === 'dice'), cards: siteEvents().filter((e) => e.cat === 'cards'), coins: siteEvents().filter((e) => e.cat === 'coins') };

// ---- enumeration of each category's outcome space ----
type Part = { w: number; o: Partial<Outcome> };
const DICE: Part[] = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) DICE.push({ w: 1 / 36, o: { dice: [a, b] } });
const CARDS: Part[] = [];
for (let i = 0; i < 52; i++) for (let j = 0; j < 52; j++) if (i !== j) CARDS.push({ w: 1 / 2652, o: { cards: [2 + (i % 13), Math.floor(i / 13), 2 + (j % 13), Math.floor(j / 13)] } });
const COINS: Part[] = []; for (let m = 0; m < 8; m++) COINS.push({ w: 1 / 8, o: { coins: [!!(m & 4), !!(m & 2), !!(m & 1)] } });
export const SPACE: Record<Cat, Part[]> = { dice: DICE, cards: CARDS, coins: COINS };

const blank: Outcome = { dice: [1, 1], cards: [2, 0, 3, 0], coins: [false, false, false] };
export function probability(e: EventDef, aceHigh: boolean): number {
  let p = 0;
  for (const part of SPACE[e.cat]) if (e.test({ ...blank, ...part.o } as Outcome, aceHigh)) p += part.w;
  return p;
}

export interface Offer { ev: EventDef; p: number; odds: number; fair: number; edge: number }
/** Quote odds: about half priced exactly fair, a third generous (+10..30%), the rest stingy (−10..−28%). */
export function makeOffers(perCat: number, aceHigh: boolean, lib: Record<Cat, EventDef[]> = EVENTS): Offer[] {
  const out: Offer[] = [];
  for (const cat of ['dice', 'cards', 'coins'] as Cat[]) {
    const evs = sample(lib[cat].filter((e) => { const p = probability(e, aceHigh); return p > 0.04 && p < 0.92; }), perCat);
    for (const ev of evs) {
      const p = probability(ev, aceHigh);
      const fair = (1 - p) / p;
      const r = Math.random();
      const mult = r < 0.5 ? 1 : r < 0.83 ? 1 + (0.1 + Math.random() * 0.2) : 1 - (0.1 + Math.random() * 0.18);
      const odds = Math.max(0.05, round(fair * mult, 2));
      // exactly-fair quotes keep edge 0 (the 2-decimal rounding of the odds is not an edge)
      out.push({ ev, p, odds, fair, edge: mult === 1 ? 0 : odds / fair - 1 });
    }
  }
  return out;
}

export function rollOutcome(): Outcome {
  const d = shuffle(Array.from({ length: 52 }, (_, i) => i));
  return {
    dice: [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)],
    cards: [2 + (d[0] % 13), Math.floor(d[0] / 13), 2 + (d[1] % 13), Math.floor(d[1] / 13)],
    coins: [Math.random() < 0.5, Math.random() < 0.5, Math.random() < 0.5],
  };
}

/** Distribution of the regular bets' net P&L over the joint outcome space (categories are independent). */
export function pnlDistribution(bets: { offer: Offer; stake: number }[], aceHigh: boolean): Map<number, number> {
  let dist = new Map<number, number>([[0, 1]]);
  for (const cat of ['dice', 'cards', 'coins'] as Cat[]) {
    const mine = bets.filter((b) => b.offer.ev.cat === cat && b.stake > 0);
    if (!mine.length) continue;
    const local = new Map<number, number>();
    for (const part of SPACE[cat]) {
      const o = { ...blank, ...part.o } as Outcome;
      const v = round(mine.reduce((s, b) => s + (b.offer.ev.test(o, aceHigh) ? b.stake * b.offer.odds : -b.stake), 0), 6);
      local.set(v, (local.get(v) ?? 0) + part.w);
    }
    const next = new Map<number, number>();
    for (const [a, pa] of dist) for (const [b, pb] of local) { const k = round(a + b, 6); next.set(k, (next.get(k) ?? 0) + pa * pb); }
    dist = next;
  }
  return dist;
}
export const pickCat = () => pick(['dice', 'cards', 'coins'] as Cat[]);
