// Langit, matahari, bulan, dan cahaya kota menurut jam asli.
import * as THREE from 'three';
const lin = h => new THREE.Color(h), rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b), HALUS = 'float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}';
// Palet per ketinggian matahari (derajat): puncak langit, kaki langit, pendar kota, kabut, cahaya.
const P = [
  [-14, { atas: rgb(.006, .007, .024), kaki: rgb(.03, .021, .052), pendar: rgb(.12, .055, .03), kabut: lin('#1b1730'), awan: lin('#1a1730'), hs: lin('#7f86c8'), hg: lin('#5a3f34'), sinar: lin('#9fb0ff') }, { hi: .7, si: .8, exp: 1.25, bloom: .42, env: 1, malam: 1, tutup: .25 }],
  [-6, { atas: lin('#1a2150'), kaki: lin('#5b3f6c'), pendar: rgb(.3, .11, .04), kabut: lin('#43365a'), awan: lin('#5a3f64'), hs: lin('#8d8cc8'), hg: lin('#5f463c'), sinar: lin('#a9a8e8') }, { hi: .6, si: .4, exp: 1.2, bloom: .36, env: 1, malam: .95, tutup: .45 }],
  [0, { atas: lin('#4560a4'), kaki: lin('#dd9a78'), pendar: rgb(.32, .12, .03), kabut: lin('#a98284'), awan: lin('#e88a68'), hs: lin('#c3b0cc'), hg: lin('#6d5042'), sinar: lin('#ff9558') }, { hi: .45, si: 1, exp: 1.1, bloom: .24, env: 1, malam: .55, tutup: .55 }],
  [9, { atas: lin('#4a86cc'), kaki: lin('#e6cba6'), pendar: rgb(.1, .05, .01), kabut: lin('#cdbba4'), awan: lin('#fff0dc'), hs: lin('#ccd6ea'), hg: lin('#8a7660'), sinar: lin('#ffcb8c') }, { hi: .35, si: 3, exp: .96, bloom: .1, env: 1, malam: .04, tutup: .6 }],
  [30, { atas: lin('#3f8ad8'), kaki: lin('#bfdcee'), pendar: rgb(0, 0, 0), kabut: lin('#b9d2e0'), awan: lin('#ffffff'), hs: lin('#d8e8ff'), hg: lin('#93897a'), sinar: lin('#fff2dc') }, { hi: .3, si: 3.6, exp: .88, bloom: .05, env: 1, malam: 0, tutup: .6 }],
];
export class Sky {
  constructor(scene, gl, radius) {
    this.scene = scene; this.gl = gl; this.radius = radius; const c = () => ({ value: new THREE.Color() }), v = () => ({ value: new THREE.Vector3(0, 1, 0) }), f = () => ({ value: 0 });
    this.u = { atas: c(), kaki: c(), pendar: c(), awan: c(), sinar: c(), arah: v(), malam: f(), tutup: f(), t: f(), el: f(), berawan: { value: 1 }, L0: { value: null }, L1: { value: null }, kunci: { value: new THREE.Vector4(1, 1, 0, 0) }, putar: { value: new THREE.Vector2() }, tinggi: { value: new THREE.Vector4(.5, .5, .5, .5) } };
    this.pm = new THREE.PMREMGenerator(gl); this.cahaya = new THREE.Color(); this.kaki = new THREE.Color();
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform vec3 atas,kaki,pendar,awan,sinar,arah;uniform float malam,tutup,t,el,berawan;uniform sampler2D L0,L1;uniform vec4 kunci;uniform vec2 putar;uniform vec4 tinggi;vec3 fl(sampler2D s,vec3 d,float r,vec2 g){float v=asin(clamp(d.y,0.,1.))*.63661977;v=v<g.x?v*g.y/g.x:1.-(1.-v)*(1.-g.y)/(1.-g.x);vec3 e=textureLod(s,vec2(fract(atan(d.x,-d.z)*.15915494+r),v),0.).rgb;e*=e;return e/(1.02-e);}float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}${HALUS}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(kaki,atas,smoothstep(0.,.6,pow(y,.8)));c+=pendar*exp(-y*9.);
float sd=max(dot(d,arah),0.),siang=1.-malam;c+=sinar*(.5*pow(sd,6.)*exp(-y*3.)*smoothstep(-9.,1.,el)*(1.-smoothstep(12.,34.,el))+.22*pow(sd,40.)*smoothstep(-6.,2.,el));
if(malam>.02){vec2 a=vec2(atan(d.x,d.z)*160.,d.y*170.),g=floor(a);float s=step(.998,h(g))*(1.-smoothstep(.05,.45,length(fract(a)-.5)))*smoothstep(.12,.5,d.y);c+=s*.35*h(g+3.)*malam*malam;float m=dot(d,normalize(vec3(-.5,.55,-.6)));c+=(vec3(.9,.88,.75)*smoothstep(.9991,.9994,m)+vec3(.10,.10,.14)*pow(max(m,0.),90.))*malam*malam;}
float ft=kunci.w;c+=sinar*3.*smoothstep(.9994,.9998,sd)*smoothstep(-1.5,.5,el);
if(d.y>.02&&berawan>.5&&ft<.99){vec2 q=d.xz/(d.y+.16)*1.5+vec2(t*.006,t*.002);float n=n2(q)*.55+n2(q*2.3+7.)*.28+n2(q*5.1+3.)*.17;float k=smoothstep(1.02-tutup,1.3-tutup,n)*smoothstep(.02,.22,d.y);c=mix(c,awan*(.82+.18*n),k*.85);}
if(ft>0.){vec3 f=mix(fl(L0,d,putar.x,tinggi.xy)*kunci.x,fl(L1,d,putar.y,tinggi.zw)*kunci.y,kunci.z);f+=vec3(.9,.88,.75)*smoothstep(.9991,.9994,dot(d,normalize(vec3(-.5,.55,-.6))))*malam*malam;c=mix(c,f+pendar*exp(-y*9.)*malam,ft);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.mesh.renderOrder = 9; scene.add(this.mesh);
    this.kabut = new THREE.Color(); scene.background = this.kabut; scene.fog = new THREE.Fog(this.kabut, 1, 2); this.jarak(radius);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); this.sun = new THREE.DirectionalLight('#fff', 1); 
    Object.assign(this.sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 }); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .06; scene.add(this.hemi, this.sun, this.sun.target); this.dir = new THREE.Vector3(-.63, .43, -.38); this.malam = 1; this.bloom = .42;
  }
  // Ukuran peta bayangan; 0 berarti tanpa bayangan.
  bayang(n, lembut) { const s = this.sun; s.shadow.radius = lembut; const w = n > 2048 ? 85 : 60; s.castShadow = n > 0; Object.assign(s.shadow.camera, { left: -w, right: w, top: w, bottom: -w }); s.shadow.camera.updateProjectionMatrix(); if (n && s.shadow.mapSize.x !== n) { s.shadow.mapSize.setScalar(n); s.shadow.map?.dispose(); s.shadow.map = null; } }
  jarak(r) { this.radius = r; const cerah = 1 - (this.malam ?? 1); this.scene.fog.near = r * (.12 + .23 * cerah); this.scene.fog.far = r * .97; }
  // s: hasil sun() dari clock.js.
  set(s) {
    const el = s.el; let i = 0; while (i < P.length - 2 && el > P[i + 1][0]) i++; const [e0, a, x] = P[i], [e1, b, y] = P[i + 1], k = Math.max(0, Math.min(1, (el - e0) / (e1 - e0))), C = (q, to) => to.copy(a[q]).lerp(b[q], k), N = q => x[q] + (y[q] - x[q]) * k;
    for (const q of ['atas', 'kaki', 'pendar', 'awan', 'sinar']) C(q, this.u[q].value); C('kabut', this.kabut); this.scene.fog.color.copy(this.kabut); C('hs', this.hemi.color); C('hg', this.hemi.groundColor); C('sinar', this.sun.color); this.hemi.intensity = N('hi'); this.gl.toneMappingExposure = N('exp'); this.scene.environmentIntensity = N('env'); this.bloom = N('bloom'); this.malam = this.u.malam.value = N('malam'); this.u.tutup.value = N('tutup'); this.u.el.value = el; this.u.arah.value.set(s.x, s.y, s.z);
    // Cahaya utama berganti dari matahari ke bulan saat hari sudah gelap, ketika keduanya redup.
    const hari = el > -5; this.sun.intensity = N('si') * (hari ? Math.min(1, Math.max(.25, (el + 5) / 7)) : Math.min(1, Math.max(.25, (-5 - el) / 5))); if (hari) { const m = Math.hypot(s.x, s.z) || 1, y = Math.max(s.y, .2), r = Math.sqrt(1 - y * y); this.dir.set(s.x / m * r, y, s.z / m * r); } else this.dir.set(-.63, .43, -.38).normalize(); this.#foto(s); this.cahaya.copy(this.sun.color).multiplyScalar(this.sun.intensity * .16).add(this.C.copy(this.kaki).multiplyScalar(.55)); this.jarak(this.radius);
  }
  C = new THREE.Color();
  // Foto langit (HDRI) per ketinggian matahari. data: foto/langit.json, dibuat oleh tools/langit.py.
  async muat(besar) {
    if (this.besar === besar) return; this.besar = besar; this.tex = {}; this.minta = {}; try { this.data ||= await fetch('foto/langit.json').then(r => r.ok ? r.json() : null); } catch {} if (!this.data) return; for (const k of this.data) k.px ||= Float32Array.from(Uint8Array.from(atob(k.hdr), c => c.charCodeAt(0)), v => v); if (this.akhir) this.set(this.akhir);
  }
  #ambil(k) { if (this.tex[k.nama]) return this.tex[k.nama]; if (!this.minta[k.nama]) { const m = this.minta; m[k.nama] = 1; new THREE.TextureLoader().loadAsync(`foto/langit-${k.nama}-${this.besar ? 'b' : 's'}.jpg`).then(t => { if (m !== this.minta) return t.dispose(); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; this.tex[k.nama] = t; if (this.akhir) this.set(this.akhir); }).catch(() => {}); } return null; }
  #foto(s) {
    this.akhir = s; this.kaki.copy(this.kabut); const D = this.data; if (!this.u.kunci.value.w && this.elv !== Math.round(s.el)) { this.elv = Math.round(s.el); this.lingkung(null, s); } if (!D) return; let i = 0; while (i < D.length - 2 && s.el > D[i + 1].el) i++; const a = D[i], b = D[i + 1], k = Math.max(0, Math.min(1, (s.el - a.el) / (b.el - a.el))), A = this.#ambil(a), B = this.#ambil(b); this.lengkap = !!(A && B); if (!A || !B) return;
    const az = Math.atan2(s.x, -s.z) / (Math.PI * 2), u = this.u; u.L0.value = A; u.L1.value = B; u.putar.value.set(a.az - az, b.az - az); u.kunci.value.set(a.gain, b.gain, k, 1); { const h = q => q.el < 5 || s.el < 5 ? [.5, .5] : [Math.min(80, Math.max(7, s.el)) / 90, Math.max(7, q.foto) / 90]; u.tinggi.value.set(...h(a), ...h(b)); } // foto diregangkan supaya mataharinya setinggi matahari di game
    this.kabut.setRGB(...[0, 1, 2].map(c => a.kaki[c] * a.gain * (1 - k) + b.kaki[c] * b.gain * k)).lerp(this.C.copy(this.u.pendar.value).multiplyScalar(.5).add(this.kabut), .35 * this.malam); this.scene.fog.color.copy(this.kabut); this.kaki.copy(this.kabut);
    const tanda = `${a.nama}${b.nama}${k.toFixed(1)}${Math.round(az * 90)}`; if (tanda !== this.tanda) { this.tanda = tanda; this.lingkung({ a, b, k, az }, s); }
  }
  // Cahaya sekitar: dari foto langit bila sudah ada, kalau belum dari warna langit buatan. Bagian bawah memantulkan warna jalan dan rumput.
  lingkung(f, s) {
    const W = 128, H = 64, d = new Float32Array(W * H * 4), c = [0, 0, 0], rata = [0, 0, 0]; let n = 0; const pt = this.u.pendar.value.toArray(), at = this.u.atas.value.toArray(), kk = this.u.kaki.value.toArray(), baca = (q, x, y, o) => { const i = (y * W + ((Math.round(x) % W) + W) % W) * 4, e = 2 ** (q.px[i + 3] - 136); for (let j = 0; j < 3; j++) c[j] += q.px[i + j] * e * o; };
    for (let y = 0; y < H / 2; y++) { const el = (y + .5) / (H / 2) * Math.PI / 2; for (let x = 0; x < W; x++) { c[0] = c[1] = c[2] = 0; if (f) { const g = (x + .5) / W - .25; baca(f.a, (g + f.a.az - f.az) * W, y, f.a.gain * (1 - f.k)); baca(f.b, (g + f.b.az - f.az) * W, y, f.b.gain * f.k); for (let j = 0; j < 3; j++) c[j] += pt[j] * Math.exp(-Math.sin(el) * 6) * this.malam * 1.4; } else { const m = Math.min(1, Math.sin(el) ** .8 / .6); for (let j = 0; j < 3; j++) c[j] = kk[j] + (at[j] - kk[j]) * m + pt[j] * Math.exp(-Math.sin(el) * 6); } const o = Math.sin(el) * Math.cos(el); for (let j = 0; j < 3; j++) { rata[j] += c[j] * o; d[((H / 2 + y) * W + x) * 4 + j] = c[j]; } d[((H / 2 + y) * W + x) * 4 + 3] = 1; n += o; } }
    const mata = Math.max(0, s.y) * this.sun.intensity * .32; for (let y = 0; y < H / 2; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; for (let j = 0; j < 3; j++) d[i + j] = (rata[j] / n + mata * this.sun.color.toArray()[j]) * [.23, .22, .18][j]; d[i + 3] = 1; }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; const r = this.pm.fromEquirectangular(t); t.dispose(); this.env?.dispose(); this.env = r; this.scene.environment = r.texture;
  }
  follow(cam, x, z, t) { this.mesh.position.copy(cam); this.u.t.value = t; { // digeser per texel supaya tepi bayangan tidak bergetar
      const c = this.sun.shadow.camera, k = (c.right - c.left) / this.sun.shadow.mapSize.x, R = this.R ||= new THREE.Vector3(), S = this.S ||= new THREE.Vector3(), p = this.T ||= new THREE.Vector3(); R.set(0, 1, 0).cross(this.dir).normalize(); S.crossVectors(this.dir, R); p.set(x, 0, z); const a = p.dot(R), b = p.dot(S); p.addScaledVector(R, Math.round(a / k) * k - a).addScaledVector(S, Math.round(b / k) * k - b); this.sun.target.position.copy(p); }
    this.sun.position.copy(this.dir).multiplyScalar(125).add(this.sun.target.position); }
}
