import { describe, expect, it } from 'vitest';
import q from '../src/content/library/questions.json';
import c from '../src/content/library/courses.json';
import r from '../src/content/library/reading.json';
import { renderMd } from '../src/ui/Md';
import { CATALOG_IDS } from './catalog-ids';

const Q = q as unknown as { companies: string[]; questions: { id: number; c: string; co?: number[]; bt?: { r?: string[] } }[]; plans: { name: string; items: number[] }[]; rules: { key: string }[] };

describe('library data', () => {
  it('has every question of the site, with the live company tags', () => {
    expect(Q.questions.length).toBe(1071);
    expect(new Set(Q.questions.map((x) => x.id)).size).toBe(1071);
    expect(Q.questions.reduce((s, x) => s + (x.co?.length ?? 0), 0)).toBe(2217);
    expect(Q.companies.length).toBe(15);
    const per = Object.fromEntries(Q.companies.map((n, i) => [n, Q.questions.filter((x) => x.co?.includes(i)).length]));
    expect(per['DRW']).toBe(270); expect(per['Five Rings']).toBe(67);
    expect(Q.questions.filter((x) => x.c === 'Brain Teasers').length).toBe(110);
    expect(Q.questions.filter((x) => x.c === 'Probability and Statistics').length).toBe(401);
  });
  it('study plans and brain teaser rules point at real items', () => {
    const ids = new Set(Q.questions.map((x) => x.id)); const keys = new Set(Q.rules.map((x) => x.key));
    expect(Q.plans.map((p) => p.items.length)).toEqual([56, 73, 90, 350]);
    for (const p of Q.plans) for (const i of p.items) expect(ids.has(i)).toBe(true);
    for (const x of Q.questions) for (const k of x.bt?.r ?? []) expect(keys.has(k)).toBe(true);
    expect(Q.rules.length).toBe(47);
    // inventory reconciliation for the Trading Interview upgrade: nothing lost
    expect(new Set(Q.questions.map((x) => x.c)).size).toBe(11);
    expect(new Set(Q.questions.map((x) => `${x.c}|${(x as unknown as { u?: string }).u}`)).size).toBe(67);
    const CC = c as unknown as { courses: { items: { k?: string; b?: string }[] }[] };
    const items = CC.courses.flatMap((co) => co.items);
    expect(items.filter((i) => i.k === 'Q').length).toBe(71);
    expect(items.filter((i) => i.k !== 'Q').length).toBe(237);
  });
  it('course games open real Trading Interview games', () => {
    const C = c as unknown as { courses: { items: { g?: string }[] }[] };
    expect(C.courses.length).toBe(13);
    for (const co of C.courses) for (const it of co.items) if (it.g) expect(CATALOG_IDS).toContain(it.g);
    expect((r as unknown as { reading: unknown[] }).reading.length).toBe(154);
  });
  it('renders Markdown with math and keeps raw HTML inert', () => {
    const h = renderMd('**Bold** and $x\\_1 + y^2$ and $$\\frac{a}{b}$$ <script>alert(1)</script>');
    expect(h).toContain('<strong>Bold</strong>');
    expect(h).toContain('katex');
    expect(h).not.toContain('<script>');
    expect(renderMd('costs \\$5 and \\$10')).toContain('$5');
  });
});
