// 8.14: [p. N] / [§N] in any AI answer (panel, Topic, chat, reading window) becomes a link to the source.
// N is always the physical page; the link shows the same page name as the rest of the app.
import { escapeHTML, renderMarkdown, toast } from './dom.js'
import { t } from '../i18n.js'

const reader = () => window.marginalia?.reader
export const refText = (k, n) => t(reader()?.refName?.(k, n) || (k === 'p' ? 'p. ' + n : '§' + n)) // answers are not translated by the interface observer, so the name is translated here
export const linkCites = html => html.replace(/\[(p\.|§)\s?(\d+)(?:\s?[–-]\s?(\d+))?\]/g, (m, k, a, b) => {
  const kd = k === 'p.' ? 'p' : '§', name = escapeHTML(refText(kd, +a))
  return `<a href="#" class="cite" data-kind="${kd}" data-n="${a}" title="${escapeHTML(t('Open the source:'))} ${name}">${name}${b ? '–' + b : ''}</a>`
})
export const renderCited = md => linkCites(renderMarkdown(md))

/** One click handler for every source link, in every window. */
export function installCites(doc = document) {
  doc.addEventListener('click', e => {
    const a = e.target.closest?.('a.cite[data-kind]')
    if (!a) return
    e.preventDefault(); e.stopPropagation()
    const r = reader()
    if (r?.viewer) r.goToCitation(a.dataset.kind, +a.dataset.n); else toast('Open a lesson first')
  }, true)
}
