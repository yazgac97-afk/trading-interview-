// Lessons as Markdown with LaTeX: this is what the AI reads. Taken from the lesson itself, not from the screen, so formulas stay formulas.
import { W } from '../w/all.js'
import { DATA } from '../app/core.js'
const MAC = { E: '\\mathbb{E}', P: '\\mathbb{P}', Var: '\\operatorname{Var}', Cov: '\\operatorname{Cov}', Corr: '\\operatorname{Corr}' }
/** the course's own short commands written out; \ans{x} is just x */
export function latex(x) {
  let s = String(x), i
  while ((i = s.indexOf('\\ans{')) >= 0) { let d = 1, j = i + 5; for (; j < s.length && d; j++) { if (s[j] === '\\') j++; else if (s[j] === '{') d++; else if (s[j] === '}') d-- } s = s.slice(0, i) + s.slice(i + 5, j - 1) + s.slice(j) }
  return s.replace(/\\(E|P|Var|Cov|Corr)(?![a-zA-Z])/g, (_, k) => MAC[k])
}
const ent = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
export const md = s => ent(String(s ?? '').replace(/⟦([\s\S]*?)⟧/g, (_, m) => `$${latex(m)}$`).replace(/<\/?(b|strong)>/g, '**').replace(/<\/?(i|em)>/g, '*').replace(/<\/?code>/g, '`').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, ''))
const plainFig = n => { const t = [...String(DATA.figs[n] || '').matchAll(/<(?:text|title)[^>]*>([\s\S]*?)<\/(?:text|title)>/g)].map(m => m[1].replace(/<[^>]+>/g, '')).filter(Boolean).join(', '); return `[Figure${t ? ': ' + t : ''}]` }
export function block(b, L, live) {
  switch (b.t) {
    case 'p': return md(b.x)
    case 'h': return '## ' + md(b.x)
    case 'math': return `$$${latex(b.x)}$$`
    case 'ul': case 'ol': return b.i.map((i, k) => `${b.t === 'ol' ? k + 1 + '.' : '-'} ${i.map(x => block(x, L, live)).join('\n  ')}`).join('\n')
    case 'table': { const row = r => '| ' + r.map(x => md(Array.isArray(x) ? x[0] : x).replace(/\n/g, ' ')).join(' | ') + ' |', head = b.head?.[0] || b.rows[0].map(() => ''); return [row(head), '|' + head.map(() => '---').join('|') + '|', ...b.rows.map(row)].join('\n') }
    case 'fig': return plainFig(b.n)
    case 'cards': return b.c.map(c => `**${md(c[0])}**: ${md(c[1])}`).join('\n')
    case 'work': return `### ${md(b.title)}\n` + b.s.map((s, i) => `${i + 1}. ${s.map(x => block(x, L, live)).join('\n   ')}`).join('\n')
    case 'sim': return chart(DATA.sims[b.id].title, live?.(b.id))
    case 'chart': return chart(W[L.id][b.i].title, live?.('c' + b.i))
    case 'box': return `### ${b.title === 'Formula' ? 'Formula' : md(b.title)}\n` + b.b.map(x => block(x, L, live)).join('\n\n')
  }
  return ''
}
const chart = (title, now) => now || `[Interactive chart in the app: ${md(title)}]`
export const blocks = (bs, L, live) => (Array.isArray(bs) ? bs.map(b => block(b, L, live)).filter(Boolean).join('\n\n') : md(bs))
export const exercise = (x, L) => `**Exercise ${x.n}.** ${blocks(x.q, L)}\n\n*Solution:* ${blocks(x.s, L)}`
export const answer = q => q.o ? md(q.o[q.a]) : String(q.v)
export const question = (q, L) => `**Question.** ${blocks(q.q, L)}${q.o ? '\n' + q.o.map((o, i) => `${'ABCDEFGH'[i]}) ${md(o)}`).join('\n') : ''}\n\n*Right answer:* ${answer(q)}${q.w && q.w.length ? `\n\n*Why:* ${blocks(q.w, L)}` : ''}`
/** one whole lesson. live(id): the settings of a chart that is on the screen now */
export function lesson(l, live, parts = true) {
  const o = [`# ${l.n} ${md(l.title)}`]
  if (l.sum) o.push(md(l.sum)); o.push(blocks(l.b, l, live)); (W[l.id] || []).forEach((_, i) => o.push(block({ t: 'chart', i }, l, live)))
  if (parts) { if (l.ex) o.push('## Exercises', ...l.ex.map(x => exercise(x, l))); if (l.quiz) o.push('## Quiz', ...l.quiz.map(q => question(q, l))); if (l.drill) o.push('## Drill questions', ...l.drill.map(q => question(q, l))) }
  return o.filter(Boolean).join('\n\n')
}
/** a chart as it stands: its name, the sliders, the results */
export const chartNow = ({ title, controls, results, note, goals }) => `### Interactive chart: ${title}\nSettings now: ${controls.map(([a, b]) => `${a} = ${b}`).join('; ')}\nResults now: ${results.map(([a, b]) => `${a} = ${b}`).join('; ')}${note ? `\nCaption: ${note}` : ''}${goals?.length ? `\nTasks for the student: ${goals.join(' / ')}` : ''}`
/** the marked text of a page, with every formula in it as LaTeX and never cut in half */
export function selected(sel) {
  if (!sel || sel.isCollapsed || !sel.rangeCount) return ''
  const r = sel.getRangeAt(0).cloneRange(), up = n => (n.nodeType === 1 ? n : n.parentElement)?.closest?.('.katex'), a = up(r.startContainer), b = up(r.endContainer)
  if (a) r.setStartBefore(a); if (b) r.setEndAfter(b)
  const box = document.createElement('div'); box.append(r.cloneContents())
  box.querySelectorAll('.katex-display').forEach(d => { const k = d.querySelector('.katex[data-x]'); if (k) d.replaceWith(`\n$$${latex(k.dataset.x)}$$\n`) })
  box.querySelectorAll('.katex[data-x]').forEach(k => k.replaceWith(`$${latex(k.dataset.x)}$`))
  box.querySelectorAll('button,input,select,svg,.ic,.aim').forEach(x => x.remove()); box.querySelectorAll('p,li,h1,h2,h3,h4,tr,dt,dd,section,div').forEach(x => x.append('\n')); box.querySelectorAll('td,th').forEach(x => x.append(' '))
  return box.textContent.replace(/\u200b/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}
