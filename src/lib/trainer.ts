// Answer check of the Interview Questions Trainer's open (typed) answers.
import { parseExact } from './rational';

/** The values a typed number can mean: "2,718" may be a decimal comma or a thousands separator, so both count. */
function values(x: string): number[] {
  const y = x.replace(/%$/, '').trim();
  const p = parseExact(y);
  const qs = p.kind === 'ok' ? [p.value] : p.kind === 'ambiguous' ? p.options : [];
  return qs.map((v) => Number(v.n) / Number(v.d));
}

/** Typed answers: exact for integers, fractions and mixed numbers; a decimal answer accepts anything that rounds to it;
 *  estimation questions accept anything within relTol (5 %) of the true value;
 *  a percentage may be typed with or without the % sign or as a decimal (25%, 25, 0.25). */
export function trainerCorrect(typed: string, answer: string, relTol = 0): boolean {
  const norm = (x: string) => x.trim().replace(/[−–]/g, '-').replace(/^\$\s*|\s*\$$/g, '').replace(/^\\\$/, '');
  const a = norm(answer).replace(/,(?=\d{3}(\D|$))/g, ''); const u = norm(typed);
  if (!u) return false;
  const pct = (x: string) => /%$/.test(x);
  const avs = values(a).map((v) => v / (pct(a) ? 100 : 1));
  if (!avs.length) return u.toLowerCase().replace(/\s+/g, '') === a.toLowerCase().replace(/\s+/g, '');
  const av = avs[0];
  const dp = (a.replace(/%$/, '').split('.')[1] || '').length;
  const tol = relTol ? Math.abs(av) * relTol + 1e-12 : dp ? (0.5 * 10 ** -dp) / (pct(a) ? 100 : 1) + 1e-12 : Math.max(1e-9, Math.abs(av) * 1e-9);
  const cands = values(u).flatMap((v) => (pct(u) ? [v / 100] : pct(a) ? [v / 100, v] : [v]));
  return cands.some((v) => Math.abs(v - av) <= tol);
}
