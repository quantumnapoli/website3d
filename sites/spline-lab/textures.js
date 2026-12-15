// Texture procedurali disegnate su canvas: nessun file da scaricare, nessun marchio.
// Ogni funzione restituisce texture pronte per MeshPhysicalMaterial.
import { THREE } from './_shared/engine/core.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// generatore pseudo-casuale deterministico: stesse texture a ogni caricamento
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------------------------------------------------------------- lattine
// Il canvas copre tutta l'altezza della lattina (v = 0 fondo, v = 1 bordo).
// Le fasce sopra e sotto restano alluminio nudo, la grafica sta nel corpo.
const CAN_H = 121, NECK_LO = 11 / CAN_H, NECK_HI = 104 / CAN_H;
const CAN_DESIGNS = [
  { base: '#c8102e', ink: '#f6ead2', dark: '#5c0613', motif: 'onde' },
  { base: '#1f5fa8', ink: '#f3efe4', dark: '#0d2a4f', motif: 'sole' },
  { base: '#e7ad12', ink: '#17130b', dark: '#8a5a00', motif: 'deco' },
  { base: '#2f8f5b', ink: '#e9f2df', dark: '#123d27', motif: 'topo' },
];

export function canTextures(i) {
  const d = CAN_DESIGNS[i % CAN_DESIGNS.length];
  const W = 2048, H = 1024;
  const [c, x] = canvas(W, H);
  const yTop = (1 - NECK_HI) * H, yBot = (1 - NECK_LO) * H, bodyH = yBot - yTop;

  // alluminio delle fasce
  const al = x.createLinearGradient(0, 0, 0, H);
  al.addColorStop(0, '#d9dce1'); al.addColorStop(0.5, '#aeb3ba'); al.addColorStop(1, '#d9dce1');
  x.fillStyle = al; x.fillRect(0, 0, W, H);

  x.save();
  x.beginPath(); x.rect(0, yTop, W, bodyH); x.clip();
  const g = x.createLinearGradient(0, yTop, 0, yBot);
  g.addColorStop(0, d.base); g.addColorStop(1, d.dark);
  x.fillStyle = g; x.fillRect(0, yTop, W, bodyH);

  if (d.motif === 'onde') {
    // retino a mezzetinta che cresce verso il basso, poi due onde chiare
    x.fillStyle = d.dark;
    for (let row = 0; row < 40; row++) {
      for (let col = 0; col < 96; col++) {
        const px = (col + (row % 2) * 0.5) * (W / 96), py = yTop + row * (bodyH / 40);
        const r = 2 + 9 * (row / 40) * (0.6 + 0.4 * Math.sin(col / 96 * Math.PI * 4));
        x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
      }
    }
    for (const [off, amp, th] of [[0.42, 38, 70], [0.66, 26, 26]]) {
      x.beginPath();
      for (let u = 0; u <= W; u += 8) {
        const y = yTop + bodyH * off + Math.sin(u / W * Math.PI * 6) * amp;
        u ? x.lineTo(u, y) : x.moveTo(u, y);
      }
      x.lineWidth = th; x.strokeStyle = d.ink; x.stroke();
    }
  } else if (d.motif === 'sole') {
    // righe diagonali e un sole di anelli concentrici sul fronte (u = 0.5)
    x.strokeStyle = d.dark; x.lineWidth = 22;
    for (let k = -H; k < W + H; k += 64) { x.beginPath(); x.moveTo(k, yBot); x.lineTo(k + bodyH, yTop); x.stroke(); }
    const cx = W / 2, cy = yTop + bodyH * 0.45;
    for (let r = 340; r > 20; r -= 34) {
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2);
      x.fillStyle = (r / 34) % 2 < 1 ? d.ink : d.base; x.fill();
    }
  } else if (d.motif === 'deco') {
    // ventagli art déco ripetuti e filetti neri
    const n = 8, cw = W / n;
    x.strokeStyle = d.ink; x.lineWidth = 5;
    for (let k = 0; k < n; k++) {
      const cx = k * cw + cw / 2, cy = yBot - bodyH * 0.12;
      for (let r = cw * 0.9; r > 10; r -= 22) { x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.stroke(); }
      for (let a = 0; a <= 12; a++) {
        const t = Math.PI + (a / 12) * Math.PI;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(t) * cw, cy + Math.sin(t) * cw); x.stroke();
      }
    }
    x.fillStyle = d.ink;
    x.fillRect(0, yTop + 18, W, 10); x.fillRect(0, yTop + 40, W, 4);
    x.fillRect(0, yBot - 28, W, 10);
  } else {
    // curve di livello: campo periodico in u, disegnato a bassa risoluzione e ingrandito
    const w = 512, h = 256;
    const [lc, lx] = canvas(w, h);
    const img = lx.createImageData(w, h);
    const ink = hex(d.ink);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const u = i / w * Math.PI * 2, v = j / h * 6;
        const f = Math.sin(u * 3 + v) + Math.sin(u * 5 - v * 1.7) * 0.6 + Math.cos(u * 2 + v * 2.3) * 0.8;
        const band = Math.abs(((f * 3) % 1 + 1) % 1 - 0.5);
        const a = band < 0.07 ? 255 : 0;
        const p = (j * w + i) * 4;
        img.data[p] = ink[0]; img.data[p + 1] = ink[1]; img.data[p + 2] = ink[2]; img.data[p + 3] = a;
      }
    }
    lx.putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(lc, 0, yTop, W, bodyH);
  }
  x.restore();

  // filetti di separazione tra grafica e alluminio
  x.fillStyle = 'rgba(0,0,0,.35)';
  x.fillRect(0, yTop - 3, W, 3); x.fillRect(0, yBot, W, 3);

  // ORM: R = occlusione, G = ruvidità, B = metallicità. Spazzolatura orizzontale.
  const [o, ox] = canvas(512, 256);
  const r = rng(7 + i);
  const oTop = (1 - NECK_HI) * 256, oBot = (1 - NECK_LO) * 256;
  ox.fillStyle = 'rgb(255,70,255)'; ox.fillRect(0, 0, 512, 256);
  ox.fillStyle = 'rgb(255,92,120)'; ox.fillRect(0, oTop, 512, oBot - oTop);
  for (let k = 0; k < 900; k++) {
    const y = r() * 256, g = 50 + r() * 70;
    ox.fillStyle = `rgba(255,${g | 0},${y > oTop && y < oBot ? 120 : 255},.5)`;
    ox.fillRect(0, y, 512, 1);
  }
  return { map: tex(c), orm: tex(o, { srgb: false }) };
}

