import { describe, expect, it } from 'vitest';
import { findLessonFor } from '../src/library/Courses';

describe('teaser tool → course paragraph', () => {
  it('links probability tools to the probability course only', () => {
    expect(findLessonFor({ key: 'totalprob', name: 'Law of total probability', fam: 'Probability' })?.title).toBe('Conditional Probability');
    expect(findLessonFor({ key: 'comb', name: 'Combinations', fam: 'Counting' })?.title).toBe('Combinatorics in Probability');
  });
  it('matches whole words in the family course (worst case → game theory)', () => {
    expect(findLessonFor({ key: 'extreme', name: 'Extreme / worst case', fam: 'Strategy and logic' })?.title).toBe('Game Theory');
  });
  it('gives no link rather than a wrong one', () => {
    expect(findLessonFor({ key: 'indep', name: 'Independence', fam: 'Probability' })).toBeNull();
    expect(findLessonFor({ key: 'invariant', name: 'Invariant', fam: 'Invariants and symmetry' })).toBeNull();
  });
});
