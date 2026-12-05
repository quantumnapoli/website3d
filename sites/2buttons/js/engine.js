// 2Buttons — Particle Engine e pulsanti fisici.
// Un solo renderer, una sola scena persistente, due livelli:
//   materia  → particelle in pixel CSS (camera ortografica), allineate agli elementi del DOM;
//   oggetti  → pulsanti 3D (camera prospettica) posizionati sopra i loro <button> del DOM.
// Il morphing è nel vertex shader: per ogni particella "from" e "to", un ritardo e un percorso che dipende
// dalla modalità (Precision: percorsi sugli assi; Instinct: flusso di curl noise). Le corrispondenze arrivano
// già coerenti da shapes.fit() (ordinamento di Morton).
import * as THREE from 'three';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);

/* ------------------------------------------------------------------ */
/* Qualità: livello iniziale dal dispositivo, poi misura reale         */
/* ------------------------------------------------------------------ */
export function detectTier() {
  const w = window.innerWidth, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  const save = navigator.connection && navigator.connection.saveData;
  const small = w < 760;
  if (save) return 1;
  if (small) return cores >= 8 && mem >= 4 ? 2 : 1;
  if (cores <= 4 || mem <= 2) return 1;
  return cores >= 8 && w >= 1200 ? 3 : 2;
}
const TIERS = {
  1: { n: 14000, dpr: 1.25, size: 1.7 },
  2: { n: 26000, dpr: 1.5, size: 1.55 },
  3: { n: 40000, dpr: 1.75, size: 1.4 },
};

