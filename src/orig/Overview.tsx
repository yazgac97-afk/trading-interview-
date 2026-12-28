// The game overview tabs as tradinginterview.com shows them: Rules (Overview, Example, Game Phases),
// Scoring (badge rows and the closing note) and Top Scores. Text is the site's own, from the archive.
import SITE from '../content/orig_site.json';
import { useT } from '../lib/store';
import { MathText } from '../ui/kit';

interface Site { name: string; overview: string; example: { title: string; lead: string; after: string } | null; phases: { t: string; d: string }[]; scoring: { items: { b: string; t: string; d: string }[]; note: string } }
const S = SITE as unknown as Record<string, Site>;
export const hasSite = (id: string) => !!S[id];

export function OrigRules({ id }: { id: string }) {
  const t = useT(); const s = S[id]; if (!s) return null;
  return (
    <div className="o-ov">
      <h3 className="o-ovh">{t('Overview', 'Genel Bakış')}</h3>
      <div className="o-ovbox"><p lang="en">{s.overview}</p></div>
      {s.example && <><h3 className="o-ovh">{s.example.title}</h3>
        <div className="o-ovbox"><p lang="en">{s.example.lead}</p>{s.example.after && <p className="o-ovafter" lang="en"><MathText text={s.example.after} /></p>}</div></>}
      {s.phases.length > 0 && <><h3 className="o-ovh">{t('Game Phases', 'Oyun Aşamaları')}</h3>
        <div className="o-phases">{s.phases.map((p, i) => <div key={i} className="o-phase"><span className="o-num">{i + 1}</span><div><b lang="en">{p.t}</b><p lang="en">{p.d}</p></div></div>)}</div></>}
    </div>
  );
}
export function OrigScoring({ id }: { id: string }) {
  const t = useT(); const s = S[id]; if (!s) return null;
  return (
    <div className="o-ov">
      <h3 className="o-ovh">{t('Scoring', 'Puanlama')}</h3>
      <div className="o-scoring">{s.scoring.items.map((x, i) => <div key={i} className="o-srow2"><span className={`o-badge ${/^\+/.test(x.b) ? 'up' : /^(2L|−|-)/.test(x.b) ? 'down' : ''}`}>{x.b}</span><div><b lang="en">{x.t}</b><p lang="en">{x.d}</p></div></div>)}</div>
      {s.scoring.note && <p className="o-snote" lang="en">{s.scoring.note}</p>}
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
