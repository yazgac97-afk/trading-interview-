/** @jsxImportSource ../mathjsx */
// Full-screen play stage, laid out like the original TradingInterview mobile trainer: while a game runs, nothing but
// the question, the answer line and a large keypad. ✕ and pause at the top left, TIME and SCORE at the top right.
// The menus, tabs and side panels come back when the round ends. Same layout on the phone, the unfolded Fold and Windows.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../lib/store';

export function PlayStage({ time, score, scoreLabel, onExit, pause, children, sub }: {
  time?: ReactNode; score?: ReactNode; scoreLabel?: string;
  /** ✕: ends the round (results are shown as with "Finish now"); asks once so a stray tap never ends a test */
  onExit: () => void;
  /** pause/resume; left out where pausing would bend the rules (reference tests) */
  pause?: { paused: boolean; toggle: () => void };
  /** small line under the bar (question number, level, per-question time) */
  sub?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const [ask, setAsk] = useState(false);
  useEffect(() => { document.body.classList.add('playing'); return () => document.body.classList.remove('playing'); }, []);
  // the question strip keeps the current question in view
  useEffect(() => { document.querySelector('.stage-qnav .cur')?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      if (ask) setAsk(false); else if (pause && !pause.paused) pause.toggle(); else setAsk(true);
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [ask, pause]);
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
      {sub && <div className="stage-sub" data-plain="1">{sub}</div>}
      <div className={`stage-body ${pause?.paused ? 'paused' : ''}`}>{children}</div>
      {pause?.paused && <div className="stage-cover"><div className="stage-cover-t">{t('Paused', 'Duraklatıldı')}</div><button className="stage-ok" onClick={pause.toggle} autoFocus>{t('Resume', 'Devam et')}</button></div>}
      {ask && <div className="stage-cover" role="alertdialog" aria-label={t('End the round?', 'Tur bitsin mi?')}>
        <div className="stage-cover-t">{t('End the round now?', 'Tur şimdi bitsin mi?')}</div>
        <div className="stage-cover-s">{t('Your answers so far are scored; unanswered questions count as blank.', 'Şu ana kadarki cevaplar puanlanır; cevaplanmayanlar boş sayılır.')}</div>
        <div className="row" style={{ gap: 12, justifyContent: 'center' }}>
          <button className="stage-key" onClick={() => setAsk(false)} autoFocus>{t('Keep playing', 'Devam et')}</button>
          <button className="stage-ok" onClick={() => { setAsk(false); onExit(); }}>{t('End', 'Bitir')}</button>
        </div>
      </div>}
    </div>,
    document.body,
  );
}

/** Clock text for the bar: m:ss, red in the last seconds; plain text, never typeset. */
export function StageClock({ endAt, now, warn = 15, elapsed }: { endAt?: number; now: number; warn?: number; elapsed?: number }) {
  const secs = endAt !== undefined && Number.isFinite(endAt) ? Math.max(0, (endAt - now) / 1000) : (elapsed ?? 0);
  const s = Math.floor(secs);
  const txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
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
