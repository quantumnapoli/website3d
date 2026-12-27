// "Guida tu": stessa strada, stesso rider e stessa camera a inseguimento, ma la traiettoria la decide chi gioca.
// Ha l'interfaccia di Path (rider, cam, road, slope, g, F), quindi il motore non distingue la ripresa dalla guida.
// La fisica avanza a passi fissi e resta scritta in una memoria circolare: sfocatura, spruzzi e piede a terra leggono il passato recente.
import { Path, H, ss, noise, roughAt } from './motion.js';
import { Stormo } from './vita.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const R = 2400, G = 9.81, PRE = .28, TC = .62, RITORNO = .78;                                          // memoria di 10 s; tempi della spinta (motion.js)
const VOCI = ['y', 'x', 's', 'v', 'vel', 'vx', 'ax', 'head', 'lean', 'bump', 'crouch', 'push', 'passo', 'freno', 'raccolto', 'sguardo', 'tf', 't0', 'te'], CAM = ['x', 'y', 'z', 'yaw', 'roll', 'fa', 'fb', 'lp'];
/** auto in seconda fila: copia dell'auto parcheggiata n. "da", in un altro punto della strada */
export const FILA = [{ da: 3, x: -1.04, y: 20.0, giro: .03, tint: [.50, .66, .70] }, { da: 4, x: 1.02, y: 46.8, giro: -.035, tint: [.98, .90, .72] }, { da: 3, x: -.72, y: 78.2, giro: -.02, tint: [.92, .88, .80] }, { da: 1, x: 1.03, y: 118.6, giro: .03, tint: [.62, .74, .52] }];
export const ARRIVO = 168, BORDO = 3.60, STORMI = [58, 158];

export class Guida extends Path {
  /** ostacoli: [{ x0, x1, y0, y1, alto, nome }], coordinate della strada in metri */
  constructor(profile, ostacoli, { calmo = false } = {}) {
    super(profile); this.ost = ostacoli; this.calmo = calmo; const nuove = (L) => Object.fromEntries(L.map(k => [k, new Float64Array(R)])); this.F = nuove(VOCI); this.C = nuove(CAM);
    this.com = { sx: 0, su: false, giu: false, gx: 0, gy: 0 }; this.flock = new Stormo(this, 40, STORMI[0], true); this.su = () => {}; this.n = 0; this.daCapo();
  }
  g(a, t) { const f = clamp(t / H, Math.max(0, this.n - R + 2), this.n), i = Math.min(this.n, Math.floor(f)), j = Math.min(this.n, i + 1); return mix(a[i % R], a[j % R], f - i); }
  vicino(a, t) { return a[Math.round(clamp(t / H, Math.max(0, this.n - R + 2), this.n)) % R]; }
  get t() { return this.n * H; }

  /** Nuova discesa dalla cima: si parte in piedi, con la prima spinta gia' in corso, come nella ripresa */
  daCapo() { this.corsa = 0; this.punta = 0; this.tagli = 0; this.esito = null; this.stato = 'corsa'; this.metti(0, .38, 3.15, 0); this.flock.posa(this.t, STORMI[0]); this.zona = 0; }
  metti(y, x, v, ritardo = 0) {
    Object.assign(this, { y, x, v, h: 0, lean: 0, wl: 0, sxm: 0, bump: 0, cr: 0, crv: 0, rac: 0, fr: 0, sg: 0, ps: this.t + ritardo, te: .97, nato: this.t, pas: 1, no: false, colpo: 1.75, k: null, urto: null }); this.s = this.s || 0; this.fa = this.fa || 0; this.fb = this.fb || 0; this.ly = this.lp = 0;
    this.scrivi(); for (let i = 1; i < 8 && this.n - i >= 0; i++) for (const T of [this.F, this.C]) for (const k in T) T[k][(this.n - i) % R] = T[k][this.n % R];
  }
  scrivi() {
    const i = this.n % R, F = this.F, C = this.C, ax = G * Math.tan(this.lean), tf = this.t - this.ps; this.camera(H);
    F.y[i] = this.y; F.x[i] = this.x; F.s[i] = this.s; F.v[i] = this.v * Math.cos(this.h); F.vel[i] = this.v; F.vx[i] = this.v * Math.sin(this.h); F.ax[i] = ax; F.head[i] = this.h; F.lean[i] = this.lean; F.bump[i] = this.bump; F.crouch[i] = this.cr; F.raccolto[i] = this.rac; F.freno[i] = this.fr; F.sguardo[i] = this.sg;
    F.tf[i] = tf; F.t0[i] = this.ps; F.te[i] = this.te; F.passo[i] = ss(0, 1, this.pas); F.push[i] = ss(0, 1, this.pas) * (1 - ss(this.te + .18, this.te + .88, tf));
  }
  /** Porta la simulazione fino al tempo t */
  avanza(t) { while (this.n * H < t - 1e-9) this.passoFisico(); this.flock.passo(this.t, this.rider(this.t)); this.stormi(); }

