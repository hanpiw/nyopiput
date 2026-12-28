// node tests/fonts.cjs <peta> <folder>: layar awal dan jalan untuk tiap pilihan font judul (/tmp/fv/N.woff2)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [mapFile, out] = process.argv.slice(2), root = path.join(__dirname, '..'); fs.mkdirSync(out, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0], f = u === '/data/bogor.json' ? mapFile : path.join(root, 'game', u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) return s.writeHead(404).end(); s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([1, 2, 3, 4].map(async n => { const p = await b.newPage({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }); p.on('pageerror', e => console.log(n, e.message));
    await p.route(/^https:/, r => { const m = r.request().url().match(/npm\/(three|earcut)@[^/]+\/(.*)/); return m ? r.fulfill({ path: path.join(root, 'node_modules', m[1], m[2]), contentType: 'text/javascript' }) : r.abort(); });
    await p.route(/judul\.woff2/, r => r.fulfill({ path: `/tmp/fv/${n}.woff2`, contentType: 'font/woff2' }));
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.nyopiput, null, { timeout: 90000 }); await p.evaluate(async () => { nyopiput.stop(); await document.fonts.ready; await new Promise(r => setTimeout(r, 300)); nyopiput.frame(.016); }); await p.screenshot({ path: `${out}/${n}-awal.png` });
    await p.click('#go'); await p.evaluate(() => { nyopiput.rider.v = 11; for (let i = 0; i < 14; i++) nyopiput.frame(.05); }); await p.screenshot({ path: `${out}/${n}-main.png` }); await p.close(); }));
  await b.close(); srv.close(); })();
