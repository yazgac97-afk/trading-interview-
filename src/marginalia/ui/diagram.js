// AI-drawn diagrams (SVG): copy as image (pastes into OneNote/Word), save PNG/SVG, pick a diagram kind.
import { h, icon, toast } from './dom.js'
import { DIAGRAM_KINDS } from '../ai/prompts.js'

export function svgSource(svg) {
  const c = svg.cloneNode(true)
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  return new XMLSerializer().serializeToString(c)
}

/** SVG element → PNG data URL (2× for crisp pasting). */
export async function svgToPNG(svg, scale = 2) {
  const src = svgSource(svg)
  const vb = svg.viewBox?.baseVal
  const w = (vb?.width || svg.clientWidth || 800), hgt = (vb?.height || svg.clientHeight || 500)
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)
  await img.decode()
  const c = document.createElement('canvas'); c.width = w * scale; c.height = hgt * scale
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/png')
}

const download = (href, name) => { const a = h('a', { href, download: name }); MG().append(a); a.click(); a.remove() }

export async function diagramAction(act, svg) {
  const name = `diagram-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`
  try {
    if (act === 'svg') { download('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgSource(svg)), name + '.svg'); return }
    const png = await svgToPNG(svg)
    if (act === 'png') { download(png, name + '.png'); return }
    const { copyImageData } = await import('./clip.js')
    await copyImageData(png, 'Diagram copied — paste into OneNote (Ctrl+V)')
  } catch (e) { console.warn(e); toast('Could not copy the image here — use Save PNG') }
}

/** Small menu to choose the kind of diagram. Resolves to a kind id or null. */
export function pickDiagramKind(anchor) {
  return new Promise(resolve => {
    document.querySelector('.popover')?.remove()
    const pop = h('div', { class: 'popover menu-pop diagram-kinds' },
      h('div', { class: 'menu-head' }, 'Draw a diagram'),
      DIAGRAM_KINDS.map(([k, l]) => h('button', { class: 'menu-item', onclick: () => { pop.remove(); resolve(k) } }, icon(k === 'auto' ? 'sparkles' : 'image', 16), l)))
    MG().append(pop)
    const r = anchor.getBoundingClientRect()
    pop.style.top = Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8) + 'px'
    pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'
    setTimeout(() => document.addEventListener('pointerdown', function close(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close); resolve(null) } }), 0)
  })
}