  passoFisico() {
    const c = this.com, t = this.t, inCorsa = this.stato === 'corsa', arr = this.stato === 'arrivo'; let v = this.v, h = this.h, sx = inCorsa ? clamp(c.sx, -1, 1) : 0, su = inCorsa && c.su, giu = (inCorsa && c.giu) || arr;
    // peso del corpo: il comando diventa inclinazione con un po' di inerzia; lasciando i tasti la tavola torna a seguire la strada
    this.sxm += clamp(sx - this.sxm, -(Math.abs(sx) > Math.abs(this.sxm) ? 5 : 7) * H, (Math.abs(sx) > Math.abs(this.sxm) ? 5 : 7) * H); let ta = this.sxm * mix(.14, .45, clamp(v / 6.5)); if (this.sxm * h > 0) ta *= 1 - ss(.30, .62, Math.abs(h));
    const libero = 1 - Math.abs(this.sxm); let rotta = 0; if (arr) rotta = clamp((.4 - this.x) * .12, -.22, .22); ta += libero * clamp((rotta - h) * 1.35, -.34, .34) * clamp(v / 3); this.wl += ((ta - this.lean) * 46 - this.wl * 11.5) * H; this.lean += this.wl * H;
    this.h = h = clamp(h + clamp(G * Math.tan(this.lean) / Math.max(v, 2.6) * clamp(v / 1.2), -1.3, 1.3) * H, -.80, .80);
    // forze lungo la tavola: discesa, attrito, aria (meno, se raccolto), curva, freno a piede
    const sl = this.slope(this.y), tf = t - this.ps, spinge = tf < this.te + RITORNO; let a = -G * sl * Math.cos(h) / Math.hypot(1, sl) - .035 * G - mix(.0095, .0044, this.rac) * v * v - .55 * (this.lean / .4) ** 2;
    if (Math.abs(this.x) > BORDO - .06) a -= 1.4;                       // contro il cordolo si gratta e si rallenta
    if (this.fr > .6) a -= 4.4 * ss(.6, 1, this.fr) * (arr ? clamp(this.frenata / 3.1, 1, 1.9) : 1);
    if (!this.no && tf > TC - .02 && tf < this.te + .05 && this.stato !== 'urto') a += this.colpo / (this.te - TC);
    v = Math.max(0, v + a * H); if (giu && this.fr > .8 && v < .12) v = 0;
    // gesti
    if (giu && spinge && tf < TC) this.no = true; const vuoleFreno = giu && (tf > this.te || this.no), puo = !giu && this.fr < .05 && !spinge; this.pas = clamp(this.pas + (this.no ? -5 : 1 / PRE) * H); if (this.no && this.pas === 0) { this.no = false; this.pas = 1; this.ps = -1e3; } this.fr = clamp(this.fr + (vuoleFreno ? 1 / .30 : -1 / .34) * H);
    if (puo && ((su && v < 6.4) || (inCorsa && v < .9))) { this.ps = t + PRE; this.pas = 0; this.te = TC + clamp(1.45 / Math.max(v + .8, 1), .17, .35); this.colpo = mix(1.9, 1.1, clamp((v - 3) / 3.4)); }
    const vr = su && v >= 6.0 && !spinge && !giu && Math.abs(this.lean) < .30 ? 1 : 0; this.rac += (vr - this.rac) * 4.5 * H;
    const tfn = this.t - this.ps, cm = tfn < this.te + .45 ? .06 : giu ? .30 : 1; this.crv += ((cm - this.cr) * 30 - this.crv * 10.5) * H; this.cr = clamp(this.cr + this.crv * H, 0, 1.04);
    this.sg += ((clamp(this.h * 34 + this.sxm * 13, -34, 34)) - this.sg) * 6 * H; this.bump *= Math.exp(-H / .22);
    if (this.stato === 'urto') v *= Math.exp(-H / .05);
    this.v = v; this.x += v * Math.sin(h) * H; this.y += v * Math.cos(h) * H; this.s += v * H;
    if (inCorsa) { this.corsa += H; this.punta = Math.max(this.punta, v); this.contatti(); if (this.y >= ARRIVO && this.stato === 'corsa') this.arriva(); }
    this.n++; if (arr && this.v === 0 && !this.esito.fermo) { this.esito.fermo = true; this.su('fermo', this.esito); }
    if (this.stato === 'urto' && this.t - this.urto.t > .62) this.riparti(); this.scrivi();
  }
  contatti() {
    for (const o of this.ost) {
      const ax = .40, a0 = o.x0 - ax, a1 = o.x1 + ax, b0 = o.y0 - .62, b1 = o.y1 + .30; if (this.x < a0 || this.x > a1 || this.y < b0 || this.y > b1) continue;
      const lato = o.x0 + o.x1 < 0 ? 1 : -1, px = lato > 0 ? a1 - this.x : this.x - a0, vl = -lato * this.v * Math.sin(this.h);   // px: quanto si e' entrati dal lato della strada
      if (px > .30 || vl > 2.7) return this.sbatti(o.nome); this.x = lato > 0 ? a1 : a0; this.struscia(lato, Math.max(vl, 0));
    }
    if (Math.abs(this.x) > BORDO) { const lato = this.x > 0 ? -1 : 1, vl = -lato * this.v * Math.sin(this.h); if (vl > 5.2) return this.sbatti('marciapiede'); this.x = -lato * BORDO; this.struscia(lato, Math.max(vl, 0)); }
  }
  /** Colpo di striscio: la tavola rimbalza verso il centro e perde velocita' */
  struscia(lato, vl) { this.h = lato * Math.min(.14, .04 + vl * .05); this.lean = lato * .05; this.wl = 0; this.v *= 1 - Math.min(.35, .11 * vl); this.bump = Math.min(1.4, Math.max(this.bump, .30 + .35 * vl)); }
  sbatti(nome) { this.stato = 'urto'; this.urto = { t: this.t, nome }; this.bump = 1.6; this.tagli++; this.su('urto', nome); }
  riparti() {
    let y = Math.max(0, this.y - 15); this.stato = 'corsa'; this.metti(y, .30, 3.6, .10); const p = STORMI[this.zona]; if (this.flock.via < Infinity && p > y + 12) this.flock.posa(this.t, p); this.su('riparti');
  }
  arriva() { this.stato = 'arrivo'; this.frenata = this.v * this.v / (2 * 17); this.esito = { tempo: this.corsa, punta: this.punta, tagli: this.tagli, fermo: false }; this.su('arrivo', this.esito); }
  /** Quando il primo stormo e' lontano, gli stessi piccioni si fanno trovare piu' in basso */
  stormi() { const z = this.zona + 1; if (z < STORMI.length && this.flock.via < this.t - 5 && this.y < STORMI[z] - 42) { this.zona = z; this.flock.posa(this.t, STORMI[z]); } }
  /** Dissolvenza in nero dopo un urto e ripartenza (1 = immagine piena) */
  luce(t) { return this.stato === 'urto' ? 1 - ss(.10, .34, t - this.urto.t) : ss(.02, .42, t - this.nato); }
  metri() { return Math.max(0, ARRIVO - this.y); }

