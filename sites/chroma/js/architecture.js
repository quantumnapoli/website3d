// CHROMA — costruttori architettonici: pareti estruse con varchi (archi, oculi, finestre), scale, colonne tornite,
// pareti curve, plinti. Ogni volume ha smussi che catturano la luce radente.
import * as THREE from 'three';
import { roundedBox } from '../_shared/engine/immersive/index.js';

/**
 * Parete nel piano XY locale: x in [-len/2, len/2], y in [0, h], spessore t lungo z (centrato).
 * holes: { type: 'arch'|'rect'|'circle', x, y, w, h, r }
 */
export function wallGeometry(len, h, t, holes = [], { bevel = 0.03 } = {}) {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.lineTo(-len / 2, 0);
  holes.forEach((o) => {
    const p = new THREE.Path();
    const y0 = o.y ?? 0.0005;
    if (o.type === 'arch') {
      const r = o.w / 2;
      p.moveTo(o.x - r, y0); p.lineTo(o.x - r, y0 + o.h - r);
      p.absarc(o.x, y0 + o.h - r, r, Math.PI, 0, true);
      p.lineTo(o.x + r, y0); p.lineTo(o.x - r, y0);
    } else if (o.type === 'circle') {
      p.absarc(o.x, o.y, o.r, 0, Math.PI * 2, true);
    } else {
      p.moveTo(o.x - o.w / 2, y0); p.lineTo(o.x - o.w / 2, y0 + o.h); p.lineTo(o.x + o.w / 2, y0 + o.h); p.lineTo(o.x + o.w / 2, y0); p.lineTo(o.x - o.w / 2, y0);
    }
    s.holes.push(p);
  });
  const b = Math.min(bevel, t / 3);
  const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 36 });
  g.translate(0, 0, -(t - 2 * b) / 2);
  g.computeVertexNormals();
  return g;
}

export function mesh(geo, mat, { pos = [0, 0, 0], rot = [0, 0, 0], cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Parete perpendicolare all'asse z (attraversata dal percorso) centrata in (x, z). */
export function wallZ(parent, { x = 0, z, len, h, t = 0.5, holes = [], mat }) {
  const m = mesh(wallGeometry(len, h, t, holes), mat, { pos: [x, 0, z] });
  parent.add(m); return m;
}
/** Parete laterale lungo z (piano YZ), centrata in z. */
export function wallX(parent, { x, z, len, h, t = 0.5, holes = [], mat, flip = false }) {
  const m = mesh(wallGeometry(len, h, t, holes), mat, { pos: [x, 0, z], rot: [0, flip ? -Math.PI / 2 : Math.PI / 2, 0] });
  parent.add(m); return m;
}

export function floor(parent, { x = 0, z, w, d, mat, y = 0, t = 0.3 }) {
  const m = mesh(roundedBox(w, t, d, 0.04, 2), mat, { pos: [x, y - t / 2, z], cast: false });
  parent.add(m); return m;
}

/** Scala monumentale: gradini smussati che salgono lungo z. */
export function stair(parent, { x, z, steps = 12, w = 3, rise = 0.32, run = 0.55, mat, dir = -1 }) {
  const g = new THREE.Group();
  for (let i = 0; i < steps; i++) {
    const h = rise * (i + 1);
    g.add(mesh(roundedBox(w, h, run, 0.025, 2), mat, { pos: [0, h / 2, dir * i * run] }));
  }
  g.position.set(x, 0, z);
  parent.add(g); return g;
}

/** Colonna tornita (base, fusto con leggera entasi, capitello) con LatheGeometry. */
export function column(parent, { x, z, h = 6, r = 0.42, mat }) {
  const pts = [];
  const push = (rr, y) => pts.push(new THREE.Vector2(rr, y));
  push(0, 0); push(r * 1.45, 0); push(r * 1.45, 0.18); push(r * 1.25, 0.26); push(r * 1.1, 0.34);
  for (let i = 0; i <= 12; i++) { const t = i / 12; push(r * (1 - 0.12 * t + 0.05 * Math.sin(t * Math.PI)), 0.34 + t * (h - 0.9)); }
  push(r * 1.12, h - 0.46); push(r * 1.4, h - 0.3); push(r * 1.4, h); push(0, h);
  const m = mesh(new THREE.LatheGeometry(pts, 48), mat, { pos: [x, 0, z] });
  parent.add(m); return m;
}

/** Parete curva (porzione di cilindro) con spessore. */
export function curvedWall(parent, { x, z, r = 5, h = 6, t = 0.4, a0 = 0, a1 = Math.PI / 2, mat }) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r + t / 2, a0, a1, false);
  s.absarc(0, 0, r - t / 2, a1, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 48 });
  g.rotateX(-Math.PI / 2);
  const m = mesh(g, mat, { pos: [x, 0, z] });
  parent.add(m); return m;
}

/** Plinto / volume smussato. */
export function block(parent, { x, y = null, z, w, h, d, r = 0.05, mat, rot = 0 }) {
  const m = mesh(roundedBox(w, h, d, r, 3), mat, { pos: [x, y ?? h / 2, z], rot: [0, rot, 0] });
  parent.add(m); return m;
}

/** Testo traforato: alphaMap con lettere nere su bianco (le lettere diventano aperture nella parete). */
export function stencilTexture(lines, { font, w = 4096, h = 1024, lineHeight = 0.95 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#000';
  ctx.font = font;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const size = parseFloat(font.match(/(\d+)px/)[1]);
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * lineHeight));
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 8;
  return t;
}
