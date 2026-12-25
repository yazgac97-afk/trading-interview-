// 8.15: mathematics explained so that someone who has never seen it understands it.
// One rule for every math button: numbers first, letters after, one move per step, the same example from start to finish.
// And every button answers ONE question, so it is clear which one to press.

/** The buttons that explain mathematics. Their answers follow PLAIN_MATH and mathLength(). */
export const MATH_TOOLS = new Set(['mathexplain', 'symbols', 'logic', 'decompose', 'narrate', 'example', 'dissect', 'dissectex', 'dissectder', 'payoff', 'keyformulas', 'memorize'])
/** Answers saved in the old style are not shown again for these buttons. */
export const MATH_STYLE = 'plain1'

export const PLAIN_MATH = `HOW TO EXPLAIN (for this answer these rules come before the general writing rules wherever the two differ):
- The reader is intelligent but sees this for the first time. Do not assume that a word, a symbol or a step is known. If you need a technical word, say what it means in everyday words in the same sentence.
- NUMBERS FIRST, LETTERS AFTER. Begin with a small everyday situation and round numbers. Do the whole calculation with those numbers. Only then show the formula, as the same calculation written with letters.
- ONE example from start to finish: the same situation and the same numbers in every section. Use the text's own numbers when they are small and easy; otherwise choose easy ones.
- ONE move per step. Write every step exactly like this, with a blank line between the parts:

**Step 1 · what we do, in a few plain words**

One short sentence: why we do it.

$$ the calculation with the numbers = its result $$

One short sentence: what this number means in the situation.

- Never skip a step. If two things change between two lines, make two steps. Never write "clearly", "obviously", "it follows that" or "simply".
- Short sentences, about 15 words, one idea each. Talk to the reader: "you flip a coin 10 times".
- Saying a thing once in numbers and once in words is wanted here. Apart from that, do not repeat yourself.
- Give every result its unit, and round it so it can be read at a glance ($0.158 \\approx 0.16$). Decimal point, never a decimal comma.
- Tables have at most 3 columns and short cells. No table before the first calculation.
- One new formula at a time, each displayed on its own line. If a formula is long, label its pieces with \\underbrace{…}_{\\text{…}}, 1–3 plain words each.
- Translate the headings, "Step" and the labels into the answer language. Keep the book's symbols.
- If an image is attached, read the formulas from the image (the text of a PDF garbles mathematics).
- If there are several formulas, treat the most important one like this in full. For each of the others: one sentence on what it is for, and one line with numbers.`

const TURN = `### Your turn
One question of the same kind with other easy numbers. Then the answer, worked in the same steps, inside:
<details><summary>Answer</summary>

…

</details>`

