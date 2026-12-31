import { usePractice } from '../lib/practice';
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { autoMath, valueTex } from '../lib/automath';
import { isCompleteNumber, stepValue, useGameplay, withAnswerTime } from '../lib/gameplay';
import katex from 'katex';
import { type Card, isRed, rankLabel, SUITS } from '../lib/cards';
import { fmt, mmss } from '../lib/util';
import { useT } from '../lib/store';

export function Seg<T extends string | number | boolean>({ value, options, onChange }: {
  value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={String(o.v)} className={o.v === value ? 'on' : ''} onClick={() => onChange(o.v)} type="button">{o.label}</button>
      ))}
    </div>
  );
}

/** Order-ticket row: label on the left, control on the right (stacks on narrow screens). */
export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <div className="ticket-row"><label className="lbl">{label}</label><div style={{ minWidth: 0 }}>{children}</div></div>;
}

/** The current game's past results, provided by the app shell so result screens can compare. */
export const GameHistoryCtx = createContext<{ scores: number[]; lower: boolean }>({ scores: [], lower: false });

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (b: boolean) => void; children: ReactNode }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>;
}

const coarse = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
/** Number / answer box. With `onEnter` and `big` it is an answer field: it keeps focus, submits with Enter or
 *  Numpad Enter (held keys and double presses are ignored) and, if chosen in Settings → Gameplay, submits on its
 *  own after you stop typing — never with an unfinished number and never by peeking at the answer. */
export function NumBox({ value, onChange, onEnter, placeholder, big, autoFocus, width, disabled, padOnly, letters }: {
  value: string; onChange: (s: string) => void; onEnter?: () => void; placeholder?: string; big?: boolean; autoFocus?: boolean; width?: number | string; disabled?: boolean;
  padOnly?: boolean; // on touch screens use the on-screen keypad instead of the system keyboard
  letters?: boolean; // the answer may contain letters (e.g. 2.5M), so letter shortcuts never apply here
}) {
  const ref = useRef<HTMLInputElement>(null);
  const gp = useGameplay();
  const answer = !!onEnter && (big || autoFocus);
  const lastSubmit = useRef<{ v: string; at: number } | null>(null);
  const lastKeyAt = useRef(0);
  const enterRef = useRef(onEnter); enterRef.current = onEnter;
  const fire = (at?: number) => {
    const now = Date.now();
    const l = lastSubmit.current;
    if (l && l.v === value && now - l.at < 350) return; // the same answer twice in a row (double press / echo)
    lastSubmit.current = { v: value, at: now };
    if (at) withAnswerTime(at, () => enterRef.current?.()); else enterRef.current?.();
  };
  useEffect(() => { if (autoFocus) ref.current?.focus(); }, [autoFocus]);
  // the game cleared the box for the next question: take the focus back
  useEffect(() => { if (answer && gp.autoFocus && value === '' && !disabled && document.activeElement !== ref.current) {
    const a = document.activeElement as HTMLElement | null;
    if (!a || a === document.body || a.tagName === 'BUTTON') ref.current?.focus({ preventScroll: true });
  } }, [value, answer, gp.autoFocus, disabled]);
  // inactivity auto-submit: restarts with every keystroke; unfinished numbers are never sent
  useEffect(() => {
    if (!answer || gp.submit !== 'inactivity' || disabled || !isCompleteNumber(value)) return;
    const at = lastKeyAt.current || Date.now();
    const id = window.setTimeout(() => fire(at), gp.inactivityMs);
    return () => window.clearTimeout(id);
  }, [value, answer, gp.submit, gp.inactivityMs, disabled]); // eslint-disable-line react-hooks/exhaustive-deps
  // what you typed, typeset: 3/8 → ⅜ as a fraction, 2^10, 12.5%, 5 1/2
  const preview = big && /[/^%]|\d\s+\d/.test(value) && valueTex(value.replace(/(\d)\s+(\d+\s*\/)/, '$1\\,$2')) !== null;
  const box = (
    <input
      ref={ref} className={`field num mono ${big ? 'big' : ''}`} inputMode={padOnly && coarse ? 'none' : 'decimal'} value={value} placeholder={placeholder}
      disabled={disabled} style={width ? { width } : undefined} data-answer={answer ? '1' : undefined} data-letters={letters ? '1' : undefined}
      autoComplete="off" spellCheck={false}
      onChange={(e) => { lastKeyAt.current = Date.now(); onChange(e.target.value); }}
      onBlur={(e) => {
        // keep the answer box focused unless the user moved to another field or control on purpose
        if (!answer || !gp.autoFocus || disabled) return;
        const to = e.relatedTarget as HTMLElement | null;
        if (to && (to.tagName === 'INPUT' || to.tagName === 'TEXTAREA' || to.tagName === 'SELECT' || to.tagName === 'BUTTON' || to.isContentEditable)) return;
        window.setTimeout(() => { const a = document.activeElement; if (ref.current && (!a || a === document.body)) ref.current.focus({ preventScroll: true }); }, 0);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); if (e.repeat || !onEnter) return; fire(); return; }
        if (gp.arrowStep && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.altKey && !e.ctrlKey) {
          const n = stepValue(value, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
          if (n !== null) { e.preventDefault(); lastKeyAt.current = Date.now(); onChange(n); }
        }
      }}
    />
  );
  if (!big) return box;
  return <span className="numbox-wrap">{box}{preview && <span className="num-preview" aria-hidden="true"><Tex src={`\\displaystyle ${valueTex(value.replace(/(\d)\s+(\d+\s*\/)/, '$1\\,$2'))}`} /></span>}</span>;
}

