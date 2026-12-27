// PASSOLEGNO — geometria della posa. Le stesse formule disegnano la stanza in WebGL, gli schemi dall'alto e la pianta del preventivo.
// Una doga: centro (x, y) in metri, asse lungo (ax, ay), larghezza lungo (wx, wy), taglio delle teste (shear), misure L × W.
export const SCHEMI = {
  italiana: { nome: 'Spina italiana', L: 0.72, W: 0.12, sfrido: 0.12 },
  ungherese: { nome: 'Spina ungherese', L: 0.72, W: 0.12, sfrido: 0.15 },
  correre: { nome: 'A correre', L: 1.2, W: 0.16, sfrido: 0.07 },
};
const Q = Math.SQRT1_2;
export const caso = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Doghe che coprono il rettangolo [x0,x1] × [y0,y1]. scala ingrandisce le doghe. */
export function posa(tipo, x0, y0, x1, y1, scala = 1) {
  const S = SCHEMI[tipo], L = S.L * scala, W = S.W * scala, out = [];
  const fuori = (x, y, r) => x < x0 - r || x > x1 + r || y < y0 - r || y > y1 + r;
  const metti = (x, y, ax, ay, shear, l = L) => { if (!fuori(x, y, (l + W) * 0.5)) out.push({ x, y, ax, ay, wx: -ay, wy: ax, shear, L: l, W }); };
  if (tipo === 'correre') {
    const righe = Math.ceil((x1 - x0) / W) + 1;
    for (let r = 0; r < righe; r++) { const off = ((r * 0.381966) % 1) * L; for (let y = y0 - off; y < y1 + L; y += L) metti(x0 + (r + 0.5) * W, y + L / 2, 0, 1, 0); }
  } else if (tipo === 'ungherese') {
    // teste tagliate a 45°: colonne di doghe parallele che si guardano a V
    const c = (L - W) * Q, passo = W / Q, l = c / Q; let k = 0;
    for (let x = x0 - 0.02; x < x1 + c; x += c, k++) { const s = k % 2 ? -1 : 1; for (let y = y0 - c; y < y1 + c; y += passo) { const d = { x: x + c / 2, y, ax: Q, ay: s * Q, wx: -s * Q, wy: Q, shear: s, L: l, W }; if (!fuori(d.x, d.y, l * 0.45)) out.push(d); } }
  } else {
    // teste dritte: ogni doga si appoggia al fianco della vicina. Reticolo in unità W ruotato di 45°
    const n = Math.round(L / W), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / W * 0.75) + n;
    const gira = (a, b) => [cx + (a - b) * Q * W, cy + (a + b) * Q * W];
    for (let i = -R; i <= R; i++) for (let m = -Math.ceil(R / n); m <= Math.ceil(R / n); m++) {
      let [x, y] = gira(i + 2 * n * m + n / 2, i + 0.5); metti(x, y, Q, Q, 0);
      [x, y] = gira(i + 0.5, i + 1 + 2 * n * m + n / 2); metti(x, y, -Q, Q, 0);
    }
  }
  return out;
}

/** Disegna una doga su canvas 2D. img = tavola delle 8 doghe (256 × 1536 l'una), px = pixel per metro. */
export function disegna(c, img, d, k, px, ombra = 0) {
  const L = d.L * px, W = d.W * px, col = Math.floor(caso(k + 3) * 8);
  c.save(); c.transform(d.wx, d.wy, -d.ax, -d.ay, 0, 0); // x = larghezza, y = lunghezza
  const s = d.shear, t = (x) => -x * s; // teste oblique
  c.beginPath(); c.moveTo(-W / 2, -L / 2 + t(-W / 2)); c.lineTo(W / 2, -L / 2 + t(W / 2)); c.lineTo(W / 2, L / 2 + t(W / 2)); c.lineTo(-W / 2, L / 2 + t(-W / 2)); c.closePath();
  if (ombra > 0.01) { c.shadowColor = `rgba(20,33,61,${0.34 * Math.min(1, ombra * 3)})`; c.shadowBlur = 6 + 46 * ombra; c.shadowOffsetX = 26 * ombra; c.shadowOffsetY = 40 * ombra; c.fillStyle = '#caa'; c.fill(); c.shadowColor = 'transparent'; }
  c.save(); c.clip(); c.imageSmoothingQuality = 'high'; const g = s ? W / 2 : 0;
  c.drawImage(img, col * 256 + 3, 6, 250, 1524, -W / 2 - 0.5, -L / 2 - g - 0.5, W + 1, L + 2 * g + 1);
  c.globalAlpha = 0.1; c.fillStyle = caso(k + 40) > 0.5 ? '#000' : '#fff'; c.globalAlpha = caso(k + 77) * 0.1; c.fillRect(-W, -L, 2 * W, 2 * L); c.restore();
  c.strokeStyle = 'rgba(40,24,10,.42)'; c.lineWidth = Math.max(0.7, px * 0.0016); c.stroke(); c.restore();
}
