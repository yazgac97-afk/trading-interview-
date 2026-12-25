export class Emitter {
  #l = new Map()
  on(ev, fn) { if (!this.#l.has(ev)) this.#l.set(ev, new Set()); this.#l.get(ev).add(fn); return () => this.#l.get(ev).delete(fn) }
  emit(ev, data) { for (const fn of this.#l.get(ev) ?? []) { try { fn(data) } catch (e) { console.error(e) } } }
}

/** Ray-casting point-in-polygon. pts: [{x,y}] */
export function inPolygon(x, y, pts) {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside
  }
  return inside
}

export function bboxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y) }
  return { left: x0, top: y0, right: x1, bottom: y1, width: x1 - x0, height: y1 - y0 }
}

export const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

/** Check if a rect is meaningfully inside the polygon (center or ≥2 corners). */
export function rectInPolygon(r, pts) {
  if (inPolygon(r.left + r.width / 2, r.top + r.height / 2, pts)) return true
  let n = 0
  for (const [x, y] of [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]]) if (inPolygon(x, y, pts)) n++
  return n >= 2
}

/** Downscale a canvas to a JPEG/PNG data URL with max dimension. */
export function canvasToDataURL(canvas, max = 1800) {
  let { width, height } = canvas
  if (!width || !height) return null
  const k = Math.min(1, max / Math.max(width, height))
  let c = canvas
  if (k < 1) {
    c = document.createElement('canvas')
    c.width = Math.round(width * k); c.height = Math.round(height * k)
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height)
  }
  return c.toDataURL('image/png')
}
