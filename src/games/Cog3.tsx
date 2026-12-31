/** @jsxImportSource ../mathjsx */
// Cognitive tests, part 3: Arctic Shores Expressions and Order, SHL Inductive Reasoning, All Options Multitasking.
import { usePractice } from '../lib/practice';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../catalog';
import { loadPrefs, savePrefs, useLang, useT } from '../lib/store';
import { sfx } from '../lib/sound';
import { fmt, mmss, pick, randInt, round, sample, shuffle } from '../lib/util';
import { Countdown, ResultScreen, Seg, Tiles, useNow } from '../ui/kit';

// ================= Expressions =================
const EMO = [['Happy', 'Mutlu'], ['Sad', 'Üzgün'], ['Angry', 'Kızgın'], ['Fearful', 'Korkmuş'], ['Surprised', 'Şaşırmış'], ['Disgusted', 'İğrenmiş'], ['Neutral', 'Nötr']] as const;
const CUE: [string, string][] = [['raised cheeks, mouth corners up', 'yanaklar kalkık, ağız köşeleri yukarı'], ['inner brows up, mouth corners down', 'iç kaşlar yukarı, ağız köşeleri aşağı'], ['brows lowered and pulled together, lips pressed', 'kaşlar inik ve çatık, dudaklar sıkılı'], ['eyes wide, brows raised AND drawn together, mouth stretched sideways', 'gözler açık, kaşlar kalkık VE çatık, ağız yana gerili'], ['brows arched high, eyes wide, mouth round and open', 'kaşlar yüksek kavisli, gözler açık, ağız yuvarlak ve açık'], ['nose wrinkled, upper lip raised', 'burun kırışık, üst dudak kalkık'], ['relaxed brows, closed relaxed mouth', 'gevşek kaşlar, kapalı rahat ağız']];
function Face({ e, k }: { e: number; k: number }) { // k = intensity 0.35..1
  const p = { browY: 0, browTilt: 0, eyeH: 7, mouthCurve: 0, mouthOpen: 0, mouthW: 26, nose: 0, cheek: 0 };
  if (e === 0) Object.assign(p, { mouthCurve: 12, cheek: 1, eyeH: 5.5 });
  if (e === 1) Object.assign(p, { browTilt: -9, mouthCurve: -9, eyeH: 6 });
  if (e === 2) Object.assign(p, { browY: 5, browTilt: 10, mouthCurve: -2, mouthW: 20, eyeH: 5.5 });
  if (e === 3) Object.assign(p, { browY: -6, browTilt: -6, eyeH: 10, mouthOpen: 6, mouthW: 34, mouthCurve: -3 });
  if (e === 4) Object.assign(p, { browY: -10, eyeH: 11, mouthOpen: 13, mouthW: 18 });
  if (e === 5) Object.assign(p, { browY: 3, browTilt: 4, nose: 1, mouthCurve: -6, mouthW: 22, eyeH: 5 });
  const L = (v: number, base: number) => base + (v - base) * k;
  const by = L(p.browY, 0), bt = L(p.browTilt, 0), eh = L(p.eyeH, 7), mc = L(p.mouthCurve, 0), mo = L(p.mouthOpen, 0), mw = L(p.mouthW, 26);
  return (
    <svg width="220" height="240" viewBox="0 0 200 220">
      <ellipse cx="100" cy="112" rx="78" ry="96" fill="#e8c4a0" stroke="#8a6a4f" strokeWidth="2" />
      {[60, 140].map((x, i) => { const s = i === 0 ? 1 : -1; return <line key={x} x1={x - 18} y1={70 + by - s * bt * 0.0 + (i === 0 ? bt : -bt) * 0} x2={x + 18} y2={70 + by} stroke="#4a3426" strokeWidth="5" strokeLinecap="round" transform={`rotate(${(i === 0 ? 1 : -1) * bt} ${x} ${70 + by})`} />; })}
      {[66, 134].map((x) => <g key={x}><ellipse cx={x} cy="92" rx="13" ry={eh} fill="#fff" stroke="#4a3426" /><circle cx={x} cy="92" r={Math.min(5, eh - 1)} fill="#3a2a20" /></g>)}
      <path d="M100,100 L92,134 L108,134" fill="none" stroke="#8a6a4f" strokeWidth="2" />
      {p.nose ? <g stroke="#8a6a4f" strokeWidth={1.5 * k} opacity={k}><path d="M88,112 q6,-4 10,0" fill="none" /><path d="M102,112 q6,-4 10,0" fill="none" /></g> : null}
      {p.cheek ? <g fill="#e39a8a" opacity={0.5 * k}><ellipse cx="54" cy="128" rx="14" ry="8" /><ellipse cx="146" cy="128" rx="14" ry="8" /></g> : null}
      {mo > 1.5 ? <ellipse cx="100" cy={165 - mc * 0.3} rx={mw / 2} ry={mo} fill="#5a2a2a" stroke="#4a3426" strokeWidth="2" />
        : <path d={`M${100 - mw / 2},162 Q100,${162 + mc * 1.6} ${100 + mw / 2},162`} fill="none" stroke="#5a2a2a" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}
export function Expressions({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [mode, setMode] = useState(() => loadPrefs(gameId, { mode: 'full' }).mode);
  const [run, setRun] = useState(0);
  if (!run) return <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}><p>{t('Read the whole face and pick one of seven emotions (keys 1–7). From the middle of the full run the expressions get subtler. No feedback until the end.', 'Yüzün tamamına bakın ve yedi duygudan birini seçin (1–7 tuşları). Tam koşunun ortasından itibaren ifadeler incelir. Sona kadar geri bildirim yok.')}</p><Seg value={mode} options={[{ v: 'full', label: t('Full run · 50 faces · 3 min', 'Tam · 50 yüz · 3 dk') }, { v: 'learn', label: t('Learn the cues · 14', 'İpuçlarını öğren · 14') }, { v: 'subtle', label: t('Subtle faces · 21', 'İnce ifadeler · 21') }]} onChange={setMode} /><div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, { mode }); setRun(1); }}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div></div>;
  return <ExprRun key={run} mode={mode} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
