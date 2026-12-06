// Ileven — paesaggio sonoro generativo (Web Audio, nessun file audio).
// Tutto è sintetizzato e intonato sulla stessa tonalità del bordone (La): i segnali dell'interfaccia sono note di una
// scala pentatonica di La, così ogni clic, ogni capitolo e ogni comando della console suonano come parte della stessa musica.
//
// Il suono è attivo per scelta predefinita, ma i browser lo lasciano partire solo dopo un gesto (clic, tocco, tasto):
// al primo gesto il motore si avvia. Il pulsante con l'equalizzatore lo spegne, e la scelta resta salvata.

const KEY = 'ileven-sound';
// La pentatonico maggiore, dal La3 al Mi6
const SCALE = [220, 246.94, 277.18, 329.63, 369.99, 440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1108.73, 1318.51];

let ctx = null, master = null, bus = null, verb = null, filter = null, air = null, airF = null;
let flight = null, flightF = null, riser = null, riserF = null, riserG = null;
let running = false, armedAt = -1e9;
let pref = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } })();
const listeners = new Set();
const emit = () => listeners.forEach((f) => f(running && pref));

// ---------- grafo ----------
function impulse(sec = 2.4, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}
function noiseBuffer(sec = 2) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
let NOISE = null;
function loopNoise() {
  const src = ctx.createBufferSource();
  src.buffer = NOISE; src.loop = true; src.start();
  return src;
}

function init() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  NOISE = noiseBuffer(2);
  master = ctx.createGain();
  master.gain.value = 0;
  // compressore leggero: nessun picco anche con più segnali insieme
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  master.connect(comp).connect(ctx.destination);
  // bus dei segnali, con una mandata di riverbero: la "sala" in cui suona il sito
  bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
  const conv = ctx.createConvolver(); conv.buffer = impulse();
  verb = ctx.createGain(); verb.gain.value = 1;
  const wet = ctx.createGain(); wet.gain.value = 0.32;
  verb.connect(conv).connect(wet).connect(master);

  // bordone: La1 + Mi2 + La2 leggermente scordati, filtrati
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320; filter.Q.value = 0.8;
  const dg = ctx.createGain(); dg.gain.value = 0.14;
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
  airF = ctx.createBiquadFilter(); airF.type = 'bandpass'; airF.frequency.value = 700; airF.Q.value = 0.6;
  air = ctx.createGain(); air.gain.value = 0;
  loopNoise().connect(airF).connect(air).connect(master);

  // prologo: vento del volo (rumore) e un tono che sale con il racconto
  flightF = ctx.createBiquadFilter(); flightF.type = 'bandpass'; flightF.frequency.value = 400; flightF.Q.value = 1.4;
  flight = ctx.createGain(); flight.gain.value = 0;
  loopNoise().connect(flightF).connect(flight).connect(master);
  riserF = ctx.createBiquadFilter(); riserF.type = 'lowpass'; riserF.frequency.value = 300; riserF.Q.value = 6;
  riserG = ctx.createGain(); riserG.gain.value = 0;
  riser = [0, 7].map((det) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55; o.detune.value = det; o.connect(riserF); o.start(); return o; });
  riserF.connect(riserG).connect(master);
  return true;
}

// ---------- voci ----------
const last = new Map();
// limita la frequenza di uno stesso segnale (hover veloci, tasti tenuti premuti)
function gate(name, gap) {
  if (!running || !pref) return false;
  const t = performance.now();
  if (t - (last.get(name) || 0) < gap) return false;
  last.set(name, t);
  return true;
}
function out(node, pan = 0, send = 0.2) {
  let n = node;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
  n.connect(bus);
  if (send) { const s = ctx.createGain(); s.gain.value = send; n.connect(s).connect(verb); }
}
// tono con inviluppo percussivo; glide < 1 scende, > 1 sale
function tone(freq, { dur = 0.12, type = 'sine', vol = 0.1, glide = 1, at = 0, attack = 0.006, pan = 0, send = 0.2 } = {}) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * glide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); out(g, pan, send);
  o.start(t); o.stop(t + dur + 0.05);
}
// campana: fondamentale più un parziale inarmonico, coda lunga nel riverbero
function bell(freq, { vol = 0.05, dur = 1.4, at = 0, pan = 0 } = {}) {
  tone(freq, { dur, vol, at, pan, send: 0.6, attack: 0.004 });
  tone(freq * 2.76, { dur: dur * 0.45, vol: vol * 0.28, at, pan, send: 0.6, attack: 0.002 });
  tone(freq * 5.4, { dur: dur * 0.2, vol: vol * 0.1, at, pan, send: 0.5, attack: 0.002 });
}
// rumore filtrato: clic, soffi, folate
function hiss({ dur = 0.05, vol = 0.05, f0 = 3000, f1 = f0, q = 1, type = 'bandpass', at = 0, pan = 0, send = 0.1 } = {}) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = NOISE;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g); out(g, pan, send);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const note = (k) => SCALE[((k % SCALE.length) + SCALE.length) % SCALE.length];

