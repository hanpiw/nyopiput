// Menggambar kota dari data peta, sel demi sel di sekitar pemain.
import * as THREE from 'three';
import earcut from 'earcut';
import { TOLL } from './map.js';
import { model, MAT } from './models.js';
import { lapis, tambah, bahanDaun } from './foto.js';
import { batang, daun } from './pohon.js';
import { facadeAtlas, signAtlas, SHOP, HOUSE, UP, BLANK, NSIGN } from './facade.js';

// Lantai kota datar, jadi lapisannya digambar berurutan tanpa menulis kedalaman.
// Lantai digambar setelah benda lain, dari lapisan paling atas ke bawah. Stensil menandai piksel yang sudah terisi, jadi tiap piksel lantai hanya dihitung sekali.
const LAYER = { mark: 1, road: 2, kerb: 3, walk: 4, rail: 5, water: 6, green: 7, ground: 8, pool: 8 };
const flatMat = (o) => new THREE.MeshStandardMaterial({ depthWrite: false, roughness: .9, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, ...o });
const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const kerbTex = () => canvasTex(64, 4, (g, w, h) => { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#26232a'; g.fillRect(0, 0, w / 2, h); });
const poolTex = () => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 63); r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const railTex = () => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#8a7a6c'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a4436'; g.fillRect(0, 8, w, 14); g.fillRect(0, 40, w, 14); g.fillStyle = '#d8d8de'; g.fillRect(12, 0, 5, h); g.fillRect(47, 0, 5, h); });

class Mesher {
  constructor(uv = false, color = false) { this.p = []; this.i = []; this.uv = uv ? [] : null; this.c = color ? [] : null; }
  v(x, y, z, u, w, col) { this.p.push(x, y, z); this.uv?.push(u, w); this.c?.push(col.r, col.g, col.b); return this.p.length / 3 - 1; }
  // Pita jalan antara dua titik.
  ribbon(ax, az, bx, bz, hw, along = 0, su = 1) {
    const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * hw, nz = (bx - ax) / L * hw;
    const a = this.v(ax + nx, 0, az + nz, along * su, 0), b = this.v(ax - nx, 0, az - nz, along * su, 1);
    const c = this.v(bx + nx, 0, bz + nz, (along + L) * su, 0), d = this.v(bx - nx, 0, bz - nz, (along + L) * su, 1);
    this.i.push(a, c, b, b, c, d);
  }
  disc(x, z, r, n = 10) {
    const o = this.v(x, 0, z, .75, .5), f = o + 1;
    for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2; this.v(x + Math.cos(t) * r, 0, z + Math.sin(t) * r, .75, .5); }
    for (let k = 0; k < n; k++) this.i.push(o, f + (k + 1) % n, f + k);
  }
  poly(flat, y = 0, col) {
    const o = this.p.length / 3; for (let q = 0; q < flat.length; q += 2) this.v(flat[q], y, flat[q + 1], 0, 0, col);
    const t = earcut(flat);
    for (let q = 0; q < t.length; q += 3) {
      const [a, b, c] = [t[q], t[q + 1], t[q + 2]];
      const up = (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[c * 2] - flat[a * 2]) * (flat[b * 2 + 1] - flat[a * 2 + 1]) < 0;
      this.i.push(o + a, o + (up ? b : c), o + (up ? c : b));
    }
  }
  mesh(mat, order, normalUp) {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.c) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    if (normalUp) { const n = new Float32Array(this.p.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); } else g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); if (order !== undefined) m.renderOrder = order; m.receiveShadow = true; m.matrixAutoUpdate = false;
    return m;
  }
}
const pointIn = (f, x, z) => { let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c; return c; };

const WALLS = ['#e8cfa4', '#efe6d6', '#b9d2c4', '#e2ad84', '#a9c6d2', '#e6c86e', '#d79a88', '#b9a8cc', '#8fb59a', '#cf8f6a'].map(c => new THREE.Color(c));
const ROOFS = ['#b2502f', '#a34428', '#c0633c', '#8f4a35', '#7b5a4c'].map(c => new THREE.Color(c));
const RINGAN = new Set(['orang1', 'orang2', 'gerobak']);
const SLAB = ['#a9a39b', '#958f8b', '#b8b0a2'].map(c => new THREE.Color(c));
const SIDEWALK = { trunk: 2, primary: 2.2, secondary: 1.8, tertiary: 1.2 };

