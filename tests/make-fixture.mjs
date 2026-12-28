// Peta BUATAN untuk uji mesin game saja. Bukan Bogor.
import { writeFileSync } from 'node:fs';
import { ORIGIN } from '../tools/area.mjs';
const [LAT, LON] = ORIGIN, KY = 110574, KX = 111320 * Math.cos(LAT * Math.PI / 180);
const g = (x, z) => ({ lat: LAT - z / KY, lon: LON + x / KX });
let id = 1; const el = []; const way = (tags, pts) => el.push({ type: 'way', id: id++, tags, geometry: pts.map(p => g(...p)) });
// Persimpangan berbagi titik yang sama, seperti di OpenStreetMap.
const XI = (i, z) => i * 120 + 12 * Math.sin((z + 900) / 240), ZJ = (j, x) => j * 120 + 25 * Math.sin((x + 900) / 180);
const X0 = (i, j) => { let x = i * 120, z = j * 120; for (let k = 0; k < 30; k++) { x = XI(i, z); z = ZJ(j, x); } return [x, z]; };
for (let j = -5; j <= 5; j++) { const p = []; for (let i = -7; i <= 7; i++) { const a = X0(i, j); if (p.length) { const x = (p.at(-1)[0] + a[0]) / 2; p.push([x, ZJ(j, x)]); } p.push(a); } way({ highway: j % 3 === 0 ? 'primary' : 'residential', name: `Jalan Uji Timur ${j}` }, p); }
for (let i = -5; i <= 5; i++) { const p = []; for (let j = -7; j <= 7; j++) { const a = X0(i, j); if (p.length) { const z = (p.at(-1)[1] + a[1]) / 2; p.push([XI(i, z), z]); } p.push(a); } way({ highway: i % 3 === 0 ? 'secondary' : 'residential', name: `Jalan Uji Utara ${i}`, ...(i === 1 ? { oneway: 'yes' } : {}) }, p); }
const R = n => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };
const rect = (x, z, w, d) => way({ building: 'yes' }, [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]]);
for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) { // satu blok 120 x 120
  const X = v => i * 120 + 12 * Math.sin((v + 900) / 240), Z = u => j * 120 + 25 * Math.sin((u + 900) / 180), m = i % 3 === 0 ? 8.5 : 5, n = j % 3 === 0 ? 8.5 : 5;
  for (let t = 14, k = 0; t < 104; k++) { const w = 6 + R(i * 31 + j * 7 + k) * 7; if (R(k + i + j * 3) > .1) { const z = j * 120 + t; rect(Math.max(X(z), X(z + w)) + m, z + 8, 9 + R(k) * 4, w - .4); } t += w; }
  for (let t = 26, k = 0; t < 100; k++) { const w = 6 + R(i * 13 + j * 17 + k) * 8; if (R(k * 3 + i) > .1) { const x = i * 120 + t; rect(x, Math.max(Z(x), Z(x + w)) + n, w - .4, 9 + R(k + 5) * 3); } t += w; }
}
way({ leisure: 'park' }, [[-330, -330], [-150, -330], [-150, -150], [-330, -150], [-330, -330]]);
way({ waterway: 'river' }, [[-900, 300], [0, 290], [900, 320]]);
way({ railway: 'rail' }, [[-900, -420], [900, -430]]);
el.push({ type: 'node', id: id++, ...g(20, 45), tags: { historic: 'monument', name: 'Tugu Kujang' } });
writeFileSync('raw/fixture.json', JSON.stringify({ elements: el }));
