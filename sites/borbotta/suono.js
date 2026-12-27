// La voce della macchina: pompa, filo di caffè, borbottio, sbuffo. Tutto sintetizzato, niente file audio.
// Il contesto nasce solo dopo un gesto; `muto` spegne tutto. I volumi sono tarati registrando l'uscita: la pompa deve sentirsi
// anche da un telefono, quindi il suo corpo sta tra 200 e 2000 Hz e non solo nei cinquanta colpi al secondo.
const VOLUME = 0.62;
export class Voce {
  constructor() { this.muto = false; this.gira = false; this.conto = 0; }
  /** Da chiamare dentro un gesto. Sui telefoni il browser concede l'audio quando il dito si alza: dal secondo caffè c'è di sicuro. */
  sblocca() {
    if (!this.c) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.c = new C(); this.monta(); }
    if (this.c.state !== 'running') this.c.resume?.().catch(() => {});
  }
  monta() {
    const c = this.c, m = this.m = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; m.gain.value = this.muto ? 0 : VOLUME; m.connect(k).connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.rumore = n;
    const vol = (v, dove) => { const g = c.createGain(); g.gain.value = v; g.connect(dove); return g; };
    const filtro = (tipo, f, q, dove) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(dove); return b; };
    const osc = (tipo, f, dove) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(dove); o.start(); return o; };
    const fruscio = (dove) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; s.connect(dove); s.start(0, Math.random()); return s; };
    // pompa a vibrazione: cinquanta colpi al secondo che fanno suonare un guscio di lamiera; con la pressione diventa più scura e più forte
    this.pompa = vol(0, m); const colpi = c.createGain(); colpi.gain.value = 0.5;
    colpi.connect(filtro('lowpass', 170, 0.7, vol(0.32, this.pompa))); colpi.connect(filtro('bandpass', 330, 2.2, vol(1.5, this.pompa)));
    this.guscio = filtro('bandpass', 1250, 3.2, vol(1.9, this.pompa)); colpi.connect(this.guscio); colpi.connect(filtro('bandpass', 2400, 4, vol(0.8, this.pompa)));
    this.o1 = osc('sawtooth', 50, colpi); const meta = vol(0.45, colpi); this.o2 = osc('sawtooth', 100.6, meta);
    // l'acqua che passa: un soffio che batte insieme alla pompa
    const batte = vol(0.5, filtro('bandpass', 1900, 0.8, vol(0.16, this.pompa))); fruscio(batte); this.o1.connect(vol(0.5, batte.gain));
    // filo che scende nella tazza
    this.filo = vol(0, m); this.tono = filtro('bandpass', 1500, 0.9, this.filo); fruscio(this.tono);
    // borbottio: rumore basso che si apre e si chiude a scatti
    this.gorgo = vol(0, m); this.gola = filtro('bandpass', 420, 2.6, this.gorgo); fruscio(this.gola);
  }
  va(p, v, t = 0.08) { p.setTargetAtTime(v, this.c.currentTime, t); }
  parti() { this.gira = true; if (!this.c) return; this.va(this.pompa.gain, 0.42, 0.05); this.va(this.o1.frequency, 53, 0.02); }
  /** Ogni fotogramma mentre si preme: pressione 0..1, filo 0..1, livello della tazza 0..1. */
  vivi(dt, pressione, filo, livello) {
    if (!this.c || !this.gira) return;
    this.va(this.pompa.gain, 0.42 + pressione * 0.46 - filo * 0.14); this.va(this.o1.frequency, 53 - pressione * 6); this.va(this.o2.frequency, 106.6 - pressione * 12); this.va(this.guscio.frequency, 1450 - pressione * 620);
    this.va(this.filo.gain, filo * 0.2, 0.2); this.va(this.tono.frequency, 1150 + livello * 1700, 0.2);
    this.conto -= dt; if (filo > 0 && this.conto <= 0) { this.bolla(livello); this.va(this.gorgo.gain, Math.random() < 0.4 ? 0.04 : 0.3 + Math.random() * 0.5, 0.02); this.va(this.gola.frequency, 260 + Math.random() * 420 + livello * 160, 0.03); this.conto = 0.03 + Math.random() * (0.15 - livello * 0.07); }
  }
  /** Una bolla: un fischio brevissimo che sale. Tante insieme borbottano. */
  bolla(l) { this.pio(190 + Math.random() * 420 + l * 220, 1.5 + Math.random() * 0.8, 0.05 + Math.random() * 0.08, 0.16 + Math.random() * 0.26); }
  goccia() { if (this.c) this.pio(720, 2.1, 0.07, 0.34); }
  pio(f, su, d, v) { const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * su, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.setTargetAtTime(0, t + 0.01, d * 0.45); o.connect(g).connect(this.m); o.start(t); o.stop(t + d * 3 + 0.05); }
  /** Si molla: la pompa si ferma, la valvola sbuffa e si sgonfia. */
  ferma(forza = 1) {
    this.gira = false; if (!this.c) return; const c = this.c, t = c.currentTime; this.va(this.pompa.gain, 0, 0.05); this.va(this.filo.gain, 0, 0.14); this.va(this.gorgo.gain, 0, 0.1); this.va(this.o1.frequency, 24, 0.09);
    if (!forza) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rumore; s.loop = true;
    b.type = 'bandpass'; b.Q.value = 0.5; b.frequency.setValueAtTime(5200, t); b.frequency.exponentialRampToValueAtTime(1500, t + 1.3); a.type = 'highpass'; a.frequency.value = 700;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.85 * forza, t + 0.035); g.gain.setTargetAtTime(0.3 * forza, t + 0.05, 0.12); g.gain.setTargetAtTime(0, t + 0.5, 0.26); s.connect(b).connect(a).connect(g).connect(this.m); s.start(t, Math.random()); s.stop(t + 2);
  }
  zitta(si) { this.muto = si; if (this.c) this.va(this.m.gain, si ? 0 : VOLUME, 0.03); }
}
