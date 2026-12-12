// FREQUENZA — motore audio (Web Audio API). Tutto il suono è sintetizzato: nessun file.
// Il contesto si crea solo dopo un gesto dell'utente (start()).
//
// Grafo:
//   partitura  cassa · sub · pad · arpeggio(→ ritardo) · piatti · clap · toni tenuti
//              └→ scoreBus → filtro passa-basso → pre-guadagno → WaveShaper (tanh) → post-guadagno ┐
//   sintetizzatore  voci (2 oscillatori → filtro con inviluppo → VCA) · otto pad                    ├→ master → compressore → analizzatore → uscita
//              └→ synthBus → pre-guadagno → WaveShaper (tanh) → post-guadagno ─────────────────────┤
//   riverbero  (convolutore con risposta generata) ← mandate da pad, toni e sintetizzatore ────────┘
//
// La partitura è suonata da uno schedulatore ad anticipo: ogni 25 ms programma i sedicesimi che cadono
// nei prossimi 140 ms sul tempo del contesto audio, quindi il ritmo non dipende dal frame rate.
import { STEP, LOOP_STEPS, eventsAt, CHORDS, ROOTS, midiHz } from './score.js';

const LOOKAHEAD = 0.14;
export const WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
export const PADS = ['Cassa', 'Rullante', 'Piatto', 'Clap', 'Tom', 'Zap', 'Rumore', 'Accordo'];

