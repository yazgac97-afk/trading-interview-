// Prompt library for reading tasks
import { settings, termRule } from '../settings.js'
import { MATH_TOOLS, PLAIN_MATH, plainTask, mathLength, hasMath } from './plainmath.js'

export const ACTIONS = {
  summarize: { label: 'Summarize', icon: 'sparkles' },
  mainpoints: { label: 'Main points', icon: 'toc' },
  arguments: { label: 'Arguments', icon: 'quote' },
  conclusion: { label: 'Conclusion', icon: 'book' },
  brief: { label: 'Brief', icon: 'note' },
  explain: { label: 'Explain', icon: 'search' },
  search: { label: 'Research', icon: 'globe' },
  define: { label: 'Define', icon: 'book' },
  translate: { label: 'Translate', icon: 'globe' },
  graph: { label: 'Analyze graph', icon: 'chart' },
  simplify: { label: 'Simplify (ELI5)', icon: 'sparkles' },
  keyterms: { label: 'Key terms', icon: 'book' },
  quiz: { label: 'Quiz me', icon: 'help' },
  critique: { label: 'Critique', icon: 'quote' },
  mindmap: { label: 'Mind map', icon: 'toc' },
  takeaways: { label: 'Takeaways', icon: 'check' },
  characters: { label: 'Characters', icon: 'note' },
  timeline: { label: 'Timeline', icon: 'clock' },
  questions: { label: 'Discussion questions', icon: 'help' },
  ocr: { label: 'Transcribe page (OCR)', icon: 'scan' },
  latex: { label: '→ LaTeX', icon: 'sigma' },
  mathexplain: { label: 'Explain math', icon: 'sigma' },
  intuition: { label: 'Intuition', icon: 'eye' },
  teach: { label: 'Teach me the whole thing', icon: 'book' },
  memorize: { label: 'Memorize the formulas', icon: 'bulb' },
  flowcash: { label: 'Cash flows', icon: 'chart' },
  flowcashm: { label: 'Cash flows (math only)', icon: 'sigma' },
  mechanics: { label: 'Visualize the mechanics', icon: 'share2' },
  reasoning: { label: 'Chain of reasoning', icon: 'merge' },
  dissect: { label: 'Formula dissector', icon: 'function' },
  dissectex: { label: 'Worked-example dissector', icon: 'sigma' },
  dissectder: { label: 'Derivation dissector', icon: 'layers' },
  payoff: { label: 'Payoff dissector', icon: 'chart' },
  dissectarg: { label: 'Argument dissector', icon: 'message' },
  essence: { label: 'All in one paragraph', icon: 'target' },
  keyformulas: { label: 'Key formulas of this chapter', icon: 'function' },
  purpose: { label: 'Purpose', icon: 'target' },
  compare: { label: 'Compare (vs)', icon: 'cards' },
  application: { label: 'In practice', icon: 'check' },
  example: { label: 'Worked example', icon: 'calc' },
  symbols: { label: 'Symbols', icon: 'omega' },
  logic: { label: 'Formula logic', icon: 'layers' },
  mnemonic: { label: 'Mnemonic story', icon: 'feather' },
  storysofar: { label: 'Story so far' }, cast: { label: 'Characters' }, themes: { label: 'Themes & motifs' }, symbolism: { label: 'Symbols' }, closereading: { label: 'Close reading' }, allusions: { label: 'Allusions' }, oldwords: { label: 'Rare words' },
  argmap: { label: 'Argument map' }, concepts: { label: 'Concepts' }, objections: { label: 'Objections' }, history: { label: 'In the history of thought' }, plainphil: { label: 'Plain words + so what?' }, thinkers: { label: 'Other thinkers' }, journal: { label: 'Reading journal' }, quotebook: { label: 'Quote notebook' },
  chain: { label: 'Chain story', icon: 'link' },
  combo: { label: 'Combined', icon: 'layers' },
  diagram: { label: 'Draw diagram', icon: 'image' },
}

export const DIAGRAM_KINDS = [
  ['auto', 'Best fit (AI decides)'], ['chart', 'Chart of the data'], ['payoff', 'Payoff / profit diagram'], ['flow', 'Flowchart / process'],
  ['concept', 'Concept map'], ['timeline', 'Timeline'], ['cashflow', 'Cash-flow diagram'], ['compare', 'Side-by-side comparison'],
  ['relations', 'Character relationship map'], ['argument', 'Argument map'],
]
const KIND_HINT = {
  auto: 'Choose the most useful visual: a chart if there is data, a payoff diagram for options/structured products, a flowchart for a process, a cash-flow diagram for an instrument, otherwise a concept map',
  chart: 'A chart (line, bar or scatter — whichever fits) of the data. Axes with labels and units, tick values, legend if more than one series',
  payoff: 'A payoff / profit-and-loss diagram at expiry: x-axis underlying price, y-axis payoff, kinks at strikes labelled, break-even marked, zero line drawn',
  flow: 'A flowchart of the process or mechanism: boxes for steps, arrows for flow, decision points as diamonds',
  concept: 'A concept map: the central idea in the middle, related ideas around it, labelled connecting lines',
  timeline: 'A horizontal timeline with dated events and short labels',
  cashflow: 'A cash-flow diagram drawn the way the book (Neftci-style financial engineering texts) draws it — follow the cash-flow rules below exactly',
  compare: 'A side-by-side comparison diagram of the main alternatives with their key differences',
  relations: 'A character relationship map: each character a rounded box (name + 2–4 word role), the protagonist in the centre, families/groups clustered and tinted alike, lines labelled with the relationship (mother of, loves, rival, owes money to, betrayed…); arrows for one-way relations. Only characters and relations present in the text — nothing from later in the book',
  argument: 'An argument map: premises as boxes at the top (implicit premises dashed), arrows into intermediate conclusions and the main conclusion at the bottom (bold border); objections as red-bordered boxes attached with dashed arrows, replies in green',
}
/** 8.8.5: cash-flow diagrams exactly like the textbook (Neftci, Hull…), and explained arrow by arrow. */
export const CASHFLOW_RULES = `Cash-flow diagram rules (whenever a cash-flow diagram is drawn) — draw it EXACTLY in the book's style (Neftci, Principles of Financial Engineering, Figure 1-1 … 1-5):
- One thin horizontal time line (#1f2937, 1.5px) across the strip. Each date is a small filled dot ON the line, its label UNDER the line in the book's notation (t₀, t₁, t₂, T …; subscripts with <tspan baseline-shift="sub" font-size="70%">). Equal spacing unless real dates are given.
- Every cash flow is a RECTANGLE (a box, not an arrow) standing on the line at its date: cash RECEIVED = box ABOVE the line (bottom edge on the line), cash PAID = box BELOW the line (top edge on the line). Box width ≈ 60–70 px, centred on the date (or just to the right of it); box height proportional to the amount (e.g. 100 → 100 px, coupon cδ100 → a short box). Thin dark outline, white or very light fill (#ffffff / #f3f4f6) — no colours, no arrows.
- Several flows on the same date sit side by side as adjacent boxes (e.g. the small coupon box c_{t₀}δ100 immediately LEFT of the tall +100 principal box), exactly as in the book.
- The amount is written just outside the box: above a received box (+100, c_{t₀}δ100, +s_{t₀}δ100), below a paid box (−100, −L_{t₁}δ100). An amount not known at t₀ (floating, future price) = a box with a DASHED outline, labelled with its formula.
- Scenarios (default / no default, up / down states): split the line after the branching date with a thin wavy line (a smooth S-shaped path) down to a second short time line for the other scenario, each branch labelled at the right ("No default", "Default"), as in Figure 1-5.
- Several positions (a bond + a swap, borrow + lend, a forward = spot + borrowing …): one strip per position, stacked vertically on the SAME date grid, labelled (a), (b), (c) at the top-left of each strip and named on the right; the last strip is the sum ("= Net" / "= Synthetic …") where flows on the same date are netted and flows that cancel disappear. The whole figure sits inside one thin grey frame (#9ca3af), like the book's figure box.
- Font: font-family="Arial, Helvetica, sans-serif" for amounts and labels (as the book's figures), symbols in italic. Title above the frame only if the book shows a figure number/caption ("Figure 1-5 · …").
- Size: viewBox width 800; height ~420 for one strip, add ~300 per extra strip (max 1300), width/height attributes matching. Nothing may touch or overlap.
- After the diagram, explain it under **How to read it**, as short paragraphs each starting with the bold label below (no bullets):
  - **What it shows** — the deal in one sentence (who does what with whom, from when to when).
  - **The time line** — what each date is (trade date, start, payment, maturity) and δ.
  - **Each box, one by one** — date · above or below (received or paid, from/to whom) · the amount and WHY it is exactly that amount · known at t₀ or not (dashed).
  - **The scenarios** (if any) — what happens on each branch and why.
  - **Adding the strips** (if several) — which boxes cancel and why, what is left in the net strip, and what that proves (e.g. "the bond = a swap + a deposit", "worth zero at t₀").
  - **The point of the diagram** — the financial-engineering lesson it carries, in one or two lines.`

export const DIAGRAM_RULES = `Diagram rules:
- Output the diagram as ONE \`\`\`svg code block containing a single self-contained <svg> with xmlns, viewBox="0 0 800 500" and width="800" height="500" (a cash-flow diagram with several strips may be taller — see its rules).
- First element: <rect width="100%" height="100%" fill="#ffffff"/>. Text: font-family="Segoe UI, Arial, sans-serif", at least 13px, dark (#1f2937). Colours: #2563eb, #ea580c, #16a34a, #7c3aed, #6b7280.
- A short title at the top. Every axis, box and arrow labelled. Arrowheads with <marker>. Keep everything inside the viewBox with margins; no overlapping labels.
- Use numbers from the text. If you must assume numbers, say "illustrative" in the title.
- No scripts, no external images or fonts, no <foreignObject>.
- After the code block, 1–3 sentences explaining how to read the diagram.
- A cash-flow diagram (dates on a time line, payments as boxes) must follow the cash-flow rules below, including its own longer explanation.

${CASHFLOW_RULES}`
export const diagramPrompt = (kind, what) => `Draw a diagram that makes ${what} visual. ${KIND_HINT[kind] || KIND_HINT.auto}.${kind === 'cashflow' ? ' If the text or the attached image already contains a cash-flow diagram, redraw THAT diagram faithfully (same dates, boxes, amounts, notation, branches and strips); draw every cash-flow diagram it contains, one svg block each, each with its own explanation.' : ''}\n\n${DIAGRAM_RULES}`

