// Fermi Questions — rebuilt to match tradinginterview.com's own "Fermi Questions Challenge" (archive runs
// 01–04): settings (number of rounds 5–20, estimation time 20–300 s with −2 for no submission, question mix 0–100%
// facts) and a 7-step tutorial; each round: time remaining, Fact / Guesstimate badge, the question, unit
// conversions, your estimate and Submit; then the correct answer, the explanation, All Answers (answer, factor,
// points) and Next Question; the leaderboard; Game Over (game points, average factor) and Review All Rounds.
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { sampleFresh } from '../lib/fresh';
import { BANK, fermiPoints, safeHtml, type Scenario } from '../lib/bank';
import { loadPrefs, savePrefs, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { parseNum, shuffle } from '../lib/util';

interface Prefs { rounds: number; secs: number; mix: number }
interface Ans { sc: Scenario; guess: number | null; pts: number; factor: number; tab: boolean }
const PENALTY = 2;
const num = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 6 });
const fac = (f: number) => (f <= 1.005 ? 'Perfect!' : Number.isFinite(f) ? `${f.toFixed(1)}x` : '—');

export default function Fermi({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState<Prefs>(() => loadPrefs<Prefs>(`${gameId}.o`, { rounds: 10, secs: 60, mix: 50 }));
  const [run, setRun] = useState(0); const [tut, setTut] = useState(-1);
  const TUT: [string, string, string, string, string][] = [
    ['QUESTION', 'Read the question carefully', 'Each round asks a question with a numeric answer. The badge tells you what kind of question it is: a Fact is a real, look-up-able number (population, distance, year…); a Guesstimate has no single right answer — estimate it from first principles. Don\u2019t try to recall the number: break the problem down top-down into pieces you can reason about, then multiply them back up.', 'Soruyu dikkatle okuyun', 'Her tur sayısal cevaplı bir soru sorar. Rozet soru türünü söyler: Bilgi, bakılabilecek gerçek bir sayıdır (nüfus, mesafe, yıl…); Tahmin\'in tek doğru cevabı yoktur — temel ilkelerden tahmin edin. Sayıyı hatırlamaya çalışmayın: problemi akıl yürütebileceğiniz parçalara bölün, sonra çarparak birleştirin.'],
    ['CONVERSIONS', 'Unit conversions cheat sheet', 'Expand this panel for quick metric ↔ imperial conversions: 1 km = 0.62 mi, 1 m = 3.28 ft, 1 kg = 2.2 lbs, 1 tonne = 1,000 kg, °C × 1.8 + 32 = °F. The answer is always in the units the question asks for, so convert before submitting.', 'Birim dönüşümleri', 'Hızlı metrik ↔ imparatorluk dönüşümleri için bu paneli açın: 1 km = 0,62 mil, 1 m = 3,28 ft, 1 kg = 2,2 lb, 1 ton = 1.000 kg, °C × 1,8 + 32 = °F. Cevap her zaman sorunun istediği birimdedir; göndermeden önce dönüştürün.'],
    ['ESTIMATE', 'Enter your best guess', 'Type a single number. You cannot change it after submitting.', 'En iyi tahmininizi girin', 'Tek bir sayı yazın. Gönderdikten sonra değiştiremezsiniz.'],
    ['TIMER', 'Submit before the timer runs out', `No submission when the time is up costs ${PENALTY} points. Leaving the tab during a round scores the round 0.`, 'Süre dolmadan gönderin', `Süre dolduğunda cevap yoksa ${PENALTY} puan kaybedersiniz. Tur sırasında sekmeden ayrılmak turu 0 puan yapar.`],
    ['ANSWER', 'See the correct answer', 'After every round you see the real answer and a short explanation of how you could have estimated it.', 'Doğru cevabı görün', 'Her turdan sonra gerçek cevabı ve nasıl tahmin edebileceğinize dair kısa bir açıklamayı görürsünüz.'],
    ['SCORING', 'Closer on a log scale = more points', 'Scoring is based on how many times off you are, not the absolute difference: within ~12% → 10 pts, ~26% → 8, 1.4x → 6, 2x → 4, 3.2x → 2, 10x → 1, more → 0. On a hard guesstimate, getting the right order of magnitude is the whole game.', 'Log ölçekte yakınlık = daha çok puan', 'Puan mutlak farka değil, kaç kat saptığınıza göre: ~%12 içinde → 10, ~%26 → 8, 1,4x → 6, 2x → 4, 3,2x → 2, 10x → 1, fazlası → 0. Zor bir tahminde doğru büyüklük mertebesini bulmak her şeydir.'],
    ['RESULTS', 'Total score and average factor', 'At the end you see your game points and your average factor off. Then review every round.', 'Toplam puan ve ortalama sapma', 'Sonunda oyun puanınızı ve ortalama sapma katsayınızı görürsünüz. Sonra her turu inceleyin.'],
  ];
  const Slide = ({ k, label, sub, min, max, step = 1, unit, ends, note }: { k: keyof Prefs; label: string; sub: string; min: number; max: number; step?: number; unit: string; ends: [string, string]; note?: string }) => <div className="fr-slide"><span><b>{label}</b><small>{sub}</small></span><b className="fr-big">{p[k]} <small>{unit}</small></b><input type="range" min={min} max={max} step={step} value={p[k]} onChange={(e) => setP({ ...p, [k]: +e.target.value })} aria-label={label} /><span className="fr-ends"><small>{ends[0]}</small><small>{ends[1]}</small></span>{note && <small className="fe-note">{note}</small>}</div>;
  if (!run) {
    return (
      <div className="fr-setup">
        <div className="fr-card">
          <div className="fr-top"><div><h3>Fermi Questions Challenge</h3><p>{t('Estimate order-of-magnitude answers to facts and guesstimates. The closer your estimate, the more points you score.', 'Bilgi ve tahmin sorularına büyüklük mertebesinde cevap verin. Tahmininiz ne kadar yakınsa o kadar çok puan alırsınız.')}</p></div><button className="o-btn fr-ghost" onClick={() => setTut(0)}>{t('How to play', 'Nasıl oynanır')}</button></div>
          <div className="fr-set">
            <div className="fr-sh"><b>{t('Game Settings', 'Oyun Ayarları')}</b><small>{t('Configure the game rules before starting', 'Başlamadan önce oyun kurallarını ayarlayın')}</small></div>
            <div className="fr-sec">{t('GAME RULES', 'OYUN KURALLARI')}</div>
            <div className="fr-two"><Slide k="rounds" label={t('Number of Rounds', 'Tur Sayısı')} sub={t('Questions to play through', 'Oynanacak soru sayısı')} min={5} max={20} unit={t('rounds', 'tur')} ends={['5', '20']} />
              <Slide k="secs" label={t('Estimation Time', 'Tahmin Süresi')} sub={t('Time to submit your answer', 'Cevabınızı gönderme süresi')} min={20} max={300} step={10} unit="sec" ends={['20s', '300s']} note={t(`No submission = -${PENALTY} points penalty`, `Cevap yok = -${PENALTY} puan ceza`)} /></div>
            <div className="fr-two"><Slide k="mix" label={t('Question Mix', 'Soru Karışımı')} sub={t('Balance between facts and guesstimates', 'Bilgi ve tahmin soruları dengesi')} min={0} max={100} step={10} unit="%" ends={[t('All guesstimates', 'Hepsi tahmin'), t('All facts', 'Hepsi bilgi')]} note={t('Facts have definite answers. Guesstimates require estimation.', 'Bilgi sorularının kesin cevabı vardır. Tahmin soruları kestirim ister.')} /><div /></div>
          </div>
          <button className="o-btn o-go fr-start" data-go="1" onClick={() => { savePrefs(`${gameId}.o`, p); setRun((k) => k + 1); }}>{t('Start Game', 'Oyunu Başlat')}</button>
        </div>
        {tut >= 0 && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal fr-tut"><div className="o-mhead"><span className="fr-tstep">{String(tut + 1).padStart(2, '0')} / {String(TUT.length).padStart(2, '0')} {TUT[tut][0]}</span><button className="o-x" onClick={() => setTut(-1)} aria-label={t('Close', 'Kapat')}>×</button></div>
          <div className="o-mbody"><b>{t(TUT[tut][1], TUT[tut][3])}</b><p>{t(TUT[tut][2], TUT[tut][4])}</p></div>
          <div className="o-mfoot fr-tfoot"><span className="fr-dots">{TUT.map((_, k) => <i key={k} className={k === tut ? 'on' : ''} />)}</span>{tut > 0 && <button className="o-btn fr-ghost" onClick={() => setTut(tut - 1)}>← {t('Back', 'Geri')}</button>}<button className="o-btn o-primary" autoFocus onClick={() => setTut(tut + 1 < TUT.length ? tut + 1 : -1)}>{tut + 1 < TUT.length ? t('Next →', 'İleri →') : t('Finish ✓', 'Bitir ✓')}</button></div></div></div>}
      </div>
    );
  }
  return <Game key={run} p={p} onDone={onFinish} onReset={() => setRun(0)} onAgain={() => setRun((k) => k + 1)} />;
}

function Game({ p, onDone, onReset, onAgain }: { p: Prefs; onDone: GameProps['onFinish']; onReset: () => void; onAgain: () => void }) {
  const practice = usePractice();
  const t = useT();
  const qs = useMemo(() => { const nf = Math.round((p.rounds * p.mix) / 100); const f = sampleFresh('fermi-f', BANK.filter((x) => x.k === 'f'), nf, (x) => String(x.id)); const g = sampleFresh('fermi-g', BANK.filter((x) => x.k === 'g'), p.rounds - nf, (x) => String(x.id)); return shuffle([...f, ...g]); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0); const [answers, setAnswers] = useState<Ans[]>([]); const [val, setVal] = useState(''); const [shown, setShown] = useState(false);
  const [deadline, setDeadline] = useState(() => Date.now() + p.secs * 1000); const [, tick] = useState(0); const [modal, setModal] = useState(false); const [review, setReview] = useState(false); const [conv, setConv] = useState(false);
  const tabbed = useRef(false); const reported = useRef(false);
  const sc = qs[i]; const done = answers.length === qs.length && !shown;
  const total = answers.reduce((a, x) => a + x.pts, 0);
  const factors = answers.filter((x) => Number.isFinite(x.factor)).map((x) => x.factor);
  const avgF = factors.length ? Math.exp(factors.reduce((a, f) => a + Math.log(f), 0) / factors.length) : NaN;
  const submit = (timeout = false) => {
    if (shown || !sc) return;
    const g = parseNum(val);
    let a: Ans;
    if (tabbed.current) a = { sc, guess: g, pts: 0, factor: g && g > 0 ? fermiPoints(g, sc.a).factor : Infinity, tab: true };
    else if (g === null || !(g > 0)) { if (!timeout) return; a = { sc, guess: null, pts: -PENALTY, factor: Infinity, tab: false }; }
    else { const r = fermiPoints(g, sc.a); a = { sc, guess: g, pts: r.pts, factor: r.factor, tab: false }; }
    if (a.pts >= 8) sfx.good(); else if (a.pts <= 0) sfx.bad(); else sfx.fill();
    setAnswers((x) => [...x, a]); setShown(true);
  };
  const submitRef = useRef(submit); submitRef.current = submit;
  useEffect(() => { if (shown || done) return; const id = setInterval(() => { tick((k) => k + 1); if (!practice && Date.now() >= deadline) submitRef.current(true); }, 250); return () => clearInterval(id); }, [shown, deadline, done]);
  useEffect(() => { const on = () => { if (document.hidden && !shown) tabbed.current = true; }; document.addEventListener('visibilitychange', on); return () => document.removeEventListener('visibilitychange', on); }, [shown]);
  const nextQ = () => { setShown(false); setVal(''); tabbed.current = false; setConv(false); if (i + 1 < qs.length) { setI(i + 1); setDeadline(Date.now() + p.secs * 1000); } else { setModal(true); sfx.end(); } };
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: total, label: `${p.rounds} rounds · ${p.secs}s · ${p.mix}% facts`, detail: `average factor ${Number.isFinite(avgF) ? avgF.toFixed(1) : '—'}x` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const last = answers[answers.length - 1];
  const Badge = ({ s }: { s: Scenario }) => <span className={`fe-badge ${s.k}`}>{s.k === 'f' ? t('Fact', 'Bilgi') : t('Guesstimate', 'Tahmin')}</span>;
  const Reveal = ({ a, n }: { a: Ans; n?: number }) => <div className="fe-rv">{n !== undefined && <small className="faint">{t('Round', 'Tur')} {n + 1}</small>}<Badge s={a.sc} /><b className="fe-q">{a.sc.q}</b>
    <div className="fe-ca"><small>{t('Correct Answer', 'Doğru Cevap')}</small><b>{num(a.sc.a)}</b></div>{a.sc.g && <div className="fe-ex" dangerouslySetInnerHTML={{ __html: safeHtml(a.sc.g) }} />}
    <small className="fe-aa">{t('All Answers', 'Tüm Cevaplar')}</small><table className="o-rtable"><thead><tr><th>{t('Player', 'Oyuncu')}</th><th>{t('Answer', 'Cevap')}</th><th>{t('Factor', 'Katsayı')}</th><th>{t('Points', 'Puan')}</th></tr></thead>
      <tbody><tr><td><b>{t('You', 'Siz')}</b> <small className="faint">({t('you', 'siz')})</small></td><td className="mono">{a.guess === null ? t('No answer', 'Cevap yok') : num(a.guess)}</td><td className="mono">{a.tab ? t('Tab switch', 'Sekme değişti') : fac(a.factor)}</td><td className={a.pts > 0 ? 'o-up' : a.pts < 0 ? 'o-down' : ''}>{a.pts > 0 ? `+${a.pts}` : a.pts}</td></tr></tbody></table></div>;

  return (
    <div className="fr-game fe-game">
      <div className="fr-reset"><button className="o-btn fr-ghost sm" onClick={onReset}>↺ {t('Reset Game', 'Oyunu Sıfırla')}</button></div>
      <div className="fr-head"><div><h3>Fermi Questions Challenge</h3><small>{done ? `${t('Round', 'Tur')} ${qs.length} ${t('of', '/')} ${qs.length} · ${t('Finished', 'Bitti')}` : `${t('Round', 'Tur')} ${i + 1} ${t('of', '/')} ${qs.length}`}</small></div><div className="mc-hp"><small>{t('Your Score', 'Puanınız')}</small><b>{total}</b>{done && <button className="o-btn o-primary sm" data-go="1" onClick={onAgain}>{t('Play Again', 'Tekrar Oyna')}</button>}</div></div>
      <div className="fe-grid">
        <div className="fr-card fe-main">
          {!done && !shown && sc && <>
            <div className="fe-time"><small>{t('Time remaining', 'Kalan süre')}</small>{practice ? <b>∞</b> : <b className={left <= 10 ? 'o-down' : ''}>{left}s</b>}<div className="o-track"><div className="o-fill" style={{ width: practice ? '100%' : `${(100 * left) / p.secs}%`, opacity: practice ? 0.35 : 1 }} /></div></div>
            <Badge s={sc} /><b className="fe-q">{sc.q}</b>
            <button className="fe-conv" onClick={() => setConv(!conv)} aria-expanded={conv}>{conv ? '▾' : '▸'} {t('Unit conversions', 'Birim dönüşümleri')}</button>
            {conv && <div className="fe-convbox">1 km = 0.62 mi · 1 m = 3.28 ft · 1 kg = 2.2 lbs · 1 tonne = 1,000 kg · °C × 1.8 + 32 = °F</div>}
            <label className="mm-in"><small>{t('Your Estimate', 'Tahmininiz')}</small><input inputMode="decimal" autoFocus placeholder={t('Enter your answer...', 'Cevabınızı girin...')} value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} /></label>
            {val && parseNum(val) !== null && parseNum(val)! > 0 && <small className="faint">= {num(parseNum(val)!)}</small>}
            <button className="o-btn fe-sub" disabled={!(parseNum(val) && parseNum(val)! > 0)} onClick={() => submit()}>{t('Submit', 'Gönder')}</button>
            <div className="fe-ps"><small>{t('Players Submitted', 'Gönderen Oyuncular')}</small><small>0/1</small><span className="fe-chip">{t('You', 'Siz')}</span></div>
          </>}
          {shown && last && <><Reveal a={last} /><button className="o-btn fe-sub" autoFocus onClick={nextQ}>{i + 1 < qs.length ? t('Next Question', 'Sonraki Soru') : t('See Results', 'Sonuçları Gör')}</button><div className="fe-ps"><small>{t('Ready for Next', 'Sonrakine Hazır')}</small><small>0/1</small><span className="fe-chip">{t('You', 'Siz')}</span></div></>}
          {done && <div className="fe-end"><b>{t('Game finished', 'Oyun bitti')}</b><small className="faint">{t(`${total} points · average factor ${Number.isFinite(avgF) ? avgF.toFixed(1) : '—'}x`, `${total} puan · ortalama sapma ${Number.isFinite(avgF) ? avgF.toFixed(1) : '—'}x`)}</small><button className="o-btn o-primary" onClick={() => setReview(!review)}>{review ? t('Hide rounds', 'Turları gizle') : t('Review All Rounds', 'Tüm Turları İncele')}</button>{review && answers.map((a, k) => <Reveal key={k} a={a} n={k} />)}</div>}
        </div>
        <div className="fr-card fe-lb"><b>{t('Leaderboard', 'Sıralama')}</b><div className="et-lr me"><span>🥇</span><b>{t('You', 'Siz')}</b><small>({t('you', 'siz')})</small><span className="grow" /><small>{answers.length} {t('done', 'bitti')}</small><b>{total}</b></div></div>
      </div>
      {modal && <div className="o-modal-bg" role="dialog" aria-modal="true"><div className="o-modal fe-over"><div className="o-mbody"><h3>{t('Game Over!', 'Oyun Bitti!')}</h3><small>🎉 {t(`You scored ${total} points`, `${total} puan aldınız`)}</small>
        <div className="fe-tiles"><span><small>{t('Game Points', 'Oyun Puanı')}</small><b>{total}</b></span><span><small>{t('Avg. Factor', 'Ort. Sapma')}</small><b>{Number.isFinite(avgF) ? `${avgF.toFixed(1)}x` : '—'}</b></span></div></div>
        <div className="o-mfoot"><button className="o-btn o-primary" style={{ width: '100%' }} autoFocus onClick={() => { setModal(false); setReview(true); }}>{t('Review All Rounds', 'Tüm Turları İncele')}</button></div></div></div>}
    </div>
  );
}
