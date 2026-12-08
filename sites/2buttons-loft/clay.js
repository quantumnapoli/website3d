// Kit "clay": geometrie morbide ad alta risoluzione (spigoli smussati ovunque), materiali opachi e satinati,
// texture disegnate su canvas e un "bake" che unisce le parti statiche per materiale, così si possono
// usare molti più triangoli senza moltiplicare le draw call.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from './vendor/addons/utils/BufferGeometryUtils.js';

export const DETAIL = { k: 1 }; // moltiplicatore dei segmenti (più basso su telefono)
const S = (n) => Math.max(3, Math.round(n * DETAIL.k));

/* ---------------- geometrie ---------------- */
// scatola con spigoli arrotondati. RoundedBoxGeometry esce senza indice (tre vertici per triangolo): qui i vertici
// uguali si fondono, così ogni scatola pesa circa un quarto in memoria e nel vertex shader. La forma non cambia
const RBOX = new Map();
export function rbox(w, h, d, r = 0.03, seg = 4) {
  const rr = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  const n = Math.max(2, Math.round(seg * DETAIL.k));
  const key = `${w}|${h}|${d}|${n}|${rr}`;
  if (!RBOX.has(key)) RBOX.set(key, mergeVertices(new RoundedBoxGeometry(w, h, d, n, rr), 1e-6));
  return RBOX.get(key).clone();
}

// solido di rotazione da un profilo [[raggio, y], …]
export function lathe(profile, seg = 48) {
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), S(seg));
}

// profilo di un cilindro con spigoli arrotondati (base a y=0)
export function rcylProfile(r, h, b = 0.02, steps = 6) {
  b = Math.min(b, r * 0.5, h * 0.5);
  const p = [[0, 0]];
  for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2); p.push([r - b + Math.cos(a) * b, b + Math.sin(a) * b]); }
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * (Math.PI / 2); p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); }
  p.push([0, h]);
  return p;
}
export const rcyl = (r, h, b = 0.02, seg = 48) => lathe(rcylProfile(r, h, b), seg);

// rettangolo arrotondato come Shape
export function rrect(w, h, r, shape = new THREE.Shape(), cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

// estrusione con bisello morbido, centrata nello spessore
export function extrude(shape, depth, { bevel = 0.015, bevelSeg = 5, curveSeg = 24 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: S(bevelSeg), curveSegments: S(curveSeg),
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

// tubo lungo una curva per punti
export function tube(pts, r = 0.02, { seg = 64, radial = 12, closed = false, tension = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'catmullrom', tension);
  return new THREE.TubeGeometry(curve, S(seg), r, S(radial), closed);
}

// sfera (anche schiacciata)
export const sph = (r, w = 40, h = 28) => new THREE.SphereGeometry(r, S(w), S(h));
export const cyl = (rt, rb, h, s = 32, open = false) => new THREE.CylinderGeometry(rt, rb, h, S(s), 1, open);
export const torus = (R, r, rs = 16, ts = 48, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, S(rs), S(ts), arc);
export const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, S(8), S(20));

// copia di una geometria con una trasformazione applicata
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export function at(geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geo.clone();
  _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
  _m.compose(_p.set(...pos), _q, _s.set(...(Array.isArray(scale) ? scale : [scale, scale, scale])));
  g.applyMatrix4(_m);
  return g;
}

// unione di geometrie diverse (le porta tutte allo stesso formato). Le geometrie restano indicizzate: i vertici
// condivisi tra i triangoli si caricano e si trasformano una volta sola (prima l'unione li triplicava)
export function merge(geos) {
  const list = geos.map((g) => {
    const x = g.clone();
    for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv', 'aBuild'].includes(k)) x.deleteAttribute(k);
    if (!x.attributes.normal) x.computeVertexNormals();
    if (!x.attributes.uv) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((x.attributes.position.count) * 2), 2));
    if (!x.index) { const n = x.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; x.setIndex(new THREE.BufferAttribute(a, 1)); }
    x.morphAttributes = {};
    x.clearGroups();
    return x;
  });
  return mergeGeometries(list, false);
}

/* ---------------- mesh ---------------- */
export function mk(geo, mat, { pos, rot, scale, cast = true, receive = true, parent, name, dynamic = false } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale !== undefined) (Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale));
  m.castShadow = cast; m.receiveShadow = receive;
  if (name) m.name = name;
  if (dynamic) m.userData.dynamic = true;
  if (parent) parent.add(m);
  return m;
}
export const group = (parent, pos, rot) => { const g = new THREE.Group(); if (pos) g.position.set(...pos); if (rot) g.rotation.set(...rot); if (parent) parent.add(g); return g; };

/* ---------------- texture su canvas ---------------- */
export function canvasTex(w, h, draw, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// rumore deterministico
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ---------------- bake: unisce le parti statiche per materiale ---------------- */
// Le mesh con userData.dynamic (o dentro un gruppo dinamico) restano oggetti a sé: si muovono o si cliccano.
// tag(o): facoltativo, per ogni mesh unita restituisce [x, y, z, w] (origine nel sistema di root e codice del
// montaggio, vedi build.js): finisce nell'attributo aBuild dei vertici, così ogni pezzo resta animabile da solo
export function bake(root, tag = null) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const remove = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    let p = o, dyn = false;
    while (p && p !== root) { if (p.userData.dynamic || p.userData.noBake) { dyn = true; break; } p = p.parent; }
    if (dyn || Array.isArray(o.material) || o.material.transparent || o.userData.noAO) return;
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
    const g = o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (tag) {
      const v = tag(o, g), n = g.attributes.position.count, a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set(v, i * 4);
      g.setAttribute('aBuild', new THREE.BufferAttribute(a, 4));
    }
    if (o.matrixWorld.determinant() < 0) { // specchiature: rigira i triangoli
      const ng = g.index ? g.toNonIndexed() : g;
      const pos = ng.attributes.position, nor = ng.attributes.normal, uv = ng.attributes.uv;
      for (let i = 0; i < pos.count; i += 3) for (const a of [pos, nor, uv]) if (a) { for (let c = 0; c < a.itemSize; c++) { const t = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = t; } }
      buckets.get(key).geos.push(ng);
    } else buckets.get(key).geos.push(g);
    remove.push(o);
  });
  for (const o of remove) o.removeFromParent();
  let tris = 0;
  for (const b of buckets.values()) {
    const g = merge(b.geos);
    g.computeBoundingSphere();
    tris += g.index.count / 3;
    const m = new THREE.Mesh(g, b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.receive;
    m.matrixAutoUpdate = false;
    root.add(m);
  }
  return { meshes: buckets.size, tris: Math.round(tris) };
}
