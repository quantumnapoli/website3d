// ROMBO — mattoni geometrici e materiali fisici condivisi dai tre mezzi.
// Unità: metri. Assi: x avanti, y in alto, z verso il lato destro. Origine a terra, a metà fra i mozzi.
// Ricetta "3D reale" (vedi sites/tondo e sites/piega, codice copiato e adattato qui): MeshPhysicalMaterial,
// patch onBeforeCompile per la vernice (maschera 3D, flake, clearcoat), gomme con normal map calcolata,
// superfici lisce da cubo-sfera deformato con normali saldate sulle cuciture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const span = (v, a, b) => clamp((v - a) / (b - a));
export const sstep = (a, b, x) => { const t = span(x, a, b); return t * t * (3 - 2 * t); };
const spow = (v, p) => Math.sign(v) * Math.abs(v) ** p;

/** Qualità: su telefono meno segmenti (la forma resta la stessa). */
export const QUALITY = { lite: false };
export const sg = (n) => (QUALITY.lite ? Math.max(6, Math.round(n * 0.6)) : n);

/* ───────── mattoni: geometrie già posizionate ───────── */
const _mx = new THREE.Matrix4();
export function place(geo, pos, quat, scale) {
  _mx.compose(pos || V(), quat || new THREE.Quaternion(), scale || V(1, 1, 1));
  geo.applyMatrix4(_mx);
  return geo;
}
export const qAlign = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to.clone().normalize());
export const qAxis = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
/** Cilindro (o tronco di cono) tra due punti. */
export function cyl(a, b, r0, r1 = r0, rad = 16, open = false) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sg(rad), 1, open);
  return place(g, a.clone().addScaledVector(d, 0.5), qAlign(Y, d));
}
export const ball = (p, r, rad = 16) => place(new THREE.SphereGeometry(r, sg(rad), Math.max(6, sg(rad) >> 1)), p);
export const rbox = (w, h, d, r, pos, quat) => place(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * 0.999), pos, quat);
export const zs = (p, z) => V(p.x, p.y, z);
export const mirror = (fn) => [fn(1), fn(-1)].flat();
/** Bullone a testa esagonale: asse lungo dir, testa in p. */
export function hexBolt(p, dir, r = 0.007, len = 0.012) {
  const d = dir.clone().normalize();
  const head = place(new THREE.CylinderGeometry(r, r, r * 0.8, 6), p.clone().addScaledVector(d, r * 0.4), qAlign(Y, d));
  const washer = place(new THREE.CylinderGeometry(r * 1.25, r * 1.25, r * 0.2, sg(14)), p.clone().addScaledVector(d, -r * 0.05), qAlign(Y, d));
  const shaft = cyl(p, p.clone().addScaledVector(d, -len), r * 0.5, r * 0.5, 8);
  return [head, washer, shaft];
}

/**
 * Tubo lungo una curva con sezione ellittica o superellisse e raggio variabile (da sites/piega).
 * o.r raggio o funzione t → raggio; o.ky, o.kz schiacciamento; o.sq esponente; o.planar sezione orientata
 * con l'asse z (curve nel piano xy, come i tubi del telaio); o.caps sfere in testa e in coda.
 */
