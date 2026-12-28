// Efek layar: celah gelap, pantulan jalan basah, lampu berpendar, kabur saat ngebut, dan warna ala film.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './foto.js';
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const POS = 'uniform sampler2D tD;uniform mat4 iP;vec3 pos(vec2 q){vec2 z=vec2(textureSize(tD,0));q=(floor(q*z)+.5)/z;vec4 p=iP*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return p.xyz/p.w;}';
const bahan = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const target = (type = THREE.HalfFloatType, o = {}) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, ...o });
export class Efek {
  constructor(gl) {
    this.gl = gl; this.q = new FullScreenQuad(); const m4 = () => ({ value: new THREE.Matrix4() }), t = () => ({ value: null }), f = (v = 0) => ({ value: v }), v2 = () => ({ value: new THREE.Vector2() });
    this.A = target(THREE.HalfFloatType, { depthBuffer: true, stencilBuffer: true }); this.A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type); this.A.depthTexture.format = THREE.DepthStencilFormat; this.B = target(); this.ao = target(THREE.UnsignedByteType); this.ao2 = target(THREE.UnsignedByteType); this.ss = target(); this.pendar = Array.from({ length: 5 }, () => target());
    this.prev = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.camLama = new THREE.Vector3(1e9, 0, 0);
    // Ambient occlusion: seberapa banyak permukaan lain yang menutup titik ini.
    this.mAO = bahan(`varying vec2 u;uniform vec2 px;uniform float pr;uniform int n;${POS}${IGN}
void main(){if(texture2D(tD,u).r>=1.){gl_FragColor=vec4(1.);return;}vec3 P=pos(u),a=pos(u+vec2(px.x,0.))-P,b=P-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-P,d=P-pos(u-vec2(0.,px.y));
vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float R=1.1,s=0.,f=ign(gl_FragCoord.xy),r=min(.16,R*pr*.5/-P.z),asp=px.x/px.y;
for(int i=0;i<n;i++){float k=(float(i)+f)/float(n),w=k*17.5+f*6.283;vec3 v=pos(u+vec2(cos(w)*asp,sin(w))*r*k)-P;float vv=dot(v,v),g=max(R*R-vv,0.);s+=g*g*g*max((dot(v,N)-.012-.0016*-P.z)/(.012+vv),0.);}
float o=max(0.,1.-s*4.2/(R*R*R*R*R*float(n)));gl_FragColor=vec4(mix(1.,o,smoothstep(130.,60.,-P.z)),clamp(-P.z/200.,0.,1.),0.,1.);}`, { tD: t(), iP: m4(), px: v2(), pr: f(), n: { value: 8 } });
    this.mBlur = bahan(`varying vec2 u;uniform sampler2D tA;uniform vec2 d;void main(){vec2 c=texture2D(tA,u).rg;float s=c.x*1.5,w=1.5;for(int i=-2;i<=2;i++){if(i==0)continue;vec2 q=texture2D(tA,u+d*float(i)).rg;float k=max(0.,1.-abs(q.y-c.y)*60./(.02+c.y*3.));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`, { tA: t(), d: v2() });
    // Pantulan: sinar dari jalan basah ditelusuri di gambar yang sudah jadi.
    this.mSS = bahan(`varying vec2 u;uniform sampler2D tC,uBising;uniform mat4 P,iV,VV;uniform vec3 langit,kam;uniform int n;uniform float uT;${POS}${IGN}
void main(){gl_FragColor=vec4(0.);float al=texture2D(tC,u).a;if(al>.96||texture2D(tD,u).r>=1.)return;float w=1.-al;vec3 p=pos(u),W=(iV*vec4(p,1.)).xyz;if(W.y>.2)return;
vec3 E=normalize(W-kam);vec2 rk=vec2(texture2D(uBising,W.xz*.31+uT*.05).r,texture2D(uBising,W.zx*.27-uT*.04).g)-.5;float kasar=mix(.075,.012,smoothstep(.55,.9,w)),j=ign(gl_FragCoord.xy);
vec3 N=normalize(vec3(rk.x*kasar,1.,rk.y*kasar)+vec3(0.,0.,0.)+E*(j-.5)*kasar*1.4),R=reflect(E,N);R.y=abs(R.y);vec3 r=normalize((VV*vec4(R,0.)).xyz);if(r.z>.35)return;
float F=.03+.97*pow(1.-max(dot(-E,N),0.),4.),s=.25+j*.3,g=pow(150.,1./float(n)),pt=0.;vec2 h=vec2(-1.);bool kena=false;
for(int i=0;i<n;i++){vec3 q=p+r*s;vec4 c=P*vec4(q,1.);vec2 e=c.xy/c.w*.5+.5;if(c.w<=0.||e.x<0.||e.x>1.||e.y<0.||e.y>1.)break;float z=pos(e).z,dz=z-q.z;if(dz>.02&&dz<.6+(s-pt)*1.1){float a=pt,b=s;for(int k=0;k<4;k++){float m=(a+b)*.5;vec3 y=p+r*m;vec4 o=P*vec4(y,1.);vec2 x=o.xy/o.w*.5+.5;if(pos(x).z>y.z)b=m;else a=m;}vec4 o=P*vec4(p+r*b,1.);h=o.xy/o.w*.5+.5;kena=true;break;}pt=s;s=s*g+.12;}
if(!kena)return;vec4 c=texture2D(tC,h);float tepi=smoothstep(0.,.1,h.x)*smoothstep(1.,.9,h.x)*smoothstep(1.,.88,h.y);gl_FragColor=vec4((min(c.rgb,vec3(9.))-langit)*F*w*tepi,1.);}`, { tC: t(), tD: t(), iP: m4(), P: m4(), iV: m4(), VV: m4(), kam: { value: new THREE.Vector3() }, langit: { value: new THREE.Color() }, uBising: U.bising, uT: U.t, n: { value: 16 } });
    this.mGabung = bahan('varying vec2 u;uniform sampler2D tC,tA,tS;uniform float kA,kS;uniform vec2 px;void main(){vec4 c=texture2D(tC,u);if(kA>0.){float a=texture2D(tA,u).r,l=dot(c.rgb,vec3(.3,.6,.1));c.rgb*=mix(1.,a,kA*(1.-.45*smoothstep(.6,2.,l)));}if(kS>0.&&c.a<.98){vec3 s=texture2D(tS,u).rgb*.4+(texture2D(tS,u+vec2(px.x,px.y)).rgb+texture2D(tS,u+vec2(-px.x,-px.y)).rgb+texture2D(tS,u+vec2(-px.x,px.y*2.)).rgb+texture2D(tS,u+vec2(px.x,-px.y*2.)).rgb)*.15;c.rgb=max(c.rgb+s*kS,c.rgb*.25);}gl_FragColor=c;}', { tC: t(), tA: t(), tS: t(), kA: f(), kS: f(), px: v2() });
    this.mTurun = bahan('varying vec2 u;uniform sampler2D tC;uniform vec2 px;uniform float awal,batas;vec3 s(float x,float y){vec3 c=min(texture2D(tC,u+px*vec2(x,y)).rgb,vec3(24.));if(awal>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-batas)/max(l,1e-4)/(1.+l*.25);}return c;}void main(){gl_FragColor=vec4(s(0.,0.)*.25+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.0625,1.);}', { tC: t(), px: v2(), awal: f(), batas: f(1) });
    this.mNaik = bahan('varying vec2 u;uniform sampler2D tC;uniform vec2 px;uniform float k;vec3 s(float x,float y){return texture2D(tC,u+px*vec2(x,y)).rgb;}void main(){gl_FragColor=vec4((s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/16.*k,1.);}', { tC: t(), px: v2(), k: f(1) }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.mAkhir = bahan(`varying vec2 u;uniform sampler2D tC,tP,tD;uniform mat4 iVP,prev;uniform float kP,kM,malam,waktu,asp;uniform int n;${IGN}
void main(){vec4 c=texture2D(tC,u);vec3 col=c.rgb;
if(kM>0.&&c.a<1.5){vec4 W=iVP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);W/=W.w;vec4 q=prev*W;vec2 v=(u-(q.xy/q.w*.5+.5))*kM;float L=length(v);v*=min(1.,.045/max(L,1e-5));if(L>.0012){float j=ign(gl_FragCoord.xy),w=1.;for(int i=0;i<n;i++){vec4 s=texture2D(tC,u-v*((float(i)+j)/float(n)-.35));float k=s.a<1.5?1.:0.;col+=min(s.rgb,vec3(12.))*k;w+=k;}col/=w;}}
col+=texture2D(tP,u).rgb*kP;gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
vec3 g=sqrt(clamp(gl_FragColor.rgb,0.,1.));float l=dot(g,vec3(.3,.59,.11));
g=mix(g,g*g*(3.-2.*g),.32);g+=(vec3(-.018,.006,.03)*(1.+.7*malam)*pow(1.-l,2.)+vec3(.03,.012,-.03)*l*l);g=mix(vec3(dot(g,vec3(.3,.59,.11))),g,1.1-.04*malam);
vec2 e=(u-.5)*vec2(min(asp,1.6)/1.6*1.1,1.);g*=1.-.44*pow(dot(e,e)*1.75,1.3);g+=(fract(sin(dot(gl_FragCoord.xy+waktu*61.7,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
gl_FragColor=vec4(max(g*g,0.),1.);
#include <colorspace_fragment>
}`, { tC: t(), tP: t(), tD: t(), iVP: m4(), prev: m4(), kP: f(.3), kM: f(), malam: f(), waktu: f(), asp: f(1), n: { value: 6 } }, { toneMapped: true });
  }
  // set: { ao, ss, sskala, kabur, halus } dari setelan.js.
  atur(s) { this.s = s; if (this.A.samples !== s.halus) { this.A.samples = s.halus; this.A.dispose(); } this.ukur(this.w, this.h); }
  ukur(w, h) { this.w = w; this.h = h; if (!w || !this.s) return; const s = (t, a, b) => t.setSize(Math.max(2, Math.round(a)), Math.max(2, Math.round(b))), k = this.s.sskala; s(this.A, w, h); s(this.B, w, h); s(this.ao, w / 2, h / 2); s(this.ao2, w / 2, h / 2); s(this.ss, w * k, h * k); this.pendar.forEach((t, i) => s(t, w / 2 ** (i + 1), h / 2 ** (i + 1))); }
  #lukis(m, to) { this.q.material = m; this.gl.setRenderTarget(to); this.q.render(this.gl); }
  gambar(scene, cam, dt, { malam, pendar, langit, kabur }) {
    const { gl, s, A } = this, kosong = gl.autoClear; gl.setRenderTarget(A); gl.clear(); gl.render(scene, cam); gl.autoClear = false; let C = A; const D = A.depthTexture, iP = cam.projectionMatrixInverse;
    if (s.ao) { const m = this.mAO.uniforms; m.tD.value = D; m.iP.value = iP; m.px.value.set(1 / this.ao.width, 1 / this.ao.height); m.pr.value = cam.projectionMatrix.elements[5]; m.n.value = s.ao; this.#lukis(this.mAO, this.ao); const b = this.mBlur.uniforms; b.tA.value = this.ao.texture; b.d.value.set(1 / this.ao.width, 0); this.#lukis(this.mBlur, this.ao2); b.tA.value = this.ao2.texture; b.d.value.set(0, 1 / this.ao.height); this.#lukis(this.mBlur, this.ao); }
    const pantul = s.ss && U.basah.value > 0; if (pantul) { const m = this.mSS.uniforms; m.tC.value = A.texture; m.tD.value = D; m.iP.value = iP; m.P.value = cam.projectionMatrix; m.iV.value = cam.matrixWorld; m.VV.value = cam.matrixWorldInverse; m.kam.value.copy(cam.position); m.langit.value.copy(langit); m.n.value = s.ss; this.#lukis(this.mSS, this.ss); }
    if (s.ao || pantul) { const m = this.mGabung.uniforms; m.tC.value = A.texture; m.tA.value = this.ao.texture; m.tS.value = this.ss.texture; m.kA.value = s.ao ? 1 : 0; m.kS.value = pantul ? 1 : 0; m.px.value.set(1 / this.ss.width, 1 / this.ss.height); this.#lukis(this.mGabung, this.B); C = this.B; }
    let src = C; const d = this.mTurun.uniforms, e = this.mNaik.uniforms; d.awal.value = 1; d.batas.value = 1.15 - .45 * malam; for (const t of this.pendar) { d.tC.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); this.#lukis(this.mTurun, t); d.awal.value = 0; src = t; } for (let i = 4; i > 0; i--) { const a = this.pendar[i]; e.tC.value = a.texture; e.px.value.set(1 / a.width, 1 / a.height); e.k.value = .85; this.#lukis(this.mNaik, this.pendar[i - 1]); }
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const m = this.mAkhir.uniforms, lompat = this.camLama.distanceTo(cam.position) > 6; m.tC.value = C.texture; m.tP.value = this.pendar[0].texture; m.tD.value = D; m.iVP.value.copy(this.vp).invert(); m.prev.value.copy(lompat ? this.vp : this.prev); m.kP.value = pendar; m.kM.value = kabur && s.kabur && !lompat ? Math.min(2, .0135 / Math.max(.004, dt)) : 0; m.n.value = s.kabur || 1; m.malam.value = malam; m.waktu.value = performance.now() / 1000 % 10; m.asp.value = this.w / this.h; this.#lukis(this.mAkhir, null); this.prev.copy(this.vp); this.camLama.copy(cam.position); gl.autoClear = kosong;
  }
}
// Bayangan bertepi lembut: titik contoh disebar melingkar, dan makin jauh dari bendanya makin kabur.
{ const K = THREE.ShaderChunk, a = K.shadowmap_pars_fragment, i = a.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), j = a.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i);
  if (i > 0 && j > i) K.shadowmap_pars_fragment = a.slice(0, i) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,rd=shadowRadius/shadowMapSize.x;int nS=6;
			if(shadowRadius>4.){nS=int(shadowRadius*2.);float bz=0.,bn=0.,rb=9./1024.;for(int i=0;i<7;i++){float r=sqrt((float(i)+.5)/7.)*rb,t=float(i)*2.39996+jt;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r));if(z<shadowCoord.z){bz+=z;bn++;}}rd=bn>0.?clamp((shadowCoord.z-bz/bn)*.11,1.2/shadowMapSize.x,rb):1./shadowMapSize.x;}
			float sh=0.;for(int i=0;i<nS;i++){float r=sqrt((float(i)+.5)/float(nS))*rd,t=float(i)*2.39996+jt;sh+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r,shadowCoord.z);}shadow=sh/float(nS);
		` + a.slice(j); }
