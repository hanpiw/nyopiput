// Data peta: memuat, mencari jalan terdekat, dan tabrakan dengan bangunan.
export const CELL = 200;
const FINE = 25;
const key = (i, j) => i * 4096 + j;

export class CityMap {
  constructor(data) {
    Object.assign(this, data);
    if (data.dm) for (const list of [this.roads, this.buildings, this.areas, this.lines]) for (const o of list) { const p = o.p; for (let i = 0; i < p.length; i++) { if (i > 1) p[i] += p[i - 2]; } for (let i = 0; i < p.length; i++) p[i] /= 10; }
    this.cells = new Map();   // sel besar untuk digambar
    this.segs = new Map();    // sel kecil: potongan jalan
    this.walls = new Map();   // sel kecil: dinding bangunan
    const cell = (x, z) => {
      const i = Math.floor((x - this.bounds[0]) / CELL) + 8, j = Math.floor((z - this.bounds[1]) / CELL) + 8, k = key(i, j);
      if (!this.cells.has(k)) this.cells.set(k, { i, j, segs: [], buildings: [], trees: [], marks: [], x: this.bounds[0] + (i - 7.5) * CELL, z: this.bounds[1] + (j - 7.5) * CELL });
      return this.cells.get(k);
    };
    this.roads.forEach(r => {
      let along = 0;
      for (let q = 0; q + 3 < r.p.length; q += 2) {
        const [ax, az, bx, bz] = r.p.slice(q, q + 4), len = Math.hypot(bx - ax, bz - az);
        const s = { r, ax, az, bx, bz, len, along };
        along += len;
        cell((ax + bx) / 2, (az + bz) / 2).segs.push(s);
        this.#rasterize(this.segs, s, ax, az, bx, bz, r.w / 2 + 8);
      }
    });
    this.cellAt = cell;
    for (let q = 0; q < (this.trees?.length || 0); q += 2) cell(this.trees[q], this.trees[q + 1]).trees.push([this.trees[q], this.trees[q + 1]]);
    this.buildings.forEach(b => {
      let cx = 0, cz = 0; const n = b.p.length / 2;
      for (let q = 0; q < b.p.length; q += 2) { cx += b.p[q] / n; cz += b.p[q + 1] / n; }
      b.cx = cx; b.cz = cz;
      cell(cx, cz).buildings.push(b);
      for (let q = 0; q < n; q++) {
        const p = b.p, a = q * 2, c = ((q + 1) % n) * 2;
        this.#rasterize(this.walls, { ax: p[a], az: p[a + 1], bx: p[c], bz: p[c + 1] }, p[a], p[a + 1], p[c], p[c + 1], 1);
      }
    });
  }
  #rasterize(grid, item, ax, az, bx, bz, pad) {
    const i0 = Math.floor((Math.min(ax, bx) - pad) / FINE), i1 = Math.floor((Math.max(ax, bx) + pad) / FINE);
    const j0 = Math.floor((Math.min(az, bz) - pad) / FINE), j1 = Math.floor((Math.max(az, bz) + pad) / FINE);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i + 2000, j + 2000);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(item);
    }
  }
  at(grid, x, z) { return grid.get(key(Math.floor(x / FINE) + 2000, Math.floor(z / FINE) + 2000)) || []; }

  // Jalan yang sedang diinjak. d < 0 berarti di atas aspal.
  road(x, z, ok = () => true) {
    let best = null;
    for (const s of this.at(this.segs, x, z)) {
      if (!ok(s.r)) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (s.len * s.len || 1)));
      const px = s.ax + dx * t, pz = s.az + dz * t, d = Math.hypot(x - px, z - pz) - s.r.w / 2;
      if (!best || d < best.d) best = { d, r: s.r, s, px, pz };
    }
    return best;
  }
  // Jalan terdekat yang boleh dilewati motor, dari mana saja.
  nearestRoad(x, z) {
    let best = null;
    for (const r of this.roads) {
      if (!DRIVE.has(r.c)) continue;
      for (let q = 0; q + 3 < r.p.length; q += 2) {
        const ax = r.p[q], az = r.p[q + 1], dx = r.p[q + 2] - ax, dz = r.p[q + 3] - az, L = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (!best || d < best.d) best = { d, x: px, z: pz, heading: Math.atan2(dx, -dz), r };
      }
    }
    return best;
  }
  // Mendorong lingkaran keluar dari dinding. Mengembalikan arah dorongan bila menabrak.
  collide(pos, rad) {
    let hit = null;
    for (const w of this.at(this.walls, pos.x, pos.z)) {
      const dx = w.bx - w.ax, dz = w.bz - w.az, t = Math.max(0, Math.min(1, ((pos.x - w.ax) * dx + (pos.z - w.az) * dz) / (dx * dx + dz * dz || 1)));
      const nx = pos.x - w.ax - dx * t, nz = pos.z - w.az - dz * t, d = Math.hypot(nx, nz);
      if (d < rad && d > 1e-4) { pos.x += nx / d * (rad - d); pos.z += nz / d * (rad - d); hit = { x: nx / d, z: nz / d }; }
    }
    return hit;
  }
}
export const DRIVE = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service',
  'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
export const TOLL = new Set(['motorway', 'motorway_link']);
