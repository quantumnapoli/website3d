// Dati delle cinque lattine e disegno delle etichette (texture canvas ad alta risoluzione).
// Le etichette sono ridisegnate da zero guardando le lattine italiane 2026; il marchio è il tracciato
// vettoriale di media/logo-coca-cola.svg, sempre scalato in modo uniforme (mai deformato).
import { THREE, isMobile } from './_shared/engine/core.js';

export const RED = '#e4000f', WHITE = '#ffffff', GOLD = '#d4b25c', CREAM = '#f6e3b8', LIME = '#93d500', BLACK = '#0b0a0a';

// bg: fondo della scena; water/deep: acqua; rib: onda sul fondo; tone: testata chiara o scura
export const VERSIONI = [
  { key: 'original', nome: 'Original Taste', righe: ['Original', 'Taste'], breve: 'Original',
    testo: "La Coca-Cola dal gusto originale. Lattina rossa, logo bianco e onda bianca.",
    bg: '#ffffff', water: '#e4000f', deep: '#7a0008', rib: '#e4000f', title: '#d8000e', ink: '#2a0c0e', tone: 'dark', pieces: 'ice' },
  { key: 'zero', nome: 'Zero Zuccheri', righe: ['Zero', 'Zuccheri'], breve: 'Zero',
    testo: "Coca-Cola senza zuccheri. Si riconosce dall'onda nera sulla lattina rossa.",
    bg: '#e4000f', water: '#43160f', deep: '#120302', rib: '#0b0a0a', title: '#ffffff', ink: '#ffffff', tone: 'light', pieces: 'ice' },
  { key: 'senza', nome: 'Senza Caffeina', righe: ['Senza', 'Caffeina'], breve: 'Senza caffeina',
    testo: "Coca-Cola senza caffeina. Lattina rossa, logo oro chiaro e onda bianca.",
    bg: '#edd49a', water: '#c9000d', deep: '#6a0006', rib: '#fff6df', title: '#b3000c', ink: '#3b1206', tone: 'dark', pieces: 'ice' },
  { key: 'zerozero', nome: 'Zero Zuccheri Zero Caffeina', righe: ['Zero Zuccheri', 'Zero Caffeina'], breve: 'Zero Zero', lungo: true,
    testo: "Coca-Cola senza zuccheri e senza caffeina. È la lattina nera, con il logo oro.",
    bg: '#0b0a0a', water: '#c39a42', deep: '#4a3209', rib: '#d4b25c', title: '#e6c878', ink: '#f7ecd2', tone: 'light', pieces: 'ice' },
  { key: 'lime', nome: 'Gusto Lime', righe: ['Gusto', 'Lime'], breve: 'Lime',
    testo: "Coca-Cola al gusto di lime. Lattina rossa con il collo verde e lo spicchio sull'etichetta.",
    bg: '#b9e04a', water: '#7fc70c', deep: '#2c6a00', rib: '#e4000f', title: '#b0000b', ink: '#1c3303', tone: 'dark', pieces: 'lime' },
];

// zona stampata della lattina (dal piede smussato al collo), in unità della scena
export const PY0 = 0.118, PY1 = 2.6;
const CIRC = Math.PI;                     // circonferenza con raggio 0.5
const LW = isMobile ? 1536 : 2560, LH = Math.round(LW * (PY1 - PY0) / CIRC);
const PX = LW / CIRC;                     // pixel per unità
const X = (gradi) => (gradi / 360 + 0.5) * LW;    // 0° = fronte
const Y = (y) => (PY1 - y) * PX;

