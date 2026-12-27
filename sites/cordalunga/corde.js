// Corda che vibra davvero: somma di modi propri di una corda pizzicata in un punto, con smorzamento.
// La usano il palco (corde sopra la fotografia del violino) e tutte le corde tese della pagina.
export const N = 56;            // segmenti lungo la corda
const MODI = 7;
const SENI = Array.from({ length: MODI + 1 }, (_, n) => Float32Array.from({ length: N + 1 }, (_, i) => Math.sin(n * Math.PI * i / N)));

export class Vibra {
  constructor({ freq = 13, smorza = 1.5 } = {}) { this.freq = freq; this.smorza = smorza; this.colpi = []; this.tiro = null; }
  /** p = punto 0..1, a = ampiezza in unità di chi disegna (con segno) */
  pizzica(p, a, t = performance.now() / 1000) {
    p = Math.min(.94, Math.max(.06, p));
    const c = new Float32Array(MODI + 1);
    for (let n = 1; n <= MODI; n++) c[n] = 2 * a * Math.sin(n * Math.PI * p) / (n * n * Math.PI * Math.PI * p * (1 - p));
    this.colpi.push({ t, c, a: Math.abs(a) });
    if (this.colpi.length > 3) this.colpi.shift();
    this.tiro = null;
  }
  tira(p, d) { this.tiro = { p: Math.min(.97, Math.max(.03, p)), d }; }
  lascia(t) { if (!this.tiro) return null; const x = this.tiro; this.pizzica(x.p, x.d, t); return x; }
  viva(t = performance.now() / 1000) {
    this.colpi = this.colpi.filter((k) => k.a * Math.exp(-this.smorza * (t - k.t)) > .12);
    return !!this.tiro || this.colpi.length > 0;
  }
  /** spostamenti lungo la corda all'istante t */
  punti(t, out) {
    out.fill(0);
    if (this.tiro) {
      const { p, d } = this.tiro;
      for (let i = 0; i <= N; i++) { const u = i / N; out[i] = d * (u < p ? u / p : (1 - u) / (1 - p)); }
      return out;
    }
    for (const k of this.colpi) {
      const e = t - k.t; if (e < 0) continue;
      for (let n = 1; n <= MODI; n++) {
        const q = k.c[n] * Math.exp(-this.smorza * Math.pow(n, .75) * e) * Math.cos(2 * Math.PI * this.freq * n * e);
        if (Math.abs(q) < .02) continue;
        const s = SENI[n];
        for (let i = 0; i <= N; i++) out[i] += q * s[i];
      }
    }
    return out;
  }
}