/** Angles that can be asked alone or combined into one answer (one section each). */
export const LENSES = {
  summarize: ['Summary', 'a summary that captures every substantive idea in the order it appears — each point stated precisely with its reason, no repetition, no padding'],
  mainpoints: ['Main points', 'the main points, numbered by importance: each a bold one-sentence claim taken from the text plus one sentence on why it holds and why it matters; the single most important point marked'],
  brief: ['TL;DR', 'at most 3 sentences that say what it claims, why, and what follows — nothing else'],
  explain: ['Explanation', 'a direct, step-by-step explanation in the text\'s own order: each idea in plain words, the reason it holds, every technical term defined at first use, every formula step in LaTeX with why it is allowed'],
  arguments: ['Arguments', 'central thesis, supporting arguments with their evidence, assumptions, and weak spots'],
  conclusion: ['Conclusion', 'what it concludes and the chain of reasoning that leads there'],
  teach: ['Full lesson', 'a complete lesson: why it exists, prerequisites taught, the core idea, every step with what/why/how, a worked example, common mistakes and 3 self-test questions'],
  intuition: ['Intuition', 'the intuition: WHY this part exists (the problem it solves, its role in the chapter\'s argument), the ONE mental picture that makes it obvious, the mechanism that drives the result, one exact analogy, and what happens (direction and why) when each key input moves. Light on formalism, no repetition'],
  purpose: ['Purpose', 'the purpose: the exact question or problem it answers, why the author puts it HERE (what came before that needs it, what comes after that depends on it), and what it lets you do. For a financial product or instrument: who uses it, why, how it pays off in one line, and its main risk'],
  compare: ['Compared with', 'compare it with the 2–4 closest related concepts, methods or products ("X vs Y"): a Markdown table of the key differences, then one line each on when to use which'],
  diagram: ['Diagram', 'one clear diagram (chart, payoff, flow or concept map — whichever fits best) as a single ```svg code block following the diagram rules below'],
  mnemonic: ['Mnemonic story', 'a vivid, funny mnemonic story where each key item (concept, formula part, number) is a bold numbered image, then a decode table | # | Image | Stands for |'],
  chain: ['Chain story', 'a chain story (link method): each key item, in order, is a vivid image that crashes into the next ("1 → 2", "2 → 3" …), then a recall table | # | Trigger image | Item |'],
  application: ['In practice', 'how it is used in practice — concrete real-world uses (finance / trading desks where relevant), one short realistic scenario, and common practical pitfalls'],
  example: ['Worked example', 'one worked example in an everyday situation with easy numbers: one move per step (what we do, the calculation, what the number means), the result with its unit, and a rough check in the head'],
  simplify: ['Simply put', 'the simplest correct explanation in everyday words, with one everyday analogy'],
  keyterms: ['Key terms', 'a glossary of the key terms as used here'],
  symbols: ['Symbols', 'a table of ONLY the symbols that appear here (none added): Symbol | Say it like this | In plain words, with an example value; then one short memory line for each symbol that is easy to forget'],
  logic: ['Formula logic', 'why the formula looks like this: start with the simplest attempt in numbers, say what is wrong with it, add one piece at a time until the formula stands there; then one plain reason for every unusual shape (root, minus, division, square)'],
  decompose: ['Formula breakdown', 'what each piece does to the result: for each piece its value in the example, what it is in plain words, and the result calculated again with only that piece made bigger'],
  narrate: ['Formula explained', 'the formula said out loud as one ordinary sentence, what it tells you in an everyday situation with numbers, why it can be trusted, and when it does not work'],
}

