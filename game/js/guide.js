// Penunjuk di dunia 3D: garis rute di aspal, tiang tujuan, dan orang yang menunggu.
import * as THREE from 'three';
import { build } from './models.js';
import { tambah } from './foto.js';
export class Guide {
  constructor(scene) {
    this.scene = scene; this.line = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#d4ee3f', transparent: true, opacity: .5, depthWrite: false })); this.line.renderOrder = 9; this.line.frustumCulled = false; this.line.visible = false; scene.add(this.line);
    const mk = (hex, who) => { const c = new THREE.Color(hex), G = new THREE.Group(), glow = o => new THREE.MeshBasicMaterial(tambah({ color: c, opacity: o, side: THREE.DoubleSide }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.8, 40).rotateX(-Math.PI / 2), glow(.9)); ring.position.y = .06; const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 26, 20, 1, true), glow(.05)); beam.position.y = 13;
      const pin = new THREE.Mesh(new THREE.OctahedronGeometry(.7), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.7) })); pin.name = 'pin'; pin.scale.y = 1.5; G.add(ring, beam, pin); const p = build(who, false); p.position.set(0, 0, 0); p.name = 'orang'; G.add(p); G.visible = false; scene.add(G); return G; };
    this.mark = { ambil: mk('#ff5a36', 'orang1'), antar: mk('#2ad8b8', 'orang2') };
  }
  pakai = true; // garis rute bisa dimatikan di pengaturan
  route(pts) {
    this.line.visible = !!pts && this.pakai; if (!this.line.visible) return; const p = [], ix = []; let run = 0;
    for (let i = 0; i + 1 < pts.length && run < 420; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; run += L; const nx = -(bz - az) / L * .32, nz = (bx - ax) / L * .32, o = p.length / 3; p.push(ax + nx, .03, az + nz, ax - nx, .03, az - nz, bx + nx, .03, bz + nz, bx - nx, .03, bz - nz); ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    this.line.geometry.dispose(); const g = this.line.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  }
  target(s, pos, t) { for (const [k, G] of Object.entries(this.mark)) { G.visible = !!s && s.type === k; if (!G.visible) continue; G.position.set(s.sx, 0, s.sz); const pin = G.getObjectByName('pin'); pin.position.y = 4.4 + Math.sin(t * 2.4) * .25; pin.rotation.y = t * 1.6; const o = G.getObjectByName('orang'), ux = s.sx - s.x, uz = s.sz - s.z, L = Math.hypot(ux, uz) || 1; o.position.set(ux / L * 1.6, 0, uz / L * 1.6); o.rotation.y = Math.atan2(-(pos.x - s.sx), -(pos.z - s.sz)); } }
}
