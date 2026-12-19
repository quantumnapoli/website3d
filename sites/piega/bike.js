// PIEGA — bici pieghevole parametrica, costruita solo in codice (Three.js), con resa fisica.
// Un solo modello, tre varianti (Lampo, Corte, Scatto). Unità: metri. Assi: x avanti, y alto, z verso il lato destro
// (quello della catena). Origine: a terra, a metà tra i due mozzi.
// Le parti sono gruppi rigidi con i loro perni, così la bici si piega davvero:
//   1. cerniera al centro del telaio (perno verticale): il semi-telaio davanti ruota accanto a quello dietro
//   2. piantone del manubrio: si ribalta su un perno inclinato e il manubrio finisce parallelo alla ruota
//   3. reggisella: scorre dentro il tubo sella fino a fare da piede
// Resa: vernice con trasparente (clearcoat), alluminio satinato e lucido, gomma con battistrada in normal map,
// sella in similpelle con cuciture e sheen, catena a maglie istanziate che scorre con le pedivelle,
// cavi dei freni ricalcolati lungo curve quando la bici si piega o sterza.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0), Z = V(0, 0, 1);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
const TAU = Math.PI * 2;

/** Qualità: su telefono meno segmenti (la forma resta la stessa). Va impostata prima di creare le bici. */
export const QUALITY = { lite: false };
const sg = (n) => (QUALITY.lite ? Math.max(6, Math.round(n * 0.62)) : n);

/* ───────── quote di base (uguali per le tre varianti) ───────── */
export const WHEEL_R = 0.25;
const AX_R = V(-0.52, WHEEL_R), AX_F = V(0.52, WHEEL_R);       // mozzi
const BB = V(-0.10, 0.27);                                      // movimento centrale
const HB = V(0.405, 0.50), HT = V(0.375, 0.64);                 // tubo sterzo: base e cima
const STEER = HT.clone().sub(HB).normalize();                   // asse di sterzo
const STEER_A = Math.atan2(-STEER.x, STEER.y);                  // inclinazione dell'asse rispetto alla verticale
const ST0 = V(-0.135, 0.30), ST1 = V(-0.225, 0.56);             // tubo sella
const SEAT = ST1.clone().sub(ST0).normalize();
const SP_TOP = ST1.clone().addScaledVector(SEAT, 0.30);         // cima del reggisella (aperta)
const SEAT_DROP = 0.29;                                         // corsa del reggisella
const HINGE_X = 0.02;
const FOLD_ANGLE = 3.0;                                         // 172°: le due ruote restano affiancate, non sovrapposte
const POST_LEN = 0.33;
const POST_BASE = HT.clone().addScaledVector(STEER, 0.02);
const POST_TOP = POST_BASE.clone().addScaledVector(STEER, POST_LEN);
const FOLD_CRANK = Math.PI;                                     // da piegata la pedivella sinistra guarda avanti
const CHAIN_Z = 0.05, RING_R = 0.082, COG_R = 0.036;
const CROWN = V(0.408, 0.485);

export const VARIANTS = {
  lampo: { frame: 'beam', color: 0xf6b90f, wheel: 'razze5', bar: 'dritto', carter: true, hingeY: 0.57, beamR: 0.034, rims: 'dark', grips: 'black', saddle: 'black', cranks: 'dark' },
  corte: { frame: 'step', color: 0xf2ecd9, wheel: 'raggi', bar: 'curvo', guards: true, rack: true, hingeY: 0.355, beamR: 0.015, rims: 'alu', grips: 'brown', saddle: 'brown', cranks: 'alu' },
  scatto: { frame: 'tri', color: 0x8fd0b0, wheel: 'razze3', bar: 'dritto', carrier: true, gears: true, hingeY: 0.556, beamR: 0.026, rims: 'dark', grips: 'black', saddle: 'black', cranks: 'dark' },
};

/* ───────── materiali fisici (condivisi fra le bici; solo la vernice è di ciascuna) ───────── */
let LIB = null;
function library() {
  if (LIB) return LIB;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phy = (o) => new THREE.MeshPhysicalMaterial(o);
  LIB = {
    alu: std({ color: 0xd9dce1, metalness: 1, roughness: 0.24 }),                    // alluminio lucidato: cerchi, manubrio
    satin: std({ color: 0xb4b8bf, metalness: 1, roughness: 0.42 }),                  // alluminio satinato: cerniera, leve, piantone
    steel: std({ color: 0xc9ccd2, metalness: 1, roughness: 0.3 }),                   // acciaio: raggi, perni, catena
    dark: phy({ color: 0x232429, metalness: 0.75, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.3 }), // anodizzato nero
    plastic: phy({ color: 0x1a1b1f, metalness: 0, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.18 }), // carter, pedali
    rubber: std({ color: 0x18181a, metalness: 0, roughness: 0.88 }),                 // guaine, manopole
    brownRubber: std({ color: 0x7a4426, metalness: 0, roughness: 0.78 }),
    red: phy({ color: 0xd8302a, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),   // leva della cerniera
    pad: std({ color: 0x2b2b2d, metalness: 0, roughness: 0.95 }),                    // pattini dei freni
    tyre: std({ color: 0x1c1c1e, metalness: 0, roughness: 0.82, normalMap: treadMap(), normalScale: new THREE.Vector2(1.1, 1.1) }),
    leather: phy({ color: 0x1d1d20, metalness: 0, roughness: 0.58, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(0x77777f), clearcoat: 0.2, clearcoatRoughness: 0.5 }),
    brownLeather: phy({ color: 0x8b4a24, metalness: 0, roughness: 0.52, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xd09a70), clearcoat: 0.25, clearcoatRoughness: 0.45 }),
    stitch: std({ color: 0xd9d1bf, metalness: 0, roughness: 0.9 }),
  };
  return LIB;
}
/** La vernice sotto il tone mapping ACES perde saturazione: il colore di base va un po' più pieno e più scuro. */
export function paintColor(hex) {
  const c = new THREE.Color(hex), hsl = {};
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.08), hsl.l * (hsl.l > 0.85 ? 0.9 : 0.8));
}
function makeMats(v) {
  const L = library();
  const paint = new THREE.MeshPhysicalMaterial({ color: paintColor(v.color), metalness: 0.1, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.55 });
  return {
    frame: paint,
    alu: L.alu, satin: L.satin, steel: L.steel, dark: L.dark, plastic: L.plastic, red: L.red, pad: L.pad, tyre: L.tyre, stitch: L.stitch,
    rim: v.rims === 'alu' ? L.alu : L.dark,
    crank: v.cranks === 'alu' ? L.satin : L.dark,
    grip: v.grips === 'brown' ? L.brownRubber : L.rubber,
    rubber: L.rubber,
    saddle: v.saddle === 'brown' ? L.brownLeather : L.leather,
    accent: L.red,
  };
}

