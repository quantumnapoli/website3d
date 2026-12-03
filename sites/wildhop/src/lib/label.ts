import * as THREE from 'three';
import { CAN, PRINT_H } from './canGeometry';
import { ALU, ICE, INK, type Flavour } from './flavours';

// Grafica del packaging generata interamente da codice su canvas 2D (nessuna immagine esterna).
// Ogni lattina ha due texture disegnate dalla stessa funzione:
//  - colore
//  - finiture (G = ruvidità, B = metallo): vernice opaca, vernice lucida a registro, alluminio a vista.
// Le quattro etichette condividono la stessa griglia; cambiano colori, nome e motivo sul retro.

const DISPLAY = '"Big Shoulders Display", "Arial Narrow", sans-serif';
const TEXT = '"Archivo Variable", "Helvetica Neue", Arial, sans-serif';

/** unità di progetto: l'altezza della stampa vale 1000 */
const HD = 1000;
const WD = (HD * 2 * Math.PI * CAN.R) / PRINT_H; // ≈ 1496
const FRONT = WD / 2;

type Ctx = CanvasRenderingContext2D;
type Finish = 'matte' | 'gloss' | 'foil';
type Fill = (color: string, finish?: Finish) => string;

export type LabelTextures = { map: THREE.CanvasTexture; finish: THREE.CanvasTexture };

const FINISH: Record<Finish, string> = {
  matte: 'rgb(0,150,0)', // ruvidità 0.59
  gloss: 'rgb(0,46,0)', // ruvidità 0.18
  foil: 'rgb(0,74,255)', // metallo, ruvidità 0.29
};

