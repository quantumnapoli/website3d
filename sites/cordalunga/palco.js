// Palco: la fotografia del violino appoggiata su un piano colorato, inquadrata come da una macchina da presa.
// Le corde vibranti sono state tolte dalla foto e si ridisegnano qui, nello stesso punto, con lo stesso spessore.
import { Vibra, NOTE, N, suono } from './corde.js';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => cl((v - a) / (b - a));
const dolce = (t) => t * t * t * (t * (6 * t - 15) + 10);
const mix = (a, b, t) => a + (b - a) * t;

// coordinate "logiche": la foto ritagliata misura 4000 × 1336
const L = 4000, A = 1336;
const X0 = (1046 - 100) * .8, X1 = (3843 - 100) * .8;
const TRACCE = [   // y(x) misurata sulla foto originale: mi, la, re, sol
  [3.66158478e-07, -4.12295001e-02, 8.27079745e+02, 4.9], [3.72536556e-07, -2.67080928e-02, 8.41702060e+02, 5.3],
  [2.60077220e-07, -5.10511386e-03, 8.55263177e+02, 6.0], [2.82628722e-07, 1.53521740e-02, 8.75178301e+02, 6.6],
];
const yCorda = (i, X) => { const x = X / .8 + 100, f = TRACCE[i]; return (f[0] * x * x + f[1] * x + f[2] - 230) * .8; };
const RIPOSO = TRACCE.map((_, i) => Float32Array.from({ length: N + 1 }, (_, k) => yCorda(i, mix(X0, X1, k / N))));

export const TEMPI = { suona: [.17, .40], tavola: [.50, .60], riccio: [.70, .80], fondo: [.90, 1.01] };

