// Peta kecil yang berputar mengikuti motor, dan peta besar satu wilayah.
import { DRIVE, TOLL } from './map.js';
const BIG = new Set(['trunk', 'primary', 'secondary', 'trunk_link', 'primary_link', 'secondary_link']);
export class MiniMap {
  constructor(map) {
    this.map = map; const [x0, z0, x1, z1] = map.bounds; this.s = Math.min(.55, 2048 / Math.max(x1 - x0, z1 - z0));
    this.img = document.createElement('canvas'); this.img.width = (x1 - x0) * this.s; this.img.height = (z1 - z0) * this.s;
    this.draw(this.img.getContext('2d'), (x, z) => [(x - x0) * this.s, (z - z0) * this.s], this.s);
  }
  draw(g, at, s) {
    g.fillStyle = '#f1e9da'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.lineCap = g.lineJoin = 'round';
    const path = p => { g.beginPath(); for (let q = 0; q < p.length; q += 2) g.lineTo(...at(p[q], p[q + 1])); };
    for (const a of this.map.areas) { path(a.p); g.fillStyle = a.k === 'water' ? '#8cbfd0' : '#b9d59a'; g.fill(); }
    for (const l of this.map.lines) { path(l.p); g.strokeStyle = l.k === 'water' ? '#8cbfd0' : '#8b8087'; g.lineWidth = Math.max(1, l.w * s); g.stroke(); }
    const group = (test, color, min) => { g.strokeStyle = color; for (const r of this.map.roads) if (test(r.c)) { path(r.p); g.lineWidth = Math.max(min, r.w * s * 1.25); g.stroke(); } };
    group(c => DRIVE.has(c) && !BIG.has(c), '#b9a9bd', 1); group(c => TOLL.has(c), '#e08a3c', 3); group(c => BIG.has(c), '#6a35a3', 3);
  }
  arrow(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .75, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .75, r * .8); g.closePath(); g.fillStyle = '#e2342f'; g.strokeStyle = '#fff'; g.lineWidth = r * .25; g.stroke(); g.fill(); g.restore(); }
  // Garis rute dan titik tujuan di atas peta.
  route(g, at, job, w) { const line = this.path; if (line?.length > 1) { g.beginPath(); for (const p of line) g.lineTo(...at(p[0], p[1])); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#24102f'; g.lineWidth = w * 1.7; g.stroke(); g.strokeStyle = '#d4ee3f'; g.lineWidth = w; g.stroke(); }
    if (job?.active) job.active.stops.forEach((s, i) => { if (i < job.active.i) return; const [x, y] = at(s.sx, s.sz); g.beginPath(); g.arc(x, y, w * 1.9, 0, 7); g.fillStyle = s.type === 'ambil' ? '#e8462e' : '#138a78'; g.fill(); g.lineWidth = w * .5; g.strokeStyle = '#fff'; g.stroke(); }); }
  putar = true; // false: utara selalu di atas
  mini(canvas, r, job) {
    const g = canvas.getContext('2d'), W = canvas.width, z = W / 300 / this.s; const [x0, z0] = this.map.bounds;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, W, W);
    const y0 = this.putar ? W * .6 : W / 2; g.translate(W / 2, y0); if (this.putar) g.rotate(-r.heading); g.scale(z, z); g.drawImage(this.img, -(r.pos.x - x0) * this.s, -(r.pos.z - z0) * this.s);
    this.route(g, (x, y) => [(x - r.pos.x) * this.s, (y - r.pos.z) * this.s], job, 7 / z);
    g.setTransform(1, 0, 0, 1, 0, 0); this.arrow(g, W / 2, y0, 18, this.putar ? 0 : r.heading);
  }
  full(canvas, r, job) {
    const d = Math.min(2, devicePixelRatio || 1), W = canvas.width = layar.w * d, H = canvas.height = layar.h * d, stops = job?.active?.stops.slice(job.active.i) || []; let [x0, z0, x1, z1] = this.map.bounds;
    // Saat ada pesanan, dekatkan peta ke motor dan titik tujuan.
    if (stops.length) { const X = [r.pos.x, ...stops.map(q => q.sx)], Z = [r.pos.z, ...stops.map(q => q.sz)], m = 180; [x0, z0, x1, z1] = [Math.min(...X) - m, Math.min(...Z) - m, Math.max(...X) + m, Math.max(...Z) + m]; }
    const s = Math.min(W / (x1 - x0), H / (z1 - z0)), ox = (W - (x1 - x0) * s) / 2, oy = (H - (z1 - z0) * s) / 2, at = (x, z) => [ox + (x - x0) * s, oy + (z - z0) * s], g = canvas.getContext('2d');
    this.draw(g, at, s); g.font = `500 ${13 * d}px Teks,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    const used = [];
    const label = (t, x, y, color) => {
      const w = g.measureText(t).width / 2 + 6 * d, h = 10 * d; if (x - w < 0 || x + w > W || y - h < 0 || y > H - 20 * d || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 2 * h)) return;
      used.push([x, y, w]); g.strokeStyle = '#f1e9da'; g.lineWidth = 4 * d; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
    };
    const first = n => /tugu kujang|kebun raya|stasiun bogor/i.test(n) ? 0 : 1;
    for (const p of [...this.map.places].sort((a, b) => first(a.n) - first(b.n))) label(p.n, ...at(p.x, p.z), '#34164f');
    const names = new Set(); for (const q of this.map.roads) if (q.n && BIG.has(q.c) && !names.has(q.n)) { names.add(q.n); const m = Math.floor(q.p.length / 4) * 2; label(q.n, ...at(q.p[m], q.p[m + 1]), '#6a35a3'); }
    this.route(g, at, job, 5 * d); this.arrow(g, ...at(r.pos.x, r.pos.z), 11 * d, r.heading);
  }
}
