/** @jsxImportSource ../mathjsx */
// Full-screen play stage, laid out like the original TradingInterview mobile trainer: while a game runs, nothing but
// the question, the answer line and a large keypad. ✕ and pause at the top left, TIME and SCORE at the top right.
// The menus, tabs and side panels come back when the round ends.
// 3.3.2: that full-screen layout is for phones and the Fold. On a wide screen (Windows, a large window) the same games
// run inside the page as on tradinginterview.com: the top menu stays, a thin status row (time remaining, question,
// score) with a 3 px progress line, the question centred, answer cards in one row or an answer box with Submit.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../lib/store';
import { usePractice } from '../lib/practice';

const DESK_Q = '(min-width: 1000px) and (min-height: 560px)';
/** true on a wide screen, where the games use the site's in-page test layout instead of the full-screen phone stage */
export function useDeskStage() {
  const [d, setD] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(DESK_Q).matches);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(DESK_Q); const f = () => setD(m.matches);
    m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f);
  }, []);
  return d;
}

export function PlayStage({ time, score, scoreLabel, onExit, pause, children, sub, countdown, progress, qLabel }: {
  time?: ReactNode; score?: ReactNode; scoreLabel?: string;
  /** the clock counts down (labelled "Time remaining" on the wide layout) */
  countdown?: boolean;
  /** "Question 3 / 80": in the status row of the wide layout, in the line under the bar on the phone */
  qLabel?: ReactNode;
  /** 0…1 for the thin progress line of the wide layout: time left on a clock, otherwise questions done */
  progress?: number;
  /** ✕: ends the round (results are shown as with "Finish now"); asks once so a stray tap never ends a test */
  onExit: () => void;
  /** pause/resume; left out where pausing would bend the rules (reference tests) */
  pause?: { paused: boolean; toggle: () => void };
  /** small line under the bar (question number, level, per-question time) */
  sub?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const desk = useDeskStage();
  const practice = usePractice();
  if (practice && countdown) { countdown = false; progress = undefined; }
  const [ask, setAsk] = useState(false);
  useEffect(() => { const c = desk ? 'playing-desk' : 'playing'; document.body.classList.add(c); return () => document.body.classList.remove(c); }, [desk]);
  // the wide layout starts at the top of the page, under the menu, like the site after Start Test
  useEffect(() => { if (desk) document.querySelector('.main')?.scrollTo({ top: 0 }); }, [desk]);
  // the question strip keeps the current question in view
  useEffect(() => { document.querySelector('.stage-qnav .cur')?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as HTMLElement | null)?.closest?.('.ai-drawer')) return;
      e.preventDefault(); e.stopPropagation();
      if (ask) setAsk(false); else if (pause && !pause.paused) pause.toggle(); else setAsk(true);
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [ask, pause]);
  const covers = <>
      {pause?.paused && <div className="stage-cover"><div className="stage-cover-t">{t('Paused', 'Duraklatıldı')}</div><button className="stage-ok" onClick={pause.toggle} autoFocus>{t('Resume', 'Devam et')}</button></div>}
      {ask && <div className="stage-cover" role="alertdialog" aria-label={t('End the round?', 'Tur bitsin mi?')}>
        <div className="stage-cover-t">{t('End the round now?', 'Tur şimdi bitsin mi?')}</div>
        <div className="stage-cover-s">{t('Your answers so far are scored; unanswered questions count as blank.', 'Şu ana kadarki cevaplar puanlanır; cevaplanmayanlar boş sayılır.')}</div>
        <div className="row" style={{ gap: 12, justifyContent: 'center' }}>
          <button className="stage-key" onClick={() => setAsk(false)} autoFocus>{t('Keep playing', 'Devam et')}</button>
          <button className="stage-ok" onClick={() => { setAsk(false); onExit(); }}>{t('End', 'Bitir')}</button>
        </div>
      </div>}
  </>;
  if (desk) {
    const pct = progress === undefined || !Number.isFinite(progress) ? undefined : Math.max(0, Math.min(1, progress)) * 100;
    return (
      <div className="stage desk" role="region" aria-label={t('Game in progress', 'Oyun sürüyor')}>
        <div className="sd-status" data-plain="1">
          <div className="sd-timer" data-plain="1">{time !== undefined && <><span data-plain="1">{practice ? t('Practice — no limit', 'Pratik — sınırsız') : countdown ? t('Time remaining', 'Kalan süre') : t('Time', 'Süre')}</span><b>{time}</b></>}</div>
          <div className="sd-stats">
            {qLabel && <span className="sd-stat sd-q" data-plain="1">{qLabel}</span>}
            {score !== undefined && <span className="sd-stat" data-plain="1">{scoreLabel ?? t('Score', 'Skor')} <b data-plain="1">{score}</b></span>}
          </div>
          {pause ? <button className="sd-icon" onClick={pause.toggle} aria-label={pause.paused ? t('Resume', 'Devam') : t('Pause', 'Duraklat')} aria-pressed={pause.paused} title={pause.paused ? t('Resume', 'Devam') : t('Pause', 'Duraklat')}>
            {pause.paused ? <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z" /></svg> : <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1" /><rect x="14" y="4" width="5" height="16" rx="1" /></svg>}
          </button> : <span />}
          <button className="sd-stop" onClick={() => setAsk(true)} title={t('End the test (Esc)', 'Testi bitir (Esc)')}><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="1.5" fill="currentColor" /></svg>{t('End', 'Bitir')}</button>
          <div className="sd-track"><div className="sd-bar" style={{ width: pct === undefined ? '100%' : `${pct}%`, opacity: pct === undefined ? 0 : 1 }} /></div>
        </div>
        {sub && <div className="sd-subrow" data-plain="1">{sub}</div>}
        <div className={`stage-body ${pause?.paused ? 'paused' : ''}`}>{children}</div>
        {covers}
      </div>
    );
  }
  return createPortal(
    <div className="stage" role="dialog" aria-modal="true" aria-label={t('Game in progress', 'Oyun sürüyor')}>
      <div className="stage-bar">
        <div className="stage-left">
          <button className="stage-icon" onClick={() => setAsk(true)} aria-label={t('End the round', 'Turu bitir')} title={t('End the round (Esc)', 'Turu bitir (Esc)')}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
          {pause && <button className="stage-icon" onClick={pause.toggle} aria-label={pause.paused ? t('Resume', 'Devam') : t('Pause', 'Duraklat')} aria-pressed={pause.paused}>
            {pause.paused
              ? <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z" /></svg>
              : <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="6" y="4.5" width="4" height="15" rx="1" /><rect x="14" y="4.5" width="4" height="15" rx="1" /></svg>}
          </button>}
        </div>
        <div className="stage-right" data-plain="1">
          {time !== undefined && <div className="stage-stat"><span data-plain="1">{t('TIME', 'SÜRE')}</span><b data-plain="1">{time}</b></div>}
          {score !== undefined && <div className="stage-stat score"><span data-plain="1">{scoreLabel ?? t('SCORE', 'SKOR')}</span><b data-plain="1">{score}</b></div>}
        </div>
      </div>
      {(sub || qLabel) && <div className="stage-sub" data-plain="1">{qLabel && <span data-plain="1">{qLabel}</span>}{sub}</div>}
      <div className={`stage-body ${pause?.paused ? 'paused' : ''}`}>{children}</div>
      {covers}
    </div>,
    document.body,
  );
}

