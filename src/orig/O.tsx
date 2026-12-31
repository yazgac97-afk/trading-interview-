// Building blocks that reproduce tradinginterview.com's own game screens (Dec 2026 captures in the archive):
// the Game Settings panel with Easy / Medium / Hard / Custom presets, the round header with grey chips, the
// "Time remaining" bar, the yellow market-event banner, the centred white board, the Result dialog,
// the per-round Evaluation, the Final Score table and "Play again".
import { usePractice } from '../lib/practice';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '../lib/store';
import { type Card, isRed, rankLabel, SUITS } from '../lib/cards';

export type Preset = 'easy' | 'medium' | 'hard' | 'custom';

/* ---------- settings ---------- */
export function OSettings({ preset, onPreset, presets = ['easy', 'medium', 'hard', 'custom'], groups, onStart, note, startLabel }: {
  preset: Preset; onPreset: (p: Preset) => void; presets?: Preset[]; groups: { title: string; items: ReactNode[] }[]; onStart: () => void; note?: string; startLabel?: string;
}) {
  const t = useT();
  const L: Record<Preset, string> = { easy: t('Easy', 'Kolay'), medium: t('Medium', 'Orta'), hard: t('Hard', 'Zor'), custom: t('Custom', 'Özel') };
  return (
    <div className="o-settings">
      <h3 className="o-h3">{t('Game Settings', 'Oyun Ayarları')}</h3>
      <div className="o-presets" role="radiogroup" aria-label={t('Difficulty', 'Zorluk')}>
        {presets.map((p) => <button key={p} role="radio" aria-checked={preset === p} className={`o-preset ${preset === p ? 'on' : ''}`} onClick={() => onPreset(p)}>{L[p]}</button>)}
      </div>
      {preset === 'custom' && <div className="o-note">{note ?? t('Custom settings do not record to leaderboard', 'Özel ayarlar skor tablosuna kaydedilmez')}</div>}
      {groups.map((g) => <div key={g.title} className="o-group"><div className="o-gtitle">{g.title}</div><div className="o-grid">{g.items}</div></div>)}
      <div className="o-startbox"><button className="o-btn o-go" data-go="1" onClick={onStart}><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 2.5v11L13 8z" /></svg>{startLabel ?? t('Start Game', 'Oyunu Başlat')}</button></div>
    </div>
  );
}
function Help({ text }: { text?: string }) { return text ? <span className="o-help" title={text} aria-label={text} tabIndex={0}>?</span> : null; }
export function OSlider({ label, help, min, max, step = 1, value, onChange, unit, disabled }: { label: string; help?: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void; unit: (v: number) => string; disabled?: boolean }) {
  return (
    <label className={`o-field ${disabled ? 'off' : ''}`}><span className="o-flabel">{label}<Help text={help} /></span>
      <span className="o-slider"><input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(+e.target.value)} aria-valuetext={unit(value)} /><span className="o-sval">{unit(value)}</span></span>
    </label>
  );
}
export function OSelect<V extends string | number | boolean>({ label, help, value, options, onChange, disabled }: { label: string; help?: string; value: V; options: { v: V; label: string }[]; onChange: (v: V) => void; disabled?: boolean }) {
  return (
    <label className={`o-field ${disabled ? 'off' : ''}`}><span className="o-flabel">{label}<Help text={help} /></span>
      <select className="o-select" value={String(value)} disabled={disabled} onChange={(e) => { const o = options.find((x) => String(x.v) === e.target.value); if (o) onChange(o.v); }}>
        {options.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.label}</option>)}
      </select>
    </label>
  );
}
export const yesNo = (t: (a: string, b: string) => string) => [{ v: true, label: t('Yes', 'Evet') }, { v: false, label: t('No', 'Hayır') }];