export function createAudio({ clock, signal, onEvent }) {
  const A = {
    ctx: null, on: false, starting: false,
    /** voci del sintetizzatore che stanno suonando (note tenute o in rilascio, pad in corso) */
    voices: 0,
    notes: 0,
    wave: 'sawtooth', cutoff: 0.6, intensity: 0.55,
    loop: { events: [], rec: false, playing: true },
    mix: null,
    tone: [110, 165],
  };
  let N = null, timer = 0, nextStep = 0, lastMix = 0;
  const held = new Map();

  function makeCurve() {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
    return c;
  }

  function build() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx({ latencyHint: 'interactive' });
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const master = g(0);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.55; analyser.minDecibels = -88; analyser.maxDecibels = -14;
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);

    const curve = makeCurve();
    const chain = () => {
      const bus = g(1), pre = g(1), sh = ctx.createWaveShaper(), post = g(1);
      sh.curve = curve; sh.oversample = '2x';
      return { bus, pre, sh, post };
    };
    // partitura
    const score = chain();
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 6000; filter.Q.value = 0.7;
    score.bus.connect(filter); filter.connect(score.pre); score.pre.connect(score.sh); score.sh.connect(score.post); score.post.connect(master);
    // sintetizzatore
    const synth = chain();
    synth.bus.connect(synth.pre); synth.pre.connect(synth.sh); synth.sh.connect(synth.post); synth.post.connect(master);

    // riverbero: risposta all'impulso generata (rumore con decadimento esponenziale)
    const len = Math.floor(ctx.sampleRate * 2.2);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const reverb = ctx.createConvolver(); reverb.buffer = ir;
    const revOut = g(0.5); reverb.connect(revOut); revOut.connect(master);
    const sendScore = g(1), sendSynth = g(0.32);
    sendScore.connect(reverb); sendSynth.connect(reverb); synth.bus.connect(sendSynth);

    // rumore bianco per piatti, clap, rullante
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    // livelli per voce (li muove il missaggio di sezione)
    const L = { kick: g(0), sub: g(0), pad: g(0), arp: g(0), hat: g(0), clap: g(0), tone: g(0) };
    for (const k of ['kick', 'sub', 'hat', 'clap']) L[k].connect(score.bus);
    const padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 900; padFilter.Q.value = 2.5;
    L.pad.connect(padFilter); padFilter.connect(score.bus);
    const padSend = g(0.35); padFilter.connect(padSend); padSend.connect(sendScore);
    // arpeggio con ritardo a tre sedicesimi
    const delay = ctx.createDelay(1); delay.delayTime.value = STEP * 3;
    const fb = g(0.36), wet = g(0.5);
    L.arp.connect(score.bus); L.arp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(score.bus);
    // toni tenuti: tre sinusoidi sempre accese, la regia ne sposta la frequenza
    const tones = [0, 1, 2].map((i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = [110, 165, 220][i]; const og = g([0.5, 0.3, 0.16][i]); o.connect(og); og.connect(L.tone); o.start(); return o; });
    const toneSend = g(0.5); L.tone.connect(score.bus); L.tone.connect(toneSend); toneSend.connect(sendScore);
    // lenta oscillazione sul filtro del pad: i toni "spazzolano"
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lfoG = g(420); lfo.connect(lfoG); lfoG.connect(padFilter.frequency); lfo.start();

    N = { ctx, master, analyser, score, synth, filter, L, padFilter, tones, nb, g };
    A.ctx = ctx;
    return true;
  }

  // ---- voci della partitura ------------------------------------------------------------------------------
  function noise(t, dur, dest, { type = 'highpass', freq = 7000, q = 0.8, vel = 1, attack = 0.001 } = {}) {
    const { ctx, nb, g } = N;
    const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const v = g(0);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vel, t + attack); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(v); v.connect(dest);
    s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
    return f;
  }
  function tone(t, dest, { type = 'sine', f0 = 150, f1 = 45, glide = 0.1, dur = 0.35, vel = 1, attack = 0.002 } = {}) {
    const { ctx, g } = N;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
    const v = g(0);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vel, t + attack); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v); v.connect(dest);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const drum = {
    kick: (t, vel, dest) => { tone(t, dest, { f0: 165, f1: 44, glide: 0.11, dur: 0.38, vel: 0.95 * vel }); noise(t, 0.012, dest, { type: 'lowpass', freq: 3000, vel: 0.25 * vel }); },
    snare: (t, vel, dest) => { tone(t, dest, { type: 'triangle', f0: 240, f1: 170, glide: 0.06, dur: 0.14, vel: 0.5 * vel }); noise(t, 0.2, dest, { type: 'bandpass', freq: 2400, q: 0.7, vel: 0.6 * vel }); },
    hat: (t, vel, dest, open = false) => { noise(t, open ? 0.22 : 0.05, dest, { type: 'highpass', freq: 7600, vel: 0.34 * vel }); },
    clap: (t, vel, dest) => { for (let i = 0; i < 3; i++) noise(t + i * 0.012, 0.03, dest, { type: 'bandpass', freq: 1500, q: 1.2, vel: 0.5 * vel }); noise(t + 0.036, 0.18, dest, { type: 'bandpass', freq: 1300, q: 0.9, vel: 0.5 * vel }); },
    tom: (t, vel, dest) => { tone(t, dest, { f0: 210, f1: 96, glide: 0.2, dur: 0.42, vel: 0.8 * vel }); },
    zap: (t, vel, dest) => { tone(t, dest, { type: 'sawtooth', f0: 2600, f1: 70, glide: 0.2, dur: 0.24, vel: 0.36 * vel }); },
    noise: (t, vel, dest) => { const f = noise(t, 0.7, dest, { type: 'bandpass', freq: 400, q: 3, vel: 0.5 * vel, attack: 0.02 }); f.frequency.exponentialRampToValueAtTime(7000, t + 0.6); },
    chord: (t, vel, dest) => {
      const ch = CHORDS[eventsAt(Math.floor(clock.now() / STEP)).ch];
      for (const m of ch) for (const det of [-6, 6]) {
        const { ctx, g } = N; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midiHz(m); o.detune.value = det;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.5);
        const v = g(0); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(0.11 * vel, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.connect(f); f.connect(v); v.connect(dest); o.start(t); o.stop(t + 0.95);
      }
    },
  };
  const PAD_FN = [drum.kick, drum.snare, (t, v, d) => drum.hat(t, v, d, true), drum.clap, drum.tom, drum.zap, drum.noise, drum.chord];
  const PAD_LEN = [0.4, 0.22, 0.22, 0.22, 0.42, 0.25, 0.7, 0.95];

  function padChord(t, ch) {
    const { ctx, g, L } = N;
    const dur = STEP * 32;
    for (const m of CHORDS[ch]) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midiHz(m - 12); o.detune.value = det;
      const v = g(0);
      v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(0.085, t + 0.9); v.gain.setValueAtTime(0.085, t + dur - 0.2); v.gain.linearRampToValueAtTime(0.0001, t + dur + 1.4);
      o.connect(v); v.connect(L.pad); o.start(t); o.stop(t + dur + 1.5);
    }
  }

  function playStep(n, t) {
    const ev = eventsAt(n), { L } = N;
    if (ev.kick) drum.kick(t, ev.kick, L.kick);
    if (ev.clap) drum.clap(t, ev.clap, L.clap);
    if (ev.hat) drum.hat(t, ev.hat, L.hat, ev.s % 4 === 2);
    if (ev.sub) tone(t, L.sub, { f0: midiHz(ROOTS[ev.ch] + 12), f1: midiHz(ROOTS[ev.ch] + 12), dur: 0.3, vel: 0.6 * ev.sub, attack: 0.01 });
    if (ev.arp) tone(t, L.arp, { type: 'triangle', f0: midiHz(ev.arpNote), f1: midiHz(ev.arpNote), dur: 0.16, vel: 0.2 * ev.arp, attack: 0.004 });
    if (ev.pad) padChord(t, ev.ch);
    // ciclo registrato: gli eventi nati in questo stesso giro non si ripetono subito
    const lp = A.loop;
    if (lp.playing && lp.events.length) {
      const s = ((n % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
      for (const e of lp.events) if (e.step === s && e.born < n) {
        if (e.kind === 'pad') A.pad(e.pad, { time: t, fromLoop: true });
        else A.noteOn(e.midi, { time: t, len: e.len, wave: e.wave, fromLoop: true });
      }
    }
  }

  /**
   * Ad audio spento il ciclo registrato continua a muovere la materia: la regia chiama tick() a ogni frame e
   * gli eventi partono senza suono (noteOn e pad avvisano comunque onEvent).
   */
  let quietStep = -1;
  A.tick = () => {
    const lp = A.loop;
    if (A.on || !lp.playing || !lp.events.length) { quietStep = -1; return; }
    const n = Math.floor(clock.now() / STEP);
    if (quietStep < 0 || n - quietStep > 4) quietStep = n;
    while (quietStep <= n) {
      const s = ((quietStep % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
      for (const e of lp.events) if (e.step === s && e.born < quietStep) {
        if (e.kind === 'pad') A.pad(e.pad, { fromLoop: true }); else A.noteOn(e.midi, { len: e.len, wave: e.wave, fromLoop: true });
      }
      quietStep++;
    }
  };

  function schedule() {
    if (!A.on || !N) return;
    const now = N.ctx.currentTime;
    let guard = 0;
    while (clock.toCtx(nextStep * STEP) < now + LOOKAHEAD && guard++ < 16) {
      const t = clock.toCtx(nextStep * STEP);
      if (t > now - 0.02) playStep(nextStep, Math.max(t, now + 0.005));
      nextStep++;
    }
  }

  /** Livelli di sezione: chiamata a ogni frame dalla regia, applicata al massimo dieci volte al secondo. */
  A.setMix = (M, tone) => {
    A.mix = M; A.tone = tone;
    if (!A.on || !N) return;
    const now = N.ctx.currentTime;
    if (now - lastMix < 0.1) return;
    lastMix = now;
    const { L } = N, set = (p, v, tc = 0.12) => p.setTargetAtTime(v, now, tc);
    set(L.kick.gain, M.kick); set(L.sub.gain, M.sub); set(L.pad.gain, M.pad); set(L.arp.gain, M.arp * 0.9); set(L.hat.gain, M.hat); set(L.clap.gain, M.clap * 0.8); set(L.tone.gain, M.tone * 0.42);
    set(N.filter.frequency, 300 * Math.pow(60, M.cutoff));
    set(N.score.pre.gain, 1 + M.drive * 9); set(N.score.post.gain, 1 / (1 + M.drive * 1.6));
    set(N.master.gain, 0.8 * M.master, 0.08);
    set(N.tones[0].frequency, tone[0], 0.18); set(N.tones[1].frequency, tone[1], 0.18); set(N.tones[2].frequency, tone[0] * 2.01, 0.18);
  };

  /** Accende l'audio. Va chiamata dentro un gesto dell'utente. */
  A.start = async () => {
    if (A.on || A.starting) return A.on;
    A.starting = true;
    try {
      if (!N && !build()) { A.starting = false; return false; }
      if (N.ctx.state !== 'running') await N.ctx.resume();
      clock.attach(N.ctx);
      nextStep = Math.ceil(clock.now() / STEP + 0.4);
      signal.attach(N.analyser);
      signal.live = true;
      A.on = true;
      lastMix = -1;
      if (A.mix) A.setMix(A.mix, A.tone);
      applySynth();
      clearInterval(timer); timer = setInterval(schedule, 25); schedule();
    } catch (e) { A.on = false; }
    A.starting = false;
    return A.on;
  };

  /** Spegne l'audio: il volume scende, il contesto si sospende, l'orologio torna a quello del browser. */
  A.stop = async () => {
    if (!A.on || !N) return;
    A.on = false; signal.live = false;
    clearInterval(timer);
    const now = N.ctx.currentTime;
    N.master.gain.cancelScheduledValues(now); N.master.gain.setTargetAtTime(0, now, 0.04);
    clock.detach();
    for (const [, v] of held) release(v, now);
    held.clear();
    await new Promise((r) => setTimeout(r, 180));
    if (!A.on && N.ctx.state === 'running') await N.ctx.suspend();
  };
  A.toggle = () => (A.on ? A.stop() : A.start());

  // ---- sintetizzatore --------------------------------------------------------------------------------------
  const cutoffHz = () => 180 * Math.pow(60, A.cutoff);
  function applySynth() {
    if (!N) return;
    const now = N.ctx.currentTime;
    N.synth.bus.gain.setTargetAtTime(0.35 + A.intensity * 0.75, now, 0.03);
    N.synth.pre.gain.setTargetAtTime(1 + A.intensity * A.intensity * 9, now, 0.03);
    N.synth.post.gain.setTargetAtTime(1 / (1 + A.intensity * 1.3), now, 0.03);
    for (const [, v] of held) v.filter.frequency.setTargetAtTime(cutoffHz(), now, 0.04);
  }
  A.setWave = (w) => { if (WAVES.includes(w)) A.wave = w; };
  A.setCutoff = (v) => { A.cutoff = Math.max(0, Math.min(1, v)); applySynth(); };
  A.setIntensity = (v) => { A.intensity = Math.max(0, Math.min(1, v)); applySynth(); };

  function voice(midi, t, wave) {
    const { ctx, g, synth } = N;
    const hz = midiHz(midi), fc = cutoffHz();
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = o2.type = wave; o1.frequency.value = hz; o2.frequency.value = hz; o2.detune.value = 9;
    const mixG = g(0.5); const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 5;
    filter.frequency.setValueAtTime(Math.min(14000, fc * 3.2), t); filter.frequency.exponentialRampToValueAtTime(Math.max(120, fc), t + 0.22);
    const vca = g(0);
    const peak = wave === 'sine' ? 0.5 : wave === 'triangle' ? 0.44 : 0.26;
    vca.gain.setValueAtTime(0.0001, t); vca.gain.linearRampToValueAtTime(peak, t + 0.008); vca.gain.setTargetAtTime(peak * 0.7, t + 0.01, 0.2);
    o1.connect(mixG); o2.connect(mixG); mixG.connect(filter); filter.connect(vca); vca.connect(synth.bus);
    o1.start(t); o2.start(t);
    return { o1, o2, vca, filter, midi };
  }
  function release(v, t) {
    // cancelAndHoldAtTime evita lo scatto se il rilascio arriva durante l'attacco
    if (v.vca.gain.cancelAndHoldAtTime) v.vca.gain.cancelAndHoldAtTime(t); else v.vca.gain.cancelScheduledValues(t);
    v.vca.gain.setTargetAtTime(0, t, 0.07);
    v.o1.stop(t + 0.5); v.o2.stop(t + 0.5);
  }
  const count = (ms) => { A.voices++; setTimeout(() => { A.voices = Math.max(0, A.voices - 1); }, ms); };

  /**
   * Nota. Senza `len` resta tenuta fino a noteOff(midi); con `len` (in sedicesimi) si rilascia da sola.
   * Restituisce false se l'audio non è acceso (la risposta visiva la gestisce comunque chi chiama).
   */
  A.noteOn = (midi, { time = null, len = 0, wave = A.wave, fromLoop = false } = {}) => {
    A.notes++;
    const delay = N && time ? Math.max(0, (time - N.ctx.currentTime) * 1000) : 0;
    if (onEvent) setTimeout(() => onEvent({ kind: 'note', midi, fromLoop }), delay);
    if (!A.on || !N) return false;
    const t = time || N.ctx.currentTime + 0.003;
    const v = voice(midi, t, wave);
    if (len) { release(v, t + len * STEP); count(delay + len * STEP * 1000 + 300); }
    else { const old = held.get(midi); if (old) release(old, t); else A.voices++; held.set(midi, v); }
    return true;
  };
  A.noteOff = (midi) => {
    const v = held.get(midi);
    if (!v) return;
    held.delete(midi);
    if (N) release(v, N.ctx.currentTime);
    setTimeout(() => { A.voices = Math.max(0, A.voices - 1); }, 300);
  };
  A.pad = (i, { time = null, fromLoop = false } = {}) => {
    A.notes++;
    const delay = N && time ? Math.max(0, (time - N.ctx.currentTime) * 1000) : 0;
    if (onEvent) setTimeout(() => onEvent({ kind: 'pad', pad: i, fromLoop }), delay);
    if (!A.on || !N) return false;
    PAD_FN[i](time || N.ctx.currentTime + 0.003, 1, N.synth.bus);
    count(delay + PAD_LEN[i] * 1000);
    return true;
  };
  A.heldCount = () => held.size;
  A.state = () => (N ? N.ctx.state : 'none');

  // pagina nascosta: il suono si sospende e riprende al ritorno (lo schedulatore in background rallenterebbe)
  let wasOn = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wasOn = A.on; if (A.on) A.stop(); } else if (wasOn) { wasOn = false; A.start(); }
  });

  return A;
}
