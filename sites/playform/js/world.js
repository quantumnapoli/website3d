// PLAYFORM — costruttori del mondo: plastica laccata morbida, scivoli a sezione a U, anelli, ponte sospeso,
// torri, tubi, moduli e lettere a blocchi. Tutto procedurale, con raccordi generosi (niente spigoli vivi).
import * as THREE from 'three';
import { roundedBox, tube } from '../_shared/engine/immersive/index.js';

export const COL = {
  sun: '#ffc93c', sky: '#4fb6ec', coral: '#ff6f61', mint: '#5fd8a8', violet: '#8e6cff', orange: '#ff9f1c',
  cream: '#fff6e6', ground: '#c9f2dc', deep: '#2b1d5c',
};
const cache = new Map();
/** Plastica laccata: colore saturo, clearcoat leggero. Riutilizzata per colore. */
export function plastic(color, { rough = 0.42, coat = 0.55, key = '' } = {}) {
  const k = `${color}:${rough}:${coat}:${key}`;
  if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.25 }));
  return cache.get(k);
}
export function shade(m, cast = true, receive = true) { m.castShadow = cast; m.receiveShadow = receive; return m; }
export function add(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = null) {
  const m = shade(new THREE.Mesh(geo, mat));
  m.position.set(...pos); m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  parent.add(m); return m;
}

/** Riferimento ortonormale lungo una curva senza torsione: lato orizzontale, normale "verso l'alto". */
export function frameAt(curve, u, T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3()) {
  curve.getTangentAt(u, T);
  S.crossVectors(T, new THREE.Vector3(0, 1, 0)).normalize();
  N.crossVectors(S, T).normalize();
  return { T, S, N };
}

/** Scivolo: profilo a U (semicirconferenza + bordi arrotondati) estruso lungo una curva. */
export function slideGeometry(curve, { r = 1.05, lip = 0.16, segs = 220, prof = 28 } = {}) {
  const ring = [];
  // profilo nel piano (lato, normale): interno della U, bordo superiore, esterno
  for (let i = 0; i <= prof; i++) { const a = Math.PI + (i / prof) * Math.PI; ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const lipPts = [];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI; lipPts.push([r + lip / 2 - Math.cos(a) * lip / 2, Math.sin(a) * lip / 2]); }
  const outer = [];
  for (let i = prof; i >= 0; i--) { const a = Math.PI + (i / prof) * Math.PI; outer.push([Math.cos(a) * (r + lip), Math.sin(a) * (r + lip)]); }
  const lipL = lipPts.map(([x, y]) => [-x, y]).reverse();
  const profile = [...lipL, ...ring, ...lipPts, ...outer];
  // chiusura: l'esterno torna al bordo sinistro
  const n = profile.length;
  const pos = [], uv = [], idx = [];
  const P = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    curve.getPointAt(u, P);
    const { S, N } = frameAt(curve, u);
    for (let k = 0; k < n; k++) {
      const [x, y] = profile[k];
      pos.push(P.x + S.x * x + N.x * y, P.y + S.y * x + N.y * y, P.z + S.z * x + N.z * y);
      uv.push(k / (n - 1), u * 30);
    }
  }
  for (let s = 0; s < segs; s++) for (let k = 0; k < n; k++) {
    const a = s * n + k, b = s * n + ((k + 1) % n), c = (s + 1) * n + k, d = (s + 1) * n + ((k + 1) % n);
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Portale: cornice spessa con raccordi ampi e un'apertura ad arco. */
export function portalGeometry({ W = 13, H = 11.5, w = 6.6, h = 8.4, depth = 1.4, r = 1.4 } = {}) {
  const s = new THREE.Shape();
  const x0 = -W / 2, x1 = W / 2;
  s.moveTo(x0 + r, 0); s.lineTo(x1 - r, 0); s.quadraticCurveTo(x1, 0, x1, r);
  s.lineTo(x1, H - r); s.quadraticCurveTo(x1, H, x1 - r, H);
  s.lineTo(x0 + r, H); s.quadraticCurveTo(x0, H, x0, H - r);
  s.lineTo(x0, r); s.quadraticCurveTo(x0, 0, x0 + r, 0);
  const hole = new THREE.Path();
  const hr = w / 2;
  hole.moveTo(-hr, 0.001); hole.lineTo(-hr, h - hr); hole.absarc(0, h - hr, hr, Math.PI, 0, true); hole.lineTo(hr, 0.001); hole.lineTo(-hr, 0.001);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 0.7, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.35, bevelSegments: 6, curveSegments: 48 });
  g.translate(0, 0, -(depth - 0.7) / 2);
  g.computeVertexNormals();
  return g;
}

