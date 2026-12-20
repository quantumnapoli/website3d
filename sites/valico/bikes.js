// VALICO — sei bici costruite solo in codice (Three.js), una per tipo: corsa aero, gravel, crono, pista, città, trail.
// Unità: metri, misure da bici vera (ruote 700C / 29", pedivelle 172,5 mm). Assi: x avanti, y alto, z verso il lato
// della catena (destra del ciclista). Origine: a terra, a metà tra i due mozzi.
// Ogni bici nasce da una geometria di telaio (angoli di sterzo e sella, foderi, interasse, stack/reach) e da parti
// scelte per tipo: sezioni a profilo tronco (Kamm) per le aero, tubi tondi con congiunzioni cromate per la pista,
// forcella ammortizzata per la trail, parafanghi e portapacchi per la città. Materiali fisici: vernice con trasparente
// e scaglie metalliche (patch del fragment shader), carbonio con trama a saia, alluminio satinato e lucido, cromo,
// gomma con battistrada in normal map o tasselli veri, para, nastro avvolto a spirale sul manubrio.
// Parti di utilità (sweep, lathe, corone dentate, percorso della catena) adattate da sites/piega/bike.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0), Z = V(0, 0, 1);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

/** Qualità: su telefono meno segmenti (la forma resta la stessa). Va impostata prima di creare le bici. */
export const QUALITY = { lite: false };
const sg = (n) => (QUALITY.lite ? Math.max(6, Math.round(n * 0.6)) : n);

/* ───────────────────────── materiali ───────────────────────── */

/** Scaglie metalliche sotto il trasparente: la normale di base viene disturbata a celle (spazio oggetto),
 *  quella del clearcoat resta liscia. Così la vernice luccica a puntini senza perdere il riflesso pulito. */
function flakePatch(mat, amount) {
  mat.userData.flake = { value: amount };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFlake = mat.userData.flake;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP; uniform float uFlake;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 cell = floor(vOP * 700.0);
        float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 rnd = vec3(h, fract(h * 13.71), fract(h * 71.37)) - 0.5;
        normal = normalize(normal + rnd * uFlake); }`);
  };
  mat.customProgramCacheKey = () => 'flake';
  return mat;
}
/** Carbonio a vista: trama a saia 2×2 calcolata in spazio oggetto sul piano più frontale (niente UV). */
function carbonPatch(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(vON); vec2 q = an.z > an.x && an.z > an.y ? vOP.xy : an.x > an.y ? vOP.zy : vOP.xz;
        q *= 190.0; vec2 f = fract(q); vec2 c = floor(q);
        float w = mod(c.x + c.y, 4.0) < 2.0 ? sin(f.x * 3.14159) : sin(f.y * 3.14159);
        diffuseColor.rgb *= 0.62 + 0.55 * w; }`);
  };
  mat.customProgramCacheKey = () => 'carbon';
  return mat;
}

let LIB = null;
function library() {
  if (LIB) return LIB;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phy = (o) => new THREE.MeshPhysicalMaterial(o);
  LIB = {
    alu: std({ color: 0xd5d8dd, metalness: 1, roughness: 0.22 }),
    satin: std({ color: 0xaeb2b9, metalness: 1, roughness: 0.42 }),
    chrome: std({ color: 0xe8ebef, metalness: 1, roughness: 0.08 }),
    steel: std({ color: 0xc4c7cd, metalness: 1, roughness: 0.3 }),
    rotor: std({ color: 0xb9bcc2, metalness: 1, roughness: 0.34 }),
    dark: phy({ color: 0x1f2024, metalness: 0.7, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
    black: phy({ color: 0x141518, metalness: 0.1, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    carbon: carbonPatch(phy({ color: 0x2a2c31, metalness: 0.25, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06 })),
    gold: std({ color: 0xd9a74a, metalness: 1, roughness: 0.25 }),
    rubber: std({ color: 0x161618, metalness: 0, roughness: 0.86 }),
    knob: std({ color: 0x1b1b1d, metalness: 0, roughness: 0.8 }),
    gum: std({ color: 0xb4824e, metalness: 0, roughness: 0.74 }),
    cream: std({ color: 0xe6dcc4, metalness: 0, roughness: 0.7 }),
    tyre: std({ color: 0x1b1b1d, metalness: 0, roughness: 0.8, normalMap: treadMap(), normalScale: new THREE.Vector2(0.9, 0.9) }),
    leather: phy({ color: 0x1b1b1e, metalness: 0, roughness: 0.55, sheen: 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color(0x6f6f78), clearcoat: 0.2, clearcoatRoughness: 0.5 }),
    brown: phy({ color: 0x86472a, metalness: 0, roughness: 0.5, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xd09a70), clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    tape: std({ color: 0x1c1c1f, metalness: 0, roughness: 0.78 }),
    foam: std({ color: 0x202024, metalness: 0, roughness: 0.95 }),
    glass: phy({ color: 0xfff6e0, metalness: 0, roughness: 0.05, emissive: 0xfff1cf, emissiveIntensity: 0.35, clearcoat: 1 }),
    red: phy({ color: 0xd2271d, metalness: 0.1, roughness: 0.25, clearcoat: 1 }),
  };
  return LIB;
}
/** La vernice sotto il tone mapping perde saturazione: il colore di base va un po' più pieno e più scuro. */
export function paintColor(hex) {
  const c = new THREE.Color(hex), hsl = {};
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.08), hsl.l * (hsl.l > 0.85 ? 0.9 : 0.82));
}

/** Battistrada in normal map (solo per le gomme lisce): rombi fini al centro, fianco con due anelli. */
let TREAD = null;
function treadMap() {
  if (TREAD) return TREAD;
  const W = 128, H = 64, hgt = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1), c = Math.abs(v - 0.5);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      let h;
      if (c < 0.22) {
        const a = Math.abs(((u * 6 + c * 9) % 1) - 0.5), b = Math.abs(((u * 6 - c * 9) % 1 + 1) % 1 - 0.5);
        h = c < 0.08 ? 1 : 0.85 + 0.15 * Math.min(1, Math.min(a, b) * 6);
      } else h = 0.55 + 0.2 * Math.exp(-((c - 0.32) ** 2) / 0.0008) + 0.1 * Math.exp(-((c - 0.4) ** 2) / 0.0003);
      hgt[y * W + x] = h;
    }
  }
  const data = new Uint8Array(W * H * 4), k = 2.4;
  const at = (x, y) => hgt[clamp(y, 0, H - 1) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * k, ny = -(at(x, y + 1) - at(x, y - 1)) * k;
    const l = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
    data[i] = ((nx / l) * 0.5 + 0.5) * 255; data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  TREAD = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  TREAD.wrapS = THREE.RepeatWrapping; TREAD.wrapT = THREE.ClampToEdgeWrapping;
  TREAD.repeat.set(40, 1);
  TREAD.magFilter = THREE.LinearFilter; TREAD.minFilter = THREE.LinearMipmapLinearFilter; TREAD.generateMipmaps = true;
  TREAD.anisotropy = 4;
  TREAD.needsUpdate = true;
  return TREAD;
}

/* ───────────────────────── mattoni geometrici ───────────────────────── */
const _mx = new THREE.Matrix4();
function place(geo, pos, quat, scale) {
  _mx.compose(pos || V(0, 0, 0), quat || new THREE.Quaternion(), scale || V(1, 1, 1));
  geo.applyMatrix4(_mx);
  return geo;
}
const qAlign = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to.clone().normalize());
const qz = (a) => new THREE.Quaternion().setFromAxisAngle(Z, a);
function cyl(a, b, r0, r1 = r0, rad = 16, open = false) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sg(rad), 1, open);
  return place(g, a.clone().addScaledVector(d, 0.5), qAlign(Y, d));
}
const ball = (p, r, rad = 16) => place(new THREE.SphereGeometry(r, sg(rad), Math.max(6, sg(rad) >> 1)), p);
const rbox = (w, h, d, r, pos, quat) => place(new RoundedBoxGeometry(w, h, d, 2, r), pos, quat);
const zs = (p, z) => V(p.x, p.y, z);
const mirror = (fn) => [fn(1), fn(-1)].flat();
const along = (p, dir, t) => p.clone().addScaledVector(dir, t);

/** Sezione a profilo tronco (Kamm): bordo d'attacco tondo, coda tagliata. a = corda (-1..1, +1 davanti), b = spessore (-1..1). */
const KAMM = (() => {
  const n = 12, up = [], cut = 0.72, T = 0.42;
  const th = (x) => 5 * T * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
  for (let i = 0; i <= n; i++) { const x = cut * (1 - Math.cos((i / n) * Math.PI)) / 2; up.push([x, th(x)]); }
  const tMax = Math.max(...up.map((p) => p[1]));
  const pts = [];
  for (let i = up.length - 1; i >= 0; i--) pts.push(up[i]);                // dorso dal taglio al bordo d'attacco
  for (let i = 1; i < up.length; i++) pts.push([up[i][0], -up[i][1]]);    // ventre dal bordo d'attacco al taglio
  return (R) => {
    const out = [];
    const L = pts.length;
    for (let j = 0; j < R; j++) {
      const f = (j / R) * L, i = Math.floor(f) % L, k = (i + 1) % L, t = f - Math.floor(f);
      const x = pts[i][0] + (pts[k][0] - pts[i][0]) * t, y = pts[i][1] + (pts[k][1] - pts[i][1]) * t;
      out.push([1 - (x / cut) * 2, y / tMax]);
    }
    return out;
  };
})();

/**
 * Tubo estruso lungo una curva. o.r raggio (o funzione t → raggio); o.ky, o.kz schiacciamento (ky nel piano della bici,
 * kz di lato); o.sq esponente della superellisse; o.kamm = ±1 profilo tronco con il bordo d'attacco verso ±N;
 * o.planar: sezione orientata con l'asse z (curve nel piano xy, come i tubi del telaio);
 * o.helix = { pitch, amp }: rilievo a spirale (nastro del manubrio).
 */