export class World {
  // rinci 0..3: seberapa halus pohon dan orang di trotoar.
  constructor(scene, map, rinci = 2) {
    this.rinci = rinci; this.scene = scene; this.map = map; this.live = new Map(); const atlas = facadeAtlas(), signs = signAtlas();
    this.mat = {
      walk: lapis(flatMat(), 'trotoar', { basah: .75 }), kerb: lapis(flatMat({ map: kerbTex() }), 'beton', { kali: true, basah: .6 }), road: lapis(flatMat({ roughness: 1 }), 'aspal', { basah: 1, kuat: 1.15 }), mark: lapis(flatMat({ color: '#e4decd', emissive: '#6b665a', emissiveIntensity: .35 }), 'beton', { kali: true, basah: .8, kuat: .7 }),
      wall: lapis(new THREE.MeshStandardMaterial({ map: atlas.map, emissiveMap: atlas.emissive, emissive: '#fff', emissiveIntensity: 1.15, vertexColors: true, roughness: .95 }), 'plester', { mode: 'tegak', kali: true, kuat: .9 }),
      sign: new THREE.MeshStandardMaterial({ map: signs, emissiveMap: signs, emissive: '#fff', emissiveIntensity: .5, roughness: .5, side: THREE.DoubleSide }),
      awn: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), wire: new THREE.LineBasicMaterial({ color: '#0c0a12' }),
      pool: new THREE.MeshBasicMaterial(tambah({ map: poolTex(), color: '#ff9d45', opacity: .5 })), roof: lapis(new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true, side: THREE.DoubleSide }), 'genteng', { mode: 'tegak', kali: true, atap: true, kuat: 1.2 }),
      tree: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), batang: lapis(new THREE.MeshStandardMaterial({ roughness: 1 }), 'kulit', { mode: 'uv' }), daun: bahanDaun(),
    };
    const [x0, z0, x1, z1] = map.bounds, add = m => m && scene.add(m);
    const g = new Mesher(); g.poly([x0 - 900, z0 - 900, x1 + 900, z0 - 900, x1 + 900, z1 + 900, x0 - 900, z1 + 900]);
    const rumput = c => lapis(flatMat({ color: c, roughness: 1 }), 'rumput', { basah: .35 });
    add(g.mesh(rumput('#fff'), LAYER.ground, true));
    // Lantai digambar tanpa kedalaman, jadi satu bidang tak terlihat mengisi kedalamannya untuk efek layar.
    const dasar = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false })); dasar.position.y = -.02; dasar.renderOrder = LAYER.pool + .1; add(dasar);
    const green = new Mesher(), water = new Mesher(), rail = new Mesher(true);
    for (const a of map.areas) (a.k === 'water' ? water : green).poly(a.p);
    for (const l of map.lines) {
      const m = l.k === 'water' ? water : rail; let along = 0;
      for (let q = 0; q + 3 < l.p.length; q += 2) {
        const [ax, az, bx, bz] = l.p.slice(q, q + 4);
        if (l.k === 'water') { m.ribbon(ax, az, bx, bz, l.w / 2); m.disc(bx, bz, l.w / 2); } else { m.ribbon(ax, az, bx, bz, l.w / 2, along, .5); along += Math.hypot(bx - ax, bz - az); }
      }
    }
    const rt = railTex(); rt.center.set(.5, .5); rt.rotation = Math.PI / 2;
    add(green.mesh(rumput('#c4e09a'), LAYER.green, true));
    add(water.mesh(lapis(flatMat({ color: '#2b3d38', roughness: .15 }), 'beton', { kali: true, air: true }), LAYER.water, true));
    add(rail.mesh(flatMat({ map: rt }), LAYER.rail, true));
    this.trees = map.areas.filter(a => a.k === 'trees').map(a => {
      let b = [1e9, 1e9, -1e9, -1e9]; for (let q = 0; q < a.p.length; q += 2) b = [Math.min(b[0], a.p[q]), Math.min(b[1], a.p[q + 1]), Math.max(b[2], a.p[q]), Math.max(b[3], a.p[q + 1])];
      return { p: a.p, b };
    });
    this.#pohon(); this.poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const tugu = map.places.find(p => /tugu kujang/i.test(p.n)); if (tugu) { add(this.kujang = tuguKujang(tugu.x, tugu.z)); this.tugu = [tugu.x, tugu.z, 6.8]; }
  }
  // Bangun paling banyak `budget` sel tiap panggilan supaya gambar tidak tersendat.
  update(x, z, radius, budget = 1) {
    const want = [];
    for (const [k, c] of this.map.cells) { const d = Math.hypot(c.x - x, c.z - z); if (d < radius && !this.live.has(k)) want.push([d, k, c]); else if (d > radius + 160 && this.live.has(k)) this.#drop(k); }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, k, c] of want.slice(0, budget)) { const g = this.#build(c); this.live.set(k, g); this.scene.add(g); }
    return want.length;
  }
  // Tingkat Rendah memakai pohon polos, sisanya batang dan kartu daun berfoto.
  #pohon() { for (const [g] of this.treeGeo || []) g.dispose(); this.treeGeo = this.rinci ? [[batang(), this.mat.batang], [daun(this.rinci), this.mat.daun]] : [[treeGeometry(), this.mat.tree]]; }
  // Ganti tingkat rincian: semua sel dibangun ulang.
  atur(rinci, tajam) { for (const t of [this.mat.kerb.map, this.mat.wall.map, this.mat.sign.map]) if (t.anisotropy !== tajam) { t.anisotropy = tajam; t.needsUpdate = true; } if (rinci === this.rinci) return; this.rinci = rinci; this.#pohon(); for (const k of [...this.live.keys()]) this.#drop(k); }
  // Lampu jalan terdekat, untuk cahaya sungguhan di sekitar pemain.
  lamps(x, z, n) { const a = []; for (const g of this.live.values()) for (const l of g.userData.lamps) { const d = (l[0] - x) ** 2 + (l[1] - z) ** 2; if (d < 3600) a.push([d, l]); } return a.sort((p, q) => p[0] - q[0]).slice(0, n).map(q => q[1]); }
  blocks(x, z, r) { const a = []; for (const g of this.live.values()) for (const b of g.userData.blocks) if (Math.hypot(b[0] - x, b[1] - z) < r) a.push(b); return a; }
  // Lampu kota menyala mengikuti gelap: 0 siang, 1 malam.
  setNight(n) { const M = this.mat; M.wall.emissiveIntensity = .05 + 1.1 * n; M.sign.emissiveIntensity = .1 + .4 * n; M.mark.emissiveIntensity = .35 * n; M.pool.opacity = .5 * n; M.pool.visible = n > .02; MAT.lampu.color.setScalar(.3 + .7 * n); if (this.kujang) this.kujang.material.emissiveIntensity = .12 * n; }
  // Tugu dan gerobak bisa ditabrak.
  bump(pos, rad) { let hit = null; for (const g of [this.tugu ? { userData: { blocks: [this.tugu] } } : null, ...this.live.values()]) if (g) for (const [x, z, r] of g.userData.blocks) { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz); if (d < r + rad && d > 1e-4) { pos.x += dx / d * (r + rad - d); pos.z += dz / d * (r + rad - d); hit = { x: dx / d, z: dz / d }; } } return hit; }
  #drop(k) { const g = this.live.get(k); this.scene.remove(g); g.children.forEach(m => m.isInstancedMesh ? m.dispose() : m.geometry.dispose()); this.live.delete(k); }
  #build(c) {
    const G = new THREE.Group(), walk = new Mesher(true), kerb = new Mesher(true), road = new Mesher(true), mark = new Mesher();
    const trees = [], lamps = [], carts = [], stools = [], men = [], women = [], wires = []; G.userData = { lamps: [], blocks: [] };
    for (const s of c.segs) {
      const { ax, az, bx, bz, len, along, r } = s, hw = r.w / 2, side = SIDEWALK[r.c];
      if (r.w < 2) { walk.ribbon(ax, az, bx, bz, hw, along, .5); walk.disc(bx, bz, hw, 6); continue; }
      if (side) {
        walk.ribbon(ax, az, bx, bz, hw + side, along, .25); walk.disc(ax, az, hw + side); walk.disc(bx, bz, hw + side);
        kerb.ribbon(ax, az, bx, bz, hw + .28, along, .5); kerb.disc(ax, az, hw + .28); kerb.disc(bx, bz, hw + .28);
      }
      road.ribbon(ax, az, bx, bz, hw, along, .2); road.disc(ax, az, hw); road.disc(bx, bz, hw);
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      const lanes = r.w >= 5.5 ? (r.o ? Math.round(r.w / 3.3) : 2) : 0;
      for (let l = 1; l < lanes; l++) {
        const off = -hw + r.w * l / lanes;
        for (let t = (8 - along % 8) % 8; t < len; t += 8) { const e = Math.min(len, t + 3); mark.ribbon(ax + ux * t - uz * off, az + uz * t + ux * off, ax + ux * e - uz * off, az + uz * e + ux * off, .07); }
      }
      if (side) for (let t = (11 - along % 11) % 11; t < len; t += 11) for (const sgn of [-1, 1]) {
        const o = (hw + side * .66) * sgn, spot = f => [ax + ux * t - uz * f, az + uz * t + ux * f], [px, pz] = spot(o), near = this.map.road(px, pz), n = Math.round((along + t) / 11), dice = rnd(px * 1.7 + pz * 3.1);
        if (near && near.d < .35) continue;
        const face = Math.atan2(-uz * -sgn, -(ux * -sgn)); // menghadap jalan
        if (n % 3 === (sgn > 0 ? 0 : 1)) {
          lamps.push([px, pz, face]); G.userData.lamps.push([px + uz * sgn * 1.7, pz - ux * sgn * 1.7]);
          if (t + 33 < len + 12) { const q = [px + ux * 33, pz + uz * 33]; for (const [h, off] of [[6.9, 0], [6.5, .25], [6.1, 0]]) for (let k = 0; k < 6; k++) for (const w of [k / 6, (k + 1) / 6]) wires.push(px + (q[0] - px) * w + uz * off, h - Math.sin(w * Math.PI) * .7, pz + (q[1] - pz) * w - ux * off); }
        } else if (dice < .16) trees.push([px, pz, .5 + rnd(px) * .22]);
        else if (dice < .27) { carts.push([px, pz, face]); G.userData.blocks.push([px, pz, .9]); G.userData.lamps.push([px, pz, 1]); for (let k = 0; k < 3; k++) stools.push([px + ux * (1.5 + k * .55), pz + uz * (1.5 + k * .55), k]); women.push([px - ux * 1.5, pz - uz * 1.5, face + 2.6]); men.push([px + ux * 1.3 - uz * sgn * .7, pz + uz * 1.3 + ux * sgn * .7, face + 3.4]); }
      }
    }
    for (const m of c.marks) mark.ribbon(...m); // garis henti dan zebra cross
    for (const [x, z] of c.trees) { const n = this.map.road(x, z); if (!n || n.d > .2) trees.push([x, z, .7 + rnd(x + z) * .5]); }
    const H = 100;
    for (const a of this.trees) {
      if (a.b[0] > c.x + H || a.b[2] < c.x - H || a.b[1] > c.z + H || a.b[3] < c.z - H) continue;
      for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) {
        const x = c.x - H + (i + rnd(i * 31 + j + c.i)) * 14.3, z = c.z - H + (j + rnd(i + j * 17 + c.j)) * 14.3;
        if (!pointIn(a.p, x, z)) continue; const n = this.map.road(x, z); if (n && n.d < 2) continue;
        if (c.buildings.some(b => pointIn(b.p, x, z))) continue;
        trees.push([x, z, .8 + rnd(x * z) * .7]);
      }
    }
    const wall = new Mesher(true, true), roof = new Mesher(false, true);
    const sign = new Mesher(true), awn = new Mesher(false, true);
    for (const b of c.buildings) this.#building(b, wall, roof, sign, awn);
    const M = this.mat, add = (m, cast) => { if (m) { m.castShadow = !!cast; G.add(m); } };
    add(walk.mesh(M.walk, LAYER.walk, true)); add(kerb.mesh(M.kerb, LAYER.kerb, true)); add(road.mesh(M.road, LAYER.road, true)); add(mark.mesh(M.mark, LAYER.mark, true));
    add(wall.mesh(M.wall), true); add(roof.mesh(M.roof), true); add(sign.mesh(M.sign)); add(awn.mesh(M.awn), true);
    if (wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); G.add(new THREE.LineSegments(g, M.wire)); }
    const inst = (geo, mat, list, f) => {
      if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
      list.forEach((a, i) => { f(o, a); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); add(m, true);
    };
    for (const [geo, mat] of this.treeGeo) inst(geo, mat, trees, (o, [x, z, s]) => { o.position.set(x, 0, z); o.rotation.set(0, x + z, 0); o.scale.set(s, s * (.9 + rnd(x) * .3), s); });
    const put = (o, [x, z, a]) => { o.position.set(x, 0, z); o.rotation.set(0, -a, 0); o.scale.setScalar(1); };
    for (const [name, list] of [['lampu', lamps], ['gerobak', carts], ['kursi', stools], ['orang1', men], ['orang2', women]]) for (const [k, g] of Object.entries(model(this.rinci < 2 && RINGAN.has(name) ? name + '_j' : name))) inst(g, name === 'lampu' && k === 'glow' ? MAT.lampu : MAT[k], list, put);
    if (G.userData.lamps.length) { const m = new THREE.InstancedMesh(this.poolGeo, M.pool, G.userData.lamps.length), o = new THREE.Object3D(); G.userData.lamps.forEach(([x, z, small], i) => { o.position.set(x, 0, z); o.scale.setScalar(small ? 7 : 15); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); m.renderOrder = LAYER.pool; G.add(m); }
    return G;
  }
  #building(b, wall, roof, sign, awn) {
    const p = b.p, n = p.length / 2, seed = Math.abs(b.cx * 3.1 + b.cz * 7.7);
    let A = 0; for (let i = 0, j = n - 1; i < n; j = i++) A += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]; A = Math.abs(A / 2);
    const street = this.map.road(b.cx, b.cz, r => !!SIDEWALK[r.c]) || this.map.at(this.map.segs, b.cx, b.cz).length > 0;
    const floors = b.h ? Math.max(1, Math.round(b.h / 3.3)) : A < 90 ? 1 + (rnd(seed) > .5) : A < 400 ? 1 + Math.floor(rnd(seed) * 2.6) : 2 + Math.floor(rnd(seed) * 3);
    const h = floors * 3.3, col = WALLS[Math.floor(rnd(seed + 1) * WALLS.length)], white = new THREE.Color('#fff'); let shop = false;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, mx = (ax + bx) / 2, mz = (az + bz) / 2; // arah keluar
      const near = this.map.road(mx + nx * 5, mz + nz * 5), front = L > 2.6 && near && near.d < 5 && (near.px - mx) * nx + (near.pz - mz) * nz > 0, busy = front && !!SIDEWALK[near.r.c], kios = front && (busy || rnd(seed + i) > .72); shop ||= busy;
      const bays = Math.max(1, Math.round(L / 3.6));
      for (let k = 0; k < bays; k++) for (let f = 0; f < floors; f++) {
        const d = rnd(seed + i * 7 + k * 3.3 + f * 13), set = L < 2 ? BLANK : f ? (front || d > .35 ? UP : BLANK) : kios ? SHOP : front || d > .5 ? HOUSE : BLANK, q = set[Math.floor(rnd(d * 91 + k) * set.length)];
        const u = q % 4 / 4, v = 1 - (q >> 2) / 4, e = .002, x0 = ax + ux * L * k / bays, z0 = az + uz * L * k / bays, x1 = ax + ux * L * (k + 1) / bays, z1 = az + uz * L * (k + 1) / bays, y0 = f * 3.3, y1 = y0 + 3.3;
        // Dilihat dari luar, kiri-kanan petak mengikuti arah dinding.
        const a = wall.v(x0, y0, z0, u + .25 - e, v - .25 + e, col), c = wall.v(x1, y0, z1, u + e, v - .25 + e, col), g = wall.v(x0, y1, z0, u + .25 - e, v - e, col), m = wall.v(x1, y1, z1, u + e, v - e, col); wall.i.push(a, g, c, c, g, m);
      }
      if (kios) {
        const units = Math.max(1, Math.round(L / 6));
        for (let k = 0; k < units; k++) {
          const s0 = L * (k + .06) / units, s1 = L * (k + .94) / units, P = (s, y, o) => [ax + ux * s + nx * o, y, az + uz * s + nz * o], d = Math.floor(rnd(seed + i * 5 + k * 17) * NSIGN) , w = Math.min(s1 - s0, 5.2), mid = (s0 + s1) / 2, hgt = w / 4, y = 3.02;
          const u = d % 2 / 2, v = 1 - (d >> 1) / 16, V = (s, yy, uu, vv) => sign.v(...P(s, yy, .2 + (yy - y) * .12), uu, vv), a = V(mid - w / 2, y, u + .5, v - 1 / 16), c = V(mid + w / 2, y, u, v - 1 / 16), g = V(mid - w / 2, y + hgt, u + .5, v), m = V(mid + w / 2, y + hgt, u, v); sign.i.push(a, g, c, c, g, m);
          if (rnd(seed + k * 9 + i) < .72) { const st = Math.max(4, Math.round((s1 - s0) / .5)), tone = new THREE.Color(['#c5302a', '#1f7a4c', '#2457a8', '#d98a1c', '#6a35a3'][Math.floor(rnd(seed + k) * 5)]); for (let q = 0; q < st; q++) { const c0 = s0 + (s1 - s0) * q / st, c1 = s0 + (s1 - s0) * (q + 1) / st, t = q % 2 ? white : tone, a = awn.v(...P(c0, 2.98, .05), 0, 0, t), b2 = awn.v(...P(c1, 2.98, .05), 0, 0, t), c = awn.v(...P(c0, 2.45, 1.5), 0, 0, t), e = awn.v(...P(c1, 2.45, 1.5), 0, 0, t), f = awn.v(...P(c0, 2.25, 1.52), 0, 0, t), g2 = awn.v(...P(c1, 2.25, 1.52), 0, 0, t); awn.i.push(a, c, b2, b2, c, e, c, f, e, e, f, g2); } }
        }
      }
    }
    // Rumah kecil mendapat atap genteng, gedung besar mendapat dak beton.
    const cen = [b.cx, b.cz], star = A < 420 && n <= 8 && Array.from({ length: n }, (_, i) => { const j = (i + 1) % n; return (p[i * 2] - cen[0]) * (p[j * 2 + 1] - cen[1]) - (p[j * 2] - cen[0]) * (p[i * 2 + 1] - cen[1]) > 0; }).every(Boolean);
    if (star && !b.h && !shop) {
      const c = ROOFS[Math.floor(rnd(seed + 2) * ROOFS.length)], top = h + Math.min(3, Math.sqrt(A) * .22), o = 1.07;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, P = q => roof.v(cen[0] + (p[q * 2] - cen[0]) * o, h - .1, cen[1] + (p[q * 2 + 1] - cen[1]) * o, 0, 0, c);
        const a = P(i), d = P(j), t = roof.v(cen[0], top, cen[1], 0, 0, c); roof.i.push(a, t, d);
      }
    } else roof.poly(p, h, SLAB[Math.floor(rnd(seed + 3) * SLAB.length)]);
  }
}

