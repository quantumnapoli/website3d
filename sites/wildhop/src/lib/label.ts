import * as THREE from 'three';
import { CAN, PRINT_H } from './canGeometry';

// Grafica del packaging generata interamente da codice su canvas 2D (nessuna immagine esterna).
// Tre livelli: base (colori del brand), logo (compare per ultimo) e maschera delle finiture
// (R = lamina metallica della base, G = vernice lucida a registro, B = lamina del logo).

const C = {
  carbon: '#101010',
  yellow: '#FFD600',
  orange: '#FF6A00',
  gold: '#E8A317',
  ice: '#F5F5F0',
};
const DISPLAY = '"Big Shoulders Display", "Arial Narrow", sans-serif';
const TEXT = '"Archivo Variable", "Helvetica Neue", Arial, sans-serif';

export type LabelTextures = { base: THREE.CanvasTexture; logo: THREE.CanvasTexture; mask: THREE.CanvasTexture };

type Ctx = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Disegna il testo scalato per occupare esattamente `width`. Ritorna l'altezza del maiuscolo. */
function fitText(ctx: Ctx, text: string, cx: number, baseline: number, width: number, weight = 900, family = DISPLAY) {
  ctx.font = `${weight} 200px ${family}`;
  const m = ctx.measureText(text);
  const size = (200 * width) / m.width;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, cx, baseline);
  return size * 0.72;
}

/** Cono di luppolo stilizzato: brattee sovrapposte a spina di pesce. */
function hopGlyph(ctx: Ctx, cx: number, cy: number, s: number, mode: 'fill' | 'mono', color = C.gold, accent = C.orange) {
  ctx.save();
  ctx.translate(cx, cy);
  const rows = 5;
  for (let r = rows - 1; r >= 0; r--) {
    const y = -s * 0.42 + (r / (rows - 1)) * s * 0.78;
    const w = s * (0.2 + 0.34 * Math.sin(((r + 0.6) / rows) * Math.PI));
    const h = s * 0.3;
    const n = r % 2 === 0 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * w * (n === 2 ? 0.95 : 0.8);
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.45);
      ctx.quadraticCurveTo(x + w * 0.55, y - h * 0.1, x, y + h * 0.62);
      ctx.quadraticCurveTo(x - w * 0.55, y - h * 0.1, x, y - h * 0.45);
      ctx.closePath();
      ctx.fillStyle = mode === 'mono' ? color : (r + i) % 2 === 0 ? color : accent;
      ctx.fill();
      ctx.lineWidth = s * 0.018;
      ctx.strokeStyle = mode === 'mono' ? 'rgba(0,0,0,0.9)' : C.carbon;
      ctx.stroke();
    }
  }
  // picciolo
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.5);
  ctx.quadraticCurveTo(s * 0.04, -s * 0.66, s * 0.16, -s * 0.7);
  ctx.lineWidth = s * 0.05;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}

