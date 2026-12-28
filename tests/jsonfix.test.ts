import { describe, expect, it } from 'vitest';
import { parseLoose, fixTex } from '../src/lib/jsonfix';
import { parseReasoning } from '../src/ui/ReasoningMap';

describe('reading model JSON (3.3.12)', () => {
  it('reads a fenced map with single-backslash LaTeX', () => {
    const raw = '```json\n{"facts":[{"text":"Bet pays $\\frac{1}{2}$ with $\\sigma = 0.3$ and $a \\times b$","status":"deduction"}],"conclusion":{"text":"EV is $\\beta$"}}\n```';
    const m = parseReasoning(raw)!;
    expect(m).not.toBeNull();
    expect(m.facts[0].text).toBe('Bet pays $\\frac{1}{2}$ with $\\sigma = 0.3$ and $a \\times b$');
    expect(m.conclusion.text).toBe('EV is $\\beta$');
    expect(m.partial).toBe(false);
  });
  it('keeps correctly escaped JSON as it is', () => {
    const r = parseLoose('{"a":"$\\\\frac{1}{2}$ line\\nnext"}')!;
    expect((r.value as { a: string }).a).toBe('$\\frac{1}{2}$ line\nnext');
  });
  it('closes an answer that was cut off in the middle of a string', () => {
    const raw = '```json\n{"facts":[{"text":"one","status":"verified"},{"text":"two $\\sum_i x_i$ and mo';
    const m = parseReasoning(raw)!;
    expect(m.facts.map((f) => f.text)).toEqual(['one', 'two $\\sum_i x_i$ and mo']);
    expect(m.partial).toBe(true);
  });
  it('drops a dangling key at the cut', () => {
    const r = parseLoose('{"facts":[{"text":"a"}],"steps":[{"text":"b","sta')!;
    expect(r.value).toEqual({ facts: [{ text: 'a' }], steps: [{ text: 'b' }] });
    const r2 = parseLoose('{"facts":[{"text":"a"}],"given":')!;
    expect((r2.value as { facts: unknown[] }).facts).toHaveLength(1);
  });
  it('turns control characters from \\n \\r back into LaTeX only for commands', () => {
    expect(fixTex('a \neq b, \right)')).toBe('a \\neq b, \\right)');
    expect(fixTex('line one\nSecond')).toBe('line one\nSecond');
  });
  it('returns null for text with no JSON', () => { expect(parseReasoning('no map here')).toBeNull(); });
});

import { valueTex } from '../src/lib/automath';
import { streamBlocks } from '../src/ui/Md';
describe('3.3.12 rendering details', () => {
  it('escapes # in typeset item numbers', () => { expect(valueTex('#1')).toContain('\\#'); });
  it('never splits a streaming answer inside $$…$$ or a code fence', () => {
    expect(streamBlocks('a\n\nb')).toEqual(['a', 'b']);
    expect(streamBlocks('a\n\n$$x\n\ny$$\n\nc')).toEqual(['a', '$$x\n\ny$$', 'c']);
    expect(streamBlocks('```\nx\n\ny\n```\n\nz')).toEqual(['```\nx\n\ny\n```', 'z']);
  });
});
describe('3.3.13 answer blocks', () => {
  it('keeps an indented list continuation with its item', () => {
    expect(streamBlocks('1. Item\n\n    - sub\n\nNext')).toEqual(['1. Item\n\n    - sub', 'Next']);
  });
});
