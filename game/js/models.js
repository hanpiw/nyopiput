// Model 3D buatan mojulo (data/models.json). Tiap model: bagian mengilap, bagian kusam, dan bagian menyala.
import * as THREE from 'three';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const GLOW = { '#fff4d0': 2.6, '#ffdf9e': 3.2, '#ffd98a': 3, '#ffe3a0': 1.3, '#ff2a1f': 2.2 };
const GLOSS = new Set(['#ece8f2', '#6a35a3', '#d4ee3f', '#b9bcc4', '#101218', '#1f8f4d', '#18222c', '#c3c6cc', '#9fb4c8', '#f2c63a']);
// Bagian putih yang diwarnai per kendaraan atau per orang.
const TINT = { '#fefefe': 'cat', '#fdfdfd': 'baju', '#fcfcfc': 'celana' };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
let raw; const cache = {};
export async function loadModels(url) { const r = await fetch(url); if (!r.ok) throw new Error('Model gagal dimuat'); raw = await r.json(); }
export function model(name) {
  if (cache[name]) return cache[name];
  const bins = { gloss: [], matte: [], glow: [], cat: [], baju: [], celana: [] };
  for (const [hex, d] of Object.entries(raw[name])) {
    const q = new Int16Array(bytes(d.p)), p = Float32Array.from(q, v => v / 4000), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
    const n = toCreasedNormals(g, .75), c = new THREE.Color(hex), k = GLOW[hex] || 1, col = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) { col[i] = c.r * k; col[i + 1] = c.g * k; col[i + 2] = c.b * k; }
    n.setAttribute('color', new THREE.BufferAttribute(col, 3)); (TINT[hex] ? bins[TINT[hex]] : GLOW[hex] ? bins.glow : GLOSS.has(hex) ? bins.gloss : bins.matte).push(n);
  }
  return cache[name] = Object.fromEntries(Object.entries(bins).filter(([, a]) => a.length).map(([k, a]) => [k, mergeGeometries(a)]));
}
export const MAT = {
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .05, envMapIntensity: 1.3 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .7 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
MAT.lampu = new THREE.MeshBasicMaterial({ vertexColors: true }); // lampu jalan, diredupkan saat siang
MAT.cat = MAT.gloss; MAT.baju = MAT.celana = MAT.matte;
export function build(name, shadow = true) { const G = new THREE.Group(); for (const [k, g] of Object.entries(model(name))) { const m = new THREE.Mesh(g, MAT[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; G.add(m); } return G; }
export function logo(g, x0, y0, w, h, bg = '#6a35a3', fg = '#d4ee3f') {
  g.fillStyle = bg; g.fillRect(x0, y0, w, h); g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'left';
  const font = px => g.font = `400 ${px}px Judul,"Arial Black",sans-serif`; font(100); const px = 100 * w * .86 / (g.measureText('Nyopu').width + g.measureText('t').width * 3.9); font(px);
  const tw = g.measureText('t').width, W = g.measureText('Nyopu').width; let x = x0 + w * .06; const y = y0 + h * .56;
  g.fillText('Nyopu', x, y); x += W + tw * .1;
  // Tiga huruf t makin miring, seperti bunyi knalpot.
  for (let i = 0; i < 3; i++) { g.save(); g.translate(x + tw * .5, y - i * px * .07); g.rotate(.12 + i * .16); g.fillText('t', -tw * .5, 0); g.restore(); x += tw * 1.14; }
}