/* ------------------------------------------------------------------ */
/* Shader della materia                                                */
/* ------------------------------------------------------------------ */
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
// curl 2D di un potenziale di rumore: un flusso senza sorgenti, la materia scorre senza ammassarsi
vec2 curl2(vec3 p){
  float e=.35;
  float a=snoise(p+vec3(0.,e,0.)),b=snoise(p-vec3(0.,e,0.));
  float c=snoise(p+vec3(e,0.,0.)),d=snoise(p-vec3(e,0.,0.));
  return vec2(a-b,-(c-d))/(2.*e);
}
`;

const VERT = /* glsl */`
precision highp float;
attribute vec3 aFrom; attribute vec3 aTo;
attribute vec3 aFromT; attribute vec3 aToT;
attribute vec4 aRnd; attribute float aDelay;
uniform float uTime, uMorph, uSpan, uMode, uDpr, uSize, uScroll, uAlpha, uKeep;
uniform vec4 uEndA; // from: fixed, rot, tilt, fx
uniform vec4 uEndB; // to:   fixed, rot, tilt, fx
uniform vec2 uPivA, uPivB;
uniform float uFlowA, uFlowB;
uniform vec4 uMouse;   // x, y, raggio, attività
uniform float uRepel, uReveal;
uniform vec4 uWave;    // x, y, fronte (px), ampiezza
uniform vec3 uAttract; // x, y, forza
uniform vec2 uShiftL, uShiftR;
uniform float uDisperse;
uniform vec2 uFollow;
uniform vec3 uBlue, uRed;
varying vec3 vCol; varying float vA; varying float vRound;
${NOISE}
vec3 endPos(vec3 p, vec4 e, vec2 piv, float flow){
  vec3 q = p - vec3(piv, 0.);
  if (e.y != 0.) { float c = cos(e.y), s = sin(e.y); q = vec3(c*q.x - s*q.z, q.y, s*q.x + c*q.z); }
  if (e.w > 0.) {
    // campo d'onde (Digital activations): energia che attraversa la griglia, il puntatore la eccita
    float r = length(q.xz);
    q.y += e.w * (sin(r*.035 - uTime*2.2)*14. + snoise(vec3(q.xz*.006, uTime*.25))*22.);
  }
  if (e.z != 0.) { float c = cos(e.z), s = sin(e.z); q = vec3(q.x, c*q.y - s*q.z, s*q.y + c*q.z); }
  if (e.y != 0. || e.z != 0. || e.w > 0.) { float k = 900. / (900. - q.z); q.xy *= k; }
  vec3 o = q + vec3(piv, 0.);
  if (flow > 0.) o.xy += curl2(vec3(o.xy*.0045, uTime*.18 + aRnd.x)) * flow;
  o.y -= uScroll * (1. - e.x);
  return o;
}
void main(){
  if (aRnd.w > uKeep) { gl_PointSize = 0.; gl_Position = vec4(2.,2.,2.,1.); return; }
  float t = clamp(uMorph * (1. + uSpan) - aDelay * uSpan, 0., 1.);
  float te = t*t*(3.-2.*t);
  vec3 a = endPos(aFrom, uEndA, uPivA, uFlowA);
  vec3 b = endPos(aTo, uEndB, uPivB, uFlowB);
  // Precision: prima l'asse x poi l'asse y, come su una griglia
  vec3 pP = vec3(mix(a.x, b.x, smoothstep(0., .62, t)), mix(a.y, b.y, smoothstep(.38, 1., t)), mix(a.z, b.z, te));
  // Instinct: traiettoria piena con una deviazione di flusso che si annulla agli estremi
  vec3 pI = mix(a, b, te);
  float arc = sin(3.14159 * t);
  if (arc > .001 && uMode > .001) pI.xy += curl2(vec3(pI.xy*.0032, uTime*.12 + aRnd.y*2.)) * arc * 70.;
  vec3 p = mix(pP, pI, uMode);
  // respiro: la materia è viva ma ferma
  p.xy += vec2(sin(uTime*.7 + aRnd.x*6.283), cos(uTime*.6 + aRnd.y*6.283)) * mix(.35, 1.3, uMode);
  vec3 th = mix(aFromT, aToT, te);
  float side = t < .5 ? aFromT.z : aToT.z;
  p.xy += side < -.5 ? uShiftL : (side > .5 ? uShiftR : vec2(0.));
  // dispersione (hero → manifesto): la materia si apre e sale
  if (uDisperse > 0.) p.xy += (curl2(vec3(p.xy*.004, aRnd.z*3.)) * 160. + vec2(0., -120.*aRnd.w)) * uDisperse;
  p.xy += uFollow;
  // puntatore: spinta smorzata, la materia si apre e si richiude
  vec2 dm = p.xy - uMouse.xy; float dl = length(dm);
  float fm = smoothstep(uMouse.z, 0., dl) * uMouse.w;
  if (uRepel > 0.) p.xy += (dm / max(dl, 1.)) * fm * uMouse.z * .42 * uRepel;
  // onda di trasformazione (click, cambio modalità)
  float dw = length(p.xy - uWave.xy);
  float band = exp(-pow((dw - uWave.z) / 70., 2.)) * uWave.w;
  p.xy += (p.xy - uWave.xy) / max(dw, 1.) * band * 26.;
  // attrazione verso il pulsante sotto il cursore
  vec2 da = uAttract.xy - p.xy; float la = length(da);
  float fa = uAttract.z * smoothstep(520., 60., la);
  p.xy += da * fa * .1;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.xy, 0., 1.);
  float tone = th.x;
  float persp = 900. / (900. - clamp(p.z, -600., 600.));
  float sz = uSize * (.55 + .85 * tone) * mix(1., .7 + aRnd.z * .7, uMode) * persp;
  gl_PointSize = max(1., sz * uDpr * (1. + band * .6 + fa * .5));
  vec3 neutral = mix(vec3(.36), vec3(.949, .945, .929), tone);
  vec3 col = th.y < 0. ? mix(neutral, uBlue, -th.y) : mix(neutral, uRed, th.y);
  vCol = col + band * .25;
  float a0 = (.3 + .7 * tone) * uAlpha;
  // hero: la materia appare solo dove il cursore apre la fotografia
  a0 *= mix(1., smoothstep(uMouse.z * 1.1, uMouse.z * .35, dl) * uMouse.w, uReveal);
  vA = a0 * (1. + fa * .6);
  vRound = uMode;
}
`;
const FRAG = /* glsl */`
precision highp float;
varying vec3 vCol; varying float vA; varying float vRound;
void main(){
  vec2 d = gl_PointCoord - .5;
  float r = length(d);
  float round = smoothstep(.5, .32, r);
  float sq = step(max(abs(d.x), abs(d.y)), .42);
  float a = vA * mix(sq, round, vRound);
  if (a < .01) discard;
  gl_FragColor = vec4(vCol, a);
}
`;

/* linee della struttura (Metodo): stesso spazio della materia */
const LINE_VERT = /* glsl */`
uniform float uScroll;
attribute float aT;
varying float vT;
void main(){ vT = aT; vec3 p = position; p.y -= uScroll; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }
`;
const LINE_FRAG = /* glsl */`
uniform float uAlpha, uDraw; uniform vec3 uColor;
varying float vT;
void main(){ if (vT > uDraw) discard; gl_FragColor = vec4(uColor, uAlpha); }
`;

/* ------------------------------------------------------------------ */
/* Texture procedurali dei pulsanti                                    */
/* ------------------------------------------------------------------ */
function heightToNormal(h, W, H, strength) {
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xl = h[y * W + ((x - 1 + W) % W)], xr = h[y * W + ((x + 1) % W)];
    const yu = h[((y - 1 + H) % H) * W + x], yd = h[((y + 1) % H) * W + x];
    let nx = (xl - xr) * strength, ny = (yu - yd) * strength, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const k = (y * W + x) * 4;
    data[k] = (nx * 0.5 + 0.5) * 255; data[k + 1] = (ny * 0.5 + 0.5) * 255; data[k + 2] = (nz * 0.5 + 0.5) * 255; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, W, H);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// spazzolatura concentrica dell'alluminio (in coordinate UV della superficie di rotazione: u = giro, v = profilo)
function brushedNormal() {
  const W = 512, H = 256, h = new Float32Array(W * H);
  let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rows = new Float32Array(H);
  for (let y = 0; y < H; y++) rows[y] = r();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = rows[y] * 0.8 + r() * 0.2;
  return heightToNormal(h, W, H, 1.4);
}
// grana fine della ceramica
function grainNormal() {
  const W = 256, H = 256, h = new Float32Array(W * H);
  let seed = 21; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < W * H; i++) h[i] = r();
  // sfocatura leggera: grana morbida, non rumore digitale
  const b = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += h[((y + j + H) % H) * W + ((x + i + W) % W)];
    b[y * W + x] = s / 9;
  }
  return heightToNormal(b, W, H, 2.2);
}
// ombra di contatto (morbida, spostata via dalla luce principale)
function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.78)'); grd.addColorStop(0.42, 'rgba(0,0,0,0.5)'); grd.addColorStop(0.7, 'rgba(0,0,0,0.16)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// studio fotografico procedurale per i riflessi: pareti scure, un softbox grande in alto a sinistra, una striscia a destra
function studioEnv(renderer) {
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x0d0d0e, side: THREE.BackSide }));
  scene.add(room);
  const panel = (w, h, c, x, y, z, lookY = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, lookY, 0); scene.add(m);
  };
  panel(5, 3.2, new THREE.Color(5, 5, 5), -2.5, 4.6, 2.5);
  panel(0.6, 6, new THREE.Color(2.4, 2.4, 2.5), 5.6, 0.5, 1.5);
  panel(6, 0.5, new THREE.Color(0.9, 0.9, 0.92), 0, -5.4, 2);
  panel(3, 2, new THREE.Color(1.2, 1.2, 1.25), 2, 3, -5);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(scene, 0.035).texture;
  pm.dispose();
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return env;
}

// dissoluzione a grana: il pulsante si materializza dalla stessa materia delle particelle
function withDissolve(mat, u) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uReveal = u;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;\nuniform float uReveal;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        { vec3 q = floor(vLp * 46.); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          if (h > uReveal * 1.02) discard; }`);
  };
  mat.customProgramCacheKey = () => 'dissolve';
  return mat;
}

