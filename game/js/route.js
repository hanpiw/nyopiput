// Graf jalan dan pencarian rute (A*), menghormati jalan satu arah dan larangan motor di tol.
import { DRIVE } from './map.js';
export class Roads {
  constructor(map) {
    this.map = map; this.nodes = []; const ids = new Map(); this.edges = [];
    const id = (x, z) => { const k = Math.round(x * 10) + ',' + Math.round(z * 10); if (!ids.has(k)) { ids.set(k, this.nodes.length); this.nodes.push({ x, z, out: [] }); } return ids.get(k); };
    for (const r of map.roads) { if (!DRIVE.has(r.c)) continue; for (let q = 0; q + 3 < r.p.length; q += 2) { const a = id(r.p[q], r.p[q + 1]), b = id(r.p[q + 2], r.p[q + 3]); if (a === b) continue; const len = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z), e = { a, b, len, r, both: !r.o }; this.edges.push(e); this.nodes[a].out.push([b, len]); if (!r.o) this.nodes[b].out.push([a, len]); } }
    this.#main();
  }
  // Hanya jaringan utama yang dipakai: dari tiap titiknya semua titik lain bisa dicapai.
  #main() {
    const N = this.nodes, back = N.map(() => []), order = [], seen = new Uint8Array(N.length), comp = new Int32Array(N.length).fill(-1), size = []; N.forEach((a, i) => a.out.forEach(([j]) => back[j].push(i)));
    for (let s = 0; s < N.length; s++) { if (seen[s]) continue; const st = [[s, 0]]; seen[s] = 1; while (st.length) { const t = st.at(-1), o = N[t[0]].out; if (t[1] < o.length) { const j = o[t[1]++][0]; if (!seen[j]) { seen[j] = 1; st.push([j, 0]); } } else { order.push(t[0]); st.pop(); } } }
    for (const s of order.reverse()) { if (comp[s] >= 0) continue; const st = [s], c = size.length; comp[s] = c; let n = 0; while (st.length) { const i = st.pop(); n++; for (const j of back[i]) if (comp[j] < 0) { comp[j] = c; st.push(j); } } size.push(n); }
    const top = size.indexOf(Math.max(...size)); this.edges = this.edges.filter(e => comp[e.a] === top && comp[e.b] === top);
    this.at = N.map(() => []); this.edges.forEach((e, i) => { e.i = i; this.at[e.a].push(e); this.at[e.b].push(e); });
  }
  snap(x, z) { let best = null; for (const e of this.edges) { const A = this.nodes[e.a], B = this.nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / (e.len * e.len))), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(x - px, z - pz); if (!best || d < best.d) best = { e, t, x: px, z: pz, d }; } return best; }
  // Rute dari titik ke titik: { pts: [[x, z], ...], len } atau null bila tidak tersambung.
  find(from, to) {
    const s = from.e ? from : this.snap(from.x, from.z), g = to.e ? to : this.snap(to.x, to.z); if (!s || !g) return null;
    const N = this.nodes, dist = new Map(), prev = new Map(), heap = [], h = i => Math.hypot(N[i].x - g.x, N[i].z - g.z);
    const push = (i, d, p) => { if (d >= (dist.get(i) ?? 1e9)) return; dist.set(i, d); prev.set(i, p); let k = heap.push([d + h(i), i, d]) - 1; while (k) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return top; };
    if (s.e === g.e && (s.e.both || g.t >= s.t)) return { pts: [[s.x, s.z], [g.x, g.z]], len: Math.abs(g.t - s.t) * s.e.len };
    push(s.e.b, (1 - s.t) * s.e.len, -1); if (s.e.both) push(s.e.a, s.t * s.e.len, -1);
    const goal = i => i === g.e.a ? g.t * g.e.len : i === g.e.b && g.e.both ? (1 - g.t) * g.e.len : null; let best = null;
    while (heap.length) { const [f, i, d] = pop(); if (best && f >= best.len) break; if (d > dist.get(i)) continue; const q = goal(i); if (q !== null && (!best || d + q < best.len)) best = { len: d + q, i }; for (const [j, l] of N[i].out) push(j, d + l, i); }
    if (!best) return null; const pts = [[g.x, g.z]]; for (let i = best.i; i !== -1; i = prev.get(i)) pts.push([N[i].x, N[i].z]); pts.push([s.x, s.z]); pts.reverse(); return { pts, len: best.len };
  }
}
// Posisi di sepanjang rute: sisa jarak, jarak menyimpang, dan belokan berikutnya.
export function along(route, x, z) {
  const p = route.pts; let best = { d: 1e9 }; for (let i = 0; i + 1 < p.length; i++) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], L = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(1, ((x - p[i][0]) * dx + (z - p[i][1]) * dz) / (L * L))), d = Math.hypot(x - p[i][0] - dx * t, z - p[i][1] - dz * t); if (d < best.d - .01) best = { d, i, t, L }; }
  let left = (1 - best.t) * best.L, turn = null; for (let i = best.i + 1; i < p.length; i++) { if (i + 1 < p.length) { const a = Math.atan2(p[i][0] - p[i - 1][0], -(p[i][1] - p[i - 1][1])), b = Math.atan2(p[i + 1][0] - p[i][0], -(p[i + 1][1] - p[i][1])); let k = b - a; k = Math.atan2(Math.sin(k), Math.cos(k)); if (!turn && Math.abs(k) > .65) turn = { m: left, dir: Math.abs(k) > 2.6 ? 'Putar balik' : k > 0 ? 'Belok kanan' : 'Belok kiri' }; left += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); } }
  return { off: best.d, left, turn, i: best.i, t: best.t };
}