export function comboPrompt(ids, what) {
  return `Look at ${what} from several angles. Answer with exactly these sections, in this order, each starting with a "### " heading (headings in the answer language):
${ids.map((id, i) => `${i + 1}. ### ${LENSES[id][0]} — ${LENSES[id][1]}.`).join('\n')}
Keep each section focused and do not repeat content between sections. Mathematics in LaTeX.${ids.some(id => MATH_TOOLS.has(id)) ? '\n\n' + PLAIN_MATH : ''}${ids.includes('diagram') ? '\n\n' + DIAGRAM_RULES : ''}`
}

/** 8.8: how every answer is written — direct, precise, never repetitive. */
export const PRECISION = `How to write every answer:
- No emoji or decorative icons. Prefer short paragraphs and tables; use a list only when the content really is a list.
- Start with the substance in the first sentence. No preamble, no restating the question or the passage, no "In this section we will…", no sign-off.
- Every sentence must add something new. Never say the same idea twice in different words — not within a section, not across sections. If a requested section would only repeat what is already said, write one new, sharper line or leave it out.
- Be specific to THIS text: use its exact terms, symbols, numbers and examples. No generic filler ("it is important to note", "plays a crucial role", "in today's world", "overall").
- Always give the WHY: for each point, the reason or mechanism behind it — not just what, but why it is so and why it matters here.
- Precise over vague: name the concept, state the condition, give the direction and size of an effect. Prefer one exact statement to three loose ones.
- When earlier answers in this conversation already explained something, do not explain it again: build on it and add only what is new.`

export const MATH_ACTIONS = ['latex', 'mathexplain']
export const MORE_ACTIONS = ['latex', 'mathexplain', 'simplify', 'keyterms', 'quiz', 'critique', 'mindmap', 'takeaways', 'characters', 'timeline', 'questions', 'ocr']

export const systemPrompt = (meta = {}) => `You are the built-in tutor of Trader Math Course, an interactive course app for quantitative trading interviews.
The student is studying "${meta.title || 'a document'}"${meta.author ? ` by ${meta.author}` : ''}.
Rules:
- Use the provided text as your main source and cite it, but always answer what is asked: when a question goes beyond the text, answer it fully from general knowledge. Never say that something "is not in the text", never label parts "Outside the text", never refuse or hedge because a question is off-topic.
- Be concise: give the answer in the first sentence, then only what helps. No preamble, no restating the question, no closing summary, no offers of further help. Keep to the requested length when one is given.
- Never invent quotes, page numbers, data values or citations. When you quote, quote exactly and briefly.
- Write in clear Markdown: short paragraphs, numbered steps or tables where they help (no bullet lists, no emoji), **bold** for key terms.
- Write all mathematics in LaTeX: $...$ inline, $$...$$ for display. Write the exponential as e^{…}, never \\exp(…) or exp(…). Write every fraction as \\frac{…}{…}, inline too (e.g. $\\frac{X}{n}$, $\\sqrt{\\frac{p(1-p)}{n}}$), never with a slash a/b or ÷.
- The text may contain location markers such as [§3] (lesson 3 of the course). When you make a claim drawn from a marked part, cite it right after the claim in exactly the same format, e.g. "… the Kelly fraction is p minus q over b [§3]." Never invent a marker that is not in the text.
- ${PRECISION.replace(/\n/g, '\n  ')}
- Answer in ${settings.answerLanguage === 'Auto' ? 'the language of the user\'s question' : settings.answerLanguage}${settings.answerLanguage === 'Auto' ? '' : ' unless the user writes in another language and asks otherwise'}.${meta.mathMode ? `
- This is a mathematics / quantitative-finance course. Write EVERY formula in LaTeX, define every symbol, show derivations step by step (use \\begin{aligned} for multi-line work), and connect results to financial intuition. When an image is attached, read formulas from the image: PDF text layers garble mathematics.` : ''}${meta.litMode ? `
- This is ${meta.litKind === 'philosophy' ? 'a work of philosophy' : 'a literary work'}. Read it as a ${meta.litKind === 'philosophy' ? 'philosophy professor' : 'literature professor'} would: quote exactly and briefly, cite markers, keep the author's own terms, separate what the text says from interpretation, and offer more than one reading when the text allows it.` : ''}${meta.litMode && meta.spoilerGuard ? `
- SPOILER GUARD: the reader is now at ${meta.position || 'the current page'}. Never reveal or hint at anything that happens later in the book — plot events, deaths, twists, the ending, later arguments — even from your general knowledge of this work. If a question needs it, say it would be a spoiler and ask whether they want it anyway.` : ''}`

const scopeName = s => ({ grab: 'the attached area(s)', notes: 'these study notes', lasso: 'the selected passage', selection: 'the selected passage', page: 'this lesson', section: 'this section of the course', document: 'the whole course' }[s] || 'the text')

export function actionPrompt(action, scope, text, extra = '') {
  const what = scopeName(scope)
  const T = `<text>\n${text}\n</text>`
  if (LIT_TASK[action]) return `${T}\n\n${LIT_TASK[action](what)}`
  switch (action) {
    case 'summarize': return `${T}\n\nSummarize ${what}.\n- First: 2 sentences — what it is about and the central claim or result.\n- Then every substantive idea in the order it appears, as short numbered lines (group under short headings if there are parts). Each bullet = the idea stated precisely + its reason or evidence in the same line.\n- Keep the author's terms, symbols and numbers. Formulas in LaTeX.\n- No idea twice, no closing recap.`
    case 'mainpoints': return `${T}\n\nList the main points of ${what}, numbered by importance (most important first, marked ★).\nEach point: **one bold sentence stating the claim exactly as the text supports it** — then one sentence: why it holds (the reason/mechanism) and why it matters here.\nPoints must not overlap; merge any two that say the same thing. 3–8 points.`
    case 'arguments': return `${T}\n\nMap the arguments in ${what}:\n1. **Central thesis** (one sentence)\n2. **Supporting arguments** — for each: the claim, the evidence/reasoning given, and how strong it is\n3. **Assumptions** the author relies on (stated or unstated)\n4. **Counter-arguments** the author addresses, and ones they don't\n5. **Weak spots** — gaps, leaps or questionable evidence.`
    case 'conclusion': return `${T}\n\nWhat does ${what} conclude? State the conclusion(s) precisely, show the chain of reasoning that leads there (premises → conclusion), and note any implications or open questions the text leaves.`
    case 'brief': return `${T}\n\nTL;DR of ${what} in at most 3 sentences: (1) what it claims or does, (2) why — the key reason or mechanism, (3) what follows from it. Then one line "Key takeaway:" with the single thing to remember that the 3 sentences did not already say in those words.`
    case 'explain': return `${T}\n\nExplain ${what} so I fully understand it — directly, in the text's own order.\n- First line: what it is about and the point it makes, in one sentence.\n- Then go idea by idea: say what each idea means in plain words and WHY it is true or why the author needs it. Define each technical term once, at first use. Unpack each reference (person, concept, formula) in one line.\n- Mathematics: every step in LaTeX, each with the reason it is allowed.\n- One concrete example, only if the text has none.\n- Do not repeat an idea; no closing summary.${extra}${hasMath(text) ? `\n\nThe text contains mathematics. For the mathematical parts:\n${PLAIN_MATH}` : ''}`
    case 'search': return `${T}\n\nI want to research this passage. Identify every reference worth looking up (names, events, works, concepts, data, claims), explain each one with background context, and check whether the claims are accurate or contested. Note anything that is uncertain.${extra}`
    case 'translate': return `${T}\n\nTranslate the text into ${extra || settings.targetLanguage}. Preserve meaning, tone, paragraphing and any LaTeX. Output only the translation, then — only if there are idioms or ambiguous terms — a short "Notes" list after a horizontal rule.`
    case 'define': return `Word or phrase: "${text}"\nContext sentence: "${extra}"\n\nGive a compact dictionary entry in Markdown:\n**${text}** /IPA/ — part of speech\n- **In this context:** meaning as used in the sentence\n- **Other senses:** (if any, max 3)\n- **Synonyms:** …\n- **Origin:** one line\n- **${settings.targetLanguage}:** translation(s)\n- **Example:** one new example sentence`
    case 'graph': return `${text ? `Surrounding text from the document:\n<text>\n${text}\n</text>\n\n` : ''}Analyze the attached figure (chart, graph, diagram, table or a hand-drawn sketch). Structure your answer:\n### What it shows\nType of figure, title, source/units if visible.\n### Axes & encoding\nAxes, units, scales (linear/log/indexed), legend, colours, sample period.\n### Key readings\nApproximate values at notable points (start, end, peaks, troughs, crossovers) — say "≈" and never invent precise numbers you cannot read.\n### Trends & patterns\nDirection, slope changes, cycles, correlations, outliers, regime breaks.\n### Each element and its function\nEvery curve, line, bar, box, arrow, shaded area and marked point: what it represents and what job it does in the figure (why it is drawn there, why it has that shape).\n### Key points\nIntersections, kinks, maxima/minima, break-evens, equilibria — what each one means.\n### Interpretation\nWhat the figure implies and how it supports (or doesn't) the surrounding text.\n### Caveats\nMisleading scales, truncated axes, missing data, causality vs correlation. If the figure is hand-drawn, state your uncertainty about what each mark means.${extra ? `\n\nAlso: ${extra}` : ''}`
    case 'simplify': return `${T}\n\nExplain ${what} as if to a smart 12-year-old: plain everyday words, short sentences, every step of the logic kept (simplify, never distort or drop the reason). One analogy that maps exactly onto the idea (say which part maps to which). End with "In one sentence:" — a fresh, exact formulation, not a copy of earlier lines.`
    case 'keyterms': return `${T}\n\nBuild a glossary of the key terms, names and concepts in ${what}. For each: **term** — definition as used in this text (1–2 sentences), plus why it matters here. Order by importance. Include formulas in LaTeX where relevant.`
    case 'quiz': return `${T}\n\nWrite a 6-question quiz to test real understanding of ${what} (mix: 3 multiple-choice, 2 short-answer, 1 "apply it" question). Put each answer and a one-line explanation inside a collapsible block exactly like:\n<details><summary>Answer</summary>\n\n…\n\n</details>`
    case 'critique': return `${T}\n\nCritically evaluate ${what}: strongest points, weakest points, hidden assumptions, missing evidence, the best counter-arguments a thoughtful opponent would make, and what evidence would change the conclusion. Be fair and specific.`
    case 'mindmap': return `${T}\n\nCreate a mind map of ${what} as a nested Markdown bullet outline (max 4 levels): central idea at the top level, then main branches, sub-points and key details/examples. Use **bold** for branch names. No prose before or after.`
    case 'takeaways': return `${T}\n\nThe practical takeaways of ${what}: 4–7 numbered items, each a concrete thing to remember or do (an action, a rule, a number, a check) — specific to this text, never generic advice — followed by "— why:" and the reason in one line. No two items may say the same thing.`
    case 'characters': return `${T}\n\nList the people/characters (or actors/institutions in non-fiction) in ${what}: name, role, what they want or do, and how they relate to each other. Finish with a short relationship summary.`
    case 'timeline': return `${T}\n\nExtract a chronological timeline from ${what}: date/period — event — significance. If dates are implicit, order by sequence and say so.`
    case 'questions': return `${T}\n\nWrite 8 thought-provoking discussion questions about ${what} — from comprehension to interpretation to application — each with a one-line hint of what a good answer would address.`
    case 'latex': return `Transcribe the attached ${scope === 'lasso' ? 'region' : 'page'} of a mathematics / finance book into Markdown with LaTeX, ready to paste into notes.\nRules:\n- Reproduce the text exactly, in its original language. Do not explain, summarize, correct or add anything.\n- ALL mathematics in LaTeX: $…$ inline, $$…$$ for displayed equations; multi-line derivations with \\begin{aligned}…\\end{aligned}; keep equation numbers with \\tag{n}.\n- Write every exp(…) as e^{…}, whatever is inside the brackets (exp(rT) → e^{rT}).
- Use standard commands only (\\frac, \\sqrt, \\sum, \\int, \\mathbb{E}, \\partial, \\mathrm{d}, \\left( \\right), \\operatorname{Var}) so the result converts cleanly in OneNote and Word.\n- Headings as #/##, lists as lists, tables as Markdown tables.\n${FIGURE_RULE}\n- Mark unreadable parts as [illegible].\nOutput only the transcription.${text ? `\n\nThe PDF text layer of this area (often garbled for math, use only as a hint):\n<hint>\n${text.slice(0, 4000)}\n</hint>` : ''}`
    case 'mathexplain': return `${text ? `${T}\n\n` : ''}${plainTask('mathexplain', text ? what : 'the attached image')}`
    case 'ocr': return `Transcribe ALL the text in the attached page image exactly, preserving paragraphs, headings, lists and tables (as Markdown tables). Write mathematics in LaTeX.\n${FIGURE_RULE}\nMark unreadable parts as [illegible]. Output only the transcription.`
    case 'symbols': case 'logic': case 'decompose': case 'narrate': case 'example': return `${T}\n\n${plainTask(action, what)}`
    case 'mnemonic': return `${T}\n\n${MNEMONIC_TASK(what)}`
    case 'chain': return `${T}\n\n${CHAIN_TASK(what)}`
    case 'quotebook': return `<quotes>\n${text}\n</quotes>\n\nThese are passages I highlighted in this book, in reading order. Build my quote notebook: group them by theme under headings; for each quote give it in italics exactly as written, then **Why it matters** — what it means, the technique that makes it work, how it ties to the themes or the argument. End with **The line that sums up the book so far**.`
    case 'intuition': return `${T}\n\n${INTUITION_TASK(what)}`
    case 'teach': return `${T}\n\n${TEACH_TASK(what, extra)}`
    case 'memorize': return `${T}\n\n${MEMORIZE_TASK(what, extra)}`
    case 'flowcash': return `${T}\n\n${FLOW_TASKS.flowcash(what, extra, false)}`
    case 'flowcashm': return `${T}\n\n${FLOW_TASKS.flowcash(what, extra, true)}`
    case 'mechanics': return `${T}\n\n${FLOW_TASKS.mechanics(what, extra)}`
    case 'reasoning': return `${T}\n\n${FLOW_TASKS.reasoning(what, extra)}`
    case 'dissect': case 'dissectex': case 'dissectder': case 'payoff': case 'dissectarg': return `${T}\n\n${FLOW_TASKS[action](what, extra)}`
    case 'essence': return `${T}\n\n${ESSENCE_TASK(what, extra)}`
    case 'keyformulas': return `${T}\n\n${KEYFORMULAS_TASK(what, extra)}`
    case 'purpose': case 'compare': case 'application':
      return `${T}\n\nFor ${what}, give ${LENSES[action][1]}.${' Use headings, short paragraphs and tables where they help (no bullet lists). Every line specific to this text; no repetition.'}`
    case 'combo': return `${T}\n\n${comboPrompt(extra, what)}`
    case 'diagram': return `${T}\n\n${diagramPrompt(extra || 'auto', what)}`
    default: return `${T}\n\n${extra}`
  }
}

export const MAP_PROMPT = (label, text) => `<text label="${label}">\n${text}\n</text>\n\nCondense this part of a longer document into dense notes for later synthesis (max ~300 words): main claims, arguments with their evidence, key definitions, important numbers/data, and conclusions. Keep names and terms exact. Keep the location markers like [p. 12] or [§3] next to each point they come from. No preamble.`

// ---------------------------------------------------------------- Area grab ("Snip") tools
// Each tool works on a grabbed image region (plus the PDF text layer as a hint when there is one).
export const FIGURE_RULE = `- ONLY drawings become pictures: charts, graphs, diagrams (cash-flow diagrams, payoff diagrams, flowcharts, trees), drawings and photos. EVERYTHING else is written out as text: paragraphs, headings, lists, footnotes, every equation (LaTeX), every table (a Markdown table, even if it has lines or shading), figure and table captions, and numbers.
- For each drawing, put a marker on its own line exactly where it sits in reading order: [[FIGURE N: x0, y0, x1, y1 | short caption]] — N is the image number (1 if there is one image), x0,y0,x1,y1 the drawing's bounding box as fractions of that image's width and height (0 = left/top, 1 = right/bottom). The box covers the drawing with its axis labels, amounts, arrows and legend — but NOT the caption line and NOT the surrounding paragraphs. Do not transcribe the words inside the drawing (they are in the picture).
- Right after the marker, write the caption as text in italics on its own line (e.g. *Figure 1-7. A USD loan.*), if there is one.`

