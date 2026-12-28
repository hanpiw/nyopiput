// Motor matic, driver, dan box Nyoputtt. Modelnya dari mojulo.
import * as THREE from 'three';
import { build, logo } from './models.js';
import { tandai } from './foto.js';

const decal = (w, h, cw, ch, draw) => {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const paint = () => { draw(c.getContext('2d'), cw, ch); t.needsUpdate = true; }; paint(); Promise.all([document.fonts?.load('40px Judul'), document.fonts?.load('700 40px Teks')]).then(paint, () => {});
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissiveMap: t, emissive: '#fff', emissiveIntensity: .22 }));
};
export function makeBike() {
  const root = new THREE.Group(), lean = new THREE.Group(); root.add(lean); lean.add(build('body'), build('rider'));
  const axis = new THREE.Vector3(0, .9, -.32), fork = new THREE.Group(); fork.position.copy(axis); lean.add(fork);
  const parts = build('fork'); parts.position.copy(axis).negate(); fork.add(parts);
  const rear = build('wheel'), front = build('wheel'); rear.position.set(0, .29, .62); lean.add(rear); front.position.set(0, .29, -.63).sub(axis); fork.add(front);
  // Tulisan di box dan pelat nomor
  const back = decal(.36, .3, 512, 426, (g, w, h) => logo(g, 0, 0, w, h)); back.position.set(0, 1.075, .866); lean.add(back);
  for (const s of [1, -1]) { const m = back.clone(); m.position.set(s * .231, 1.075, .66); m.rotation.y = s * Math.PI / 2; m.scale.x = .9; lean.add(m); }
  const plate = decal(.16, .085, 256, 136, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#17161a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#17161a'; g.textAlign = 'center'; g.font = '700 54px Teks,Arial'; g.fillText('F 2712 TTT', w / 2, h * .5, w * .86); g.font = '500 30px Teks,Arial'; g.fillText('12 · 31', w / 2, h * .85); }); plate.position.set(0, .5, .968); lean.add(plate);
  const stop = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a1f').multiplyScalar(4) })); stop.scale.set(1.5, .7, .6); stop.position.set(0, .72, .94); lean.add(stop);
  const beam = new THREE.SpotLight('#fff0cf', 90, 46, .52, .7, 1.5); beam.position.set(0, .98, -.45); beam.target.position.set(0, .1, -11); fork.add(beam, beam.target); beam.position.sub(axis); beam.target.position.sub(axis);
  tandai(root);
  return { root, beam, pose(v, steer, bank, dt, brake) { rear.rotation.x -= v * dt / .29; front.rotation.x = rear.rotation.x; fork.rotation.y = -steer; lean.rotation.z = -bank; stop.visible = !!brake; } };
}

// Fisika sederhana. heading 0 = utara, searah jarum jam.
export class Rider {
  constructor(map) { this.map = map; this.pos = { x: 0, z: 0 }; this.heading = 0; this.v = 0; this.steer = 0; this.bank = 0; this.here = null; this.bump = 0; this.kena = null; this.peka = 1; }
  place(x, z) { const n = this.map.nearestRoad(x, z), side = n.r.o ? 0 : -n.r.w / 4; // jalan di kiri
    this.heading = n.heading; this.pos.x = n.x + Math.cos(n.heading) * side; this.pos.z = n.z + Math.sin(n.heading) * side; this.v = this.steer = this.bank = 0; }
  step(dt, input) {
    this.here = this.map.road(this.pos.x, this.pos.z);
    const paved = this.here && this.here.d < .3, top = paved ? (this.here.r.w < 2 ? 7 : 22) : 6;
    let a = 0;
    if (input.gas) a += (this.v < 0 ? 9 : 5.2 * Math.max(0, 1 - this.v / top));
    if (input.brake) a -= this.v > .2 ? 9.5 : (this.v > -2 ? 2.5 : 0);
    if (!input.gas) a -= Math.sign(this.v) * Math.min(1.1, Math.abs(this.v) / dt);
    if (this.v > top) a -= (this.v - top) * 2.2;
    this.v += a * dt; if (!input.gas && !input.brake && Math.abs(this.v) < .05) this.v = 0;
    const max = Math.min(.62, 5.4 / Math.max(3, this.v * this.v) * 1.35);
    this.steer += (input.steer * max - this.steer) * Math.min(1, dt * 7 * this.peka);
    const yaw = this.v / 1.35 * Math.tan(this.steer); this.heading += yaw * dt;
    this.bank += (Math.atan(this.v * yaw / 9.8) - this.bank) * Math.min(1, dt * 8);
    const n = Math.max(1, Math.ceil(Math.abs(this.v) * dt / .25)); this.bump = 0; this.kena = null;
    for (let i = 0; i < n; i++) {
      const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
      this.pos.x += fx * this.v * dt / n; this.pos.z += fz * this.v * dt / n;
      const hit = this.map.collide(this.pos, .55) || this.world?.bump(this.pos, .4);
      if (hit?.apa && (!this.kena || hit.baru)) this.kena = { ...hit, v: Math.abs(this.v) };
      if (hit) { const into = -(fx * hit.x + fz * hit.z) * Math.sign(this.v); if (into > .1) { this.bump = Math.max(this.bump, Math.abs(this.v) * into); this.v *= 1 - into * (into > .7 ? 1 : .12); } }
    }
    const [x0, z0, x1, z1] = this.map.bounds;
    const cx = Math.min(x1, Math.max(x0, this.pos.x)), cz = Math.min(z1, Math.max(z0, this.pos.z)); this.edge = cx !== this.pos.x || cz !== this.pos.z;
    if (this.edge) { this.pos.x = cx; this.pos.z = cz; this.v *= .9; }
  }
}
