// Pohon: batang berkulit foto dan tajuk dari kartu daun berfoto, dengan inti gelap supaya tidak tembus pandang.
import * as THREE from 'three';
const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const TAJUK = [[2.5, 0, 6.6, 0], [1.9, 1.7, 5.5, .8], [1.8, -1.5, 5.8, -.9], [1.6, -.4, 5.3, 1.7]];
const JUMLAH = [0, 30, 62, 110];
export function batang() {
  const p = [], n = [], uv = [], ix = []; const pipa = (a, b, r0, r1, seg) => { const d = b.clone().sub(a).normalize(), u = new THREE.Vector3(1, 0, .01).cross(d).normalize(), v = d.clone().cross(u), o = p.length / 3; for (const [c, r] of [[a, r0], [b, r1]]) for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, q = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)); n.push(q.x, q.y, q.z); p.push(c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); uv.push(i / seg * 1.6, c.y); } for (let i = 0; i < seg; i++) { const k = o + i, m = k + seg + 1; ix.push(k, k + 1, m, m, k + 1, m + 1); } }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  pipa(V(0, -.1, 0), V(0, .5, 0), .5, .31, 8); pipa(V(0, .5, 0), V(.05, 4.4, 0), .31, .2, 8); pipa(V(.05, 4, 0), V(1.5, 5.9, .7), .15, .06, 5); pipa(V(.05, 3.8, 0), V(-1.4, 6, -.8), .15, .06, 5); pipa(V(.05, 4.2, 0), V(0, 7.4, 0), .17, .05, 5);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
export function daun(rinci) {
  const p = [], n = [], uv = [], c = [], ix = [], pusat = new THREE.Vector3(0, 4.9, 0), k = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(), W = TAJUK.map(t => t[0] ** 2), jml = W.reduce((x, y) => x + y);
  // Inti gelap: bola kasar di dalam tajuk, memakai bagian tengah foto daun yang rapat.
  for (const [r, x, y, z] of TAJUK) { const g = new THREE.IcosahedronGeometry(r * .7, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) { o.fromBufferAttribute(q, i); ix.push(p.length / 3); p.push(o.x + x, o.y * .82 + y, o.z + z); o.normalize(); n.push(o.x, o.y, o.z); uv.push(.2 + rnd(i) * .1, .45 + rnd(i + .5) * .1); c.push(.2, .24, .16); } g.dispose(); }
  for (let i = 0; i < JUMLAH[rinci]; i++) {
    let w = (i + .5) / JUMLAH[rinci] * jml, t = 0; while (w > W[t]) w -= W[t++]; const [r, x, y, z] = TAJUK[t], h = rnd(i * 3.1) * 1.75 - .75, f = i * 2.39996 + rnd(i) * .8, s = Math.sqrt(1 - h * h), R = r * (.7 + rnd(i * 7.7) * .24), besar = (rinci === 1 ? 1.32 : rinci === 2 ? 1.08 : .9) * (.85 + rnd(i * 5.3) * .4);
    k.set(Math.cos(f) * s, h, Math.sin(f) * s); o.set(x + k.x * R, y + k.y * R * .82, z + k.z * R); // arah kartu: menghadap keluar, dimiringkan acak
    const m = k.clone().add(new THREE.Vector3(rnd(i + .1) - .5, rnd(i + .2) * .9 - .1, rnd(i + .3) - .5).multiplyScalar(1.1)).normalize(); a.set(rnd(i + .4) - .5, rnd(i + .6) - .5, rnd(i + .7) - .5).cross(m).normalize(); b.crossVectors(m, a);
    const d = p.length / 3, u0 = i % 2 * .5, terang = .5 + .5 * Math.min(1, Math.max(0, (o.y - 4) / 4.2)) * (.8 + rnd(i * 9.1) * .35), kn = rnd(i * 11.3) * .16;
    for (const [q, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = o.x + (a.x * q + b.x * v) * besar, Y = o.y + (a.y * q + b.y * v) * besar, Z = o.z + (a.z * q + b.z * v) * besar; p.push(X, Y, Z); const e = new THREE.Vector3(X, Y, Z).sub(pusat).normalize(); n.push(e.x, e.y, e.z); uv.push(u0 + (q * .5 + .5) * .5, v * .5 + .5); c.push(terang * (.92 + kn), terang, terang * .82); } ix.push(d, d + 1, d + 2, d, d + 2, d + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [nama, d, q] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(nama, new THREE.Float32BufferAttribute(d, q)); g.setIndex(ix); return g;
}
