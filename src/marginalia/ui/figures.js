// Figures inside Image → Text: the AI marks each chart/graph/diagram with [[FIGURE n: x0,y0,x1,y1 | caption]];
// we cut that box out of the original image and put the picture back into the text at that spot.
const FIG_RE = /\[\[\s*FIGURE(?:\s+(\d+))?\s*:\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:\|\s*([^\]]*?))?\s*\]\]/gi

export const hasFigures = md => FIG_RE.test(md) && !(FIG_RE.lastIndex = 0)

/** While streaming: show a placeholder where a figure will go. */
export const figurePreview = md => String(md).replace(FIG_RE, (_, n, a, b, c, d, cap) => `\n\n*▣ ${(cap || 'Figure').trim()} — cutting it out…*\n\n`)

const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })

/**
 * 8.8.9: the AI's box is only a hint. Snap it to the real drawing: grow each edge while there is ink next to it
 * (until a clear white gap), then trim white margins — so diagrams are not cut off and no text lines ride along.
 */
function snapBox(ctx, W, H, a, b, c, d) {
  const data = ctx.getImageData(0, 0, W, H).data
  const ink = (x, y) => { const i = (y * W + x) * 4; return data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11 < 215 }
  let x0 = Math.round(a * W), y0 = Math.round(b * H), x1 = Math.min(W - 1, Math.round(c * W) - 1), y1 = Math.min(H - 1, Math.round(d * H) - 1)
  const rowInk = (y, xa, xb) => { for (let x = xa; x <= xb; x++) if (ink(x, y)) return true; return false }
  const colInk = (x, ya, yb) => { for (let y = ya; y <= yb; y++) if (ink(x, y)) return true; return false }
  // longest unbroken run of ink along a row / column — a frame or axis line, not words
  const rowRun = (y, xa, xb) => { let best = 0, run = 0; for (let x = xa; x <= xb; x++) { if (ink(x, y)) { if (++run > best) best = run } else run = 0 } return best }
  const colRun = (x, ya, yb) => { let best = 0, run = 0; for (let y = ya; y <= yb; y++) { if (ink(x, y)) { if (++run > best) best = run } else run = 0 } return best }
  const gapY = Math.max(6, Math.round(H * 0.012)), gapX = Math.max(6, Math.round(W * 0.012))
  const maxY = Math.round(H * 0.15), maxX = Math.round(W * 0.15)
  // grow while the edge touches ink (something is cut off), stop at a clear white gap
  const grow = (pos, step, limit, test, gap, max) => {
    if (!test(pos)) return pos
    let p = pos, white = 0, moved = 0, last = pos
    while (p + step >= 0 && p + step <= limit && moved < max) { p += step; moved++; if (test(p)) { white = 0; last = p } else if (++white >= gap) break }
    return last
  }
  // a frame line just outside the box (the book's figure frame / an axis) is part of the figure
  const frame = (pos, step, limit, run, len, near) => {
    for (let p = pos + step, k = 0; p >= 0 && p <= limit && k < near; p += step, k++) if (run(p) >= len * 0.5) return p
    return pos
  }
  for (let pass = 0; pass < 2; pass++) {
    const wBox = x1 - x0 + 1, hBox = y1 - y0 + 1
    y0 = frame(y0, -1, H - 1, y => rowRun(y, x0, x1), wBox, Math.round(H * 0.06))
    y1 = frame(y1, 1, H - 1, y => rowRun(y, x0, x1), wBox, Math.round(H * 0.06))
    x0 = frame(x0, -1, W - 1, x => colRun(x, y0, y1), hBox, Math.round(W * 0.06))
    x1 = frame(x1, 1, W - 1, x => colRun(x, y0, y1), hBox, Math.round(W * 0.06))
    y0 = grow(y0, -1, H - 1, y => rowInk(y, x0, x1), gapY, maxY)
    y1 = grow(y1, 1, H - 1, y => rowInk(y, x0, x1), gapY, maxY)
    x0 = grow(x0, -1, W - 1, x => colInk(x, y0, y1), gapX, maxX)
    x1 = grow(x1, 1, W - 1, x => colInk(x, y0, y1), gapX, maxX)
  }
  const pad = Math.max(6, Math.round(Math.min(W, H) * 0.01))
  return [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(W, x1 + pad + 1), Math.min(H, y1 + pad + 1)]
}

async function crop(src, x0, y0, x1, y1) {
  const img = await loadImg(src)
  const W = img.naturalWidth, H = img.naturalHeight
  let [a, b, c, d] = [x0, y0, x1, y1].map(v => Math.max(0, Math.min(1, +v)))
  if (c < a) [a, c] = [c, a]
  if (d < b) [b, d] = [d, b]
  if ((c - a) * W < 8 || (d - b) * H < 8) return null
  const full = document.createElement('canvas'); full.width = W; full.height = H
  const fctx = full.getContext('2d', { willReadFrequently: true }); fctx.fillStyle = '#fff'; fctx.fillRect(0, 0, W, H); fctx.drawImage(img, 0, 0)
  let box
  try { box = snapBox(fctx, W, H, a, b, c, d) } catch { box = [a * W, b * H, c * W, d * H].map(Math.round) }
  const [sx, sy, ex, ey] = box, w = ex - sx, h = ey - sy
  if (w < 12 || h < 12) return null
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h)
  ctx.drawImage(full, sx, sy, w, h, 0, 0, w, h)
  const png = cv.toDataURL('image/png')
  return png.length < 3_500_000 ? png : cv.toDataURL('image/jpeg', 0.9)
}

/** Replace figure markers with the cropped pictures. images[i] = source image of grab/page i+1. */
export async function insertFigures(md, images) {
  const src = (images || []).filter(Boolean)
  if (!src.length) return String(md).replace(FIG_RE, (_, n, a, b, c, d, cap) => `*[Figure: ${(cap || '').trim()}]*`)
  const jobs = []
  String(md).replace(FIG_RE, (m, n, a, b, c, d, cap) => { jobs.push({ m, n: Math.max(1, +n || 1), box: [a, b, c, d], cap: (cap || 'Figure').trim() }); return m })
  let out = String(md)
  for (const j of jobs) {
    let png = null
    try { png = await crop(images[j.n - 1] || src[0], ...j.box) } catch {}
    const alt = j.cap.replace(/[\[\]]/g, '')
    out = out.replace(j.m, png ? `\n\n![${alt}](${png})\n\n` : `*[Figure: ${alt}]*`)
  }
  return out
}

/** For plain-text copies: pictures become a short [Figure: caption] line. */
export const stripImages = md => String(md).replace(/!\[([^\]]*)\]\(data:[^)]+\)/g, (_, c) => `[Figure: ${c || 'image'}]`)
