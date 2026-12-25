// The site's 13 courses as an offline reader: outline, lessons, topics, and the course games linked to Trading Interview's own versions.
import raw from '../content/library/courses.json';
import { toggleBookmark, useBookmarks } from '../lib/ui';
import { useRef, useState , useEffect} from 'react';
import { NotesBox } from './Notes';
import { loadRead, saveRead, useLang, useT, type ReadMarks } from '../lib/store';
import { Md, registerImages } from '../ui/Md';
import type { LibNav, LibView } from './nav';
import { FIRM_CLASS, Ico } from '../ui/siteIcons';

interface Item { k: 'L' | 'T' | 'Q'; t: string; dp: number; b: string; g?: string; x?: number }
interface Course { name: string; intro: string; items: Item[] }
const CDATA = raw as unknown as { courses: Course[]; imgs: Record<string, string> };
registerImages(CDATA.imgs);
export const COURSES = CDATA.courses;
const NAME_TR: Record<string, string> = {
  'Company Preparation Courses': 'Firma hazırlık kursları', 'Market Making': 'Piyasa yapıcılık', 'Mental Arithmetic': 'Zihinden aritmetik', Sequences: 'Diziler', 'Brain Teasers': 'Akıl soruları',
  'Probability and Statistics Theory': 'Olasılık ve istatistik teorisi', 'Linear Algebra': 'Lineer cebir', 'Machine Learning': 'Makine öğrenmesi', Programming: 'Programlama',
  'Derivatives Theory': 'Türev teorisi', 'Asset Pricing': 'Varlık fiyatlama', 'Energy Trading': 'Enerji ticareti', 'Digital Assets - Crypto': 'Dijital varlıklar - Kripto',
};
export const courseName = (c: string, tr: boolean) => (tr ? NAME_TR[c] ?? c : c);
const key = (c: number, i: number) => `c${c}:${COURSES[c].items[i].t}`;
const readable = (it: Item) => it.k !== 'Q';

function useReadMarks(): [ReadMarks, (k: string, on: boolean) => void] {
  const [m, setM] = useState(loadRead);
  return [m, (k, on) => { const n = { ...loadRead() }; if (on) n[k] = Date.now(); else delete n[k]; saveRead(n); setM(n); }];
}
const kindLabel = (k: Item['k'], t: (a: string, b: string) => string) => (k === 'L' ? t('Lesson', 'Ders') : k === 'T' ? t('Topic', 'Konu') : t('Game', 'Oyun'));

export default function Courses({ view, nav }: { view: LibView; nav: LibNav }) {
  if (view.page === 'course') return <CourseView c={view.c} nav={nav} />;
  if (view.page === 'lesson') return <LessonView key={`${view.c}-${view.i}`} c={view.c} i={view.i} nav={nav} find={view.find} from={view.from} />;
  return <CourseList nav={nav} />;
}

/** Course cards in the site's order, with its one-line description and a tinted icon. */
const COURSE_CARD: [string, string, string, string, string][] = [
  // name in courses.json, line icon, tile colour (as on the site), EN description, TR description
  ['Mental Arithmetic', 'mm-int', 'indigo', 'Practice rapid mental math calculations', 'Hızlı zihinden işlem pratiği'],
  ['Sequences', 'seq-med', 'green', 'Learn pattern recognition and sequence analysis', 'Örüntü tanıma ve dizi analizi'],
  ['Market Making', 'mmm', 'blue', 'The most complete preparation course to prepare for market making games', 'Piyasa yapıcılık oyunlarına en kapsamlı hazırlık kursu'],
  ['Probability and Statistics Theory', 'dicecards', 'teal', 'Recap the probability and statistics theory and practice with interview questions', 'Olasılık ve istatistik teorisini tekrar et, mülakat sorularıyla çalış'],
  ['Brain Teasers', 'puzzle', 'amber', 'Practice problem-solving and logical thinking', 'Problem çözme ve mantıksal düşünme pratiği'],
  ['Derivatives Theory', 'dv-omm', 'green', 'Learn about options, futures, ETFs and fixed-income concepts', 'Opsiyon, vadeli, ETF ve sabit getiri kavramları'],
  ['Digital Assets - Crypto', 'coin', 'orange', 'Understand the digital asset markets and the technologies involved', 'Dijital varlık piyasaları ve arkasındaki teknolojiler'],
  ['Energy Trading', 'zap', 'red', 'Learn about the techniques and trading dynamics in energy markets', 'Enerji piyasalarında teknikler ve trading dinamikleri'],
  ['Linear Algebra', 'grid', 'purple', 'Recap the theory and prepare for quant role interviews', 'Teoriyi tekrar et, quant rol mülakatlarına hazırlan'],
  ['Asset Pricing', 'etf', 'teal', 'Recap the asset pricing topics and practice with interview questions', 'Varlık fiyatlama konularını tekrar et, mülakat sorularıyla çalış'],
  ['Programming', 'code', 'slate', 'Practice coding problems for trading roles and read about the dos and don\'ts', 'Trading rolleri için kodlama soruları ve yapılması/yapılmaması gerekenler'],
  ['Machine Learning', 'cpu', 'cyan', 'Learn the key concepts, algorithms, and applications relevant to trading', 'Trading için temel kavramlar, algoritmalar ve uygulamalar'],
];
const FIRM_CODE: Record<string, string> = { 'Jane Street': 'JS', SIG: 'SIG', 'Citadel Securities': 'CS', DRW: 'DRW', 'Five Rings': 'FR', 'Jump Trading': 'JT', IMC: 'IMC', 'Flow Traders': 'FT', 'Maven Securities': 'MS', 'All Options': 'AO', Mako: 'MT', 'Akuna Capital': 'AC', 'Da Vinci': 'DV', 'Virtu Financial': 'VF', 'Mako Trading': 'MT', 'IMC Trading': 'IMC' };

