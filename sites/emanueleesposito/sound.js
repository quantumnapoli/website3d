// Emanuele Esposito — il suono del sito
// Tutto sintetizzato dal vivo con Web Audio: nessun file audio e nessun brano dell'artista
// (la sua musica suona solo nel player Spotify integrato, e quando il player è aperto questo strato tace).
// Strati:
//  - fruscio del vinile, sempre sotto;
//  - groove house originale a 122 bpm (cassa, clap, charleston, basso, accordi con eco), filtrato come da un DJ:
//    sul Lato A (studio) arriva ovattato, "il club sentito dal muro", sul Lato B (club) si apre del tutto;
//    la velocità dello scroll apre il filtro;
//  - effetti legati alle animazioni: salita di tensione e strappo nei tagli, scratch al cambio di lato,
//    puntina, note della tracklist, granelli del ritratto a particelle, tic sui link.
// API: window.eeSound.{enable(on), toggle(), fx(nome, ...), scene('A'|'B'), speed(0..1), build(0..1), duck(on), grain(0..1), beat()}
(function () {
  const KEY = 'ee-audio';
  const AC = window.AudioContext || window.webkitAudioContext;
  const noop = () => {};
  const api = { on: false, enable: noop, toggle: noop, fx: noop, scene: noop, speed: noop, build: noop, duck: noop, grain: noop, beat: () => 0 };
  window.eeSound = api;
  if (!AC) return;

  const readPref = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const writePref = (v) => { try { localStorage.setItem(KEY, v); } catch (_) { /* storage non disponibile */ } };

  let ctx = null;
  let master, sfx, grooveIn, hp, lp, grooveOut, crackleGain, riserGain, riserBp, grainGain, stabDelay, fxDelay;
  let noise = null, crackle = null, rip = null;
  let timer = 0, nextTime = 0, step = 0;
  let scene = 'A', spd = 0, ducked = false, grainT = 0;
  const kicks = [];

  // ---------- tempo e armonia ----------
  const BPM = 122;
  const S16 = 60 / BPM / 4;     // durata di un sedicesimo
  const SWING = 0.016;          // i sedicesimi dispari arrivano un filo in ritardo
  // quattro battute: La minore, Fa, Sol, Mi minore
  const ROOTS = [55, 43.65, 49, 41.2];
  const CHORDS = [
    [220, 261.63, 329.63, 392, 493.88],
    [174.61, 220, 261.63, 329.63],
    [196, 246.94, 293.66, 440],
    [164.81, 196, 246.94, 293.66],
  ];
  // pentatonica di La minore: le righe della tracklist la suonano dal basso verso l'alto
  const PENTA = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];

  // ---------- buffer di rumore ----------
  function buffers() {
    const sr = ctx.sampleRate;
    noise = ctx.createBuffer(1, sr * 2, sr);
    let d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // fruscio del vinile: soffio leggero con schiocchi sparsi
    crackle = ctx.createBuffer(1, sr * 4, sr);
    d = crackle.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.018;
    for (let i = 0; i < d.length; i++) {
      if (Math.random() > 0.0009) continue;
      const len = 6 + Math.random() * 60, a = (Math.random() < 0.12 ? 0.9 : 0.35) * (0.4 + Math.random() * 0.6);
      const s = Math.random() < 0.5 ? 1 : -1;
      for (let k = 0; k < len && i + k < d.length; k++) d[i + k] += s * a * Math.exp(-k / (len * 0.25)) * (Math.random() * 0.6 + 0.4);
    }
    // strappo: grani di rumore sempre più fitti, come carta che si lacera
    rip = ctx.createBuffer(1, Math.round(sr * 0.7), sr);
    d = rip.getChannelData(0);
    let i = 0;
    while (i < d.length) {
      const pos = i / d.length;
      const len = Math.round(sr * (0.002 + Math.random() * 0.006));
      const a = (0.3 + Math.random() * 0.7) * (pos < 0.08 ? pos / 0.08 : 1 - (pos - 0.08) * 0.9);
      for (let k = 0; k < len && i + k < d.length; k++) d[i + k] = (Math.random() * 2 - 1) * a * (1 - k / len);
      i += len + Math.round(sr * (0.0005 + Math.random() * 0.004 * (1 - pos * 0.6)));
    }
  }

  // ---------- grafo ----------
  function build() {
    ctx = new AC();
    buffers();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.22;
    comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
    sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(master);

    // groove: ingresso → passa-alto (salite dei tagli) → passa-basso (filtro "DJ") → uscita
    grooveIn = ctx.createGain(); grooveIn.gain.value = 1;
    hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 20; hp.Q.value = 0.9;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 1.1;
    grooveOut = ctx.createGain(); grooveOut.gain.value = 0;
    grooveIn.connect(hp); hp.connect(lp); lp.connect(grooveOut); grooveOut.connect(master);

    // eco a un ottavo puntato: una per gli accordi (passa dal filtro), una per gli effetti
    const mkDelay = (dest, fb, wet) => {
      const dl = ctx.createDelay(1); dl.delayTime.value = S16 * 3;
      const f = ctx.createGain(); f.gain.value = fb;
      const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2400;
      const w = ctx.createGain(); w.gain.value = wet;
      dl.connect(tone); tone.connect(f); f.connect(dl); tone.connect(w); w.connect(dest);
      return dl;
    };
    stabDelay = mkDelay(grooveIn, 0.34, 0.5);
    fxDelay = mkDelay(sfx, 0.3, 0.45);

    // fruscio
    const cs = ctx.createBufferSource(); cs.buffer = crackle; cs.loop = true;
    const cf = ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 700;
    crackleGain = ctx.createGain(); crackleGain.gain.value = 0;
    cs.connect(cf); cf.connect(crackleGain); crackleGain.connect(master); cs.start();

    // salita di tensione dei tagli: rumore in banda che sale
    const rs = ctx.createBufferSource(); rs.buffer = noise; rs.loop = true;
    riserBp = ctx.createBiquadFilter(); riserBp.type = 'bandpass'; riserBp.Q.value = 5; riserBp.frequency.value = 500;
    riserGain = ctx.createGain(); riserGain.gain.value = 0;
    rs.connect(riserBp); riserBp.connect(riserGain); riserGain.connect(sfx); rs.start();

    // granelli del ritratto: fruscio acuto che segue la velocità del puntatore
    const gs = ctx.createBufferSource(); gs.buffer = crackle; gs.loop = true; gs.playbackRate.value = 1.7;
    const gf = ctx.createBiquadFilter(); gf.type = 'bandpass'; gf.frequency.value = 3800; gf.Q.value = 1.4;
    grainGain = ctx.createGain(); grainGain.gain.value = 0;
    gs.connect(gf); gf.connect(grainGain); grainGain.connect(sfx); gs.start();

    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(noop);
      else if (api.on) ctx.resume().catch(noop);
    });
  }

  // ---------- strumenti ----------
  const src = (buf, t, off = Math.random()) => { const s = ctx.createBufferSource(); s.buffer = buf; s.start(t, off * Math.max(0, buf.duration - 0.8)); return s; };
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  const filt = (type, f, q = 0.8) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  function chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }
  function pan(v) { if (!ctx.createStereoPanner) return null; const p = ctx.createStereoPanner(); p.pan.value = v; return p; }

  function kick(t, v) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(54, t + 0.075); o.frequency.exponentialRampToValueAtTime(43, t + 0.4);
    const g = ctx.createGain(); env(g, t, 0.003, 0.95 * v, 0.42);
    chain(o, g, grooveIn); o.start(t); o.stop(t + 0.5);
    const n = src(noise, t), gn = ctx.createGain(); env(gn, t, 0.001, 0.18 * v, 0.012);
    chain(n, filt('highpass', 2600), gn, grooveIn); n.stop(t + 0.03);
    kicks.push(t); if (kicks.length > 8) kicks.shift();
  }
  function hat(t, open, v) {
    const n = src(noise, t), g = ctx.createGain(); env(g, t, 0.001, (open ? 0.12 : 0.05) * v, open ? 0.11 : 0.028);
    const p = pan(open ? 0.18 : -0.22);
    const out = chain(n, filt('highpass', open ? 7200 : 8500, 0.7), g);
    if (p) chain(out, p, grooveIn); else out.connect(grooveIn);
    n.stop(t + 0.2);
  }
  function clap(t, v) {
    const n = src(noise, t), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    [0, 0.011, 0.022].forEach((d) => { g.gain.setValueAtTime(0.22 * v, t + d); g.gain.exponentialRampToValueAtTime(0.03, t + d + 0.009); });
    g.gain.setValueAtTime(0.16 * v, t + 0.032); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    chain(n, filt('bandpass', 1350, 1.1), g, grooveIn); n.stop(t + 0.24);
  }
  function bass(t, f, len) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const s = ctx.createOscillator(); s.type = 'sine'; s.frequency.value = f;
    const lpf = filt('lowpass', 260, 5);
    lpf.frequency.setValueAtTime(520, t); lpf.frequency.exponentialRampToValueAtTime(170, t + len);
    const g = ctx.createGain(); env(g, t, 0.006, 0.2, len);
    const gs = ctx.createGain(); env(gs, t, 0.006, 0.32, len);
    chain(o, lpf, g, grooveIn); chain(s, gs, grooveIn);
    o.start(t); s.start(t); o.stop(t + len + 0.05); s.stop(t + len + 0.05);
  }
  function stab(t, chord, v) {
    const g = ctx.createGain(); env(g, t, 0.004, 0.05 * v, 0.34);
    const lpf = filt('lowpass', 2200, 2.2);
    lpf.frequency.setValueAtTime(2600, t); lpf.frequency.exponentialRampToValueAtTime(480, t + 0.3);
    chain(lpf, g); g.connect(grooveIn); g.connect(stabDelay);
    chord.forEach((f) => [-7, 7].forEach((c) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c;
      o.connect(lpf); o.start(t); o.stop(t + 0.45);
    }));
  }

  // ---------- sequenza: 4 battute da 16 sedicesimi ----------
  function play(s, t) {
    const bar = Math.floor(s / 16) % 4, i = s % 16;
    if (i % 4 === 0) kick(t, 1);
    if (i === 4 || i === 12) clap(t, 1);
    if (i % 4 === 2) hat(t, true, 1);
    else if (i % 2 === 1) hat(t, false, 0.5 + Math.random() * 0.5);
    const r = ROOTS[bar];
    if (i === 2 || i === 6 || i === 10 || i === 14) bass(t, r, 0.2);
    if (i === 11) bass(t, r * 2, 0.1);
    if (i === 6) stab(t, CHORDS[bar], 1);
    if (i === 14 && bar % 2 === 1) stab(t, CHORDS[bar], 0.55);
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    while (nextTime < now + 0.14) {
      play(step, nextTime + (step % 2 ? SWING : 0));
      nextTime += S16; step++;
    }
    // filtro DJ: Lato A ovattato, Lato B aperto, la velocità di scroll lo apre
    const base = scene === 'A' ? 850 : 15000;
    const cut = scene === 'A' ? base * (1 + spd * 5) : base;
    lp.frequency.setTargetAtTime(Math.min(18000, cut), now, 0.09);
    spd *= 0.9;
    if (performance.now() - grainT > 140) grainGain.gain.setTargetAtTime(0, now, 0.08);
  }

  // ---------- effetti ----------
  const FX = {
    tick(level = 0.03) {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(2000, t); o.frequency.exponentialRampToValueAtTime(1150, t + 0.05);
      const g = ctx.createGain(); env(g, t, 0.001, level, 0.06);
      chain(o, g, sfx); o.start(t); o.stop(t + 0.09);
    },
    note(i = 0) {
      const t = ctx.currentTime, f = PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length];
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.01;
      const g = ctx.createGain(); env(g, t, 0.003, 0.06, 0.5);
      const g2 = ctx.createGain(); env(g2, t, 0.002, 0.018, 0.18);
      const lpf = filt('lowpass', 3000);
      chain(o, g, lpf); chain(o2, g2, lpf); lpf.connect(sfx); lpf.connect(fxDelay);
      o.start(t); o2.start(t); o.stop(t + 0.6); o2.stop(t + 0.3);
    },
    swish(p = 0, level = 0.07) {
      const t = ctx.currentTime, n = src(noise, t), f = filt('bandpass', 500, 0.9);
      f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.18); f.frequency.exponentialRampToValueAtTime(900, t + 0.38);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      const pn = pan(p); const out = chain(n, f, g);
      if (pn) { pn.pan.setValueAtTime(-p, t); pn.pan.linearRampToValueAtTime(p, t + 0.4); chain(out, pn, sfx); } else out.connect(sfx);
      n.stop(t + 0.45);
    },
    knock(level = 0.2, freq = 120) {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.16);
      const g = ctx.createGain(); env(g, t, 0.002, level, 0.2);
      chain(o, g, sfx); o.start(t); o.stop(t + 0.25);
      const n = src(noise, t), gn = ctx.createGain(); env(gn, t, 0.001, level * 0.5, 0.03);
      chain(n, filt('lowpass', 1100), gn, sfx); n.stop(t + 0.05);
    },
    // strappo: la pagina che si lacera; dir decide da dove a dove si sposta nello stereo
    tear(dir = 'h') {
      const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = rip;
      const f = filt('bandpass', 3200, 0.7);
      f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(650, t + 0.6);
      const g = ctx.createGain(); g.gain.value = 0.55;
      const from = dir === 'v' ? -0.75 : dir === 'd' ? 0.75 : 0, to = -from;
      const pn = pan(from); const out = chain(s, f, g);
      if (pn) { pn.pan.linearRampToValueAtTime(to, t + 0.6); chain(out, pn, sfx); } else out.connect(sfx);
      s.start(t); s.stop(t + 0.72);
    },
    // drop: il colore nuovo arriva con un colpo di sub e un piatto
    drop() {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(36, t + 1);
      const g = ctx.createGain(); env(g, t, 0.006, 0.5, 1.1);
      chain(o, g, sfx); o.start(t); o.stop(t + 1.2);
      const n = src(noise, t), gn = ctx.createGain(); env(gn, t, 0.002, 0.075, 1.5);
      chain(n, filt('highpass', 5200, 0.6), gn, sfx); n.stop(t + 1.6);
    },
    // scratch: il disco spinto avanti e indietro sotto la puntina
    scratch(len = 0.46, level = 0.2) {
      const t = ctx.currentTime;
      const curve = new Float32Array([1, 2.6, 0.35, 2.2, 0.25, 1.6, 0.2]);
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueCurveAtTime(curve.map((v) => v * 170), t, len);
      const n = src(noise, t); n.playbackRate.setValueCurveAtTime(curve.map((v) => 0.4 + v * 0.5), t, len);
      const f = filt('bandpass', 900, 2.2); f.frequency.setValueCurveAtTime(curve.map((v) => v * 750), t, len);
      const g = ctx.createGain(); g.gain.setValueCurveAtTime(new Float32Array([0, level, level * 0.2, level, level * 0.15, level * 0.8, 0]), t, len);
      const gn = ctx.createGain(); gn.gain.value = 0.5;
      o.connect(f); chain(n, gn, f); chain(f, g, sfx);
      o.start(t); o.stop(t + len + 0.02); n.stop(t + len + 0.02);
    },
    // puntina: colpo sordo, schiocchi e il soffio che si posa
    needle() {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.2);
      const g = ctx.createGain(); env(g, t, 0.002, 0.32, 0.24);
      chain(o, g, sfx); o.start(t); o.stop(t + 0.3);
      const c = src(crackle, t), gc = ctx.createGain();
      gc.gain.setValueAtTime(0.0001, t); gc.gain.exponentialRampToValueAtTime(0.7, t + 0.01); gc.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      chain(c, filt('highpass', 900), gc, sfx); c.stop(t + 1);
    },
    // il disco che rallenta quando si apre il player
    backspin(len = 0.7) {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(30, t + len);
      const f = filt('lowpass', 1800, 3); f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(140, t + len);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      chain(o, f, g, sfx); o.start(t); o.stop(t + len + 0.02);
    },
  };

  // ---------- accensione ----------
  function start() {
    if (!ctx) build();
    ctx.resume().catch(noop);
    if (!timer) {
      nextTime = ctx.currentTime + 0.08; step = 0;
      timer = window.setInterval(tick, 25);
    }
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.85, t + 0.25);
    levels(1.4);
  }
  function stop() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.5);
    window.setTimeout(() => { if (!api.on) { window.clearInterval(timer); timer = 0; ctx.suspend().catch(noop); } }, 600);
  }
  function levels(time = 0.6) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = ducked ? 0 : 0.36, c = ducked ? 0 : scene === 'A' ? 0.55 : 0.32;
    grooveOut.gain.setTargetAtTime(g, t, time / 3);
    crackleGain.gain.setTargetAtTime(c, t, time / 3);
  }

  // ---------- pulsante nella nav ----------
  const btn = document.querySelector('.snd');
  function paint() {
    if (!btn) return;
    btn.classList.toggle('is-on', api.on);
    btn.setAttribute('aria-pressed', String(api.on));
    btn.setAttribute('aria-label', api.on ? 'Spegni l’audio' : 'Accendi l’audio');
    const txt = btn.querySelector('.snd__txt');
    if (txt) txt.textContent = api.on ? 'Audio on' : 'Audio off';
  }

  api.enable = (on) => {
    api.on = !!on;
    writePref(api.on ? 'on' : 'off');
    if (api.on) start(); else stop();
    paint();
  };
  api.toggle = () => api.enable(!api.on);
  api.fx = (name, ...a) => { if (!api.on || !ctx || ctx.state !== 'running' || !FX[name]) return; try { FX[name](...a); } catch (_) { /* l'audio non è critico */ } };
  api.scene = (s) => { if (s === scene) return; scene = s; levels(0.9); };
  api.speed = (v) => { spd = Math.max(spd, v); };
  api.build = (v) => {
    if (!ctx || !api.on) return;
    const t = ctx.currentTime, k = Math.max(0, Math.min(1, v));
    riserGain.gain.setTargetAtTime(0.11 * k * k, t, 0.05);
    riserBp.frequency.setTargetAtTime(500 + 6500 * k * k, t, 0.05);
    hp.frequency.setTargetAtTime(20 + 1100 * k * k * k, t, k ? 0.06 : 0.02);
  };
  api.duck = (on) => { ducked = !!on; levels(on ? 0.5 : 1.2); };
  api.grain = (v) => { if (!ctx || !api.on) return; grainT = performance.now(); grainGain.gain.setTargetAtTime(Math.min(1, v) * 0.11, ctx.currentTime, 0.04); };
  // inviluppo dell'ultima cassa suonata: le animazioni battono a tempo con il groove
  api.beat = () => {
    if (!ctx || !api.on || ducked) return 0;
    const now = ctx.currentTime;
    for (let i = kicks.length - 1; i >= 0; i--) if (kicks[i] <= now) return Math.exp(-(now - kicks[i]) * 9);
    return 0;
  };
  api.wanted = () => readPref() !== 'off';

  if (btn) {
    btn.addEventListener('click', () => api.toggle());
    paint();
  }

  // tic sui link e i pulsanti (solo con il mouse); le righe della tracklist suonano note proprie
  if (window.matchMedia('(pointer: fine)').matches) {
    let last = 0;
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest && e.target.closest('a, button');
      if (!el || el.contains(e.relatedTarget) || el.closest('.tl__row, .snd')) return;
      const now = performance.now();
      if (now - last < 80) return;
      last = now;
      api.fx('tick');
    });
  }
})();
