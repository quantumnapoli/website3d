// Le bottiglie di marca del bar: quelle che servono per gli otto cocktail del menu (Gin Mare, Martini Rosso, Campari,
// Aperol, Jack Daniel's, Bacardí, Patrón, Cointreau, Absolut, Kahlúa, Mionetto, St-Germain e la tonica Fever-Tree).
// Ogni bottiglia ha il suo profilo (tonda, quadrata, sfaccettata), il vetro col suo colore, il liquido al suo livello,
// il tappo giusto (a vite, sughero, sfera, capsula) e l'etichetta disegnata in canvas: niente immagini scaricate,
// così da vicino resta nitida a ogni risoluzione. Le stesse parti servono alle bottiglie "di servizio" (mesh singole
// che il barman prende) e a quelle in vetrina, istanziate a centinaia con pochi draw call.
import * as THREE from 'three';
import { DETAIL, canvasTex, sph, cyl } from '../clay.js';

const SERIF = 'Georgia, "Times New Roman", "Liberation Serif", "Noto Serif", serif';
const SANS = 'Fustat, "Helvetica Neue", Arial, sans-serif';
const DECO = 'Gatega, Fustat, "Helvetica Neue", Arial, sans-serif';
const PXM = () => (DETAIL.k < 1 ? 2800 : 6200); // pixel per metro delle etichette

/* ============================ geometria ============================ */
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// profilo di una bottiglia: fondo smussato, corpo, spalla (tonda, a cono o stretta), collo e labbro
function P({ r, h, sh, nr, nh, base = 0.007, shoulder = 'round', lip = 0.0022, r0 = r, bulge = 0 }) {
  const p = [[0, 0], [r0 - base, 0], [r0 - base * 0.35, base * 0.18], [r0, base]];
  const n = 6;
  for (let i = 1; i <= n; i++) { const t = i / n; p.push([r0 + (r - r0) * t + Math.sin(Math.PI * t) * bulge, base + (h - base) * t]); }
  const m = 10;
  for (let i = 1; i <= m; i++) {
    const t = i / m;
    let e;
    if (shoulder === 'cone') e = t < 0.15 ? (t / 0.15) ** 2 * 0.15 : t;
    else if (shoulder === 'tight') e = 1 - (1 - t) ** 3;
    else if (shoulder === 'long') e = 0.5 - 0.5 * Math.cos(Math.PI * t ** 0.8);
    else e = 0.5 - 0.5 * Math.cos(Math.PI * t);
    p.push([r + (nr - r) * e, h + sh * t]);
  }
  const top = h + sh + nh;
  p.push([nr, top - 0.012], [nr + lip, top - 0.009], [nr + lip, top - 0.002], [nr * 0.8, top], [0, top]);
  p.fillTo = h + sh; // altezza utile per il livello del liquido (corpo + spalla)
  return p;
}
const topOf = (p) => p[p.length - 1][1];
const rAt = (p, y) => {
  for (let i = 1; i < p.length; i++) if (p[i][1] >= y && p[i - 1][1] <= y && p[i][1] > p[i - 1][1]) { const k = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k; }
  return p[p.length - 2][0];
};

// solido di rivoluzione con la sezione a superellisse: sq 0 tonda, 1 quadrata con gli spigoli arrotondati (si
// arrotonda da sola verso il collo); flutes: scanalature verticali. u = 0,5 è il fronte (+z), la cucitura sta dietro.
function revolve(prof, { sq = 0, flutes = 0, fk = 0, seg = 48, sx = 1 } = {}) {
  const N = Math.max(8, Math.ceil(seg / 8) * 8);
  const rMax = Math.max(...prof.map((q) => q[0]));
  const yTop = topOf(prof) || 1;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < prof.length; i++) {
    const [r, y] = prof[i];
    const k = sq * sstep(0.5, 0.85, r / rMax);
    const e = 2 + k * 10;
    for (let j = 0; j <= N; j++) {
      const a = (j / N - 0.5) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      let rr = r * (e === 2 ? 1 : Math.pow(Math.abs(c) ** e + Math.abs(s) ** e, -1 / e));
      if (flutes) rr *= 1 + fk * Math.cos(a * flutes) * sstep(0.4, 0.8, r / rMax);
      pos.push(rr * s * sx, y, rr * c);
      uv.push(j / N, y / yTop);
    }
  }
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = i * (N + 1) + j, b = a + N + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // la cucitura: stessa normale ai due capi
  const nor = g.attributes.normal;
  for (let i = 0; i < prof.length; i++) {
    const a = i * (N + 1), b = a + N;
    const v = new THREE.Vector3().fromBufferAttribute(nor, a).add(new THREE.Vector3().fromBufferAttribute(nor, b)).normalize();
    nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}
// il profilo ristretto (liquido) e tagliato all'altezza top
function inset(p, d, top) {
  const q = [];
  for (let i = 0; i < p.length; i++) {
    const [r, y] = p[i];
    if (y > top) { const [r0, y0] = p[i - 1]; const k = (top - y0) / (y - y0 || 1); q.push([Math.max(0, r0 + (r - r0) * k - d), top]); break; }
    q.push([Math.max(0, r - d), Math.max(d * 1.2, y)]);
  }
  q.push([0, q[q.length - 1][1]]);
  return q;
}
// una fascia del profilo tra y0 e y1, allargata di g (capsule, collarini, etichette sul collo)
function band(p, y0, y1, g = 0.0012, close = false) {
  const q = [[rAt(p, y0) + g, y0]];
  for (const [r, y] of p) if (y > y0 && y < y1) q.push([r + g, y]);
  q.push([rAt(p, y1) + g, y1]);
  if (close) q.push([Math.max(0.002, rAt(p, y1) * 0.6), y1 + 0.002], [0, y1 + 0.002]);
  return q;
}
// etichetta avvolta su un corpo tondo: segmento di cilindro aperto, centrato sul fronte
function wrapGeo(R, h, ang, y) {
  return new THREE.CylinderGeometry(R, R, h, Math.max(12, Math.round(28 * DETAIL.k)), 1, true, -ang / 2, ang).translate(0, y, 0);
}

