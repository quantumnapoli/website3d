// BRINA — grafica dell'etichetta, disegnata su canvas.
// La stessa funzione serve al modello 3D (texture) e all'apertura (l'etichetta proiettata come la vede la camera),
// così il passaggio dal disegno del caricamento al modello è uno stacco in asse.
// Coordinate del disegno: x lungo l'asse della bottiglia (0 = lato del fondo, W = lato del collo), y attorno al vetro.
// L'etichetta si legge con la bottiglia sdraiata e il collo a destra: è fatta per stare in frigo così.

export const INK = '#14110f', PAPER = '#efe6d6', SUN = '#f39a1e';
export const R = 0.124;                                   // raggio esterno del corpo (lunghezza bottiglia = 1)
export const LABEL = { y: -0.155, h: 0.37, arc: 150, r: R + 0.0022 };
export const BACK = { y: -0.165, h: 0.2, arc: 80 };
export const PX = 3800;                                   // pixel per unità

const DISPLAY = '"Big Shoulders Display", "Arial Narrow", Impact, sans-serif';
const SERIF = '"Instrument Serif", Georgia, serif';

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// grana della carta: fibre corte e puntini, seme fisso
function grain(g, W, H, seed, alpha = 1) {
  const r = rnd(seed);
  g.save();
  for (let i = 0; i < (W * H) / 900; i++) {
    const x = r() * W, y = r() * H, l = 2 + r() * 9, a = r() * Math.PI;
    g.strokeStyle = r() < 0.5 ? `rgba(120,96,60,${0.05 * alpha})` : `rgba(255,255,255,${0.1 * alpha})`;
    g.lineWidth = 0.6 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}

function spaced(g, text, x, y, track) {
  // testo spaziato centrato su x
  const chars = [...text];
  const w = chars.reduce((s, c) => s + g.measureText(c).width, 0) + track * (chars.length - 1);
  let cx = x - w / 2;
  for (const c of chars) { g.fillText(c, cx, y); cx += g.measureText(c).width + track; }
}

export function labelSize() {
  const W = Math.round(LABEL.h * PX);
  const H = Math.round(((LABEL.arc * Math.PI) / 180) * LABEL.r * PX);
  return { W, H };
}

/** Etichetta frontale. sunK: 0 = sole sotto l'orizzonte, 1 = sole alto (posa finale). mode: 'color' | 'rough' */
export function drawLabel(g, W, H, { sunK = 1, mode = 'color' } = {}) {
  const hz = 0.665 * H;                                    // orizzonte
  const sr = 0.31 * H;                                    // raggio del sole
  const sy = hz + (1 - sunK) * (sr + 0.06 * H);
  const rough = mode === 'rough';
  // canale G = ruvidità, canale B = metallo (convenzione di Three.js)
  const C = rough
    ? { paper: 'rgb(0,215,0)', ink: 'rgb(0,170,0)', sun: 'rgb(0,85,0)' }
    : { paper: PAPER, ink: INK, sun: SUN };
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  if (!rough) grain(g, W, H, 7);

  // sole a lamina: metà sopra l'orizzonte
  g.save();
  g.beginPath(); g.rect(0, 0, W, hz); g.clip();
  g.fillStyle = C.sun; g.beginPath(); g.arc(W / 2, sy, sr, 0, Math.PI * 2); g.fill();
  if (!rough) {
    // riflesso della lamina: una banda più chiara
    const lg = g.createLinearGradient(W / 2 - sr, sy - sr, W / 2 + sr, sy + sr);
    lg.addColorStop(0, 'rgba(255,220,150,.35)'); lg.addColorStop(0.45, 'rgba(255,220,150,0)'); lg.addColorStop(1, 'rgba(120,50,0,.18)');
    g.fillStyle = lg; g.beginPath(); g.arc(W / 2, sy, sr, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  g.fillStyle = C.ink; g.strokeStyle = C.ink;
  // orizzonte
  g.fillRect(0.07 * W, hz - 0.004 * H, 0.86 * W, 0.008 * H);
  // cornice: due filetti a ogni estremità
  for (const x of [0.035, 0.965]) {
    g.fillRect(x * W - 0.004 * H, 0.06 * H, 0.008 * H, 0.88 * H);
    g.fillRect(x * W + (x < 0.5 ? 0.014 : -0.016) * H, 0.06 * H, 0.0025 * H, 0.88 * H);
  }
  // nome
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = `900 ${Math.round(0.3 * H)}px ${DISPLAY}`;
  spaced(g, 'BRINA', W / 2, 0.5 * H, 0.012 * H);
  // righe piccole
  g.font = `700 ${Math.round(0.05 * H)}px ${DISPLAY}`;
  spaced(g, 'TÈ NERO FRIZZANTE', W / 2, 0.2 * H, 0.012 * H);
  g.font = `italic 400 ${Math.round(0.064 * H)}px ${SERIF}`;
  spaced(g, 'con arancia amara e ginepro', W / 2, 0.76 * H, 0);
  g.font = `700 ${Math.round(0.045 * H)}px ${DISPLAY}`;
  spaced(g, '33 CL  ·  0,0% ALCOL  ·  SI TIENE SDRAIATA', W / 2, 0.86 * H, 0.01 * H);
}

/** Retro: la lista corta. */
export function drawBack(g, W, H) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  grain(g, W, H, 11);
  g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = `700 ${Math.round(0.075 * H)}px ${DISPLAY}`;
  spaced(g, 'LA LISTA CORTA', W / 2, 0.2 * H, 0.012 * H);
  g.fillRect(0.12 * W, 0.25 * H, 0.76 * W, 0.006 * H);
  g.font = `400 ${Math.round(0.11 * H)}px ${SERIF}`;
  ['Tè nero', 'Arancia amara', 'Ginepro'].forEach((t, i) => spaced(g, t, W / 2, (0.4 + i * 0.13) * H, 0));
  g.fillRect(0.12 * W, 0.71 * H, 0.76 * W, 0.006 * H);
  g.font = `700 ${Math.round(0.06 * H)}px ${DISPLAY}`;
  spaced(g, 'IN FRIGO, SDRAIATA · 4 °C', W / 2, 0.82 * H, 0.008 * H);
  g.fillStyle = SUN;
  g.beginPath(); g.arc(W / 2, 0.93 * H, 0.04 * H, Math.PI, 0); g.fill();
}

/** Sopra il tappo: sole che sorge su fondo arancio, stampato sul metallo. */
export function drawCap(g, S) {
  g.fillStyle = '#d9cbb4'; g.fillRect(0, 0, S, S);
  g.fillStyle = SUN; g.beginPath(); g.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAPER;
  g.save(); g.beginPath(); g.rect(0, 0, S, S * 0.56); g.clip();
  g.beginPath(); g.arc(S / 2, S * 0.56, S * 0.17, 0, Math.PI * 2); g.fill(); g.restore();
  g.fillRect(S * 0.24, S * 0.56, S * 0.52, S * 0.025);
  g.strokeStyle = '#8a5a16'; g.lineWidth = S * 0.012;
  g.beginPath(); g.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2); g.stroke();
}

/** Canvas dell'etichetta (per la texture e per l'apertura). */
export function labelCanvas(opts) {
  const { W, H } = labelSize();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  drawLabel(c.getContext('2d'), W, H, opts);
  return c;
}

/**
 * Disegna l'etichetta come la proietta la camera 3D (bottiglia sdraiata, collo a destra, etichetta verso chi guarda).
 * cam: { D, H } distanza e altezza visibile della camera; len: lunghezza della bottiglia in px; cx, cy: centro dell'etichetta.
 */
export function drawProjected(ctx, src, { vw, vh, len, cx, cy, D, Hv }) {
  const u = Hv / vh;                                      // unità di scena per pixel sul piano z = 0
  const s = len * u;                                      // scala della bottiglia
  const r = LABEL.r * s;
  const arc = (LABEL.arc * Math.PI) / 180;
  const N = 220;
  const sh = src.height, sw = src.width;
  for (let i = 0; i < N; i++) {
    const t0 = -arc / 2 + (arc * i) / N, t1 = -arc / 2 + (arc * (i + 1)) / N, tm = (t0 + t1) / 2;
    const m = (t) => D / (D - r * Math.cos(t));
    const y0 = cy + (r * Math.sin(t0) * m(t0)) / u, y1 = cy + (r * Math.sin(t1) * m(t1)) / u;
    const half = ((LABEL.h / 2) * s * m(tm)) / u;
    ctx.drawImage(src, 0, (i / N) * sh, sw, sh / N + 0.5, cx - half, y0, half * 2, y1 - y0 + 0.6);
    // luce: chiaro sulla fascia centrale, ombra verso i bordi che girano via
    const c = Math.cos(tm), lit = 0.55 + 0.45 * Math.max(0, Math.cos(tm + 0.35));
    ctx.fillStyle = `rgba(20,17,15,${((1 - lit) * 0.9 + (1 - c) * 0.25).toFixed(3)})`;
    ctx.fillRect(cx - half, y0, half * 2, y1 - y0 + 0.6);
  }
}