// ───────── Suono: solo campioni registrati (Envato), mai prima di un gesto sulle corde
export const NOTE = ['mi', 'la', 're', 'sol'];      // dall'alto in basso, come nella fotografia
export const suono = {
  acceso: true, sbloccato: false, ctx: null, dati: null, buf: {}, ultimo: {}, ascolta: [],
  prepara() {
    if (this.dati) return;
    this.dati = Object.fromEntries(NOTE.map((n) => [n, fetch(`suoni/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]));
  },
  sblocca() {
    if (!this.acceso) return;
    this.prepara();
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.uscita = this.ctx.createGain(); this.uscita.gain.value = .75; this.uscita.connect(this.ctx.destination);
      for (const n of NOTE) this.buf[n] = this.dati[n].then((d) => (d ? this.ctx.decodeAudioData(d) : null)).catch(() => null);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this.sbloccato) { this.sbloccato = true; this.avvisa(); }
  },
  imposta(v) {
    this.acceso = v;
    if (this.uscita) this.uscita.gain.setTargetAtTime(v ? .75 : 0, this.ctx.currentTime, .03);
    if (v) this.sblocca();
    this.avvisa();
  },
  avvisa() { this.ascolta.forEach((f) => f(this)); },
  async suona(nota, forza = .7, dove = 0) {
    if (!this.acceso || !this.sbloccato || !this.ctx) return;
    const ora = performance.now(); if (ora - (this.ultimo[nota] || 0) < 70) return; this.ultimo[nota] = ora;
    const b = await this.buf[nota]; if (!b) return;
    const s = this.ctx.createBufferSource(); s.buffer = b;
    const g = this.ctx.createGain(); g.gain.value = .25 + .75 * Math.min(1, forza);
    s.connect(g);
    if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, dove)); g.connect(p); p.connect(this.uscita); } else g.connect(this.uscita);
    s.start();
  },
};

// ───────── Corde tese della pagina (SVG): dividono le sezioni e si possono pizzicare
const vive = new Set(); let gira = false;
function passo() {
  const t = performance.now() / 1000;
  for (const c of vive) { c.disegna(t); if (!c.corde.some((k) => k.v.viva(t))) { c.disegna(t); vive.delete(c); } }
  if (vive.size) requestAnimationFrame(passo); else gira = false;
}
const NS = 'http://www.w3.org/2000/svg';
export class Tesa {
  /** el: contenitore; n: quante corde; passoY: distanza; bordo: la zona sotto la prima corda prende il colore della sezione che comincia */
  constructor(el, { n = 1, passoY = 26, y0 = null, bordo = true, sonora = false, note = NOTE, fermo = false, spess = [1.6, 2, 2.5, 3.1] } = {}) {
    Object.assign(this, { el, n, passoY, bordo, sonora, note, fermo, y0 });
    this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('aria-hidden', 'true'); el.append(this.svg);
    if (bordo) { this.campo = document.createElementNS(NS, 'path'); this.campo.setAttribute('class', 'tesa__campo'); this.svg.append(this.campo); }
    this.corde = Array.from({ length: n }, (_, i) => {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'tesa__corda');
      const linee = ['scia', 'ombra', 'corpo', 'luce'].map((k) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'tesa__' + k); g.append(p); return p; });
      this.svg.append(g);
      const sp = spess[Math.min(i, spess.length - 1)];
      linee[0].style.strokeWidth = sp * 1.1; linee[1].style.strokeWidth = sp + 1.4; linee[2].style.strokeWidth = sp; linee[3].style.strokeWidth = Math.max(.6, sp * .34);
      return { v: new Vibra({ freq: 15 - i * 1.7, smorza: 1.5 }), linee, buf: new Float32Array(N + 1), buf2: new Float32Array(N + 1) };
    });
    this.misura(); new ResizeObserver(() => this.misura()).observe(el);
    if (!fermo) this.eventi();
  }
  misura() {
    const r = this.el.getBoundingClientRect(); this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.svg.setAttribute('viewBox', `0 0 ${this.w} ${this.h}`);
    this.base = this.corde.map((_, i) => (this.y0 != null ? this.y0 : (this.h - (this.n - 1) * this.passoY) / 2) + i * this.passoY);
    this.disegna(performance.now() / 1000);
  }
  via(y, b) { let d = ''; for (let i = 0; i <= N; i++) d += `${i ? 'L' : 'M'}${(i / N * this.w).toFixed(1)} ${(y + b[i]).toFixed(2)}`; return d; }
  disegna(t) {
    this.corde.forEach((c, i) => {
      c.v.punti(t, c.buf); c.v.punti(t - .022, c.buf2);
      const d = this.via(this.base[i], c.buf);
      c.linee[0].setAttribute('d', this.via(this.base[i], c.buf2)); c.linee[1].setAttribute('d', d); c.linee[2].setAttribute('d', d); c.linee[3].setAttribute('d', d);
      if (i === 0 && this.campo) this.campo.setAttribute('d', d + `L${this.w} ${this.base[0] + 34}L0 ${this.base[0] + 34}Z`);
      if (this.onVibra) this.onVibra(i, c.buf);
    });
  }
  avvia() { vive.add(this); if (!gira) { gira = true; requestAnimationFrame(passo); } }
  pizzica(i, p = .5, a = 10, conSuono = false) {
    if (this.fermo) return;
    const c = this.corde[i]; if (!c) return; c.v.pizzica(p, a); this.avvia();
    if (conSuono) suono.suona(this.note[i % 4], Math.abs(a) / 18, p * 2 - 1);
  }
  eventi() {
    let pr = null, preso = -1;
    const loc = (e) => { const r = this.el.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) * this.h / r.height, t: e.timeStamp }; };
    const max = () => (this.n > 1 ? Math.min(26, this.passoY * .48) : 30);
    this.el.addEventListener('pointerdown', (e) => {
      const q = loc(e); let k = -1, m = this.n > 1 ? this.passoY * .5 : 26;
      this.base.forEach((y, i) => { const d = Math.abs(q.y - y); if (d < m) { m = d; k = i; } });
      if (k < 0) return;
      suono.sblocca(); preso = k; pr = q;
      if (e.pointerType !== 'mouse') { const s = q.y > this.base[k] ? 1 : -1; this.pizzica(k, q.x, s * max() * .7, true); preso = -1; }
    });
    this.el.addEventListener('pointermove', (e) => {
      const q = loc(e);
      if (preso >= 0) {
        const d = q.y - this.base[preso]; this.corde[preso].v.tira(q.x, Math.max(-max() * 1.6, Math.min(max() * 1.6, d))); this.avvia();
        if (Math.abs(d) > max() * 1.6) this.molla(preso), preso = -1;
      } else if (pr) this.base.forEach((y, i) => {
        if ((pr.y - y) * (q.y - y) < 0) { const v = Math.abs(q.y - pr.y) / Math.max(1, q.t - pr.t); this.pizzica(i, q.x, Math.sign(q.y - pr.y) * Math.min(max(), 5 + v * 12), this.sonora); }
      });
      pr = q;
    });
    const su = () => { if (preso >= 0) { this.molla(preso); preso = -1; } };
    window.addEventListener('pointerup', su); this.el.addEventListener('pointerleave', () => { su(); pr = null; });
    window.addEventListener('pointercancel', () => { preso = -1; pr = null; });
  }
  molla(i) {
    const v = this.corde[i].v; const x = v.lascia() || (v.pizzica(.5, 12), { p: .5, d: 12 }); this.avvia();
    suono.suona(this.note[i % 4], Math.abs(x.d) / 26 + .2, x.p * 2 - 1);
  }
}
