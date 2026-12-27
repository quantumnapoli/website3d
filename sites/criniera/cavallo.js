// Il cavallo: tre andature riprese dal vero, scontornate fotogramma per fotogramma e chiuse in un ciclo di falcata.
// Ogni fotogramma è 1480x800 con il busto sempre alla stessa ascissa e il terreno sempre alla stessa altezza.
export const FR = { w: 1480, h: 800, busto: 845, terra: 772 };
// n: fotogrammi del ciclo; cad: falcate al secondo; via: velocità del terreno (altezze di fotogramma al secondo); colpi: quando ogni zoccolo tocca (fase 0..1)
// ordine degli zoccoli: anteriore sinistro, anteriore destro, posteriore sinistro, posteriore destro
export const AND = {
  1: { k: 'p', nome: 'Passo', n: 35, cad: 0.82, via: 0.62, colpi: [0, 0.51, 0.77, 0.26] },
  2: { k: 't', nome: 'Trotto', n: 25, cad: 1.18, via: 1.45, colpi: [0.86, 0.38, 0.38, 0.86] },
  3: { k: 'g', nome: 'Galoppo', n: 28, cad: 1.5, via: 3.3, colpi: [0.28, 0.46, 0.07, 0.28] },
};
const picc = Math.min(window.innerWidth, window.innerHeight) < 700 && window.innerWidth < 900;
const cart = picc ? 'cav-p' : 'cav';
const cache = {};

async function uno(url) {
  try {
    const b = await (await fetch(url)).blob();
    if (window.createImageBitmap) return await createImageBitmap(b);
  } catch (e) { /* si passa all'immagine normale */ }
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
}
/** Carica un'andatura (una volta sola). primo: basta il primo fotogramma. */
export function carica(a, primo = false) {
  const c = cache[a] || (cache[a] = { f: [], pronta: false });
  const url = (i) => `media/${cart}/${AND[a].k}${String(i).padStart(2, '0')}.webp`;
  if (primo) return c.f[0] ? Promise.resolve() : uno(url(0)).then((i) => { c.f[0] = c.f[0] || i; });
  if (!c.p) c.p = Promise.all(Array.from({ length: AND[a].n }, (_, i) => (c.f[i] ? 0 : uno(url(i)).then((m) => { c.f[i] = m; })))).then(() => { c.pronta = c.f.every(Boolean); });
  return c.p;
}
export const pronta = (a) => !!(cache[a] && cache[a].pronta);
export const fotogramma = (a, fase) => { const c = cache[a]; if (!c) return null; if (!c.pronta) return c.f[0] || null; return c.f[Math.floor((((fase % 1) + 1) % 1) * AND[a].n)]; };

/** Tela con densità adatta allo schermo. */
export function tela(cv, max = 1.75) {
  const x = cv.getContext('2d'); const t = { cv, x, W: 0, H: 0 };
  t.misura = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, max);
    if (!r.width) return; t.W = r.width; t.H = r.height; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingQuality = 'high';
  };
  t.misura(); new ResizeObserver(t.misura).observe(cv); return t;
}

const om = document.createElement('canvas'); om.width = 370; om.height = 200; const ox = om.getContext('2d', { willReadFrequently: false });
/** Ombra vera: la sagoma del fotogramma, schiacciata a terra e sfumata. */
export function ombra(x, img, cx, gy, h, col, forza = 0.34) {
  ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, 370, 200); ox.drawImage(img, 0, 0, 370, 200); ox.globalCompositeOperation = 'source-in'; ox.fillStyle = col; ox.fillRect(0, 0, 370, 200);
  const q = h / FR.h, w = FR.w * q;
  x.save(); x.globalAlpha *= forza; x.translate(cx, gy - h * 0.004); x.transform(1, 0, 0.55, -0.17, 0, 0);
  const y0 = -FR.terra * q; // la terra resta il punto fermo della proiezione
  x.drawImage(om, -FR.busto * q, y0, w, h); x.globalAlpha *= 0.5; x.drawImage(om, -FR.busto * q - h * 0.012, y0 - h * 0.03, w, h); x.restore();
}
export function disegna(x, img, cx, gy, h) { const q = h / FR.h; x.drawImage(img, cx - FR.busto * q, gy - FR.terra * q, FR.w * q, h); }

/** Stato del passo: fase sempre in avanti, cambio di andatura con una dissolvenza breve. */
export class Falcata {
  constructor() { this.a = 1; this.pre = 0; this.mix = 1; this.fase = 0; this.v = 1; this.colpo = [0, 0, 0, 0]; this.strada = 0; }
  passo(dt, v, spinta = 0) {
    this.v += (v - this.v) * Math.min(1, dt * 5);
    const vuole = this.v > 2.5 ? 3 : this.v > 1.5 ? 2 : 1;
    if (vuole !== this.a && this.mix >= 1 && pronta(vuole)) { this.pre = this.a; this.a = vuole; this.mix = 0; }
    this.mix = Math.min(1, this.mix + dt / 0.17);
    const A = AND[this.a], cad = A.cad * (1 + spinta), prima = this.fase; this.fase += cad * dt;
    this.nuovi = [];
    A.colpi.forEach((c, i) => { if (Math.floor(this.fase - c) > Math.floor(prima - c)) { this.colpo[i] = 1; this.nuovi.push(i); } else this.colpo[i] = Math.max(0, this.colpo[i] - dt * cad * 3.2); });
    const i0 = Math.floor(this.v), t = this.v - i0, va = AND[Math.max(1, Math.min(3, i0))].via, vb = AND[Math.max(1, Math.min(3, i0 + 1))].via;
    this.via = (va + (vb - va) * t) * (1 + spinta); this.strada += this.via * dt;
  }
  disegna(x, cx, gy, h, colOmbra, forza) {
    const im = fotogramma(this.a, this.fase); if (!im) return false;
    const old = this.mix < 1 && this.pre ? fotogramma(this.pre, this.fase) : null, m = this.mix * this.mix * (3 - 2 * this.mix);
    if (colOmbra) ombra(x, m > 0.5 || !old ? im : old, cx, gy, h, colOmbra, forza);
    if (old) { // il vecchio resta pieno finché il nuovo non lo copre: niente cavallo trasparente
      if (m < 0.5) { disegna(x, old, cx, gy, h); x.globalAlpha = m * 2; disegna(x, im, cx, gy, h); x.globalAlpha = 1; } else { x.globalAlpha = 2 - m * 2; disegna(x, old, cx, gy, h); x.globalAlpha = 1; disegna(x, im, cx, gy, h); }
    } else disegna(x, im, cx, gy, h);
    return true;
  }
}
