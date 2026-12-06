/**
 * Sound Architecture audio engine — v2.
 *
 * IMPORTANT: every sound here is synthesised in the browser from original, neutral material
 * written for this site. It is NOT music by Giuseppe Ottaviani and uses no official stems.
 * When authorised stems are provided, each layer can be replaced by a buffer player on the same clock.
 *
 * - One clock: lookahead scheduler (25 ms timer, 120 ms horizon), 124 BPM, 16th grid.
 * - Eight layers (the Studio components) + a sidechain "pump" + tempo delay + generated reverb.
 * - `setScroll()` lets the scroll play the filter: the faster you scroll, the more the pad opens.
 * - `sfx.*` are the interface sounds (hover, click, whoosh, impact, riser, chapter chime…).
 */
import { euclid, mulberry32 } from '@/scene/math';

export const BPM = 124;
const BEAT = 60 / BPM;
const STEP = BEAT / 4; // 16th
// A minor: Am – F – C – G, two bars each
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
// A minor pentatonic, one note per chapter (the eight chapters are eight notes)
const CHAPTER_NOTES = [69, 72, 74, 76, 79, 81, 84, 88, 93];
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Listener = (on: boolean) => void;

class Engine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private pump!: GainNode;
  private sfxBus!: GainNode;
  private comp!: DynamicsCompressorNode;
  analyser!: AnalyserNode;
  private reverb!: ConvolverNode;
  private reverbSend!: GainNode;
  private delay!: DelayNode;
  private delaySend!: GainNode;
  private padFilter!: BiquadFilterNode;
  private gains: GainNode[] = [];
  private targets = new Array(8).fill(0);
  private step = 0;
  private nextTime = 0;
  private timer: number | null = null;
  private noise!: AudioBuffer;
  private continuous: (AudioScheduledSourceNode)[] = [];
  private textureFilter!: BiquadFilterNode;
  private scrollNoise!: GainNode;
  private seed = 8;
  private arp: number[] = [];
  private rhythm: number[] = [];
  private listeners = new Set<Listener>();
  playing = false;
  private freq = new Uint8Array(256);
  private wave = new Uint8Array(512);
  private startTime = 0;
  private scroll = 0;
  private lastHover = 0;

  private init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.ratio.value = 5;
    this.comp.attack.value = 0.004;
    this.comp.release.value = 0.18;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.8;
    this.master.connect(this.comp).connect(this.analyser).connect(ctx.destination);

    this.music = ctx.createGain();
    this.pump = ctx.createGain(); // sidechain: ducked on every kick
    this.music.connect(this.pump).connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);

    // generated impulse response (no samples): 3.4 s exponential noise tail, darker at the end
    const len = Math.floor(ctx.sampleRate * 3.4);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const n = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6);
        lp += (n - lp) * (1 - t * 0.85);
        d[i] = lp;
      }
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.5;
    const revOut = ctx.createGain();
    revOut.gain.value = 0.55;
    this.reverbSend.connect(this.reverb).connect(revOut).connect(this.pump);

    // tempo delay: dotted eighth with a filtered feedback loop
    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain();
    fb.gain.value = 0.46;
    const fbLp = ctx.createBiquadFilter();
    fbLp.type = 'lowpass';
    fbLp.frequency.value = 2600;
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.5;
    this.delaySend.connect(this.delay);
    this.delay.connect(fbLp).connect(fb).connect(this.delay);
    this.delay.connect(this.pump);
    this.delay.connect(this.reverbSend);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 700;
    this.padFilter.Q.value = 2.2;

    for (let i = 0; i < 8; i++) {
      const g = ctx.createGain();
      g.gain.value = 0;
      // the kick bypasses the pump, everything else is ducked by it
      g.connect(i === 0 ? this.master : this.music);
      if (i === 2 || i >= 4) g.connect(this.reverbSend);
      this.gains.push(g);
    }
    this.padFilter.connect(this.gains[4]);
    this.setSeed(this.seed);
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  setSeed(seed: number) {
    this.seed = seed;
    const rnd = mulberry32(seed * 31 + 5);
    // trance arpeggio: chord tones across two octaves, a few rests
    const shape = [0, 1, 2, 3, 2, 1, 4, 2, 0, 2, 3, 5, 3, 2, 1, 2];
    const rot = Math.floor(rnd() * 16);
    this.arp = shape.map((_, i) => (rnd() < 0.14 ? -1 : shape[(i + rot) % 16]));
    this.rhythm = euclid(5 + Math.floor(rnd() * 5), 16, Math.floor(rnd() * 16));
  }

  /** levels: 0..1 per layer (0 = off). */
  setLevels(levels: number[], glide = 0.25) {
    for (let i = 0; i < 8; i++) this.targets[i] = levels[i] ?? 0;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const trim = [0.95, 0.5, 0.3, 0.1, 0.26, 0.2, 0.3, 0.07];
    this.gains.forEach((g, i) => g.gain.setTargetAtTime(this.targets[i] * trim[i], t, glide));
    if (this.textureFilter) this.textureFilter.frequency.setTargetAtTime(400 + this.targets[3] * 2600, t, 0.3);
  }

  /** Scroll energy 0..1: opens the pad filter and lets a breath of noise through. */
  setScroll(v: number) {
    this.scroll = v;
    if (!this.ctx || !this.playing) return;
    const t = this.ctx.currentTime;
    this.padFilter.frequency.setTargetAtTime(520 + this.targets[4] * 900 + v * 5200, t, 0.08);
    this.scrollNoise?.gain.setTargetAtTime(Math.min(0.11, v * 0.13), t, 0.06);
  }

  async start() {
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') await ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.startTime = ctx.currentTime;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.5);
    this.startContinuous();
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.setLevels(this.targets);
    this.listeners.forEach((l) => l(true));
  }

  stop() {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    this.playing = false;
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    const stopAt = ctx.currentTime + 1.4;
    this.continuous.forEach((o) => { try { o.stop(stopAt); } catch { /* already stopped */ } });
    this.continuous = [];
    this.listeners.forEach((l) => l(false));
  }

  toggle() {
    return this.playing ? (this.stop(), Promise.resolve()) : this.start();
  }

  /** Beat phase in beats since start (for visuals). */
  beat() {
    if (!this.ctx || !this.playing) return (performance.now() / 1000) * (BPM / 60);
    return (this.ctx.currentTime - this.startTime) * (BPM / 60);
  }

  /** Overall level 0..1 and band levels for meters. */
  levels(bands = 8): { rms: number; bands: number[] } {
    if (!this.ctx || !this.playing) return { rms: 0, bands: new Array(bands).fill(0) };
    this.analyser.getByteFrequencyData(this.freq);
    const out: number[] = [];
    const n = this.freq.length;
    let total = 0;
    for (let b = 0; b < bands; b++) {
      const from = Math.floor(Math.pow(b / bands, 2) * n * 0.7), to = Math.max(from + 1, Math.floor(Math.pow((b + 1) / bands, 2) * n * 0.7));
      let s = 0;
      for (let i = from; i < to; i++) s += this.freq[i];
      const v = s / (to - from) / 255;
      out.push(v);
      total += v;
    }
    return { rms: total / bands, bands: out };
  }

  /** Real waveform (time domain, -1..1) — drawn by the frequency lines of chapter 01. */
  waveform(out: Float32Array): boolean {
    if (!this.ctx || !this.playing) return false;
    this.analyser.getByteTimeDomainData(this.wave);
    const n = out.length, m = this.wave.length;
    for (let i = 0; i < n; i++) out[i] = (this.wave[Math.floor((i / n) * m)] - 128) / 128;
    return true;
  }

  private startContinuous() {
    const ctx = this.ctx!;
    const keep = <T extends AudioScheduledSourceNode>(o: T) => (this.continuous.push(o), o);
    // 04 texture — filtered noise bed
    this.textureFilter = ctx.createBiquadFilter();
    this.textureFilter.type = 'bandpass';
    this.textureFilter.Q.value = 0.8;
    this.textureFilter.frequency.value = 400 + this.targets[3] * 2600;
    const src = keep(ctx.createBufferSource());
    src.buffer = this.noise;
    src.loop = true;
    src.connect(this.textureFilter).connect(this.gains[3]);
    src.start();
    // scroll breath: high-passed noise whose level follows scroll speed
    const sn = keep(ctx.createBufferSource());
    sn.buffer = this.noise;
    sn.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3800;
    this.scrollNoise = ctx.createGain();
    this.scrollNoise.gain.value = 0;
    sn.connect(hp).connect(this.scrollNoise).connect(this.music);
    this.scrollNoise.connect(this.reverbSend);
    sn.start();
    // 07 atmosphere — low drone on A with a slow beating fifth
    [[33, 'sine', 0.5], [45, 'triangle', 0.14], [52, 'triangle', 0.09], [57, 'sine', 0.06]].forEach(([m, type, g], i) => {
      const o = keep(ctx.createOscillator());
      o.type = type as OscillatorType;
      o.frequency.value = mtof(m as number) * (1 + (i % 2 ? 0.003 : -0.002));
      const gn = ctx.createGain();
      gn.gain.value = g as number;
      o.connect(gn).connect(this.gains[6]);
      o.start();
    });
    // 08 elevation — shimmer: high partials with slow tremolo
    [81, 88, 93].forEach((m, i) => {
      const o = keep(ctx.createOscillator());
      o.frequency.value = mtof(m);
      const g = ctx.createGain();
      g.gain.value = 0.3;
      const lfo = keep(ctx.createOscillator());
      lfo.frequency.value = 0.11 + i * 0.07;
      const lg = ctx.createGain();
      lg.gain.value = 0.25;
      lfo.connect(lg).connect(g.gain);
      lfo.start();
      o.connect(g).connect(this.gains[7]);
      o.start();
    });
  }

  private schedule() {
    const ctx = this.ctx!;
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % 512;
    }
  }

  private playStep(step: number, t: number) {
    const s16 = step % 16;
    const bar = Math.floor(step / 16);
    const chord = CHORDS[Math.floor(bar / 2) % 4];
    const kickOn = this.targets[0] > 0.01;
    if (kickOn && s16 % 4 === 0) {
      this.kick(t);
      // sidechain pump: duck everything else, release over a 16th-and-a-half
      const depth = 0.55 * Math.min(1, this.targets[0] * 1.4);
      this.pump.gain.cancelScheduledValues(t);
      this.pump.gain.setValueAtTime(1 - depth, t);
      this.pump.gain.linearRampToValueAtTime(1, t + STEP * 2.6);
    }
    // rolling bass on the three off-16ths of every beat
    if (this.targets[1] > 0.01 && s16 % 4 !== 0) this.bass(t, chord[0] - 24, s16 % 4 === 2 ? 1 : 0.7);
    if (this.targets[2] > 0.01) {
      if (s16 % 4 === 2) this.hat(t, 0.9, 0.11); // open hat on the offbeat
      else if (s16 % 2 === 1 || this.rhythm[s16]) this.hat(t, this.rhythm[s16] ? 0.55 : 0.3, 0.035);
      if (s16 === 4 || s16 === 12) this.clap(t);
    }
    if (this.targets[4] > 0.01 && s16 === 0 && bar % 2 === 0) this.pad(t, chord, STEP * 32);
    if (this.targets[5] > 0.01) {
      const n = this.arp[s16];
      if (n >= 0) this.pluck(t, chord[n % 3] + 12 * (1 + Math.floor(n / 3)), s16 % 4 === 0 ? 1 : 0.72);
    }
  }

  private env(g: GainNode, t: number, peak: number, a: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  private noiseBurst(t: number, dur: number, type: BiquadFilterType, freq: number, q: number, peak: number, dest: AudioNode, attack = 0.002) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, peak, attack, dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random());
    src.stop(t + dur + attack + 0.05);
    return f;
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(155, t);
    o.frequency.exponentialRampToValueAtTime(43, t + 0.11);
    this.env(g, t, 1, 0.003, 0.3);
    o.connect(g).connect(this.gains[0]);
    o.start(t);
    o.stop(t + 0.4);
    this.noiseBurst(t, 0.02, 'highpass', 3000, 0.7, 0.25, this.gains[0]);
  }

  private bass(t: number, midi: number, vel: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = mtof(midi);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 6;
    f.frequency.setValueAtTime(380 + this.scroll * 900 + vel * 500, t);
    f.frequency.exponentialRampToValueAtTime(140, t + 0.11);
    const g = ctx.createGain();
    this.env(g, t, 0.8 * vel, 0.004, 0.1);
    o.connect(f).connect(g).connect(this.gains[1]);
    o.start(t);
    o.stop(t + 0.16);
  }

  private hat(t: number, vel: number, dur: number) {
    this.noiseBurst(t, dur, 'highpass', 7600, 0.8, 0.5 * vel, this.gains[2], 0.001);
  }

  private clap(t: number) {
    [0, 0.011, 0.023].forEach((d) => this.noiseBurst(t + d, 0.14, 'bandpass', 1500, 1.3, 0.45, this.gains[2]));
  }

  private pad(t: number, chord: number[], dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.9);
    g.gain.setValueAtTime(0.3, t + dur - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
    g.connect(this.padFilter);
    // supersaw: seven detuned saws per chord, three notes
    chord.forEach((m, ci) => [-17, -9, -4, 0, 5, 10, 16].forEach((cents, vi) => {
      if (ci > 0 && (vi === 0 || vi === 6)) return;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(m + (ci === 0 ? 0 : 0));
      o.detune.value = cents;
      const og = ctx.createGain();
      og.gain.value = 0.16;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.6);
    }));
  }

  private pluck(t: number, midi: number, vel: number) {
    const ctx = this.ctx!;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 5;
    f.frequency.setValueAtTime(900 + this.scroll * 3000 + vel * 2400, t);
    f.frequency.exponentialRampToValueAtTime(420, t + 0.16);
    const g = ctx.createGain();
    this.env(g, t, 0.42 * vel, 0.003, 0.17);
    [0, 7].forEach((cents, i) => {
      const o = ctx.createOscillator();
      o.type = i ? 'square' : 'sawtooth';
      o.frequency.value = mtof(midi);
      o.detune.value = cents;
      const og = ctx.createGain();
      og.gain.value = i ? 0.25 : 0.7;
      o.connect(og).connect(f);
      o.start(t);
      o.stop(t + 0.24);
    });
    f.connect(g);
    g.connect(this.gains[5]);
    const send = ctx.createGain();
    send.gain.value = 0.55;
    g.connect(send).connect(this.delaySend);
  }

  // ————————————————— interface sounds —————————————————
  private get live() {
    return !!this.ctx && this.playing;
  }

  sfx = {
    /** tiny glass tick on interactive elements (rate-limited) */
    hover: () => {
      if (!this.live) return;
      const now = performance.now();
      if (now - this.lastHover < 70) return;
      this.lastHover = now;
      const ctx = this.ctx!, t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(2100, t);
      o.frequency.exponentialRampToValueAtTime(3100, t + 0.035);
      const g = ctx.createGain();
      this.env(g, t, 0.05, 0.002, 0.05);
      o.connect(g).connect(this.sfxBus);
      g.connect(this.reverbSend);
      o.start(t);
      o.stop(t + 0.09);
    },
    click: () => {
      if (!this.live) return;
      const ctx = this.ctx!, t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.07);
      const g = ctx.createGain();
      this.env(g, t, 0.35, 0.002, 0.09);
      o.connect(g).connect(this.sfxBus);
      o.start(t);
      o.stop(t + 0.14);
      this.noiseBurst(t, 0.025, 'bandpass', 4200, 1.2, 0.18, this.sfxBus);
    },
    toggle: (on: boolean) => {
      if (!this.live) return;
      const ctx = this.ctx!, t = ctx.currentTime;
      (on ? [76, 83] : [83, 76]).forEach((m, i) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = mtof(m);
        const g = ctx.createGain();
        this.env(g, t + i * 0.06, 0.12, 0.003, 0.12);
        o.connect(g).connect(this.sfxBus);
        g.connect(this.reverbSend);
        o.start(t + i * 0.06);
        o.stop(t + i * 0.06 + 0.2);
      });
    },
    /** air moving past: band-passed noise sweeping up and down */
    whoosh: (dur = 0.9, up = true) => {
      if (!this.live) return;
      const ctx = this.ctx!, t = ctx.currentTime;
      const f = this.noiseBurst(t, dur, 'bandpass', up ? 300 : 3200, 1.6, 0.4, this.sfxBus, dur * 0.45);
      f.frequency.setValueAtTime(up ? 300 : 3200, t);
      f.frequency.exponentialRampToValueAtTime(up ? 3600 : 260, t + dur * 0.6);
      f.frequency.exponentialRampToValueAtTime(up ? 700 : 900, t + dur * 1.3);
      f.connect(this.reverbSend);
    },
    /** sub drop + burst: crossing the portal, the match-cut */
    impact: (gain = 1) => {
      if (!this.live) return;
      const ctx = this.ctx!, t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(30, t + 0.9);
      const g = ctx.createGain();
      this.env(g, t, 0.9 * gain, 0.004, 1.2);
      o.connect(g).connect(this.sfxBus);
      o.start(t);
      o.stop(t + 1.5);
      const f = this.noiseBurst(t, 1.1, 'lowpass', 6000, 0.5, 0.5 * gain, this.sfxBus);
      f.frequency.exponentialRampToValueAtTime(200, t + 1);
      f.connect(this.reverbSend);
    },
    /** rising tension: noise + tone gliding up for `dur` seconds */
    riser: (dur = 1.6) => {
      if (!this.live) return;
      const ctx = this.ctx!, t = ctx.currentTime;
      const f = this.noiseBurst(t, 0.12, 'highpass', 500, 0.9, 0.3, this.sfxBus, dur);
      f.frequency.setValueAtTime(500, t);
      f.frequency.exponentialRampToValueAtTime(9000, t + dur);
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(880, t + dur);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
      o.connect(lp).connect(g).connect(this.sfxBus);
      g.connect(this.reverbSend);
      o.start(t);
      o.stop(t + dur + 0.2);
    },
    /** each chapter rings its own note of the scale */
    chapter: (n: number) => {
      if (!this.live) return;
      const ctx = this.ctx!, t = ctx.currentTime;
      const m = CHAPTER_NOTES[Math.max(0, Math.min(8, n))];
      [1, 2.01, 3.02].forEach((h, i) => {
        const o = ctx.createOscillator();
        o.frequency.value = mtof(m) * h;
        const g = ctx.createGain();
        this.env(g, t, 0.16 / (i + 1), 0.004, 1.6 / (i + 1));
        o.connect(g).connect(this.sfxBus);
        g.connect(this.reverbSend);
        g.connect(this.delaySend);
        o.start(t);
        o.stop(t + 2);
      });
    },
    /** menu / page curtain */
    sweep: (open = true) => {
      this.sfx.whoosh(0.55, open);
    },
  };
}

export const audio = typeof window !== 'undefined' ? ((window as any).__goAudio ??= new Engine()) as Engine : (null as unknown as Engine);
export type { Engine };
