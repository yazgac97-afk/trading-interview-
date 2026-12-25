import katex from 'katex'
const macros = (ans) => ({ '\\E': '\\mathbb{E}', '\\P': '\\mathbb{P}', '\\Var': '\\operatorname{Var}', '\\Cov': '\\operatorname{Cov}', '\\Corr': '\\operatorname{Corr}', '\\ans': ans === undefined ? '\\@firstoftwo{\\boxed{\\;?\\;}}{#1}' : ans ? '\\htmlClass{ansok}{#1}' : '#1' })
const cache = new Map()
export function tex(x, display = false, ans) {
  const k = (display ? 'D' : 'I') + (ans === undefined ? '' : ans ? '1' : '0') + x; let h = cache.get(k)
  if (!h) { try { h = katex.renderToString(display ? x : x.replace(/\\dfrac/g, '\\frac'), { displayMode: display, throwOnError: true, strict: false, trust: c => c.command === '\\htmlClass', macros: macros(ans), output: 'html' }).replace('<span class="katex">', () => `<span class="katex" data-x="${x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">`) } catch (e) { h = `<code class="texerr">${x.replace(/</g, '&lt;')}</code>`; (globalThis.TEXERR ||= []).push([x, e.message]) } cache.set(k, h) }
  return h
}
/** small HTML with ⟦inline maths⟧ */
export const T = (s, ans) => String(s ?? '').replace(/⟦([\s\S]*?)⟧([.,;:!?)”’%¢]*)/g, (_, m, p) => p && m.length < 16 ? `<span class="nb">${tex(m, false, ans)}${p}</span>` : tex(m, false, ans) + p)
/** plain labels with a real index or exponent: S_u, e^(kx), 0.95^k */
export const fx = s => String(s ?? '').replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/\^\(([^()]*)\)/g, '<sup>$1</sup>').replace(/\^([−-]?[\w.]+)/g, '<sup>$1</sup>').replace(/([A-Za-zσβ])_([A-Za-z0-9]+)/g, '$1<sub>$2</sub>')
/** plain text of the same string, for search and labels */
const NAMES = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', nu: 'ν', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', omega: 'ω', kappa: 'κ', Delta: 'Δ', Gamma: 'Γ', Sigma: 'Σ', Phi: 'Φ', Omega: 'Ω', Theta: 'Θ', times: '×', cdot: '·', le: '≤', ge: '≥', ne: '≠', approx: '≈', to: '→', pm: '±', infty: '∞', sqrt: '√', sum: 'Σ', ln: 'ln', log: 'log', max: 'max', min: 'min', mathbb: '', bar: '', hat: '', E: 'E', P: 'P', Var: 'Var', Cov: 'Cov', quad: ' ', qquad: ' ', text: '', mathbf: '', mathrm: '', ans: '', Rightarrow: '⇒', partial: '∂', int: '∫' }
export const plain = s => String(s ?? '').replace(/⟦([\s\S]*?)⟧/g, (_, m) => m.replace(/\\[td]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2').replace(/\\([a-zA-Z]+)/g, (_, w) => NAMES[w] ?? '').replace(/\\(.)/g, '$1').replace(/[{}]/g, '')).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()
/** the simulator texts: Markdown with $…$ and $$…$$ */
export const md = s => T(String(s).replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => `<div class="math" data-tex="${m.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">${tex(m, true)}</div>`).replace(/\$((?:[^$\\]|\\.)+?)\$/g, (m, x) => /[\\_^=]|^[A-Za-z]$/.test(x) ? `⟦${x}⟧` : m).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'))
