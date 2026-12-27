// Montamondo: il cantiere. Una sequenza di fotogrammi disegnata su canvas con la sua inquadratura, che avanza a scatti: ogni scatto è un pezzo e fa «tac».
import { Sequenza, ciclo, segui, clamp, dolce, foto, immagine, ridotto } from './_shared/engine/film/index.js';
import { tac } from './suono.js';

export const stretto = () => matchMedia('(max-width: 760px), (max-aspect-ratio: 21/20)').matches;
export const FOTO = 2200 / 1235; // proporzioni delle foto e dei fotogrammi
export const PEZZI = { eiffel: 24, colosseo: 18, tower: 18, taj: 9, opera: 16 };
export const MATERIA = { eiffel: 'ferro', colosseo: 'pietra', tower: 'acciaio', taj: 'marmo', opera: 'ceramica' };

/** Una sola sequenza per monumento in tutta la pagina. */
const sequenze = {};
export const sequenza = (k) => (sequenze[k] ??= new Sequenza(`media/monta-${k}`, { subito: false }));
/** Libera la memoria dei fotogrammi decodificati quando il cantiere è lontano (restano i file, si ridecodificano al volo). */
export function riposa(k) { const s = sequenze[k]; if (!s) return; for (const [i, b] of s.bmp) if (b !== s.attuale) { b.close(); s.bmp.delete(i); } }

/** Da avanzamento continuo ad avanzamento a pezzi: quasi tutto il movimento sta nella prima metà dello scatto, poi il pezzo è a posto. */
export const aPezzi = (p, n) => { const x = clamp(p) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return clamp((i + .9 * dolce(clamp(f / .5)) + .1 * f) / n); };

/** Conta i pezzi posati e suona. */
export class Scatti {
  constructor(k) { this.k = k; this.n = PEZZI[k]; this.i = null; this.colpo = 0; }
  passa(p, muto) {
    const i = Math.floor(clamp(p) * this.n + .58); if (this.i === null || muto) { this.i = i; return 0; } if (i === this.i) return 0;
    const giu = i < this.i, salto = Math.abs(i - this.i); this.i = i; if (salto > 5) return 0; tac(MATERIA[this.k], i / this.n, giu); this.colpo = giu ? -1 : 1; return this.colpo;
  }
}

/** Il disegno a puntini del monumento finito: [x, y, quando] in decimillesimi della foto e centesimi di montaggio, dal basso in su. */
let punti; const puntini = () => (punti ??= fetch(new URL('media/puntini.json', import.meta.url)).then((r) => r.json()).then((o) => { for (const k in o) o[k].sort((a, b) => b[1] - a[1]); return o; }).catch(() => ({})));

/** Canvas 2D a tutta scena. inquadra(p, L, A) → { x, y, w } in pixel CSS: dove sta la foto. */
export class Cantiere {
  constructor(canvas, k, { inquadra, cambia, tinta } = {}) {
    Object.assign(this, { canvas, k, inquadra, cambia }); this.cx = canvas.getContext('2d', { alpha: false }); this.p = 0; this.meta = 0; this.fino = 0; this.finoMeta = 0; this.vista = false; this.scatti = new Scatti(k); this.colpo = 0; this.tinta = tinta; this.traccia = ridotto ? 1 : 0; this.fondo = '#fff';
    this.seq = sequenza(k); this.cx.fillStyle = '#fff'; new ResizeObserver(() => this.misura()).observe(canvas); this.misura();
    new IntersectionObserver((v) => { this.vista = v[0].isIntersecting; this.sporco = true; }, { rootMargin: '5% 0px' }).observe(canvas);
    ciclo((dt) => this.passo(dt));
  }
  carica() { if (this._c) return this._c; if (this.tinta) puntini().then((o) => { this.punti = o[this.k]; this.sporco = true; }); immagine(foto(`media/${this.k}`)).then((i) => { this.hd = i; this.sporco = true; }); return (this._c = this.seq.carica()); }
  misura() {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return; this.L = r.width; this.A = r.height; this.d = d;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } this.disegna();
  }
  vai(p, secco) { this.meta = clamp(p); if (secco) { this.p = this.meta; this.scatti.passa(this.meta, true); this.sporco = true; } }
  passo(dt) {
    if (!this.vista) return; const g = aPezzi(this.meta, this.scatti.n), prima = this.p;
    this.p = Math.abs(g - this.p) < 2e-4 ? g : segui(this.p, g, 24, dt); const c = this.scatti.passa(this.meta); if (c) this.colpo = c;
    if (Math.abs(this.colpo) > .01) { this.colpo = segui(this.colpo, 0, 16, dt); this.sporco = true; } else this.colpo = 0;
    this.seq.vai(this.p, true); const alla = this.p > .998 && this.hd && (this.seq.n ? this.seq._indice() === this.seq.n - 1 : 0) ? 1 : 0; const f = this.fino; this.fino = Math.abs(alla - f) < .01 ? alla : segui(f, alla, alla ? 7 : 30, dt);
    if (this.punti && this.traccia < 1 && this.seq.attuale) { this.traccia = Math.min(1, this.traccia + dt / 1.5); this.sporco = true; }
    if (prima !== this.p || f !== this.fino || this.ver !== this.seq.versione || this.sporco) this.disegna();
  }
  disegna() {
    if (!this.L) return; this.sporco = false; const x = this.cx, b = this.seq.attuale; this.ver = this.seq.versione; const q = this.inquadra(this.p, this.L, this.A); this.q = q; const h = q.w / FOTO;
    x.setTransform(this.d, 0, 0, this.d, 0, 0); x.fillStyle = this.fondo; x.fillRect(0, 0, this.L, this.A); x.imageSmoothingQuality = 'high'; const y = q.y + this.colpo * 2.2;
    if (b && this.fino < 1) x.drawImage(b, q.x, y, q.w, h); if (this.hd && this.fino > 0) { x.globalAlpha = this.fino; x.drawImage(this.hd, q.x, y, q.w, h); x.globalAlpha = 1; }
    if (this.punti && this.p < 1) { // ogni punto resta finché il suo pezzo non lo copre
      const r = clamp(q.w * .00095, .85, 1.7), quanti = this.punti.length * this.traccia, ora = this.p * 100; x.fillStyle = this.tinta; x.beginPath(); for (let i = 0; i < quanti; i++) { const [a, c, t] = this.punti[i]; if (ora >= t) continue; const X = q.x + a / 1e4 * q.w, Y = y + c / 1e4 * h; x.moveTo(X + r, Y); x.arc(X, Y, r, 0, 6.2832); } x.fill();
    }
    this.cambia?.(this.p, q);
  }
}
