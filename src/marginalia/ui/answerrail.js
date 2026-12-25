// 8.8.9: a slim vertical strip on the right of the answers — one button per AI answer (number + the tool's icon,
// full name on hover). Click = jump to that answer (and unfold it); right-click = delete it. The answer in view is lit.
import { h, icon } from './dom.js'

/**
 * scrollEl: the element that scrolls the answers. selector: CSS for one answer inside it.
 * Each answer element may carry data-rail-label / data-rail-icon, and el._answer.remove() for deleting.
 */
export function answerRail(listEl, selector, fixedScroll = null) {
  const rail = h('nav', { class: 'ans-rail', 'aria-label': 'Answers' })
  let items = [], raf = 0, scrollEl = null, host = null
  const findScroll = () => {
    if (fixedScroll) return fixedScroll
    for (let e = listEl.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 20) return e }
    for (let e = listEl.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowY; if (o === 'auto' || o === 'scroll') return e }
    return null
  }
  const attach = () => {
    const sc = findScroll()
    if (!sc || !sc.parentElement) return false
    if (sc !== scrollEl) {
      scrollEl?.removeEventListener('scroll', onScroll)
      host?.classList.remove('ans-rail-host', 'has-rail')
      scrollEl = sc; host = sc.parentElement
      host.classList.add('ans-rail-host'); scrollEl.classList.add('ans-rail-scroll')
      host.append(rail)
      scrollEl.addEventListener('scroll', onScroll, { passive: true })
      ro.disconnect(); ro.observe(scrollEl)
    }
    return true
  }
  const place = () => {
    if (!scrollEl) return
    const r = scrollEl.getBoundingClientRect(), hr = host.getBoundingClientRect()
    rail.style.top = (r.top - hr.top + host.scrollTop) + 'px'
    rail.style.height = r.height + 'px'
  }
  const ro = new ResizeObserver(() => place())
  const onScroll = () => requestAnimationFrame(() => active())
  const active = () => {
    if (!items.length) return
    if (!scrollEl) return
    const top = scrollEl.getBoundingClientRect().top + 40
    let cur = items[0]
    for (const it of items) if (it.el.getBoundingClientRect().top <= top) cur = it
    for (const it of items) it.btn.classList.toggle('on', it === cur)
    if (rail.scrollHeight > rail.clientHeight) cur.btn.scrollIntoView?.({ block: 'nearest' })
  }
  const build = () => {
    const els = [...listEl.querySelectorAll(selector)]
    if (els.length < 2) { host?.classList.remove('has-rail'); rail.replaceChildren(); items = []; return }
    if (!attach()) return
    items = els.map((el, i) => {
      const label = el.dataset.railLabel || el.querySelector('.msg-label, .snip-card-head b')?.textContent || `Answer ${i + 1}`
      const btn = h('button', { class: 'ar-btn' + (el.classList.contains('error') ? ' err' : ''), title: `${i + 1} · ${label}`,
        onclick: () => { el.classList.remove('closed'); el.querySelector('.msg-fold, .fold-btn')?.replaceChildren(icon('chevD', 15)); el.scrollIntoView({ block: 'start', behavior: 'smooth' }) },
        oncontextmenu: e => { if (el._answer?.remove) { e.preventDefault(); e.stopPropagation(); el._answer.remove() } } },
        h('span', { class: 'ar-n' }, String(i + 1)), icon(el.dataset.railIcon || 'sparkles', 14))
      return { el, btn }
    })
    rail.replaceChildren(...items.map(x => x.btn))
    host.classList.toggle('has-rail', items.length >= 2)
    requestAnimationFrame(() => { place(); active() })
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; build() }) }
  new MutationObserver(later).observe(listEl, { childList: true, subtree: false })
  later()
  return { refresh: later }
}