export class Palco {
  constructor(canvas, { fermo = false } = {}) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.fermo = fermo;
    this.T = 0; this.mx = 0; this.my = 0; this.ingresso = fermo ? 1 : 0; this.img = {};
    this.corde = TRACCE.map((_, i) => ({ v: new Vibra({ freq: 15.5 - i * 1.6, smorza: 1.35 }), b: new Float32Array(N + 1) }));
    this.orlo = [new Vibra({ freq: 5, smorza: .9 }), new Vibra({ freq: 5, smorza: .9 })]; this.oB = new Float32Array(N + 1);
    this.misura();
  }
  async carica() {
    const p = Math.min(innerWidth, innerHeight * 2) * Math.min(2, devicePixelRatio) > 1100 ? '' : '-p';
    const uno = async (k, f) => { const i = new Image(); i.src = `media/${f}.webp`; await i.decode().catch(() => {}); this.img[k] = i; };
    await Promise.all([uno('violino', 'violino' + p), uno('violinoO', 'violino-ombra')]);
    this.resto = Promise.all([uno('riccio', 'riccio' + p), uno('riccioO', 'riccio-ombra'), uno('fondo', 'fondo' + p), uno('fondoO', 'fondo-ombra')]);
  }
  misura() {
    const r = this.c.getBoundingClientRect(); this.w = r.width || innerWidth; this.h = r.height || innerHeight; this.alto = this.w < this.h * .92;
    const d = Math.min(this.alto ? 2 : 1.6, devicePixelRatio || 1); this.d = d;
    this.c.width = Math.round(this.w * d); this.c.height = Math.round(this.h * d);
    const { w, h } = this;
    if (!this.alto) {
      const s0 = Math.min(1.06 * w / L, h * .655 / A);
      this.K = [
        { cx: 2000, cy: 668, s: s0, ax: w * 1.018 - 2000 * s0, ay: h * .59 },
        { cx: 2290, cy: 500, s: w / 1560, ax: w * .5, ay: h * .44 },
        { cx: 2790, cy: 790, s: w / 1420, ax: w * .60, ay: h * .50 },
      ];
    } else {
      const s0 = h * 1.1 / L;
      this.K = [
        { cx: 0, cy: 490, s: s0, ax: w * .73, ay: h * .165 },
        { cx: 2250, cy: 500, s: Math.max(h / 1500, w / 900), ax: w * .5, ay: h * .47 },
        { cx: 2790, cy: 760, s: Math.max(h / 1300, w / 800), ax: w * .5, ay: h * .36 },
      ];
    }
  }
  camera() {
    const T = this.T, K = this.K;
    const a = dolce(span(T, .035, TEMPI.suona[0])), b = dolce(span(T, TEMPI.suona[1], TEMPI.tavola[0]));
    let p = K[0], q = K[1], t = a; if (b > 0) { p = K[1]; q = K[2]; t = b; }
    const o = {}; for (const k of ['cx', 'cy', 'ax', 'ay']) o[k] = mix(p[k], q[k], t);
    o.s = Math.exp(mix(Math.log(p.s), Math.log(q.s), t));
    // mentre il piano cambia colore la ripresa prosegue nella stessa direzione
    const via = span(T, TEMPI.tavola[1] - .02, TEMPI.riccio[0]); o[this.alto ? 'ay' : 'ax'] += (this.alto ? -.22 * this.h : -.10 * this.w) * via * via;
    const f = 1 - .75 * Math.max(a, 0);
    o.ax += this.mx * 12 * f + (this.fermo ? 0 : Math.sin(this.t * .55) * 3.5 * f); o.ay += this.my * 9 * f + (this.fermo ? 0 : Math.cos(this.t * .43) * 4 * f);
    if (this.ingresso < 1) { const e = 1 - Math.pow(1 - this.ingresso, 4); o[this.alto ? 'ay' : 'ax'] += (1 - e) * (this.alto ? this.h : this.w); }
    return (this.cam = o);
  }
  versoSchermo(X, Y, o = this.cam) { return this.alto ? [o.ax - (Y - o.cy) * o.s, o.ay + (X - o.cx) * o.s] : [o.ax + (X - o.cx) * o.s, o.ay + (Y - o.cy) * o.s]; }
  versoFoto(x, y, o = this.cam) { return this.alto ? [o.cx + (y - o.ay) / o.s, o.cy - (x - o.ax) / o.s] : [o.cx + (x - o.ax) / o.s, o.cy + (y - o.ay) / o.s]; }
  _tela(cx, cy, s, ax, ay) { const { x, d } = this; if (this.alto) x.setTransform(0, s * d, -s * d, 0, (ax + cy * s) * d, (ay - cx * s) * d); else x.setTransform(s * d, 0, 0, s * d, (ax - cx * s) * d, (ay - cy * s) * d); }
  _foto(k, W, H, forza = 1) {
    const { x } = this, f = this.img[k], o = this.img[k + 'O']; if (!f || !f.naturalWidth) return;
    if (o && o.naturalWidth) {
      const p = W * .0803, dx = 26 + this.mx * -14, dy = 58 + this.my * -12, [ox, oy] = this.alto ? [dy, -dx] : [dx, dy];
      x.globalAlpha = .34 * forza; x.drawImage(o, -p + ox * 1.6, -p + oy * 1.6, W + 2 * p, H + 2 * p);
      x.globalAlpha = .42 * forza; x.drawImage(o, -p + ox * .45, -p + oy * .45, W + 2 * p, H + 2 * p); x.globalAlpha = 1;
    }
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(f, 0, 0, W, H);
  }
  _piano(colore) {   // piano colorato con una luce di finestra molto morbida
    const { x, w, h, d } = this; x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = colore; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, h * .1, w * .8, h); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(.45, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(20,10,50,.10)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  _corde(o) {
    const { x, t } = this; this._tela(o.cx, o.cy, o.s, o.ax, o.ay); x.lineJoin = 'round'; x.lineCap = 'butt';
    const passoX = (X1 - X0) / N, fine = 1 / o.s;
    this.corde.forEach((c, i) => {
      const r = RIPOSO[i], sp = Math.max(TRACCE[i][3], 1.15 * fine), viva = c.v.viva(t), giri = viva && !c.v.tiro ? 7 : 1;
      // ombra sottile della corda sulla tavola
      c.v.punti(t, c.b); x.beginPath(); for (let k = 0; k <= N - 2; k++) { const y = r[k] + c.b[k] * .7 + 17; k ? x.lineTo(X0 + k * passoX, y) : x.moveTo(X0, y); }
      x.strokeStyle = 'rgba(30,2,8,.20)'; x.lineWidth = sp * 1.5; x.stroke();
      for (let g = giri - 1; g >= 0; g--) {    // scia: la corda che oscilla si vede sfumata, come dal vero
        c.v.punti(t - g * .0052, c.b); x.beginPath();
        for (let k = 0; k <= N; k++) { const y = r[k] + c.b[k]; k ? x.lineTo(X0 + k * passoX, y) : x.moveTo(X0, y); }
        x.globalAlpha = giri === 1 ? 1 : g === 0 ? .8 : .42 * (1 - g / giri);
        if (g === 0) { x.strokeStyle = '#3a2a2a'; x.lineWidth = sp + 1.8; x.stroke(); }
        x.strokeStyle = i === 0 ? '#dcd8d2' : '#c9c1b4'; x.lineWidth = sp; x.stroke();
        if (g === 0) {
          if (i > 0 && o.s > .55) { x.setLineDash([1.6, 1.5]); x.strokeStyle = 'rgba(70,55,50,.42)'; x.lineWidth = sp; x.stroke(); x.setLineDash([]); }
          x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = sp * .36; x.stroke();
        }
      }
      x.globalAlpha = 1;
    });
  }
  _sotto(k, t, bordoSotto) {   // ritaglia la zona sotto l'orlo k (una corda che sale); restituisce il tracciato
    const { x, w, h, d } = this; const y = h * (1.06 - 1.14 * t); this.orlo[k].punti(this.t, this.oB);
    const p = new Path2D(); for (let i = 0; i <= N; i++) { const Y = y + this.oB[i]; i ? p.lineTo(i / N * w, Y) : p.moveTo(0, Y); }
    const z = new Path2D(p); z.lineTo(w, h + 5); z.lineTo(0, h + 5); z.closePath(); x.setTransform(d, 0, 0, d, 0, 0); return { p, z, y };
  }
  _orlo(p) { const { x, d } = this; x.setTransform(d, 0, 0, d, 0, 0); x.strokeStyle = 'rgba(29,18,51,.75)'; x.lineWidth = 4.4; x.stroke(p); x.strokeStyle = '#d6cfc4'; x.lineWidth = 3; x.stroke(p); x.strokeStyle = '#fff'; x.lineWidth = 1; x.stroke(p); }
  disegna(t) {
    this.t = t; const { x, w, h, T } = this, col = this.colori; const o = this.camera();
    const u1 = dolce(span(T, TEMPI.tavola[1], TEMPI.riccio[0])), u2 = dolce(span(T, TEMPI.riccio[1], TEMPI.fondo[0]));
    [u1, u2].forEach((u, k) => { if (u > .02 && u < .98) { if (!this['p' + k]) { this['p' + k] = 1; this.orlo[k].pizzica(.3 + .4 * k, 34, t); } } else this['p' + k] = 0; });
    if (u1 < 1) { this._piano(col.a); this._tela(o.cx, o.cy, o.s, o.ax, o.ay); this._foto('violino', L, A); this._corde(o); }
    if (u1 > 0 && u2 < 1) {
      const c = this._sotto(0, u1); x.save(); if (u1 < 1) x.clip(c.z); this._piano(col.b);
      const e = dolce(span(T, TEMPI.tavola[1], TEMPI.riccio[0] + .02)), g = span(T, TEMPI.riccio[0], TEMPI.fondo[0]);
      if (!this.alto) { const s = Math.min(w * .985 / 2600, h * .8 / 963); this._tela(0, 0, s, w * (-.30 * (1 - e)) - 6 - g * w * .03, h * .13 + g * h * .02); }
      else { const s = Math.min(h * .70 / 2600, w * .80 / 963); this._tela(0, 0, s, w * .90, -8 - h * .3 * (1 - e) - g * h * .02); }
      this._foto('riccio', 2600, 963); x.restore(); if (u1 < 1) this._orlo(c.p);
    }
    if (u2 > 0) {
      const c = this._sotto(1, u2); x.save(); if (u2 < 1) x.clip(c.z); this._piano(col.c);
      const e = dolce(span(T, TEMPI.riccio[1], TEMPI.fondo[0] + .03)), g = span(T, TEMPI.fondo[0], 1);
      if (!this.alto) { const s = Math.min(w * 1.07 / 3000, h * .78 / 1090); this._tela(0, 545, s, w * 1.045 - 3000 * s + (1 - e) * w * .35 - g * w * .02, h * .605); }
      else { const s = Math.min(h * .9 / 3000, w * .86 / 1090); this._tela(0, 545, s, w * .5, h * .10 + (1 - e) * h * .4 - g * h * .02); }
      this._foto('fondo', 3000, 1090); x.restore(); if (u2 < 1) this._orlo(c.p);
    }
  }
  /** spostamento in pixel della corda del mi alla coordinata schermo x (serve alle lettere del nome) */
  onda(xs) { const o = this.cam; if (!o || this.alto) return 0; const [X] = this.versoFoto(xs, 0); const k = (X - X0) / (X1 - X0) * N; let s = 0; for (const c of this.corde) { if (k > 0 && k < N && c.v.colpi.length) s += c.b[Math.round(k)]; } return s * o.s; }
  pizzica(i, p, px, conSuono = true) { const s = this.cam?.s || .4; this.corde[i].v.pizzica(p, px / s); if (conSuono) suono.suona(NOTE[i], Math.abs(px) / 20, p * 1.4 - .7); this.onPizzica?.(i); }
  max() { return cl(9 + (this.cam?.s || .4) * 26, 10, 34); }
  eventi(el) {
    let pr = null, preso = -1, inizio = null;
    const loc = (e) => { const r = this.c.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; const [X, Y] = this.versoFoto(x, y); return { X, Y, x, y, t: e.timeStamp, u: (X - X0) / (X1 - X0) }; };
    const attivo = () => this.T < TEMPI.tavola[1] + .02 && this.cam;
    const dist = (q, i) => (q.Y - yCorda(i, q.X)) * this.cam.s;
    el.addEventListener('pointerdown', (e) => {
      if (!attivo() || e.target.closest('a,button,.etichetta')) return; const q = loc(e); if (q.u < 0 || q.u > 1) return;
      let k = -1, m = e.pointerType === 'mouse' ? 18 : 30; for (let i = 0; i < 4; i++) { const d = Math.abs(dist(q, i)); if (d < m) { m = d; k = i; } }
      if (k >= 0) { suono.sblocca(); preso = k; inizio = q; if (e.pointerType === 'mouse') e.preventDefault(); } pr = q;
    });
    el.addEventListener('pointermove', (e) => {
      if (!attivo()) return; const q = loc(e);
      if (preso >= 0) {
        const d = dist(q, preso), M = this.max() * 1.7; this.corde[preso].v.tira(cl(q.u, .04, .96), cl(d, -M, M) / this.cam.s);
        if (Math.abs(d) > M) { this._molla(preso); preso = -1; }
      } else if (pr && q.u > 0 && q.u < 1) for (let i = 0; i < 4; i++) {
        const a = dist(pr, i), b = dist(q, i); if (a * b < 0) { if (e.pointerType !== 'mouse') suono.sblocca(); const v = Math.abs(b - a) / Math.max(1, q.t - pr.t); this.pizzica(i, q.u, Math.sign(b - a) * Math.min(this.max(), 5 + v * 11)); }
      }
      pr = q; el.classList.toggle('su-corda', q.u > 0 && q.u < 1 && [0, 1, 2, 3].some((i) => Math.abs(dist(q, i)) < 14));
    });
    window.addEventListener('pointerup', (e) => { if (preso >= 0) { suono.sblocca(); this._molla(preso, inizio); preso = -1; } if (e.pointerType !== 'mouse') pr = null; });
    window.addEventListener('pointercancel', () => { if (preso >= 0) this.corde[preso].v.tiro = null; preso = -1; pr = null; });
    el.addEventListener('pointerleave', () => { pr = null; });
  }
  _molla(i, q) {
    const v = this.corde[i].v, x = v.tiro, m = this.max() * .8 / this.cam.s; const p = x ? x.p : q ? q.u : .6, d = x && Math.abs(x.d) > m * .3 ? x.d : m;
    v.pizzica(p, d); suono.suona(NOTE[i], Math.abs(d) * this.cam.s / 26 + .25, p * 1.4 - .7); this.onPizzica?.(i);
  }
}
