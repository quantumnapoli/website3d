// 2Buttons PLAY — motore musicale. Tutto sintetizzato con Web Audio, nessun file audio.
// Uno step sequencer a 16 passi fa da orologio al sito: ogni colpo (cassa, charleston, rullante, basso, accordo, tema)
// viene messo in coda con il suo istante, e la scena lo legge nello stesso fotogramma in cui si sente.
// Senza audio (silenzio scelto, scheda non ancora toccata) l'orologio va lo stesso, così le animazioni restano a tempo.

export const BPM = 112;
export const STEP = 60 / BPM / 4; // durata di un sedicesimo, in secondi
const LOOK = 0.14; // quanto in anticipo si programmano le note

let ctx = null, master = null, bus = null, delay = null, lp = null, noiseBuf = null;
let muted = true;
let started = false;
let nextStep = 0; // indice assoluto del prossimo passo da programmare
let nextTime = 0; // istante (orologio corrente) del prossimo passo
let usingCtx = false;
const ref = { t: 0, s: 0 }; // ultimo passo programmato: serve a calcolare la posizione continua
const queue = []; // eventi per la scena: { t, type, step, v }

// livelli delle tracce: `mix` è l'obiettivo, `lvl` quello che suona (ammorbidito a ogni passo)
const TRACKS = ['kick', 'hat', 'clap', 'bass', 'chord', 'lead'];
const mix = { kick: 1, hat: 0.7, clap: 0, bass: 0, chord: 0, lead: 0 };
const lvl = { ...mix };

// giro di quattro battute: La minore, Fa, Do, Sol
const ROOTS = [57, 53, 60, 55]; // note MIDI
const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 60, 64, 67], [55, 59, 62, 67]];
const PENTA = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
const PAT = {
  kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
  clap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  bass: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
  chord: [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0],
  // tema: indice nella pentatonica (-1 = pausa), due battute che si alternano
  lead: [
    [4, -1, 6, -1, 7, -1, 6, 4, -1, 2, -1, 4, -1, -1, 6, -1],
    [7, -1, 9, -1, 7, 6, -1, 4, -1, 6, -1, 2, -1, 4, -1, -1],
  ],
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function clock() { return usingCtx ? ctx.currentTime : performance.now() / 1000; }

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000;
    bus = ctx.createGain(); bus.gain.value = 0.9;
    delay = ctx.createDelay(1); delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const wet = ctx.createGain(); wet.gain.value = 0.26;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(bus);
    bus.connect(lp); lp.connect(comp); comp.connect(master); master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; }
  return ctx;
}

/* ---------- strumenti ---------- */
function env(g, t, peak, a, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function osc(type, f, t, dur, peak, { to = bus, a = 0.004, send = 0, slide = 0, cut = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  const g = ctx.createGain(); env(g, t, peak, a, dur);
  let last = o;
  if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.25), t + dur); o.connect(fl); last = fl; }
  last.connect(g); g.connect(to);
  if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(delay); }
  o.start(t); o.stop(t + a + dur + 0.05);
}
function noise(t, dur, peak, type, f, q = 1) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); env(g, t, peak, 0.002, dur);
  s.connect(fl); fl.connect(g); g.connect(bus);
  s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.05);
}
const play = {
  kick(t, v) { osc('sine', 150, t, 0.3, 0.95 * v, { slide: 42, a: 0.002 }); noise(t, 0.02, 0.2 * v, 'highpass', 3000); },
  hat(t, v, open) { noise(t, open ? 0.12 : 0.035, 0.22 * v, 'highpass', 7600); },
  clap(t, v) { noise(t, 0.13, 0.42 * v, 'bandpass', 1700, 0.9); noise(t + 0.012, 0.09, 0.25 * v, 'bandpass', 2300, 1.2); },
  bass(t, v, m) { osc('square', hz(m - 24), t, 0.2, 0.3 * v, { cut: 900 }); osc('sine', hz(m - 24), t, 0.24, 0.4 * v); },
  chord(t, v, notes) { notes.forEach((m, i) => osc('triangle', hz(m), t + i * 0.006, 0.34, 0.11 * v, { send: 0.5, cut: 3200 })); },
  lead(t, v, m) { osc('triangle', hz(m + 12), t, 0.2, 0.2 * v, { send: 0.7 }); osc('sine', hz(m + 24), t, 0.09, 0.06 * v); },
};

