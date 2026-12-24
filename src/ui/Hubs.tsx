// Hub pages laid out like tradinginterview.com: Practice (the home page), MM Games and Firms.
// Each page has the site's header band (eyebrow, big title with the navy-to-red rule, one-line lead), then
// sections with a small red eyebrow, a heading, a lead and cards.
import { useMemo, useState, type ReactNode } from 'react';
import { GAMES, gameById, type GameMeta } from '../catalog';
import { RULES } from '../content/rules';
import { useLang, useT, type History } from '../lib/store';

type Open = (id: string) => void;

export function HubHead({ eyebrow, title, lead }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode }) {
  return (
    <header className="hub-head">
      {eyebrow && <div className="hub-eyebrow">{eyebrow}</div>}
      <h1 className="hub-title">{title}</h1>
      {lead && <p className="hub-lead">{lead}</p>}
    </header>
  );
}
export function HubSection({ eyebrow, title, lead, children, id }: { eyebrow: string; title: string; lead?: string; children: ReactNode; id?: string }) {
  return (
    <section className="hub-sec" id={id}>
      <div className="hub-kicker">{eyebrow}</div>
      <h2 className="hub-h2">{title}</h2>
      {lead && <p className="hub-sublead">{lead}</p>}
      {children}
    </section>
  );
}

export const ICO = {
  q: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 014.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01" /></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2.5h5" /></svg>,
  cap: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5" /></svg>,
  arrows: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4" /></svg>,
  coin: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M14.5 9a2.5 2 0 00-2.5-1.5c-1.6 0-2.5.8-2.5 2 0 2.7 5 1.5 5 4.2 0 1.2-1 2-2.5 2A2.6 2.2 0 019.5 14M12 6v1.5M12 16.5V18" /></svg>,
  card: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M12 9l2 3-2 3-2-3z" /></svg>,
  apple: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 7c-2-1.5-6-1.2-6 3.5 0 4 2.5 9 4.5 9 1 0 1-.6 1.5-.6s.5.6 1.5.6c2 0 4.5-5 4.5-9C18 5.8 14 5.5 12 7zM12 7c0-2 1-3.5 3-4" /></svg>,
  dice: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01" /></svg>,
  ball: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3v18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8" /></svg>,
  robot: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="8" width="14" height="11" rx="2" /><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16h5" /></svg>,
  trend: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 17l6-6 4 4 8-8M15 7h6v6" /></svg>,
  updown: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l4 5H8zM12 21l-4-5h8z" /></svg>,
  bulb: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0012 3z" /></svg>,
  trophy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003.3 3M16 6h3a3 3 0 01-3.3 3M12 13v4M8.5 20h7" /></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
};
export const Arrow = () => <span className="hub-arrow" aria-hidden="true">{ICO.arrow}</span>;

/** "AC", "DRW", "SIG": the two-to-three letter firm tile of the site. */
const CODE: Record<string, string> = {
  'co-akuna-tt': 'AC', 'co-akuna-abc': 'AC', 'co-maven': 'MS', 'co-citadel': 'CS', 'co-drw': 'DRW', 'co-fiverings': 'FR', 'co-imc': 'IMC', 'co-sig': 'SIG', 'co-mako': 'MT', 'co-davinci': 'DV',
  'mt-akuna': 'AC', 'mt-ao': 'AO', 'mt-flow': 'FT', 'mt-flow-hk': 'FT', 'st-akuna': 'AC', 'st-ao': 'AO', 'st-flow': 'FT',
};
const HUE: Record<string, number> = { AC: 160, AO: 0, CS: 225, DV: 200, DRW: 165, FR: 230, FT: 350, IMC: 195, JS: 215, JT: 355, MT: 220, MS: 40, SIG: 215, VF: 140, OC: 220 };
export const Code = ({ c }: { c: string }) => <span className="hub-code" style={{ ['--h' as string]: HUE[c] ?? 220 }}>{c}</span>;

