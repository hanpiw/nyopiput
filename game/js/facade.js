// Atlas muka bangunan dan papan nama, digambar langsung ke kanvas.
import * as THREE from 'three';
const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const TILE = 4; // 4 x 4 petak: 0-7 lantai dasar, 8-15 lantai atas
export const SHOP = [0, 1, 2, 3, 4, 5], HOUSE = [6, 7], UP = [8, 9, 10, 11, 12, 13], BLANK = [14, 15];
export function facadeAtlas() {
  const S = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S * TILE; return c; }, A = mk(), E = mk(), a = A.getContext('2d'), e = E.getContext('2d');
  a.fillStyle = '#fff'; a.fillRect(0, 0, S * 4, S * 4); e.fillStyle = '#000'; e.fillRect(0, 0, S * 4, S * 4);
  const at = (n, f) => { const x = n % 4 * S, y = (n >> 2) * S; for (const g of [a, e]) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, S, S); g.clip(); } f(); a.restore(); e.restore(); };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const stain = n => { for (let i = 0; i < 26; i++) { const x = rnd(n + i) * S, h = 20 + rnd(n + i + .5) * 90; const g = a.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,45,40,.20)'); g.addColorStop(1, 'rgba(60,45,40,0)'); a.fillStyle = g; a.fillRect(x, 0, 3 + rnd(i) * 9, h); } R(a, 'rgba(50,38,34,.35)', 0, S - 14, S, 14); };
  // Kios terbuka: ruang terang dengan rak barang
  const open = (n, wall, light) => at(n, () => {
    stain(n); R(a, wall, 14, 52, 228, 204); const g = e.createRadialGradient(128, 80, 10, 128, 130, 170); g.addColorStop(0, light); g.addColorStop(1, '#3a2010'); e.fillStyle = g; e.fillRect(14, 52, 228, 204);
    for (let r = 0; r < 4; r++) { const y = 92 + r * 36; for (let i = 0; i < 17; i++) { const c = `hsl(${rnd(n * 9 + r * 20 + i) * 360},65%,${38 + rnd(i + r) * 25}%)`, h = 14 + rnd(n + i * 3 + r) * 14, x = 22 + i * 12.8; R(a, c, x, y - h, 10, h); e.globalAlpha = .8; R(e, c, x, y - h, 10, h); e.globalAlpha = 1; } R(a, '#5b3d28', 18, y, 220, 4); R(e, '#1c0f06', 18, y, 220, 4); }
    R(a, '#7a4f30', 14, 214, 150, 42); R(e, '#2a1608', 14, 214, 150, 42); R(a, '#fff', 60, 58, 60, 5); R(e, '#fff8e0', 60, 58, 60, 5); R(a, '#fff', 150, 58, 60, 5); R(e, '#fff8e0', 150, 58, 60, 5);
    R(a, '#8f8a86', 8, 44, 240, 9); R(a, '#6d6864', 8, 52, 6, 204); R(a, '#6d6864', 242, 52, 6, 204);
  });
  open(0, '#d9b98a', '#ffd48a'); open(1, '#bcd3cf', '#e8fff0'); open(2, '#e0c0a0', '#ffc070');
  const shutter = (n, c) => at(n, () => { stain(n); R(a, c, 14, 48, 228, 208); for (let y = 52; y < 254; y += 9) { R(a, 'rgba(255,255,255,.16)', 14, y, 228, 2); R(a, 'rgba(0,0,0,.26)', 14, y + 5, 228, 3); } R(a, '#555', 118, 236, 20, 6); R(a, '#77726e', 8, 40, 240, 9); });
  shutter(3, '#7d9aa8'); shutter(4, '#a7a29a');
  at(5, () => { stain(5); R(a, '#2a3a42', 14, 50, 228, 206); const g = e.createLinearGradient(0, 50, 0, 256); g.addColorStop(0, '#bfe6e8'); g.addColorStop(1, '#2d4a50'); e.fillStyle = g; e.fillRect(18, 54, 220, 198); for (const x of [14, 88, 164, 238]) { R(a, '#d8d8d4', x, 50, 5, 206); R(e, '#000', x, 50, 5, 206); } R(a, '#5e7a70', 30, 180, 50, 72); R(e, '#0d1c18', 30, 180, 50, 72); });
  at(6, () => { stain(6); R(a, '#6b4630', 34, 78, 66, 178); R(a, '#8a5e40', 41, 88, 52, 70); R(a, '#8a5e40', 41, 168, 52, 80); R(a, '#ded8cc', 128, 88, 98, 88); R(a, '#33424e', 135, 95, 40, 74); R(a, '#33424e', 180, 95, 40, 74); R(e, '#c98a42', 135, 95, 40, 74); R(e, '#a36c30', 180, 95, 40, 74); for (let x = 139; x < 222; x += 11) { R(a, '#e8e4da', x, 95, 2, 74); } });
  at(7, () => { stain(7); R(a, '#ded8cc', 40, 84, 176, 96); for (let i = 0; i < 3; i++) R(a, '#2f3d48', 47 + i * 56, 91, 50, 82); R(a, '#8a3f30', 0, 226, S, 30); });
  const win = (n, lit, ac) => at(n, () => {
    stain(n + 30); R(a, '#cfc7ba', 34, 52, 188, 134); for (let i = 0; i < 3; i++) { const x = 41 + i * 59, on = lit[i]; R(a, on ? '#e8c99a' : '#2b3742', x, 59, 54, 120); if (on) { const g = e.createLinearGradient(0, 59, 0, 179); g.addColorStop(0, on); g.addColorStop(1, '#5a3412'); e.fillStyle = g; e.fillRect(x, 59, 54, 120); R(a, '#d6a870', x, 59, 14, 120); R(e, '#7a4a1c', x, 59, 14, 120); } R(a, '#efe9dd', x + 25, 59, 4, 120); R(e, '#000', x + 25, 59, 4, 120); R(a, 'rgba(255,255,255,.10)', x, 59, 54, 26); }
    R(a, '#b9b1a4', 28, 186, 200, 9); R(a, 'rgba(0,0,0,.25)', 28, 195, 200, 5); if (ac) { R(a, '#e4e2dc', 150, 206, 62, 38); R(a, '#8d8b86', 156, 212, 34, 26); }
  });
  win(8, [0, 0, 0]); win(9, ['#ffc46a', 0, 0], 1); win(10, [0, 0, 0], 1); win(11, [0, '#ffd890', '#ffd890']); win(12, ['#bfe0ff', '#bfe0ff', 0]);
  at(13, () => { stain(44); R(a, '#4d3324', 60, 48, 136, 160); R(a, '#26313a', 68, 56, 56, 146); R(a, '#26313a', 132, 56, 56, 146); R(e, '#8a5a24', 68, 56, 56, 146); for (let x = 12; x < 246; x += 13) R(a, '#4a4a50', x, 150, 4, 84); R(a, '#3c3c42', 8, 146, 240, 7); R(a, '#a89f92', 0, 234, S, 22); });
  at(14, () => stain(50)); at(15, () => { stain(60); for (let y = 0; y < S; y += 16) R(a, 'rgba(90,60,50,.14)', 0, y, S, 2); });
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(A), emissive: tex(E) };
}
const SIGNS = [['Ayam Geprek Tobat', '#c8281e', '#fff3c4'], ['Kopi Utang Dulu', '#2a1a12', '#ffd27a'], ['Bakso Mbledos', '#f6c21c', '#8c1712'], ['Laundry Kemarin Sore', '#1466a8', '#fff'], ['Pulsa & Rindu', '#0f8a5a', '#fff'], ['Warung Bu Sabar', '#f5efe0', '#1c5c3a'], ['Martabak Galau', '#e85c14', '#fff6d0'], ['Soto Mie Pak Telat', '#f7e04a', '#1c3f8c'],
  ['Toko Bangunan Runtuh', '#23407e', '#ffe04a'], ['Barber Miring Dikit', '#17161a', '#ff5a4a'], ['Seblak Nangis', '#a8123c', '#ffe9a0'], ['Es Doger Beku', '#ef7fae', '#fff'], ['Servis HP Tetangga', '#f2f2ee', '#c21f1f'], ['Tambal Ban Bocor Alus', '#f7f3e6', '#1a1a1a'], ['Pecel Lele Renang', '#17805c', '#ffee70'], ['Fotokopi Muka', '#2656b8', '#fff'],
  ['Asinan Manis', '#5a9e2c', '#fff'], ['Talas Kukus Ngebul', '#6a35a3', '#d4ee3f'], ['Optik Kurang Jelas', '#dfeaf2', '#1b5fae'], ['Nasi Goreng Jam Dua', '#d6381a', '#ffe84a'], ['Jamu Pahit Manis', '#3c6b1e', '#f7edc0'], ['Bengkel Beres Besok', '#e8a814', '#1a1a1a'], ['Ketoprak Rocker', '#1c1c22', '#ffcf3a'], ['Sate Tusuk Doang', '#8c1c14', '#ffe3b0'],
  ['Doclang Subuh', '#f4e6c2', '#7c2d12'], ['Kos Putra Raja', '#fff', '#27408c'], ['Rental PS Lupa Waktu', '#101c4a', '#5ae0ff'], ['Roti Bantal', '#f3d9a4', '#7c3a16'], ['Cuci Steam Dompet', '#1288b0', '#fff'], ['Apotek Lekas Sembuh', '#f4fff6', '#0c8a48'], ['Toko Kain Kurang Semeter', '#7a1f6a', '#ffe0f4'], ['Cilok Kelereng', '#ffcf2e', '#5a1c0c']];
export const NSIGN = SIGNS.length;
export function signAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  const paint = () => { SIGNS.forEach(([s, bg, fg], i) => { const x = i % 2 * 512, y = (i >> 1) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const fam = i % 3 === 1 ? '700 X Teks,Arial' : '400 X Judul,"Arial Black",sans-serif'; let px = 78; do { g.font = fam.replace('X', px + 'px'); px -= 3; } while (g.measureText(s).width > 456 && px > 20); g.fillText(s, x + 256, y + 67); }); t.needsUpdate = true; };
  paint(); Promise.all([document.fonts?.load('40px Judul'), document.fonts?.load('700 40px Teks')]).then(paint, () => {}); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
