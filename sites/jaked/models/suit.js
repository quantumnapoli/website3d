// Costumi tecnici procedurali (prototipi dimostrativi): kneeskin donna, jammer uomo, intero da allenamento.
// La superficie è parametrica (u = giro del corpo, v = altezza): la stessa funzione genera mesh, cuciture,
// logo stampato e punti degli hotspot. Il corpo che lo sostiene è invisibile: dentro c'è solo la fodera scura.
import * as THREE from 'three';
import { fabricNormal, printTexture, logoDecalTexture } from './textures.js';
import { patchDissolve } from '../shaders/common.js';

const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// interpolazione Catmull-Rom su un profilo [[y, r], ...] ordinato per y
function profileAt(P, y) {
  if (y <= P[0][0]) return P[0][1];
  if (y >= P[P.length - 1][0]) return P[P.length - 1][1];
  let i = 0; while (y > P[i + 1][0]) i++;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
  const t = (y - p1[0]) / (p2[0] - p1[0]);
  const m1 = (p2[1] - p0[1]) / 2, m2 = (p3[1] - p1[1]) / 2;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
}

const PROFILES = {
  female: [[-0.25, 0.285], [-0.12, 0.332], [0.02, 0.334], [0.16, 0.298], [0.3, 0.262], [0.45, 0.272], [0.58, 0.302], [0.68, 0.312], [0.8, 0.293], [0.88, 0.278]],
  male: [[-0.25, 0.29], [-0.12, 0.322], [0.02, 0.322], [0.12, 0.31], [0.2, 0.302], [0.3, 0.3]],
  leg: [[-1.06, 0.104], [-0.88, 0.116], [-0.62, 0.138], [-0.36, 0.156], [-0.14, 0.166], [-0.04, 0.168]],
};

/** Griglia parametrica (u chiuso sul giro), normali saldate sulla cucitura u=0/1. */
function paramGeometry(fn, nu, nv) {
  const pos = [], uv = [], idx = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    fn(i / nu, j / nv, p); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1), b = a + nu;
    const x = (n.getX(a) + n.getX(b)) / 2, y = (n.getY(a) + n.getY(b)) / 2, z = (n.getZ(a) + n.getZ(b)) / 2;
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

function normalAt(fn, u, v) {
  const e = 0.002, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  fn(u - e, v, a); fn(u + e, v, b); fn(u, Math.max(0, v - e), c); fn(u, Math.min(1, v + e), d);
  return b.sub(a).cross(d.sub(c)).normalize();
}

