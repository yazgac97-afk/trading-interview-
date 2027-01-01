// Progress of the earlier version of the app (lessons finished there). Read only: the old record is never changed here.
import { store } from '../core.js'; let old = null;
const read = () => { if (old) return old; let j = null; try { j = JSON.parse(globalThis.tmDesk?.load?.() || 'null'); } catch { j = null; } if (!j) { try { j = JSON.parse(localStorage.getItem('quantum-zero-1') || 'null'); } catch { j = null; } } return (old = j || {}); };
export const oldLessons = () => { const d = read().L || read().done || {}; return Object.keys(d).filter((k) => d[k] && (typeof d[k] !== 'object' || d[k].done || d[k].d || d[k].ok)); };
export const oldDone = (id) => !!store.get('lab.les', {})[id] || oldLessons().includes(id); export const markLes = (id, v) => { const o = store.get('lab.les', {}); if (v) o[id] = Date.now(); else delete o[id]; store.set('lab.les', o); };
