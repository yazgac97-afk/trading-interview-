import { expect, it } from 'vitest';
import { TEMPLATES, quantChoices, quantCorrect } from '../src/lib/quantgen';
it('26 people re-paired: expected 13/25 = 0.52, explained as an expectation, one right option', () => {
  let found = null;
  for (let i = 0; i < 4000 && !found; i++) for (const f of TEMPLATES.ev) { const q = f(); if (q.q[0].startsWith('26 people')) { found = q; break; } }
  expect(found).not.toBeNull();
  expect(found!.ans).toBeCloseTo(13 / 25, 12);
  expect(found!.sol[1]).toContain('1/25');
  expect(found!.sol[1]).toContain('en az bir çiftin');
  const ch = quantChoices(found!); expect(ch.filter((c) => quantCorrect(found!, Number(c))).length).toBe(1);
  expect(quantCorrect(found!, 0.52)).toBe(true);
});