/* ---------- sequencer ---------- */
function schedule(step, t) {
  const s = step % 16, bar = Math.floor(step / 16);
  const audible = usingCtx && !muted;
  const hit = (type, v, data) => {
    if (lvl[type] < 0.04) return;
    queue.push({ t, type, step: s, v: lvl[type], data });
    if (audible) play[type](t, lvl[type] * v, data);
  };
  for (const k of TRACKS) lvl[k] += (mix[k] - lvl[k]) * 0.35;
  if (PAT.kick[s]) hit('kick', 1);
  if (PAT.hat[s]) hit('hat', 1, s === 15);
  if (PAT.clap[s]) hit('clap', 1);
  if (PAT.bass[s]) hit('bass', 1, ROOTS[bar % 4] + (s === 13 ? 7 : 0));
  if (PAT.chord[s]) hit('chord', 1, CHORDS[bar % 4]);
  const n = PAT.lead[bar % 2][s];
  if (n >= 0) hit('lead', 1, PENTA[n]);
  queue.push({ t, type: 'step', step: s, bar });
  ref.t = t; ref.s = step;
}
function tick() {
  const wantCtx = !!ctx && ctx.state === 'running';
  if (wantCtx !== usingCtx) { usingCtx = wantCtx; nextTime = clock() + 0.05; queue.length = 0; }
  const now = clock();
  if (nextTime < now - 0.25) { // scheda tornata in primo piano: si riparte da adesso senza recuperare il passato
    const skip = Math.ceil((now - nextTime) / STEP);
    nextStep += skip; nextTime += skip * STEP;
  }
  while (nextTime < now + LOOK) { schedule(nextStep, nextTime); nextStep++; nextTime += STEP; }
}

/* ---------- API ---------- */
// fa partire l'orologio; `sound` dice se si è scelto di entrare con la musica
export function start(sound) {
  if (sound) { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  if (!started) {
    started = true;
    usingCtx = !!ctx && ctx.state === 'running';
    nextTime = clock() + 0.08; ref.t = nextTime; ref.s = 0;
    setInterval(tick, 25); tick();
  }
  setMuted(!sound);
}
export function setMuted(m) {
  muted = m;
  if (!m) { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.05);
}
export const isMuted = () => muted;
export const isStarted = () => started;
// cambia quali tracce suonano: i valori mancanti restano dove sono
export function setMix(m) { Object.assign(mix, m); }
// chiude o apre il filtro generale (0 = ovattato, 1 = aperto)
export function setOpen(v) { if (ctx && lp) lp.frequency.setTargetAtTime(400 + 17600 * v * v, ctx.currentTime, 0.2); }

// posizione continua in sedicesimi dall'avvio
export function pos() { return started ? ref.s + (clock() - ref.t) / STEP : 0; }
// secondi che mancano al prossimo multiplo di `n` sedicesimi (per far partire un'animazione sul tempo)
export function untilNext(n = 4) { if (!started) return 0; const p = pos(); return (Math.ceil(p / n) * n - p) * STEP; }
// consegna alla scena gli eventi il cui istante è arrivato
export function drain(fn) {
  if (!started) return;
  const now = clock();
  while (queue.length && queue[0].t <= now) fn(queue.shift());
  if (queue.length > 400) queue.splice(0, 200);
}

// suoni singoli, fuori dal sequencer; con `q` partono sul prossimo sedicesimo
function when(q) { return q ? Math.max(ctx.currentTime, nextTime - STEP * Math.floor((nextTime - ctx.currentTime) / STEP)) : ctx.currentTime; }
function live() { return ctx && usingCtx && !muted; }
export const sfx = {
  blip(i = 0, q = true) { if (!live()) return; const m = PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length]; osc('square', hz(m + 12), when(q), 0.09, 0.07, { send: 0.6, cut: 4200 }); },
  press(low) { if (!live()) return; const t = ctx.currentTime; osc('sine', low ? 130 : 196, t, 0.16, 0.5, { slide: low ? 60 : 90 }); noise(t, 0.03, 0.25, 'highpass', 2500); },
  release() { if (!live()) return; noise(ctx.currentTime, 0.025, 0.14, 'highpass', 5200); },
  stamp() { if (!live()) return; noise(when(true), 0.03, 0.16, 'bandpass', 2600, 2); },
  wipe() { if (!live()) return; const t = ctx.currentTime; const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5200, t + 0.36); const g = ctx.createGain(); env(g, t, 0.16, 0.12, 0.3); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + 0.5); },
  tick() { if (!live()) return; osc('square', 1900, ctx.currentTime, 0.02, 0.035); },
  build(i = 0) { if (!live()) return; osc('triangle', hz(PENTA[i % PENTA.length]), when(true), 0.14, 0.13, { send: 0.5 }); },
  hit() { if (!live()) return; const t = when(true); play.kick(t, 1.1); play.clap(t, 1); [57, 64, 69, 72, 76].forEach((m, i) => osc('sawtooth', hz(m), t + i * 0.01, 1.3, 0.09, { send: 0.6, cut: 5200 })); },
};