function GameRow({ g, open, history, sub }: { g: GameMeta; open: Open; history: History; sub?: string }) {
  const t = useT();
  const n = history[g.id]?.length ?? 0;
  const code = CODE[g.id];
  return (
    <button className="hub-row" onClick={() => open(g.id)}>
      {code ? <Code c={code} /> : <span className="hub-dot" />}
      <span className="hub-row-name">{g.name}{sub && <small className="hub-badge">{sub}</small>}</span>
      {n > 0 && <span className="hub-played" title={t('Rounds played', 'Oynanan tur')}>{n}</span>}
    </button>
  );
}
function ListCard({ title, ids, open, history, subs }: { title: string; ids: string[]; open: Open; history: History; subs?: Record<string, string> }) {
  return (
    <div className="hub-card hub-list">
      <h3>{title}</h3>
      {ids.map((id) => { const g = gameById(id); return g ? <GameRow key={id} g={g} open={open} history={history} sub={subs?.[id]} /> : null; })}
    </div>
  );
}

/** "Pick up where you left off": the last games played, newest first, each one click away. */
function Recent({ history, open }: { history: History; open: Open }) {
  const t = useT();
  const items = useMemo(() => Object.entries(history)
    .filter(([id, r]) => r.length && gameById(id))
    .map(([id, r]) => ({ id, last: r.reduce((a, b) => (b.ts > a.ts ? b : a)), n: r.length }))
    .sort((a, b) => b.last.ts - a.last.ts).slice(0, 4), [history]);
  if (!items.length) return null;
  const ago = (ts: number) => { const d = Math.floor((Date.now() - ts) / 86400000); return d <= 0 ? t('today', 'bugün') : d === 1 ? t('yesterday', 'dün') : t(`${d} days ago`, `${d} gün önce`); };
  return (
    <div className="hub-recent">
      <h3>{t('Pick up where you left off', 'Kaldığın yerden devam et')}</h3>
      <div className="hub-recent-row">{items.map(({ id, last, n }) => { const g = gameById(id)!; const code = CODE[id]; return (
        <button key={id} className="hub-card hub-recent-it" onClick={() => open(id)}>
          {code ? <Code c={code} /> : <span className="hub-dot" />}
          <span className="hub-recent-tx"><b>{g.name}</b><small>{t('Last', 'Son')}: {Number.isFinite(last.score) ? Math.round(last.score * 10) / 10 : '–'} · {ago(last.ts)} · {n} {t('rounds', 'tur')}</small></span>
          <Arrow />
        </button>); })}</div>
    </div>
  );
}

const SEC = ['all', 'oa', 'mm', 'ms', 'other'] as const;
type Sec = (typeof SEC)[number];