function ExprRun({ mode, onDone, onAgain }: { mode: string; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const practice = usePractice();
  const t = useT();
  const n = mode === 'full' ? 50 : mode === 'learn' ? 14 : 21;
  const faces = useMemo(() => { const base = shuffle(Array.from({ length: Math.ceil(n / 7) * 7 }, (_, i) => i % 7)).slice(0, n); return base.map((e, i) => ({ e, k: mode === 'subtle' ? 0.35 + Math.random() * 0.2 : mode === 'learn' ? 1 : i < n / 2 ? 0.95 : 0.4 + Math.random() * 0.3 })); }, [n, mode]);
  const [endAt] = useState(() => Date.now() + (mode === 'full' ? 180_000 : 600_000));
  const [i, setI] = useState(0); const [res, setRes] = useState<number[]>([]);
  const now = useNow(250, i < n);
  const done = i >= n || (!practice && now >= endAt); const reported = useRef(false);
  const pickE = (e: number) => { if (done) return; setRes((r) => [...r, e]); setI(i + 1); sfx.tick(); };
  useEffect(() => { const f = (ev: KeyboardEvent) => { const d = +ev.key; if (d >= 1 && d <= 7) pickE(d - 1); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
  const ok = res.filter((e, k) => e === faces[k].e).length; const acc = res.length ? ok / res.length : 0;
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score: round(acc * 100, 1), label: mode, detail: `${ok}/${res.length}` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <ResultScreen score={`${round(acc * 100)}%`} onAgain={onAgain} tiles={EMO.map((em, j) => { const idx = faces.slice(0, res.length).map((f, k) => (f.e === j ? k : -1)).filter((k) => k >= 0); return { k: t(em[0], em[1]), v: idx.length ? `${idx.filter((k) => res[k] === j).length}/${idx.length}` : '—' }; })}>
    <div className="panel"><div className="panel-h">{t('Cues', 'İpuçları')}</div>{EMO.map((em, j) => <div key={j}><b>{t(em[0], em[1])}</b>: <span className="muted">{t(CUE[j][0], CUE[j][1])}</span></div>)}</div></ResultScreen>;
  return (
    <div className="col" style={{ maxWidth: 600, margin: '0 auto', alignItems: 'center' }}>
      <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}><span className="mono">{i + 1} / {n}</span>{mode === 'full' && <Countdown endAt={endAt} now={now} />}</div>
      <Face e={faces[i].e} k={faces[i].k} />
      <div className="row" style={{ justifyContent: 'center' }}>{EMO.map((em, j) => <button key={j} className="btn" onClick={() => pickE(j)}>{j + 1} · {t(em[0], em[1])}</button>)}</div>
    </div>
  );
}

// ================= Order game & SHL (frame rule induction) =================
interface Sh { kind: 'circle' | 'square' | 'triangle'; col: number; size: number; pos: number; dir: number }
const PAL = ['#2f6fc4', '#e5484d', '#2dbe6c', '#f2c230'];
type Rule = { fam: 'colour' | 'size' | 'position' | 'direction'; shape: number; step: number; en: string; tr: string };
function genOrderItem(nRules: number) {
  const nShapes = Math.min(3, nRules + randInt(0, 1));
  const kinds = sample(['circle', 'square', 'triangle'] as const, nShapes);
  if (!kinds.includes('triangle') && nRules >= 2) kinds[0] = 'triangle';
  const posPool = sample([0, 1, 2, 3, 4, 5, 6, 7, 8], nShapes);
  const base: Sh[] = kinds.map((k, i) => ({ kind: k, col: randInt(0, 3), size: 1, pos: posPool[i], dir: 0 }));
  const fams = sample(['colour', 'size', 'position', 'direction'] as const, nRules);
  const rules: Rule[] = fams.map((f) => {
    const cand = base.map((s, i) => i).filter((i) => (f === 'direction' ? base[i].kind === 'triangle' : true));
    const shape = cand.length ? pick(cand) : 0;
    const step = f === 'position' ? pick([1, 3, 4]) : 1;
    const nm = `${base[shape].kind}`;
    const txt: Record<string, [string, string]> = { colour: [`the ${nm} changes colour each frame`, `${nm} her karede renk değiştirir`], size: [`the ${nm} grows (S → M → L → S)`, `${nm} büyür (K → O → B → K)`], position: [`the ${nm} moves ${step === 1 ? 'one cell right' : step === 3 ? 'one cell down' : 'one cell diagonally'} each frame`, `${nm} her karede ${step === 1 ? 'bir hücre sağa' : step === 3 ? 'bir hücre aşağı' : 'bir hücre çapraz'} gider`], direction: [`the triangle turns a quarter clockwise`, `üçgen saat yönünde çeyrek döner`] };
    return { fam: f, shape: f === 'direction' ? (cand.length ? shape : -1) : shape, step, en: txt[f][0], tr: txt[f][1] };
  }).filter((r) => r.shape >= 0);
  const frame = (k: number): Sh[] => base.map((s, i) => { const o = { ...s }; for (const r of rules) if (r.shape === i) { if (r.fam === 'colour') o.col = (s.col + k) % 4; if (r.fam === 'size') o.size = (s.size + k) % 3; if (r.fam === 'position') o.pos = (s.pos + r.step * k) % 9; if (r.fam === 'direction') o.dir = (s.dir + k) % 4; } return o; });
  const frames = [0, 1, 2].map(frame); const ans = frame(3);
  const wrong = () => { const f = ans.map((s) => ({ ...s })); const r = pick(rules.length ? rules : [{ fam: 'colour', shape: 0 } as Rule]); const s = f[r.shape]; if (r.fam === 'colour') s.col = (s.col + randInt(1, 3)) % 4; else if (r.fam === 'size') s.size = (s.size + randInt(1, 2)) % 3; else if (r.fam === 'position') s.pos = (s.pos + randInt(1, 8)) % 9; else s.dir = (s.dir + randInt(1, 3)) % 4; if (Math.random() < 0.3) { const u = pick(f); u.col = (u.col + 1) % 4; } return f; };
  const key = (f: Sh[]) => JSON.stringify(f);
  const opts = [ans]; let g = 0; while (opts.length < 4 && g++ < 60) { const w = wrong(); if (!opts.some((o) => key(o) === key(w))) opts.push(w); }
  return { frames, ans, opts: shuffle(opts), rules, key };
}
function Frame({ f, size = 120 }: { f: Sh[]; size?: number }) {
  const c = size / 3;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ background: 'var(--panel2)', border: '1px solid var(--line2)', borderRadius: 4 }}>
      {f.map((s, i) => { const x = (s.pos % 3) * c + c / 2, y = Math.floor(s.pos / 3) * c + c / 2; const r = (c / 2) * [0.45, 0.65, 0.9][s.size]; const col = PAL[s.col];
        return s.kind === 'circle' ? <circle key={i} cx={x} cy={y} r={r} fill={col} /> : s.kind === 'square' ? <rect key={i} x={x - r} y={y - r} width={2 * r} height={2 * r} fill={col} /> : <polygon key={i} points={`${x},${y - r} ${x + r},${y + r} ${x - r},${y + r}`} fill={col} transform={`rotate(${s.dir * 90} ${x} ${y})`} />; })}
    </svg>
  );
}
export function OrderGame({ gameId, onFinish }: GameProps) { return <InductionGame gameId={gameId} onFinish={onFinish} kind="order" />; }
export function SHLTest({ gameId, onFinish }: GameProps) { return <InductionGame gameId={gameId} onFinish={onFinish} kind="shl" />; }
function InductionGame({ gameId, onFinish, kind }: GameProps & { kind: 'order' | 'shl' }) {
  const t = useT();
  const [mode, setMode] = useState(() => loadPrefs(gameId, { mode: 'full' }).mode);
  const [run, setRun] = useState(0);
  const order = kind === 'order';
  if (!run) return <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}>
    <p>{order ? t('Three frames follow hidden rules (colour, size, position, direction — direction only turns triangles). Pick the fourth frame. Every attribute of every shape must be right; shapes that never changed must stay as they are. 60 s per item.', 'Üç kare gizli kurallara uyar (renk, boyut, konum, yön — yön sadece üçgeni döndürür). Dördüncü kareyi seçin. Her şeklin her özelliği doğru olmalı; hiç değişmeyen şekiller aynen kalmalı. Öğe başına 60 sn.') : t('Find the rules from frame to frame and pick the frame that comes next. The full test adapts: a right answer adds a rule to the next item (up to 3), a wrong one removes one. 15 items on one 18-minute clock.', 'Kareden kareye kuralları bulun ve sıradaki kareyi seçin. Tam test uyarlanır: doğru cevap sonraki öğeye bir kural ekler (en fazla 3), yanlış bir kural çıkarır. Tek 18 dakikalık saatte 15 öğe.')}</p>
    <Seg value={mode} options={order ? [{ v: 'full', label: t('Full run · 15', 'Tam · 15') }, { v: 'single', label: t('Single rule · 10', 'Tek kural · 10') }, { v: 'combined', label: t('Combined rules · 10', 'Birleşik kurallar · 10') }] : [{ v: 'full', label: t('Full test · 15 · 18 min', 'Tam test · 15 · 18 dk') }, { v: 'practice', label: t('Practice · 10', 'Pratik · 10') }]} onChange={setMode} />
    <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, { mode }); setRun(1); }}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div></div>;
  return <InductionRun key={run} kind={kind} mode={mode} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
