// Properti jalanan Bogor untuk mojulo. cm, z ke atas, depan = +y.
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('mojulo/kerja', { recursive: true });
const add = (shape, blend) => ({ op: 'add', shape, ...(blend ? { blend } : {}) }), sub = (shape, blend) => ({ op: 'subtract', shape, ...(blend ? { blend } : {}) }), cut = shape => ({ op: 'intersect', shape });
const F = (tint, cells, terms) => ({ cells, tint, terms }), box = (center, size, round = 0) => ({ kind: 'box', center, size, round }), el = (center, radii) => ({ kind: 'ellipsoid', center, radii }), rc = (a, b, ra, rb) => ({ kind: 'roundCone', a, b, ra, rb }), cap = (a, b, radius) => ({ kind: 'capsule', a, b, radius });
const V = ([x, y, z]) => ({ x, y, z }), both = f => [f(1), f(-1)];
const B = (c, s, tint, r) => ({ profile: { rect: { w: s[0], h: s[1], ...(r ? { r } : {}) } }, axisFrom: V([c[0], c[1], c[2] - s[2] / 2]), axisTo: V([c[0], c[1], c[2] + s[2] / 2]), tint, cornerSamples: 3 });
const T = (path, radius, tint, sides = 8) => ({ path, radius, sides, tint });
const L = (a, b, profile, tint, samples = 20) => ({ axisFrom: V(a), axisTo: V(b), profile, tint, samples, crossSections: Math.max(4, profile.length * 2) });
const cyl = (a, b, r, tint, n) => L(a, b, [{ t: 0, radius: r }, { t: 1, radius: r }], tint, n);
const wx = (x0, x1, y, z, r) => ({ kind: 'lathe', axisFrom: [x0, y, z], axisTo: [x1, y, z], profile: [{ t: 0, radius: r }, { t: 1, radius: r }] });
// Angkot hijau: 160 x 370 x 185
const G = '#1f8f4d', GL = '#18222c', DK = '#232128', ST = '#c3c6cc', arches = [118, -112].flatMap(y => both(s => sub(wx(s * 62, s * 100, y, 30, 36), 1.5)));
const angkot = { fields: [
  F(G, 84, [add(box([0, -8, 96], [160, 330, 122], 16)), add(box([0, 150, 72], [156, 62, 66], 15), 14), sub(box([0, 205, 158], [200, 90, 110], 6), 16), ...arches, sub(box([0, -20, 128], [170, 268, 48], 9), 2), sub(box([0, 0, 128], [132, 400, 46], 9), 2)]),
  F(GL, 64, [add(box([0, -10, 118], [153, 314, 58], 8)), sub(box([0, 200, 150], [200, 92, 110], 6), 14)]),
  F('#f2c63a', 64, [add(box([0, -8, 84], [163.4, 333, 8], 2)), add(box([0, 150, 84], [159.6, 66, 8], 2))]),
  F(DK, 64, [add(box([0, 178, 42], [158, 16, 17], 6)), add(box([0, -174, 42], [158, 14, 17], 6)), add(box([0, 0, 34], [146, 320, 14], 4))]),
  F('#fff4d0', 48, both(s => add(el([s * 58, 180, 70], [15, 5, 9])))),
  F('#ff2a1f', 48, both(s => add(box([s * 72, -173, 74], [11, 5, 26], 2.4)))),
], extrudes: [...[-74, 24].flatMap(y => both(s => B([s * 77.2, y, 128], [4, 9, 50], G))), B([0, 181.5, 68], [82, 3, 14], DK), B([0, -8, 162], [96, 60, 10], '#f4f1e6', 3), B([0, 183.5, 52], [40, 1.6, 12], '#f0f0ee')],
  lathes: [118, -112].flatMap(y => both(s => [L([s * 56, y, 30], [s * 80, y, 30], [{ t: 0, radius: 28 }, { t: .12, radius: 30 }, { t: .88, radius: 30 }, { t: 1, radius: 27 }], '#17161a', 26), cyl([s * 79, y, 30], [s * 81, y, 30], 17, ST, 18)]).flat()) };