/** Battistrada: mappa di normali calcolata da una mappa di altezze (tasselli inclinati al centro, fianco con due anelli). */
let TREAD = null;
function treadMap() {
  if (TREAD) return TREAD;
  const W = 128, H = 128, hgt = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1), c = Math.abs(v - 0.5);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      let h = 0;
      if (c < 0.2) {                                              // battistrada
        h = 1;
        if (c < 0.012) h = 0.2;                                   // scanalatura centrale
        const d = (((u * 2 + c * 3.2 * (v > 0.5 ? 1 : -1) + 1) % 0.5) + 0.5) % 0.5;
        if (d < 0.07 && c > 0.02) h = 0.25;                       // tasselli inclinati
        if (c > 0.18) h = 0.6;
      } else {                                                    // fianco: due anelli in rilievo
        h = 0.5 + 0.18 * Math.exp(-((c - 0.3) ** 2) / 0.0006) + 0.12 * Math.exp(-((c - 0.38) ** 2) / 0.0003);
      }
      hgt[y * W + x] = h;
    }
  }
  const data = new Uint8Array(W * H * 4), k = 2.6;
  const at = (x, y) => hgt[clamp(y, 0, H - 1) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * k, ny = -(at(x, y + 1) - at(x, y - 1)) * k;
    const l = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
    data[i] = ((nx / l) * 0.5 + 0.5) * 255; data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  TREAD = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  TREAD.wrapS = THREE.RepeatWrapping; TREAD.wrapT = THREE.ClampToEdgeWrapping;
  TREAD.repeat.set(22, 1);
  TREAD.magFilter = THREE.LinearFilter; TREAD.minFilter = THREE.LinearMipmapLinearFilter; TREAD.generateMipmaps = true;
  TREAD.anisotropy = 4;
  TREAD.needsUpdate = true;
  return TREAD;
}

/* ───────── mattoni: geometrie già posizionate ───────── */
const _mx = new THREE.Matrix4();
function place(geo, pos, quat, scale) {
  _mx.compose(pos || V(0, 0, 0), quat || new THREE.Quaternion(), scale || V(1, 1, 1));
  geo.applyMatrix4(_mx);
  return geo;
}
const qAlign = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to.clone().normalize());
/** Cilindro (o tronco di cono) tra due punti. */
function cyl(a, b, r0, r1 = r0, rad = 16, open = false) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sg(rad), 1, open);
  return place(g, a.clone().addScaledVector(d, 0.5), qAlign(Y, d));
}
const ball = (p, r, rad = 16) => place(new THREE.SphereGeometry(r, sg(rad), Math.max(6, sg(rad) >> 1)), p);
/** Anello di saldatura dove un tubo si innesta: un toro sottile attorno al tubo. */
const weld = (p, dir, r) => place(new THREE.TorusGeometry(r * 1.03, r * 0.16, 6, sg(22)), p, qAlign(Z, dir));
/** Scatola smussata. */
const rbox = (w, h, d, r, pos, quat) => place(new RoundedBoxGeometry(w, h, d, 2, r), pos, quat);
const zs = (p, z) => V(p.x, p.y, z);                              // stesso punto, a un'altra profondità
const mirror = (fn) => [fn(1), fn(-1)].flat();                    // lato destro e sinistro

/**
 * Tubo estruso lungo una curva con sezione ellittica o "quadrotta" (superellisse) e raggio variabile.
 * o.r: raggio o funzione t -> raggio; o.ky, o.kz: schiacciamento; o.sq: esponente (2 = tondo, 4 = quasi quadrato);
 * o.planar: sezione orientata con la verticale (curve nel piano xy, come i tubi del telaio).
 */
function sweep(pts, o = {}) {
  const curve = pts.isCurve ? pts : pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const rf = typeof o.r === 'function' ? o.r : () => o.r;
  const S = o.seg ?? (pts.length === 2 ? (typeof o.r === 'function' ? 6 : 1) : sg(22));
  const R = sg(o.rad ?? 18), ex = o.sq ?? 2, ky = o.ky ?? 1, kz = o.kz ?? 1;
  const fr = o.planar ? null : curve.computeFrenetFrames(S, false);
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
    const p0 = curve.getPointAt(0), p1 = curve.getPointAt(1);
    out.push(ball(p0, rf(0) * Math.min(ky, kz)), ball(p1, rf(1) * Math.min(ky, kz)));
  }
  return out;
}
/** Solido di rotazione attorno all'asse z (ruote, mozzi, manopole). */
function lathe(profile, segs = 64, keepUV = false) {
  const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), sg(segs));
  g.rotateX(Math.PI / 2);
  if (!keepUV) g.deleteAttribute('uv');
  return g;
}

/** Raccoglie geometrie per materiale e le fonde: una mesh per materiale per ogni parte rigida. */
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
    const m = new THREE.Mesh(geos[k], mats[k]);
    m.userData.mat = k;
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
/** Le geometrie dipendono solo dalla variante: due bici uguali (Lampo e Lampo su misura) le condividono. */
const geoCache = {};
const cached = (key, fn) => geoCache[key] || (geoCache[key] = fn());

/** Gruppo che ruota attorno a un perno qualsiasi (punto + asse) restando nelle coordinate della bici. */
function pivot(point, axis) {
  const g = new THREE.Group();
  g.matrixAutoUpdate = false;
  const a = axis.clone().normalize(), q = new THREE.Quaternion(), t = V(0, 0, 0);
  g.setAngle = (ang) => {
    if (g.userData.ang === ang) return;
    g.userData.ang = ang;
    q.setFromAxisAngle(a, ang);
    t.copy(point).applyQuaternion(q);
    g.matrix.makeRotationFromQuaternion(q).setPosition(point.x - t.x, point.y - t.y, point.z - t.z);
    g.matrixWorldNeedsUpdate = true;
  };
  g.setAngle(0);
  return g;
}

/* ───────── corone e pignoni con i denti veri ───────── */
function sprocket(teeth, r, holes = 0, inner = 0.3) {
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
      const a0 = (k / holes) * TAU + 0.22, a1 = ((k + 1) / holes) * TAU - 0.22, ro = r - 0.014, ri = r * inner + 0.012;
      const p = new THREE.Path();
      p.absarc(0, 0, ro, a0, a1, false);
      p.absarc(0, 0, ri, a1 - 0.1, a0 + 0.1, true);
      p.closePath();
      sh.holes.push(p);
    }
  } else {
    const p = new THREE.Path(); p.absarc(0, 0, 0.008, 0, TAU, true); sh.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0024, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.0012);
  return g;
}