/* ============================ disegno delle etichette ============================ */
// testo con spaziatura manuale (tracking in em), contorno opzionale sotto il riempimento, larghezza massima
function T(ctx, s, x, y, o = {}) {
  const { size = 60, weight = 400, family = SERIF, color = '#000', align = 'center', track = 0, italic = false, stroke = null, sw = 0, maxW = 0 } = o;
  let fs = size;
  const set = () => { ctx.font = `${italic ? 'italic ' : ''}${weight} ${fs}px ${family}`; };
  set();
  const chars = [...s];
  const wOf = () => (track ? chars.reduce((w, ch) => w + ctx.measureText(ch).width, 0) + track * fs * (chars.length - 1) : ctx.measureText(s).width);
  let w = wOf();
  if (maxW && w > maxW) { fs *= maxW / w; set(); w = wOf(); }
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const pass = (fn) => {
    if (!track) { fn(s, x0); return; }
    let cx = x0;
    for (const ch of chars) { fn(ch, cx); cx += ctx.measureText(ch).width + track * fs; }
  };
  if (stroke) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; pass((c, cx) => ctx.strokeText(c, cx, y)); }
  ctx.fillStyle = color; pass((c, cx) => ctx.fillText(c, cx, y));
  return w;
}
// testo ad arco (sopra il centro cx, cy, raggio r)
function arcT(ctx, s, cx, cy, r, o = {}) {
  const { size = 60, weight = 400, family = SERIF, color = '#000', track = 0.02, stroke = null, sw = 0 } = o;
  ctx.font = `${weight} ${size}px ${family}`;
  const chars = [...s];
  const ws = chars.map((ch) => ctx.measureText(ch).width + track * size);
  const tot = ws.reduce((a, b) => a + b, 0) - track * size;
  let a = -Math.PI / 2 - tot / r / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  chars.forEach((ch, i) => {
    const am = a + (ws[i] - track * size) / 2 / r;
    ctx.save(); ctx.translate(cx + Math.cos(am) * r, cy + Math.sin(am) * r); ctx.rotate(am + Math.PI / 2);
    if (stroke) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(ch, 0, 0); }
    ctx.fillStyle = color; ctx.fillText(ch, 0, 0);
    ctx.restore();
    a += ws[i] / r;
  });
}
// texture di un'etichetta larga wm × hm metri: si disegna in un riquadro largo 1000 unità
function labelTex(wm, hm, draw, { alpha = false } = {}) {
  const px = PXM();
  const w = Math.max(64, Math.min(1024, Math.round((wm * px) / 8) * 8));
  const h = Math.max(64, Math.min(1024, Math.round((hm * px) / 8) * 8));
  const H = (1000 * hm) / wm;
  return canvasTex(w, h, (ctx) => {
    ctx.scale(w / 1000, h / H);
    if (!alpha) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1000, H); }
    draw(ctx, 1000, H);
  }, { aniso: 8 });
}
// carta con un velo di grana: l'etichetta non sembra un adesivo di plastica
function paper(ctx, W, H, col, seed = 1) {
  ctx.fillStyle = col; ctx.fillRect(0, 0, W, H);
  let s = seed * 9301;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 900; i++) { ctx.fillStyle = R() > 0.5 ? '#000' : '#fff'; ctx.fillRect(R() * W, R() * H, 2 + R() * 3, 1 + R() * 2); }
  ctx.globalAlpha = 1;
}
const frame = (ctx, x, y, w, h, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); };
// ricciolo da filigrana: spirale con la coda
function curl(ctx, x, y, s, dir = 1, flip = 1) {
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = t * Math.PI * 3.2, r = s * (1 - t * 0.85);
    const px = x + Math.cos(a) * r * dir, py = y + Math.sin(a) * r * flip;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
}