export function sweep(pts, o = {}) {
  const curve = pts instanceof THREE.Curve ? pts : pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, !!o.closed, 'centripetal');
  const rf = typeof o.r === 'function' ? o.r : () => o.r;
  const S = o.seg ?? (pts.length === 2 ? (typeof o.r === 'function' ? 8 : 1) : sg(o.segs ?? 28));
  const R = sg(o.rad ?? 16), ex = o.sq ?? 2, ky = o.ky ?? 1, kz = o.kz ?? 1;
  const fr = o.planar ? null : curve.computeFrenetFrames(S, !!o.closed);
  const pos = [], idx = [];
  const P = V(), T = V(), N = V(), B = V(), up = o.up || Z;
  const pw = (c) => Math.sign(c) * Math.abs(c) ** (2 / ex);
  for (let i = 0; i <= S; i++) {
    const t = i / S;
    curve.getPointAt(Math.min(t, 1), P);
    if (o.planar) { curve.getTangentAt(Math.min(t, 1), T); B.copy(up); N.crossVectors(B, T).normalize(); B.crossVectors(T, N).normalize(); }
    else { N.copy(fr.normals[i % (o.closed ? S : S + 1)]); B.copy(fr.binormals[i % (o.closed ? S : S + 1)]); }
    const r = rf(t);
    for (let j = 0; j < R; j++) {
      const th = (j / R) * TAU, a = pw(Math.cos(th)) * r * ky, b = pw(Math.sin(th)) * r * kz;
      pos.push(P.x + N.x * a + B.x * b, P.y + N.y * a + B.y * b, P.z + N.z * a + B.z * b);
    }
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) {
    const a = i * R + j, b = i * R + ((j + 1) % R), c = a + R, d = b + R;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = [g];
  if (o.caps) {
    out.push(ball(curve.getPointAt(0), rf(0) * Math.min(ky, kz), 12), ball(curve.getPointAt(1), rf(1) * Math.min(ky, kz), 12));
  }
  return out;
}
/** Elica (molla) attorno a un asse tra a e b. */
export function spring(a, b, R, r, turns) {
  const d = b.clone().sub(a), len = d.length(), q = qAlign(Y, d);
  const curve = new THREE.Curve();
  curve.getPoint = (t, out = V()) => out.set(Math.cos(t * turns * TAU) * R, t * len, Math.sin(t * turns * TAU) * R).applyQuaternion(q).add(a);
  return sweep(curve, { r, seg: sg(Math.round(turns * 18)), rad: 8 });
}
/** Solido di rotazione attorno all'asse z (ruote, mozzi, fanali). profile: [[raggio, z]]. */
export function lathe(profile, segs = 64, keepUV = false) {
  const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), sg(segs));
  g.rotateX(Math.PI / 2);
  if (!keepUV) g.deleteAttribute('uv');
  return g;
}
/** Solido di rotazione con asse lungo dir, base in p. profile: [[raggio, quota lungo l'asse]]. */
export function latheAt(profile, p, dir, segs = 48) {
  const g = new THREE.LatheGeometry(profile.map((q) => new THREE.Vector2(q[0], q[1])), sg(segs));
  g.deleteAttribute('uv');
  return place(g, p, qAlign(Y, dir));
}
/** Estrusione con bisello di una forma 2D (piano xy), spessore lungo z centrato su z0. */
export function extrude(shape, depth, z0 = 0, bevel = 0.004, segs = 3, curve = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: segs, curveSegments: sg(curve) });
  g.translate(0, 0, z0 - depth / 2);
  g.deleteAttribute('uv');
  return g;
}
/** Forma chiusa e liscia che passa per i punti (spline). */
export function smoothShape(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  s.splineThru([...pts.slice(1), pts[0]].map((p) => new THREE.Vector2(p[0], p[1])));
  return s;
}

/** Normali lisce anche sulle cuciture (vertici doppi nello stesso punto), da sites/tondo. */
export function smoothNormals(g) {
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
/**
 * Cubo-sfera deformato: niente poli, maglia uniforme. fn(x, y, z) riceve un punto della sfera unitaria
 * e ritorna il punto della superficie (Vector3). Serve per serbatoi, scocche, selle, codini.
 */
export function blob(fn, n = 22) {
  const g = new THREE.BoxGeometry(2, 2, 2, sg(n), sg(n), sg(n));
  g.deleteAttribute('uv');
  const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // proiezione cubo → sfera a densità uniforme
    const x = v.x, y = v.y, z = v.z, x2 = x * x, y2 = y * y, z2 = z * z;
    const sx = x * Math.sqrt(1 - y2 / 2 - z2 / 2 + (y2 * z2) / 3);
    const sy = y * Math.sqrt(1 - z2 / 2 - x2 / 2 + (z2 * x2) / 3);
    const sz = z * Math.sqrt(1 - x2 / 2 - y2 / 2 + (x2 * y2) / 3);
    const q = fn(sx, sy, sz);
    p.setXYZ(i, q.x, q.y, q.z);
  }
  return smoothNormals(g);
}
/** Superellissoide: sfera "squadrata" con esponenti (2 = tondo, più alto = più squadrato). */
export const sq = (v, e) => spow(v, 2 / e);

/**
 * Sezione chiusa qualsiasi trascinata lungo un percorso. section: [[lat, rad]] (poligono chiuso nel piano
 * della sezione), frame(t) → { p, n (radiale), b (laterale) }. Parafanghi, pedane, profili.
 */
