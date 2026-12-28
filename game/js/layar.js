// Ukuran dan arah layar. Di HP yang tegak (atau rotasinya terkunci), game diputar sendiri supaya tetap bisa dimainkan miring.
// Kode lain memakai layar.w dan layar.h, bukan innerWidth dan innerHeight. Kelas di <html>: sentuh, pendek, sempit, putar.
window.layar = {
  w: innerWidth, h: innerHeight, putar: false, miring: false, sentuh: matchMedia('(pointer:coarse)').matches || matchMedia('(hover:none)').matches,
  get tegak() { return innerHeight > innerWidth; }, // HP sedang dipegang tegak
  ukur() {
    this.putar = this.sentuh && this.miring && this.tegak; [this.w, this.h] = this.putar ? [innerHeight, innerWidth] : [innerWidth, innerHeight];
    const r = document.documentElement, c = r.classList; c.toggle('sentuh', this.sentuh); c.toggle('putar', this.putar); c.toggle('pendek', this.h <= 480 && this.w > this.h); c.toggle('sempit', this.w > this.h ? this.w < 720 : this.h < 640); r.style.setProperty('--w', this.w + 'px'); r.style.setProperty('--h', this.h + 'px');
  },
  atur(v) { this.miring = v; dispatchEvent(new Event('resize')); },
  // Dipanggil dari ketukan: layar penuh dan kunci miring bila browser mengizinkan, kalau tidak game diputar sendiri.
  async mintaMiring() {
    const tunggu = p => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, 700))]);
    try { await tunggu(document.documentElement.requestFullscreen?.()); await tunggu(screen.orientation?.lock?.('landscape')); } catch {}
    this.atur(true);
  },
};
layar.ukur(); addEventListener('resize', () => layar.ukur());
