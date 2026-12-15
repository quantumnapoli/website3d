// Suono del motore sintetizzato con la Web Audio API (nessun file audio).
// Un V8 si riconosce dalla frequenza di scoppio (giri/min ÷ 60 × 4) e dal "borbottio" irregolare:
// tre oscillatori sulla frequenza di scoppio, un rumore filtrato per l'aspirazione, una distorsione morbida
// che cresce col carico e un filtro passa-basso che si apre con i giri. Rumore di gomme e vento a parte.

export class EngineSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
  }

  /** Va chiamato dentro un gesto dell'utente (click o tocco): i browser lo richiedono per l'audio. */
  async start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    if (ctx.state === 'suspended') await ctx.resume();
    const now = ctx.currentTime;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);

    // catena del motore: oscillatori → distorsione → filtro → borbottio → volume
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.5;
    this.lope = ctx.createGain();
    this.lope.gain.value = 1;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass'; this.filter.Q.value = 2.2;
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';
    this.setDrive(0.2);
    this.shaper.connect(this.filter).connect(this.lope).connect(this.engineGain).connect(this.master);

    const osc = (type, gain, detune = 0) => {
      const o = ctx.createOscillator();
      o.type = type; o.detune.value = detune;
      const g = ctx.createGain(); g.gain.value = gain;
      o.connect(g).connect(this.shaper); o.start(now);
      return o;
    };
    this.oFire = osc('sawtooth', 0.55);
    this.oSub = osc('square', 0.35);
    this.oHarm = osc('sawtooth', 0.16, 7);

    // borbottio del V8: modulazione d'ampiezza a mezzo ciclo, un po' irregolare
    this.lfo = ctx.createOscillator();
    this.lfo.type = 'triangle';
    this.lfoGain = ctx.createGain();
    this.lfoGain.gain.value = 0.35;
    this.lfo.connect(this.lfoGain).connect(this.lope.gain);
    this.lfo.start(now);

    // rumore bianco riusato per aspirazione, gomme e scoppi
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const noise = () => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.start(now); return n; };

    this.intake = ctx.createBiquadFilter();
    this.intake.type = 'bandpass'; this.intake.Q.value = 1.4;
    this.intakeGain = ctx.createGain(); this.intakeGain.gain.value = 0;
    noise().connect(this.intake).connect(this.intakeGain).connect(this.shaper);

    this.road = ctx.createBiquadFilter();
    this.road.type = 'lowpass';
    this.roadGain = ctx.createGain(); this.roadGain.gain.value = 0;
    noise().connect(this.road).connect(this.roadGain).connect(this.master);

    this.started = true;
    this.state = { rpm: 0, load: 0, speed: 0 };
    this.set({ rpm: 0, load: 0, speed: 0 }, 0);
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, now, 0.05);
    this.crank();
  }

  setDrive(amount) {
    // curva a tangente iperbolica: più carico, più armoniche
    const k = 1 + amount * 24, n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    this.shaper.curve = c;
    this.drive = amount;
  }

  /** Avviamento: il motorino trascina il motore, poi i giri salgono e si assestano al minimo. */
  crank() {
    const ctx = this.ctx, t = ctx.currentTime;
    this.lope.gain.cancelScheduledValues(t);
    this.engineGain.gain.setValueAtTime(0.25, t);
    this.engineGain.gain.linearRampToValueAtTime(0.5, t + 0.9);
    const f = this.oFire.frequency;
    [this.oFire, this.oSub, this.oHarm].forEach((o) => o.frequency.cancelScheduledValues(t));
    f.setValueAtTime(14, t); f.linearRampToValueAtTime(18, t + 0.7); f.exponentialRampToValueAtTime(120, t + 1.0);
    this.oSub.frequency.setValueAtTime(7, t); this.oSub.frequency.linearRampToValueAtTime(9, t + 0.7); this.oSub.frequency.exponentialRampToValueAtTime(60, t + 1.0);
    this.oHarm.frequency.setValueAtTime(28, t); this.oHarm.frequency.exponentialRampToValueAtTime(240, t + 1.0);
    this.filter.frequency.setValueAtTime(400, t); this.filter.frequency.linearRampToValueAtTime(2600, t + 1.0);
    this.crankUntil = t + 1.05;
  }

  /** Aggiorna il suono: rpm (giri/min), load (0..1, quanto si spinge), speed (km/h). */
  set({ rpm, load, speed }, smooth = 0.05) {
    if (!this.started) return;
    const ctx = this.ctx, t = ctx.currentTime;
    if (t < this.crankUntil) return;
    const fire = Math.max(rpm, 1) / 60 * 4; // frequenza di scoppio di un V8
    const tc = smooth;
    this.oFire.frequency.setTargetAtTime(fire, t, tc);
    this.oSub.frequency.setTargetAtTime(fire / 2, t, tc);
    this.oHarm.frequency.setTargetAtTime(fire * 2, t, tc);
    this.lfo.frequency.setTargetAtTime(fire / 4 + Math.random() * 1.5, t, 0.1);
    // al minimo il borbottio è profondo, ad alti giri si fonde in un ruggito continuo
    const rpmN = Math.min(1, rpm / 7000);
    this.lfoGain.gain.setTargetAtTime(0.38 * (1 - rpmN * 0.85), t, 0.1);
    this.filter.frequency.setTargetAtTime(380 + rpm * 0.42 + load * 2400, t, tc);
    this.intake.frequency.setTargetAtTime(fire * 3, t, tc);
    this.intakeGain.gain.setTargetAtTime(0.05 + load * 0.5 * (0.4 + rpmN), t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.32 + load * 0.38 + rpmN * 0.18, t, 0.08);
    const drive = 0.15 + load * 0.55;
    if (Math.abs(drive - this.drive) > 0.06) this.setDrive(drive);
    this.road.frequency.setTargetAtTime(250 + speed * 9, t, 0.2);
    this.roadGain.gain.setTargetAtTime(Math.min(0.32, (speed / 240) ** 1.6 * 0.32), t, 0.2);
    this.state = { rpm, load, speed };
  }

  /** Cambio marcia: un attimo di vuoto mentre si stacca la frizione. */
  shift() {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.cancelScheduledValues(t);
    this.engineGain.gain.setTargetAtTime(0.18, t, 0.02);
    this.engineGain.gain.setTargetAtTime(0.6, t + 0.14, 0.05);
  }

  /** Scoppiettio allo scarico quando si stacca il gas ad alti giri. */
  pop() {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 700; f.Q.value = 0.8;
      const g = ctx.createGain();
      const at = t + i * (0.06 + Math.random() * 0.08);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.9, at + 0.004); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
      s.connect(f).connect(g).connect(this.master);
      s.start(at, Math.random()); s.stop(at + 0.12);
    }
  }

  setMuted(m) {
    this.muted = m;
    if (!this.started) return;
    this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.08);
  }

  /** Pausa quando la scheda è nascosta, così il motore non continua a suonare in background. */
  suspend(v) {
    if (!this.ctx) return;
    if (v) this.ctx.suspend(); else this.ctx.resume();
  }
}
