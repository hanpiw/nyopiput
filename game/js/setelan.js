// Pengaturan game: grafik, suara, kendali, dan tampilan. Disimpan di perangkat pemain.
const KEY = 'nyopiput-setelan', $ = id => document.getElementById(id);
// ratio: ketajaman, jarak: jarak pandang (m), bayang: ukuran peta bayangan, lembut: kelembutan tepinya, halus: MSAA, lampu: lampu jalan sungguhan, rinci: model kota,
// pasca: efek layar (ao: celah gelap, ss: pantulan jalan basah, kabur: contoh kabur gerak), foto: foto permukaan yang besar, butir: butiran permukaan, partikel: asap dan air.
export const GRAFIK = {
  rendah: { nama: 'Rendah', isi: 'Paling ringan: foto permukaan, tanpa bayangan. Untuk HP lama.', ratio: .8, jarak: 200, bayang: 0, lembut: 1, pasca: null, foto: false, butir: 0, partikel: 50, lampu: 0, rinci: 0, lalin: { mobil: 45, orang: 18, jauh: 135, detail: 18 } },
  normal: { nama: 'Normal', isi: 'Jalan basah memantul, bayangan lembut, warna film.', ratio: 1.35, jarak: 300, bayang: 1024, lembut: 2.4, pasca: { ao: 0, ss: 10, sskala: .5, kabur: 5, halus: 0 }, foto: false, butir: 1, partikel: 160, lampu: 3, rinci: 1, lalin: { mobil: 80, orang: 36, jauh: 165, detail: 30 } },
  high: { nama: 'High', isi: 'Foto lebih tajam, celah gelap, kota lebih jauh dan ramai.', ratio: 1.75, jarak: 420, bayang: 2048, lembut: 6, pasca: { ao: 9, ss: 20, sskala: .5, kabur: 8, halus: 2 }, foto: true, butir: 1, partikel: 350, lampu: 6, rinci: 2, lalin: { mobil: 160, orang: 72, jauh: 230, detail: 60 } },
  extreme: { nama: 'Extreme', isi: 'Semua efek penuh. Untuk HP atau PC kencang.', ratio: 2.5, jarak: 640, bayang: 4096, lembut: 9, pasca: { ao: 18, ss: 36, sskala: .75, kabur: 14, halus: 4 }, foto: true, butir: 1, partikel: 700, lampu: 8, rinci: 3, lalin: { mobil: 220, orang: 110, jauh: 300, detail: 95 } },
};
const URUT = Object.keys(GRAFIK), AWAL = { grafik: layar.sentuh ? 'normal' : 'high', pilih: false, lancar: true, fps: 0, lihatFps: false, suara: true, volume: 80, mesin: 100, efek: 100, belok: 100, getar: true, tukar: false, kamera: 0, rute: true, guncang: true, kabur: true, jalan: 0, petaPutar: true };
const PILIHAN = { grafik: URUT, fps: [0, 60, 30], kamera: [0, 1, 2], jalan: [0, 1, 2] }, BATAS = { volume: [0, 100], mesin: [0, 100], efek: [0, 100], belok: [50, 150] };
export class Setelan {
  // terap(kunci) dipanggil tiap ada nilai yang berubah.
  constructor({ terap, onOpen, hapus }) {
    this.v = { ...AWAL }; this.terap = terap; this.onOpen = onOpen; this.hapus = hapus; this.open = false; this.tab = 'grafik'; this.yakin = false; this.el = $('setel');
    try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in AWAL) if (PILIHAN[k] ? PILIHAN[k].includes(s[k]) : BATAS[k] ? s[k] >= BATAS[k][0] && s[k] <= BATAS[k][1] : typeof s[k] === typeof AWAL[k]) this.v[k] = s[k]; } catch {}
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; const [k, x] = b.dataset.s.split(':'); this.yakin &&= k === 'hapus';
      if (k === 'tutup') return this.show(false); if (k === 'tab') { this.tab = x; this.render(); this.el.querySelector('.isi').scrollTop = 0; this.#fokus(b.dataset.s); return; }
      if (k === 'awal') { const lama = this.v; this.v = { ...AWAL }; for (const q in AWAL) if (lama[q] !== AWAL[q]) this.terap(q); this.#simpan(); } else if (k === 'hapus') { if (!this.yakin) this.yakin = true; else { this.hapus(); return this.show(false); } } else if (k === 'miring') layar.miring ? layar.atur(false) : layar.mintaMiring().then(() => this.open && this.render());
      else if (PILIHAN[k]) { if (k === 'grafik') this.v.pilih = true; this.set(k, k === 'grafik' ? x : +x); } else this.set(k, !this.v[k]); this.render(); this.#fokus(b.dataset.s); });
    // Penggeser buatan sendiri, supaya arah geserannya tetap benar saat layar diputar.
    let geser = null; const ke = e => { const r = geser.getBoundingClientRect(), t = layar.putar, f = t ? (e.clientY - r.top - 14) / (r.height - 28) : (e.clientX - r.left - 14) / (r.width - 28); this.#nilai(geser, f); };
    this.el.addEventListener('pointerdown', e => { const g = e.target.closest('[data-g]'); if (!g) return; e.preventDefault(); geser = g; g.focus({ preventScroll: true }); g.setPointerCapture(e.pointerId); ke(e); });
    this.el.addEventListener('pointermove', e => { if (geser) ke(e); }); for (const n of ['pointerup', 'pointercancel']) this.el.addEventListener(n, () => geser = null);
    this.el.addEventListener('keydown', e => { const g = e.target.closest('[data-g]'), d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.code]; if (!g || !d) return; e.preventDefault(); const [a, b] = BATAS[g.dataset.g]; this.#nilai(g, (this.v[g.dataset.g] + d - a) / (b - a)); });
  }
  get grafik() { return GRAFIK[this.v.grafik]; }
  #simpan() { try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch {} }
  #fokus(s) { this.el.querySelector(`[data-s="${s}"]`)?.focus({ preventScroll: true }); }
  #nilai(g, f) { const k = g.dataset.g, [a, b] = BATAS[k], v = Math.round((a + Math.max(0, Math.min(1, f)) * (b - a)) / 5) * 5; if (v !== this.v[k]) this.set(k, v); this.#gambar(g); }
  #gambar(g) { const k = g.dataset.g, [a, b] = BATAS[k]; g.style.setProperty('--f', (this.v[k] - a) / (b - a)); g.setAttribute('aria-valuenow', this.v[k]); g.previousElementSibling.lastElementChild.textContent = this.v[k] + '%'; }
  set(k, x) { if (this.v[k] === x) return; this.v[k] = x; this.#simpan(); if (k === 'grafik' && this.open) setTimeout(() => this.terap(k), 40); else this.terap(k); } // jeda supaya pilihan terlihat dulu sebelum kota dibangun ulang
  // Dipakai saat perangkat kewalahan dan pemain belum memilih sendiri.
  turun() { const i = URUT.indexOf(this.v.grafik); if (!i || this.v.pilih) return null; this.set('grafik', URUT[i - 1]); return this.grafik.nama; }
  show(v, tab) { this.open = v; this.yakin = false; if (tab) this.tab = tab; this.el.hidden = !v; if (v) { this.render(); this.el.querySelector('[aria-selected=true]')?.focus({ preventScroll: true }); } this.onOpen(v); }
  render() {
    const s = this.v, isi = this.el.querySelector('.isi'), y = isi?.scrollTop || 0;
    const saklar = (k, t, c = '', on = s[k]) => `<button class="row" data-s="${k}" role="switch" aria-checked="${on}"><span>${t}${c ? `<small>${c}</small>` : ''}</span><i class="sw"></i></button>`;
    const pilih = (k, t, o) => `<div class="pilih" role="radiogroup" aria-label="${t}"><span>${t}</span><div>${o.map(([x, n]) => `<button data-s="${k}:${x}" role="radio" aria-checked="${s[k] === x}">${n}</button>`).join('')}</div></div>`;
    const geser = (k, t) => { const [a, b] = BATAS[k]; return `<div class="geser"><p><span>${t}</span><b>${s[k]}%</b></p><div data-g="${k}" role="slider" tabindex="0" aria-label="${t}" aria-valuemin="${a}" aria-valuemax="${b}" aria-valuenow="${s[k]}" style="--f:${(s[k] - a) / (b - a)}"><i></i></div></div>`; };
    const T = {
      grafik: ['Grafik', () => `<div class="tingkat" role="radiogroup" aria-label="Kualitas grafik">${URUT.map(k => `<button data-s="grafik:${k}" role="radio" aria-checked="${s.grafik === k}"><b>${GRAFIK[k].nama}</b><span>${GRAFIK[k].isi}</span></button>`).join('')}</div>${saklar('lancar', 'Jaga tetap lancar', 'Ketajaman turun sendiri kalau game patah-patah.')}${pilih('jalan', 'Jalan', [[0, 'Otomatis'], [1, 'Kering'], [2, 'Basah']])}${saklar('kabur', 'Kabur saat ngebut', 'Pinggir jalan jadi kabur. Tidak ada di grafik Rendah.')}${pilih('fps', 'Batas FPS', [[30, '30'], [60, '60'], [0, 'Bebas']])}${saklar('lihatFps', 'Tampilkan FPS')}`],
      suara: ['Suara', () => `${saklar('suara', 'Suara game')}<div class="${s.suara ? '' : 'mati'}">${geser('volume', 'Volume utama')}${geser('mesin', 'Mesin motor')}${geser('efek', 'Klakson dan notifikasi')}</div>`],
      kendali: ['Kendali', () => `${geser('belok', 'Kepekaan belok')}${layar.sentuh ? saklar('tukar', 'Tukar kiri dan kanan', 'Setir di kanan, gas dan rem di kiri.') : ''}${layar.sentuh && navigator.vibrate ? saklar('getar', 'Getar', 'Saat tabrakan, kena tilang, dan ada order baru.') : ''}${layar.sentuh ? '' : '<p class="hint">Tombol: W A S D atau panah untuk jalan, spasi klakson, E tiba atau antar, F buka HP, Y dan N terima atau tolak, C kamera, M peta, R kembali ke jalan, P pengaturan.</p>'}`],
      tampilan: ['Tampilan', () => `${pilih('kamera', 'Kamera', [[0, 'Dekat'], [1, 'Jauh'], [2, 'Helm']])}${layar.sentuh ? saklar('miring', 'Layar miring', '', layar.miring) : ''}${saklar('rute', 'Garis rute di jalan')}${saklar('petaPutar', 'Peta kecil ikut berputar')}${saklar('guncang', 'Kamera berguncang saat tabrakan')}<button class="row" data-s="awal"><span>Kembalikan pengaturan awal</span></button><button class="row bad" data-s="hapus"><span>${this.yakin ? 'Yakin? Saldo dan riwayat hilang selamanya' : 'Hapus progres game'}</span><b>${this.yakin ? 'Ketuk lagi' : ''}</b></button>`],
    };
    this.el.innerHTML = `<header><h2>Pengaturan</h2><button data-s="tutup" aria-label="Tutup pengaturan"><svg class="i" aria-hidden="true"><use href="#i-tutup"/></svg></button></header><nav role="tablist">${Object.entries(T).map(([k, [n]]) => `<button role="tab" data-s="tab:${k}" aria-selected="${this.tab === k}">${n}</button>`).join('')}</nav><div class="isi" role="tabpanel" aria-label="${T[this.tab][0]}">${T[this.tab][1]()}</div>`; this.el.querySelector('.isi').scrollTop = y;
  }
}
