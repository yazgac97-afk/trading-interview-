// Interview question bank (all 1,071 questions of the site), company tags, study plans and the brain teaser rules.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { NotesBox } from './Notes';
import raw from '../content/library/questions.json';
import { loadPrefs, loadQMarks, saveQMarks, savePrefs, useLang, useT, type QMarks, type QStatus } from '../lib/store';
import { shuffle } from '../lib/util';
import { Seg, Tex } from '../ui/kit';
import { srsUpdate } from '../lib/srs';
import { toggleBookmark, useBookmarks } from '../lib/ui';
import { Md, registerImages } from '../ui/Md';
import { NO_FILTER, type IqFilter, type IqTab, type LibNav, type LibView } from './nav';
import { findLessonFor } from './Courses';
import { addCards } from '../lib/flashcards';
import { parseExact, draftNote } from '../lib/rational';

interface BT { n: number; a?: string; x?: string; r?: string[]; k?: string }
export interface Q { id: number; s: string; t: string; c: string; u: string; d: string; q?: string; h?: string; a?: string; sol?: string; co?: number[]; bt?: BT }
interface Rule { key: string; name: string; fam: string; idea: string; tex: string; exp: string; ex: string }
interface Plan { name: string; intro: string; items: number[] }
const DATA = raw as unknown as { companies: string[]; questions: Q[]; plans: Plan[]; rules: Rule[]; imgs: Record<string, string> };
registerImages(DATA.imgs);
export const QS = DATA.questions;
export const COMPANIES = DATA.companies;
export const PLANS = DATA.plans;
const BY_ID = new Map(QS.map((q) => [q.id, q]));
const RULES = new Map(DATA.rules.map((r) => [r.key, r]));
const byTitle = (a: Q, b: Q) => a.t.localeCompare(b.t, 'en', { sensitivity: 'base' });

export const CAT_TR: Record<string, string> = {
  'Asset Pricing': 'Varlık fiyatlama', 'Behavioral Questions': 'Davranışsal sorular', 'Brain Teasers': 'Akıl soruları (Brain teasers)', 'Derivatives Theory': 'Türev teorisi',
  'Digital Assets - Crypto': 'Dijital varlıklar - Kripto', 'Energy Trading': 'Enerji ticareti', 'Linear Algebra': 'Lineer cebir', 'Machine Learning': 'Makine öğrenmesi',
  'Math Questions': 'Matematik soruları', 'Probability and Statistics': 'Olasılık ve istatistik', 'Programming': 'Programlama',
};
export const CATS = [...new Set(QS.map((q) => q.c))].sort();
const DIFF_TR: Record<string, string> = { Easy: 'Kolay', Medium: 'Orta', Hard: 'Zor' };
const PLAN_TR: Record<string, string> = { Cards: 'Kartlar', Coins: 'Yazı-tura', Dice: 'Zarlar', 'Quant Guide': 'Quant rehberi' };

// ---- shared state: question marks (localStorage) and the list filter ----
let marks: QMarks = loadQMarks();
const subs = new Set<() => void>();
export function setMark(id: number, s: QStatus | null) {
  marks = { ...marks };
  if (s) marks[id] = { s, ts: Date.now() }; else delete marks[id];
  srsUpdate(id, s);
  saveQMarks(marks); subs.forEach((f) => f());
}
export const useMarks = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => marks);
let filter: IqFilter = loadPrefs('iq-filter', NO_FILTER);
function useFilter(): [IqFilter, (f: IqFilter) => void] {
  const [f, setF] = useState(filter);
  return [f, (n) => { filter = n; savePrefs('iq-filter', n); setF(n); }];
}
function applyFilter(f: IqFilter, m: QMarks): Q[] {
  const q = f.q.trim().toLowerCase();
  return QS.filter((x) => (!f.cat || x.c === f.cat) && (!f.sub || x.u === f.sub) && (!f.diff || x.d === f.diff) && (f.firm < 0 || x.co?.includes(f.firm))
    && (!f.status || (f.status === 'new' ? !m[x.id] : m[x.id]?.s === f.status))
    && (!q || x.t.toLowerCase().includes(q) || (x.q || '').toLowerCase().includes(q))).sort(byTitle);
}
const countBy = (qs: Q[], m: QMarks) => ({ solved: qs.filter((q) => m[q.id]?.s === 'solved').length, review: qs.filter((q) => m[q.id]?.s === 'review').length, missed: qs.filter((q) => m[q.id]?.s === 'missed').length });

function Diff({ d }: { d: string }) {
  const lang = useLang();
  return <span className={`pill diff-${d.toLowerCase()}`}>{lang === 'tr' ? DIFF_TR[d] ?? d : d}</span>;
}
function StatusTag({ s }: { s?: QStatus }) {
  const t = useT();
  if (!s) return <span className="faint">–</span>;
  return <span className={`st st-${s}`}>{s === 'solved' ? t('Solved', 'Çözüldü') : s === 'review' ? t('Review', 'Tekrar') : t('Missed', 'Yapılamadı')}</span>;
}
function Prog({ done, total }: { done: number; total: number }) {
  return <span className="lib-prog"><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>;
}
const catName = (c: string, tr: boolean) => (tr ? CAT_TR[c] ?? c : c);

// ---------------------------------------------------------------- pages
export default function IQ({ view, nav }: { view: LibView; nav: LibNav }) {
  if (view.page === 'iq') return <QuestionsHome tab={view.tab} nav={nav} rule={view.rule} from={view.from} />;
  if (view.page === 'q') return <QuestionView key={view.id} id={view.id} list={view.list} session={view.session} nav={nav} />;
  if (view.page === 'plans') return <Plans nav={nav} />;
  if (view.page === 'plan') return <PlanView name={view.name} nav={nav} />;
  return null;
}

