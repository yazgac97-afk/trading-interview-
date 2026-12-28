// "Test Complete!" — the results screen of the site's math and sequence tests: Final Score and Time Used
// cards, Back to Start, then every question with your answer, the correct answer (or the options with the
// chosen and right one marked), the points and the time taken, and the explanation when there is one.
import type { ReactNode } from 'react';
import { useT } from '../lib/store';

export interface TCRow { q: ReactNode; your?: ReactNode; correct: ReactNode; ok: boolean | null; ms?: number; options?: { label: string; chosen: boolean; right: boolean }[]; explain?: ReactNode; pts?: number }
export function TestComplete({ score, right, wrong, total, usedMs, limitMs, rows, onBack, onAgain, children }: { score: number; right: number; wrong: number; total: number; usedMs: number; limitMs?: number; rows: TCRow[]; onBack: () => void; onAgain?: () => void; children?: ReactNode }) {
  const t = useT();
  const mmss = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const perMin = usedMs > 0 ? (score / (usedMs / 60000)).toFixed(1) : '0.0';
  return (
    <div className="tc">
      <h2 className="tc-h">{t('Test Complete!', 'Test Tamamlandı!')}</h2>
      <div className="tc-cards">
        <div className="tc-card"><span className="tc-ic s">◎</span><div><small>{t('FINAL SCORE', 'SON PUAN')}</small><b data-plain="1">{score}</b></div>
          <i className="tc-bar"><u className="ok" style={{ width: `${total ? (100 * right) / total : 0}%` }} /><u className="bad" style={{ width: `${total ? (100 * wrong) / total : 0}%` }} /></i>
          <small className="tc-foot" data-plain="1"><span><em className="ok">●</em> {right} {t('right', 'doğru')}</span><span><em className="bad">●</em> {wrong} {t('wrong', 'yanlış')}</span><span className="grow" /><span>{total} {t('questions', 'soru')}</span></small></div>
        <div className="tc-card"><span className="tc-ic t">◷</span><div><small>{t('TIME USED', 'KULLANILAN SÜRE')}</small><b data-plain="1">{mmss(usedMs)}</b></div>
          <i className="tc-bar"><u className="time" style={{ width: `${limitMs ? Math.min(100, (100 * usedMs) / limitMs) : 100}%` }} /></i>
          <small className="tc-foot" data-plain="1"><span><b>{perMin}</b> {t('points/min', 'puan/dk')}</span><span className="grow" />{limitMs ? <span>{t('of', '/')} {mmss(limitMs)}</span> : null}</small></div>
      </div>
      <div className="tc-btns"><button className="o-btn fr-ghost sm" onClick={onBack}>↺ {t('Back to Start', 'Başa Dön')}</button>{onAgain && <button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Try again', 'Tekrar dene')}</button>}</div>
      {children}
      <div className="tc-list">{rows.map((r, i) => (
        <div key={i} className="tc-q">
          <div className="tc-qh"><span className={`tc-st ${r.ok === true ? 'ok' : r.ok === false ? 'bad' : 'skip'}`}>{r.ok === true ? '✓' : r.ok === false ? '✕' : '–'}</span><b>{t('QUESTION', 'SORU')} {i + 1}</b><span className="grow" /><span className={`tc-pts ${r.ok === true ? 'ok' : r.ok === false ? 'bad' : ''}`} data-plain="1">{r.pts !== undefined ? (r.pts > 0 ? `+${r.pts}` : r.pts) : r.ok === true ? '+1' : r.ok === false ? '-1' : '0'}</span>{r.ms !== undefined && <small data-plain="1">{(r.ms / 1000).toFixed(1)} sec</small>}</div>
          <div className="tc-qq">{r.q}</div>
          {r.options ? <div className="tc-opts">{r.options.map((o, k) => <span key={k} className={`${o.right ? 'right' : ''} ${o.chosen && !o.right ? 'wrong' : ''} ${o.chosen ? 'chosen' : ''}`} data-plain="1">{String.fromCharCode(65 + k)}) {o.label}</span>)}</div>
            : <div className="tc-ans"><small>{t('Your answer', 'Cevabınız')}: {r.your ?? '—'}</small><small>{t('Correct answer', 'Doğru cevap')}: {r.correct}</small></div>}
          {r.explain && <div className="tc-ex">{r.explain}</div>}
        </div>))}</div>
    </div>
  );
}
