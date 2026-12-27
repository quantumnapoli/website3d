// Tutto il suono del sito, sintetizzato con WebAudio: la nota del rame e quattro rumori di tutti i giorni.
// Niente parte da solo: il primo gesto sveglia l'audio, il pulsante «Suono acceso» lo spegne ovunque.
export class Suono {
  constructor() { this.acceso = true; this.voce = null; this.rumori = {}; }
  /** Da chiamare dentro un gesto (premere e anche lasciare: alcuni telefoni accettano solo il secondo). */
  sveglia() {
    if (!this.cx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; const c = this.cx = new C(), lim = c.createDynamicsCompressor(); this.fine = c.createGain(); this.fine.gain.value = this.acceso ? 0.9 : 0; this.fine.connect(lim); lim.connect(c.destination);
      const n = Math.floor(c.sampleRate * 2.4), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (0.5 - 0.42 * t); d[i] = y * Math.pow(1 - t, 3.2); } }
      this.sala = c.createConvolver(); this.sala.buffer = b; const u = c.createGain(); u.gain.value = 0.5; this.sala.connect(u); u.connect(this.fine);
    }
    if (this.cx.state !== 'running') this.cx.resume?.(); return this.cx;
  }
  accendi(si) { this.acceso = si; if (this.cx) this.fine.gain.setTargetAtTime(si ? 0.9 : 0, this.cx.currentTime, 0.04); }
  _volume(hz) { return Math.min(0.26, 0.2 * Math.pow(420 / hz, 0.42)); } // le note alte sembrano più forti: si abbassano
  /** La nota: attacca e resta finché non si lascia. */
  nota(hz) {
    const c = this.cx; if (!c) return; if (!this.voce) {
      const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.Q.value = 0.4; const onda = c.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.34, 0.2, 0.09, 0.06, 0.02, 0.015]));
      const o = [1, 1.0024].map((k) => { const x = c.createOscillator(); x.setPeriodicWave(onda); x.k = k; x.connect(f); x.start(); return x; }); const alto = c.createOscillator(), ga = c.createGain(); alto.k = 2.756; ga.gain.value = 0.05; alto.connect(ga); ga.connect(f); alto.start(); o.push(alto); // un filo di metallo in alto
      f.connect(g); g.connect(this.fine); g.connect(this.sala); this.voce = { g, f, o };
    }
    this.segui(hz, 0.004); const g = this.voce.g.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(this._volume(hz), t, 0.035); this.tiene = true;
  }
  segui(hz, k = 0.03) { const v = this.voce; if (!v) return; const t = this.cx.currentTime; v.o.forEach((x) => x.frequency.setTargetAtTime(hz * x.k, t, k)); v.f.frequency.setTargetAtTime(Math.min(9000, 500 + hz * 3.2), t, k); if (this.tiene) v.g.gain.setTargetAtTime(this._volume(hz), t, 0.05); }
  lascia(coda = 0.55) { this.tiene = false; if (this.voce) { const g = this.voce.g.gain, t = this.cx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, coda); } }
  /** Quattro secondi di rumore, scritti campione per campione e chiusi ad anello (senza acuti basta metà dei campioni). */
  _anello(tipo) {
    if (this.rumori[tipo]) return this.rumori[tipo]; const c = this.cx, S = tipo === 'pioggia' ? c.sampleRate : 24000, n = S * 4, x = Math.floor(S * 0.25), d = new Float32Array(n + x), R = () => Math.random() * 2 - 1; let a = 0, b = 0, e = 0, br = 0;
    if (tipo === 'pioggia') { for (let i = 0; i < d.length; i++) { const w = R(); a += (w - a) * 0.5; b += (w - b) * 0.06; d[i] = (a - b) * 0.42; } for (let k = 0; k < 520; k++) { const i0 = Math.floor(Math.random() * (d.length - 900)), f = 900 + Math.random() * 3800, v = Math.random() ** 3 * 0.55; for (let i = 0; i < 700; i++) d[i0 + i] += Math.sin((i / S) * 6.283 * f) * Math.exp(-i / 90) * v; } }
    if (tipo === 'treno') { for (let i = 0; i < d.length; i++) { br = br * 0.992 + R() * 0.06; e += (R() - e) * 0.12; d[i] = br * 1.1 + e * 0.12; } for (let k = 0; k < 5; k++) for (const q of [0, 0.16]) { const i0 = Math.floor((k * 0.8 + q + 0.1) * S); let y = 0; for (let i = 0; i < S * 0.12 && i0 + i < d.length; i++) { y += (R() - y) * 0.25; d[i0 + i] += (y * 1.5 + Math.sin((i / S) * 6.283 * 92) * 0.7) * Math.exp(-i / (S * 0.022)); } } }
    if (tipo === 'russa') { for (let i = 0; i < d.length; i++) { const t = (i / S) % 4, su = Math.max(0, Math.sin((Math.min(t, 1.7) / 1.7) * 3.1416)), giu = t > 2 ? Math.max(0, Math.sin((Math.min(t - 2, 1.5) / 1.5) * 3.1416)) : 0, p = 0.35 + 0.65 * Math.max(0, Math.sin(i / S * 6.283 * 31)) ** 2; a += (R() - a) * 0.09; b += (R() - b) * 0.28; d[i] = a * su * p * 3.4 + b * giu * 0.35; } }
    if (tipo === 'bar') { const voci = Array.from({ length: 9 }, () => ({ f: 105 + Math.random() * 130, v: 2.4 + Math.random() * 2.6, p: Math.random() * 6, a: 0, b: 0, F: 420 + Math.random() * 500 })); for (let i = 0; i < d.length; i++) { const t = i / S; let s = 0; for (const o of voci) { const sil = Math.max(0, Math.sin(t * o.v * 6.283 * 0.5 + o.p) + 0.35 * Math.sin(t * o.v * 2.1 + o.p * 3)); o.p += 0.000012; const w = ((t * o.f * (1 + 0.04 * Math.sin(t * 3 + o.p))) % 1) * 2 - 1; const k = (o.F * (1 + 0.5 * Math.sin(t * o.v * 2 + o.p)) * 6.283) / S; o.a += (w - o.a - o.b) * k; o.b += o.a * k * 0.4; s += o.a * sil; } a += (R() - a) * 0.2; d[i] = s * 0.16 + a * 0.05; } }
    const buf = c.createBuffer(1, n, S), o = buf.getChannelData(0); let max = 0; for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1; o[i] = i < x ? d[i] * k + d[n + i] * (1 - k) : d[i]; max = Math.max(max, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] /= max; return (this.rumori[tipo] = buf);
  }
  /** Parte il rumore, poi il gommino chiude: il filtro scende e resta quasi niente. */
  chiude(tipo) { const c = this.cx; if (!c) return; this.zitto(0.05); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this._anello(tipo); s.loop = true; f.type = 'lowpass'; f.frequency.value = 14000; f.Q.value = 0.3; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.fine); s.start(t, Math.random() * 3);
    g.gain.setTargetAtTime(0.5, t, 0.04); f.frequency.setTargetAtTime(170, t + 0.55, 0.22); g.gain.setTargetAtTime(0.028, t + 0.6, 0.3); this.fuori = { s, f, g }; }
  apre() { const r = this.fuori; if (!r) return; const t = this.cx.currentTime; r.f.frequency.cancelScheduledValues(t); r.g.gain.cancelScheduledValues(t); r.f.frequency.setTargetAtTime(14000, t, 0.12); r.g.gain.setTargetAtTime(0.42, t, 0.08); r.g.gain.setTargetAtTime(0, t + 0.7, 0.35); r.s.stop(t + 3); this.fuori = null; }
  zitto(k = 0.15) { const r = this.fuori; if (!r) return; const t = this.cx.currentTime; r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, k); r.s.stop(t + 1); this.fuori = null; }
  /** Il coperchio della custodia. */
  scatto(si) { const c = this.cx; if (!c || c.state !== 'running') return; const t = c.currentTime + (si ? 0 : 0.42), n = Math.floor(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = ((Math.random() * 2 - 1) * 0.5 + Math.sin((i / c.sampleRate) * 6.283 * (si ? 900 : 420))) * Math.exp(-i / (c.sampleRate * 0.006)); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.3; s.connect(g); g.connect(this.fine); s.start(t); }
}