/* ───────── ruote ───────── */
const RIM_PROFILE = [[0.2095, 0.0105], [0.2075, 0.0125], [0.19, 0.0125], [0.1865, 0.009], [0.185, 0], [0.1865, -0.009], [0.19, -0.0125], [0.2075, -0.0125], [0.2095, -0.0105]];
function tyreGeo() {
  return cached('tyre', () => {
    const pts = [], rc = 0.2285, a = 0.0215, b = 0.0235, n = 26;
    for (let i = 0; i <= n; i++) {
      const th = -0.74 * Math.PI + (i / n) * 1.48 * Math.PI;
      const flat = 1 - 0.08 * Math.cos(th) ** 8;                // spalla piena, battistrada un po' piatto
      pts.push([rc + a * Math.cos(th) * flat, b * Math.sin(th)]);
    }
    return lathe(pts, 120, true);
  });
}
/** Ruota in lega a razze piene: un disco con le finestre, estruso con gli spigoli smussati. */
function castWheel(n, wIn, wOut, depth) {
  const sh = new THREE.Shape();
  sh.absarc(0, 0, 0.19, 0, TAU, false);
  const ro = 0.172, ri = 0.05;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, b = ((k + 1) / n) * TAU;
    const dO = wOut / 2 / ro, dI = wIn / 2 / ri;
    const p = new THREE.Path();
    p.absarc(0, 0, ro, a + dO, b - dO, false);
    p.absarc(0, 0, ri, b - dI, a + dI, true);
    p.closePath();
    sh.holes.push(p);
  }
  const hub = new THREE.Path(); hub.absarc(0, 0, 0.012, 0, TAU, true); sh.holes.push(hub);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3, curveSegments: sg(40) });
  g.translate(0, 0, -depth / 2);
  return g;
}
function wheelGeos(type) {
  return cached('wheel-' + type, () => {
    const P = new Part();
    P.add('rim', lathe(RIM_PROFILE, 96));
    P.add('steel', cyl(V(0.181, 0, 0.004), V(0.192, 0, 0.004), 0.0028, 0.0028, 8));   // valvola
    if (type === 'raggi') {
      const n = 28;
      P.add('alu', lathe([[0.012, -0.045], [0.016, -0.04], [0.016, -0.03], [0.026, -0.029], [0.026, -0.024], [0.015, -0.022], [0.013, 0], [0.015, 0.022], [0.026, 0.024], [0.026, 0.029], [0.016, 0.03], [0.016, 0.04], [0.012, 0.045]], 32));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, side = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? 1 : -1) * 0.5;
        const h = V(Math.cos(a) * 0.022, Math.sin(a) * 0.022, side * 0.0265), r = V(Math.cos(b) * 0.186, Math.sin(b) * 0.186, side * 0.002);
        P.add('steel', cyl(h, r, 0.00105, 0.00105, 5, true));
        P.add('steel', cyl(r.clone().lerp(h, 0.04), r, 0.0021, 0.0021, 6));            // nipple
      }
    } else if (type === 'razze3') {
      P.add('rim', castWheel(3, 0.075, 0.048, 0.016));
      P.add('alu', lathe([[0.009, -0.045], [0.02, -0.042], [0.03, -0.02], [0.032, 0], [0.03, 0.02], [0.02, 0.042], [0.009, 0.045]], 32));
    } else if (type === 'lenti') {
      const prof = [[0.03, 0.03], [0.06, 0.026], [0.1, 0.02], [0.14, 0.013], [0.17, 0.009], [0.187, 0.007]];
      P.add('rim', lathe(prof.slice().reverse(), 96), lathe(prof.map(([r, z]) => [r, -z]), 96));
      P.add('accent', lathe([[0.001, 0.046], [0.018, 0.044], [0.026, 0.035], [0.027, 0.03]], 32), lathe([[0.027, -0.03], [0.026, -0.035], [0.018, -0.044], [0.001, -0.046]], 32));
    } else {
      P.add('rim', castWheel(5, 0.04, 0.026, 0.012));
      P.add('alu', lathe([[0.009, -0.045], [0.018, -0.042], [0.026, -0.02], [0.028, 0], [0.026, 0.02], [0.018, 0.042], [0.009, 0.045]], 32));
    }
    P.add('satin', mirror((s) => cyl(V(0, 0, s * 0.045), V(0, 0, s * 0.072), 0.0075, 0.0075, 10)), mirror((s) => cyl(V(0, 0, s * 0.064), V(0, 0, s * 0.071), 0.011, 0.011, 6)));
    return P.geos();
  });
}
function fillWheel(group, type, mats) {
  group.clear();
  const tyre = new THREE.Mesh(tyreGeo(), mats.tyre);
  tyre.castShadow = tyre.receiveShadow = true;
  tyre.userData.mat = 'tyre';
  group.add(tyre);
  meshes(group, wheelGeos(type), mats);
}

/* ───────── manubri (coordinate locali: y lungo il piantone, z di lato, x avanti) ───────── */
function gripGeo() {
  return cached('grip', () => {
    const pts = [[0.0, 0.0], [0.0185, 0.0], [0.0195, 0.004], [0.0165, 0.008]];
    for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([0.0168 + 0.0012 * Math.sin(t * Math.PI * 14) ** 2, 0.008 + t * 0.104]); }
    pts.push([0.0185, 0.114], [0.0195, 0.118], [0.0175, 0.122], [0.0, 0.122]);
    return lathe(pts, 24);                                         // asse lungo z: da 0 (capo) a 0.122 (verso il centro)
  });
}
function barGeos(type) {
  return cached('bar-' + type, () => {
    const P = new Part();
    const side = (pts, grip0, gripDir) => mirror((s) => {
      const m = (p) => V(p.x, p.y, p.z * s);
      P.add('alu', sweep(pts.map(m), { r: 0.0112, rad: 14, caps: true }));
      // manopola: dal capo esterno verso l'interno
      const end = m(grip0), dir = V(gripDir.x, gripDir.y, gripDir.z * s).normalize();   // verso l'esterno
      P.add('grip', place(gripGeo().clone(), end.clone().addScaledVector(dir, 0.004), qAlign(Z, dir.clone().negate())));
      // leva del freno: collarino nero e leva satinata che scende in avanti
      const c = end.clone().addScaledVector(dir, -0.135);
      P.add('dark', place(new THREE.CylinderGeometry(0.016, 0.016, 0.018, sg(14)), c, qAlign(Y, dir)));
      P.add('satin', sweep([c.clone().add(V(0.012, 0.004, 0)), c.clone().add(V(0.042, -0.004, 0)).addScaledVector(dir, 0.012), c.clone().add(V(0.05, -0.016, 0)).addScaledVector(dir, 0.06), c.clone().add(V(0.044, -0.022, 0)).addScaledVector(dir, 0.1)], { r: 0.0045, ky: 1.6, rad: 10, caps: true }));
      return [];
    });
    if (type === 'rialzato') side([V(0, 0, 0), V(0, 0, 0.06), V(0, 0.07, 0.13), V(0, 0.075, 0.17), V(0, 0.075, 0.282)], V(0, 0.075, 0.282), V(0, 0, 1));
    else if (type === 'curvo') side([V(0, 0, 0), V(0.012, 0, 0.09), V(-0.02, 0.012, 0.185), V(-0.085, 0.016, 0.228), V(-0.19, 0.018, 0.254)], V(-0.19, 0.018, 0.254), V(-1, 0, 0.24));
    else side([V(0, 0, 0), V(0, 0, 0.282)], V(0, 0, 0.282), V(0, 0, 1));
    P.add('dark', rbox(0.05, 0.044, 0.064, 0.008, V(-0.006, -0.002, 0)));          // attacco manubrio
    P.add('satin', mirror((s) => [cyl(V(0.012, 0.016, s * 0.022), V(0.012, -0.018, s * 0.022), 0.003, 0.003, 6), cyl(V(0.012, 0.016, s * 0.008), V(0.012, -0.018, s * 0.008), 0.003, 0.003, 6)]));
    return P.geos();
  });
}
function fillBar(group, type, mats) {
  group.clear();
  meshes(group, barGeos(type), mats);
}

