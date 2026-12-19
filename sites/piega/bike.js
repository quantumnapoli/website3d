// PIEGA — bici pieghevole parametrica, costruita solo in codice (Three.js).
// Un solo modello, tre varianti (Lampo, Corte, Scatto). Unità: metri. Assi: x avanti, y alto, z verso il lato destro
// (quello della catena). Origine: a terra, a metà tra i due mozzi.
// Le parti sono gruppi rigidi con i loro perni, così la bici si piega davvero:
//   1. cerniera al centro del telaio (perno verticale): il semi-telaio davanti ruota accanto a quello dietro
//   2. piantone del manubrio: si ribalta su un perno inclinato e il manubrio finisce parallelo alla ruota
//   3. reggisella: scorre dentro il tubo sella fino a fare da piede
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));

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

export const VARIANTS = {
  lampo: { frame: 'beam', color: 0xf6b90f, wheel: 'razze5', bar: 'dritto', carter: true, hingeY: 0.57, beamR: 0.032 },
  corte: { frame: 'step', color: 0xf2ecd9, wheel: 'raggi', bar: 'curvo', metal: 0xcfd5e2, soft: 0xb9713d, guards: true, rack: true, hingeY: 0.355, beamR: 0.014 },
  scatto: { frame: 'tri', color: 0x8fd0b0, wheel: 'razze3', bar: 'dritto', flat: true, carrier: true, hingeY: 0.556, beamR: 0.024 },
};

/* ───────── sfumatura a tre toni: resta piatta, ma il volume si legge ───────── */
let GRAD = null;
function gradient() {
  if (GRAD) return GRAD;
  GRAD = new THREE.DataTexture(new Uint8Array([150, 205, 255, 255]), 4, 1, THREE.RedFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
  GRAD.generateMipmaps = false;
  GRAD.needsUpdate = true;
  return GRAD;
}
function makeMats(v) {
  const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: gradient() });
  return {
    frame: toon(v.color),
    dark: toon(0x2a2e4a),
    tyre: toon(0x171a2e),
    metal: toon(v.metal ?? 0x2a2e4a),
    soft: toon(v.soft ?? 0x1c1f34),
    accent: toon(0xf0443c),
  };
}

/* ───────── mattoni: geometrie già posizionate ───────── */
const _q = new THREE.Quaternion(), _mx = new THREE.Matrix4(), _s = V(1, 1, 1);
function place(geo, pos, quat, scale) {
  _mx.compose(pos || V(0, 0, 0), quat || _q.identity(), scale || _s.set(1, 1, 1));
  geo.applyMatrix4(_mx);
  return geo;
}
/** Cilindro (o tronco di cono) tra due punti. */
function cyl(a, b, r0, r1 = r0, rad = 10, open = false) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, rad, 1, open);
  return place(g, a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()));
}
const ball = (p, r, rad = 10) => place(new THREE.SphereGeometry(r, rad, 6), p);
/** Tubo lungo una serie di punti (2 = dritto, 3+ = curva che li attraversa), con le estremità arrotondate. */
function tube(pts, r, { rad = 10, seg = 18, caps = true } = {}) {
  const out = [];
  if (pts.length === 2) out.push(cyl(pts[0], pts[1], r, r, rad, true));
  else out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), seg, r, rad, false));
  if (caps) out.push(ball(pts[0], r, rad), ball(pts[pts.length - 1], r, rad));
  return out;
}
const box = (w, h, d, pos, rz = 0) => place(new THREE.BoxGeometry(w, h, d), pos, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), rz));
const zs = (p, z) => V(p.x, p.y, z);                              // stesso punto, a un'altra profondità
const mirror = (fn) => [fn(1), fn(-1)].flat();                    // lato destro e sinistro

