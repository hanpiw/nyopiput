// GLB dari mojulo -> game/data/models.json: per warna, disederhanakan, posisi 16-bit.
import { readFileSync, writeFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
globalThis.self = globalThis; globalThis.ProgressEvent ??= class {};
await MeshoptSimplifier.ready;
const [dst, ...items] = process.argv.slice(2); // nama=berkas.glb=palet.json=segitigaMaks[=galat]; galat besar untuk versi ringan yang dilihat dari jauh
const out = {};
for (const it of items) {
  const [name, file, palFile, max, galat] = it.split('='), pal = JSON.parse(readFileSync(palFile, 'utf8'));
  const buf = readFileSync(file), g = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
  g.scene.updateMatrixWorld(true);
  const want = pal.map(h => [h, new THREE.Color(h)]), bins = {}, v = new THREE.Vector3(), other = {}; let total = 0;
  g.scene.traverse(o => {
    if (!o.isMesh) return; const G = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = G.attributes.position, c = G.attributes.color, m = o.material.color;
    for (let i = 0; i < p.count; i += 3) {
      const q = [c ? c.getX(i) * m.r : m.r, c ? c.getY(i) * m.g : m.g, c ? c.getZ(i) * m.b : m.b];
      const hit = want.find(([, w]) => Math.abs(w.r - q[0]) + Math.abs(w.g - q[1]) + Math.abs(w.b - q[2]) < .0015);
      if (!hit) { const k = '#' + new THREE.Color(...q).getHexString(); other[k] = (other[k] || 0) + 1; continue; }
      total++; const b = bins[hit[0]] ||= []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, i + k).applyMatrix4(o.matrixWorld); b.push(v.x, v.y, v.z); }
    }
  });
  const keep = Math.min(1, +max / total); out[name] = {}; let n = 0;
  for (const [h, b] of Object.entries(bins)) {
    const map = new Map(), pos = []; let idx = [];
    for (let i = 0; i < b.length; i += 3) { const k = `${Math.round(b[i] * 5e3)},${Math.round(b[i + 1] * 5e3)},${Math.round(b[i + 2] * 5e3)}`; if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(b[i], b[i + 1], b[i + 2]); } idx.push(map.get(k)); }
    idx = idx.filter((_, i) => { const t = i - i % 3; return idx[t] !== idx[t + 1] && idx[t + 1] !== idx[t + 2] && idx[t] !== idx[t + 2]; });
    const P = new Float32Array(pos), [s] = MeshoptSimplifier.simplify(new Uint32Array(idx), P, 3, Math.min(idx.length, Math.max(galat ? 18 : 36, 3 * Math.floor(Math.min(240, +max * (galat ? .05 : .13))), Math.floor(idx.length / 3 * keep) * 3)), +galat || .02), used = new Map(), Q = [], I = [];
    for (const a of s) { if (!used.has(a)) { used.set(a, Q.length / 3); Q.push(...[0, 1, 2].map(k => Math.round(P[a * 3 + k] * 4000))); } I.push(used.get(a)); }
    if (Q.length / 3 > 65535 || Q.some(a => Math.abs(a) > 32767)) throw new Error(name + ' ' + h + ' terlalu besar');
    out[name][h] = { p: Buffer.from(new Int16Array(Q).buffer).toString('base64'), i: Buffer.from(new Uint16Array(I).buffer).toString('base64') }; n += I.length / 3;
  }
  console.log(name, total, '->', n, 'segitiga; warna dilewati:', Object.entries(other).sort((a, b) => b[1] - a[1]).slice(0, 5));
}
writeFileSync(dst, '{\n' + Object.entries(out).map(([k, v]) => `"${k}":{\n` + Object.entries(v).map(([h, d]) => `"${h}":${JSON.stringify(d)}`).join(',\n') + '}').join(',\n') + '\n}\n');
console.log(Math.round(readFileSync(dst).length / 1024), 'KB');