let logo = null;                          // Path2D del marchio, 615.08 × 192.94
export const LOGO_W = 615.08, LOGO_H = 192.94;
export async function caricaLogo() {
  const svg = await (await fetch('media/logo-coca-cola.svg')).text();
  logo = new Path2D(svg.match(/\sd="([^"]+)"/)[1]);
}
// marchio centrato in (0,0), largo w pixel
export function disegnaLogo(g, w, colore) {
  const k = w / LOGO_W; g.save(); g.scale(k, k); g.translate(-LOGO_W / 2, -LOGO_H / 2); g.fillStyle = colore; g.fill(logo); g.restore();
}
function registrato(g, r, colore) {
  g.save(); g.strokeStyle = g.fillStyle = colore; g.lineWidth = r * 0.16; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.font = `700 ${r * 1.35}px Figtree, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R', 0, r * 0.08); g.restore();
}
// testo serif "morbido" come sulle lattine: Gloock un po' stretto, adattato alla lunghezza voluta
function serif(g, testo, corpo, colore, lung) {
  g.save(); g.font = `400 ${corpo}px Gloock, Georgia, serif`; g.fillStyle = colore; g.textBaseline = 'alphabetic';
  const w = g.measureText(testo).width; g.scale(lung ? lung / w : 0.88, 1); g.fillText(testo, 0, 0); g.restore();
}
// l'onda verticale (Dynamic Ribbon): larga ai capi, stretta a un terzo dall'alto
function onda(g, c, colore) {
  const p = (d, y) => [X(c + d), Y(y)];
  g.fillStyle = colore; g.beginPath();
  g.moveTo(...p(-3, PY1 + 0.02));
  g.bezierCurveTo(...p(0, 2.2), ...p(26, 1.98), ...p(34, 1.6));
  g.bezierCurveTo(...p(43, 1.15), ...p(24, 0.5), ...p(9, PY0 - 0.02));
  g.lineTo(...p(60, PY0 - 0.02));
  g.bezierCurveTo(...p(62, 0.6), ...p(50, 1.2), ...p(37, 1.62));
  g.bezierCurveTo(...p(27, 1.95), ...p(16, 2.2), ...p(16, PY1 + 0.02));
  g.closePath(); g.fill();
}
// spicchio di lime disegnato
function spicchio(g, r) {
  g.save(); g.rotate(-0.12);
  g.fillStyle = '#7cc400'; g.beginPath(); g.moveTo(-r * 0.55, -r * 0.85); g.bezierCurveTo(-r * 1.25, -r * 0.2, -r * 1.2, r * 0.95, -r * 0.35, r * 1.05); g.bezierCurveTo(r * 0.3, r * 1.12, r * 0.9, r * 0.8, r * 0.98, r * 0.35); g.closePath(); g.fill();
  g.rotate(0.62);
  const ell = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, -r * 0.12, r * a, r * b, 0, 0, 7); g.fill(); };
  ell(1.12, 0.84, '#a6e000'); ell(1.0, 0.73, '#ffffff'); ell(0.95, 0.69, '#8fd400');
  g.save(); g.translate(0, -r * 0.12); g.scale(1, 0.72);
  for (let i = 0; i < 8; i++) {
    g.save(); g.rotate(i * Math.PI / 4 + 0.2); g.fillStyle = i % 3 === 1 ? '#c5ee4e' : '#ffffff';
    g.beginPath(); g.moveTo(r * 0.16, 0); g.lineTo(r * 0.78, -r * 0.13); g.quadraticCurveTo(r * 0.88, 0, r * 0.78, r * 0.12); g.closePath(); g.fill(); g.restore();
  }
  g.restore(); g.restore();
}

export function etichetta(i) {
  const v = VERSIONI[i], c = document.createElement('canvas'); c.width = LW; c.height = LH;
  const g = c.getContext('2d');
  const base = v.key === 'zerozero' ? '#0a0909' : '#e10612';
  g.fillStyle = base; g.fillRect(0, 0, LW, LH);
  if (i <= 2) {
    // disegno verticale, ripetuto due volte sul giro come sulla lattina vera
    const col = i === 2 ? '#f3e0b2' : '#fff';
    for (const k of [0, 180, -180, -360]) {
      onda(g, k + 32, i === 1 ? '#0b0a0a' : '#fff');
      g.save(); g.translate(X(k - 45), Y(1.335)); g.rotate(-Math.PI / 2); disegnaLogo(g, 2.29 * PX, col); g.restore();
      g.save(); g.translate(X(k + 1), Y(2.4)); g.rotate(-Math.PI / 2); registrato(g, 0.026 * PX, col); g.restore();
      g.save();
      if (i === 0) {
        g.translate(X(k + 33), Y(1.0)); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.font = `600 ${0.077 * PX}px Figtree, Arial, sans-serif`;
        const t = 'ORIGINAL TASTE', sp = 0.0135 * PX, sx = 1.14; g.scale(sx, 1); let x = 0;
        for (const ch of t) { g.fillText(ch, x, 0); x += g.measureText(ch).width + sp; }
      } else {
        const L = i === 1 ? 1.4 : 1.47; g.translate(X(k + (i === 1 ? 32 : 36)), Y(1.37 - L / 2)); g.rotate(-Math.PI / 2);
        serif(g, i === 1 ? 'zero zuccheri' : 'senza caffeina', 0.245 * PX, i === 1 ? '#fff' : '#ffe7b0', L * PX);
      }
      g.restore();
    }
  } else {
    if (i === 4) { g.fillStyle = LIME; g.fillRect(0, 0, LW, Y(2.47)); }
    const col = i === 3 ? GOLD : '#fff';
    for (const k of [0, 360, -360]) {
      g.save(); g.translate(X(k + 23), Y(1.98)); disegnaLogo(g, 2.24 * PX, col); g.restore();
      if (i === 3) {
        const x = X(k - 36), w = 0.74 * PX;
        g.fillStyle = GOLD; g.fillRect(X(k - 38), Y(1.535), w + X(2) - X(-1.4), 0.128 * PX);
        g.save(); g.translate(x, Y(1.432)); serif(g, 'zero caffeina', 0.135 * PX, '#0a0909', w); g.restore();
        g.save(); g.translate(x, Y(1.302)); serif(g, 'zero zuccheri', 0.135 * PX, GOLD, w * 1.0); g.restore();
        g.save(); g.translate(x, Y(1.17)); serif(g, 'zero calorie', 0.135 * PX, GOLD, w * 0.9); g.restore();
      } else {
        g.save(); g.translate(X(k - 27), Y(1.44)); spicchio(g, 0.165 * PX); g.restore();
        g.save(); g.translate(X(k + 1), Y(1.395)); serif(g, 'gusto', 0.24 * PX, LIME); g.restore();
        g.save(); g.translate(X(k + 1), Y(1.135)); serif(g, 'lime', 0.24 * PX, LIME); g.restore();
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping; t.offset.x = 0.5;     // il centro del disegno guarda la camera
  return t;
}
