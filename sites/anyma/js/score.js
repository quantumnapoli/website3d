// Colonna sonora generativa di ÆDEN: Web Audio puro, nessun file e nessun brano di terzi.
// 120 BPM in La minore: pad di sinusoidi/seghe disaccordate, arpeggio con delay, cassa, charleston, basso.
// Lo scroll decide l'intensità di ogni strato (setMix); il player Spotify la abbassa a zero (duck).
// Il ritmo esposto (phase) guida le pulsazioni della scena 3D, così luce e suono battono insieme.

const BPM = 120;
const SPB = 60 / BPM;          // secondi per battito
const STEP = SPB / 4;          // sedicesimo
// Telefoni: l'altoparlante non riproduce i bassi profondi e li distorce, e la CPU è contesa con la scena 3D.
// Profilo leggero: buffer audio più ampi, programmazione più in anticipo, riverberi corti, bassi profondi attenuati.
const PHONE = window.matchMedia('(pointer: coarse)').matches;
const LOOKAHEAD = PHONE ? 0.3 : 0.12; // secondi programmati in anticipo
const TICK = PHONE ? 50 : 25;          // intervallo del programmatore (ms)
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// La minore: Am9 · Fmaj7 · Cmaj7 · G6 (due battute ciascuno)
const CHORDS = [
  { root: 45, pad: [57, 60, 64, 67, 71], arp: [69, 72, 76, 79, 83] },
  { root: 41, pad: [57, 60, 64, 65, 69], arp: [65, 69, 72, 76, 77] },
  { root: 48, pad: [55, 59, 60, 64, 67], arp: [67, 71, 72, 76, 79] },
  { root: 43, pad: [55, 59, 62, 64, 67], arp: [67, 71, 74, 76, 79] },
];
const ARP = [0, 2, 1, 3, 2, 4, 1, 3, 0, 3, 2, 4, 1, 2, 3, 4];
// pentatonica di La minore per le note dell'interfaccia (A4 C5 D5 E5 G5 A5 C6 D6)
const SCALE = [69, 72, 74, 76, 79, 81, 84, 86];

