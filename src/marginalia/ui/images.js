// "Show images": real pictures from Wikimedia Commons (free, attributed) for what you are reading,
// plus "Draw it": an AI-drawn SVG illustration. Opens in a floating window.
import { h, icon, iconBtn, toast, renderMarkdown } from './dom.js'
import { floatWin } from './floatwin.js'
import { chat } from '../ai/client.js'
import { DIAGRAM_RULES } from '../ai/prompts.js'
import { settings, hasKey } from '../settings.js'
import { copyImageData, copyText } from './clip.js'

/** Questions like “show me an example image” / “örnek görsel göster”. */
export const WANTS_IMAGE = /\b(show|find|give)( me)? (an? )?(example )?(images?|pictures?|photos?|illustrations?)\b|\b(images?|pictures?|photos?) of\b|(örnek )?(görsel|resim|fotoğraf|foto)(ler)?(ini|leri|i|ı)? ?(göster|bul|ver)/i

const API = 'https://commons.wikimedia.org/w/api.php'
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/** Search Wikimedia Commons for images (photos + drawings). */
export async function searchCommons(q, limit = 18) {
  const u = new URL(API)
  Object.entries({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: `filetype:bitmap|drawing ${q}`, gsrnamespace: '6', gsrlimit: String(limit), prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: '420' })
    .forEach(([k, v]) => u.searchParams.set(k, v))
  const r = await fetch(u)
  if (!r.ok) throw new Error(`Image search failed (${r.status})`)
  const j = await r.json()
  return Object.values(j.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map(p => {
    const ii = p.imageinfo?.[0] || {}, md = ii.extmetadata || {}
    return { title: p.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''), thumb: ii.thumburl || ii.url, url: ii.url, page: ii.descriptionurl,
      author: strip(md.Artist?.value).slice(0, 80), license: strip(md.LicenseShortName?.value), desc: strip(md.ImageDescription?.value).slice(0, 200), mime: ii.mime }
  }).filter(x => x.thumb && !/pdf|tiff|djvu/i.test(x.mime || ''))
}

/** Ask the fast model for good English search terms (pictures are mostly described in English). */
async function terms(text, context) {
  if (!hasKey()) return [text.slice(0, 80)]
  try {
    const out = await chat([{ role: 'user', content: `I want pictures that illustrate this for a reader:\n<text>\n${text.slice(0, 1500)}\n</text>${context ? `\nContext: ${context.slice(0, 600)}` : ''}\n\nGive 3 short English search queries (2–5 words each) that would find good photos, diagrams or historical images on Wikimedia Commons. Reply with only a JSON array of strings.` }],
      { model: settings.fastModel, maxTokens: 200, system: 'Reply with JSON only.' })
    const arr = JSON.parse(out.match(/\[[\s\S]*\]/)?.[0] || '[]').filter(x => typeof x === 'string' && x.trim())
    return arr.length ? arr.slice(0, 3) : [text.slice(0, 80)]
  } catch { return [text.slice(0, 80)] }
}

async function toDataURL(url) {
  const b = await (await fetch(url)).blob()
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b) })
}