/** Nastro (spallina, bordo) lungo una curva: larghezza perpendicolare alla normale verso l'esterno. */
function ribbon(curve, width, seg, outward) {
  const pos = [], uv = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPointAt(t, P); curve.getTangentAt(t, T);
    outward(P, N);
    B.crossVectors(T, N).normalize().multiplyScalar(width / 2);
    pos.push(P.x + B.x, P.y + B.y, P.z + B.z, P.x - B.x, P.y - B.y, P.z - B.z);
    uv.push(t, 0, t, 1);
    if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * kind: 'kneeskin' | 'jammer' | 'training'
 * opts: { color, accent, texture, detail: 1 (desktop) | 0.6 (mobile) }
 */
export function buildSuit(kind = 'kneeskin', opts = {}) {
  const detail = opts.detail || 1;
  const female = kind !== 'jammer';
  const prof = female ? PROFILES.female : PROFILES.male;
  const yBottom = -0.25;
  const yTop = kind === 'jammer' ? 0.22 : 0.86;
  const backCut = kind === 'kneeskin' ? 0.3 : kind === 'training' ? 0.4 : 0;
  const hasLegs = kind !== 'training';

  const torso = (u, v, out) => {
    const phi = u * TAU;
    const c = Math.cos(phi), s = Math.sin(phi);
    const back = Math.max(0, -c), front = Math.max(0, c);
    let top = yTop - backCut * back * back * back;
    let bottom = yBottom;
    if (kind === 'training') bottom = yBottom + 0.36 * Math.pow(Math.abs(s), 1.4); // sgambatura alta
    let y = bottom + (top - bottom) * v;
    const r = profileAt(prof, y);
    let sx = 1;
    if (kind === 'training') sx = 0.32 + 0.68 * smooth(yBottom, 0.12, y); // cavallo stretto
    let x = r * s * sx;
    let z = r * c * 0.7;
    if (female) z += front * front * 0.055 * Math.exp(-(((y - 0.63) / 0.1) ** 2)) * (1 - Math.abs(s) * 0.5);
    z -= back * back * 0.03 * Math.exp(-(((y + 0.05) / 0.13) ** 2));
    return out.set(x, y, z);
  };
  const leg = (side) => (u, v, out) => {
    const phi = u * TAU;
    const y = -1.06 + (-0.04 + 1.06) * v;
    const k = (y + 1.06) / 1.02;
    const cx = side * (0.122 + 0.036 * k);
    const r = profileAt(PROFILES.leg, y);
    // la cucitura di chiusura (u=0) sta all'interno coscia; normali verso l'esterno su entrambe le gambe
    return out.set(cx - side * r * Math.cos(phi), y, side * r * Math.sin(phi) * 0.92 - 0.012);
  };

  const group = new THREE.Group();
  group.name = 'suit-' + kind;

  // materiali
  const normal = fabricNormal().clone(); normal.needsUpdate = true;
  normal.repeat.set(46, 26);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.52, metalness: 0.0,
    normalMap: normal, normalScale: new THREE.Vector2(0.55, 0.55),
    sheen: 1, sheenRoughness: 0.32, sheenColor: new THREE.Color(0x4a6aa8),
    clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 1,
  });
  const lining = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.95, side: THREE.BackSide });
  const trim = new THREE.MeshStandardMaterial({ color: 0xF36B10, roughness: 0.4, emissive: 0x000000 });
  const dissolves = [patchDissolve(mat), patchDissolve(lining), patchDissolve(trim)];

  const parts = [];
  const add = (geo) => {
    const outer = new THREE.Mesh(geo, mat);
    const inner = new THREE.Mesh(geo, lining);
    group.add(outer, inner); parts.push(outer);
    return outer;
  };
  const nu = Math.round(120 * detail), nv = Math.round(90 * detail);
  add(paramGeometry(torso, nu, nv));
  const legs = [];
  if (hasLegs) {
    legs.push(leg(1), leg(-1));
    legs.forEach((fn) => add(paramGeometry(fn, Math.round(72 * detail), Math.round(80 * detail))));
  }
  // fondo chiuso (tassello)
  {
    const pts = [];
    const p = new THREE.Vector3();
    for (let i = 0; i <= 48; i++) { torso(i / 48, 0, p); pts.push(p.clone()); }
    const shape = new THREE.Shape(pts.map((q) => new THREE.Vector2(q.x, q.z)));
    const g = new THREE.ShapeGeometry(shape, 24);
    g.rotateX(Math.PI / 2);
    g.translate(0, kind === 'training' ? yBottom + 0.002 : yBottom, 0);
    if (kind !== 'training') group.add(new THREE.Mesh(g, mat));
  }

  // cuciture e profili (accento)
  const seamTube = (fn, u0, v0, u1, v1, r = 0.0045, off = 0.004, n = 60) => {
    const pts = [], p = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t;
      fn(u, v, p); pts.push(p.clone().add(normalAt(fn, u, v).multiplyScalar(off)));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 6), trim);
    group.add(m); return m;
  };
  // bordo superiore e orli
  seamTube(torso, 0, 1, 1, 1, 0.007, 0.002, 140);
  if (kind === 'training') seamTube(torso, 0, 0, 1, 0, 0.006, 0.002, 140);
  if (hasLegs) legs.forEach((fn) => seamTube(fn, 0, 0, 1, 0, 0.007, 0.002, 80));
  // cuciture laterali e "princess seams" frontali che seguono l'anatomia
  seamTube(torso, 0.25, 0.02, 0.25, 0.98);
  seamTube(torso, 0.75, 0.02, 0.75, 0.98);
  if (kind === 'kneeskin') {
    seamTube(torso, 0.07, 0.06, 0.12, 0.96, 0.0035);
    seamTube(torso, 0.93, 0.06, 0.88, 0.96, 0.0035);
  }
  if (hasLegs) legs.forEach((fn) => seamTube(fn, 0.5, 0.02, 0.5, 0.98, 0.0035));

  // spalline: nastri che passano sulle spalle (il corpo è invisibile)
  if (kind !== 'jammer') {
    const outward = (P, N) => N.set(P.x, P.y - Math.min(P.y, 0.86) + 0.25, P.z).normalize();
    [1, -1].forEach((side) => {
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      torso(side > 0 ? 0.075 : 0.925, 1, a);
      torso(side > 0 ? (kind === 'training' ? 0.44 : 0.4) : (kind === 'training' ? 0.56 : 0.6), 1, b);
      const curve = new THREE.CatmullRomCurve3([
        a, new THREE.Vector3(side * 0.17, 1.0, 0.1), new THREE.Vector3(side * 0.18, 1.12, -0.01),
        new THREE.Vector3(side * (kind === 'training' ? 0.08 : 0.15), 0.98, -0.14), b,
      ]);
      const sg = new THREE.Mesh(ribbon(curve, kind === 'training' ? 0.022 : 0.05, 60, outward), new THREE.MeshPhysicalMaterial({
        color: 0xffffff, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color(0x4a6aa8), side: THREE.DoubleSide,
      }));
      sg.userData.strap = true;
      dissolves.push(patchDissolve(sg.material));
      group.add(sg); parts.push(sg);
      const edge = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.004, 5), trim);
      group.add(edge);
    });
  }

  // logo stampato sul fianco sinistro (decal conforme alla superficie)
  const decal = { mesh: null };
  logoDecalTexture('#ffffff').then((tex) => {
    const fn = hasLegs && kind === 'jammer' ? torso : torso;
    const vC = kind === 'jammer' ? 0.62 : 0.33, uC = 0.16;
    // larghezza 0.17 unità, proporzioni del logo rispettate
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
    fn(uC - 0.05, vC, p0); fn(uC + 0.05, vC, p1);
    const perU = p0.distanceTo(p1) / 0.1;
    const h = (yTop - yBottom);
    const w = 0.17, hh = w * (312 / 1024);
    const uS = w / perU, vS = hh / h;
    const g = paramGeometry((u, v, out) => {
      const uu = uC - uS / 2 + u * uS, vv = vC - vS / 2 + v * vS;
      fn(uu, vv, out).add(normalAt(fn, uu, vv).multiplyScalar(0.0025));
      return out;
    }, 24, 8);
    const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 });
    dissolves.push(patchDissolve(m));
    decal.mesh = new THREE.Mesh(g, m);
    group.add(decal.mesh);
  });

  // wireframe (modalità laboratorio)
  const wire = new THREE.Group();
  parts.forEach((p) => {
    if (p.userData.strap) return;
    const w = new THREE.Mesh(p.geometry, new THREE.MeshBasicMaterial({ color: 0x35D9FF, wireframe: true, transparent: true, opacity: 0.22, depthWrite: false }));
    wire.add(w);
  });
  wire.visible = false;
  group.add(wire);

  // ancore per hotspot
  const anchor = (fn, u, v) => { const p = new THREE.Vector3(); fn(u, v, p); return { pos: p, normal: normalAt(fn, u, v) }; };
  const anchors = {
    chest: anchor(torso, 0.02, kind === 'jammer' ? 0.8 : 0.78),
    hip: anchor(torso, 0.17, kind === 'jammer' ? 0.35 : 0.22),
    knee: hasLegs ? anchor(legs[0], 0.25, 0.1) : anchor(torso, 0.5, 0.5),
    back: anchor(torso, 0.5, 0.45),
    weave: anchor(torso, 0.1, kind === 'jammer' ? 0.5 : 0.3),
  };

  group.position.y = -0.02;

  function setVariant({ color = '#16213a', accent = '#F36B10', texture = 'solid' } = {}) {
    if (mat.map) mat.map.dispose();
    mat.map = printTexture(texture, color, accent);
    mat.map.repeat.set(2, 1);
    const sc = new THREE.Color(color).lerp(new THREE.Color(0x9fc0ff), 0.35);
    mat.sheenColor.copy(sc);
    trim.color.set(accent);
    group.children.forEach((c) => { if (c.userData && c.userData.strap) { c.material.color.set(color); c.material.sheenColor.copy(sc); } });
    mat.needsUpdate = true;
  }
  setVariant({ color: opts.color, accent: opts.accent, texture: opts.texture });

  return {
    group, material: mat, trim, anchors, wire, parts,
    setVariant,
    setDissolve(v) { dissolves.forEach((u) => { u.uDissolve.value = v; }); },
    setDissolveEdge(c) { dissolves.forEach((u) => u.uEdge.value.set(c)); },
    setWire(on) {
      wire.visible = on;
      group.children.forEach((c) => { if (c !== wire) c.visible = !on || c.material === trim; });
    },
  };
}
