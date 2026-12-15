// Cartelloni degli sponsor lungo il percorso e box dei box (pit lane) sul rettilineo del traguardo.
// Tutto Two Buttons: i cartelloni portano frasi brevi e leggibili, i box sono in realtà una lista di sponsor
// (servizi e lavori del portfolio, dal sito principale `sites/2buttons/`). Pannelli retroilluminati
// (MeshBasicMaterial): si leggono anche di notte e non pesano sulle luci della scena.
import * as THREE from 'three';
import { WALL_LAT, pointAt } from './track-data.js';

const INK = '#07080c', PAPER = '#f3f2ee', RED = '#ff304f', BLUE = '#2438d9';
const FONT = 'Gatega, "Helvetica Neue", Arial, sans-serif';

// s (m dal traguardo), lato (1 = sinistra nel senso di marcia), frase, stile
export const BOARDS = [
  { s: 230, side: 1, text: 'Book a consultation', style: 'cta' },
  { s: 420, side: -1, text: 'Create something they’ll talk about.', style: 'ink' },
  { s: 560, side: 1, text: 'Brake late. Launch early.', style: 'paper' },
  { s: 690, side: -1, text: 'Ready to press the first button?', style: 'ink' },
  { s: 880, side: 1, text: 'Your website, at full throttle.', style: 'paper' },
  { s: 1090, side: -1, text: 'Don’t watch. Step in.', style: 'ink' },
  { s: 1300, side: 1, text: 'Every story deserves its own world.', style: 'paper' },
  { s: 1480, side: -1, text: 'Two buttons. Endless ideas.', style: 'ink' },
  { s: 1600, side: 1, text: 'Book a consultation', style: 'cta' },
];

// box della pit lane, in ordine di marcia: servizi e lavori del portfolio di Two Buttons
const PITS = [
  'Two Buttons', 'Product experiences', 'Ecohome Specialist', 'Brand experiences', 'Speaqi Guides',
  'Cultural experiences', 'Futura Dischi', 'Digital activations', 'Studio Crom Animation', 'Ileven',
  'Book a consultation', 'Two Buttons',
];
const PIT_W = 12, PIT_FRONT = WALL_LAT + 3, PIT_DEPTH = 11, PIT_H = 6;

/** Punti in cui non mettere alberi (cartelloni e box) */
export function adKeepOut(T) {
  const p = {}, out = [];
  for (const b of BOARDS) { pointAt(T, b.s, b.side * (WALL_LAT + 5), p); out.push({ x: p.x, z: p.z, r: 11 }); }
  const L = T.length, from = -PITS.length * PIT_W / 2;
  for (let k = 0; k <= PITS.length; k++) {
    pointAt(T, (from + k * PIT_W + L) % L, -(PIT_FRONT + PIT_DEPTH / 2), p);
    out.push({ x: p.x, z: p.z, r: 10 });
  }
  return out;
}

export function buildAds(T, logoImg) {
  const g = new THREE.Group();
  const redraws = [];
  const steel = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.55, metalness: 0.5 });

  // ---- cartelloni: pannello su due pali, girato di ~35° verso chi arriva -----------------------
  const W = 15, H = 4.2, BOTTOM = 2.4;
  const postGeo = new THREE.BoxGeometry(0.35, BOTTOM + H, 0.35);
  const backGeo = new THREE.BoxGeometry(W + 0.5, H + 0.5, 0.3);
  const faceGeo = new THREE.PlaneGeometry(W, H);
  const p = {};
  for (const b of BOARDS) {
    pointAt(T, b.s, b.side * (WALL_LAT + 5), p);
    const root = new THREE.Group();
    root.position.set(p.x, 0, p.z);
    root.rotation.y = Math.atan2(-p.tz, p.tx);        // x locale = senso di marcia, -z = sinistra
    const board = new THREE.Group();
    board.rotation.y = b.side > 0 ? -0.6 : Math.PI + 0.6;  // faccia verso la pista e verso chi arriva
    root.add(board);
    for (const x of [-W * 0.32, W * 0.32]) {
      const post = new THREE.Mesh(postGeo, steel); post.position.set(x, (BOTTOM + H) / 2, -0.35); board.add(post);
    }
    const back = new THREE.Mesh(backGeo, steel); back.position.set(0, BOTTOM + H / 2, -0.2); board.add(back);
    const { tex, draw } = boardTexture(b, logoImg);
    redraws.push(draw);
    const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(0, BOTTOM + H / 2, -0.02);
    board.add(face);
    g.add(root);
  }

  // ---- box: edificio lungo il lato interno del rettilineo, un'insegna per box ----------------
  const from = -PITS.length * PIT_W / 2, len = PITS.length * PIT_W;
  const mid = pointAt(T, 0, 0, {});
  const pits = new THREE.Group();
  pits.position.set(mid.x, 0, mid.z);
  pits.rotation.y = Math.atan2(-mid.tz, mid.tx);   // il rettilineo è dritto: un solo riferimento basta
  const zc = PIT_FRONT + PIT_DEPTH / 2;            // lato destro = +z locale
  const concrete = new THREE.MeshStandardMaterial({ color: '#2a2d35', roughness: 0.85 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 0.6, PIT_DEPTH + 1.5), concrete);
  roof.position.set(from + len / 2, PIT_H + 0.3, zc - 0.5); pits.add(roof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 1.6, 0.5), concrete);
  fascia.position.set(from + len / 2, PIT_H - 0.8, PIT_FRONT); pits.add(fascia);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(len + 1, PIT_H, 0.4), concrete);
  backWall.position.set(from + len / 2, PIT_H / 2, PIT_FRONT + PIT_DEPTH); pits.add(backWall);
  const divGeo = new THREE.BoxGeometry(0.4, PIT_H - 1.6, PIT_DEPTH);
  const inside = new THREE.MeshBasicMaterial({ color: '#9b958a' });  // luce dei neon dentro il box
  const insideGeo = new THREE.PlaneGeometry(PIT_W - 0.4, PIT_H - 1.6);
  const signGeo = new THREE.PlaneGeometry(PIT_W - 1.4, 1.25);
  PITS.forEach((name, k) => {
    const x0 = from + k * PIT_W;
    const div = new THREE.Mesh(divGeo, concrete); div.position.set(x0, (PIT_H - 1.6) / 2, zc); pits.add(div);
    const wall = new THREE.Mesh(insideGeo, inside);
    wall.position.set(x0 + PIT_W / 2, (PIT_H - 1.6) / 2, PIT_FRONT + PIT_DEPTH - 0.25); wall.rotation.y = Math.PI;
    pits.add(wall);
    const { tex, draw } = pitTexture(name, k, logoImg);
    redraws.push(draw);
    const sign = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: tex }));
    sign.position.set(x0 + PIT_W / 2, PIT_H - 0.8, PIT_FRONT - 0.27); sign.rotation.y = Math.PI;
    pits.add(sign);
  });
  const last = new THREE.Mesh(divGeo, concrete); last.position.set(from + len, (PIT_H - 1.6) / 2, zc); pits.add(last);
  g.add(pits);

  // il font del sito e il logo arrivano dopo: si ridisegna quando sono pronti
  const again = () => redraws.forEach((d) => d());
  if (document.fonts) document.fonts.load(`700 80px ${FONT}`).then(again, () => {});
  if (logoImg && !logoImg.naturalWidth) logoImg.addEventListener('load', again, { once: true });
  return g;
}