/* ───────── sella in similpelle con cuciture ───────── */
function saddleShape(x, y, z) {                                   // sfera unitaria -> sella (x avanti)
  const nose = span(x, -0.3, 1);
  const halfW = 0.084 * (1 - 0.7 * nose ** 1.6);
  const top = y > 0 ? Math.abs(y) ** 0.6 * 0.03 : y * 0.022;
  const dip = -0.006 * Math.exp(-((x - 0.05) ** 2) / 0.12) * (y > 0 ? 1 : 0);
  return V(x * 0.14, top + (1 - nose) * 0.012 + dip, z * halfW);
}
function saddleGeos() {
  return cached('saddle', () => {
    const P = new Part();
    const g = new THREE.SphereGeometry(1, sg(40), sg(22));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const q = saddleShape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q.x, q.y, q.z); }
    g.computeVertexNormals();
    P.add('saddle', g);
    // cuciture: punti corti lungo un anello appena sopra la giunta
    const n = QUALITY.lite ? 46 : 84, y0 = 0.2, rr = Math.sqrt(1 - y0 * y0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = ((i + 0.55) / n) * TAU;
      const p0 = saddleShape(Math.cos(a) * rr, y0, Math.sin(a) * rr), p1 = saddleShape(Math.cos(b) * rr, y0, Math.sin(b) * rr);
      const c = V(0, 0.008, 0);
      P.add('stitch', cyl(p0.clone().sub(c).multiplyScalar(1.03).add(c), p1.clone().sub(c).multiplyScalar(1.03).add(c), 0.0009, 0.0009, 4));
    }
    // carrello sotto la sella
    P.add('satin', mirror((s) => sweep([V(0.1, -0.006, s * 0.012), V(0.05, -0.024, s * 0.024), V(-0.06, -0.024, s * 0.032), V(-0.1, -0.008, s * 0.04)], { r: 0.0035, rad: 8, caps: true })));
    return P.geos();
  });
}

