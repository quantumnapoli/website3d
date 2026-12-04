// FOLD — le quattro confezioni, costruite in Three.js procedurale (solo codice).
// Stampe disegnate su canvas: logotipo, numerazione, segni tecnici (crocini, tratteggi di piega).
import * as THREE from 'three';

const INK = '#121212';
const FONT = '"Archivo", "Arial Narrow", sans-serif';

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
/** Fibra della carta: puntini chiari e scuri e qualche filo. */
function fiber(g, w, h, a = 0.05, n = 12000) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 1.4})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  g.strokeStyle = `rgba(0,0,0,${a * 0.8})`; g.lineWidth = 1;
  for (let i = 0; i < n / 40; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 8); g.stroke();
  }
}
function font(g, weight, px) {
  g.font = `${weight} ${px}px ${FONT}`;
  try { g.fontStretch = 'ultra-condensed'; } catch { /* browser senza fontStretch */ }
}
/** Logo FOLD: foglio quadrato con l'angolo piegato + logotipo. */
function logo(g, x, y, s, color = INK, flap = '#ff5b14') {
  g.save(); g.translate(x, y);
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 0.62, 0); g.lineTo(s, s * 0.38); g.lineTo(s, s); g.lineTo(0, s); g.closePath(); g.fill();
  g.fillStyle = flap;
  g.beginPath(); g.moveTo(s * 0.62, 0); g.lineTo(s * 0.62, s * 0.38); g.lineTo(s, s * 0.38); g.closePath(); g.fill();
  font(g, 900, s * 1.18); g.fillStyle = color; g.textBaseline = 'top';
  g.fillText('FOLD', s * 1.25, -s * 0.12);
  g.restore();
}
function crop(g, x, y, s, color = INK) { // crocino di registro
  g.save(); g.strokeStyle = color; g.lineWidth = 3;
  g.beginPath(); g.arc(x, y, s * 0.32, 0, Math.PI * 2); g.moveTo(x - s / 2, y); g.lineTo(x + s / 2, y); g.moveTo(x, y - s / 2); g.lineTo(x, y + s / 2); g.stroke();
  g.restore();
}
function dashed(g, x1, y1, x2, y2, color, w = 4, d = [18, 12]) {
  g.save(); g.strokeStyle = color; g.lineWidth = w; g.setLineDash(d);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
}
/** Etichetta tipografica: numero, nome grande, riga tecnica. */
function tag(g, cx, cy, { num, name, line, color = INK, size = 1, vertical = false }) {
  g.save(); g.translate(cx, cy); if (vertical) g.rotate(-Math.PI / 2);
  g.fillStyle = color; g.textAlign = 'center';
  font(g, 900, 46 * size); g.fillText(num, 0, -120 * size);
  g.fillRect(-160 * size, -102 * size, 320 * size, 5 * size);
  font(g, 900, 170 * size); g.fillText(name, 0, 48 * size);
  font(g, 700, 30 * size); g.fillText(line, 0, 100 * size);
  g.restore();
}
const board = (map, rough = 0.78) => new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });

/* 01 — mailer fustellato, arancione fluo */
export function mailer() {
  const C = '#ff5b14';
  const W = 1.9, H = 1.35, D = 1.35;
  const face = (draw, w = 1024, h = 1024) => board(canvasTex(w, h, (g, cw, ch) => { g.fillStyle = C; g.fillRect(0, 0, cw, ch); fiber(g, cw, ch, 0.04); draw(g, cw, ch); }), 0.72);
  const front = face((g, w, h) => {
    tag(g, w / 2, h * 0.56, { num: '01', name: 'MAILER', line: 'E-FLUTE · 3 MM · FUSTELLATO', size: 1.35 });
    crop(g, 70, 70, 60); crop(g, w - 70, 70, 60);
    dashed(g, 0, h * 0.12, w, h * 0.12, INK, 3, [14, 10]); // linea della linguetta
  }, 1400, 1000);
  const top = face((g, w, h) => {
    logo(g, w * 0.16, h * 0.36, 150);
    dashed(g, w * 0.06, h * 0.86, w * 0.94, h * 0.86, INK, 4);
    g.fillStyle = INK; font(g, 700, 34); g.fillText('PIEGA QUI ↓', w * 0.06, h * 0.8);
  }, 1400, 1000);
  const side = face((g, w, h) => { dashed(g, w * 0.5, 0, w * 0.5, h, 'rgba(0,0,0,.35)', 3); });
  const plain = face(() => {});
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [side, side, top, plain, front, plain]);
  box.position.y = H / 2;
  const g = new THREE.Group(); g.add(box);
  // labbro del coperchio che sporge sul fronte
  const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.05, 0.06), board(null, 0.7));
  lip.material.color.set('#e84d0c'); lip.position.set(0, H - 0.04, D / 2 + 0.03); g.add(lip);
  return g;
}
export const mailerFront = 0;

