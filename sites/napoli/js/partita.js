// Una partita di "Guida tu": tastiera, mouse e dito diventano comandi, la guida diventa fotogrammi e scritte a schermo.
import { Guida, ostacoli, FILA, ARRIVO } from './guida.js';
const TASTI = { ArrowLeft: 'sx', KeyA: 'sx', ArrowRight: 'dx', KeyD: 'dx', ArrowUp: 'su', KeyW: 'su', ArrowDown: 'giu', KeyS: 'giu' }, CHIAVE = 'napoli-migliore';
const URTI = { fila: 'Un’auto in seconda fila.', auto: 'Hai preso un’auto parcheggiata.', pulmino: 'Hai preso il pulmino.', marciapiede: 'Hai preso il marciapiede.' };
const num = (x, d = 1) => x.toFixed(d).replace('.', ','), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class Partita {
  /** R: motore; ui: { $, gl, calmo, nota, fine } */
  constructor(R, ui) {
    this.R = R; this.ui = ui; this.film = [R.path, R.flock]; const fila = R.secondaFila(FILA); this.g = new Guida(R.S.profile, ostacoli(R.S, fila), { calmo: ui.calmo }); this.g.su = (e, d) => this.evento(e, d); this.attiva = false; this.t = 0; this.giu = new Set(); this.dita = new Map(); this.ascolta();
  }
  entra() { this.attiva = true; this.R.segui(this.g, this.g.flock, true); this.daCapo(); this.ui.$('legenda').hidden = false; this.visto = 0; }
  esci() { this.attiva = false; this.lascia(); this.R.segui(...this.film); this.ui.$('esito').hidden = true; this.ui.$('legenda').hidden = true; this.ui.nota(''); }
  daCapo() { this.g.avanza(this.t); this.g.daCapo(); this.R.reset = true; this.chiude = 0; this.ui.$('esito').hidden = true; this.ui.nota(''); this.scritte(true); }
  lascia() { this.giu.clear(); this.dita.clear(); Object.assign(this.g.com, { sx: 0, su: false, giu: false, gx: 0, gy: 0 }); for (const b of ['spingi', 'frena']) this.ui.$(b).classList.remove('premuto'); }

  passo(dt) {
    this.t += dt; const g = this.g; g.avanza(this.t); this.R.frame(this.t, dt, { fade: g.luce(this.t) }); this.scritte();
    if (this.avviso && this.t > this.avviso) { this.avviso = 0; this.ui.nota(''); }
    if (this.visto >= 0) { this.visto += dt * (g.com.sx ? 3 : 1); if (this.visto > 11) { this.visto = -1; this.ui.$('legenda').hidden = true; } }      // la legenda resta finche' non si e' presa la mano
    if (this.chiude && this.t > this.chiude) { this.chiude = 0; this.ui.fine(); }
  }
  fermo() { this.R.frame(this.t, 0, { fade: this.g.luce(this.t) }); }
  scritte(forza) { const g = this.g, $ = this.ui.$, v = Math.round(g.v * 3.6), m = Math.round(g.metri()); if (forza || v !== this._v) { this._v = v; $('vel').firstElementChild.textContent = v; } if (forza || m !== this._m) { this._m = m; $('metri').textContent = m + ' m'; $('strada').style.setProperty('--q', (100 - m / ARRIVO * 100).toFixed(1) + '%'); } }

  evento(e, d) {
    if (e === 'urto') { this.ui.nota(URTI[d] + ' Riparti da poco prima.'); this.avviso = this.t + 3; }
    if (e === 'riparti') this.R.reset = true;
    if (e === 'arrivo') {
      let m = 0; try { m = +localStorage.getItem(CHIAVE) || 0; if (!m || d.tempo < m) localStorage.setItem(CHIAVE, d.tempo.toFixed(2)); } catch { /* memoria del browser non disponibile */ }
      const urti = d.tagli === 0 ? 'nessun urto' : d.tagli === 1 ? 'un urto' : d.tagli + ' urti'; this.ui.$('tempo-fatto').textContent = `In fondo in ${num(d.tempo)} s`;
      this.ui.$('dettagli').textContent = `Punta di ${Math.round(d.punta * 3.6)} km/h, ${urti}. ` + (!m ? 'Da battere la prossima volta.' : d.tempo < m ? `Hai migliorato di ${num(Math.max(.1, m - d.tempo))} s.` : `Il tuo migliore è ${num(m)} s.`);
      this.ui.$('legenda').hidden = true; this.visto = -1; this.lascia();
    }
    if (e === 'fermo') { this.ui.$('esito').hidden = false; this.ui.$('rifai').focus({ preventScroll: true }); this.chiude = this.t + 5; }
  }

  comandi() { const c = this.g.com, k = this.giu; let sx = (k.has('dx') ? 1 : 0) - (k.has('sx') ? 1 : 0), gx = 0, gy = 0; for (const d of this.dita.values()) { if (d.tipo === 'curva') sx += d.v; else { gx += d.gx; gy += d.gy; } } c.sx = clamp(sx, -1, 1); c.su = k.has('su'); c.giu = k.has('giu'); c.gx = clamp(gx, -1.30, 1.30); c.gy = clamp(gy, -.34, .56); }
  ascolta() {
    const { gl, $ } = this.ui, vivo = (f) => (e) => { if (this.attiva) f(e); };
    addEventListener('keydown', vivo((e) => { const k = TASTI[e.code]; if (e.ctrlKey || e.metaKey || e.altKey) return; if (k) { e.preventDefault(); this.giu.add(k); this.comandi(); } else if (e.code === 'KeyR') this.ui.rifai(); }));
    addEventListener('keyup', vivo((e) => { const k = TASTI[e.code]; if (k) { this.giu.delete(k); this.comandi(); } })); addEventListener('blur', vivo(() => this.lascia()));
    // mouse: trascinare gira lo sguardo. Dito: nella parte bassa curva, in quella alta gira lo sguardo
    gl.addEventListener('pointerdown', vivo((e) => { gl.setPointerCapture?.(e.pointerId); this.dita.set(e.pointerId, { tipo: e.pointerType !== 'mouse' && e.clientY > innerHeight * .38 ? 'curva' : 'sguardo', x: e.clientX, y: e.clientY, v: 0, gx: 0, gy: 0 }); }));
    gl.addEventListener('pointermove', vivo((e) => { const d = this.dita.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (d.tipo === 'curva') d.v = clamp(dx / clamp(innerWidth * .2, 54, 110), -1, 1); else { const k = 2.4 / Math.max(innerWidth, 700); d.gx = -dx * k; d.gy = dy * k; } this.comandi(); }));
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) gl.addEventListener(n, vivo((e) => { if (this.dita.delete(e.pointerId)) this.comandi(); }));
    for (const [id, k] of [['spingi', 'su'], ['frena', 'giu']]) { const b = $(id), via = () => { this.giu.delete(k); b.classList.remove('premuto'); this.comandi(); }; b.addEventListener('pointerdown', vivo((e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); this.giu.add(k); b.classList.add('premuto'); this.comandi(); })); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, vivo(via)); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
  }
}