/** Raccoglie geometrie per materiale e le fonde: una mesh per materiale per ogni parte rigida. */
class Part {
  constructor() { this.b = {}; }
  add(mat, ...geos) {
    for (const g0 of geos.flat(3)) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      g.deleteAttribute('uv');
      (this.b[mat] ||= []).push(g);
    }
    return this;
  }
  into(group, mats, flat) {
    for (const k in this.b) {
      const geo = mergeGeometries(this.b[k]);
      if (flat && k === 'frame') geo.computeVertexNormals();     // non indicizzata: normali per faccia, telaio a spigoli
      const mesh = new THREE.Mesh(geo, mats[k]);
      mesh.userData.mat = k;
      group.add(mesh);
    }
    return group;
  }
  geos() { const o = {}; for (const k in this.b) o[k] = mergeGeometries(this.b[k]); return o; }
}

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

/* ───────── ruote ───────── */
const wheelCache = {};
function wheelGeos(type) {
  if (wheelCache[type]) return wheelCache[type];
  const P = new Part();
  const rz = (g, a) => g.rotateZ(a);
  P.add('tyre', new THREE.TorusGeometry(0.226, 0.024, 10, 44));
  P.add('rim', new THREE.TorusGeometry(0.198, 0.011, 8, 44).scale(1, 1, 1.5));
  P.add('rim', cyl(V(0, 0, -0.045), V(0, 0, 0.045), 0.019, 0.019, 12));
  if (type === 'raggi') {
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, side = i % 2 ? 1 : -1, b = a + side * 0.42;
      P.add('rim', cyl(V(Math.cos(a) * 0.024, Math.sin(a) * 0.024, side * 0.03), V(Math.cos(b) * 0.192, Math.sin(b) * 0.192, 0), 0.0028, 0.0028, 5, true));
    }
    P.add('rim', cyl(V(0, 0, -0.034), V(0, 0, 0.034), 0.03, 0.03, 12));
  } else if (type === 'razze3') {
    for (let i = 0; i < 3; i++) P.add('rim', rz(cyl(V(0, 0.02, 0), V(0, 0.194, 0), 0.036, 0.025, 8).scale(1, 1, 0.42), (i / 3) * Math.PI * 2));
    P.add('rim', cyl(V(0, 0, -0.02), V(0, 0, 0.02), 0.046, 0.046, 18));
  } else if (type === 'lenti') {
    P.add('rim', cyl(V(0, 0, 0.024), V(0, 0, 0), 0.03, 0.197, 36), cyl(V(0, 0, -0.024), V(0, 0, 0), 0.03, 0.197, 36));
    P.add('accent', cyl(V(0, 0, -0.05), V(0, 0, 0.05), 0.024, 0.024, 14));
  } else {
    for (let i = 0; i < 5; i++) P.add('rim', rz(cyl(V(0, 0.02, 0), V(0, 0.194, 0), 0.022, 0.014, 8).scale(1, 1, 0.5), (i / 5) * Math.PI * 2));
    P.add('rim', cyl(V(0, 0, -0.022), V(0, 0, 0.022), 0.04, 0.04, 16));
  }
  return (wheelCache[type] = P.geos());
}
function fillWheel(group, type, mats) {
  group.clear();
  const g = wheelGeos(type);
  group.add(new THREE.Mesh(g.tyre, mats.tyre), new THREE.Mesh(g.rim, mats.metal));
  if (g.accent) group.add(new THREE.Mesh(g.accent, mats.accent));
  group.children.forEach((m, i) => { m.userData.mat = ['tyre', 'metal', 'accent'][i]; });
}