/** opts: { text, context, onNote(md, title) } */
export function openImageFinder({ text = '', context = '', onNote } = {}) {
  const input = h('input', { class: 'input', type: 'search', placeholder: 'Search pictures (English works best)…' })
  const chips = h('div', { class: 'img-chips' })
  const grid = h('div', { class: 'img-grid' })
  const status = h('div', { class: 'muted small img-status' })
  const drawOut = h('div', { class: 'img-draw' })
  const run = async q => {
    if (!q) return
    input.value = q
    status.textContent = 'Searching…'; grid.replaceChildren()
    try {
      const res = await searchCommons(q)
      status.textContent = res.length ? `${res.length} pictures from Wikimedia Commons — click one to enlarge` : 'No pictures found — try other words'
      grid.replaceChildren(...res.map(x => h('figure', { class: 'img-cell', title: x.title, onclick: () => open(x) },
        h('img', { src: x.thumb, alt: x.title, loading: 'lazy' }), h('figcaption', {}, x.title))))
    } catch (e) { status.textContent = `${e.message} — check the internet connection` }
  }
  const open = x => {
    const big = h('div', { class: 'img-big' },
      h('img', { src: x.thumb.replace(/\/\d+px-/, '/1200px-'), alt: x.title, onerror: e => { e.target.src = x.thumb } }),
      h('div', { class: 'img-meta' },
        h('b', {}, x.title), x.desc ? h('div', { class: 'muted small' }, x.desc) : null,
        h('div', { class: 'muted small' }, [x.author && `© ${x.author}`, x.license].filter(Boolean).join(' · ') || 'Wikimedia Commons'),
        h('div', { class: 'row' },
          h('button', { class: 'btn small primary', onclick: async () => { try { await copyImageData(await toDataURL(x.thumb.replace(/\/\d+px-/, '/1200px-'))) } catch { copyText(x.url, 'Link copied') } } }, icon('copy', 14), ' Copy image'),
          onNote ? h('button', { class: 'btn small', onclick: () => onNote(`![${x.title}](${x.thumb.replace(/\/\d+px-/, '/800px-')})\n\n*${x.title}* — ${[x.author, x.license].filter(Boolean).join(', ')} · [Wikimedia Commons](${x.page})`, x.title) }, icon('note', 14), ' Save to notes') : null,
          h('a', { class: 'btn small', href: x.page, target: '_blank', rel: 'noopener' }, icon('popout', 14), ' Source'),
          h('button', { class: 'btn small', onclick: () => big.remove() }, 'Back'))))
    grid.before(big)
  }
  const draw = async () => {
    if (!hasKey()) return toast('Add your API key first (the key button in the top bar)')
    drawOut.replaceChildren(h('div', { class: 'snip-status' }, h('span', { class: 'dots' }), 'Drawing…'))
    let raf = 0, latest = ''
    try {
      const out = await chat([{ role: 'user', content: `Draw a clear, labelled illustration that helps a reader picture this:\n<text>\n${(text || input.value).slice(0, 3000)}\n</text>\n${context ? `Context:\n${context.slice(0, 1500)}\n` : ''}Choose the best visual form (scene sketch, labelled object, map, diagram, timeline, comparison). ${DIAGRAM_RULES}\nAfter the code block, one sentence saying what the picture shows.` }],
        { model: settings.model, maxTokens: 6000, onDelta: t => { latest = t; if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawOut.innerHTML = renderMarkdown(latest) }) } })
      cancelAnimationFrame(raf); drawOut.innerHTML = renderMarkdown(out)
      if (onNote) drawOut.append(h('button', { class: 'btn small', onclick: () => onNote(out, 'Illustration') }, icon('note', 14), ' Save to notes'))
    } catch (e) { drawOut.innerHTML = renderMarkdown(`**Error:** ${e.message}`) }
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') run(input.value.trim()) })
  const body = h('div', { class: 'img-finder' },
    h('div', { class: 'row img-bar' }, input, h('button', { class: 'btn small primary', onclick: () => run(input.value.trim()) }, icon('search', 14), ' Find'),
      h('button', { class: 'btn small', title: 'AI draws an illustration (SVG) of the passage', onclick: draw }, icon('feather', 14), ' Draw it (AI)')),
    chips, status, drawOut, grid,
    h('p', { class: 'muted small' }, 'Pictures: Wikimedia Commons (free licences — keep the credit when you reuse one).'))
  floatWin({ title: 'Images', iconName: 'image', body, cls: 'img-win', key: 'images', width: 720, height: 640 })
  ;(async () => {
    status.textContent = 'Finding good search words…'
    const qs = text ? await terms(text, context) : []
    chips.replaceChildren(...qs.map(q => h('button', { class: 'chip', onclick: () => run(q) }, q)))
    if (qs[0]) run(qs[0]); else status.textContent = 'Type what you want to see'
  })()
}
