// The line icons and tile colours the tradinginterview.com hub pages use for each game (Lucide-style 24×24 strokes),
// and the short names the site lists them under. Used by the Practice, MM Games and Courses hubs.
import type { ReactNode } from 'react';

const P = (d: string) => <path d={d} />;
const C = (cx: number, cy: number, r: number) => <circle cx={cx} cy={cy} r={r} />;
const R = (x: number, y: number, w: number, h: number, rx = 2) => <rect x={x} y={y} width={w} height={h} rx={rx} />;
const L = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} />;
const PL = (pts: string) => <polyline points={pts} />;

const BRAIN = <>{P('M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z')}{P('M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z')}{P('M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4')}{P('M17.599 6.5a3 3 0 0 0 .399-1.375')}{P('M6.003 5.125A3 3 0 0 0 6.401 6.5')}{P('M3.477 10.896a4 4 0 0 1 .585-.396')}{P('M19.938 10.5a4 4 0 0 1 .585.396')}{P('M6 18a4 4 0 0 1-1.967-.516')}{P('M19.967 17.484A4 4 0 0 1 18 18')}</>;
const ARROWS = <>{P('m3 16 4 4 4-4')}{P('M7 20V4')}{P('m21 8-4-4-4 4')}{P('M17 4v16')}</>;
const LAYERS = <>{P('M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z')}{P('m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65')}{P('m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65')}</>;
const TREND = <>{PL('22 7 13.5 15.5 8.5 10.5 2 17')}{PL('16 7 22 7 22 13')}</>;
const TARGET = <>{C(12, 12, 10)}{C(12, 12, 6)}{C(12, 12, 2)}</>;

