// Lessons as Markdown with LaTeX: this is what the AI reads. Taken from the lesson itself, not from the screen, so formulas stay formulas.
import { W } from '../w/all.js'
import { DATA } from '../app/core.js'
import { liveCharts } from '../app/chart.js'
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
/** Everything inside a rectangle of the screen, in reading order: words whose middle is inside, formulas whole and as LaTeX, charts with their settings. */
export function inside(R, root) {
  let out = ''; const rg = document.createRange(), charts = liveCharts()
  const w = r => Math.max(0, Math.min(r.right, R.right) - Math.max(r.left, R.left)), v = r => Math.max(0, Math.min(r.bottom, R.bottom) - Math.max(r.top, R.top)), share = r => w(r) * v(r) / (r.width * r.height || 1)
  const all = r => r.left >= R.left && r.right <= R.right && r.top >= R.top && r.bottom <= R.bottom, mid = r => { const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; return r.width > 0 && x >= R.left && x <= R.right && y >= R.top && y <= R.bottom }
  const drawn = k => { const b = [...k.querySelectorAll('.katex-html .base')].map(e => e.getBoundingClientRect()); if (!b.length) return k.getBoundingClientRect(); const l = Math.min(...b.map(r => r.left)), t = Math.min(...b.map(r => r.top)), r = Math.max(...b.map(r => r.right)), m = Math.max(...b.map(r => r.bottom)); return { left: l, top: t, right: r, bottom: m, width: r - l, height: m - t } }
  const walk = n => {
    if (n.nodeType === 3) {
      const s = n.nodeValue; if (!s.trim()) { if (out && !/\s$/.test(out)) out += ' '; return } rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (all(r)) { out += s; return } if (!w(r) || !v(r)) return
      for (const m of s.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); if (mid(rg.getBoundingClientRect())) out += (/\S$/.test(out) && /\s/.test(s[m.index - 1] || '') ? ' ' : '') + m[0] + (/\s/.test(s[m.index + m[0].length] || '') ? ' ' : '') } return
    }
    if (n.nodeType !== 1 || n.matches('script,style,select,input,textarea,button:not(.op,.shot),.aim,.ic,.msg-foot,.snip-card-foot,.chat-tools,[hidden]')) return
    if (n.matches('.katex')) { const x = n.dataset.x ? latex(n.dataset.x) : n.querySelector('annotation')?.textContent, big = n.closest('.katex-display'); if (x && share(drawn(n)) >= .3) out += big ? `\n$$${x}$$\n` : `$${x}$`; return }
    const r = n.getBoundingClientRect(), c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return
    if (r.width && r.height && c.display !== 'contents' && c.overflow !== 'visible' ? !w(r) || !v(r) : r.height && (r.bottom < R.top - 60 || r.top > R.bottom + 60)) return
    const chart = charts.find(c => c.el === n); if (chart) { const p = n.querySelector('.pic')?.getBoundingClientRect(); if (p && share(p) > .15) { out += '\n' + chartNow(chart.state()) + '\n'; return } }
    const cell = /table-cell/.test(c.display), line = !cell && !/^inline|contents/.test(c.display); if (line) out += '\n'; if (c.display === 'list-item' && n.parentElement?.tagName === 'UL') out += '- '
    n.childNodes.forEach(walk); if (cell) out += ' | '; else if (line) out += '\n'
  }
  walk(root); return out.replace(/\u200b/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/^(-|\d+\.)? ?\n/gm, '\n').replace(/^( ?\| ?)+$/gm, '').replace(/\n{3,}/g, '\n\n').trim()
}