function InductionRun({ kind, mode, onDone, onAgain }: { kind: 'order' | 'shl'; mode: string; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const practice = usePractice();
  const t = useT(); const lang = useLang();
  const n = mode === 'full' ? 15 : 10;
  const [rules, setRules] = useState(kind === 'shl' ? 2 : mode === 'single' ? 1 : mode === 'combined' ? 3 : 1);
  const [i, setI] = useState(0);
  const item = useMemo(() => genOrderItem(kind === 'order' && mode === 'full' ? Math.min(3, 1 + Math.floor(i / 5)) : rules), [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const [res, setRes] = useState<{ ok: boolean; rules: string }[]>([]);
  const [globalEnd] = useState(() => Date.now() + 18 * 60_000);
  const [itemEnd, setItemEnd] = useState(() => Date.now() + 60_000);
  const now = useNow(250, i < n);
  const timeUp = kind === 'shl' ? !practice && mode === 'full' && now >= globalEnd : false;
  const done = i >= n || timeUp; const reported = useRef(false);
  const answer = (k: number | null) => {
    if (done) return; const ok = k !== null && item.key(item.opts[k]) === item.key(item.ans);
    ok ? sfx.good() : sfx.bad();
    setRes((r) => [...r, { ok, rules: item.rules.map((x) => (lang === 'tr' ? x.tr : x.en)).join('; ') || (lang === 'tr' ? 'değişiklik yok' : 'no change') }]);
    if (kind === 'shl') setRules((x) => Math.max(1, Math.min(3, x + (ok ? 1 : -1))));
    setI(i + 1); setItemEnd(Date.now() + 60_000);
  };
  useEffect(() => { if (kind === 'order' && !done && now >= itemEnd) answer(null); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const score = res.filter((r) => r.ok).length;
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone({ score, label: mode, detail: `${score}/${n}` }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <ResultScreen score={`${score} / ${n}`} onAgain={onAgain}><div className="panel scroll-x"><table className="t"><tbody>{res.map((r, k) => <tr key={k}><td className={r.ok ? 'up' : 'down'}>{r.ok ? '✓' : '✗'}</td><td>{k + 1}</td><td className="muted">{r.rules}</td></tr>)}</tbody></table></div></ResultScreen>;
  return (
    <div className="col" style={{ maxWidth: 760, margin: '0 auto' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><span className="mono">{i + 1} / {n}</span><Countdown endAt={kind === 'order' ? itemEnd : mode === 'full' ? globalEnd : Date.now() + 1e9} now={now} warn={kind === 'order' ? 10 : 60} /><span className="mono">{t('Score', 'Skor')} {score}</span></div>
      <div className="row" style={{ justifyContent: 'center' }}>{item.frames.map((f, k) => <Frame key={k} f={f} />)}<div style={{ width: 120, height: 120, border: '2px dashed var(--line2)', borderRadius: 4, display: 'grid', placeItems: 'center', fontSize: 30 }} className="faint">?</div></div>
      <div className="row" style={{ justifyContent: 'center' }}>{item.opts.map((o, k) => <button key={k} className="btn" style={{ padding: 6 }} onClick={() => answer(k)}><Frame f={o} size={100} /></button>)}</div>
    </div>
  );
}

// ================= All Options Multitasking =================
const PEOPLE = ['Anna', 'Bram', 'Chen', 'Daan', 'Eva', 'Femke', 'Gijs', 'Hana', 'Ivo', 'Jade'];
export function Multitasking({ gameId, onFinish }: GameProps) {
  const t = useT();
  const [p, setP] = useState(() => loadPrefs(gameId, { mins: 3, hard: false, speak: true }));
  const [run, setRun] = useState(0);
  if (!run) return <div className="panel col o-setup" data-h={t('Pick an exercise', 'Bir alıştırma seçin')}>
    <p>{t('Two tasks at once. Left: click every number that appears twice in the list (each list is worth up to 12, +3 for a perfect list; −2 per missed pair or wrong click). Right: answer questions in the answer grid (+1 / −1); some need the phonebook or agenda, some must be answered at an exact clock time (+4 to +8 for precision). Questions are read aloud when your device supports it.', 'Aynı anda iki görev. Sol: listede iki kez geçen her sayıya tıklayın (her liste en fazla 12 eder, kusursuz listede +3; kaçan çift veya yanlış tık −2). Sağ: soruları cevap ızgarasında cevaplayın (+1 / −1); bazıları rehber veya ajanda ister, bazıları tam bir saatte cevaplanmalıdır (isabete göre +4 ile +8). Cihaz destekliyorsa sorular sesli okunur.')}</p>
    <Seg value={p.mins} options={[3, 6, 9].map((m) => ({ v: m, label: `${m} ${t('min', 'dk')}` }))} onChange={(v) => setP({ ...p, mins: v })} />
    <Seg value={p.hard} options={[{ v: false, label: t('Easy', 'Kolay') }, { v: true, label: t('Hard', 'Zor') }]} onChange={(v) => setP({ ...p, hard: v })} />
    <Seg value={p.speak} options={[{ v: true, label: t('Read questions aloud', 'Soruları sesli oku') }, { v: false, label: t('Text only', 'Sadece metin') }]} onChange={(v) => setP({ ...p, speak: v })} />
    <div><button className="btn primary lg" data-go="1" onClick={() => { savePrefs(gameId, p); setRun(1); }}>▶ {t('Start exercise', 'Alıştırmayı başlat')}</button></div></div>;
  return <MultiRun key={run} {...p} onDone={onFinish} onAgain={() => setRun((k) => k + 1)} />;
}
type MQ = { id: number; text: [string, string]; ans: string; opts: string[]; until: number; timed?: number };
function MultiRun({ mins, hard, speak, onDone, onAgain }: { mins: number; hard: boolean; speak: boolean; onDone: GameProps['onFinish']; onAgain: () => void }) {
  const practice = usePractice();
  const t = useT(); const lang = useLang();
  const [start] = useState(Date.now()); const endAt = start + mins * 60_000;
  const book = useMemo(() => PEOPLE.map((n) => ({ n, ext: randInt(200, 899), room: randInt(1, 40) })), []);
  const agenda = useMemo(() => sample(PEOPLE, 6).map((n, i) => ({ n, at: `${String(9 + i).padStart(2, '0')}:${pick(['00', '15', '30', '45'])}`, what: pick(['Risk review', 'Desk meeting', 'Client call', 'Lunch', 'Training']) })), []);
  const mkList = () => { const len = hard ? 24 : 16; const pairs = hard ? randInt(3, 5) : randInt(2, 4); const vals = sample(Array.from({ length: 90 }, (_, i) => i + 10), len - pairs); const dup = sample(vals, pairs); return shuffle([...vals, ...dup]); };
  const [list, setList] = useState(mkList); const [sel, setSel] = useState<number[]>([]); const [listPts, setListPts] = useState(0); const [lists, setLists] = useState(0);
  const [q, setQ] = useState<MQ | null>(null); const [qPts, setQPts] = useState(0); const [qid, setQid] = useState(0);
  const [open, setOpen] = useState<'book' | 'agenda' | null>(null);
  const now = useNow(200, true); const [stop, setStop] = useState(false); const over = stop || (!practice && now >= endAt); const reported = useRef(false);
  const elapsed = (now - start) / 1000;
  const say = (s: string) => { if (!speak) return; try { const u = new SpeechSynthesisUtterance(s); u.lang = lang === 'tr' ? 'tr-TR' : 'en-GB'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no speech */ } };
  const newQ = () => {
    const k = pick(hard ? ['math', 'book', 'agenda', 'timed', 'math'] : ['math', 'book', 'timed', 'math']);
    let m: MQ;
    if (k === 'math') { const a = randInt(hard ? 12 : 3, hard ? 60 : 20), b = randInt(2, hard ? 30 : 12); const ans = a + b; const opts = shuffle([...new Set([ans, ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans + 11, ans - 9, ans + 5, ans - 5, ans + 3, ans - 3, ans + 20, ans - 2, ans + 9])].slice(0, 15)).map(String); m = { id: qid, text: [`What is ${a} plus ${b}?`, `${a} artı ${b} kaç?`], ans: String(ans), opts, until: Date.now() + 15000 }; }
    else if (k === 'book') { const r = pick(book); const ans = String(r.ext); const opts = shuffle([ans, ...sample(book.filter((x) => x !== r), 9).map((x) => String(x.ext)), ...Array.from({ length: 5 }, () => String(randInt(200, 899)))]).slice(0, 15); if (!opts.includes(ans)) opts[0] = ans; m = { id: qid, text: [`What is ${r.n}'s extension? (phonebook)`, `${r.n}'nın dahili numarası ne? (rehber)`], ans, opts: shuffle(opts), until: Date.now() + 20000 }; }
    else if (k === 'agenda') { const r = pick(agenda); const opts = shuffle([...new Set(agenda.map((x) => x.at).concat(['08:45', '16:30', '17:15']))]).slice(0, 15); m = { id: qid, text: [`When does ${r.n} have "${r.what}"? (agenda)`, `${r.n}\'nın "${r.what}" etkinliği ne zaman? (ajanda)`], ans: r.at, opts, until: Date.now() + 20000 }; }
    else { const target = Math.ceil(elapsed + 12 + randInt(0, 8)); m = { id: qid, text: [`Press NOW when the clock shows ${mmss(target)}.`, `Saat ${mmss(target)} olduğunda ŞİMDİ'ye basın.`], ans: 'NOW', opts: ['NOW'], until: start + (target + 6) * 1000, timed: target }; }
    setQ(m); setQid((x) => x + 1); say(lang === 'tr' ? m.text[1] : m.text[0]);
  };
  useEffect(() => { if (over) return; if (!q && elapsed > 4 && Math.random() < 0.08) newQ(); if (q && now > q.until) { setQPts((p) => p - 1); setQ(null); sfx.bad(); } }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const answerQ = (o: string) => {
    if (!q) return;
    if (q.timed !== undefined) { const off = Math.abs(elapsed - q.timed); const pts = off <= 0.5 ? 8 : off <= 1 ? 6 : off <= 2 ? 4 : -1; setQPts((p) => p + pts); pts > 0 ? sfx.good() : sfx.bad(); }
    else { const ok = o === q.ans; setQPts((p) => p + (ok ? 1 : -1)); ok ? sfx.good() : sfx.bad(); }
    setQ(null);
  };
  const dups = useMemo(() => { const c: Record<number, number> = {}; list.forEach((v) => (c[v] = (c[v] || 0) + 1)); return new Set(Object.keys(c).filter((k) => c[+k] > 1).map(Number)); }, [list]);
  const finishList = () => {
    const pickedVals = sel.map((ix) => list[ix]);
    const wrongClicks = pickedVals.filter((v) => !dups.has(v)).length;
    const missed = [...dups].filter((v) => pickedVals.filter((x) => x === v).length < 2).length;
    const pts = Math.max(0, 12 - 2 * missed - 2 * wrongClicks) + (missed === 0 && wrongClicks === 0 ? 3 : 0);
    setListPts((p) => p + pts); setLists((x) => x + 1); setList(mkList()); setSel([]); pts >= 12 ? sfx.good() : sfx.bad();
  };
  const total = listPts + qPts;
  useEffect(() => { if (over && !reported.current) { reported.current = true; try { speechSynthesis.cancel(); } catch { /* */ } onDone({ score: total, label: `${mins} min · ${hard ? 'hard' : 'easy'}`, detail: `lists ${listPts} (${lists}) · questions ${qPts}` }); } }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  if (over) return <ResultScreen score={total} onAgain={onAgain} tiles={[{ k: t('Lists', 'Listeler'), v: `${listPts} (${lists})` }, { k: t('Questions', 'Sorular'), v: qPts }]} />;
  return (
    <div className="col">
      <div className="row" style={{ justifyContent: 'space-between' }}><span className="timer">{mmss(elapsed)}</span><Countdown endAt={endAt} now={now} />{practice && <button className="btn sm" data-noenter="1" onClick={() => setStop(true)}>{t('Finish', 'Bitir')}</button>}<span className="mono">{t('Score', 'Skor')} {total}</span></div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="panel">
          <div className="panel-h"><span>{t('Click the numbers that appear twice', 'İki kez geçen sayılara tıklayın')}</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>{list.map((v, ix) => <button key={ix} className={`btn ${sel.includes(ix) ? 'sel' : ''}`} onClick={() => setSel((s) => (s.includes(ix) ? s.filter((x) => x !== ix) : [...s, ix]))}>{v}</button>)}</div>
          <div style={{ marginTop: 8 }}><button className="btn primary block" onClick={finishList}>{t('Finish list', 'Listeyi bitir')}</button></div>
        </div>
        <div className="col">
          <div className="panel" style={{ minHeight: 90 }}>
            <div className="panel-h"><span>{t('Question', 'Soru')}</span><span className="row" style={{ gap: 4 }}><button className="btn sm" onClick={() => setOpen(open === 'book' ? null : 'book')}>{t('Phonebook', 'Rehber')}</button>{hard && <button className="btn sm" onClick={() => setOpen(open === 'agenda' ? null : 'agenda')}>{t('Agenda', 'Ajanda')}</button>}</span></div>
            {q ? <div style={{ fontSize: 16 }}>{t(q.text[0], q.text[1])}</div> : <div className="faint">{t('Waiting for the next question…', 'Sıradaki soru bekleniyor…')}</div>}
            {open === 'book' && <table className="t" style={{ marginTop: 6 }}><tbody>{book.map((r) => <tr key={r.n}><td>{r.n}</td><td className="mono">{r.ext}</td><td className="faint">{t('room', 'oda')} {r.room}</td></tr>)}</tbody></table>}
            {open === 'agenda' && <table className="t" style={{ marginTop: 6 }}><tbody>{agenda.map((r, k) => <tr key={k}><td className="mono">{r.at}</td><td>{r.n}</td><td className="faint">{r.what}</td></tr>)}</tbody></table>}
          </div>
          <div className="panel"><div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>{(q?.opts ?? Array.from({ length: 15 }, () => '')).concat(Array.from({ length: Math.max(0, 15 - (q?.opts.length ?? 15)) }, () => '')).slice(0, 15).map((o, k) => <button key={k} className="btn" disabled={!o} onClick={() => answerQ(o)}>{o === 'NOW' ? t('NOW', 'ŞİMDİ') : o}</button>)}</div></div>
        </div>
      </div>
      <Tiles items={[{ k: t('Lists done', 'Biten liste'), v: lists }, { k: t('List points', 'Liste puanı'), v: listPts }, { k: t('Question points', 'Soru puanı'), v: qPts }]} />
    </div>
  );
}