export const SVG: Record<string, ReactNode> = {
  question: <>{C(12, 12, 10)}{P('M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3')}{P('M12 17h.01')}</>,
  clock: <>{C(12, 12, 10)}{PL('12 6 12 12 16 14')}</>,
  cap: <>{P('M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z')}{P('M22 10v6')}{P('M6 12.5V16a6 3 0 0 0 12 0v-3.5')}</>,
  moc: <>{P('M12 8V4H8')}{R(4, 8, 16, 12)}{P('M2 14h2')}{P('M20 14h2')}{P('M15 13v2')}{P('M9 13v2')}</>,
  probbet: <>{C(12, 12, 10)}{P('M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8')}{P('M12 18V6')}</>,
  fruit: <>{P('M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06z')}{P('M10 2c1 .5 2 2 2 5')}</>,
  mmm: ARROWS,
  cards: <>{R(5, 2, 14, 20)}{P('M12 8.5 14.5 12 12 15.5 9.5 12Z')}</>,
  dicecards: <>{R(3, 3, 18, 18)}{P('M16 8h.01')}{P('M8 8h.01')}{P('M8 16h.01')}{P('M16 16h.01')}{P('M12 12h.01')}</>,
  basketball: <>{C(12, 12, 10)}{P('M2 12h20')}{P('M12 2v20')}{P('M5 4.6a13.6 13.6 0 0 1 0 14.8')}{P('M19 4.6a13.6 13.6 0 0 0 0 14.8')}</>,
  etf: TREND,
  nextcard: <>{C(12, 9.5, 6.5)}{P('M9 16.9 7.5 21h9L15 16.9')}{P('M9 7.5a3.5 3.5 0 0 1 2.5-2.5')}</>,
  fermi: <>{R(4, 2, 16, 20)}{L(8, 6, 16, 6)}{L(16, 14, 16, 18)}{P('M16 10h.01')}{P('M12 10h.01')}{P('M8 10h.01')}{P('M12 14h.01')}{P('M8 14h.01')}{P('M12 18h.01')}{P('M8 18h.01')}</>,
  marble: <>{C(12, 12, 10)}{P('m12 7 4.76 3.45-1.82 5.6H9.06l-1.82-5.6Z')}{P('M12 7V2')}{P('m16.76 10.45 4.75-1.54')}{P('M7.24 10.45 2.49 8.91')}{P('m14.94 16.05 2.94 4.04')}{P('M9.06 16.05 6.12 20.09')}</>,
  'mm-int': <>{P('M5 12h14')}{P('M12 5v14')}</>,
  'mm-dec': <>{L(19, 5, 5, 19)}{C(6.5, 6.5, 2.5)}{C(17.5, 17.5, 2.5)}</>,
  'mm-frac': <>{C(12, 6, 1)}{L(5, 12, 19, 12)}{C(12, 18, 1)}</>,
  'mm-full': TARGET,
  'mm-custom': <>{L(21, 4, 14, 4)}{L(10, 4, 3, 4)}{L(21, 12, 12, 12)}{L(8, 12, 3, 12)}{L(21, 20, 16, 20)}{L(12, 20, 3, 20)}{L(14, 2, 14, 6)}{L(8, 10, 8, 14)}{L(16, 18, 16, 22)}</>,
  'seq-easy': P('M3 20h4v-4h4v-4h4V8h4V4'),
  'seq-med': <>{P('M3 3v18h18')}{P('M18 17V9')}{P('M13 17V5')}{P('M8 17v-3')}</>,
  'seq-hard': <>{P('M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z')}{P('m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z')}{P('M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0')}{P('M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5')}</>,
  'dv-be': <>{P('M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z')}{P('m14.5 12.5 2-2')}{P('m11.5 9.5 2-2')}{P('m8.5 6.5 2-2')}{P('m17.5 15.5 2-2')}</>,
  'dv-etf': TREND,
  'dv-omm': P('M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2'),
  'dv-fut': <>{P('m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z')}{P('m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z')}{P('M7 21h10')}{P('M12 3v18')}{P('M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2')}</>,
  'cg-multi': LAYERS,
  'cg-shl': <>{R(3, 3, 7, 7, 1)}{R(14, 3, 7, 7, 1)}{R(14, 14, 7, 7, 1)}{R(3, 14, 7, 7, 1)}</>,
  'cg-memory': BRAIN,
  'cg-cannon': TARGET,
  'cg-connect': ARROWS,
  'cg-attention': ARROWS,
  'cg-full': BRAIN,
  'cg-reaction': <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  'cg-balloon': <>{P('M12 2a6.5 6.5 0 0 1 6.5 6.5c0 4.5-3 8-6.5 8s-6.5-3.5-6.5-8A6.5 6.5 0 0 1 12 2Z')}{P('m11.3 16.5-.8 1.5h3l-.8-1.5')}{P('M12 18c1 1.3-1 2.7 0 4')}</>,
  'cg-arrow': <>{P('M17 3h4v4')}{P('M18.575 11.082a13 13 0 0 1 1.048 9.027 1.17 1.17 0 0 1-1.914.597L14 17')}{P('M7 10 3.29 6.29a1.17 1.17 0 0 1 .6-1.91 13 13 0 0 1 9.03 1.05')}{P('M9.707 14.293 21 3')}{P('M7 14a1.7 1.7 0 0 0-1.207.5l-2.646 2.646A.5.5 0 0 0 3.5 18H5a1 1 0 0 1 1 1v1.5a.5.5 0 0 0 .854.354L9.5 18.207A1.7 1.7 0 0 0 10 17v-2a1 1 0 0 0-1-1z')}</>,
  'cg-door': <>{R(3, 11, 18, 11)}{P('M7 11V7a5 5 0 0 1 10 0v4')}</>,
  'cg-expr': <>{C(12, 12, 10)}{P('M8 14s1.5 2 4 2 4-2 4-2')}{L(9, 9, 9.01, 9)}{L(15, 9, 15.01, 9)}</>,
  'cg-order': LAYERS,
  // courses and firms pages
  sigma: <>{P('M18 7V4H6l6 8-6 8h12v-3')}</>,
  steps: P('M3 20h4v-4h4v-4h4V8h4V4'),
  chart: <>{P('M3 3v18h18')}{P('M18 17V9')}{P('M13 17V5')}{P('M8 17v-3')}</>,
  puzzle: <>{P('M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z')}</>,
  coin: <>{C(8, 8, 6)}{P('M18.09 10.37A6 6 0 1 1 10.34 18')}{P('M7 6h1v4')}{P('m16.71 13.88.7.71-2.82 2.82')}</>,
  zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  grid: <>{R(3, 3, 18, 18)}{P('M3 9h18')}{P('M3 15h18')}{P('M9 3v18')}{P('M15 3v18')}</>,
  code: <>{PL('16 18 22 12 16 6')}{PL('8 6 2 12 8 18')}</>,
  cpu: <>{R(4, 4, 16, 16)}{R(9, 9, 6, 6, 1)}{P('M15 2v2')}{P('M15 20v2')}{P('M2 15h2')}{P('M2 9h2')}{P('M20 15h2')}{P('M20 9h2')}{P('M9 2v2')}{P('M9 20v2')}</>,
  building: <>{R(4, 2, 16, 20)}{P('M9 22v-4h6v4')}{P('M8 6h.01')}{P('M16 6h.01')}{P('M12 6h.01')}{P('M12 10h.01')}{P('M12 14h.01')}{P('M16 10h.01')}{P('M16 14h.01')}{P('M8 10h.01')}{P('M8 14h.01')}</>,
  bank: <>{P('M3 22h18')}{P('M6 18v-7')}{P('M10 18v-7')}{P('M14 18v-7')}{P('M18 18v-7')}{P('m12 2 8 5H4Z')}</>,
  briefcase: <>{R(2, 7, 20, 14)}{P('M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16')}</>,
  pie: <>{P('M21.21 15.89A10 10 0 1 1 8 2.83')}{P('M22 12A10 10 0 0 0 12 2v10z')}</>,
  flame: P('M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'),
  gamepad: <>{L(6, 12, 10, 12)}{L(8, 10, 8, 14)}{L(15, 13, 15.01, 13)}{L(18, 11, 18.01, 11)}{R(2, 6, 20, 12)}</>,
  book: <>{P('M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20')}</>,
  map: <>{P('M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z')}{P('M15 5.764v15')}{P('M9 3.236v15')}</>,
  list: <>{P('M8 6h13')}{P('M8 12h13')}{P('M8 18h13')}{P('M3 6h.01')}{P('M3 12h.01')}{P('M3 18h.01')}</>,
  arrowR: <>{P('M5 12h14')}{P('m12 5 7 7-7 7')}</>,
  chevR: P('m9 18 6-6-6-6'),
  chevD: P('m6 9 6 6 6-6'),
  search: <>{C(11, 11, 8)}{L(21, 21, 16.65, 16.65)}</>,
  todo: P('M22 11.08V12a10 10 0 1 1-5.93-9.14'),
  done: <>{P('M22 11.08V12a10 10 0 1 1-5.93-9.14')}{PL('22 4 12 14.01 9 11.01')}</>,
  reset: <>{P('M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8')}{P('M21 3v5h-5')}{P('M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16')}{P('M8 16H3v5')}</>,
};