/** On-screen keypad for phones (hidden when a mouse is present unless forced). */
export function Keypad({ value, onChange, onEnter, allowNeg = true, allowFrac = false, force }: {
  value: string; onChange: (s: string) => void; onEnter: () => void; allowNeg?: boolean; allowFrac?: boolean; force?: boolean;
}) {
  const t = useT();
  const keys = ['7', '8', '9', '⌫', '4', '5', '6', allowNeg ? '−' : '', '1', '2', '3', allowFrac ? '/' : '', '0', '.', allowFrac ? '␣' : '', '↵'];
  const label: Record<string, string> = { '⌫': t('Delete', 'Sil'), '−': t('Minus', 'Eksi'), '␣': t('Space (mixed number: 5 1/2)', 'Boşluk (tam sayılı kesir: 5 1/2)'), '↵': t('Submit', 'Gönder'), '/': t('Fraction bar', 'Kesir çizgisi'), '.': t('Decimal point', 'Ondalık nokta') };
  const press = (k: string) => {
    if (k === '⌫') onChange(value.slice(0, -1));
    else if (k === '↵') onEnter();
    else if (k === '−') onChange(value.startsWith('-') ? value.slice(1) : '-' + value);
    else if (k === '␣') onChange(value + ' ');
    else if (k) onChange(value + k);
  };
  // the keypad's own Submit is the only submit button on touch screens; the space key says what it is for
  return (
    <div className={`keypad ${force ? '' : 'auto'}`}>
      {keys.map((k, i) => <button key={i} type="button" disabled={!k} onClick={() => press(k)} aria-label={label[k]} className={k === '↵' ? 'kp-submit' : k === '␣' ? 'kp-space' : undefined}>{k === '↵' ? t('Submit', 'Gönder') : k === '␣' ? t('space', 'boşluk') : k}</button>)}
    </div>
  );
}

export { PlayingCard, Die } from './table';

export function Quote({ bid, ask, d = 0, bidLabel, askLabel, sides }: { bid: number; ask: number; d?: number; bidLabel?: string; askLabel?: string; sides?: boolean }) {
  const t = useT();
  // sides: the panels describe the market only (neutral colour) and say which action of yours trades at that price,
  // so the red SELL / blue BUY buttons below are never read against a differently coloured price
  return (
    <div className={`quote ${sides ? 'neutral' : ''}`}>
      <div className="bid"><div className="lab">{bidLabel ?? t('Bid', 'Alış (Bid)')}</div><div className="px"><M v={fmt(bid, d)} /></div>{sides && <div className="side-note" data-plain="1">{t('market buys here · you SELL at this price', 'piyasa burada alır · siz bu fiyattan SATARSINIZ')}</div>}</div>
      <div className="ask"><div className="lab">{askLabel ?? t('Ask', 'Satış (Ask)')}</div><div className="px"><M v={fmt(ask, d)} /></div>{sides && <div className="side-note" data-plain="1">{t('market sells here · you BUY at this price', 'piyasa burada satar · siz bu fiyattan ALIRSINIZ')}</div>}</div>
    </div>
  );
}