/** Home: the site's Practice Resources page, with every game of the app in its place. */
export function PracticeHub({ history, open, openQuestions, openCompanyCourse, openDash }: { history: History; open: Open; openQuestions: () => void; openCompanyCourse: () => void; openDash: () => void }) {
  const t = useT();
  const [sec, setSec] = useState<Sec>('all');
  const ids = (cat: string) => GAMES.filter((g) => g.cat === cat).map((g) => g.id);
  const show = (s: Sec) => sec === 'all' || sec === s;
  const played = useMemo(() => Object.values(history).filter((r) => r.length).length, [history]);
  return (
    <div className="hub">
      <HubHead title={t('Practice Resources', 'Pratik kaynakları')} lead={t('Everything you need to prepare for your trading interview', 'Trading mülakatına hazırlanmak için gereken her şey')} />
      <HubSection eyebrow={t('Start here', 'Buradan başla')} title={t('Interview preparation', 'Mülakat hazırlığı')} lead={t('The core resources: the full question bank, timed trainer sessions drawn from it, and firm-specific preparation courses.', 'Temel kaynaklar: soru bankasının tamamı, ondan çekilen süreli antrenör oturumları ve firmaya özel hazırlık kursları.')}>
        <div className="hub-grid3">
          <button className="hub-card hub-feature" onClick={openQuestions}><span className="hub-ico c-blue">{ICO.q}</span><span><b>{t('Interview Questions', 'Mülakat soruları')}</b><span>{t('A comprehensive collection of interview questions for aspiring traders and quants.', 'Trader ve quant adayları için kapsamlı mülakat soruları koleksiyonu.')}</span></span></button>
          <button className="hub-card hub-feature" onClick={() => open('iq-trainer')}><span className="hub-ico c-gold">{ICO.clock}</span><span><b>{t('Interview Questions Trainer', 'Mülakat soruları antrenörü')}</b><span>{t('Create your own assessment: timed practice sessions drawn from the question bank, by topic, difficulty and length.', 'Kendi testini kur: soru bankasından konu, zorluk ve uzunluğa göre süreli oturumlar.')}</span></span></button>
          <button className="hub-card hub-feature" onClick={openCompanyCourse}><span className="hub-ico c-red">{ICO.cap}</span><span><b>{t('Company Preparation Courses', 'Firma hazırlık kursları')}</b><span>{t('Firm-specific interview prep for top trading firms like Jane Street, Citadel, SIG and more.', 'Jane Street, Citadel, SIG ve diğer büyük firmalar için firmaya özel hazırlık.')}</span></span></button>
        </div>
        <Recent history={history} open={open} />
        {played > 0 && <button className="hub-resume" onClick={openDash}>{t('Your dashboard: daily plan, review queue and progress', 'Kontrol panelin: günlük plan, tekrar sırası ve ilerleme')}<Arrow /></button>}
      </HubSection>
      <div className="hub-pills" role="tablist" aria-label={t('Exercise groups', 'Egzersiz grupları')}>
        {([['all', t('All exercises', 'Tüm egzersizler')], ['oa', t('Online Assessments', 'Online testler')], ['mm', t('Market Making Games', 'Piyasa yapıcılık oyunları')], ['ms', t('Math & Sequences', 'Matematik ve diziler')], ['other', t('Other Games', 'Diğer oyunlar')]] as [Sec, string][]).map(([k, l]) =>
          <button key={k} role="tab" aria-selected={sec === k} className={sec === k ? 'on' : ''} onClick={() => setSec(k)}>{l}</button>)}
      </div>
      {show('oa') && <HubSection eyebrow={t('Assessments', 'Testler')} title={t('Online Assessments', 'Online testler')} lead={t('Practice versions of the online tests firms actually send, plus timed math and sequences tests.', 'Firmaların gerçekten gönderdiği online testlerin pratik sürümleri, ayrıca süreli matematik ve dizi testleri.')}>
        <div className="hub-grid3">
          <ListCard title={t('Company Assessments', 'Firma testleri')} ids={ids('company')} open={open} history={history} />
          <ListCard title={t('Math Tests', 'Matematik testleri')} ids={ids('mathtest')} open={open} history={history} />
          <ListCard title={t('Sequences Tests', 'Dizi testleri')} ids={ids('seqtest')} open={open} history={history} />
        </div>
      </HubSection>}
      {show('mm') && <HubSection eyebrow={t('Games', 'Oyunlar')} title={t('Market Making Games', 'Piyasa yapıcılık oyunları')} lead={t('Interactive games that train quoting, pricing and risk management under pressure.', 'Baskı altında kotasyon, fiyatlama ve risk yönetimini çalıştıran etkileşimli oyunlar.')}>
        <ListCard title={t('Market Making Games', 'Piyasa yapıcılık oyunları')} ids={ids('mm')} open={open} history={history} />
      </HubSection>}
      {show('ms') && <HubSection eyebrow={t('Drills', 'Alıştırmalar')} title={t('Math & Sequences', 'Matematik ve diziler')} lead={t('Untimed and timed drills to build speed on arithmetic and number patterns.', 'İşlem ve sayı örüntülerinde hız kazandıran süreli ve süresiz alıştırmalar.')}>
        <div className="hub-grid2">
          <ListCard title={t('Mental Math Practice', 'Zihinden matematik pratiği')} ids={ids('mental')} open={open} history={history} />
          <ListCard title={t('Sequences Practice', 'Dizi pratiği')} ids={ids('seqprac')} open={open} history={history} />
        </div>
      </HubSection>}
      {show('other') && <HubSection eyebrow={t('More', 'Diğer')} title={t('Other Games', 'Diğer oyunlar')} lead={t('Derivatives exercises and the cognitive tests some firms add to their assessment.', 'Türev egzersizleri ve bazı firmaların testlerine eklediği bilişsel testler.')}>
        <div className="hub-grid2">
          <ListCard title={t('Derivatives Exercises', 'Türev egzersizleri')} ids={ids('deriv')} open={open} history={history} />
          <ListCard title={t('Cognitive Tests', 'Bilişsel testler')} ids={ids('cog')} open={open} history={history}
            subs={{ 'cg-shl': 'SHL', 'cg-memory': 'NEUROLYMPICS 1', 'cg-cannon': 'NEUROLYMPICS 2', 'cg-connect': 'NEUROLYMPICS 3', 'cg-attention': 'NEUROLYMPICS 4', 'cg-full': 'NEUROLYMPICS', 'cg-balloon': 'ARCTIC SHORES', 'cg-arrow': 'ARCTIC SHORES', 'cg-door': 'ARCTIC SHORES', 'cg-expr': 'ARCTIC SHORES', 'cg-order': 'ARCTIC SHORES' }} />
        </div>
      </HubSection>}
    </div>
  );
}