const LBL = {
  /* ---- Jack Daniel's: l'etichetta nera quadrata, come quella che ci ha mandato il committente ---- */
  jack(ctx, W, H) {
    ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#f4f1ea'; ctx.fillStyle = '#f4f1ea';
    frame(ctx, 26, 26, W - 52, H - 52, '#f4f1ea', 6);
    frame(ctx, 44, 44, W - 88, H - 88, '#f4f1ea', 2);
    // riccioli agli angoli e ai fianchi
    ctx.lineWidth = 3.2;
    for (const [x, y, dx, dy] of [[90, 90, 1, 1], [W - 90, 90, -1, 1], [90, H - 90, 1, -1], [W - 90, H - 90, -1, -1]]) {
      curl(ctx, x, y, 28, dx, dy); curl(ctx, x + dx * 50, y + dy * 12, 14, -dx, dy);
      ctx.beginPath(); ctx.moveTo(x + dx * 20, y - dy * 30); ctx.bezierCurveTo(x + dx * 120, y - dy * 40, x + dx * 160, y + dy * 10, x + dx * 230, y - dy * 26); ctx.stroke();
    }
    for (const [x, d] of [[78, 1], [W - 78, -1]]) {
      ctx.beginPath(); ctx.moveTo(x, H * 0.5 - 22); ctx.lineTo(x + d * 16, H * 0.5); ctx.lineTo(x, H * 0.5 + 22); ctx.lineTo(x - d * 16, H * 0.5); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, H * 0.32); ctx.bezierCurveTo(x + d * 30, H * 0.38, x - d * 20, H * 0.44, x, H * 0.47); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, H * 0.53); ctx.bezierCurveTo(x - d * 20, H * 0.57, x + d * 30, H * 0.63, x, H * 0.7); ctx.stroke();
    }
    // JACK DANIEL'S ad arco
    arcT(ctx, "JACK DANIEL'S", W / 2, 640, 500, { size: 112, weight: 700, family: SERIF, color: '#f4f1ea', track: 0.01 });
    // l'ovale con Old No.7 Brand e le volute ai lati
    const cy = 455;
    ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(W / 2, cy, 205, 120, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(W / 2, cy, 222, 136, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 18; i++) { const a = -Math.PI * 0.86 + (i / 17) * Math.PI * 0.72; ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * 250, cy + Math.sin(a) * 158, 7, 0, Math.PI * 2); ctx.stroke(); }
    ctx.lineWidth = 3;
    for (const d of [-1, 1]) {
      for (let k = 0; k < 3; k++) curl(ctx, W / 2 + d * (262 + k * 34), cy - 40 + k * 40, 22 - k * 4, -d, k % 2 ? -1 : 1);
      ctx.beginPath(); ctx.moveTo(W / 2 + d * 228, cy + 60); ctx.bezierCurveTo(W / 2 + d * 300, cy + 120, W / 2 + d * 360, cy + 40, W / 2 + d * 380, cy - 60); ctx.stroke();
    }
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(W / 2 - 150, cy + 4, 6, 0, 7); ctx.arc(W / 2 + 150, cy + 4, 6, 0, 7); ctx.fill();
    T(ctx, 'Old', W / 2, cy - 22, { size: 82, weight: 700, family: SERIF, color: '#f4f1ea' });
    T(ctx, 'No.7', W / 2, cy + 64, { size: 104, weight: 700, family: SERIF, color: '#f4f1ea' });
    T(ctx, 'BRAND', W / 2, cy + 108, { size: 36, weight: 700, family: SERIF, color: '#f4f1ea', track: 0.12 });
    T(ctx, 'Tennessee', W / 2, 760, { size: 128, italic: true, weight: 400, family: SERIF, color: '#f4f1ea' });
    T(ctx, 'WHISKEY', W / 2, 915, { size: 120, weight: 700, family: SERIF, color: '#f4f1ea', track: 0.04, maxW: 640 });
  },
  jackNeck(ctx, W, H) {
    ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, H * 0.12, W, 3); ctx.fillRect(0, H * 0.86, W, 3);
    T(ctx, 'Old No.7', W * 0.5, H * 0.66, { size: H * 0.5, weight: 700, family: SERIF, color: '#f4f1ea', maxW: W * 0.3 });
  },
  /* ---- Gin Mare: carta chiara, ramo d'ulivo, lettere sottili blu ---- */
  ginmare(ctx, W, H) {
    paper(ctx, W, H, '#f2eee4', 3);
    frame(ctx, 30, 30, W - 60, H - 60, '#1e3d5c', 3);
    frame(ctx, 42, 42, W - 84, H - 84, '#1e3d5c', 1);
    // ramo d'ulivo
    ctx.strokeStyle = '#5f6b3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W / 2 - 170, H * 0.27); ctx.quadraticCurveTo(W / 2, H * 0.16, W / 2 + 170, H * 0.25); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = W / 2 - 160 + t * 320, y = H * 0.27 - Math.sin(Math.PI * t) * H * 0.075;
      ctx.save(); ctx.translate(x, y); ctx.rotate((i % 2 ? -1 : 1) * 0.9 + (t - 0.5) * 0.6);
      ctx.fillStyle = i % 3 ? '#6f7d44' : '#8a9a58'; ctx.beginPath(); ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#2d3418'; for (const [x, y] of [[W / 2 - 40, H * 0.27], [W / 2 + 70, H * 0.25]]) { ctx.beginPath(); ctx.ellipse(x, y, 16, 20, 0.3, 0, 7); ctx.fill(); }
    T(ctx, 'GIN MARE', W / 2, H * 0.55, { size: 150, weight: 400, family: SERIF, color: '#1e3d5c', track: 0.16, maxW: 820 });
    ctx.fillStyle = '#1e3d5c'; ctx.fillRect(W / 2 - 120, H * 0.6, 240, 3);
    T(ctx, 'MEDITERRANEAN GIN', W / 2, H * 0.72, { size: 50, weight: 400, family: SERIF, color: '#1e3d5c', track: 0.2, maxW: 760 });
    T(ctx, 'Gin Mare', W / 2, H * 0.86, { size: 54, italic: true, family: SERIF, color: '#5f6b3a' });
  },
  /* ---- Martini Rosso: la palla rossa con la barra blu ---- */
  martini(ctx, W, H) {
    paper(ctx, W, H, '#f6efdf', 5);
    frame(ctx, 24, 24, W - 48, H - 48, '#c8a45a', 6);
    const cy = H * 0.4, R = H * 0.27;
    ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(W / 2, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d2240'; ctx.fillRect(W / 2 - R * 1.85, cy - R * 0.32, R * 3.7, R * 0.64);
    ctx.fillStyle = '#c8a45a'; ctx.fillRect(W / 2 - R * 1.85, cy - R * 0.32 - 6, R * 3.7, 5); ctx.fillRect(W / 2 - R * 1.85, cy + R * 0.32 + 1, R * 3.7, 5);
    T(ctx, 'MARTINI', W / 2, cy + R * 0.2, { size: R * 0.56, weight: 800, family: SANS, color: '#ffffff', track: 0.08, maxW: R * 3.3 });
    T(ctx, 'ROSSO', W / 2, H * 0.83, { size: H * 0.16, weight: 700, family: SERIF, color: '#c8102e', track: 0.14 });
    T(ctx, 'VERMOUTH', W / 2, H * 0.92, { size: H * 0.055, weight: 600, family: SANS, color: '#0d2240', track: 0.3 });
  },
  /* ---- Campari: bianco, lettere rosse in grassetto con l'ombra ---- */
  campari(ctx, W, H) {
    paper(ctx, W, H, '#fbf8f2', 7);
    frame(ctx, 22, 22, W - 44, H - 44, '#c8101e', 10);
    frame(ctx, 46, 46, W - 92, H - 92, '#1a1a1a', 2);
    T(ctx, 'BITTER', W / 2, H * 0.3, { size: H * 0.09, weight: 700, family: SANS, color: '#1a1a1a', track: 0.4 });
    ctx.save(); ctx.translate(6, 6); T(ctx, 'CAMPARI', W / 2, H * 0.6, { size: H * 0.26, weight: 800, family: SANS, color: '#1a1a1a', track: 0.02, maxW: W - 130 }); ctx.restore();
    T(ctx, 'CAMPARI', W / 2, H * 0.6, { size: H * 0.26, weight: 800, family: SANS, color: '#d0101e', track: 0.02, maxW: W - 130 });
    ctx.fillStyle = '#c8101e'; ctx.fillRect(W * 0.2, H * 0.68, W * 0.6, 6);
    T(ctx, 'MILANO', W / 2, H * 0.84, { size: H * 0.085, weight: 600, family: SERIF, color: '#1a1a1a', track: 0.5 });
  },
  /* ---- Aperol: crema, bordo arancio, nastro blu, lettere arancio contornate ---- */
  aperol(ctx, W, H) {
    paper(ctx, W, H, '#fbf2e2', 9);
    ctx.fillStyle = '#f26a1b'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
    frame(ctx, 48, 52, W - 96, H - 104, '#16325c', 3);
    // nastro blu
    ctx.fillStyle = '#16325c';
    ctx.beginPath(); ctx.moveTo(W * 0.18, H * 0.16); ctx.lineTo(W * 0.82, H * 0.16); ctx.lineTo(W * 0.78, H * 0.235); ctx.lineTo(W * 0.82, H * 0.31); ctx.lineTo(W * 0.18, H * 0.31); ctx.lineTo(W * 0.22, H * 0.235); ctx.closePath(); ctx.fill();
    T(ctx, 'APERITIVO', W / 2, H * 0.262, { size: H * 0.075, weight: 700, family: SANS, color: '#fbf2e2', track: 0.3 });
    T(ctx, 'APEROL', W / 2, H * 0.6, { size: H * 0.25, weight: 800, family: SANS, color: '#f05a12', track: 0.03, stroke: '#16325c', sw: 14, maxW: W - 160 });
    // stemma piccolo
    ctx.strokeStyle = '#16325c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H * 0.77, H * 0.055, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f26a1b'; ctx.beginPath(); ctx.arc(W / 2, H * 0.77, H * 0.03, 0, Math.PI * 2); ctx.fill();
    T(ctx, 'SPRITZ', W / 2, H * 0.89, { size: H * 0.06, weight: 600, family: SANS, color: '#16325c', track: 0.4 });
  },
  aperolNeck(ctx, W, H) {
    ctx.fillStyle = '#f26a1b'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#16325c'; ctx.fillRect(0, H * 0.1, W, H * 0.08); ctx.fillRect(0, H * 0.82, W, H * 0.08);
    T(ctx, 'APEROL', W * 0.5, H * 0.68, { size: H * 0.5, weight: 800, family: SANS, color: '#ffffff', track: 0.06, maxW: W * 0.3 });
  },
  /* ---- Bacardí Carta Blanca: il pipistrello nel cerchio rosso ---- */
  bacardi(ctx, W, H) {
    paper(ctx, W, H, '#f8f6f0', 11);
    frame(ctx, 26, 26, W - 52, H - 52, '#b8964e', 7);
    frame(ctx, 46, 46, W - 92, H - 92, '#b8964e', 2);
    const cx = W / 2, cy = H * 0.3, R = H * 0.16;
    ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8964e'; ctx.lineWidth = 6; ctx.stroke();
    // pipistrello stilizzato
    ctx.save(); ctx.translate(cx, cy + R * 0.05); ctx.scale(R * 0.85, R * 0.85);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.moveTo(0, -0.22); ctx.lineTo(-0.07, -0.34); ctx.lineTo(-0.1, -0.16);
    ctx.quadraticCurveTo(-0.45, -0.32, -0.98, -0.08);
    ctx.quadraticCurveTo(-0.8, 0.02, -0.76, 0.18); ctx.quadraticCurveTo(-0.6, 0.08, -0.5, 0.24);
    ctx.quadraticCurveTo(-0.36, 0.14, -0.24, 0.3); ctx.quadraticCurveTo(-0.14, 0.2, -0.05, 0.38);
    ctx.lineTo(0, 0.3); ctx.lineTo(0.05, 0.38);
    ctx.quadraticCurveTo(0.14, 0.2, 0.24, 0.3); ctx.quadraticCurveTo(0.36, 0.14, 0.5, 0.24);
    ctx.quadraticCurveTo(0.6, 0.08, 0.76, 0.18); ctx.quadraticCurveTo(0.8, 0.02, 0.98, -0.08);
    ctx.quadraticCurveTo(0.45, -0.32, 0.1, -0.16); ctx.lineTo(0.07, -0.34); ctx.closePath(); ctx.fill();
    ctx.restore();
    T(ctx, 'BACARDÍ', W / 2, H * 0.62, { size: H * 0.15, weight: 700, family: SERIF, color: '#111', track: 0.06, maxW: W - 140 });
    ctx.fillStyle = '#b8964e'; ctx.fillRect(W * 0.22, H * 0.67, W * 0.56, 4);
    T(ctx, 'CARTA BLANCA', W / 2, H * 0.77, { size: H * 0.07, weight: 700, family: SANS, color: '#c8102e', track: 0.28 });
    T(ctx, 'Superior White Rum', W / 2, H * 0.88, { size: H * 0.06, italic: true, family: SERIF, color: '#555' });
  },
  /* ---- Patrón Silver: l'etichetta piccola con l'ape ---- */
  patron(ctx, W, H) {
    paper(ctx, W, H, '#efe8d8', 13);
    frame(ctx, 18, 18, W - 36, H - 36, '#2f6b3a', 5);
    // ape
    const bx = W / 2, by = H * 0.3;
    ctx.fillStyle = 'rgba(160,190,200,0.7)';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(bx + d * 36, by - 30, 40, 22, d * -0.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e8b62a'; ctx.beginPath(); ctx.ellipse(bx, by, 26, 44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; for (let i = -1; i <= 1; i++) ctx.fillRect(bx - 26, by + i * 22 - 5, 52, 10);
    ctx.beginPath(); ctx.arc(bx, by - 48, 16, 0, Math.PI * 2); ctx.fill();
    T(ctx, 'PATRÓN', W / 2, H * 0.72, { size: H * 0.2, weight: 700, family: SERIF, color: '#1a1a1a', track: 0.1, maxW: W - 90 });
    T(ctx, 'SILVER', W / 2, H * 0.88, { size: H * 0.1, weight: 700, family: SANS, color: '#2f6b3a', track: 0.4 });
  },
  /* ---- Cointreau: arancio-rosso con la cornice a losanga ---- */
  cointreau(ctx, W, H) {
    ctx.fillStyle = '#d4371c'; ctx.fillRect(0, 0, W, H);
    frame(ctx, 24, 24, W - 48, H - 48, '#f3d9a0', 6);
    ctx.strokeStyle = '#3b0d06'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(W / 2, 70); ctx.lineTo(W - 70, H / 2); ctx.lineTo(W / 2, H - 70); ctx.lineTo(70, H / 2); ctx.closePath(); ctx.stroke();
    T(ctx, 'COINTREAU', W / 2, H * 0.53, { size: H * 0.13, weight: 800, family: SANS, color: '#ffffff', track: 0.08, maxW: W - 120 });
    T(ctx, 'Liqueur', W / 2, H * 0.66, { size: H * 0.075, italic: true, family: SERIF, color: '#f3d9a0' });
    T(ctx, 'TRIPLE SEC', W / 2, H * 0.36, { size: H * 0.06, weight: 700, family: SANS, color: '#f3d9a0', track: 0.3 });
  },
  /* ---- Absolut: scritte blu stampate sul vetro, niente carta ---- */
  absolut(ctx, W, H) {
    ctx.clearRect(0, 0, W, H);
    const blue = '#1b3f95';
    ctx.strokeStyle = blue; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, H * 0.14, H * 0.08, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = blue; ctx.beginPath(); ctx.arc(W / 2, H * 0.14, H * 0.05, 0, Math.PI * 2); ctx.fill();
    T(ctx, 'ABSOLUT', W / 2, H * 0.4, { size: H * 0.16, weight: 800, family: SANS, color: blue, track: 0.04, maxW: W - 60 });
    T(ctx, 'VODKA', W / 2, H * 0.53, { size: H * 0.09, weight: 400, family: SANS, color: blue, track: 0.24 });
    // il testo corsivo della bottiglia: righe illeggibili, come viste da lontano
    ctx.strokeStyle = blue; ctx.lineWidth = 2.4;
    for (let r = 0; r < 4; r++) {
      const y = H * (0.63 + r * 0.055), w = (r === 3 ? 0.5 : 0.78) * W;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) { const px = (W - w) / 2 + x; const py = y + Math.sin(x * 0.21 + r) * 5 + Math.sin(x * 0.05) * 2; if (x) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    T(ctx, 'COUNTRY OF SWEDEN', W / 2, H * 0.92, { size: H * 0.05, weight: 600, family: SANS, color: blue, track: 0.2 });
  },
  /* ---- Kahlúa: giallo, lettere nere con l'ombra rossa, gli archi ---- */
  kahlua(ctx, W, H) {
    paper(ctx, W, H, '#f2c230', 15);
    frame(ctx, 20, 20, W - 40, H - 40, '#1a1a1a', 6);
    ctx.save(); ctx.translate(5, 5); T(ctx, 'KAHLÚA', W / 2, H * 0.42, { size: H * 0.22, weight: 800, family: SERIF, color: '#c8102e', track: 0.04, maxW: W - 110 }); ctx.restore();
    T(ctx, 'KAHLÚA', W / 2, H * 0.42, { size: H * 0.22, weight: 800, family: SERIF, color: '#1a1a1a', track: 0.04, maxW: W - 110 });
    T(ctx, 'Coffee Liqueur', W / 2, H * 0.56, { size: H * 0.08, italic: true, family: SERIF, color: '#1a1a1a' });
    // archi
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 4;
    const n = 6, aw = (W - 120) / n, base = H * 0.86;
    for (let i = 0; i < n; i++) { const x = 60 + i * aw; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - H * 0.12); ctx.arc(x + aw / 2, base - H * 0.12, aw / 2, Math.PI, 0); ctx.lineTo(x + aw, base); ctx.stroke(); }
    ctx.fillRect(50, base, W - 100, 5);
  },
  /* ---- Mionetto: l'etichetta arancio ---- */
  mionetto(ctx, W, H) {
    paper(ctx, W, H, '#f08a1c', 17);
    frame(ctx, 26, 26, W - 52, H - 52, '#1a1a1a', 3);
    T(ctx, 'MIONETTO', W / 2, H * 0.45, { size: H * 0.2, weight: 700, family: SERIF, color: '#1a1a1a', track: 0.12, maxW: W - 120 });
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(W * 0.3, H * 0.53, W * 0.4, 3);
    T(ctx, 'PROSECCO', W / 2, H * 0.68, { size: H * 0.11, weight: 600, family: SANS, color: '#1a1a1a', track: 0.32 });
    T(ctx, 'Brut', W / 2, H * 0.84, { size: H * 0.09, italic: true, family: SERIF, color: '#1a1a1a' });
  },
  /* ---- St-Germain: nero e oro, art déco ---- */
  stgermain(ctx, W, H) {
    ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, W, H);
    frame(ctx, 20, 20, W - 40, H - 40, '#c9a253', 5);
    frame(ctx, 36, 36, W - 72, H - 72, '#c9a253', 1.5);
    ctx.strokeStyle = '#c9a253'; ctx.lineWidth = 2;
    for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * 40, H * 0.36 + Math.sin(a) * 40); ctx.lineTo(W / 2 + Math.cos(a) * 150, H * 0.36 + Math.sin(a) * 150); ctx.stroke(); }
    T(ctx, 'ST~GERMAIN', W / 2, H * 0.6, { size: H * 0.13, weight: 400, family: DECO, color: '#d9b866', track: 0.14, maxW: W - 110 });
    T(ctx, 'LIQUEUR', W / 2, H * 0.76, { size: H * 0.06, weight: 700, family: SANS, color: '#c9a253', track: 0.5 });
    T(ctx, 'fleurs de sureau', W / 2, H * 0.88, { size: H * 0.065, italic: true, family: SERIF, color: '#c9a253' });
  },
  /* ---- Fever-Tree: bianco, l'albero e il nastro dorato ---- */
  fevertree(ctx, W, H) {
    paper(ctx, W, H, '#fbfaf6', 19);
    ctx.fillStyle = '#c9a253'; ctx.fillRect(0, H * 0.06, W, H * 0.04); ctx.fillRect(0, H * 0.9, W, H * 0.04);
    ctx.fillStyle = '#1f3b2c'; ctx.fillRect(W / 2 - 8, H * 0.24, 16, H * 0.14);
    for (const [x, y, r] of [[0, 0, 60], [-60, 18, 44], [60, 18, 44], [-30, -30, 40], [30, -30, 40]]) { ctx.beginPath(); ctx.arc(W / 2 + x, H * 0.2 + y, r, 0, Math.PI * 2); ctx.fill(); }
    T(ctx, 'FEVER-TREE', W / 2, H * 0.58, { size: H * 0.13, weight: 700, family: SERIF, color: '#1f2f4a', track: 0.06, maxW: W - 120 });
    T(ctx, 'INDIAN TONIC WATER', W / 2, H * 0.74, { size: H * 0.065, weight: 700, family: SANS, color: '#1f2f4a', track: 0.18, maxW: W - 120 });
  },
};

