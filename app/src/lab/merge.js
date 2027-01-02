// Backup merge for the lab keys: union of answers, mistakes and sessions; the newer state of each skill wins, counts never shrink.
export function mergeLab(key, curTxt, newTxt) { const cur = curTxt ? JSON.parse(curTxt) : null, nw = JSON.parse(newTxt); if (cur == null) return JSON.stringify(nw);
  if (key === 'qz.lab.st') { for (const [id, b] of Object.entries(nw)) { const a = cur[id]; if (!a) { cur[id] = b; continue; } const k = (x) => x.join('|'); const seen = new Set(a.r.map(k)); const r = a.r.concat((b.r || []).filter((x) => !seen.has(k(x)))).map((x, i) => [x, i]).sort((p, q) => p[0][2] - q[0][2] || p[1] - q[1]).map((x) => x[0]).slice(-40); const w = (b.t || 0) > (a.t || 0) ? { ...a, ...b } : { ...b, ...a }; const n = Math.max(a.n, b.n, r.length); cur[id] = { ...w, r, n, c: Math.min(n, Math.max(a.c, b.c)) }; } return JSON.stringify(cur); }
  if (key === 'qz.lab.mis') { const k = (x) => x.key || `${x.id}|${x.seed}|${x.d}`; const m = new Map(cur.map((x) => [k(x), x])); for (const x of nw) { const o = m.get(k(x)); if (!o || (x.t || 0) > (o.t || 0)) m.set(k(x), x); } return JSON.stringify([...m.values()].sort((a, b) => a.t - b.t).slice(-400)); }
  if (key === 'qz.lab.log') { const s = new Set(cur.map((x) => x.t)); return JSON.stringify(cur.concat(nw.filter((x) => !s.has(x.t))).sort((a, b) => a.t - b.t).slice(-300)); }
  if (key === 'qz.lab.path') { const e = (cur.ex = cur.ex || {}); for (const [id, b] of Object.entries(nw.ex || {})) { const a = e[id]; e[id] = !a ? b : { ...((b.t || 0) > (a.t || 0) ? b : a), best: Math.max(a.best || 0, b.best || 0) }; } return JSON.stringify(cur); }
  if (key === 'qz.lab.fc') { for (const [id, b] of Object.entries(nw)) if (!cur[id] || b.due > cur[id].due) cur[id] = b; return JSON.stringify(cur); }
  if (key === 'qz.lab.mem' || key === 'qz.lab.book' || key === 'qz.lab.done') { for (const [id, b] of Object.entries(nw)) if (!cur[id] || (b.t || 0) > (cur[id].t || 0)) cur[id] = b; return JSON.stringify(cur); }
  if (key === 'qz.lab.sums') { for (const [id, b] of Object.entries(nw)) if (!cur[id] || b.at > cur[id].at) cur[id] = b; return JSON.stringify(cur); }
  if (key === 'qz.lab.freq') { for (const [id, b] of Object.entries(nw)) if (!cur[id] || b[0] > cur[id][0]) cur[id] = b; return JSON.stringify(cur); }
  if (key === 'qz.lab.prod') { for (const [id, m] of Object.entries(nw)) { const c = (cur[id] = cur[id] || {}); for (const [k, b] of Object.entries(m)) if (!c[k] || b[0] > c[k][0]) c[k] = b; } return JSON.stringify(cur); }
  if (key === 'qz.lab.notes') { const s = new Map(cur.map((x) => [x.id, x])); for (const x of nw) if (!s.has(x.id)) s.set(x.id, x); return JSON.stringify([...s.values()].sort((a, b) => b.t - a.t)); }
  if (key === 'qz.lab.pp') { for (const [id, b] of Object.entries(nw)) if (!cur[id] || b[1] > cur[id][1]) cur[id] = b; return JSON.stringify(cur); }
  if (key === 'qz.lab.ppgh') { const s = new Set(cur.map((x) => x.t)); return JSON.stringify(cur.concat(nw.filter((x) => !s.has(x.t))).sort((a, b) => a.t - b.t).slice(-600)); }
  if (key === 'qz.lab.px' || key === 'qz.lab.skp' || key === 'qz.lab.tr' || key === 'qz.lab.rd') return JSON.stringify({ ...nw, ...cur });
  if (key === 'qz.lab.sv') return JSON.stringify({ ...nw, ...cur });
  if (key === 'qz.lab.cgs') { for (const [id, b] of Object.entries(nw)) if (!cur[id] || (b.t || 0) > (cur[id].t || 0)) cur[id] = b; return JSON.stringify(cur); }
  if (key === 'qz.lab.cgr') { const s = new Set(cur.map((x) => x.t)); return JSON.stringify(cur.concat(nw.filter((x) => !s.has(x.t))).sort((a, b) => a.t - b.t).slice(-500)); }
  if (key === 'qz.lab.crh') { for (const [m, l] of Object.entries(nw)) { const o = cur[m] || [], s = new Set(o.map((x) => x[0])); cur[m] = o.concat(l.filter((x) => !s.has(x[0]))).sort((a, b) => a[0] - b[0]).slice(-1000); } return JSON.stringify(cur); }
  return curTxt; }
