// Firms page laid out like tradinginterview.com/firms: practice for a specific firm, browse all firms, and the library.
// Kept apart from the other hubs because it reads the article list (the reading chunk).
import { useT } from '../lib/store';
import raw from '../content/library/reading.json';
import { Code, HubHead } from './Hubs';
import { Ico } from './siteIcons';

const READING = (raw as unknown as { reading: { sec: string; g: string; t: string }[] }).reading;
const idxOf = (g: string, t: string) => READING.findIndex((p) => p.g === g && p.t === t);

const FIRMS: [string, string][] = [['AC', 'Akuna Capital'], ['AO', 'All Options'], ['CS', 'Citadel Securities'], ['DV', 'Da Vinci'], ['DRW', 'DRW'], ['FR', 'Five Rings'], ['FT', 'Flow Traders'], ['IMC', 'IMC Trading'], ['JS', 'Jane Street'], ['JT', 'Jump Trading'], ['MT', 'Mako Trading'], ['MS', 'Maven Securities'], ['SIG', 'SIG'], ['VF', 'VIRTU Financial']];

const Chev = () => <span className="ti-firmdir-card-arrow"><Ico k="chevR" size={16} /></span>;
function Sec({ kicker, title, sub, children }: { kicker: string; title: string; sub?: string; children: React.ReactNode }) {
  return <section className="ti-firmdir-section"><span className="ti-firmdir-kicker">{kicker}</span><h2 className="ti-firmdir-title">{title}</h2>{sub && <p className="ti-firmdir-sub">{sub}</p>}<div className="ti-firmdir-grid">{children}</div></section>;
}

export default function FirmsHub({ openArticle, openRead }: { openArticle: (i: number) => void; openRead: (tab: 'profiles' | 'lists' | 'overviews' | 'examples' | 'guides') => void }) {
  const t = useT();
  const guide = (name: string) => idxOf('Firm interview guides', `Practice for your ${name} interview`);
  const browse: [string, string, string, number][] = [
    [t('Prop Trading Firms', 'Prop trading firmaları'), 'building', 'green', idxOf('Prop trading firm lists', 'Proprietary Trading Firms')],
    [t('Crypto Trading Firms', 'Kripto trading firmaları'), 'coin', 'orange', idxOf('Industry overviews', 'Crypto Proprietary Trading Firms')],
    [t('Investment Banks', 'Yatırım bankaları'), 'bank', 'blue', idxOf('Industry overviews', 'Investment Banks')],
    [t('Asset Management Firms', 'Varlık yönetimi firmaları'), 'pie', 'indigo', idxOf('Industry overviews', 'Asset Management Firms')],
    [t('Energy Trading Firms', 'Enerji trading firmaları'), 'flame', 'red', idxOf('Industry overviews', 'Energy & Commodity Trading Firms')],
  ];
  const lib: [string, string, string, () => void][] = [
    [t('Company profiles', 'Firma profilleri'), 'briefcase', 'teal', () => openRead('profiles')],
    [t('Firm interview guides', 'Firma mülakat rehberleri'), 'book', 'purple', () => openRead('guides')],
    [t('Prop firms by city', 'Şehre göre prop firmaları'), 'map', 'cyan', () => openRead('lists')],
    [t('Example questions by firm', 'Firmaya göre örnek sorular'), 'list', 'amber', () => openRead('examples')],
  ];
  return (
    <div className="hub ti-site">
      <HubHead title={t('Firms', 'Firmalar')} lead={t('Pick a firm to drill exactly what it screens for: assessments modelled on its real online test, its interview questions, and the prep we recommend.', 'Bir firma seç ve tam olarak neye baktığını çalış: gerçek online testine göre kurulmuş testler, mülakat soruları ve önerilen hazırlık.')} />
      <div className="ti-firms-container">
        <Sec kicker={t('Practice', 'Pratik')} title={t('Practice for a specific firm', 'Belirli bir firmaya hazırlan')} sub={t('Assessments, interview questions and guides built around how each firm actually screens.', 'Her firmanın gerçekte nasıl elediğine göre hazırlanmış testler, sorular ve rehberler.')}>
          {FIRMS.map(([c, n]) => { const i = guide(n); return <button key={c} className="ti-firmdir-card" disabled={i < 0} onClick={() => openArticle(i)}><Code c={c} cls="ti-firmdir-card-chip" /><span className="ti-firmdir-card-name">{n}</span><Chev /></button>; })}
          <button className="ti-firmdir-card" onClick={() => openRead('profiles')}><Code c="OC" cls="ti-firmdir-card-chip" /><span className="ti-firmdir-card-name">{t('Other Companies', 'Diğer firmalar')}</span><Chev /></button>
        </Sec>
        <Sec kicker={t('Explore', 'Keşfet')} title={t('Browse all firms', 'Tüm firmalara göz at')} sub={t('Full directories of every firm we track, by type and location.', 'Takip edilen tüm firmaların türe ve şehre göre tam listeleri.')}>
          {browse.map(([n, ico, gc, i]) => <button key={n} className="ti-firmdir-card" disabled={i < 0} onClick={() => openArticle(i)}><span className={`ti-firmdir-card-icon ti-gc ti-gc-${gc}`}><Ico k={ico} size={18} /></span><span className="ti-firmdir-card-name">{n}</span><Chev /></button>)}
        </Sec>
        <Sec kicker={t('Library', 'Kütüphane')} title={t('Profiles, cities and example questions', 'Profiller, şehirler ve örnek sorular')} sub={t('56 firm profiles, stage-by-stage interview guides, prop firms by city and worked example questions.', '56 firma profili, aşama aşama mülakat rehberleri, şehre göre prop firmaları ve çözümlü örnek sorular.')}>
          {lib.map(([n, ico, gc, go]) => <button key={n} className="ti-firmdir-card" onClick={go}><span className={`ti-firmdir-card-icon ti-gc ti-gc-${gc}`}><Ico k={ico} size={18} /></span><span className="ti-firmdir-card-name">{n}</span><Chev /></button>)}
        </Sec>
      </div>
    </div>
  );
}
