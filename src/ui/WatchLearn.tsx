// "Watch and learn": an animated walkthrough of a game built from its own rule page, plus — for games whose
// questions come from a generator — a live demo that solves real generated questions with the fastest method.
// Every demo question is generated once and kept, so rewinding shows exactly the same question again.
import { useEffect, useMemo, useState } from 'react';
import type { Rules } from '../content/types';
import { useT } from '../lib/store';
import { genPreset } from '../lib/mathgen';
import { genSeq } from '../lib/seqgen';
import { explainMath } from '../lib/mathexplain';
import { MathText, Seg, Tex } from './kit';
import type { B } from '../catalog';

type Slide = { kind: 'text' | 'step' | 'formula' | 'demo'; title: B; body?: B; tex?: string; n?: number; of?: number; demo?: Demo };
interface Demo { q: string; a: string; method: B }

const MATH: Record<string, 'int' | 'dec' | 'frac' | 'full' | 'firm' | 'firmhk'> = { 'mt-flow-hk': 'firmhk', 'mm-int': 'int', 'mm-dec': 'dec', 'mm-frac': 'frac', 'mm-full': 'full', 'mm-custom': 'full', 'mt-akuna': 'firm', 'mt-ao': 'firm', 'mt-flow': 'firm' };
const SEQ: Record<string, 'easy' | 'medium' | 'hard'> = { 'seq-easy': 'easy', 'seq-med': 'medium', 'seq-hard': 'hard', 'st-akuna': 'medium', 'st-ao': 'medium', 'st-flow': 'hard' };

export const hasLiveDemo = (id: string) => id in MATH || id in SEQ;

function demos(id: string, n: number): Demo[] {
  const out: Demo[] = [];
  for (let i = 0; i < n; i++) {
    if (MATH[id]) {
      const q = genPreset(MATH[id]); const ex = explainMath(q.text, q.display);
      out.push({ q: q.text, a: q.display, method: ex ? ex.fast : [`Answer: ${q.display}`, `Cevap: ${q.display}`] });
    } else if (SEQ[id]) {
      const s = genSeq(SEQ[id]);
      out.push({ q: `${s.terms.join(', ')}, ?`, a: s.answer, method: s.rule });
    }
  }
  return out;
}

function buildSlides(r: Rules, id: string): Slide[] {
  const S: Slide[] = [{ kind: 'text', title: ['What this game is', 'Bu oyun nedir'], body: r.summary }];
  if (r.why) S.push({ kind: 'text', title: ['Why firms use it', 'Firmalar neden kullanır'], body: r.why });
  r.steps.forEach((s, i) => S.push({ kind: 'step', title: s.t, body: s.d, n: i + 1, of: r.steps.length }));
  if (r.scoring.length) S.push({ kind: 'text', title: ['How it is scored', 'Nasıl puanlanır'], body: [r.scoring.map((x) => `• ${x[0]}`).join('\n'), r.scoring.map((x) => `• ${x[1]}`).join('\n')] });
  (r.formulas ?? []).slice(0, 3).forEach((f) => S.push({ kind: 'formula', title: ['Key formula', 'Temel formül'], tex: f.tex, body: f.note }));
  if (r.example) S.push({ kind: 'text', title: ['Worked example', 'Çözümlü örnek'], body: r.example });
  demos(id, hasLiveDemo(id) ? 6 : 0).forEach((d, i, a) => S.push({ kind: 'demo', title: ['Live demo', 'Canlı gösterim'], demo: d, n: i + 1, of: a.length }));
  r.tricks.slice(0, 4).forEach((x, i) => S.push({ kind: 'text', title: [`Strategy ${i + 1}`, `Strateji ${i + 1}`], body: x }));
  if (r.mistakes?.length) S.push({ kind: 'text', title: ['Common mistakes', 'Sık yapılan hatalar'], body: [r.mistakes.map((x) => `• ${x[0]}`).join('\n'), r.mistakes.map((x) => `• ${x[1]}`).join('\n')] });
  return S;
}