// KaTeX output is cached: games show the same numbers again and again (prices, counters, choices).
const TEX_CACHE = new Map<string, string>();
export function texHtml(src: string, block = false): string {
  const k = (block ? 'B' : 'I') + src;
  let h = TEX_CACHE.get(k);
  if (h === undefined) {
    try { h = katex.renderToString(src, { displayMode: block, throwOnError: false, strict: 'ignore', output: 'html' }); } catch { h = src; }
    if (TEX_CACHE.size > 6000) TEX_CACHE.clear();
    TEX_CACHE.set(k, h);
  }
  return h;
}
export function Tex({ src, block, className }: { src: string; block?: boolean; className?: string }) {
  const html = texHtml(src, !!block);
  // HTML-only KaTeX (no hidden MathML copy, so copied text and innerText are not doubled); the source stays on
  // the element for screen readers and for the AI's page reader
  return block ? <div className={`formula ${className ?? ''}`} role="math" aria-label={src} data-tex={src} dangerouslySetInnerHTML={{ __html: html }} />
    : <span className={`tx ${className ?? ''}`} role="math" aria-label={src} data-tex={src} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Any value in a game — a number, fraction, percentage, price, small expression — typeset as maths.
 *  Prose falls back to MathText (calculations inside it are still typeset). `big` uses display-size fractions. */
export function M({ v, big, className }: { v: ReactNode; big?: boolean; className?: string }) {
  if (v === null || v === undefined || v === false || v === '') return null;
  if (typeof v !== 'string' && typeof v !== 'number') return <>{v}</>;
  const tex = valueTex(v);
  if (tex === null) return <span className={className}><MathText text={String(v)} /></span>;
  // fractions in games are always full size (\dfrac), never the small inline form
  return <Tex src={big ? `\\displaystyle ${tex}` : tex.replace(/\\frac\{/g, '\\dfrac{')} className={className} />;
}

/** Text with $…$ maths; plain-text calculations and every standalone number are typeset as maths. */
export function MathText({ text, plain, dfrac }: { text: string; plain?: boolean; dfrac?: boolean }) {
  const parts = text.split(/(\$[^$]+\$)/g);
  const big = (s: string) => (dfrac ? s.replace(/\\frac\{/g, '\\dfrac{') : s);
  return <>{parts.map((p, i) => (p.startsWith('$') && p.endsWith('$') && p.length > 2 ? <Tex key={i} src={big(p.slice(1, -1))} />
    : plain ? <span key={i}>{p}</span>
    : autoMath(p).map((g, k) => g.tex ? <Tex key={`${i}.${k}`} src={big(g.v)} /> : g.num ? <Tex key={`${i}.${k}`} src={valueTex(g.v) ?? g.v} className="mnum" /> : <span key={`${i}.${k}`}>{g.v}</span>)))}</>;
}

export function Tiles({ items }: { items: { k: ReactNode; v: ReactNode; cls?: string }[] }) {
  return <div className="tiles">{items.map((it, i) => <div className="tile" key={i}><div className="k">{it.k}</div><div className={`v ${it.cls ?? ''}`}><M v={it.v} /></div></div>)}</div>;
}

/** Wall-clock ticker (Date.now based, so it never drifts when the window is in the background). */
export function useNow(ms = 200, active = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return now;
}

export function Countdown({ endAt, now, warn = 10 }: { endAt: number; now: number; warn?: number }) {
  const practice = usePractice();
  if (practice) return <span className="timer" title="Practice / Pratik">∞</span>;
  const left = Math.max(0, (endAt - now) / 1000);
  return <span className={`timer ${left <= warn ? 'low' : ''}`}><Tex src={mmss(left).replace(':', '{:}')} /></span>;
}

/** SVG line chart with zoom (wheel, + / −, pinch-free buttons), pan (drag, ← →), crosshair and tooltip.
 *  Double-click or 0 resets. Optional `xs` gives numeric x values, `xLabel(i)` formats the tooltip / axis labels. */
export function LineChart({ series, height = 180, yLabel, xs, xLabel, fmtY }: { series: { name: string; pts: number[]; color?: string }[]; height?: number; yLabel?: string; xs?: number[]; xLabel?: (i: number) => string; fmtY?: (v: number) => string }) {
  const n = Math.max(0, ...series.map((s) => s.pts.length));
  const [win, setWin] = useState<[number, number]>([0, Math.max(0, n - 1)]);
  const [hover, setHover] = useState<number | null>(null);
  const drag = useRef<{ x: number; w: [number, number] } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const clip = `lc${useId().replace(/:/g, '')}`;
  useEffect(() => { setWin([0, Math.max(0, n - 1)]); }, [n]);
  if (!n) return null;
  const [i0, i1] = [Math.max(0, Math.floor(win[0])), Math.min(n - 1, Math.ceil(win[1]))];
  const vis = series.flatMap((s) => s.pts.slice(i0, i1 + 1)).filter(Number.isFinite);
  if (!vis.length) return null;
  let lo = Math.min(...vis), hi = Math.max(...vis);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const W = 640, H = height, L = 50, R = 12, T = 10, B = 22;
  const span = Math.max(1e-9, win[1] - win[0]);
  const x = (i: number) => L + (n <= 1 ? 0 : ((i - win[0]) / span) * (W - L - R));
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
  const colors = ['var(--accent)', 'var(--gold)', 'var(--up)', 'var(--down)'];
  const fy = fmtY ?? ((v: number) => fmt(v, Math.abs(hi - lo) < 10 ? 2 : 0));
  const lab = (i: number) => (xLabel ? xLabel(i) : xs ? fmt(xs[i], 2) : String(i + 1));
  const clampWin = (a: number, b: number): [number, number] => { const w = Math.min(n - 1, Math.max(Math.min(4, n - 1), b - a)); let s0 = a; if (s0 < 0) s0 = 0; if (s0 + w > n - 1) s0 = n - 1 - w; return [s0, s0 + w]; };
  const zoom = (f: number, at = (win[0] + win[1]) / 2) => setWin(clampWin(at - (at - win[0]) * f, at + (win[1] - at) * f));
  const pan = (d: number) => setWin(clampWin(win[0] + d * span, win[1] + d * span));
  const toIdx = (clientX: number) => { const r = svgRef.current!.getBoundingClientRect(); const px = ((clientX - r.left) / r.width) * W; return win[0] + ((px - L) / (W - L - R)) * span; };
  const zoomed = win[0] > 0 || win[1] < n - 1;
  const hi_ = hover === null ? null : Math.max(i0, Math.min(i1, Math.round(hover)));
  const pts = (s: number[]) => { const out: string[] = []; for (let i = i0; i <= i1; i++) if (Number.isFinite(s[i])) out.push(`${x(i)},${y(s[i])}`); return out.join(' '); };
  const tipX = hi_ === null ? 0 : x(hi_);
  return (
    <div className="lchart">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', cursor: drag.current ? 'grabbing' : 'crosshair' }} role="img" aria-label={yLabel} tabIndex={0}
        onWheel={(e) => { if (n < 6) return; e.preventDefault(); zoom(e.deltaY < 0 ? 0.8 : 1.25, toIdx(e.clientX)); }}
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, w: win }; }}
        onPointerMove={(e) => { setHover(toIdx(e.clientX)); if (drag.current) { const r = svgRef.current!.getBoundingClientRect(); const d = ((drag.current.x - e.clientX) / r.width) * ((W / (W - L - R)) * (drag.current.w[1] - drag.current.w[0])); setWin(clampWin(drag.current.w[0] + d, drag.current.w[1] + d)); } }}
        onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; setHover(null); }}
        onDoubleClick={() => setWin([0, n - 1])}
        onKeyDown={(e) => { if (e.key === '+' || e.key === '=') zoom(0.8); else if (e.key === '-') zoom(1.25); else if (e.key === 'ArrowLeft') pan(-0.2); else if (e.key === 'ArrowRight') pan(0.2); else if (e.key === '0') setWin([0, n - 1]); else return; e.preventDefault(); e.stopPropagation(); }}>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="10.5" fill="var(--muted)" style={{ fontFamily: 'var(--font-num)' }}>{fy(v)}</text>
          </g>
        ))}
        {lo < 0 && hi > 0 && <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="var(--line2)" />}
        <clipPath id={clip}><rect x={L} y={0} width={W - L - R} height={H} /></clipPath>
        <g clipPath={`url(#${clip})`}>
          {series.map((s, si) => (
            <g key={si}>
              <polyline fill="none" stroke={s.color ?? colors[si % 4]} strokeWidth="2" points={pts(s.pts)} />
              {i1 - i0 < 40 && s.pts.slice(i0, i1 + 1).map((v, k) => Number.isFinite(v) && <circle key={k} cx={x(i0 + k)} cy={y(v)} r="2.8" fill={s.color ?? colors[si % 4]} />)}
            </g>
          ))}
        </g>
        {hi_ !== null && <g pointerEvents="none">
          <line x1={tipX} x2={tipX} y1={T} y2={H - B} stroke="var(--muted)" strokeDasharray="2 3" />
          {series.map((s, si) => Number.isFinite(s.pts[hi_]) && <circle key={si} cx={tipX} cy={y(s.pts[hi_])} r="4" fill="none" stroke={s.color ?? colors[si % 4]} strokeWidth="2" />)}
        </g>}
        <text x={L} y={H - 5} fontSize="10.5" fill="var(--muted)">{lab(i0)}</text>
        <text x={W - R} y={H - 5} fontSize="10.5" fill="var(--muted)" textAnchor="end">{lab(i1)}</text>
      </svg>
      {hi_ !== null && <div className="lchart-tip" style={{ left: `${(tipX / W) * 100}%` }}>
        <b>{lab(hi_)}</b>{series.map((s, si) => Number.isFinite(s.pts[hi_]) && <span key={si}><i style={{ background: s.color ?? colors[si % 4] }} />{series.length > 1 ? `${s.name}: ` : ''}{fy(s.pts[hi_])}</span>)}
      </div>}
      {n >= 6 && <div className="lchart-ctl">
        <button className="btn sm ghost" onClick={() => zoom(0.8)} aria-label="Zoom in" title="+">+</button>
        <button className="btn sm ghost" onClick={() => zoom(1.25)} aria-label="Zoom out" title="−">−</button>
        {zoomed && <button className="btn sm ghost" onClick={() => setWin([0, n - 1])} title="0 / double-click">⟲</button>}
      </div>}
    </div>
  );
}

