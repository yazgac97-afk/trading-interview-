// Firms page laid out like tradinginterview.com/firms: practice for a specific firm, browse all firms, and the library.
// Kept apart from the other hubs because it reads the article list (the reading chunk).
import type { ReactNode } from 'react';
import { useT } from '../lib/store';
import raw from '../content/library/reading.json';
import { Arrow, Code, HubHead, HubSection, ICO } from './Hubs';

const READING = (raw as unknown as { reading: { sec: string; g: string; t: string }[] }).reading;
const idxOf = (g: string, t: string) => READING.findIndex((p) => p.g === g && p.t === t);

const FIRMS: [string, string][] = [['AC', 'Akuna Capital'], ['AO', 'All Options'], ['CS', 'Citadel Securities'], ['DV', 'Da Vinci'], ['DRW', 'DRW'], ['FR', 'Five Rings'], ['FT', 'Flow Traders'], ['IMC', 'IMC Trading'], ['JS', 'Jane Street'], ['JT', 'Jump Trading'], ['MT', 'Mako Trading'], ['MS', 'Maven Securities'], ['SIG', 'SIG'], ['VF', 'VIRTU Financial']];

export default function FirmsHub({ openArticle, openRead }: { openArticle: (i: number) => void; openRead: (tab: 'profiles' | 'lists' | 'overviews' | 'examples' | 'guides') => void }) {
  const t = useT();
  const guide = (name: string) => idxOf('Firm interview guides', `Practice for your ${name} interview`);
  const browse: [string, ReactNode, string, number][] = [
    [t('Prop Trading Firms', 'Prop trading firmaları'), ICO.trend, 'c-green', idxOf('Prop trading firm lists', 'Proprietary Trading Firms')],
    [t('Crypto Trading Firms', 'Kripto trading firmaları'), ICO.coin, 'c-gold', idxOf('Industry overviews', 'Crypto Proprietary Trading Firms')],
    [t('Investment Banks', 'Yatırım bankaları'), ICO.cap, 'c-blue', idxOf('Industry overviews', 'Investment Banks')],
    [t('Asset Management Firms', 'Varlık yönetimi firmaları'), ICO.card, 'c-violet', idxOf('Industry overviews', 'Asset Management Firms')],
    [t('Energy Trading Firms', 'Enerji trading firmaları'), ICO.bulb, 'c-red', idxOf('Industry overviews', 'Energy & Commodity Trading Firms')],
  ];
  return (
    <div className="hub">
      <HubHead title={t('Firms', 'Firmalar')} lead={t('Pick a firm to drill exactly what it screens for: assessments modelled on its real online test, its interview questions, and the prep we recommend.', 'Bir firma seç ve tam olarak neye baktığını çalış: gerçek online testine göre kurulmuş testler, mülakat soruları ve önerilen hazırlık.')} />
      <HubSection eyebrow={t('Practice', 'Pratik')} title={t('Practice for a specific firm', 'Belirli bir firmaya hazırlan')} lead={t('Assessments, interview questions and guides built around how each firm actually screens.', 'Her firmanın gerçekte nasıl elediğine göre hazırlanmış testler, sorular ve rehberler.')}>
        <div className="hub-grid5">
          {FIRMS.map(([c, n]) => { const i = guide(n); return <button key={c} className="hub-card hub-firm" disabled={i < 0} onClick={() => openArticle(i)}><Code c={c} /><span>{n}</span><Arrow /></button>; })}
          <button className="hub-card hub-firm" onClick={() => openRead('profiles')}><Code c="OC" /><span>{t('Other Companies', 'Diğer firmalar')}</span><Arrow /></button>
        </div>
      </HubSection>
      <HubSection eyebrow={t('Explore', 'Keşfet')} title={t('Browse all firms', 'Tüm firmalara göz at')} lead={t('Full directories of every firm we track, by type and location.', 'Takip edilen tüm firmaların türe ve şehre göre tam listeleri.')}>
        <div className="hub-grid5">
          {browse.map(([n, ico, c, i]) => <button key={n} className="hub-card hub-firm" disabled={i < 0} onClick={() => openArticle(i)}><span className={`hub-ico sm ${c}`}>{ico}</span><span>{n}</span><Arrow /></button>)}
        </div>
      </HubSection>
      <HubSection eyebrow={t('Library', 'Kütüphane')} title={t('Profiles, cities and example questions', 'Profiller, şehirler ve örnek sorular')}>
        <div className="hub-grid4">
          <button className="hub-card hub-link" onClick={() => openRead('profiles')}><b>{t('Company profiles', 'Firma profilleri')}</b><span>{t('56 firms: what they trade, offices, roles and hiring process.', '56 firma: ne trade ettikleri, ofisleri, roller ve işe alım süreci.')}</span><Arrow /></button>
          <button className="hub-card hub-link" onClick={() => openRead('guides')}><b>{t('Firm interview guides', 'Firma mülakat rehberleri')}</b><span>{t('Stage by stage, with the practice tests that match each round.', 'Aşama aşama, her tura uyan pratik testlerle.')}</span><Arrow /></button>
          <button className="hub-card hub-link" onClick={() => openRead('lists')}><b>{t('Prop firms by city', 'Şehre göre prop firmaları')}</b><span>{t('Amsterdam, Chicago, Hong Kong, London, New York, Singapore and more.', 'Amsterdam, Chicago, Hong Kong, Londra, New York, Singapur ve diğerleri.')}</span><Arrow /></button>
          <button className="hub-card hub-link" onClick={() => openRead('examples')}><b>{t('Example questions by firm', 'Firmaya göre örnek sorular')}</b><span>{t('Sample questions with worked solutions, by firm and by topic.', 'Firmaya ve konuya göre çözümlü örnek sorular.')}</span><Arrow /></button>
        </div>
      </HubSection>
    </div>
  );
}