/* ───────── catena: percorso attorno a corona, pignone (e pulegge del cambio) ───────── */
function beltPath(circles) {
  // circles: [{x, y, r}] in ordine di marcia; r > 0 avvolta in senso antiorario, r < 0 in senso orario
  const n = circles.length, nrm = [];
  for (let i = 0; i < n; i++) {
    const A = circles[i], Bc = circles[(i + 1) % n];
    const dx = Bc.x - A.x, dy = Bc.y - A.y, L = Math.hypot(dx, dy), base = Math.atan2(dy, dx), off = Math.acos(clamp((A.r - Bc.r) / L, -1, 1));
    let best = base + off;
    for (const s of [1, -1]) {
      const a = base + s * off, nx = Math.cos(a), ny = Math.sin(a);
      const ux = Bc.x + nx * Bc.r - (A.x + nx * A.r), uy = Bc.y + ny * Bc.r - (A.y + ny * A.r);
      if (ux * -ny + uy * nx > 0) best = a;                        // la tangente va nel verso di marcia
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
function chainLinkGeo() {
  return cached('link', () => {
    const P = new Part();
    const pitch = 0.0127;
    P.add('l', mirror((s) => rbox(pitch + 0.006, 0.0068, 0.0009, 0.0004, V(pitch / 2, 0, s * 0.0042))));
    P.add('l', cyl(V(0, 0, -0.0048), V(0, 0, 0.0048), 0.0019, 0.0019, 6));
    return P.geos().l;
  });
}

/* ───────── telaio: metà dietro e metà davanti, per variante ───────── */
const stayTopOf = (v) => (v.frame === 'step' ? V(-0.205, 0.50) : V(-0.195, 0.475));
function frameRear(P, v) {
  const hy = v.hingeY;
  const stayTop = stayTopOf(v);
  const st = v.frame === 'tri' ? { r: 0.02, sq: 3.2, planar: true } : { r: 0.0195 };
  P.add('frame', sweep([ST0, ST1], { ...st, rad: 20 }), ball(ST0, 0.0195, 20));
  P.add('frame', cyl(ST1.clone().addScaledVector(SEAT, -0.006), ST1.clone().addScaledVector(SEAT, 0.004), 0.0195, 0.0215, 20));   // svasatura in cima
  // scatola del movimento centrale e calotte
  P.add('frame', cyl(zs(BB, -0.036), zs(BB, 0.036), 0.0235, 0.0235, 24));
  P.add('dark', cyl(zs(BB, -0.042), zs(BB, -0.036), 0.021, 0.021, 20), cyl(zs(BB, 0.036), zs(BB, 0.042), 0.021, 0.021, 20));
  P.add('frame', mirror((s) => {
    const cs0 = V(BB.x - 0.016, BB.y + 0.004, s * 0.026), cs1 = zs(V(AX_R.x + 0.03, AX_R.y + 0.002), s * 0.062);
    const ss0 = zs(V(AX_R.x + 0.012, AX_R.y + 0.012), s * 0.062), ss1 = V(stayTop.x, stayTop.y, s * 0.019);
    return [
      sweep([cs0, V(BB.x - 0.16, BB.y - 0.004, s * 0.05), cs1], { r: (t) => 0.0125 - 0.004 * t, ky: 1.25, rad: 14 }),
      sweep([ss0, ss1], { r: (t) => 0.0085 + 0.0025 * t, rad: 14, caps: true }),
    ];
  }));
  // forcellini
  P.add('frame', mirror((s) => rbox(0.05, 0.034, 0.007, 0.003, zs(V(AX_R.x + 0.012, AX_R.y + 0.006), s * 0.064), new THREE.Quaternion().setFromAxisAngle(Z, 0.5))));
  // collarino del reggisella con leva a sgancio rapido
  P.add('dark', cyl(ST1.clone().addScaledVector(SEAT, -0.016), ST1.clone().addScaledVector(SEAT, 0.008), 0.0235, 0.0235, 20));
  P.add('satin', sweep([V(ST1.x - 0.004, ST1.y - 0.006, 0.026), V(ST1.x + 0.03, ST1.y - 0.01, 0.032), V(ST1.x + 0.058, ST1.y - 0.02, 0.03)], { r: 0.0038, ky: 1.8, rad: 10, caps: true }));
  if (v.frame === 'beam') {
    const r = (t) => v.beamR * (1 + 0.1 * t);
    P.add('frame', sweep([V(-0.205, 0.503), V(-0.10, 0.553), V(HINGE_X - 0.006, hy)], { r, ky: 1.18, kz: 0.86, sq: 2.6, rad: 24, planar: true }));
    P.add('frame', place(new THREE.SphereGeometry(1, sg(24), sg(14)), V(-0.205, 0.503), new THREE.Quaternion().setFromAxisAngle(Z, 0.42), V(v.beamR * 0.9, v.beamR * 1.18, v.beamR * 0.86)));
    P.add('frame', sweep([V(-0.04, 0.55), V(-0.086, 0.43), V(-0.10, 0.30)], { r: (t) => 0.023 - 0.004 * t, rad: 18 }));
    P.add('frame', weld(V(-0.207, 0.508), V(1, 0.38, 0), v.beamR * 1.1), weld(V(-0.098, 0.312), V(-0.1, -1, 0), 0.02));
  } else if (v.frame === 'step') {
    P.add('frame', sweep([V(-0.19, 0.455), V(HINGE_X - 0.004, 0.385)], { r: 0.0155, rad: 18 }), sweep([V(-0.165, 0.39), V(HINGE_X - 0.004, 0.325)], { r: 0.0155, rad: 18 }));
    P.add('frame', sweep([ST0, zs(BB, 0)], { r: 0.018, rad: 18 }));
    P.add('frame', weld(V(-0.188, 0.454), V(1, -0.33, 0), 0.0155), weld(V(-0.163, 0.389), V(1, -0.35, 0), 0.0155));
  } else {
    P.add('frame', sweep([V(-0.215, 0.548), V(HINGE_X - 0.006, hy)], { r: v.beamR, sq: 3.4, rad: 20, planar: true }), weld(V(-0.208, 0.548), V(1, 0.03, 0), v.beamR * 1.08));
    P.add('frame', sweep([V(-0.03, 0.548), V(-0.097, 0.29)], { r: 0.019, sq: 3.4, rad: 18, planar: true }), weld(V(-0.094, 0.305), V(-0.25, -1, 0), 0.021));
    P.add('frame', sweep([ST0, zs(BB, 0)], { r: 0.02, rad: 18 }));
  }
  // cerniera: due ganasce in alluminio satinato e il perno (sul lato sinistro)
  if (v.frame === 'step') P.add('satin', rbox(0.016, 0.12, 0.054, 0.005, V(HINGE_X - 0.009, hy)));
  else P.add('satin', place(new RoundedBoxGeometry(0.018, v.beamR * 2.6 + 0.012, v.beamR * 2.1 + 0.014, 3, 0.006), V(HINGE_X - 0.01, hy)));
  const pz = -(v.beamR * (v.frame === 'step' ? 1 : 1.05) + (v.frame === 'step' ? 0.02 : 0.012));
  P.add('satin', cyl(V(HINGE_X, hy - 0.052, pz), V(HINGE_X, hy + 0.052, pz), 0.0105, 0.0105, 16));
  P.add('dark', cyl(V(HINGE_X, hy - 0.056, pz), V(HINGE_X, hy - 0.052, pz), 0.008, 0.0105, 16), cyl(V(HINGE_X, hy + 0.052, pz), V(HINGE_X, hy + 0.056, pz), 0.0105, 0.008, 16));
  return pz;
}
function frameFront(P, v) {
  const hy = v.hingeY;
  // tubo sterzo svasato con le calotte della serie sterzo
  P.add('frame', cyl(HB.clone().addScaledVector(STEER, -0.01), HT, 0.0265, 0.0265, 24));
  P.add('frame', cyl(HT.clone().addScaledVector(STEER, -0.014), HT, 0.0265, 0.029, 24), cyl(HB.clone().addScaledVector(STEER, -0.01), HB.clone().addScaledVector(STEER, 0.004), 0.029, 0.0265, 24));
  P.add('dark', cyl(HT, HT.clone().addScaledVector(STEER, 0.012), 0.029, 0.026, 24), cyl(HB.clone().addScaledVector(STEER, -0.022), HB.clone().addScaledVector(STEER, -0.01), 0.026, 0.029, 24));
  if (v.frame === 'beam') {
    const r = (t) => v.beamR * (1.1 - 0.12 * t);
    P.add('frame', sweep([V(HINGE_X + 0.006, hy), V(0.2, 0.588), V(0.388, 0.566)], { r, ky: 1.18, kz: 0.86, sq: 2.6, rad: 24, planar: true }));
    P.add('frame', weld(V(0.366, 0.569), V(1, -0.1, 0), v.beamR * 1.04));
  } else if (v.frame === 'step') {
    P.add('frame', sweep([V(HINGE_X + 0.004, 0.385), V(0.2, 0.425), V(0.383, 0.575)], { r: 0.0155, rad: 18 }), sweep([V(HINGE_X + 0.004, 0.325), V(0.21, 0.372), V(0.395, 0.522)], { r: 0.0155, rad: 18 }));
    P.add('frame', weld(V(0.372, 0.562), V(1, 0.85, 0), 0.0155), weld(V(0.384, 0.51), V(1, 0.82, 0), 0.0155));
  } else {
    P.add('frame', sweep([V(HINGE_X + 0.006, hy), V(0.388, 0.572)], { r: v.beamR, sq: 3.4, rad: 20, planar: true }), weld(V(0.366, 0.571), V(1, 0.05, 0), v.beamR * 1.08));
  }
  if (v.frame === 'step') P.add('satin', rbox(0.016, 0.12, 0.054, 0.005, V(HINGE_X + 0.009, hy)));
  else P.add('satin', place(new RoundedBoxGeometry(0.018, v.beamR * 2.6 + 0.012, v.beamR * 2.1 + 0.014, 3, 0.006), V(HINGE_X + 0.01, hy)));
  if (v.carrier) {                                               // portapacchi davanti (Scatto): fissato al telaio, non sterza
    P.add('dark', sweep([V(0.405, 0.565), V(0.46, 0.55), V(0.5, 0.542)], { r: 0.009, rad: 12, caps: true }));
    P.add('dark', mirror((s) => sweep([V(0.49, 0.594, s * 0.108), V(0.49, 0.545, s * 0.108), V(0.5, 0.54, s * 0.108), V(0.67, 0.54, s * 0.108), V(0.68, 0.545, s * 0.108), V(0.68, 0.594, s * 0.108)], { r: 0.0055, rad: 10, caps: true, seg: 40 })));
    P.add('dark', [-0.07, -0.025, 0.025, 0.07].map((z) => sweep([V(0.49, 0.54, z), V(0.68, 0.54, z)], { r: 0.004, rad: 8 })));
    P.add('dark', [0.49, 0.585, 0.68].map((x) => sweep([V(x, 0.54, -0.108), V(x, 0.54, 0.108)], { r: 0.0048, rad: 8 })));
    P.add('dark', sweep([V(0.68, 0.594, -0.108), V(0.68, 0.594, 0.108)], { r: 0.0055, rad: 10 }));
  }
}

/** V-brake su due steli: perni, bracci, pattini, archetto. Restituisce dove arriva il cavo. */
function vBrake(P, axle, toward, zIn, zOut) {
  const d = toward.clone().sub(axle).normalize();
  const m = axle.clone().addScaledVector(d, 0.186);
  const tip = (s) => zs(axle.clone().addScaledVector(d, 0.292), s * (zOut + 0.012));
  P.add('dark', mirror((s) => [
    sweep([zs(m, s * zOut), zs(axle.clone().addScaledVector(d, 0.24), s * (zOut + 0.01)), tip(s)], { r: 0.0052, ky: 1.6, rad: 10, caps: true }),
    cyl(zs(m, s * (zOut - 0.006)), zs(m, s * (zOut + 0.006)), 0.0075, 0.0075, 12),
  ]));
  const nrm = V(-d.y, d.x, 0);
  P.add('pad', mirror((s) => rbox(0.03, 0.009, 0.01, 0.003, zs(axle.clone().addScaledVector(d, 0.2), s * (zIn + 0.005)), qAlign(V(1, 0, 0), nrm))));
  const t = tip(1);
  P.add('satin', sweep([t.clone().add(V(0, 0, -0.004)), t.clone().addScaledVector(d, 0.012).setZ(0), tip(-1).add(V(0, 0, 0.004))], { r: 0.0013, rad: 6 }));
  const end = t.clone().addScaledVector(d, 0.03).addScaledVector(nrm, 0.012).add(V(0, 0, -0.01));
  P.add('satin', sweep([t.clone(), t.clone().addScaledVector(d, 0.022).add(V(0, 0, 0.002)), end], { r: 0.0028, rad: 8, caps: true }));
  return end;
}

function rearGeos(v, variant) {
  return cached('rear-' + variant, () => {
    const P = new Part();
    const pinZ = frameRear(P, v);
    const brakeTop = vBrake(P, AX_R, stayTopOf(v), 0.0135, 0.052);
    if (v.carter) {                                              // carter: una sagoma piena che copre catena e corona
      const sh = new THREE.Shape();
      const c0 = V(-0.44, 0.262), r0 = 0.036, c1 = BB, r1 = 0.104;
      const d = Math.hypot(c1.x - c0.x, c1.y - c0.y), a0 = Math.atan2(c1.y - c0.y, c1.x - c0.x), b = Math.acos((r0 - r1) / d);
      sh.absarc(c0.x, c0.y, r0, a0 + b, a0 - b + TAU, false);
      sh.absarc(c1.x, c1.y, r1, a0 - b, a0 + b, false);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 4, curveSegments: sg(36) });
      P.add('plastic', g.translate(0, 0, 0.05));
      P.add('satin', [V(-0.43, 0.262), V(-0.17, 0.3), V(-0.17, 0.22)].map((p) => cyl(zs(p, 0.06), zs(p, 0.063), 0.0045, 0.0045, 10)));
    }
    if (v.guards) {                                              // parafango in alluminio con sezione a C e astine
      const prof = [[0.27, 0.03], [0.276, 0.024], [0.279, 0.0], [0.276, -0.024], [0.27, -0.03]];
      const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), sg(40), 0, 2.55);
      g.rotateX(Math.PI / 2).rotateZ(2.5);
      g.deleteAttribute('uv');
      P.add('alu', place(g, zs(AX_R, 0)));
      P.add('steel', mirror((s) => sweep([zs(AX_R, s * 0.07), V(AX_R.x - 0.2, AX_R.y + 0.14, s * 0.03)], { r: 0.0022, rad: 6, caps: true })));
    }
    if (v.rack) {                                                // portapacchi dietro: tubi tondi saldati
      const y = 0.566, x0 = -0.72, x1 = -0.43;
      P.add('alu', mirror((s) => [
        sweep([V(x0, y, s * 0.062), V(x1, y, s * 0.062)], { r: 0.0055, rad: 10, caps: true }),
        sweep([V(-0.68, y, s * 0.062), zs(AX_R, s * 0.074)], { r: 0.0052, rad: 10, caps: true }),
        sweep([V(-0.48, y, s * 0.062), V(-0.5, 0.42, s * 0.072), zs(AX_R, s * 0.074)], { r: 0.0052, rad: 10 }),
        sweep([V(x1, y, s * 0.05), V(-0.215, 0.5, s * 0.019)], { r: 0.0048, rad: 8, caps: true }),
      ]));
      P.add('alu', [x0, -0.575, x1].map((x) => sweep([V(x, y, -0.062), V(x, y, 0.062)], { r: 0.005, rad: 8 })));
      P.add('alu', [-0.022, 0.022].map((z) => sweep([V(x0, y, z), V(x1, y, z)], { r: 0.0042, rad: 8 })));
      P.add('accent', rbox(0.012, 0.03, 0.07, 0.004, V(-0.728, 0.548)));                   // catarifrangente
    }
    return { geos: P.geos(), pinZ, brakeTop };
  });
}
function frontGeos(v, variant) {
  return cached('front-' + variant, () => { const P = new Part(); frameFront(P, v); return P.geos(); });
}
function forkGeos(v, variant) {
  return cached('fork-' + variant, () => {
    const P = new Part();
    // testa della forcella e steli rastremati
    P.add('frame', rbox(0.04, 0.03, 0.15, 0.012, CROWN.clone().add(V(0.004, 0, 0)), new THREE.Quaternion().setFromAxisAngle(Z, STEER_A)));
    P.add('frame', mirror((s) => [
      sweep([zs(CROWN, s * 0.058), V(0.44, 0.36, s * 0.061), zs(AX_F.clone().add(V(0, 0.01, 0)), s * 0.063)], { r: (t) => 0.0145 - 0.005 * t, ky: 1.25, rad: 16 }),
      rbox(0.034, 0.03, 0.007, 0.003, zs(AX_F.clone().add(V(-0.004, 0.008, 0)), s * 0.064)),
    ]));
    const brakeTop = vBrake(P, AX_F, CROWN.clone().add(V(0.02, 0, 0)), 0.0135, 0.052);
    if (v.guards) {
      const prof = [[0.27, 0.03], [0.276, 0.024], [0.279, 0.0], [0.276, -0.024], [0.27, -0.03]];
      const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), sg(32), 0, 2.2);
      g.rotateX(Math.PI / 2).rotateZ(Math.PI / 2 + 0.05);
      g.deleteAttribute('uv');
      P.add('alu', place(g, zs(AX_F, 0)));
      P.add('steel', mirror((s) => sweep([zs(AX_F, s * 0.07), V(AX_F.x + 0.2, AX_F.y + 0.13, s * 0.03)], { r: 0.0022, rad: 6, caps: true })));
    }
    return { geos: P.geos(), brakeTop };
  });
}
function postGeos() {
  return cached('post', () => {
    const P = new Part();
    // cerniera del piantone: ganasce, leva satinata
    P.add('dark', cyl(POST_BASE.clone().addScaledVector(STEER, -0.008), POST_BASE.clone().addScaledVector(STEER, 0.045), 0.024, 0.024, 22));
    P.add('satin', rbox(0.034, 0.03, 0.05, 0.006, V(POST_BASE.x, POST_BASE.y + 0.014, 0.04), new THREE.Quaternion().setFromAxisAngle(Z, STEER_A)));
    P.add('satin', sweep([V(POST_BASE.x + 0.01, POST_BASE.y + 0.03, 0.062), V(POST_BASE.x + 0.03, POST_BASE.y + 0.07, 0.058), V(POST_BASE.x + 0.034, POST_BASE.y + 0.11, 0.05)], { r: 0.0048, ky: 1.7, rad: 10, caps: true }));
    // tubo telescopico: parte bassa più grossa, collarino a sgancio, parte alta lucida
    P.add('satin', cyl(POST_BASE, POST_BASE.clone().addScaledVector(STEER, 0.2), 0.019, 0.019, 22));
    P.add('dark', cyl(POST_BASE.clone().addScaledVector(STEER, 0.19), POST_BASE.clone().addScaledVector(STEER, 0.215), 0.022, 0.022, 22));
    P.add('alu', cyl(POST_BASE.clone().addScaledVector(STEER, 0.2), POST_TOP, 0.0158, 0.0158, 22));
    return P.geos();
  });
}
function seatGeos() {
  return cached('seat', () => {
    const P = new Part();
    const bot = SP_TOP.clone().addScaledVector(SEAT, -0.56);
    P.add('alu', cyl(bot, SP_TOP, 0.0136, 0.0136, 22), ball(bot, 0.0136, 16));
    P.add('dark', rbox(0.05, 0.026, 0.04, 0.007, V(SP_TOP.x, SP_TOP.y + 0.006)));      // morsetto della sella
    return P.geos();
  });
}
function crankGeos(v, variant) {
  return cached('crank-' + variant, () => {
    const P = new Part();
    if (!v.carter) P.add('satin', place(sprocket(42, RING_R, 5, 0.42), V(0, 0, CHAIN_Z)));
    P.add('crank', mirror((s) => [
      place(new RoundedBoxGeometry(0.178, 0.03, 0.013, 3, 0.0055), V(s * 0.078, 0, s * 0.074)),
      cyl(V(s * 0.155, 0, s * 0.072), V(s * 0.155, 0, s * 0.09), 0.012, 0.012, 16),
    ]));
    P.add('dark', cyl(V(0, 0, -0.08), V(0, 0, 0.08), 0.011, 0.011, 16), mirror((s) => cyl(V(0, 0, s * 0.078), V(0, 0, s * 0.084), 0.016, 0.014, 18)));
    return P.geos();
  });
}
function pedalGeos() {
  return cached('pedal', () => {
    const P = new Part();
    P.add('plastic', rbox(0.095, 0.022, 0.072, 0.007, V(0, 0, 0)));
    P.add('satin', rbox(0.1, 0.006, 0.076, 0.0025, V(0, 0.0095, 0)), rbox(0.1, 0.006, 0.076, 0.0025, V(0, -0.0095, 0)));
    P.add('steel', cyl(V(0, 0, -0.05), V(0, 0, 0.01), 0.0055, 0.0055, 10));
    return P.geos();
  });
}
function cogGeos(v) {
  return cached('cog-' + (v.gears ? 'g' : 's'), () => {
    const P = new Part();
    if (v.gears) [11, 13, 15, 17, 20, 24, 28].forEach((t, i) => P.add('steel', place(sprocket(t, t * 0.00202, 0), V(0, 0, CHAIN_Z - 0.004 * (i - 2)))));
    else if (!v.carter) P.add('steel', place(sprocket(18, COG_R, 0), V(0, 0, CHAIN_Z)));
    return P.geos();
  });
}
function derailleurGeos() {
  return cached('rd', () => {
    const P = new Part();
    const up = V(AX_R.x + 0.004, AX_R.y - 0.056), lo = V(AX_R.x + 0.022, AX_R.y - 0.118);
    P.add('dark', rbox(0.034, 0.05, 0.016, 0.006, V(AX_R.x - 0.012, AX_R.y - 0.024, CHAIN_Z + 0.022), new THREE.Quaternion().setFromAxisAngle(Z, -0.5)));
    P.add('satin', mirror((s) => rbox(0.03, 0.094, 0.003, 0.0014, V((up.x + lo.x) / 2, (up.y + lo.y) / 2, CHAIN_Z + s * 0.007), new THREE.Quaternion().setFromAxisAngle(Z, 0.28))));
    P.add('dark', [up, lo].map((p) => cyl(zs(p, CHAIN_Z - 0.004), zs(p, CHAIN_Z + 0.004), 0.016, 0.016, 18).rotateX(0).translate(0, 0, 0)));
    return { geos: P.geos(), up, lo };
  });
}

