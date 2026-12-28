// Lampu lalu lintas: letak simpang, giliran lampu, garis henti, dan pelanggaran.
import * as THREE from 'three';
import { model, MAT } from './models.js';
const BIG = { trunk: 5, primary: 4, secondary: 3, tertiary: 2, trunk_link: 1.5, primary_link: 1.5, secondary_link: 1.5, tertiary_link: 1 }, NOT = /service|living/;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Signals {
  constructor(roads, map) {
    this.roads = roads; this.map = map; this.t = 40; this.list = []; this.on = new Map(); this.simpang = [];
    const N = roads.nodes, arms = roads.at.map(l => l.reduce((n, e) => n + (BIG[e.r.c] ? 1 : 0), 0)), groups = [], pts = map.signals || [];
    for (let q = 0; q < pts.length; q += 2) { const [x, z] = [pts[q], pts[q + 1]], g = groups.find(g => Math.hypot(g.x - x, g.z - z) < 60); if (g) { g.p.push([x, z]); g.x = g.p.reduce((a, b) => a + b[0], 0) / g.p.length; g.z = g.p.reduce((a, b) => a + b[1], 0) / g.p.length; } else groups.push({ x, z, p: [[x, z]] }); }
    for (const g of groups) this.#add(g.x, g.z, arms, true);
    // Simpang besar lain yang belum punya lampu di OpenStreetMap, berjarak minimal 300 m.
    const more = []; for (let i = 0; i < N.length; i++) if (arms[i] >= 3) more.push([roads.at[i].reduce((s, e) => s + (BIG[e.r.c] || 0), 0), i]);
    more.sort((a, b) => b[0] - a[0]); for (const [w, i] of more) { if (this.simpang.length >= 28 || w < 8) break; const n = N[i]; if (this.simpang.every(s => Math.hypot(s.x - n.x, s.z - n.z) > 300)) this.#add(n.x, n.z, arms, false); }
    this.#marks();
  }
  #add(x, z, arms, asli) {
    const N = this.roads.nodes, mem = N.filter((n, i) => arms[i] >= 3 && Math.hypot(n.x - x, n.z - z) < 48); let R = 7;
    if (mem.length) { x = mem.reduce((a, n) => a + n.x, 0) / mem.length; z = mem.reduce((a, n) => a + n.z, 0) / mem.length; R = Math.min(36, Math.max(13, 10 + Math.max(...mem.map(n => Math.hypot(n.x - x, n.z - z))))); } else { const s = this.roads.snap(x, z); if (s.d > 20) return; x = s.x; z = s.z; }
    if (this.simpang.some(s => Math.hypot(s.x - x, s.z - z) < 40)) return; const J = { x, z, R, asli, geser: (Math.abs(x * 7 + z * 3)) % 40, ap: [] };
    for (const e of this.roads.edges) { if (NOT.test(e.r.c)) continue; for (const d of e.both ? [1, -1] : [1]) { const A = N[d > 0 ? e.a : e.b], B = N[d > 0 ? e.b : e.a], fx = A.x - x, fz = A.z - z, dx = B.x - A.x, dz = B.z - A.z; if (Math.abs(fx) > R + e.len || Math.abs(fz) > R + e.len) continue;
      const c = fx * fx + fz * fz - R * R; if (c <= 0) continue; const a = dx * dx + dz * dz, b = fx * dx + fz * dz, D = b * b - a * c; if (D <= 0) continue; const t = (-b - Math.sqrt(D)) / a; if (t < 0 || t > 1) continue;
      const ux = dx / e.len, uz = dz / e.len, p = { J, e, d, s: t * e.len, x: A.x + dx * t, z: A.z + dz * t, ux, uz, h: Math.atan2(ux, -uz), w: e.r.w, both: e.both, c: '' }; if (!J.ap.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 3 && Math.abs(wrap(q.h - p.h)) < .5)) J.ap.push(p); } }
    if (!J.ap.length) return; const main = J.ap.reduce((a, b) => (BIG[b.e.r.c] || 0) * 10 + b.w > (BIG[a.e.r.c] || 0) * 10 + a.w ? b : a); for (const p of J.ap) p.g = Math.abs(Math.cos(p.h - main.h)) > .72 ? 0 : 1;
    J.dua = J.ap.some(p => p.g); if (!asli && (!J.dua || J.ap.length < 3)) return;
    this.simpang.push(J); for (const p of J.ap) { p.i = this.list.push(p) - 1; const k = p.e.i * 2 + (p.d > 0 ? 0 : 1); if (!this.on.has(k)) this.on.set(k, []); this.on.get(k).push(p); }
  }
  // Warna dan sisa detik untuk satu arah.
  state(p) {
    const J = p.J, P = J.dua ? [[16, 0], [3, 0], [2, 9], [14, 1], [3, 1], [2, 9]] : [[24, 0], [3, 0], [11, 9]], total = P.reduce((a, b) => a + b[0], 0); let t = (this.t + J.geser) % total, i = 0; while (t >= P[i][0]) t -= P[i++][0];
    if (P[i][1] === p.g) return { c: P[i][0] === 3 ? 'k' : 'h', left: P[i][0] - t };
    let left = P[i][0] - t; for (let k = 1; k <= P.length; k++) { const q = P[(i + k) % P.length]; if (q[1] === p.g) break; left += q[0]; } return { c: 'm', left };
  }
  ahead(k) { return this.on.get(k); }
  // Garis henti dan zebra cross, dititipkan ke sel kota.
  #marks() {
    const map = this.map, put = (x, z, m) => map.cellAt(x, z).marks.push(m), stripes = (x, z, ux, uz, w, L) => { const n = Math.floor((w - .5) / .95); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .95, px = x - uz * o, pz = z + ux * o; put(x, z, [px - ux * L / 2, pz - uz * L / 2, px + ux * L / 2, pz + uz * L / 2, .25]); } };
    for (const p of this.list) { const l = p.both ? 0 : p.w / 2 - .15, r = p.w / 2 - .15, bx = p.x - p.ux * .3, bz = p.z - p.uz * .3; put(p.x, p.z, [bx + p.uz * r, bz - p.ux * r, bx - p.uz * l, bz + p.ux * l, .2]); if (p.d > 0 || !this.on.get(p.e.i * 2)?.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 4)) stripes(p.x + p.ux * 2.4, p.z + p.uz * 2.4, p.ux, p.uz, p.w, 2.8); }
    const Z = map.zebra || []; for (let q = 0; q < Z.length; q += 2) { const n = map.road(Z[q], Z[q + 1], r => BIG[r.c] || r.c === 'residential'); if (!n || n.d > .5 || this.list.some(p => Math.hypot(p.x - n.px, p.z - n.pz) < 12)) continue; stripes(n.px, n.pz, (n.s.bx - n.s.ax) / n.s.len, (n.s.bz - n.s.az) / n.s.len, n.r.w, 3); }
  }
  show(scene) {
    const n = this.list.length, o = new THREE.Object3D(), M = new THREE.Matrix4(), lamp = new THREE.Matrix4(); this.pole = [];
    for (const p of this.list) { let k = 0, x, z; do { x = p.x + p.uz * (p.w / 2 + .9) - p.ux * k; z = p.z - p.ux * (p.w / 2 + .9) - p.uz * k; k += 2.5; } while (k < 13 && (this.map.road(x, z, r => r.w > 2)?.d ?? 9) < .3); this.pole.push([x, z]); }
    this.disc = new THREE.InstancedMesh(new THREE.CircleGeometry(.125, 14), new THREE.MeshBasicMaterial(), n * 6); this.disc.frustumCulled = false;
    for (const [k, g] of Object.entries(model('apill'))) { const m = new THREE.InstancedMesh(g, MAT[k], n); m.frustumCulled = false; m.castShadow = true; this.list.forEach((p, i) => { o.position.set(this.pole[i][0], 0, this.pole[i][1]); o.rotation.y = -p.h; o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (k === 'matte' || !this.done) for (let q = 0; q < 6; q++) { lamp.makeTranslation(q < 3 ? 3 : 0, (q < 3 ? 5.2 : 3) + (1 - q % 3) * .33, q < 3 ? .12 : .22); this.disc.setMatrixAt(i * 6 + q, M.multiplyMatrices(o.matrix, lamp)); } }); this.done = true; scene.add(m); }
    scene.add(this.disc); this.num = Array.from({ length: 5 }, () => { const c = document.createElement('canvas'); c.width = 64; c.height = 44; const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .34), new THREE.MeshBasicMaterial({ map: t })); m.visible = false; scene.add(m); return { c, t, m, s: '' }; });
    this.warna = { m: new THREE.Color('#ff2a1a').multiplyScalar(2.6), k: new THREE.Color('#ffb01a').multiplyScalar(2.4), h: new THREE.Color('#22ff7a').multiplyScalar(2) }; this.mati = { m: new THREE.Color('#3a0c0a'), k: new THREE.Color('#3a2a08'), h: new THREE.Color('#083a1c') };
  }
  step(dt, pos) {
    this.t += dt; if (!this.disc) return; let dirty = false; const near = [];
    this.list.forEach((p, i) => { const s = this.state(p); p.left = s.left; if (s.c !== p.c) { p.c = s.c; dirty = true; for (let q = 0; q < 6; q++) { const w = 'mkh'[q % 3]; this.disc.setColorAt(i * 6 + q, (w === s.c ? this.warna : this.mati)[w]); } } const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2; if (d < 9000) near.push([d, i]); });
    if (dirty) this.disc.instanceColor.needsUpdate = true; near.sort((a, b) => a[0] - b[0]);
    this.num.forEach((n, k) => { const q = near[k]; n.m.visible = !!q; if (!q) return; const p = this.list[q[1]], [x, z] = this.pole[q[1]], s = p.c === 'k' ? '' : String(Math.ceil(p.left)), c = Math.cos(p.h), sn = Math.sin(p.h); n.m.position.set(x + c * 2.4 - sn * .09, 5.27, z + sn * 2.4 + c * .09); n.m.rotation.y = -p.h; const id = p.c + s; if (id !== n.s) { n.s = id; const g = n.c.getContext('2d'); g.fillStyle = '#0a0b0e'; g.fillRect(0, 0, 64, 44); g.fillStyle = p.c === 'm' ? '#ff4a36' : '#3dff8c'; g.font = '700 42px Teks,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 32, 25); n.t.needsUpdate = true; } });
  }
  // Lampu yang sedang dihadapi pengendara: { p, m } dengan m meter sampai garis henti.
  facing(pos, heading, max = 70) { let best = null; const hx = Math.sin(heading), hz = -Math.cos(heading); for (const p of this.list) { const dx = p.x - pos.x, dz = p.z - pos.z, m = dx * p.ux + dz * p.uz; if (m < -.5 || m > max || hx * p.ux + hz * p.uz < .6) continue; const l = -dx * p.uz + dz * p.ux; if (Math.abs(l) > p.w / 2 + 1.5) continue; if (!best || m < best.m) best = { p, m }; } return best; }
  // Melewati garis henti saat merah.
  crossed(a, b) { for (const p of this.list) { const m0 = (a.x - p.x) * p.ux + (a.z - p.z) * p.uz, m1 = (b.x - p.x) * p.ux + (b.z - p.z) * p.uz; if (m0 >= 0 || m1 < 0 || m1 > 3) continue; const l = -(b.x - p.x) * p.uz + (b.z - p.z) * p.ux; if (l > (p.both ? .3 : p.w / 2) || l < -p.w / 2 - .5) continue; const s = this.state(p); if (s.c === 'm' && s.left > .5) return p; } return null; }
}
