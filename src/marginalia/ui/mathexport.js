// Math export for OneNote / Word / LaTeX: every format in one place, with the source citation, plus a
// OneNote compatibility tester — paste each sample into YOUR OneNote, tick what worked, and Marginalia
// uses the best mode from then on. (Nothing is claimed as "editable in OneNote" until you have tested it.)
import { h, icon, toast, modal, renderMarkdown, renderTeX } from './dom.js'
import { copyText, copyForOffice, copyAsPicture, texToMathML, toLatex, latexDocument, copyEquation } from './clip.js'
import { saveTextFile } from '../../ai/platform.js'
import { settings } from '../settings.js'

const stripFigures = md => String(md).replace(/!\[[^\]]*\]\(data:[^)]+\)/g, '')
/** All math of a Markdown text as MathML (one <math> per formula). */
export function mathMLOf(md) {
  const out = []
  String(md).replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => { out.push(texToMathML(t.trim(), true)); return '' }).replace(/(^|[^$])\$([^$\n]+?)\$/g, (_, p, t) => { out.push(texToMathML(t.trim(), false)); return '' })
  return out.filter(Boolean).join('\n')
}

export function openMathExport(md, { title = 'Math export', citation = '' } = {}) {
  md = stripFigures(md)
  const withCite = () => citation ? `${md}\n\n— ${citation}` : md
  const safe = (title || 'formula').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 50)
  const row = (ic, label, hint, fn) => h('button', { class: 'menu-item rich', onclick: fn }, icon(ic, 17), h('span', { class: 'mi-text' }, h('span', { class: 'mi-label' }, label), h('span', { class: 'mi-hint' }, hint)))
  modal({ title, wide: true, body: h('div', { class: 'mexp' },
    h('div', { class: 'mexp-preview md', html: renderMarkdown(md.slice(0, 4000)) }),
    citation ? h('div', { class: 'muted small' }, 'Source: ' + citation) : null,
    h('div', { class: 'mexp-grid' },
      row('sigma', 'Copy for OneNote — equations', `Office equations (MathML) — your mode: ${settings.oneNoteMode || 'mathml'}`, () => copyForOffice(withCite())),
      row('image', 'Copy as image', 'Exactly as shown — always pastes', () => copyAsPicture(withCite())),
      row('copy', 'Copy LaTeX', 'Plain $…$ text (Markdown + LaTeX)', () => copyText(withCite(), 'Copied Markdown + LaTeX')),
      row('function', 'Copy pure LaTeX', 'LaTeX source (\\section, equation environments)', () => copyText(toLatex(withCite()), 'Copied LaTeX')),
      row('clipboard', 'Copy MathML', 'MathML markup of every formula', () => { const m = mathMLOf(md); m ? copyText(m, 'Copied MathML') : toast('No formula found') }),
      row('quote', 'Copy with citation', 'Content + the source line', () => copyForOffice(withCite())),
      row('download', 'Save .tex', 'Complete LaTeX document', () => saveTextFile(`${safe}.tex`, latexDocument(withCite(), title), 'application/x-tex')),
      row('download', 'Save .md', 'Markdown with LaTeX', () => saveTextFile(`${safe}.md`, withCite(), 'text/markdown')),
      row('help', 'OneNote compatibility test', 'Find which mode works in your OneNote', () => openOneNoteTest())),
    h('p', { class: 'muted small' }, '.docx export is not built in yet — paste “Copy for OneNote — equations” into Word, which keeps the equations editable when Word accepts MathML.')) })
}