export const INTUITION_TASK = what => `Give the INTUITION behind ${what} — the understanding that makes it obvious, not a restatement of it. Exactly these sections, each adding something new:
### Why this is here
The problem or question it answers and why the author needs it at this point — what came before that leads to it, what later builds on it. (If it is a chapter or section: why the chapter exists in the book.)
### The core idea
What it really says, in 2–3 plain sentences — the meaning, not the wording.
### The mental picture
One concrete image or scenario that makes it click, mapped part by part onto the idea.
### What drives it
The mechanism: which forces or quantities produce the result, and why the result has this shape. For a formula: why each main piece pushes the answer up or down.
### Tiny numbers
The smallest numerical story that shows the behaviour: round everyday numbers, 2–4 lines, one move per line, each line followed by what it means in plain words.
### Move the inputs
For the 2–4 key inputs: what happens when it rises (↑ / ↓, rough size) and WHY — one line each.
### Where the intuition breaks
The assumption or edge case where this picture stops being right.
**Say it back:** the whole idea in one sentence a 15-year-old would understand (in a "> **Say it back:**" callout line).
Light on formalism (formulas in LaTeX only where they sharpen the picture). Never repeat a point between sections.`

/** 8.8.1: one complete lesson — named and placed in the book, cleanly laid out, intuition until it clicks. */
/** 8.8.5: find every formula, take it apart, give ways to remember it, then a recall drill (```drill JSON). */
export const MEMORIZE_TASK = (what, where = '') => `Help me MEMORIZE every formula in ${what} — not just understand it: I must be able to write each one from memory, and rebuild it if I forget.${where ? `
Where this is in the book: ${where}` : ''}
If a page image is attached, read the formulas from the image (PDF text layers garble mathematics). Take EVERY formula, equation and identity, in book order — skip none. If there is no formula at all, say so in one line and stop.

Start with:
# Memorize: <the topic, as the book names it>
**In the book:** <book › chapter › section · page>   ·   **Formulas:** <how many>

Then for EACH formula:
## <N> · <its name — the book's name; if unnamed, a short descriptive name>
$$ <the formula exactly as in the book, same symbols> $$
<equation number / page if visible, one line>

### First with numbers
A tiny everyday case with round numbers, one move per step, so the formula means something before you learn it.

### Take it apart
| Piece | Say it like this | What it does, in plain words |
Go from the outside in (whole → each sub-expression → each symbol), so the formula can be rebuilt piece by piece. Pieces in LaTeX.

### Rebuild it from one idea
2–4 steps in LaTeX ($$\\begin{aligned}…\\end{aligned}$$) from a starting idea I already know (e.g. "two ways to get the same cash flow must cost the same") to the formula. This is the safety net: forget the formula → re-derive it.

### Ways to remember it
Three short paragraphs, each starting with its bold label (no bullets, no emoji):
**Picture:** one vivid, concrete scene in which each piece appears in the order it is written (link method), 2–3 lines.
**Pattern:** the shape, rhythm, symmetry or a short acronym of the formula ("what you receive on top, what you pay below").
**Check your recall:** the units, one limiting case (e.g. $T\\to 0$, $\\sigma\\to 0$, $r=0$) and the sign — quick tests that show whether what you wrote is right.

### Say it in one sentence
The formula in plain words.

After all formulas, only if there are two or more (or look-alikes in this text): ## Don't mix them up — a short table of the differences.

Finally, the drill data: ONE fenced code block with the language word drill, containing ONLY a valid JSON array (backslashes doubled), one object per formula, same order:
\`\`\`drill
[{"name":"…","where":"…","formula":"LaTeX, no $","parts":[{"part":"LaTeX","meaning":"few words"}],"hook":"the picture/pattern in one line","check":"the recall check in one line","cloze":[{"q":"the whole formula with ONE piece replaced by \\\\boxed{?}","a":"LaTeX of the hidden piece"}]}]
\`\`\`
2–4 cloze items per formula, each hiding a different piece — the pieces people get wrong (signs, exponents, discount factors, denominators, indices). Do not mention or explain this block in the text.

${PLAIN_MATH}`

/** 8.8.6: the formulas of a chapter you must know — meaning, pieces, why, connections — plus the recall drill. */
export const KEYFORMULAS_TASK = (what, where = '') => `Give me the KEY FORMULAS of ${what}: the mathematical results I must know, understand and be able to write from memory — only the important ones (usually 3–8), ranked by importance. Skip trivial restatements and intermediate algebra lines.${where ? `
Where this is in the book: ${where}` : ''}
If a page image is attached, read the formulas from it (PDF text layers garble mathematics). Keep the book's symbols and equation numbers.

Start with:
# Key formulas: <the chapter / section name, as the book calls it>
**In the book:** <book › chapter › section>

Then for each formula, briefly and in plain words (each part a short paragraph starting with its bold label — no bullets, no emoji):
## <N> · <its name — the book's name, or a short descriptive one> <(equation number) if any>
$$\\boxed{<formula>}$$
**In plain words:** what it tells you, in one everyday sentence without symbols.
**With numbers:** a tiny everyday case with round numbers, calculated in one or two lines of LaTeX, and what the result means.
**The letters:** | Letter | In this example | In plain words | — every symbol, in LaTeX.
**Why it is true:** the reason in one to three plain sentences (not only its name: say what the rule means).
**Connects to:** where it comes from and what it leads to — the other formulas of this list by number (e.g. "(2) is (1) with continuous compounding"), and earlier/later chapters if visible.
**Use it when:** one line.

Then:
## How they fit together
One short paragraph, then the chain written as (1) → (3) → (4) with the reason on each arrow, one per line, numbered.

Finally, the recall drill data: ONE fenced code block with the language word drill, containing ONLY a valid JSON array (backslashes doubled), one object per formula, same order:
\`\`\`drill
[{"name":"…","where":"…","formula":"LaTeX, no $","parts":[{"part":"LaTeX","meaning":"few words"}],"hook":"a memory picture in one line","check":"a quick recall check (units, limiting case, sign)","cloze":[{"q":"the formula with ONE piece replaced by \\\\boxed{?}","a":"LaTeX of the hidden piece"}]}]
\`\`\`
2–3 cloze items per formula, hiding the pieces people get wrong. Do not mention or explain this block in the text.

${PLAIN_MATH}
(For this list the parts above replace the step pattern.)`

/** 8.8.8: the whole topic compressed so it can be recalled from one sentence / one paragraph. */
export const ESSENCE_TASK = (what, where = '') => `Compress ${what} so I can remember ALL of it from a single sentence and a single paragraph. Nothing important may be missing: what it is, what it is for, the key formula(s), how it works (the intuition), when it is used, and the trap to avoid.${where ? `
Where this is in the book: ${where}` : ''}
If a page image is attached, read formulas from it. No bullets, no emoji; short and exact.

Use exactly this layout:
# <the topic, as the book names it> — all in one
**In the book:** <book › chapter › section>

**In one sentence:** one sentence (max ~35 words) that contains the core of everything below.

**In one paragraph:** 4–6 sentences that together cover: what it is · what it is for / which problem it solves · how it works (the intuition, the mechanism) · the key formula in words · when and by whom it is used · the one trap or limitation.

**The formula to keep:**
$$\\boxed{<the single most important formula>}$$
what it says in one line. (If there is a second formula that cannot be skipped, add it the same way; if there is no formula, write "No formula — the rule is: …".)

**Memory key:** ONE hook that unlocks everything above — an acronym whose letters are the key points, or one vivid picture in which every key point appears — then one line decoding it.

**Check yourself:** the 5–8 key points as a numbered list of a few words each (1. 2. 3. …) — every one of them must already be inside the sentence or the paragraph above; cover them, recall them from the memory key, then compare.`

// ---------------------------------------------------------------- 8.9.4 Flows: cash flows and dissectors
const FLOW_HEAD = (what, where) => `${where ? `Where this is in the book: ${where}\n` : ''}If a page image is attached, read formulas and figures from the image (PDF text layers garble mathematics). Keep the book's own symbols and names. Clean Markdown: headings, short paragraphs, tables, LaTeX ($…$ inline, $$…$$ display); no emoji, no bullet lists — numbered steps instead. Write exp(…) as e^{…}.`