/* ------------------------------------------------------------------ */
/* Pulsante fisico                                                     */
/* ------------------------------------------------------------------ */
const COL = { blue: 0x244bff, red: 0xff3038, white: 0xf2f1ed };

function buildGeometries() {
  const V = (r, y) => new THREE.Vector2(r, y);
  // corpo: anello in alluminio con bordo arrotondato
  // i profili vanno dal basso verso l'alto: così le normali puntano fuori (Lathe orienta le facce sul verso del profilo)
  const bezel = new THREE.LatheGeometry([V(0.83, 0.03), V(0.83, 0.25), V(0.845, 0.275), V(0.875, 0.288), V(0.93, 0.29), V(0.97, 0.278), V(0.995, 0.25), V(1.0, 0.2), V(1.0, 0.03), V(0.985, 0.0)].reverse(), 128);
  // cappello in ceramica: bordo morbido, sommità appena concava (si sente il dito)
  const cap = new THREE.LatheGeometry([V(0.0, 0.316), V(0.3, 0.32), V(0.55, 0.328), V(0.7, 0.338), V(0.755, 0.336), V(0.785, 0.322), V(0.8, 0.3), V(0.802, 0.22), V(0.8, 0.06), V(0.79, 0.04)].reverse(), 128);
  const well = new THREE.CircleGeometry(0.83, 96); well.rotateX(-Math.PI / 2); well.translate(0, 0.035, 0);
  const shadow = new THREE.PlaneGeometry(3.2, 3.2); shadow.rotateX(-Math.PI / 2);
  return { bezel, cap, well, shadow };
}

