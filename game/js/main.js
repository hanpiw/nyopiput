import * as THREE from 'three';
import { CityMap, TOLL } from './map.js';
import { World } from './world.js';
import { loadModels } from './models.js';
import { makeBike, Rider } from './bike.js';
import { makeInput } from './input.js';
import { MiniMap } from './minimap.js';
import { Sound } from './sound.js';
import { Roads, along } from './route.js';
import { Job, rp } from './job.js';
import { Phone } from './phone.js';
import { Guide } from './guide.js';
import { clock, sun, ramai, lari, basah } from './clock.js';
import { Sky } from './sky.js';
import { Signals } from './signals.js';
import { Traffic } from './traffic.js';
import { Setelan, GRAFIK } from './setelan.js';
import { U, muatFoto } from './foto.js';
import { Efek } from './efek.js';
import { Partikel } from './partikel.js';

const $ = id => document.getElementById(id);
const go = $('go');

async function load() {
  const r = await fetch('data/bogor.json'); if (!r.ok) throw new Error('Peta gagal dimuat');
  const read = r.body.getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await read.read(); if (done) break; bits.push(value); n += value.length; go.textContent = `Memuat peta ${(n / 1e6).toFixed(1)} MB`; }
  return JSON.parse(await new Blob(bits).text());
}
function start(map, saved) {
  const setel = new Setelan({ terap: k => terap(k), onOpen: v => { if (!v) phone.open && phone.render(); }, hapus: () => { job.hapus(); keep(); replan(); phone.view = 'home'; phone.toast('Progres game sudah dihapus.'); } }), S = setel.v; let G = setel.grafik;
  const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !layar.sentuh, stencil: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.25;
  let radius = G.jarak, hemat = 1; const tajam = () => Math.min(devicePixelRatio || 1, G.ratio) * hemat;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .3, 1400), sky = new Sky(scene, gl, radius);
  const pool = Array.from({ length: GRAFIK.extreme.lampu }, () => { const l = new THREE.PointLight('#ffa957', 0, 26, 1.6); scene.add(l); return l; });
  // Lampu merah lebih dulu, karena garis henti dan zebra cross ikut digambar bersama kota.
  const roads = new Roads(map), signals = new Signals(roads, map); signals.show(scene);

  const world = new World(scene, map, G.rinci), bike = makeBike(), rider = new Rider(map), mini = new MiniMap(map), snd = new Sound(); scene.add(bike.root);
  const efek = new Efek(gl), butir = new Partikel(scene);
  const tugu = map.places.find(p => /tugu kujang/i.test(p.n)) || { x: 0, z: 0 };
  const lalin = new Traffic(scene, map, roads, signals, world, GRAFIK.extreme.lalin); lalin.onHorn = () => snd.carHorn();
  rider.world = { bump: (p, r) => world.bump(p, r) || lalin.bump(p, r) }; rider.place(tugu.x - 30, tugu.z + 60);
  // Jam asli WIB menentukan langit, lampu kota, dan keramaian.
  let kini = null, jamT = 0; const waktu = () => { const c = clock.read(); jamT = c.ms; kini = { ...ramai(c), lari: lari(c) }; sky.set(sun(c)); world.setNight(sky.malam); bike.beam.intensity = 90 * sky.malam; U.basah.value = [basah(c), 0, .88][S.jalan]; }; waktu();
  // Pekerjaan hari ini
  const guide = new Guide(scene), KEY = 'nyopiput-simpanan', keep = () => { try { localStorage.setItem(KEY, JSON.stringify(job.save())); } catch {} };
  const say = { info: t => phone.toast(t), penalti: d => phone.toast(`Penalti ${d.n} poin: ${d.why}`, 'bad'), suspend: () => phone.toast('Poin penalti penuh. Akun dibekukan 5 menit.', 'bad'), denda: d => { phone.toast(`${d.why}, ${rp(-d.n)}`, 'bad'); snd.peluit(); getar(60, 60, 60); keep(); }, target: d => phone.toast(`Target ${d[0].toLocaleString('id-ID')} poin tercapai. Bonus ${rp(d[1])} cair pukul 00.00.`, 'ok'), tawar: () => { snd.beep([660, 880], .18, .12, 'triangle'); getar(120); },
    terima: d => { if (d.auto) phone.toast(`Otomatis menerima pesanan ${rp(d.o.fare)}`, 'ok'); snd.beep([880], .1, .1, 'triangle'); replan(); }, batal: () => { phone.toast('Pesanan dibatalkan', 'bad'); replan(); }, lanjut: () => replan(), tiba: () => replan(),
    tip: d => phone.toast(`${d.s.name} memberi tip ${rp(d.tip)}`, 'ok'), antar: d => { phone.toast(`${'★'.repeat(d.star)} ${d.star === 5 ? 'Mantap, tepat waktu' : d.late > 0 ? 'Pesanan telat' : 'Pesanan agak berantakan'}`, d.star > 3 ? 'ok' : 'bad'); }, selesai: o => { phone.toast(`Masuk saldo ${rp(o.fare)}`, 'ok'); snd.beep([784, 988, 1175], .16, .09, 'triangle'); replan(); keep(); },
    slot: s => phone.toast(`Slot Hub mulai: ${s.name}`), slotSelesai: d => phone.toast(`Slot Hub selesai, ${d.n} order`), tutup: () => { keep(); phone.show(true); } };
  const job = new Job({ map, roads, clock, hub: { x: tugu.x, z: tugu.z, r: 950 }, emit: (k, d) => say[k]?.(d) }); let plan = null, paused = false, replanT = 0;
  try { job.load(JSON.parse(localStorage.getItem(KEY))); } catch {}
  const phone = new Phone({ job, onAction: () => job.action(rider.pos, rider.v), onOpen: v => { paused = v; $('hpBtn').querySelector('use').setAttribute('href', v ? '#i-tutup' : '#i-hp'); $('hpBtn').setAttribute('aria-label', v ? 'Tutup HP' : 'Buka HP'); }, onNext: () => { job.nextDay(); keep(); },
    menu: { setel: () => setel.show(true) } });
  function replan() { const s = job.stop; plan = s && job.active.phase === 'jalan' ? roads.find(rider.pos, s) : null; mini.path = plan?.pts; guide.route(plan?.pts); }
  if (saved?.pos) { rider.pos = saved.pos; rider.heading = saved.heading; job.load(saved.job); }
  let on = false, bigOpen = false, ch = rider.heading, shake = 0, slow = 0, seen = 0, saran = false, fotoBesar = null;
  const fit = () => { const ratio = tajam(); gl.setPixelRatio(ratio); gl.setSize(layar.w, layar.h, false); efek.ukur(Math.floor(layar.w * ratio), Math.floor(layar.h * ratio)); cam.aspect = layar.w / layar.h; cam.fov = cam.aspect < 1 ? 74 : 60; cam.updateProjectionMatrix(); if (bigOpen) mini.full($('bigMap'), rider, job); };
  addEventListener('resize', fit);
  // Grafik mengubah ketajaman, bayangan, jarak pandang, rincian kota, dan jumlah kendaraan sekaligus.
  function grafik() {
    G = setel.grafik; hemat = 1; radius = G.jarak; sky.jarak(radius); sky.bayang(G.bayang, G.lembut); sky.u.berawan.value = +!!G.pasca; sky.muat(G.foto); U.butir.value = G.butir; U.tandai.value = +!!G.pasca; butir.maks = G.partikel; $('view').classList.toggle('film', !G.pasca); if (G.pasca) efek.atur(G.pasca); if (fotoBesar !== G.foto) { fotoBesar = G.foto; muatFoto(G.foto, [1, 4, 8, 16][G.rinci]).then(() => { world.mat.daun.map = U.daun.value; if (window.nyopiput) nyopiput.fotoSiap = G.foto ? 'b' : 's'; }); } pool.forEach((l, i) => l.visible = i < G.lampu); lalin.atur(G.lalin); world.atur(G.rinci, [1, 4, 8, 16][G.rinci]);
    fit(); while (world.update(rider.pos.x, rider.pos.z, Math.min(radius, 420), 4)); slow = seen = 0;
  }
  const getar = (...p) => { if (S.getar && on) navigator.vibrate?.(p); };
  function terap(k) {
    if (k === 'grafik') grafik(); else if (k === 'suara' || k === 'volume' || k === 'mesin' || k === 'efek') { snd.atur({ utama: S.suara ? S.volume / 100 : 0, mesin: S.mesin / 100, efek: S.efek / 100 }); $('muteBtn').querySelector('use').setAttribute('href', S.suara ? '#i-suara' : '#i-senyap'); $('muteBtn').setAttribute('aria-pressed', S.suara); }
    else if (k === 'belok') rider.peka = S.belok / 100; else if (k === 'tukar') document.documentElement.classList.toggle('tukar', S.tukar); else if (k === 'lihatFps') $('fps').hidden = !S.lihatFps; else if (k === 'petaPutar') mini.putar = S.petaPutar; else if (k === 'rute') guide.pakai = S.rute; else if (k === 'jalan') waktu(); else if (k === 'getar' && S.getar) getar(60); else if (k === 'lancar') { hemat = 1; slow = seen = 0; fit(); }
  }
  const big = v => { bigOpen = v; $('big').hidden = !v; if (v) mini.full($('bigMap'), rider, job); };
  const back = () => { rider.place(rider.pos.x, rider.pos.z); ch = rider.heading; };
  const act = { KeyC: () => setel.set('kamera', (S.kamera + 1) % 3), KeyP: () => setel.show(!setel.open), KeyM: () => big(!bigOpen), KeyR: back, Space: () => snd.horn(), Escape: () => { if (setel.open) return setel.show(false); big(false); phone.show(false); }, KeyE: () => job.action(rider.pos, rider.v), KeyF: () => phone.show(!phone.open), KeyY: () => job.accept(), KeyN: () => job.reject() };
  const input = makeInput({ peka: () => S.belok / 100, onKey: c => { if (setel.open ? /^(Escape|KeyP)$/.test(c) : on || c === 'KeyP') act[c]?.(); } });
  const tap = (id, f) => $(id).addEventListener('click', e => { f(); e.currentTarget.blur(); });
  tap('camBtn', act.KeyC); tap('hpBtn', () => phone.show(!phone.open, 'home')); tap('backBtn', back); tap('muteBtn', () => setel.set('suara', !S.suara)); tap('setBtn', () => setel.show(true)); tap('goSetel', () => setel.show(true)); tap('mapBtn', () => big(true)); tap('bigClose', () => big(false)); $('horn').addEventListener('pointerdown', () => snd.horn());
  const begin = () => { on = true; $('start').hidden = true; $('hud').hidden = false; snd.start(); go.blur(); phone.show(true, 'home'); };
  // Di HP yang sedang tegak, main miring yang disarankan. Main tegak tetap bisa.
  const ajak = () => { const v = layar.sentuh && layar.tegak && !layar.putar; go.textContent = v ? 'Main miring' : 'Mulai nyopir'; $('saran').hidden = $('goTegak').hidden = !v; }; ajak(); addEventListener('resize', () => { if (!on) ajak(); });
  for (const k of ['suara', 'belok', 'tukar', 'lihatFps', 'petaPutar', 'rute']) terap(k); grafik();
  go.disabled = false; $('goSetel').hidden = false; go.addEventListener('click', () => { begin(); if (layar.sentuh) layar.mintaMiring(); }); $('goTegak').addEventListener('click', begin);
  document.addEventListener('visibilitychange', () => { snd.pause(document.hidden); if (document.hidden) keep(); else { job.kembali(); waktu(); } });
  window.claude?.hot?.snapshot(() => ({ pos: rider.pos, heading: rider.heading, job: job.save() }));

  const V = [[3.9, 2.35, 1.25, 7], [7.5, 4.4, 1, 9], [-.5, 1.6, 1.5, 12]]; // jarak, tinggi, tinggi target, jauh target
  function note() {
    const h = rider.here; if (rider.edge) return 'Ini batas peta';
    if (!h || h.d > .3) return 'Di luar aspal';
    if (TOLL.has(h.r.c)) return 'Motor dilarang masuk tol';
    if (h.r.o && rider.v > 2) { const s = h.s, f = (s.bx - s.ax) * Math.sin(rider.heading) - (s.bz - s.az) * Math.cos(rider.heading); if (f / s.len < -.6) return 'Melawan arah'; }
    return '';
  }
  // Rute mulai ke arah belakang motor.
  const behind = w => { if (!w || w.left < 25) return false; const [a, b] = plan.pts.slice(w.i, w.i + 2), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return (dx * Math.sin(rider.heading) - dz * Math.cos(rider.heading)) / L < -.6; };
  let streetShown = '', hudT = 0;
  function hud(dt) {
    $('kmh').textContent = Math.round(Math.abs(rider.v) * 3.6); if ((hudT += dt) < .12) return; hudT = 0;
    mini.mini($('mini'), rider, job);
    const s = job.stop, w = plan && along(plan, rider.pos.x, rider.pos.z); if (w) { mini.path = [[rider.pos.x, rider.pos.z], ...plan.pts.slice(w.i + 1)]; guide.route(mini.path); if (w.off > 28 && performance.now() - replanT > 1500) { replanT = performance.now(); replan(); } }
    phone.hud({ left: w ? w.left : 0, near: job.active?.phase === 'jalan' && job.near(rider.pos), slow: Math.abs(rider.v) <= 1.6, ramai: kini.nama });
    const f = signals.facing(rider.pos, rider.heading), S = $('sig'); S.hidden = !f; if (f) { S.className = f.p.c; $('sigN').textContent = f.p.c === 'k' ? '' : Math.ceil(f.p.left); S.setAttribute('aria-label', { m: 'Lampu merah', k: 'Lampu kuning', h: 'Lampu hijau' }[f.p.c]); }
    const n = rider.here?.d < 3 && rider.here.r.n || (rider.here?.d < 3 ? 'Jalan tanpa nama' : 'Bogor'), t = note() || (behind(w) ? 'Putar balik' : s && w?.turn && w.turn.m < 260 ? `${w.turn.dir} ${Math.max(10, Math.round(w.turn.m / 10) * 10)} m` : '');
    $('backBtn').classList.toggle('perlu', !rider.here || rider.here.d > .3);
    if (n + t !== streetShown) { streetShown = n + t; $('streetName').textContent = n; $('streetNote').textContent = t; }
  }
  // Pelanggaran lalu lintas. Tiap jenis punya jeda supaya satu kejadian hanya kena sekali.
  const jeda = {}, lama = { arah: 0, tol: 0 }; let main = 0;
  function tilang(dt, dari) {
    main += dt; const kena = (k, tahan, ...d) => { if (main < (jeda[k] || 0)) return; jeda[k] = main + tahan; job.fine(...d); };
    if (rider.v > 1.5 && signals.crossed(dari, rider.pos)) kena('merah', 6, 15000, 'Menerobos lampu merah');
    const t = note(); lama.arah = t === 'Melawan arah' ? lama.arah + dt : 0; if (lama.arah > 4) kena('arah', 20, 10000, 'Melawan arah'); lama.tol = /masuk tol/.test(t) ? lama.tol + dt : 0; if (lama.tol > 3) kena('tol', 30, 25000, 'Motor masuk tol');
    const h = rider.kena; if (h?.apa === 'orang' && h.baru && h.v > 2) kena('orang', 4, 20000, 'Menabrak pejalan kaki', 10); else if (h?.apa === 'kendaraan' && rider.bump > 4) kena('tabrak', 6, 5000, 'Menabrak kendaraan');
  }
  // Turunkan kualitas sendiri bila HP kewalahan.
  function tune(dt) {
    if (!S.lancar || setel.open || document.hidden || dt > .3 || ++seen < 90) return; slow = Math.max(0, slow + (dt > (S.fps === 30 ? 1 / 24 : 1 / 32) ? 1 : -1)); if (slow <= 70) return;
    slow = seen = 0; if (hemat > .7) { hemat *= .8; fit(); return; } const n = setel.turun(); if (n) phone.toast(`Grafik diturunkan ke ${n} supaya lancar.`); else if (S.pilih && S.grafik !== 'rendah' && !saran) { saran = true; phone.toast(`Grafik ${G.nama} berat di perangkat ini. Coba turunkan di Pengaturan.`); }
  }
  function frame(raw, gambar = true) {
    const dt = Math.min(.05, Math.max(.0005, raw));
    if (Math.abs(clock.read().ms - jamT) > 4000) waktu();
    const live = on && !bigOpen && !paused && !setel.open, dari = { x: rider.pos.x, z: rider.pos.z }; if (live) { rider.step(dt, input()); job.padat = kini.v; tilang(dt, dari); job.tick(dt, rider.pos, rider.bump); } else { rider.here ||= map.road(rider.pos.x, rider.pos.z); if (on && !job.active) job.sync(); phone.detik(); }
    if (live || !on && !setel.open) { signals.step(dt, rider.pos); lalin.step(dt, rider, kini.v, kini.lari, sky.malam); butir.step(dt, rider, live && input().gas, lalin.cars, lalin.block || [], { cahaya: sky.cahaya, kabut: scene.fog.color, jauh: { x: scene.fog.near, y: scene.fog.far }, tinggi: layar.h * tajam() }); }
    guide.target(job.active?.phase === 'jalan' ? job.stop : null, rider.pos, performance.now() / 1000);
    if (live && rider.bump > 1.5) { snd.thud(rider.bump); getar(Math.min(150, 30 + rider.bump * 12)); if (S.guncang) shake = Math.min(.25, rider.bump * .03); }
    const { x, z } = rider.pos; bike.root.position.set(x, 0, z); bike.root.rotation.y = -rider.heading; bike.pose(rider.v, rider.steer, rider.bank, dt, on && input().brake);
    if (on) snd.engine(live ? rider.v : 0, live && input().gas);
    const view = S.kamera, [d, h, th, tl] = on ? V[view] : [3.1, 1.25, 1.1, 0];
    ch += (rider.heading - ch) * (view === 2 ? 1 : Math.min(1, dt * 5)); const a = on ? ch : rider.heading + 2.5 + Math.sin(performance.now() / 9000) * .25;
    shake *= Math.exp(-dt * 8); const fx = Math.sin(a), fz = -Math.cos(a), j = () => (Math.random() - .5) * shake;
    cam.position.set(x - fx * d + j(), h + j(), z - fz * d + j());
    cam.lookAt(x + fx * tl, on ? th : .8, z + fz * tl); if (on && view === 2) cam.rotateZ(-rider.bank * .6);
    sky.follow(cam.position, x + fx * 25, z + fz * 25, performance.now() / 1000); U.t.value = performance.now() / 1000 % 1000;
    world.lamps(x + fx * 6, z + fz * 6, G.lampu).forEach((l, i) => { pool[i].position.set(l[0], l[2] ? 2.2 : 6.2, l[1]); pool[i].intensity = (l[2] ? 14 : 62) * sky.malam; });
    world.update(x, z, radius); if (on) hud(dt); if (gambar) { cam.updateMatrixWorld(); if (G.pasca) efek.gambar(scene, cam, dt, { malam: sky.malam, pendar: .16 + sky.bloom, langit: sky.kaki, kabur: S.kabur && live }); else gl.render(scene, cam); }
  }
  let last = performance.now(), run = true, fpsN = 0, fpsT = last;
  const loop = t => { if (!run) return; requestAnimationFrame(loop); const dt = (t - last) / 1000; if (S.fps && dt < 1 / S.fps - .003) return; last = t; frame(Math.max(0, dt)); tune(dt); if (S.lihatFps && ++fpsN && t - fpsT > 500) { $('fps').textContent = Math.round(fpsN * 1000 / (t - fpsT)) + ' FPS'; fpsN = 0; fpsT = t; } }; requestAnimationFrame(loop);
  window.nyopiput = { rider, job, phone, roads, map, signals, lalin, gl, clock, scene, sky, efek, butir, world, jam: m => { clock.atur(m); waktu(); return kini; }, info: gl.info, frame, begin, stop() { run = false; }, view: v => setel.set('kamera', v), big, setel, tune };
}
const boot = async d => { try { const [m] = await Promise.all([load(), loadModels('data/models.json')]); start(new CityMap(m), d); } catch (e) { console.error(e); go.textContent = 'Peta gagal dimuat'; $('lede').textContent = 'Muat ulang halaman ini untuk mencoba lagi. Game ini butuh browser dengan WebGL.'; } };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
