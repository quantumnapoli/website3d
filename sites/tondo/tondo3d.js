// TONDO — sedute 3D procedurali con materiali fisici (terza passata: "3D reale").
// Tutto è costruito in codice: la poltrona è un tubo imbottito piegato una volta sola (TubeGeometry lungo un percorso
// di rette e archi) con pieghe vere dove il tubo si curva, cuscino con bordino, gambe dietro e feltrini. Divano e pouf
// sono rotoli e ciambelle con pieghe radiali e bottoni. I materiali sono MeshPhysicalMaterial: velluto (sheen), ovatta,
// schiuma, acciaio, feltro; luce d'ambiente RoomEnvironment + PMREM, luce direzionale con ombre morbide, ACES.
// Due deformazioni vivono nel vertex shader: "palla" (ogni punto va su una sfera) e "pressione" (il cuscino cede).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const FOV = 22;
const TAN = Math.tan((FOV / 2) * Math.PI / 180);
export const LIGHT_DIR = new V3(-0.42, 0.72, 0.55).normalize();

// ———————————————————————————— colori del velluto ————————————————————————————
// base = colore del pelo visto di fronte; sheen = il riflesso chiaro che il velluto fa di taglio
export const THEMES = {
  blu: { base: '#3053e3', sheen: '#adc0ff', pipe: '#2443c8' },
  rosso: { base: '#d43a20', sheen: '#ffb09a', pipe: '#b02f19' },
  verde: { base: '#0e8a52', sheen: '#94e8bd', pipe: '#0a6c40' },
  bianco: { base: '#e6e4df', sheen: '#ffffff', pipe: '#d9d6cf' },
};

// ———————————————————————————— shader: deformazioni e superficie ————————————————————————————
const NOISE = /* glsl */`
vec3 t_m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 t_m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 t_perm(vec4 x){return t_m289(((x*34.0)+10.0)*x);}
float t_snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=t_m289(i);
  vec4 p=t_perm(t_perm(t_perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  vec3 ns=0.142857142857*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 nr=1.79284291400159-0.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));
  p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const VERT_HEAD = /* glsl */`
uniform float uBall, uRad, uPuff, uPress, uPressR, uPressD;
uniform vec3 uCen, uPressP;
attribute float aAO;
varying float vAO;
varying vec3 vObj;
float tPressF(vec3 p, vec3 n) {
  vec3 d = p - uPressP;
  return exp(-dot(d.xz, d.xz) / (uPressR * uPressR)) * uPress * smoothstep(0.15, 0.75, n.y);
}
vec3 tPos(vec3 p, vec3 n) {
  vec3 dir = normalize(p - uCen + vec3(0.0, 1e-4, 0.0));
  vec3 q = p + n * uPuff;
  if (uPress > 0.0) {
    vec3 d = p - uPressP;
    q.y -= uPressD * tPressF(p, n);
    // la schiuma spinta giù gonfia un poco i fianchi
    float side = exp(-dot(d.xz, d.xz) / (uPressR * uPressR * 3.0)) * uPress * (1.0 - smoothstep(-0.2, 0.6, n.y));
    q += vec3(n.x, 0.0, n.z) * uPressD * 0.3 * side;
  }
  return mix(q, uCen + dir * uRad, uBall);
}
vec3 tNor(vec3 p, vec3 n) {
  vec3 dir = normalize(p - uCen + vec3(0.0, 1e-4, 0.0));
  vec3 m = n;
  if (uPress > 0.0) {
    vec3 d = p - uPressP;
    float k = 2.0 * uPressD * tPressF(p, n) / (uPressR * uPressR);
    m = normalize(m - vec3(k * d.x, 0.0, k * d.z));
  }
  return normalize(mix(m, dir, uBall));
}`;

const FRAG_HEAD = /* glsl */`
uniform float uWipe, uKind, uBump;
uniform vec2 uH;
uniform vec3 uCol2, uSheen2;
varying float vAO;
varying vec3 vObj;
${NOISE}
float t_oct(vec3 p, float f, float px) { return t_snoise(p * f) * (1.0 - smoothstep(0.22, 0.6, f * px)); }
// rilievo della superficie (in metri) per tipo di materiale; px = misura di un pixel sulla superficie
float tHeight(vec3 p, float px) {
  if (uKind < 0.5) {        // velluto: pelo schiacciato a chiazze, poi grana fine
    return 0.00028 * t_oct(p * vec3(1.0, 1.7, 1.0), 13.0, px) + 0.00009 * t_oct(p, 64.0, px) + 0.00004 * t_oct(p, 240.0, px);
  } else if (uKind < 1.5) { // ovatta: fiocchi e fibre
    return 0.0024 * t_oct(p, 24.0, px) + 0.0011 * t_oct(p * vec3(3.0, 1.0, 1.0), 70.0, px) + 0.0005 * t_oct(p, 170.0, px);
  } else if (uKind < 2.5) { // schiuma: pori aperti
    float c = t_oct(p, 150.0, px);
    return -0.0011 * smoothstep(0.15, 0.7, c) + 0.0003 * t_oct(p, 35.0, px);
  } else if (uKind < 3.5) { // acciaio: spazzolato lungo il tubo
    return 0.00003 * t_oct(p * vec3(1.0, 30.0, 1.0), 90.0, px);
  }
  return 0.00025 * t_oct(p, 130.0, px); // feltro
}
vec3 tPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir) {
  vec3 vSigmaX = normalize(dFdx(surf_pos));
  vec3 vSigmaY = normalize(dFdy(surf_pos));
  vec3 R1 = cross(vSigmaY, surf_norm);
  vec3 R2 = cross(surf_norm, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDir;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surf_norm - vGrad);
}`;

function patchVert(sh, full) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERT_HEAD)
    .replace('#include <begin_vertex>', 'vec3 transformed = tPos(position, normal);\nvAO = mix(aAO, 1.0, uBall);\nvObj = transformed;');
  if (full) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = tNor(position, normal);');
}
function patchFrag(sh) {
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
    .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      // il colore nuovo cola dall'alto con un bordo ondulato
      float wy = (vObj.y - uH.x) / (uH.y - uH.x);
      float thr = 1.1 - 1.25 * uWipe + 0.03 * sin(vObj.x * 17.0 + vObj.z * 11.0);
      float wk = smoothstep(thr - 0.012, thr + 0.012, wy);
      diffuseColor.rgb = mix(diffuseColor.rgb, uCol2, wk);
      float crush = t_snoise(vObj * vec3(6.5, 10.0, 6.5));
      float tPx = length(fwidth(vObj)) + 1e-6;
      if (uKind < 0.5) diffuseColor.rgb *= 0.93 + 0.1 * crush;
      else if (uKind < 1.5) diffuseColor.rgb *= 0.95 + 0.05 * t_oct(vObj, 40.0, tPx);
      else if (uKind < 2.5) diffuseColor.rgb *= 1.0 - 0.32 * smoothstep(0.15, 0.7, t_oct(vObj, 150.0, tPx));`)
    .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
      {
        vec3 pdx = dFdx(vObj), pdy = dFdy(vObj);
        float pxx = max(length(pdx), 1e-6), pxy = max(length(pdy), 1e-6);
        float hh = tHeight(vObj, max(pxx, pxy));
        vec2 dh = vec2(dFdx(hh) / pxx, dFdy(hh) / pxy) * uBump;
        normal = tPerturb(-vViewPosition, normal, dh, faceDirection);
      }`)
    .replace('#include <lights_physical_fragment>', /* glsl */`#include <lights_physical_fragment>
      #ifdef USE_SHEEN
        material.sheenColor = mix(sheenColor, uSheen2, wk) * (uKind < 0.5 ? (0.78 + 0.42 * crush) : 1.0);
      #endif`)
    .replace('#include <aomap_fragment>', /* glsl */`#include <aomap_fragment>
      {
        float tAO = vAO;
        reflectedLight.indirectDiffuse *= tAO;
        reflectedLight.indirectSpecular *= mix(1.0, tAO, 0.85);
        reflectedLight.directDiffuse *= mix(1.0, tAO, 0.45);
        #ifdef USE_SHEEN
          sheenSpecularIndirect *= tAO;
          sheenSpecularDirect *= mix(1.0, tAO, 0.5);
        #endif
      }`);
}