const MM_TAG: Record<string, 'make' | 'take' | 'both'> = { mmm: 'make', probbet: 'take', cards: 'take', fruit: 'take', dicecards: 'take', basketball: 'take', moc: 'both', etf: 'take', nextcard: 'take', fermi: 'make', marble: 'take' };
const MM_ICO: Record<string, ReactNode> = { mmm: ICO.arrows, probbet: ICO.coin, cards: ICO.card, fruit: ICO.apple, dicecards: ICO.dice, basketball: ICO.ball, moc: ICO.robot, etf: ICO.trend, nextcard: ICO.updown, fermi: ICO.bulb, marble: ICO.trophy };
const MM_ORDER = ['mmm', 'probbet', 'cards', 'fruit', 'dicecards', 'basketball', 'moc', 'etf', 'nextcard', 'fermi', 'marble'];

export function MmGamesHub({ history, open }: { history: History; open: Open }) {
  const t = useT(); const tr = useLang() === 'tr';
  const [f, setF] = useState<'all' | 'make' | 'take' | 'multi'>('all');
  const tagName = (k: 'make' | 'take' | 'both') => (k === 'make' ? t('Market Making', 'Piyasa yapma') : k === 'take' ? t('Market Taking', 'Piyasa alma') : t('Market Making & Taking', 'Yapma ve alma'));
  const games = MM_ORDER.filter((id) => f === 'all' || (f === 'multi' ? id === 'moc' : MM_TAG[id] === f || MM_TAG[id] === 'both'));
  return (
    <div className="hub">
      <HubHead title={t('Market Making Games', 'Piyasa yapıcılık oyunları')} lead={t('Master the art of market making and taking with our interactive trading games', 'Etkileşimli trading oyunlarıyla piyasa yapma ve almayı öğren')} />
      <div className="hub-pills" role="tablist" aria-label={t('Game type', 'Oyun türü')}>
        {([['all', t('All Games', 'Tüm oyunlar')], ['make', t('Market Making', 'Piyasa yapma')], ['take', t('Market Taking', 'Piyasa alma')], ['multi', t('Multiplayer', 'Çok oyunculu')]] as ['all' | 'make' | 'take' | 'multi', string][]).map(([k, l]) =>
          <button key={k} role="tab" aria-selected={f === k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}
      </div>
      <div className="hub-grid4">
        {games.map((id) => {
          const g = gameById(id)!; const r = RULES[id]; const tag = MM_TAG[id]; const n = history[id]?.length ?? 0;
          const desc = r ? (tr ? r.summary[1] : r.summary[0]) : '';
          return (
            <button key={id} className={`hub-card hub-game tag-${tag}`} onClick={() => open(id)}>
              <span className="hub-tag"><i />{tagName(tag)}</span>
              <span className="hub-game-head"><span className="hub-ico">{MM_ICO[id]}</span><b>{g.name}</b></span>
              <span className="hub-game-desc">{desc.length > 170 ? `${desc.slice(0, 167).replace(/\s+\S*$/, '')}…` : desc}</span>
              <span className="hub-game-foot"><span>{t(g.time[0], g.time[1])}</span>{n > 0 && <span>{t(`${n} rounds`, `${n} tur`)}</span>}</span>
            </button>
          );
        })}
      </div>
      {f === 'multi' && <p className="hub-note">{t('The site’s online multiplayer room (marketmakinggames.com) needs the internet; here Market of Cards is played against computer traders.', 'Sitenin çevrimiçi çok oyunculu odası (marketmakinggames.com) internet ister; burada Market of Cards bilgisayar trader’lara karşı oynanır.')}</p>}
    </div>
  );
}