/* ============================ le marche ============================ */
// liquid/fill: colore e livello (frazione di corpo + spalla); glass: colore e opacità del vetro
export const BRANDS = {
  gin: { name: 'Gin Mare', liquid: '#e9f4f4', clear: true, fill: 0.86, glass: ['#cfe9ea', 0.34],
    prof: P({ r: 0.04, h: 0.175, sh: 0.05, nr: 0.0145, nh: 0.058 }),
    label: { draw: 'ginmare', y: 0.098, h: 0.11, ang: 2.3 },
    cap: { kind: 'cork', color: '#cfa679', top: '#1e3d5c', h: 0.034 } },
  vermouth: { name: 'Martini Rosso', liquid: '#5a1210', fill: 0.84, glass: ['#e9e4d6', 0.3],
    prof: P({ r: 0.038, h: 0.165, sh: 0.095, nr: 0.0135, nh: 0.07, shoulder: 'long' }),
    label: { draw: 'martini', y: 0.09, h: 0.1, ang: 2.5 },
    sleeve: { from: -0.07, color: '#c8102e', band: '#0d2240' } },
  bitter: { name: 'Campari', liquid: '#cf101e', fill: 0.82, glass: ['#f0e6e2', 0.3],
    prof: P({ r: 0.041, h: 0.15, sh: 0.075, nr: 0.0152, nh: 0.048, shoulder: 'cone' }),
    label: { draw: 'campari', y: 0.088, h: 0.095, ang: 1.85 },
    cap: { kind: 'screw', color: '#a8121b', h: 0.03 } },
  aperol: { name: 'Aperol', liquid: '#ff5a0a', fill: 0.84, glass: ['#f4ece2', 0.3],
    prof: P({ r: 0.043, h: 0.14, sh: 0.062, nr: 0.016, nh: 0.05, bulge: 0.002 }),
    label: { draw: 'aperol', y: 0.084, h: 0.1, ang: 2.2 },
    neck: { draw: 'aperolNeck', y0: 0.215, y1: 0.236 },
    cap: { kind: 'screw', color: '#e3561b', h: 0.032 } },
  whisky: { name: "Jack Daniel's", liquid: '#8c4410', fill: 0.86, glass: ['#ece6d8', 0.3], sq: 1,
    prof: P({ r: 0.046, h: 0.17, sh: 0.045, nr: 0.0145, nh: 0.06, shoulder: 'round' }),
    label: { draw: 'jack', y: 0.092, w: 0.066, h: 0.07, flat: true },
    neck: { draw: 'jackNeck', y0: 0.238, y1: 0.258 },
    cap: { kind: 'screw', color: '#121212', h: 0.03 } },
  rum: { name: 'Bacardí Carta Blanca', liquid: '#f3efe2', clear: true, fill: 0.84, glass: ['#e4ecef', 0.3],
    prof: P({ r: 0.039, h: 0.18, sh: 0.042, nr: 0.0145, nh: 0.06, shoulder: 'tight' }),
    label: { draw: 'bacardi', y: 0.1, h: 0.105, ang: 2.0 },
    cap: { kind: 'screw', color: '#1a1a1a', h: 0.03 } },
  tequila: { name: 'Patrón Silver', liquid: '#f2ead0', clear: true, fill: 0.8, glass: ['#e6f0ee', 0.36],
    prof: P({ r: 0.05, h: 0.13, sh: 0.034, nr: 0.018, nh: 0.028, shoulder: 'tight', base: 0.01 }),
    label: { draw: 'patron', y: 0.078, h: 0.05, ang: 1.15 },
    neck: { color: '#2f6b3a', y0: 0.17, y1: 0.18 },
    cap: { kind: 'ball', color: '#cfa679', h: 0.05 } },
  triple: { name: 'Cointreau', liquid: '#e7862a', fill: 0.86, glass: ['#b8621e', 0.62], sq: 1,
    prof: P({ r: 0.042, h: 0.16, sh: 0.04, nr: 0.016, nh: 0.05, shoulder: 'round' }),
    label: { draw: 'cointreau', y: 0.088, w: 0.058, h: 0.072, flat: true },
    cap: { kind: 'screw', color: '#6e3210', h: 0.032 } },
  vodka: { name: 'Absolut Vodka', liquid: '#f2f5f7', clear: true, fill: 0.86, glass: ['#e6eef2', 0.26],
    prof: P({ r: 0.042, h: 0.205, sh: 0.026, nr: 0.016, nh: 0.022, shoulder: 'tight' }),
    label: { draw: 'absolut', y: 0.11, h: 0.15, ang: 2.0, alpha: true },
    cap: { kind: 'screw', color: '#9fb3d1', metal: true, h: 0.026 } },
  coffee: { name: 'Kahlúa', liquid: '#24100a', fill: 0.85, glass: ['#e2d8cc', 0.32],
    prof: P({ r: 0.043, h: 0.135, sh: 0.06, nr: 0.016, nh: 0.05 }),
    label: { draw: 'kahlua', y: 0.08, h: 0.095, ang: 2.2 },
    cap: { kind: 'screw', color: '#b3121c', h: 0.03 } },
  prosecco: { name: 'Mionetto Prosecco', liquid: '#efe0a0', fill: 0.82, glass: ['#1f4a2c', 0.88],
    prof: P({ r: 0.043, h: 0.16, sh: 0.085, nr: 0.0152, nh: 0.085, shoulder: 'long' }),
    label: { draw: 'mionetto', y: 0.088, h: 0.085, ang: 2.0 },
    sleeve: { from: -0.1, color: '#f08a1c', band: '#1a1a1a' } },
  elder: { name: 'St-Germain', liquid: '#ecd585', fill: 0.84, glass: ['#efeadd', 0.3], flutes: 12, fk: 0.035,
    prof: P({ r: 0.041, r0: 0.034, h: 0.2, sh: 0.03, nr: 0.016, nh: 0.042, shoulder: 'tight' }),
    label: { draw: 'stgermain', y: 0.165, h: 0.05, ang: 1.5 },
    cap: { kind: 'screw', color: '#c9a253', metal: true, h: 0.04 } },
  tonic: { name: 'Fever-Tree Indian Tonic', liquid: '#e9f4f2', clear: true, fill: 0.85, glass: ['#e8f1ef', 0.3],
    prof: P({ r: 0.026, h: 0.08, sh: 0.038, nr: 0.0115, nh: 0.035, base: 0.005 }),
    label: { draw: 'fevertree', y: 0.05, h: 0.055, ang: 2.4 },
    cap: { kind: 'crown', color: '#c9a253', metal: true, h: 0.012 } },
};
// le bottiglie in vetrina: quante di ciascuna (più Jack Daniel's, come chiesto)
const SHELF_MIX = { whisky: 5, gin: 3, vermouth: 3, bitter: 3, aperol: 3, rum: 2, tequila: 2, triple: 2, vodka: 2, coffee: 2, prosecco: 2, elder: 2 };