// ---------- avvio ----------
async function start() {
  if (!ctx && !init()) return false;
  if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) { return false; } }
  if (running) return true;
  running = true;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(0.55, t, 0.5);
  // accensione: un accordo che si apre dal basso
  [0, 4, 7, 10].forEach((k, i) => bell(note(k), { vol: 0.035, dur: 2.2, at: i * 0.07, pan: (i - 1.5) * 0.25 }));
  emit();
  return true;
}
function stop() {
  if (!ctx || !running) return;
  tone(660, { dur: 0.3, vol: 0.05, glide: 0.5 });
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(0, t + 0.15, 0.15);
  running = false;
  emit();
}
// il primo gesto della visita avvia il suono, se il visitatore non l'ha spento in passato
function arm() {
  const go = () => {
    armedAt = performance.now();
    ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.removeEventListener(ev, go, true));
    if (pref) start();
  };
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, go, true));
}

let proP = 0, proT = 0, proV = 0, landed = false, burst = false;

export const sound = {
  get on() { return running && pref; },
  arm,
  onChange(f) { listeners.add(f); f(running && pref); },
  async toggle() {
    // suono scelto ma non ancora partito (nessun gesto finora): il clic lo avvia e basta
    // e se lo stesso gesto l'ha appena avviato (clic sul pulsante, tasto S), non lo spegne subito
    if (pref && (!running || performance.now() - armedAt < 600)) return start();
    pref = !pref;
    try { localStorage.setItem(KEY, pref ? 'on' : 'off'); } catch (e) { /* niente storage */ }
    if (pref) return start();
    stop();
    return false;
  },
  // s: stato del racconto (0..12), vel: velocità di scroll normalizzata
  update(s, vel) {
    if (!running) return;
    const t = ctx.currentTime;
    filter.frequency.setTargetAtTime(260 + s * 95, t, 0.4);
    air.gain.setTargetAtTime(Math.min(0.11, Math.abs(vel) * 0.09), t, 0.08);
    airF.frequency.setTargetAtTime(500 + Math.abs(vel) * 900, t, 0.1);
  },

  // ---------- interfaccia ----------
  tick() { if (gate('tick', 45)) tone(1318.51 * rnd(0.985, 1.015), { dur: 0.05, vol: 0.03, glide: 0.75, send: 0.05 }); },
  press() {
    if (!gate('press', 40)) return;
    hiss({ dur: 0.025, vol: 0.05, f0: 4200, q: 2 });
    tone(520, { dur: 0.08, vol: 0.06, glide: 0.5, send: 0.08 });
  },
  focus() { if (gate('focus', 60)) tone(880, { dur: 0.09, vol: 0.03, glide: 1.02, send: 0.15 }); },
  type() { if (gate('type', 28)) hiss({ dur: 0.018, vol: 0.022, f0: rnd(2600, 4200), q: 3, pan: rnd(-0.2, 0.2), send: 0 }); },
  whoosh(up = true) {
    if (!gate('whoosh', 120)) return;
    hiss({ dur: 0.55, vol: 0.06, f0: up ? 300 : 2400, f1: up ? 2400 : 300, q: 0.9, send: 0.25 });
  },
  step(k = 0) { if (gate('step', 60)) bell(note(5 + (k % 6)), { vol: 0.045, dur: 0.9 }); },
  chapter(k = 0) {
    if (!gate('chapter', 250)) return;
    bell(note(5 + k), { vol: 0.04, dur: 2 });
    bell(note(k), { vol: 0.025, dur: 2.4, at: 0.06 });
  },
  menu(open) {
    if (!gate('menu', 100)) return;
    const seq = open ? [5, 7, 9] : [9, 7, 5];
    seq.forEach((k, i) => tone(note(k), { dur: 0.22, vol: 0.05, at: i * 0.05, type: 'triangle', send: 0.3 }));
    hiss({ dur: 0.35, vol: 0.035, f0: open ? 500 : 2000, f1: open ? 2000 : 500 });
  },
  copy() { if (gate('copy', 100)) [9, 12].forEach((k, i) => tone(note(k), { dur: 0.15, vol: 0.04, at: i * 0.06 })); },

  // ---------- avvio di sistema ----------
  bootLine(i = 0) { if (gate('boot', 40)) tone(note(8 + (i % 5)), { dur: 0.06, vol: 0.03, type: 'square', send: 0.1 }); },
  bootDone() {
    if (!running) return;
    [5, 7, 9, 12].forEach((k, i) => bell(note(k), { vol: 0.035, dur: 1.6, at: i * 0.06 }));
    hiss({ dur: 1.1, vol: 0.05, f0: 400, f1: 3000, q: 0.7, at: 0.2, send: 0.3 });
  },

  // ---------- console ----------
  consoleOpen() {
    if (!gate('console', 150)) return;
    hiss({ dur: 0.3, vol: 0.04, f0: 600, f1: 4000, q: 1.2 });
    tone(220, { dur: 0.35, vol: 0.05, glide: 4, type: 'triangle', send: 0.3 });
    tone(note(10), { dur: 0.25, vol: 0.04, at: 0.22, send: 0.4 });
  },
  consoleClose() {
    if (!gate('console', 150)) return;
    tone(880, { dur: 0.3, vol: 0.045, glide: 0.25, type: 'triangle', send: 0.3 });
    hiss({ dur: 0.25, vol: 0.03, f0: 3000, f1: 500, q: 1.2 });
  },
  key() {
    if (!gate('key', 22)) return;
    // tasto meccanico: clic secco più un corpo corto, mai due uguali
    hiss({ dur: 0.022, vol: 0.05, f0: rnd(3000, 5200), q: 4, pan: rnd(-0.25, 0.25), send: 0.02 });
    tone(rnd(170, 230), { dur: 0.03, vol: 0.03, glide: 0.6, send: 0 });
  },
  enter() { if (gate('enter', 60)) { tone(note(10), { dur: 0.09, vol: 0.05, type: 'square', send: 0.1 }); tone(note(12), { dur: 0.14, vol: 0.04, at: 0.06, send: 0.2 }); } },
  // risultato: un breve flusso di dati, tante note quante le righe (fino a 10)
  output(lines = 4) {
    if (!running) return;
    const n = Math.max(2, Math.min(10, lines));
    for (let i = 0; i < n; i++) tone(note(7 + ((Math.random() * 7) | 0)), { dur: 0.05, vol: 0.025, type: 'square', at: i * 0.032, pan: rnd(-0.4, 0.4), send: 0.08 });
  },
  error() {
    if (!gate('error', 120)) return;
    tone(110, { dur: 0.16, vol: 0.07, type: 'square', glide: 0.9, send: 0.1 });
    tone(104, { dur: 0.22, vol: 0.06, type: 'square', glide: 0.85, at: 0.12, send: 0.1 });
  },
  complete() { if (gate('complete', 60)) hiss({ dur: 0.12, vol: 0.035, f0: 1500, f1: 6000, q: 1.5 }); },
  history() { if (gate('history', 30)) tone(note(11) * rnd(0.98, 1.02), { dur: 0.04, vol: 0.025, send: 0 }); },
  clear() { if (gate('clear', 100)) hiss({ dur: 0.4, vol: 0.04, f0: 6000, f1: 300, q: 0.8 }); },

  // ---------- schede ----------
  sheet(open) {
    if (!gate('sheet', 120)) return;
    hiss({ dur: open ? 0.7 : 0.5, vol: 0.055, f0: open ? 250 : 2200, f1: open ? 2200 : 250, q: 0.8, pan: open ? 0.3 : -0.1, send: 0.3 });
    tone(open ? 110 : 165, { dur: 0.6, vol: 0.06, glide: open ? 1.5 : 0.66, send: 0.3 });
  },

  // ---------- modulo di contatto ----------
  invalid() { this.error(); },
  commit() {
    if (!running) return;
    [0, 2, 4, 5, 9].forEach((k, i) => bell(note(5 + k), { vol: 0.04, dur: 1.6, at: i * 0.08, pan: (i - 2) * 0.2 }));
  },
  rollback() {
    if (!running) return;
    [9, 7, 4, 2].forEach((k, i) => tone(note(k), { dur: 0.3, vol: 0.045, type: 'triangle', at: i * 0.09, glide: 0.97 }));
  },

  // ---------- prologo: il volo, l'atterraggio sul segno, le particelle ----------
  prologue(p) {
    if (!running) return;
    const now = performance.now(), t = ctx.currentTime;
    const dt = Math.max(16, now - proT); proT = now;
    const v = Math.min(1, Math.abs(p - proP) / dt * 900);
    proV += (v - proV) * 0.35;
    const back = p < proP; proP = p;
    const fly = p < 0.76 ? proV : 0;
    flight.gain.setTargetAtTime(fly * 0.09, t, 0.12);
    flightF.frequency.setTargetAtTime(300 + p * 1800 + proV * 900, t, 0.15);
    riserG.gain.setTargetAtTime(p < 0.74 ? 0.018 + fly * 0.03 : 0, t, 0.2);
    riser.forEach((o) => o.frequency.setTargetAtTime(55 * Math.pow(2, Math.min(1, p / 0.74) * 1.5), t, 0.2));
    riserF.frequency.setTargetAtTime(220 + p * 1600, t, 0.2);
    // il segno si posa sul varco: colpo sordo e risonanza
    if (!landed && p > 0.72 && !back) {
      landed = true;
      tone(55, { dur: 1.4, vol: 0.2, glide: 0.5, attack: 0.004, send: 0.5 });
      hiss({ dur: 0.6, vol: 0.06, f0: 1800, f1: 200, q: 0.6, send: 0.4 });
      [0, 4, 7].forEach((k, i) => bell(note(k), { vol: 0.03, dur: 2.6, at: 0.05 + i * 0.04 }));
    }
    // il segno esplode in particelle: pioggia di note alte
    if (!burst && p > 0.8 && !back) {
      burst = true;
      for (let i = 0; i < 16; i++) tone(note(8 + ((Math.random() * 6) | 0)) * 2, { dur: 0.25, vol: 0.015, at: i * 0.035 + Math.random() * 0.03, pan: rnd(-0.8, 0.8), send: 0.7 });
      hiss({ dur: 1.4, vol: 0.04, f0: 5000, f1: 9000, q: 0.5, send: 0.5 });
    }
    if (p < 0.6) { landed = false; burst = false; }
  },

  // ---------- simulazione di failover ----------
  alarm() { if (!running) return; tone(196, { dur: 0.5, type: 'sawtooth', vol: 0.06, glide: 0.55 }); tone(185, { dur: 0.5, type: 'sawtooth', vol: 0.05, glide: 0.5, at: 0.22 }); },
  promote() { if (!running) return; [523.25, 659.25, 783.99].forEach((f, i) => tone(f, { dur: 0.5, type: 'triangle', vol: 0.07, at: i * 0.11, send: 0.3 })); },
  resolved() { if (!running) return; [659.25, 987.77].forEach((f, i) => bell(f, { vol: 0.05, dur: 1, at: i * 0.14 })); },
  // pozzo gravitazionale: tono che sale finché si tiene premuto, colpo sordo al rilascio
  pull(v) {
    if (!running) return;
    filter.frequency.setTargetAtTime(260 + v * 1600, ctx.currentTime, 0.25);
  },
  release() { if (!running) return; tone(90, { dur: 0.7, vol: 0.22, glide: 0.4, send: 0.4 }); tone(1800, { dur: 0.25, vol: 0.03, glide: 0.3 }); },
};
