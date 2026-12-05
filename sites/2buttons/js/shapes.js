// 2Buttons — generatori di forme per il Particle Engine.
// Ogni forma è una nuvola di m punti: p = [x, y, z] in pixel CSS, t = [tono 0..1, tinta -1 blu / 0 neutro / +1 rosso, lato].
// fit() porta qualsiasi nuvola a esattamente N punti e la ordina con la curva di Morton:
// due stati ordinati allo stesso modo si corrispondono per posizione relativa, quindi nel morphing
// i punti vicini restano vicini e nessuno attraversa lo schermo a caso.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const TAU = Math.PI * 2;

// generatore pseudo-casuale con seme: le forme restano identiche a ogni ricalcolo (resize)
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export class Cloud {
  constructor(m) { this.m = m; this.p = new Float32Array(m * 3); this.t = new Float32Array(m * 3); this.i = 0; }
  push(x, y, z, tone = 1, hue = 0, side = 0) {
    if (this.i >= this.m) return;
    const k = this.i * 3;
    this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z;
    this.t[k] = tone; this.t[k + 1] = hue; this.t[k + 2] = side;
    this.i++;
  }
  get full() { return this.i >= this.m; }
}

// unisce più nuvole in una
export function merge(...clouds) {
  const m = clouds.reduce((a, c) => a + c.i, 0);
  const out = new Cloud(m);
  for (const c of clouds) {
    out.p.set(c.p.subarray(0, c.i * 3), out.i * 3);
    out.t.set(c.t.subarray(0, c.i * 3), out.i * 3);
    out.i += c.i;
  }
  return out;
}

// interleave a 16 bit, x come bit più significativo: metà sinistra dello schermo = prima metà degli indici
function part(n) {
  n &= 0xffff;
  n = (n | (n << 8)) & 0x00ff00ff;
  n = (n | (n << 4)) & 0x0f0f0f0f;
  n = (n | (n << 2)) & 0x33333333;
  n = (n | (n << 1)) & 0x55555555;
  return n;
}

