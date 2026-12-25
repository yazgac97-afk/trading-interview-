// Firms and articles: company profiles, firm interview guides, prop firm lists, industry overviews, example-question pages
// by topic and firm, the site's guide pages (about trading, practice resources, resume template…), blog articles and videos.
import raw from '../content/library/reading.json';
import { toggleBookmark, useBookmarks } from '../lib/ui';
import { useEffect, useRef, useState } from 'react';
import { NotesBox } from './Notes';
import { loadRead, saveRead, useT } from '../lib/store';
import { imageOf, Md, registerImages } from '../ui/Md';
import type { LibNav, LibView, ReadTab } from './nav';

interface Page { sec: 'firms' | 'articles'; g: string; t: string; b: string }
const DATA = raw as unknown as { reading: Page[]; videos: { t: string; u: string }[]; imgs: Record<string, string> };
registerImages(DATA.imgs);
export const PAGES = DATA.reading;
export const VIDEOS = DATA.videos;
const GROUP: Record<Exclude<ReadTab, 'articles' | 'videos'>, string> = { profiles: 'Company profiles', guides: 'Firm interview guides', lists: 'Prop trading firm lists', overviews: 'Industry overviews', examples: 'Example questions', site: 'Site guides' };
const pagesOf = (tab: ReadTab) => PAGES.map((p, i) => [p, i] as const).filter(([p]) => (tab === 'articles' ? p.sec === 'articles' : tab !== 'videos' && p.g === GROUP[tab]));
const rk = (i: number) => `r:${PAGES[i].t}`;
/** First figure of a page: the card picture of the blog grid. */
const firstImg = (b: string) => { const m = b.match(/!\[[^\]]*\]\(img:([^)\s]+)\)/); return m ? imageOf(m[1]) : undefined; };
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
  const label: Record<string, string> = Object.fromEntries(tabs.map(([k, l]) => [k, l]));
  return (
    <div className="hub ti-site">
      <header className="hub-head"><h1 className="hub-title">{blog ? t('Blog', 'Blog') : t('Firms library', 'Firma kütüphanesi')}</h1>
        <p className="hub-lead">{blog ? t('Stay informed with the site\'s articles, videos and guide pages, all offline.', 'Sitenin makaleleri, videoları ve rehber sayfaları; hepsi çevrimdışı.') : t('What each firm does and how it hires, interview guides, lists of prop firms by city and example questions, all offline.', 'Her firmanın ne yaptığı ve nasıl işe aldığı, mülakat rehberleri, şehirlere göre prop firma listeleri ve örnek sorular; hepsi çevrimdışı.')}</p></header>
      <div className="ti-blog-content">
        <div className="ti-blog-filters">
          <div className="ti-category-filters" role="tablist">{shownTabs.map(([k, l, n]) => <button key={k} role="tab" aria-selected={tab === k} className={`ti-filter-btn ${tab === k ? 'active' : ''}`} onClick={() => (nav.tab ?? nav.replace)({ page: 'read', tab: k })}>{l} <span className="ti-filter-n" data-plain="1">{n}</span></button>)}</div>
          {tab !== 'videos' && <div className="ti-blog-search"><input className="ti-search-input" placeholder={t('Search…', 'Ara…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search these pages', 'Bu sayfalarda ara')} />{q && <button className="ti-search-clear visible" onClick={() => setQ('')} aria-label={t('Clear', 'Temizle')}>×</button>}</div>}
        </div>
        {tab === 'videos' ? (
          <div className="ti-posts-grid">
            {VIDEOS.map((v) => (
              <article key={v.u} className="ti-post-card">
                <a className="ti-post-card-image ti-post-noimg" href={v.u.replace('/embed/', '/watch?v=')} target="_blank" rel="noopener noreferrer"><span className="ti-post-play" aria-hidden="true">▶</span></a>
                <div className="ti-post-card-content">
                  <div className="ti-post-card-category"><span className="ti-category-badge ti-category-badge--small">YouTube</span></div>
                  <h2 className="ti-post-card-title"><a href={v.u.replace('/embed/', '/watch?v=')} target="_blank" rel="noopener noreferrer">{v.t}</a></h2>
                  <div className="ti-post-card-meta"><span className="ti-card-date">{t('Needs internet', 'İnternet gerekir')}</span><a className="ti-post-card-link" href={v.u.replace('/embed/', '/watch?v=')} target="_blank" rel="noopener noreferrer">{t('Watch', 'İzle')} ↗</a></div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="ti-posts-grid">
            {rows.map(([p, i]) => { const img = blog ? firstImg(p.b) : undefined; const go = () => nav.go({ page: 'article', i }); return (
              <article key={i} className={`ti-post-card ${img ? '' : 'ti-post-card--text'}`}>
                {blog && <button className={`ti-post-card-image ${img ? '' : 'ti-post-noimg'}`} onClick={go} aria-label={p.t}>{img ? <img className="ti-card-img" src={img} alt="" loading="lazy" /> : <span className="ti-post-initial" data-plain="1">{p.t.slice(0, 1)}</span>}</button>}
                <div className="ti-post-card-content">
                  <div className="ti-post-card-category"><span className="ti-category-badge ti-category-badge--small">{p.sec === 'articles' ? t('Article', 'Makale') : label[tab]}</span></div>
                  <h2 className="ti-post-card-title"><button onClick={go}>{p.t}</button></h2>
                  <div className="ti-post-card-excerpt"><p>{blurb(p.b)}</p></div>
                  <div className="ti-post-card-meta"><span className="ti-card-date">{read[rk(i)] ? t('Read ✓', 'Okundu ✓') : t('Not read yet', 'Henüz okunmadı')}</span><button className="ti-post-card-link" onClick={go}>{t('Read more →', 'Devamını oku →')}</button></div>
                </div>
              </article>); })}
            {!rows.length && <div className="banner info">{t('Nothing matches.', 'Eşleşen sayfa yok.')}</div>}
          </div>
        )}
      </div>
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
