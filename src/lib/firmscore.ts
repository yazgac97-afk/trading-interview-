// Firm-test scoring, kept apart from the screens so the engine and the display can be tested separately.
// A question is right, wrong or blank; blank never counts as wrong and an invalid draft never counts as right.
export interface Tally { right: number; wrong: number; blank: number; score: number }
export function tally(oks: (boolean | null)[], rule: { right: number; wrong: number; blank?: number }): Tally {
  let right = 0, wrong = 0, blank = 0;
  for (const ok of oks) { if (ok === true) right++; else if (ok === false) wrong++; else blank++; }
  return { right, wrong, blank, score: right * rule.right + wrong * rule.wrong + blank * (rule.blank ?? 0) };
}
/** "+1 per right · −1 per wrong · 0 per blank", written as words so it can never render as a fraction. */
export function ruleText(rule: { right: number; wrong: number }, tr: boolean): string {
  const sg = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${Math.abs(x)}` : '0');
  return tr ? `doğru ${sg(rule.right)} · yanlış ${sg(rule.wrong)} · boş 0` : `right ${sg(rule.right)} · wrong ${sg(rule.wrong)} · blank 0`;
}