// Gerobak kaki lima dengan payung dan lampu
const W = '#2c7a52', CR = '#f3ead2', RD = '#d8402f';
const gerobak = { extrudes: [B([0, 0, 70], [150, 70, 46], W, 3), B([0, 0, 95], [160, 82, 5], '#b98a55', 2), ...both(s => B([s * 68, 0, 135], [4, 60, 76], CR)), B([0, 0, 176], [156, 78, 8], RD, 3), B([0, 26, 118], [130, 2, 40], '#ffe3a0'), B([0, 37, 72], [120, 3, 26], CR, 2)],
  lathes: [...both(s => cyl([s * 78, 0, 32], [s * 83, 0, 32], 31, '#17161a', 24)), ...both(s => cyl([s * 77, 0, 32], [s * 84.5, 0, 32], 20, ST, 16)), L([0, -10, 226], [0, -10, 262], [{ t: 0, radius: 118 }, { t: .12, radius: 112 }, { t: .6, radius: 62 }, { t: 1, radius: 3 }], '#e9e2cf', 8), cyl([0, -10, 100], [0, -10, 262], 2.4, ST, 8),
    L([-30, 10, 97], [-30, 10, 122], [{ t: 0, radius: 17 }, { t: .8, radius: 19 }, { t: 1, radius: 16 }], ST, 18), L([18, 8, 97], [18, 8, 112], [{ t: 0, radius: 12 }, { t: 1, radius: 14 }], '#c98a3a', 16)],
  sweeps: [...both(s => T([[s * 40, -30, 60], [s * 40, -88, 66]], 2.2, '#8a5a34')), ...both(s => T([[s * 60, 30, 48], [s * 60, 30, 1]], 2.4, '#8a5a34')), T([[0, 14, 172], [0, 14, 160]], 1, DK)],
  fields: [F('#ffd98a', 32, [add(el([0, 14, 153], [7, 7, 8]))])] };
const kursi = { lathes: [L([0, 0, 38], [0, 0, 43], [{ t: 0, radius: 15 }, { t: 1, radius: 14 }], '#2f62c4', 14)], sweeps: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => T([[a * 10, b * 10, 40], [a * 15, b * 15, 1]], 1.6, '#2f62c4', 6)) };
const lampu = { sweeps: [T([[0, 0, 0], [0, 0, 560], [0, 14, 640], [0, 60, 690], [0, 150, 706]], 6, '#3a4a44', 8)], lathes: [L([0, 0, 0], [0, 0, 60], [{ t: 0, radius: 17 }, { t: .5, radius: 12 }, { t: 1, radius: 8 }], '#3a4a44', 10)], extrudes: [B([0, 172, 706], [26, 62, 10], '#3a4a44', 4), B([0, 172, 700], [20, 52, 3], '#ffdf9e', 3)] };
// Pejalan kaki
const orang = (baju, celana, rambut, kerudung) => ({ fields: [
  F(baju, 64, [add(el([0, 0, 124], [18, 11, 24])), add(el([0, 0, 102], [16, 11, 14]), 6), ...both(s => add(rc([s * 17, 0, 138], [s * 23, -2, 112], 6.4, 5), 4)), ...both(s => add(rc([s * 23, -2, 112], [s * 22, 9, 92], 5, 4), 2)), ...(kerudung ? [add(rc([0, 0, 100], [0, 0, 48], 15, 21), 8)] : [])]),
  F(celana, 64, [...both(s => add(rc([s * 8, 0, 92], [s * 9.5, 1, 50], 9, 6.6), 4)), ...both(s => add(rc([s * 9.5, 1, 50], [s * 10, -1, 11], 6.4, 5), 2))]),
  F('#a56a45', 48, [add(cap([0, 0, 142], [0, 1, 154], 5.4)), add(el([0, 2, 164], [8.6, 9.6, 11.4]), 3), ...both(s => add(el([s * 22, 11, 88], [4, 4.4, 5.4])))]),
  F(kerudung || rambut, 56, kerudung ? [add(el([0, -1, 165], [11.6, 12.6, 13.6])), add(rc([0, -2, 154], [0, 0, 138], 11, 18), 7), sub(el([0, 13, 163], [7, 9, 9.4]), 1)] : [add(el([0, -1.6, 168], [9.8, 10.6, 10])), sub(box([0, 12, 160], [30, 14, 20], 4), 2)]),
  F('#2a2622', 40, both(s => add(rc([s * 10, -3, 4.6], [s * 11, 13, 3.8], 4.6, 3.6)))),
] });
const items = { 'nyo-angkot': [angkot, 'Angkot hijau'], 'nyo-gerobak': [gerobak, 'Gerobak kaki lima'], 'nyo-kursi': [kursi, 'Kursi plastik'], 'nyo-lampu': [lampu, 'Lampu jalan'], 'nyo-orang1': [orang('#d9793a', '#394156', '#1c1715'), 'Pejalan kaki pria'], 'nyo-orang2': [orang('#2f7f86', '#3a3548', '', '#e8c9a0'), 'Pejalan kaki berkerudung'] };
for (const [ref, [s, title]] of Object.entries(items)) writeFileSync(`mojulo/kerja/${ref}.json`, JSON.stringify({ kind: 'workbench', ref, title, spec: { units: 'cm', ...s } }));
const col = new Set(); JSON.stringify(items, (k, v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) && col.add(v.toLowerCase()), v)); writeFileSync('mojulo/kerja/pal2.json', JSON.stringify([...col]));