/* ───────── la bici ───────── */
export function createBike(variant = 'lampo', over = {}) {
  const v = { ...VARIANTS[variant], ...over };
  const mats = makeMats(v);
  const root = new THREE.Group();
  const state = { wheel: v.wheel, bar: v.bar, f: [0, 0, 0], spin: 0, steer: 0, c: null };

  // metà dietro
  const R = rearGeos(VARIANTS[variant], variant);
  const rear = meshes(new THREE.Group(), R.geos, mats);
  root.add(rear);
  const pinZ = R.pinZ, hy = v.hingeY;

  const rearWheel = new THREE.Group();
  rearWheel.position.copy(AX_R);
  rear.add(rearWheel);
  const cog = meshes(new THREE.Group(), cogGeos(v), mats);
  cog.position.copy(AX_R);
  rear.add(cog);

  // catena (non sulla Lampo, che ha il carter)
  let chain = null, path = null;
  if (!v.carter) {
    const circles = [{ x: BB.x, y: BB.y, r: -RING_R }];
    if (v.gears) {
      const d = derailleurGeos();
      meshes(rear, d.geos, mats);
      circles.push({ x: d.lo.x, y: d.lo.y, r: -0.016 }, { x: d.up.x, y: d.up.y, r: 0.016 }, { x: AX_R.x, y: AX_R.y, r: -15 * 0.00202 });
    } else circles.push({ x: AX_R.x, y: AX_R.y, r: -COG_R });
    path = beltPath(circles);
    const n = Math.floor(path.total / 0.0127);
    path.pitch = path.total / n;
    chain = new THREE.InstancedMesh(chainLinkGeo(), mats.steel, n);
    chain.castShadow = true;
    chain.frustumCulled = false;
    rear.add(chain);
  }
  const _pt = { x: 0, y: 0, ang: 0 }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = V(0, 0, 0), _s = V(1, 1, 1);
  function updateChain(off) {
    if (!chain) return;
    for (let i = 0; i < chain.count; i++) {
      path.at(i * path.pitch + off, _pt);
      _q.setFromAxisAngle(Z, _pt.ang);
      _m.compose(_p.set(_pt.x, _pt.y, CHAIN_Z), _q, _s);
      chain.setMatrixAt(i, _m);
    }
    chain.instanceMatrix.needsUpdate = true;
  }

  // pedivelle
  const crank = meshes(new THREE.Group(), crankGeos(v, variant), mats);
  crank.position.copy(BB);
  const pedals = [1, -1].map((s) => {
    const g = meshes(new THREE.Group(), pedalGeos(), mats);
    g.position.set(s * 0.155, 0, s * 0.128);
    crank.add(g);
    return g;
  });
  pedals[1].children.forEach((m) => { m.scale.z = -1; });
  rear.add(crank);

  // sella + reggisella (scorre)
  const seat = meshes(new THREE.Group(), seatGeos(), mats);
  const saddle = meshes(new THREE.Group(), saddleGeos(), mats);
  saddle.position.set(SP_TOP.x - 0.012, SP_TOP.y + 0.036, 0);
  seat.add(saddle);
  rear.add(seat);

  // leva della cerniera (rossa: è il gesto numero uno)
  const lz = v.beamR * 1.05 + 0.012;
  const latch = pivot(V(HINGE_X - 0.008, hy, lz), Y);
  const latchGeo = cached('latch-' + variant, () => new Part().add('l',
    sweep([V(HINGE_X - 0.008, hy, lz + 0.004), V(HINGE_X + 0.03, hy + 0.002, lz + 0.008), V(HINGE_X + 0.075, hy, lz + 0.006)], { r: 0.0068, ky: 1.9, rad: 14, caps: true }),
    cyl(V(HINGE_X - 0.008, hy, lz - 0.006), V(HINGE_X - 0.008, hy, lz + 0.012), 0.009, 0.009, 16)).geos().l);
  const lm = new THREE.Mesh(latchGeo, mats.red); lm.castShadow = true; lm.userData.mat = 'red';
  latch.add(lm);
  rear.add(latch);

  // metà davanti: ruota attorno al perno verticale della cerniera
  const front = pivot(V(HINGE_X, 0, pinZ), Y);
  meshes(front, frontGeos(VARIANTS[variant], variant), mats);
  rear.add(front);

  // sterzo: forcella, ruota davanti, piantone
  const steer = pivot(HB, STEER);
  const FK = forkGeos(VARIANTS[variant], variant);
  meshes(steer, FK.geos, mats);
  front.add(steer);
  const frontWheel = new THREE.Group();
  frontWheel.position.copy(AX_F);
  steer.add(frontWheel);

  // piantone: si ribalta di 180° attorno a un asse inclinato, così il manubrio resta parallelo alla ruota
  const down = V(0.1, -0.985, 0.13).normalize();
  const postAxis = STEER.clone().add(down).normalize();
  const post = pivot(POST_BASE.clone().add(V(0, 0, 0.062)), postAxis);
  meshes(post, postGeos(), mats);
  steer.add(post);
  const bar = new THREE.Group();
  bar.position.copy(POST_TOP);
  bar.rotation.z = STEER_A;
  post.add(bar);

  fillWheel(rearWheel, state.wheel, mats);
  fillWheel(frontWheel, state.wheel, mats);
  fillBar(bar, state.bar, mats);

  // cavi dei freni: guaine nere lungo curve che seguono le parti mobili
  const cables = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mats.rubber); m.castShadow = true; m.frustumCulled = false; root.add(m); return m; });
  const inRoot = (obj, p) => {                                     // punto locale di un gruppo -> coordinate della bici
    const q = p.clone();
    for (let o = obj; o && o !== root; o = o.parent) { if (o.matrixAutoUpdate) o.updateMatrix(); q.applyMatrix4(o.matrix); }
    return q;
  };
  const leverEnd = (s) => (state.bar === 'curvo' ? V(-0.03, 0.0, s * 0.17) : state.bar === 'rialzato' ? V(0.03, 0.06, s * 0.14) : V(0.03, -0.004, s * 0.146));
  let cableKey = '';
  function updateCables() {
    const key = state.f.join() + state.bar + state.steer.toFixed(3);
    if (key === cableKey) return;
    cableKey = key;
    const lf = leverEnd(1), ll = leverEnd(-1);
    const fr = [inRoot(bar, lf), inRoot(bar, lf.clone().add(V(0.1, -0.08, 0.02))), inRoot(steer, V(0.5, 0.62, 0.05)), inRoot(steer, FK.brakeTop.clone().add(V(0.03, 0.07, 0))), inRoot(steer, FK.brakeTop)];
    const lowY = hy - (v.frame === 'step' ? 0.035 : v.beamR * 1.2 + 0.01);
    const hingeF = V(HINGE_X + 0.07, lowY, 0.03), hingeR = V(HINGE_X - 0.07, lowY, 0.03);
    const rr = [
      inRoot(bar, ll), inRoot(bar, ll.clone().add(V(0.12, -0.1, 0.03))), inRoot(front, HT.clone().add(V(0.06, -0.06, 0.035))),
      inRoot(front, V(0.24, lowY + 0.012, 0.03)), inRoot(front, hingeF), inRoot(rear, hingeR), inRoot(rear, V(-0.16, lowY - 0.01, 0.03)),
      inRoot(rear, V(-0.24, 0.47, 0.045)), inRoot(rear, R.brakeTop.clone().add(V(0.05, 0.06, 0))), inRoot(rear, R.brakeTop),
    ];
    [fr, rr].forEach((pts, i) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      cables[i].geometry.dispose();
      cables[i].geometry = new THREE.TubeGeometry(curve, sg(i ? 90 : 50), 0.0027, 6, false);
    });
  }

  // punti di interesse (seguono la parte a cui appartengono)
  const mark = (parent, p) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); return o; };
  const anchors = {
    sella: mark(seat, V(SP_TOP.x - 0.012, SP_TOP.y + 0.05)),
    cerniera: mark(rear, V(HINGE_X, hy, v.beamR + 0.02)),
    carter: mark(rear, V(-0.2, 0.275, 0.066)),
    ruota: mark(steer, zs(AX_F, 0.03)),
    centro: mark(rear, V(0, 0.48, 0)),
  };
  const contactF = mark(steer, V(AX_F.x, 0, 0)), contactR = mark(rear, V(AX_R.x, 0, 0));

  const api = {
    root, mats, anchors, variant, state,
    /** f1 cerniera, f2 piantone, f3 sella: ciascuno da 0 (aperta) a 1 (piegata). */
    setFold(f1, f2, f3) {
      state.f = [f1, f2, f3];
      front.setAngle(f1 * FOLD_ANGLE);
      latch.setAngle(-1.95 * (span(f1, 0, 0.1) - span(f1, 0.9, 1)));
      post.setAngle(f2 * Math.PI);
      seat.position.copy(SEAT).multiplyScalar(-SEAT_DROP * f3);
      api.setSpin(state.spin);
      updateCables();
    },
    /** Angolo delle ruote (radianti, positivo = avanti). Pedivelle e catena seguono con il loro rapporto. */
    setSpin(a) {
      state.spin = a;
      rearWheel.rotation.z = -a;
      frontWheel.rotation.z = -a;
      cog.rotation.z = -a;
      const f1 = state.f[0];
      const ca = -a * 0.42;
      const folded = FOLD_CRANK + Math.round((ca - FOLD_CRANK) / TAU) * TAU;
      const c = ca + (folded - ca) * f1;
      crank.rotation.z = c;
      pedals[0].rotation.z = pedals[1].rotation.z = -c;
      if (chain && c !== state.c) { state.c = c; updateChain(-c * RING_R); }
    },
    setSteer(a) { if (a === state.steer) return; state.steer = a; steer.setAngle(a); updateCables(); },
    setColor(hex) { mats.frame.color.copy(paintColor(hex)); },
    setWheels(type) { if (type === state.wheel) return; state.wheel = type; fillWheel(rearWheel, type, mats); fillWheel(frontWheel, type, mats); },
    setBar(type) { if (type === state.bar) return; state.bar = type; fillBar(bar, type, mats); cableKey = ''; updateCables(); },
    parts: { rear, front, steer, post, seat, bar, rearWheel, frontWheel, crank },
    /** Punti d'appoggio delle due ruote a terra (coordinate della bici): servono per l'ombra di contatto. */
    contacts() { return [inRoot(rear, contactR.position), inRoot(steer, contactF.position)]; },
    /** Ingombro reale (in metri, coordinate della bici) nello stato corrente: serve per le quote. */
    bounds() {
      root.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), p = V(0, 0, 0);
      const b = new THREE.Box3();
      root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || cables.includes(o)) return;
        m.multiplyMatrices(inv, o.matrixWorld);
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 3) b.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(m));
      });
      return b;
    },
  };
  api.setFold(0, 0, 0);
  return api;
}
