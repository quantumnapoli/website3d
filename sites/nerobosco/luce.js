// NEROBOSCO — attrezzi per disegnare: immagini, sequenza, buio con torcia, tartufo tagliato a filo
export const carica = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => ok(i); i.src = u; });
export const tela = (cv, max = 1.5) => { const g = cv.getContext('2d'), d = Math.min(devicePixelRatio || 1, max), r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = 'high'; return [r.width, r.height]; };
export const caso = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** figura centrata in x,y larga w; gx = giro sull'asse orizzontale, per far volteggiare le lamelle */
export function fig(g, im, x, y, w, rot = 0, gx = 0, a = 1) {
  if (!im?.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth;
  g.save(); if (a < 1) g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); if (gx) { const c = Math.cos(gx); g.scale(1, Math.sign(c || 1) * Math.max(.07, Math.abs(c))); } g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}
/** il buio: una tela piccola con il cerchio della torcia bucato, poi stesa sopra */
export class Buio {
  constructor() { this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); }
  stendi(g, W, H, luci, alfa, tinta = '7 27 21') {
    if (alfa <= 0) return; const k = .25, w = Math.ceil(W * k), h = Math.ceil(H * k), b = this.g; if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h); b.fillStyle = `rgb(${tinta} / ${alfa})`; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'destination-out';
    for (const [x, y, r, f = 1] of luci) { const q = b.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k); q.addColorStop(0, `rgb(0 0 0 / ${f})`); q.addColorStop(.52, `rgb(0 0 0 / ${f * .94})`); q.addColorStop(.74, `rgb(0 0 0 / ${f * .58})`); q.addColorStop(.9, `rgb(0 0 0 / ${f * .15})`); q.addColorStop(1, 'rgb(0 0 0 / 0)'); b.fillStyle = q; b.fillRect((x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k); }
    g.drawImage(this.c, 0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'soft-light'; for (const [x, y, r, f = 1] of luci) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgb(255 247 214 / ${.62 * f})`); q.addColorStop(.6, `rgb(255 244 200 / ${.3 * f})`); q.addColorStop(1, 'rgb(255 244 200 / 0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore();
  }
}
/** buca irregolare con il fondo scuro */
export function buca(g, x, y, r, s = 1, sch = .8) {
  if (r < 2) return; const n = 140, p = (k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r * k * (1 + .07 * Math.sin(a * 3 + s) + .045 * Math.sin(a * 7 + s * 2) + .022 * Math.sin(a * 13 + s * 3) + .012 * Math.sin(a * 29 + s)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * sch); } g.closePath(); };
  g.save(); g.fillStyle = 'rgb(150 98 62 / .55)'; p(1.09); g.fill(); g.fillStyle = 'rgb(58 32 19 / .75)'; p(1.03); g.fill(); const q = g.createRadialGradient(x, y + r * .25, r * .1, x, y, r); q.addColorStop(0, '#0f0805'); q.addColorStop(.7, '#1b0f09'); q.addColorStop(1, '#3a2114'); g.fillStyle = q; p(1); g.fill(); g.restore();
}
/** fotogrammi: tutti scaricati, solo una finestra tenuta decodificata */
export function sequenza(dir, n, raggio = 8) {
  const blob = [], bmp = new Map(), corso = new Set(); let ora = 0, avviata = false;
  const apri = (i) => { if (!blob[i] || bmp.has(i) || corso.has(i)) return; corso.add(i); createImageBitmap(blob[i]).then((b) => { corso.delete(i); if (Math.abs(i - ora) > raggio + 3) b.close(); else bmp.set(i, b); }, () => corso.delete(i)); };
  const vai = (i) => { ora = i; for (const [k, b] of bmp) if (Math.abs(k - i) > raggio + 3) { b.close(); bmp.delete(k); } for (let d = 0; d <= raggio; d++) { if (i + d < n) apri(i + d); if (i - d >= 0) apri(i - d); } };
  const prendi = (i) => fetch(`${dir}${String(i).padStart(2, '0')}.webp`).then((r) => r.blob()).then((b) => { blob[i] = b; if (Math.abs(i - ora) <= raggio) apri(i); }).catch(() => {});
  return { async avvia() { if (avviata) return; avviata = true; for (let i = 0; i < n; i += 6) await Promise.all([...Array(6)].map((_, k) => (i + k < n ? prendi(i + k) : 0))); }, da(i) { vai(i); for (let d = 0; d < n; d++) { if (bmp.has(i - d)) return bmp.get(i - d); if (bmp.has(i + d)) return bmp.get(i + d); } return null; } };
}
