// La copertina: il foglio marmorizzato, il pezzo scelto e il quaderno della foto (quattro angoli misurati, omografia, tela del dorso).
import { immagine, foto } from './_shared/engine/film/index.js';

export const ANGOLI = [[817.5, 105.6], [1510.6, 106.5], [1512, 1137.6], [814.5, 1138]]; // su foto 2200 × 1235
export const TOPPA = [688, 100, 129, 1046]; // la striscia di tela, stesse misure dei file tela-*.webp
const PIENO = 0.674; // larghezza / altezza della copertina

/** Matrice 3×3 che porta il quadrato unitario sui quattro angoli dati (senso orario da in alto a sinistra). */
export function verso(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, a = x1 - x2, b = x3 - x2, c = y1 - y2, d = y3 - y2, D = a * d - b * c, g = (sx * d - b * sy) / D, h = (a * sy - sx * c) / D;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
export function inversa(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((x) => x / D);
}

export const stampa = {
  tela: document.createElement('canvas'), sua: false, punto: [0.5, 0.5], zoom: 1.1, versione: 0,
  /** Finché nessuno disegna, la copertina porta la carta fotografata. */
  async base() { const i = await immagine(foto('media/marmo')), c = this.tela; if (this.sua) return; c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); this.versione++; },
  get aspetto() { return this.tela.width / this.tela.height; },
  /** Pezzo del foglio che finisce sulla copertina: [x, y, larghezza, altezza] da 0 a 1. */
  get pezzo() { const a = this.aspetto, z = this.zoom, w = (a > PIENO ? PIENO / a : 1) / z, h = (a > PIENO ? 1 : a / PIENO) / z; return [this.punto[0] * (1 - w), this.punto[1] * (1 - h), w, h]; },
  sposta(dx, dy) { const [, , w, h] = this.pezzo, p = this.punto; p[0] = Math.min(1, Math.max(0, p[0] - dx * w / Math.max(0.02, 1 - w))); p[1] = Math.min(1, Math.max(0, p[1] - dy * h / Math.max(0.02, 1 - h))); this.versione++; },
};

let _bianco = null; const _toppe = {};
/** Disegna il quaderno finito in un canvas 2D. vista: la parte di foto da mostrare, in pixel della foto grande. */
export async function componi(c, w, h, vista, tela, foglio = stampa.tela, pezzo = stampa.pezzo) {
  _bianco ??= await immagine('media/bianco.webp'); const T = _toppe[tela] ??= await immagine(`media/tela-${tela}.webp`);
  const x = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const k = w / vista[2]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.imageSmoothingQuality = 'high';
  x.setTransform(k, 0, 0, k, -vista[0] * k, -vista[1] * k); x.drawImage(_bianco, 0, 0, 2200, 1235);
  if (vista[0] < 0) x.drawImage(_bianco, 0, 0, 3, 1235, vista[0] - 2, 0, 4 - vista[0], 1235); const oltre = vista[0] + vista[2] - 2200; if (oltre > 0) x.drawImage(_bianco, 2196, 0, 3, 1235, 2198, 0, oltre + 4, 1235); // il piano continua oltre la foto
  if (vista[1] < 0) x.drawImage(_bianco, 0, 0, 2200, 3, 0, vista[1] - 2, 2200, 4 - vista[1]); const giu = vista[1] + vista[3] - 1235; if (giu > 0) x.drawImage(_bianco, 0, 1231, 2200, 3, 0, 1233, 2200, giu + 4);
  x.drawImage(T, TOPPA[0], TOPPA[1], TOPPA[2], TOPPA[3]);
  // la carta si stende a strisce orizzontali, ognuna con i suoi estremi veri; poi si moltiplica una volta sola: restano luce e ombre della foto
  const [A, B, C, D] = ANGOLI, n = 48, [px, py, pw, ph] = pezzo, sw = foglio.width, sh = foglio.height, nuova = () => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
  const t = document.createElement('canvas'); t.width = Math.ceil(700 * k); t.height = Math.ceil(1036 * k); const y = t.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(foglio, px * sw, py * sh, pw * sw, ph * sh, 0, 0, t.width, t.height);
  const steso = nuova(), z = steso.getContext('2d'); z.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) { const a = i / n, q = 1 / n, xa = A[0] + (D[0] - A[0]) * a, ya = A[1] + (D[1] - A[1]) * a, xb = B[0] + (C[0] - B[0]) * a, yb = B[1] + (C[1] - B[1]) * a, al = (D[1] - A[1]) * q, piu = i < n - 1 ? 1.06 : 1; z.setTransform(k * (xb - xa), k * (yb - ya), 0, k * al, k * (xa - vista[0]), k * (ya - vista[1])); z.drawImage(t, 0, a * t.height, t.width, Math.min(t.height * q * piu, t.height * (1 - a)), 0, 0, 1, piu); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(steso, 0, 0);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; return c;
}
export function scarica(c, nome) {
  c.toBlob(async (b) => { if (!b) return; const f = new File([b], nome, { type: b.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }, 'image/jpeg', 0.93);
}
