// Firms and articles: company profiles, firm interview guides, prop firm lists, industry overviews, example-question pages
// by topic and firm, the site's guide pages (about trading, practice resources, resume template…), blog articles and videos.
import raw from '../content/library/reading.json';
import { toggleBookmark, useBookmarks } from '../lib/ui';
import { useEffect, useRef, useState } from 'react';
import { NotesBox } from './Notes';
import { loadRead, saveRead, useT } from '../lib/store';
import { Md, registerImages } from '../ui/Md';
import type { LibNav, LibView, ReadTab } from './nav';

interface Page { sec: 'firms' | 'articles'; g: string; t: string; b: string }
const DATA = raw as unknown as { reading: Page[]; videos: { t: string; u: string }[]; imgs: Record<string, string> };
registerImages(DATA.imgs);
export const PAGES = DATA.reading;
export const VIDEOS = DATA.videos;
const GROUP: Record<Exclude<ReadTab, 'articles' | 'videos'>, string> = { profiles: 'Company profiles', guides: 'Firm interview guides', lists: 'Prop trading firm lists', overviews: 'Industry overviews', examples: 'Example questions', site: 'Site guides' };
const pagesOf = (tab: ReadTab) => PAGES.map((p, i) => [p, i] as const).filter(([p]) => (tab === 'articles' ? p.sec === 'articles' : tab !== 'videos' && p.g === GROUP[tab]));
const rk = (i: number) => `r:${PAGES[i].t}`;
/** First real sentence of a page, for the list. */
const blurb = (b: string) => (b.split('\n').find((l) => l.length > 60 && !l.startsWith('#') && !l.startsWith('[') && !l.startsWith('@') && !l.startsWith('![')) || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_#>]/g, '').trim().slice(0, 150);

export default function Reading({ view, nav }: { view: LibView; nav: LibNav }) {
  if (view.page === 'article') return <Article key={view.i} i={view.i} nav={nav} />;
  return <ReadingList tab={view.page === 'read' ? view.tab : 'profiles'} nav={nav} />;
}

function ReadingList({ tab, nav }: { tab: ReadTab; nav: LibNav }) {
  const t = useT();
  const [q, setQ] = useState('');
  const read = loadRead();
  const tabs: [ReadTab, string, number][] = [
    ['profiles', t('Firm profiles', 'Firma profilleri'), pagesOf('profiles').length], ['guides', t('Interview process guides', 'Mülakat süreci rehberleri'), pagesOf('guides').length],
    ['lists', t('Prop firm lists', 'Prop firma listeleri'), pagesOf('lists').length], ['overviews', t('Industry overviews', 'Sektör özetleri'), pagesOf('overviews').length],
    ['examples', t('Example questions by topic and firm', 'Konu ve firmaya göre örnek sorular'), pagesOf('examples').length],
    ['articles', t('Articles', 'Makaleler'), pagesOf('articles').length], ['videos', t('Videos', 'Videolar'), VIDEOS.length], ['site', t('Site guides', 'Site rehberleri'), pagesOf('site').length],
  ];
  // the top menu has Firms and Blog as two sections, as on the site: each shows its own tabs
  const blog = ['articles', 'videos', 'site'].includes(tab);
  const shownTabs = tabs.filter(([k]) => ['articles', 'videos', 'site'].includes(k) === blog);
  const rows = pagesOf(tab).filter(([p]) => !q || p.t.toLowerCase().includes(q.toLowerCase()) || p.b.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="col" style={{ gap: 14 }}>
      <div><h1>{blog ? t('Blog', 'Blog') : t('Firms library', 'Firma kütüphanesi')}</h1>
        <p className="muted" style={{ maxWidth: 760 }}>{blog ? t('The site\'s articles, videos and guide pages, all offline.', 'Sitenin makaleleri, videoları ve rehber sayfaları; hepsi çevrimdışı.') : t('What each firm does and how it hires, interview guides, lists of prop firms by city and example questions, all offline.', 'Her firmanın ne yaptığı ve nasıl işe aldığı, mülakat rehberleri, şehirlere göre prop firma listeleri ve örnek sorular; hepsi çevrimdışı.')}</p></div>
      <div className="tabs" style={{ margin: 0 }}>{shownTabs.map(([k, label, n]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => (nav.tab ?? nav.replace)({ page: 'read', tab: k })}>{label} ({n})</button>)}</div>
      {tab === 'videos' ? (
        <section className="wl">
          {VIDEOS.map((v) => (
            <a key={v.u} className="lib-row vid" href={v.u.replace('/embed/', '/watch?v=')} target="_blank" rel="noopener noreferrer">
              <span className="nm">{v.t}</span><span className="ms">YouTube</span><span className="go">↗</span>
            </a>
          ))}
          <div className="faint" style={{ padding: '10px 16px', fontSize: 12 }}>{t('Videos play on YouTube and need an internet connection.', 'Videolar YouTube\'da oynar ve internet bağlantısı ister.')}</div>
        </section>
      ) : (
        <>
          <input className="field" style={{ maxWidth: 420 }} placeholder={t('Search these pages…', 'Bu sayfalarda ara…')} value={q} onChange={(e) => setQ(e.target.value)} />
          <section className="wl">
            {rows.map(([p, i]) => (
              <button key={i} className="lib-row art" onClick={() => nav.go({ page: 'article', i })}>
                <span className="nm">{p.t}</span><span className="ms">{blurb(p.b)}</span><span className="ck">{read[rk(i)] ? '✓' : ''}</span><span className="go">›</span>
              </button>
            ))}
            {!rows.length && <div className="banner info" style={{ margin: 12 }}>{t('Nothing matches.', 'Eşleşen sayfa yok.')}</div>}
          </section>
        </>
      )}
    </div>
  );
}

function Article({ i, nav }: { i: number; nav: LibNav }) {
  const textRef = useRef<HTMLElement>(null);
  const t = useT();
  const bm = useBookmarks();
  const p = PAGES[i];
  const [isRead, setIsRead] = useState(!!loadRead()[rk(i)]);
  const toggle = () => { const m = { ...loadRead() }; if (isRead) delete m[rk(i)]; else m[rk(i)] = Date.now(); saveRead(m); setIsRead(!isRead); };
  const tab: ReadTab = p.sec === 'articles' ? 'articles' : (Object.entries(GROUP).find(([, g]) => g === p.g)?.[0] as ReadTab) ?? 'profiles';
  const sib = pagesOf(tab).map(([, j]) => j); const pos = sib.indexOf(i);
  // question tables with an "Answer" column: answers hidden for practice until asked for (whole column or one cell)
  const hasAnswers = /\|\s*Answer\s*\|/.test(p.b);
  const [showAns, setShowAns] = useState(false);
  useEffect(() => {
    const root = textRef.current; if (!root || !hasAnswers) return;
    root.querySelectorAll('table').forEach((tb) => {
      const idx = [...tb.querySelectorAll('thead th')].findIndex((th) => th.textContent?.trim() === 'Answer');
      if (idx < 0) return;
      tb.querySelectorAll('tbody tr').forEach((tr) => { const td = tr.children[idx] as HTMLElement | undefined; if (td) { td.classList.add('ans-cell'); td.tabIndex = 0; td.title = 'Göster / Show'; td.onclick = () => td.classList.toggle('peek'); td.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); td.classList.toggle('peek'); } }; } });
    });
  }, [hasAnswers, i]);
  return (
    <div className="col lesson" style={{ gap: 14 }}>
      <div className="ghead"><div>
        <div className="crumb"><button onClick={() => nav.go({ page: 'read', tab })}>{t('Firms and articles', 'Firmalar ve makaleler')}</button><span className="faint">›</span><span>{p.g}</span></div>
        <h1>{p.t} <button className={`star ${bm[`a:${i}`] ? 'on' : ''}`} onClick={() => toggleBookmark(`a:${i}`, p.t)} title={t('Bookmark', 'Yer imi')} aria-label={t('Bookmark', 'Yer imi')}>{bm[`a:${i}`] ? '★' : '☆'}</button></h1></div></div>
      {hasAnswers && <div className="row"><button className="btn sm" aria-pressed={showAns} onClick={() => setShowAns(!showAns)}>{showAns ? t('Hide answers', 'Cevapları gizle') : t('Show all answers', 'Tüm cevapları göster')}</button><span className="faint">{t('Answers are hidden for practice. Click a cell to see one.', 'Pratik için cevaplar gizli. Tek bir cevap için hücresine tıklayın.')}</span></div>}
      <article ref={textRef} className={`panel reader ${hasAnswers && !showAns ? 'hide-answers' : ''}`}><Md text={p.b} /></article>
      <NotesBox id={`a:${i}`} title={p.t} target={textRef} />
      <div className="panel tight mark-bar">
        <button className={`btn ${isRead ? 'buy' : ''}`} onClick={toggle}>{isRead ? t('Read ✓', 'Okundu ✓') : t('Mark as read', 'Okundu olarak işaretle')}</button>
        <span style={{ flex: 1 }} />
        <button className="btn" disabled={pos <= 0} onClick={() => nav.replace({ page: 'article', i: sib[pos - 1] })}>‹ {t('Previous', 'Önceki')}</button>
        <button className="btn" disabled={pos < 0 || pos >= sib.length - 1} onClick={() => nav.replace({ page: 'article', i: sib[pos + 1] })}>{t('Next', 'Sonraki')} ›</button>
      </div>
    </div>
  );
}