/* ───────── manubri (coordinate locali: y lungo il piantone, z di lato, x avanti) ───────── */
const barCache = {};
function barGeos(type) {
  if (barCache[type]) return barCache[type];
  const P = new Part();
  const side = (pts, grip0, grip1) => mirror((s) => {
    const m = (p) => V(p.x, p.y, p.z * s);
    P.add('metal', tube(pts.map(m), 0.0115, { rad: 8, seg: 14 }));
    P.add('soft', cyl(m(grip0), m(grip1), 0.0175, 0.0175, 10), ball(m(grip1), 0.0175));
    return [];
  });
  if (type === 'rialzato') side([V(0, 0, 0), V(0, 0, 0.06), V(0, 0.07, 0.13), V(0, 0.075, 0.16)], V(0, 0.075, 0.155), V(0, 0.075, 0.275));
  else if (type === 'curvo') side([V(0, 0, 0), V(0.012, 0, 0.09), V(-0.02, 0.012, 0.185), V(-0.085, 0.016, 0.228)], V(-0.08, 0.016, 0.226), V(-0.185, 0.018, 0.252));
  else side([V(0, 0, 0), V(0, 0, 0.16)], V(0, 0, 0.155), V(0, 0, 0.275));
  P.add('dark', cyl(V(0, 0, -0.03), V(0, 0, 0.03), 0.019, 0.019, 10));   // morsetto
  return (barCache[type] = P.geos());
}
function fillBar(group, type, mats) {
  group.clear();
  const g = barGeos(type);
  for (const k in g) { const m = new THREE.Mesh(g[k], mats[k]); m.userData.mat = k; group.add(m); }
}

/* ───────── sella ───────── */
let saddleGeo = null;
function saddle() {
  if (saddleGeo) return saddleGeo.clone();
  const g = new THREE.SphereGeometry(1, 18, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nose = span(x, -0.25, 1);                               // verso la punta si stringe
    p.setXYZ(i, x * 0.138, (y < 0 ? y * 0.6 : y) * 0.036 + (1 - nose) * 0.014, z * 0.078 * (1 - 0.6 * nose * nose));
  }
  g.computeVertexNormals();
  saddleGeo = g;
  return g.clone();
}

/* ───────── telaio: metà dietro e metà davanti, per variante ───────── */
function frameRear(P, v) {
  const hy = v.hingeY, H = V(HINGE_X, hy);
  const stayTop = v.frame === 'step' ? V(-0.205, 0.50) : V(-0.195, 0.475);
  const stayR = v.frame === 'beam' ? 0.016 : 0.0125;
  P.add('frame', cyl(ST0, ST1, 0.019, 0.019, 12), ball(ST0, 0.019), cyl(zs(BB, -0.042), zs(BB, 0.042), 0.026, 0.026, 14));
  P.add('frame', mirror((s) => [
    tube([V(BB.x - 0.02, BB.y, s * 0.036), zs(AX_R, s * 0.062)], 0.012),
    tube([zs(AX_R, s * 0.062), V(stayTop.x, stayTop.y, s * 0.02)], stayR),
    cyl(zs(AX_R, s * 0.054), zs(AX_R, s * 0.07), 0.021, 0.021, 10),
  ]));
  P.add('dark', cyl(ST1.clone().addScaledVector(SEAT, -0.012), ST1.clone().addScaledVector(SEAT, 0.018), 0.025, 0.025, 12));   // collarino sella
  if (v.frame === 'beam') {
    P.add('frame', tube([V(-0.205, 0.505), V(-0.10, 0.553), H], 0.032, { rad: 14, seg: 16 }));
    P.add('frame', tube([V(-0.035, 0.552), V(-0.088, 0.43), V(-0.10, 0.30)], 0.022, { rad: 12, seg: 14 }));
  } else if (v.frame === 'step') {
    P.add('frame', tube([V(-0.19, 0.455), V(HINGE_X, 0.385)], 0.014), tube([V(-0.165, 0.39), V(HINGE_X, 0.325)], 0.014));
    P.add('frame', tube([ST0, zs(BB, 0)], 0.016));
  } else {
    P.add('frame', tube([V(-0.215, 0.548), H], 0.024, { rad: 6 }), tube([V(-0.03, 0.548), V(-0.097, 0.29)], 0.02, { rad: 6 }));
    P.add('frame', tube([ST0, zs(BB, 0)], 0.018, { rad: 6 }));
  }
  // cerniera: piastra e perno
  if (v.frame === 'step') P.add('metal', box(0.014, 0.115, 0.05, V(HINGE_X - 0.008, hy)));
  else P.add('dark', cyl(V(HINGE_X - 0.015, hy), V(HINGE_X - 0.001, hy), v.beamR + 0.008, v.beamR + 0.008, 16));
  const pz = -(v.beamR + 0.006);
  P.add('metal', cyl(V(HINGE_X, hy - 0.05, pz), V(HINGE_X, hy + 0.05, pz), 0.011, 0.011, 10));
  return pz;
}
function frameFront(P, v) {
  const hy = v.hingeY, H = V(HINGE_X, hy);
  P.add('frame', cyl(HB.clone().addScaledVector(STEER, -0.012), HT, 0.027, 0.027, 14));
  P.add('dark', cyl(HT, HT.clone().addScaledVector(STEER, 0.014), 0.029, 0.029, 14), cyl(HB.clone().addScaledVector(STEER, -0.024), HB.clone().addScaledVector(STEER, -0.012), 0.029, 0.029, 14));
  if (v.frame === 'beam') P.add('frame', tube([H, V(0.2, 0.588), V(0.385, 0.565)], 0.032, { rad: 14, seg: 16 }));
  else if (v.frame === 'step') P.add('frame', tube([V(HINGE_X, 0.385), V(0.2, 0.425), V(0.383, 0.575)], 0.014), tube([V(HINGE_X, 0.325), V(0.21, 0.372), V(0.395, 0.522)], 0.014));
  else P.add('frame', tube([H, V(0.385, 0.572)], 0.024, { rad: 6 }));
  if (v.frame === 'step') P.add('metal', box(0.014, 0.115, 0.05, V(HINGE_X + 0.008, hy)));
  else P.add('dark', cyl(V(HINGE_X + 0.001, hy), V(HINGE_X + 0.015, hy), v.beamR + 0.008, v.beamR + 0.008, 16));
  if (v.carrier) {                                               // portapacchi davanti (Scatto): fissato al telaio, non sterza
    P.add('dark', tube([V(0.425, 0.555), V(0.5, 0.538)], 0.011), box(0.19, 0.012, 0.23, V(0.585, 0.535)));
    P.add('dark', box(0.012, 0.062, 0.23, V(0.676, 0.562)), mirror((s) => box(0.19, 0.012, 0.012, V(0.585, 0.59, s * 0.109))),
      mirror((s) => [box(0.012, 0.062, 0.012, V(0.494, 0.562, s * 0.109))]));
  }
}

