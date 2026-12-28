// Lalu lintas dan pejalan kaki untuk mojulo. cm, z ke atas, depan = +y.
// #fefefe = cat yang diwarnai di game, #fdfdfd = baju, #fcfcfc = celana.
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('mojulo/kerja', { recursive: true });
const OUT = process.argv[2] || 'mojulo/kerja';
const add = (shape, blend) => ({ op: 'add', shape, ...(blend ? { blend } : {}) }), sub = (shape, blend) => ({ op: 'subtract', shape, ...(blend ? { blend } : {}) }), cut = shape => ({ op: 'intersect', shape });
const F = (tint, cells, terms) => ({ cells, tint, terms }), box = (center, size, round = 0) => ({ kind: 'box', center, size, round }), el = (center, radii) => ({ kind: 'ellipsoid', center, radii }), rc = (a, b, ra, rb) => ({ kind: 'roundCone', a, b, ra, rb }), cap = (a, b, radius) => ({ kind: 'capsule', a, b, radius });
const V = ([x, y, z]) => ({ x, y, z }), both = f => [f(1), f(-1)];
const B = (c, s, tint, r) => ({ profile: { rect: { w: s[0], h: s[1], ...(r ? { r } : {}) } }, axisFrom: V([c[0], c[1], c[2] - s[2] / 2]), axisTo: V([c[0], c[1], c[2] + s[2] / 2]), tint, cornerSamples: 3 });
const T = (path, radius, tint, sides = 8) => ({ path, radius, sides, tint });
const L = (a, b, profile, tint, samples = 20) => ({ axisFrom: V(a), axisTo: V(b), profile, tint, samples, crossSections: Math.max(4, profile.length * 2) });
const wx = (x0, x1, y, z, r) => ({ kind: 'lathe', axisFrom: [x0, y, z], axisTo: [x1, y, z], profile: [{ t: 0, radius: r }, { t: 1, radius: r }] });
const CAT = '#fefefe', BAJU = '#fdfdfd', CELANA = '#fcfcfc', GL = '#18222c', DK = '#232128', ST = '#c3c6cc', RUB = '#17161a', KULIT = '#a56a45', HEAD = '#fff4d0', TAIL = '#ff2a1f', PL = '#f0f0ee';
const roda = (ys, hw, r, w = 22) => ys.flatMap(y => both(s => [L([s * (hw - w), y, r], [s * hw, y, r], [{ t: 0, radius: r * .93 }, { t: .12, radius: r }, { t: .88, radius: r }, { t: 1, radius: r * .9 }], RUB, 20), L([s * (hw - 1), y, r], [s * (hw + 1), y, r], [{ t: 0, radius: r * .6 }, { t: 1, radius: r * .54 }], ST, 12)]).flat());
const spat = (ys, hw, r) => ys.flatMap(y => both(s => sub(wx(s * (hw - 18), s * (hw + 30), y, r, r + 5.5), 1.5)));