const SAMPLES = [
  ['single', 'Single equation', 'F = S\\,e^{(r-q)T}'],
  ['greek', 'Greek symbols', '\\sigma_p^2 = \\sum_i \\sum_j w_i w_j \\rho_{ij}\\sigma_i\\sigma_j'],
  ['subsup', 'Subscripts & superscripts', 'x_{t+1} = x_t^{2} + \\varepsilon_{t}'],
  ['frac', 'Fractions', 'd_1 = \\frac{\\ln(S/K) + (r + \\sigma^2/2)T}{\\sigma\\sqrt{T}}'],
  ['int', 'Integrals', 'V_0 = e^{-rT}\\int_{-\\infty}^{\\infty} \\max(S_T - K, 0)\\, f(S_T)\\, dS_T'],
  ['sum', 'Summations', 'P = \\sum_{i=1}^{n} \\frac{C}{(1+y)^{i}} + \\frac{100}{(1+y)^{n}}'],
  ['matrix', 'Matrices', '\\Sigma = \\begin{pmatrix} \\sigma_1^2 & \\rho\\sigma_1\\sigma_2 \\\\ \\rho\\sigma_1\\sigma_2 & \\sigma_2^2 \\end{pmatrix}'],
  ['aligned', 'Aligned (multi-line)', '\\begin{aligned} dS_t &= \\mu S_t\\,dt + \\sigma S_t\\,dW_t \\\\ d\\ln S_t &= (\\mu - \\tfrac12\\sigma^2)\\,dt + \\sigma\\,dW_t \\end{aligned}'],
  ['numbered', 'Numbered equation', 'C = S N(d_1) - K e^{-rT} N(d_2) \\tag{1}'],
]
const TKEY = 'marginalia.oneNoteTest'

export function openOneNoteTest() {
  const res = (() => { try { return JSON.parse(localStorage.getItem(TKEY) || '{}') } catch { return {} } })()
  const save = () => localStorage.setItem(TKEY, JSON.stringify(res))
  const MODES = [['mathml', 'Equation (MathML)', tex => copyEquation(tex, true)], ['latex', 'LaTeX text', tex => copyText(`$$${tex}$$`, 'LaTeX copied — paste into OneNote')], ['picture', 'Picture', tex => copyAsPicture(`$$${tex}$$`)]]
  const summary = h('div', { class: 'ont-sum' })
  const drawSum = () => {
    const score = Object.fromEntries(MODES.map(([m]) => [m, SAMPLES.filter(([id]) => res[`${id}:${m}`] === 'ok').length]))
    const tested = Object.keys(res).length
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0]
    summary.replaceChildren(tested ? h('span', {}, MODES.map(([m, l]) => `${l}: ${score[m]}/${SAMPLES.length}`).join(' · ')) : h('span', { class: 'muted' }, 'Copy a sample, paste it into OneNote, then mark ✓ or ✗.'),
      tested ? h('button', { class: 'btn small primary', onclick: () => { settings.oneNoteMode = best[0]; toast(`OneNote mode set to “${MODES.find(x => x[0] === best[0])[1]}”`) } }, `Use the best: ${MODES.find(x => x[0] === best[0])[1]}`) : null)
  }
  const mark = (id, m, v, el) => { res[`${id}:${m}`] = v; save(); el.querySelectorAll('.ont-mark').forEach(b => b.classList.toggle('on', b.dataset.v === v)); drawSum() }
  modal({ title: 'OneNote compatibility test', wide: true, body: h('div', { class: 'ont' },
    h('p', { class: 'muted small' }, 'For each sample: press a copy button, paste into a OneNote page (Ctrl+V), check whether the equation is correct and editable, then mark ✓ / ✗. Your results stay on this device.'),
    summary,
    h('table', { class: 'ont-table' }, h('tr', {}, h('th', {}, 'Sample'), MODES.map(([, l]) => h('th', {}, l))),
      SAMPLES.map(([id, label, tex]) => h('tr', {}, h('td', {}, h('b', {}, label), h('div', { class: 'ont-tex', html: renderTeX(tex, true) })),
        MODES.map(([m, , fn]) => { const cell = h('td', {}, h('button', { class: 'mini-btn', onclick: () => fn(tex) }, icon('copy', 12), ' Copy'),
          h('div', { class: 'ont-marks' }, ['ok', 'bad'].map(v => h('button', { class: 'ont-mark' + (res[`${id}:${m}`] === v ? ' on' : ''), 'data-v': v, onclick: () => mark(id, m, v, cell) }, v === 'ok' ? '✓' : '✗'))))
          return cell }))))) })
  drawSum()
}