function sweep(pts, o = {}) {
  const curve = pts.isCurve ? pts : pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const rf = typeof o.r === 'function' ? o.r : () => o.r;
  const S = o.seg ?? (pts.length === 2 && !o.helix ? (typeof o.r === 'function' ? 6 : 1) : sg(o.helix ? 90 : 24));
  const R = sg(o.rad ?? 18), ex = o.sq ?? 2, ky = o.ky ?? 1, kz = o.kz ?? 1;
  const sec = o.kamm ? KAMM(R).map(([a, b]) => [a * o.kamm, b]) : null;
  const fr = o.planar ? null : curve.computeFrenetFrames(S, false);
  const len = o.helix ? curve.getLength() : 0;
  const pos = [], idx = [];
  const P = V(0, 0, 0), T = V(0, 0, 0), N = V(0, 0, 0), B = V(0, 0, 0);
  const pw = (c) => Math.sign(c) * Math.abs(c) ** (2 / ex);
  for (let i = 0; i <= S; i++) {
    const t = i / S;
    curve.getPointAt(t, P);
    if (o.planar) { curve.getTangentAt(t, T); B.copy(Z); N.crossVectors(B, T).normalize(); B.crossVectors(T, N).normalize(); }
    else { N.copy(fr.normals[i]); B.copy(fr.binormals[i]); }
    const r = rf(t);
    for (let j = 0; j < R; j++) {
      const th = (j / R) * TAU;
      let a, b;
      if (sec) { a = sec[j][0] * r * ky; b = sec[j][1] * r * kz; }
      else { a = pw(Math.cos(th)) * r * ky; b = pw(Math.sin(th)) * r * kz; }
      if (o.helix) {
        const ph = (((t * len) / o.helix.pitch + th / TAU) % 1 + 1) % 1;
        const k = 1 + o.helix.amp * (ph < 0.1 ? ph / 0.1 : ph > 0.9 ? (1 - ph) / 0.1 : 1);
        a *= k; b *= k;
      }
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
    const rr = (t) => rf(t) * Math.min(ky, kz) * (o.kamm ? 0.98 : 1);
    out.push(ball(curve.getPointAt(0), rr(0)), ball(curve.getPointAt(1), rr(1)));
  }
  return out;
}
/** Solido di rotazione attorno all'asse z (ruote, mozzi, manopole). */
function lathe(profile, segs = 64, keepUV = false, phiLen = TAU, phi0 = 0) {
  const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), sg(segs), phi0, phiLen);
  g.rotateX(Math.PI / 2);
  if (!keepUV) g.deleteAttribute('uv');
  return g;
}

/** Raccoglie geometrie per materiale e le fonde: una mesh per materiale. */
class Part {
  constructor() { this.b = {}; }
  add(mat, ...geos) {
    for (const g0 of geos.flat(3)) {
      if (!g0) continue;
      const g = g0.index ? g0.toNonIndexed() : g0;
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      (this.b[mat] ||= []).push(g);
    }
    return this;
  }
  geos() { const o = {}; for (const k in this.b) o[k] = mergeGeometries(this.b[k]); return o; }
}
function meshes(group, geos, mats) {
  for (const k in geos) {
    const m = new THREE.Mesh(geos[k], mats[k] || mats.dark);
    m.userData.mat = k;
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

/* ───────────────────────── corone, pignoni, dischi ───────────────────────── */
function sprocket(teeth, r, holes = 0, inner = 0.3, depth = 0.0024) {
  const sh = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, ph = i % 4;
    const rr = ph === 0 || ph === 3 ? r - 0.0045 : r + 0.0012;
    const aa = a + (ph === 1 ? 0.12 : ph === 2 ? -0.12 : 0) * (TAU / teeth);
    if (i === 0) sh.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); else sh.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
  }
  sh.closePath();
  if (holes) {
    for (let k = 0; k < holes; k++) {
      const a0 = (k / holes) * TAU + 0.2, a1 = ((k + 1) / holes) * TAU - 0.2, ro = r - 0.012, ri = r * inner + 0.01;
      const p = new THREE.Path();
      p.absarc(0, 0, ro, a0, a1, false);
      p.absarc(0, 0, ri, a1 - 0.12, a0 + 0.12, true);
      p.closePath();
      sh.holes.push(p);
    }
  } else { const p = new THREE.Path(); p.absarc(0, 0, Math.min(0.017, r * 0.55), 0, TAU, true); sh.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}
/** Disco del freno: pista forata e ragno a sei bracci. */
function rotorGeo(ro) {
  const sh = new THREE.Shape();
  sh.absarc(0, 0, ro, 0, TAU, false);
  const track = ro - 0.016;
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * TAU + 0.24, a1 = ((k + 1) / 6) * TAU - 0.24;
    const p = new THREE.Path();
    p.absarc(0, 0, track - 0.002, a0, a1, false);
    p.absarc(0, 0, 0.03, a1 - 0.25, a0 + 0.25, true);
    p.closePath();
    sh.holes.push(p);
  }
  const nH = 24;
  for (let k = 0; k < nH; k++) {
    const a = (k / nH) * TAU + 0.07, rr = track + 0.006 + (k % 2) * 0.004;
    const p = new THREE.Path(); p.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.0022, 0, TAU, true); sh.holes.push(p);
  }
  const c = new THREE.Path(); c.absarc(0, 0, 0.012, 0, TAU, true); sh.holes.push(c);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0018, bevelEnabled: false, curveSegments: sg(48) });
  g.translate(0, 0, -0.0009);
  return g;
}

/* ───────────────────────── catena ───────────────────────── */
function beltPath(circles) {
  const n = circles.length, nrm = [];
  for (let i = 0; i < n; i++) {
    const A = circles[i], Bc = circles[(i + 1) % n];
    const dx = Bc.x - A.x, dy = Bc.y - A.y, L = Math.hypot(dx, dy), base = Math.atan2(dy, dx), off = Math.acos(clamp((A.r - Bc.r) / L, -1, 1));
    let best = base + off;
    for (const s of [1, -1]) {
      const a = base + s * off, nx = Math.cos(a), ny = Math.sin(a);
      const ux = Bc.x + nx * Bc.r - (A.x + nx * A.r), uy = Bc.y + ny * Bc.r - (A.y + ny * A.r);
      if (ux * -ny + uy * nx > 0) best = a;
    }
    nrm.push(best);
  }
  const segs = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const C = circles[i], sgn = Math.sign(C.r), ar = Math.abs(C.r);
    const aIn = nrm[(i - 1 + n) % n] + (sgn < 0 ? Math.PI : 0), aOut = nrm[i] + (sgn < 0 ? Math.PI : 0);
    let sw = sgn > 0 ? aOut - aIn : aIn - aOut;
    sw = ((sw % TAU) + TAU) % TAU;
    segs.push({ arc: true, C, a0: aIn, dir: sgn, len: sw * ar, s0: total }); total += sw * ar;
    const Bc = circles[(i + 1) % n], a = nrm[i];
    const x0 = C.x + Math.cos(a) * C.r, y0 = C.y + Math.sin(a) * C.r, x1 = Bc.x + Math.cos(a) * Bc.r, y1 = Bc.y + Math.sin(a) * Bc.r;
    const len = Math.hypot(x1 - x0, y1 - y0);
    segs.push({ arc: false, x0, y0, dx: (x1 - x0) / len, dy: (y1 - y0) / len, len, s0: total }); total += len;
  }
  return {
    total,
    at(s, out) {
      s = ((s % total) + total) % total;
      let k = 0;
      while (k < segs.length - 1 && s > segs[k].s0 + segs[k].len) k++;
      const g = segs[k], d = s - g.s0;
      if (g.arc) {
        const ar = Math.abs(g.C.r), a = g.a0 + g.dir * (d / ar);
        out.x = g.C.x + Math.cos(a) * ar; out.y = g.C.y + Math.sin(a) * ar;
        out.ang = a + g.dir * (Math.PI / 2);
      } else { out.x = g.x0 + g.dx * d; out.y = g.y0 + g.dy * d; out.ang = Math.atan2(g.dy, g.dx); }
      return out;
    },
  };
}
let LINK = null;
function chainLinkGeo() {
  if (LINK) return LINK;
  const P = new Part(), pitch = 0.0127;
  P.add('l', mirror((s) => rbox(pitch + 0.006, 0.0068, 0.0009, 0.0004, V(pitch / 2, 0, s * 0.0042))));
  P.add('l', cyl(V(0, 0, -0.0048), V(0, 0, 0.0048), 0.0019, 0.0019, 6));
  return (LINK = P.geos().l);
}