// Mobil keluarga 172 x 430 x 168
const keluarga = { fields: [
  F(CAT, 84, [add(box([0, -38, 98], [170, 336, 134], 20)), add(box([0, 148, 72], [166, 118, 68], 20), 16), sub(box([0, 214, 158], [220, 150, 100], 6), 30), ...spat([132, -128], 86, 32), sub(box([0, -42, 132], [190, 262, 40], 9), 2), sub(box([0, 0, 132], [140, 460, 38], 9), 2)]),
  F(GL, 64, [add(box([0, -40, 126], [160, 318, 64], 14)), sub(box([0, 208, 160], [220, 152, 100], 6), 26)]),
  F(DK, 56, [add(box([0, 196, 44], [156, 22, 20], 7)), add(box([0, -198, 46], [160, 18, 20], 7)), add(box([0, 0, 35], [152, 370, 16], 4)), add(box([0, 204, 68], [84, 6, 14], 3))]),
  F(HEAD, 40, both(s => add(el([s * 62, 199, 78], [18, 8, 8])))), F(TAIL, 40, both(s => add(box([s * 77, -200, 96], [10, 8, 34], 3)))),
], extrudes: [...[-62, 46].flatMap(y => both(s => B([s * 81, y, 130], [4, 9, 44], CAT))), B([0, 208, 48], [40, 2, 11], PL), B([0, -208, 74], [40, 2, 11], PL), ...both(s => B([s * 92, 82, 112], [12, 8, 12], CAT, 3))], lathes: roda([132, -128], 86, 32) };
// Mobil kota kecil 164 x 362 x 150
const kecil = { fields: [
  F(CAT, 84, [add(box([0, -30, 90], [162, 288, 116], 26)), add(box([0, 122, 68], [158, 106, 60], 22), 18), sub(box([0, 186, 146], [210, 144, 96], 8), 34), sub(box([0, -196, 150], [210, 60, 60], 6), 20), ...spat([112, -112], 82, 29), sub(box([0, -30, 119], [184, 206, 36], 10), 2), sub(box([0, 0, 119], [130, 400, 34], 9), 2)]),
  F(GL, 64, [add(box([0, -28, 113], [152, 264, 56], 18)), sub(box([0, 180, 148], [210, 146, 96], 8), 30)]),
  F(DK, 56, [add(box([0, 168, 41], [148, 20, 20], 7)), add(box([0, -167, 42], [150, 18, 20], 7)), add(box([0, 0, 33], [142, 310, 14], 4)), add(box([0, 175, 58], [96, 5, 10], 3))]),
  F(HEAD, 40, both(s => add(el([s * 58, 168, 72], [17, 9, 9])))), F(TAIL, 40, both(s => add(box([s * 70, -172, 86], [14, 7, 20], 4)))),
], extrudes: [...both(s => B([s * 77, -14, 118], [4, 9, 42], CAT)), B([0, 178, 44], [40, 2, 11], PL), B([0, -177, 62], [40, 2, 11], PL), ...both(s => B([s * 88, 66, 102], [12, 8, 11], CAT, 3))], lathes: roda([112, -112], 82, 29) };
// Truk boks 186 x 560 x 268
const truk = { fields: [
  F(CAT, 74, [add(box([0, 196, 116], [176, 142, 156], 16)), sub(box([0, 282, 186], [220, 44, 90], 6), 22), ...spat([188], 88, 37), sub(box([0, 200, 152], [196, 84, 46], 9), 2), sub(box([0, 270, 152], [146, 90, 48], 9), 2)]),
  F(GL, 56, [add(box([0, 192, 148], [166, 134, 60], 10)), sub(box([0, 280, 188], [220, 44, 90], 6), 20)]),
  F(DK, 48, [add(box([0, 262, 54], [174, 22, 26], 7)), add(box([0, -20, 54], [96, 500, 22], 4)), add(box([0, 268, 96], [104, 6, 16], 3))]),
  F(HEAD, 40, both(s => add(el([s * 66, 268, 84], [13, 6, 12])))), F(TAIL, 40, both(s => add(box([s * 78, -276, 62], [18, 5, 12], 2)))),
], extrudes: [B([0, -80, 168], [186, 392, 196], '#eceae2', 3), B([0, -80, 118], [189, 395, 14], CAT), B([0, -277, 168], [2.6, 2, 184], '#8f8d86'), B([0, 274, 58], [44, 2, 12], PL), B([0, -278, 62], [44, 2, 12], PL)], lathes: roda([188, -176], 88, 37, 28) };
// Bus kota 214 x 760 x 292
const bus = { fields: [
  F(CAT, 74, [add(box([0, 0, 164], [212, 756, 252], 20)), ...spat([236, -226], 106, 46), sub(box([0, -18, 202], [240, 640, 82], 10), 2), sub(box([0, 380, 196], [178, 60, 116], 12), 2), sub(box([0, -380, 212], [170, 60, 66], 10), 2)]),
  F(GL, 56, [add(box([0, 0, 192], [203, 742, 130], 12))]), F('#f4f1e6', 56, [add(box([0, 0, 116], [214.6, 759, 13], 2)), add(box([0, 0, 140], [214.6, 759, 5], 1))]),
  F(DK, 48, [add(box([0, 372, 50], [204, 20, 26], 7)), add(box([0, -372, 50], [204, 20, 26], 7)), add(box([0, 0, 46], [190, 700, 22], 4))]),
  F(HEAD, 40, both(s => add(el([s * 78, 377, 84], [18, 7, 10])))), F(TAIL, 40, both(s => add(box([s * 92, -378, 108], [14, 6, 40], 3)))),
], extrudes: [...[-250, -140, -30, 80, 190].flatMap(y => both(s => B([s * 103.4, y, 202], [4, 9, 84], CAT))), B([0, 379, 268], [130, 3, 22], '#ffe3a0'), B([-106.4, 292, 134], [2, 82, 176], GL), B([0, 383, 54], [46, 2, 12], PL), B([0, 20, 296], [120, 200, 16], '#dcd9d0', 4)], lathes: roda([236, -226], 106, 46, 30) };
// Pengendara motor biasa
const S = s => [s * 17.5, -13, 124], EL = s => [s * 29, 2, 107], WR = s => [s * 27, 17, 106], HIP = s => [s * 9, -22, 85], KN = s => [s * 13, 19, 82], AN = s => [s * 11.5, 14, 46];
const motor = { fields: [
  F(CAT, 64, [add(el([0, -34, 58], [17, 42, 18])), add(el([0, -70, 71], [12, 28, 9]), 9), add(box([0, 44, 66], [30, 13, 58], 6), 6), add(el([0, 32, 99], [16, 13, 9]), 5), add(el([0, 64, 60], [7, 24, 9]), 2), sub(wx(-30, 30, -62, 29, 34), 2), sub(wx(-30, 30, 63, 29, 31), 1)]),
  F(DK, 56, [add(box([0, -36, 79], [25, 70, 10], 4)), add(box([0, 8, 36], [28, 58, 9], 4), 3), add(box([-6, -36, 34], [22, 56, 17], 6), 4), add(rc([15, -30, 28], [16, -80, 36], 3.4, 6.6)), add(cap([-31, 17, 104], [31, 17, 104], 2.4)), add(cap([0, 42, 78], [0, 62, 31], 4), 2), add(box([0, -92, 56], [16, 4, 26], 2)), ...both(s => add(el([s * 30, 23, 121], [7, 3, 5]))), ...both(s => add(rc([s * 26, 22, 104], [s * 29, 23, 119], 1.2, 1)))]),
  F(BAJU, 60, [add(el([0, -22, 95], [17, 13.5, 13])), add(el([0, -16, 114], [18.6, 13, 18]), 7), ...both(s => add(rc(S(s), EL(s), 7.6, 6.2), 5)), ...both(s => add(rc(EL(s), WR(s), 6.2, 4.8), 3))]),
  F('#2c3752', 56, [...both(s => add(rc(HIP(s), KN(s), 9.4, 7.4), 4)), ...both(s => add(rc(KN(s), AN(s), 7.4, 5.6), 2.5))]),
  F(KULIT, 40, [add(cap([0, -9, 130], [0, -6, 146], 6)), add(el([0, 0, 152], [9, 10.6, 11]), 3), ...both(s => add(el([s * 27, 19, 105], [4.8, 5.4, 4.4])))]),
  F('#2d3038', 56, [add(el([0, -5, 156], [13.4, 15.4, 14.2])), add(el([0, -8, 149], [12.6, 12.6, 10]), 4), sub(box([0, 14, 150], [21, 26, 21], 5), 1)]),
  F('#4b463f', 40, both(s => add(rc([s * 11.8, 9, 41], [s * 12.4, 27, 40], 5, 4)))),
  F(HEAD, 36, [add(el([0, 43, 97], [10.5, 4, 4.8]))]), F(TAIL, 36, [add(el([0, -96, 71], [8.6, 4, 4]))]),
], lathes: [-62, 63].flatMap(y => [L([-5, y, 29], [5, y, 29], [{ t: 0, radius: 26 }, { t: .3, radius: 29 }, { t: .7, radius: 29 }, { t: 1, radius: 26 }], RUB, 22), L([-5.6, y, 29], [5.6, y, 29], [{ t: 0, radius: 15 }, { t: 1, radius: 15 }], ST, 14)]), extrudes: [B([0, -95, 47], [17, 1.6, 8], PL)] };
// Pejalan kaki, dipecah supaya bisa melangkah. Titik nol = sendi.
const badan = (o) => ({ fields: [
  F(BAJU, 60, [add(el([0, 0, 34], [18, 11, 24])), add(el([0, 0, 13], [16, 11, 14]), 6), add(cap([-13, 0, 50], [13, 0, 50], 6), 5), ...(o.rok ? [add(rc([0, 0, 10], [0, 0, -34], 15.5, 21), 7)] : [])]),
  F(KULIT, 44, [add(cap([0, 0, 52], [0, 1, 64], 5.4)), add(el([0, 2, 74], [8.6, 9.6, 11.4]), 3), add(el([0, 11.4, 73], [1.6, 2, 2.4]), 1)]),
  ...(o.kerudung ? [F(o.kerudung, 56, [add(el([0, -1, 75], [11.6, 12.6, 13.6])), add(rc([0, -2, 64], [0, 1, 46], 11, 18.6), 7), sub(el([0, 13, 73], [7, 9, 9.4]), 1)])] : [F('#1c1715', 48, [add(el([0, -1.6, 78], [9.8, 10.6, 10])), sub(box([0, 12, 70], [30, 14, 20], 4), 2)])]),
  ...(o.topi ? [F(o.topi, 44, [add(el([0, -1, 81], [10.4, 11.4, 8.6])), cut(box([0, 0, 88], [40, 40, 16], 1)), add(box([0, 13, 81], [14, 14, 2], .9), 1)])] : []),
  ...(o.tas ? [F(o.tas, 40, [add(box([0, -16, 36], [26, 14, 36], 6))])] : []),
] });
const paha = { fields: [F(CELANA, 40, [add(rc([0, 0, 0], [0, 0, -42], 9, 6.8))])] };
const betis = { fields: [F(CELANA, 40, [add(rc([0, 0, 0], [0, -1, -38], 6.7, 5))]), F('#2a2622', 36, [add(rc([0, -4, -43.5], [0, 11, -44.2], 4.6, 3.6))])] };
const betislari = { fields: [F(KULIT, 40, [add(rc([0, 0, 0], [0, -1, -38], 6, 4))]), F('#ff6a3a', 36, [add(rc([0, -4, -43.4], [0, 12, -44], 4.8, 3.8))]), F(PL, 24, [add(box([0, 4, -47.4], [8.6, 24, 2.2], 1))])] };
const lengan = { fields: [F(BAJU, 40, [add(rc([0, 0, 0], [0, -2, -27], 6.4, 5)), add(rc([0, -2, -27], [0, 5, -46], 5, 4), 2)]), F(KULIT, 30, [add(el([0, 7, -51], [3.8, 4.4, 5.6]))])] };
const lenganlari = { fields: [F(BAJU, 36, [add(rc([0, 0, 0], [0, -1, -13], 6.6, 5.8))]), F(KULIT, 40, [add(rc([0, -1, -10], [0, -3, -27], 4.6, 4.2)), add(rc([0, -3, -27], [0, 19, -18], 4.2, 3.4), 2), add(el([0, 23, -16.5], [3.8, 4.6, 4.4]), 1)])] };
// Lampu lalu lintas: tiang di kiri jalan, lengan ke kanan, menghadap pengendara (belakang)
const apill = { sweeps: [T([[0, 0, 0], [0, 0, 540]], 7.5, '#3b3f46', 8), T([[0, 0, 520], [40, 0, 552], [330, 0, 560]], 5, '#3b3f46', 8)], lathes: [L([0, 0, 0], [0, 0, 46], [{ t: 0, radius: 18 }, { t: .6, radius: 13 }, { t: 1, radius: 9 }], '#3b3f46', 10)], extrudes: [B([300, 0, 520], [40, 22, 116], '#15161a', 5), B([0, -10, 300], [36, 22, 104], '#15161a', 5), B([300, 2, 520], [54, 3, 132], '#15161a', 6), B([240, 0, 527], [56, 14, 40], '#15161a', 4)] };
const items = { keluarga: [keluarga, 'Mobil keluarga'], kecil: [kecil, 'Mobil kota'], truk: [truk, 'Truk boks'], bus: [bus, 'Bus kota'], motor: [motor, 'Pengendara motor'], badan1: [badan({ tas: '#3a4668' }), 'Pejalan pria'], badan2: [badan({ kerudung: '#e8c9a0', rok: 1 }), 'Pejalan berkerudung'], badan3: [badan({ topi: '#f4f1e6' }), 'Pelari'], paha: [paha, 'Paha'], betis: [betis, 'Betis'], betislari: [betislari, 'Betis pelari'], lengan: [lengan, 'Lengan'], lenganlari: [lenganlari, 'Lengan pelari'], apill: [apill, 'Lampu lalu lintas'] };
for (const [ref, [s, title]] of Object.entries(items)) writeFileSync(`${OUT}/nyo-${ref}.json`, JSON.stringify({ kind: 'workbench', ref: 'nyo-' + ref, title, spec: { units: 'cm', ...s } }));
const col = new Set(); JSON.stringify(items, (k, v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) && col.add(v.toLowerCase()), v)); writeFileSync(`${OUT}/pal3.json`, JSON.stringify([...col])); console.log(Object.keys(items).map(k => 'nyo-' + k).join(' '));