/* ───────── la bici ───────── */
export function createBike(variant = 'lampo', over = {}) {
  const v = { ...VARIANTS[variant], ...over };
  const mats = makeMats(v);
  const root = new THREE.Group();
  const state = { wheel: v.wheel, bar: v.bar, f: [0, 0, 0], spin: 0 };

  // metà dietro
  const rearP = new Part();
  const pinZ = frameRear(rearP, v);
  const hy = v.hingeY;
  if (v.carter) {                                                // carter: una sagoma piena che copre catena e corona
    const sh = new THREE.Shape();
    const c0 = V(-0.44, 0.262), r0 = 0.034, c1 = BB, r1 = 0.102;
    const d = Math.hypot(c1.x - c0.x, c1.y - c0.y), a0 = Math.atan2(c1.y - c0.y, c1.x - c0.x), b = Math.acos((r0 - r1) / d);
    sh.absarc(c0.x, c0.y, r0, a0 + b, a0 - b + Math.PI * 2, false);
    sh.absarc(c1.x, c1.y, r1, a0 - b, a0 + b, false);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: false, curveSegments: 18 });
    rearP.add('dark', g.translate(0, 0, 0.046));
  } else {
    rearP.add('dark', box(0.4, 0.007, 0.006, V(-0.31, 0.335, 0.05), -0.085), box(0.4, 0.007, 0.006, V(-0.31, 0.2, 0.05), 0.09));   // catena
    rearP.add('dark', cyl(zs(AX_R, 0.04), zs(AX_R, 0.056), 0.034, 0.034, 12));
  }
  if (v.guards) rearP.add('metal', place(new THREE.TorusGeometry(WHEEL_R + 0.02, 0.011, 6, 26, Math.PI * 1.02).scale(1, 1, 2.6).rotateZ(0.32), zs(AX_R, 0)));
  if (v.rack) {
    rearP.add('metal', box(0.31, 0.012, 0.125, V(-0.575, 0.565)), mirror((s) => [
      tube([V(-0.69, 0.56, s * 0.058), zs(AX_R, s * 0.074)], 0.006, { rad: 6 }), tube([V(-0.47, 0.56, s * 0.058), zs(AX_R, s * 0.074)], 0.006, { rad: 6 }),
      tube([V(-0.43, 0.563, s * 0.05), V(-0.215, 0.5, s * 0.018)], 0.006, { rad: 6 }),
    ]));
    rearP.add('accent', box(0.012, 0.03, 0.06, V(-0.735, 0.553)));
  }
  const rear = rearP.into(new THREE.Group(), mats, v.flat);
  root.add(rear);

  const rearWheel = new THREE.Group();
  rearWheel.position.copy(AX_R);
  rear.add(rearWheel);

  // pedivelle
  const crank = new THREE.Group();
  crank.position.copy(BB);
  const crankP = new Part();
  if (!v.carter) {
    crankP.add('metal', place(new THREE.TorusGeometry(0.082, 0.008, 6, 30), V(0, 0, 0.05)));
    for (let i = 0; i < 4; i++) crankP.add('metal', cyl(V(0, 0, 0.05), V(Math.cos(i * 1.5708 + 0.5) * 0.082, Math.sin(i * 1.5708 + 0.5) * 0.082, 0.05), 0.007, 0.007, 6));
  }
  crankP.add('dark', cyl(V(0, 0, 0.074), V(0.155, 0, 0.078), 0.013, 0.01, 8), ball(V(0, 0, 0.074), 0.019), cyl(V(0, 0, -0.074), V(-0.155, 0, -0.078), 0.013, 0.01, 8), ball(V(0, 0, -0.074), 0.019));
  crankP.add('dark', cyl(V(0, 0, -0.078), V(0, 0, 0.078), 0.012, 0.012, 8));
  crankP.into(crank, mats);
  const pedals = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.155, 0, s * 0.118);
    new Part().add('dark', box(0.085, 0.02, 0.068, V(0, 0, 0))).into(g, mats);
    crank.add(g);
    return g;
  });
  rear.add(crank);

  // sella + reggisella (scorre)
  const seat = new THREE.Group();
  const seatP = new Part();
  seatP.add('metal', cyl(SP_TOP.clone().addScaledVector(SEAT, -0.56), SP_TOP, 0.0135, 0.0135, 10), ball(SP_TOP.clone().addScaledVector(SEAT, -0.56), 0.0135));
  seatP.add('dark', cyl(V(SP_TOP.x - 0.05, SP_TOP.y + 0.012), V(SP_TOP.x + 0.045, SP_TOP.y + 0.012), 0.008, 0.008, 6), ball(SP_TOP, 0.019));
  seatP.add('soft', place(saddle(), V(SP_TOP.x - 0.012, SP_TOP.y + 0.036)));
  seatP.into(seat, mats);
  rear.add(seat);

  // leva della cerniera (rossa: è il gesto numero uno)
  const latch = pivot(V(HINGE_X - 0.008, hy, v.beamR + 0.009), Y);
  new Part().add('accent', cyl(V(HINGE_X - 0.008, hy, v.beamR + 0.012), V(HINGE_X + 0.07, hy, v.beamR + 0.012), 0.0105, 0.0085, 8), ball(V(HINGE_X - 0.008, hy, v.beamR + 0.012), 0.0135), ball(V(HINGE_X + 0.07, hy, v.beamR + 0.012), 0.0085))
    .into(latch, mats);
  rear.add(latch);

  // metà davanti: ruota attorno al perno verticale della cerniera
  const front = pivot(V(HINGE_X, 0, pinZ), Y);
  const frontP = new Part();
  frameFront(frontP, v);
  frontP.into(front, mats, v.flat);
  rear.add(front);

  // sterzo: forcella, ruota davanti, piantone
  const steer = pivot(HB, STEER);
  const forkP = new Part();
  const crown = V(0.408, 0.485);
  forkP.add('frame', cyl(zs(crown, -0.064), zs(crown, 0.064), 0.016, 0.016, 10), mirror((s) => [
    tube([zs(crown, s * 0.058), V(0.44, 0.36, s * 0.06), zs(AX_F, s * 0.062)], 0.013, { seg: 12 }),
    cyl(zs(AX_F, s * 0.054), zs(AX_F, s * 0.07), 0.019, 0.019, 10),
  ]));
  if (v.guards) forkP.add('metal', place(new THREE.TorusGeometry(WHEEL_R + 0.02, 0.011, 6, 22, Math.PI * 0.8).scale(1, 1, 2.6).rotateZ(0.5), zs(AX_F, 0)));
  forkP.into(steer, mats);
  front.add(steer);
  const frontWheel = new THREE.Group();
  frontWheel.position.copy(AX_F);
  steer.add(frontWheel);

  // piantone: si ribalta di 180° attorno a un asse inclinato, così il manubrio resta parallelo alla ruota
  const down = V(0.1, -0.985, 0.13).normalize();
  const postAxis = STEER.clone().add(down).normalize();
  const post = pivot(POST_BASE.clone().add(V(0, 0, 0.062)), postAxis);
  const postP = new Part();
  postP.add('dark', cyl(POST_BASE.clone().addScaledVector(STEER, -0.006), POST_BASE.clone().addScaledVector(STEER, 0.04), 0.023, 0.023, 12));
  postP.add('dark', box(0.03, 0.03, 0.05, V(POST_BASE.x, POST_BASE.y + 0.012, 0.04), STEER_A));
  postP.add('metal', cyl(POST_BASE, POST_TOP, 0.0155, 0.0155, 10));
  postP.add('dark', cyl(POST_BASE.clone().addScaledVector(STEER, 0.17), POST_BASE.clone().addScaledVector(STEER, 0.2), 0.02, 0.02, 10));
  postP.into(post, mats);
  steer.add(post);
  const bar = new THREE.Group();
  bar.position.copy(POST_TOP);
  bar.rotation.z = STEER_A;
  post.add(bar);

  fillWheel(rearWheel, state.wheel, mats);
  fillWheel(frontWheel, state.wheel, mats);
  fillBar(bar, state.bar, mats);

  // punti di interesse (seguono la parte a cui appartengono)
  const mark = (parent, p) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); return o; };
  const anchors = {
    sella: mark(seat, V(SP_TOP.x - 0.012, SP_TOP.y + 0.05)),
    cerniera: mark(rear, V(HINGE_X, hy, v.beamR + 0.02)),
    carter: mark(rear, V(-0.2, 0.275, 0.066)),
    ruota: mark(steer, zs(AX_F, 0.03)),
    centro: mark(rear, V(0, 0.48, 0)),
  };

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
    },
    /** Angolo delle ruote (radianti, positivo = avanti). Le pedivelle seguono con il loro rapporto. */
    setSpin(a) {
      state.spin = a;
      rearWheel.rotation.z = -a;
      frontWheel.rotation.z = -a;
      const f1 = state.f[0];
      const ca = -a * 0.42;
      const folded = FOLD_CRANK + Math.round((ca - FOLD_CRANK) / (Math.PI * 2)) * Math.PI * 2;
      const c = ca + (folded - ca) * f1;
      crank.rotation.z = c;
      pedals[0].rotation.z = pedals[1].rotation.z = -c;
    },
    setSteer(a) { steer.setAngle(a); },
    setColor(hex) { mats.frame.color.set(hex); },
    setWheels(type) { if (type === state.wheel) return; state.wheel = type; fillWheel(rearWheel, type, mats); fillWheel(frontWheel, type, mats); },
    setBar(type) { if (type === state.bar) return; state.bar = type; fillBar(bar, type, mats); },
    parts: { rear, front, steer, post, seat, bar, rearWheel, frontWheel, crank },
    /** Ingombro reale (in metri, coordinate della bici) nello stato corrente: serve per le quote. */
    bounds() {
      root.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), p = V(0, 0, 0);
      const b = new THREE.Box3();
      root.traverse((o) => {
        if (!o.isMesh) return;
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
