// Reasoning Map: how evidence, assumptions and mathematical relations lead to a conclusion.
// The AI returns JSON; every statement carries a status so verified facts, deductions, assumptions,
// interpretations and unverified claims are told apart at a glance.
import { parseLoose } from '../lib/jsonfix';
import { useT } from '../lib/store';
import { MathText } from './kit';

export type Status = 'verified' | 'deduction' | 'assumption' | 'interpretation' | 'unverified';
interface Item { text: string; status?: Status; source?: string }
export interface ReasoningMap { facts: Item[]; given: Item[]; assumptions: Item[]; relation: Item[]; steps: Item[]; alternatives: Item[]; limits: Item[]; conclusion: Item }

export const REASONING_PROMPT = `REASONING MAP MODE. Reply with ONE JSON object only (no prose around it), keys:
{"facts":[...],"given":[...],"assumptions":[...],"relation":[...],"steps":[...],"alternatives":[...],"limits":[...],"conclusion":{...}}
Each item is {"text": "...", "status": "verified|deduction|assumption|interpretation|unverified", "source": "S1"} (source only when it comes from a provided source).
facts = relevant facts and observations; given = given numerical values; assumptions = assumptions needed; relation = the applicable mathematical relationship(s) in LaTeX ($...$); steps = key intermediate calculations in LaTeX; alternatives = other interpretations; limits = limitations and uncertainty; conclusion = the final conclusion.
"verified" only for statements backed by a provided source or the user's own data; mathematical consequences are "deduction". Respect the requested length: Short = 1–2 items per key, XL = full detail.
Inside the JSON strings write every LaTeX backslash doubled, as JSON requires: "$\\\\frac{1}{2}$", "$\\\\sigma$". Do not wrap the JSON in a code fence.`;

const LIST = (v: unknown): Item[] => (Array.isArray(v) ? v : v ? [v] : []).map((x) => (typeof x === 'string' ? { text: x } : (x as Item))).filter((x) => x && typeof x.text === 'string');
/** 3.3.12: reads the map even when the model fenced it, wrote LaTeX with single backslashes or was cut off (then `partial`). */
export function parseReasoning(s: string): (ReasoningMap & { partial?: boolean }) | null {
  const r = parseLoose(s); if (!r || !r.value || typeof r.value !== 'object') return null;
  const j = r.value as Record<string, unknown>;
  const m: ReasoningMap & { partial?: boolean } = { facts: LIST(j.facts), given: LIST(j.given), assumptions: LIST(j.assumptions), relation: LIST(j.relation), steps: LIST(j.steps), alternatives: LIST(j.alternatives), limits: LIST(j.limits), conclusion: LIST(j.conclusion)[0] ?? { text: '' }, partial: r.cut };
  return m.conclusion.text || m.steps.length || m.facts.length || m.given.length || m.relation.length ? m : null;
}
/** While a map is still arriving: how many items have come in so far (for the progress line). */
export const reasoningProgress = (s: string): number => (s.match(/"text"\s*:/g) ?? []).length;
const TAG: Record<Status, [string, string, string]> = {
  verified: ['Verified fact', 'Doğrulanmış bilgi', 'up'], deduction: ['Mathematical deduction', 'Matematiksel çıkarım', 'blue'], assumption: ['Assumption', 'Varsayım', 'gold'],
  interpretation: ['AI interpretation', 'AI yorumu', 'muted'], unverified: ['Unverified claim', 'Doğrulanmamış iddia', 'down'],
};
/** Display math ($$…$$, \\[…\\], \\(…\\)) becomes inline $…$ so every formula in a map item is typeset. */
const norm = (x: string) => x.replace(/\$\$([\s\S]+?)\$\$/g, (_m, b: string) => `$${b.trim()}$`).replace(/\\\[([\s\S]+?)\\\]/g, (_m, b: string) => `$${b.trim()}$`).replace(/\\\(([\s\S]+?)\\\)/g, (_m, b: string) => `$${b.trim()}$`);
export function ReasoningMapView({ map }: { map: ReasoningMap & { partial?: boolean } }) {
  const t = useT();
  const sec: [keyof ReasoningMap, string, string][] = [['facts', 'Facts and observations', 'Bilgiler ve gözlemler'], ['given', 'Given values', 'Verilen değerler'], ['assumptions', 'Assumptions', 'Varsayımlar'], ['relation', 'Mathematical relationship', 'Matematiksel ilişki'], ['steps', 'Key calculations', 'Ana hesaplar'], ['alternatives', 'Alternative interpretations', 'Alternatif yorumlar'], ['limits', 'Limitations and uncertainty', 'Sınırlar ve belirsizlik']];
  return (
    <div className="rmap">
      {sec.map(([k, en, tr], i) => {
        const items = map[k] as Item[]; if (!items.length) return null;
        return (
          <div key={k} className="rmap-step">
            <div className="rmap-n">{i + 1}</div>
            <div className="rmap-body"><b>{t(en, tr)}</b>
              <ul>{items.map((it, j) => <li key={j}><MathText text={norm(it.text)} />{it.status && TAG[it.status] && <span className={`rmap-tag ${TAG[it.status][2]}`}>{t(TAG[it.status][0], TAG[it.status][1])}{it.source ? ` · ${it.source}` : ''}</span>}</li>)}</ul>
            </div>
          </div>
        );
      })}
      {map.conclusion.text ? <div className="rmap-step final"><div className="rmap-n">✓</div><div className="rmap-body"><b>{t('Conclusion', 'Sonuç')}</b><div><MathText text={norm(map.conclusion.text)} />{map.conclusion.status && TAG[map.conclusion.status] && <span className={`rmap-tag ${TAG[map.conclusion.status][2]}`}>{t(TAG[map.conclusion.status][0], TAG[map.conclusion.status][1])}</span>}</div></div></div> : null}
      {map.partial && <div className="rmap-cut">{t('The answer stopped before the map was complete; this shows the part that arrived. Answer again with a longer length for the full map.', 'Cevap harita tamamlanmadan kesildi; gelen kısım gösteriliyor. Tam harita için daha uzun bir uzunlukla yeniden cevaplat.')}</div>}
    </div>
  );
}