/* ───────────────────────── geometrie dei sei tipi ───────────────────────── */
// R raggio esterno della gomma; a, b semiassi della sezione della gomma; wb interasse; drop abbassamento del movimento
// centrale; cs foderi bassi; hta/sta angoli di sterzo e sella; st tubo sella; ht tubo sterzo; fork asse-testa forcella;
// rake avanzamento; saddle altezza sella dal movimento centrale; stem/stemA attacco (lunghezza, gradi sull'orizzonte);
// hub semi-larghezza del mozzo posteriore; ss quanto scendono gli obliqui sul tubo sella.
const TYPES = {
  corsa: { R: 0.338, a: 0.0135, b: 0.0142, wb: 0.99, drop: 0.07, cs: 0.41, hta: 73, sta: 73.5, st: 0.5, ht: 0.15, fork: 0.37, rake: 0.045, saddle: 0.73, stem: 0.11, stemA: 0, hub: 0.071, ss: 0.17, rotor: 0.08 },
  gravel: { R: 0.353, a: 0.021, b: 0.0225, wb: 1.03, drop: 0.072, cs: 0.425, hta: 71.5, sta: 73, st: 0.48, ht: 0.16, fork: 0.395, rake: 0.05, saddle: 0.72, stem: 0.09, stemA: 8, hub: 0.071, ss: 0.06, rotor: 0.08 },
  crono: { R: 0.336, a: 0.012, b: 0.0125, wb: 1.0, drop: 0.07, cs: 0.405, hta: 73, sta: 78, st: 0.48, ht: 0.12, fork: 0.37, rake: 0.045, saddle: 0.72, stem: 0.09, stemA: -3, hub: 0.071, ss: 0.2, rotor: 0.08 },
  pista: { R: 0.336, a: 0.0115, b: 0.012, wb: 0.96, drop: 0.055, cs: 0.39, hta: 74.5, sta: 74.5, st: 0.53, ht: 0.14, fork: 0.36, rake: 0.035, saddle: 0.74, stem: 0.12, stemA: -4, hub: 0.06, ss: 0.035, rotor: 0 },
  citta: { R: 0.35, a: 0.0195, b: 0.02, wb: 1.08, drop: 0.065, cs: 0.45, hta: 69, sta: 70, st: 0.44, ht: 0.18, fork: 0.38, rake: 0.05, saddle: 0.70, stem: 0.06, stemA: 30, hub: 0.068, ss: 0.05, rotor: 0.08 },
  mtb: { R: 0.37, a: 0.029, b: 0.031, wb: 1.17, drop: 0.035, cs: 0.435, hta: 65.5, sta: 75, st: 0.43, ht: 0.11, fork: 0.56, rake: 0.044, saddle: 0.70, stem: 0.045, stemA: 5, hub: 0.074, ss: 0.07, rotor: 0.09 },
};
function geom(type) {
  const t = TYPES[type];
  const G = { ...t, type };
  G.AX_R = V(-t.wb / 2, t.R); G.AX_F = V(t.wb / 2, t.R);
  G.BB = V(-t.wb / 2 + Math.sqrt(t.cs ** 2 - t.drop ** 2), t.R - t.drop);
  G.STEER = V(-Math.cos(t.hta * D2R), Math.sin(t.hta * D2R));
  G.PERP = V(Math.sin(t.hta * D2R), Math.cos(t.hta * D2R));
  G.SEAT = V(-Math.cos(t.sta * D2R), Math.sin(t.sta * D2R));
  const axisPt = G.AX_F.clone().addScaledVector(G.PERP, -t.rake);
  G.CROWN = along(axisPt, G.STEER, t.fork);
  G.HB = along(G.CROWN, G.STEER, 0.012);
  G.HT = along(G.HB, G.STEER, t.ht);
  G.ST_TOP = along(G.BB, G.SEAT, t.st);
  G.SAD = along(G.BB, G.SEAT, t.saddle);
  G.ST_TOP_IN = along(G.BB, G.SEAT, t.st - 0.03);
  G.SS_TOP = along(G.BB, G.SEAT, t.st - t.ss);
  G.STEM0 = along(G.HT, G.STEER, 0.035);
  const sa = t.stemA * D2R;
  G.BAR = G.STEM0.clone().add(V(Math.cos(sa) * t.stem, Math.sin(sa) * t.stem));
  return G;
}

/* ───────────────────────── ruote ───────────────────────── */
function rimProfile(d, w, bulge = 1) {
  // da bordo esterno (lato +z) al fondo e ritorno: sezione chiusa in (r, z)
  const top = 0.3155, bot = 0.311 - d;
  const P = [[top, w * 0.92], [top - 0.0015, w]];
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const t = i / n, r = top - 0.0015 - (top - 0.0015 - bot) * t;
    const ww = w * (1 + (bulge - 1) * Math.sin(t * Math.PI * 0.8)) * Math.cos(t ** 3 * Math.PI / 2 * 0.92);
    P.push([r, ww]);
  }
  P.push([bot, 0]);
  const back = P.slice(0, -1).reverse().map(([r, z]) => [r, -z]);
  return [...P, ...back];
}
function hubProfile(front, hw) {
  const fl = front ? 0.03 : 0.035;
  return [[0.007, -hw], [0.012, -hw + 0.004], [0.012, -fl - 0.004], [0.024, -fl - 0.002], [0.024, -fl + 0.002], [0.014, -fl + 0.006], [0.0125, 0], [0.014, fl - 0.006], [0.024, fl - 0.002], [0.024, fl + 0.002], [0.012, fl + 0.004], [0.012, hw - 0.004], [0.007, hw]];
}
function tyreGeos(G, gum) {
  // battistrada nero al centro, fianchi in para (o neri): due torniture
  const rc = G.R - G.a, mk = (th0, th1, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const th = th0 + (i / n) * (th1 - th0);
      const flat = 1 - 0.06 * Math.cos(th) ** 8;
      pts.push([rc + G.a * Math.cos(th) * flat, G.b * Math.sin(th)]);
    }
    return pts;
  };
  const lim = 0.74 * Math.PI;
  if (!gum) return { tread: lathe(mk(-lim, lim, 26), 150, true) };
  return { tread: lathe(mk(-0.42 * Math.PI, 0.42 * Math.PI, 16), 150, true), side: [lathe(mk(0.42 * Math.PI, lim, 8), 150), lathe(mk(-lim, -0.42 * Math.PI, 8), 150)] };
}
/** Tasselli veri (gravel e trail): file sfalsate sul battistrada e sulle spalle. */
function knobGeos(G, kind) {
  const P = new Part(), rc = G.R - G.a;
  const rows = kind === 'mtb'
    ? [{ th: 0.09, n: 38, w: 0.011, l: 0.016, h: 0.0055, off: 0 }, { th: -0.09, n: 38, w: 0.011, l: 0.016, h: 0.0055, off: 0.5 }, { th: 0.62, n: 40, w: 0.009, l: 0.019, h: 0.006, off: 0.25 }, { th: -0.62, n: 40, w: 0.009, l: 0.019, h: 0.006, off: 0.75 }]
    : [{ th: 0, n: 64, w: 0.007, l: 0.006, h: 0.0028, off: 0 }, { th: 0.36, n: 56, w: 0.006, l: 0.008, h: 0.003, off: 0.5 }, { th: -0.36, n: 56, w: 0.006, l: 0.008, h: 0.003, off: 0 }, { th: 0.75, n: 48, w: 0.006, l: 0.01, h: 0.0032, off: 0.25 }, { th: -0.75, n: 48, w: 0.006, l: 0.01, h: 0.0032, off: 0.75 }];
  const base = new RoundedBoxGeometry(1, 1, 1, 1, 0.18);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const r of rows) {
    const n = QUALITY.lite ? Math.round(r.n * 0.75) : r.n;
    for (let i = 0; i < n; i++) {
      const phi = ((i + r.off) / n) * TAU;
      const rr = rc + G.a * Math.cos(r.th), z = G.b * Math.sin(r.th);
      const p = V(Math.cos(phi) * rr, Math.sin(phi) * rr, z);
      const nrm = V(Math.cos(r.th) * Math.cos(phi), Math.cos(r.th) * Math.sin(phi), Math.sin(r.th) * (G.a / G.b)).normalize();
      p.addScaledVector(nrm, r.h * 0.35);
      // asse y lungo la normale, x lungo la circonferenza
      const tang = V(-Math.sin(phi), Math.cos(phi), 0);
      const zx = tang.clone().cross(nrm).normalize();
      m.makeBasis(tang, nrm, zx);
      q.setFromRotationMatrix(m);
      e.set(0, 0, 0);
      const g = base.clone();
      g.scale(r.l, r.h, r.w);
      place(g, p, q);
      P.add('knob', g);
    }
  }
  return P.geos().knob;
}
function wheelGeos(G, kind, front) {
  const P = new Part();
  const hw = front ? 0.05 : G.hub;
  const rimW = G.type === 'mtb' ? 0.0155 : G.type === 'gravel' ? 0.013 : 0.0115;
  let rimMat = 'rim';
  if (kind === 'lenti') {
    // ruota lenticolare: due calotte appena convesse dal mozzo al cerchio
    const prof = [];
    for (let i = 0; i <= 12; i++) { const r = 0.03 + (0.3155 - 0.03) * (i / 12); prof.push([r, 0.003 + 0.033 * Math.cos((i / 12) * Math.PI / 2) ** 1.2 + 0.009 * (1 - i / 12)]); }
    P.add('carbon', lathe(prof.slice().reverse(), 120), lathe(prof.map(([r, z]) => [r, -z]), 120));
    P.add('carbon', lathe([[0.3155, 0.0106], [0.3175, 0], [0.3155, -0.0106]], 120));
    P.add('dark', lathe([[0.001, 0.046], [0.02, 0.045], [0.03, 0.04]], 32), lathe([[0.03, -0.04], [0.02, -0.045], [0.001, -0.046]], 32));
  } else if (kind === 'tri') {
    // tre razze in carbonio con cerchio alto: disco con tre finestre, spigoli smussati
    P.add('carbon', lathe(rimProfile(0.055, 0.012, 1.25), 120));
    const sh = new THREE.Shape(); sh.absarc(0, 0, 0.262, 0, TAU, false);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + Math.PI / 2, b = ((k + 1) / 3) * TAU + Math.PI / 2, ro = 0.258, ri = 0.06;
      const p = new THREE.Path();
      p.absarc(0, 0, ro, a + 0.11, b - 0.11, false);
      p.absarc(0, 0, ri, b - 0.62, a + 0.62, true);
      p.closePath();
      sh.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 3, curveSegments: sg(48) });
    g.translate(0, 0, -0.006);
    P.add('carbon', g);
    P.add('dark', lathe(hubProfile(true, hw), 32));
  } else {
    const deep = kind === 'aero' ? 0.05 : kind === 'aero80' ? 0.08 : G.type === 'citta' ? 0.018 : 0.022;
    const carbonRim = kind === 'aero' || kind === 'aero80';
    rimMat = carbonRim ? 'carbon' : G.type === 'citta' ? 'alu' : 'dark';
    P.add(rimMat, lathe(rimProfile(deep, rimW, carbonRim ? 1.22 : 1.04), 120));
    P.add('dark', lathe(hubProfile(front, hw), 36));
    const n = kind === 'aero' ? 24 : kind === 'aero80' ? 18 : G.type === 'citta' ? 36 : G.type === 'mtb' ? 32 : 28;
    const rimR = 0.311 - deep + 0.003, fl = front ? 0.03 : 0.035;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, a = (i / n) * TAU;
      const radial = front && (kind === 'aero' || kind === 'aero80');
      const b = radial ? a : a + (i % 4 < 2 ? 1 : -1) * (TAU / n) * 2.6;      // incrocio in terza
      const h = V(Math.cos(radial ? a : b - (b - a) * 2) * 0.021, Math.sin(radial ? a : b - (b - a) * 2) * 0.021, side * fl);
      const r = V(Math.cos(a) * rimR, Math.sin(a) * rimR, side * 0.002);
      if (kind === 'aero' || kind === 'aero80') {
        // raggi a lama: lato sottile nel verso di marcia
        const d = r.clone().sub(h), len = d.length(), y = d.normalize();
        const tg = V(-Math.sin(a), Math.cos(a), 0), x = tg.clone().sub(y.clone().multiplyScalar(tg.dot(y))).normalize(), zz = x.clone().cross(y);
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, zz));
        P.add('black', place(new THREE.BoxGeometry(0.0009, len, 0.0026), h.clone().lerp(r, 0.5), q));
      } else {
        P.add('steel', cyl(h, r, 0.00105, 0.00105, 5, true));
        P.add('steel', cyl(r.clone().lerp(h, 0.035), r, 0.0021, 0.0021, 6));
      }
    }
  }
  // valvola
  P.add('steel', cyl(V(0.296, 0, 0.003), V(0.316, 0, 0.003), 0.0026, 0.0026, 8));
  // perni e dadi
  P.add('satin', cyl(V(0, 0, -hw - 0.006), V(0, 0, hw + 0.006), 0.006, 0.006, 10));
  if (G.type === 'pista') P.add('chrome', mirror((s) => place(new THREE.CylinderGeometry(0.0105, 0.0105, 0.009, 6), V(0, 0, s * (hw + 0.012)), qAlign(Y, Z))));
  return P.geos();
}
function buildWheel(G, kind, front, mats) {
  const g = new THREE.Group();
  const T = tyreGeos(G, G.type === 'gravel' || G.type === 'citta');
  const tread = new THREE.Mesh(T.tread, mats.tyre);
  tread.castShadow = tread.receiveShadow = true;
  g.add(tread);
  if (T.side) {
    const s = new THREE.Mesh(mergeGeometries(T.side), G.type === 'citta' ? mats.cream : mats.gum);
    s.castShadow = true; g.add(s);
  }
  if (G.type === 'gravel' || G.type === 'mtb') {
    const k = new THREE.Mesh(knobGeos(G, G.type), mats.knob);
    k.castShadow = true; g.add(k);
  }
  meshes(g, wheelGeos(G, kind, front), mats);
  // disco del freno sul lato sinistro
  if (G.rotor && kind !== 'tri') {
    const r = new THREE.Mesh(place(rotorGeo(G.rotor), V(0, 0, -(front ? 0.042 : G.hub - 0.018))), mats.rotor);
    r.castShadow = true; g.add(r);
    meshes(g, new Part().add('dark', cyl(V(0, 0, -(front ? 0.04 : G.hub - 0.02)), V(0, 0, -(front ? 0.046 : G.hub - 0.014)), 0.026, 0.026, 18)).geos(), mats);
  }
  return g;
}