function CourseList({ nav }: { nav: LibNav }) {
  const t = useT(); const tr = useLang() === 'tr';
  const [m] = useReadMarks();
  const prog = (ci: number) => { const c = COURSES[ci]; const rd = c.items.filter(readable); const done = rd.filter((x) => m[key(ci, c.items.indexOf(x))]).length; return [done, rd.length] as const; };
  const company = COURSES.findIndex((c) => c.name === 'Company Preparation Courses');
  const firms = company < 0 ? [] : COURSES[company].items.map((it, i) => [it, i] as const).filter(([it]) => it.k === 'L');
  const firmIntro = (name: string) => { const lines = COURSES[company].items.find((x) => x.t === name)?.b.split('\n').map((l) => l.replace(/[*_#>]/g, '').trim()).filter((l) => l.length > 40 && !l.startsWith('!') && !l.startsWith('[')) ?? []; const l = lines[0] ?? ''; return l.length > 110 ? `${l.slice(0, 107).replace(/\s+\S*$/, '')}…` : l; };
  return (
    <div className="hub ti-site">
      <header className="hub-head"><h1 className="hub-title">{t('The Trading Interview Platform', 'Trading Interview Platformu')}</h1><p className="hub-lead">{t('Everything you need to land your dream trading role. Every lesson and topic of the 13 courses, readable offline.', 'Hayalindeki trading rolü için gereken her şey. 13 kursun bütün ders ve konuları, çevrimdışı.')}</p></header>
      <div className="ti-platform-container">
        <div className="ti-platform-section">
          <span className="ti-sechead-kicker">{t('Learn', 'Öğren')}</span>
          <h2 className="ti-sechead-title">{t('Courses', 'Kurslar')}</h2>
          <p className="ti-sechead-sub">{t('Structured courses covering every topic trading firms test, from mental math to derivatives.', 'Zihinden matematikten türevlere, trading firmalarının test ettiği her konuyu kapsayan kurslar.')}</p>
          <div className="ti-platform-cards-grid">
            {COURSE_CARD.map(([name, ico, gc, en, trd]) => {
              const ci = COURSES.findIndex((c) => c.name === name); if (ci < 0) return null;
              const [done, all] = prog(ci);
              return (
                <button key={name} className="ti-platform-card" onClick={() => nav.go({ page: 'course', c: ci })}>
                  <span className="ti-platform-card-content">
                    <span className={`ti-platform-card-icon ti-gc ti-gc-${gc}`}><Ico k={ico} /></span>
                    <span className="ti-platform-card-text"><span className="ti-h3">{courseName(name, tr)}</span><span className="ti-p">{t(en, trd)}</span>
                      {done > 0 && <span className="ti-platform-prog"><span className="lib-prog"><i style={{ width: `${all ? (done / all) * 100 : 0}%` }} /></span><span data-plain="1">{done} / {all}</span></span>}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        {company >= 0 && <div className="ti-platform-section">
          <span className="ti-sechead-kicker">{t('Firm-specific prep', 'Firmaya özel hazırlık')}</span>
          <h2 className="ti-sechead-title"><button className="linkish ti-platform-section-link" onClick={() => nav.go({ page: 'course', c: company })}>{t('Company Preparation Courses', 'Firma hazırlık kursları')}</button></h2>
          <p className="ti-sechead-sub">{t('Every round of each firm\'s interview process, with the practice tests that match it.', 'Her firmanın mülakat sürecinin her turu, ona uyan pratik testlerle.')}</p>
          <div className="ti-platform-cards-grid">
            {firms.map(([it, i]) => { const code = FIRM_CODE[it.t] ?? 'OC'; return (
              <button key={it.t} className="ti-platform-card" onClick={() => nav.go({ page: 'lesson', c: company, i })}>
                <span className="ti-platform-card-content">
                  <span className={`ti-platform-card-icon ti-gc ti-company-${FIRM_CLASS[code] ?? 'other'}`}><span className="ti-platform-initials" data-plain="1">{code}</span></span>
                  <span className="ti-platform-card-text"><span className="ti-h3">{it.t}</span><span className="ti-p">{firmIntro(it.t)}</span></span>
                </span>
              </button>); })}
          </div>
        </div>}
      </div>
    </div>
  );
}

function CourseView({ c, nav }: { c: number; nav: LibNav }) {
  const t = useT(); const tr = useLang() === 'tr';
  const [m] = useReadMarks();
  const course = COURSES[c];
  const rd = course.items.map((it, i) => [it, i] as const).filter(([it]) => readable(it));
  const done = rd.filter(([, i]) => m[key(c, i)]).length;
  const next = rd.find(([, i]) => !m[key(c, i)]);
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="ghead">
        <div><div className="crumb"><button onClick={() => nav.go({ page: 'courses' })}>{t('Courses', 'Kurslar')}</button></div><h1>{courseName(course.name, tr)}</h1></div>
        <div className="gstats"><div><div className="k">{t('Pages', 'Sayfa')}</div><div className="v">{rd.length}</div></div><div><div className="k">{t('Read', 'Okunan')}</div><div className="v up">{done}</div></div></div>
      </div>
      {course.intro && <section className="panel"><Md text={course.intro} /></section>}
      {next && <div><button className="btn primary" onClick={() => nav.go({ page: 'lesson', c, i: next[1] })}>{done ? t('Continue reading', 'Okumaya devam et') : t('Start the course', 'Kursa başla')}: {next[0].t}</button></div>}
      <section className="wl outline">
        {course.items.map((it, i) => (
          <button key={i} className={`ol-row k-${it.k}`} style={{ paddingLeft: 12 + (it.dp - 1) * 22 }} onClick={() => (it.k === 'Q' && it.g && !it.b ? nav.openGame(it.g) : nav.go({ page: 'lesson', c, i }))}>
            <span className="kd">{kindLabel(it.k, t)}</span>
            <span className="nm">{it.t}</span>
            {it.k === 'Q' && it.g && <span className="pill acc">{t('Play in Trading Interview', 'Trading Interview\'te oyna')}</span>}
            <span className="ck">{readable(it) && m[key(c, i)] ? '✓' : ''}</span>
          </button>
        ))}
      </section>
    </div>
  );
}

/** Course paragraph for a brain-teaser tool: searched only in the course of that tool's family, so a tool never links to an unrelated course. */
const FAMILY_COURSES: Record<string, string[]> = { Probability: ['Probability and Statistics Theory'], Counting: ['Probability and Statistics Theory'], 'Strategy and logic': ['Probability and Statistics Theory', 'Brain Teasers'], 'Rates, geometry and algebra': ['Mental Arithmetic', 'Sequences'], 'Number theory': ['Mental Arithmetic'], 'Invariants and symmetry': ['Brain Teasers'] };
export function findLessonFor(r: { key?: string; name: string; fam: string }): { c: number; i: number; find: string; title: string } | null {
  const allowed = FAMILY_COURSES[r.fam] ?? [];
  if (r.key === 'indep') return null; // the only paragraph naming it is about hypothesis tests, not the teaser idea
  const terms = [r.name, ...r.name.split(/[()/:]/).map((x) => x.trim())].filter((x) => x.length >= 9);
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const pass of ['title', 'body'] as const) for (const term of terms) {
    const re = new RegExp(`\\b${esc(term)}\\b`, 'i');
    for (let c = 0; c < COURSES.length; c++) {
      if (!allowed.includes(COURSES[c].name)) continue;
      for (let i = 0; i < COURSES[c].items.length; i++) {
        const it = COURSES[c].items[i]; if (!it.b) continue;
        if (re.test(pass === 'title' ? it.t : it.b)) return { c, i, find: term, title: it.t };
      }
    }
  }
  return null;
}

function LessonView({ c, i, nav, find, from }: { c: number; i: number; nav: LibNav; find?: string; from?: string }) {
  const textRef = useRef<HTMLElement>(null);
  // opened from a question for one idea: bring the paragraph that holds it into view and mark it
  useEffect(() => {
    if (!find || !textRef.current) return;
    const needle = find.toLowerCase();
    const el = [...textRef.current.querySelectorAll('p, li, h2, h3, h4')].find((x) => (x.textContent || '').toLowerCase().includes(needle));
    if (el) { el.classList.add('hl-para'); el.scrollIntoView({ block: 'center' }); }
  }, [find]);
  const t = useT(); const tr = useLang() === 'tr';
  const [m, setRead] = useReadMarks();
  const bm = useBookmarks();
  const course = COURSES[c]; const it = course.items[i];
  const k = key(c, i);
  const step = (d: number) => { let j = i + d; while (j >= 0 && j < course.items.length && !course.items[j].b) j += d; return j >= 0 && j < course.items.length ? j : -1; };
  const prev = step(-1), next = step(1);
  const parents = course.items.slice(0, i).filter((x) => x.dp < it.dp && x.k !== 'Q');
  const parent = parents.length ? parents[parents.length - 1] : undefined;
  return (
    <div className="col lesson" style={{ gap: 14 }}>
      <div className="ghead">
        <div>
          <div className="crumb"><button onClick={() => nav.go({ page: 'courses' })}>{t('Courses', 'Kurslar')}</button><span className="faint">›</span><button onClick={() => nav.go({ page: 'course', c })}>{courseName(course.name, tr)}</button>{parent && <><span className="faint">›</span><span>{parent.t}</span></>}</div>
          <h1>{it.t} <button className={`star ${bm[`l:${c}:${i}`] ? 'on' : ''}`} onClick={() => toggleBookmark(`l:${c}:${i}`, `${it.t} · ${course.name}`)} title={t('Bookmark', 'Yer imi')} aria-label={t('Bookmark', 'Yer imi')}>{bm[`l:${c}:${i}`] ? '★' : '☆'}</button></h1>
          <div className="chips"><span className="pill">{kindLabel(it.k, t)}</span>{it.k === 'Q' && it.g && <button className="btn primary sm" onClick={() => nav.openGame(it.g!)}>{t('Play in Trading Interview', 'Trading Interview\'te oyna')}</button>}</div>
        </div>
        {readable(it) && <div className="gstats"><div><div className="k">{t('Status', 'Durum')}</div><div className="v" style={{ fontSize: 14 }}>{m[k] ? <span className="st st-solved">{t('Read', 'Okundu')}</span> : <span className="faint">{t('Not read', 'Okunmadı')}</span>}</div></div></div>}
      </div>
      {from && nav.back && <div className="banner info row" style={{ justifyContent: 'space-between' }}><span>{t(`Opened from ${from}${find ? ` for “${find}”` : ''}. Reading a lesson does not mark it as done.`, `${from} üzerinden açıldı${find ? ` (“${find}”)` : ''}. Dersi açmak onu tamamlandı yapmaz.`)}</span><button className="btn sm primary" onClick={nav.back}>← {t('Back to the question', 'Soruya dön')}</button></div>}
      <article ref={textRef} className="panel reader"><Md text={it.b || t('This page has no text of its own.', 'Bu sayfanın kendi metni yok.')} /></article>
      {it.b && <NotesBox id={`l:${c}:${i}`} title={`${it.t} · ${course.name}`} target={textRef} />}
      <div className="panel tight mark-bar">
        {readable(it) && <button className={`btn ${m[k] ? 'buy' : ''}`} onClick={() => setRead(k, !m[k])}>{m[k] ? t('Read ✓', 'Okundu ✓') : t('Mark as read', 'Okundu olarak işaretle')}</button>}
        <span style={{ flex: 1 }} />
        <button className="btn" disabled={prev < 0} onClick={() => nav.replace({ page: 'lesson', c, i: prev })}>‹ {t('Previous', 'Önceki')}</button>
        <button className="btn" disabled={next < 0} onClick={() => { if (readable(it)) setRead(k, true); nav.replace({ page: 'lesson', c, i: next }); }}>{t('Next', 'Sonraki')} ›</button>
      </div>
    </div>
  );
}