/** Clock text for the bar: m:ss, red in the last seconds; plain text, never typeset. */
export function StageClock({ endAt, now, warn = 15, elapsed }: { endAt?: number; now: number; warn?: number; elapsed?: number }) {
  const practice = usePractice();
  const desk0 = useDeskStage();
  if (practice && endAt !== undefined && Number.isFinite(endAt)) return <span data-plain="1" title="Practice / Pratik">∞</span>;
  const secs = endAt !== undefined && Number.isFinite(endAt) ? Math.max(0, (endAt - now) / 1000) : (elapsed ?? 0);
  const s = Math.floor(secs);
  const desk = desk0;
  const mm = Math.floor(s / 60);
  const txt = `${desk ? String(mm).padStart(2, '0') : mm}:${String(s % 60).padStart(2, '0')}`;
  return <span data-plain="1" className={endAt !== undefined && Number.isFinite(endAt) && secs <= warn ? 'low' : ''}>{txt}</span>;
}

/** The answer under the question: what you typed, large, on a line; "?" while empty. */
export function AnswerLine({ value, children }: { value: string; children?: ReactNode }) {
  return <div className={`stage-answer ${value ? '' : 'empty'}`}>{children}</div>;
}

/** The large keypad of the original trainer: 1–9, . 0 /, − DEL OK (plus a space key for mixed numbers when needed). */
export function BigPad({ value, onChange, onEnter, allowFrac = true, allowNeg = true, allowDot = true, allowSpace = false }: {
  value: string; onChange: (s: string) => void; onEnter: () => void; allowFrac?: boolean; allowNeg?: boolean; allowDot?: boolean; allowSpace?: boolean;
}) {
  const t = useT();
  const desk = useDeskStage();
  if (desk) return <button type="button" className="sd-submit" onPointerDown={(e) => e.preventDefault()} onClick={onEnter}>{t('Submit', 'Gönder')}<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M13 3v5.5H3.5M6.5 5.5l-3 3 3 3" /></svg></button>;
  const press = (k: string) => {
    if (k === 'DEL') onChange(value.slice(0, -1));
    else if (k === 'OK') onEnter();
    else if (k === '−') onChange(value.startsWith('-') ? value.slice(1) : '-' + value);
    else if (k === '␣') { if (value && !value.endsWith(' ')) onChange(value + ' '); }
    else onChange(value + k);
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', allowDot ? '.' : '', '0', allowFrac ? '/' : '', allowNeg ? '−' : '', 'DEL', 'OK'];
  const aria: Record<string, string> = { DEL: t('Delete', 'Sil'), OK: t('Submit', 'Gönder'), '−': t('Minus', 'Eksi'), '/': t('Fraction bar', 'Kesir çizgisi'), '.': t('Decimal point', 'Ondalık nokta') };
  return (
    <div className="stage-pad">
      {allowSpace && <button type="button" data-plain="1" className="stage-key space" onPointerDown={(e) => e.preventDefault()} onClick={() => press('␣')} aria-label={t('Space, for a mixed number such as 5 1/2', 'Boşluk, 5 1/2 gibi tam sayılı kesir için')}>{t('space · 5 1/2', 'boşluk · 5 1/2')}</button>}
      <div className="stage-keys">
        {keys.map((k, i) => k
          ? <button key={i} type="button" data-plain="1" className={`stage-key ${k === 'OK' ? 'ok' : k === 'DEL' ? 'del' : ''}`} onPointerDown={(e) => e.preventDefault()} onClick={() => press(k)} aria-label={aria[k]}>{k === '−' ? '—' : k}</button>
          : <span key={i} />)}
      </div>
    </div>
  );
}