const KIND = { velvet: 0, wad: 1, foam: 2, steel: 3, felt: 4 };
const SIL_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
/**
 * Materiale fisico con le deformazioni di Tondo. o: { color, sheen, center, radius, h, bump }.
 * Ritorna un MeshPhysicalMaterial; in userData: U (uniform condivise), depth (ombre), sil (sagoma per l'ombra sfocata).
 */
export function fabric(kind, o = {}) {
  const U = {
    uBall: { value: 0 }, uRad: { value: o.radius ?? 0.4 }, uCen: { value: new V3(...(o.center || [0, 0.4, 0])) }, uPuff: { value: 0 },
    uPress: { value: 0 }, uPressP: { value: new V3() }, uPressR: { value: 0.12 }, uPressD: { value: 0.05 },
    uWipe: { value: 0 }, uH: { value: new THREE.Vector2(...(o.h || [0, 0.8])) }, uCol2: { value: new THREE.Color() }, uSheen2: { value: new THREE.Color() },
    uKind: { value: KIND[kind] }, uBump: { value: o.bump ?? 1 },
  };
  let m;
  if (kind === 'steel') m = new THREE.MeshPhysicalMaterial({ color: '#c3c7ce', metalness: 1, roughness: 0.3, envMapIntensity: 1.15 });
  else if (kind === 'felt') m = new THREE.MeshPhysicalMaterial({ color: '#2a2a2d', roughness: 1, sheen: 0.5, sheenColor: '#55555c', sheenRoughness: 0.8, envMapIntensity: 0.6 });
  else if (kind === 'foam') m = new THREE.MeshPhysicalMaterial({ color: '#ecdfae', roughness: 0.96, envMapIntensity: 0.8 });
  else if (kind === 'wad') m = new THREE.MeshPhysicalMaterial({ color: '#f5f3ee', roughness: 1, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.55, envMapIntensity: 0.85 });
  else m = new THREE.MeshPhysicalMaterial({ color: o.color || '#e6e4df', roughness: 0.82, sheen: 1, sheenColor: o.sheen || '#ffffff', sheenRoughness: 0.4, envMapIntensity: 0.9 });
  U.uCol2.value.copy(m.color);
  U.uSheen2.value.copy(m.sheenColor || m.color);
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); patchVert(sh, true); patchFrag(sh); };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); patchVert(sh, false); };
  const sil = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  sil.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); patchVert(sh, false); };
  m.userData = { U, depth, sil, kind };
  return m;
}
/** Imposta subito il colore del velluto (senza colata). */
export function setVelvet(m, name, variant = 'base') {
  const t = THEMES[name];
  m.color.set(t[variant]); m.sheenColor.set(t.sheen);
  m.userData.U.uCol2.value.copy(m.color); m.userData.U.uSheen2.value.copy(m.sheenColor);
  m.userData.U.uWipe.value = 0;
}
/** Prepara la colata verso un altro colore: poi si anima uWipe 0 → 1 e si chiama setVelvet. */
export function aimVelvet(m, name, variant = 'base') {
  const t = THEMES[name];
  m.userData.U.uCol2.value.set(t[variant]); m.userData.U.uSheen2.value.set(t.sheen);
}