/** A Lucide-style line icon. */
/** 3.3.4: the stroke icons of Marginalia's AI panel, same 24×24 Lucide style. */
export const MG: Record<string, string> = {
  sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  copy: 'M9 9h11v11H9zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1',
  x: 'M18 6L6 18M6 6l12 12',
  stop: 'M6 6h12v12H6z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z',
  pin: 'M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6z',
  globe: 'M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15',
  message: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  note: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6zM14 3v6h6M8 13h8M8 17h5',
  layersm: 'M12 2l10 5-10 5L2 7l10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  cardsm: 'M2 7h15v13H2zM7 4h15v13',
  maximize: 'M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3',
  popout: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5',
  bulb: 'M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0012 2z',
  function: 'M9 21c1.5 0 2-1 2.5-3l3-12C15 4 15.5 3 17 3M7 10h9',
  sigma: 'M18 7V4H6l6 8-6 8h12v-3',
  merge: 'M6 4v5a5 5 0 005 5h7M14 10l4 4-4 4M6 20v-2',
  columns: 'M3 4h18v16H3zM14 4v16',
  check: 'M20 6L9 17l-5-5',
  help: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  tgt: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 18a6 6 0 100-12 6 6 0 000 12zM12 14a2 2 0 100-4 2 2 0 000 4z',
  bookopen: 'M2 4h6a4 4 0 014 4v13a3 3 0 00-3-3H2zM22 4h-6a4 4 0 00-4 4v13a3 3 0 013-3h7z',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  calc: 'M5 2h14v20H5zM8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h8',
  history: 'M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.7L3 8M3 3v5h5M12 7v5l4 2',
  chevU: 'M18 15l-6-6-6 6',
  plus: 'M12 5v14M5 12h14',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  crop: 'M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2',
  clip: 'M21.4 11.1l-9.2 9.2a6 6 0 01-8.5-8.5l9.2-9.2a4 4 0 015.7 5.7l-9.2 9.2a2 2 0 01-2.8-2.8l8.5-8.5',
  image: 'M3 3h18v18H3zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21',
  users: 'M16 20v-1.5a3.5 3.5 0 00-3.5-3.5h-5A3.5 3.5 0 004 18.5V20M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
};

