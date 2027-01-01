// The shell around the page (Windows program or Android app). Loaded before everything else, because it may bring back saved work.
const D = globalThis.tmDesk, A = globalThis.TMAndroid;
const mine = (k) => k.startsWith('qz.') && !k.startsWith('qz.ai.key') && k !== 'qz.restore';
const all = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (mine(k)) o[k] = localStorage.getItem(k); } return o; };
// Windows: a second copy of the progress in a file next to the program's data; used only when the browser storage is empty
if (D?.load3) {
  try { if (!Object.keys(all()).length) { const o = JSON.parse(D.load3() || 'null'); if (o?.data) for (const [k, v] of Object.entries(o.data)) if (mine(k) && typeof v === 'string') localStorage.setItem(k, v); } } catch (e) { console.error(e); }
  let dirty = false; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (this === localStorage && mine(String(k))) dirty = true; };
  const save = () => { if (!dirty) return; dirty = false; const data = all(); if (Object.keys(data).length) D.save3(JSON.stringify({ app: 'quantum-from-zero', v: 1, t: Date.now(), data })); };
  setInterval(save, 8000); addEventListener('pagehide', save); addEventListener('beforeunload', save); document.addEventListener('visibilitychange', save);
}
// Android: the page's clipboard calls go to the phone
if (A?.copy) {
  const write = async (items) => { const x = items[0], get = async (t) => (x.types.includes(t) ? await (await x.getType(t)).text() : ''); const t = await get('text/plain'), ht = await get('text/html'); if (!t && !ht) throw new Error('no text'); A.copy(t, ht); };
  try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => A.copy(String(t), ''), write, readText: async () => A.paste() } }); } catch (e) { console.error(e); }
}
// the bars of the phone and the first colour of the window follow the theme
const hex = (c) => { const m = c.match(/[\d.]+/g); return m ? '#' + m.slice(0, 3).map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('') : null; };
let last = ''; const paint = () => { if (!document.body) return; const c = hex(getComputedStyle(document.body).backgroundColor); if (!c || c === last) return; last = c; const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), dark = r * 0.3 + g * 0.6 + b * 0.1 < 128; try { if (A?.look) A.look(c, dark); else A?.bars?.(dark); D?.bg?.(c); } catch (e) { console.error(e); } };
if (A || D) { new MutationObserver(() => requestAnimationFrame(paint)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style'] }); addEventListener('load', () => setTimeout(paint, 60)); }
// a file for the person: on the phone through its share window
export const shareFile = (name, text, mime) => { if (!A?.share) return false; const b = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); A.share('', '', name, btoa(s), mime); return true; };
