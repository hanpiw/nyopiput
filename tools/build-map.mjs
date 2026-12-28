// Mengubah JSON Overpass (out geom) menjadi data peta ringkas dalam meter.
import { readFileSync, writeFileSync } from 'node:fs';
import { BBOX, ORIGIN } from './area.mjs';
const [src, dst] = process.argv.slice(2);
const raw = JSON.parse(readFileSync(src, 'utf8'));
const [S, W, N, E] = BBOX, [LAT, LON] = ORIGIN;
const KY = 110574, KX = 111320 * Math.cos(LAT * Math.PI / 180);
const r1 = v => Math.round(v * 10) / 10;
const xz = g => [(g.lon - LON) * KX, (LAT - g.lat) * KY];
const [x0, z1] = xz({ lat: S, lon: W }), [x1, z0] = xz({ lat: N, lon: E });
const M = 60;
const inside = ([x, z], m = M) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m;

const WIDTH = { motorway: 11, trunk: 10, primary: 9.5, secondary: 8, tertiary: 6.5, unclassified: 5, residential: 4.6,
  living_street: 3.6, service: 3.2, track: 2.6, motorway_link: 5.5, trunk_link: 5.5, primary_link: 5.5, secondary_link: 5, tertiary_link: 5,
  pedestrian: 4, footway: 1.7, path: 1.6 };

const flat = p => p.flatMap(([x, z]) => [r1(x), r1(z)]);
const dedupe = p => p.filter((a, i) => !i || Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) > 0.15);
const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
const mid = p => { const c = [0, 0]; for (const a of p) { c[0] += a[0] / p.length; c[1] += a[1] / p.length; } return c; };

// Memecah garis yang keluar dari batas peta.
function clip(p) {
  const out = []; let cur = [];
  for (const a of p) { if (inside(a)) cur.push(a); else { if (cur.length > 1) out.push(cur); cur = []; } }
  if (cur.length > 1) out.push(cur);
  return out;
}
// Memotong poligon ke batas peta (Sutherland-Hodgman).
function clipPoly(p) {
  const edges = [[0, x0 - M, 1], [0, x1 + M, -1], [1, z0 - M, 1], [1, z1 + M, -1]];
  for (const [ax, lim, s] of edges) {
    const o = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[j], b = p[i], ia = (a[ax] - lim) * s >= 0, ib = (b[ax] - lim) * s >= 0;
      if (ia !== ib) { const t = (lim - a[ax]) / (b[ax] - a[ax]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      if (ib) o.push(b);
    }
    p = o; if (p.length < 3) return [];
  }
  return p;
}
const same = (a, b) => Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05;
const openRing = p => same(p[0], p.at(-1)) ? p.slice(0, -1) : p;
// Relasi multipoligon: sambung potongan garis luar menjadi cincin.
function rings(el) {
  if (el.type === 'way') { const p = el.geometry?.map(xz); return p && p.length > 3 && same(p[0], p.at(-1)) ? [openRing(p)] : []; }
  if (el.type !== 'relation') return [];
  const parts = el.members.filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).map(m => m.geometry.filter(Boolean).map(xz));
  const out = [];
  while (parts.length) {
    let c = parts.pop();
    for (let hit = true; hit && !same(c[0], c.at(-1));) {
      hit = false;
      for (let i = 0; i < parts.length; i++) {
        const q = parts[i];
        if (same(c.at(-1), q[0])) c = c.concat(q.slice(1)); else if (same(c.at(-1), q.at(-1))) c = c.concat(q.slice(0, -1).reverse()); else continue;
        parts.splice(i, 1); hit = true; break;
      }
    }
    if (c.length > 3 && same(c[0], c.at(-1))) out.push(openRing(c));
  }
  return out;
}

