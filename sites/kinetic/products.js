// KINETIC — i quattro attrezzi, costruiti in Three.js procedurale (solo codice).
// Ogni attrezzo ha il colore del suo capitolo e un'etichetta nera disegnata su canvas.
import * as THREE from 'three';

const INK = '#111111';
const FONT_D = '"Big Shoulders Display", "Arial Narrow", sans-serif';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
/** Granulosità leggera per non avere colori "di plastica". */
function grain(g, w, h, a = 0.05, n = 9000) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}
/** Marchio a quattro frecce (il simbolo del club) disegnato in (x,y) con lato s. */
function mark(g, x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = INK;
  const q = s / 4;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    if ((r + c) % 2) continue;
    g.beginPath(); g.moveTo(c * q, r * q + q); g.lineTo(c * q + q / 2, r * q); g.lineTo(c * q + q, r * q + q); g.closePath(); g.fill();
  }
  g.restore();
}
function label(g, { cx, cy, num, name, sub, vertical = false, size = 1 }) {
  g.save();
  g.translate(cx, cy);
  if (vertical) g.rotate(-Math.PI / 2);
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `900 ${150 * size}px ${FONT_D}`;
  g.fillText(name, 0, 40 * size);
  g.font = `800 ${34 * size}px ${FONT_D}`;
  g.fillText(`${num} · KINETIC · ${sub}`, 0, 92 * size);
  g.fillRect(-170 * size, -122 * size, 340 * size, 5 * size);
  g.font = `900 ${44 * size}px ${FONT_D}`;
  g.fillText(num, 0, -138 * size);
  g.restore();
}

function paint(color, map, { rough = 0.42, clear = 0.55, metal = 0 } = {}) {
  return new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, roughness: rough, metalness: metal, clearcoat: clear, clearcoatRoughness: 0.35 });
}

/* 01 — kettlebell */
export function kettlebell() {
  const C = '#ff5a1f';
  const g = new THREE.Group();
  const pts = [];
  const prof = [[0, 0], [0.62, 0], [0.7, 0.03], [0.74, 0.1], [0.92, 0.36], [1.0, 0.7], [0.97, 1.02], [0.86, 1.3], [0.66, 1.52], [0.42, 1.64], [0, 1.68]];
  prof.forEach(([x, y]) => pts.push(new THREE.Vector2(x, y)));
  const curve = new THREE.SplineCurve(pts);
  const body = new THREE.LatheGeometry(curve.getPoints(60), 96);
  const map = canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = C; c.fillRect(0, 0, w, h); grain(c, w, h, 0.035, 14000);
    label(c, { cx: w * 0.5, cy: h * 0.5, num: '01', name: 'FORZA', sub: '16 KG', size: 1.05 });
    mark(c, w * 0.5 - 40, h * 0.5 + 130, 80);
  });
  const mat = paint(C, map);
  g.add(new THREE.Mesh(body, mat));
  // base nera
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.6, 0.05, 64), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.6 }));
  base.position.y = 0.02; g.add(base);
  // maniglia: arco + due montanti
  const hm = new THREE.MeshPhysicalMaterial({ color: C, roughness: 0.5, clearcoat: 0.4 });
  const R = 0.56, r = 0.12, top = 2.05;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R, r, 24, 64, Math.PI), hm);
  arc.position.y = top; g.add(arc);
  [-1, 1].forEach((s) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.35, top - 1.35, 24), hm);
    p.position.set(s * R, (top + 1.35) / 2, 0); p.rotation.z = s * 0.06; g.add(p);
  });
  return g;
}
export const kettlebellFront = Math.PI; // l'etichetta è disegnata a u = 0.5