export function createScore() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  let ctx = null, comp = null, sfxBus = null, sfxVerb = null, master = null, analyser = null, buf = null, freq = null, noise = null;
  const g = {};
  let filter = null;
  let timer = null, nextTime = 0, step = 0, t0 = 0;
  let running = false, ducked = false, wanted = true, gestured = false;
  const mix = { pad: 0.8, arp: 0.25, kick: 0, hat: 0, bass: 0, cutoff: 900 };
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(api.state()));

  function build() {
    try { ctx = new AC({ latencyHint: PHONE ? 'playback' : 'interactive' }); } catch (_) { ctx = new AC(); }
    master = ctx.createGain(); master.gain.value = 0;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    // pulizia dei bassi: via il rombo sotto i 35 Hz; sul telefono i bassi profondi scendono di 9 dB
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = PHONE ? 70 : 35; hp.Q.value = 0.6;
    const shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 160; shelf.gain.value = PHONE ? -9 : 0;
    // tetto finale: lineare fino a 0,7, poi una curva morbida che non supera 0,95 (niente guadagno aggiunto,
    // a differenza del compressore di Web Audio)
    const lim = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 1024) - 1, a = Math.abs(x);
      curve[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
    }
    lim.curve = curve; lim.oversample = '2x';
    analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.45;
    buf = new Float32Array(analyser.fftSize);
    freq = new Uint8Array(analyser.frequencyBinCount);
    master.connect(comp).connect(hp).connect(shelf).connect(lim).connect(analyser).connect(ctx.destination);

    // riverbero: risposta all'impulso sintetica (rumore che decade); più corta sul telefono
    const impulse = (sec) => {
      const len = Math.round(ctx.sampleRate * sec);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      return ir;
    };
    const verb = ctx.createConvolver();
    verb.buffer = impulse(PHONE ? 1.8 : 3.2);
    // effetti dell'interfaccia: bus separato che non segue lo scroll né il duck, con un suo riverbero corto
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55;
    sfxBus.connect(comp);
    sfxVerb = ctx.createGain(); sfxVerb.gain.value = 0.35;
    const sv = ctx.createConvolver(); sv.buffer = impulse(PHONE ? 0.9 : 1.6);
    sfxVerb.connect(sv).connect(sfxBus);
    const verbIn = ctx.createGain(); verbIn.gain.value = 0.55;
    verbIn.connect(verb).connect(master);

    // delay puntato (3 sedicesimi) con filtro nel loop
    const dly = ctx.createDelay(1); dly.delayTime.value = STEP * 3;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    dly.connect(dlp).connect(fb).connect(dly);
    const dlyIn = ctx.createGain(); dlyIn.gain.value = 0.4;
    dlyIn.connect(dly); dlp.connect(master); dlp.connect(verbIn);

    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 0.7; filter.frequency.value = mix.cutoff;
    filter.connect(master);
    ['pad', 'arp', 'kick', 'hat', 'bass'].forEach((k) => { g[k] = ctx.createGain(); g[k].gain.value = mix[k]; });
    g.pad.connect(filter); g.pad.connect(verbIn);
    g.arp.connect(filter); g.arp.connect(dlyIn); g.arp.connect(verbIn);
    g.kick.connect(master);
    g.hat.connect(master); g.hat.connect(verbIn);
    g.bass.connect(master);

    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  /* ---------------- voci ---------------- */
  function pad(chord, t) {
    const dur = SPB * 8;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.09, t + 1.6);
    env.gain.setValueAtTime(0.09, t + dur - 0.2);
    env.gain.linearRampToValueAtTime(0, t + dur + 1.8);
    env.connect(g.pad);
    chord.pad.forEach((m, i) => {
      [-7, 7].forEach((cents) => {
        const o = ctx.createOscillator();
        o.type = i % 2 ? 'sawtooth' : 'triangle';
        o.frequency.value = mtof(m);
        o.detune.value = cents + (Math.random() - 0.5) * 4;
        o.connect(env);
        o.start(t); o.stop(t + dur + 2);
      });
    });
  }
  function arp(chord, s, t) {
    if (mix.arp < 0.02) return;
    const m = chord.arp[ARP[s % 16]] + (s % 32 >= 24 ? 12 : 0);
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.16, t + 0.006);
    e.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
    o.connect(e).connect(g.arp); o.start(t); o.stop(t + 0.25);
  }
  function kick(t) {
    if (mix.kick < 0.02) return;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.95, t + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
    o.connect(e).connect(g.kick); o.start(t); o.stop(t + 0.45);
  }
  function hat(t, open) {
    if (mix.hat < 0.02) return;
    const s = ctx.createBufferSource(); s.buffer = noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
    const e = ctx.createGain(); const d = open ? 0.16 : 0.045;
    e.gain.setValueAtTime(open ? 0.11 : 0.07, t); e.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(hp).connect(e).connect(g.hat); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function bass(chord, t) {
    if (mix.bass < 0.02) return;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(chord.root - 12);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 4;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.32, t + 0.01);
    e.gain.exponentialRampToValueAtTime(0.0008, t + STEP * 1.8);
    o.connect(lp).connect(e).connect(g.bass); o.start(t); o.stop(t + STEP * 2);
  }

  function schedule() {
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      const s = step;
      const chord = CHORDS[Math.floor(s / 32) % CHORDS.length];
      if (s % 32 === 0) pad(chord, nextTime);
      arp(chord, s, nextTime);
      if (s % 4 === 0) kick(nextTime);
      if (s % 4 === 2) { hat(nextTime, s % 16 === 14); bass(chord, nextTime); }
      if (s % 2 === 1 && mix.hat > 0.6) hat(nextTime, false);
      nextTime += STEP;
      step++;
    }
  }


  /* ---------------- effetti sonori dell'interfaccia (tutto sintetizzato) ---------------- */
  const osc = (type, f, t, dur, peak, dest, f2, attack = 0.004) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(peak, t + attack);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(e).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return e;
  };
  const sweep = (t, dur, f1, f2, peak, q = 6, dest = sfxBus) => {
    const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f1, t); bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(peak, t + dur * 0.6);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp).connect(e).connect(dest); n.start(t, Math.random()); n.stop(t + dur + 0.05);
  };
  const both = (e) => { e.connect(sfxVerb); return e; };
  const SFX = {
    // passaggio su link e pulsanti: un tick cristallino
    hover(t) {
      // passaggio su tasti e link: un "blip" vetroso, breve ma udibile (prima era un tick quasi impercettibile)
      osc('sine', 1760, t, 0.09, 0.075, sfxBus, 2349.3);
      both(osc('triangle', 3520, t + 0.012, 0.07, 0.025, sfxBus));
    },
    // nota intonata (pentatonica di La minore, come la colonna sonora): brani e social, ognuno la sua
    note(t, i = 0) {
      const f = mtof(SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length]);
      both(osc('sine', f, t, 0.55, 0.09, sfxBus, null, 0.006));
      osc('triangle', f * 2, t, 0.18, 0.03, sfxBus);
    },
    // punto di luce finale: un luccichio che sale (passaggio), note alte (movimento), una fioritura con accordo (clic)
    spark(t) {
      [1318.5, 1760, 2093, 2637].forEach((f, i) => both(osc('sine', f, t + i * 0.035, 0.9, 0.028, sfxBus, null, 0.05)));
      sweep(t, 0.6, 3000, 9000, 0.04, 4);
    },
    twinkle(t, i = 0) { both(osc('sine', mtof(SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length] + 12), t, 0.4, 0.03, sfxBus)); },
    bloom(t) {
      osc('sine', 110, t, 1.4, 0.28, sfxBus, 55, 0.01);
      sweep(t, 1.0, 400, 8000, 0.22, 2);
      [440, 659.25, 880, 987.77, 1318.5].forEach((f, i) => both(osc('sine', f, t + 0.05 + i * 0.04, 2.4, 0.04, sfxBus, null, 0.08)));
    },
    // palla di metallo liquido: un "bloop" che sale, con una goccia di rumore filtrato; v = agitazione 0..1, y = altezza 0..1
    blob(t, o = {}) {
      const v = Math.min(1, o.v ?? 0.4), y = Math.min(1, Math.max(0, o.y ?? 0.5));
      const f = mtof(SCALE[Math.round((1 - y) * 5)] - 12);
      both(osc('sine', f, t, 0.22 + v * 0.18, 0.08 + v * 0.07, sfxBus, f * (1.5 + v), 0.008));
      sweep(t, 0.16 + v * 0.12, 900 + v * 800, 2600 + v * 2600, 0.05 + v * 0.06, 3);
    },
    // clic: transiente + nota corta
    click(t) { osc('triangle', 1250, t, 0.09, 0.16, sfxBus, 820); osc('sine', 180, t, 0.07, 0.12, sfxBus, 90); },
    // pannello che si apre / si chiude
    open(t) { sweep(t, 0.42, 500, 4200, 0.5); both(osc('sine', 880, t + 0.16, 0.6, 0.06, sfxBus)); both(osc('sine', 1318.5, t + 0.22, 0.7, 0.045, sfxBus)); },
    close(t) { sweep(t, 0.36, 3600, 420, 0.42); },
    // brano scelto: due note in quinta che restano nel riverbero
    select(t) { both(osc('sine', 659.25, t, 0.5, 0.11, sfxBus)); both(osc('sine', 987.77, t + 0.09, 0.7, 0.09, sfxBus)); },
    // città sul globo: segnale radar
    city(t) { both(osc('sine', 1567.98, t, 0.4, 0.1, sfxBus)); osc('sine', 98, t, 0.25, 0.18, sfxBus, 70); both(osc('sine', 2349.32, t + 0.12, 0.35, 0.04, sfxBus)); },
    // salto dal menu: soffio lungo
    jump(t) { sweep(t, 1.3, 260, 5200, 0.42, 3); osc('sine', 55, t + 0.9, 0.9, 0.2, sfxBus, 38, 0.2); },
    // tocco sul nucleo: goccia di cromo
    drop(t) { both(osc('sine', 420, t, 0.32, 0.2, sfxBus, 1300, 0.002)); both(osc('sine', 2100, t + 0.03, 0.18, 0.03, sfxBus)); },
    // cambio di scena: un respiro grave
    scene(t) { sweep(t, 0.9, 180, 1400, 0.14, 2); osc('sine', 73.42, t, 1.2, 0.12, sfxBus, 55, 0.25); },
    // attraversamento dello schermo della Sphere: soffio che sale e colpo grave
    warp(t) { sweep(t, 0.75, 220, 6400, 0.38, 2.2); osc('sine', 72, t + 0.5, 1.1, 0.4, sfxBus, 38, 0.01); both(osc('sine', 1318.5, t + 0.52, 0.9, 0.035, sfxBus)); },
    // lettera che si sgretola in punti: un fruscio di sabbia che scende e un granello cristallino
    dust(t) { sweep(t, 0.4, 6800, 2400, 0.1, 1.4); both(osc('sine', 2637, t + 0.02, 0.3, 0.02, sfxBus)); },
    // interruttore del suono
    toggle(t) { osc('square', 1800, t, 0.04, 0.05, sfxBus); osc('sine', 600, t + 0.04, 0.08, 0.1, sfxBus); },
    // ingresso: salita, colpo e accordo che si apre
    enter(t) {
      sweep(t, 1.1, 300, 7000, 0.55, 2.5);
      osc('sine', 90, t + 1.0, 1.6, 0.85, sfxBus, 32, 0.006);
      const n = ctx.createBufferSource(); n.buffer = noise;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      const e = ctx.createGain(); e.gain.setValueAtTime(0.5, t + 1.0); e.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      n.connect(lp).connect(e).connect(sfxBus); n.start(t + 1.0); n.stop(t + 1.6);
      [440, 523.25, 659.25, 987.77].forEach((f, i) => both(osc('sine', f, t + 1.0 + i * 0.05, 3.2, 0.05, sfxBus, null, 0.4)));
    },
  };
  let lastSfx = 0;
  function sfx(name, arg) {
    if (!ctx || !wanted || !SFX[name]) return;
    const go = () => {
      const t = ctx.currentTime + 0.01;
      if (name === 'hover' && t - lastSfx < 0.045) return;
      lastSfx = t;
      sfxBus.gain.setValueAtTime(ducked ? 0.3 : 0.55, t);
      SFX[name](t, arg);
    };
    if (ctx.state !== 'running') ctx.resume().then(go); else go();
  }

  function fadeTo(v, sec) {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(v, now + sec);
  }

  async function play() {
    if (!ctx) build();
    if (ctx.state !== 'running') await ctx.resume();
    if (!running) {
      running = true;
      nextTime = ctx.currentTime + 0.06;
      if (!t0) t0 = nextTime;
      // il battito resta allineato: si riparte sul prossimo quarto
      const beats = Math.ceil((nextTime - t0) / SPB);
      nextTime = t0 + beats * SPB;
      step = beats * 4;
      timer = setInterval(schedule, TICK);
      schedule();
    }
    fadeTo(PHONE ? 0.6 : 0.7, 2.5);
    emit();
  }
  function stop(sec = 0.8) {
    if (!ctx || !running) { emit(); return; }
    fadeTo(0, sec);
    const c = ctx;
    setTimeout(() => {
      if (api.audible) return;
      clearInterval(timer); timer = null; running = false;
      emit();
    }, sec * 1000 + 120);
    emit();
  }
  const refresh = () => { if (wanted && !ducked && !document.hidden) play(); else stop(); };

  document.addEventListener('visibilitychange', () => { if (ctx) refresh(); });

  const api = {
    get audible() { return wanted && !ducked && !document.hidden && !!ctx; },
    get started() { return !!ctx; },
    state() { return { wanted, ducked, playing: running && wanted && !ducked }; },
    /** Da chiamare dentro un gesto dell'utente (click, tasto): i browser vietano l'audio senza. */
    start() { gestured = true; if (wanted) { if (!ctx) build(); refresh(); } },
    /** Preferenza dell'utente; prima di un gesto non crea l'AudioContext. */
    setWanted(v) { wanted = !!v; if (ctx) refresh(); else if (wanted && gestured) api.start(); emit(); },
    duck(v) { if (ducked === !!v) return; ducked = !!v; if (ctx) refresh(); emit(); },
    setMix(m) {
      Object.assign(mix, m);
      if (!ctx) return;
      const now = ctx.currentTime;
      ['pad', 'arp', 'kick', 'hat', 'bass'].forEach((k) => g[k].gain.setTargetAtTime(mix[k], now, 0.6));
      filter.frequency.setTargetAtTime(mix.cutoff, now, 0.8);
    },
    /** Fase 0..1 dentro il battito, o null se la musica è ferma. */
    phase() { return running && api.audible ? (((ctx.currentTime - t0) / SPB) % 1 + 1) % 1 : null; },
    /** Livello RMS dell'uscita 0..~0.5 (per far reagire la scena). */
    level() {
      if (!running) return 0;
      analyser.getFloatTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      return Math.sqrt(s / buf.length);
    },
    /** Energia per bande 0..1 (bassi, medi, alti) dall'analizzatore, scritta in out: fa reagire la scena al suono. */
    bands(out) {
      out.low = out.mid = out.high = 0;
      if (!running || !api.audible) return out;
      analyser.getByteFrequencyData(freq);
      const hz = ctx.sampleRate / analyser.fftSize;
      const avg = (a, b) => { let s = 0, n = 0; for (let i = Math.max(0, Math.floor(a / hz)); i <= Math.min(freq.length - 1, Math.ceil(b / hz)); i++) { s += freq[i]; n++; } return n ? s / n / 255 : 0; };
      out.low = avg(30, 180);
      out.mid = avg(250, 2000);
      out.high = avg(4000, 12000);
      return out;
    },
    /** Effetto sonoro dell'interfaccia (vedi SFX): suona solo se il suono è acceso e dopo il primo gesto. */
    sfx,
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
}