/* ───────────────────────── telaio ───────────────────────── */
const kammOf = (r, kz, kamm) => ({ r, ky: 1, kz, kamm, planar: true, rad: 20 });
function frame(P, G) {
  const { BB, AX_R, HB, HT, STEER, SEAT, ST_TOP, ST_TOP_IN, SS_TOP, type } = G;
  const pm = type === 'pista' ? 'frame' : 'frame';
  // scatola del movimento centrale
  P.add(pm, cyl(zs(BB, -0.036), zs(BB, 0.036), 0.024, 0.024, 26));
  P.add('dark', cyl(zs(BB, -0.042), zs(BB, -0.036), 0.021, 0.021, 20), cyl(zs(BB, 0.036), zs(BB, 0.042), 0.021, 0.021, 20));
  const dtTop = along(HB, STEER, 0.03), ttFront = along(HT, STEER, -0.025);
  if (type === 'corsa') {
    P.add(pm, sweep([HB.clone().addScaledVector(STEER, -0.015), along(HT, STEER, 0.004)], { ...kammOf(0.034, 0.56, -1), seg: 4 }));
    P.add(pm, sweep([dtTop, BB.clone().add(V(0.02, 0.01))], { ...kammOf((t) => 0.031 + 0.004 * t, 0.6, 1), seg: 8 }));
    P.add(pm, sweep([ttFront, V((ttFront.x + ST_TOP_IN.x) / 2, (ttFront.y + ST_TOP_IN.y) / 2 + 0.008), ST_TOP_IN], { r: (t) => 0.019 - 0.003 * t, ky: 1.3, kz: 0.85, planar: true, rad: 20 }));
    P.add(pm, sweep([BB, ST_TOP], { ...kammOf(0.024, 0.62, -1), seg: 6 }));
  } else if (type === 'crono') {
    P.add(pm, sweep([HB.clone().addScaledVector(STEER, -0.02), along(HT, STEER, 0.004)], { ...kammOf(0.046, 0.42, -1), seg: 4 }));
    P.add(pm, sweep([dtTop, BB.clone().add(V(0.02, 0.012))], { ...kammOf((t) => 0.04 + 0.004 * t, 0.42, 1), seg: 8 }));
    P.add(pm, sweep([ttFront, ST_TOP_IN], { r: 0.022, ky: 1.5, kz: 0.7, planar: true, rad: 20 }));
    // tubo sella che abbraccia la ruota: segue il cerchio della gomma
    const rr = G.R + 0.024, a0 = Math.atan2(BB.y - AX_R.y, BB.x - AX_R.x), pts = [BB.clone()];
    for (let i = 1; i <= 3; i++) { const a = a0 + (0.5 - a0) * (i / 3); pts.push(V(AX_R.x + Math.cos(a) * rr, AX_R.y + Math.sin(a) * rr)); }
    pts.push(along(ST_TOP, SEAT, -0.1), ST_TOP);
    P.add(pm, sweep(pts, { ...kammOf(0.03, 0.46, -1), seg: 26 }));
  } else if (type === 'gravel') {
    P.add(pm, cyl(along(HB, STEER, -0.012), HT, 0.027, 0.023, 26));
    P.add(pm, sweep([dtTop, BB.clone().add(V(0.015, 0.012))], { r: 0.022, ky: 1.1, kz: 0.95, sq: 2.5, planar: true, rad: 22 }));
    P.add(pm, sweep([ttFront, ST_TOP_IN], { r: 0.0165, ky: 1.05, sq: 2.3, planar: true, rad: 20 }));
    P.add(pm, sweep([BB, ST_TOP], { r: 0.0159, planar: true, rad: 20 }));
  } else if (type === 'mtb') {
    P.add(pm, cyl(along(HB, STEER, -0.012), HT, 0.029, 0.025, 26));
    const mid = V((dtTop.x + BB.x) / 2 + 0.01, (dtTop.y + BB.y) / 2 + 0.015);
    P.add(pm, sweep([dtTop, mid, BB.clone().add(V(0.018, 0.014))], { r: 0.026, ky: 1.22, kz: 0.92, sq: 2.8, planar: true, rad: 22 }));
    const stj = along(BB, SEAT, 0.4);
    P.add(pm, sweep([ttFront, V((ttFront.x + stj.x) / 2, (ttFront.y + stj.y) / 2 + 0.012), stj], { r: (t) => 0.02 - 0.004 * t, ky: 1.2, kz: 0.95, sq: 2.6, planar: true, rad: 20 }));
    P.add(pm, sweep([BB, ST_TOP], { r: 0.0175, planar: true, rad: 20 }));
    // fazzoletto di rinforzo tra tubo orizzontale e sella
    P.add(pm, sweep([along(stj, V(1, 0.2).normalize(), 0.012), along(BB, SEAT, 0.33)], { r: 0.008, ky: 1.8, planar: true, rad: 12 }));
  } else if (type === 'pista') {
    P.add(pm, cyl(along(HB, STEER, -0.01), HT, 0.0159, 0.0159, 22));
    P.add(pm, sweep([dtTop, BB.clone().add(V(0.012, 0.012))], { r: 0.0159, planar: true, rad: 20 }));
    P.add(pm, sweep([ttFront, ST_TOP_IN], { r: 0.0143, planar: true, rad: 20 }));
    P.add(pm, sweep([BB, ST_TOP], { r: 0.0143, planar: true, rad: 20 }));
  } else if (type === 'citta') {
    P.add(pm, cyl(along(HB, STEER, -0.01), HT, 0.0175, 0.0175, 22));
    P.add(pm, sweep([dtTop, BB.clone().add(V(0.012, 0.014))], { r: 0.0175, planar: true, rad: 20 }));
    // tubo superiore basso e curvo (passaggio basso)
    const low = along(BB, SEAT, 0.17);
    P.add(pm, sweep([along(HT, STEER, -0.03), V(HT.x - 0.1, HT.y - 0.12), V(low.x + 0.17, low.y + 0.03), low], { r: 0.0165, planar: true, rad: 20, seg: 30 }));
    P.add(pm, sweep([BB, ST_TOP], { r: 0.016, planar: true, rad: 20 }));
  }
  // foderi bassi e obliqui (destra e sinistra)
  const csR = type === 'mtb' ? 0.012 : type === 'pista' || type === 'citta' ? 0.0095 : 0.011;
  const ssR = type === 'pista' || type === 'citta' ? 0.0075 : type === 'mtb' ? 0.0095 : 0.0085;
  const hz = G.hub - 0.006;
  P.add(pm, mirror((s) => {
    const cs0 = V(BB.x - 0.02, BB.y + 0.004, s * 0.03), cs1 = zs(V(AX_R.x + 0.025, AX_R.y + 0.004), s * hz);
    const ss0 = zs(V(AX_R.x + 0.012, AX_R.y + 0.014), s * hz), ss1 = V(SS_TOP.x - 0.004, SS_TOP.y, s * 0.019);
    const csMid = V((BB.x + AX_R.x) / 2, (BB.y + AX_R.y) / 2 - (type === 'pista' ? 0 : 0.008), s * (hz * 0.78));
    const ssMid = V((ss0.x + ss1.x) / 2 + (type === 'corsa' || type === 'crono' ? 0.01 : 0), (ss0.y + ss1.y) / 2, s * (hz * 0.62 + 0.007));
    const aero = type === 'corsa' || type === 'crono';
    return [
      sweep([cs0, csMid, cs1], { r: (t) => csR * (1.2 - 0.35 * t), ky: type === 'mtb' ? 1.45 : 1.25, sq: aero ? 2.6 : 2, rad: 14 }),
      sweep([ss0, ssMid, ss1], { r: (t) => ssR * (0.85 + 0.3 * t), ky: aero ? 1.5 : 1, kz: aero ? 0.75 : 1, rad: 14, caps: true }),
      rbox(0.05, 0.034, 0.008, 0.003, zs(V(AX_R.x + 0.008, AX_R.y + 0.006), s * (hz + 0.002)), qz(0.45)),
    ];
  }));
  // ponticello tra gli obliqui (telai in acciaio)
  if (type === 'pista' || type === 'citta') P.add(pm, sweep([V(SS_TOP.x - 0.07, SS_TOP.y - 0.1, -0.03), V(SS_TOP.x - 0.07, SS_TOP.y - 0.1, 0.03)], { r: 0.006, rad: 10 }));
  // collarino reggisella
  P.add('dark', cyl(along(ST_TOP, SEAT, -0.016), along(ST_TOP, SEAT, 0.006), type === 'corsa' || type === 'crono' ? 0.0001 : 0.0205, type === 'corsa' || type === 'crono' ? 0.0001 : 0.0205, 20));
  // congiunzioni cromate (pista): manicotti dove i tubi si incontrano
  if (type === 'pista') {
    const lug = (p, dir, r) => P.add('chrome', cyl(along(p, dir, -0.022), along(p, dir, 0.022), r * 1.2, r * 1.2, 20));
    lug(along(HT, STEER, -0.01), STEER, 0.0159); lug(along(HB, STEER, 0.012), STEER, 0.0159);
    lug(along(ST_TOP, SEAT, -0.018), SEAT, 0.0143);
    P.add('chrome', ball(BB, 0.029, 22));
  } else {
    // raccordi lisci ai nodi (carbonio e alluminio saldato liscio)
    const big = type === 'crono' ? 0.034 : type === 'corsa' ? 0.026 : type === 'mtb' ? 0.027 : 0.02;
    P.add(pm, ball(BB.clone().add(V(0.012, 0.01)), big * 0.95, 20));
    P.add(pm, ball(ST_TOP_IN, type === 'crono' ? 0.024 : 0.018, 18));
  }
}
/** Forcella: carbonio (dritta, a lama per le aero), acciaio (curva in fondo), ammortizzata (trail). */
function fork(P, G) {
  const { CROWN, AX_F, STEER, type } = G;
  if (type === 'mtb') {
    const top = along(AX_F, STEER, 0.53), lowTop = along(AX_F, STEER, 0.3);
    P.add('dark', rbox(0.06, 0.035, 0.16, 0.012, V((top.x + CROWN.x) / 2, (top.y + CROWN.y) / 2 + 0.006), qz(Math.atan2(-STEER.x, STEER.y))));
    P.add('gold', mirror((s) => cyl(zs(along(AX_F, STEER, 0.27), s * 0.058), zs(top, s * 0.058), 0.0175, 0.0175, 22)));
    P.add('black', mirror((s) => [
      cyl(zs(along(AX_F, STEER, 0.012), s * 0.058), zs(lowTop, s * 0.058), 0.021, 0.022, 22),
      cyl(zs(lowTop, s * 0.058), zs(along(lowTop, STEER, 0.012), s * 0.058), 0.022, 0.019, 22),
      rbox(0.04, 0.05, 0.016, 0.006, zs(along(AX_F, STEER, 0.01), s * 0.062)),
    ]));
    // arco davanti
    const ap = along(AX_F, STEER, 0.255).add(V(0.02, 0.012));
    P.add('black', sweep([zs(along(AX_F, STEER, 0.25), -0.058), V(ap.x + 0.01, ap.y + 0.035, -0.03), V(ap.x + 0.012, ap.y + 0.045, 0), V(ap.x + 0.01, ap.y + 0.035, 0.03), zs(along(AX_F, STEER, 0.25), 0.058)], { r: 0.011, ky: 1.4, rad: 14, seg: 30 }));
    // pomelli di regolazione
    P.add('red', cyl(zs(along(top, STEER, 0.012), 0.058), zs(along(top, STEER, 0.025), 0.058), 0.012, 0.012, 16));
    P.add('dark', cyl(zs(along(top, STEER, 0.012), -0.058), zs(along(top, STEER, 0.02), -0.058), 0.01, 0.01, 16));
    return;
  }
  const crownMat = type === 'pista' ? 'chrome' : 'frame';
  const ang = Math.atan2(-STEER.x, STEER.y);
  P.add(crownMat, rbox(type === 'crono' ? 0.06 : 0.042, 0.03, type === 'crono' ? 0.15 : 0.12, 0.012, CROWN.clone().add(V(0.004, -0.005)), qz(ang)));
  if (type === 'corsa' || type === 'crono') {
    P.add('frame', mirror((s) => sweep([zs(along(CROWN, STEER, -0.01), s * (type === 'crono' ? 0.068 : 0.054)), zs(AX_F.clone().add(V(0, 0.012)), s * 0.056)], { ...kammOf((t) => (type === 'crono' ? 0.026 : 0.02) - 0.006 * t, type === 'crono' ? 0.48 : 0.56, 1), seg: 6 })));
  } else if (type === 'gravel') {
    P.add('frame', mirror((s) => sweep([zs(along(CROWN, STEER, -0.01), s * 0.056), zs(AX_F.clone().add(V(-0.004, 0.012)), s * 0.056)], { r: (t) => 0.018 - 0.006 * t, ky: 1.25, planar: true, rad: 18, seg: 6 })));
  } else {
    // acciaio: lama dritta che piega in avanti negli ultimi centimetri
    P.add('frame', mirror((s) => sweep([zs(along(CROWN, STEER, -0.012), s * 0.05), zs(along(CROWN, STEER, -0.2), s * 0.052).add(V(0.008, 0)), zs(AX_F.clone().add(V(-0.008, 0.07)), s * 0.053), zs(AX_F.clone().add(V(0, 0.01)), s * 0.053)], { r: (t) => 0.0135 - 0.0055 * t, ky: 1.25, planar: true, rad: 16, seg: 24 })));
  }
  P.add(type === 'pista' ? 'chrome' : 'frame', mirror((s) => rbox(0.034, 0.03, 0.007, 0.003, zs(AX_F.clone().add(V(-0.002, 0.008)), s * 0.054))));
}
/** Pinze dei freni a disco: posteriore sul fodero basso sinistro, anteriore dietro la gamba della forcella. */
function calipers(P, G) {
  if (!G.rotor) return;
  const put = (c, ang, z) => {
    const p = c.clone().add(V(Math.cos(ang) * (G.rotor - 0.009), Math.sin(ang) * (G.rotor - 0.009)));
    P.add('dark', rbox(0.055, 0.026, 0.028, 0.008, zs(p, z), qz(ang + Math.PI / 2)));
    P.add('satin', mirror((s) => cyl(zs(p.clone().add(V(Math.cos(ang + Math.PI / 2) * s * 0.018, Math.sin(ang + Math.PI / 2) * s * 0.018)), z - 0.016), zs(p.clone().add(V(Math.cos(ang + Math.PI / 2) * s * 0.018, Math.sin(ang + Math.PI / 2) * s * 0.018)), z - 0.022), 0.004, 0.004, 8)));
  };
  const rearAng = Math.atan2(G.BB.y - G.AX_R.y, G.BB.x - G.AX_R.x) + 0.55;
  put(G.AX_R, rearAng, -(G.hub - 0.018));
  put(G.AX_F, Math.PI + 0.35, -0.042);
}