// esattamente N punti, ordinati per Morton nel riquadro della forma
export function fit(c, N, seed = 7) {
  const r = rng(seed);
  const m = c.i;
  const idx = new Uint32Array(N);
  if (m >= N) {
    // sottocampionamento uniforme (passo fisso + scarto casuale): conserva la densità relativa
    const step = m / N;
    for (let i = 0; i < N; i++) idx[i] = Math.min(m - 1, Math.floor(i * step + r() * step));
  } else {
    for (let i = 0; i < N; i++) idx[i] = i < m ? i : Math.floor(r() * m);
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < m; i++) { const x = c.p[i * 3], y = c.p[i * 3 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const sx = 65535 / Math.max(1e-3, x1 - x0), sy = 65535 / Math.max(1e-3, y1 - y0);
  const keys = new Float64Array(N), ord = new Uint32Array(N);
  for (let i = 0; i < N; i++) {
    const j = idx[i];
    const kx = ((c.p[j * 3] - x0) * sx) | 0, ky = ((c.p[j * 3 + 1] - y0) * sy) | 0;
    keys[i] = (part(kx) * 2 + part(ky)) >>> 0;
    ord[i] = i;
  }
  ord.sort((a, b) => keys[a] - keys[b]);
  const pos = new Float32Array(N * 3), th = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const j = idx[ord[i]];
    pos[i * 3] = c.p[j * 3]; pos[i * 3 + 1] = c.p[j * 3 + 1]; pos[i * 3 + 2] = c.p[j * 3 + 2];
    th[i * 3] = c.t[j * 3]; th[i * 3 + 1] = c.t[j * 3 + 1]; th[i * 3 + 2] = c.t[j * 3 + 2];
  }
  return { pos, th, N };
}

/* ------------------------------------------------------------------ */
/* Immagini: punteggiato a diffusione d'errore (dal sito originale)    */
/* ------------------------------------------------------------------ */
// La luce del volto diventa densità di punti, come un'incisione. Restituisce coordinate normalizzate
// (x, y in 0..1 dell'immagine), il tono, il bordo e un volume ellittico per riga (z).
export function sampleImage(img, n, opt = {}) {
  const UP = opt.up ?? 2;
  const W = Math.round(img.naturalWidth * UP), H = Math.round(img.naturalHeight * UP);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const NP = W * H;
  const alpha = new Float32Array(NP), lum = new Float32Array(NP);
  for (let k = 0; k < NP; k++) {
    lum[k] = (0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]) / 255;
    alpha[k] = opt.lumMask ? clamp01((lum[k] - 0.04) / 0.08) : d[k * 4 + 3] / 255;
  }
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : alpha[y * W + x];
  // livelli automatici sulla zona del volto
  const faceY = H * (opt.faceV ?? 0.45);
  const smp = [];
  const r = rng(opt.seed ?? 3);
  for (let i = 0; i < 8000; i++) { const k = (r() * faceY * W) | 0; if (alpha[k] > 0.6) smp.push(lum[k]); }
  smp.sort((a, b) => a - b);
  const lo = smp[Math.floor(smp.length * 0.02)] ?? 0, hi = smp[Math.floor(smp.length * 0.98)] ?? 1;
  for (let k = 0; k < NP; k++) lum[k] = clamp01((lum[k] - lo) / Math.max(0.05, hi - lo));
  // contrasto locale (CLAHE leggero): occhi, sopracciglia e barba escono anche sulle zone scure
  const R = Math.round(7 * UP);
  const I = new Float64Array((W + 1) * (H + 1)), IA = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let s = 0, sa = 0;
    for (let x = 0; x < W; x++) {
      const k = y * W + x; s += lum[k] * alpha[k]; sa += alpha[k];
      I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s;
      IA[(y + 1) * (W + 1) + x + 1] = IA[y * (W + 1) + x + 1] + sa;
    }
  }
  const box = (T, x, y) => {
    const xa = Math.max(0, x - R), ya = Math.max(0, y - R), xb = Math.min(W, x + R + 1), yb = Math.min(H, y + R + 1);
    return T[yb * (W + 1) + xb] - T[ya * (W + 1) + xb] - T[yb * (W + 1) + xa] + T[ya * (W + 1) + xa];
  };
  const tone = new Float32Array(NP), det = new Float32Array(NP), dens = new Float32Array(NP);
  let sum = 0;
  const detail = opt.detail ?? 1.6, gamma = opt.gamma ?? 1.4, fl = opt.floor ?? 0.04;
  for (let y = 0; y < H; y++) {
    const wy = y < faceY * 1.08 ? 1.2 : (opt.bodyW ?? 0.8);
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (alpha[k] < 0.02) continue;
      const m = box(I, x, y) / Math.max(1e-3, box(IA, x, y));
      const diff = lum[k] - m;
      det[k] = Math.min(1, Math.abs(diff) * 6);
      tone[k] = clamp01(Math.pow(lum[k], 0.85) * 0.7 + 0.3 * m + diff * (y < faceY * 1.1 ? detail : 0.9));
      if (alpha[k] < 0.3) continue;
      const tt = opt.invert ? 1 - tone[k] : tone[k];
      let v = alpha[k] * (fl + (1 - fl) * Math.pow(tt, gamma)) * wy;
      // contorno più marcato: la sagoma si legge anche dove la foto è scura (giacca nera su nero)
      const o = 3 * UP;
      if (opt.outline && (A(x + o, y) < 0.5 || A(x - o, y) < 0.5 || A(x, y + o) < 0.5 || A(x, y - o) < 0.5)) v += opt.outline;
      dens[k] = v; sum += v;
    }
  }
  // Floyd–Steinberg serpentino sulla densità scalata a n punti
  const kk = n / Math.max(1e-6, sum);
  const pts = [];
  const err = new Float32Array(NP);
  for (let y = 0; y < H; y++) {
    const ltr = (y & 1) === 0;
    for (let i = 0; i < W; i++) {
      const x = ltr ? i : W - 1 - i, k = y * W + x;
      if (!dens[k] && !err[k]) continue;
      const v = dens[k] * kk + err[k];
      const q = v >= 0.5 ? Math.max(1, Math.round(v)) : 0;
      for (let c = 0; c < q; c++) pts.push(k);
      const e = v - q, sx = ltr ? 1 : -1;
      if (x + sx >= 0 && x + sx < W) err[k + sx] += e * 7 / 16;
      if (y + 1 < H) {
        if (x - sx >= 0 && x - sx < W) err[k + W - sx] += e * 3 / 16;
        err[k + W] += e * 5 / 16;
        if (x + sx >= 0 && x + sx < W) err[k + W + sx] += e * 1 / 16;
      }
    }
  }
  // righe: estremi della figura per il volume
  const minX = new Int32Array(H).fill(W), maxX = new Int32Array(H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha[y * W + x] > 0.5) { if (x < minX[y]) minX[y] = x; if (x > maxX[y]) maxX[y] = x; }
  const m = pts.length;
  const out = { m, x: new Float32Array(m), y: new Float32Array(m), z: new Float32Array(m), tone: new Float32Array(m), edge: new Float32Array(m), det: new Float32Array(m), aspect: W / H };
  for (let i = 0; i < m; i++) {
    const k = pts[i], px = k % W, py = (k / W) | 0;
    let edge = 0;
    for (const [ex, ey] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (A(px + ex, py + ey) < 0.5) edge = 1;
    const hw = Math.max(1, (maxX[py] - minX[py]) / 2), rc = (maxX[py] + minX[py]) / 2;
    const dx = (px - rc) / hw;
    out.x[i] = (px + r() * 0.8) / W;
    out.y[i] = (py + r() * 0.8) / H;
    out.z[i] = Math.sqrt(Math.max(0, 1 - dx * dx)) * (hw / H) * 0.45;
    out.tone[i] = tone[k]; out.edge[i] = edge; out.det[i] = det[k];
  }
  return out;
}

