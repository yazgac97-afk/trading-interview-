// Tiny SVG charts for the simulators (no dependencies). All sizes in a 560×260 viewBox.
let W = 560
const H = 260, L = 54, R = 16, T = 16, B = 38
/** width in real pixels, so the letters stay readable on a phone */
export const setW = w => { W = Math.max(280, Math.min(760, Math.round(w))) }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function ticks(a, b, n = 5) {
  const span = b - a || 1, raw = span / n, mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw
  const out = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10))
  return out
}
const lab = v => Math.abs(v) >= 1e6 ? +(v / 1e6).toFixed(2) + 'm' : Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : String(+v.toFixed(4))

// spec: { x:[min,max], y:[min,max], xlabel, ylabel, lines:[{pts:[[x,y]...], dash, accent}], dots:[{x,y,label,anchor}],
//         vlines:[{x,label}], hlines:[{y,label}], band:{x0,x1,label}, xticks, yticks }
export function plot(spec) {
  const [x0, x1] = spec.x, [y0, y1] = spec.y
  const sx = x => L + (x - x0) / (x1 - x0 || 1) * (W - L - R)
  const sy = y => H - B - (y - y0) / (y1 - y0 || 1) * (H - T - B)
  const out = [`<svg class="sim-plot" viewBox="0 0 ${W} ${H}" role="img">`], used = [], notes = []
  // a label stays inside the picture and does not sit on another label
  const say = (x, y, text, up = -7, dx = 6, end = false) => {
    text = String(text); const w = text.length * 6.5; if (!end && x + dx + w > W - 2) end = true; if (end && x - dx - w < L - 40) end = false
    const x0 = end ? x - dx - w : x + dx, tries = up < 0 ? [up, 15, up - 15, 30, up - 30, 45] : [up, -7, up + 15, -22, up + 30, -37]
    let yy = null; for (const t of tries) { const c = Math.max(T + 9, Math.min(H - B - 5, y + t)); if (!used.some(b => x0 < b[2] && x0 + w > b[0] && Math.abs(c - b[1]) < 13)) { yy = c; break } } yy ??= Math.max(T + 9, Math.min(H - B - 5, y + up))
    used.push([x0, yy, x0 + w]); notes.push(`<text x="${(end ? x - dx : x + dx).toFixed(1)}" y="${yy.toFixed(1)}" class="sim-small" text-anchor="${end ? 'end' : 'start'}">${esc(text)}</text>`)
  }
  if (spec.band) out.push(`<rect x="${sx(spec.band.x0)}" y="${T}" width="${Math.max(0, sx(spec.band.x1) - sx(spec.band.x0))}" height="${H - T - B}" class="sim-band"/>`,
    '')
  if (spec.band?.label) { const m = (sx(spec.band.x0) + sx(spec.band.x1)) / 2, w = String(spec.band.label).length * 6.5, x = Math.min(W - w / 2 - 4, Math.max(L + w / 2, m)); used.push([x - w / 2, T + 12, x + w / 2]); notes.push(`<text x="${x}" y="${T + 12}" class="sim-small" text-anchor="middle">${esc(spec.band.label)}</text>`) }
  for (const t of spec.yticks || ticks(y0, y1)) out.push(`<line x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}" class="sim-grid"/><text x="${L - 6}" y="${sy(t) + 4}" class="sim-tick" text-anchor="end">${lab(t)}</text>`)
  for (const t of spec.xticks || ticks(x0, x1)) out.push(`<text x="${sx(t)}" y="${H - B + 16}" class="sim-tick" text-anchor="middle">${esc(spec.xfmt ? spec.xfmt(t) : lab(t))}</text>`)
  out.push(`<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="sim-axis"/><line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" class="sim-axis"/>`)
  if (y0 < 0 && y1 > 0) out.push(`<line x1="${L}" x2="${W - R}" y1="${sy(0)}" y2="${sy(0)}" class="sim-zero"/>`)
  for (const v of spec.vlines || []) { out.push(`<line x1="${sx(v.x)}" x2="${sx(v.x)}" y1="${T}" y2="${H - B}" class="sim-vline"/>`); if (v.label) say(sx(v.x), T + 12, v.label, 0, 4) }
  for (const v of spec.hlines || []) { out.push(`<line x1="${L}" x2="${W - R}" y1="${sy(v.y)}" y2="${sy(v.y)}" class="sim-vline"/>`); if (v.label) say(W - R, sy(v.y), v.label, -5, 4, true) }
  for (const l of spec.lines || []) {
    const d = l.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(Math.max(y0, Math.min(y1, y))).toFixed(1)}`).join('')
    if (l.fill) { out.push(`<path d="${d}Z" class="sim-area"/>`); continue }
    out.push(`<path d="${d}" class="${l.faint ? 'sim-faint' : l.accent ? 'sim-line-a' : 'sim-line'}${l.dash ? ' sim-dash' : ''}"/>`)
    if (l.label) { const [x, y] = l.pts[Math.min(l.pts.length - 1, l.labelAt ?? 0)]; say(sx(x), sy(Math.max(y0, Math.min(y1, y))), l.label, l.below ? 15 : -7) }
  }
  for (const p of spec.dots || []) { out.push(`<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="4.5" class="sim-dot"/>`); if (p.label) say(sx(p.x), sy(p.y), p.label, -8, 8, p.anchor === 'end') }
  out.push(...notes)
  if (spec.xlabel) out.push(`<text x="${(L + W - R) / 2}" y="${H - 4}" class="sim-lab" text-anchor="middle">${esc(spec.xlabel)}</text>`)
  if (spec.ylabel) out.push(`<text x="12" y="${(T + H - B) / 2}" class="sim-lab" text-anchor="middle" transform="rotate(-90 12 ${(T + H - B) / 2})">${esc(spec.ylabel)}</text>`)
  out.push('</svg>')
  return out.join('')
}

// bars: [{label, value, accent, note}], optional zero-centred
export function bars(items, { fmt = v => lab(v), height = 200 } = {}) {
  const L = 14, R = 14
  const max = Math.max(1e-9, ...items.map(i => Math.abs(i.value)))
  const neg = items.some(i => i.value < 0)
  const cw = (W - L - R) / items.length, wrap = t => { const w = String(t).split(' '), out = ['']; for (const x of w) { if (out[out.length - 1] && (out[out.length - 1] + ' ' + x).length * 6.4 > cw - 5) out.push(x); else out[out.length - 1] = (out[out.length - 1] + ' ' + x).trim() } return out }, labs = items.map(i => wrap(i.label)), ex = (Math.max(...labs.map(l => l.length)) - 1) * 14
  height += ex
  const n = items.length, bw = Math.min(80, (W - L - R) / n * 0.6), gap = (W - L - R) / n
  const low = height - 24 - ex, base = neg ? T + (low - T - 18) * Math.max(...items.map(i => i.value), 0) / ((Math.max(...items.map(i => i.value), 0) - Math.min(...items.map(i => i.value))) || 1) : low, scale = neg ? (low - T - 18) / ((Math.max(...items.map(i => i.value), 0) - Math.min(...items.map(i => i.value))) || 1) : (low - T) / max
  const out = [`<svg class="sim-plot" viewBox="0 0 ${W} ${height}" role="img">`, `<line x1="${L}" x2="${W - R}" y1="${base}" y2="${base}" class="sim-axis"/>`]
  items.forEach((it, i) => {
    const cx = L + gap * (i + 0.5), h = Math.abs(it.value) * scale, y = it.value >= 0 ? base - h : base
    out.push(`<rect x="${cx - bw / 2}" y="${y}" width="${bw}" height="${Math.max(h, 0.5)}" class="${it.accent ? 'sim-bar-a' : 'sim-bar'}"/>`,
      `<text x="${cx}" y="${it.value >= 0 ? y - 6 : y + h + 14}" class="sim-small" text-anchor="middle">${esc(fmt(it.value))}</text>`,
      ...labs[i].map((t, k) => `<text x="${cx}" y="${low + 18 + k * 14}" class="sim-tick" text-anchor="middle">${esc(t)}</text>`))
  })
  out.push('</svg>')
  return out.join('')
}

export const range = (a, b, n = 120) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
