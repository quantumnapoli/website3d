// Albora. Il cordino: filo con peso vero (verlet), pomello fotografato, clic sintetizzato. Non sa niente di lampade.
import { ciclo, clamp, lerp, ridotto, immagine } from './_shared/engine/film/index.js';

/* ---------- il clic ---------- */
let ctx = null, rumore = null;
export const suono = { muto: false };
/** I browser lasciano suonare solo dopo un gesto: va chiamato dentro pointerdown, pointerup o keydown. */
export function sblocca() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A || suono.muto) return;
  if (!ctx) { ctx = new A(); rumore = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state === 'suspended') ctx.resume();
}
/** Interruttore a strappo: la linguetta che scatta (rumore cortissimo) e la molla (tre risonanze smorzate). */
export function clic(forza = 1, tono = 1) {
  if (!ctx || suono.muto || ctx.state !== 'running') return;
  const t = ctx.currentTime + 0.002, via = ctx.createGain(); via.gain.value = 0.5 * forza; via.connect(ctx.destination);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = rumore; f.type = 'bandpass'; f.frequency.value = 3400 * tono; f.Q.value = 0.9;
  g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.012); s.connect(f).connect(g).connect(via); s.start(t); s.stop(t + 0.05);
  for (const [hz, vol, coda] of [[1720, 0.32, 0.03], [2950, 0.16, 0.016], [215, 0.4, 0.045]]) {
    const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.setValueAtTime(hz * tono, t); o.frequency.exponentialRampToValueAtTime(hz * tono * 0.86, t + coda);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.0012); v.gain.exponentialRampToValueAtTime(0.0006, t + coda); o.connect(v).connect(via); o.start(t); o.stop(t + coda + 0.02);
  }
}