// --------------------------------------------------------------- etichette
const LABELS = [
  { paper: '#efe6d2', ink: '#5a3510', accent: '#b8962e' },
  { paper: '#cdb68b', ink: '#1f3b25', accent: '#7c2a1a' },
  { paper: '#1b1a18', ink: '#c9a24a', accent: '#e8d9a8' },
  { paper: '#f4efe6', ink: '#1f4d2b', accent: '#b8962e' },
];

export function labelTextures(i) {
  const d = LABELS[i % LABELS.length];
  const W = 2048, H = 660;
  const [c, x] = canvas(W, H);
  const r = rng(31 + i);
  x.fillStyle = d.paper; x.fillRect(0, 0, W, H);

  // fibre della carta
  for (let k = 0; k < 2600; k++) {
    x.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.04})`;
    x.fillRect(r() * W, r() * H, 1 + r() * 6, 1);
  }
  // incisione a righe sottili
  x.strokeStyle = d.ink; x.globalAlpha = 0.16; x.lineWidth = 1;
  for (let y = 70; y < H - 70; y += 7) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.globalAlpha = 1;
  // doppia cornice sopra e sotto
  x.fillStyle = d.ink;
  x.fillRect(0, 26, W, 8); x.fillRect(0, 44, W, 2);
  x.fillRect(0, H - 34, W, 8); x.fillRect(0, H - 46, W, 2);
  // rosone guilloché sul fronte (u = 0.5)
  const cx = W / 2, cy = H / 2;
  x.fillStyle = d.paper; x.beginPath(); x.arc(cx, cy, 230, 0, Math.PI * 2); x.fill();
  x.strokeStyle = d.ink; x.lineWidth = 1.4;
  for (let k = 0; k < 3; k++) {
    const R = 200 - k * 52, rr = 34 + k * 9, d2 = 30 + k * 14;
    x.beginPath();
    for (let t = 0; t <= Math.PI * 2 * rr; t += 0.02) {
      const px = (R - rr) * Math.cos(t) + d2 * Math.cos(((R - rr) / rr) * t);
      const py = (R - rr) * Math.sin(t) - d2 * Math.sin(((R - rr) / rr) * t);
      t ? x.lineTo(cx + px, cy + py) : x.moveTo(cx + px, cy + py);
    }
    x.stroke();
  }
  x.strokeStyle = d.accent; x.lineWidth = 6;
  x.beginPath(); x.arc(cx, cy, 222, 0, Math.PI * 2); x.stroke();
  // codice a barre astratto sul retro (u = 0)
  x.fillStyle = d.ink;
  let bx = 80;
  while (bx < 300) { const bw = 2 + (r() * 7 | 0); x.fillRect(bx, H / 2 - 90, bw, 180); bx += bw + 2 + (r() * 6 | 0); }

  const [b, bx2] = canvas(512, 165);
  bx2.drawImage(c, 0, 0, 512, 165);
  return { map: tex(c), bump: tex(b, { srgb: false }) };
}

// ------------------------------------------------------- tappo a corona
export function crownTextures() {
  const [c, x] = canvas(1024, 64);
  const ridges = 21;
  for (let k = 0; k < ridges; k++) {
    const g = x.createLinearGradient(k * 1024 / ridges, 0, (k + 1) * 1024 / ridges, 0);
    g.addColorStop(0, '#000'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#000');
    x.fillStyle = g; x.fillRect(k * 1024 / ridges, 0, 1024 / ridges, 64);
  }
  return { bump: tex(c, { srgb: false }) };
}

// ------------------------------------------- spazzolatura radiale (coperchi)
export function radialBrushed(seed = 3) {
  const S = 512;
  const [c, x] = canvas(S, S);
  const r = rng(seed);
  x.fillStyle = 'rgb(255,80,255)'; x.fillRect(0, 0, S, S);
  for (let k = 0; k < 420; k++) {
    const rad = r() * S * 0.5, g = 40 + r() * 90;
    x.strokeStyle = `rgba(255,${g | 0},255,.6)`;
    x.beginPath(); x.arc(S / 2, S / 2, rad, 0, Math.PI * 2); x.stroke();
  }
  return { orm: tex(c, { srgb: false }) };
}

// ----------------------------------------------- terrazzo della piattaforma
export function terrazzoTextures() {
  const S = 2048;
  const [c, x] = canvas(S, S);
  const r = rng(99);
  x.fillStyle = '#26262b'; x.fillRect(0, 0, S, S);
  const chips = ['#3a3a40', '#4b4b52', '#6d6d74', '#8d8a85', '#b9b3a8', '#c58b3a', '#7a2e22'];
  for (let k = 0; k < 5200; k++) {
    const cx = r() * S, cy = r() * S, rad = 2 + Math.pow(r(), 3) * 26;
    x.fillStyle = chips[(r() * (r() < 0.93 ? 5 : chips.length)) | 0];
    x.beginPath();
    const n = 5 + (r() * 4 | 0);
    for (let s = 0; s < n; s++) {
      const a = (s / n) * Math.PI * 2, rr = rad * (0.6 + r() * 0.5);
      s ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    x.fill();
  }
  const [o, ox] = canvas(512, 512);
  ox.drawImage(c, 0, 0, 512, 512);
  const id = ox.getImageData(0, 0, 512, 512);
  for (let p = 0; p < id.data.length; p += 4) {
    const l = (id.data[p] + id.data[p + 1] + id.data[p + 2]) / 3;
    id.data[p] = 255; id.data[p + 1] = 150 - l * 0.35; id.data[p + 2] = 0;
  }
  ox.putImageData(id, 0, 0);
  const map = tex(c); map.wrapT = THREE.RepeatWrapping;
  return { map, orm: tex(o, { srgb: false }) };
}

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
