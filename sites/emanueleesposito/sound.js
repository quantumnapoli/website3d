// Emanuele Esposito — il suono del sito
// Sottofondo: un loop di 128 battiti (123 bpm, 62,4 s) dal suo brano "It's Not Right" (feat. Helen Tesfazghi):
// drop con la voce, groove e pausa che riporta al drop (media/loop.mp3). Se il file non si carica, al suo posto suona un groove house sintetizzato dal vivo con Web Audio.
// Gli effetti restano tutti sintetizzati. Il resto della sua musica suona solo nel player Spotify integrato,
// e quando il player è aperto questo strato tace.
// Strati:
//  - fruscio del vinile, sempre sotto;
//  - il loop (o, in mancanza, il groove sintetizzato: cassa, clap, charleston, basso, accordi con eco), filtrato come da un DJ:
//    sul Lato A (studio) arriva ovattato, "il club sentito dal muro", sul Lato B (club) si apre del tutto;
//    la velocità dello scroll apre il filtro;
//  - effetti legati alle animazioni: salita di tensione e strappo nei tagli, scratch al cambio di lato,
//    puntina, note della tracklist, granelli del ritratto a particelle;
//  - effetti d'interfaccia: click su tutto ciò che si preme, e un suono proprio per ogni area al passaggio del mouse
//    (link, clip del mondo, cifre, canali del mixer, video del club, dischi, foto).
// Tre modalità, scelte all'ingresso o dal pulsante audio nella nav:
//  'all' = musica + effetti, 'fx' = solo effetti (niente groove né fruscio), 'off' = silenzio.
// Scratch dell'hero: con la mano sul disco (hold) il groove si ferma come un piatto frenato, una voce di scratch
// segue la velocità della mano (scrub) e al rilascio il disco riparte (spin-up).
// API: window.eeSound.{mode, on, music, setMode(m), enable(on), toggle(), fx(nome, ...), scene('A'|'B'), speed(0..1),
//      build(0..1), duck(on), grain(0..1), beat(), hold(on), scrub(v), preload(), arm(), drop(sec)}
(function () {
  const KEY = 'ee-audio';
  const AC = window.AudioContext || window.webkitAudioContext;
  const noop = () => {};
  const api = { mode: 'off', on: false, music: false, preload: noop, arm: noop, drop: noop, hold: noop, scrub: noop, setMode: noop, enable: noop, toggle: noop, fx: noop, scene: noop, speed: noop, build: noop, duck: noop, grain: noop, beat: () => 0, wanted: () => 'all' };
  window.eeSound = api;
  if (!AC) return;

  const MODES = ['all', 'fx', 'off'];
  // 'on' è il valore salvato dalla versione a due stati: vale come musica + effetti
  const readPref = () => { try { const v = localStorage.getItem(KEY); return v === 'on' ? 'all' : MODES.includes(v) ? v : null; } catch (_) { return null; } };
  const writePref = (v) => { try { localStorage.setItem(KEY, v); } catch (_) { /* storage non disponibile */ } };

  let ctx = null;
  let master, sfx, grooveIn, hp, lp, grooveOut, crackleGain, riserGain, riserBp, grainGain, stabDelay, fxDelay;
  let noise = null, crackle = null, rip = null;
  let timer = 0, nextTime = 0, step = 0;
  let mode = 'off', lastMode = 'all';
  let scene = 'A', spd = 0, ducked = false, grainT = 0, held = false;
  let scrGain, scrBp, scrOsc, scrPan;
  const kicks = [];
  // loop di "It's Not Right": 128 battiti, riparte da capo senza stacco (raccordo già nel file)
  const LOOP_URL = 'media/loop.mp3', LOOP_BEATS = 128;
  let loopOn = false, loopT0 = 0, loopDur = 0;
  // apertura "i solchi sono la sua faccia" (?intro=2): il brano resta sulla puntina (arm) finché il nome non entra (drop)
  let armed = false, loopBuf = null, loopBytes = null, openT = 0, closeT = 0;

  // ---------- tempo e armonia ----------
  const BPM = 123;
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
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.01;
    for (let i = 0; i < d.length; i++) {
      if (Math.random() > 0.0004) continue;
      const len = 6 + Math.random() * 40, a = (Math.random() < 0.08 ? 0.45 : 0.16) * (0.4 + Math.random() * 0.6);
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
    loadLoop();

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
    const cf = ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 1400;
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

    // voce dello scratch: dente di sega + rumore in un passa-banda, sempre accesa a volume zero
    scrOsc = ctx.createOscillator(); scrOsc.type = 'sawtooth'; scrOsc.frequency.value = 80;
    const sn = ctx.createBufferSource(); sn.buffer = noise; sn.loop = true;
    const sng = ctx.createGain(); sng.gain.value = 0.55;
    scrBp = ctx.createBiquadFilter(); scrBp.type = 'bandpass'; scrBp.frequency.value = 600; scrBp.Q.value = 2.4;
    scrGain = ctx.createGain(); scrGain.gain.value = 0;
    scrPan = pan(0);
    scrOsc.connect(scrBp); sn.connect(sng); sng.connect(scrBp); scrBp.connect(scrGain);
    if (scrPan) { scrGain.connect(scrPan); scrPan.connect(sfx); } else scrGain.connect(sfx);
    scrOsc.start(); sn.start();

    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(noop);
      else if (api.on) ctx.resume().catch(noop);
    });
  }

  // il loop entra nello stesso percorso del groove: filtro DJ, salite dei tagli, abbassamenti e scratch valgono anche per lui
  const fetchLoop = () => fetch(LOOP_URL).then((r) => { if (!r.ok) throw new Error('loop non trovato'); return r.arrayBuffer(); });
  function startLoop(delay = 0.05) {
    if (!ctx || loopOn || !loopBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = loopBuf; src.loop = true;
    src.connect(grooveIn);
    loopT0 = ctx.currentTime + delay; loopDur = loopBuf.duration;
    src.start(loopT0);
    loopOn = true; // da qui il groove sintetizzato non suona più
  }
  function loadLoop() {
    (loopBytes || fetchLoop())
      .then((ab) => new Promise((ok, ko) => ctx.decodeAudioData(ab, ok, ko)))
      .then((buf) => { loopBuf = buf; if (!armed) startLoop(); })
      .catch(noop); // senza loop resta il groove sintetizzato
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
    if (mode !== 'all' || armed) nextTime = now + 0.08; // senza musica (o con il brano in attesa) il sequencer resta fermo e riparte pulito
    while (nextTime < now + 0.14) {
      if (!loopOn && !armed) play(step, nextTime + (step % 2 ? SWING : 0));
      nextTime += S16; step++;
    }
    // filtro DJ: Lato A ovattato, Lato B aperto, la velocità di scroll lo apre
    const base = scene === 'A' ? 850 : 15000;
    // dopo il drop dell'apertura il filtro resta aperto qualche battuta, poi si richiude piano sul Lato A
    const cut = now < openT ? 18000 : scene === 'A' ? base * (1 + spd * 5) : base;
    lp.frequency.setTargetAtTime(Math.min(18000, cut), now, now >= openT && now < closeT ? 1.6 : 0.09);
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
    // click: il tasto di un mixer, pressione e rilascio
    click(level = 0.07) {
      const t = ctx.currentTime;
      [[0, 1], [0.042, 0.45]].forEach(([d, k]) => {
        const o = ctx.createOscillator(); o.type = 'square';
        o.frequency.setValueAtTime(d ? 2300 : 1700, t + d); o.frequency.exponentialRampToValueAtTime(d ? 1400 : 700, t + d + 0.012);
        const g = ctx.createGain(); env(g, t + d, 0.0006, level * 0.35 * k, 0.014);
        chain(o, filt('bandpass', 2400, 1.2), g, sfx); o.start(t + d); o.stop(t + d + 0.03);
        const n = src(noise, t + d), gn = ctx.createGain(); env(gn, t + d, 0.0005, level * k, 0.008);
        chain(n, filt('highpass', 3500), gn, sfx); n.stop(t + d + 0.02);
      });
    },
    // blip: le clip del mondo, una nota per clip (pentatonica un'ottava sotto)
    blip(i = 0) {
      const t = ctx.currentTime, f = PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length] / 2;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
      const g = ctx.createGain(); env(g, t, 0.002, 0.05, 0.22);
      chain(o, g, sfx); g.connect(fxDelay); o.start(t); o.stop(t + 0.3);
    },
    // slide: il cursore di un canale del mixer che scorre
    slide(up = true) {
      const t = ctx.currentTime, n = src(noise, t), f = filt('bandpass', 1200, 3);
      f.frequency.setValueAtTime(up ? 900 : 2600, t); f.frequency.exponentialRampToValueAtTime(up ? 2600 : 900, t + 0.13);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      chain(n, f, g, sfx); n.stop(t + 0.17);
      FX.click(0.025);
    },
    // pop: le foto scontornate, un colpo morbido
    pop(level = 0.06) {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.07);
      const g = ctx.createGain(); env(g, t, 0.002, level, 0.09);
      chain(o, g, sfx); o.start(t); o.stop(t + 0.12);
    },
    // hover: tic sottile per i blocchi di testo e le etichette
    hover() { FX.tick(0.014); },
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
      const g = ctx.createGain(); env(g, t, 0.002, 0.24, 0.22);
      chain(o, g, sfx); o.start(t); o.stop(t + 0.3);
      const c = src(crackle, t), gc = ctx.createGain();
      gc.gain.setValueAtTime(0.0001, t); gc.gain.exponentialRampToValueAtTime(0.2, t + 0.01); gc.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      chain(c, filt('highpass', 1600), gc, sfx); c.stop(t + 0.6);
    },
    // il disco che rallenta quando si apre il player
    // il piatto che riprende velocità dopo lo scratch
    spinup(len = 0.42) {
      const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(38, t); o.frequency.exponentialRampToValueAtTime(190, t + len);
      const f = filt('lowpass', 500, 2); f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(2600, t + len);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.08);
      chain(o, f, g, sfx); o.start(t); o.stop(t + len + 0.1);
    },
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
    if (mode !== 'all') step = 0; // la musica, quando torna, riparte dalla prima battuta
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.85, t + 0.25);
    levels(1.4);
  }
  function stop() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.5);
    window.setTimeout(() => { if (mode === 'off') { window.clearInterval(timer); timer = 0; ctx.suspend().catch(noop); } }, 600);
  }
  function levels(time = 0.6) {
    if (!ctx) return;
    const t = ctx.currentTime;
    // il fruscio del vinile resta appena percettibile sotto il groove, e sparisce in "solo effetti"
    const quiet = ducked || held || mode !== 'all';
    const g = quiet ? 0 : 0.36, c = quiet ? 0 : scene === 'A' ? 0.1 : 0.05;
    grooveOut.gain.setTargetAtTime(g, t, time / 3);
    crackleGain.gain.setTargetAtTime(c, t, time / 3);
  }

  // ---------- pulsante nella nav e menu delle modalità ----------
  const LABEL = { all: 'Musica + effetti', fx: 'Solo effetti', off: 'Audio off' };
  const btn = document.querySelector('.snd');
  const menu = document.querySelector('.snd__menu');
  function paint() {
    if (btn) {
      btn.classList.toggle('is-on', mode === 'all');
      btn.classList.toggle('is-fx', mode === 'fx');
      btn.setAttribute('aria-label', `Audio: ${LABEL[mode].toLowerCase()}. Cambia modalità`);
      const txt = btn.querySelector('.snd__txt');
      if (txt) txt.textContent = mode === 'all' ? 'Audio on' : mode === 'fx' ? 'Solo effetti' : 'Audio off';
    }
    if (menu) menu.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }

  api.setMode = (m) => {
    if (!MODES.includes(m)) m = 'all';
    mode = m;
    if (m !== 'off') lastMode = m;
    api.mode = m; api.on = m !== 'off'; api.music = m === 'all';
    writePref(m);
    if (m === 'off') stop(); else { start(); levels(m === 'all' ? 1.4 : 0.4); }
    paint();
  };
  api.enable = (on) => api.setMode(on ? (readPref() === 'fx' ? 'fx' : 'all') : 'off');
  api.toggle = () => api.setMode(mode === 'off' ? lastMode : 'off');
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
    if (!ctx || mode !== 'all' || ducked) return 0;
    const now = ctx.currentTime;
    if (loopOn) { // cassa a ogni battuto del loop, che parte da una cassa
      const beat = loopDur / LOOP_BEATS, ph = (((now - loopT0) % beat) + beat) % beat;
      return now < loopT0 ? 0 : Math.exp(-ph * 9);
    }
    for (let i = kicks.length - 1; i >= 0; i--) if (kicks[i] <= now) return Math.exp(-(now - kicks[i]) * 9);
    return 0;
  };
  api.wanted = () => readPref() || 'all';
  // apertura: preload scarica il brano prima del gesto; arm (prima di setMode) lo tiene fermo; drop lo fa partire
  // dalla prima cassa con il filtro tutto aperto per `open` secondi
  api.preload = () => { if (!loopBytes) { loopBytes = fetchLoop(); loopBytes.catch(noop); } };
  api.arm = () => { armed = true; };
  api.drop = (open = 8) => {
    if (!armed) return;
    armed = false;
    if (!ctx) return;
    const t = ctx.currentTime;
    step = 0; nextTime = t + 0.03;
    startLoop(0.03);
    if (mode === 'all') { openT = t + open; closeT = openT + 7; lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(18000, t); }
  };
  // mano sul disco dell'hero: il groove si ferma (in fretta, come un piatto frenato); al rilascio riparte
  api.hold = (on) => {
    on = !!on;
    if (on === held) return;
    held = on;
    if (!ctx || !api.on) return;
    levels(on ? 0.12 : 0.5);
    if (!on) { scrGain.gain.setTargetAtTime(0, ctx.currentTime, 0.03); FX.spinup(); }
  };
  // velocità della mano (con segno, ~ -1.5..1.5): volume, altezza e colore dello scratch; il segno sposta lo stereo
  api.scrub = (v) => {
    if (!ctx || !api.on || ctx.state !== 'running') return;
    const t = ctx.currentTime, a = Math.min(1.5, Math.abs(v));
    scrGain.gain.setTargetAtTime(held ? Math.min(1, a) * 0.17 : 0, t, 0.012);
    scrOsc.frequency.setTargetAtTime(55 + a * 230, t, 0.012);
    scrBp.frequency.setTargetAtTime(260 + a * 1500, t, 0.012);
    if (scrPan) scrPan.pan.setTargetAtTime(Math.max(-0.5, Math.min(0.5, v * 0.4)), t, 0.03);
  };

  if (btn && menu) {
    const open = (v) => {
      menu.hidden = !v;
      btn.setAttribute('aria-expanded', String(v));
      if (v) (menu.querySelector('[aria-pressed="true"]') || menu.querySelector('button')).focus({ preventScroll: true });
    };
    btn.addEventListener('click', () => open(menu.hidden));
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      api.setMode(b.dataset.mode);
      open(false); btn.focus({ preventScroll: true });
    });
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('.snd-wrap')) open(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus({ preventScroll: true }); } });
    paint();
  }

  // click: su tutto ciò che si preme, anche al tocco (le righe della tracklist e il player hanno già i loro suoni)
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const el = e.target.closest && e.target.closest('a, button, .clip, .strip, .label-disc, .portrait');
    if (!el || el.closest('.tl__row, .loader')) return;
    api.fx('click', el.matches('a, button') ? 0.07 : 0.045);
  });

  // passaggio del mouse: ogni area ha il suo suono (solo con il mouse: al tocco basta il click)
  const AREAS = [
    ['.tl__row, .snd', null], // la tracklist suona note proprie, il pulsante audio tace
    ['a, button', () => api.fx('tick')],
    ['.clip', (el) => api.fx('blip', [...el.parentNode.children].indexOf(el))],
    ['.num', (el) => api.fx('knock', 0.09, 80 + [...el.parentNode.querySelectorAll('.num')].indexOf(el) * 18)],
    ['.strip', (el) => api.fx('slide', [...el.parentNode.children].indexOf(el) % 2 === 0)],
    ['.club__frame', () => { api.fx('knock', 0.1, 70); api.fx('swish', 0.3, 0.035); }],
    ['.label-disc, .player__disc', () => api.fx('scratch', 0.2, 0.07)],
    ['.bio__cuts, .studio__cuts, .hero__figure', () => api.fx('pop')],
    ['.bio__p, .club__cap, .studio__text, .booking__text, .num__cap, h2', () => api.fx('hover')],
  ];
  const SEL = AREAS.map((a) => a[0]).join(', ');
  if (window.matchMedia('(pointer: fine)').matches) {
    let last = 0;
    document.addEventListener('pointerover', (e) => {
      if (!api.on || !e.target.closest) return;
      const el = e.target.closest(SEL);
      if (!el || el.contains(e.relatedTarget) || el.closest('.tl__row')) return;
      const area = AREAS.find((a) => el.matches(a[0]));
      if (!area || !area[1]) return;
      const now = performance.now();
      if (now - last < 70) return;
      last = now;
      area[1](el);
    });
  }

  // ripristino della preferenza salvata: il contesto audio parte solo al primo gesto (regola dei browser)
  paint();
})();