/* ---------- le due foto da colorare con la luce del momento ---------- */
const FOTO = {}; const pronte = Promise.all([['palla', 'media/pomello.webp'], ['corda', 'media/corda.webp']].map(([n, s]) => immagine(s).then((i) => { FOTO[n] = i; }, () => {})));
const cassetto = new Map();
/** La foto illuminata: moltiplica per il colore della luce e tiene la trasparenza. */
function illuminata(nome, w, rgb) {
  const i = FOTO[nome]; if (!i) return null; const q = rgb.map((c) => Math.round(clamp(c, 0, 255) / 6) * 6), chiave = `${nome}|${w}|${q}`; let c = cassetto.get(chiave); if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * i.naturalHeight) / i.naturalWidth); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${q})`; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(i, 0, 0, c.width, c.height);
  if (cassetto.size > 90) cassetto.delete(cassetto.keys().next().value); cassetto.set(chiave, c); return c;
}

const NODI = 11, SCATTO = 13, MOLLA = 38; // quanti px oltre il filo teso servono per il clic, e quanto cede al massimo
/** Un filo: punto d'attacco, lunghezza, pomello pesante in fondo. Coordinate in pixel della tela. */
class Filo {
  constructor(o) { Object.assign(this, { palla: 22, libero: false }, o); this.n = Array.from({ length: NODI + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 })); this.tiro = 1; this.preso = null; this.auto = null; this.sveglio = true; this.calma = 0; }
  get fondo() { return this.n[NODI]; }
  posa(x, y, l, palla) {
    const nuovo = this.x === undefined, dx = x - (this.x ?? x), dy = y - (this.y ?? y), k = nuovo ? 1 : l / this.l; this.x = x; this.y = y; this.l = l; if (palla) this.palla = palla;
    this.n.forEach((p, i) => { if (nuovo || Math.abs(k - 1) > 0.02 || Math.hypot(dx, dy) > 60) { p.x = p.px = x; p.y = p.py = y + (l * i) / NODI; } else { p.x += dx; p.px += dx; p.y += dy; p.py += dy; } }); this.sveglio = true;
  }
  spinta(vx, vy = 0) { const b = this.fondo; b.px -= vx / 120; b.py -= vy / 120; this.sveglio = true; this.calma = 0; }
  /** Uno strappo fatto dal sito (tasto, tocco veloce, «accendi tutto»): giù, clic, su. */
  strappo() { if (this.auto || this.preso) return; const b = this.fondo; this.auto = { t: 0, x: b.x, y: b.y, lato: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5), fatto: false }; this.sveglio = true; }
  _bersaglio(x, y) { const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy) || 1, m = d > this.l ? this.l + MOLLA * (1 - Math.exp(-(d - this.l) / MOLLA)) : d; this.oltre = m - this.l; return [this.x + (dx / d) * m, this.y + (dy / d) * m, Math.max(1, m / this.l)]; }
  passo(dt) {
    if (!this.sveglio) return false; const b = this.fondo; let meta = null;
    if (this.auto) { const a = this.auto; a.t += dt; const k = clamp(a.t / 0.13), y = this.y + this.l + 30 * k * (2 - k); meta = this._bersaglio(lerp(a.x, this.x + a.lato, k), lerp(a.y, y, k)); if (k >= 1 && !a.fatto) { a.fatto = true; this.scatta?.(true); } if (a.t > 0.19) { this.auto = null; meta = null; this.spinta(a.lato * 16, 0); this.molla?.(true); } }
    else if (this.preso) { meta = this.libero ? [this.preso.x, this.preso.y, 1] : this._bersaglio(this.preso.x, this.preso.y); if (!this.libero) { if (this.oltre > SCATTO && !this.preso.fatto) { this.preso.fatto = true; this.preso.da = 0; this.scatta?.(false); } if (this.preso.fatto && this.oltre > SCATTO * 0.5) { this.preso.da += dt; if (this.preso.da > 0.5) this.tieni?.(dt); } } }
    this.tiro = meta ? meta[2] : Math.max(1, lerp(1, this.tiro, Math.exp(-26 * dt)));
    const passi = Math.max(1, Math.min(6, Math.round(dt * 120))), h = dt / passi, g = 2500 * h * h, sm = Math.exp(-(ridotto ? 14 : 1.15) * h), smN = Math.exp(-(ridotto ? 14 : 2.4) * h), seg = (this.l * this.tiro) / NODI, M = this.n; let moto = 0;
    for (let s = 0; s < passi; s++) {
      M[0].x = this.x; M[0].y = this.y;
      for (let i = 1; i <= NODI; i++) { const p = M[i]; if (i === NODI && meta) { p.px = p.x; p.py = p.y; p.x = lerp(p.x, meta[0], 0.5); p.y = lerp(p.y, meta[1], 0.5); continue; } const k = i === NODI ? sm : smN, vx = (p.x - p.px) * k, vy = (p.y - p.py) * k; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g; }
      for (let r = 0; r < 18; r++) for (let i = 0; i < NODI; i++) { const a = M[i], c = M[i + 1], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1e-4; const wa = i ? 1 : 0, wc = i === NODI - 1 ? (meta ? 0 : 0.07) : 1, f = (d - seg) / d / (wa + wc || 1); a.x += dx * f * wa; a.y += dy * f * wa; c.x -= dx * f * wc; c.y -= dy * f * wc; }
    }
    moto = Math.hypot(b.x - b.px, b.y - b.py); this.calma = !meta && moto < 0.012 && this.tiro < 1.001 ? this.calma + dt : 0; if (this.calma > 0.5) this.sveglio = false; return true;
  }
  disegna(x, k) {
    const M = this.n, b = this.fondo, [r, g, bl] = this.luce(b.x, b.y), w = Math.max(1.5, this.palla * (this.palla > 40 ? 0.19 : 0.115));
    if (this.palla > 40 && FOTO.corda) { // da vicino si vede la treccia: la foto della corda segue il filo a pezzetti
      const c = illuminata('corda', Math.round(w * k), [r * 1.12, g * 1.12, bl * 1.12]), alto = c.height / k; let q = 0; for (let i = 0; i < NODI; i++) { const a = M[i], e = M[i + 1], L = Math.hypot(e.x - a.x, e.y - a.y), ang = Math.atan2(e.y - a.y, e.x - a.x) - Math.PI / 2; let fatto = 0; x.save(); x.translate(a.x, a.y); x.rotate(ang); while (fatto < L) { const da = q % alto, pezzo = Math.min(L - fatto, alto - da); if (pezzo < 0.05) { q += 0.05; fatto += 0.05; continue; } x.drawImage(c, 0, da * k, c.width, pezzo * k, -w / 2, fatto - 0.4, w, pezzo + 0.8); q += pezzo; fatto += pezzo; } x.restore(); }
    } else {
      const via = (o) => { x.beginPath(); x.moveTo(M[0].x + o, M[0].y); for (let i = 1; i < NODI; i++) x.quadraticCurveTo(M[i].x + o, M[i].y, (M[i].x + M[i + 1].x) / 2 + o, (M[i].y + M[i + 1].y) / 2); x.lineTo(b.x + o, b.y); }; x.lineCap = 'round';
      via(0); x.lineWidth = w; x.strokeStyle = `rgb(${r * 0.5},${g * 0.5},${bl * 0.52})`; x.stroke(); via(-w * 0.16); x.lineWidth = w * 0.6; x.strokeStyle = `rgb(${r * 0.98},${g * 0.95},${bl * 0.9})`; x.stroke();
    }
    const s = illuminata('palla', Math.round(this.palla * k), [r * 1.15, g * 1.15, bl * 1.15]); if (!s) return; const p = M[NODI - 1], ang = clamp(Math.atan2(b.y - p.y, b.x - p.x) - Math.PI / 2, -0.9, 0.9), h = this.palla * (s.height / s.width); x.save(); x.translate(b.x, b.y); x.rotate(ang); x.drawImage(s, -this.palla / 2, -h / 2, this.palla, h); x.restore();
  }
}

/** Una tela con dentro uno o più fili, ognuno col suo pulsante invisibile che segue il pomello. */
export class Cordini {
  constructor(tela) {
    this.tela = tela; this.cx = tela.getContext('2d'); this.fili = []; this.visibile = false; this.sporco = true; pronte.then(() => { this.sporco = true; });
    this._ro = new ResizeObserver(() => this.misura()); this._ro.observe(tela); new IntersectionObserver((v) => { this.visibile = v.at(-1).isIntersecting; this.sporco = true; }, { rootMargin: '10% 0px' }).observe(tela);
    ciclo((dt) => this._passo(dt));
    addEventListener('pointermove', (e) => { if (!this.visibile || e.pointerType !== 'mouse' || ridotto) return; const r = this.tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (const f of this.fili) { if (f.preso || f.auto || f.palla > 40) continue; const b = f.fondo; if (y < f.y || y > b.y + 26 || Math.abs(x - lerp(f.x, b.x, clamp((y - f.y) / f.l))) > 14) continue; f.spinta(clamp(e.movementX * 9, -150, 150)); } }, { passive: true });
  }
  aggiungi(o) {
    const f = new Filo(o); this.fili.push(f); const p = f.bottone; if (!p) return f; p.style.touchAction = 'none'; let id = null, x0, y0, t0, ox, oy, conDito = false;
    const qui = (e) => { const r = this.tela.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    p.addEventListener('pointerdown', (e) => { if (id !== null || e.button) return; id = e.pointerId; p.setPointerCapture(id); sblocca(); [x0, y0] = qui(e); t0 = e.timeStamp; const b = f.fondo; ox = b.x - x0; oy = b.y - y0; f.preso = { x: b.x, y: b.y, fatto: false }; f.sveglio = true; f.calma = 0; p.classList.add('preso'); f.afferra?.(); });
    p.addEventListener('pointermove', (e) => { if (e.pointerId !== id || !f.preso) return; const [x, y] = qui(e); f.preso.x = x + ox; f.preso.y = y + oy; f.muovi?.(f.preso); });
    const su = (e) => { if (e.pointerId !== id) return; id = null; conDito = true; setTimeout(() => { conDito = false; }, 400); p.classList.remove('preso'); sblocca(); const [x, y] = qui(e), fatto = f.preso?.fatto; f.preso = null; f.sveglio = true; f.lascia?.(); if (f.libero) return; if (fatto) f.molla?.(false); else if (e.type === 'pointerup' && Math.hypot(x - x0, y - y0) < 9 && e.timeStamp - t0 < 450) f.strappo(); };
    p.addEventListener('pointerup', su); p.addEventListener('pointercancel', su); p.addEventListener('dragstart', (e) => e.preventDefault()); p.addEventListener('contextmenu', (e) => e.preventDefault());
    p.addEventListener('click', () => { if (conDito || f.libero) return; sblocca(); f.strappo(); });
    return f;
  }
  misura() { const r = this.tela.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * k), h = Math.round(r.height * k); if (!w || !h) return; if (this.tela.width !== w || this.tela.height !== h) { this.tela.width = w; this.tela.height = h; } this.k = k; this.w = r.width; this.h = r.height; this.fili.forEach((f) => { const p = f.dove(r.width, r.height); f.posa(p.x, p.y, p.l, p.palla); }); this.sporco = true; }
  _passo(dt) {
    if (!this.visibile || !this.w) { for (const f of this.fili) if (f.auto) { const a = f.auto; f.auto = null; if (!a.fatto) f.scatta?.(true); } return; } // uno strappo cominciato e uscito dallo schermo non resta in sospeso
    let mosso = this.sporco; for (const f of this.fili) mosso = f.passo(dt) || mosso; if (!mosso) return; this.sporco = false;
    const x = this.cx; x.setTransform(this.k, 0, 0, this.k, 0, 0); x.clearRect(0, 0, this.w, this.h); x.imageSmoothingQuality = 'high'; for (const f of this.fili) { f.disegna(x, this.k); const b = f.fondo; if (f.bottone) f.bottone.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; }
  }
}
