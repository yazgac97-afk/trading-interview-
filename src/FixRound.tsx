/** @jsxImportSource ./mathjsx */
// Fix round: from one maths mistake to the skill behind it.
//   1. exact retry of the question (Coach: evidence from the numbers, then the fast path on request)
//   2. three new questions of the same skill and size
//   3. a summary that keeps the first attempt, the retry and the new examples apart
// Every answer is logged once (mode Coach, config "fix-round", so it never counts as an independent result);
// the mistake's review box moves once, when the round ends. The round survives closing the app.
import { useEffect, useMemo, useRef, useState } from 'react';
import { logAttempt, newSession, type Attempt } from './lib/attempts';
import { evidence, fastPath, loadRound, saveRound, similar, skillName, correct, type FixRound } from './lib/fixround';
import { parseExact, draftNote } from './lib/rational';
import { loadPrefs, savePrefs, useLang, useT } from './lib/store';
import { sfx } from './lib/sound';
import { answerNow } from './lib/gameplay';
import { Keypad, M, NumBox } from './ui/kit';

const DAY = 86400000;
const MBOX = [0, 1, 3, 7, 21, 60];

export function startRound(a: Attempt): FixRound {
  const r: FixRound = { id: newSession(), g: a.g, k: a.k, q: a.q, a: a.a, first: { u: a.u, ts: a.ts }, sims: similar(a.q, 3), simAns: [null, null, null], startedAt: Date.now() };
  saveRound(r); return r;
}