// ---------------------------------------------------------------------------------------------
// Grafiche su canvas
// ---------------------------------------------------------------------------------------------
function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { c, x: c.getContext('2d'), tex };
}

/** testo su una o due righe, ridotto finché ci sta */
function fitText(x, text, maxW, maxSize, weight = 700) {
  let size = maxSize, lines = [text];
  const words = text.split(' ');
  for (;;) {
    x.font = `${weight} ${size}px ${FONT}`;
    if (x.measureText(text).width <= maxW) { lines = [text]; break; }
    // prova a capo nel punto più equilibrato
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const w = Math.max(x.measureText(a).width, x.measureText(b).width);
      if (!best || w < best.w) best = { w, l: [a, b] };
    }
    if (best && best.w <= maxW) { lines = best.l; break; }
    size -= 6;
    if (size < 30) break;
  }
  return { size, lines };
}

function drawLogo(x, img, cx, cy, h) {
  if (!img || !img.naturalWidth) return;
  const w = h * img.naturalWidth / img.naturalHeight;
  x.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

function boardTexture(b, logoImg) {
  const W = 2048, H = 574;
  const { x, tex } = canvasTex(W, H);
  const draw = () => {
    const bg = b.style === 'paper' ? PAPER : b.style === 'cta' ? RED : INK;
    const fg = b.style === 'paper' ? INK : '#ffffff';
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // colonna del logo a sinistra
    const col = 520;
    x.fillStyle = b.style === 'paper' ? INK : 'rgba(0,0,0,0.28)';
    x.fillRect(0, 0, col, H);
    drawLogo(x, logoImg, col / 2, H / 2, 190);
    // le due "o" del logo come accento: un punto rosso e uno blu
    const dot = (cx, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, H - 70, 22, 0, Math.PI * 2); x.fill(); };
    if (b.style !== 'cta') { dot(W - 140, RED); dot(W - 84, BLUE); } else { dot(W - 140, '#ffffff'); dot(W - 84, BLUE); }
    const { size, lines } = fitText(x, b.text, W - col - 200, 170);
    x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = `700 ${size}px ${FONT}`;
    const lh = size * 1.02, y0 = H / 2 - (lines.length - 1) * lh / 2 - 10;
    lines.forEach((l, i) => x.fillText(l, col + 90, y0 + i * lh));
    if (b.style === 'cta') {
      // freccia del bottone, come la CTA del sito
      x.font = `700 ${size}px ${FONT}`;
      const w = x.measureText(lines[lines.length - 1]).width;
      x.fillText('↗', col + 90 + w + 30, y0 + (lines.length - 1) * lh);
    }
    tex.needsUpdate = true;
  };
  draw();
  return { tex, draw };
}

function pitTexture(name, k, logoImg) {
  const W = 1280, H = 150;
  const { x, tex } = canvasTex(W, H);
  const draw = () => {
    const cta = name === 'Book a consultation';
    x.fillStyle = cta ? RED : INK; x.fillRect(0, 0, W, H);
    x.fillStyle = k % 2 ? BLUE : RED; if (!cta) x.fillRect(0, 0, 16, H);
    // numero del box a sinistra
    x.fillStyle = cta ? '#ffffff' : '#8d8c88';
    x.font = `400 54px ${FONT}`; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText(String(k + 1).padStart(2, '0'), 50, H / 2 + 2);
    if (name === 'Two Buttons' && logoImg && logoImg.naturalWidth) {
      drawLogo(x, logoImg, W / 2 + 40, H / 2, 104);
    } else {
      const { size } = fitText(x, name, W - 260, 78);
      x.font = `700 ${size}px ${FONT}`; x.fillStyle = '#ffffff'; x.textAlign = 'center';
      x.fillText(name, W / 2 + 40, H / 2 + 2);
    }
    tex.needsUpdate = true;
  };
  draw();
  return { tex, draw };
}
