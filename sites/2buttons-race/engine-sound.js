// Suono del motore sintetizzato con la Web Audio API (nessun file audio).
// Un V8 si riconosce dalla frequenza di scoppio (giri/min ÷ 60 × 4) e dal "borbottio" irregolare:
// tre oscillatori sulla frequenza di scoppio, un rumore filtrato per l'aspirazione, una distorsione morbida
// che cresce col carico e un filtro passa-basso che si apre con i giri. Rumore di gomme e vento a parte.

export class EngineSound {
  constructor({ cylinders = 8 } = {}) {
    this.cylinders = cylinders; // 8 = V8 (Mustang), 6 = sei in linea (300 SL): cambia la frequenza di scoppio
    this.ctx = null;
    this.muted = false;
    this.started = false;
  }

  /** Va chiamato dentro un gesto dell'utente (click o tocco): i browser lo richiedono per l'audio. */
  async start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // un solo contesto audio per tutte le auto
    const ctx = (this.ctx = EngineSound.ctx || (EngineSound.ctx = new AC()));
    if (ctx.state === 'suspended') await ctx.resume();
    const now = ctx.currentTime;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    // mix per auto: volume (distanza) e posizione stereo (schermo diviso)
    this.mix = ctx.createGain(); this.mix.gain.value = 1;
    this.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (this.pan) this.master.connect(comp).connect(this.mix).connect(this.pan).connect(ctx.destination);
    else this.master.connect(comp).connect(this.mix).connect(ctx.destination);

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

    // turbo: fischio della girante (sinusoide) più un soffio d'aria filtrato, entrambi legati alla pressione
    this.whistle = ctx.createOscillator();
    this.whistle.type = 'sine'; this.whistle.frequency.value = 1800; this.whistle.start(now);
    this.whistleGain = ctx.createGain(); this.whistleGain.gain.value = 0;
    this.whistle.connect(this.whistleGain).connect(this.master);
    this.air = ctx.createBiquadFilter(); this.air.type = 'bandpass'; this.air.frequency.value = 3200; this.air.Q.value = 3;
    this.airGain = ctx.createGain(); this.airGain.gain.value = 0;
    noise().connect(this.air).connect(this.airGain).connect(this.master);

    // stridio delle gomme: rumore in una banda stretta che oscilla un poco
    this.squealF = ctx.createBiquadFilter(); this.squealF.type = 'bandpass'; this.squealF.frequency.value = 1900; this.squealF.Q.value = 9;
    this.squealGain = ctx.createGain(); this.squealGain.gain.value = 0;
    const wob = ctx.createOscillator(); wob.frequency.value = 6.5; const wobG = ctx.createGain(); wobG.gain.value = 140;
    wob.connect(wobG).connect(this.squealF.frequency); wob.start(now);
    noise().connect(this.squealF).connect(this.squealGain).connect(this.master);

    // boost: sibilo continuo mentre è attivo
    this.hiss = ctx.createBiquadFilter(); this.hiss.type = 'highpass'; this.hiss.frequency.value = 3800;
    this.hissGain = ctx.createGain(); this.hissGain.gain.value = 0;
    noise().connect(this.hiss).connect(this.hissGain).connect(this.master);

    // pioggia: rumore filtrato in alto, sempre in sottofondo, il volume lo decide setRain
    this.rainF = ctx.createBiquadFilter(); this.rainF.type = 'highpass'; this.rainF.frequency.value = 1400;
    this.rainLp = ctx.createBiquadFilter(); this.rainLp.type = 'lowpass'; this.rainLp.frequency.value = 7000;
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0;
    noise().connect(this.rainF).connect(this.rainLp).connect(this.rainGain).connect(this.master);

