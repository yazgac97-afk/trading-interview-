// PERFORMANCE section: Trading Interview Performance Index, per-game scoring panel, daily training plan,
// mistake database, training calendar, personal records and reports. All from local data only.
import { evidence } from './lib/fixround';
import { useMemo, useState, useSyncExternalStore, useEffect } from 'react';
import { CATEGORIES, GAMES, gameById, type B } from './catalog';
import { attemptsVersion, groupBy, loadAttempts, quantile, stats, subscribeAttempts, weaknesses, type Attempt } from './lib/attempts';
import { explainMath } from './lib/mathexplain';
import { dueIds } from './lib/srs';
import { exportAll } from './lib/backup';
import { attemptsCsv, loadInterrupted, toCsv } from './lib/persist';
import { loadPrefs, loadRead, savePrefs, useLang, useT, type History, type Result } from './lib/store';
import { fmt, fmtAuto, mean } from './lib/util';
import { LineChart, MathText, Seg, Tiles } from './ui/kit';
import { typeLabel } from './Analytics';

const DAY = 86400000;
const pct = (x: number, d = 0) => (Number.isFinite(x) ? `${fmt(x * 100, d)}%` : '—');
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const useAttemptsVersion = () => useSyncExternalStore(subscribeAttempts, attemptsVersion);
function download(name: string, data: string, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// =====================================================================================================
// Performance Index
// =====================================================================================================
interface Skill { id: string; name: B; games: string[]; kinds?: string[]; fast: number; slow: number }
/** Which games and question types feed each skill, and the response-time range used for the speed score. */
export const SKILLS: Skill[] = [
  { id: 'mental', name: ['Mental Mathematics', 'Zihinden Matematik'], games: ['mm-int', 'mm-dec', 'mm-frac', 'mm-full', 'mm-custom', 'mt-akuna', 'mt-ao', 'mt-flow', 'mt-flow-hk'], fast: 2500, slow: 15000 },
  { id: 'prob', name: ['Probability', 'Olasılık'], games: ['co-citadel', 'co-akuna-tt', 'co-maven'], kinds: ['prob', 'Prob', 'olas'], fast: 15000, slow: 120000 },
  { id: 'stats', name: ['Statistics', 'İstatistik'], games: ['co-citadel', 'co-sig', 'co-maven'], kinds: ['stat', 'Stat', 'var', 'Var', 'mean', 'SD'], fast: 15000, slow: 120000 },
  { id: 'comb', name: ['Combinatorics', 'Kombinatorik'], games: ['co-citadel', 'co-drw', 'co-sig', 'co-fiverings'], kinds: ['comb', 'Comb', 'count'], fast: 20000, slow: 180000 },
  { id: 'ev', name: ['Expected Value', 'Beklenen Değer'], games: ['cards', 'dicecards', 'probbet', 'nextcard', 'fruit', 'co-akuna-tt'], kinds: ['mm:', 'EV', 'ev', 'expect'], fast: 10000, slow: 90000 },
  { id: 'mm', name: ['Market Making', 'Piyasa Yapıcılık'], games: ['mmm', 'cards', 'dicecards', 'fruit', 'moc', 'basketball', 'marble', 'etf'], kinds: ['mm:'], fast: 0, slow: 0 },
  { id: 'risk', name: ['Risk Management', 'Risk Yönetimi'], games: ['nextcard', 'probbet', 'cg-balloon'], kinds: ['mm:'], fast: 0, slow: 0 },
  { id: 'decision', name: ['Decision Making', 'Karar Verme'], games: ['cards', 'dicecards', 'moc', 'mmm', 'fruit', 'basketball', 'marble'], kinds: ['mm:'], fast: 0, slow: 0 },
  { id: 'spatial', name: ['Spatial Reasoning', 'Uzamsal Akıl Yürütme'], games: ['cg-order', 'cg-door', 'cg-cannon'], fast: 400, slow: 3000 },
  { id: 'memory', name: ['Working Memory', 'Çalışma Belleği'], games: ['co-akuna-abc', 'cg-memory'], fast: 4000, slow: 40000 },
  { id: 'reaction', name: ['Reaction Speed', 'Tepki Hızı'], games: ['cg-reaction', 'cg-arrow', 'cg-connect', 'cg-attention', 'cg-full'], fast: 300, slow: 1100 },
  { id: 'pattern', name: ['Pattern Recognition', 'Örüntü Tanıma'], games: ['seq-easy', 'seq-med', 'seq-hard', 'st-akuna', 'st-ao', 'st-flow', 'cg-shl'], fast: 8000, slow: 60000 },
  { id: 'logic', name: ['Logical Reasoning', 'Mantıksal Akıl Yürütme'], games: ['co-drw', 'co-fiverings', 'co-davinci', 'co-imc', 'co-mako', 'cg-shl'], fast: 15000, slow: 150000 },
  { id: 'multi', name: ['Multitasking', 'Çoklu Görev'], games: ['cg-multi', 'cg-full'], fast: 400, slow: 2000 },
  { id: 'deriv', name: ['Derivatives Knowledge', 'Türev Bilgisi'], games: ['dv-etf', 'dv-fut', 'dv-be', 'dv-omm'], fast: 10000, slow: 90000 },
  { id: 'est', name: ['Estimation', 'Tahmin'], games: ['fermi', 'mmm'], kinds: ['fermi'], fast: 15000, slow: 120000 },
];
export interface SkillScore { id: string; name: B; n: number; score: number | null; acc: number; speed: number | null; cons: number | null; diff: number; conf: number; runs: number; assisted: number | null; nAssisted: number }
const MIN_N = 15;
function belongs(s: Skill, r: Attempt) {
  if (!s.games.includes(r.g)) return false;
  if (!s.kinds) return true;
  if (s.id === 'mm' || s.id === 'decision' || s.id === 'risk') return r.k.startsWith('mm:');
  return s.kinds.some((k) => r.k.includes(k) || (r.d ?? '').includes(k)) || r.k.startsWith('fermi');
}
/** Score one skill from a set of attempts (formula published in the Methodology panel). */
function scoreRows(s: Skill, rows: Attempt[]) {
  if (!rows.length) return { score: null as number | null, acc: NaN, speed: null as number | null, cons: null as number | null, diff: 0 };
  const now = Date.now();
  const recent = rows.filter((r) => now - r.ts < 30 * DAY), older = rows.filter((r) => now - r.ts >= 30 * DAY);
  const accOf = (xs: Attempt[]) => xs.filter((r) => r.ok).length / xs.length;
  const acc = recent.length && older.length ? 0.7 * accOf(recent) + 0.3 * accOf(older) : accOf(rows);
  const okMs = rows.filter((r) => r.ok && r.ms > 0).map((r) => r.ms);
  const speed = s.slow > 0 && okMs.length >= 5 ? clamp01(1 - (quantile(okMs, 0.5) - s.fast) / (s.slow - s.fast)) : null;
  const mu = mean(okMs); const sd = okMs.length > 2 ? Math.sqrt(okMs.reduce((a, b) => a + (b - mu) ** 2, 0) / (okMs.length - 1)) : NaN;
  // consistency: steadiness of accuracy across sessions when there are several, otherwise of response times
  const bySess = [...groupBy(rows, (r) => r.s).values()].filter((x) => x.length >= 5).map(accOf);
  const cons = bySess.length >= 3 ? clamp01(1 - Math.sqrt(bySess.reduce((a, b) => a + (b - mean(bySess)) ** 2, 0) / (bySess.length - 1)) * 3) : Number.isFinite(sd) ? clamp01(1 - sd / mu) : null;
  const hard = rows.filter((r) => /hard|firm|st-|mt-|co-/.test(`${r.d ?? ''} ${r.g}`)).length / rows.length;
  const diff = 0.9 + 0.1 * hard;
  const parts: [number, number][] = [[0.55, acc]]; if (speed !== null) parts.push([0.25, speed]); if (cons !== null) parts.push([0.2, cons]);
  const w = parts.reduce((a, [x]) => a + x, 0);
  return { score: Math.round(1000 * diff * (parts.reduce((a, [x, v]) => a + x * v, 0) / w)), acc, speed, cons, diff };
}
export function performanceIndex(history: History, days = 180): { skills: SkillScore[]; index: number | null; covered: number } {
  const all = loadAttempts().filter((r) => Date.now() - r.ts < days * DAY);
  const skills = SKILLS.map((s): SkillScore => {
    const mine = all.filter((r) => belongs(s, r));
    const indep = mine.filter((r) => r.m !== 'coach' && !r.h), assisted = mine.filter((r) => r.m === 'coach' || r.h);
    const sc = scoreRows(s, indep); const sa = scoreRows(s, assisted);
    const runs = s.games.reduce((a, g) => a + (history[g]?.length ?? 0), 0);
    return { id: s.id, name: s.name, n: indep.length, score: indep.length >= MIN_N ? sc.score : null, acc: sc.acc, speed: sc.speed, cons: sc.cons, diff: sc.diff, conf: indep.length / (indep.length + 40), runs, assisted: assisted.length >= MIN_N ? sa.score : null, nAssisted: assisted.length };
  });
  const have = skills.filter((s) => s.score !== null);
  return { skills, index: have.length ? Math.round(mean(have.map((s) => s.score!))) : null, covered: have.length };
}

export function IndexPage({ history }: { history: History }) {
  const t = useT(); useAttemptsVersion();
  const [days, setDays] = useState(180);
  const { skills, index, covered } = useMemo(() => performanceIndex(history, days), [history, days]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="col">
      <h1>{t('Trading Interview Performance Index', 'Trading Interview Performans Endeksi')}</h1>
      <div className="banner info">{t('An internal training metric from 0 to 1,000, built only from your own answers on this device. It is not a hiring probability, a psychometric or intelligence score, or a comparison with other candidates.', '0–1.000 arası, yalnızca bu cihazdaki kendi cevaplarınızdan hesaplanan iç bir antrenman ölçüsüdür. İşe alınma olasılığı, psikometrik veya zekâ puanı ya da diğer adaylarla karşılaştırma değildir.')}</div>
      <div className="row"><span className="muted">{t('Window', 'Dönem')}</span><Seg value={days} options={[30, 90, 180, 365, 3650].map((v) => ({ v, label: v > 3000 ? t('all', 'tümü') : `${v} ${t('days', 'gün')}` }))} onChange={setDays} /></div>
      <Tiles items={[{ k: t('Index (independent work)', 'Endeks (bağımsız çalışma)'), v: index ?? t('insufficient data', 'yetersiz veri'), cls: 'gold' }, { k: t('Skills with enough data', 'Yeterli verisi olan beceri'), v: `${covered} / ${skills.length}` }]} />
      <div className="panel scroll-x" style={{ padding: 0 }}>
        <table className="t dense">
          <thead><tr><th>{t('Skill', 'Beceri')}</th><th className="r">{t('Score', 'Puan')}</th><th style={{ width: 160 }} /><th className="r">n</th><th className="r">{t('Confidence', 'Güven')}</th><th className="r">{t('Accuracy', 'İsabet')}</th><th className="r">{t('Speed', 'Hız')}</th><th className="r">{t('Consistency', 'Tutarlılık')}</th><th className="r">{t('Difficulty factor', 'Zorluk çarpanı')}</th><th className="r">{t('With help (coach/hints)', 'Yardımla (koç/ipucu)')}</th><th className="r">{t('Runs', 'Oyun')}</th></tr></thead>
          <tbody>{skills.map((s) => (
            <tr key={s.id}><td>{t(s.name[0], s.name[1])}</td>
              <td className="r gold">{s.score ?? <span className="faint">{t('insufficient data', 'yetersiz veri')}</span>}</td>
              <td>{s.score !== null && <div className="bar"><i style={{ width: `${s.score / 10}%`, background: 'var(--accent)' }} /></div>}</td>
              <td className="r">{s.n}</td><td className="r">{s.n ? pct(s.conf) : '—'}</td><td className="r">{pct(s.acc)}</td>
              <td className="r">{s.speed === null ? '—' : pct(s.speed)}</td><td className="r">{s.cons === null ? '—' : pct(s.cons)}</td><td className="r">{s.n ? `×${fmt(s.diff, 2)}` : '—'}</td>
              <td className="r muted">{s.assisted ?? (s.nAssisted ? `n=${s.nAssisted}` : '—')}</td><td className="r muted">{s.runs}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <details className="panel" open>
        <summary className="panel-h" style={{ cursor: 'pointer' }}>{t('Methodology', 'Yöntem')}</summary>
        <div className="md" style={{ fontSize: 13.5 }}>
          <MathText text={t(
            `Each skill uses the answers logged in the games listed for it (below), in the chosen window, without Coach mode and without hints ("independent work"). Coach and hint answers are scored the same way in a separate column.\n\n` +
            `Accuracy $A$: share of correct answers, weighted $0.7$ for the last 30 days and $0.3$ for older answers when both exist. For market-making skills an answer is a trade or pass and counts as correct when its edge at decision time was $\\ge 0$.\n\n` +
            `Speed $S = \\mathrm{clamp}\\big(1 - (\\tilde t - t_{fast})/(t_{slow} - t_{fast})\\big)$ with $\\tilde t$ the median time of correct answers (needs 5).\n\n` +
            `Consistency $C$: with 3+ sessions of 5+ answers $C = \\mathrm{clamp}(1 - 3\\,\\sigma_{acc})$, otherwise $1 - \\sigma_t/\\mu_t$.\n\n` +
            `Difficulty factor $D = 0.9 + 0.1 h$ where $h$ is the share of hard-level or firm-format items.\n\n` +
            `$\\text{Skill} = 1000 \\cdot D \\cdot \\frac{0.55A + 0.25S + 0.20C}{\\text{weights present}}$\n\nA skill needs ${MIN_N} independent answers; below that it shows "insufficient data" and is left out (never counted as zero). The Index is the plain average of the skills that have enough data. Confidence $= n/(n+40)$. Games that only store run results (some cognitive tests) do not feed the index.`,
            `Her beceri, aşağıda listelenen oyunlarda seçilen dönemde Koç modu ve ipucu olmadan verilen cevapları kullanır ("bağımsız çalışma"). Koç ve ipuçlu cevaplar aynı yöntemle ayrı bir sütunda puanlanır.\n\n` +
            `İsabet $A$: doğru cevap oranı; ikisi de varsa son 30 gün $0.7$, daha eskisi $0.3$ ağırlıklı. Piyasa yapıcılık becerilerinde bir cevap bir işlem veya pastır ve karar anındaki avantaj $\\ge 0$ ise doğru sayılır.\n\n` +
            `Hız $S = \\mathrm{clamp}\\big(1 - (\\tilde t - t_{hızlı})/(t_{yavaş} - t_{hızlı})\\big)$; $\\tilde t$ doğru cevapların medyan süresi (en az 5).\n\n` +
            `Tutarlılık $C$: 5+ cevaplı 3+ oturum varsa $C = \\mathrm{clamp}(1 - 3\\,\\sigma_{isabet})$, yoksa $1 - \\sigma_t/\\mu_t$.\n\n` +
            `Zorluk çarpanı $D = 0.9 + 0.1 h$; $h$ zor seviye veya firma formatındaki soruların payı.\n\n` +
            `$\\text{Beceri} = 1000 \\cdot D \\cdot \\frac{0.55A + 0.25S + 0.20C}{\\text{mevcut ağırlıklar}}$\n\nBir beceri ${MIN_N} bağımsız cevap ister; altında "yetersiz veri" gösterilir ve hesaba katılmaz (asla sıfır sayılmaz). Endeks, verisi yeterli becerilerin düz ortalamasıdır. Güven $= n/(n+40)$. Yalnızca oyun sonucu saklayan oyunlar (bazı bilişsel testler) endekse girmez.`)} />
          <table className="t dense" style={{ marginTop: 8 }}><thead><tr><th>{t('Skill', 'Beceri')}</th><th>{t('Games', 'Oyunlar')}</th><th className="r">t_fast / t_slow</th></tr></thead>
            <tbody>{SKILLS.map((s) => <tr key={s.id}><td>{t(s.name[0], s.name[1])}</td><td className="muted">{s.games.map((g) => gameById(g)?.name ?? g).join(', ')}{s.kinds ? ` (${s.kinds.join(', ')})` : ''}</td><td className="r mono">{s.slow ? `${s.fast / 1000}s / ${s.slow / 1000}s` : '—'}</td></tr>)}</tbody></table>
        </div>
      </details>
    </div>
  );
}

// =====================================================================================================
// Per-game scoring panel (History tab)
// =====================================================================================================
export function ScorePanel({ gameId, history, lower }: { gameId: string; history: Result[]; lower: boolean }) {
  const t = useT(); useAttemptsVersion();
  const labels = [...groupBy(history, (r) => r.label).entries()].sort((a, b) => b[1][b[1].length - 1].ts - a[1][a[1].length - 1].ts);
  const [label, setLabel] = useState(labels[0]?.[0] ?? '');
  const rs = (labels.find(([l]) => l === label)?.[1]) ?? [];
  const att = loadAttempts().filter((r) => r.g === gameId && (r.c ? true : true));
  if (!history.length) return null;
  const sc = rs.map((r) => r.score); const n = sc.length;
  const better = (a: number, b: number) => (lower ? a < b : a > b);
  const best = sc.reduce((a, b) => (better(b, a) ? b : a), sc[0]);
  const avg = (xs: number[]) => (xs.length ? mean(xs) : NaN);
  const last = sc[n - 1], prev = n > 1 ? sc[n - 2] : NaN;
  const lastN = (k: number) => avg(sc.slice(-k - 1, -1));
  const pr = rs.find((r) => r.score === best);
  const dur = rs.reduce((a, r) => a + (Number((r.extra as Record<string, unknown> | undefined)?.dur) || 0), 0);
  const delta = (x: number) => (Number.isFinite(x) ? `${(lower ? -x : x) >= 0 ? '+' : '−'}${fmtAuto(Math.abs(x), 2)}` : '—');
  const weekAgo = Date.now() - 7 * DAY, monthAgo = Date.now() - 30 * DAY;
  const prevWeek = avg(rs.filter((r) => r.ts < weekAgo && r.ts >= weekAgo - 7 * DAY).map((r) => r.score));
  const thisWeek = avg(rs.filter((r) => r.ts >= weekAgo).map((r) => r.score));
  const prevMonth = avg(rs.filter((r) => r.ts < monthAgo && r.ts >= monthAgo - 30 * DAY).map((r) => r.score));
  const thisMonth = avg(rs.filter((r) => r.ts >= monthAgo).map((r) => r.score));
  // development scores (shown only when they apply)
  const st = stats(att.filter((r) => r.m !== 'coach'));
  const sk = SKILLS.find((s) => s.games.includes(gameId) && !s.kinds) ?? SKILLS.find((s) => s.games.includes(gameId));
  const speed = sk && sk.slow && Number.isFinite(st.medMs) ? clamp01(1 - (st.medMs - sk.fast) / (sk.slow - sk.fast)) : null;
  const cv = n >= 3 ? Math.sqrt(sc.reduce((a, b) => a + (b - avg(sc)) ** 2, 0) / (n - 1)) / Math.abs(avg(sc) || 1) : NaN;
  const trades = att.filter((r) => r.k === 'mm:trade');
  const dq = trades.length ? trades.filter((r) => r.ok).length / trades.length : null;
  const first5 = avg(sc.slice(0, 5)), last5 = avg(sc.slice(-5));
  const impr = n >= 6 && first5 ? ((lower ? first5 - last5 : last5 - first5) / Math.abs(first5)) : NaN;
  const mastery = st.n >= 10 ? 0.6 * st.acc + 0.4 * (speed ?? st.acc) : NaN;
  const roll = sc.map((_, i) => avg(sc.slice(Math.max(0, i - 4), i + 1)));
  return (
    <div className="panel col">
      <div className="panel-h">{t('Scores', 'Skorlar')}
        {labels.length > 1 && <select className="field" style={{ width: 'auto', maxWidth: 360 }} value={label} onChange={(e) => setLabel(e.target.value)} title={t('Scores are compared only within the same settings and mode', 'Skorlar yalnızca aynı ayar ve modda karşılaştırılır')}>{labels.map(([l, x]) => <option key={l} value={l}>{l} ({x.length})</option>)}</select>}</div>
      <Tiles items={[
        { k: t('Latest', 'Son'), v: fmtAuto(last, 2) }, { k: t('Previous', 'Önceki'), v: fmtAuto(prev, 2) }, { k: t('Change vs previous', 'Öncekine göre'), v: delta(last - prev) },
        { k: t('Personal record', 'Kişisel rekor'), v: fmtAuto(best, 2), cls: 'gold' }, { k: t('Average', 'Ortalama'), v: fmtAuto(avg(sc), 2) }, { k: t('Median', 'Medyan'), v: fmtAuto(quantile(sc, 0.5), 2) },
        { k: t('vs last 5', 'son 5’e göre'), v: delta(last - lastN(5)) }, { k: t('vs last 10', 'son 10’a göre'), v: delta(last - lastN(10)) }, { k: t('vs last 30', 'son 30’a göre'), v: delta(last - lastN(30)) },
        { k: t('This vs previous week', 'Bu hafta / önceki hafta'), v: delta(thisWeek - prevWeek) }, { k: t('This vs previous month', 'Bu ay / önceki ay'), v: delta(thisMonth - prevMonth) },
        { k: t('Attempts', 'Deneme'), v: n }, { k: t('Time trained', 'Çalışma süresi'), v: dur ? `${fmt(dur / 60000, 0)} ${t('min', 'dk')}` : '—' },
      ]} />
      {pr && <div className="muted" style={{ fontSize: 12 }}>{t('Record set', 'Rekor tarihi')}: {new Date(pr.ts).toLocaleString()} {lower && `· ${t('lower is better', 'düşük daha iyi')}`}</div>}
      {n > 1 && <LineChart series={[{ name: 'score', pts: sc, color: 'var(--chart-1)' }, { name: 'rolling 5', pts: roll, color: 'var(--chart-2)' }]} height={130} />}
      <div className="panel-h" style={{ margin: '4px 0 0', background: 'none', padding: 0 }}>{t('Personal development scores', 'Kişisel gelişim skorları')}</div>
      <table className="t dense"><tbody>
        <tr><td>{t('Original game score', 'Orijinal oyun skoru')}</td><td className="r">{fmtAuto(last, 2)}</td><td className="muted">{t('the game’s own scoring, unchanged', 'oyunun kendi puanlaması, değiştirilmedi')}</td></tr>
        {st.n > 0 && <tr><td>{t('Accuracy score', 'İsabet skoru')}</td><td className="r">{pct(st.acc)}</td><td className="muted">{t(`correct ÷ answered, ${st.n} logged answers outside Coach mode`, `doğru ÷ cevaplanan, Koç dışı ${st.n} kayıtlı cevap`)}</td></tr>}
        {speed !== null && <tr><td>{t('Speed score', 'Hız skoru')}</td><td className="r">{pct(speed)}</td><td className="muted"><MathText text={`$1 - (\\tilde t - ${sk!.fast / 1000}) / (${sk!.slow / 1000} - ${sk!.fast / 1000})$, $\\tilde t = ${fmt(st.medMs / 1000, 2)}$ s`} /></td></tr>}
        {Number.isFinite(cv) && <tr><td>{t('Consistency score', 'Tutarlılık skoru')}</td><td className="r">{pct(clamp01(1 - cv))}</td><td className="muted"><MathText text={t(`$1 - \\sigma/|\\mu|$ of the scores in this setting (CV ${fmt(cv, 2)})`, `bu ayardaki skorların $1 - \\sigma/|\\mu|$ değeri (CV ${fmt(cv, 2)})`)} /></td></tr>}
        {dq !== null && <tr><td>{t('Decision quality score', 'Karar kalitesi skoru')}</td><td className="r">{pct(dq)}</td><td className="muted">{t(`share of ${trades.length} trades with edge ≥ 0 at decision time`, `karar anında avantajı ≥ 0 olan işlemlerin payı (${trades.length} işlem)`)}</td></tr>}
        {Number.isFinite(mastery) && <tr><td>{t('Mastery score', 'Ustalık skoru')}</td><td className="r">{pct(mastery)}</td><td className="muted"><MathText text={t('$0.6 \\cdot$ accuracy $+ 0.4 \\cdot$ speed', '$0.6 \\cdot$ isabet $+ 0.4 \\cdot$ hız')} /></td></tr>}
        {Number.isFinite(impr) && <tr><td>{t('Personal improvement score', 'Kişisel gelişim skoru')}</td><td className={`r ${impr >= 0 ? 'up' : 'down'}`}>{impr >= 0 ? '+' : ''}{pct(impr)}</td><td className="muted">{t('average of the last 5 runs against the first 5 in this setting', 'bu ayardaki son 5 oyunun ortalaması, ilk 5’e göre')}</td></tr>}
      </tbody></table>
    </div>
  );
}

// =====================================================================================================
// Mistake database
// =====================================================================================================
type MistakeMeta = Record<string, { cls?: string; box: number; due: number }>;
const MKEY = 'mistakes';
const MBOX = [0, 1, 3, 7, 21, 60];
export const CLASSES: Record<string, B> = {
  timeout: ['Timeout / skipped', 'Süre doldu / boş'], sign: ['Sign error', 'İşaret hatası'], place: ['Decimal place / power of ten', 'Ondalık basamak / 10’un kuvveti'],
  denominator: ['Incorrect denominator', 'Yanlış payda'], slip: ['Close result (within 3% or 2)', 'Yakın sonuç (%3 veya 2 içinde)'], arithmetic: ['Arithmetic error', 'Aritmetik hata'],
  pattern: ['Incorrect pattern recognition', 'Yanlış örüntü'], memory: ['Memory failure', 'Hafıza hatası'], reaction: ['Reaction delay', 'Tepki gecikmesi'], response: ['Wrong response', 'Yanlış tepki'],
  estimate: ['Estimate off by a factor', 'Tahmin kat farkıyla uzak'], formula: ['Incorrect formula or method', 'Yanlış formül veya yöntem'], prob: ['Probability misconception', 'Olasılık yanılgısı'],
  fair: ['Incorrect fair value / direction', 'Yanlış adil değer / yön'], missed: ['Missed opportunity (pass with edge)', 'Kaçırılan fırsat (avantajlı pas)'],
};
const num = (s: string) => { const m = s.trim().replace('−', '-').match(/^(-?\d+) (\d+)\/(\d+)$/); if (m) return +m[1] + Math.sign(+m[1] || 1) * (+m[2] / +m[3]); const f = s.match(/^(-?[\d.]+)\/([\d.]+)$/); if (f) return +f[1] / +f[2]; return Number(s.replace(',', '.')); };
/** Automatic classification from the evidence in the answer itself. */
export function classify(r: Attempt): string {
  if (r.k.startsWith('mm:')) return r.k === 'mm:pass' ? 'missed' : 'fair';
  if (!r.u.trim()) return 'timeout';
  if (r.k.startsWith('seq')) return 'pattern';
  if (r.k.startsWith('abc') || r.g === 'cg-memory') return 'memory';
  if (/^(reaction|arrow|connect|attention)/.test(r.k)) return r.ms > 900 ? 'reaction' : 'response';
  if (r.k.startsWith('fermi')) return 'estimate';
  if (r.k.startsWith('deriv')) return 'formula';
  const u = num(r.u), a = num(r.a);
  if (Number.isFinite(u) && Number.isFinite(a)) {
    if (a !== 0 && Math.abs(u + a) < 1e-9) return 'sign';
    if (a !== 0 && u !== 0) { const l = Math.log10(Math.abs(u / a)); if (Math.abs(l - Math.round(l)) < 1e-9 && Math.round(l) !== 0) return 'place'; }
    if (r.a.includes('/') && r.u.includes('/') && r.a.split('/')[0].trim().split(' ').pop() === r.u.split('/')[0].trim().split(' ').pop()) return 'denominator';
    if (Math.abs(u - a) <= Math.max(2, Math.abs(a) * 0.03)) return 'slip';
    if (/prob|olas/i.test(`${r.k} ${r.d ?? ''}`)) return 'prob';
    return 'arithmetic';
  }
  return /prob|olas/i.test(`${r.k} ${r.d ?? ''}`) ? 'prob' : 'formula';
}

export function MistakesPage({ train, retryMath, startFix }: { train: (g: string, k: string) => void; retryMath: (qs: { text: string; display: string }[]) => void; startFix?: (a: Attempt) => void }) {
  const t = useT(); const lang = useLang(); useAttemptsVersion();
  const [meta, setMeta] = useState<MistakeMeta>(() => loadPrefs(MKEY, {} as MistakeMeta));
  const [cls, setCls] = useState(''); const [onlyDue, setOnlyDue] = useState(false);
  const [open, setOpen] = useState<string | null>(() => { try { const k = sessionStorage.getItem('ti.openMistake'); sessionStorage.removeItem('ti.openMistake'); return k; } catch { return null; } });
  useEffect(() => { if (open) document.querySelector(`[data-mkey="${CSS.escape(open)}"]`)?.scrollIntoView({ block: 'center' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (m: MistakeMeta) => { setMeta(m); savePrefs(MKEY, m); };
  const rows = loadAttempts();
  const byQ = groupBy(rows, (r) => `${r.g}|${r.q}`);
  const items = [...byQ.entries()].map(([key, rs]) => { const wrong = rs.filter((r) => !r.ok); const last = rs[rs.length - 1]; return { key, rs, wrong, last, lastWrong: wrong[wrong.length - 1] }; })
    .filter((x) => x.wrong.length && (x.last.ok === false || (meta[x.key] && meta[x.key].box < MBOX.length - 1)))
    .map((x) => ({ ...x, cls: meta[x.key]?.cls ?? classify(x.lastWrong), due: meta[x.key]?.due ?? x.lastWrong.ts }))
    .filter((x) => (!cls || x.cls === cls) && (!onlyDue || x.due <= Date.now()))
    .sort((a, b) => a.due - b.due);
  const review = (key: string, ok: boolean) => { const m = { ...meta }; const box = ok ? Math.min(MBOX.length - 1, (m[key]?.box ?? 0) + 1) : 0; m[key] = { ...m[key], box, due: Date.now() + MBOX[box] * DAY }; save(m); };
  const counts = groupBy(items, (x) => x.cls);
  const isMath = (k: string) => /^(int|dec|frac|pct):/.test(k);
  return (
    <div className="col">
      <h1>{t('Mistake analysis', 'Hata analizi')}</h1>
      <p className="muted" style={{ margin: 0 }}>{t('Every wrong, skipped or timed-out answer stays here until you get it right again. Reviews are spaced 1, 3, 7, 21 and 60 days apart as you keep remembering them.', 'Her yanlış, boş veya süresi dolan cevap, tekrar doğru yapana kadar burada kalır. Hatırladıkça tekrarlar 1, 3, 7, 21 ve 60 gün arayla gelir.')}</p>
      <div className="row filters">
        <select className="field" value={cls} onChange={(e) => setCls(e.target.value)}><option value="">{t('All types', 'Tüm türler')} ({items.length})</option>{Object.entries(CLASSES).map(([k, v]) => counts.get(k) && <option key={k} value={k}>{t(v[0], v[1])} ({counts.get(k)!.length})</option>)}</select>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={onlyDue} onChange={(e) => setOnlyDue(e.target.checked)} />{t('Due for review only', 'Yalnızca tekrarı gelenler')}</label>
        {items.some((x) => isMath(x.last.k)) && <button className="btn sm" onClick={() => retryMath(items.filter((x) => isMath(x.last.k)).slice(0, 40).map((x) => ({ text: x.last.q, display: x.last.a })))}>{t('Retry the maths mistakes now', 'Matematik hatalarını şimdi tekrar et')}</button>}
      </div>
      {!items.length && <div className="banner info">{t('No open mistakes. Wrong answers from any game appear here automatically.', 'Açık hata yok. Herhangi bir oyundaki yanlış cevaplar burada otomatik görünür.')}</div>}
      <div className="panel scroll-x" style={{ padding: 0 }}>
        <table className="t dense">
          <thead><tr><th>{t('Game', 'Oyun')}</th><th>{t('Question', 'Soru')}</th><th className="r">{t('You', 'Siz')}</th><th className="r">{t('Correct', 'Doğru')}</th><th className="r">s</th><th>{t('Type', 'Tür')}</th><th className="r">{t('Times wrong', 'Yanlış sayısı')}</th><th>{t('Next review', 'Sonraki tekrar')}</th><th /></tr></thead>
          <tbody>{items.slice(0, 300).map((x) => {
            const ex = isMath(x.last.k) ? explainMath(x.last.q, x.last.a) : null;
            return [
              <tr key={x.key} data-mkey={x.key} className="click" onClick={() => setOpen(open === x.key ? null : x.key)}>
                <td className="muted">{gameById(x.last.g)?.name ?? x.last.g}</td><td className="mono">{x.last.q}</td><td className="r mono down">{x.lastWrong.u || '—'}</td><td className="r mono">{x.last.a}</td><td className="r mono faint">{x.lastWrong.ms ? fmt(x.lastWrong.ms / 1000, 1) : ''}</td>
                <td onClick={(e) => e.stopPropagation()}><select className="field" style={{ width: 'auto', padding: '2px 6px', minHeight: 26 }} value={x.cls} onChange={(e) => save({ ...meta, [x.key]: { box: meta[x.key]?.box ?? 0, due: meta[x.key]?.due ?? x.due, cls: e.target.value } })}>{Object.entries(CLASSES).map(([k, v]) => <option key={k} value={k}>{t(v[0], v[1])}</option>)}</select></td>
                <td className="r">{x.wrong.length}</td><td className={x.due <= Date.now() ? 'gold' : 'muted'}>{x.due <= Date.now() ? t('due', 'zamanı geldi') : new Date(x.due).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB')}</td>
                <td className="r" onClick={(e) => e.stopPropagation()}><button className="btn sm" onClick={() => review(x.key, true)} title={t('I can do it now: push the next review later', 'Artık yapabiliyorum: sonraki tekrarı ileri al')}>✓</button><button className="btn sm ghost" onClick={() => review(x.key, false)} title={t('Still hard: review again tomorrow', 'Hâlâ zor: yarın tekrar')}>✗</button></td>
              </tr>,
              open === x.key && <tr key={`${x.key}-d`}><td colSpan={9}><div className="col" style={{ gap: 6, padding: '6px 4px' }}>
                {isMath(x.last.k) && x.lastWrong.u && <div className="col" style={{ gap: 2 }}>{evidence(x.last.q, x.last.a, x.lastWrong.u, lang === 'tr' ? 'tr' : 'en').map((l, i) => <div key={i} className={i === 0 ? 'down' : ''}>{l}</div>)}<div className="faint" style={{ fontSize: 12 }}>{t('Only what the numbers show. If you know the cause, choose it in the Type column.', 'Yalnızca sayıların gösterdiği. Nedenini biliyorsanız Tür sütunundan seçin.')}</div></div>}
                {ex ? <><div><span className="muted">{t('Fastest solution', 'En hızlı çözüm')}: </span><MathText text={t(ex.fast[0], ex.fast[1])} /></div><div className="muted"><MathText text={t(ex.std[0], ex.std[1])} /></div>{ex.rule && <div className="mono muted">{t(ex.rule[0], ex.rule[1])}</div>}</> : <div className="muted">{t('See the game’s rules page for the method.', 'Yöntem için oyunun kurallar sayfasına bakın.')}</div>}
                <div className="muted">{t('Previous attempts', 'Önceki denemeler')}: {x.rs.map((r, i) => <span key={i} className={r.ok ? 'up' : 'down'}>{new Date(r.ts).toLocaleDateString()} {r.ok ? '✓' : `✗ ${r.u || '—'}`}{i < x.rs.length - 1 ? ' · ' : ''}</span>)}</div>
                <div className="row"><button className="btn sm" onClick={() => train(x.last.g, x.last.k)}>{t('Practise this weakness', 'Bu zayıflığı çalış')}</button>{isMath(x.last.k) && <button className="btn sm" onClick={() => retryMath([{ text: x.last.q, display: x.last.a }])}>{t('Retry this question', 'Bu soruyu tekrar çöz')}</button>}{isMath(x.last.k) && startFix && x.lastWrong.u && <button className="btn sm primary" onClick={() => startFix(x.lastWrong)}>{t('Fix round: retry + 3 new', 'Hata turu: tekrar + 3 yeni')}</button>}</div>
              </div></td></tr>,
            ];
          })}</tbody>
        </table>
      </div>
    </div>
  );
}

// =====================================================================================================
// Daily training plan
// =====================================================================================================
interface PlanItem { id: string; title: string; why: string; min: number; act: () => void; done?: boolean }
export function PlanPage({ history, openGame, train, openDue, openCourse }: { history: History; openGame: (id: string, mode?: 'reference' | 'coach' | 'custom') => void; train: (g: string, k: string) => void; openDue: (ids: number[]) => void; openCourse: (c: number) => void }) {
  const t = useT(); useAttemptsVersion();
  const [pref, setPref] = useState(() => loadPrefs('plan', { min: 30, focus: 'mixed', firm: 'co-citadel' }));
  const set = (p: Partial<typeof pref>) => { const n = { ...pref, ...p }; setPref(n); savePrefs('plan', n); };
  const rows = loadAttempts(); const now = Date.now();
  const todayRows = rows.filter((r) => now - r.ts < DAY);
  const items: PlanItem[] = [];
  const name = (g: string) => gameById(g)?.name ?? g;
  const due = dueIds();
  if (due.length) items.push({ id: 'srs', title: t(`Review ${Math.min(due.length, 15)} library questions`, `${Math.min(due.length, 15)} kütüphane sorusunu tekrar et`), why: t(`${due.length} questions are due by the spaced-repetition schedule.`, `Aralıklı tekrar takvimine göre ${due.length} sorunun zamanı geldi.`), min: Math.min(15, Math.ceil(due.length * 1.2)), act: () => openDue(due) });
  const last = new Map<string, Attempt>(); for (const r of rows) if (/^(int|dec|frac|pct):/.test(r.k)) last.set(r.q, r);
  const openMath = [...last.values()].filter((r) => !r.ok).length;
  if (openMath) items.push({ id: 'mistakes', title: t(`Fix ${openMath} mental maths mistakes`, `${openMath} zihinden matematik hatasını düzelt`), why: t('Answers still wrong at their last attempt; each comes back until it is right.', 'Son denemede hâlâ yanlış olan cevaplar; doğru olana kadar geri gelir.'), min: Math.min(10, Math.ceil(openMath / 3) + 2), act: () => openGame('mm-custom') });
  for (const w of weaknesses(rows.filter((r) => now - r.ts < 30 * DAY)).slice(0, 3)) items.push({ id: `w${w.g}${w.k}`, title: `${typeLabel(w.k, t)} · ${name(w.g)}`, why: t(`Weak spot: accuracy ${pct(w.acc)}, median ${fmt(w.medMs / 1000, 1)} s (×${fmt(w.rel, 2)} your usual pace).`, `Zayıf nokta: isabet ${pct(w.acc)}, medyan ${fmt(w.medMs / 1000, 1)} sn (normal hızınızın ×${fmt(w.rel, 2)} katı).`), min: 8, act: () => train(w.g, w.k) });
  // deteriorating: last 7 days accuracy at least 10 points below the 30 days before
  for (const [g, rs] of groupBy(rows.filter((r) => r.ms > 0), (r) => r.g)) {
    const a = rs.filter((r) => now - r.ts < 7 * DAY), b = rs.filter((r) => now - r.ts >= 7 * DAY && now - r.ts < 37 * DAY);
    if (a.length >= 10 && b.length >= 10) { const d = stats(a).acc - stats(b).acc; if (d <= -0.1) items.push({ id: `d${g}`, title: name(g), why: t(`Getting worse: accuracy ${pct(stats(a).acc)} this week against ${pct(stats(b).acc)} before.`, `Kötüleşiyor: bu hafta isabet ${pct(stats(a).acc)}, öncesinde ${pct(stats(b).acc)}.`), min: 8, act: () => openGame(g, 'coach') }); }
  }
  // forgotten: categories not trained for 14+ days
  const lastTs = (ids: string[]) => Math.max(0, ...ids.flatMap((g) => (history[g] || []).map((r) => r.ts)), ...rows.filter((r) => ids.includes(r.g)).map((r) => r.ts));
  for (const c of CATEGORIES) { const gs = GAMES.filter((g) => g.cat === c.id).map((g) => g.id); const lt = lastTs(gs); if (lt && now - lt > 14 * DAY) { const g = gs.sort((x, y) => lastTs([x]) - lastTs([y]))[0]; items.push({ id: `f${c.id}`, title: `${name(g)}`, why: t(`Not practised for ${Math.floor((now - lt) / DAY)} days (${c.name}).`, `${Math.floor((now - lt) / DAY)} gündür çalışılmadı (${c.tr}).`), min: 10, act: () => openGame(g) }); } }
  // unfinished course
  const read = loadRead(); const cr = Object.entries(read).filter(([k]) => /^c\d+:/.test(k)).sort((a, b) => a[1] - b[1]).map(([k]) => +k.slice(1).split(':')[0]);
  if (cr.length) { const c = cr[cr.length - 1]; items.push({ id: `c${c}`, title: t('Continue your course', 'Kursa devam et'), why: t('You have a course in progress.', 'Devam eden bir kursunuz var.'), min: 10, act: () => openCourse(c) }); }
  // focus drills
  const FOCUS: Record<string, [string, string][]> = {
    mixed: [['mm-full', 'mental'], ['cards', 'mm'], ['seq-med', 'seq'], ['co-citadel', 'prob']], mental: [['mm-int', ''], ['mm-frac', ''], ['mm-dec', ''], ['mt-akuna', '']],
    quant: [['co-citadel', ''], ['co-sig', ''], ['co-drw', ''], ['co-maven', '']], mm: [['mmm', ''], ['cards', ''], ['dicecards', ''], ['moc', ''], ['etf', '']],
    prob: [['probbet', ''], ['nextcard', ''], ['co-citadel', '']], cognitive: [['cg-full', ''], ['cg-multi', ''], ['cg-memory', ''], ['cg-shl', '']],
    deriv: [['dv-fut', ''], ['dv-be', ''], ['dv-omm', ''], ['dv-etf', '']], weak: [], firm: [[pref.firm, '']],
  };
  const why = t('Chosen focus for today.', 'Bugün için seçtiğiniz odak.');
  const focus = (FOCUS[pref.focus] || []).map(([g]) => ({ id: `x${g}`, title: name(g), why, min: 10, act: () => openGame(g) }));
  const pool = pref.focus === 'weak' ? items : pref.focus === 'mixed' ? [...items, ...focus] : [...focus, ...items.filter((i) => i.id === 'srs' || i.id === 'mistakes')];
  const plan: PlanItem[] = []; let left = pref.min;
  for (const it of pool) { if (left <= 0) break; if (plan.some((p) => p.id === it.id)) continue; const m = Math.min(it.min, left); plan.push({ ...it, min: m }); left -= m; }
  const playedToday = new Set([...todayRows.map((r) => r.g), ...Object.entries(history).filter(([, rs]) => rs.some((r) => now - r.ts < DAY)).map(([g]) => g)]);
  return (
    <div className="col">
      <h1>{t('Daily training plan', 'Günlük antrenman planı')}</h1>
      <div className="row"><span className="muted">{t('Time today', 'Bugünkü süre')}</span>
        <Seg value={[5, 10, 15, 20, 30, 45, 60, 90].includes(pref.min) ? pref.min : -1} options={[5, 10, 15, 20, 30, 45, 60, 90].map((v) => ({ v, label: `${v}′` }))} onChange={(v) => set({ min: v })} />
        <input className="field" type="number" min={5} max={240} style={{ width: 80 }} value={pref.min} onChange={(e) => set({ min: Math.max(5, Math.min(240, +e.target.value || 30)) })} aria-label={t('Custom minutes', 'Özel dakika')} /></div>
      <div className="row"><span className="muted">{t('Focus', 'Odak')}</span>
        <select className="field" style={{ width: 240 }} value={pref.focus} onChange={(e) => set({ focus: e.target.value })}>
          {([['mixed', 'Mixed', 'Karışık'], ['weak', 'My weaknesses', 'Zayıf yönlerim'], ['mental', 'Mental mathematics', 'Zihinden matematik'], ['quant', 'Quantitative interview', 'Kantitatif mülakat'], ['mm', 'Market making', 'Piyasa yapıcılık'], ['prob', 'Probability', 'Olasılık'], ['cognitive', 'Cognitive performance', 'Bilişsel performans'], ['deriv', 'Derivatives', 'Türevler'], ['firm', 'A specific firm', 'Belirli bir firma']] as const).map(([v, en, tr]) => <option key={v} value={v}>{t(en, tr)}</option>)}
        </select>
        {pref.focus === 'firm' && <select className="field" style={{ width: 240 }} value={pref.firm} onChange={(e) => set({ firm: e.target.value })}>{GAMES.filter((g) => g.cat === 'company' || g.cat === 'mathtest' || g.cat === 'seqtest').map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}
      </div>
      <div className="panel" style={{ padding: 0 }}>
        <table className="t dense"><thead><tr><th>#</th><th>{t('Drill', 'Alıştırma')}</th><th>{t('Why', 'Neden')}</th><th className="r">{t('Minutes', 'Dakika')}</th><th /></tr></thead>
          <tbody>{plan.map((p, i) => { const g = GAMES.find((x) => p.title.startsWith(x.name)); const done = g && playedToday.has(g.id); return (
            <tr key={p.id} className={done ? 'faint' : ''}><td className="faint">{i + 1}</td><td><b>{p.title}</b>{done && <span className="pill" style={{ marginLeft: 8 }}>{t('done today', 'bugün yapıldı')}</span>}</td><td className="muted">{p.why}</td><td className="r mono">{p.min}</td><td className="r"><button className="btn sm primary" onClick={p.act}>{t('Start', 'Başla')}</button></td></tr>); })}</tbody></table>
        {!plan.length && <div className="muted" style={{ padding: 12 }}>{t('Play a few games first: the plan is built from your own results.', 'Önce birkaç oyun oynayın: plan kendi sonuçlarınızdan kurulur.')}</div>}
      </div>
      <p className="faint" style={{ fontSize: 12 }}>{t('The plan is recalculated from your data every time this page opens, so finished drills drop out and new weak spots come in.', 'Plan bu sayfa her açıldığında verinizden yeniden hesaplanır; biten alıştırmalar düşer, yeni zayıf noktalar eklenir.')}</p>
    </div>
  );
}

// =====================================================================================================
// Training calendar, personal records, reports
// =====================================================================================================
export function CalendarPage({ history, openDay }: { history: History; openDay?: (d: string) => void }) {
  const t = useT(); const lang = useLang(); useAttemptsVersion();
  const rows = loadAttempts();
  const key = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const cnt = new Map<string, number>();
  for (const r of rows) cnt.set(key(r.ts), (cnt.get(key(r.ts)) ?? 0) + 1);
  for (const rs of Object.values(history)) for (const r of rs) cnt.set(key(r.ts), (cnt.get(key(r.ts)) ?? 0) + 3);
  const maxC = Math.max(1, ...cnt.values());
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 7 * 52 - start.getDay());
  const weeks = Array.from({ length: 53 }, (_, w) => Array.from({ length: 7 }, (_, d) => { const x = new Date(start); x.setDate(start.getDate() + w * 7 + d); return x; }));
  const byHour = Array.from({ length: 24 }, (_, h) => rows.filter((r) => new Date(r.ts).getHours() === h && r.ms > 0));
  const msAll = rows.filter((r) => r.ms > 0 && r.ms < 120000).map((r) => r.ms / 1000);
  const bins = 24; const hiS = Math.max(1, quantile(msAll, 0.98)); const hist = Array.from({ length: bins }, (_, i) => msAll.filter((x) => x >= (i * hiS) / bins && x < ((i + 1) * hiS) / bins).length);
  // fatigue: accuracy by position in session
  const pos = Array.from({ length: 6 }, () => [] as Attempt[]);
  for (const rs of groupBy(rows.filter((r) => r.ms > 0), (r) => r.s).values()) rs.forEach((r, i) => pos[Math.min(5, Math.floor(i / 10))].push(r));
  const days = [...cnt.keys()].length; const streak = (() => { let s = 0; const d = new Date(); for (;;) { if (cnt.get(key(d.getTime()))) { s++; d.setDate(d.getDate() - 1); } else break; } return s; })();
  return (
    <div className="col">
      <h1>{t('Training calendar', 'Antrenman takvimi')}</h1>
      <Tiles items={[{ k: t('Days trained', 'Çalışılan gün'), v: days }, { k: t('Current streak', 'Mevcut seri'), v: `${streak} ${t('days', 'gün')}` }, { k: t('Answers logged', 'Kayıtlı cevap'), v: rows.length }, { k: t('Runs', 'Oyun'), v: Object.values(history).reduce((a, r) => a + r.length, 0) }]} />
      <div className="panel scroll-x">
        <div className="panel-h">{t('Daily activity, last 12 months (answers + 3 × runs)', 'Günlük etkinlik, son 12 ay (cevap + 3 × oyun)')}</div>
        <div className="heat">{weeks.map((w, i) => <div key={i} className="heat-col">{w.map((d) => { const c = cnt.get(key(d.getTime())) ?? 0; return <i key={d.getTime()} title={`${d.toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB')}: ${c}`} style={{ opacity: c ? 0.25 + 0.75 * (c / maxC) : 1, background: c ? 'var(--up)' : 'var(--panel3)' }} onClick={() => c && openDay?.(key(d.getTime()))} />; })}</div>)}</div>
      </div>
      <div className="an-grid">
        <div className="panel"><div className="panel-h">{t('Accuracy by time of day', 'Günün saatine göre isabet')}</div>
          <table className="t dense"><tbody>{byHour.map((rs, h) => rs.length > 0 && <tr key={h}><td className="mono">{String(h).padStart(2, '0')}:00</td><td className="r">{rs.length}</td><td style={{ width: '50%' }}><div className="bar"><i style={{ width: `${stats(rs).acc * 100}%`, background: 'var(--accent)' }} /></div></td><td className="r">{pct(stats(rs).acc)}</td><td className="r muted">{fmt(stats(rs).medMs / 1000, 1)} s</td></tr>)}</tbody></table></div>
        <div className="panel"><div className="panel-h">{t('Response-time distribution (s)', 'Cevap süresi dağılımı (sn)')}</div>
          <div className="histo">{hist.map((h, i) => <i key={i} style={{ height: `${(h / Math.max(1, ...hist)) * 100}%` }} title={`${fmt((i * hiS) / bins, 1)}–${fmt(((i + 1) * hiS) / bins, 1)} s: ${h}`} />)}</div>
          <div className="row faint" style={{ justifyContent: 'space-between', fontSize: 11 }}><span>0</span><span>{fmt(hiS / 2, 1)}</span><span>{fmt(hiS, 1)} s</span></div></div>
        <div className="panel"><div className="panel-h">{t('Fatigue: accuracy by position in a session', 'Yorgunluk: oturumdaki sıraya göre isabet')}</div>
          <table className="t dense"><tbody>{pos.map((rs, i) => rs.length > 0 && <tr key={i}><td>{t('answers', 'cevap')} {i * 10 + 1}{i < 5 ? `–${i * 10 + 10}` : '+'}</td><td className="r">{rs.length}</td><td className="r">{pct(stats(rs).acc)}</td><td className="r muted">{fmt(stats(rs).medMs / 1000, 1)} s</td></tr>)}</tbody></table></div>
      </div>
    </div>
  );
}

export function RecordsPage({ history, openGame }: { history: History; openGame: (id: string) => void }) {
  const t = useT(); useAttemptsVersion();
  const rows: { g: string; label: string; best: number; ts: number; n: number; lower: boolean }[] = [];
  for (const g of GAMES) for (const [label, rs] of groupBy(history[g.id] || [], (r) => r.label)) {
    const lower = g.higherIsBetter === false; const b = rs.reduce((a, r) => ((lower ? r.score < a.score : r.score > a.score) ? r : a), rs[0]);
    rows.push({ g: g.id, label, best: b.score, ts: b.ts, n: rs.length, lower });
  }
  rows.sort((a, b) => b.ts - a.ts);
  return (
    <div className="col">
      <h1>{t('Personal records', 'Kişisel rekorlar')}</h1>
      <p className="muted" style={{ margin: 0 }}>{t('One record per game, setting and mode: different settings are never compared.', 'Her oyun, ayar ve mod için bir rekor: farklı ayarlar hiçbir zaman karşılaştırılmaz.')}</p>
      <div className="panel scroll-x" style={{ padding: 0 }}>
        <table className="t dense"><thead><tr><th>{t('Game', 'Oyun')}</th><th>{t('Setting / mode', 'Ayar / mod')}</th><th className="r">{t('Record', 'Rekor')}</th><th>{t('Set on', 'Tarih')}</th><th className="r">{t('Runs', 'Oyun')}</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.g + r.label} className="click" onClick={() => openGame(r.g)}><td>{gameById(r.g)?.name}</td><td className="muted">{r.label}{r.lower ? ` · ${t('lower is better', 'düşük daha iyi')}` : ''}</td><td className="r gold">{fmtAuto(r.best, 2)}</td><td className="muted">{new Date(r.ts).toLocaleDateString()}</td><td className="r">{r.n}</td></tr>)}</tbody></table>
        {!rows.length && <div className="muted" style={{ padding: 12 }}>{t('No runs yet.', 'Henüz oyun yok.')}</div>}
      </div>
    </div>
  );
}

export function ReportsPage({ history }: { history: History }) {
  const t = useT(); useAttemptsVersion();
  const stamp = new Date().toISOString().slice(0, 10);
  const res = Object.entries(history).flatMap(([g, rs]) => rs.map((r) => [new Date(r.ts).toISOString(), g, gameById(g)?.name ?? g, r.label, r.score, r.detail ?? '']));
  const inter = loadInterrupted();
  const pi = performanceIndex(history);
  const report = () => {
    const lines = [`<h1>Trading Interview — ${t('progress report', 'ilerleme raporu')} ${stamp}</h1>`, `<p>${t('Performance Index', 'Performans Endeksi')}: <b>${pi.index ?? '—'}</b> (${pi.covered}/${pi.skills.length})</p>`,
      '<table border="1" cellpadding="4" cellspacing="0"><tr><th>Skill</th><th>Score</th><th>n</th><th>Accuracy</th></tr>', ...pi.skills.map((s) => `<tr><td>${t(s.name[0], s.name[1])}</td><td>${s.score ?? '—'}</td><td>${s.n}</td><td>${pct(s.acc)}</td></tr>`), '</table>',
      `<h2>${t('Runs by game', 'Oyuna göre oyunlar')}</h2><table border="1" cellpadding="4" cellspacing="0"><tr><th>Game</th><th>Runs</th><th>Best</th><th>Average</th><th>Last</th></tr>`,
      ...GAMES.filter((g) => history[g.id]?.length).map((g) => { const sc = history[g.id].map((r) => r.score); return `<tr><td>${g.name}</td><td>${sc.length}</td><td>${fmtAuto(g.higherIsBetter === false ? Math.min(...sc) : Math.max(...sc), 2)}</td><td>${fmtAuto(mean(sc), 2)}</td><td>${fmtAuto(sc[sc.length - 1], 2)}</td></tr>`; }), '</table>'];
    download(`trading-interview-report-${stamp}.html`, `<!DOCTYPE html><meta charset="utf-8"><title>Trading Interview report</title><body style="font-family:Roboto,Segoe UI,sans-serif;max-width:900px;margin:30px auto">${lines.join('\n')}</body>`, 'text/html');
  };
  return (
    <div className="col" style={{ maxWidth: 900 }}>
      <h1>{t('Progress reports and exports', 'İlerleme raporları ve dışa aktarma')}</h1>
      <div className="panel col">
        <div className="row"><button className="btn primary" onClick={report}>{t('Progress report (HTML, printable)', 'İlerleme raporu (HTML, yazdırılabilir)')}</button></div>
        <div className="row">
          <button className="btn" onClick={() => download(`trading-interview-answers-${stamp}.csv`, attemptsCsv(), 'text/csv')}>{t('Every answer (CSV for Excel)', 'Tüm cevaplar (Excel için CSV)')}</button>
          <button className="btn" onClick={() => download(`trading-interview-results-${stamp}.csv`, toCsv(['time', 'game id', 'game', 'setting', 'score', 'detail'], res), 'text/csv')}>{t('Every run result (CSV)', 'Tüm oyun sonuçları (CSV)')}</button>
          <button className="btn" onClick={() => download(`trading-interview-backup-${stamp}.json`, exportAll(), 'application/json')}>{t('Complete backup (JSON)', 'Tam yedek (JSON)')}</button>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>{t('CSV files use semicolons with a sep=; line, so Excel opens them correctly with Turkish or English regional settings.', 'CSV dosyaları noktalı virgül ve sep=; satırı kullanır; Excel Türkçe veya İngilizce bölge ayarlarında doğru açar.')}</p>
      </div>
      {inter.length > 0 && <div className="panel"><div className="panel-h">{t('Interrupted sessions', 'Yarıda kalan oturumlar')}</div>
        <p className="muted" style={{ fontSize: 12.5 }}>{t('The app was closed while these sessions were running. Their answers stay in the log as they were; a restart never added time to a strict test.', 'Bu oturumlar sürerken uygulama kapandı. Cevapları kayıtta olduğu gibi kalır; yeniden başlatma katı bir teste hiç ek süre vermedi.')}</p>
        <table className="t dense"><tbody>{inter.slice(-30).reverse().map((x) => <tr key={x.s}><td>{gameById(x.g)?.name ?? x.g}</td><td className="muted">{x.m}</td><td className="muted">{new Date(x.ts).toLocaleString()}</td></tr>)}</tbody></table></div>}
    </div>
  );
}