/** Torre: fusto, anelli, tetto conico arrotondato, oblò. */
export function tower(parent, { x, z, h = 6, r = 1.4, color = COL.coral, roof = COL.sun, ring = COL.cream }) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(r, r * 1.04, h, 48), plastic(color), [0, h / 2, 0]);
  [0.32, 0.66].forEach((f) => add(g, new THREE.TorusGeometry(r * 1.02, 0.12, 12, 64), plastic(ring), [0, h * f, 0], [Math.PI / 2, 0, 0]));
  const roofPts = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; roofPts.push(new THREE.Vector2(Math.max(0.001, (r * 1.25) * (1 - t) ** 1.15), t * r * 1.9)); }
  add(g, new THREE.LatheGeometry(roofPts, 48), plastic(roof), [0, h, 0]);
  add(g, new THREE.SphereGeometry(0.22, 24, 16), plastic(COL.cream), [0, h + r * 1.92, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    add(g, new THREE.CircleGeometry(0.34, 32), new THREE.MeshStandardMaterial({ color: COL.deep, roughness: 0.5 }), [Math.sin(a) * (r + 0.01), h * 0.82, Math.cos(a) * (r + 0.01)], [0, a, 0]);
  }
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

/** Lettere a blocchi (5×7) per la tipografia monumentale finale. */
export const GLYPH = {
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
};
export function blockWord(word, cell = 0.6) {
  const cells = [];
  let ox = 0;
  [...word].forEach((ch, li) => {
    const gl = GLYPH[ch];
    gl.forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') cells.push({ x: (ox + x) * cell, y: (6 - y) * cell, li, col: x }); }));
    ox += 6;
  });
  const width = (ox - 1) * cell;
  cells.forEach((c) => { c.x -= width / 2 - cell / 2; });
  return { cells, width };
}

/** Pista di moduli: blocchi geometrici diversi (rampa, arco, cubo, cilindro, semicupola). */
export function moduleMesh(kind, color) {
  const g = new THREE.Group();
  const m = plastic(color);
  if (kind === 'ramp') {
    const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.lineTo(0.9, 0); s.lineTo(0.9, 1.1); s.quadraticCurveTo(0.2, 1.1, -0.9, 0.05);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3 });
    geo.translate(0, 0, -0.75);
    add(g, geo, m);
  } else if (kind === 'arch') {
    const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.lineTo(0.9, 0); s.lineTo(0.9, 1.4); s.lineTo(-0.9, 1.4); s.lineTo(-0.9, 0);
    const h = new THREE.Path(); h.moveTo(-0.5, 0.001); h.lineTo(-0.5, 0.7); h.absarc(0, 0.7, 0.5, Math.PI, 0, true); h.lineTo(0.5, 0.001); h.lineTo(-0.5, 0.001); s.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3, curveSegments: 24 });
    geo.translate(0, 0, -0.65);
    add(g, geo, m);
  } else if (kind === 'cyl') {
    add(g, new THREE.CylinderGeometry(0.8, 0.8, 1.1, 48), m, [0, 0.55, 0]);
    add(g, new THREE.TorusGeometry(0.8, 0.09, 12, 48), plastic(COL.cream), [0, 1.1, 0], [Math.PI / 2, 0, 0]);
  } else if (kind === 'dome') {
    add(g, new THREE.SphereGeometry(0.9, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, 0, 0]);
  } else {
    add(g, roundedBox(1.6, 1.0, 1.6, 0.22, 3), m, [0, 0.5, 0]);
  }
  return g;
}

export { tube };