export function merge(parts) {
  const p = [], c = [], n = [];
  for (const [geo, color, m] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m || new THREE.Matrix4()), k = new THREE.Color(color);
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function treeGeometry() {
  const leaf = (r, x, y, z, c, k) => { const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), s = 1 + .16 * Math.sin(a * 3.1 + k) * Math.sin(b * 3.7 + k) * Math.cos(d * 3.3) + .07 * Math.sin(a * 8 + b * 7 + d * 9); p.setXYZ(i, a * s, b * s * .82, d * s); } g.computeVertexNormals(); return [g, c, at(x, y, z)]; };
  return merge([[new THREE.CylinderGeometry(.2, .36, 4.8, 7), '#4a3528', at(0, 2.4, 0)], leaf(2.5, 0, 6.6, 0, '#2f5a30', 1), leaf(1.8, 1.7, 5.5, .8, '#3d6e36', 2), leaf(1.7, -1.5, 5.8, -.9, '#284e2c', 3), leaf(1.5, -.4, 5.3, 1.7, '#356331', 4)]);
}
function tuguKujang(x, z) {
  const blade = new THREE.Shape(); blade.moveTo(-.5, 0); blade.lineTo(.5, 0); blade.quadraticCurveTo(1.7, 2.2, .9, 4.2); blade.quadraticCurveTo(.5, 5.6, 1.3, 6.8); blade.quadraticCurveTo(-.6, 6.2, -.9, 4.2); blade.quadraticCurveTo(-1.1, 2, -.5, 0);
  const g = merge([
    [new THREE.CylinderGeometry(6, 6.6, .6, 24), '#d9d2c4', at(0, .3, 0)], [new THREE.CylinderGeometry(3.4, 4.2, 1.6, 12), '#8d8a88', at(0, 1.4, 0)],
    [new THREE.CylinderGeometry(.75, 1.7, 17, 4), '#efeae0', at(0, 10.6, 0, 0, Math.PI / 4, 0)], [new THREE.BoxGeometry(2, .5, 2), '#8d8a88', at(0, 19.2, 0)],
    [new THREE.ExtrudeGeometry(blade, { depth: .3, bevelEnabled: false }), '#d6ad3f', at(0, 19.4, -.15)]]);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: '#ffb066', emissiveIntensity: .12 })); m.position.set(x, 0, z); m.castShadow = true; return m;
}
export { TOLL };
