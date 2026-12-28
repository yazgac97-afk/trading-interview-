// 3.3.10: money amounts in AI answers are text; "@@DOLLAR@@" must never reach the screen
import { describe, it, expect } from 'vitest';
import { renderMd } from '../src/ui/Md';
const plain = (h: string) => h.replace(/<span class="katex-mathml">[\s\S]*?<\/math><\/span>/g, '').replace(/<[^>]+>/g, '');
describe('money and formulas in answers', () => {
  it('keeps money as text and formulas as math', () => {
    const m = (x: string) => renderMd(x, true);
    for (const x of ['You start with \\$1,000. A win pays $X$ per \\$1 staked.', 'You start with $1,000. Odds are $X:1$. A win pays $X$ per $1 staked.', 'price $\\$1.25$ per share', 'Costs $5 and pays $12.50, so EV is $0.4 \\times 12.5 - 5 = 0$.'])
      expect(m(x)).not.toContain('@@');
    expect(plain(m('You start with $1,000. Odds are $X:1$.'))).toContain('$1,000');
    expect(plain(renderMd('pays $12.50, so'))).toContain('$12.50');
    expect(plain(m('pays $12.50, so'))).toMatch(/\$\s*12\.50/);
    expect(m('EV is $0.4 \\times 12.5 - 5 = 0$.')).toContain('katex');
    expect(m('fair odds are $7:1$.')).toContain('katex');
    expect(plain(m('a $5 bet and a $10 bet'))).toContain('$5 bet and a $10 bet');
    expect(m('$x$ and $y$')).toContain('katex');
    expect(plain(m('costs $3 per $x$ unit'))).toContain('$3');
    expect(plain(m('price $\\$1.25$ per share'))).toContain('$1.25');
    // 3.3.12: a list of numbers between dollars is maths; money lists stay money
    expect(renderMd('Weights $1, 3, 9, 27$ on both pans')).toContain('katex');
    expect(plain(renderMd('Weights $1, 3, 9, 27$ on both pans'))).not.toContain('$');
    expect(plain(renderMd('pay $5, then $7 more'))).toContain('$5, then $7');
  });
});
