// Dashboard daily briefing: facts the app computes from local data, plus an optional AI commentary
// written only from those facts (cached for the day). Nothing is shown that the data does not contain.
import { useMemo, useRef, useState } from 'react';
import { gameById } from '../catalog';
import { explainError, streamChat, useAi } from '../lib/ai';
import { baseRules } from '../lib/aicontext';
import { loadAttempts, stats } from '../lib/attempts';
import { dayIndex, dayKey, dayProgress, type Curriculum } from '../lib/curriculum';
import { examLocked } from '../lib/examlock';
import { dueCards } from '../lib/flashcards';
import { loadPrefs, loadSettings, savePrefs, useT, type History } from '../lib/store';
import { performanceIndex, SKILLS } from '../Performance';
import { Md } from '../ui/Md';

const DAY = 86400000;
export function briefingFacts(history: History, tr: boolean): { lines: string[]; evidence: string } {
  const rows = loadAttempts(); const now = Date.now();
  const w1 = rows.filter((r) => r.ts >= now - 7 * DAY), w0 = rows.filter((r) => r.ts < now - 7 * DAY && r.ts >= now - 14 * DAY);
  const s1 = w1.length ? stats(w1) : null, s0 = w0.length ? stats(w0) : null;
  const days = new Set(rows.map((r) => dayKey(r.ts))); let streak = 0; for (let d = 0; d < 400; d++) { const k = dayKey(now - d * DAY); if (days.has(k)) streak++; else if (d > 0) break; }
  const idx = performanceIndex(history); const scored = idx.skills.filter((s) => s.score !== null).sort((a, b) => a.score! - b.score!);
  const untested = idx.skills.filter((s) => s.score === null).length;
  const due = dueCards().length;
  const cur = loadPrefs('curriculum', {} as Partial<Curriculum>); let curLine = '';
  if (cur.plan) { const i = dayIndex(cur as Curriculum); const d = cur.plan[i]; if (d) { const p = dayProgress(d, rows); curLine = `${tr ? 'Müfredat günü' : 'Curriculum day'} ${i + 1}/${cur.days}: ${d.items.map((x) => `${x.game === 'review' ? (tr ? 'hata tekrarı' : 'mistake review') : x.game === 'flash' ? (tr ? 'kartlar' : 'flashcards') : gameById(x.game)?.name ?? x.game} ${x.min} ${tr ? 'dk' : 'min'}`).join(', ')} — ${Math.round(p.done * 100)}% ${tr ? 'tamam' : 'done'}`; } }
  const lines = [
    s1 ? `${tr ? 'Son 7 gün' : 'Last 7 days'}: ${w1.length} ${tr ? 'cevap' : 'answers'}, ${Math.round(s1.acc * 100)}% ${tr ? 'doğru' : 'correct'}${s0 ? ` (${tr ? 'önceki 7 gün' : 'previous 7 days'} ${Math.round(s0.acc * 100)}%)` : ''}, ${tr ? 'medyan' : 'median'} ${(s1.medMs / 1000).toFixed(1)} s` : (tr ? 'Son 7 günde kayıtlı cevap yok.' : 'No recorded answers in the last 7 days.'),
    `${tr ? 'Seri' : 'Streak'}: ${streak} ${tr ? 'gün' : streak === 1 ? 'day' : 'days'}`,
    // a ranking needs at least two scored skills: with one, it is reported once, never as both weakest and strongest
    scored.length >= 2 ? `${tr ? 'En zayıf beceri' : 'Weakest skill'}: ${tr ? scored[0].name[1] : scored[0].name[0]} ${scored[0].score} (n=${scored[0].n}); ${tr ? 'en güçlü' : 'strongest'}: ${tr ? scored[scored.length - 1].name[1] : scored[scored.length - 1].name[0]} ${scored[scored.length - 1].score}`
      : scored.length === 1 ? (tr ? `Puanlanan tek beceri: ${scored[0].name[1]} ${scored[0].score} (n=${scored[0].n}). Sıralama için en az iki puanlı beceri gerekir.` : `Only scored skill: ${scored[0].name[0]} ${scored[0].score} (n=${scored[0].n}). A ranking needs at least two scored skills.`)
      : (tr ? 'Beceri puanı için yeterli veri yok (beceri başına 15 cevap gerekir).' : 'Not enough data for skill scores yet (15 answers per skill).'),
    `${tr ? 'Puanlanmamış beceri' : 'Skills without a score'}: ${untested}/${SKILLS.length}`,
    `${tr ? 'Tekrarı gelen kart' : 'Flashcards due'}: ${due}`,
    ...(curLine ? [curLine] : []),
  ];
  return { lines, evidence: lines.join('\n') };
}

export default function Briefing({ history, openFlash, openAiPage }: { history: History; openFlash: () => void; openAiPage: () => void }) {
  const t = useT(); const ai = useAi(); const tr = loadSettings().lang === 'tr';
  const facts = useMemo(() => briefingFacts(history, tr), [history, tr]);
  const today = dayKey(Date.now());
  const cached = loadPrefs('ai.briefing', { day: '', text: '' });
  const [text, setText] = useState(cached.day === today ? cached.text : ''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const h = useRef<{ cancel: () => void } | null>(null);
  const run = async () => {
    if (examLocked()) return;
    const lang = ai.lang === 'auto' ? (tr ? 'tr' : 'en') : ai.lang;
    setBusy(true); setErr(''); setText(''); let acc = '';
    const s = streamChat(`${baseRules(lang)}\nWrite a short daily briefing (3–5 sentences) for a trader preparing for quantitative interviews. Use ONLY the facts in <data>; do not invent numbers; end with the single most useful thing to do today in this app.\n<data>\n${facts.evidence}\n</data>`, [{ role: 'user', content: 'My briefing for today.' }], (d) => { acc += d; setText(acc); });
    h.current = s; const r = await s.done; h.current = null; setBusy(false);
    if (r.error && !acc) setErr(explainError(r.kind, r.error, lang === 'tr')); else savePrefs('ai.briefing', { day: today, text: acc });
  };
  return (
    <div className="panel col briefing">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b>{t('Daily briefing', 'Günlük brifing')}</b>
        <span className="row">
          <button className="btn sm ghost" onClick={openFlash}>{t('Learning queue', 'Öğrenme kuyruğu')}</button>
          <button className="btn sm ghost" onClick={openAiPage}>{t('Curriculum', 'Müfredat')}</button>
          {ai.enabled && (busy ? <button className="btn sm" onClick={() => h.current?.cancel()}>{t('Stop', 'Durdur')}</button> : <button className="btn sm" onClick={run}>{text ? t('Rewrite AI briefing', 'AI brifingi yeniden yaz') : t('AI briefing', 'AI brifing')}</button>)}
        </span>
      </div>
      <ul className="brief-facts">{facts.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      {text && <div className="brief-ai"><span className="faint" style={{ fontSize: 11 }}>{t('AI commentary on the facts above', 'Yukarıdaki bilgilere AI yorumu')}</span><Md text={text} /></div>}
      {err && <span className="down">{err}</span>}
    </div>
  );
}