const T = {
  mathexplain: what => `Explain the mathematics in ${what} from zero. The question to answer: WHAT DOES THIS MEAN?

### What is it about?
Two or three sentences: the everyday question it answers, inside the situation you will use. No symbols yet.

### With numbers
The whole calculation, step by step.

### The same with letters
The formula. Then a table: | Letter | In our example | In plain words |

### Read it as a sentence
The formula as one ordinary sentence.

### Why is it true?
The reason in everyday words. If the text derives it, show the derivation, changing one thing per line and saying what changed.

### What if…?
Change ONE number of the example, calculate again in one line, and say why the result went up or down.

### Careful
The one mistake people really make here, shown with our numbers.

${TURN}`,

  symbols: what => `The question to answer: WHAT IS EACH OF THESE LETTERS? List ONLY the symbols and notation that actually appear in ${what}. Do not add any symbol that is not written there; list each one once, in the order it first appears.

| Symbol | Say it like this | In plain words, with an example value |
|---|---|---|
Symbol in LaTeX ($…$). The third column says what it is HERE in words a beginner knows, then "e.g." and a value (for example: how many times you flip the coin, e.g. 10). If the text does not define it, give the usual meaning and add "(usual meaning)".

Then:
**Put together:** the main formula of the passage read as one ordinary sentence, first in words, then with the example values.
**Remember it by:** one short line for each symbol that is easy to forget (what the letter stands for, or a picture).
**Easy to mix up:** one to three short lines on symbols here that look alike. Leave this out if there are none.`,

  logic: what => `The question to answer: WHY DOES THE FORMULA LOOK LIKE THIS? Take the formula(s) that actually appear in ${what} and build them up in front of the reader, starting from nothing.

### The question
What we want to know, in the everyday situation with its numbers.

### Build it piece by piece
Start with the simplest thing anyone would try. Say with our numbers what is still wrong with it. Add ONE piece that repairs exactly that. Repeat until the formula of the text stands there. Write each addition as a step: what is missing, the new piece in LaTeX, the number we have so far.

### The finished formula
The formula with every piece labelled by \\underbrace.

### Why this shape?
One line for each unusual thing in it (why a square root, why a minus, why divided by this, why squared, why this exponent), each with the reason in plain words.

### In one sentence
What the whole formula says.`,

  decompose: what => `The question to answer: WHAT DOES EACH PIECE DO TO THE RESULT? Take the formula(s) in ${what}.

### The formula with our numbers
The situation in one sentence, the formula, and the same formula with the numbers in place and its result.

### One piece at a time
For each piece, most important first:
**$piece$ = its value** · what it is in plain words.
**Make it bigger:** change only this piece, calculate again in one line, and say: the result goes from … to …, because …

### Which one matters most?
One sentence: the piece that moves the result most in our example.

### Extreme cases
Set one piece to 0, then one piece to something huge. What comes out, and does that make sense?`,

  narrate: what => `The question to answer: HOW DO I READ THIS LIKE A SENTENCE? Take the formula(s) in ${what}.

### Say it out loud
The formula exactly as you would say it to someone on the phone.

### What it tells you
Its meaning in two plain sentences, inside an everyday situation with numbers.

### Try it with numbers
At most four steps.

### Why can we trust it?
The reason in everyday words. If a short derivation helps, change one thing per line and say what changed.

### When does it not work?
The conditions it needs, each with a tiny example where it fails.`,

  example: what => `The question to answer: HOW DO I DO IT WITH NUMBERS? Make one worked example for the formula or method in ${what}.

### The situation
Two sentences. Then the numbers we start with: | What | Value | Symbol |

### Step by step
One move per step, no arithmetic left out.

### The answer
$$\\boxed{…}$$ with its unit, and what you would now do or say with it.

### Does it make sense?
A rough estimate in your head that lands near the answer. If it does not, find the error and correct the example before you answer.

### If one number changes
Change one number, calculate again in one line, and say why the result moved that way.

${TURN}`,

  dissect: what => `The question to answer: WHICH PIECE IS WHAT? Take every important formula in ${what} apart so it can be read from left to right.

For EACH formula, in the order of the book:
## <N> · <its name> <(equation number) if any>
$$ the formula exactly as in the book $$

### With labels
The same formula, every piece labelled underneath in plain words with \\underbrace{…}_{\\text{…}}. If a piece is itself complicated, label it in a second line.

### With numbers
The same formula once more, a number in the place of every letter, each labelled with its letter by \\underbrace{…}_{\\text{…}}. Then the calculation, one move per step.

### From left to right
A numbered list in the order the formula is written: $piece$, what it is in plain words, its value in our example, why it has to be there.

### What it does
One ordinary sentence.`,

  dissectex: what => `The question to answer: WHERE DOES EVERY NUMBER COME FROM? Go through the worked example in ${what}. If there is none, make one small example from the content.

## The question
What is asked, in one plain sentence.

## The numbers we start with
| What | Value | Symbol |

## Step by step
One move per step. Before each calculation: the formula in letters, then the same formula with the numbers, every number labelled with where it comes from by \\underbrace{…}_{\\text{…}}.

## The answer
$$\\boxed{…}$$ with its unit, what it means, and what you would do with it.

## Check it
One quick check another way, and the most common slip in this calculation.

${TURN.replace('###', '##')}`,

  dissectder: what => `The question to answer: HOW DO WE GET FROM ONE LINE TO THE NEXT? Go through the derivation or proof in ${what} so that no line feels like magic.

## Where we start and where we want to get
The starting line and the final line, each with one plain sentence.

## Line by line
Every step changes ONE thing:
**Step 1 · what changes, in a few plain words**
The line before and the line after, in LaTeX, the changed part marked with \\underbrace{…}_{\\text{…}}.
**Allowed because:** the rule, first in plain words, then its name.
**Check with numbers:** put the same easy numbers into both lines. Both give the same value: show it.
Fill in every line the book leaves out and mark it "(left out in the book)".

## The idea in one sentence
What the derivation really does.

## What it needs
The assumptions, each with one line on what goes wrong without it.`,

  payoff: (what, pic) => `The question to answer: HOW MUCH DO I GAIN OR LOSE, AND WHEN? Take the position, product or strategy in ${what}.

## The deal in plain words
What you buy, what you sell, what you pay today. Say what each instrument does in everyday words.

## Three endings
The price ends low, near the middle, and high. For each ending calculate step by step what every leg pays and what is left after the cost, with real numbers.

## All endings in one table
| Price at the end | Paid by the legs | You gain or lose |
Five to seven rows, including every kink.

## The numbers to know
Break-even, largest gain, largest loss, and the view it expresses, one plain line each.

## The same with letters
The payoff of each leg and the total in LaTeX, every piece labelled with \\underbrace{…}_{\\text{…}}, the total split by region of $S_T$ with \\begin{cases}…\\end{cases}.

## The picture
${pic}`,
}