function ringText(ctx: Ctx, text: string, y: number, size: number, W: number, color: string, weight = 700, spacing = 0.22) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${TEXT}`;
  ctx.letterSpacing = `${size * spacing}px`;
  ctx.fontStretch = 'expanded';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const w = ctx.measureText(text).width;
  const n = Math.max(1, Math.round(W / w));
  const step = W / n;
  ctx.scale(step / w, 1);
  for (let i = 0; i < n; i++) ctx.fillText(text, i * w, y);
  ctx.restore();
}

export async function buildLabelTextures(width: number, anisotropy: number): Promise<LabelTextures> {
  // i font devono essere pronti prima di disegnare sul canvas
  if (document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`900 120px ${DISPLAY}`, 'WILD HOP'),
      document.fonts.load(`700 40px ${TEXT}`, 'BREAK THE ORDINARY'),
    ]).catch(() => undefined);
  }

  const W = width;
  const H = Math.round((W * PRINT_H) / (2 * Math.PI * CAN.R));
  const u = W / 3072; // unità di disegno riferita alla larghezza di progetto

  const baseC = makeCanvas(W, H);
  const logoC = makeCanvas(W, H);
  const maskC = makeCanvas(W / 2, Math.round(H / 2));
  const base = baseC.getContext('2d')!;
  const logo = logoC.getContext('2d')!;
  const mask = maskC.getContext('2d')!;
  mask.scale(0.5, 0.5);
  mask.fillStyle = '#000';
  mask.fillRect(0, 0, W, H);
  mask.globalCompositeOperation = 'lighter';

  // ---- BASE: nero carbone -------------------------------------------------------------
  base.fillStyle = C.carbon;
  base.fillRect(0, 0, W, H);

  // trama di luppoli tono su tono, visibile solo nei riflessi (vernice lucida a registro)
  const cell = 150 * u;
  for (let row = 0; row * cell * 0.86 < H * 0.8; row++) {
    for (let col = 0; col * cell < W; col++) {
      const x = col * cell + (row % 2 ? cell / 2 : 0);
      const y = H * 0.07 + row * cell * 0.86;
      if (Math.abs(x - W / 2) < 560 * u) continue; // spazio per il logo
      hopGlyph(mask, x, y, 62 * u, 'mono', '#00ff00');
    }
  }

  // lettering verticale gigante sul retro (contorno in lamina oro)
  for (const drawTo of [base, mask] as Ctx[]) {
    for (const cx of [0, W]) {
      drawTo.save();
      drawTo.translate(cx, H * 0.47);
      drawTo.rotate(-Math.PI / 2);
      drawTo.font = `900 ${560 * u}px ${DISPLAY}`;
      drawTo.textAlign = 'center';
      drawTo.textBaseline = 'middle';
      drawTo.lineJoin = 'round';
      drawTo.lineWidth = 9 * u;
      drawTo.strokeStyle = drawTo === mask ? '#ff0000' : C.gold;
      drawTo.strokeText('WILD HOP', 0, 22 * u);
      drawTo.restore();
    }
  }

  // filetto e microtesto in lamina sotto il collo
  const topY = H * 0.045;
  for (const drawTo of [base, mask] as Ctx[]) {
    const foil = drawTo === mask ? '#ff0000' : C.gold;
    drawTo.fillStyle = foil;
    drawTo.fillRect(0, topY - 3 * u, W, 6 * u);
    ringText(drawTo, 'WILD HOP®  ·  CRAFTED FOR THE BOLD  ·  ', topY + 34 * u, 24 * u, W, foil, 700, 0.3);
  }

  // fascia inferiore: giallo elettrico -> arancione, con barre diagonali e testo in nero
  const bandY = H * 0.845;
  const bandH = H * 0.105;
  const grad = base.createLinearGradient(0, 0, W, 0);
  for (let i = 0; i <= 8; i++) grad.addColorStop(i / 8, i % 2 === 0 ? C.yellow : C.orange);
  base.fillStyle = grad;
  base.fillRect(0, bandY, W, bandH);
  base.save();
  base.beginPath();
  base.rect(0, bandY, W, bandH);
  base.clip();
  base.fillStyle = C.carbon;
  const stripe = 30 * u;
  for (let x = -bandH; x < W + bandH; x += stripe * 2) {
    // barre solo nel terzo inferiore della fascia
    base.beginPath();
    base.moveTo(x, bandY + bandH);
    base.lineTo(x + stripe, bandY + bandH);
    base.lineTo(x + stripe + bandH * 0.3, bandY + bandH * 0.7);
    base.lineTo(x + bandH * 0.3, bandY + bandH * 0.7);
    base.closePath();
    base.fill();
  }
  base.restore();
  ringText(base, 'CRAFT BEER / EST. 2026  —  BREAK THE ORDINARY.  —  ', bandY + bandH * 0.36, 50 * u, W, C.carbon, 800, 0.16);
  base.fillStyle = C.orange;
  base.fillRect(0, bandY - 14 * u, W, 5 * u);
  base.fillRect(0, bandY + bandH + 9 * u, W, 5 * u);

  // ---- LOGO: emblema, WILD HOP, claim -------------------------------------------------
  const cx = W / 2;
  const logoW = 800 * u;
  hopGlyph(logo, cx, H * 0.2, 250 * u, 'fill');
  hopGlyph(mask, cx, H * 0.2, 250 * u, 'mono', '#0000ff');

  logo.fillStyle = C.yellow;
  const y1 = H * 0.5;
  const cap1 = fitText(logo, 'WILD', cx, y1, logoW);
  const y2 = y1 + cap1 * 0.16;
  // barra obliqua arancione: l'energia che taglia il marchio
  logo.save();
  logo.fillStyle = C.orange;
  logo.beginPath();
  logo.moveTo(cx - logoW / 2, y2 + 26 * u);
  logo.lineTo(cx + logoW / 2, y2 - 6 * u);
  logo.lineTo(cx + logoW / 2, y2 + 20 * u);
  logo.lineTo(cx - logoW / 2, y2 + 52 * u);
  logo.closePath();
  logo.fill();
  logo.restore();
  logo.fillStyle = C.yellow;
  // HOP alla stessa larghezza: tre lettere, quindi più alte e dominanti
  logo.font = `900 200px ${DISPLAY}`;
  const hopSize = (200 * logoW) / logo.measureText('HOP').width;
  const hopCap = hopSize * 0.72;
  const y3 = y2 + 52 * u + 34 * u + hopCap;
  fitText(logo, 'HOP', cx, y3, logoW);

  // claim
  logo.save();
  logo.font = `700 ${40 * u}px ${TEXT}`;
  logo.letterSpacing = `${13 * u}px`;
  logo.fontStretch = 'expanded';
  logo.textAlign = 'center';
  logo.textBaseline = 'top';
  logo.fillStyle = C.ice;
  logo.fillText('BREAK THE ORDINARY.', cx + 6 * u, y3 + 46 * u);
  logo.restore();
  for (const drawTo of [logo, mask] as Ctx[]) {
    drawTo.fillStyle = drawTo === mask ? '#0000ff' : C.gold;
    drawTo.fillRect(cx - logoW / 2, y3 + 112 * u, logoW, 4 * u);
  }

  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = anisotropy;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  };
  return { base: tex(baseC, true), logo: tex(logoC, true), mask: tex(maskC, false) };
}
