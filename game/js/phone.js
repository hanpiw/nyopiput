// Aplikasi driver Nyoputtt di dalam game: kartu order di layar dan panel HP.
import { rp, hhmm, mmss, tgl, SLOTS, TIERS, HUB_BONUS } from './job.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), pct = x => Math.round(x * 100) + '%';
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], hari = d => typeof d === 'number' ? `Malam ${d}` : d; // angka: catatan dari versi lama
const KIND = { food: 'Makanan', spx: 'Paket' };
export class Phone {
  constructor({ job, onAction, onOpen, onNext, menu }) {
    Object.assign(this, { job, onOpen, view: 'home', open: false }); this.el = $('phone'); this.toasts = [];
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const [k, v] = b.dataset.do.split(':');
      if (k === 'go') this.view = v; else if (k === 'close') return this.show(false); else if (k === 'work') { job.work(!job.working); if (job.working) return this.show(false); } else if (k === 'auto') job.auto = !job.auto; else if (k === 'book') job.book(v); else if (k === 'cancel') { job.cancel(); return this.show(false); } else if (k === 'next') { onNext(); this.view = 'home'; } else if (k === 'menu') return menu[v]();
      this.render(); });
    $('act').addEventListener('click', e => { onAction(); e.currentTarget.blur(); }); $('yes').addEventListener('click', () => job.accept()); $('no').addEventListener('click', () => job.reject());
  }
  show(v, view) { if (!v && this.job.recap) return; this.open = v; if (view) this.view = view; this.el.hidden = !v; if (v) { this.render(); this.el.querySelector('button')?.focus({ preventScroll: true }); } this.onOpen(v); }
  // Jam di HP tetap jalan selagi HP terbuka.
  detik() { const e = this.open && this.el.querySelector('[data-jam]'), t = hhmm(this.job.time); if (e && e.textContent !== t) this.render(); }
  toast(t, tone = '') { const d = document.createElement('p'); d.textContent = t; d.className = tone; $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => d.remove(), 4200); }
  render() {
    const j = this.job, back = t => `<header><button data-do="go:home" aria-label="Kembali">‹</button><h2>${t}</h2></header>`, row = (a, b, c = '') => `<li><span>${a}${c ? `<small>${c}</small>` : ''}</span><b>${b}</b></li>`, none = t => `<p class="none">${t}</p>`;
    if (j.recap) { const r = j.recap; this.el.innerHTML = `<section><h2>Rekap ${r.day}</h2><p class="cash">${rp(r.sum)}</p><ul>${row('Biaya antar', rp(r.income.antar))}${row('Pendapatan Hub', rp(r.income.hub))}${row('Tip pelanggan', rp(r.income.tip))}${row('Bonus insentif', rp(r.income.insentif), r.tier ? `${r.points} poin` : r.missed ? 'Hangus, penyelesaian di bawah 75%' : `${r.points} poin, target ${TIERS[0][0]}`)}${r.income.denda ? row('Tilang dan ganti rugi', rp(r.income.denda)) : ''}${row('Pesanan selesai', `${r.done} dari ${r.total}`)}</ul><button class="main" data-do="next">Lanjut kerja</button></section>`; return; }
    const V = {
      home: () => { const items = [['hub', 'Hub', j.booked.length ? `${j.booked.length} slot dipesan` : 'Pilih slot jam'], ['saldo', 'Saldo saya', rp(j.balance)], ['insentif', 'Insentif', `${j.points} poin`], ['penalti', 'Poin penalti', String(j.penalty)], ['riwayat', 'Riwayat pesanan', `${j.done} hari ini`]];
        const saklar = (t, k, on) => `<button class="row" data-do="${k}" role="switch" aria-checked="${on}"><span>${t}</span><i class="sw"></i></button>`;
        return `<div class="kol"><header class="me"><i>N</i><div><h2>Driver Nyoputtt</h2><small>${j.frozen ? `Akun dibekukan ${mmss((j.beku - j.now) / 1000)} lagi` : j.working ? 'Status kerja: aktif' : 'Status kerja tidak aktif'}</small></div><button data-do="close" aria-label="Tutup HP">✕</button></header>
        <div class="stats"><span><b>${j.rating.toFixed(2).replace('.', ',')}</b>Bintang</span><span><b>${pct(j.rate)}</b>Penyelesaian</span><span><b data-jam>${hhmm(j.time)}</b>${HARI[new Date(j.date).getUTCDay()]}, ${tgl(j.date)}</span></div>
        <button class="main ${j.working ? 'off' : ''}" data-do="work">${j.working ? 'Berhenti bekerja' : 'Mulai bekerja'}</button>
        <p class="hint">${j.slot ? `Sedang di slot Hub: ${j.slot.name}, sampai ${hhmm(j.slot.to)}.` : 'Tanpa slot Hub, Anda bekerja sebagai Reguler: argo lebih besar, area bebas.'}</p>
        ${saklar('Terima otomatis', 'auto', j.auto)}</div><div class="kol">
        ${items.map(([k, t, s]) => `<button class="row" data-do="go:${k}"><span>${t}</span><b>${s}</b></button>`).join('')}
        ${j.active ? '<button class="row bad" data-do="cancel"><span>Batalkan pesanan ini</span><b>Penyelesaian turun</b></button>' : ''}
        <button class="row" data-do="menu:setel"><span>Pengaturan</span><b>Grafik, suara, kendali</b></button></div>`; },
      hub: () => `${back('Slot jam Hub')}<p class="hint">Di dalam slot, order lebih sering tetapi argonya lebih kecil, dan Anda harus tetap di area Hub Bogor Kota. Bolos lebih dari 15 menit kena 10 poin penalti.</p><div class="slots">${SLOTS.map(s => { const on = j.booked.includes(s.id), jalan = j.time >= s.from, past = j.time >= s.to - 15 || j.lewat.includes(s.id) || on && jalan; return `<div class="slot"><b>${hhmm(s.from)} – ${s.to === 1440 ? '24.00' : hhmm(s.to)}</b><span>${s.name}<small>${s.kind === 'food' ? 'Rp5.000, gabungan Rp7.400 atau Rp9.600' : 'Rp7.000 sampai Rp8.000 per paket'}</small></span><button data-do="book:${s.id}" ${past ? 'disabled' : ''} class="${on ? 'on' : ''}">${past ? (on ? 'Berjalan' : 'Lewat') : on ? 'Lepas' : jalan ? 'Ikut' : 'Ambil'}</button></div>`; }).join('')}</div><p class="hint">Bonus per slot: ${HUB_BONUS.need} order dapat ${rp(HUB_BONUS.extra)}, ${HUB_BONUS.target} order tambah ${rp(HUB_BONUS.bonus)}, bila penyelesaian minimal 75%.</p>`,
      saldo: () => `${back('Saldo saya')}<p class="cash">${rp(j.balance)}</p><ul>${j.tx.map(t => row(esc(t.label), (t.n > 0 ? '+' : '') + rp(t.n), `${hari(t.day)}, ${hhmm(t.t)}`)).join('') || none('Belum ada transaksi. Selesaikan satu pesanan dulu.')}</ul>`,
      insentif: () => `${back('Insentif harian')}<p class="cash">${j.points} <small>poin</small></p><div class="bar"><i style="width:${Math.min(100, j.points / 20)}%"></i></div><ul>${TIERS.map(([p, n]) => row(`${p.toLocaleString('id-ID')} poin`, rp(n), j.points >= p ? 'Tercapai' : `Kurang ${p - j.points}`)).join('')}</ul><p class="hint">Tiap pesanan 100 poin, jam 12.00 sampai 13.00 jadi 150. Bonus cair pukul 00.00 bila penyelesaian minimal 75%. Sekarang ${pct(j.rate)}.</p>`,
      penalti: () => `${back('Poin penalti')}<p class="cash">${j.penalty}</p><ul>${j.faults.map(f => row(esc(f.why), '+' + f.n, hari(f.day))).join('') || none('Belum ada pelanggaran.')}</ul><p class="hint">Sampai 100 poin, akun dibekukan 5 menit. Hari kerja yang bersih mengurangi 5 poin. Menabrak pejalan kaki menambah 10 poin.</p>`,
      riwayat: () => `${back('Riwayat pesanan')}<ul>${j.history.map(h => row(`${esc(h.code)} ${esc(h.name)}`, '★'.repeat(h.star), `${KIND[h.kind]}${h.hub ? ', Hub' : ''}, ${esc(h.road)}, ${hari(h.day)} ${hhmm(h.t)}`)).join('') || none('Belum ada pesanan selesai.')}</ul>`,
    };
    this.el.innerHTML = `<section class="${this.view}">${(V[this.view] || V.home)()}</section>`;
  }
  // Kartu di layar saat berkendara.
  hud(info) {
    const j = this.job, o = j.active, s = j.stop, f = j.offer; $('clock').textContent = `${hhmm(j.time)} · ${info.ramai} · ${rp(j.today)}`;
    const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
    $('offer').hidden = !f; $('task').hidden = !!f;
    if (f) { set('oKind', `${KIND[f.kind]}${f.hub ? ' Hub' : ''}${f.n > 1 ? `, gabungan ${f.n}` : ''}`); set('oFare', rp(f.fare)); set('oInfo', `${f.km.toFixed(1).replace('.', ',')} km, ${f.pts} poin`); set('oFrom', f.stops[0].name); set('oTo', f.stops.at(-1).road); $('oBar').style.width = f.left / 15 * 100 + '%'; $('act').hidden = true; return; }
    let a = '', b = '', c = '', btn = '';
    if (s && o.phase === 'siap') { a = o.kind === 'food' ? 'Pesanan sedang disiapkan' : 'Paket sedang diambil'; b = s.name; c = s.codes.join(' '); }
    else if (s) { const m = o.due - j.t; a = `${s.type === 'ambil' ? 'Ambil di' : 'Antar ke'} ${s.name}`; b = s.type === 'antar' ? `${s.road}, ${s.hint}` : s.road; c = `${m >= 0 ? `Sisa ${mmss(m)}` : `Telat ${mmss(-m)}`} · ${info.left > 950 ? (info.left / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(0, Math.round(info.left / 10) * 10) + ' m'}${o.cond < 100 && o.i ? ` · Kondisi ${Math.round(o.cond)}%` : ''}`; $('task').classList.toggle('late', m < 0);
      if (info.near) btn = info.slow ? (s.type === 'ambil' ? (o.kind === 'food' ? 'Tiba di resto' : 'Ambil paket') : 'Konfirmasi pengiriman') : 'Berhenti dulu'; }
    else if (!j.working) { a = 'Status kerja tidak aktif'; b = 'Buka HP untuk mulai menerima pesanan.'; }
    else if (j.outside) { a = 'Di luar area Hub'; b = 'Kembali ke sekitar pusat kota supaya order masuk.'; }
    else { a = 'Menunggu pesanan'; b = j.slot ? `Slot Hub sampai ${hhmm(j.slot.to)}` : 'Reguler, area bebas'; }
    if (!s) $('task').classList.remove('late'); set('tA', a); set('tB', b); set('tC', c); $('act').hidden = !btn; if (btn) { set('act', btn); $('act').disabled = !info.slow; }
  }
}