function track(ctx: Ctx, px: number) {
  (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

// ---------- motivi sul retro (origine al centro del retro) ----------

const MOTIFS: Record<Flavour['id'], (ctx: Ctx, f: Flavour, fill: Fill) => void> = {
  // sole tagliato da fasce orizzontali
  haze(ctx, f, fill) {
    ctx.fillStyle = fill(f.accent, 'gloss');
    ctx.beginPath();
    ctx.arc(0, 500, 292, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill(f.color, 'matte');
    for (let k = 0; k < 6; k++) ctx.fillRect(-330, 520 + k * 50, 660, 10 + k * 7);
    ctx.strokeStyle = fill(ALU, 'foil');
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 500, 326, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
  },
  // fiamme a zig-zag
  blaze(ctx, f, fill) {
    const cols: [string, Finish][] = [
      [f.accent, 'gloss'],
      [INK, 'gloss'],
      [ICE, 'matte'],
      [ALU, 'foil'],
    ];
    cols.forEach(([c, finish], k) => {
      const y = 262 + k * 158;
      ctx.strokeStyle = fill(c, finish);
      ctx.lineWidth = finish === 'foil' ? 16 : 56;
      ctx.lineJoin = 'miter';
      ctx.lineCap = 'butt';
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const x = -330 + i * 110;
        const yy = y + (i % 2 === 0 ? 46 : -46);
        if (i === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    });
  },
  // abeti: tre file di triangoli
  pine(ctx, f, fill) {
    const tri = (x: number, y: number, w: number, h: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x + w / 2, y);
      ctx.lineTo(x - w / 2, y);
      ctx.closePath();
      ctx.fill();
    };
    for (let r = 0; r < 3; r++) {
      const n = r % 2 === 0 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 172;
        const k = r * 4 + i;
        ctx.fillStyle = k === 5 ? fill(ALU, 'foil') : k % 3 === 1 ? fill(f.accent, 'matte') : fill(INK, 'gloss');
        tri(x, 360 + r * 222, 150, 186);
      }
    }
  },
  // falce di luna e stelle
  dusk(ctx, f, fill) {
    ctx.fillStyle = fill(f.accent, 'gloss');
    ctx.beginPath();
    ctx.arc(-30, 470, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill(f.color, 'matte');
    ctx.beginPath();
    ctx.arc(78, 400, 222, 0, Math.PI * 2);
    ctx.fill();
    const stars: [number, number, number, number][] = [
      [150, 300, 15, 0],
      [250, 470, 10, 1],
      [90, 440, 8, 2],
      [210, 640, 17, 0],
      [-250, 760, 12, 1],
      [-80, 820, 9, 0],
      [300, 230, 8, 2],
      [-300, 240, 11, 0],
      [60, 720, 12, 2],
    ];
    for (const [x, y, r, kind] of stars) {
      ctx.fillStyle = kind === 0 ? fill(INK, 'gloss') : kind === 1 ? fill(ICE, 'matte') : fill(ALU, 'foil');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};

// ---------- griglia comune ----------

/** Testo ripetuto lungo tutto il giro, senza giunta visibile. */
function ring(ctx: Ctx, text: string, y: number, size: number, color: string) {
  ctx.save();
  ctx.font = `700 ${size}px ${TEXT}`;
  track(ctx, size * 0.2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  const w = ctx.measureText(text).width;
  const n = Math.max(1, Math.round(WD / w));
  const step = WD / n;
  for (let k = -1; k <= n; k++) ctx.fillText(text, k * step, y, step);
  ctx.restore();
}

function paint(ctx: Ctx, f: Flavour, fill: Fill) {
  // fondo: vernice opaca nel colore del gusto, fino al collo
  ctx.fillStyle = fill(f.color, 'matte');
  ctx.fillRect(0, 0, WD, HD);

  // motivo sul retro (disegnato due volte perché avvolge la giunta)
  for (const ox of [0, WD]) {
    ctx.save();
    ctx.translate(ox, 0);
    MOTIFS[f.id](ctx, f, fill);
    ctx.restore();
  }

  // filetti di alluminio a vista: anello sotto la spalla e due montanti ai lati del fronte
  ctx.fillStyle = fill(ALU, 'foil');
  ctx.fillRect(0, 131, WD, 7);
  ctx.fillRect(FRONT - 312, 176, 5, 700);
  ctx.fillRect(FRONT + 307, 176, 5, 700);

  // fascia nera alla base con i dati, uguale su tutta la collezione
  ctx.fillStyle = fill(INK, 'matte');
  ctx.fillRect(0, 912, WD, 88);
  ring(ctx, `WILD HOP  ·  ${f.style.toUpperCase()}  ·  ${f.abv}% ABV  ·  440 ML  ·  `, 957, 27, fill(ICE, 'matte'));

  // ---- fronte: nome in verticale, numero, emblema, dati ----
  ctx.font = `900 200px ${DISPLAY}`;
  const len = 690; // lunghezza disponibile in verticale
  let size = (200 * len) / ctx.measureText(f.name).width;
  size = Math.min(size, 212 / 0.72); // l'occhio della lettera non supera 212 unità
  const cap = size * 0.72;
  const colW = 176; // colonna dei dati
  const gap = 34;
  const left = FRONT - (cap + gap + colW) / 2;

  ctx.save();
  ctx.translate(left + cap, 524);
  ctx.rotate(-Math.PI / 2);
  ctx.font = `900 ${size}px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = fill(INK, 'gloss');
  ctx.fillText(f.name, 0, 0);
  ctx.restore();

  const cx = left + cap + gap;
  // numero
  ctx.font = `900 150px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = fill(INK, 'gloss');
  ctx.fillText(f.num, cx - 4, 300);
  // marchio
  ctx.save();
  ctx.font = `900 46px ${DISPLAY}`;
  track(ctx, 1.5);
  ctx.fillStyle = fill(INK, 'matte');
  ctx.fillText('WILD HOP', cx, 372);
  ctx.restore();
  ctx.fillStyle = fill(f.accent, 'gloss');
  ctx.fillRect(cx, 392, colW - 24, 9);
  // emblema: cono di luppolo
  hop(ctx, cx + 62, 560, 150, fill(INK, 'gloss'), fill(f.color, 'matte'));
  // dati
  ctx.save();
  ctx.fillStyle = fill(INK, 'matte');
  ctx.textBaseline = 'alphabetic';
  const words = f.style.toUpperCase().split(' ');
  // lo stile va a capo per restare nella colonna
  const lines: string[] = [];
  let line = '';
  ctx.font = `800 25px ${TEXT}`;
  track(ctx, 2.6);
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > colW) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  lines.push(line);
  let y = 868 - (lines.length + 1) * 33;
  for (const l of lines) {
    ctx.fillText(l, cx, y);
    y += 33;
  }
  ctx.font = `600 22px ${TEXT}`;
  ctx.fillText(`${f.abv}% ABV`, cx, y + 2);
  ctx.fillText('440 ML', cx, y + 33);
  ctx.restore();
}

/** Cono di luppolo stilizzato: brattee sovrapposte. */
function hop(ctx: Ctx, cx: number, cy: number, s: number, color: string, line: string) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let r = 4; r >= 0; r--) {
    const y = -s * 0.42 + (r / 4) * s * 0.78;
    const w = s * (0.2 + 0.34 * Math.sin(((r + 0.6) / 5) * Math.PI));
    const h = s * 0.3;
    const n = r % 2 === 0 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * w * (n === 2 ? 0.95 : 0.8);
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.45);
      ctx.quadraticCurveTo(x + w * 0.55, y - h * 0.1, x, y + h * 0.62);
      ctx.quadraticCurveTo(x - w * 0.55, y - h * 0.1, x, y - h * 0.45);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = s * 0.03;
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Aspetta i font del brand: senza, il canvas disegnerebbe con il fallback. */
export async function loadLabelFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`900 100px ${DISPLAY}`, 'WILD HOP 0123'),
    document.fonts.load(`700 30px ${TEXT}`, 'ABV'),
  ]).catch(() => undefined);
}

export function buildLabelTextures(f: Flavour, width: number, anisotropy: number): LabelTextures {
  const make = (w: number, mode: 'color' | 'finish') => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = Math.round((w * HD) / WD);
    const ctx = c.getContext('2d')!;
    ctx.scale(c.width / WD, c.height / HD);
    const fill: Fill = mode === 'color' ? (color) => color : (_color, finish = 'matte') => FINISH[finish];
    paint(ctx, f, fill);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = mode === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = anisotropy;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  };
  return { map: make(width, 'color'), finish: make(width / 2, 'finish') };
}

// Le etichette si disegnano una volta sola per pagina: la scena dell'esperienza e la scheda prodotto
// (due canvas WebGL distinti) usano le stesse texture, ognuno ne carica la propria copia sulla GPU.
const cache = new Map<string, LabelTextures>();

export function getLabelTextures(f: Flavour, width: number, anisotropy: number): LabelTextures {
  const key = `${f.id}:${width}`;
  let t = cache.get(key);
  if (!t) {
    t = buildLabelTextures(f, width, anisotropy);
    cache.set(key, t);
  }
  return t;
}