export function Bar({ frac }: { frac: number }) {
  return <div className="bar"><i style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%` }} /></div>;
}

/** Standard end-of-game screen. */
export function ResultScreen({ title, score, scoreLabel, tiles, children, onAgain, onSetup }: {
  title?: ReactNode; score: ReactNode; scoreLabel?: ReactNode; tiles?: { k: ReactNode; v: ReactNode; cls?: string }[]; children?: ReactNode; onAgain: () => void; onSetup?: () => void;
}) {
  const t = useT();
  const { scores, lower } = useContext(GameHistoryCtx);
  const best = scores.length ? (lower ? Math.min(...scores) : Math.max(...scores)) : null;
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  return (
    <div className="col fade-in">
      <div className="panel">
        <div className="result-hero">
          <div>
            <div className="muted" style={{ fontSize: 13 }}>{title ?? t('Final score', 'Son skor')}</div>
            <div className="score"><M v={score} /></div>
            {scoreLabel && <div className="lbl2">{scoreLabel}</div>}
          </div>
          <div className="vs">
            {best !== null && <div>{t('Your best', 'En iyiniz')}<b className="gold"><M v={fmt(best, Math.abs(best) < 100 && !Number.isInteger(best) ? 1 : 0)} /></b></div>}
            {avg !== null && <div>{t('Your average', 'Ortalamanız')}<b><M v={fmt(avg, Math.abs(avg) < 100 ? 1 : 0)} /></b></div>}
            {scores.length > 0 && <div>{t('Runs', 'Oyun')}<b><M v={scores.length} /></b></div>}
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            {onSetup && <button className="btn" onClick={onSetup}>{t('Change settings', 'Ayarları değiştir')}</button>}
            <button className="btn primary lg" data-go="1" onClick={onAgain}>{t('Play again', 'Tekrar oyna')}</button>
          </div>
        </div>
      </div>
      {tiles && <Tiles items={tiles} />}
      {children}
    </div>
  );
}
