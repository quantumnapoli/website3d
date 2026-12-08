// Texture procedurali (canvas): micro-trama del tessuto (normal map) e stampe del costume.
// Provvisorie: sostituibili con texture KTX2 ufficiali tramite data/manifest.js.
import * as THREE from 'three';

let _fabricNormal;
/** Normal map tileabile di una trama a tela (ordito/trama sopra-sotto). */
export function fabricNormal(size = 256, threads = 16) {
  if (_fabricNormal) return _fabricNormal;
  const h = new Float32Array(size * size);
  const per = size / threads;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x % per) / per, fy = (y % per) / per;
      const cx = Math.floor(x / per), cy = Math.floor(y / per);
      // profilo del filo (coseno) e alternanza sopra/sotto
      const warp = Math.cos((fy - 0.5) * Math.PI) ** 0.6 * (0.55 + 0.45 * Math.cos(((x / per) + cy) * Math.PI));
      const weft = Math.cos((fx - 0.5) * Math.PI) ** 0.6 * (0.55 - 0.45 * Math.cos(((y / per) + cx) * Math.PI));
      h[y * size + x] = Math.max(warp, weft);
    }
  }
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const s = 2.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x - 1 + size) % size)], r = h[y * size + ((x + 1) % size)];
      const u = h[((y - 1 + size) % size) * size + x], d = h[((y + 1) % size) * size + x];
      let nx = (l - r) * s, ny = (u - d) * s, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  _fabricNormal = t;
  return t;
}

/** Stampa del costume: tinta unita, geometrica (linee sottili) o flow lines (corsie). */
export function printTexture(kind, base, accent, { w = 1024, h = 1024 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  // leggera variazione tonale: il tessuto non è mai un colore piatto
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (kind === 'geo') {
    // rete di triangoli irregolari, ripetibile (seed fisso)
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cols = 9, rows = 9, pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const edge = i === 0 || j === 0 || i === cols || j === rows;
      pts.push([(i + (edge ? 0 : (rnd() - 0.5) * 0.7)) * w / cols, (j + (edge ? 0 : (rnd() - 0.5) * 0.7)) * h / rows]);
    }
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.75; ctx.lineWidth = w / 520;
    const P = (i, j) => pts[j * (cols + 1) + i];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = P(i, j), b = P(i + 1, j), cc = P(i, j + 1), d = P(i + 1, j + 1);
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...d); ctx.lineTo(...cc); ctx.closePath();
      if ((i + j) % 2) { ctx.moveTo(...a); ctx.lineTo(...d); } else { ctx.moveTo(...b); ctx.lineTo(...cc); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'flow') {
    ctx.strokeStyle = accent; ctx.lineWidth = w / 300;
    for (let k = 0; k < 9; k++) {
      ctx.globalAlpha = 0.25 + (k % 3) * 0.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = h * (0.15 + k * 0.085) + Math.sin((x / w) * Math.PI * 2 + k * 0.6) * h * 0.035 + Math.sin((x / w) * Math.PI * 4) * h * 0.012;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Logo Jaked come texture (alpha), caricata una volta sola. */
let _logo;
export function logoImage() {
  if (_logo) return _logo;
  _logo = new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = 'media/brand/logo-white.png';
  });
  return _logo;
}

/** Texture per il logo stampato (decal): bianco o colorato su fondo trasparente, proporzioni originali. */
export async function logoDecalTexture(color = '#ffffff') {
  const im = await logoImage();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 312;
  const ctx = c.getContext('2d');
  if (im) {
    const r = Math.min(c.width / im.width, c.height / im.height) * 0.94;
    const dw = im.width * r, dh = im.height * r;
    ctx.drawImage(im, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color; ctx.fillRect(0, 0, c.width, c.height);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