// porta un campione d'immagine in un riquadro dello schermo (x, y, w, h in px)
export function placeImage(s, rect, { hue = 0, side = 0, depth = 1, into = null } = {}) {
  const c = into ?? new Cloud(s.m);
  for (let i = 0; i < s.m; i++) {
    c.push(rect.x + s.x[i] * rect.w, rect.y + s.y[i] * rect.h, s.z[i] * rect.h * depth,
      0.35 + 0.65 * Math.max(s.tone[i], s.edge[i] * 0.9), hue, side);
  }
  return c;
}

/* ------------------------------------------------------------------ */
/* Testo                                                               */
/* ------------------------------------------------------------------ */
export function sampleText(text, m, { font = '800 400px Geist, sans-serif', w = 1200, h = 520, seed = 5 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  ctx.fillText(text, w / 2, h / 2);
  const d = ctx.getImageData(0, 0, w, h).data;
  const on = [];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (d[(y * w + x) * 4 + 3] > 128) on.push(x, y);
  const r = rng(seed);
  const out = { m, x: new Float32Array(m), y: new Float32Array(m), edge: new Float32Array(m) };
  const cnt = on.length / 2;
  for (let i = 0; i < m; i++) {
    const j = Math.floor(r() * cnt);
    const x = on[j * 2], y = on[j * 2 + 1];
    out.x[i] = (x + r()) / w; out.y[i] = (y + r()) / h;
    const a = (xx, yy) => d[(Math.min(h - 1, Math.max(0, yy)) * w + Math.min(w - 1, Math.max(0, xx))) * 4 + 3] > 128;
    out.edge[i] = (!a(x + 3, y) || !a(x - 3, y) || !a(x, y + 3) || !a(x, y - 3)) ? 1 : 0;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Geometrie                                                           */
/* ------------------------------------------------------------------ */
export function disc(c, cx, cy, rx, ry, m, { hue = 0, tone = 0.9, side = 0, r = Math.random, z = 0, core = 0 } = {}) {
  for (let i = 0; i < m; i++) {
    const a = r() * TAU, u = Math.pow(r(), 0.5 + core);
    c.push(cx + Math.cos(a) * rx * u, cy + Math.sin(a) * ry * u, z + (r() - 0.5) * 4, tone * (0.75 + 0.25 * r()), hue, side);
  }
}
export function ring(c, cx, cy, rx, ry, width, m, { hue = 0, tone = 1, side = 0, r = Math.random, z = 0 } = {}) {
  for (let i = 0; i < m; i++) {
    const a = r() * TAU, w = (r() - 0.5) * width;
    c.push(cx + Math.cos(a) * (rx + w), cy + Math.sin(a) * (ry + w * (ry / rx)), z, tone * (0.7 + 0.3 * r()), hue, side);
  }
}
// gaussiana: un nucleo di materia
export function nucleus(c, cx, cy, sigma, m, { hue = 0, tone = 1, side = 0, r = Math.random } = {}) {
  for (let i = 0; i < m; i++) {
    const u = Math.max(1e-6, r()), v = r();
    const rad = Math.sqrt(-2 * Math.log(u)) * sigma, a = v * TAU;
    c.push(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 0, tone, hue, side);
  }
}
// segmento punteggiato
export function line(c, x0, y0, x1, y1, m, { hue = 0, tone = 0.8, side = 0, r = Math.random, jitter = 0.6, z = 0 } = {}) {
  for (let i = 0; i < m; i++) {
    const t = r();
    c.push(x0 + (x1 - x0) * t + (r() - 0.5) * jitter, y0 + (y1 - y0) * t + (r() - 0.5) * jitter, z, tone, hue, side);
  }
}
// rettangolo pieno o contorno
export function rect(c, x, y, w, h, m, { hue = 0, tone = 0.8, side = 0, r = Math.random, outline = false } = {}) {
  if (outline) {
    const per = 2 * (w + h);
    for (let i = 0; i < m; i++) {
      let d = r() * per;
      let px, py;
      if (d < w) { px = x + d; py = y; } else if ((d -= w) < h) { px = x + w; py = y + d; } else if ((d -= h) < w) { px = x + w - d; py = y + h; } else { d -= w; px = x; py = y + h - d; }
      c.push(px + (r() - 0.5) * 0.8, py + (r() - 0.5) * 0.8, 0, tone, hue, side);
    }
    return;
  }
  for (let i = 0; i < m; i++) c.push(x + r() * w, y + r() * h, (r() - 0.5) * 6, tone * (0.7 + 0.3 * r()), hue, side);
}
// contorno di un rettangolo arrotondato (pulsante DOM)
export function pill(c, x, y, w, h, m, { hue = 0, tone = 1, side = 0, r = Math.random } = {}) {
  const rad = h / 2, straight = w - h, per = 2 * straight + TAU * rad;
  for (let i = 0; i < m; i++) {
    let d = r() * per, px, py;
    if (d < straight) { px = x + rad + d; py = y; }
    else if ((d -= straight) < Math.PI * rad) { const a = -Math.PI / 2 + d / rad; px = x + w - rad + Math.cos(a) * rad; py = y + rad + Math.sin(a) * rad; }
    else if ((d -= Math.PI * rad) < straight) { px = x + w - rad - d; py = y + h; }
    else { d -= straight; const a = Math.PI / 2 + d / rad; px = x + rad + Math.cos(a) * rad; py = y + rad + Math.sin(a) * rad; }
    c.push(px, py, 0, tone, hue, side);
  }
}

/* --- Territori: quattro oggetti in 3D (z in px), ruotati nello shader --- */

// PRODUCT: un flacone su piedistallo, superficie di rotazione campionata per area
export function productObject(c, cx, cy, S, m, r) {
  // profilo (raggio in funzione dell'altezza), in unità di S
  const prof = [[0, 0.2], [0.02, 0.27], [0.5, 0.28], [0.56, 0.26], [0.64, 0.12], [0.72, 0.09], [0.74, 0.1], [0.84, 0.1], [0.86, 0.085]];
  const radAt = (h) => {
    for (let i = 1; i < prof.length; i++) if (h <= prof[i][0]) { const [h0, r0] = prof[i - 1], [h1, r1] = prof[i]; return r0 + (r1 - r0) * ((h - h0) / (h1 - h0)); }
    return prof[prof.length - 1][1];
  };
  const body = Math.floor(m * 0.72), base = m - body, H = 0.86;
  for (let i = 0; i < body; i++) {
    // campionamento proporzionale alla circonferenza: densità uniforme sulla superficie
    let h, rad;
    do { h = r() * H; rad = radAt(h); } while (r() > rad / 0.28);
    const a = r() * TAU;
    // macrotexture: righe orizzontali sottilissime sul corpo (etichetta), più dense in alto
    const band = (Math.abs(Math.sin(h * 140)) < 0.18 && h > 0.12 && h < 0.46) ? 1 : 0.55;
    const lit = 0.45 + 0.55 * Math.max(0, Math.cos(a - 0.9));
    c.push(cx + Math.cos(a) * rad * S, cy + (0.43 - h) * S, Math.sin(a) * rad * S, Math.min(1, lit * band + 0.1), 0, 0);
  }
  // piedistallo: disco ellittico
  for (let i = 0; i < base; i++) {
    const a = r() * TAU, u = Math.sqrt(r()) * 0.46;
    c.push(cx + Math.cos(a) * u * S, cy + 0.45 * S + (r() - 0.5) * 2, Math.sin(a) * u * S, 0.35 + 0.3 * r(), 0, 0);
  }
}

// BRAND: una lettera monumentale estrusa (il "2" di 2Buttons)
export function brandObject(c, cx, cy, S, m, r, glyph) {
  for (let i = 0; i < m; i++) {
    const j = Math.floor(r() * glyph.m);
    const ex = glyph.edge[j];
    const z = ex ? (r() - 0.5) * 0.16 * S : (r() < 0.5 ? -0.08 : 0.08) * S;
    c.push(cx + (glyph.x[j] - 0.5) * S * 1.5, cy + (glyph.y[j] - 0.5) * S * 0.65, z, ex ? 1 : 0.55, 0, 0);
  }
}

// CULTURAL: un colonnato di archi che si allontana in profondità
export function culturalObject(c, cx, cy, S, m, r) {
  const arches = 6;
  for (let i = 0; i < m; i++) {
    const k = Math.floor(r() * arches);
    const z = (k - arches / 2) * 0.22 * S;
    const w = 0.34 * S, hp = 0.42 * S;
    const u = r();
    let x, y;
    const tone = 0.45 + 0.55 * (1 - k / arches);
    if (u < 0.36) { x = -w; y = hp / 2 - r() * hp; }
    else if (u < 0.72) { x = w; y = hp / 2 - r() * hp; }
    else if (u < 0.94) { const a = Math.PI * r(); x = -Math.cos(a) * w; y = -hp / 2 - Math.sin(a) * w; }
    else { x = (r() - 0.5) * 2 * w; y = hp / 2 + 2; }
    const th = (r() - 0.5) * 0.03 * S;
    c.push(cx + x + th, cy + y + 0.12 * S, z + th, tone, 0, 0);
  }
}

// DIGITAL: un campo di punti su una griglia piana (le onde sono nello shader)
export function digitalObject(c, cx, cy, S, m, r) {
  const n = Math.ceil(Math.sqrt(m));
  for (let i = 0; i < m; i++) {
    const gx = (i % n) / (n - 1) - 0.5, gz = Math.floor(i / n) / (n - 1) - 0.5;
    c.push(cx + gx * S * 1.5 + (r() - 0.5), cy + 0.1 * S, gz * S * 1.5, 0.6 + 0.4 * r(), 0, 0);
  }
}
