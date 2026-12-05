// Ileven — paesaggio sonoro generativo (Web Audio, nessun file audio).
// Spento di default: parte solo quando il visitatore lo attiva. Un bordone basso che "apre" il filtro
// man mano che il racconto avanza, un soffio legato alla velocità dello scroll, piccoli segnali sugli eventi.

let ctx = null, master = null, filter = null, air = null, airF = null;
let on = false;

function init() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  // compressore leggero: nessun picco anche con più segnali insieme
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);

  // bordone: La1 + Mi2 leggermente scordati, filtrati
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320; filter.Q.value = 0.8;
  const dg = ctx.createGain(); dg.gain.value = 0.16;
  filter.connect(dg).connect(master);
  [[55, 'sine', 0], [82.41, 'triangle', 4], [110.2, 'sine', -3]].forEach(([f, type, det]) => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = f; o.detune.value = det;
    const g = ctx.createGain(); g.gain.value = type === 'triangle' ? 0.35 : 0.5;
    o.connect(g).connect(filter); o.start();
  });
  // respiro lento del filtro
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.07; lg.gain.value = 90;
  lfo.connect(lg).connect(filter.frequency); lfo.start();

  // soffio: rumore filtrato, il volume segue la velocità dello scroll
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  airF = ctx.createBiquadFilter(); airF.type = 'bandpass'; airF.frequency.value = 700; airF.Q.value = 0.6;
  air = ctx.createGain(); air.gain.value = 0;
  src.connect(airF).connect(air).connect(master); src.start();
  return true;
}

function blip(freq = 880, dur = 0.12, type = 'sine', vol = 0.12, glide = 0.5) {
  if (!on || !ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * glide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sound = {
  get on() { return on; },
  async toggle() {
    if (!ctx && !init()) return false;
    on = !on;
    if (ctx.state === 'suspended') await ctx.resume();
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(on ? 0.55 : 0, t, on ? 0.6 : 0.15);
    if (on) blip(660, 0.25, 'sine', 0.08, 1.5);
    return on;
  },
  // s: stato del racconto (0..12), vel: velocità di scroll normalizzata
  update(s, vel) {
    if (!on || !ctx) return;
    const t = ctx.currentTime;
    filter.frequency.setTargetAtTime(260 + s * 95, t, 0.4);
    air.gain.setTargetAtTime(Math.min(0.11, Math.abs(vel) * 0.09), t, 0.08);
    airF.frequency.setTargetAtTime(500 + Math.abs(vel) * 900, t, 0.1);
  },
  tick() { blip(1320, 0.05, 'sine', 0.05, 0.7); },
  step(k = 0) { const scale = [440, 494, 554, 659, 740, 880]; blip(scale[k % scale.length], 0.32, 'triangle', 0.07, 1); },
  // eventi della simulazione di failover
  alarm() { blip(196, 0.5, 'sawtooth', 0.06, 0.55); setTimeout(() => blip(185, 0.5, 'sawtooth', 0.05, 0.5), 220); },
  promote() { [523.25, 659.25, 783.99].forEach((f, i) => setTimeout(() => blip(f, 0.5, 'triangle', 0.07, 1), i * 110)); },
  resolved() { [659.25, 987.77].forEach((f, i) => setTimeout(() => blip(f, 0.6, 'sine', 0.06, 1), i * 140)); },
  // pozzo gravitazionale: tono che sale finché si tiene premuto, colpo sordo al rilascio
  pull(v) {
    if (!on || !ctx) return;
    filter.frequency.setTargetAtTime(260 + v * 1600, ctx.currentTime, 0.25);
  },
  release() { blip(90, 0.7, 'sine', 0.22, 0.4); blip(1800, 0.25, 'sine', 0.03, 0.3); },
};
