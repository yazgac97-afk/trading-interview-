import DATA from '../data/course.json'
import { T, tex, plain, md, fx } from '../tex.js'
export { T, tex, plain, md, fx, DATA }
export const VERSION = '1.0.0'
// ───────── content index ─────────
export const BOOKS = DATA.books, LES = {}, ORDER = []
for (const b of BOOKS) { b.all = []; b.sections.forEach((s, i) => { s.i = i; s.book = b; s.lessons.forEach(l => { l.book = b; l.sec = s; l.bi = b.all.length; b.all.push(l); LES[l.id] = l; ORDER.push(l) }) }); b.nq = b.all.reduce((a, l) => a + (l.quiz?.length || 0), 0); b.nx = b.all.reduce((a, l) => a + (l.ex?.length || 0), 0); b.nd = b.all.reduce((a, l) => a + (l.drill?.length || 0), 0) }
export const BOOK = Object.fromEntries(BOOKS.map(b => [b.id, b]))
// ───────── what you have done, kept on this device ─────────
const KEY = 'tm-course-1', blank = () => ({ v: 1, set: { theme: 'auto', size: 1, lang: 'en', all: false }, L: {}, R: {}, X: {}, days: {}, last: {} })
export let S = blank()
const merge = o => { const b = blank(); return { ...b, ...o, set: { ...b.set, ...(o.set || {}) } } }
try { let raw = localStorage.getItem(KEY); if (!raw && globalThis.tmDesk) raw = globalThis.tmDesk.load(); if (raw) S = merge(JSON.parse(raw)) } catch { /* first start, or storage switched off */ }
let tm = 0
export function save(now) { clearTimeout(tm); const f = () => { const s = JSON.stringify(S); try { localStorage.setItem(KEY, s) } catch { } try { globalThis.tmDesk?.save(s) } catch { } }; if (now) f(); else tm = setTimeout(f, 150) }
addEventListener('pagehide', () => save(true)); document.addEventListener('visibilitychange', () => document.hidden && save(true))
export const setS = o => { S = merge(o); save(true) }
export const rec = id => (S.L[id] ||= {})
export const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) }
export const mark = () => { const d = today(); S.days[d] = (S.days[d] || 0) + 1; save() }
export const isDone = id => !!S.L[id]?.d
export const doneIn = ls => ls.filter(l => isDone(l.id)).length
export const nextOf = b => { const i = b.all.findIndex(l => l.id === S.last[b.id]); if (i >= 0 && !isDone(b.all[i].id)) return b.all[i]; return b.all.slice(Math.max(0, i)).find(l => !isDone(l.id)) || b.all.find(l => !isDone(l.id)) || null }
// ───────── language of the buttons (the lessons stay in English) ─────────
const TR = {
  'Courses': 'Kurslar', 'Trainers': 'Antrenörler', 'Review': 'Tekrar', 'Formulas': 'Formüller', 'Search': 'Ara', 'Settings': 'Ayarlar', 'Course outline': 'Kurs içeriği', 'Back to course': 'Kursa dön', 'Continue': 'Devam et', 'Start': 'Başla', 'Start the course': 'Kursa başla', 'Continue the course': 'Kaldığın yerden devam et', 'Course finished': 'Kurs bitti',
  'of': '/', 'done': 'tamam', 'You are here': 'Buradasın', 'Search lessons in this course': 'Bu kursta ders ara', 'Show more': 'Daha fazla', 'Show less': 'Daha az', 'Exercises': 'Alıştırmalar', 'Test your knowledge': 'Bilgini sına', 'Try it yourself': 'Kendin dene', 'Show the whole lesson': 'Dersin tamamını göster', 'Next step': 'Sonraki adım', 'Show the answer': 'Cevabı göster', 'Check': 'Kontrol et', 'Show solution': 'Çözümü göster', 'Solution': 'Çözüm', 'Got it': 'Yaptım', 'Almost': 'Az kaldı', 'Not yet': 'Olmadı', 'How did it go?': 'Nasıl gitti?', 'Your answer': 'Cevabın', 'Next lesson': 'Sonraki ders', 'Previous lesson': 'Önceki ders', 'Mark as done': 'Bitti olarak işaretle', 'Lesson done': 'Ders bitti', 'Goals': 'Hedefler', 'Hint': 'İpucu', 'Reset': 'Sıfırla', 'This lesson': 'Bu ders', 'Read': 'Okuma', 'Goals reached': 'Ulaşılan hedef', 'Quiz': 'Quiz', 'Related brainteasers': 'İlgili bilmeceler', 'Section test': 'Bölüm testi', 'Course exam': 'Kurs sınavı', 'questions': 'soru', 'lessons': 'ders', 'sections': 'bölüm', 'Try this': 'Şunu dene', 'What the numbers say': 'Rakamlar ne diyor', 'In the interview': 'Mülakatta', 'Memory hook': 'Akılda kalsın', 'Key idea': 'Ana fikir', 'Formula': 'Formül',
  'Right': 'Doğru', 'Not quite': 'Tam değil', 'Try again': 'Tekrar dene', 'Outline': 'İçindekiler', 'Close': 'Kapat', 'Ten questions': 'On soru', 'Endless': 'Sonsuz', 'The original ten': 'Orijinal sorular', 'Next question': 'Sonraki soru', 'Finish': 'Bitir', 'Start the test': 'Teste başla', 'Repeat the wrong ones': 'Yanlışları tekrarla', 'Back': 'Geri', 'due today': 'bugün tekrar', 'Turn over': 'Çevir', 'Forgot': 'Unuttum', 'Hard': 'Zor', 'Good': 'İyi',
  'Suggested plan': 'Önerilen plan', 'Values to know cold': 'Ezbere bilinecekler', 'Notation': 'Gösterim', 'Sources': 'Kaynaklar', 'About this course': 'Kurs hakkında', 'Theme': 'Tema', 'Same as the device': 'Cihazla aynı', 'Light': 'Açık', 'Dark': 'Koyu', 'Text size': 'Yazı boyutu', 'Small': 'Küçük', 'Normal': 'Normal', 'Large': 'Büyük', 'Language of the buttons': 'Buton dili', 'Lessons open': 'Dersler açılsın', 'Part by part': 'Bölüm bölüm', 'All at once': 'Hepsi birden', 'Move your progress': 'İlerlemeni taşı', 'Copy my progress': 'İlerlememi kopyala', 'Load progress': 'İlerlemeyi yükle', 'Start over': 'Baştan başla', 'Copied': 'Kopyalandı', 'Cancel': 'Vazgeç', 'Yes, delete everything': 'Evet, hepsini sil',
}
export const t = s => S.set.lang === 'tr' ? TR[s] ?? s : s
// ───────── DOM ─────────
export function h(tag, p = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v) }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c))
  return e
}
export const ICON = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6', check: 'M5 12.5l4.5 4.5L19 7.5', search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20', menu: 'M4 7h16M4 12h16M4 17h10', close: 'M6 6l12 12M18 6L6 18',
  book: 'M5 5.5A2 2 0 0 1 7 4h12v14H7a2 2 0 0 0-2 2zM5 20V5.5M9 8.5h6', cards: 'M8 4h11v13H8zM5 8v12h11', fx: 'M14 4c-3 0-3 2-3.500 5L9 17c-.5 3-2 3-4 3M7 10h7M14.500 13l5 6M19.500 13l-5 6', gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100', reset: 'M5 12a7 7 0 1 1 2.200 5.100M5 19v-4.500h4.500', bulb: 'M9 18h6M10 21h4M8.500 14.500A6 6 0 1 1 15.500 14.500c-.6.7-1 1.300-1 2h-5c0-.7-.4-1.300-1-2z',
}
export const icon = (k, c = '') => { const s = h('span', { class: 'ic ' + c, 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>`; return s }
export const btn = (label, on, c = '', p = {}) => h('button', { class: 'b ' + c, type: 'button', onclick: on, ...p }, label)
export const link = (href, c, ...k) => h('a', { href, class: c }, ...k)
export const go = x => { location.hash = x }
/** the four quarters of a lesson: read, chart goals, exercises, quiz */
export function dot(l, cur) {
  const p = prog(l), q = [p.read, p.goal, p.ex, p.quiz], arc = i => { const a = (i * 90 - 90 + 7) * Math.PI / 180, b = (i * 90 - 7) * Math.PI / 180, r = 8, c = 10; return `M${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}A${r} ${r} 0 0 1 ${(c + r * Math.cos(b)).toFixed(2)} ${(c + r * Math.sin(b)).toFixed(2)}` }
  const s = h('span', { class: 'dot' + (isDone(l.id) ? ' done' : '') + (cur ? ' cur' : ''), 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 20 20">${q.map((v, i) => `<path d="${arc(i)}" class="${v >= 1 ? 'on' : v > 0 ? 'half' : ''}"/>`).join('')}${isDone(l.id) ? '<path class="tick" d="M6.500 10.300l2.400 2.400l4.700-5"/>' : ''}</svg>`; return s
}
export let seqLen = () => 1, goalCount = () => 0
export const setCounters = (a, b) => { seqLen = a; goalCount = b }
export function prog(l) {
  const r = S.L[l.id] || {}, n = seqLen(l), g = goalCount(l), k = o => Object.keys(o || {}).length
  return { read: l.drill ? (r.dr ? 1 : 0) : Math.min(1, (r.o || 0) / n), goal: g ? k(r.g) / g : isDone(l.id) ? 1 : 0, ex: l.ex ? k(r.e) / l.ex.length : isDone(l.id) ? 1 : 0, quiz: l.quiz ? k(r.q) / l.quiz.length : isDone(l.id) ? 1 : 0, g, gd: k(r.g), xd: k(r.e), qd: k(r.q) }
}
// ───────── spaced review ─────────
const GAP = [0, 1, 3, 7, 16, 35, 90]
export const addCard = (id, now) => { if (!S.R[id]) S.R[id] = { i: 1, d: today() + (now ? 0 : 1) }; else if (now) S.R[id] = { i: 0, d: today() } }
export const due = () => Object.keys(S.R).filter(k => S.R[k].d <= today() && cardOf(k))
export function grade(id, g) { const r = S.R[id]; r.i = g === 0 ? 0 : g === 1 ? Math.max(1, r.i) : Math.min(GAP.length - 1, r.i + 1); r.d = today() + (g === 0 ? 0 : GAP[r.i]); mark() }
export const forms = l => l.b.filter(b => b.t === 'box' && b.k === 'formula'), hook = l => l.b.find(b => b.t === 'box' && b.k === 'hook'), gloss = l => l.b.find(b => b.t === 'cards')
export function cardOf(k) {
  const [ty, id, i] = k.split(':')
  if (ty === 'v') { const v = BOOK[id]?.vals?.[+i]; return v && { ty, book: BOOK[id], front: v[0], back: v[1] } }
  const l = LES[id]; if (!l) return null
  if (ty === 'f') { const f = forms(l)[+i]; return f && { ty, l, front: f.title === 'Formula' ? l.title : f.title, back: f.b } }
  if (ty === 'h') { const f = hook(l); return f && { ty, l, front: l.title, back: f.b } }
  if (ty === 'g') { const f = gloss(l)?.c[+i]; return f && { ty, l, front: f[0], back: f[1] } }
  if (ty === 'q') { const q = l.quiz?.[+i]; return q && { ty, l, q } }
  if (ty === 'x') { const x = l.ex?.find(x => x.n === i); return x && { ty, l, x } }
}
export const learned = l => { forms(l).forEach((_, i) => addCard(`f:${l.id}:${i}`)); if (hook(l)) addCard(`h:${l.id}`); gloss(l)?.c.forEach((_, i) => addCard(`g:${l.id}:${i}`)) }
// ───────── typed numbers ─────────
export function parseNum(s) {
  let x = String(s).trim().replace(/\s|[$€£¥¢]/g, '').replace(/[−–]/g, '-').replace(/^\+/, ''); if (!x) return null
  const pct = /%$/.test(x); x = x.replace(/%$/, ''); let m = 1; if (/[kK]$/.test(x)) { m = 1e3; x = x.slice(0, -1) } else if (/m$/i.test(x)) { m = 1e6; x = x.slice(0, -1) }
  if (/^-?\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/.test(x)) { const [a, b] = x.split('/').map(Number); return b ? { v: a / b * m, pct, dec: 9 } : null }
  if (x.includes(',') && !x.includes('.')) x = /^-?[1-9]\d{0,2}(,\d{3})+$/.test(x) ? x.replace(/,/g, '') : x.replace(',', '.'); else x = x.replace(/,/g, '')
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(x)) return null
  return { v: +x * m, pct, dec: (x.split('.')[1] || '').length, sig: x.replace(/^-?0*\.?0*/, '').replace('.', '').length }
}
export function same(a, v) { // is the typed number a the result v?
  const eq = (t, w, dec, sig) => Math.abs(t - w) <= Math.max(Math.abs(w) * 0.011, 1e-9) || (sig >= 2 && Math.abs(t - w) <= 0.5001 * 10 ** -dec)
  const c = [[a.v, a.dec]]; if (a.pct) c.push([a.v / 100, a.dec + 2]); else if (Math.abs(v) < 1 && Math.abs(a.v) >= 1) c.push([a.v / 100, a.dec + 2]); else if (Math.abs(v) >= 1 && Math.abs(a.v) < 1) c.push([a.v * 100, a.dec - 2])
  if (c.some(([t, d]) => eq(t, v, d, a.sig ?? 9))) return 'yes'
  return c.some(([t, d]) => eq(-t, v, d, a.sig ?? 9)) && v !== 0 ? 'sign' : 'no'
}
export const shuffle = (a, r = Math.random) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }
/** a formula that is too wide first goes on several lines (at its own gaps), then shrinks a little, then wraps */
const cut = x => { const out = ['']; let d = 0; for (let i = 0; i < x.length; i++) { if (x.startsWith('\\begin', i)) d++; else if (x.startsWith('\\end', i)) d--; else if (x.startsWith('\\left', i) && !/[a-z]/.test(x[i + 5])) d++; else if (x.startsWith('\\right', i) && !/[a-z]/.test(x[i + 6])) d--; if (x[i] === '{') d++; else if (x[i] === '}') d--; const m = d === 0 && /^\\q?quad(?![a-z])/.exec(x.slice(i, i + 7)); if (m) { out.push(''); i += m[0].length - 1; continue } if (x[i] === '\\') { out[out.length - 1] += x[i] + (x[i + 1] ?? ''); i++; continue } out[out.length - 1] += x[i] } return out.map(s => s.trim()).filter(s => s && !/^[,;.]$/.test(s)) }
export function fit(root) {
  for (const m of root.querySelectorAll('.math')) {
    m._tex ??= m.dataset.tex
    if (!m.firstElementChild || !m.clientWidth) continue
    if (m._cut) { m.innerHTML = m._cut; m._cut = null } m.style.fontSize = ''; m.classList.remove('wrap'); const w = m.clientWidth; let s = m.scrollWidth; if (s <= w + 1) continue
    if (m._tex && w / s < 0.93) { const al = /^\\begin\{aligned\}([\s\S]*)\\end\{aligned\}$/.exec(m._tex), p = al && !/\\begin/.test(al[1]) ? al[1].split(/\\\\(?:\[[^\]]*\])?/).flatMap(x => cut(x.replace(/&/g, ''))).filter(Boolean) : cut(m._tex); if (p.length > 1) { m._cut = m.innerHTML; m.innerHTML = p.map(x => tex(x, true, m._ans)).join(''); s = m.scrollWidth } }
    let f = 1; for (let k = 0; k < 4 && s > w + 1 && f > 0.74; k++) { f = Math.max(0.74, f * w / s * 0.99); m.style.fontSize = f + 'em'; s = m.scrollWidth }
    if (s > w + 1) { if (m.scrollWidth > w + 2 && !/\\begin/.test(m._tex || '\\begin')) m.classList.add('wrap') }
  }
}