/* 02 — tubo in cartone spiralato, blu elettrico */
export function tube() {
  const C = '#2340ff';
  const g = new THREE.Group();
  const map = canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = C; c.fillRect(0, 0, w, h); fiber(c, w, h, 0.05);
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3;
    for (let x = -h; x < w; x += 170) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * 0.45, 0); c.stroke(); } // spirale
    c.fillStyle = C; c.fillRect(w * 0.4, h * 0.06, w * 0.2, h * 0.88);
    tag(c, w * 0.5, h * 0.5, { num: '02', name: 'TUBO', line: 'Ø 110 · CARTONE SPIRALATO', color: '#ffffff', size: 1.3, vertical: true });
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 2.2, 96, 1, true), board(map, 0.7));
  body.position.y = 1.1; g.add(body);
  const capMap = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#1b33d6'; c.fillRect(0, 0, w, h); fiber(c, w, h, 0.05, 3000); });
  const capM = board(capMap, 0.6);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.42, 96), [capM, new THREE.MeshStandardMaterial({ color: '#1b33d6', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#1b33d6', roughness: 0.6 })]);
  cap.position.y = 2.2 - 0.18; g.add(cap);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.585, 64), board(canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#1b33d6'; c.fillRect(0, 0, w, h); logo(c, w * 0.2, h * 0.4, 70, '#ffffff', '#ff5b14'); })));
  top.rotation.x = -Math.PI / 2; top.position.y = 2.2 + 0.031; g.add(top);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.12, 96), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.7 }));
  base.position.y = 0.06; g.add(base);
  return g;
}
export const tubeFront = Math.PI;

/* 03 — scatola con coperchio, kraft naturale */
export function giftbox() {
  const C = '#c49a66';
  const kraft = (draw = () => {}, w = 1024, h = 1024) => board(canvasTex(w, h, (g, cw, ch) => {
    g.fillStyle = C; g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,70,30,${Math.random() * 0.05})`; g.beginPath(); g.arc(Math.random() * cw, Math.random() * ch, 40 + Math.random() * 160, 0, 7); g.fill(); }
    fiber(g, cw, ch, 0.06, 16000); draw(g, cw, ch);
  }), 0.9);
  const g = new THREE.Group();
  const W = 1.55, H = 1.25, LH = 0.42;
  const baseFront = kraft((c, w, h) => {
    tag(c, w / 2, h * 0.62, { num: '03', name: 'SCATOLA', line: 'KRAFT 450 G · COPERCHIO A CALZARE', size: 1.0 });
  });
  const plain = kraft();
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), [plain, plain, plain, plain, baseFront, plain]);
  base.position.y = H / 2; g.add(base);
  const lidFront = kraft((c, w, h) => { c.fillStyle = INK; c.fillRect(0, h * 0.86, w, h * 0.06); }, 1024, 256);
  const lidSide = lidFront;
  const lidTop = kraft((c, w, h) => {
    c.fillStyle = INK; c.fillRect(w * 0.46, 0, w * 0.08, h); c.fillRect(0, h * 0.46, w, h * 0.08); // nastro nero
    c.beginPath(); c.arc(w / 2, h / 2, 120, 0, 7); c.fill();
    logo(c, w / 2 - 70, h / 2 - 36, 46, C, '#ff5b14');
  });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, LH, W + 0.06), [lidSide, lidSide, lidTop, plain, lidFront, lidFront]);
  lid.position.y = H + LH / 2 - 0.22; g.add(lid);
  return g;
}
export const giftboxFront = 0;

/* 04 — shopper di carta bianca con manici ritorti */
export function shopper() {
  const C = '#f4f1ea';
  const paper = (draw = () => {}, w = 1024, h = 1024, rough = 0.85) => board(canvasTex(w, h, (g, cw, ch) => { g.fillStyle = C; g.fillRect(0, 0, cw, ch); fiber(g, cw, ch, 0.035, 14000); draw(g, cw, ch); }), rough);
  const W = 1.55, H = 1.95, D = 0.72;
  const front = paper((c, w, h) => {
    logo(c, w * 0.2, h * 0.16, 110);
    tag(c, w / 2, h * 0.64, { num: '04', name: 'SHOPPER', line: 'CARTA 120 G · MANICI RITORTI', size: 1.05 });
    c.fillStyle = '#ff5b14'; c.fillRect(0, h * 0.93, w, h * 0.07);
  }, 1024, 1280);
  const side = paper((c, w, h) => { dashed(c, w / 2, 0, w / 2, h * 0.86, 'rgba(0,0,0,.25)', 3); dashed(c, 0, h * 0.86, w / 2, h, 'rgba(0,0,0,.25)', 3); dashed(c, w, h * 0.86, w / 2, h, 'rgba(0,0,0,.25)', 3); });
  const inside = new THREE.MeshStandardMaterial({ color: '#b9b3a6', roughness: 0.9 });
  const plain = paper();
  const bag = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [side, side, inside, plain, front, plain]);
  bag.position.y = H / 2;
  const g = new THREE.Group(); g.add(bag);
  // bordo ripiegato in cima
  const rim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.012, 0.16, D + 0.012), paper(() => {}, 256, 64, 0.8));
  rim.position.y = H - 0.08; g.add(rim);
  const hm = new THREE.MeshStandardMaterial({ color: '#e8e2d4', roughness: 0.75 });
  [-1, 1].forEach((s) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 12, 48, Math.PI), hm);
    h.position.set(0, H - 0.04, s * (D / 2 - 0.08)); g.add(h);
  });
  return g;
}
export const shopperFront = 0;