class PhysicalButton {
  constructor(eng, color, anchor, { split = false } = {}) {
    this.eng = eng; this.anchor = anchor; this.color = color;
    const G = eng.geo, T = eng.tex;
    this.reveal = { value: 0 };
    this.group = new THREE.Group();
    this.inner = new THREE.Group(); // inclinazione dell'oggetto verso il puntatore
    this.group.add(this.inner);
    const bezelMat = withDissolve(new THREE.MeshPhysicalMaterial({ color: 0xb6b9bd, metalness: 1, roughness: 0.36, normalMap: T.brushed, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.1 }), this.reveal);
    const capCol = new THREE.Color(COL[color]);
    this.capMat = withDissolve(new THREE.MeshPhysicalMaterial({ color: capCol, metalness: 0, roughness: 0.58, clearcoat: 0.32, clearcoatRoughness: 0.42, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff), normalMap: T.grain, normalScale: new THREE.Vector2(0.12, 0.12), envMapIntensity: 0.9 }), this.reveal);
    this.capMat.normalMap.repeat.set(3, 3);
    const wellMat = withDissolve(new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.82, metalness: 0 }), this.reveal);
    this.bezel = new THREE.Mesh(G.bezel, bezelMat);
    this.cap = new THREE.Mesh(G.cap, this.capMat);
    this.well = new THREE.Mesh(G.well, wellMat);
    this.inner.add(this.bezel, this.well, this.cap);
    // anello luminoso nella fessura tra corpo e cappello
    this.ringMats = [];
    const ringGeo = (arc) => new THREE.TorusGeometry(0.816, 0.0085, 8, 128, arc);
    const addRing = (c, arc, rot) => {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false });
      const r = new THREE.Mesh(ringGeo(arc), m); r.rotation.x = Math.PI / 2; r.rotation.z = rot; r.position.y = 0.27;
      this.inner.add(r); this.ringMats.push(m);
    };
    if (split) { addRing(COL.blue, Math.PI, Math.PI / 2); addRing(COL.red, Math.PI, -Math.PI / 2); }
    else addRing(COL[color], Math.PI * 2, 0);
    this.shadowMat = new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, opacity: 0 });
    this.shadow = new THREE.Mesh(G.shadow, this.shadowMat);
    this.shadow.position.set(0.14, -0.002, 0.2);
    this.group.add(this.shadow);
    this.group.rotation.x = 1.02; // vediamo la sommità e un po' del fianco
    this.group.visible = false;
    eng.objects.add(this.group);
    // stato fisico
    this.y = 0; this.v = 0; this.target = 0;   // corsa del cappello (molla)
    this.hover = 0; this.hoverT = 0; this.glow = 0; this.glowT = 0;
    this.tilt = new THREE.Vector2(); this.pressed = false; this.latched = false;
    this.show = 0; // 0..1 materializzazione
    this.rect = null;
  }
  setHover(on) { this.hoverT = on ? 1 : 0; }
  press() { this.target = -0.085; this.pressed = true; }
  release() { this.pressed = false; this.target = this.latched ? -0.05 : 0; }
  latch(on) { this.latched = on; this.glowT = on ? 1 : 0; if (!this.pressed) this.target = on ? -0.05 : 0; }
  update(dt, ptr) {
    // molla della corsa: smorzamento quasi critico, nessun rimbalzo giocattolo
    const k = 820, c = 2 * Math.sqrt(k) * 0.92;
    const a = -k * (this.y - this.target) - c * this.v;
    this.v += a * dt; this.y += this.v * dt;
    this.cap.position.y = this.y;
    const e = 1 - Math.exp(-dt * 10);
    this.hover += (this.hoverT - this.hover) * e;
    this.glow += (Math.max(this.glowT, this.hover * 0.55) - this.glow) * e;
    // il materiale cambia appena: la ceramica diventa un filo più lucida sotto il dito
    this.capMat.roughness = 0.58 - this.hover * 0.14;
    this.capMat.clearcoat = 0.32 + this.hover * 0.25;
    for (const m of this.ringMats) m.opacity = (0.18 + this.glow * 0.82) * this.show;
    // inclinazione verso il puntatore
    if (this.rect && ptr.has) {
      const cx = this.rect.x + this.rect.w / 2, cy = this.rect.y + this.rect.h / 2;
      const dx = Math.max(-1, Math.min(1, (ptr.x - cx) / (this.rect.w * 1.4)));
      const dy = Math.max(-1, Math.min(1, (ptr.y - cy) / (this.rect.h * 1.4)));
      this.tilt.x += (dy * 0.16 * this.hover - this.tilt.x) * e;
      this.tilt.y += (dx * 0.2 * this.hover - this.tilt.y) * e;
    }
    this.inner.rotation.x = this.tilt.x;
    this.inner.rotation.z = -this.tilt.y;
    this.reveal.value = this.show;
    this.shadowMat.opacity = this.show * (0.9 - this.y * -2);
  }
}

