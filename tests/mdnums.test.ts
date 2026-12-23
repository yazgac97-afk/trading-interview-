import { describe, expect, it } from 'vitest';
import { renderMd } from '../src/ui/Md';
describe('Md with numbers typeset', () => {
  it('turns bare numbers into KaTeX and leaves list markers and words alone', () => {
    const h = renderMd('1. Draw 3 cards; 20% win, Q1 and \\$1,300 at 0.6.\n2. Next', true);
    expect((h.match(/class="katex"/g) || []).length).toBe(4);
    expect(h).toContain('<ol>');
    expect(h).toContain('Q1');
  });
  it('is off by default', () => { expect(renderMd('3 cards')).not.toContain('katex'); });
});