/** The request of a math button, or null when the button is not one of them. where = place in the book; pic = drawing rules (payoff). */
export function plainTask(id, what, { where = '', pic = '' } = {}) {
  if (!T[id]) return null
  return `${T[id](what, pic)}\n${where ? `\nWhere this is in the book: ${where}\n` : ''}\n${PLAIN_MATH}`
}

/** S / M / L / XL for the math buttons: the example stays in every length. */
export function mathLength(len) {
  return {
    short: 'LENGTH: SHORT. Only this: the situation in one sentence, the calculation with numbers in at most 4 steps, the formula, and the formula read as one sentence. No table, no other section.',
    medium: 'LENGTH: MEDIUM. All sections above, each as short as clarity allows.',
    long: 'LENGTH: LONG. All sections above, then a second worked example that is a little harder and closer to real use, and two more questions under "Your turn".',
    xl: 'LENGTH: EXTRA LONG. Give EVERY formula of the text the full treatment above, one after another, each with its own small example. Leave out no formula, number or table of the text.',
  }[len] || ''
}

/** Two follow-ups under every answer that contains mathematics. */
export const AGAIN = {
  simpler: `I still do not understand it. Explain the same thing again, much simpler: another everyday situation, smaller whole numbers, at most 4 steps, and the formula only at the very end. Do not reuse the wording of the answer above.\n\n${PLAIN_MATH}`,
  another: `Give me one more worked example of exactly this, with a different everyday situation and other easy numbers. Then one question for me, with its answer inside <details><summary>Answer</summary>\n\n…\n\n</details>.\n\n${PLAIN_MATH}`,
}

/** Does a passage contain mathematics? (Then the ordinary Explain button also puts numbers first.) */
export const hasMath = s => /[=≈≠≤≥∑∏∫√∂±∞]|\\(frac|sum|int|sqrt|mathbb)|\$[^$\n]+\$|[\u{1D400}-\u{1D7FF}]|\b(Var|Cov|E|P)\s?[([]/u.test(String(s || ''))
