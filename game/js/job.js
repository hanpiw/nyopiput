// Aturan main driver Nyoputtt. Tidak menyentuh tampilan, jadi bisa diuji sendiri.
// Jam kerja, slot, dan insentif mengikuti waktu nyata (WIB). Batas waktu order dihitung dari waktu bermain, jadi berhenti saat game dijeda.
// Angka dasar: argo Reguler 8.000-12.000, Hub makanan 5.000 / 7.400 / 9.600, Hub paket 7.000-8.000 per paket,
// insentif 800-2.000 poin, jam 12-13 tambah 50 poin, syarat selesai 75%. Angka lain adalah penyesuaian untuk game.
export const TIERS = [[800, 18000], [1200, 28000], [1600, 40000], [2000, 48000]];
export const SLOTS = [
  { id: 'pagi', from: 6 * 60, to: 10 * 60, kind: 'food', name: 'Makanan Jarak Dekat' },
  { id: 'paket', from: 8 * 60, to: 18 * 60, kind: 'spx', name: 'Instan & Sehari Sampai' },
  { id: 'siang', from: 11 * 60, to: 14 * 60, kind: 'food', name: 'Makanan Jarak Dekat' },
  { id: 'sore', from: 16 * 60, to: 20 * 60, kind: 'food', name: 'Makanan Jarak Dekat' },
  { id: 'malam', from: 20 * 60, to: 24 * 60, kind: 'food', name: 'Makanan Jarak Dekat' },
];
export const HUB_BONUS = { need: 6, extra: 10000, target: 8, bonus: 68000 };
const BEKU = 5 * 60e3; // akun dibekukan 5 menit nyata
const FOOD = ['Ayam Geprek Tobat', 'Kopi Utang Dulu', 'Bakso Mbledos', 'Warung Bu Sabar', 'Martabak Galau', 'Soto Mie Pak Telat', 'Seblak Nangis', 'Es Doger Beku', 'Pecel Lele Renang', 'Asinan Manis', 'Talas Kukus Ngebul', 'Nasi Goreng Jam Dua', 'Ketoprak Rocker', 'Sate Tusuk Doang', 'Doclang Subuh', 'Cilok Kelereng'];
const SHOP = ['Grosir Kaos Kaki Sebelah', 'Toko Kain Kurang Semeter', 'Servis HP Tetangga', 'Toko Bangunan Runtuh', 'Optik Kurang Jelas', 'Gudang Kardus Kosong', 'Toko Helm Kegedean', 'Kosmetik Glowing Dikit', 'Mainan Anak Bapak', 'Apotek Lekas Sembuh'];
const WHO = ['Kak Rani', 'Pak Dodo', 'Teh Euis', 'Mang Ujang', 'Bu Tuti', 'Kang Asep', 'Mbak Sri', 'Pak RT', 'Neng Lilis', 'Bang Jago', 'Bu Haji', 'Dek Fajar'];
const HINT = ['pagar hijau, bel mati', 'sebelah warung, jangan salah ketuk', 'rumah cat pink', 'titip satpam yang tidur', 'depan pohon mangga', 'yang banyak sandalnya', 'gang kecil, motor muat', 'dekat pos ronda', 'kucingnya galak', 'tulis saja sudah sampai'];
export const rp = n => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
export const hhmm = m => { m = Math.floor(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0'); };
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const tgl = d => { const [, m, h] = d.split('-').map(Number); return `${h} ${['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][m - 1]}`; };

export class Job {
  constructor({ map, roads, hub, clock, rand = Math.random, emit = () => {} }) {
    Object.assign(this, { map, roads, hub, rand, emit, clock }); const c = clock.read();
    Object.assign(this, { t: 0, time: c.min, now: c.ms, date: c.date, working: false, auto: false, balance: 0, tx: [], history: [], ratings: [], penalty: 0, faults: [], beku: 0, padat: 0 });
    this.#reset(); this.offer = this.active = null; this.wait = 4; this.recap = null;
    const big = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
    this.main = roads.edges.filter(e => big.has(e.r.c)); this.homes = roads.edges.filter(e => !big.has(e.r.c) && !/_link$/.test(e.r.c)); this.named = roads.edges.filter(e => e.r.n); if (!this.main.length) this.main = roads.edges; if (!this.homes.length) this.homes = roads.edges;
  }
  #reset() { this.points = this.done = this.total = 0; this.income = { antar: 0, tip: 0, insentif: 0, hub: 0, denda: 0 }; this.slotStat = {}; this.booked = []; this.info = {}; this.lewat = []; }
  get slot() { return SLOTS.find(s => this.booked.includes(s.id) && this.time >= s.from && this.time < s.to) || null; }
  get rate() { return this.total ? this.done / this.total : 1; }
  get rating() { const a = this.ratings.slice(-50); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 5; }
  get stop() { return this.active?.stops[this.active.i] || null; }
  get today() { return Object.values(this.income).reduce((a, b) => a + b, 0); }
  get frozen() { return this.beku > this.now; }
  #pay(kind, n, label) { if (!n) return; this.balance += n; this.income[kind] += n; this.tx.unshift({ day: tgl(this.date), t: this.time, label, n }); this.tx.length = Math.min(this.tx.length, 40); }
  #fault(n, why) { this.penalty += n; this.faults.unshift({ day: tgl(this.date), n, why }); this.faults.length = Math.min(this.faults.length, 20); this.emit('penalti', { n, why }); if (this.penalty >= 100) { this.beku = this.now + BEKU; this.penalty = 50; this.working = false; this.offer = null; this.emit('suspend'); } }
  // Denda jalan raya: tilang atau ganti rugi, dipotong dari saldo. Saldo boleh minus.
  fine(n, why, poin = 0) { this.#pay('denda', -n, why); this.emit('denda', { n, why }); if (poin) this.#fault(poin, why); }
  work(on) { if (on && this.frozen) return this.emit('info', `Akun dibekukan ${mmss((this.beku - this.now) / 1000)} lagi.`); if (!on && this.active) return this.emit('info', 'Selesaikan dulu pesanan yang berjalan.'); this.working = on; this.offer = null; this.wait = 3; }
  // Slot bisa diambil sebelum mulai atau selagi berjalan, sampai 15 menit sebelum selesai.
  book(id) {
    const s = SLOTS.find(q => q.id === id), i = this.booked.indexOf(id); if (this.time >= s.to - 15 || this.lewat.includes(id)) return this.emit('info', 'Slot ini sudah lewat.');
    if (i >= 0) { if (this.time >= s.from) return this.emit('info', 'Slot yang sudah berjalan tidak bisa dilepas.'); this.booked.splice(i, 1); return; }
    if (SLOTS.some(q => this.booked.includes(q.id) && q.from < s.to && s.from < q.to)) return this.emit('info', 'Jamnya bentrok dengan slot lain.'); this.booked.push(id); this.info[id] = { mulai: Math.max(s.from, this.time), hadir: false };
  }
  #spot(edges, c, min, max, area) {
    for (let k = 0; k < 60; k++) { const e = edges[Math.floor(this.rand() * edges.length)], t = .15 + this.rand() * .7, A = this.roads.nodes[e.a], B = this.roads.nodes[e.b], x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, d = Math.hypot(x - c.x, z - c.z), [x0, z0, x1, z1] = this.map.bounds;
      if (!this.map.at(this.map.walls, x, z).length) continue; // harus ada bangunan di dekatnya
      if (area && Math.hypot(x - area.x, z - area.z) > area.r * .95) continue;
      if (d < min || d > max || x < x0 + 20 || x > x1 - 20 || z < z0 + 20 || z > z1 - 20) continue;
      const ux = (B.x - A.x) / e.len, uz = (B.z - A.z) / e.len, o = e.r.w / 2 - .7; // tepi kiri jalan
      return { e, t, x, z, sx: x + uz * o, sz: z - ux * o, road: e.r.n || this.#near(x, z) }; }
    return null;
  }
  // Gang tanpa nama disebut memakai jalan bernama terdekat.
  #near(x, z) { let best = null, d = 1e9; for (const e of this.named) { const A = this.roads.nodes[e.a], q = (A.x - x) ** 2 + (A.z - z) ** 2; if (q < d) { d = q; best = e.r.n; } } return best ? `Gang dekat ${best}` : 'Jalan kecil'; }
  #make(pos) {
    const slot = this.slot, kind = slot ? slot.kind : this.rand() < .62 ? 'food' : 'spx', dice = this.rand(), n = slot ? (dice < .5 ? 1 : dice < .85 ? 2 : 3) : dice < .85 ? 1 : 2, pick = a => a[Math.floor(this.rand() * a.length)];
    const near = slot && Math.hypot(pos.x - this.hub.x, pos.z - this.hub.z) > this.hub.r * .7 ? this.hub : pos, stops = [], code = () => '#' + (kind === 'food' ? 100 + Math.floor(this.rand() * 899) : Array.from({ length: 4 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(this.rand() * 32)]).join(''));
    const pickups = kind === 'food' ? 1 : n, codes = Array.from({ length: n }, code); let at = pos, len = 0;
    const leg = (s, extra, max) => { const r = this.roads.find(at, s); if (!r || r.len > max) return false; len += r.len; stops.push({ ...s, ...extra, len: r.len }); at = s; return true; };
    for (let i = 0; i < pickups; i++) { const s = this.#spot(this.main, i ? stops[0] : near, i ? 60 : 90, i ? 450 : slot ? 550 : 800, slot && this.hub); if (!s || !leg(s, { type: 'ambil', name: pick(kind === 'food' ? FOOD : SHOP), codes: kind === 'food' ? codes : [codes[i]] }, i ? 800 : near === pos ? 1100 : 3000)) return null; }
    const toPick = len, base = stops[0];
    for (let i = 0; i < n; i++) { const s = this.#spot(this.homes, i ? stops.at(-1) : base, i ? 80 : 280, i ? 500 : slot?.kind === 'food' ? 700 : 1100, slot && this.hub); if (!s || !leg(s, { type: 'antar', name: pick(WHO), hint: pick(HINT), codes: [codes[i]] }, i ? 900 : slot?.kind === 'food' ? 1100 : 1700)) return null; }
    const km = (len - toPick) / 1000; let fare;
    if (slot) fare = kind === 'food' ? [5000, 7400, 9600][n - 1] : n * (km / n > .9 ? 8000 : 7000);
    else fare = n * Math.min(12000, Math.max(8000, Math.round((8000 + Math.max(0, km / n - 1) * 3000) / 100) * 100));
    return { kind, n, stops, fare, km: len / 1000, hub: slot?.id || null, pts: n * (100 + (this.time >= 12 * 60 && this.time < 13 * 60 ? 50 : 0)), left: 15, i: 0, cond: 100, late: 0 };
  }
  #limit(s, extra) { return s.len / 5.6 * (1.3 + .35 * this.padat) + extra; } // detik bermain, lebih longgar saat jalan padat
  accept(auto = false) { const o = this.offer; if (!o) return; this.offer = null; this.total += o.n; this.active = o; o.phase = 'jalan'; o.due = this.t + this.#limit(o.stops[0], 40); this.emit('terima', { o, auto }); }
  reject(silent) { const o = this.offer; if (!o) return; this.offer = null; this.wait = this.#jeda(5, 6); if (silent) { this.total += 1; this.emit('info', 'Pesanan diabaikan. Tingkat penyelesaian turun.'); } }
  cancel() { if (!this.active) return; this.active = null; this.wait = 8; this.emit('batal'); }
  near(pos) { const s = this.stop; return !!s && Math.hypot(pos.x - s.sx, pos.z - s.sz) < 13; }
  // Tombol besar: tiba, antar, atau konfirmasi.
  action(pos, speed) {
    const o = this.active, s = this.stop; if (!o || o.phase === 'siap' || !this.near(pos) || Math.abs(speed) > 1.6) return false;
    if (s.type === 'ambil') { o.phase = 'siap'; o.ready = o.kind === 'food' ? 3 + this.rand() * 5 : 2; this.emit('tiba', s); return true; }
    const late = this.t - o.due; let star = 5; if (late > 0) star--; if (late > 60) star--; if (o.cond < 70) star--; if (o.cond < 40) star--;
    this.done++; this.ratings.push(star); this.ratings = this.ratings.slice(-50); this.history.unshift({ day: tgl(this.date), t: this.time, kind: o.kind, hub: !!o.hub, n: o.n, name: s.name, road: s.road, star, code: s.codes[0] }); this.history.length = Math.min(this.history.length, 30);
    if (star === 5 && this.rand() < .3) { const tip = 1000 * (1 + Math.floor(this.rand() * 5)); this.#pay('tip', tip, `Tip dari ${s.name}`); this.emit('tip', { tip, s }); }
    this.emit('antar', { star, late, cond: o.cond, s }); this.#next(); return true;
  }
  #next() {
    const o = this.active; o.i++; o.phase = 'jalan';
    if (o.i < o.stops.length) { o.due = Math.max(this.t, o.stops[o.i].type === 'antar' && o.stops[o.i - 1].type === 'antar' ? o.due : this.t) + this.#limit(o.stops[o.i], 45); this.emit('lanjut', this.stop); return; }
    const naik = TIERS.filter(([p]) => this.points < p && this.points + o.pts >= p).at(-1); this.points += o.pts; if (naik) this.emit('target', naik); this.#pay(o.hub ? 'hub' : 'antar', o.fare, `${o.hub ? 'Biaya antar Hub' : 'Biaya antar'} ${o.kind === 'food' ? 'makanan' : 'paket'}${o.n > 1 ? ` (gabungan ${o.n})` : ''}`);
    if (o.hub) this.slotStat[o.hub] = (this.slotStat[o.hub] || 0) + o.n; this.active = null; this.wait = this.#jeda(3, 5); this.emit('selesai', o);
  }
  // Jeda sampai order berikutnya: cepat di jam makan, lama menjelang subuh.
  #jeda(a, b) { const h = this.time / 60; return (a + this.rand() * b) * (h >= 23 || h < 5 ? 2 : h >= 11 && h < 13 || h >= 18 && h < 20 ? .7 : 1); }
  tick(dt, pos, bump = 0) {
    if (this.recap) return; this.t += dt; this.#wall(); const o = this.active; if (this.recap) return;
    if (o && bump > 2 && o.i > 0) { o.cond = Math.max(0, o.cond - bump * 3.2); this.emit('guncang', o.cond); }
    if (o?.phase === 'siap' && (o.ready -= dt) <= 0) this.#next();
    if (this.working && !o) {
      if (this.offer) { this.offer.left -= dt; if (this.offer.left <= 0) this.reject(true); }
      else { const s = this.slot; this.outside = !!s && Math.hypot(pos.x - this.hub.x, pos.z - this.hub.z) > this.hub.r; if (!this.outside && (this.wait -= dt * (s ? 1.5 : 1)) <= 0) { for (let k = 0; k < 6 && !this.offer; k++) this.offer = this.#make(pos); this.wait = 1; if (this.offer) { if (this.auto) this.accept(true); else this.emit('tawar', this.offer); } } }
    }
  }
  // Menyamakan dengan jam dinding: mulai dan akhir slot, bolos, dan ganti hari.
  #wall() {
    const c = this.clock.read(); this.now = c.ms; if (c.date !== this.date) { if (!this.active) this.#endDay(); return; } this.time = c.min; if (this.active) return;
    for (const s of SLOTS) { if (!this.booked.includes(s.id)) continue; const q = this.info[s.id] ||= { mulai: s.from, hadir: false };
      if (this.time >= s.to) { this.#endSlot(s); continue; } if (this.time < s.from) continue;
      if (this.working) { if (!q.hadir) { q.hadir = true; this.offer = null; this.emit('slot', s); } } else if (!q.hadir && this.time >= q.mulai + 15) { this.#lepas(s.id); this.#fault(10, 'Bolos slot Hub'); }
    }
  }
  #lepas(id) { this.booked = this.booked.filter(i => i !== id); this.lewat.push(id); }
  #endSlot(s) { const n = this.slotStat[s.id] || 0; this.#lepas(s.id); if (!this.info[s.id]?.hadir) return; if (this.rate >= .75) { if (n >= HUB_BONUS.need) this.#pay('hub', HUB_BONUS.extra, 'Pendapatan tambahan Hub'); if (n >= HUB_BONUS.target) this.#pay('hub', HUB_BONUS.bonus, 'Bonus Hub'); } this.emit('slotSelesai', { s, n }); }
  #endDay() {
    this.time = 1439; for (const s of SLOTS) if (this.booked.includes(s.id)) this.#endSlot(s);
    const tier = TIERS.filter(([p]) => this.points >= p).at(-1), ok = this.rate >= .75; if (tier && ok) this.#pay('insentif', tier[1], `Bonus harian ${tier[0]} poin`);
    if (this.total >= 4 && !ok) this.#fault(25, 'Tingkat penyelesaian rendah'); else if (this.done && this.penalty) this.penalty = Math.max(0, this.penalty - 5);
    const kerja = this.total || this.today; this.recap = kerja ? { day: tgl(this.date), done: this.done, total: this.total, points: this.points, rate: this.rate, income: { ...this.income }, sum: this.today, tier: tier && ok ? tier : null, missed: tier && !ok } : null; this.working = this.working && !kerja; this.offer = null; if (kerja) this.emit('tutup', this.recap); else this.nextDay();
  }
  nextDay() { const c = this.clock.read(); this.recap = null; this.date = c.date; this.time = c.min; this.now = c.ms; this.#reset(); this.wait = 4; }
  // Mulai dari nol lagi, atas permintaan pemain.
  hapus() { Object.assign(this, { balance: 0, tx: [], history: [], ratings: [], penalty: 0, faults: [], beku: 0, auto: false, working: false, offer: null, active: null, recap: null, wait: 4 }); this.#reset(); }
  save() { const o = { v: 2 }; for (const k of SIMPAN) o[k] = this[k]; return o; }
  load(s) {
    if (s?.v !== 1 && s?.v !== 2) return; for (const k of ['balance', 'penalty']) if (Number.isFinite(s[k])) this[k] = s[k]; for (const k of ['tx', 'history', 'ratings', 'faults']) if (Array.isArray(s[k])) this[k] = s[k]; this.auto = !!s.auto; if (s.v === 1) return;
    this.beku = +s.beku || 0; if (typeof s.date === 'string') { this.date = s.date; for (const k of ['points', 'done', 'total']) this[k] = +s[k] || 0; for (const k of ['income', 'slotStat', 'info']) if (s[k]) this[k] = { ...this[k], ...s[k] }; for (const k of ['booked', 'lewat']) if (Array.isArray(s[k])) this[k] = s[k]; }
    this.kembali();
  }
  // Pemain kembali membuka game: slot yang mulai selagi game ditutup tidak dihitung bolos.
  kembali() { if (this.recap) return; const c = this.clock.read(); if (c.date === this.date) for (const id of [...this.booked]) { const q = SLOTS.find(x => x.id === id); if (!q) this.booked = this.booked.filter(i => i !== id); else if (!this.info[id]?.hadir && c.min >= q.from) this.info[id] = { mulai: c.min, hadir: false }; } this.#wall(); }
  sync() { if (!this.recap) this.#wall(); }
}
const SIMPAN = ['date', 'balance', 'tx', 'history', 'ratings', 'penalty', 'faults', 'beku', 'auto', 'points', 'done', 'total', 'income', 'slotStat', 'booked', 'info', 'lewat'];