// ———————————————————————————— utilità geometriche ————————————————————————————
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mixf = (a, b, t) => a + (b - a) * t;
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
/** Rumore a valori, -1..1. */
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (a, b, d) => hash3(xi + a, yi + b, zi + d);
  const x00 = mixf(c(0, 0, 0), c(1, 0, 0), u), x10 = mixf(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = mixf(c(0, 0, 1), c(1, 0, 1), u), x11 = mixf(c(0, 1, 1), c(1, 1, 1), u);
  return mixf(mixf(x00, x10, v), mixf(x01, x11, v), w) * 2 - 1;
}
const strip = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
/** Normali lisce anche lungo le cuciture delle geometrie (vertici doppi nello stesso punto). */
function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), keys = new Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e4)}|${Math.round(p.getY(i) * 2e4)}|${Math.round(p.getZ(i) * 2e4)}`;
    keys[i] = k;
    const a = acc.get(k);
    if (a) { a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } else acc.set(k, [n.getX(i), n.getY(i), n.getZ(i)]);
  }
  for (let i = 0; i < p.count; i++) { const a = acc.get(keys[i]), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  n.needsUpdate = true;
  return g;
}
/** Occlusione d'ambiente cotta nei vertici: fn(p, n) → 0..1. */
function bakeAO(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count), v = new V3(), nn = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); a[i] = fn ? fn(v, nn, i) : 1; }
  g.setAttribute('aAO', new THREE.BufferAttribute(a, 1));
  return g;
}
const sdBox = (p, c, h, r) => {
  const qx = Math.abs(p.x - c[0]) - h[0] + r, qy = Math.abs(p.y - c[1]) - h[1] + r, qz = Math.abs(p.z - c[2]) - h[2] + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
const sdSeg = (p, a, b, r) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p.x - a[0], py = p.y - a[1], pz = p.z - a[2];
  const h = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - r;
};
const sdCaps = (p, caps) => { let d = 1e9; for (const c of caps) d = Math.min(d, sdSeg(p, c[0], c[1], c[2])); return d; };
const Q = new V3();
/** Termine di occlusione: quanto un ostacolo (sdf) è vicino nella direzione della normale. */
const occ = (p, n, sdf, k = 0.5, range = 0.09) => { Q.copy(p).addScaledVector(n, 0.02); return mixf(k, 1, sstep(-0.01, range, sdf(Q))); };
const occSelf = (p, n, sdf, k = 0.6) => { Q.copy(p).addScaledVector(n, 0.025); return mixf(k, 1, sstep(0.0, 0.024, sdf(Q))); };
const ground = (y, k = 0.55, h = 0.14) => mixf(k, 1, sstep(0, h, y));

// ———————————————————————————— poltrona: il tratto ————————————————————————————
const R = 0.155;            // raggio del tubo imbottito
const GL = 0.012;           // spessore dei feltrini: tutto il resto sta 1,2 cm più su
const X = 0.325, ZF = 0.27, HH = 0.625, RB = 0.22, ZC = ZF - RB;
const L1 = HH - RB, L2 = Math.PI / 2 * RB, L3 = Math.PI * X, LT = L1 * 2 + L2 * 2 + L3;

/** Gamba, curva, ferro di cavallo dietro la schiena, curva, gamba. */
class ChairPath extends THREE.Curve {
  getPoint(t, target = new V3()) {
    let s = Math.min(1, Math.max(0, t)) * LT;
    if (s <= L1) return target.set(-X, GL + s, ZF);
    s -= L1;
    if (s <= L2) { const a = s / RB; return target.set(-X, GL + HH - RB + RB * Math.sin(a), ZC + RB * Math.cos(a)); }
    s -= L2;
    if (s <= L3) { const b = s / X; return target.set(-X * Math.cos(b), GL + HH, ZC - X * Math.sin(b)); }
    s -= L3;
    if (s <= L2) { const a = Math.PI / 2 - s / RB; return target.set(X, GL + HH - RB + RB * Math.sin(a), ZC + RB * Math.cos(a)); }
    s -= L2;
    return target.set(X, GL + Math.max(0, L1 - s), ZF);
  }
}
const path = new ChairPath();
/** La cucitura con il bordino: corre sulla pelle del tubo, sul lato esterno. */
class SeamPath extends THREE.Curve {
  constructor(base, r) { super(); this.base = base; this.r = r; this.c = new V3(0, 0.2, 0.02); }
  getPoint(t, target = new V3()) {
    const p = this.base.getPoint(t, target);
    const tan = this.base.getTangent(Math.min(0.999, Math.max(0.001, t)));
    const d = p.clone().sub(this.c);
    d.addScaledVector(tan, -d.dot(tan)).normalize();
    return p.addScaledVector(d, this.r);
  }
}
// il tratto come catena di capsule, per l'occlusione
const ARC_CAPS = (() => { const out = [], a = new V3(), b = new V3(); for (let i = 0; i < 64; i++) { path.getPoint(i / 64, a); path.getPoint((i + 1) / 64, b); out.push([a.toArray(), b.toArray(), R]); } return out; })();
const LX = X * Math.SQRT1_2, LZ = ZC - X * Math.SQRT1_2, LR = R * 0.9;
const LEG_CAPS = [[[-LX, GL, LZ], [-LX, GL + 0.6, LZ], LR], [[LX, GL, LZ], [LX, GL + 0.6, LZ], LR]];
const SEAT = { c: [0, GL + 0.3, 0.1], h: [0.245, 0.125, 0.3] };
const sdArc = (p) => sdCaps(p, ARC_CAPS), sdLegs = (p) => sdCaps(p, LEG_CAPS), sdSeat = (p) => sdBox(p, SEAT.c, SEAT.h, 0.1);

/**
 * Il tubo imbottito: TubeGeometry lungo il tratto, con pieghe morbide sul lato interno delle curve
 * (il tessuto si accorcia e fa onde) e qualche bozza, come un'imbottitura vera. wr = forza delle pieghe.
 */
function chairTube(r, SEG, RAD, { wr = 1, lump = 1, ao = true } = {}) {
  const g = strip(new THREE.TubeGeometry(path, SEG, r, RAD, false));
  const p = g.attributes.position, n = g.attributes.normal;
  const P = new V3(), A = new V3(), B = new V3(), K = new V3(), nn = new V3(), aoF = new Float32Array(p.count);
  const e = 0.003, k = r / R;
  for (let j = 0; j <= SEG; j++) {
    const t = j / SEG, s = t * LT;
    path.getPoint(t, P); path.getPoint(Math.max(0, t - e), A); path.getPoint(Math.min(1, t + e), B);
    K.copy(A).add(B).addScaledVector(P, -2).divideScalar((e * LT) ** 2);
    const kap = K.length(); if (kap > 1e-3) K.divideScalar(kap);
    const bend = sstep(0.75, 0.98, kap * RB);   // solo le curve strette (gomiti), non il ferro di cavallo
    for (let q = 0; q <= RAD; q++) {
      const i = j * (RAD + 1) + q;
      nn.fromBufferAttribute(n, i);
      const inner = kap > 0.5 ? Math.max(0, nn.dot(K)) : 0;
      const ang = (q / RAD) * TAU;
      const phase = (s / 0.042) * TAU + 1.4 * Math.sin(ang * 1.5 + j * 0.02) + 2.6 * vnoise(s * 7, ang * 0.8, 1.3);
      const fold = Math.pow(inner, 1.8) * bend * wr * (0.55 + 0.45 * vnoise(s * 11, ang * 2, 7.1));
      const wave = 0.5 + 0.5 * Math.sin(phase);
      // il ferro di cavallo dietro: niente pieghe, solo una pancia morbida verso l'interno
      const soft = kap > 0.5 ? Math.max(0, nn.dot(K)) * (1 - bend) * 0.0022 : 0;
      const lumpy = 0.0007 * lump * vnoise(P.x * 7 + nn.x * 2, P.y * 7 + nn.y * 2, P.z * 7 + nn.z * 2);
      const d = k * (fold * (0.0075 * wave - 0.0036) - soft + lumpy);
      p.setXYZ(i, p.getX(i) + nn.x * d, p.getY(i) + nn.y * d, p.getZ(i) + nn.z * d);
      aoF[i] = 1 - 0.42 * fold * (1 - wave);
    }
  }
  smoothNormals(g);
  // le due sezioni di cucitura del tubo (primo e ultimo raggio) hanno la stessa posizione: smoothNormals le unisce
  if (ao) bakeAO(g, (v, nm, i) => aoF[i] * ground(v.y) * occ(v, nm, sdSeat, 0.42, 0.1) * occ(v, nm, sdLegs, 0.6, 0.06) * occSelf(v, nm, sdArc, 0.55));
  else bakeAO(g, (v, nm, i) => aoF[i]);
  return g;
}
/** Cuscino: superellissoide con la cupola sopra (crown), un po' di bozze. */
function cushion(hx, hy, hz, x, y, z, { crown = 0.02, e = 0.42, lump = 1 } = {}) {
  const g = strip(new THREE.SphereGeometry(1, 56, 36));
  const p = g.attributes.position;
  const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i < p.count; i++) {
    const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i);
    let X1 = f(sx) * hx, Y1 = f(sy) * hy, Z1 = f(sz) * hz;
    const c = (1 - (X1 / hx) ** 2) * (1 - (Z1 / hz) ** 2);
    Y1 += Math.sign(Y1) * crown * Math.max(0, c) * (Y1 > 0 ? 1 : 0.35);
    const l = 0.0008 * lump * vnoise(X1 * 9 + 3, Y1 * 9, Z1 * 9);
    p.setXYZ(i, X1 + x + sx * l, Y1 + y + sy * l, Z1 + z + sz * l);
  }
  return smoothNormals(g);
}
/** Anello del bordino attorno al cuscino (alla latitudine dello spigolo arrotondato). */
function cushionPiping(hx, hy, hz, x, y, z, { crown = 0.02, e = 0.42, top = true, r = 0.0055 } = {}) {
  const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const phi = (top ? 1 : -1) * 0.62;
  const pts = [];
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * TAU, sx = Math.cos(phi) * Math.cos(a), sy = Math.sin(phi), sz = Math.cos(phi) * Math.sin(a);
    const X1 = f(sx) * hx, Z1 = f(sz) * hz; let Y1 = f(sy) * hy;
    const c = (1 - (X1 / hx) ** 2) * (1 - (Z1 / hz) ** 2);
    Y1 += Math.sign(Y1) * crown * Math.max(0, c) * (Y1 > 0 ? 1 : 0.35);
    pts.push(new V3(X1 * 1.004 + x, Y1 + y, Z1 * 1.004 + z));
  }
  return strip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, r, 8, true));
}
/** Feltrino sotto un'estremità. */
const glide = (r, x, z) => strip(new THREE.CylinderGeometry(r * 0.93, r * 0.96, GL, 36, 1)).translate(x, GL / 2, z);
const capDown = (r, x, z) => strip(new THREE.CircleGeometry(r, 40)).rotateX(Math.PI / 2).translate(x, GL, z);

let GEO = null;
function geos() {
  if (GEO) return GEO;
  const SEG = 300, RAD = 40;
  const tube = chairTube(R, SEG, RAD);
  const caps = bakeAO(mergeGeometries([capDown(R, -X, ZF), capDown(R, X, ZF)]), () => 0.5);
  const arc = mergeGeometries([tube, caps]);
  const leg = (x) => {
    const c = strip(new THREE.CylinderGeometry(LR, LR, 0.6, 40, 24, true)).translate(x, GL + 0.3, LZ);
    const pp = c.attributes.position;
    for (let i = 0; i < pp.count; i++) { const l = 0.0006 * vnoise(pp.getX(i) * 9, pp.getY(i) * 9, pp.getZ(i) * 9); pp.setX(i, pp.getX(i) + (pp.getX(i) - x) / LR * l); pp.setZ(i, pp.getZ(i) + (pp.getZ(i) - LZ) / LR * l); }
    return mergeGeometries([bakeAO(smoothNormals(c), (v, nm) => ground(v.y) * occ(v, nm, sdSeat, 0.5) * occ(v, nm, sdArc, 0.55, 0.06)), bakeAO(capDown(LR, x, LZ), () => 0.5)]);
  };
  const legs = mergeGeometries([leg(-LX), leg(LX)]);
  const sd = { crown: 0.022 };
  const seat = bakeAO(cushion(SEAT.h[0], SEAT.h[1], SEAT.h[2], ...SEAT.c, sd), (v, nm) => occ(v, nm, sdArc, 0.38, 0.1) * mixf(0.62, 1, sstep(-0.7, 0.3, nm.y)));
  const seatPipe = mergeGeometries([cushionPiping(SEAT.h[0], SEAT.h[1], SEAT.h[2], ...SEAT.c, { ...sd, top: true }), cushionPiping(SEAT.h[0], SEAT.h[1], SEAT.h[2], ...SEAT.c, { ...sd, top: false })]);
  const seam = strip(new THREE.TubeGeometry(new SeamPath(path, R + 0.0015), 260, 0.0058, 8, false));
  const pipe = bakeAO(smoothNormals(mergeGeometries([seam, seatPipe])), (v, nm) => ground(v.y) * occ(v, nm, sdArc, 0.6, 0.05));
  const felt = bakeAO(mergeGeometries([glide(R, -X, ZF), glide(R, X, ZF), glide(LR, -LX, LZ), glide(LR, LX, LZ)]), () => 0.7);
  GEO = { arc, legs, seat, pipe, felt, SEG, RAD };
  return GEO;
}
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true;
  if (m.userData && m.userData.depth) o.customDepthMaterial = m.userData.depth;
  return o;
};
/** Funzioni comuni a ogni seduta: palla, pressione, colore. */
function rig(model, all, velvets) {
  model.all = all; model.velvets = velvets;
  model.setBall = (b) => { for (const m of all) m.userData.U.uBall.value = b; };
  model.paint = (name) => { for (const [m, v] of velvets) setVelvet(m, name, v); };
  model.aim = (name) => { for (const [m, v] of velvets) aimVelvet(m, name, v); };
  model.wipe = (k) => { for (const [m] of velvets) m.userData.U.uWipe.value = k; };
  return model;
}

/** Poltrona. L'origine è a terra, al centro. */
export function makeChair(theme = 'blu') {
  const g = geos(), root = new THREE.Group();
  const C = [0, 0.39 + GL, 0], t = THEMES[theme];
  const body = fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.4, h: [0, 0.8] });
  const seatM = fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.395, h: [0, 0.8] });
  const pipe = fabric('velvet', { color: t.pipe, sheen: t.sheen, center: C, radius: 0.385, h: [0, 0.8] });
  const legM = fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.39, h: [0, 0.8] });
  const felt = fabric('felt', { center: C, radius: 0.3 });
  seatM.userData.U.uPressR.value = 0.13; seatM.userData.U.uPressD.value = 0.06;
  const arc = mesh(g.arc, body), legs = mesh(g.legs, legM), seat = mesh(g.seat, seatM), seam = mesh(g.pipe, pipe), feet = mesh(g.felt, felt);
  root.add(arc, legs, seat, seam, feet);
  const model = { root, arc, legs, seat, seam, feet, mats: { body, seat: seatM, legs: legM, pipe, felt }, width: 0.96, height: 0.79, center: 0.39 + GL };
  // pressione sul cuscino: x, z in coordinate della poltrona, k = 0..1 (1 = fino in fondo)
  const top = SEAT.c[1] + SEAT.h[1] + 0.02;
  model.press = (x, z, k, r = 0.13, d = 0.065) => {
    const U = seatM.userData.U;
    U.uPress.value = k; U.uPressP.value.set(x, top, z); U.uPressR.value = r; U.uPressD.value = d;
  };
  model.seatTop = top;
  return rig(model, [body, seatM, legM, pipe, felt], [[body, 'base'], [seatM, 'base'], [legM, 'base'], [pipe, 'pipe']]);
}

// ———————————————————————————— rotoli con pieghe alle estremità (divano) ————————————————————————————
/**
 * Rotolo imbottito lungo l'asse X: cilindro con le estremità arricciate (pieghe radiali che convergono a un bottone),
 * pancia appena calata al centro. Ritorna { geo, buttons: [posizioni] }.
 */
function bolster(r, len, { sag = 0.006, pleats = 16, amp = 0.006, down = [1, 0] } = {}) {
  const g = strip(new THREE.CapsuleGeometry(r, len, 14, 44));
  const p = g.attributes.position;
  const half = len / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); // asse della capsula: Y
    const ay = Math.abs(y), e = clamp01((ay - half) / r);   // 0 sul cilindro, 1 in cima alla calotta
    const phi = Math.atan2(z, x), rho = Math.hypot(x, z);
    // pieghe radiali arricciate verso il bottone
    const w = Math.sin(Math.PI * Math.min(1, e * 1.15)) * sstep(0.0, 0.25, e);
    const pl = amp * Math.sin(phi * pleats + 0.7 * Math.sin(phi * 3)) * w;
    // la calotta si appiattisce e rientra al centro (il bottone tira la stoffa)
    const pull = Math.sign(y) * (-0.32 * r * sstep(0.45, 1, e) - 0.08 * r * e);
    const lump = 0.0007 * vnoise(x * 8, y * 8, z * 8);
    const k = 1 + (pl + lump) / Math.max(rho, 0.02);
    x *= k; z *= k; if (e > 0) y += pull;
    // pancia: il rotolo cala un poco al centro (down = direzione "giù" nel piano locale XZ)
    const along = clamp01(ay / (half + r)), s = sag * (1 - along * along);
    p.setXYZ(i, x + down[0] * s, y, z + down[1] * s);
  }
  smoothNormals(g);
  const tip = half + r * 0.68;
  return { geo: g, tips: [tip, -tip] };
}
export function makeSofa(theme = 'blu') {
  const root = new THREE.Group(), t = THEMES[theme];
  const C = [0, 0.4, 0];
  const body = fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.52, h: [0, 0.78] });
  const pipe = fabric('velvet', { color: t.pipe, sheen: t.sheen, center: C, radius: 0.5, h: [0, 0.78] });
  const felt = fabric('felt', { center: C, radius: 0.4 });
  // ingombri per l'occlusione
  const BASE = { c: [0, 0.13, 0], h: [0.89, 0.1, 0.42] };
  const CUSH = [{ c: [-0.302, 0.315, 0.07], h: [0.3, 0.085, 0.32] }, { c: [0.302, 0.315, 0.07], h: [0.3, 0.085, 0.32] }];
  const ARMS = [[[-0.74, 0.39, -0.3], [-0.74, 0.39, 0.3], 0.155], [[0.74, 0.39, -0.3], [0.74, 0.39, 0.3], 0.155]];
  const BACK = [[[-0.49, 0.365, -0.3], [0.49, 0.365, -0.3], 0.1], [[-0.49, 0.5, -0.355], [0.49, 0.5, -0.355], 0.1], [[-0.49, 0.635, -0.31], [0.49, 0.635, -0.31], 0.1]];
  const sdBase = (q) => sdBox(q, BASE.c, BASE.h, 0.09);
  const sdCush = (q) => Math.min(sdBox(q, CUSH[0].c, CUSH[0].h, 0.07), sdBox(q, CUSH[1].c, CUSH[1].h, 0.07));
  const sdArms = (q) => sdCaps(q, ARMS), sdBack = (q) => sdCaps(q, BACK);
  const parts = [];
  // base
  parts.push(bakeAO(cushion(BASE.h[0], BASE.h[1], BASE.h[2], ...BASE.c, { crown: 0, e: 0.36 }),
    (v, n) => ground(v.y, 0.5, 0.1) * occ(v, n, sdCush, 0.45) * occ(v, n, sdArms, 0.5) * occ(v, n, sdBack, 0.5)));
  // due cuscini della seduta
  const pipes = [];
  for (const cu of CUSH) {
    parts.push(bakeAO(cushion(cu.h[0], cu.h[1], cu.h[2], ...cu.c, { crown: 0.024 }),
      (v, n) => occ(v, n, sdBase, 0.55, 0.05) * occ(v, n, sdArms, 0.42) * occ(v, n, sdBack, 0.42) * occ(v, n, (q) => sdBox(q, CUSH[cu === CUSH[0] ? 1 : 0].c, CUSH[0].h, 0.07), 0.45, 0.06)));
    pipes.push(cushionPiping(cu.h[0], cu.h[1], cu.h[2], ...cu.c, { crown: 0.024, top: true }), cushionPiping(cu.h[0], cu.h[1], cu.h[2], ...cu.c, { crown: 0.024, top: false }));
  }
  const buttons = [];
  // braccioli: rotoli lungo Z
  for (const a of ARMS) {
    const b = bolster(0.155, 0.6, { sag: 0.004, amp: 0.0045, pleats: 22, down: [0, 1] });
    b.geo.rotateX(Math.PI / 2).translate(a[0][0], a[0][1], 0);
    parts.push(bakeAO(b.geo, (v, n) => ground(v.y) * occ(v, n, sdBase, 0.5, 0.06) * occ(v, n, sdCush, 0.45) * occ(v, n, sdBack, 0.45)));
    for (const tz of b.tips) buttons.push([a[0][0], a[0][1], tz]);
  }
  // schiena: tre rotoli lungo X
  BACK.forEach((bk, i) => {
    const b = bolster(0.1, 0.98, { sag: 0.008, amp: 0.0035, pleats: 18, down: [-1, 0] });
    b.geo.rotateZ(Math.PI / 2).translate(0, bk[0][1], bk[0][2]);
    const others = BACK.filter((_, k) => k !== i);
    parts.push(bakeAO(b.geo, (v, n) => occ(v, n, (q) => sdCaps(q, others), 0.5, 0.06) * occ(v, n, sdArms, 0.5) * occ(v, n, sdCush, 0.55) * occ(v, n, sdBase, 0.55, 0.05)));
    for (const tx of b.tips) buttons.push([-tx, bk[0][1], bk[0][2]]);
  });
  const btn = buttons.map(([x, y, z]) => {
    const s = strip(new THREE.SphereGeometry(0.02, 18, 12)).scale(1, 1, 0.55);
    if (Math.abs(x) > 0.6 && Math.abs(z) > 0.2) s.rotateY(0); else s.rotateY(Math.PI / 2);
    return s.translate(x, y, z);
  });
  const sofa = mergeGeometries(parts);
  const sofaPipe = bakeAO(smoothNormals(mergeGeometries([...pipes, ...btn])), () => 0.85);
  const feet = bakeAO(mergeGeometries([[-0.78, -0.33], [0.78, -0.33], [-0.78, 0.33], [0.78, 0.33]].map(([x, z]) => strip(new THREE.CylinderGeometry(0.035, 0.04, 0.03, 24)).translate(x, 0.015, z))), () => 0.7);
  root.add(mesh(sofa, body), mesh(sofaPipe, pipe), mesh(feet, felt));
  return rig({ root, mats: { body, pipe, felt }, width: 1.78, height: 0.76, center: 0.4 }, [body, pipe, felt], [[body, 'base'], [pipe, 'pipe']]);
}

// ———————————————————————————— pouf ————————————————————————————
/** Tamburo imbottito (tornio) con pieghe radiali che convergono a un bottone, sopra e sotto. Centro a 0,19. */
function poufGeo() {
  const pts = [], N = 72, RR = 0.36, HY = 0.185;
  for (let i = 0; i <= N; i++) {
    const t = -Math.PI / 2 + (i / N) * Math.PI;
    const c = Math.cos(t), s = Math.sin(t);
    pts.push(new THREE.Vector2(Math.max(0, RR * Math.pow(Math.abs(c), 0.36)), HY * Math.sign(s) * Math.pow(Math.abs(s), 0.5)));
  }
  pts[0].x = 0; pts[N].x = 0;
  const g = strip(new THREE.LatheGeometry(pts, 112));
  const p = g.attributes.position, aoF = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const rho = Math.hypot(x, z), phi = Math.atan2(z, x), sy = Math.sign(y) || 1;
    const face = sstep(0.5, 0.95, Math.abs(y) / HY);
    const w = sstep(0.015, 0.09, rho) * (1 - sstep(0.2, 0.31, rho)) * face;
    const wave = Math.sin(phi * 18 + 0.8 * Math.sin(phi * 4) + 3 * rho);
    const dimple = 0.04 * Math.exp(-(rho * rho) / (0.075 * 0.075)) * face;
    y += sy * (0.006 * wave * w - dimple);
    const lump = 0.0007 * vnoise(x * 8, y * 8, z * 8);
    const k = rho > 1e-4 ? 1 + lump / rho : 1;
    x *= k; z *= k;
    p.setXYZ(i, x, y + 0.19, z);
    aoF[i] = (1 - 0.35 * w * (0.5 - 0.5 * wave)) * mixf(0.55, 1, sstep(0.0, 0.08, rho)) * (sy < 0 ? 0.7 : 1);
  }
  smoothNormals(g);
  return bakeAO(g, (v, n, i) => aoF[i]);
}
export function makePouf(theme = 'blu') {
  const root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group(), t = THEMES[theme];
  const C = [0, 0.19, 0];
  const velvet = fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.3, h: [0, 0.38] });
  const pipe = fabric('velvet', { color: t.pipe, sheen: t.sheen, center: C, radius: 0.28, h: [0, 0.38] });
  const ring = (y) => strip(new THREE.TorusGeometry(0.334, 0.0058, 8, 140)).rotateX(Math.PI / 2).translate(0, y, 0);
  const btn = (y, s) => strip(new THREE.SphereGeometry(0.024, 18, 12)).scale(1, 0.5, 1).translate(0, y, 0);
  const pg = bakeAO(smoothNormals(mergeGeometries([ring(0.19 + 0.139), ring(0.19 - 0.139), btn(0.19 + 0.185 - 0.038), btn(0.19 - 0.185 + 0.038)])), () => 0.85);
  body.add(mesh(poufGeo(), velvet), mesh(pg, pipe));
  body.position.y = -0.19; // il centro sta nell'origine di spin: può rotolare
  spin.add(body); tilt.add(spin); root.add(tilt);
  return rig({ root, tilt, spin, mats: { body: velvet, pipe }, width: 0.74, height: 0.38, center: 0.19 }, [velvet, pipe], [[velvet, 'base'], [pipe, 'pipe']]);
}

/** Poltrona "sbucciata": quattro guaine concentriche sullo stesso tratto (velluto, ovatta, schiuma, telaio d'acciaio). */
export function makePeel(theme = 'blu') {
  const g = geos(), root = new THREE.Group(), t = THEMES[theme], C = [0, 0.39 + GL, 0];
  const mats = {
    body: fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.4 }),
    seat: fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.395 }),
    wad: fabric('wad', { center: C, radius: 0.37 }),
    foam: fabric('foam', { center: C, radius: 0.34 }),
    steel: fabric('steel', { center: C, radius: 0.3 }),
    legs: fabric('velvet', { color: t.base, sheen: t.sheen, center: C, radius: 0.39 }),
    felt: fabric('felt', { center: C, radius: 0.29 }),
  };
  const radii = [R, R * 0.86, R * 0.66, R * 0.2];
  const keys = ['body', 'wad', 'foam', 'steel'];
  const RADS = [g.RAD, g.RAD, g.RAD, 16];
  const shells = radii.map((r, i) => {
    const rad = RADS[i];
    const geo = chairTube(r, g.SEG, rad, { wr: i === 0 ? 1 : 0, lump: i === 1 ? 3.2 : i === 2 ? 0.6 : 0, ao: i === 0 });
    const m = mesh(geo, mats[keys[i]]);
    const cap = mesh(bakeAO(strip(new THREE.CircleGeometry(r * 0.995, rad)), () => 0.8), mats[keys[i]]);
    cap.visible = false;
    root.add(m, cap);
    return { m, cap, geo, rad };
  });
  const footR = mesh(bakeAO(capDown(R, X, ZF), () => 0.5), mats.body);
  // il tubo d'acciaio ha il suo puntale piccolo; gli altri tre appoggi restano col feltrino
  const pf = bakeAO(mergeGeometries([glide(R * 0.26, -X, ZF), glide(R, X, ZF), glide(LR, -LX, LZ), glide(LR, LX, LZ)]), () => 0.7);
  const legs = mesh(g.legs, mats.legs), seat = mesh(g.seat, mats.seat), feet = mesh(pf, mats.felt);
  root.add(footR, legs, seat, feet);
  const tan = new V3(), pos = new V3();
  /** Ritira la guaina i fino alla frazione t del tratto (0 = intera). */
  function set(i, tt) {
    const s = shells[i], seg = Math.round(Math.min(0.98, Math.max(0, tt)) * g.SEG);
    s.geo.setDrawRange(seg * s.rad * 6, Infinity);
    s.cap.visible = seg > 0;
    if (seg > 0) {
      path.getPointAt(seg / g.SEG, pos); path.getTangentAt(Math.min(0.999, seg / g.SEG), tan);
      s.cap.position.copy(pos);
      s.cap.lookAt(pos.clone().sub(tan));
    }
  }
  const model = { root, set, seat, legs, mats, width: 0.96, height: 0.79, center: 0.39 + GL };
  return rig(model, Object.values(mats), [[mats.body, 'base'], [mats.seat, 'base'], [mats.legs, 'base']]);
}

/** Foglio delle misure: griglia a terra e quattro quote che si disegnano (scala lungo il proprio asse). */
export function makePlan() {
  const root = new THREE.Group();
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const pts = [];
  const GX = 1.2, GZ = 0.8, ST = 0.2;
  for (let x = -GX; x <= GX + 1e-6; x += ST) pts.push(x, 0, -GZ, x, 0, GZ);
  for (let z = -GZ; z <= GZ + 1e-6; z += ST) pts.push(-GX, 0, z, GX, 0, z);
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, toneMapped: false }));
  grid.frustumCulled = false;
  root.add(grid);
  const TH = 0.011;
  const bar = (len, axis) => {
    const g = new THREE.Group();
    const b = (sx, sy, sz, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), white); m.frustumCulled = false; m.position.set(x, y, z); g.add(m); };
    if (axis === 'x') { b(len, TH, TH); b(TH, TH, 0.09, -len / 2); b(TH, TH, 0.09, len / 2); }
    if (axis === 'z') { b(TH, TH, len); b(0.09, TH, TH, 0, 0, -len / 2); b(0.09, TH, TH, 0, 0, len / 2); }
    if (axis === 'y') { b(TH, len, TH); b(0.09, TH, TH, 0, -len / 2); b(0.09, TH, TH, 0, len / 2); }
    return g;
  };
  const dims = [
    { g: bar(0.96, 'x'), axis: 'x', at: [0, 0.006, 0.66], label: [0, 0.006, 0.8] },
    { g: bar(0.855, 'z'), axis: 'z', at: [0.72, 0.006, -0.0025], label: [0.88, 0.006, 0] },
    { g: bar(0.78, 'y'), axis: 'y', at: [-0.68, 0.39, -0.43], label: [-0.82, 0.42, -0.43] },
    { g: bar(0.43, 'y'), axis: 'y', at: [0.68, 0.215, 0.5], label: [0.82, 0.24, 0.5] },
  ];
  dims.forEach((d) => { d.g.position.set(...d.at); d.label = new V3(...d.label); root.add(d.g); });
  function draw(i, k) {
    const d = dims[i];
    d.g.visible = k > 0.002;
    d.g.scale.set(d.axis === 'x' ? k : 1, d.axis === 'y' ? k : 1, d.axis === 'z' ? k : 1);
  }
  return { root, dims, draw, grid };
}

// ———————————————————————————— palco ————————————————————————————
const QUAD_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BLUR_F = /* glsl */`
uniform sampler2D tMap; uniform vec2 uStep; varying vec2 vUv;
void main(){
  float w[5]; w[0]=0.2270270270; w[1]=0.1945945946; w[2]=0.1216216216; w[3]=0.0540540541; w[4]=0.0162162162;
  float a = texture2D(tMap, vUv).a * w[0];
  for (int i = 1; i < 5; i++) { a += texture2D(tMap, vUv + uStep * float(i)).a * w[i]; a += texture2D(tMap, vUv - uStep * float(i)).a * w[i]; }
  gl_FragColor = vec4(1.0, 1.0, 1.0, a);
}`;
const COMP_F = /* glsl */`
uniform sampler2D tMap; uniform vec3 uColor; uniform float uOpacity; uniform vec2 uOff; varying vec2 vUv;
void main(){ float a = texture2D(tMap, vUv - uOff).a * uOpacity; gl_FragColor = vec4(uColor * a, a); }`;

/**
 * Un solo renderer e una sola tela, che il sito sposta nel DOM da una scena all'altra (tra due livelli di testo).
 * Ogni "attore" può avere un'ombra sfocata: 'wall' (sagoma spostata sulla pagina) o 'floor' (proiettata a terra).
 * Più le ombre vere della luce direzionale sulla seduta stessa (il bracciolo che fa ombra sul cuscino).
 */
export function createStage(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 2.8);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight(0xfff4ea, 1.1);  // controluce: accende il pelo del velluto sui bordi
  scene.add(key, key.target, rim, rim.target);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const st = { renderer, scene, camera, actors: [], dirty: true, W: 1, H: 1, cx: 0, cy: 0, key, frames: 0 };
  const P = new THREE.Matrix4(), saved = [], box = new THREE.Box3(), tmpB = new THREE.Box3(), cen = new V3(), tmpV = new V3();

  // ombre sfocate: sagoma bianca a bassa risoluzione → sfocatura in due passate → composizione colorata
  const rtOpt = { depthBuffer: true, stencilBuffer: false };
  const rtA = new THREE.WebGLRenderTarget(4, 4, rtOpt), rtB = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blurMat = new THREE.ShaderMaterial({ uniforms: { tMap: { value: null }, uStep: { value: new THREE.Vector2() } }, vertexShader: QUAD_V, fragmentShader: BLUR_F, depthTest: false, depthWrite: false });
  const compMat = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, uColor: { value: new THREE.Color() }, uOpacity: { value: 0.6 }, uOff: { value: new THREE.Vector2() } },
    vertexShader: QUAD_V, fragmentShader: COMP_F, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat);
  quad.frustumCulled = false;
  quadScene.add(quad);
  const DS = mobile ? 4 : 3;

  st.resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w === st.W && h === st.H) return;
    st.W = w; st.H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    rtA.setSize(Math.max(4, Math.round(w / DS)), Math.max(4, Math.round(h / DS)));
    rtB.setSize(rtA.width, rtA.height);
    st.dirty = true;
  };
  st.add = (obj, shadow = null) => {
    const a = { obj, shadow };
    obj.visible = false; scene.add(obj); st.actors.push(a);
    obj.traverse((m) => { if (m.isMesh) m.userData.mat = m.material; });
    return a;
  };
  st.hideAll = () => { for (const a of st.actors) a.obj.visible = false; };

  /** Camera: az/el in radianti attorno a target, u = pixel per unità al piano del target, (cx, cy) = dove cade il target sullo schermo. */
  st.cam = ({ az = 0, el = 0, u = 400, target = null, cx = st.W / 2, cy = st.H / 2 }) => {
    const d = st.H / (2 * u * TAN), ce = Math.cos(el);
    const tx = target ? target.x : 0, ty = target ? target.y : 0, tz = target ? target.z : 0;
    camera.position.set(tx + d * Math.sin(az) * ce, ty + d * Math.sin(el), tz + d * Math.cos(az) * ce);
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld();
    st.cx = cx; st.cy = cy;
    camera.setViewOffset(st.W, st.H, st.W / 2 - cx, st.H / 2 - cy, st.W, st.H);
  };
  st.project = (v, out = {}) => {
    const p = v.clone().project(camera);
    out.x = (p.x * 0.5 + 0.5) * st.W; out.y = (-p.y * 0.5 + 0.5) * st.H; out.z = p.z;
    return out;
  };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  /** Raggio dal punto (x, y) in pixel della tela: ritorna il primo incrocio con l'oggetto. */
  st.pick = (x, y, obj) => {
    ndc.set((x / st.W) * 2 - 1, -(y / st.H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(obj, true);
    return hit[0] || null;
  };

  function scissor(clip) {
    if (!clip) { renderer.setScissorTest(false); return; }
    const x = Math.max(0, clip.x), y = Math.max(0, clip.y);
    const w = Math.max(0, Math.min(st.W, clip.x + clip.w) - x), h = Math.max(0, Math.min(st.H, clip.y + clip.h) - y);
    renderer.setScissor(x, st.H - y - h, w, h);
    renderer.setScissorTest(true);
  }
  const swap = (obj, sil) => obj.traverse((m) => { if (m.isMesh) m.material = sil ? (m.userData.mat.userData.sil || SIL_MAT) : m.userData.mat; });
  /** La luce segue gli oggetti visibili: il riquadro dell'ombra è sempre stretto attorno a loro. */
  function fitLight() {
    box.makeEmpty();
    for (const a of st.actors) if (a.obj.visible && !a.noLight) {
      tmpB.setFromObject(a.obj); box.union(tmpB);
      // da palla niente ombre portate: le facce interne della sfera si farebbero ombra da sole
      a.obj.traverse((m) => { if (m.isMesh) { const U = m.userData.mat.userData.U; m.castShadow = !U || U.uBall.value < 0.35; m.receiveShadow = m.castShadow; } });
    }
    if (box.isEmpty()) return;
    box.getCenter(cen);
    const r = Math.max(0.3, box.getSize(tmpV).length() * 0.55);
    key.target.position.copy(cen); key.position.copy(cen).addScaledVector(LIGHT_DIR, r * 4);
    const sc = key.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = r * 0.5; sc.far = r * 8;
    sc.updateProjectionMatrix();
    rim.target.position.copy(cen); rim.position.copy(cen).add(tmpV.set(0.7, 0.35, -0.9).multiplyScalar(r * 4));
    key.updateMatrixWorld(); key.target.updateMatrixWorld(); rim.updateMatrixWorld(); rim.target.updateMatrixWorld();
  }
  function softShadow(a, vis) {
    const s = a.shadow;
    st.actors.forEach((b, k) => { b.obj.visible = vis[k] && b === a; });
    swap(a.obj, true);
    renderer.setScissorTest(false);
    renderer.setRenderTarget(rtA);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    if (s.mode === 'floor') {
      const l = s.l || [0.5, -1, 0.3], fy = a.obj.position.y + (s.fy || 0), kx = -l[0] / l[1], kz = -l[2] / l[1];
      P.set(1, kx, 0, -fy * kx, 0, 0, 0, fy + 0.002, 0, kz, 1, -fy * kz, 0, 0, 0, 1);
      saved.length = 0;
      a.obj.traverse((m) => { if (m.isMesh) { saved.push(m, m.matrixWorld.clone()); m.matrixWorld.premultiply(P); } });
      renderer.render(scene, camera);
      for (let k = 0; k < saved.length; k += 2) saved[k].matrixWorld.copy(saved[k + 1]);
    } else renderer.render(scene, camera);
    swap(a.obj, false);
    // sfocatura: passo in texel, raggio in pixel CSS
    const blur = (s.blur ?? (s.mode === 'floor' ? 7 : 12)) / DS / 2.2;
    quad.material = blurMat;
    blurMat.uniforms.tMap.value = rtA.texture; blurMat.uniforms.uStep.value.set(blur / rtA.width, 0);
    renderer.setRenderTarget(rtB); renderer.clear(true, false, false); renderer.render(quadScene, quadCam);
    blurMat.uniforms.tMap.value = rtB.texture; blurMat.uniforms.uStep.value.set(0, blur / rtA.height);
    renderer.setRenderTarget(rtA); renderer.clear(true, false, false); renderer.render(quadScene, quadCam);
    renderer.setRenderTarget(null);
    quad.material = compMat;
    compMat.uniforms.tMap.value = rtA.texture;
    compMat.uniforms.uColor.value.set(s.color).convertLinearToSRGB();
    compMat.uniforms.uOpacity.value = (s.opacity ?? 0.62) * (s.k ?? 1);
    compMat.uniforms.uOff.value.set((s.dx || 0) / st.W, -(s.dy || 0) / st.H);
    scissor(s.clip);
    renderer.render(quadScene, quadCam);
    renderer.setScissorTest(false);
  }
  st.render = () => {
    st.dirty = false;
    st.frames++;
    scene.updateMatrixWorld(true);
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    const vis = st.actors.map((a) => a.obj.visible);
    for (let i = 0; i < st.actors.length; i++) {
      const a = st.actors[i];
      if (vis[i] && a.shadow && !a.shadow.off && (a.shadow.k ?? 1) > 0.01) softShadow(a, vis);
    }
    st.actors.forEach((b, k) => { b.obj.visible = vis[k]; });
    fitLight();
    renderer.shadowMap.needsUpdate = true;
    renderer.setScissorTest(false);
    renderer.render(scene, camera);
  };
  st.resize();
  return st;
}