    this.started = true;
    this.state = { rpm: 0, load: 0, speed: 0 };
    this.set({ rpm: 0, load: 0, speed: 0 }, 0);
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85 * EngineSound.volume, now, 0.05);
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
    const fire = Math.max(rpm, 1) / 60 * (this.cylinders / 2); // frequenza di scoppio (4 tempi: metà dei cilindri a giro)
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
  pop(count) {
    const n = count || 1 + Math.floor(Math.random() * 3);
    const delays = [];
    let acc = 0;
    for (let i = 0; i < n; i++) { delays.push(acc); acc += 0.06 + Math.random() * 0.08; }
    if (!this.started || this.muted) return delays;
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < n; i++) {
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 700; f.Q.value = 0.8;
      const g = ctx.createGain();
      const at = t + delays[i];
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.9, at + 0.004); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
      s.connect(f).connect(g).connect(this.master);
      s.start(at, Math.random()); s.stop(at + 0.12);
    }
    return delays;
  }

  /** Turbo: spool 0..1 = pressione; boost = sovralimentazione extra attiva. */
  setTurbo(spool, boost) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    this.whistle.frequency.setTargetAtTime(1600 + spool * 4600 + (boost ? 900 : 0), t, 0.08);
    this.whistleGain.gain.setTargetAtTime(spool * spool * (boost ? 0.075 : 0.045), t, 0.08);
    this.air.frequency.setTargetAtTime(2200 + spool * 3000, t, 0.1);
    this.airGain.gain.setTargetAtTime(spool * (boost ? 0.16 : 0.07), t, 0.1);
    this.hissGain.gain.setTargetAtTime(boost ? 0.09 : 0, t, boost ? 0.05 : 0.25);
  }

  /** Valvola di sfiato: lo "pssh" quando si molla il gas con il turbo in pressione. */
  blowOff(strength = 1) {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(1500, t); hp.frequency.exponentialRampToValueAtTime(700, t + 0.45);
    const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 3400; bp.gain.value = 9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55 * strength, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    s.connect(hp).connect(bp).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + 0.55);
  }

  /** Attacco del boost: un risucchio d'aria che sale. */
  boostKick() {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(250, t); lp.frequency.exponentialRampToValueAtTime(4200, t + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    s.connect(lp).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + 0.95);
  }

  /** Pioggia: level 0..1. */
  setRain(level) {
    if (!this.started) return;
    this.rainGain.gain.setTargetAtTime(level * 0.09, this.ctx.currentTime, 0.4);
  }

  /** Urto con un'altra auto: colpo sordo più rumore di lamiera. */
  crash() {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.9, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(og).connect(this.master); o.start(t); o.stop(t + 0.5);
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    s.connect(bp).connect(g).connect(this.master); s.start(t, Math.random()); s.stop(t + 0.6);
  }

  /** Tuono: k 0..1 quanto è vicino. Rumore filtrato che rotola via in tre secondi. */
  thunder(k = 1) {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = 0.5; s.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900 * k + 200, t); lp.frequency.exponentialRampToValueAtTime(90, t + 2.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7 * k, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.2 * k, t + 0.5); g.gain.exponentialRampToValueAtTime(0.4 * k, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    s.connect(lp).connect(g).connect(this.master); s.start(t, Math.random()); s.stop(t + 3.1);
  }

  /** Bottone in pista: clic secco, colpo basso e onda che sale (rosso) o scende (blu). */
  button(red) {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const tone = (type, f0, f1, dur, vol, at = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
      g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
      o.connect(g).connect(this.master); o.start(t + at); o.stop(t + at + dur + 0.02);
    };
    tone('square', 1500, 700, 0.05, 0.3); tone('sine', 120, 32, 0.8, 0.9, 0.02);
    tone('sawtooth', red ? 160 : 900, red ? 1300 : 180, 1.1, 0.12, 0.04);
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(red ? 300 : 3000, t); bp.frequency.exponentialRampToValueAtTime(red ? 4200 : 260, t + 1.2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    s.connect(bp).connect(g).connect(this.master); s.start(t, Math.random()); s.stop(t + 1.6);
  }

  /** Segnale breve (partenza, arrivo): freq in Hz. */
  beep(freq = 880, dur = 0.18) {
    if (!this.started || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }

  /** Gomme che stridono: level 0..1. */
  squeal(level) {
    if (!this.started) return;
    this.squealGain.gain.setTargetAtTime(Math.min(0.22, level * 0.22), this.ctx.currentTime, 0.06);
  }

  /** Volume (0..1) e posizione stereo (-1 sinistra, +1 destra). */
  setMix(volume, pan = 0) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    this.mix.gain.setTargetAtTime(volume, t, 0.08);
    if (this.pan) this.pan.pan.setTargetAtTime(pan, t, 0.08);
  }

  setMuted(m) {
    this.muted = m;
    if (!this.started) return;
    this.master.gain.setTargetAtTime(m ? 0 : 0.85 * EngineSound.volume, this.ctx.currentTime, 0.08);
  }

  /** volume di motori ed effetti dalle impostazioni (0..1), uguale per tutte le auto */
  static setVolume(v, all) {
    EngineSound.volume = v;
    all.forEach((s) => s.setMuted(!!s.muted));
  }

  /** Pausa quando la scheda è nascosta, così il motore non continua a suonare in background. */
  suspend(v) {
    if (!this.ctx) return;
    if (v) this.ctx.suspend(); else this.ctx.resume();
  }
}
EngineSound.volume = 1;