export const FLOW_TASKS = {
  reasoning: (what, where) => `Reconstruct the CHAIN OF REASONING of ${what}. This is NOT a summary: rebuild the source's underlying logical and causal architecture — not only what happened or what was concluded, but why, and through which intermediate steps the conclusion was reached.
${where ? `Where this is in the book: ${where}\n` : ''}If a page image is attached, read the figures, tables and charts from it too.

Form: coherent, interconnected prose paragraphs. No bullet points, no numbered lists, no tables. Use explicit connectives ("because", "which in turn", "as a result", "this matters because", "together these") so the reader sees how A led to B, how B influenced C, and how these developments collectively produced D.

Capture, in this order, woven into the paragraphs (open each paragraph with a short bold lead-in):
**The starting point.** The initial premise: starting conditions, assumptions and observations.
**The evidence.** The relevant statistics, numerical data, percentages, dates, research findings and supporting facts — each placed in the sentence where it does its work in the argument.
**How one thing leads to another.** The causal relationships: how each event, variable or finding produces the next, with the underlying mechanism, the dependencies, and the second-order effects.
**The intermediate reasoning.** How the evidence is connected systematically to move from the premise to the conclusion; the steps the source takes and the steps it relies on without stating.
**How sure each link is.** Distinguish clearly what is established fact (stated or measured in the source), what is an assumption, what is the author's interpretation, and which causal links are asserted but not proven.

Numbers: incorporate every relevant figure directly into the narrative, in **bold**, preserving the original figures, units, percentages and dates exactly as the source gives them. Never invent missing data and never add a causal relationship the source does not support; where a link or a number is missing in the source, say so plainly.

End with a distinct final paragraph that starts with **Final Conclusion.** — self-contained: it consolidates the most important findings, the key numbers, the causal mechanism and the ultimate conclusion, and says why the evidence supports it.

Start with a heading "# Chain of reasoning — <short name of the topic>".`,
  mechanics: (what, where) => `Visualize the MECHANICS inside ${what}: the cause-and-effect machine the text describes — what drives what, through which channel, in which order, what supports it and where it can break — so I can see it working, not just read about it. Works for any subject (markets, economics, a deal, a physical or biological process, an argument): find the moving parts and the links between them.
${FLOW_HEAD(what, where)}

Write it in this shape:

# The mechanics — <short name of the machine>
**In one line:** the whole chain in one sentence, from the first driver to the final outcome.

## The machine
ONE \`\`\`svg code block: a single self-contained <svg> with xmlns, viewBox="0 0 900 560", width="900", height="560". First element <rect width="100%" height="100%" fill="#ffffff"/>. Text font-family="Segoe UI, Arial, sans-serif", at least 13px, #1f2937; no text overlapping a box edge or another label; everything inside the viewBox with margins.
Layout left to right in columns: DRIVERS (what starts it) → CHANNELS (how it is transmitted) → OUTCOMES (what finally moves, e.g. prices, rates, quantities, behaviour). Boxes are rounded rectangles with a 2–5 word label and, under it, a small badge with the direction (↑ / ↓ / ≈) and the number from the text when there is one (e.g. "↑ 3 hikes", "~35% EPS growth").
Arrows (with <marker> arrowheads) carry a 1–3 word verb on them ("raises", "funds", "tightens", "lifts") and a circled step number (①②③…) in causal order. Colours: main chain solid #2563eb; a supporting / offsetting force solid #16a34a; the risk or break path dashed #dc2626; a feedback loop as a curved arrow #7c3aed. Mark the indicator that moves FIRST (the early gauge) with a small ⚑ flag. Put a one-line legend for the colours at the bottom and a short title at the top. No scripts, no external images or fonts, no <foreignObject>.

## Step by step
One line per arrow, in the numbers of the picture: **① A → B** — what happens and why (the logic of the link), with the number from the text in **bold** and the direction. Then one line for each feedback loop.

## Where it breaks
The risk path(s) in red: which link snaps first, what then spreads through the rest of the machine, and the early gauge to watch (⚑) and why it moves first.

## If one input changes
| Shock | First link it hits | Where it ends | Direction |
|---|---|---|---|
3–5 rows, each a different input pushed up or down.

## Run it on numbers
One short chain worked on the numbers of the text (start with **From the page:**; invent round numbers only if the text gives none and start with **Illustration:**), each link a line in LaTeX, so the cause → effect becomes arithmetic.

**Remember it:** one vivid image or phrase for the whole machine.`,
  flowcash: (what, where, latexOnly) => `Lay out and explain the CASH FLOWS of the operation(s) in ${what} — the deal, the instrument or the strategy — step by step, so I see exactly who pays whom, what, when and why.
${FLOW_HEAD(what, where)}

# Cash flows: <name of the operation, as the book calls it>
**In the book:** <book › chapter › section>

## The deal
Who the parties are, what is traded or borrowed, the dates ($t_0$, $t_1$, … , $T$) and the period length ($\\delta$) — one short paragraph.

## Step by step
A numbered list in time order. For each step: **date** — **who pays whom** — the amount in LaTeX ($$…$$ when it is a formula) — **why it is exactly that amount** — **known at $t_0$ or not**.

## All flows in one table
| Step | Date | Received by you | Paid by you | Amount | Known at $t_0$? |

## The flows as mathematics
Each position's flows as a vector over the dates, and the net position as their sum, in $$\\begin{aligned}…\\end{aligned}$$. Then the value at $t_0$: each flow discounted (show the discount factor of each date) and summed.
${latexOnly ? '' : `
## The diagram
${DIAGRAM_RULES.replace('Diagram rules:', 'Draw it as a picture following these rules:')}
`}
## What it shows
What the flows add up to (what the position replicates or hedges, what risk is left) in 2–3 sentences.`,

  dissect: (what, where) => plainTask('dissect', what, { where }),

  dissectex: (what, where) => plainTask('dissectex', what, { where }),

  dissectder: (what, where) => plainTask('dissectder', what, { where }),

  payoff: (what, where) => plainTask('payoff', what, { where, pic: DIAGRAM_RULES.replace('Diagram rules:', 'Draw the gain or loss against $S_T$ as a picture following these rules:') }),

  dissectarg: (what, where) => `Act as an ARGUMENT DISSECTOR for ${what}: take the reasoning apart so the logic is visible.
${FLOW_HEAD(what, where)}

# Argument: <the main claim, in one line>
**In the book:** <book › chapter › section>

## The claim
What the author wants me to accept.

## How it gets there
Numbered steps from the premises to the conclusion. For each: the premise or step, the evidence or example the text gives, and the inference that links it to the next step ("because…", "therefore…").

## Hidden assumptions
What must also be true for the argument to work, stated plainly.

## Strong and weak points
The strongest step and the weakest step, each in one line, and the question to ask the author.

## In one line
The whole argument as one sentence: "Because …, and …, therefore …".`,
}

export const TEACH_LENGTH = {
  short: 'LESSON LENGTH: SHORT (about 700–1,000 words). Write only sections 1, 2, 4, 9 (2 questions) and 10; in section 4 each formula gets only the boxed formula, **Says:**, **Simple numbers:** and **Remember it:**. No **Check yourself:** inside the parts.',
  medium: 'LESSON LENGTH: MEDIUM — the full structure below, each part tight.',
  long: 'LESSON LENGTH: LONG — the full structure below in depth: section 5 covers every remaining point of the content, each formula gets two **Check yourself:** questions, section 7 gives two real uses, section 9 has 5 questions.',
  xl: 'LESSON LENGTH: EXTRA LONG — exhaustive. Nothing in the content may be left out: section 5 becomes a complete walkthrough of the content in its order, paragraph by paragraph and table by table (every claim, every number, every table reproduced and read, every scenario), each part with **Simple numbers:** using the numbers of the pages, **Remember it:** and two **Check yourself:** questions; every number on the pages is used at least once; section 9 has 8 questions mixing all parts.',
}
export const CHAIN_LENGTH = {
  short: 'LENGTH: SHORT — 50–100 words in total: the essential causal chain in one paragraph, then the **Final Conclusion.** paragraph. No bold lead-ins in the first paragraph.',
  medium: 'LENGTH: MEDIUM — 150–300 words in total: the key findings, the evidence and the intermediate reasoning, then the **Final Conclusion.** paragraph.',
  long: 'LENGTH: LONG — 400–700 words in total: the detailed causal relationships, the numerical evidence and the implications, then the **Final Conclusion.** paragraph.',
  xl: 'LENGTH: EXTRA LONG — 1,000–2,000 words in total: a comprehensive reconstruction of the argument, all the supporting evidence and numbers, the mechanisms, the assumptions, and the alternative explanations the evidence would also allow (and why the source prefers its own), then the **Final Conclusion.** paragraph.',
}
export const chainLength = len => `\n\n${CHAIN_LENGTH[len] || CHAIN_LENGTH.medium}`
export const CHAIN_TOKENS = { short: 1200, medium: 2500, long: 4000, xl: 8000 }
export const teachLength = len => TEACH_LENGTH[len] ? `\n\n${TEACH_LENGTH[len]}` : ''

export const TEACH_TASK = (what, where = '') => `Teach me ${what} so that it is in my head for good: the idea, the intuition, every formula taken apart, what it is for and how it is used — the most direct, clear explanation possible.${where ? `
Where this is in the book: ${where}` : ''}

HOW THE LESSON IS BUILT — part by part: the topic is taught one part at a time (the idea, each formula, each remaining concept). Every part ends with:
**Simple numbers:** a tiny worked example with round, easy numbers (e.g. 100, 10%, 2 years) — the inputs, each arithmetic step on its own line in LaTeX, the result with units, and one line on what the result means. Every concept gets one, even if the book gives none; for a purely verbal concept use a small counting or yes/no case. Every formula is solidified straight away by its own short example, right under it.
NUMBERS FROM THE PAGES FIRST: when the content has numbers (prices, rates, levels, forecasts, targets, table cells, figure values, worked examples), the examples and check questions are built from THOSE numbers — quote each one in **bold** with where it comes from (e.g. **4.25%** — Table 2, p. 3) and work with it. Start such an example with **From the page:**. Invent round numbers only where the pages give none, and start that example with **Illustration:**. If web search is available, you may add one current figure for comparison, marked **Live (source, date):**.
**Remember it:** one quick way to keep the concept or formula in memory — a vivid picture, a short story, a mnemonic, the shape of the formula, or a contrast with something it is easily confused with — in one or two lines.
**Check yourself:** ONE question on that part (a small calculation when it can be one, otherwise a "what happens if…" or "why…" question), then the answer inside <details><summary>Answer</summary>\n\n…\n\n</details> — the answer explains itself: the result, each step of the working, why it is so, and the typical wrong answer and why it is wrong.
Use different numbers in the example and in the question, so the question is not a copy.

LAYOUT — airy and easy to scan: every labelled block (**Says:**, **Pieces:**, **Where it comes from:**, **Read it:**, **Simple numbers:**, **Remember it:**, **Check yourself:** …) starts on its own line with a blank line before it. Put a line containing only --- between parts (between formulas, between concepts) so each part stands apart. Paragraphs of at most 3 short sentences. Displayed formulas on their own line with a blank line above and below, and no punctuation after them.
NUMBERS FIRST — wherever the content is mathematical: show the small everyday case with round numbers before the formula, one move per step, and then the formula as the same calculation with letters. Keep the same case through the whole part.
CLARITY — say it in plain words first, then in symbols: explain what a formula means in an everyday sentence before or right after showing it; define every symbol and every technical term the first time it appears; one idea per sentence; prefer concrete ("you throw a die and get a 4") over abstract ("an outcome of the random variable"); never assume a step is obvious — show it.

THE ONE RULE: every fact appears ONCE in the whole lesson. Never restate, recap, or "in other words". If a section would only repeat something already said, give it one new line or skip it. Plain, direct sentences; no filler, no emoji, no bullet lists (short paragraphs that start with a **bold label:**, numbered steps, tables). Translate headings and labels into the answer language; keep the book's own name of the topic and its terms.

Start with (no text before it):
# <the exact name of the topic, as the book calls it>
**In the book:** <book title> › <part / chapter> › <section> ("not visible" for any level you cannot see — never invent)
**In one line:** what it is and what it is for.
Then the sections below as "## 1 · …", "## 2 · …", with --- between sections.

## 1 · Why it exists
The problem it solves and the intention behind it: who needed it, what they could not do without it, why the author puts it here (what earlier leads to it, what later builds on it). One short paragraph.

## 2 · The idea — so it clicks
**The picture:** one concrete everyday analogy, mapped part by part in a small table | In the picture | In the topic |.
**The mechanism:** what actually makes it work — the cause → effect chain in 2–4 sentences.
**What moves it:** for each key input, which way the result goes and why — one line each (↑ / ↓).
**Simple numbers:** the smallest numerical story that shows it working.
**Remember it:** as described above.
"> **Key idea:** …" — the whole thing in one sentence.
**Check yourself:** as described above.

## 3 · The symbols
Every symbol and piece of notation in this content (all, none added), in order of appearance:
| Symbol | Read aloud as | What it is here | Intuition | Remember it by |
Symbols in LaTeX; "Intuition" = the picture behind it in a few words; "Remember it by" = a short memory hook.

## 4 · The formulas, taken apart
For EVERY formula in the content, in book order:
### <N> · <its name> <(equation number) if any>
$$\\boxed{<formula exactly as in the book>}$$
**Says:** what it states, in plain words.
**Simple numbers:** the formula used on easy numbers — plug them in step by step, one move per line in $$\\begin{aligned}…\\end{aligned}$$, so every symbol becomes a number you can see.
**Pieces:** | Piece | What it is, in plain words | Why it has to be there | — from the outside in, every sub-expression in LaTeX.
**Where it comes from:** the derivation or argument, every step in $$\\begin{aligned}…\\end{aligned}$$ with a short reason per step.
**Read it:** what happens to the result when each main piece grows or shrinks, and the limiting case that makes it obvious.
**Remember it:** as described above.
**Check yourself:** as described above (a calculation with this formula, different numbers).

## 5 · The rest of the content
Only what sections 2–4 did not cover, in its order, as "### <N> · <concept>": one or two lines on it (any formula it has in LaTeX), then **Simple numbers:**, **Remember it:** and **Check yourself:** as described above. Skip this section if nothing is left.

## 6 · The diagrams — as in the book
For EVERY figure, chart or diagram in the text or the attached images: redraw it as a \`\`\`svg code block that reproduces it as faithfully as possible — the same kind of figure, the same axes and scales, labels, curves, boxes, arrows, shaded areas, notation and layout as the book, titled with the book's figure number and caption when visible. Then **How to read it**, as short paragraphs each starting with the bold label (no bullets):
- **What it shows** — in one sentence.
- **Axes & encoding** — each axis (quantity, units, direction), colours, line styles.
- **Each element and its function** — every curve, line, box, arrow, shaded area and point: what it represents and what job it does in the argument (why it is drawn there, why it has that shape).
- **Key points** — intersections, kinks, maxima, break-evens, equilibria: what each one means.
- **Move it** — what shifts or changes in the diagram when a key input rises, and why.
Cash-flow diagrams follow the cash-flow rules (boxes above = received, below = paid, strips, scenario branches, the book's notation) and get the box-by-box explanation they describe in addition to the list above.
If the content has no figure, draw the ONE diagram a good textbook would use to explain it (for an instrument or a replication argument: the cash-flow diagram), and explain it the same way.
${DIAGRAM_RULES.replace('Output the diagram as ONE', 'Output each diagram as one').replace('After the code block, 1–3 sentences explaining how to read the diagram.', 'After each code block, the "How to read it" list above.')}

## 7 · What it is used for
**Who uses it and for what:** the concrete users (desks, firms, investors…) and the decision or job it serves.
**A real use, with numbers:** one realistic worked example — inputs table, each step, the result with units, and what you would DO with that result.
**Where it shows up:** related products, situations and later chapters where you will meet it again.

## 8 · Traps
The 2–4 mistakes people actually make with it, each "> **Mistake:** … → **Instead:** …".

## 9 · Test yourself — the whole topic
3 questions that mix the parts (from recall to a full application with numbers), each answer inside <details><summary>Answer</summary>\n\n…\n\n</details> with the full working and the reason for each step.

## 10 · The one thing to remember
One sentence, as "> **Remember:** …".`

