// Permukaan dari foto asli: warna, butiran (normal map), dan kasar-mengilap (roughness map), ditempel menurut posisi di dunia.
import * as THREE from 'three';
// nama: [warna sebelum foto selesai dimuat, ukuran ubin dalam meter]
const DAFTAR = { aspal: ['#56555a', 4.2], trotoar: ['#94867e', 2.6], rumput: ['#4c5c36', 5], plester: ['#808080', 3.2], genteng: ['#808080', 2.4], beton: ['#808080', 3], kulit: ['#5d4c3e', 1.4] };
const satu = (r, g, b, a = 255, srgb) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// Bising yang bisa diulang, dipakai untuk genangan, noda, dan riak air. Kanal r, g, b punya pola berbeda.
const N = 256, bising = new Uint8Array(N * N * 4);
{ let s = 7; const acak = () => (s = (s * 16807) % 2147483647) / 2147483647, K = [4, 8, 16, 32, 64], kisi = K.map(k => Float32Array.from({ length: k * k * 3 }, acak)), h = t => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 3; c++) { let v = 0, w = .52; K.forEach((k, o) => { const u = x / N * k, q = y / N * k, i = u | 0, j = q | 0, f = h(u - i), g = h(q - j), a = kisi[o], at = (m, n) => a[((n % k) * k + m % k) * 3 + c]; v += w * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g); w *= .5; }); bising[(y * N + x) * 4 + c] = Math.max(0, Math.min(255, (v - .5) * 1.7 * 255 + 128)); bising[(y * N + x) * 4 + 3] = 255; } }
const texBising = new THREE.DataTexture(bising, N, N); texBising.wrapS = texBising.wrapT = THREE.RepeatWrapping; texBising.magFilter = THREE.LinearFilter; texBising.minFilter = THREE.LinearMipmapLinearFilter; texBising.generateMipmaps = true; texBising.needsUpdate = true;
// Gugus daun sederhana, dipakai sampai foto daun selesai dimuat.
function daunSementara() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 2; k++) for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 50; g.fillStyle = `hsl(${88 + r() * 24},${34 + r() * 16}%,${20 + r() * 20}%)`; g.beginPath(); g.ellipse(64 + k * 128 + Math.cos(a) * d, 64 + Math.sin(a) * d, 9, 4, r() * 3.14, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const U = { basah: { value: 0 }, butir: { value: 1 }, tandai: { value: 1 }, bising: { value: texBising }, t: { value: 0 }, sinar: { value: new THREE.Color() }, daun: { value: daunSementara() } };
export const foto = {}; for (const [k, [hex]] of Object.entries(DAFTAR)) { const c = new THREE.Color(hex).convertLinearToSRGB(); foto[k] = { a: { value: satu(c.r * 255, c.g * 255, c.b * 255, 255, true) }, n: { value: satu(128, 128, 200) } }; }
const baca = (x, z, c) => { const u = ((x % 1) + 1) % 1 * N - .5, v = ((z % 1) + 1) % 1 * N - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, at = (m, n) => bising[(((n + N) % N) * N + (m + N) % N) * 4 + c] / 255; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };
// Basahnya aspal di satu titik, 0 kering sampai 1 genangan. Rumusnya sama dengan yang di GLSL.
const halus = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function genangan(x, z) { const b = U.basah.value; if (b <= 0) return 0; const q = baca(x * .021, z * .021, 0) * .65 + baca(x * .083 + .37, z * .083 + .37, 1) * .35; return halus(.8 - b * .36, .87 - b * .36, q); }
const BASAH = `
uniform float uBasah;uniform sampler2D uBising;
vec2 basahDi(vec2 p,float b,float celah){if(uBasah<=0.)return vec2(0.);float q=b*.65+texture2D(uBising,p*.083+.37).g*.35;float g=smoothstep(.8-uBasah*.36,.87-uBasah*.36,q+celah*.05);return vec2(max(g,smoothstep(.74-uBasah*.55,.95-uBasah*.5,q+celah*.12)*min(1.,uBasah*1.25)),g);}`;
/* Menempelkan foto pada MeshStandardMaterial.
   mode 'datar': lantai, menurut x dan z. mode 'tegak': tembok dan atap, menurut arah permukaannya.
   kali: warna foto dikalikan ke warna asli (foto abu-abu, rata-rata .5). basah: ikut basah dan memantul. atap: genteng di bidang miring, beton di bidang datar. mode 'uv': memakai uv modelnya sendiri. */
export function lapis(mat, nama, { mode = 'datar', kali = false, basah = 0, kuat = 1, skala = DAFTAR[nama][1], atap = false, air = false } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { fA: foto[nama].a, fN: foto[nama].n, uButir: U.butir, uBasah: U.basah, uBising: U.bising, uT: U.t, uTandai: U.tandai }); if (atap) Object.assign(s.uniforms, { fA2: foto.beton.a, fN2: foto.beton.n });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw;varying vec3 vNw;varying vec2 vUf;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 m=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;m=mat3(instanceMatrix)*m;\n#endif\nvPw=(modelMatrix*q).xyz;vNw=mat3(modelMatrix)*m;vUf=uv;}');
    const sumbu = mode === 'datar' ? 'vec3 nG=vec3(0.,1.,0.),tG=vec3(1.,0.,0.),bG=vec3(0.,0.,1.);' : 'vec3 nG=normalize(vNw);if(!gl_FrontFacing)nG=-nG;vec3 tG=abs(nG.y)>.94?vec3(1.,0.,0.):normalize(vec3(nG.z,0.,-nG.x)),bG=abs(nG.y)>.94?vec3(0.,0.,1.):cross(nG,tG);';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPw;varying vec3 vNw;varying vec2 vUf;uniform sampler2D fA,fN${atap ? ',fA2,fN2' : ''};uniform float uButir,uT,uTandai;${BASAH}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
${sumbu}vec2 uF=${mode === 'uv' ? 'vUf' : 'vec2(dot(vPw,tG),dot(vPw,bG))'}/${skala.toFixed(2)};vec3 fc,fn=vec3(.5,.5,.8);
${atap ? 'if(nG.y>.94){fc=texture2D(fA2,uF*.8).rgb;if(uButir>0.)fn=texture2D(fN2,uF*.8).rgb;}else{fc=texture2D(fA,uF).rgb;if(uButir>0.)fn=texture2D(fN,uF).rgb;}' : 'fc=texture2D(fA,uF).rgb;if(uButir>0.)fn=texture2D(fN,uF).rgb;'}
vec4 bz=texture2D(uBising,${mode === 'datar' ? 'vPw.xz*.021' : 'uF*.13'});float noda=bz.b;
diffuseColor.rgb*=fc*${kali ? '2.' : '1.'}*(.78+.44*noda);vec2 bs=vec2(0.);
${basah ? `bs=basahDi(vPw.xz,bz.r,1.-dot(fc,vec3(1.)))*${basah.toFixed(2)};diffuseColor.rgb*=1.-.52*bs.x;` : ''}${air ? 'bs=vec2(1.);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if(uButir>0.)roughnessFactor=clamp(roughnessFactor*(.35+.9*fn.b),.05,1.);${basah || air ? 'roughnessFactor=mix(roughnessFactor,mix(.4,.045,bs.y),bs.x);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec2 q=(fn.rg*2.-1.)*uButir*${kuat.toFixed(2)}*(1.-.94*bs.y);${air ? 'q=vec2(texture2D(uBising,vPw.xz*.16+uT*.02).r-texture2D(uBising,vPw.zx*.13-uT*.016).g,texture2D(uBising,vPw.xz*.19-uT*.018).g-.5)*.16;' : basah ? 'if(bs.y>.01)q+=bs.y*(vec2(textureLod(uBising,vPw.xz*.31+uT*.05,0.).r,textureLod(uBising,vPw.zx*.27-uT*.04,0.).g)-.5)*.018;' : ''}normal=normalize(mat3(viewMatrix)*normalize(tG*q.x+bG*q.y+nG*sqrt(max(.04,1.-dot(q,q)))));}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>${basah || air ? '\ngl_FragColor.a=1.-uTandai*.95*max(bs.y,bs.x*.55);' : ''}`); // alfa di bawah 1: bagian yang memantul, dibaca efek.js. Tanpa efek layar alfanya tetap 1.
  };
  mat.customProgramCacheKey = () => [nama, mode, kali, basah, kuat, skala, atap, air].join(); return mat;
}
// Cahaya yang ditambahkan ke layar tanpa mengubah kanal alfa.
export const tambah = o => ({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
/* Daun: kartu berfoto yang tembus cahaya. Sisi yang membelakangi matahari ikut terang oleh cahaya yang menembus helai daun. */
export function bahanDaun() {
  const m = new THREE.MeshStandardMaterial({ map: U.daun.value, vertexColors: true, roughness: .62, alphaTest: .42, side: THREE.DoubleSide, envMapIntensity: .8 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{vec3 o=instanceMatrix[3].xyz;float a=uT*1.3+o.x*.31+o.z*.17,k=max(0.,position.y-2.)*.012;transformed.xz+=vec2(sin(a),cos(a*.83))*k*(1.+.6*sin(uT*3.1+position.x*2.+o.z));}
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=1.+max(0.,textureQueryLod_(vMapUv))*.22;')
      .replace('#include <common>', '#include <common>\nfloat textureQueryLod_(vec2 u){vec2 a=dFdx(u)*512.,b=dFdy(u)*512.;return .5*log2(max(dot(a,a),dot(b,b)));}')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;') // normal membulat mengikuti tajuk, tidak dibalik di sisi belakang
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90=.06;') // helai daun tidak mengilap di tepi tajuk
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Daun(const in IncidentLight L,const in vec3 P,const in vec3 n,const in vec3 V,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){RE_Direct_Physical(L,P,n,V,cn,m,r);float t=.35*saturate(dot(-n,L.direction))+.65*pow(saturate(dot(-V,L.direction)),3.)+.1;r.directDiffuse+=t*L.color*m.diffuseColor*vec3(.95,1.15,.35)*.62;}
#undef RE_Direct
#define RE_Direct RE_Daun`);
  }; return m;
}
// Motor pemain dan kendaraan lain ditandai alfa 2, supaya tidak ikut kabur saat ngebut.
const tanda = new Map();
export function tandai(akar) { akar.traverse(o => { if (!o.isMesh || o.material.transparent) return; if (!tanda.has(o.material)) { const m = o.material.clone(), lama = o.material.onBeforeCompile; m.onBeforeCompile = (s, r) => { lama?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=2.;'); }; m.customProgramCacheKey = () => 'pemain' + lama; tanda.set(o.material, m); } o.material = tanda.get(o.material); }); }
// Memuat foto setelah game jalan; permukaan memakai warna polos dulu.
export function muatFoto(besar, tajam) {
  const L = new THREE.TextureLoader(), akh = besar ? 'b' : 's', pasang = (u, url, srgb, ulang = true) => L.loadAsync(url).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (ulang) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = tajam; const lama = u.value; u.value = t; lama.dispose(); return t; }).catch(() => {});
  return Promise.all([...Object.keys(DAFTAR).flatMap(k => [pasang(foto[k].a, `foto/${k}-${akh}.jpg`, true), pasang(foto[k].n, `foto/${k}-n${akh}.jpg`, false)]), pasang(U.daun, 'foto/daun.webp', true, false)]);
}