const roads = [], buildings = [], areas = [], lines = [], places = [], trees = [], signals = [], zebra = [];
const seen = new Set();
for (const el of raw.elements) {
  const t = el.tags || {}, key = el.type + el.id;
  if (seen.has(key)) continue; seen.add(key);
  const line = el.type === 'way' && el.geometry ? dedupe(el.geometry.map(xz)) : null;
  if (t.highway && line && WIDTH[t.highway] && t.area !== 'yes') {
    const lanes = parseInt(t.lanes), base = WIDTH[t.highway];
    let w = parseFloat(t.width) || (lanes && base > 4 ? lanes * 3.1 : base);
    w = Math.min(Math.max(w, base * 0.7), 18);
    const oneway = t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout' || t.highway === 'motorway' ? 1 : t.oneway === '-1' ? -1 : 0;
    for (const p of clip(oneway < 0 ? line.slice().reverse() : line)) {
      const o = { c: t.highway, w: r1(w), p: flat(p) };
      if (t.name) o.n = t.name;
      if (oneway) o.o = 1;
      roads.push(o);
    }
  } else if (t.building && t.building !== 'no' && line && line.length > 3) {
    let p = openRing(line);
    if (p.length < 3 || !inside(mid(p), 0)) continue;
    const a = area(p); if (Math.abs(a) < 8) continue;
    if (a < 0) p.reverse();
    const h = parseFloat(t.height) || (parseInt(t['building:levels']) * 3.3) || 0;
    buildings.push(h ? { h: r1(h), p: flat(p) } : { p: flat(p) });
  } else if (t.waterway && line) {
    const w = parseFloat(t.width) || { river: 14, canal: 6, stream: 3 }[t.waterway];
    if (t.tunnel !== 'yes' && t.tunnel !== 'culvert') for (const p of clip(line)) lines.push({ k: 'water', w, p: flat(p) });
  } else if (t.railway === 'rail' && line) {
    for (const p of clip(line)) lines.push({ k: 'rail', w: 2.6, p: flat(p) });
  } else if (t.natural === 'water' || t.leisure || t.landuse || t.natural === 'wood') {
    const k = t.natural === 'water' ? 'water' : t.leisure === 'garden' || t.landuse === 'forest' || t.natural === 'wood' || t.leisure === 'park' ? 'trees' : 'green';
    for (const g of rings(el)) { const p = clipPoly(g); if (p.length > 2 && Math.abs(area(p)) > 30) areas.push({ k, p: flat(p) }); }
  }
  if (el.type === 'node' && (t.highway === 'traffic_signals' || t.highway === 'crossing')) { const c = xz(el); if (inside(c, 0)) (t.highway === 'crossing' ? zebra : signals).push(...c.map(r1)); }
  if (t.natural === 'tree' && el.lat != null) { const c = xz(el); if (inside(c, 0)) trees.push(...c.map(r1)); }
  if (t.name && (t.tempat || t.tourism || t.historic || t.shop === 'mall' || ['hospital', 'university', 'bus_station'].includes(t.amenity) || t.railway === 'station')) {
    const c = el.lat != null ? xz(el) : el.bounds ? xz({ lat: (el.bounds.minlat + el.bounds.maxlat) / 2, lon: (el.bounds.minlon + el.bounds.maxlon) / 2 }) : null;
    if (c && inside(c, 0) && !places.some(q => q.n === t.name)) places.push({ n: t.name, x: r1(c[0]), z: r1(c[1]) });
  }
}
// Bangunan yang menutupi jalan umum dibuang. Jalan parkir yang masuk ke gedung besar dipotong, dan gang sempit dilebarkan secukupnya.
const DRIVE = /^(trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$/, G = 25, grid = new Map(), info = { dibuang: 0, dipotong: 0, disempitkan: 0 };
const pointIn = (f, x, z) => { let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c; return c; };
const gap = (f, x, z) => { let d = 1e9; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) { const dx = f[i] - f[j], dz = f[i + 1] - f[j + 1], t = Math.max(0, Math.min(1, ((x - f[j]) * dx + (z - f[j + 1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - f[j] - dx * t, z - f[j + 1] - dz * t)); } return d; };
for (const b of buildings) { const X = b.p.filter((_, i) => !(i % 2)), Z = b.p.filter((_, i) => i % 2); b.a = Math.abs(area(X.map((x, i) => [x, Z[i]]))); for (let i = Math.floor((Math.min(...X) - 7) / G); i <= Math.floor((Math.max(...X) + 7) / G); i++) for (let j = Math.floor((Math.min(...Z) - 7) / G); j <= Math.floor((Math.max(...Z) + 7) / G); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); } }
const walk = (r, f) => { for (let q = 0; q + 3 < r.p.length; q += 2) { const [ax, az, bx, bz] = r.p.slice(q, q + 4), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; for (const b of grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || []) if (!b.off) f(b, x, z, q); } } };
const least = r => /service/.test(r.c) ? 1.5 : /living/.test(r.c) ? 1.5 : /residential|unclassified/.test(r.c) ? 1.9 : r.w / 2 + .4;
for (const r of roads) if (DRIVE.test(r.c)) { // pertama: buang bangunan kecil di atas aspal, tandai jalan yang masuk gedung besar
  walk(r, (b, x, z, q) => { const inb = pointIn(b.p, x, z); if (inb && r.c === 'service' && b.a > 250) (r.cut ||= new Set()).add(q); else if (inb || gap(b.p, x, z) < least(r)) { b.off = true; info.dibuang++; } });
}
const kept = []; for (const r of roads) { if (!r.cut) { kept.push(r); continue; } info.dipotong++; let cur = []; const flush = () => { if (cur.length > 2) kept.push({ ...r, cut: undefined, p: cur }); cur = []; }; for (let q = 0; q + 3 < r.p.length; q += 2) { if (r.cut.has(q)) { flush(); continue; } if (!cur.length) cur.push(r.p[q], r.p[q + 1]); cur.push(r.p[q + 2], r.p[q + 3]); } flush(); }
roads.splice(0, roads.length, ...kept); for (const r of roads) if (DRIVE.test(r.c)) { let m = 1e9; walk(r, (b, x, z) => m = Math.min(m, gap(b.p, x, z))); if (m < r.w / 2) { r.w = r1(Math.max(3, m * 2)); info.disempitkan++; } }
{ const ok = buildings.filter(b => !b.off); buildings.length = 0; for (const b of ok) { delete b.a; buildings.push(b); } } console.log(info);
// Koordinat disimpan sebagai selisih dalam desimeter supaya berkas kecil.
const pack = o => { const d = o.p.map(v => Math.round(v * 10)); return { ...o, p: d.map((v, i) => i < 2 ? v : v - d[i - 2]) }; };
const rows = a => '[\n' + a.map(o => JSON.stringify(o)).join(',\n') + '\n]';
const json = `{"dm":1,"bounds":${JSON.stringify([x0, z0, x1, z1].map(r1))},\n"osmDate":${JSON.stringify(raw.osm3s?.timestamp_osm_base || '')},\n"roads":${rows(roads.map(pack))},\n"buildings":${rows(buildings.map(pack))},\n"areas":${rows(areas.map(pack))},\n"lines":${rows(lines.map(pack))},\n"places":${rows(places)},\n"signals":${JSON.stringify(signals)},\n"zebra":${JSON.stringify(zebra)},\n"trees":${JSON.stringify(trees)}}\n`;
JSON.parse(json);
writeFileSync(dst, json);
console.log({ roads: roads.length, named: new Set(roads.map(r => r.n)).size, buildings: buildings.length, areas: areas.length, lines: lines.length, places: places.length, trees: trees.length / 2, signals: signals.length / 2, zebra: zebra.length / 2, KB: Math.round(json.length / 1024) });