/* ============================ materiali e parti ============================ */
const MATS = new Map();
const mat = (key, fn) => { if (!MATS.has(key)) MATS.set(key, fn()); return MATS.get(key); };
// vetro: velo sottile e scuro (sul pannello d'onice un vetro chiaro e opaco sbiancherebbe i liquidi), riflessi dal
// clearcoat; i vetri colorati (Cointreau, prosecco) restano più pieni
const glassMat = (col, op) => mat(`g${col}${op}`, () => {
  const dark = op > 0.5;
  return new THREE.MeshPhysicalMaterial({ color: new THREE.Color(col).multiplyScalar(dark ? 1 : 0.62), roughness: 0.03, metalness: 0, transparent: true, opacity: dark ? op : op * 0.42, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: dark ? 1.6 : 2.6, depthWrite: false, specularIntensity: 1 });
});
const liqMat = (b) => mat(`l${b.liquid}${b.clear ? 1 : 0}`, () => b.clear
  ? new THREE.MeshPhysicalMaterial({ color: b.liquid, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false })
  : new THREE.MeshStandardMaterial({ color: b.liquid, roughness: 0.1, emissive: b.liquid, emissiveIntensity: new THREE.Color(b.liquid).getHSL({}).l < 0.3 ? 0.06 : 0.16 }));
