// Rimbombo, il suono: quattro voci sintetizzate, un giro di sedici passi da registrare, tre manopole vere. Niente file audio.
export const PASSI = 16, BPM = 104, PASSO = 60 / BPM / 4;
const RADICE = 73.42, SCALA = [0, 3, 5, 7, 10, 12]; // re minore, cinque note
const FRASE = [0, 0, 1, 0, 3, 2, 1, 4]; // le note che il basso prende una dopo l'altra

export class Suono {
  constructor() { this.muto = false; this.v = { volume: 0.7, bassi: 0.5, eco: 0.15 }; this.giro = Array.from({ length: 4 }, () => Array(PASSI).fill(0)); this.va = false; this.registra = false; this.coda = []; this.conta = 0; this.vuoto = true; }
  get pronto() { return this.cx?.state === 'running'; }
  /** Si chiama solo dentro un gesto: i browser non lasciano suonare prima. */
  accendi() {
    if (!this.cx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; this.cx = new C({ latencyHint: 'interactive' }); this._monta(); }
    if (this.cx.state !== 'running') this.cx.resume(); return true;
  }
  _monta() {
    const c = this.cx, G = (g) => { const n = c.createGain(); n.gain.value = g; return n; };
    this.bus = G(1); this.bassi = c.createBiquadFilter(); this.bassi.type = 'lowshelf'; this.bassi.frequency.value = 170; this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 5; this.comp.attack.value = 0.004; this.comp.release.value = 0.16;
    this.volume = G(0.7); this.uscita = G(this.muto ? 0 : 1); const argine = c.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 4, a = Math.abs(x); k[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } argine.curve = k; const giu = G(0.25); // l'uscita non supera mai il pieno, neanche con bassi e volume al massimo
    this.bus.connect(this.bassi).connect(this.comp).connect(this.volume).connect(giu).connect(argine).connect(this.uscita).connect(c.destination);
    this.manda = G(0.15); this.ritardo = c.createDelay(1); this.ritardo.delayTime.value = PASSO * 3; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; this.torna = G(0.42); this.bus.connect(this.manda).connect(this.ritardo).connect(f).connect(this.torna).connect(this.ritardo); f.connect(this.bassi);
    const n = c.sampleRate, b = (this.rumore = c.createBuffer(1, n, n)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const curva = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; curva[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } this.curva = curva; this.gira();
  }
  /** Porta le manopole dentro il suono. */
  gira() { if (!this.cx) return; const t = this.cx.currentTime, v = this.v; this.volume.gain.setTargetAtTime(1.06 * v.volume ** 1.6, t, 0.03); this.bassi.gain.setTargetAtTime((v.bassi - 0.5) * 17, t, 0.03); this.manda.gain.setTargetAtTime(v.eco * 0.85, t, 0.03); this.torna.gain.setTargetAtTime(0.2 + v.eco * 0.5, t, 0.03); }
  zitto(si) { this.muto = si; if (this.cx) this.uscita.gain.setTargetAtTime(si ? 0 : 1, this.cx.currentTime, 0.015); }
  _soffio(t, durata, tipo, freq, q, gain) { const c = this.cx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rumore; s.loop = true; f.type = tipo; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + durata); s.connect(f).connect(g).connect(this.bus); s.start(t, Math.random() * 0.8); s.stop(t + durata + 0.02); }
  bum(t, k = 1) {
    const c = this.cx, o = c.createOscillator(), g = c.createGain(), w = c.createWaveShaper(); w.curve = this.curva; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(66, t + 0.07); o.frequency.exponentialRampToValueAtTime(47, t + 0.34);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.05 * k, t + 0.004); g.gain.exponentialRampToValueAtTime(0.5 * k, t + 0.14); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.5); o.connect(w).connect(g).connect(this.bus); o.start(t); o.stop(t + 0.52); this._soffio(t, 0.018, 'lowpass', 3200, 0.5, 0.5 * k);
    const n = c.createOscillator(), h = c.createGain(); n.type = 'triangle'; n.frequency.setValueAtTime(420, t); n.frequency.exponentialRampToValueAtTime(150, t + 0.08); h.gain.setValueAtTime(0.62 * k, t); h.gain.exponentialRampToValueAtTime(0.0008, t + 0.16); n.connect(h).connect(this.bus); n.start(t); n.stop(t + 0.18); // il colpo secco che si sente anche dal telefono
  }
  ciac(t, k = 1) { [0, 0.011, 0.023].forEach((d, i) => this._soffio(t + d, i === 2 ? 0.17 : 0.02, 'bandpass', 1350, 1.1, (i === 2 ? 2.6 : 1.9) * k)); this._soffio(t + 0.02, 0.09, 'highpass', 5200, 0.6, 0.5 * k); }
  tss(t, k = 1, lungo = false) { this._soffio(t, lungo ? 0.24 : 0.07, 'highpass', 7600, 0.8, 0.85 * k); }
  /** Il basso resta finché si tiene premuto; restituisce la funzione che lo ferma. */
  mmm(t, nota = 0, k = 1, durata = 0) {
    const c = this.cx, f0 = RADICE * 2 ** (SCALA[nota % SCALA.length] / 12), g = c.createGain(), lp = c.createBiquadFilter(), oo = [['sawtooth', 1, 0.42], ['square', 0.5, 0.26], ['sine', 1, 0.5]].map(([tipo, m, a]) => { const o = c.createOscillator(), x = c.createGain(); o.type = tipo; o.frequency.value = f0 * m; o.detune.value = tipo === 'sawtooth' ? 6 : 0; x.gain.value = a; o.connect(x).connect(lp); o.start(t); return o; });
    lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(980, t + 0.05); lp.frequency.exponentialRampToValueAtTime(420, t + 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.62 * k, t + 0.018); lp.connect(g).connect(this.bus);
    let finito = false; const basta = (q = c.currentTime) => { if (finito) return; finito = true; const u = Math.max(q, t + 0.09); g.gain.cancelScheduledValues(u); g.gain.setTargetAtTime(0, u, 0.045); oo.forEach((o) => o.stop(u + 0.4)); }; if (durata) basta(t + durata); return basta;
  }
  /** Suona la voce i; se si sta registrando la mette nel giro, sul passo più vicino. */
  suona(i, k = 1) {
    if (!this.cx) return null; const t = this.cx.currentTime + 0.002, nota = i === 1 ? FRASE[this.conta++ % FRASE.length] : 0;
    if (this.registra && this.va) { const p = Math.max(0, Math.round((this.cx.currentTime - this.zero) / PASSO)); this.giro[i][p % PASSI] = { nota, dal: p + 1 }; this.vuoto = false; }
    return i === 0 ? this.bum(t, k) : i === 1 ? this.mmm(t, nota, k) : i === 2 ? this.ciac(t, k) : this.tss(t, k);
  }
  /** Un giro già pronto, per chi non ha ancora registrato il suo. */
  riempi() { const g = [[0, 6, 10], [[0, 0], [3, 0], [6, 1], [11, 3], [14, 2]], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14, 15]]; this.giro = g.map((r) => { const x = Array(PASSI).fill(0); r.forEach((p) => { const [q, n] = Array.isArray(p) ? p : [p, 0]; x[q] = { nota: n, dal: 0 }; }); return x; }); this.vuoto = false; }
  parti(daRegistrare = false) { if (daRegistrare) { this.giro = this.giro.map((r) => r.map(() => 0)); this.vuoto = true; } else if (this.vuoto) this.riempi(); this.registra = daRegistrare; this.va = true; this.zero = this.cx.currentTime + 0.08; this.prossimo = 0; this.coda = []; clearInterval(this.orologio); this.orologio = setInterval(() => this._batti(), 25); this._batti(); }
  ferma() { this.va = false; this.registra = false; clearInterval(this.orologio); this.coda = []; }
  _batti() {
    const c = this.cx; if (!this.va || c.state !== 'running') return; const ora = c.currentTime; if ((ora - this.zero) / PASSO > this.prossimo + 8) this.prossimo = Math.ceil((ora - this.zero) / PASSO);
    while (this.zero + this.prossimo * PASSO < ora + 0.12) {
      const p = this.prossimo++, s = p % PASSI, t = Math.max(ora, this.zero + p * PASSO), voci = [];
      this.giro.forEach((r, i) => { const x = r[s]; if (!x || x.dal > p) return; voci.push(i); if (i === 0) this.bum(t); else if (i === 1) this.mmm(t, x.nota, 0.9, PASSO * 1.7); else if (i === 2) this.ciac(t, 0.85); else this.tss(t, s % 4 === 0 ? 0.5 : 0.8, s === 14); });
      if (this.registra && s % 4 === 0) this._soffio(t, 0.02, 'bandpass', s ? 2200 : 3400, 9, 0.5); this.coda.push({ t: t + (c.outputLatency || c.baseLatency || 0), s, voci });
    }
  }
  /** I passi appena suonati, da mostrare: si chiama a ogni fotogramma. */
  *usciti() { if (!this.cx) return; const t = this.cx.currentTime; while (this.coda.length && this.coda[0].t <= t) yield this.coda.shift(); }
}
