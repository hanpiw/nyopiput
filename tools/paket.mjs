// Membuat folder publik/: game yang siap diunggah ke hosting mana pun, tanpa mengambil apa pun dari situs lain.
// Pakai: npm install && node tools/paket.mjs [alamat publik, misalnya https://nyopiput.pages.dev]
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const alamat = (process.argv[2] || '').replace(/\/$/, ''), P = 'publik', T = 'node_modules/three';
rmSync(P, { recursive: true, force: true }); cpSync('game', P, { recursive: true }); mkdirSync(`${P}/lib/addons`, { recursive: true });
for (const f of ['three.module.min.js', 'three.core.min.js']) cpSync(`${T}/build/${f}`, `${P}/lib/${f}`);
for (const f of ['postprocessing/Pass.js', 'utils/BufferGeometryUtils.js']) cpSync(`${T}/examples/jsm/${f}`, `${P}/lib/addons/${f}`);
cpSync('node_modules/earcut/src/earcut.js', `${P}/lib/earcut.js`); cpSync(`${T}/LICENSE`, `${P}/lib/LISENSI-three.txt`); cpSync('node_modules/earcut/LICENSE', `${P}/lib/LISENSI-earcut.txt`); cpSync('LISENSI.md', `${P}/LISENSI.md`);
if (existsSync('bahan/sampul-bagikan.jpg')) { cpSync('bahan/sampul-bagikan.jpg', `${P}/sampul.jpg`); cpSync('bahan/ikon.png', `${P}/ikon.png`); }
const isi = 'Game ojol 3D di browser. Antar pesanan lewat jalan asli Kota Bogor, tanpa download.'; let h = readFileSync(`${P}/index.html`, 'utf8');
const ganti = (a, b) => { if (!a.test(h)) throw new Error('index.html berubah, sesuaikan tools/paket.mjs: ' + a); h = h.replace(a, b); };
ganti(/<meta name="claude:search"[^>]*>/, `<meta name="description" content="${isi}">\n<meta name="theme-color" content="#1b1730">\n<meta property="og:title" content="Nyopiput">\n<meta property="og:description" content="${isi}">\n<meta property="og:type" content="website">${alamat ? `\n<meta property="og:url" content="${alamat}/">\n<meta property="og:image" content="${alamat}/sampul.jpg">` : ''}\n<link rel="icon" href="ikon.png">`);
ganti(/<script type="importmap">.*?<\/script>/, '<script type="importmap">{"imports":{"three":"./lib/three.module.min.js","three/addons/":"./lib/addons/","earcut":"./lib/earcut.js"}}</script>');
writeFileSync(`${P}/index.html`, h); console.log('publik/ siap diunggah');
