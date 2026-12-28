// Suara mesin dan klakson dibuat langsung, tanpa berkas audio.
export class Sound {
  vol = { utama: .8, mesin: 1, efek: 1 };
  start() {
    if (this.ctx) return; try {
      const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.connect(c.destination); this.fx = c.createGain(); this.fx.connect(this.out); this.atur();
      this.eng = c.createOscillator(); this.eng.type = 'sawtooth'; this.sub = c.createOscillator(); this.sub.type = 'square';
      this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.g = c.createGain(); this.g.gain.value = 0;
      this.eng.connect(this.f); this.sub.connect(this.f); this.f.connect(this.g).connect(this.out); this.eng.start(); this.sub.start();
    } catch { this.ctx = null; }
  }
  engine(v, gas) { if (!this.ctx) return; const t = this.ctx.currentTime, f = 42 + Math.abs(v) * 5.2 + (gas ? 14 : 0); this.eng.frequency.setTargetAtTime(f, t, .08); this.sub.frequency.setTargetAtTime(f / 2, t, .08); this.f.frequency.setTargetAtTime(240 + f * 4, t, .1); this.g.gain.setTargetAtTime((gas ? .13 : .07) * this.vol.mesin, t, .1); }
  beep(freqs, len, vol = .16, type = 'square') { if (!this.ctx) return; const t = this.ctx.currentTime; for (const q of freqs) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = q; g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + len, .03); o.connect(g).connect(this.fx); o.start(t); o.stop(t + len + .25); } }
  horn() { this.beep([415, 523], .22, .12); }
  carHorn() { this.beep([349, 440], .3, .045, 'sawtooth'); }
  peluit() { this.beep([2250, 2380], .28, .05, 'square'); }
  thud(s) { this.beep([70], .08, Math.min(.5, s * .06), 'triangle'); }
  // Volume 0 sampai 1. Tanpa isian: pasang lagi nilai terakhir.
  atur(v = this.vol) { this.vol = v; if (!this.ctx) return; this.out.gain.value = v.utama * .625; this.fx.gain.value = v.efek; }
  pause(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
}
