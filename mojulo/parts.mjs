// Resep mojulo untuk motor, driver, dan box Nyoputtt. cm, z ke atas, depan = +y.
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('mojulo/kerja', { recursive: true });
const F = (tint, cells, terms) => ({ cells, tint, terms });
const add = (shape, blend) => ({ op: 'add', shape, ...(blend ? { blend } : {}) }), sub = (shape, blend) => ({ op: 'subtract', shape, ...(blend ? { blend } : {}) }), cut = shape => ({ op: 'intersect', shape });
const el = (center, radii) => ({ kind: 'ellipsoid', center, radii }), box = (center, size, round = 0) => ({ kind: 'box', center, size, round }), rc = (a, b, ra, rb) => ({ kind: 'roundCone', a, b, ra, rb }), cap = (a, b, radius) => ({ kind: 'capsule', a, b, radius });
const cyl = (x0, x1, y, z, r) => ({ kind: 'lathe', axisFrom: [x0, y, z], axisTo: [x1, y, z], profile: [{ t: 0, radius: r }, { t: 1, radius: r }] });
const rot = (rx, translate, terms, combine = 'add', blend) => ({ op: 'transform', rotate: [rx, 0, 0], translate, terms, combine, ...(blend ? { blend } : {}) });
const ext = (k, y0, y1) => ({ kind: 'extrude', axisFrom: [0, y0, 0], axisTo: [0, y1, 0], profile: { points: [[-13, 37], [13, 37], [19.5, 25], [20, 12], [15.5, -8], [13.5, -28], [-13.5, -28], [-15.5, -8], [-20, 12], [-19.5, 25]].map(p => [p[0] * k * FLIP, p[1] * k * FLIPV]) } });
const FLIP = 1, FLIPV = +(process.env.FLIPV || 1);
const V = ([x, y, z]) => ({ x, y, z });
export const C = { pearl: '#ece8f2', dark: '#26242c', rubber: '#17161a', steel: '#b9bcc4', taro: '#6a35a3', lime: '#d4ee3f', tail: '#ff2a1f', lamp: '#fff4d0', amber: '#ff9a1a', seat: '#1f1d24', jeans: '#2c3752', skin: '#a56a45', visor: '#101218', shoe: '#e8e6e0', cloth: '#592a8c', glove: '#2a2830' };
const both = f => [f(1), f(-1)];