/* ───────────────────────── trasmissione ───────────────────────── */
const DRIVE = {
  corsa: { rings: [50, 34], cogs: [11, 12, 13, 14, 15, 16, 17, 19, 21, 24, 27, 30], use: 6, cl: 0.0435, rd: true, fd: true },
  crono: { rings: [54, 40], cogs: [11, 12, 13, 14, 15, 16, 17, 19, 21, 23, 25, 28], use: 5, cl: 0.0435, rd: true, fd: true },
  gravel: { rings: [40], cogs: [10, 12, 14, 16, 18, 21, 24, 28, 32, 36, 40, 44], use: 5, cl: 0.047, rd: true },
  mtb: { rings: [32], cogs: [10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51], use: 5, cl: 0.052, rd: true },
  pista: { rings: [49], cogs: [15], use: 0, cl: 0.042 },
  citta: { rings: [38], cogs: [18], use: 0, cl: 0.047, hubGear: true },
};
const tR = (n) => n * 0.00202;
function drivetrain(G, mats, root) {
  const D = DRIVE[G.type], CL = D.cl;
  const ringR = tR(D.rings[0]), cogR = tR(D.cogs[D.use]);
  // pignoni: pacco con il pignone in uso sulla linea catena
  const cassette = new THREE.Group();
  cassette.position.copy(G.AX_R);
  const PC = new Part();
  D.cogs.forEach((t, i) => PC.add(t > 40 || G.type === 'citta' ? 'dark' : 'steel', place(sprocket(t, tR(t), 0, 0.3, 0.0018), V(0, 0, CL - 0.0038 * (i - D.use)))));
  if (D.hubGear) PC.add('satin', lathe([[0.02, 0.06], [0.034, 0.05], [0.036, 0.0], [0.034, -0.04], [0.02, -0.05]], 32));
  meshes(cassette, PC.geos(), mats);
  root.add(cassette);
  // deragliatore posteriore
  const circles = [{ x: G.BB.x, y: G.BB.y, r: -ringR }];
  if (D.rd) {
    const up = V(G.AX_R.x + 0.006, G.AX_R.y - cogR - 0.03), lo = V(G.AX_R.x + 0.026, G.AX_R.y - cogR - 0.095);
    const PR = new Part();
    PR.add('dark', rbox(0.036, 0.052, 0.018, 0.007, V(G.AX_R.x - 0.014, G.AX_R.y - 0.03, CL + 0.024), qz(-0.5)));
    PR.add('dark', sweep([V(G.AX_R.x - 0.01, G.AX_R.y - 0.02, CL + 0.03), V(G.AX_R.x - 0.03, up.y + 0.01, CL + 0.03), V(up.x - 0.004, up.y + 0.006, CL + 0.012)], { r: 0.008, ky: 1.4, rad: 12, caps: true }));
    const mid = up.clone().lerp(lo, 0.5), ang = Math.atan2(lo.y - up.y, lo.x - up.x) - Math.PI / 2;
    PR.add('satin', mirror((s) => rbox(0.03, up.distanceTo(lo) + 0.03, 0.0028, 0.0013, V(mid.x, mid.y, CL + s * 0.0075), qz(ang))));
    PR.add('black', [up, lo].map((p) => cyl(zs(p, CL - 0.004), zs(p, CL + 0.004), 0.0165, 0.0165, 20)));
    meshes(root, PR.geos(), mats);
    circles.push({ x: lo.x, y: lo.y, r: -0.0165 }, { x: up.x, y: up.y, r: 0.0165 });
  }
  circles.push({ x: G.AX_R.x, y: G.AX_R.y, r: -cogR });
  // deragliatore anteriore
  if (D.fd) {
    const p = G.BB.clone().add(V(Math.cos(1.95) * (ringR + 0.012), Math.sin(1.95) * (ringR + 0.012)));
    const PF = new Part();
    PF.add('dark', mirror((s) => rbox(0.07, 0.022, 0.0025, 0.001, V(p.x, p.y, CL + 0.002 + s * 0.008), qz(-0.22))));
    PF.add('dark', rbox(0.02, 0.03, 0.03, 0.005, along(G.BB, G.SEAT, ringR + 0.03).add(V(0.008, 0, 0.01))));
    meshes(root, PF.geos(), mats);
  }
  // pedivelle e corone
  const crank = new THREE.Group();
  crank.position.copy(G.BB);
  const PK = new Part();
  D.rings.forEach((t, i) => PK.add(i === 0 ? (G.type === 'pista' ? 'chrome' : 'satin') : 'dark', place(sprocket(t, tR(t), i === 0 ? (G.type === 'pista' ? 5 : 4) : 0, 0.42, 0.0022), V(0, 0, CL - i * 0.0062))));
  const cMat = G.type === 'pista' ? 'chrome' : G.type === 'citta' ? 'satin' : 'black';
  PK.add(cMat, mirror((s) => [
    sweep([V(0, 0, s * 0.072), V(s * 0.09, 0, s * 0.076), V(s * 0.1725, 0, s * 0.078)], { r: (t) => 0.014 - 0.005 * t, ky: 1.25, kz: 0.55, rad: 14, caps: true }),
  ]));
  PK.add('dark', cyl(V(0, 0, -0.076), V(0, 0, 0.076), 0.012, 0.012, 16));
  PK.add(cMat, D.rings.length > 1 || G.type !== 'citta' ? [0, 1, 2, 3].map((k) => { const a = (k / 4) * TAU + Math.PI / 4; return sweep([V(0, 0, CL + 0.004), V(Math.cos(a) * ringR * 0.72, Math.sin(a) * ringR * 0.72, CL + 0.002)], { r: 0.0055, ky: 1.6, rad: 10 }); }) : []);
  meshes(crank, PK.geos(), mats);
  // pedali
  const pedals = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.1725, 0, s * 0.095);
    const PP = new Part();
    if (G.type === 'mtb') {
      PP.add('dark', rbox(0.1, 0.016, 0.1, 0.004, V(0, 0, s * 0.012)));
      for (let i = 0; i < 8; i++) PP.add('steel', cyl(V(-0.04 + (i % 4) * 0.027, 0.006, s * (0.012 + (i < 4 ? -0.04 : 0.04))), V(-0.04 + (i % 4) * 0.027, 0.012, s * (0.012 + (i < 4 ? -0.04 : 0.04))), 0.0018, 0.0018, 6));
    } else if (G.type === 'citta') {
      PP.add('black', rbox(0.095, 0.022, 0.08, 0.006, V(0, 0, s * 0.01)));
      PP.add('red', mirror((k) => rbox(0.004, 0.012, 0.05, 0.002, V(k * 0.048, 0, s * 0.01))));
    } else {
      PP.add('black', rbox(0.07, 0.016, 0.06, 0.006, V(0.004, 0, s * 0.01)));
      PP.add('satin', rbox(0.05, 0.004, 0.05, 0.002, V(0.004, 0.009, s * 0.01)));
    }
    PP.add('steel', cyl(V(0, 0, -s * 0.02), V(0, 0, s * 0.02), 0.005, 0.005, 10));
    meshes(g, PP.geos(), mats);
    crank.add(g);
    return g;
  });
  root.add(crank);
  // catena a maglie istanziate
  const path = beltPath(circles);
  const n = Math.floor(path.total / 0.0127);
  path.pitch = path.total / n;
  const chain = new THREE.InstancedMesh(chainLinkGeo(), mats.steel, n);
  chain.castShadow = true;
  chain.frustumCulled = false;
  root.add(chain);
  const _pt = { x: 0, y: 0, ang: 0 }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = V(0, 0, 0), _s = V(1, 1, 1);
  const setChain = (off) => {
    for (let i = 0; i < n; i++) {
      path.at(i * path.pitch + off, _pt);
      _q.setFromAxisAngle(Z, _pt.ang);
      chain.setMatrixAt(i, _m.compose(_p.set(_pt.x, _pt.y, CL), _q, _s));
    }
    chain.instanceMatrix.needsUpdate = true;
  };
  return { crank, pedals, cassette, setChain, ringR, cogR };
}