  rider(t) { const F = this.F, g = (k) => this.g(F[k], t), y = g('y'), x = g('x'); return { x, y, s: g('s'), v: g('v'), vel: g('vel'), ax: g('ax'), vx: g('vx'), z: this.road(x, y), head: g('head'), lean: g('lean'), slope: this.slope(y), rough: Math.min(1.5, roughAt(y) + ss(3.0, 3.5, Math.abs(x)) * .7 + this.g(F.bump, t)) }; }
  stile(t) { const F = this.F, t0 = this.vicino(F.t0, t); return { t0, te: this.vicino(F.te, t), tf: t - t0, crouch: this.g(F.crouch, t), push: this.g(F.push, t), passo: this.g(F.passo, t), freno: this.g(F.freno, t), raccolto: this.g(F.raccolto, t), sguardo: this.g(F.sguardo, t) }; }

  // ---------- camera: le stesse molle della ripresa, integrate mentre si guida
  camera(dt) {
    if (!this.com) return; const t = this.t, v = this.v, x = this.x, D = 4.50 + .18 * (noise(t * .4, 60)) + .30 * ss(7, 12, v); let k = this.k;
    if (!k) k = this.k = { x: x * .72 - .10, vx: 0, d: 4.55, vd: 0, yaw: .045, wy: 0, ro: 0, wr: 0 };
    k.vx += ((mix(.10, x, .72) + .18 * noise(t * .35, 50) - .10 - k.x) * 9 - k.vx * 5.4) * dt; k.x += k.vx * dt; k.vd += ((D - k.d) * 10 - k.vd * 5.8) * dt; k.d += k.vd * dt; const cy = this.y - k.d;
    for (const o of this.ost) if (cy > o.y0 - 1.6 && cy < o.y1 + .7) { const l = o.x0 + o.x1 < 0 ? 1 : -1, m = l > 0 ? o.x1 + .50 : o.x0 - .50; if ((k.x - m) * l < 0) { k.x += (m - k.x) * Math.min(1, 14 * dt); k.vx *= 1 - 6 * dt; } }     // mai dentro un'auto parcheggiata
    const ty = Math.atan2(x + .10 - k.x, k.d + 7.5) * .92; k.wy += ((ty - k.yaw) * 26 - k.wy * 9.5) * dt; k.yaw += k.wy * dt; k.wr += ((this.lean * (this.calmo ? 0 : .30) - k.ro) * 22 - k.wr * 8.6) * dt; k.ro += k.wr * dt;
    this.fa += (5.5 + v * .35) * dt; this.fb += (11 + v * .8) * dt; const c = this.com, m = (c.gx || c.gy ? 11 : 4.2) * dt; this.ly += (c.gx - this.ly) * m; this.lp += (c.gy - this.lp) * m;     // sguardo libero, che torna avanti da solo
    const i = this.n % R, C = this.C; C.x[i] = k.x; C.y[i] = cy; C.z[i] = this.zr(cy) + .055; C.yaw[i] = k.yaw + this.ly; C.roll[i] = k.ro * Math.cos(this.ly); C.fa[i] = this.fa; C.fb[i] = this.fb; C.lp[i] = this.lp;
  }
  mosso(t) { return this.calmo ? 0 : clamp(this.g(this.F.vel, t) / 2.5, .25, 1) + 1.6 * this.g(this.F.bump, t); }
}

/** Ingombri delle auto parcheggiate, ricavati dalla scena */
export function ostacoli(S, fila = []) {
  return [...S.inst, ...fila].filter(i => i.kind === 'car').map(i => {
    const P = S.models[i.mesh], lo = [0, 1, 2].map(k => Math.min(...P.map(e => e.lo[k]))), hi = [0, 1, 2].map(k => Math.max(...P.map(e => e.hi[k]))), m = i.m, X = [], Z = []; for (const a of [lo[0], hi[0]]) for (const b of [lo[1], hi[1]]) for (const c of [lo[2], hi[2]]) { X.push(m[0] * a + m[4] * b + m[8] * c + m[12]); Z.push(-(m[2] * a + m[6] * b + m[10] * c + m[14])); }
    return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Z), y1: Math.max(...Z), nome: i.fila ? 'fila' : i.mesh === 'bus' ? 'pulmino' : 'auto' };
  });
}