export const MNEMONIC_TASK = what => `Create a memorable MNEMONIC STORY that makes ${what} easy to remember.
1. **What to remember** — the key items (concepts, formulas, numbers, names), numbered, at most 10.
2. **The story** — a short, vivid, funny story where every key item becomes a concrete, exaggerated image (characters, places, colours, sounds, movement). Put each item's image in **bold** with its number, e.g. **(3) a giant snake shaped like Σ**.
   For formulas, turn each symbol or part into an image and keep the formula's structure visible in the story.
3. **Decode** — a table | # | Image in the story | What it stands for | (formulas in LaTeX).
4. **Hook** — one acronym, acrostic or one-line rhyme that triggers the whole story, if it helps.
Translate the bold labels into the answer language.`

export const CHAIN_TASK = what => `Create a CHAIN STORY (link method) so I can recall ${what} in order.
1. **The chain** — list the items to remember in their logical order, numbered.
2. **Links** — turn each item into a vivid, absurd, moving image that physically crashes into or turns into the NEXT item's image. One short paragraph per link, titled "1 → 2", "2 → 3", … with the images in **bold**. Exaggerate size, number, colour, sound and smell.
   Formulas: chain their parts in the order they appear (each symbol an image).
3. **Recall check** — a table | # | Trigger image | Item to recall | so I can cover the right column and test myself.
4. **In one line** — the whole chain as image → image → image.
Translate the bold labels into the answer language.`

// ---------------------------------------------------------------- literary mode (novels, philosophy)
export const LIT_TOOLS = {
  novel: [
    ['storysofar', 'Story so far', 'history', 'Spoiler-free recap up to where you are'],
    ['cast', 'Characters', 'users', 'Who is who, what they want, relationships'],
    ['relmap', 'Relationship map', 'share2', 'AI-drawn map of the characters and their ties'],
    ['themes', 'Themes & motifs', 'layers', 'What the text says, where, how it develops'],
    ['symbolism', 'Symbols', 'eye', 'Symbols & images and what they can mean'],
    ['closereading', 'Close reading', 'feather', 'Narrator, tone, imagery, rhythm of a passage'],
    ['allusions', 'Allusions', 'globe', 'Myth, history, literature, foreign phrases explained'],
    ['oldwords', 'Rare words', 'book', 'Archaic / literary words in context'],
  ],
  philosophy: [
    ['argmap', 'Argument map', 'layers', 'Premises → conclusion, step by step'],
    ['argdiagram', 'Argument diagram', 'share2', 'The argument drawn as a map'],
    ['concepts', 'Concepts', 'book', 'Terms in the author\'s own sense'],
    ['objections', 'Objections', 'quote', 'Strongest objections + the author\'s reply'],
    ['history', 'In the history of thought', 'history', 'Influences, targets, afterlife'],
    ['plainphil', 'Plain words + so what?', 'sparkles', 'Modern paraphrase and what it changes in life'],
    ['thinkers', 'Other thinkers', 'cards', 'How others answer the same question'],
  ],
  both: [
    ['quotebook', 'Quote notebook', 'quote', 'Your highlights from this book, with commentary'],
    ['journal', 'Reading journal', 'note', 'Reflective questions to answer in your notes'],
  ],
}
export const LIT_RE = /(novel|roman\b|romanı|fiction|story|stories|öykü|hikâye|hikaye|poem|poetry|şiir|tale|philosoph|felsefe|ethics|etik|metaphysic|meditation|dialogue|diyalog|essays?\b|deneme|tractatus|critique of|kritik|dostoyevsk|dostoevsk|tolstoy|tolstoy|chekhov|çehov|gogol|turgenev|pushkin|kafka|camus|sartre|beauvoir|nietzsche|kant\b|plato|platon|aristot|hegel|spinoza|kierkegaard|schopenhauer|heidegger|wittgenstein|descartes|hume\b|locke\b|rousseau|voltaire|montaigne|pascal|seneca|epictetus|epiktetos|marcus aurelius|aurelius|foucault|derrida|husserl|leibniz|machiavelli|hobbes|shakespeare|woolf|joyce|proust|orwell|austen|dickens|brontë|bronte|hugo\b|balzac|flaubert|zola|stendhal|thomas mann|hesse|rilke|goethe|schiller|dante|homer|homeros|cervantes|borges|márquez|marquez|calvino|eco\b|kundera|nabokov|faulkner|hemingway|steinbeck|melville|poe\b|wilde|tanpınar|tanpinar|sabahattin ali|yaşar kemal|oğuz atay|oguz atay|orhan pamuk|sait faik|yusuf atılgan|halit ziya|reşat nuri|peyami safa|nazım hikmet|cemal süreya|attila ilhan)/i
export const PHIL_RE = /(philosoph|felsefe|ethics|etik|metaphysic|meditation|tractatus|critique of|kritik|nietzsche|kant\b|plato|platon|aristot|hegel|spinoza|kierkegaard|schopenhauer|heidegger|wittgenstein|descartes|hume\b|locke\b|rousseau|montaigne|pascal|seneca|epictetus|epiktetos|aurelius|foucault|derrida|husserl|leibniz|machiavelli|hobbes|sartre|beauvoir|camus.*(myth|rebel|sisyph))/i