/* ───────────────────────── manubri, attacco, sella ───────────────────────── */
function cockpit(P, G) {
  const { HT, STEER, STEM0, BAR, type } = G;
  // serie sterzo, distanziali e tappo
  P.add('dark', cyl(HT, along(HT, STEER, 0.01), 0.022, 0.02, 22));
  if (type !== 'citta') {
    P.add(type === 'corsa' || type === 'crono' ? 'frame' : 'black', cyl(along(HT, STEER, 0.01), along(STEM0, STEER, -0.018), 0.017, 0.017, 20));
    P.add('dark', cyl(along(STEM0, STEER, 0.018), along(STEM0, STEER, 0.024), 0.016, 0.014, 18));
  }
  const tape = (pts) => [sweep(pts, { r: 0.0128, rad: 14, helix: { pitch: 0.022, amp: 0.09 } })];
  const lever = (s, at, dir) => P.add('satin', sweep([at.clone(), at.clone().add(V(0.03, -0.004, 0)).addScaledVector(dir, 0.012), at.clone().add(V(0.045, -0.014, 0)).addScaledVector(dir, 0.05), at.clone().add(V(0.04, -0.02, 0)).addScaledVector(dir, 0.085)], { r: 0.004, ky: 1.7, rad: 10, caps: true }));
  if (type === 'corsa' || type === 'gravel' || type === 'pista') {
    // attacco
    if (type === 'corsa') P.add('carbon', sweep([STEM0.clone().add(V(-0.016, 0)), BAR.clone().add(V(-0.01, 0))], { r: 0.019, ky: 1.2, kz: 0.95, sq: 2.6, rad: 18, planar: true, caps: true }));
    else {
      P.add(type === 'pista' ? 'chrome' : 'black', cyl(along(STEM0, STEER, -0.022), along(STEM0, STEER, 0.022), 0.02, 0.02, 20));
      P.add(type === 'pista' ? 'chrome' : 'black', sweep([STEM0, BAR], { r: 0.015, ky: 1.1, rad: 16, planar: true }));
      P.add(type === 'pista' ? 'chrome' : 'black', rbox(0.04, 0.042, 0.058, 0.01, BAR.clone().add(V(0.004, 0))));
    }
    const flare = type === 'gravel' ? 0.04 : 0;
    const deep = type === 'pista' ? 1.35 : 1;
    P.add('tape', mirror((s) => {
      const m = (x, y, z) => V(BAR.x + x, BAR.y + y, s * z);
      const pts = [m(0, 0, 0.055), m(0, 0.001, 0.15), m(0.012, 0.003, 0.198), m(0.055, 0.002, 0.212 + flare * 0.1), m(0.085, -0.03 * deep, 0.215 + flare * 0.4), m(0.082, -0.09 * deep, 0.218 + flare * 0.8), m(0.04, -0.128 * deep, 0.22 + flare), m(-0.03, -0.134 * deep, 0.22 + flare)];
      return tape(pts);
    }));
    P.add(type === 'corsa' ? 'carbon' : 'black', sweep([V(BAR.x, BAR.y, -0.07), V(BAR.x, BAR.y, 0.07)], { r: type === 'corsa' ? 0.0158 : 0.0159, ky: type === 'corsa' ? 0.7 : 1, kz: 1, rad: 16 }));
    if (type === 'corsa') P.add('carbon', mirror((s) => sweep([V(BAR.x, BAR.y, s * 0.06), V(BAR.x + 0.006, BAR.y + 0.001, s * 0.15)], { r: 0.016, ky: 0.6, kz: 1, rad: 16 })));
    if (type !== 'pista') {
      // comandi (leve-cambio) con le loro coperture
      P.add('black', mirror((s) => {
        const p = V(BAR.x + 0.078, BAR.y + 0.008, s * (0.214 + flare * 0.35));
        return [place(new THREE.SphereGeometry(1, sg(20), sg(12)), p, qz(-0.35), V(0.042, 0.022, 0.016)), place(new THREE.SphereGeometry(1, sg(16), sg(10)), p.clone().add(V(0.03, 0.012, 0)), qz(0.4), V(0.014, 0.018, 0.014))];
      }));
      P.add('satin', mirror((s) => sweep([V(BAR.x + 0.104, BAR.y + 0.004, s * (0.216 + flare * 0.4)), V(BAR.x + 0.112, BAR.y - 0.05, s * (0.22 + flare * 0.6)), V(BAR.x + 0.098, BAR.y - 0.11, s * (0.222 + flare * 0.9))], { r: 0.0045, ky: 2, rad: 10, caps: true })));
    }
  } else if (type === 'crono') {
    P.add('frame', sweep([STEM0.clone().add(V(-0.014, 0)), BAR], { r: 0.018, ky: 1.4, kz: 0.9, rad: 16, planar: true, caps: true }));
    // barra base ad ala con le corna in avanti
    P.add('carbon', mirror((s) => sweep([V(BAR.x, BAR.y, 0), V(BAR.x, BAR.y, s * 0.15), V(BAR.x + 0.04, BAR.y, s * 0.205), V(BAR.x + 0.12, BAR.y - 0.008, s * 0.21), V(BAR.x + 0.17, BAR.y - 0.03, s * 0.205)], { r: 0.0145, ky: 0.62, rad: 16, caps: true })));
    P.add('black', mirror((s) => cyl(V(BAR.x + 0.172, BAR.y - 0.032, s * 0.205), V(BAR.x + 0.2, BAR.y - 0.05, s * 0.205), 0.012, 0.011, 14)));
    // prolunghe e appoggi
    P.add('carbon', mirror((s) => [
      sweep([V(BAR.x + 0.01, BAR.y + 0.07, s * 0.055), V(BAR.x + 0.25, BAR.y + 0.072, s * 0.05), V(BAR.x + 0.33, BAR.y + 0.09, s * 0.048), V(BAR.x + 0.36, BAR.y + 0.13, s * 0.048)], { r: 0.0115, rad: 14, caps: true }),
      cyl(V(BAR.x + 0.0, BAR.y, s * 0.07), V(BAR.x + 0.0, BAR.y + 0.07, s * 0.07), 0.012, 0.012, 14),
    ]));
    P.add('foam', mirror((s) => rbox(0.1, 0.018, 0.075, 0.009, V(BAR.x - 0.01, BAR.y + 0.084, s * 0.075))));
    P.add('black', mirror((s) => rbox(0.11, 0.006, 0.08, 0.003, V(BAR.x - 0.01, BAR.y + 0.074, s * 0.075))));
    P.add('dark', mirror((s) => cyl(V(BAR.x + 0.36, BAR.y + 0.13, s * 0.048), V(BAR.x + 0.37, BAR.y + 0.15, s * 0.048), 0.008, 0.008, 10)));
  } else if (type === 'mtb') {
    P.add('dark', cyl(along(STEM0, STEER, -0.022), along(STEM0, STEER, 0.022), 0.021, 0.021, 20));
    P.add('dark', rbox(0.06, 0.03, 0.04, 0.01, V((STEM0.x + BAR.x) / 2, (STEM0.y + BAR.y) / 2), qz(G.stemA * D2R)));
    const bar0 = BAR.clone();
    P.add('dark', mirror((s) => sweep([V(bar0.x, bar0.y, 0), V(bar0.x, bar0.y, s * 0.05), V(bar0.x - 0.002, bar0.y + 0.02, s * 0.1), V(bar0.x - 0.008, bar0.y + 0.026, s * 0.16), V(bar0.x - 0.02, bar0.y + 0.028, s * 0.39)], { r: (t) => 0.0175 - 0.0065 * span(t, 0, 0.3), rad: 16, caps: true })));
    P.add('rubber', mirror((s) => {
      const out = [];
      for (let i = 0; i <= 12; i++) { const z = 0.26 + (i / 12) * 0.125; out.push(cyl(V(bar0.x - 0.016 - (z - 0.26) * 0.05, bar0.y + 0.028, s * z), V(bar0.x - 0.016 - (z + 0.01 - 0.26) * 0.05, bar0.y + 0.028, s * (z + 0.0105)), 0.0165, 0.0165, 14)); }
      return out;
    }));
    P.add('dark', mirror((s) => [cyl(V(bar0.x - 0.016, bar0.y + 0.028, s * 0.254), V(bar0.x - 0.016, bar0.y + 0.028, s * 0.262), 0.0175, 0.0175, 14), cyl(V(bar0.x - 0.016, bar0.y + 0.028, s * 0.233), V(bar0.x - 0.016, bar0.y + 0.028, s * 0.247), 0.021, 0.021, 14)]));
    // leve dei freni e comando del cambio
    P.add('dark', mirror((s) => rbox(0.05, 0.028, 0.024, 0.008, V(bar0.x + 0.02, bar0.y + 0.03, s * 0.225), qz(-0.2))));
    P.add('satin', mirror((s) => sweep([V(bar0.x + 0.04, bar0.y + 0.032, s * 0.23), V(bar0.x + 0.06, bar0.y + 0.022, s * 0.27), V(bar0.x + 0.05, bar0.y + 0.018, s * 0.33)], { r: 0.004, ky: 2, rad: 10, caps: true })));
    P.add('black', rbox(0.035, 0.02, 0.03, 0.006, V(bar0.x - 0.005, bar0.y + 0.005, 0.205)));
  } else if (type === 'citta') {
    // attacco a cannotto alto e manubrio piegato all'indietro
    const top = along(HT, STEER, 0.1);
    P.add('chrome', cyl(along(HT, STEER, -0.02), top, 0.0115, 0.0115, 18));
    P.add('chrome', sweep([top, along(top, STEER, 0.02).add(V(0.03, 0.006)), BAR], { r: 0.0125, rad: 16, caps: true }));
    P.add('chrome', mirror((s) => sweep([V(BAR.x, BAR.y, 0), V(BAR.x + 0.02, BAR.y, s * 0.08), V(BAR.x + 0.025, BAR.y + 0.03, s * 0.18), V(BAR.x - 0.06, BAR.y + 0.04, s * 0.255), V(BAR.x - 0.16, BAR.y + 0.035, s * 0.275)], { r: 0.011, rad: 16, caps: true })));
    P.add('brown', mirror((s) => sweep([V(BAR.x - 0.065, BAR.y + 0.04, s * 0.256), V(BAR.x - 0.19, BAR.y + 0.034, s * 0.277)], { r: 0.0165, rad: 16, caps: true })));
    P.add('satin', mirror((s) => sweep([V(BAR.x - 0.04, BAR.y + 0.045, s * 0.245), V(BAR.x, BAR.y + 0.03, s * 0.26), V(BAR.x + 0.02, BAR.y + 0.01, s * 0.27)], { r: 0.004, ky: 2, rad: 10, caps: true })));
    // campanello
    P.add('chrome', place(new THREE.SphereGeometry(0.02, sg(18), sg(10), 0, TAU, 0, Math.PI / 2), V(BAR.x + 0.02, BAR.y + 0.035, 0.12)));
    P.add('black', cyl(V(BAR.x + 0.02, BAR.y + 0.012, 0.12), V(BAR.x + 0.02, BAR.y + 0.034, 0.12), 0.006, 0.006, 10));
  }
}
function saddleShape(x, y, z, L, W) {
  const nose = span(x, -0.3, 1);
  const halfW = W * (1 - 0.72 * nose ** 1.5);
  const top = y > 0 ? Math.abs(y) ** 0.6 * 0.026 : y * 0.018;
  const dip = -0.005 * Math.exp(-((x - 0.05) ** 2) / 0.12) * (y > 0 ? 1 : 0);
  return V(x * L, top + (1 - nose) * 0.01 + dip, z * halfW);
}
function seat(P, G) {
  const { SAD, SEAT, ST_TOP, type } = G;
  const postTop = along(SAD, SEAT, -0.04), postBot = along(ST_TOP, SEAT, -0.06);
  if (type === 'corsa' || type === 'crono') P.add('carbon', sweep([postBot, postTop], { ...kammOf(0.021, 0.62, -1), seg: 2 }));
  else if (type === 'mtb') {
    const mid = along(ST_TOP, SEAT, 0.09);
    P.add('black', sweep([postBot, mid], { r: 0.0158, planar: true, rad: 20 }));
    P.add('dark', cyl(along(mid, SEAT, -0.012), along(mid, SEAT, 0.008), 0.019, 0.017, 20));
    P.add('black', cyl(mid, postTop, 0.0138, 0.0138, 20));
  } else P.add(type === 'pista' || type === 'citta' ? 'chrome' : 'black', cyl(postBot, postTop, 0.0136, 0.0136, 20));
  P.add('dark', rbox(0.045, 0.024, 0.036, 0.007, along(SAD, SEAT, -0.03)));
  const L = type === 'crono' ? 0.11 : type === 'citta' ? 0.12 : 0.135, Wd = type === 'citta' ? 0.11 : type === 'mtb' ? 0.074 : 0.068;
  const g = new THREE.SphereGeometry(1, sg(40), sg(22));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = saddleShape(p.getX(i), p.getY(i), p.getZ(i), L, Wd); p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals();
  const c = SAD.clone().add(V(type === 'crono' ? 0.02 : 0.0, -0.012));
  g.translate(c.x, c.y, c.z);
  P.add(type === 'citta' ? 'brown' : 'leather', g);
  // carrello
  P.add('satin', mirror((s) => sweep([V(c.x + L * 0.7, c.y - 0.006, s * 0.01), V(c.x + L * 0.35, c.y - 0.024, s * 0.022), V(c.x - L * 0.45, c.y - 0.024, s * 0.03), V(c.x - L * 0.75, c.y - 0.008, s * 0.036)], { r: 0.0035, rad: 8, caps: true })));
  if (type === 'citta') {
    // molle sotto la sella
    P.add('chrome', mirror((s) => sweep(Array.from({ length: 33 }, (_, i) => { const a = i * 0.75; return V(c.x - 0.075 + Math.cos(a) * 0.012, c.y - 0.075 + i * 0.0018, s * 0.05 + Math.sin(a) * 0.012); }), { r: 0.0026, rad: 8, seg: 120 })));
    P.add('chrome', mirror((s) => sweep([V(c.x - 0.075, c.y - 0.075, s * 0.05), V(c.x - 0.03, c.y - 0.06, s * 0.02), along(SAD, SEAT, -0.03)], { r: 0.004, rad: 8 })));
  }
}