const capMat = (col, metal) => mat(`c${col}${metal ? 1 : 0}`, () => new THREE.MeshStandardMaterial({ color: col, roughness: metal ? 0.22 : 0.38, metalness: metal ? 1 : 0.15 }));

const PARTS = new Map();
// le parti di una bottiglia: [{ geo, mat, ro }] con le geometrie già al loro posto (origine: fondo, al centro)
export function bottleParts(key, lod = 'hi') {
  const id = `${key}|${lod}`;
  if (PARTS.has(id)) return PARTS.get(id);
  const b = BRANDS[key];
  const seg = (lod === 'hi' ? 56 : 24) * (DETAIL.k < 1 ? 0.6 : 1);
  const sq = b.sq || 0;
  const opt = { sq, flutes: b.flutes, fk: b.fk, seg };
  const prof = b.prof, top = topOf(prof);
  const parts = [];
  // liquido e vetro
  const fillY = Math.max(0.03, prof.fillTo * b.fill);
  parts.push({ geo: revolve(inset(prof, 0.0035, fillY), { ...opt, seg: seg * 0.75 }), mat: liqMat(b), ro: 1 });
  parts.push({ geo: revolve(prof, opt), mat: glassMat(...b.glass), ro: 2 });
  // etichetta
  const L = b.label;
  if (L) {
    const R = rAt(prof, L.y) * (b.flutes ? 1 + b.fk : 1);
    const wm = L.flat ? L.w : L.ang * R;
    const tex = mat(`t${key}`, () => labelTex(wm, L.h, LBL[L.draw], { alpha: L.alpha }));
    const m = mat(`m${key}`, () => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, transparent: !!L.alpha, depthWrite: !L.alpha, alphaTest: L.alpha ? 0.02 : 0 }));
    let geo;
    if (L.flat) {
      // bottiglia quadrata: l'etichetta piatta sulla faccia davanti
      const half = rAt(prof, L.y);
      geo = new THREE.PlaneGeometry(L.w, L.h).translate(0, L.y, half + 0.0007);
    } else geo = wrapGeo(R + 0.0008, L.h, L.ang, L.y);
    parts.push({ geo, mat: m, ro: L.alpha ? 3 : 0 });
  }
  // collarino sul collo (con o senza scritta)
  if (b.neck) {
    const N = b.neck;
    const q = band(prof, N.y0, N.y1, 0.0009);
    const m = N.draw
      ? mat(`n${key}`, () => new THREE.MeshStandardMaterial({ map: labelTex(Math.PI * 2 * (rAt(prof, (N.y0 + N.y1) / 2) + 0.0009), N.y1 - N.y0, LBL[N.draw]), roughness: 0.5 }))
      : capMat(N.color, false);
    parts.push({ geo: revolve(q, { ...opt, sq: sq * 0.5 }), mat: m, ro: 0 });
  }
  // capsula (prosecco, vermouth): copre collo e parte della spalla
  if (b.sleeve) {
    const S = b.sleeve;
    parts.push({ geo: revolve(band(prof, top + S.from, top, 0.0013, true), opt), mat: capMat(S.color, true), ro: 0 });
    if (S.band) parts.push({ geo: revolve(band(prof, top + S.from + 0.006, top + S.from + 0.011, 0.0019), opt), mat: capMat(S.band, false), ro: 0 });
  }
  // tappo
  if (b.cap) {
    const C = b.cap, nr = rAt(prof, top - 0.004);
    const cm = capMat(C.color, C.metal);
    if (C.kind === 'screw' || C.kind === 'crown') {
      const r = nr + 0.0026;
      const cp = [[0, 0], [r, 0], [r, C.h - 0.003], [r - 0.002, C.h], [0, C.h]];
      parts.push({ geo: revolve(cp, { seg: seg * 0.8, flutes: C.kind === 'crown' ? 21 : 36, fk: 0.03 }).translate(0, top - C.h * 0.72, 0), mat: cm, ro: 0 });
    } else if (C.kind === 'cork') {
      const r = nr + 0.004;
      const cp = [[0, 0], [r, 0], [r + 0.001, C.h * 0.45], [r, C.h * 0.9], [r * 0.8, C.h], [0, C.h]];
      parts.push({ geo: revolve(cp, { seg: seg * 0.8 }).translate(0, top - C.h * 0.35, 0), mat: cm, ro: 0 });
      if (C.top) parts.push({ geo: cyl(r * 0.78, r * 0.78, 0.003, 24).translate(0, top + C.h * 0.65 + 0.0015, 0), mat: capMat(C.top, false), ro: 0 });
    } else if (C.kind === 'ball') {
      parts.push({ geo: cyl(nr - 0.002, nr - 0.002, 0.016, 18).translate(0, top + 0.006, 0), mat: capMat('#d8c4a0', false), ro: 0 });
      parts.push({ geo: sph(C.h * 0.5, 28, 20).translate(0, top + 0.012 + C.h * 0.46, 0), mat: cm, ro: 0 });
    }
  }
  const capTop = b.cap ? top + (b.cap.kind === 'ball' ? 0.012 + b.cap.h * 0.96 : b.cap.kind === 'cork' ? b.cap.h * 0.65 : b.cap.h * 0.28) : top;
  const out = { parts, meta: { key, h: capTop, neck: top, r: Math.max(...prof.map((q) => q[0])), liquid: b.liquid } };
  PARTS.set(id, out);
  return out;
}