function QuestionsHome({ tab, nav, rule, from }: { tab: IqTab; nav: LibNav; rule?: string; from?: string }) {
  const t = useT(); const lang = useLang(); const tr = lang === 'tr';
  const N = (n: number) => n.toLocaleString(tr ? 'tr-TR' : 'en-US');
  const [both, setBoth] = useState<boolean>(() => loadPrefs('iq-bilingual', { on: false }).on);
  const m = useMarks();
  const [f, setF] = useFilter()
  const all = countBy(QS, m);
  const shown = useMemo(() => applyFilter(f, m), [f, m]);
  const setTab = (tb: IqTab) => (nav.tab ?? nav.replace)({ page: 'iq', tab: tb });
  const pick = (patch: Partial<IqFilter>) => { setF({ ...NO_FILTER, ...patch }); setTab('list'); };
  return (
    <div className="col" style={{ gap: 14 }}>
      <div>
        <h1>{t('Interview questions', 'Mülakat soruları')}</h1>
        <p className="muted" style={{ maxWidth: 760 }}>{t('All 1,071 questions of the site with hints, answers and full solutions, the firms that ask them, and your own progress.', 'Sitedeki 1.071 sorunun tamamı: ipuçları, cevaplar ve tam çözümler, hangi firmaların sorduğu ve kendi ilerlemeniz.')}</p>
      </div>
      <div className="strip lib-strip">
        <div><span className="k">{t('Questions', 'Soru')}</span><div className="v">{QS.length.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}</div></div>
        <div><span className="k">{t('Solved', 'Çözüldü')}</span><div className="v up">{all.solved}</div></div>
        <div><span className="k">{t('To review', 'Tekrar bakılacak')}</span><div className="v gold">{all.review}</div></div>
        <div><span className="k">{t('Missed', 'Yapılamadı')}</span><div className="v down">{all.missed}</div></div>
        <div><span className="k">{t('Not started', 'Başlanmadı')}</span><div className="v">{N(QS.length - all.solved - all.review - all.missed)}</div></div>
      </div>
      <div className="tabs" style={{ margin: '4px 0 0' }}>
        <button className={tab === 'cats' ? 'on' : ''} onClick={() => setTab('cats')}>{t('By category', 'Kategoriye göre')}</button>
        <button className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>{t('Questions', 'Sorular')} ({N(shown.length)})</button>
        <button className={tab === 'firms' ? 'on' : ''} onClick={() => setTab('firms')}>{t('By firm', 'Firmaya göre')}</button>
        <button className={tab === 'rules' ? 'on' : ''} onClick={() => setTab('rules')}>{t('Brain teaser rules', 'Brain teaser kuralları')} (47)</button>
      </div>

      {tab === 'cats' && tr && <label className="row faint" style={{ gap: 6, fontSize: 12.5 }}><input type="checkbox" checked={both} onChange={(e) => { setBoth(e.target.checked); savePrefs('iq-bilingual', { on: e.target.checked }); }} />Kategori adlarının İngilizcesini de göster</label>}
      {tab === 'cats' && (
        <section className="wl">
          <div className="lib-cols cat"><span>{t('Category', 'Kategori')}</span><span>{t('Subcategories', 'Alt kategoriler')}</span><span className="r">{t('Easy', 'Kolay')}</span><span className="r">{t('Medium', 'Orta')}</span><span className="r">{t('Hard', 'Zor')}</span><span>{t('Progress', 'İlerleme')}</span><span /></div>
          {CATS.map((c) => {
            const qs = QS.filter((q) => q.c === c); const k = countBy(qs, m); const subsN = new Set(qs.map((q) => q.u)).size;
            return (
              <button key={c} className="lib-row cat" onClick={() => pick({ cat: c })}>
                <span className="nm">{catName(c, tr)}{tr && both && <small className="faint"> {c}</small>}</span>
                <span className="ms">{subsN}</span>
                {(['Easy', 'Medium', 'Hard'] as const).map((d) => <span key={d} className="r mono">{qs.filter((q) => q.d === d).length}</span>)}
                <span className="pg"><Prog done={k.solved} total={qs.length} /><span className="mono faint">{N(k.solved)} / {N(qs.length)}</span></span>
                <span className="go">›</span>
              </button>
            );
          })}
          <div className="lib-row cat total"><span className="nm">{t('Total', 'Toplam')}</span><span className="ms">{new Set(QS.map((q) => q.c + q.u)).size}</span>
            {(['Easy', 'Medium', 'Hard'] as const).map((d) => <span key={d} className="r mono">{QS.filter((q) => q.d === d).length}</span>)}
            <span className="pg"><Prog done={all.solved} total={QS.length} /><span className="mono faint">{N(all.solved)} / {N(QS.length)}</span></span><span /></div>
        </section>
      )}

      {tab === 'list' && <QuestionList f={f} setF={setF} shown={shown} m={m} nav={nav} />}

      {tab === 'firms' && (
        <section className="wl">
          <div className="lib-cols firm"><span>{t('Firm', 'Firma')}</span><span className="r">{t('Questions', 'Soru')}</span><span>{t('Mostly asked', 'En çok sorulan')}</span><span>{t('Progress', 'İlerleme')}</span><span /></div>
          {COMPANIES.map((c, i) => {
            const qs = QS.filter((q) => q.co?.includes(i)); const k = countBy(qs, m);
            const top = Object.entries(qs.reduce<Record<string, number>>((a, q) => { a[q.c] = (a[q.c] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
            return (
              <button key={c} className="lib-row firm" onClick={() => pick({ firm: i })}>
                <span className="nm">{c}</span><span className="r mono">{qs.length}</span>
                <span className="ms">{top.map(([cc, n]) => `${catName(cc, tr)} ${n}`).join(' · ')}</span>
                <span className="pg"><Prog done={k.solved} total={qs.length} /><span className="mono faint">{k.solved} / {qs.length}</span></span><span className="go">›</span>
              </button>
            );
          })}
        </section>
      )}

      {tab === 'rules' && <RulesCatalogue open={rule} from={from} back={nav.back} />}
    </div>
  );
}

function QuestionList({ f, setF, shown, m, nav }: { f: IqFilter; setF: (f: IqFilter) => void; shown: Q[]; m: QMarks; nav: LibNav }) {
  const t = useT(); const lang = useLang(); const tr = lang === 'tr';
  const [limit, setLimit] = useState(100);
  const [size, setSize] = useState<number>(20);
  useEffect(() => setLimit(100), [f]);
  const subsOf = useMemo(() => [...new Set(QS.filter((q) => !f.cat || q.c === f.cat).map((q) => q.u))].sort(), [f.cat]);
  const ids = shown.map((q) => q.id);
  const startSession = () => { const pickIds = shuffle(ids).slice(0, size || ids.length); if (pickIds.length) nav.go({ page: 'q', id: pickIds[0], list: pickIds, session: true }); };
  const filtered = JSON.stringify(f) !== JSON.stringify(NO_FILTER);
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="panel tight lib-filters">
        <input className="field" placeholder={t('Search title or text…', 'Başlık veya metinde ara…')} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select className="field" value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value, sub: '' })}>
          <option value="">{t('All categories', 'Tüm kategoriler')}</option>{CATS.map((c) => <option key={c} value={c}>{catName(c, tr)}</option>)}
        </select>
        <select className="field" value={f.sub} onChange={(e) => setF({ ...f, sub: e.target.value })}>
          <option value="">{t('All subcategories', 'Tüm alt kategoriler')}</option>{subsOf.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="field" value={f.firm} onChange={(e) => setF({ ...f, firm: +e.target.value })}>
          <option value={-1}>{t('All firms', 'Tüm firmalar')}</option>{COMPANIES.map((c, i) => <option key={c} value={i}>{c}</option>)}
        </select>
        <select className="field" value={f.diff} onChange={(e) => setF({ ...f, diff: e.target.value })}>
          <option value="">{t('Any difficulty', 'Tüm zorluklar')}</option>{['Easy', 'Medium', 'Hard'].map((d) => <option key={d} value={d}>{tr ? DIFF_TR[d] : d}</option>)}
        </select>
        <select className="field" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="">{t('Any status', 'Tüm durumlar')}</option>
          <option value="new">{t('Not started', 'Başlanmadı')}</option><option value="solved">{t('Solved', 'Çözüldü')}</option>
          <option value="review">{t('To review', 'Tekrar bakılacak')}</option><option value="missed">{t('Missed', 'Yapılamadı')}</option>
        </select>
        {filtered && <button className="btn ghost sm" onClick={() => setF(NO_FILTER)}>{t('Reset', 'Sıfırla')}</button>}
      </div>
      <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <b>{shown.length}</b><span className="muted">{t('questions', 'soru')}</span>
        <span style={{ flex: 1 }} />
        <span className="muted" style={{ fontSize: 12.5 }}>{t('Practice session', 'Antrenman')}:</span>
        <Seg value={size} options={[{ v: 10, label: '10' }, { v: 20, label: '20' }, { v: 50, label: '50' }, { v: 0, label: t('All', 'Hepsi') }]} onChange={setSize} />
        <button className="btn primary" disabled={!shown.length} onClick={startSession}>{t('Start practice', 'Antrenmanı başlat')}</button>
        <button className="btn" disabled={!shown.length} onClick={() => { const r = shown[Math.floor(Math.random() * shown.length)]; nav.go({ page: 'q', id: r.id, list: ids }); }}>{t('Random question', 'Rastgele soru')}</button>
      </div>
      <section className="wl">
        <div className="lib-cols q"><span>{t('Question', 'Soru')}</span><span>{t('Category', 'Kategori')}</span><span>{t('Subcategory', 'Alt kategori')}</span><span>{t('Level', 'Zorluk')}</span><span className="r">{t('Firms', 'Firma')}</span><span>{t('Status', 'Durum')}</span><span /></div>
        {shown.slice(0, limit).map((q) => (
          <button key={q.id} className="lib-row q" onClick={() => nav.go({ page: 'q', id: q.id, list: ids })}>
            <span className="nm">{q.t}{q.bt && <small className="faint"> · BT #{q.bt.n}</small>}</span>
            <span className="ms">{catName(q.c, tr)}</span><span className="ms">{q.u}</span>
            <span><Diff d={q.d} /></span><span className="r mono">{q.co?.length || '–'}</span><span><StatusTag s={m[q.id]?.s} /></span><span className="go">›</span>
          </button>
        ))}
        {!shown.length && <div className="banner info" style={{ margin: 12 }}>{t('No question matches these filters.', 'Bu filtrelere uyan soru yok.')}</div>}
      </section>
      {shown.length > limit && <button className="btn" style={{ alignSelf: 'center' }} onClick={() => setLimit(limit + 200)}>{t('Show more', 'Daha fazla göster')} ({shown.length - limit})</button>}
    </div>
  );
}

function RulesCatalogue({ open, from, back }: { open?: string; from?: string; back?: () => void }) {
  const t = useT();
  const fams = [...new Set(DATA.rules.map((r) => r.fam))];
  // opened for one tool from a teaser: that tool is expanded, scrolled into view and marked
  useEffect(() => { if (!open) return; const el = document.querySelector(`[data-rule="${open}"]`); if (el) { el.scrollIntoView({ block: 'center' }); (el.querySelector('summary') as HTMLElement | null)?.focus(); } }, [open]);
  return (
    <div className="col" style={{ gap: 14 }}>
      {open && from && back && <div className="banner info row" style={{ justifyContent: 'space-between' }}><span>{t(`Opened from ${from}: “${RULES.get(open)?.name ?? open}”.`, `${from} üzerinden açıldı: “${RULES.get(open)?.name ?? open}”.`)}</span><button className="btn sm primary" onClick={back}>← {t('Back to the question', 'Soruya dön')}</button></div>}
      <p className="muted" style={{ margin: 0 }}>{t('The 47 tools used in the step-by-step brain teaser solutions, grouped by family. Each question names the ones it uses.', 'Brain teaser adım adım çözümlerinde kullanılan 47 araç, ailelerine göre. Her soru hangilerini kullandığını gösterir.')}</p>
      {fams.map((fam) => (
        <section key={fam} className="panel">
          <div className="panel-h">{fam}<span className="faint">{DATA.rules.filter((r) => r.fam === fam).length}</span></div>
          {DATA.rules.filter((r) => r.fam === fam).map((r) => (
            <details key={r.key} className={`rule ${open === r.key ? 'hl-para' : ''}`} data-rule={r.key} open={open === r.key ? true : undefined}>
              <summary><b>{r.name}</b> <span className="muted"><Md text={r.idea} className="inline" /></span></summary>
              {r.tex && <Tex src={r.tex} block />}
              {r.exp && <Md text={r.exp} />}
              {r.ex && <div className="ex"><b>{t('Example', 'Örnek')}:</b> <Md text={r.ex} className="inline" /></div>}
              <div className="faint" style={{ fontSize: 12 }}>{QS.filter((q) => q.bt?.r?.includes(r.key)).length} {t('brain teasers use this', 'brain teaser bunu kullanıyor')}</div>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}

function useStopwatch(key: number) {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [key]);
  const s = Math.floor((now - start) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Games that train the skill behind each question category (cross-links; Back returns to the question). */
const RELATED: Record<string, [string, string][]> = {
  'Probability and Statistics': [['co-citadel', 'Citadel OA'], ['probbet', 'Probability Betting'], ['nextcard', 'Next Card Betting']],
  'Math Questions': [['mm-full', 'Full Math Test'], ['co-sig', 'SIG assessment']],
  'Brain Teasers': [['co-drw', 'DRW OA'], ['co-fiverings', 'Five Rings OA']],
  'Derivatives Theory': [['dv-omm', 'Options MM exercises'], ['dv-be', 'Breakevens'], ['dv-fut', 'Futures & basis']],
  'Asset Pricing': [['dv-fut', 'Futures & basis'], ['dv-etf', 'ETF exercises']],
};

function QuestionView({ id, list, session, nav }: { id: number; list?: number[]; session?: boolean; nav: LibNav }) {
  const textRef = useRef<HTMLDivElement>(null);
  const t = useT(); const lang = useLang(); const tr = lang === 'tr';
  const m = useMarks();
  const bm = useBookmarks();
  const q = BY_ID.get(id)!;
  const order = list && list.includes(id) ? list : QS.filter((x) => x.c === q.c).sort(byTitle).map((x) => x.id);
  const pos = order.indexOf(id);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);
  const clock = useStopwatch(id);
  const go = (nid: number) => nav.replace({ page: 'q', id: nid, list: order, session });
  const mark = (s: QStatus | null) => {
    setMark(id, s);
    if (session && s) { if (pos < order.length - 1) setTimeout(() => go(order[pos + 1]), 250); else setDone(true); }
  };
  const reveal = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  if (!q) return null;
  if (done) {
    const k = countBy(order.map((x) => BY_ID.get(x)!), m);
    const missed = order.filter((x) => m[x]?.s !== 'solved');
    return (
      <div className="col" style={{ gap: 14, maxWidth: 720 }}>
        <h1>{t('Session finished', 'Antrenman bitti')}</h1>
        <div className="tiles"><div className="tile"><div className="k">{t('Questions', 'Soru')}</div><div className="v">{order.length}</div></div>
          <div className="tile"><div className="k">{t('Solved', 'Çözüldü')}</div><div className="v up">{k.solved}</div></div>
          <div className="tile"><div className="k">{t('To review', 'Tekrar')}</div><div className="v gold">{k.review}</div></div>
          <div className="tile"><div className="k">{t('Missed', 'Yapılamadı')}</div><div className="v down">{k.missed}</div></div></div>
        <div className="row" style={{ gap: 10 }}>
          {missed.length > 0 && <button className="btn primary" onClick={() => nav.replace({ page: 'q', id: missed[0], list: missed, session: true })}>{t('Redo the ones not solved', 'Çözülmeyenleri tekrar et')} ({missed.length})</button>}
          <button className="btn" onClick={() => nav.replace({ page: 'iq', tab: 'list' })}>{t('Back to the list', 'Listeye dön')}</button>
        </div>
      </div>
    );
  }
  const answer = q.a || q.bt?.a;
  const rules = (q.bt?.r || []).map((k) => RULES.get(k)).filter(Boolean) as Rule[];
  return (
    <div className="col q-view" style={{ gap: 14 }}>
      <div className="ghead">
        <div>
          <div className="crumb"><button onClick={() => { filter = { ...NO_FILTER, cat: q.c }; savePrefs('iq-filter', filter); nav.go({ page: 'iq', tab: 'list' }); }}>{catName(q.c, tr)}</button><span className="faint">›</span><span>{q.u}</span></div>
          <h1>{q.t} <button className={`star ${bm[`q:${id}`] ? 'on' : ''}`} onClick={() => toggleBookmark(`q:${id}`, q.t)} title={t('Bookmark', 'Yer imi')} aria-label={t('Bookmark', 'Yer imi')}>{bm[`q:${id}`] ? '★' : '☆'}</button></h1>
          <div className="chips"><Diff d={q.d} />{q.bt && <span className="pill">Brain teaser #{q.bt.n}</span>}{(q.co || []).map((i) => <span key={i} className="pill acc">{COMPANIES[i]}</span>)}</div>
        </div>
        <div className="gstats">
          <div><div className="k">{session ? t('Practice', 'Antrenman') : t('Question', 'Soru')}</div><div className="v">{pos + 1}<span className="faint" style={{ fontSize: 13 }}> / {order.length}</span></div></div>
          <div><div className="k">{t('Time', 'Süre')}</div><div className="v mono">{clock}</div></div>
          <div><div className="k">{t('Status', 'Durum')}</div><div className="v" style={{ fontSize: 14 }}><StatusTag s={m[id]?.s} /></div></div>
        </div>
      </div>

      <div ref={textRef} className="col" style={{ gap: 14 }}>
      <section className="panel"><div className="panel-h">{t('Question', 'Soru')}</div><Md text={q.q || ''} /></section>
      {RELATED[q.c] && <div className="related"><span className="muted">{t('Practise the skill', 'Beceriyi çalış')}:</span>{RELATED[q.c].map(([gid, name]) => <button key={gid} className="btn sm" onClick={() => nav.openGame(gid)} title={t('Opens the game; Back returns to this question', 'Oyunu açar; Geri bu soruya döner')}>{name}</button>)}</div>}

      <div className="row reveal-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {q.h && <button className={`btn ${open.h ? 'sel' : ''}`} onClick={() => reveal('h')}>{t('Hint', 'İpucu')}</button>}
        {answer && <button className={`btn ${open.a ? 'sel' : ''}`} onClick={() => reveal('a')}>{t('Answer', 'Cevap')}</button>}
        {q.sol && <button className={`btn ${open.s ? 'sel' : ''}`} onClick={() => reveal('s')}>{t('Solution', 'Çözüm')}</button>}
        {q.bt?.x && <button className={`btn ${open.x ? 'sel' : ''}`} onClick={() => reveal('x')}>{t('Step-by-step solution', 'Adım adım çözüm')}</button>}
        {(open.h || open.a || open.s || open.x) && <button className="btn ghost" onClick={() => setOpen({})}>{t('Hide all', 'Hepsini gizle')}</button>}
      </div>
      {open.h && q.h && <section className="panel"><div className="panel-h">{t('Hint', 'İpucu')}</div><Md text={q.h} /></section>}
      {open.a && answer && <section className="panel ans"><div className="panel-h">{t('Answer', 'Cevap')}</div><Md text={answer} /></section>}
      {open.s && q.sol && <section className="panel"><div className="panel-h">{t('Solution', 'Çözüm')}<span className="faint">tradinginterview.com</span></div><Md text={q.sol} /></section>}
      {open.x && q.bt?.x && (
        <section className="panel"><div className="panel-h">{t('Step-by-step solution', 'Adım adım çözüm')}<span className="faint">Brain Teasers {t('book', 'kitabı')}</span></div>
          <Md text={q.bt.x} />
          {rules.length > 0 && <><h3>{t('Rules used', 'Kullanılan kurallar')}</h3><ul>{rules.map((r) => <li key={r.key}><b>{r.name}</b> <span className="faint">({r.fam})</span>: <Md text={r.idea} className="inline" /></li>)}</ul></>}
          {q.bt.k && <><h3>{t('Takeaway', 'Akılda kalsın')}</h3><Md text={q.bt.k} /></>}
        </section>
      )}

      </div>
      <NotesBox id={`q:${id}`} title={q.t} target={textRef} />
      <div className="panel tight mark-bar">
        <span className="muted">{t('How did it go?', 'Nasıl geçti?')}</span>
        <button className={`btn ${m[id]?.s === 'solved' ? 'buy' : ''}`} onClick={() => mark('solved')}>{t('Solved', 'Çözdüm')}</button>
        <button className={`btn ${m[id]?.s === 'review' ? 'sel' : ''}`} onClick={() => mark('review')}>{t('Review later', 'Tekrar bakacağım')}</button>
        <button className={`btn ${m[id]?.s === 'missed' ? 'sell' : ''}`} onClick={() => mark('missed')}>{t('Missed', 'Yapamadım')}</button>
        {m[id] && !session && <button className="btn ghost sm" onClick={() => mark(null)}>{t('Clear', 'Temizle')}</button>}
        <span style={{ flex: 1 }} />
        <button className="btn" disabled={pos <= 0} onClick={() => go(order[pos - 1])}>‹ {t('Previous', 'Önceki')}</button>
        <button className="btn" disabled={pos >= order.length - 1} onClick={() => go(order[pos + 1])}>{t('Next', 'Sonraki')} ›</button>
        {session && pos === order.length - 1 && <button className="btn primary" onClick={() => setDone(true)}>{t('Finish', 'Bitir')}</button>}
      </div>
    </div>
  );
}

function Plans({ nav }: { nav: LibNav }) {
  const t = useT(); const lang = useLang();
  const m = useMarks();
  return (
    <div className="col" style={{ gap: 14 }}>
      <div><h1>{t('Study plans', 'Çalışma planları')}</h1>
        <p className="muted" style={{ maxWidth: 760 }}>{t('The site\'s four guided question sets: card, coin and dice probability, and the Quant Guide for quant traders and researchers.', 'Sitenin dört rehberli soru seti: kart, yazı-tura ve zar olasılıkları, ve quant trader ile araştırmacılar için Quant Guide.')}</p></div>
      <div className="grid2">
        {PLANS.map((p) => {
          const solved = p.items.filter((i) => m[i]?.s === 'solved').length;
          return (
            <button key={p.name} className="panel plan-card" onClick={() => nav.go({ page: 'plan', name: p.name })}>
              <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ margin: 0 }}>{lang === 'tr' ? PLAN_TR[p.name] ?? p.name : p.name}</h2><span className="pill">{p.items.length} {t('questions', 'soru')}</span></div>
              <p className="muted" style={{ fontSize: 13 }}>{p.intro.slice(0, 190)}{p.intro.length > 190 ? '…' : ''}</p>
              <div className="pg"><Prog done={solved} total={p.items.length} /><span className="mono faint">{solved} / {p.items.length}</span></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PlanView({ name, nav }: { name: string; nav: LibNav }) {
  const t = useT(); const lang = useLang(); const tr = lang === 'tr';
  const m = useMarks();
  const p = PLANS.find((x) => x.name === name)!;
  const qs = p.items.map((i) => BY_ID.get(i)!);
  const solved = qs.filter((q) => m[q.id]?.s === 'solved').length;
  const groups = [...new Set(qs.map((q) => q.c))];
  const next = qs.find((q) => !m[q.id]);
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="ghead">
        <div><div className="crumb"><button onClick={() => nav.go({ page: 'plans' })}>{t('Study plans', 'Çalışma planları')}</button></div><h1>{tr ? PLAN_TR[p.name] ?? p.name : p.name}</h1></div>
        <div className="gstats"><div><div className="k">{t('Questions', 'Soru')}</div><div className="v">{qs.length}</div></div><div><div className="k">{t('Solved', 'Çözüldü')}</div><div className="v up">{solved}</div></div></div>
      </div>
      <section className="panel"><Md text={p.intro} /></section>
      <div className="row" style={{ gap: 10 }}>
        {next && <button className="btn primary" onClick={() => nav.go({ page: 'q', id: next.id, list: p.items })}>{solved ? t('Continue the plan', 'Plana devam et') : t('Start the plan', 'Plana başla')}</button>}
        <button className="btn" onClick={() => { const ids = shuffle(p.items.filter((i) => m[i]?.s !== 'solved')).slice(0, 20); if (ids.length) nav.go({ page: 'q', id: ids[0], list: ids, session: true }); }}>{t('20 random, unsolved', 'Çözülmemişlerden rastgele 20')}</button>
      </div>
      {groups.map((g) => (
        <section key={g} className="wl">
          <div className="wl-head"><div><h2>{catName(g, tr)}</h2></div><span className="meta">{qs.filter((q) => q.c === g).length}</span></div>
          {qs.filter((q) => q.c === g).map((q) => (
            <button key={q.id} className="lib-row q" onClick={() => nav.go({ page: 'q', id: q.id, list: p.items })}>
              <span className="nm">{q.t}</span><span className="ms">{catName(q.c, tr)}</span><span className="ms">{q.u}</span><span><Diff d={q.d} /></span><span className="r mono">{q.co?.length || '–'}</span><span><StatusTag s={m[q.id]?.s} /></span><span className="go">›</span>
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}

// =====================================================================================================
// Brainteaser lab (3.0): the 110 brain teasers with a hypothesis box and a progressive hint ladder —
// hint → which tools apply → first step → full step-by-step solution. The levels used are recorded locally.
// =====================================================================================================
const BTS = QS.filter((q) => q.bt).sort((a, b) => (a.bt!.n - b.bt!.n));
const firstStep = (x: string) => { const parts = x.split(/\n(?=\* \*\*)/); return parts.length > 2 ? parts.slice(0, 2).join('\n') : parts[0]; };
const numAnswer = (s?: string) => { if (!s) return null; const m = s.replace(/^Correct Answer:\s*/i, '').trim().match(/^[-−]?\d[\d.,]*(?:\s*\/\s*\d+)?%?$/); if (!m) return null; const t = m[0].replace('−', '-').replace(/,/g, ''); if (t.includes('/')) { const [a, b] = t.split('/').map(Number); return a / b; } return t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t); };
export function BrainteaserLab({ askAi, openQuestion, openLesson, openFlash }: { askAi?: (prompt: string) => void; openQuestion: (id: number) => void; openLesson?: (v: LibView) => void; openFlash?: () => void }) {
  const t = useT(); const m = useMarks();
  // the screen comes back exactly as it was left: teaser, filter, search, list scroll (and hypothesis / hints below)
  const saved = useMemo(() => loadPrefs('bt-lab', { id: BTS[0]?.id ?? 0, filter: 'all' as 'all' | 'open' | 'review', q: '', scroll: 0 }), []);
  const [sel, setSel] = useState<number>(saved.id);
  const [filterS, setFilterS] = useState<'all' | 'open' | 'review'>(saved.filter ?? 'all'); const [qtext, setQtext] = useState(saved.q ?? '');
  const listRef = useRef<HTMLDivElement>(null);
  const [cardMsg, setCardMsg] = useState(''); const [draftMsg, setDraftMsg] = useState(''); const lang = useLang();
  const [assisted, setAssisted] = useState<Record<number, 1>>(() => loadPrefs('bt-assisted', {} as Record<number, 1>));
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = saved.scroll ?? 0; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { savePrefs('bt-lab', { id: sel, filter: filterS, q: qtext, scroll: listRef.current?.scrollTop ?? 0 }); }, [sel, filterS, qtext]);
  const [levels, setLevels] = useState<Record<number, number>>(() => loadPrefs('bt-hints', {} as Record<number, number>));
  const [hyp, setHyp] = useState<Record<number, string>>(() => loadPrefs('bt-hyp', {} as Record<number, string>));
  const [ans, setAns] = useState(''); const [verdict, setVerdict] = useState<null | boolean>(null);
  const q = BTS.find((x) => x.id === sel) ?? BTS[0];
  useEffect(() => { setAns(''); setVerdict(null); setCardMsg(''); }, [sel]);
  if (!q) return null;
  const lvl = levels[q.id] ?? 0;
  const up = (n: number) => { const l = { ...levels, [q.id]: Math.max(lvl, n) }; setLevels(l); savePrefs('bt-hints', l); };
  const rules = (q.bt?.r || []).map((k) => RULES.get(k)).filter(Boolean) as Rule[];
  const answer = q.a || q.bt?.a; const target = numAnswer(answer);
  const list = BTS.filter((x) => (filterS === 'all' || (filterS === 'open' ? m[x.id]?.s !== 'solved' : m[x.id]?.s === 'review')) && (!qtext || `${x.t} ${x.q}`.toLowerCase().includes(qtext.toLowerCase())));
  const idx = list.findIndex((x) => x.id === q.id);
  const check = () => {
    if (target === null) return;
    // exact for fractions / mixed numbers / decimals (same parser as the maths games); % and irrational answers keep the tolerance check
    const raw0 = ans.trim(); const px = parseExact(raw0);
    if (!/%$/.test(raw0) && (px.kind === 'incomplete' || px.kind === 'ambiguous')) { setVerdict(null); setDraftMsg(draftNote(px, lang)); return; }
    setDraftMsg('');
    let v = NaN;
    if (px.kind === 'ok') v = Number(px.value.n) / Number(px.value.d); else if (/%$/.test(raw0)) v = parseFloat(raw0.replace(',', '.')) / 100;
    const ok = Number.isFinite(v) && Math.abs(v - target) <= Math.max(1e-9, Math.abs(target) * 1e-4); setVerdict(ok);
    // a teaser solved with any help is "assisted": it stays on the review list and never counts as an independent solve
    if (ok) { if (lvl >= 1) { const a = { ...assisted, [q.id]: 1 as const }; setAssisted(a); savePrefs('bt-assisted', a); } setMark(q.id, lvl >= 1 ? 'review' : 'solved'); }
  };
  const ruleKeys = q.bt?.r || [];
  /** an unsolved teaser that uses the same tool, opened with no help: a new example to measure independently */
  const fresh = BTS.find((x) => x.id !== q.id && (x.bt?.r || []).some((k) => ruleKeys.includes(k)) && m[x.id]?.s !== 'solved' && !(levels[x.id] ?? 0));
  const lessonFor = (r: Rule) => findLessonFor(r);
  return (
    <div className="col">
      <h1>{t('Brainteaser lab', 'Bulmaca laboratuvarı')}</h1>
      <p className="muted" style={{ margin: 0 }}>{t('Write your hypothesis first, then open help one level at a time: hint, the tools that apply, the first step, the full solution. A teaser solved after opening the full solution is marked “review later”.', 'Önce hipotezinizi yazın, sonra yardımı birer seviye açın: ipucu, uygulanacak araçlar, ilk adım, tam çözüm. Tam çözüm açıldıktan sonra çözülen bulmaca “tekrar bakacağım” olarak işaretlenir.')}</p>
      <div className="lab-grid">
        <div ref={listRef} className="col panel bt-list" style={{ maxHeight: '75vh', overflow: 'auto', padding: 8 }} onScroll={(e) => savePrefs('bt-lab', { id: sel, filter: filterS, q: qtext, scroll: (e.target as HTMLDivElement).scrollTop })}>
          <input className="field" placeholder={t('Search teasers', 'Bulmacalarda ara')} value={qtext} onChange={(e) => setQtext(e.target.value)} />
          <div className="seg sm">{([['all', t('All', 'Tümü')], ['open', t('Not solved', 'Çözülmemiş')], ['review', t('Review', 'Tekrar')]] as const).map(([v, l]) => <button key={v} className={filterS === v ? 'on' : ''} onClick={() => setFilterS(v)}>{l}</button>)}</div>
          <span className="faint">{list.length} / {BTS.length} · {t('solved', 'çözülen')} {BTS.filter((x) => m[x.id]?.s === 'solved').length}</span>
          {list.map((x) => <button key={x.id} className={`lib-row ${x.id === q.id ? 'on' : ''}`} onClick={() => setSel(x.id)}><span className="nm">#{x.bt!.n} {x.t}</span><StatusTag s={m[x.id]?.s} /></button>)}
        </div>
        <div className="col">
          <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ margin: 0 }}>#{q.bt!.n} {q.t}</h2><span className="row"><Diff d={q.d} /><button className="btn sm ghost" disabled={idx <= 0} onClick={() => setSel(list[idx - 1].id)}>‹</button><button className="btn sm ghost" disabled={idx < 0 || idx >= list.length - 1} onClick={() => setSel(list[idx + 1].id)}>›</button></span></div>
          <section className="panel"><Md text={q.q || ''} /></section>
          <label className="col" style={{ gap: 4 }}><b>{t('Your hypothesis and reasoning', 'Hipoteziniz ve akıl yürütmeniz')}</b>
            <textarea className="field" rows={3} value={hyp[q.id] ?? ''} placeholder={t('What is going on? What would you try first?', 'Burada ne oluyor? İlk neyi denerdiniz?')} onChange={(e) => { const h = { ...hyp, [q.id]: e.target.value }; setHyp(h); savePrefs('bt-hyp', h); }} /></label>
          {(hyp[q.id] ?? '').trim() && <div className="row"><button className="btn sm" onClick={() => { const n = addCards([{ front: `${q.t}: ${t('my approach', 'yaklaşımım')}`, back: hyp[q.id], kind: 'principle', deck: t('Teaser notes', 'Bulmaca notları') }]); setCardMsg(n ? t('Card added to “Teaser notes”.', 'Kart “Bulmaca notları” destesine eklendi.') : t('This card already exists.', 'Bu kart zaten var.')); }}>{t('Turn my note into a card', 'Notumu karta dönüştür')}</button>{cardMsg && <span className="faint" role="status">{cardMsg} {openFlash && <button className="btn ghost sm" onClick={openFlash}>{t('Open cards', 'Kartları aç')}</button>}</span>}</div>}
          {assisted[q.id] && <div className="banner info row" style={{ justifyContent: 'space-between' }}><span>{t('Solved with help: kept for review, not counted as an independent solve.', 'Yardımla çözüldü: tekrar listesinde kalır, bağımsız çözüm sayılmaz.')}</span>{fresh && <button className="btn sm primary" onClick={() => setSel(fresh.id)}>{t(`Measure again on a new teaser (${fresh.t})`, `Yeni bulmacayla yeniden ölç (${fresh.t})`)}</button>}</div>}
          {target !== null && <div className="row"><input className="field" inputMode="decimal" style={{ width: 160 }} value={ans} placeholder={t('Your answer', 'Cevabınız')} aria-label={t('Your answer', 'Cevabınız')} onChange={(e) => { setAns(e.target.value); setVerdict(null); setDraftMsg(''); }} onKeyDown={(e) => { if (e.key === 'Enter') check(); }} /><button className="btn primary" onClick={check} disabled={!ans.trim()}>{t('Check', 'Kontrol et')}</button>{verdict !== null && <span className={verdict ? 'up' : 'down'}>{verdict ? (lvl >= 1 ? t('Correct — with help (counts as review, not independent)', 'Doğru — yardımla (tekrar sayılır, bağımsız değil)') : t('Correct — independent', 'Doğru — bağımsız')) : t('Not yet — try again or take the next hint', 'Henüz değil — tekrar deneyin veya sonraki ipucunu alın')}</span>}{draftMsg && <span className="draft-note" role="status">{draftMsg}</span>}</div>}
          <div className="bt-hints">
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {[[1, t('1 · Hint', '1 · İpucu')], [2, t('2 · Tools that apply', '2 · Uygulanacak araçlar')], [3, t('3 · First step', '3 · İlk adım')], [4, t('4 · Full solution', '4 · Tam çözüm')]].map(([n, l]) => <button key={n} className={`btn sm ${lvl >= (n as number) ? 'sel' : ''}`} disabled={(n as number) > lvl + 1} onClick={() => up(n as number)}>{l}</button>)}
              {askAi && <button className="btn sm" onClick={() => askAi(`Socratic help on this brain teaser. Do not give the answer; ask me one guiding question based on my hypothesis.\nTeaser: ${q.q}\nMy hypothesis: ${hyp[q.id] || '(none yet)'}`)}>{t('Ask the AI tutor (no answer)', 'AI öğretmene sor (cevapsız)')}</button>}
              <button className="btn sm ghost" onClick={() => openQuestion(q.id)}>{t('Open in question bank', 'Soru bankasında aç')}</button>
            </div>
            {lvl >= 1 && q.h && <section className="panel"><div className="panel-h">{t('Hint', 'İpucu')}</div><Md text={q.h} /></section>}
            {lvl >= 2 && <section className="panel"><div className="panel-h">{t('Tools that apply', 'Uygulanacak araçlar')}</div>{rules.length ? <ul>{rules.map((r) => { const les = lessonFor(r); return <li key={r.key}><b>{r.name}</b> <span className="faint">({r.fam})</span>: <Md text={r.idea} className="inline" />
                <div className="row" style={{ gap: 6, margin: '4px 0 8px' }}>
                  {openLesson && <button className="btn sm" onClick={() => openLesson({ page: 'iq', tab: 'rules', rule: r.key, from: t('the brainteaser lab', 'Bulmaca laboratuvarı') })}>{t('Open the tool lesson', 'Aracın dersini aç')}</button>}
                  {les && openLesson && <button className="btn sm" onClick={() => openLesson({ page: 'lesson', c: les.c, i: les.i, find: les.find, from: t('the brainteaser lab', 'Bulmaca laboratuvarı') })}>{t(`Course paragraph: ${les.title}`, `Kurs paragrafı: ${les.title}`)}</button>}
                  {r.tex && <details><summary className="btn sm ghost">{t('Short exercise with the formula', 'Formülle kısa alıştırma')}</summary><div className="col" style={{ gap: 4, padding: '6px 0' }}><Tex src={r.tex} block /><div className="muted">{t('Try it on this example before reading the answer:', 'Cevabı okumadan önce bu örnekte deneyin:')}</div><details><summary className="btn sm ghost">{t('Example and answer', 'Örnek ve cevap')}</summary><Md text={r.ex} /></details></div></details>}
                </div></li>; })}</ul> : <span className="faint">—</span>}</section>}
            {lvl >= 3 && lvl < 4 && q.bt?.x && <section className="panel"><div className="panel-h">{t('First step', 'İlk adım')}</div><Md text={firstStep(q.bt.x)} /></section>}
            {lvl >= 4 && <section className="panel ans"><div className="panel-h">{t('Answer and step-by-step solution', 'Cevap ve adım adım çözüm')}</div>{answer && <Md text={answer} />}{q.bt?.x && <Md text={q.bt.x} />}{q.bt?.k && <><h3>{t('Takeaway', 'Akılda kalsın')}</h3><Md text={q.bt.k} /></>}</section>}
          </div>
          <div className="row"><span className="muted">{t('Mark', 'İşaretle')}:</span><button className={`btn sm ${m[q.id]?.s === 'solved' ? 'buy' : ''}`} onClick={() => setMark(q.id, 'solved')}>{t('Solved', 'Çözdüm')}</button><button className={`btn sm ${m[q.id]?.s === 'review' ? 'sel' : ''}`} onClick={() => setMark(q.id, 'review')}>{t('Review later', 'Tekrar bakacağım')}</button></div>
        </div>
      </div>
    </div>
  );
}