export const Ico = ({ k, size = 24 }: { k: string; size?: number }) => (
  <svg className="ti-line-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SVG[k] ?? (MG[k] ? <path d={MG[k]} /> : null)}</svg>
);

/** The tile colour the site gives each game. */
export const GC: Record<string, string> = {
  moc: 'cyan', probbet: 'amber', fruit: 'red', mmm: 'blue', cards: 'indigo', dicecards: 'pink', basketball: 'orange', etf: 'green', nextcard: 'purple', fermi: 'slate', marble: 'teal',
  'mm-int': 'blue', 'mm-dec': 'teal', 'mm-frac': 'purple', 'mm-full': 'red', 'mm-custom': 'orange',
  'seq-easy': 'green', 'seq-med': 'blue', 'seq-hard': 'purple',
  'dv-be': 'amber', 'dv-etf': 'green', 'dv-omm': 'purple', 'dv-fut': 'blue',
  'cg-multi': 'indigo', 'cg-shl': 'teal', 'cg-memory': 'purple', 'cg-cannon': 'red', 'cg-connect': 'amber', 'cg-attention': 'cyan', 'cg-full': 'indigo', 'cg-reaction': 'orange',
  'cg-balloon': 'pink', 'cg-arrow': 'green', 'cg-door': 'slate', 'cg-expr': 'amber', 'cg-order': 'purple',
  'iq-trainer': 'amber',
};

/** The names the site's hub lists use (the game pages keep the full titles). */
export const SITE_NAME: Record<string, string> = {
  'co-akuna-tt': 'Akuna Capital Trading Test',
  cards: 'Cards Game', 'mm-int': 'Integers', 'mm-dec': 'Decimals', 'mm-frac': 'Fractions', 'mm-custom': 'Custom Practice',
  'cg-multi': 'Multitasking Test', 'cg-reaction': 'Reaction Test', 'cg-arrow': 'Arrow Game', 'cg-balloon': 'Balloon Game', 'cg-expr': 'Expressions Game', 'cg-order': 'Order Game', 'cg-door': 'Security Door',
  'cg-memory': 'Memory Grid Test', 'cg-cannon': 'Cannon Interception Test', 'cg-connect': 'Connect Test', 'cg-attention': 'Attention Test', 'cg-shl': 'Inductive Reasoning Test',
};

/** Firm code → the site's company class (tile colours in styles.css). */
export const FIRM_CLASS: Record<string, string> = {
  AC: 'akuna', AO: 'alloptions', CS: 'citadel', DV: 'davinci', DRW: 'drw', FR: 'five-rings', FT: 'flow', IMC: 'imc', JS: 'jane-street', JT: 'jump-trading', MT: 'mako', MS: 'maven', SIG: 'sig', VF: 'virtu', OC: 'other',
};