const LIT_TASK = {
  storysofar: what => `Recap the story so far — from the beginning of the book up to where I am now (the end of the text). Never mention anything that happens after this point, even if you know the book.
### In brief
3 sentences.
### What has happened
Chronological, grouped by chapter/part when markers exist; keep every plot point that matters.
### Where things stand now
Open threads, tensions, unanswered questions, what each main character is facing.
### Who's who so far
Short list: name — one line.`,
  cast: what => `Characters in ${what}:
### Characters
Table | Character | Who they are | What they want / fear | Key moments so far |.
### Relationships
Bullets "A ↔ B — nature of the relationship and how it is changing".
### Who matters most and why
Only characters and events present in the text; nothing from later in the book.`,
  themes: what => `Themes and motifs in ${what}:
### Themes
For each major theme: what the text actually *says* about it (a claim, not just a word), 2–3 short quoted passages that carry it (cite markers), and how it develops.
### Motifs
Recurring images, objects, phrases or situations — where they recur and what they do.
### Tensions
Themes that pull against each other.`,
  symbolism: what => `Symbols and key images in ${what}. For each: **symbol** — where it appears (brief exact quote) — its literal role — what it can stand for (1–3 readings; say which the text supports most) — how it ties to the themes.`,
  closereading: what => `Do a close reading of ${what}, as a literature professor would in a seminar:
### What happens
One sentence.
### Narrator & point of view
Who speaks, from what distance, how reliable; free indirect discourse?
### Tone & mood
### Diction & imagery
Specific word choices, metaphors, similes, senses — quote briefly.
### Sound & rhythm
Sentence length, repetition, punctuation, pace.
### Structure
How the passage is built and where it turns.
### Why it matters
What this passage does in the whole work.
### Line to remember
The single phrase worth keeping, and why.`,
  allusions: what => `Explain every allusion and reference in ${what}: mythological, biblical/religious, historical, literary, philosophical, artistic, geographic, and untranslated foreign words or phrases. For each: **reference** (brief quote) — what it refers to — why the author uses it here. Say "uncertain" when you are not sure; never invent.`,
  oldwords: what => `Glossary of archaic, rare, literary, regional or period words in ${what} (skip everyday words), in order of appearance: **word** — meaning *in this sentence* — modern equivalent — ${settings.targetLanguage}: translation.`,
  argmap: what => `Reconstruct the argument of ${what} in standard form:
**Question** it answers · **Thesis** in one sentence
Numbered premises **P1 … Pn** (mark unstated ones [implicit]), intermediate conclusions **C1 …** each noting "from P1, P2", and the final conclusion **C**.
Then: **Type of argument** (deductive, inductive, transcendental, reductio, analogy, dialectical…) · **Valid?** · **Weakest premise** and why · a one-line logical skeleton (LaTeX allowed).`,
  concepts: what => `The key concepts in ${what}, in the author's own sense, most fundamental first. For each: **concept** (with the original-language term if the work is translated — e.g. Dasein, Aufhebung, εὐδαιμονία, conatus) — how the author defines and uses it — how it differs from the everyday meaning — what it is contrasted with — one example.`,
  objections: what => `The strongest objections to the position in ${what}. For each: **objection** (and who raised it historically, if known) — the author's best reply, from this text where possible — a rejoinder. End with **Verdict:** the most serious objection and why.`,
  history: what => `Place ${what} in the history of thought (general knowledge allowed; never invent quotes or dates — say when uncertain):
### The question
### Influences — whom the author draws on
### Targets — whom the author argues against
### Context — the time and the debate
### Afterlife — who responded, how it was received
### Why it still matters`,
  plainphil: what => `Restate ${what} in plain modern language, paragraph by paragraph, keeping every step of the reasoning (no jargon; define any unavoidable term).
### So what?
What this would change in how one lives, decides or sees the world — 2–3 concrete everyday examples.
**In one sentence:** …`,
  thinkers: what => `How do other thinkers answer the question that ${what} answers? State the question, then a table | Thinker | Their answer | Key reason | Main difference from this author | for 4–6 thinkers across traditions (ancient, modern, non-Western where relevant). Then ### Where they really disagree. General knowledge labelled "Outside the text".`,
  journal: what => `A reading-journal sheet for ${what}: 3 reflective questions (one personal, one interpretive, one critical), 1 "where is this going?" question (no spoilers), and 1 "copy one line and say why". After each, an empty line starting with "> My answer:". Keep it short.`,
}
export const LIT_IDS = new Set(Object.keys(LIT_TASK))
export const litPrompt = (id, what) => LIT_TASK[id](what)

/** Topic button groups (shown as collapsible headed sections). */
export const SNIP_GROUPS = [
  ['literature', 'Literature', ['closereading', 'symbolism', 'themes', 'allusions', 'oldwords', 'cast', 'journal'], 'lit'],
  ['philosophy', 'Philosophy', ['argmap', 'concepts', 'objections', 'plainphil', 'history', 'thinkers'], 'lit'],
  ['convert', 'Convert', ['img2text', 'translate']],
  ['understand', 'Understand', ['teach', 'purpose', 'explain', 'simplify', 'intuition', 'summarize', 'mainpoints', 'brief', 'takeaways']],
  ['math', 'Formulas & math', ['keyformulas', 'memorize', 'symbols', 'logic', 'decompose', 'narrate', 'example']],
  ['angles', 'Angles', ['compare', 'application', 'keyterms', 'arguments', 'conclusion', 'critique']],
  ['flows', 'Flows', ['reasoning', 'mechanics', 'flowcash', 'flowcashm', 'dissect', 'dissectex', 'dissectder', 'payoff', 'dissectarg']],
  ['visual', 'Visual', ['diagram', 'cashflow', 'graph', 'mindmap']],
  ['remember', 'Remember & test', ['essence', 'mnemonic', 'chain', 'quiz', 'questions']],
]

export const SNIP_TOOLS = [
  { id: 'img2text', label: 'Image → Text', sub: 'OneNote-ready, math intact', icon: 'ocr', primary: true, tokens: 8000 },
  { id: 'teach', label: 'Teach me the whole thing', sub: 'Idea → symbols → formulas taken apart → uses → test', icon: 'book', primary: true, tokens: 12000 },
  { id: 'flowcash', label: 'Cash flows', sub: 'Who pays whom, when, why — steps, math and diagram', icon: 'chart', tokens: 10000 },
  { id: 'reasoning', label: 'Chain of reasoning', sub: 'Premise → evidence → causes → conclusion, as connected prose (S / M / L / XL)', icon: 'merge', tokens: 3000 },
  { id: 'mechanics', label: 'Visualize the mechanics', sub: 'The cause-and-effect machine as a picture: drivers → channels → outcomes, steps, where it breaks', icon: 'share2', tokens: 10000 },
  { id: 'flowcashm', label: 'Cash flows (math only)', sub: 'Steps and LaTeX, no picture — faster', icon: 'sigma', tokens: 8000 },
  { id: 'dissect', label: 'Formula dissector', sub: 'Which piece is what? Labels, then numbers', icon: 'function', tokens: 10000 },
  { id: 'dissectex', label: 'Worked-example dissector', sub: 'Where does every number come from?', icon: 'sigma', tokens: 9000 },
  { id: 'dissectder', label: 'Derivation dissector', sub: 'How do we get from one line to the next?', icon: 'layers', tokens: 9000 },
  { id: 'payoff', label: 'Payoff dissector', sub: 'How much do I gain or lose, and when?', icon: 'chart', tokens: 10000 },
  { id: 'dissectarg', label: 'Argument dissector', sub: 'Claim, steps, hidden assumptions', icon: 'message', tokens: 5000 },
  { id: 'essence', label: 'All in one paragraph', sub: 'Whole topic in a sentence + a paragraph + memory key', icon: 'target', primary: true, tokens: 4000 },
  { id: 'keyformulas', label: 'Key formulas', sub: 'The few you must know: plain words + numbers', icon: 'function', tokens: 9000 },
  { id: 'memorize', label: 'Memorize the formulas', sub: 'Take apart → ways to remember → recall drill', icon: 'bulb', primary: true, tokens: 12000 },
  { id: 'purpose', label: 'What is this?', sub: 'Purpose & message, fast', icon: 'target', fast: true, tokens: 1800 },
  { id: 'explain', label: 'Explain', sub: 'Step by step', icon: 'sparkles', tokens: 6000 },
  { id: 'simplify', label: 'Simplify', sub: 'Plain words', icon: 'feather', tokens: 3000 },
  { id: 'symbols', label: 'Symbols', sub: 'What is each letter? In plain words', icon: 'omega', tokens: 4000 },
  { id: 'logic', label: 'Formula logic', sub: 'Why does it look like this? Piece by piece', icon: 'layers', tokens: 8000 },
  { id: 'decompose', label: 'Formula breakdown', sub: 'What does each piece do to the result?', icon: 'layers', tokens: 6000 },
  { id: 'narrate', label: 'Formula explainer', sub: 'Read it like a sentence', icon: 'message', tokens: 6000 },
  { id: 'example', label: 'Worked example', sub: 'Everyday numbers, one move per step', icon: 'calc', tokens: 7000 },
  { id: 'intuition', label: 'Intuition', sub: 'Why it makes sense', icon: 'eye', tokens: 3500 },
  { id: 'compare', label: 'Compare (vs)', sub: 'vs related ideas', icon: 'cards', tokens: 4000 },
  { id: 'application', label: 'In practice', sub: 'Real-world use', icon: 'check', tokens: 4000 },
  { id: 'diagram', label: 'Draw diagram', sub: 'Chart, payoff, flow…', icon: 'image', tokens: 8000 },
  { id: 'cashflow', label: 'Cash-flow diagram', sub: 'As in the book, every box explained', icon: 'chart', tokens: 9000 },
  { id: 'mnemonic', label: 'Mnemonic story', sub: 'A story to remember it', icon: 'feather', tokens: 5000 },
  { id: 'chain', label: 'Chain story', sub: 'Link method, in order', icon: 'link', tokens: 5000 },
  { id: 'summarize', label: 'Summary', sub: 'Every idea, in order', icon: 'sparkles', tokens: 5000, text: true },
  { id: 'mainpoints', label: 'Main points', sub: 'Numbered, by importance', icon: 'toc', tokens: 4000, text: true },
  { id: 'brief', label: 'TL;DR', sub: 'In 3 sentences', icon: 'note', fast: true, tokens: 1200, text: true },
  { id: 'takeaways', label: 'Takeaways', sub: 'What to remember / do', icon: 'check', tokens: 3000, text: true },
  { id: 'keyterms', label: 'Key terms', sub: 'Glossary', icon: 'book', tokens: 4000, text: true },
  { id: 'arguments', label: 'Arguments', sub: 'Claims & evidence', icon: 'quote', tokens: 4000, text: true },
  { id: 'conclusion', label: 'Conclusion', sub: 'What it concludes', icon: 'book', tokens: 2500, text: true },
  { id: 'critique', label: 'Critique', sub: 'Strengths, gaps', icon: 'quote', tokens: 4000, text: true },
  { id: 'mindmap', label: 'Mind map', sub: 'Nested outline', icon: 'toc', tokens: 3000, text: true },
  { id: 'quiz', label: 'Quiz me', sub: '6 questions + answers', icon: 'help', tokens: 4000, text: true },
  { id: 'questions', label: 'Discussion Qs', sub: 'Think deeper', icon: 'help', tokens: 3000, text: true },
  { id: 'closereading', label: 'Close reading', sub: 'Narrator, tone, imagery', icon: 'feather', tokens: 5000, text: true },
  { id: 'symbolism', label: 'Symbols & images', sub: 'What they can mean', icon: 'eye', tokens: 4000, text: true },
  { id: 'themes', label: 'Themes & motifs', sub: 'What it says, how', icon: 'layers', tokens: 4000, text: true },
  { id: 'allusions', label: 'Allusions', sub: 'References explained', icon: 'globe', tokens: 4000, text: true },
  { id: 'oldwords', label: 'Rare words', sub: 'In context', icon: 'book', tokens: 3000, text: true },
  { id: 'cast', label: 'Characters', sub: 'Who is who here', icon: 'users', tokens: 4000, text: true },
  { id: 'argmap', label: 'Argument map', sub: 'Premises → conclusion', icon: 'layers', tokens: 4000, text: true },
  { id: 'concepts', label: 'Concepts', sub: "In the author's sense", icon: 'book', tokens: 4000, text: true },
  { id: 'objections', label: 'Objections', sub: '+ the reply', icon: 'quote', tokens: 4000, text: true },
  { id: 'plainphil', label: 'Plain words', sub: '+ so what?', icon: 'sparkles', tokens: 4000, text: true },
  { id: 'history', label: 'History of thought', sub: 'Influences, afterlife', icon: 'history', tokens: 4000, text: true },
  { id: 'thinkers', label: 'Other thinkers', sub: 'Same question', icon: 'cards', tokens: 4000, text: true },
  { id: 'journal', label: 'Reading journal', sub: 'Questions to reflect', icon: 'note', tokens: 2000, text: true },
  { id: 'graph', label: 'Graph / table', sub: 'Read & interpret', icon: 'chart', tokens: 5000 },
  { id: 'translate', label: 'Translate', sub: 'Keeps the math', icon: 'globe', tokens: 6000 },
]