// bottiglia singola (mesh vere): quelle che il barman prende e versa
export function brandBottle(key) {
  const { parts, meta } = bottleParts(key, 'hi');
  const g = new THREE.Group();
  for (const p of parts) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.renderOrder = p.ro; m.castShadow = false; m.receiveShadow = false;
    if (p.mat.transparent) m.userData.noAO = true;
    g.add(m);
  }
  g.userData = { key, h: meta.h, neck: meta.neck, liquid: meta.liquid, gripR: meta.r };
  return g;
}

// tante bottiglie ferme (vetrina): una InstancedMesh per parte e per marca
// list: [{ key, x, y, z, ry }]
export function bottleInstances(list) {
  const g = new THREE.Group();
  const byKey = new Map();
  for (const it of list) { if (!byKey.has(it.key)) byKey.set(it.key, []); byKey.get(it.key).push(it); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (const [key, items] of byKey) {
    const { parts } = bottleParts(key, 'lo');
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, items.length);
      items.forEach((it, i) => { e.set(0, it.ry || 0, 0); q.setFromEuler(e); m4.compose(p.set(it.x, it.y, it.z), q, one); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true;
      im.renderOrder = part.ro; im.castShadow = false; im.receiveShadow = false;
      im.userData.noAO = true;
      im.computeBoundingSphere();
      g.add(im);
    }
  }
  return g;
}

// una fila di vetrina larga span: blocchi di 2–3 bottiglie uguali, marche mescolate, Jack Daniel's più frequente
export function shelfRow({ x0, x1, y, z, seed = 1, step = 0.118, jitter = 0.05 }) {
  let s = seed * 7919 + 13;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bag = [];
  for (const [k, n] of Object.entries(SHELF_MIX)) for (let i = 0; i < n; i++) bag.push(k);
  const out = [];
  let x = x0 + step * 0.5, last = null;
  while (x < x1 - step * 0.4) {
    let k = bag[Math.floor(R() * bag.length)];
    if (k === last) k = bag[Math.floor(R() * bag.length)];
    last = k;
    const n = 2 + (R() > 0.55 ? 1 : 0);
    const w = (BRANDS[k].sq ? 0.105 : BRANDS[k].prof[3][0] * 2 + 0.028);
    for (let i = 0; i < n && x < x1 - step * 0.4; i++) { out.push({ key: k, x, y, z, ry: (R() - 0.5) * jitter }); x += Math.max(step * 0.82, w); }
    x += step * 0.25;
  }
  return out;
}
