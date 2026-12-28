// Uji tilang dan tabrakan di dalam game: node tests/tilang.cjs <peta.json> [folder]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const [mapFile, out] = process.argv.slice(2), root = path.join(__dirname, '..'); const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0], f = u === '/data/bogor.json' ? path.resolve(mapFile) : path.join(root, 'game', u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) return s.writeHead(404).end(); s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); let bad = 0; p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.route(/^https:/, r => { const m = r.request().url().match(/npm\/(three|earcut)@[^/]+\/(.*)/); return m ? r.fulfill({ path: path.join(root, 'node_modules', m[1], m[2]), contentType: 'text/javascript' }) : r.abort(); });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.nyopiput, null, { timeout: 60000 }); await p.evaluate(() => { nyopiput.stop(); nyopiput.jam(120); }); await p.click('#go'); await p.evaluate(() => nyopiput.phone.show(false));
  const r = await p.evaluate(() => {
    const n = nyopiput, r = n.rider, S = n.signals, j = n.job, o = {}, saldo = () => { const b = j.balance; j.balance = 0; j.tx = []; return b; }, jalan = (k, v) => { for (let i = 0; i < k; i++) { r.v = v; n.frame(.05, false); } };
    const A = S.list.find(p => p.e.len - p.s > 14 && p.s > 14 && p.w > 6), siap = c => { while (S.state(A).c !== c || S.state(A).left < 2) S.t += .5; const L = A.both ? A.w * .25 : 0; r.pos.x = A.x - A.ux * 8 + A.uz * L; r.pos.z = A.z - A.uz * 8 - A.ux * L; r.heading = A.h; r.steer = 0; n.lalin.cars.length = 0; };
    siap('h'); jalan(24, 8); o.hijau = saldo(); siap('m'); jalan(24, 8); o.merah = saldo(); o.toast = document.getElementById('toasts').textContent; siap('m'); jalan(24, 8); o.sekaliLagi = saldo();
    // Berhenti di belakang garis: tidak kena.
    siap('m'); for (let i = 0; i < 140; i++) { n.frame(.05, false); r.v = 0; } o.berhenti = saldo();
    // Melawan arah di jalan satu arah.
    const e = n.roads.edges.filter(e => !e.both && e.len > 45 && e.r.w > 5).sort((a, b) => b.len - a.len)[0], N = n.roads.nodes, a = N[e.a], c = N[e.b], ux = (c.x - a.x) / e.len, uz = (c.z - a.z) / e.len; r.pos.x = c.x - ux * 4; r.pos.z = c.z - uz * 4; r.heading = Math.atan2(-ux, uz); for (let i = 0; i < 110; i++) { n.lalin.cars.length = 0; r.v = 3; r.heading = Math.atan2(-ux, uz); if (i % 20 === 19) { r.pos.x += ux * 3; r.pos.z += uz * 3; } n.frame(.05, false); } o.lawan = saldo();
    // Menabrak orang dan kendaraan.
    r.pos.x = a.x + ux * 5; r.pos.z = a.z + uz * 5; r.heading = Math.atan2(ux, -uz); n.lalin.cars.length = n.lalin.men.length = 0; const jamRamai = n.jam(600).v; n.frame(.05, false); const m = n.lalin.men[0]; o.orangAda = !!m; m.x = r.pos.x + ux * 1.2; m.z = r.pos.z + uz * 1.2; m.kaget = 0; n.lalin.cars.length = 0; r.v = 7; n.frame(.05, false); jalan(3, 7); o.orang = saldo(); o.poin = j.penalty; r.v = 0;
    n.lalin.men.length = 0; n.frame(.05, false); const q = n.lalin.cars[0]; n.lalin.cars.length = 1; q.x = r.pos.x + ux * (q.len / 2 + .6); q.z = r.pos.z + uz * (q.len / 2 + .6); q.h = r.heading; r.v = 9; for (let i = 0; i < 4; i++) { n.lalin.cars.length = 1; n.frame(.05, false); } o.mobil = saldo(); o.v = +r.v.toFixed(1);
    // Motor pemain menghalangi mobil dari depan: mobil harus tetap bisa lewat.
    o.angka = [r.pos.x, r.pos.z, r.heading, r.v].every(Number.isFinite) && n.lalin.cars.every(c => Number.isFinite(c.x + c.z + c.h + c.v)); n.frame(.05); return o; });
  console.log(r); if (out) await p.screenshot({ path: `${out}/tilang.jpg`, type: 'jpeg', quality: 85 });
  assert.equal(r.hijau, 0); assert.equal(r.merah, -15000); assert.equal(r.berhenti, 0); assert.equal(r.lawan, -10000); assert.equal(r.orang, -20000); assert.equal(r.mobil, -5000); assert.ok(r.angka && !bad); console.log('uji tilang lolos'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