export function WatchLearn({ rules, gameId, onClose, takeControl }: { rules: Rules; gameId: string; onClose: () => void; takeControl: () => void }) {
  const t = useT();
  const slides = useMemo(() => buildSlides(rules, gameId), [rules, gameId]);
  const [i, setI] = useState(0); const [playing, setPlaying] = useState(true); const [speed, setSpeed] = useState(1);
  const [typed, setTyped] = useState(0); // demo: characters of the answer typed so far
  const s = slides[i];
  const readMs = (x: Slide) => x.kind === 'demo' ? 5200 : Math.min(14000, 2600 + 38 * ((x.body?.[0]?.length ?? 0) + (x.tex?.length ?? 0)));
  useEffect(() => { setTyped(0); }, [i]);
  useEffect(() => {
    if (!playing) return;
    if (s.kind === 'demo' && typed < s.demo!.a.length) { const id = setTimeout(() => setTyped((n) => n + 1), (typed === 0 ? 1400 : 180) / speed); return () => clearTimeout(id); }
    if (i >= slides.length - 1) { setPlaying(false); return; }
    const id = setTimeout(() => setI((x) => x + 1), readMs(s) / speed);
    return () => clearTimeout(id);
  }, [playing, i, typed, speed, s, slides.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      // the game underneath must not react while the walkthrough is open
      e.stopPropagation();
      if (e.key === 'Escape') onClose(); else if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.key === 'ArrowRight') setI((x) => Math.min(slides.length - 1, x + 1)); else if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true);
  }, [slides.length, onClose]);
  const showAll = !playing || s.kind !== 'demo' || typed >= (s.demo?.a.length ?? 0);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel watch" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('Watch and learn', 'İzle ve öğren')}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>{t('Watch and learn', 'İzle ve öğren')}</b>
          <span className="mono faint">{i + 1} / {slides.length}</span>
          <button className="btn sm ghost" onClick={onClose} aria-label={t('Close', 'Kapat')}>×</button>
        </div>
        <div className="watch-progress">{slides.map((_, k) => <button key={k} className={k < i ? 'done' : k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`${k + 1}`} />)}</div>
        <div className="watch-stage" key={i}>
          <div className="watch-kicker">{t(s.title[0], s.title[1])}{s.n ? <span className="faint"> · {s.n}/{s.of}</span> : null}</div>
          {s.kind === 'formula' && <div className="watch-tex"><Tex src={s.tex!} block /></div>}
          {s.kind === 'demo' ? (
            <div className="watch-demo">
              <div className="qbig">{s.demo!.q}</div>
              <div className="watch-answer mono">{(showAll ? s.demo!.a : s.demo!.a.slice(0, typed)) || ' '}<span className="caret" /></div>
              {showAll && <div className="watch-method"><MathText text={t(s.demo!.method[0], s.demo!.method[1])} /></div>}
            </div>
          ) : s.body && <div className="watch-body"><MathText text={t(s.body[0], s.body[1])} /></div>}
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn sm" onClick={() => { setI(0); setPlaying(true); }} title={t('Restart', 'Baştan')} aria-label={t('Restart', 'Baştan')}><svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h2v12H3zM14 2v12L6 8z" /></svg></button>
          <button className="btn sm" onClick={() => setI((x) => Math.max(0, x - 1))} title={t('Rewind one step (←)', 'Bir adım geri (←)')}>‹</button>
          <button className="btn sm primary" onClick={() => setPlaying((p) => !p)}>{playing ? t('Pause', 'Duraklat') : t('Play', 'Oynat')}</button>
          <button className="btn sm" onClick={() => setI((x) => Math.min(slides.length - 1, x + 1))} title={t('Next step (→)', 'Sonraki adım (→)')}>›</button>
          <Seg value={speed} options={[0.5, 1, 1.5, 2].map((v) => ({ v, label: `${v}×` }))} onChange={setSpeed} />
          <span style={{ flex: 1 }} />
          <button className="btn sm primary" onClick={() => { onClose(); takeControl(); }}>{t('Take control — play now', 'Kontrolü al — şimdi oyna')}</button>
        </div>
        <p className="faint" style={{ fontSize: 11.5, margin: 0 }}>{t('Demo questions come from the game’s own generator and are not saved to your statistics.', 'Gösterim soruları oyunun kendi üreticisinden gelir ve istatistiklerinize kaydedilmez.')}</p>
      </div>
    </div>
  );
}
