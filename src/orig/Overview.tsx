// The game overview tabs as tradinginterview.com shows them: Rules (Overview, Example, Game Phases),
// Scoring (badge rows and the closing note) and Top Scores. Text is the site's own, from the archive.
import { useState } from 'react';
import SITE from '../content/orig_site.json';
import SITE_TR from '../content/orig_site_tr.json';
import { useLang, useT } from '../lib/store';
import { MathText } from '../ui/kit';

interface Site { name: string; overview: string; example: { title: string; lead: string; after: string } | null; phases: { t: string; d: string }[]; scoring: { items: { b: string; t: string; d: string }[]; note: string } }
const S = SITE as unknown as Record<string, Site>;
export const hasSite = (id: string) => !!S[id];
type SiteTr = { overview?: string; example?: { title: string; lead: string; after: string } | null; phases?: { t: string; d: string }[]; scoring?: { items: { t: string; d: string }[]; note: string } };
const TR = SITE_TR as unknown as Record<string, SiteTr>;
/** The site's text in Turkish when the app is in Turkish (badges stay as on the site); "Original (EN)" shows the English source. */
function useSite(id: string): [Site | undefined, boolean, boolean, (b: boolean) => void] {
  const lang = useLang(); const [orig, setOrig] = useState(false); const en = S[id]; const tr = TR[id];
  if (!en || lang !== 'tr' || !tr || orig) return [en, false, !!tr && lang === 'tr', setOrig];
  return [{ ...en, overview: tr.overview ?? en.overview, example: en.example && tr.example ? { ...en.example, ...tr.example } : en.example, phases: en.phases.map((p, i) => tr.phases?.[i] ?? p), scoring: { items: en.scoring.items.map((x, i) => (tr.scoring?.items[i] ? { ...x, ...tr.scoring.items[i] } : x)), note: tr.scoring?.note ?? en.scoring.note } }, true, true, setOrig];
}
function LangNote({ tr, can, set }: { tr: boolean; can: boolean; set: (b: boolean) => void }) {
  if (!can) return null;
  return <div className="o-langnote">{tr ? 'Türkçe çeviri · ' : 'Original text (EN) · '}<button onClick={() => set(tr)}>{tr ? 'Orijinal metni göster (EN)' : 'Türkçe göster'}</button></div>;
}

export function OrigRules({ id }: { id: string }) {
  const t = useT(); const [s, tr, can, set] = useSite(id); if (!s) return null; const L = tr ? 'tr' : 'en';
  return (
    <div className="o-ov">
      <LangNote tr={tr} can={can} set={set} />
      <h3 className="o-ovh">{t('Overview', 'Genel Bakış')}</h3>
      <div className="o-ovbox"><p lang={L}>{s.overview}</p></div>
      {s.example && <><h3 className="o-ovh">{s.example.title}</h3>
        <div className="o-ovbox"><p lang={L}>{s.example.lead}</p>{s.example.after && <p className="o-ovafter" lang={L}><MathText text={s.example.after} /></p>}</div></>}
      {s.phases.length > 0 && <><h3 className="o-ovh">{t('Game Phases', 'Oyun Aşamaları')}</h3>
        <div className="o-phases">{s.phases.map((p, i) => <div key={i} className="o-phase"><span className="o-num">{i + 1}</span><div><b lang={L}>{p.t}</b><p lang={L}>{p.d}</p></div></div>)}</div></>}
    </div>
  );
}
export function OrigScoring({ id }: { id: string }) {
  const t = useT(); const [s, tr, can, set] = useSite(id); if (!s) return null; const L = tr ? 'tr' : 'en';
  return (
    <div className="o-ov">
      <LangNote tr={tr} can={can} set={set} />
      <h3 className="o-ovh">{t('Scoring', 'Puanlama')}</h3>
      <div className="o-scoring">{s.scoring.items.map((x, i) => <div key={i} className="o-srow2"><span className={`o-badge ${/^\+/.test(x.b) ? 'up' : /^(2L|−|-)/.test(x.b) ? 'down' : ''}`}>{x.b}</span><div><b lang={L}>{x.t}</b><p lang={L}>{x.d}</p></div></div>)}</div>
      {s.scoring.note && <p className="o-snote" lang={L}>{s.scoring.note}</p>}
    </div>
  );
}
export function TopScores({ history, lower }: { history: { score: number; ts: number; label: string }[]; lower?: boolean }) {
  const t = useT();
  const top = [...history].sort((a, b) => (lower ? a.score - b.score : b.score - a.score)).slice(0, 20);
  return (
    <div className="o-ov">
      <h3 className="o-ovh">{t('Top Scores', 'En İyi Skorlar')}</h3>
      {top.length === 0 ? <div className="o-ovbox"><p>{t('No runs yet. Your best 20 runs on this device appear here.', 'Henüz oyun yok. Bu cihazdaki en iyi 20 oyununuz burada görünür.')}</p></div>
        : <table className="o-top"><thead><tr><th>#</th><th>{t('Score', 'Skor')}</th><th>{t('Settings', 'Ayarlar')}</th><th>{t('Date', 'Tarih')}</th></tr></thead>
          <tbody>{top.map((r, i) => <tr key={i}><td>{i + 1}</td><td><b>{Number.isInteger(r.score) ? r.score : r.score.toFixed(1)}</b></td><td>{r.label}</td><td>{new Date(r.ts).toLocaleDateString()}</td></tr>)}</tbody></table>}
    </div>
  );
}