export default function FixRoundPage({ openMistake, done }: { openMistake: (key: string) => void; done: () => void }) {
  const t = useT(); const lang = useLang();
  const [r, setR] = useState<FixRound | null>(() => loadRound());
  const [val, setVal] = useState('');
  const [tried, setTried] = useState(false);
  const [shown, setShown] = useState(Date.now());
  const [fb, setFb] = useState<null | { u: string; ok: boolean; q: string; a: string }>(null); // feedback on the answer just given
  const [fast, setFast] = useState(false);
  const sid = useRef(r?.id ?? newSession());
  const busy = useRef(false);
  const contRef = useRef<HTMLButtonElement>(null);
  const update = (n: FixRound) => { setR(n); saveRound(n); };

  const step: 'retry' | number | 'summary' = !r ? 'summary' : !r.retry ? 'retry' : r.simAns.findIndex((x) => !x) >= 0 ? r.simAns.findIndex((x) => !x) : 'summary';
  const cur = !r ? null : step === 'retry' ? { q: r.q, a: r.a } : typeof step === 'number' ? r.sims[step] : null;
  useEffect(() => { setShown(Date.now()); busy.current = false; }, [step]);

  // the round is over: move the mistake's review box once
  useEffect(() => {
    if (!r || step !== 'summary' || r.applied || fb) return;
    const meta = loadPrefs('mistakes', {} as Record<string, { cls?: string; box: number; due: number }>);
    const key = `${r.g}|${r.q}`; const good = !!r.retry?.ok && r.simAns.filter((x) => x?.ok).length >= 2;
    const box = good ? Math.min(MBOX.length - 1, (meta[key]?.box ?? 0) + 1) : 0;
    meta[key] = { ...meta[key], box, due: Date.now() + MBOX[box] * DAY }; savePrefs('mistakes', meta);
    update({ ...r, applied: true, finishedAt: Date.now() });
  }, [step, fb]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return <div className="col"><h1>{t('Fix round', 'Hata turu')}</h1><div className="banner info">{t('No round in progress. Start one from Today or from Mistake review.', 'Devam eden tur yok. Bugün ekranından veya Hata tekrarından başlatın.')}</div><div><button className="btn" onClick={done}>{t('Back', 'Geri')}</button></div></div>;

  const submit = () => {
    if (!cur || fb || busy.current) return;
    const p = parseExact(val); if (p.kind !== 'ok') { setTried(true); return; }
    busy.current = true;
    const ok = correct(val, cur.a); const ms = answerNow() - shown;
    ok ? sfx.good() : sfx.bad();
    logAttempt({ ts: Date.now(), g: r.g, m: 'coach', s: sid.current, k: r.k, q: cur.q, a: cur.a, u: val, ok, ms, c: 'fix-round', x: step === 'retry' ? { retry: 1 } : { variant: 1 } });
    if (step === 'retry') update({ ...r, retry: { u: val, ok, ms } });
    else if (typeof step === 'number') { const sa = [...r.simAns]; sa[step] = { u: val, ok, ms }; update({ ...r, simAns: sa }); }
    setFb({ u: val, ok, q: cur.q, a: cur.a }); setFast(false); setVal(''); setTried(false);
  };
  const cont = () => { setFb(null); setFast(false); };

  const skill = skillName(r.k, lang);
  const simOk = r.simAns.filter((x) => x?.ok).length;
  const note = val.trim() ? (() => { const p = parseExact(val); return tried || p.kind === 'zero' || p.kind === 'ambiguous' ? draftNote(p, lang) : ''; })() : '';

  if (step === 'summary' && !fb) {
    return (
      <div className="col fix-round" style={{ maxWidth: 720 }}>
        <h1>{t('Fix round: summary', 'Hata turu: özet')}</h1>
        <div className="panel col" data-plain="1">
          <div className="fix-sum-head" data-plain="1">{t(`New examples ${simOk} / 3`, `Yeni örneklerde ${simOk}/3`)}</div>
          <table className="t dense"><tbody>
            <tr><td>{t('First attempt', 'İlk deneme')}</td><td><M v={r.q} /></td><td className="r down">{r.first.u}</td><td className="faint">{new Date(r.first.ts).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB')}</td></tr>
            <tr><td>{t('Exact retry', 'Birebir tekrar')}</td><td><M v={r.q} /></td><td className={`r ${r.retry?.ok ? 'up' : 'down'}`}>{r.retry?.u} {r.retry?.ok ? '✓' : '✗'}</td><td className="faint">{t('Coach', 'Koç')}</td></tr>
            {r.sims.map((s, i) => <tr key={i}><td>{t(`New example ${i + 1}`, `Yeni örnek ${i + 1}`)}</td><td><M v={s.q} /></td><td className={`r ${r.simAns[i]?.ok ? 'up' : 'down'}`}>{r.simAns[i]?.u} {r.simAns[i]?.ok ? '✓' : `✗ (${s.a})`}</td><td className="faint">{t('Coach', 'Koç')}</td></tr>)}
          </tbody></table>
          <p className="muted" style={{ margin: 0 }}>{t('The first attempt stays in your history as it was. The retry and the new examples are Coach answers: they move this mistake’s review date once and do not change records or the skill index.', 'İlk deneme geçmişte olduğu gibi kalır. Tekrar ve yeni örnekler Koç cevaplarıdır: bu hatanın tekrar tarihini bir kez günceller, rekorları ve beceri endeksini değiştirmez.')}</p>
        </div>
        <div className="row">
          <button className="btn primary" autoFocus onClick={() => openMistake(`${r.g}|${r.q}`)}>{t('Review the first question', 'İlk soruyu incele')}</button>
          <button className="btn" onClick={() => { const n = { ...r, sims: similar(r.q, 3), simAns: [null, null, null], applied: false }; update(n); }}>{t('Three more new questions', 'Üç yeni soru daha')}</button>
          <button className="btn ghost" onClick={() => { saveRound(null); done(); }}>{t('Finish', 'Bitir')}</button>
        </div>
      </div>
    );
  }

  const show = fb ?? null;
  const ev = show && !show.ok ? evidence(show.q, show.a, show.u, lang) : [];
  const fp = show ? fastPath(show.q, show.a, lang) : null;
  const stepLabel = step === 'retry' ? t('Step 1 of 2 · exact retry', 'Adım 1/2 · birebir tekrar') : t(`Step 2 of 2 · new question ${(step as number) + 1} of 3`, `Adım 2/2 · yeni soru ${(step as number) + 1}/3`);
  return (
    <div className="col fix-round" style={{ maxWidth: 640, margin: '0 auto' }}>
      <div className="row" style={{ justifyContent: 'space-between' }} data-plain="1"><b data-plain="1">{t('Fix round', 'Hata turu')} · {skill}</b><span className="faint" data-plain="1">{fb ? t('Feedback', 'Geri bildirim') : stepLabel}</span></div>
      <div className="panel">
        <div className="qbig"><M big v={`${(show ?? cur)!.q} = ?`} /></div>
        {show ? (
          <div className="col" style={{ gap: 6 }} role="status">
            {show.ok ? <div className="up" data-plain="1"><b>✓ {t('Correct', 'Doğru')}</b> · {show.u}</div>
              : <>{ev.map((line, i) => <div key={i} className={i === 0 ? 'down' : ''} data-plain={i === 0 ? '1' : undefined}>{i === 0 ? <b>{line}</b> : <MathLine s={line} />}</div>)}</>}
            {fp && (fast ? <div className="hint"><MathLine s={fp} /></div> : <div><button className="btn ghost sm" onClick={() => { setFast(true); requestAnimationFrame(() => contRef.current?.focus()); }}>{t('Show the fast path', 'Hızlı yolu göster')} (H)</button></div>)}
            <div><button ref={contRef} className="btn primary" autoFocus onClick={cont} onKeyDown={(e) => { if (e.key.toLowerCase() === 'h' && fp) { e.preventDefault(); setFast(true); } }}>{t('Continue', 'Devam')} ↵</button></div>
          </div>
        ) : (
          <div className="col">
            <div className="row"><div className="grow"><NumBox value={val} onChange={(v) => { setVal(v); setTried(false); }} onEnter={submit} big autoFocus padOnly /></div><button className="btn primary lg" onClick={submit} aria-label={t('Send', 'Gönder')}>{t('Send', 'Gönder')}</button></div>
            {note && <div className="draft-note" role="status" data-plain="1">{note}</div>}
            <Keypad value={val} onChange={(v) => { setVal(v); setTried(false); }} onEnter={submit} allowFrac={/\//.test(r.a)} />
          </div>
        )}
      </div>
      <div className="faint" style={{ fontSize: 12 }} data-plain="1">{t(`Started from your answer ${r.first.u} to ${r.q}.`, `${r.q} sorusuna verdiğin ${r.first.u} cevabından başladı.`)}</div>
    </div>
  );
}

/** A line with a small calculation in it: typeset the calculation, keep the words. */
function MathLine({ s }: { s: string }) { return <span>{s}</span>; }
export const useFixRound = () => useMemo(() => loadRound(), []);