/* ───────────────────────── accessori per tipo ───────────────────────── */
function extras(P, G) {
  const { AX_R, AX_F, BB, SEAT, SS_TOP, R, type } = G;
  if (type === 'citta') {
    // parafanghi a sezione a C: angoli polari in gradi (0 = avanti, 90 = in alto)
    const fender = (c, p0, p1) => {
      const prof = [[R + 0.016, -0.03], [R + 0.022, -0.025], [R + 0.025, 0], [R + 0.022, 0.025], [R + 0.016, 0.03]];
      const g = lathe(prof, 56, false, (p1 - p0) * D2R, (p0 + 90) * D2R);
      return place(g, zs(c, 0));
    };
    P.add('frame', fender(AX_R, 25, 205), fender(AX_F, -20, 150));
    P.add('steel', mirror((s) => [sweep([zs(AX_R, s * 0.06), V(AX_R.x - 0.22, AX_R.y + 0.2, s * 0.03)], { r: 0.002, rad: 6, caps: true }), sweep([zs(AX_F, s * 0.055), V(AX_F.x + 0.24, AX_F.y + 0.16, s * 0.03)], { r: 0.002, rad: 6, caps: true })]));
    // portapacchi
    const y = AX_R.y + R + 0.06, x0 = AX_R.x - 0.17, x1 = SS_TOP.x - 0.03;
    P.add('frame', mirror((s) => [
      sweep([V(x0, y, s * 0.07), V(x1, y, s * 0.07)], { r: 0.006, rad: 10, caps: true }),
      sweep([V(x0 + 0.02, y, s * 0.07), V(AX_R.x - 0.02, AX_R.y + 0.03, s * 0.075), zs(AX_R, s * 0.075)], { r: 0.0055, rad: 10 }),
      sweep([V(AX_R.x + 0.1, y, s * 0.07), zs(AX_R.clone().add(V(0.01, 0.02)), s * 0.075)], { r: 0.005, rad: 10 }),
      sweep([V(x1, y, s * 0.06), V(SS_TOP.x - 0.01, SS_TOP.y - 0.02, s * 0.022)], { r: 0.0048, rad: 8, caps: true }),
    ]));
    P.add('frame', [x0, (x0 + x1) / 2, x1].map((x) => sweep([V(x, y, -0.07), V(x, y, 0.07)], { r: 0.005, rad: 8 })));
    P.add('frame', [-0.025, 0.025].map((z) => sweep([V(x0, y, z), V(x1, y, z)], { r: 0.0045, rad: 8 })));
    P.add('red', rbox(0.012, 0.035, 0.07, 0.004, V(x0 - 0.008, y - 0.022)));
    // carter della catena
    const sh = new THREE.Shape(), c0 = AX_R, r0 = 0.05, c1 = BB, r1 = 0.098;
    const d = Math.hypot(c1.x - c0.x, c1.y - c0.y), a0 = Math.atan2(c1.y - c0.y, c1.x - c0.x), b = Math.acos((r0 - r1) / d);
    sh.absarc(c0.x, c0.y, r0, a0 + b, a0 + Math.PI, false);
    sh.lineTo(c0.x + Math.cos(a0) * 0.06, c0.y + Math.sin(a0) * 0.06 + 0.012);
    sh.lineTo(c1.x - 0.02, c1.y + 0.02);
    sh.absarc(c1.x, c1.y, r1, a0 + Math.PI * 0.62, a0 + b, true);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: sg(30) });
    P.add('frame', g.translate(0, 0, 0.062));
    // cavalletto
    P.add('satin', sweep([V(BB.x - 0.06, BB.y - 0.01, -0.04), V(BB.x - 0.12, 0.12, -0.09), V(BB.x - 0.16, 0.012, -0.12)], { r: 0.007, rad: 10, caps: true }));
    // fanale anteriore e catarifrangente
    const lamp = AX_F.clone().add(V(0.02, R + 0.08));
    P.add('black', cyl(lamp.clone().add(V(-0.02, 0)), lamp.clone().add(V(0.02, 0.004)), 0.022, 0.026, 18));
    P.add('glass', cyl(lamp.clone().add(V(0.02, 0.004)), lamp.clone().add(V(0.024, 0.005)), 0.024, 0.024, 18));
    P.add('satin', sweep([along(G.CROWN, G.STEER, 0.0).add(V(0.02, 0)), lamp.clone().add(V(-0.02, -0.01))], { r: 0.004, rad: 8 }));
  }
  if (type === 'gravel') {
    // borraccia nel triangolo
    const a = along(BB, V(G.HB.x - BB.x, G.HB.y - BB.y).normalize(), 0.12), d = V(G.HB.x - BB.x, G.HB.y - BB.y).normalize();
    const n = V(-d.y, d.x), c = a.clone().addScaledVector(n, 0.04);
    P.add('black', mirror((s) => sweep([a.clone().addScaledVector(n, 0.008).setZ(s * 0.03), c.clone().setZ(s * 0.036), c.clone().addScaledVector(d, 0.14).setZ(s * 0.036), a.clone().addScaledVector(d, 0.15).addScaledVector(n, 0.008).setZ(s * 0.03)], { r: 0.0028, rad: 6 })));
    P.add('cream', place(lathe([[0.0, -0.09], [0.035, -0.09], [0.037, -0.07], [0.036, 0.06], [0.03, 0.08], [0.012, 0.09], [0.012, 0.11], [0.0, 0.11]], 28).rotateX(-Math.PI / 2), c.clone().addScaledVector(d, 0.06).addScaledVector(n, 0.002), qAlign(Y, d)));
  }
  if (type === 'mtb') {
    // protezione del fodero e tubi dei freni
    P.add('rubber', sweep([V(BB.x - 0.03, BB.y + 0.01, 0.04), V(BB.x - 0.25, AX_R.y + 0.02, 0.06)], { r: 0.0145, ky: 1.4, rad: 12, caps: true }));
  }
}
/** Tubi dei freni e guaine: curve dal manubrio alle pinze (solo dove restano a vista). */
function hoses(P, G) {
  const { BAR, AX_F, AX_R, HB, BB, type } = G;
  if (type === 'corsa' || type === 'crono' || type === 'pista') return;
  const h = (pts) => P.add('rubber', sweep(pts, { r: 0.0026, rad: 6, seg: 60 }));
  const lv = type === 'mtb' ? V(BAR.x + 0.02, BAR.y + 0.03, 0.22) : type === 'citta' ? V(BAR.x, BAR.y + 0.03, 0.25) : V(BAR.x + 0.08, BAR.y + 0.01, 0.2);
  const fc = AX_F.clone().add(V(Math.cos(Math.PI + 0.35) * (G.rotor - 0.009), Math.sin(Math.PI + 0.35) * (G.rotor - 0.009)));
  h([lv, lv.clone().add(V(0.1, -0.1, -0.05)), V(HB.x + 0.08, HB.y + 0.05, 0.05), V(G.CROWN.x + 0.02, G.CROWN.y - 0.05, -0.06), V(fc.x, fc.y + 0.08, -0.06), V(fc.x, fc.y + 0.01, -0.05)]);
  const ra = Math.atan2(BB.y - AX_R.y, BB.x - AX_R.x) + 0.55, rc = AX_R.clone().add(V(Math.cos(ra) * (G.rotor - 0.009), Math.sin(ra) * (G.rotor - 0.009)));
  const lv2 = V(lv.x, lv.y, -lv.z);
  h([lv2, lv2.clone().add(V(0.12, -0.08, 0.04)), V(HB.x + 0.06, HB.y + 0.02, -0.04), V(HB.x - 0.08, HB.y - 0.12, -0.03), V(BB.x + 0.1, BB.y + 0.04, -0.03), V(BB.x - 0.06, BB.y + 0.02, -0.04), V(rc.x + 0.06, rc.y + 0.01, -0.06), V(rc.x + 0.01, rc.y, -0.055)]);
}

