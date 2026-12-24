// LEGATORIA CARTAFITTA — il filo: un trefolo ritorto posato lungo un tracciato
let base = null; const tinte = new Map();
export const caricaFilo = () => new Promise((ok) => { const i = new Image(); i.onload = () => { base = i; ok(); }; i.onerror = ok; i.src = 'media/filo.png'; });
function tinto(col) {
  if (tinte.has(col)) return tinte.get(col); const c = document.createElement('canvas'); c.width = 180; c.height = 48; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(base, 0, 0, 180, 48);
  const d = x.getImageData(0, 0, 180, 48), p = d.data, C = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16) / 255);
  for (let i = 0; i < p.length; i += 4) { const s = .3 + p[i] / 255 * 1.02; for (let k = 0; k < 3; k++) p[i + k] = 255 * Math.min(1, (s < 1 ? C[k] * Math.pow(s, 1 + .25 * (1 - C[k])) : C[k] + (s - 1) * .6 * (1 - C[k]) + (s - 1) * .3)); }
  x.putImageData(d, 0, 0); tinte.set(col, c); return c;
}
// curva morbida per punti dati, campionata a passo costante; restituisce [x, y, angolo]
export function liscia(P, passo = 3) {
  const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4)); for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v); o.push([f(0), f(1)]); } }
  o.push(P[P.length - 1]); return passa(o, passo);
}
export function passa(o, passo = 3) {
  const r = []; let resto = 0; for (let i = 1; i < o.length; i++) { const [x0, y0] = o[i - 1], dx = o[i][0] - x0, dy = o[i][1] - y0, L = Math.hypot(dx, dy); if (!L) continue; let s = resto; for (; s < L; s += passo) r.push([x0 + dx * s / L, y0 + dy * s / L, 0]); resto = s - L; }
  for (let i = 0; i < r.length; i++) { const a = r[Math.max(0, i - 2)], b = r[Math.min(r.length - 1, i + 2)]; r[i][2] = Math.atan2(b[1] - a[1], b[0] - a[0]); } r.passo = passo; return r;
}
export function corda(x, r, sp, col, da = 0, a = r.length, ombra = .28) {
  if (!base || a - da < 1) return; const c = tinto(col), sw = r.passo * 48 / sp;
  if (ombra) { x.save(); x.globalAlpha = ombra; x.strokeStyle = '#0b0d22'; x.lineWidth = sp * .82; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); for (let i = da; i < a; i++) i > da ? x.lineTo(r[i][0] + sp * .16, r[i][1] + sp * .24) : x.moveTo(r[i][0] + sp * .16, r[i][1] + sp * .24); x.stroke(); x.restore(); }
  for (let i = da; i < a; i++) { const [X, Y, A] = r[i]; x.save(); x.translate(X, Y); x.rotate(A); x.drawImage(c, (i * sw) % (180 - sw), 0, sw, 48, -r.passo * .1, -sp / 2, r.passo * 1.45, sp); x.restore(); }
}
export function foro(x, X, Y, r) { x.fillStyle = 'rgba(11,13,34,.72)'; x.beginPath(); x.ellipse(X, Y, r, r * .82, 0, 0, 7); x.fill(); }
