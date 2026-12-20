import { describe, expect, it } from 'vitest';
import { gammaPnl } from '../src/lib/derivgen';

describe('gamma P&L question (46_opsiyon_mm)', () => {
  it('states unit and multiplier, gives 1,250 for 1000 options, gamma 0.1, ±5 move, and is not called total P&L', () => {
    const seq = [0.1, 1000, 5]; let i = 0;
    const q = gammaPnl((<T,>(_a: T[]) => seq[i++] as unknown as T));
    expect(q.ans).toBe(1250);
    expect(q.q[0]).toMatch(/multiplier 1/); expect(q.q[0]).toMatch(/dollars/); expect(q.q[0]).toMatch(/not the total P&L/);
    expect(q.q[1]).toMatch(/çarpanı 1/); expect(q.q[1]).toMatch(/toplam K\/Z değildir/);
  });
});