/* ───────────────────────── la bici ───────────────────────── */
const WHEELS = { corsa: ['aero', 'aero'], gravel: ['spoke', 'spoke'], crono: ['lenti', 'aero80'], pista: ['lenti', 'tri'], citta: ['spoke', 'spoke'], mtb: ['spoke', 'spoke'] };

export function createBike(model) {
  const G = geom(model.tipo);
  const L = library();
  const paint = flakePatch(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.04 }), 0.09);
  const tape = model.tipo === 'pista' ? L.tape : L.tape;
  const mats = { ...L, frame: paint, tape, rim: L.dark };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const P = new Part();
  frame(P, G); fork(P, G); calipers(P, G); cockpit(P, G); seat(P, G); extras(P, G); hoses(P, G);
  meshes(body, P.geos(), mats);

  const [rk, fk] = WHEELS[model.tipo];
  const rearWheel = buildWheel(G, rk, false, mats);
  rearWheel.position.copy(G.AX_R);
  const frontWheel = buildWheel(G, fk, true, mats);
  frontWheel.position.copy(G.AX_F);
  body.add(rearWheel, frontWheel);
  const dt = drivetrain(G, mats, body);

  const state = { spin: 0 };
  const api = {
    root, mats, G, model,
    /** Rotazione delle ruote in radianti (positiva = avanti): pedivelle, pignoni e catena seguono con il rapporto. */
    setSpin(a) {
      state.spin = a;
      rearWheel.rotation.z = -a;
      frontWheel.rotation.z = -a;
      dt.cassette.rotation.z = -a;
      const ca = (-a * dt.cogR) / dt.ringR;
      dt.crank.rotation.z = ca + 0.6;
      dt.pedals.forEach((p) => { p.rotation.z = -(ca + 0.6); });
      dt.setChain(-(ca + 0.6) * dt.ringR);
    },
    /** Vernice: colore, metallo, ruvidità; i "cromo" perdono le scaglie. */
    setPaint(sw) {
      paint.color.copy(sw.k ? new THREE.Color(sw.c) : paintColor(sw.c));
      paint.metalness = sw.m ?? 0.35;
      paint.roughness = sw.r ?? 0.4;
      paint.clearcoat = sw.k ? 0 : 1;
      paint.userData.flake.value = sw.k ? 0 : 0.09;
    },
    get spin() { return state.spin; },
    R: G.R,
    /** Ingombro in coordinate della bici, per inquadrare. */
    length: G.wb + 2 * G.R,
  };
  api.setPaint(model.swatches[0]);
  api.setSpin(0);
  return api;
}