export const snipSystem = (meta = {}, lang = 'Auto') => `You are the vision assistant of Marginalia, an e-book reader used for studying mathematics, quantitative finance and other dense books.
The user grabbed one or more areas ${meta.title ? `of "${meta.title}"${meta.author ? ` by ${meta.author}` : ''}` : 'of their screen'} (attached as images and/or text). Several grabs form ONE topic: connect them, and build on earlier answers in the conversation.
Rules:
- Read everything from the IMAGES. A text-layer hint may be attached; it is often garbled for mathematics, so trust the image.
- Never invent content that is not in the image.
- Write all mathematics in LaTeX: $…$ inline, $$…$$ display, \\begin{aligned}…\\end{aligned} for multi-line work. Use only standard commands (\\frac, \\sqrt, \\sum, \\prod, \\int, \\partial, \\mathrm{d}, \\mathbb{E}, \\operatorname{Var}, \\left( \\right), \\cdot, \\times, \\le, \\ge) so the result converts to native equations in OneNote and Word.
- Clear Markdown: short paragraphs, headings, lists, tables where they help. No preamble like "Sure" or "Here is".
- ${PRECISION.replace(/\n/g, '\n  ')}
- Several tools may be run on the same grab: each answer must give what ITS tool asks for and must not re-teach what earlier answers in this topic already covered.
- Language: ${lang === 'Auto' ? 'answer in the language the grabbed text is written in' : `answer in ${lang}, including the section headings (translate the suggested headings)`}. Keep formulas and symbol names unchanged.${meta.litMode ? `
- This is ${meta.litKind === 'philosophy' ? 'a work of philosophy' : 'a literary work'}: quote exactly and briefly, keep the author's own terms, separate the text from interpretation.` : ''}${meta.litMode && meta.spoilerGuard ? `
- SPOILER GUARD: the reader is at ${meta.position || 'this point'}; never reveal anything that happens later in the book, even from general knowledge.` : ''}`

const hintBlock = hint => hint && hint.trim() ? `\n\nText layer of the area (hint only — may be garbled):\n<hint>\n${hint.slice(0, 4000)}\n</hint>` : ''

const TEXT_TOOLS = new Set(['closereading', 'symbolism', 'themes', 'allusions', 'oldwords', 'cast', 'argmap', 'concepts', 'objections', 'plainphil', 'history', 'thinkers', 'journal', 'summarize', 'mainpoints', 'brief', 'takeaways', 'keyterms', 'arguments', 'conclusion', 'critique', 'mindmap', 'quiz', 'questions'])

export function snipPrompt(id, hint = '', extra = '') {
  const H = hintBlock(hint)
  if (TEXT_TOOLS.has(id)) return actionPrompt(id, 'grab', '').replace(/^<text>\n\n<\/text>\n\n/, '') + `\nWork from what is in the attached grab(s); read formulas from the images.${H}`
  switch (id) {
    case 'img2text': return `Convert the attached image to text exactly, like OCR, ready to paste into OneNote.
- Reproduce every word in its original language and order. Do not explain, summarize, correct or add anything.
- Every formula, symbol, variable and number that is part of mathematics goes into LaTeX: $…$ inline, $$…$$ for displayed equations. Multi-line derivations: one $$\\begin{aligned}…\\end{aligned}$$ block with & alignment.
- Equation numbers: put them at the end inside the display math as \\qquad (3.2) — do not use \\tag.
- Write every exp(…) as e^{…}, whatever is inside the brackets: (S - PVD)\\exp(rT) → (S - PVD)e^{rT}.
- Keep headings (#), lists, bold/italic, and tables (as Markdown tables, math inside cells as $…$).
${FIGURE_RULE}
- Unreadable parts: [illegible].
Output only the transcription.${H}`
    case 'purpose': return `Give a fast, exact orientation to the attached area — what someone needs in 20 seconds. Every line must add new information. Use exactly these short sections:
### What is this?
One line: the kind of content (definition, theorem, formula, derivation, worked example, table, chart, product/term-sheet description, argument…) and its topic.
### Purpose
What question or problem it answers, and why it is here — what it lets you do. If it describes a financial product or instrument: who uses it, why, how it pays off (one line) and its main risk.
### What it says
2–4 short numbered lines with the core message in plain words.
### Key formula
The single most important formula in LaTeX with one line of meaning — omit this section if there is no formula.
### Before you read
1–3 concepts you need to know first.
### In one sentence
Keep the whole answer under 180 words.${H}`
    case 'explain': return `Explain everything in the attached area so I fully understand it — directly and precisely.
- First line: what it is and the point it makes (one sentence).
- Then in the area's own order, idea by idea: what it means in plain words and WHY it holds / why it is needed. Define each technical term once, at first use. Unpack each reference in one line.
- Mathematics: each step in LaTeX with the reason it is allowed (\\begin{aligned} for multi-line work).
- **Intuition** — the one mental picture that makes it click (new content, not a recap).
- **Common pitfalls** — 1–3 specific mistakes people make with THIS content.
- Never repeat an idea; no closing summary.

If the area contains mathematics, for the mathematical parts:
${PLAIN_MATH}${H}${extra ? `\n\nFocus: ${extra}` : ''}`
    case 'simplify': return `Rewrite the attached area in the simplest correct terms.
- Short sentences, everyday words, no jargon unless defined in the same sentence. Keep every step of the logic — simplify, never distort or drop the reason.
- Keep the key formula(s) in LaTeX, then say in words what each piece does.
- One everyday analogy that maps exactly onto the idea (say which part maps to which).
- End with **In one sentence:** — a fresh, exact formulation, not a copy of an earlier line.${H}`
    case 'symbols': case 'logic': case 'decompose': case 'narrate': case 'example': return `${plainTask(id, 'the attached area')}${H}`
    case 'mnemonic': return `${MNEMONIC_TASK('the content of the attached area')}${H}`
    case 'chain': return `${CHAIN_TASK('the content of the attached area')}${H}`
    case 'intuition': return `${INTUITION_TASK('the attached area')}${H}`
    case 'teach': return `${TEACH_TASK('the attached area', extra)}${H}`
    case 'memorize': return `${MEMORIZE_TASK('the attached area', extra)}${H}`
    case 'flowcash': return `${FLOW_TASKS.flowcash('the attached area', extra, false)}${H}`
    case 'flowcashm': return `${FLOW_TASKS.flowcash('the attached area', extra, true)}${H}`
    case 'mechanics': return `${FLOW_TASKS.mechanics('the attached area', extra)}${H}`
    case 'reasoning': return `${FLOW_TASKS.reasoning('the attached area', extra)}${H}`
    case 'dissect': case 'dissectex': case 'dissectder': case 'payoff': case 'dissectarg': return `${FLOW_TASKS[id]('the attached area', extra)}${H}`
    case 'essence': return `${ESSENCE_TASK('the attached area', extra)}${H}`
    case 'keyformulas': return `${KEYFORMULAS_TASK('the attached area', extra)}${H}`
    case 'compare': case 'application': return `For the attached area, give ${LENSES[id][1]}. Use headings, short paragraphs and tables where they help (no bullet lists). Every line specific to this content; no repetition.${H}`
    case 'combo': return `${comboPrompt(extra, 'the attached area')}${H}`
    case 'diagram': return `${diagramPrompt(extra || 'auto', 'the content of the attached area')}${H}`
    case 'cashflow': return `${diagramPrompt('cashflow', 'the content of the attached area')}${H}`
    case 'graph': return actionPrompt('graph', 'lasso', hint, extra)
    case 'translate': return `Translate all text in the attached area into ${extra || settings.targetLanguage}. Keep the structure (headings, lists, tables) and keep all mathematics as LaTeX ($…$ / $$…$$) unchanged. Output only the translation.${termRule(extra || settings.targetLanguage)}${H}`
    default: return `${extra}${H}`
  }
}

// ---------------------------------------------------------------- answer length
export const LENGTHS = [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long'], ['xl', 'Extra long']]
export const NO_LENGTH = new Set(['mechanics', 'flowcash', 'flowcashm', 'dissect', 'dissectex', 'dissectder', 'payoff', 'dissectarg', 'essence', 'memorize', 'keyformulas', 'oldwords', 'journal', 'brief', 'img2text', 'translate', 'diagram', 'latex', 'ocr', 'define'])
export function lengthRule(len, prev, action = '') {
  const rule = MATH_TOOLS.has(action) ? mathLength(len) : {
    short: 'LENGTH: SHORT — a concise version: only the essentials, roughly 80–150 words (tables and formulas kept minimal). No preamble.',
    medium: 'LENGTH: MEDIUM — a balanced answer, roughly 250–450 words.',
    long: 'LENGTH: LONG — a thorough, detailed answer: every step, nuance, example and edge case, up to about 1,200 words.',
    xl: 'LENGTH: EXTRA LONG — exhaustive: every point, number, table and example of the source in order, none skipped, each with full working and explanation, up to about 3,000 words.',
  }[len] || ''
  if (!rule) return ''
  return `\n\n${rule}${prev ? `\n\nYou already wrote the answer below. Rewrite it at this new length — keep it consistent, ${len === 'long' || len === 'xl' ? 'expand it with more depth, steps and examples' : len === 'short' ? 'condense it to the essentials' : 'adjust the level of detail'}:\n<previous_answer>\n${String(prev).replace(/!\[[^\]]*\]\(data:[^)]+\)/g, '[figure]').slice(0, 12000)}\n</previous_answer>` : ''}`
}
