// Basketball engine for the original-layout game: team strength drives possession, possession drains fitness,
// fitness scales shooting precision. Shots are 3PT, 2PT or a trip to the line (two free throws). Game clock in
// game seconds: four 12-minute quarters (720 s). The same engine prices every market by Monte Carlo.
import { gauss } from './util';

export const QLEN = 720; export const GLEN = 4 * QLEN;
export interface BTeam { name: string; str: number; p3: number; p2: number; pft: number }
export interface Line { m3: number; a3: number; m2: number; a2: number; mft: number; aft: number; poss: number }
export interface BState { t: number; ball: 0 | 1; score: [number, number]; q: Line[][]; fit: [number, number]; lead: number }
const line = (): Line => ({ m3: 0, a3: 0, m2: 0, a2: 0, mft: 0, aft: 0, poss: 0 });
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export function makeTeams(): [BTeam, BTeam] {
  const mk = (name: string): BTeam => ({ name, str: clamp(0.62 + Math.random() * 0.32, 0.55, 0.95), p3: clamp(0.29 + Math.random() * 0.11, 0.25, 0.42), p2: clamp(0.45 + Math.random() * 0.09, 0.42, 0.56), pft: clamp(0.7 + Math.random() * 0.13, 0.65, 0.86) });
  return [mk('Lions'), mk('Tigers')];
}
export const newGame = (): BState => ({ t: 0, ball: Math.random() < 0.5 ? 0 : 1, score: [0, 0], q: [0, 1, 2, 3].map(() => [line(), line()]), fit: [100, 100], lead: 0 });
export const copy = (s: BState): BState => ({ t: s.t, ball: s.ball, score: [s.score[0], s.score[1]], q: s.q.map((l) => [{ ...l[0] }, { ...l[1] }]), fit: [s.fit[0], s.fit[1]], lead: s.lead });
export const quarterOf = (t: number) => Math.min(3, Math.floor(t / QLEN));

/** One possession (mutates). Returns nothing; stops at the quarter's end. */
export function possession(s: BState, tm: [BTeam, BTeam]) {
  if (s.t >= GLEN) return;
  const i = s.ball, o = (1 - i) as 0 | 1, q = quarterOf(s.t), qEnd = (q + 1) * QLEN;
  const share = tm[i].str / (tm[i].str + tm[o].str);
  const dur = Math.min(qEnd - s.t, Math.max(5, 10.5 * (0.75 + share) + gauss() * 3));
  s.q[q][i].poss += dur;
  s.fit[i] = Math.max(40, s.fit[i] - dur * 0.0105); s.fit[o] = Math.max(40, s.fit[o] - dur * 0.0045);
  const f = 0.72 + 0.28 * (s.fit[i] / 100);
  let pts = 0;
  for (let tries = 0; tries < 3; tries++) {
    if (Math.random() < 0.1) break; // turnover
    const r = Math.random(); const L = s.q[q][i];
    if (r < 0.16) { for (let k = 0; k < 2; k++) { L.aft++; if (Math.random() < tm[i].pft * (0.9 + 0.1 * f)) { L.mft++; pts++; } } break; }
    if (r < 0.5) { L.a3++; if (Math.random() < tm[i].p3 * f) { L.m3++; pts += 3; break; } }
    else { L.a2++; if (Math.random() < tm[i].p2 * f) { L.m2++; pts += 2; break; } }
    if (Math.random() > 0.27 * 2 * share) break; // no offensive rebound
  }
  s.score[i] += pts; s.lead = Math.max(s.lead, Math.abs(s.score[0] - s.score[1]));
  const before = s.t; s.t += dur; s.ball = o;
  if (quarterOf(before) !== quarterOf(s.t) || s.t >= qEnd) { // quarter break: some fitness back (more at half time)
    const rec = quarterOf(before) === 1 ? 14 : 7; s.fit = [Math.min(100, s.fit[0] + rec), Math.min(100, s.fit[1] + rec)];
  }
}
export function playTo(s: BState, tm: [BTeam, BTeam], until: number) { while (s.t < until - 1e-9) possession(s, tm); return s; }

export type Kind = 'game' | 'h1' | 'h2' | 'q1' | 'q2' | 'q3' | 'q4' | 'lions' | 'tigers' | 'diff' | 'lead' | 'shots';
export const KINDS: Kind[] = ['game', 'h1', 'h2', 'q1', 'q2', 'q3', 'q4', 'lions', 'tigers', 'diff', 'lead', 'shots'];
const qPts = (s: BState, q: number) => s.q[q][0].m3 * 3 + s.q[q][0].m2 * 2 + s.q[q][0].mft + s.q[q][1].m3 * 3 + s.q[q][1].m2 * 2 + s.q[q][1].mft;
const shots = (s: BState) => s.q.reduce((a, l) => a + l[0].a3 + l[0].a2 + l[0].aft + l[1].a3 + l[1].a2 + l[1].aft, 0);
export function value(k: Kind, s: BState): number {
  switch (k) {
    case 'game': return s.score[0] + s.score[1];
    case 'h1': return qPts(s, 0) + qPts(s, 1);
    case 'h2': return qPts(s, 2) + qPts(s, 3);
    case 'q1': return qPts(s, 0); case 'q2': return qPts(s, 1); case 'q3': return qPts(s, 2); case 'q4': return qPts(s, 3);
    case 'lions': return s.score[0]; case 'tigers': return s.score[1];
    case 'diff': return Math.abs(s.score[0] - s.score[1]);
    case 'lead': return s.lead;
    case 'shots': return shots(s);
  }
}
/** Game second at which a market's outcome is known. */
export const settlesAt = (k: Kind) => (k === 'q1' ? QLEN : k === 'q2' || k === 'h1' ? 2 * QLEN : k === 'q3' ? 3 * QLEN : GLEN);
/** Game second from which a market's outcome starts (quarter / half markets). */
export const startsAt = (k: Kind) => (k === 'q2' ? QLEN : k === 'q3' || k === 'h2' ? 2 * QLEN : k === 'q4' ? 3 * QLEN : 0);
/** Expected value of every market from the current state (one batch of simulated games). */
export function expected(s: BState, tm: [BTeam, BTeam], sims = 250): Record<Kind, number> {
  const acc = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>;
  for (let n = 0; n < sims; n++) { const x = playTo(copy(s), tm, GLEN); for (const k of KINDS) acc[k] += value(k, x); }
  for (const k of KINDS) acc[k] /= sims;
  return acc;
}