/* ------------------------------------------------------------------ */
/* Motore                                                              */
/* ------------------------------------------------------------------ */
export async function createEngine(canvas, { tier = detectTier(), reduced = false } = {}) {
  const cfg = { ...TIERS[tier] };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier >= 2, alpha: true, powerPreference: 'high-performance', premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  let dprCap = cfg.dpr;
  const W = () => window.innerWidth, H = () => window.innerHeight;

  const eng = {
    tier, N: cfg.n, renderer, reduced,
    objects: new THREE.Scene(),
    matter: new THREE.Scene(),
    buttons: [], states: new Map(), cache: new Map(),
    ptr: { x: -9999, y: -9999, has: false, sx: -9999, sy: -9999, vx: 0, vy: 0, act: 0, actT: 0 },
    pair: { a: null, b: null }, morph: { v: 1 }, active: true, alpha: { v: 0 }, lineAlpha: { v: 0 }, lineDraw: { v: 0 },
    stats: { frames: 0, slow: 0, acc: 0, fps: 60 }, lost: false, onLost: null,
  };

  // camere
  const persp = new THREE.PerspectiveCamera(28, W() / H(), 0.1, 100);
  persp.position.set(0, 0, 10);
  const ortho = new THREE.OrthographicCamera(0, W(), 0, H(), -2000, 2000);
  eng.persp = persp; eng.ortho = ortho;

  // luci e ambiente dei pulsanti
  eng.objects.environment = studioEnv(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 5, 6); eng.objects.add(key);
  const rim = new THREE.DirectionalLight(0xdfe6ff, 0.7); rim.position.set(4, 2, -3); eng.objects.add(rim);
  eng.geo = buildGeometries();
  eng.tex = { brushed: brushedNormal(), grain: grainNormal(), shadow: shadowTexture() };

  // materia
  const N = cfg.n;
  const geo = new THREE.BufferGeometry();
  const attr = (name, size) => { const a = new THREE.BufferAttribute(new Float32Array(N * size), size); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const A = { from: attr('aFrom', 3), to: attr('aTo', 3), fromT: attr('aFromT', 3), toT: attr('aToT', 3), delay: attr('aDelay', 1), rnd: attr('aRnd', 4) };
  geo.setAttribute('position', A.to); // per i bounding: non usata nello shader
  { let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < N * 4; i++) A.rnd.array[i] = r(); }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  const U = {
    uTime: { value: 0 }, uMorph: { value: 1 }, uSpan: { value: 0.55 }, uMode: { value: 0 }, uDpr: { value: 1 }, uSize: { value: cfg.size },
    uScroll: { value: 0 }, uAlpha: { value: 0 }, uKeep: { value: 1 },
    uEndA: { value: new THREE.Vector4(1, 0, 0, 0) }, uEndB: { value: new THREE.Vector4(1, 0, 0, 0) },
    uPivA: { value: new THREE.Vector2() }, uPivB: { value: new THREE.Vector2() }, uFlowA: { value: 0 }, uFlowB: { value: 0 },
    uMouse: { value: new THREE.Vector4(-9999, -9999, 120, 0) }, uRepel: { value: 1 }, uReveal: { value: 0 },
    uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, uAttract: { value: new THREE.Vector3(0, 0, 0) },
    uShiftL: { value: new THREE.Vector2() }, uShiftR: { value: new THREE.Vector2() }, uDisperse: { value: 0 }, uFollow: { value: new THREE.Vector2() },
    uBlue: { value: new THREE.Color(0x4a6cff) }, uRed: { value: new THREE.Color(0xff3a45) },
  };
  const pmat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, transparent: true, depthWrite: false, depthTest: false });
  const points = new THREE.Points(geo, pmat);
  points.frustumCulled = false;
  eng.matter.add(points);
  eng.U = U; eng.A = A;

  // linee della struttura
  const lineGeo = new THREE.BufferGeometry();
  const LU = { uScroll: U.uScroll, uAlpha: { value: 0 }, uDraw: { value: 0 }, uColor: { value: new THREE.Color(0x6f8bff) } };
  const lineMat = new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, uniforms: LU, transparent: true, depthWrite: false, depthTest: false });
  const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; lines.visible = false;
  eng.matter.add(lines);
  eng.setLines = (segs) => {
    // segs: Float32Array [x0,y0,x1,y1,...] in coordinate di pagina; aT = ordine di disegno 0..1
    const n = segs.length / 4;
    const pos = new Float32Array(n * 6), t = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      pos.set([segs[i * 4], segs[i * 4 + 1], 0, segs[i * 4 + 2], segs[i * 4 + 3], 0], i * 6);
      t[i * 2] = t[i * 2 + 1] = i / Math.max(1, n - 1);
    }
    lineGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    lineGeo.setAttribute('aT', new THREE.BufferAttribute(t, 1));
  };
  eng.LU = LU;

  /* ----- stati ----- */
  // register(name, build, meta): build() restituisce { pos, th } di N punti (shapes.fit); meta: fixed, rot, tilt, fx, pivot(), flow
  eng.register = (name, build, meta = {}) => { eng.states.set(name, { build, meta: { fixed: true, ...meta } }); eng.cache.delete(name); };
  const get = (name) => {
    let c = eng.cache.get(name);
    if (!c) { c = eng.states.get(name).build(eng.N); eng.cache.set(name, c); }
    return c;
  };
  const endUniforms = (name, which) => {
    const m = eng.states.get(name).meta;
    const e = which === 'a' ? U.uEndA.value : U.uEndB.value;
    e.set(m.fixed ? 1 : 0, m.rotNow ? m.rotNow() : 0, m.tilt ?? 0, m.fx ?? 0);
    const pv = m.pivot ? m.pivot() : [W() / 2, H() / 2];
    (which === 'a' ? U.uPivA.value : U.uPivB.value).set(pv[0], pv[1]);
    if (which === 'a') U.uFlowA.value = m.flow ?? 0; else U.uFlowB.value = m.flow ?? 0;
  };
  eng.refreshEnds = () => { if (eng.pair.a) endUniforms(eng.pair.a, 'a'); if (eng.pair.b) endUniforms(eng.pair.b, 'b'); };

  // ritardi per particella: l'ordine in cui la materia parte racconta la modalità
  const delays = (pos, kind, opts = {}) => {
    const d = A.delay.array;
    if (typeof kind === 'function') { for (let i = 0; i < N; i++) d[i] = clamp01(kind(pos[i * 3], pos[i * 3 + 1], i)); A.delay.needsUpdate = true; return; }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const cx = opts.cx ?? (x0 + x1) / 2, cy = opts.cy ?? (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 || 1;
    const rnd = A.rnd.array;
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1];
      let v;
      if (kind === 'x') v = (x - x0) / Math.max(1, x1 - x0);
      else if (kind === 'y') v = (y - y0) / Math.max(1, y1 - y0);
      else if (kind === 'radial') v = Math.hypot(x - cx, y - cy) / R;
      else if (kind === 'in') v = 1 - Math.hypot(x - cx, y - cy) / R;
      else v = rnd[i * 4 + 1];
      d[i] = clamp01(kind === 'random' ? v : v * 0.82 + rnd[i * 4 + 1] * 0.18);
    }
    A.delay.needsUpdate = true;
  };

  // posizione attuale approssimata (senza rumore): serve per ripartire da dove si è, se un morph viene interrotto
  const snapshot = () => {
    const m = U.uMorph.value, span = U.uSpan.value;
    const f = A.from.array, to = A.to.array, ft = A.fromT.array, tt = A.toT.array, d = A.delay.array;
    if (m >= 1) { f.set(to); ft.set(tt); return; }
    if (m <= 0) return;
    for (let i = 0; i < N; i++) {
      const te = smooth(clamp01(m * (1 + span) - d[i] * span));
      for (let k = 0; k < 3; k++) { const j = i * 3 + k; f[j] += (to[j] - f[j]) * te; ft[j] += (tt[j] - ft[j]) * te; }
    }
  };

  let morphTween = null;
  eng.current = null;
  // go: morph animato dallo stato attuale verso "name"
  eng.go = (name, { dur = 1.6, delay = null, span = 0.55, ease = 'none', onDone } = {}) => {
    if (!eng.states.has(name)) return;
    const s = get(name);
    if (morphTween) morphTween.kill();
    if (eng.pair.b) {
      snapshot();
      // la parte "from" eredita i parametri della vecchia destinazione
      const old = eng.states.get(eng.pair.b).meta;
      U.uEndA.value.copy(U.uEndB.value); U.uPivA.value.copy(U.uPivB.value); U.uFlowA.value = U.uFlowB.value;
      if (old.fixed === false && eng.states.get(name).meta.fixed !== false) {
        // da pagina a schermo: porto i "from" nello spazio dello schermo per non avere salti
        const f = A.from.array; const sc = U.uScroll.value;
        for (let i = 0; i < N; i++) f[i * 3 + 1] -= sc;
        U.uEndA.value.x = 1;
      }
    } else { A.from.array.set(s.pos); A.fromT.array.set(s.th); endUniforms(name, 'a'); }
    A.to.array.set(s.pos); A.toT.array.set(s.th);
    const dk = delay ?? (U.uMode.value > 0.5 ? 'radial' : 'x');
    delays(s.pos, dk);
    for (const k of ['from', 'to', 'fromT', 'toT']) A[k].needsUpdate = true;
    eng.pair.a = eng.pair.b ?? name; eng.pair.b = name; eng.current = name;
    endUniforms(name, 'b');
    U.uSpan.value = span;
    U.uMorph.value = 0;
    if (reduced || dur <= 0) { U.uMorph.value = 1; onDone && onDone(); return; }
    morphTween = window.gsap.to(U.uMorph, { value: 1, duration: dur, ease, onComplete: onDone });
  };
  // scrub: coppia fissata, progresso guidato dallo scroll (reversibile)
  eng.scrub = (a, b, t) => {
    if (!eng.states.has(a) || !eng.states.has(b)) return;
    if (morphTween) { morphTween.kill(); morphTween = null; }
    if (eng.pair.a !== a || eng.pair.b !== b || eng.pair.scrub !== true) {
      const sa = get(a), sb = get(b);
      A.from.array.set(sa.pos); A.fromT.array.set(sa.th); A.to.array.set(sb.pos); A.toT.array.set(sb.th);
      delays(sb.pos, U.uMode.value > 0.5 ? 'radial' : 'x');
      for (const k of ['from', 'to', 'fromT', 'toT']) A[k].needsUpdate = true;
      eng.pair.a = a; eng.pair.b = b; eng.pair.scrub = true;
      endUniforms(a, 'a'); endUniforms(b, 'b');
      U.uSpan.value = 0.4;
    }
    eng.current = t < 0.5 ? a : b;
    U.uMorph.value = clamp01(t);
  };
  const _go = eng.go;
  eng.go = (name, o) => { eng.pair.scrub = false; _go(name, o); };
  eng.jump = (name) => eng.go(name, { dur: 0 });
  eng.invalidate = () => { eng.cache.clear(); };

  /* ----- pulsanti ----- */
  eng.addButton = (color, anchor, opts) => { const b = new PhysicalButton(eng, color, anchor, opts); eng.buttons.push(b); return b; };

  /* ----- input ----- */
  const onMove = (e) => {
    const p = eng.ptr; p.x = e.clientX; p.y = e.clientY;
    if (!p.has) { p.sx = p.x; p.sy = p.y; }
    p.has = true; p.actT = 1; p.lastMove = performance.now();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  document.addEventListener('pointerleave', () => { eng.ptr.actT = 0; });

  eng.wave = (x, y, amp = 1) => {
    const w = U.uWave.value; w.x = x; w.y = y; w.z = 0; w.w = amp;
    window.gsap.fromTo(w, { z: 0 }, { z: Math.hypot(W(), H()), duration: reduced ? 0.01 : 1.4, ease: 'power2.out', overwrite: true });
    window.gsap.fromTo(w, { w: amp }, { w: 0, duration: 1.4, ease: 'power1.in' });
  };
  eng.setMode = (m, animate = true) => {
    window.gsap.to(U.uMode, { value: m === 'red' ? 1 : 0, duration: animate && !reduced ? 1.1 : 0, ease: 'power2.inOut' });
  };

  /* ----- dimensioni ----- */
  const resize = () => {
    const w = W(), h = H();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(w, h, false);
    persp.aspect = w / h; persp.updateProjectionMatrix();
    ortho.right = w; ortho.bottom = h; ortho.updateProjectionMatrix();
    U.uDpr.value = renderer.getPixelRatio();
    eng.wpp = (2 * persp.position.z * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2))) / h; // unità mondo per pixel
  };
  resize();
  eng.resize = resize;

  /* ----- ciclo ----- */
  let last = performance.now();
  eng.time = 0;
  const camTarget = new THREE.Vector2();
  eng.camShift = camTarget;
  eng.cam = { z: 10, lx: 0, ly: 0 }; // dolly e punto di mira (ingresso nel pulsante scelto)
  const tick = () => {
    if (eng.lost) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    eng.time += dt;
    U.uTime.value = eng.time;
    // puntatore: inseguitore a molla critica (niente scatti, niente nervosismo)
    const p = eng.ptr;
    if (p.has) {
      const k = 140, c = 2 * Math.sqrt(k);
      p.vx += (-k * (p.sx - p.x) - c * p.vx) * dt; p.vy += (-k * (p.sy - p.y) - c * p.vy) * dt;
      p.sx += p.vx * dt; p.sy += p.vy * dt;
      if (now - (p.lastMove || 0) > 1100) p.actT = 0;
      p.act += (p.actT - p.act) * (1 - Math.exp(-dt * (p.actT > p.act ? 6 : 1.6)));
      U.uMouse.value.set(p.sx, p.sy, U.uMouse.value.z, p.act);
    }
    U.uAlpha.value = eng.alpha.v;
    LU.uAlpha.value = eng.lineAlpha.v; LU.uDraw.value = eng.lineDraw.v; lines.visible = eng.lineAlpha.v > 0.001;
    U.uScroll.value = window.scrollY;
    // rotazione continua degli oggetti 3D
    if (eng.pair.a) { const ma = eng.states.get(eng.pair.a)?.meta; if (ma?.rotNow) U.uEndA.value.y = ma.rotNow(); }
    if (eng.pair.b) { const mb = eng.states.get(eng.pair.b)?.meta; if (mb?.rotNow) U.uEndB.value.y = mb.rotNow(); }
    eng.onTick && eng.onTick(dt);
    // pulsanti: seguono il loro <button>
    let anyBtn = false;
    for (const b of eng.buttons) {
      const want = b.wanted ?? false;
      if (!want && b.show <= 0.001) { b.group.visible = false; continue; }
      const r = b.frozen ?? b.anchor.getBoundingClientRect();
      b.rect = { x: r.left, y: r.top, w: r.width, h: r.height };
      const onScreen = r.bottom > -50 && r.top < H() + 50 && r.width > 0;
      b.group.visible = onScreen;
      if (!onScreen) continue;
      anyBtn = true;
      const s = (r.width / 2) * eng.wpp;
      b.group.position.set((r.left + r.width / 2 - W() / 2) * eng.wpp, -(r.top + r.height / 2 - H() / 2) * eng.wpp, 0);
      b.group.scale.setScalar(s * (0.94 + 0.06 * b.show));
      b.update(dt, p);
    }
    // camera: si sposta impercettibilmente verso il pulsante sotto il dito
    persp.position.x += (camTarget.x - persp.position.x) * (1 - Math.exp(-dt * 4));
    persp.position.y += (camTarget.y - persp.position.y) * (1 - Math.exp(-dt * 4));
    persp.position.z = eng.cam.z;
    persp.lookAt(eng.cam.lx, eng.cam.ly, 0);
    const matterOn = eng.alpha.v > 0.002;
    eng.visible = matterOn || anyBtn;
    canvas.style.visibility = eng.visible && eng.active ? 'visible' : 'hidden';
    if (!eng.visible || !eng.active) return;
    renderer.autoClear = false;
    renderer.clear();
    if (anyBtn) renderer.render(eng.objects, persp);
    if (matterOn) renderer.render(eng.matter, ortho);
    // misura reale: se il dispositivo non tiene i 45 fps, meno particelle e meno pixel
    const st = eng.stats;
    st.frames++; st.acc += dt;
    if (st.frames >= 90) {
      const fps = st.frames / st.acc; st.fps = fps; st.frames = 0; st.acc = 0;
      if (fps < 45 && !document.hidden) {
        st.slow++;
        if (st.slow >= 2) {
          st.slow = 0;
          if (U.uKeep.value > 0.45) U.uKeep.value = Math.max(0.45, U.uKeep.value - 0.2);
          else if (dprCap > 1) { dprCap = Math.max(1, dprCap - 0.25); resize(); }
          eng.onDegrade && eng.onDegrade({ keep: U.uKeep.value, dpr: dprCap, fps });
        }
      } else st.slow = 0;
    }
  };
  window.gsap.ticker.add(tick);
  eng.tick = tick;

  // perdita del contesto WebGL: la pagina resta leggibile, al ripristino si riparte
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); eng.lost = true; eng.onLost && eng.onLost(true); });
  canvas.addEventListener('webglcontextrestored', () => {
    eng.lost = false;
    for (const k of Object.keys(A)) A[k].needsUpdate = true;
    Object.values(eng.tex).forEach((t) => { t.needsUpdate = true; });
    eng.objects.environment = studioEnv(renderer);
    eng.onLost && eng.onLost(false);
  });
  // pulizia quando la pagina viene davvero chiusa
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return;
    window.gsap.ticker.remove(tick);
    geo.dispose(); pmat.dispose(); lineGeo.dispose(); lineMat.dispose();
    Object.values(eng.geo).forEach((g) => g.dispose());
    Object.values(eng.tex).forEach((t) => t.dispose());
    eng.objects.traverse((o) => { if (o.material) o.material.dispose(); });
    renderer.dispose();
  });
  return eng;
}
