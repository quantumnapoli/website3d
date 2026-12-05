// Musica del sito: un groove lo-fi generato dal vivo con la Web Audio API.
// Niente file audio esterni né brani di terzi: batteria, basso, accordi e fruscio di vinile
// sono sintetizzati nel browser. Parte solo dopo un gesto dell'utente (regola dei browser).

const BPM = 84;
const STEP = 60 / BPM / 4; // durata di un sedicesimo
const SWING = 0.18; // ritardo dei sedicesimi dispari, in frazione di STEP

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
// giro di quattro battute: Dm9 · G13 · Cmaj9 · A7(b13), voicing stretti nel registro centrale
const CHORDS = [
  { bass: 38, notes: [53, 57, 60, 64] },
  { bass: 43, notes: [53, 59, 64, 67] },
  { bass: 36, notes: [52, 55, 59, 62] },
  { bass: 45, notes: [55, 61, 65, 67] },
];
// piccolo motivo pentatonico che risponde agli accordi (battute 2 e 4), in sedicesimi
const MOTIF = [
  [[0, 74], [3, 72], [6, 69], [10, 67]],
  [[0, 76], [2, 74], [6, 72], [8, 69], [12, 72]],
];

export function createMusic() {
  let ctx = null, master = null, tone = null, bus = null, noise = null;
  let timer = 0, nextTime = 0, step = 0, playing = false;

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200; tone.Q.value = 0.4;
    bus = ctx.createGain(); bus.gain.value = 1;
    bus.connect(tone); tone.connect(comp); comp.connect(master); master.connect(ctx.destination);
    // rumore bianco riutilizzato da rullante, charleston e vinile
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    vinyl();
  }

  // fruscio continuo e crepitii radi, molto bassi
  function vinyl() {
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.012;
      if (Math.random() < 0.00018) { const a = (Math.random() * 0.5 + 0.2) * (Math.random() < 0.5 ? -1 : 1); for (let k = 0; k < 40 && i + k < len; k++) d[i + k] += a * Math.exp(-k / 6); }
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.value = 0.55;
    src.connect(f); f.connect(g); g.connect(bus); src.start();
  }

  function env(g, t, peak, a, dec, sus, rel, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * sus, t + a, dec);
    g.gain.setTargetAtTime(0.0001, t + dur, rel);
  }

  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.45);
  }
  function snare(t, v = 1) {
    const n = ctx.createBufferSource(); n.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    n.connect(f); f.connect(g); g.connect(bus); n.start(t, Math.random()); n.stop(t + 0.25);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = 185;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.18 * v, t + 0.003); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.12);
  }
  function hat(t, v) {
    const n = ctx.createBufferSource(); n.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    n.connect(f); f.connect(g); g.connect(bus); n.start(t, Math.random()); n.stop(t + 0.06);
  }
  function bass(t, m, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = hz(m);
    f.type = 'lowpass'; f.frequency.value = 420;
    env(g, t, 0.42, 0.01, 0.25, 0.6, 0.08, dur);
    o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.5);
  }
  // piano elettrico: sinusoide più un'armonica che si spegne in fretta, con tremolo lento
  function keys(t, notes, dur, v = 1) {
    const out = ctx.createGain(); out.gain.value = 1;
    const trem = ctx.createOscillator(), td = ctx.createGain();
    trem.frequency.value = 4.2; td.gain.value = 0.12; trem.connect(td); td.connect(out.gain);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2100;
    out.connect(f); f.connect(bus);
    notes.forEach((m, i) => {
      const s = t + i * 0.012; // leggero arpeggio, come una mano sulla tastiera
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz(m); o.detune.value = (Math.random() - 0.5) * 8;
      env(g, s, 0.07 * v, 0.008, 0.6, 0.45, 0.3, dur);
      o.connect(g); g.connect(out); o.start(s); o.stop(s + dur + 1.6);
      const h = ctx.createOscillator(), hg = ctx.createGain();
      h.frequency.value = hz(m) * 2;
      hg.gain.setValueAtTime(0.0001, s); hg.gain.exponentialRampToValueAtTime(0.03 * v, s + 0.005); hg.gain.exponentialRampToValueAtTime(0.0001, s + 0.35);
      h.connect(hg); hg.connect(out); h.start(s); h.stop(s + 0.4);
    });
    trem.start(t); trem.stop(t + dur + 1.6);
  }
  function pluck(t, m) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'square'; o.frequency.value = hz(m);
    f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.55);
  }

  // un sedicesimo alla volta: 16 per battuta, 4 battute per giro
  function play(s, t) {
    const bar = Math.floor(s / 16) % 4, i = s % 16;
    const ch = CHORDS[bar];
    if (i === 0 || i === 7 || (i === 10 && bar % 2)) kick(t);
    if (i === 4 || i === 12) snare(t);
    if (i === 15 && bar === 3) snare(t, 0.4);
    if (i % 2 === 0) hat(t, i % 4 === 0 ? 1 : 0.6);
    else if (Math.random() < 0.25) hat(t, 0.35);
    if (i === 0) bass(t, ch.bass, STEP * 5);
    if (i === 6) bass(t, ch.bass + 12, STEP * 1.5);
    if (i === 10) bass(t, ch.bass + 7, STEP * 4);
    if (i === 0) keys(t, ch.notes, STEP * 7);
    if (i === 8) keys(t, ch.notes, STEP * 6, 0.65);
    if (bar % 2) MOTIF[(bar - 1) / 2].forEach(([at, m]) => { if (at === i) pluck(t, m); });
  }

  function tick() {
    while (nextTime < ctx.currentTime + 0.15) {
      play(step, nextTime + (step % 2 ? STEP * SWING : 0));
      nextTime += STEP; step++;
    }
  }

  function start() {
    if (!ctx) setup();
    ctx.resume();
    if (!timer) { nextTime = ctx.currentTime + 0.08; timer = setInterval(tick, 25); }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.45, ctx.currentTime, 0.6);
    playing = true;
  }
  function stop() {
    if (!ctx) return;
    playing = false;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    const at = ctx.currentTime;
    setTimeout(() => { if (!playing && ctx.currentTime - at > 1) { clearInterval(timer); timer = 0; ctx.suspend(); } }, 1300);
  }
  // scheda in secondo piano: il browser rallenta i timer, quindi si mette in pausa il contesto
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !playing) return;
    if (document.hidden) ctx.suspend(); else { ctx.resume(); nextTime = Math.max(nextTime, ctx.currentTime + 0.05); }
  });

  return { start, stop, get playing() { return playing; } };
}
