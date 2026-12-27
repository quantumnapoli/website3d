// Suoni fatti al momento con WebAudio: le ruote su cinque pavimenti, i tonfi della valigia, la zip. Partono solo dopo un gesto e se il visitatore li accende.
const PIANI = { // frequenza, larghezza, forza del fruscio · passo e forza dei colpetti (il passo è in frazioni di schermo)
  parquet: [340, 0.8, 0.2, 0.075, 0.16, 620], ciottoli: [210, 0.6, 0.42, 0.034, 0.5, 260], pietra: [520, 0.7, 0.26, 0.24, 0.34, 420], liscio: [1500, 0.5, 0.11, 0, 0, 0], moquette: [130, 0.7, 0.16, 0, 0, 0],
};
export class Suono {
  acceso = false;
  commuta() { this.acceso = !this.acceso; if (this.acceso) { this._crea(); this.c.resume(); } if (this.c) this.via.gain.setTargetAtTime(this.acceso ? 0.8 : 0, this.c.currentTime, 0.05); return this.acceso; }
  sveglia() { if (this.acceso) this.c?.resume(); }
  _crea() {
    if (this.c) return; const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 2, b = this.rum = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; u = u * 0.86 + w * 0.14; d[i] = u * 2.2 + w * 0.18; }
    this.via = c.createGain(); this.via.gain.value = 0; const lim = c.createDynamicsCompressor(); this.via.connect(lim).connect(c.destination);
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; this.filtro = c.createBiquadFilter(); this.filtro.type = 'bandpass'; this.ruota = c.createGain(); this.ruota.gain.value = 0; s.connect(this.filtro).connect(this.ruota).connect(this.via); s.start(); this.sorg = s;
  }
  /** v in pixel al secondo, suolo, x = posizione in frazioni di schermo. */
  rotola(v, suolo, x = 0) {
    if (!this.acceso || !this.c) return; const [f, q, g, passo, colpo, fc] = PIANI[suolo], t = this.c.currentTime, k = Math.min(1, Math.abs(v) / 1700);
    this.filtro.frequency.setTargetAtTime(f * (0.7 + k * 0.7), t, 0.06); this.filtro.Q.setTargetAtTime(q, t, 0.06); this.ruota.gain.setTargetAtTime(k < 0.004 ? 0 : g * k ** 0.6, t, 0.05); this.sorg.playbackRate.setTargetAtTime(0.7 + k * 0.7, t, 0.08);
    if (passo && k > 0.01) { const i = Math.floor(x / passo); if (i !== this.ult && t - (this.tc || 0) > 0.032) { this.tc = t; this._botto(fc * (0.8 + Math.random() * 0.4), colpo * (0.35 + k * 0.65), 0.035); } this.ult = i; }
  }
  _botto(f, g, dur, tipo = 'bandpass', q = 1.4) { const c = this.c, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.rum; b.type = tipo; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(b).connect(v).connect(this.via); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  /** Una cosa che si posa: più pesa, più è basso. */
  tonfo(grammi) { if (!this.acceso || !this.c) return; const k = Math.min(1, grammi / 700); this._botto(420 - 280 * k, 0.5 + k * 0.5, 0.09 + k * 0.07, 'lowpass', 0.8); }
  scatto() { if (!this.acceso || !this.c) return; this._botto(2600, 0.5, 0.03); setTimeout(() => this._botto(1700, 0.6, 0.05), 45); }
  /** La zip segue la velocità con cui si chiude. */
  zip(k) { if (!this.acceso || !this.c || k <= 0.02) return; const t = this.c.currentTime; if (t - (this.tz || 0) < 0.028) return; this.tz = t; this._botto(2100 + 1500 * k, 0.12 + 0.2 * k, 0.02, 'bandpass', 3); }
}
