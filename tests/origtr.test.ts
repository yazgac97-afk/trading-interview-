import { describe, expect, it } from 'vitest';
import EN from '../src/content/orig_site.json';
import TR from '../src/content/orig_site_tr.json';

type S = { overview: string; example: unknown; phases: unknown[]; scoring: { items: unknown[]; note: string } };
describe('Turkish rules texts', () => {
  it('cover every game with the same shape as the English source', () => {
    const en = EN as unknown as Record<string, S>, tr = TR as unknown as Record<string, S>;
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(tr[k].overview.length, k).toBeGreaterThan(40);
      expect(tr[k].phases.length, k).toBe(en[k].phases.length);
      expect(tr[k].scoring.items.length, k).toBe(en[k].scoring.items.length);
      expect(tr[k].example === null, k).toBe(en[k].example === null);
      expect(tr[k].scoring.note.length, k).toBeGreaterThan(20);
    }
  });
});
