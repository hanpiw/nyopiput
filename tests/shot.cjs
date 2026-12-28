// node tests/shot.cjs <peta.json> <folder hasil>
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [mapFile, out, only] = process.argv.slice(2), root = path.join(__dirname, '..'); fs.mkdirSync(out, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0], f = u === '/data/bogor.json' ? mapFile : path.join(root, 'game', u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) return s.writeHead(404).end(); s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const [name, o] of [['pc', { viewport: { width: 1280, height: 720 } }], ['hp', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }], ['hp-miring', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }]].filter(q => !only || q[0] === only)) {
    const p = await b.newPage(o); p.on('pageerror', e => { bad++; console.log(name, 'ERR', e.message); }); p.on('console', m => m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text()) && (bad++, console.log(name, m.text())));
    await p.route(/^https:/, r => { const m = r.request().url().match(/npm\/(three|earcut)@[^/]+\/(.*)/); return m ? r.fulfill({ path: path.join(root, 'node_modules', m[1], m[2]), contentType: 'text/javascript' }) : r.abort(); });
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.nyopiput, null, { timeout: 90000 });
    await p.evaluate(() => { nyopiput.stop(); nyopiput.frame(.016); }); await p.screenshot({ path: `${out}/${name}-awal.png` });
    await p.click('#go'); await p.evaluate(() => nyopiput.phone.show(false));
    // Uji berkendara: mesin game dilangkahkan langsung.
    const r = await p.evaluate(() => { const n = nyopiput, a = { ...n.rider.pos }; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); let top = 0; for (let i = 0; i < 240; i++) { n.rider.step(1 / 60, { gas: true, brake: false, steer: 0 }); top = Math.max(top, n.rider.v); } dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); for (let i = 0; i < 12; i++) n.frame(.05); return { jarak: Math.hypot(n.rider.pos.x - a.x, n.rider.pos.z - a.z).toFixed(0), puncak: (top * 3.6).toFixed(0), draw: n.info.render.calls, tri: n.info.render.triangles, jalan: document.getElementById('streetName').textContent }; });
    console.log(name, r); await p.screenshot({ path: `${out}/${name}-main.png` });
    if (name === 'pc') { await p.evaluate(() => { nyopiput.rider.place(nyopiput.rider.pos.x, nyopiput.rider.pos.z); nyopiput.view(1); for (let i = 0; i < 30; i++) nyopiput.frame(.05); }); await p.screenshot({ path: `${out}/pc-jauh.png` }); }
    if (name !== 'hp-miring') { await p.evaluate(() => nyopiput.big(true)); await p.screenshot({ path: `${out}/${name}-peta.png` }); }
    await p.close();
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