/* ---------- in-game ---------- */
export function OHead({ title, chips = [], onRestart }: { title: ReactNode; chips?: string[]; onRestart?: () => void }) {
  const t = useT();
  return (
    <div className="o-head"><span className="o-htitle">{title}</span>{chips.length > 0 && <span className="o-chips">{chips.map((c) => <span key={c}>{c}</span>)}</span>}
      <span className="grow" />{onRestart && <button className="o-icon" onClick={onRestart} title={t('Restart', 'Yeniden başlat')} aria-label={t('Restart', 'Yeniden başlat')}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" /></svg></button>}
    </div>
  );
}
/** "Time remaining": a line that shrinks over `seconds`; calls onEnd once. Restart it by changing `k`. */
export function OTimer({ seconds, k, onEnd, paused }: { seconds: number; k: string | number; onEnd?: () => void; paused?: boolean }) {
  const t = useT(); const practice = usePractice(); const [left, setLeft] = useState(1); const ended = useRef(false); const end = useRef(onEnd); end.current = onEnd;
  useEffect(() => {
    ended.current = false; setLeft(1); if (paused || seconds <= 0 || practice) return;
    const t0 = performance.now(); let raf = 0;
    const tick = () => { const f = Math.max(0, 1 - (performance.now() - t0) / (seconds * 1000)); setLeft(f); if (f <= 0) { if (!ended.current) { ended.current = true; end.current?.(); } return; } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [k, seconds, paused, practice]);
  if (practice) return <div className="o-timer o-prac" role="timer"><div className="o-tlabel">{t('Practice — no time limit', 'Pratik — süre sınırı yok')}</div><div className="o-track"><div className="o-fill" style={{ width: '100%', opacity: 0.35 }} /></div></div>;
  return <div className="o-timer" role="timer" aria-label={t('Time remaining', 'Kalan süre')}><div className="o-tlabel">{t('Time remaining', 'Kalan süre')}</div><div className="o-track"><div className={`o-fill ${left < 0.2 ? 'low' : ''}`} style={{ width: `${left * 100}%` }} /></div></div>;
}
export function OEvent({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return <div className="o-event" role="status"><span className="o-warn" aria-hidden="true">⚠</span><span className="o-etext">{children}</span>{onClose && <button className="o-x" onClick={onClose} aria-label="×">×</button>}</div>;
}
export function OBoard({ children }: { children: ReactNode }) { return <div className="o-board">{children}</div>; }
export function OQuote({ children }: { children: ReactNode }) { return <div className="o-quote">{children}</div>; }
export function OShares({ value, onChange, quick = [1, 5, 10], max }: { value: string; onChange: (v: string) => void; quick?: number[]; max?: number }) {
  const t = useT();
  return (
    <div className="o-shares"><div className="o-slabel">{t('Shares', 'Hisse')}</div>
      <div className="o-srow">{quick.map((q) => <button key={q} className={`o-chipbtn ${value === String(q) ? 'on' : ''}`} onClick={() => onChange(String(q))} disabled={max !== undefined && q > max}>{q}</button>)}
        <input className="o-input o-sin" inputMode="numeric" placeholder={t('Shares (integer)', 'Hisse (tam sayı)')} value={quick.includes(+value) ? '' : value} onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))} aria-label={t('Shares (integer)', 'Hisse (tam sayı)')} />
      </div>
    </div>
  );
}
export function OTrade({ onBuy, onSell, onPass, disabled, buyLabel, sellLabel }: { onBuy: () => void; onSell: () => void; onPass?: () => void; disabled?: boolean; buyLabel?: string; sellLabel?: string }) {
  const t = useT();
  return (
    <div className="o-trade">
      <button className="o-btn o-buy" onClick={onBuy} disabled={disabled}><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" /></svg>{buyLabel ?? t('Buy', 'Al')}<kbd className="o-kbd" aria-hidden="true">{t('B', 'A')}</kbd></button>
      <button className="o-btn o-sell" onClick={onSell} disabled={disabled}><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" /></svg>{sellLabel ?? t('Sell', 'Sat')}<kbd className="o-kbd" aria-hidden="true">S</kbd></button>
      {onPass && <button className="o-btn o-pass" onClick={onPass} disabled={disabled}><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8" cy="8" r="6" /><path d="M6.5 5.5v5M9.5 5.5v5" /></svg>{t('No Trade', 'İşlem Yok')}<kbd className="o-kbd" aria-hidden="true">N</kbd></button>}
    </div>
  );
}
/** One-line answer row: input + navy Submit, Enter submits. */
export function OAnswer({ value, onChange, onSubmit, placeholder, autoFocus = true, decimals }: { value: string; onChange: (v: string) => void; onSubmit: () => void; placeholder: string; autoFocus?: boolean; decimals?: boolean }) {
  const t = useT();
  return (
    <div className="o-answer">
      <input className="o-input" inputMode={decimals ? 'decimal' : 'numeric'} autoFocus={autoFocus} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,\-−]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter' && value.trim()) onSubmit(); }} aria-label={placeholder} />
      <button className="o-btn o-primary" onClick={onSubmit} disabled={!value.trim()}>{t('Submit', 'Gönder')}</button>
    </div>
  );
}
/** The site's "Result" dialog with an OK button (Enter or Esc closes). */
export function OModal({ title, children, onOk }: { title?: string; children: ReactNode; onOk: () => void }) {
  const t = useT(); const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => { ok.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onOk(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onOk]);
  return (
    <div className="o-modal-bg" role="dialog" aria-modal="true" aria-label={title ?? t('Result', 'Sonuç')}>
      <div className="o-modal"><div className="o-mhead"><b>{title ?? t('Result', 'Sonuç')}</b><button className="o-x" onClick={onOk} aria-label={t('Close', 'Kapat')}>×</button></div>
        <div className="o-mbody">{children}</div>
        <div className="o-mfoot"><button ref={ok} className="o-btn o-primary" onClick={onOk}>OK</button></div>
      </div>
    </div>
  );
}
export function OInfo({ tone = 'info', children }: { tone?: 'info' | 'good' | 'bad'; children: ReactNode }) {
  return <div className={`o-banner o-${tone}`}><span className="o-bicon" aria-hidden="true">{tone === 'good' ? '✓' : tone === 'bad' ? '!' : 'i'}</span><span>{children}</span></div>;
}

/* ---------- cards ---------- */
const PIPS: Record<number, [number, number][]> = {
  2: [[50, 22], [50, 78]], 3: [[50, 22], [50, 50], [50, 78]], 4: [[32, 22], [68, 22], [32, 78], [68, 78]],
  5: [[32, 22], [68, 22], [50, 50], [32, 78], [68, 78]], 6: [[32, 22], [68, 22], [32, 50], [68, 50], [32, 78], [68, 78]],
  7: [[32, 22], [68, 22], [50, 36], [32, 50], [68, 50], [32, 78], [68, 78]], 8: [[32, 22], [68, 22], [50, 36], [32, 50], [68, 50], [50, 64], [32, 78], [68, 78]],
  9: [[32, 20], [68, 20], [32, 40], [68, 40], [50, 50], [32, 60], [68, 60], [32, 80], [68, 80]],
  10: [[32, 20], [68, 20], [50, 30], [32, 40], [68, 40], [32, 60], [68, 60], [50, 70], [32, 80], [68, 80]],
};
/** A real-looking playing card (corner index, pips, framed court cards) or the site's grey "TI" back. */
export function OCard({ card, back, size = 'md', aceLow, label }: { card?: Card; back?: boolean; size?: 'sm' | 'md' | 'lg'; aceLow?: boolean; label?: string }) {
  if (back || !card) {
    return (
      <svg className={`o-card o-${size}`} viewBox="0 0 100 140" role="img" aria-label="face-down card">
        <rect x="1" y="1" width="98" height="138" rx="7" fill="#fff" stroke="#c9ced6" />
        <rect x="7" y="7" width="86" height="126" rx="3" fill="#6b6e73" />
        <rect x="11" y="11" width="78" height="118" rx="2" fill="none" stroke="#e9ebee" strokeWidth="1.5" />
        {[[50, 44], [50, 96]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) ${i ? 'rotate(180)' : ''}`}><circle r="17" fill="#fff" /><text y="6" textAnchor="middle" fontSize="17" fontWeight="900" fontFamily="Roboto, Arial, sans-serif" fill="#c8102e">TI</text></g>)}
      </svg>
    );
  }
  const red = isRed(card); const col = red ? '#c8102e' : '#111';
  const s = SUITS[card.s]; const r = card.r === 14 && aceLow ? 1 : card.r; const lab = rankLabel(r);
  const court = r >= 11 && r <= 13;
  return (
    <svg className={`o-card o-${size}`} viewBox="0 0 100 140" role="img" aria-label={label ?? `${lab} of ${['Spades', 'Hearts', 'Diamonds', 'Clubs'][card.s]}`}>
      <rect x="1" y="1" width="98" height="138" rx="7" fill="#fff" stroke="#c9ced6" />
      <g fill={col} fontFamily="Roboto, Arial, sans-serif" fontWeight="700">
        <text x="9" y="22" fontSize="18" textAnchor="middle" transform="translate(3 0)">{lab}</text><text x="12" y="38" fontSize="14" textAnchor="middle">{s}</text>
        <g transform="rotate(180 50 70)"><text x="9" y="22" fontSize="18" textAnchor="middle" transform="translate(3 0)">{lab}</text><text x="12" y="38" fontSize="14" textAnchor="middle">{s}</text></g>
        {court ? (
          <g>
            <rect x="22" y="20" width="56" height="100" rx="3" fill={red ? '#fdf1f1' : '#f1f3f8'} stroke={col} strokeWidth="1.2" />
            <path d="M28 64 L72 76" stroke={col} strokeWidth=".6" opacity=".4" />
            <text x="50" y="62" fontSize="30" textAnchor="middle">{lab}</text>
            <text x="50" y="92" fontSize="22" textAnchor="middle">{s}</text>
            <path d={lab === 'K' ? 'M38 30 l4 8 4-6 4 6 4-6 4 6 4-8 v10 h-24z' : lab === 'Q' ? 'M40 34 a10 6 0 0 1 20 0 l-2 6 h-16z' : 'M42 32 h16 l-3 8 h-10z'} fill={col} opacity=".85" />
          </g>
        ) : r === 1 || r === 14 ? <text x="50" y="84" fontSize="44" textAnchor="middle">{s}</text>
          : (PIPS[r] ?? []).map(([x, y], i) => <text key={i} x={x} y={y * 1.4 + 6} fontSize="19" textAnchor="middle" transform={y > 50 ? `rotate(180 ${x} ${y * 1.4})` : undefined}>{s}</text>)}
      </g>
    </svg>
  );
}

/* ---------- end of game ---------- */
export function OEvalRound({ n, children }: { n: number; children: ReactNode }) {
  const t = useT();
  return <div className="o-eround"><div className="o-ehead"><span className="o-num">{n}</span><b>{t('Round', 'Tur')} {n}</b></div>{children}</div>;
}
export function OBox({ tone = 'plain', children }: { tone?: 'plain' | 'good' | 'bad' | 'warn' | 'cards'; children: ReactNode }) { return <div className={`o-box o-${tone}`}>{children}</div>; }
export function OBal({ start, end }: { start: number; end: number }) {
  const t = useT(); const d = end - start; const f = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
  return <div className="o-bal"><span>{t('Starting balance', 'Başlangıç bakiyesi')}: {f(start)}</span><span>{t('New balance', 'Yeni bakiye')}: {f(end)} ({d >= 0 ? '+' : ''}{f(d)})</span></div>;
}
export function OFinal({ rows, title }: { rows: { k: string; v: ReactNode; strong?: boolean; tone?: 'up' | 'down' }[]; title?: string }) {
  const t = useT();
  return <div className="o-final"><h3>{title ?? t('Final Score', 'Final Skoru')}</h3>{rows.map((r) => <div key={r.k} className={`o-frow ${r.strong ? 'strong' : ''}`}><span>{r.k}</span><span className={r.tone ? `o-${r.tone}` : ''}>{r.v}</span></div>)}</div>;
}
export function OLeader({ scores, current, lower }: { scores: number[]; current: number; lower?: boolean }) {
  const t = useT(); const [open, setOpen] = useState(false);
  const top = [...scores].sort((a, b) => (lower ? a - b : b - a)).slice(0, 20);
  return (
    <div className="o-leader">
      <button className="o-lhead" onClick={() => setOpen(!open)} aria-expanded={open}><span className="o-trophy" aria-hidden="true">🏆</span><span><b>{t('Leaderboard', 'Skor tablosu')}</b><small>{t('Your top 20 runs on this device', 'Bu cihazdaki en iyi 20 oyununuz')}</small></span></button>
      {open && <ol className="o-ltable">{top.length ? top.map((s, i) => <li key={i} className={s === current ? 'me' : ''}><span>{i + 1}</span><span>{Number.isInteger(s) ? s : s.toFixed(1)}</span></li>) : <li className="faint">{t('No earlier runs yet.', 'Henüz önceki oyun yok.')}</li>}</ol>}
    </div>
  );
}
export function OEnd({ children, onAgain }: { children: ReactNode; onAgain: () => void }) {
  const t = useT();
  return <div className="o-end">{children}<div className="o-start"><button className="o-btn o-primary o-lg" data-go="1" onClick={onAgain} autoFocus>{t('Play again', 'Tekrar oyna')}</button></div></div>;
}

/** A die: face down it shows the site's "TI" square, face up the pips. */
export function ODie({ value, back, size = 'md' }: { value?: number; back?: boolean; size?: 'sm' | 'md' }) {
  const P: Record<number, [number, number][]> = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
  return (
    <svg className={`o-die o-${size}`} viewBox="0 0 100 100" role="img" aria-label={back || !value ? 'die face down' : `die showing ${value}`}>
      <rect x="3" y="3" width="94" height="94" rx="14" fill="#fff" stroke="#d3d7de" strokeWidth="2" />
      {back || !value ? <text x="50" y="66" textAnchor="middle" fontSize="46" fontWeight="900" fontFamily="Roboto, Arial, sans-serif"><tspan fill="#111">T</tspan><tspan fill="#c8102e">I</tspan></text>
        : (P[value] ?? []).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8.5" fill="#1a1a1a" />)}
    </svg>
  );
}
/** "Game Review": four tiles and a per-round table, as at the end of the dice games. */
export function OReview({ tiles, head, rows }: { tiles: { k: string; v: ReactNode; tone?: 'up' | 'down' }[]; head: string[]; rows: ReactNode[][] }) {
  const t = useT();
  return (
    <div className="o-review"><h3>{t('Game Review', 'Oyun İncelemesi')}</h3><div className="o-rsub">{t("Here's a breakdown of each round", 'Her turun dökümü')}</div>
      <div className="o-rtiles">{tiles.map((x) => <div key={x.k}><span>{x.k}</span><b className={x.tone ? `o-${x.tone}` : ''}>{x.v}</b></div>)}</div>
      <div className="o-rscroll"><table className="o-rtable"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>
    </div>
  );
}