export function sectionSweep(section, frame, segs = 40) {
  const S = sg(segs), R = section.length, pos = [], idx = [];
  for (let i = 0; i <= S; i++) {
    const { p, n, b } = frame(i / S);
    for (const [lat, rad] of section) pos.push(p.x + b.x * lat + n.x * rad, p.y + b.y * lat + n.y * rad, p.z + b.z * lat + n.z * rad);
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) {
    const a = i * R + j, b = i * R + ((j + 1) % R), c = a + R, d = b + R;
    idx.push(a, c, b, b, c, d);
  }
  // tappi alle estremità (ventaglio)
  const cap = (i, flip) => {
    const base = i * R;
    for (let j = 1; j < R - 1; j++) flip ? idx.push(base, base + j + 1, base + j) : idx.push(base, base + j, base + j + 1);
  };
  cap(0, false); cap(S, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Sezione a mezzaluna (parafango): larghezza w, spessore t, bombatura k. */
export function crescent(w, t, k, n = 12) {
  const out = [];
  for (let i = 0; i <= n; i++) { const s = -w / 2 + (w * i) / n; out.push([s, k * (1 - (2 * s / w) ** 2) + t]); }
  for (let i = n; i >= 0; i--) { const s = -w / 2 + (w * i) / n; out.push([s, k * (1 - (2 * s / w) ** 2)]); }
  return out;
}
/** Percorso ad arco di cerchio nel piano xy attorno a c, da a0 ad a1 (radianti). */
export const arcFrame = (c, r, a0, a1, z = 0) => (t) => {
  const a = a0 + (a1 - a0) * t, n = V(Math.cos(a), Math.sin(a), 0);
  return { p: V(c.x + n.x * r, c.y + n.y * r, z), n, b: Z };
};

/** Raccoglie geometrie per materiale e le fonde: una mesh per materiale per ogni parte rigida. */
export class Part {
  constructor() { this.b = {}; }
  add(mat, ...geos) {
    for (const g0 of geos.flat(4)) {
      if (!g0) continue;
      const g = g0.index ? g0.toNonIndexed() : g0;
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && /yre/i.test(mat))) g.deleteAttribute(k);
      if (/yre/i.test(mat) && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      (this.b[mat] ||= []).push(g);
    }
    return this;
  }
  build(mats, group = new THREE.Group()) {
    for (const k in this.b) {
      const m = new THREE.Mesh(mergeGeometries(this.b[k]), mats[k] || mats.dark);
      m.userData.mat = k;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    }
    return group;
  }
}

/* ───────── materiali ───────── */
let LIB = null;
export function library() {
  if (LIB) return LIB;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phy = (o) => new THREE.MeshPhysicalMaterial(o);
  LIB = {
    chrome: phy({ color: 0xf2f3f5, metalness: 1, roughness: 0.06, envMapIntensity: 1.35 }),
    alu: brushed(phy({ color: 0xc9ccd1, metalness: 1, roughness: 0.3 })),          // alluminio spazzolato
    polish: phy({ color: 0xdfe2e6, metalness: 1, roughness: 0.14 }),                 // alluminio lucidato
    cast: phy({ color: 0xa9acb0, metalness: 0.9, roughness: 0.5 }),                  // fusione grezza
    steel: std({ color: 0xbfc3c9, metalness: 1, roughness: 0.28 }),
    disc: brushed(phy({ color: 0xb7bac0, metalness: 1, roughness: 0.22 }), 1.6),
    frame: phy({ color: 0x141416, metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    dark: phy({ color: 0x1e1f23, metalness: 0.7, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.3 }),
    black: phy({ color: 0x0f1012, metalness: 0.2, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    plastic: phy({ color: 0x18191c, metalness: 0, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    rubber: std({ color: 0x151517, metalness: 0, roughness: 0.9 }),
    tyre: std({ color: 0x1a1a1c, metalness: 0, roughness: 0.84, normalMap: treadMap('road'), normalScale: new THREE.Vector2(1.2, 1.2) }),
    knobTyre: std({ color: 0x1b1b1d, metalness: 0, roughness: 0.88, normalMap: treadMap('side'), normalScale: new THREE.Vector2(1, 1) }),
    caliper: phy({ color: 0xc2361d, metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }),
    gold: phy({ color: 0xc89a3c, metalness: 1, roughness: 0.28 }),
    leather: leather(0x5a3220, 0xc08a62),
    leatherBlack: leather(0x16161a, 0x6a6a74),
    leatherCream: leather(0xe6dcc8, 0xffffff),
    stitch: std({ color: 0xe8dcc2, metalness: 0, roughness: 0.85 }),
    glass: phy({ color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.006, ior: 1.5, envMapIntensity: 1.2, transparent: QUALITY.lite, opacity: QUALITY.lite ? 0.25 : 1 }),
    lensRed: phy({ color: 0xb3100c, metalness: 0, roughness: 0.12, clearcoat: 1, emissive: 0x7a0402, emissiveIntensity: 0.4 }),
    lensAmber: phy({ color: 0xe08a14, metalness: 0, roughness: 0.15, clearcoat: 1, emissive: 0x5a2a00, emissiveIntensity: 0.3 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff1d6, emissiveIntensity: 0.25, roughness: 0.3 }),
    dial: phy({ color: 0x101114, metalness: 0, roughness: 0.6 }),
    dialMark: new THREE.MeshStandardMaterial({ color: 0xf1ead8, emissive: 0xf1ead8, emissiveIntensity: 0.15, roughness: 0.5 }),
    accent: phy({ color: 0xe8401c, metalness: 0.1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }),
  };
  return LIB;
}
function leather(c, sh) {
  return new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.55, sheen: 0.8, sheenRoughness: 0.45, sheenColor: new THREE.Color(sh), clearcoat: 0.25, clearcoatRoughness: 0.5 });
}
/** Alluminio spazzolato: rigatura fine lungo x (oggetto), in normale perturbata dal vertex shader al fragment. */
function brushed(m, k = 1) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBr = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBr;
      float brH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 q = vec2(length(vBr.xy) * 2400.0, vBr.z * 40.0);
        float h = brH(floor(q)) - 0.5;
        float fade = 1.0 - smoothstep(0.4, 1.2, length(fwidth(q)));
        normal = normalize(normal + vec3(h * 0.06 * ${k.toFixed(2)} * fade));
      }`);
  };
  m.customProgramCacheKey = () => 'brushed' + k;
  return m;
}

/** Battistrada come normal map calcolata da una mappa d'altezza (da sites/piega, con due disegni). */
const TREADS = {};
export function treadMap(kind) {
  if (TREADS[kind]) return TREADS[kind];
  const W = 256, H = 128, hgt = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1), c = Math.abs(v - 0.5);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      let h;
      if (kind === 'road') {
        if (c < 0.22) {
          h = 1;
          if (c < 0.01) h = 0.25;                                             // scanalatura centrale
          const d = (((u * 3 + c * 4 * (v > 0.5 ? 1 : -1) + 1) % (1 / 3)) + 1 / 3) % (1 / 3);
          if (d < 0.035 && c > 0.03 && c < 0.19) h = 0.2;                     // scanalature a freccia
          if (c > 0.2) h = 0.7;
        } else h = 0.5 + 0.2 * Math.exp(-((c - 0.33) ** 2) / 0.0005) + 0.1 * Math.exp(-((c - 0.4) ** 2) / 0.0002);
      } else {
        // fianco della gomma tassellata: due anelli e rigatura
        h = 0.5 + 0.22 * Math.exp(-((c - 0.34) ** 2) / 0.0006) + 0.04 * Math.sin(u * 600);
      }
      hgt[y * W + x] = h;
    }
  }
  const data = new Uint8Array(W * H * 4), k = 2.8;
  const at = (x, y) => hgt[clamp(y, 0, H - 1) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * k, ny = -(at(x, y + 1) - at(x, y - 1)) * k;
    const l = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
    data[i] = ((nx / l) * 0.5 + 0.5) * 255; data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(kind === 'road' ? 10 : 30, 1);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return (TREADS[kind] = t);
}

/* ───────── vernice: maschera 3D dipinta, flake metallizzato, trasparente ───────── */
const PAINT_HEAD = /* glsl */`
uniform float uUseVol, uWave, uFlake, uGloss;
uniform vec3 uColor, uPrimer, uWaveCol, uBoxMin, uBoxSize;
uniform sampler3D uVol;
varying vec3 vPaintP;
float pmHash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pmNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pmHash(i), pmHash(i + vec3(1,0,0)), f.x), mix(pmHash(i + vec3(0,1,0)), pmHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pmHash(i + vec3(0,0,1)), pmHash(i + vec3(1,0,1)), f.x), mix(pmHash(i + vec3(0,1,1)), pmHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float pM = 1.0;
vec3 pCol = vec3(1.0);
`;
/**
 * Vernice carrozzeria. Con uUseVol = 1 il colore e la copertura arrivano da una texture 3D (la cabina di
 * verniciatura); altrimenti tinta piena uColor. uWave fa passare l'onda di colore (0 → 1, da davanti a dietro).
 */
export function paintMaterial(color = 0xb22a1c) {
  const U = {
    uUseVol: { value: 0 }, uWave: { value: -1 }, uFlake: { value: 0.35 }, uGloss: { value: 1 },
    uColor: { value: new THREE.Color(color) }, uPrimer: { value: new THREE.Color(0x9b9d99) }, uWaveCol: { value: new THREE.Color(color) },
    uBoxMin: { value: V(-1, 0, -0.4) }, uBoxSize: { value: V(2, 1.2, 0.8) },
    uVol: { value: null }, uInvRoot: { value: new THREE.Matrix4() },
  };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.45, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uInvRoot;\nvarying vec3 vPaintP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaintP = (uInvRoot * modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PAINT_HEAD)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        {
          vec4 pv = vec4(uColor, 1.0);
          if (uUseVol > 0.5) pv = texture(uVol, clamp((vPaintP - uBoxMin) / uBoxSize, 0.0, 1.0));
          // bordo dello spruzzo: rumore a due scale = puntinato dell'aerografo
          float n = pmNoise(vPaintP * 70.0) * 0.6 + pmNoise(vPaintP * 330.0) * 0.4;
          float m = smoothstep(0.34, 0.62, pv.a + (n - 0.5) * 0.42 * (1.0 - pv.a * pv.a));
          vec3 c = pv.rgb;
          // onda di verniciatura completa: un fronte che corre da davanti a dietro con il bordo mosso
          float wx = 1.0 - (vPaintP.x - uBoxMin.x) / uBoxSize.x + 0.035 * sin(vPaintP.y * 23.0 + vPaintP.z * 17.0);
          float wk = 1.0 - smoothstep(uWave - 0.025, uWave + 0.025, wx);
          float rim = exp(-pow((wx - uWave) * 26.0, 2.0)) * step(-0.5, uWave) * step(uWave, 1.2);
          c = mix(c, uWaveCol, wk); m = max(m, wk);
          pM = m; pCol = c;
          diffuseColor.rgb = mix(uPrimer, c, m) + rim * 0.25 * uWaveCol;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.66, roughnessFactor, pM);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(0.0, metalnessFactor, pM);')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        {
          // flake: scaglie di metallo sotto il trasparente, solo dove c'è vernice e solo se più grandi di un pixel
          vec3 q = vPaintP * 1100.0;
          float fade = (1.0 - smoothstep(0.35, 1.1, length(fwidth(q)))) * pM * uFlake;
          vec3 h = vec3(pmHash(floor(q)), pmHash(floor(q) + 7.1), pmHash(floor(q) + 3.7)) - 0.5;
          normal = normalize(normal + h * 0.9 * fade);
        }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= pM * uGloss;');
  };
  m.customProgramCacheKey = () => 'rombo-paint';
  m.userData.U = U;
  return m;
}

/* ───────── lettere 3D estruse dal carattere del sito (glifi.json, Anybody 150/900) ───────── */
let GLYPHS = null;
export async function loadGlyphs(url) {
  if (GLYPHS) return GLYPHS;
  try { GLYPHS = await (await fetch(url)).json(); } catch { GLYPHS = { upm: 1000, cap: 700, g: {} }; }
  return GLYPHS;
}
/** Geometria di un testo estruso. size = altezza delle maiuscole in metri; ritorna geometria centrata. */
export function textGeo(str, size, depth, { bevel = 0.06, spacing = 0.02, curve = 6 } = {}) {
  const G = GLYPHS; const k = size / G.cap; const geos = []; let x = 0;
  for (const ch of str) {
    const gl = G.g[ch];
    if (!gl) { x += G.cap * 0.5 * k; continue; }
    const path = new THREE.ShapePath();
    for (const c of gl.p) {
      if (c[0] === 'm') path.moveTo(x + c[1] * k, c[2] * k);
      else if (c[0] === 'l') path.lineTo(x + c[1] * k, c[2] * k);
      else if (c[0] === 'q') path.quadraticCurveTo(x + c[1] * k, c[2] * k, x + c[3] * k, c[4] * k);
      else if (c[0] === 'c') path.bezierCurveTo(x + c[1] * k, c[2] * k, x + c[3] * k, c[4] * k, x + c[5] * k, c[6] * k);
    }
    const shapes = path.toShapes(true);
    if (shapes.length) {
      const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: bevel > 0, bevelThickness: depth * bevel * 4, bevelSize: size * bevel * 0.35, bevelSegments: 2, curveSegments: curve });
      g.deleteAttribute('uv');
      geos.push(g);
    }
    x += gl.a * k + size * spacing;
  }
  const g = geos.length ? mergeGeometries(geos) : new THREE.BoxGeometry(0.001, 0.001, 0.001);
  g.computeBoundingBox();
  const c = V(); g.boundingBox.getCenter(c);
  g.translate(-c.x, -c.y, -c.z);
  return g;
}

/** Ombra di contatto: texture radiale sfumata (piano a terra sotto il mezzo). */
export function contactTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.35, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