/* 02 — slam ball */
export function slamball() {
  const C = '#d4ff3a';
  const map = canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = C; c.fillRect(0, 0, w, h); grain(c, w, h, 0.07, 30000);
    c.fillStyle = INK;
    c.fillRect(0, h / 2 - 7, w, 14);                     // cucitura equatoriale
    [0.125, 0.375, 0.625, 0.875].forEach((u) => c.fillRect(u * w - 6, 0, 12, h)); // meridiani
    c.fillStyle = C; c.fillRect(w * 0.16, h * 0.28, w * 0.18, h * 0.44);
    label(c, { cx: w * 0.25, cy: h * 0.52, num: '02', name: 'SLAM', sub: '9 KG', size: 0.92 });
  });
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.78, clearcoat: 0.08 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), m);
  ball.scale.y = 0.97; ball.position.y = 0.97;
  const g = new THREE.Group(); g.add(ball);
  return g;
}
export const slamballFront = 0; // u = 0.25 guarda +z

/* 03 — manubrio esagonale, in piedi */
export function dumbbell() {
  const C = '#3b6bff';
  const g = new THREE.Group();
  const headMap = canvasTex(2048, 512, (c, w, h) => {
    c.fillStyle = C; c.fillRect(0, 0, w, h); grain(c, w, h, 0.05, 9000);
    c.save(); c.translate(w / 12, h / 2); c.fillStyle = INK; c.textAlign = 'center';
    c.font = `900 150px ${FONT_D}`; c.fillText('RITMO', 0, 30);
    c.font = `800 40px ${FONT_D}`; c.fillText('03 · 12 KG', 0, 96);
    c.restore();
  });
  const headMat = new THREE.MeshPhysicalMaterial({ map: headMap, roughness: 0.62, clearcoat: 0.25 });
  const capMat = new THREE.MeshStandardMaterial({ color: C, roughness: 0.62 });
  const H = 0.66, R = 0.7;
  [0, 1].forEach((k) => {
    const geo = new THREE.CylinderGeometry(R, R, H, 6, 1);
    const head = new THREE.Mesh(geo, [headMat, capMat, capMat]);
    head.position.y = k ? 2.5 - H / 2 : H / 2;
    g.add(head);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 32), new THREE.MeshStandardMaterial({ color: '#c9cdd2', metalness: 1, roughness: 0.3 }));
    ring.position.y = k ? 2.5 - H - 0.04 : H + 0.04; g.add(ring);
  });
  const knurl = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#bfc3c8'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
    for (let i = -w; i < w * 2; i += 12) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i, h); c.lineTo(i + h, 0); c.stroke(); }
  });
  knurl.wrapT = THREE.RepeatWrapping; knurl.repeat.set(4, 4);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.5 - 2 * H, 32), new THREE.MeshStandardMaterial({ map: knurl, metalness: 0.95, roughness: 0.38 }));
  bar.position.y = 1.25; g.add(bar);
  return g;
}
export const dumbbellFront = -Math.PI / 6; // centro della prima faccia dell'esagono

/* 04 — rullo, in piedi */
export function roller() {
  const C = '#ff9ec4';
  const g = new THREE.Group();
  const map = canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = C; c.fillRect(0, 0, w, h);
    // rilievi a griglia del rullo
    for (let y = 18; y < h; y += 52) for (let x = 18; x < w; x += 52) {
      c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(x + 3, y + 3, 30, 30);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y, 30, 30);
    }
    c.fillStyle = C; c.fillRect(w * 0.42, h * 0.08, w * 0.16, h * 0.84);
    label(c, { cx: w * 0.5, cy: h * 0.5, num: '04', name: 'RESET', sub: '90 CM', vertical: true, size: 1.15 });
  });
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.7, clearcoat: 0.1 });
  const capM = new THREE.MeshStandardMaterial({ color: C, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.4, 96, 1, true), m);
  body.position.y = 1.2; g.add(body);
  [0, 2.4].forEach((y) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.62, 64), capM);
    ring.rotation.x = y ? -Math.PI / 2 : Math.PI / 2; ring.position.y = y; g.add(ring);
  });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.39, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.8, side: THREE.BackSide }));
  core.position.y = 1.2; g.add(core);
  return g;
}
export const rollerFront = Math.PI;
