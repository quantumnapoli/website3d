// Contenitori di vetro: due immagini con la stessa inquadratura (vuoto e pieno); il livello taglia la seconda.
// Le misure sono in centimetri, le stesse della scena renderizzata.
const EL = Math.sin(5.5 * Math.PI / 180), CO = Math.cos(5.5 * Math.PI / 180);
export const BOTTIGLIA = { alt: 25.2, quadro: 25.2 * 1.075, rap: 540 / 1350, min: 1.05, max: 22.6, r: [[1, 3], [1.2, 3.62], [1.9, 3.92], [16.2, 3.93], [17.1, 3.87], [18.42, 3.48], [19.87, 2.69], [21.02, 2.06], [22.2, 1.85], [23, 1.83]] };
export const VASO = { alt: 11.6, quadro: 11.6 * 1.075, rap: 1, min: 1, max: 9.75, r: [[0.86, 3], [1.12, 3.64], [1.9, 3.96], [8, 3.98], [8.57, 3.95], [9.17, 3.71], [9.64, 3.33], [9.8, 3.27]] };
export const quota = (c, z, h) => h * (0.5 - ((z - c.alt / 2) * CO) / c.quadro);
export const raggio = (c, z, h) => { const t = c.r; let i = 1; while (i < t.length - 1 && t[i][0] < z) i++; const [a, ra] = t[i - 1], [b, rb] = t[i], k = Math.min(1, Math.max(0, (z - a) / (b - a))); return (ra + (rb - ra) * k) * 1.075 * h / c.quadro; };
/** Disegna il contenitore con il livello a quota z (cm). x,y = angolo in alto a sinistra, h = altezza. onda: inclinazione del pelo in radianti */
export function versa(g, c, vuoto, pieno, x, y, h, z, onda = 0) {
  const w = h * c.rap; g.drawImage(vuoto, x, y, w, h); if (z <= c.min + 0.02) return;
  const cx = x + w / 2, q = y + quota(c, z, h), r = raggio(c, z, h) + h * 0.0015, ry = r * EL * 1.15, d = Math.tan(onda) * r;
  g.save(); g.beginPath(); g.moveTo(x - 4, q - d); g.lineTo(cx - r, q - d); g.bezierCurveTo(cx - r, q + ry * 1.33 - d, cx + r, q + ry * 1.33 + d, cx + r, q + d); g.lineTo(x + w + 4, q + d); g.lineTo(x + w + 4, y + h + 4); g.lineTo(x - 4, y + h + 4); g.closePath(); g.clip(); g.drawImage(pieno, x, y, w, h); g.restore();
  g.save(); g.translate(cx, q); g.rotate(onda); g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 7); const s = g.createLinearGradient(-r, 0, r, 0); s.addColorStop(0, '#c2210f'); s.addColorStop(0.35, '#ea4c32'); s.addColorStop(0.7, '#dc3520'); s.addColorStop(1, '#b81d0d'); g.fillStyle = s; g.fill(); g.lineWidth = Math.max(1, h * 0.0016); g.strokeStyle = 'rgb(255 170 145 / .7)'; g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0.1, Math.PI - 0.1); g.stroke(); g.restore();
  g.save(); g.globalAlpha = 0.55; g.beginPath(); g.rect(x, q - ry * 1.4, w, ry * 2); g.clip(); g.drawImage(vuoto, x, y, w, h); g.restore();
}
export const carica = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => ok(i); i.src = u; });
/** Fotogrammi: tutti scaricati, solo una finestra tenuta decodificata */
export function sequenza(dir, n, raggioF = 9) {
  const blob = [], bmp = new Map(), corso = new Set(); let ora = 0;
  const apri = (i) => { if (!blob[i] || bmp.has(i) || corso.has(i)) return; corso.add(i); createImageBitmap(blob[i]).then((b) => { corso.delete(i); if (Math.abs(i - ora) > raggioF + 3) b.close(); else bmp.set(i, b); }, () => corso.delete(i)); };
  const vai = (i) => { ora = i; for (const [k, b] of bmp) if (Math.abs(k - i) > raggioF + 3) { b.close(); bmp.delete(k); } for (let d = 0; d <= raggioF; d++) { if (i + d < n) apri(i + d); if (i - d >= 0) apri(i - d); } };
  const prendi = (i) => fetch(`${dir}${String(i).padStart(2, '0')}.webp`).then((r) => r.blob()).then((b) => { blob[i] = b; if (Math.abs(i - ora) <= raggioF) apri(i); }).catch(() => {});
  const pronta = (async () => { await Promise.all([0, 1, 2, 3].map(prendi)); (async () => { for (let i = 4; i < n; i += 6) await Promise.all([...Array(6)].map((_, k) => (i + k < n ? prendi(i + k) : 0))); })(); })();
  return { pronta, vai, da(i) { vai(i); for (let d = 0; d < n; d++) { if (bmp.has(i - d)) return bmp.get(i - d); if (bmp.has(i + d)) return bmp.get(i + d); } return null; } };
}