// Bodi matic: tidak ikut setang.
const arch = sub(cyl(-30, 30, -62, 29, 34.5), 2);
const body = { fields: [
  F(C.pearl, 63, [add(el([0, -32, 57], [17.5, 40, 20])), add(el([0, -68, 71], [12.5, 30, 10.5]), 9), add(el([0, -6, 49], [15.5, 22, 17]), 8), arch, sub(box([0, -36, 84.5], [60, 110, 14], 3), 1.5),
    ...both(s => sub(rc([s * 20, -20, 52], [s * 18.5, -62, 62], 3.4, 2.2), 2))]),
  F(C.taro, 69, [...both(s => add(el([s * 12.6, -50, 67.5], [5.2, 36, 3.8]))), arch]),
  F(C.pearl, 104, [rot(15, [0, 40, 62], [add(ext(1, -9, 9)), cut(el([0, -14, 6], [30, 24, 62])), add(rc([0, 6, 24], [0, 9, -16], 6.5, 4.5), 9), sub(el([0, -22, 4], [27, 25, 60]), 1)])]),
  F(C.taro, 57, [rot(15, [0, 40, 62], both(s => add(rc([s * 9, 8.4, 21], [s * 5.5, 9.2, -18], 2.6, 1.6))))]),
  F(C.dark, 57, [rot(15, [0, 40, 62], [add(ext(.9, -7, 3)), cut(el([0, -16, 4], [27, 21, 60]))]), add(box([0, 14, 34.5], [31, 50, 7], 3)), add(box([0, -8, 38], [28, 26, 18], 5), 4), sub(box([0, 13, 41.5], [23, 34, 6], 1.5), 1)]),
  F(C.lamp, 34, [rot(15, [0, 40, 62], both(s => add(rc([s * 13.5, 6.4, 22], [s * 10.8, 7.4, 8], 1.6, .9))))]),
  F(C.seat, 69, [add(box([0, -22, 78], [27, 40, 9], 4)), add(box([0, -56, 82], [23, 40, 8], 3.5), 6), add(el([0, -2, 77], [10, 11, 5]), 5)]),
  F(C.dark, 64, [add(box([-9, -40, 31], [11, 52, 15], 6)), add(cyl(-15, -3, -62, 29, 10), 3), add(box([1, -18, 33], [18, 24, 15], 5), 3), add(rc([-9, -62, 30], [-9, -66, 58], 3, 2.4), 2)]),
  F('#3b3942', 57, [add(rc([15, -24, 27], [16.5, -78, 36], 3.4, 7)), add(el([16.5, -72, 35], [6.6, 13, 7]), 3)]),
  F(C.steel, 46, [add(el([21, -62, 34], [2.6, 17, 4.6]))]),
  F(C.steel, 34, [add(cap([10, -62, 31], [10, -56, 60], 2.6))]),
  F(C.tail, 40, [add(el([0, -91, 72], [9, 6, 4.2]))]),
  F(C.amber, 28, both(s => add(el([s * 13.5, -88, 69], [3.6, 4, 2.4])))),
  F(C.dark, 51, [add(box([0, -91, 60], [15, 4, 18], 2)), add(box([0, -95, 47], [17, 2.6, 22], 1.2), 3)]),
  F(C.dark, 46, [add(cap([-14, -84, 80], [14, -84, 80], 1.5)), ...both(s => add(cap([s * 13, -84, 80], [s * 12, -48, 81], 1.5), 1))]),
  F(C.dark, 28, [add(cap([0, 24, 95], [0, 42, 66], 4))]),
] };
// Bagian yang ikut setang.
const fork = { fields: [
  F(C.pearl, 64, [add(el([0, 27, 101], [17, 13, 8.5])), add(el([0, 34, 97], [14, 9, 8]), 4), sub(el([0, 45, 97], [12, 7, 5.4]), 1)]),
  F(C.lamp, 46, [add(el([0, 39, 97], [11.4, 4.4, 4.8]))]),
  F(C.visor, 46, [rot(-28, [0, 18, 107], [add(box([0, 0, 0], [17, 11, 3], 1.2))])]),
  F(C.amber, 28, both(s => add(el([s * 14.5, 36, 101.5], [2.6, 3.4, 2])))),
  F(C.pearl, 64, [add(cyl(-7.6, 7.6, 63, 29, 35.8)), cut(el([0, 63, 29], [12, 37, 37])), sub(cyl(-30, 30, 63, 29, 32.2), .6), cut(box([0, 56, 60], [40, 66, 36], 6))]),
  F(C.steel, 46, both(s => add(cap([s * 9, 44, 74], [s * 9, 62, 30], 2.5)))),
  F(C.dark, 34, [add(cap([-9, 43, 76], [9, 43, 76], 3)), add(cap([0, 42, 76], [0, 28, 98], 3), 2)]),
], sweeps: [
  { path: [[-32, 17, 104], [-20, 23, 104], [20, 23, 104], [32, 17, 104]], radius: 1.4, sides: 10, tint: C.steel },
  ...both(s => ({ path: [[s * 21.5, 22.2, 104], [s * 34, 16, 104]], radius: 2.1, sides: 12, tint: C.rubber })),
  ...both(s => ({ path: [[s * 20, 25, 104], [s * 24, 26, 113], [s * 28, 24, 121]], radius: .7, sides: 8, tint: C.dark })),
  ...both(s => ({ path: [[s * 20, 26, 104], [s * 31, 24, 103]], radius: .6, sides: 6, tint: C.steel })),
], } ;
fork.fields.push(F(C.dark, 72, both(s => add(el([s * 30, 24.4, 123], [7.6, 3, 5])))), F('#9fb4c8', 72, both(s => add(el([s * 30, 23.4, 123], [6.5, 2.8, 4])))));
const ring = (r0, r1, w, tint, n = 44) => ({ axisFrom: V([-w, 0, 0]), axisTo: V([w, 0, 0]), profile: [{ t: 0, radius: r0 }, { t: .18, radius: r1 * .985 }, { t: .5, radius: r1 }, { t: .82, radius: r1 * .985 }, { t: 1, radius: r0 }], tint, samples: n, crossSections: 6 });
const wheel = { fields: [
  F(C.rubber, 79, [add({ kind: 'lathe', axisFrom: [-4.6, 0, 0], axisTo: [4.6, 0, 0], profile: [{ t: 0, radius: 26 }, { t: .15, radius: 28.2 }, { t: .5, radius: 29 }, { t: .85, radius: 28.2 }, { t: 1, radius: 26 }] }), sub(cyl(-9, 9, 0, 0, 20.5), 1)]),
  F(C.lime, 72, [add(cyl(-3.4, 3.4, 0, 0, 21.4)), sub(cyl(-9, 9, 0, 0, 18.6), .6), ...Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 2 / 5; return add(rc([0, 0, 0], [0, Math.cos(a) * 19.6, Math.sin(a) * 19.6], 2.3, 1.7), 1.6); }), add(cyl(-4.6, 4.6, 0, 0, 4.4), 1)]),
  F(C.steel, 46, [add(cyl(4, 5, 0, 0, 10.5)), sub(cyl(0, 9, 0, 0, 6.6), .2)]),
] };
// Driver duduk, tangan di setang, kaki di dek.
const S = s => [s * 18, -13, 126], EL = s => [s * 29.5, 2, 108], WR = s => [s * 27.5, 17, 106];
const HIP = s => [s * 9, -22, 86], KN = s => [s * 13.5, 20, 83], AN = s => [s * 11.5, 14, 46];
const torso = g => [add(el([0, -22, 95], [17 + g, 13.5 + g, 13 + g])), add(el([0, -16, 116], [19 + g, 13 + g, 18 + g]), 7), add(cap([-13, -13, 126], [13, -13, 126], 7.2 + g), 6)];
const sleeve = (s, g = 0) => [add(rc(S(s), EL(s), 7.6 + g, 6.2 + g), 5), add(rc(EL(s), WR(s), 6.3 + g, 4.9 + g), 3)];
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rider = { fields: [
  F(C.cloth, 86, [...torso(0), ...sleeve(1), ...sleeve(-1), add(el([0, -21, 86], [17.6, 14.4, 5]), 2)]),
  F(C.lime, 86, [...torso(.75), cut(box([0, -16, 112], [80, 80, 4.4], 1))]),
  F(C.lime, 57, both(s => add(cap(lerp(S(s), EL(s), .42), lerp(S(s), EL(s), .6), 7.7)))),
  F(C.lime, 51, [add({ kind: 'lathe', axisFrom: [0, -10, 133], axisTo: [0, -8, 138.5], profile: [{ t: 0, radius: 10.5 }, { t: 1, radius: 8.6 }] }), sub(cap([0, -9, 139], [0, -6, 150], 7.2), .6)]),
  F(C.skin, 51, [add(cap([0, -9, 132], [0, -6, 146], 6.4)), add(el([0, -1, 154], [9.4, 11, 12]), 3), add(el([0, 10.4, 153], [1.8, 2.6, 2.6]), 1.2)]),
  F(C.lime, 79, [add(el([0, -5, 157], [13.6, 15.6, 14.4])), add(el([0, -7, 149], [13, 13.6, 11]), 5), sub(box([0, 14, 150], [20, 26, 19], 5), 1.2), sub(box([0, -4, 138], [18, 20, 12], 4), 1)]),
  F(C.taro, 79, [add(el([0, -5, 157], [14, 16, 14.8])), cut(box([0, -6, 165], [6.4, 60, 40], 1))]),
  F(C.visor, 69, [add(el([0, -4.4, 156.6], [14.3, 16.5, 14.7])), sub(el([0, -4.4, 156], [13.2, 15.4, 13.6])), cut(box([0, 9, 157], [40, 24, 10.5], 3))]),
  F(C.jeans, 86, [...both(s => add(rc(HIP(s), KN(s), 9.4, 7.4), 4)), ...both(s => add(rc(KN(s), AN(s), 7.4, 5.8), 2.5)), add(el([0, -23, 86], [16.6, 13, 9]), 4)]),
  F(C.shoe, 64, both(s => add(rc([s * 11.8, 11, 42.4], [s * 12.4, 27, 41.4], 5.2, 4.2), 3)).concat(both(s => add(el([s * 11.6, 12, 46], [5.4, 6, 4.6]), 2)))),
  F(C.taro, 57, both(s => add(box([s * 12.2, 18, 38.6], [9.6, 27, 2.8], 1.4)))),
  F(C.glove, 64, both(s => add(el([s * 27.6, 19, 105], [5, 5.6, 4.6]))).concat(both(s => add(cap([s * 24.6, 24, 104], [s * 31.4, 20.6, 104], 2.5), 1.6)))),
  // Box antaran
  F(C.taro, 79, [add(box([0, -66, 108], [45, 40, 45], 4))]),
  F(C.lime, 79, [add(box([0, -66, 126.4], [46.4, 41.4, 2.6], 1.1))]),
  F(C.dark, 51, [add(box([0, -66, 85.6], [40, 38, 3], 1))]),
  F('#eef0f2', 51, [add(box([0, -66, 89.5], [46.2, 41.2, 2.4], 1))]),
] };
const items = { 'nyo-body': [body, 'Bodi motor matic Nyoputtt'], 'nyo-fork': [fork, 'Setang dan garpu'], 'nyo-wheel': [wheel, 'Roda'], 'nyo-rider': [rider, 'Driver dan box'] };
for (const [ref, [s, title]] of Object.entries(items)) writeFileSync(`mojulo/kerja/${ref}.json`, JSON.stringify({ kind: 'workbench', ref, title, spec: { units: 'cm', ...s } }));
