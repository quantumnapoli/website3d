// Sound design: traccia ORIGINALE sintetizzata in tempo reale con Web Audio (nessun campione, nessun materiale protetto).
// Spenta all'avvio, si accende solo con un gesto volontario. L'analisi FFT alimenta lo stato:
// bassi → deformazione, medi → densità della texture, alti → dettagli luminosi.
// A audio spento, una simulazione autonoma con lo stesso tempo tiene viva la materia.
import { state } from './state.js';

const BPM = 132;
const BEAT = 60 / BPM;
const STEP = BEAT / 4;

let ctx = null, master, comp, lp, analyser, delay, fb, subGain, data, noiseBuf;
let nextTime = 0, stepIdx = 0, timer = null;
const clockStart = performance.now();

function makeNoise() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0;
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.12;
  lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 14000; lp.Q.value = 0.7;
  delay = ctx.createDelay(1); delay.delayTime.value = BEAT * 0.75;
  fb = ctx.createGain(); fb.gain.value = 0.18;
  const wet = ctx.createGain(); wet.gain.value = 0.22;
  delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(lp);
  subGain = ctx.createGain(); subGain.gain.value = 0; subGain.connect(lp);
  lp.connect(comp); comp.connect(master);
  analyser = ctx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.72;
  master.connect(analyser); analyser.connect(ctx.destination);
  data = new Uint8Array(analyser.frequencyBinCount);
  noiseBuf = makeNoise();
  // drone sub che sale con la pressione: la "profondità"
  const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = 41.2;
  sub.connect(subGain); sub.start();
}

function kick(t, vel = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(155, t);
  o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(1.0 * vel, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.45);
}
function bass(t, f) {
  const o = ctx.createOscillator(), f1 = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.value = f;
  f1.type = 'lowpass'; f1.Q.value = 9;
  f1.frequency.setValueAtTime(180 + state.press * 900, t);
  f1.frequency.exponentialRampToValueAtTime(90, t + STEP * 1.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + STEP * 1.8);
  o.connect(f1); f1.connect(g); g.connect(lp); o.start(t); o.stop(t + STEP * 2);
}
function hat(t, open, vel) {
  const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf;
  hp.type = 'highpass'; hp.frequency.value = open ? 7000 : 9000;
  const dur = open ? 0.16 : 0.035;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16 * vel, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(hp); hp.connect(g); g.connect(lp);
  if (open) g.connect(delay);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function clap(t) {
  const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.4;
  g.gain.setValueAtTime(0.0001, t);
  [0, 0.011, 0.022].forEach((o) => { g.gain.setValueAtTime(0.32, t + o); g.gain.exponentialRampToValueAtTime(0.03, t + o + 0.01); });
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  s.connect(bp); bp.connect(g); g.connect(lp); g.connect(delay);
  s.start(t, 0.1); s.stop(t + 0.25);
}

// pattern di 16 passi: cassa dritta, basso in levare che rotola, hat a sedicesimi, clap su 2 e 4
const BASS = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1];
const NOTES = [41.2, 41.2, 41.2, 49.0];
let bar = 0;
function schedule() {
  while (nextTime < ctx.currentTime + 0.12) {
    const i = stepIdx % 16;
    if (i % 4 === 0) kick(nextTime, i === 0 ? 1 : 0.92);
    if (BASS[i]) bass(nextTime, NOTES[bar % 4] * (i === 14 ? 1.5 : 1));
    if (i % 4 === 2) hat(nextTime, true, 0.9);
    else hat(nextTime, false, i % 2 ? 0.5 : 0.8);
    if (i === 4 || i === 12) clap(nextTime);
    nextTime += STEP;
    stepIdx++;
    if (stepIdx % 16 === 0) bar++;
  }
}

export async function setAudio(on) {
  if (on) {
    if (!ctx) build();
    if (ctx.state === 'suspended') await ctx.resume();
    nextTime = ctx.currentTime + 0.06;
    if (!timer) timer = setInterval(schedule, 25);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.62, ctx.currentTime, 0.4);
    state.audioOn = true;
  } else if (ctx) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => { if (!state.audioOn) { clearInterval(timer); timer = null; ctx.suspend(); } }, 700);
    state.audioOn = false;
  }
}

/** La pressione apre il filtro, alza il sub e allunga la coda: il suono acquista profondità. */
export function setPressure(p) {
  if (!ctx || !state.audioOn) return;
  const t = ctx.currentTime;
  subGain.gain.setTargetAtTime(p * 0.35, t, 0.08);
  fb.gain.setTargetAtTime(0.18 + p * 0.42, t, 0.1);
  lp.frequency.setTargetAtTime(14000 - p * 11500, t, 0.08);
}

/** Rilascio: un colpo sub che accompagna l'onda. */
export function releaseThump(energy) {
  if (!ctx || !state.audioOn) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6 * energy + 0.1, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g); g.connect(comp); o.start(t); o.stop(t + 1);
  setPressure(0);
}

function bandAvg(fromHz, toHz) {
  const ny = ctx.sampleRate / 2, n = data.length;
  const a = Math.max(1, Math.floor((fromHz / ny) * n)), b = Math.min(n - 1, Math.ceil((toHz / ny) * n));
  let s = 0;
  for (let i = a; i <= b; i++) s += data[i];
  return s / ((b - a + 1) * 255);
}

let prevLow = 0;
/** Aggiorna low/mid/high/beat nello stato: FFT reale se l'audio è acceso, altrimenti simulazione. */
export function updateBands() {
  let low, mid, high;
  if (state.audioOn && analyser) {
    analyser.getByteFrequencyData(data);
    low = Math.min(1, bandAvg(30, 140) * 1.25);
    mid = Math.min(1, bandAvg(300, 2000) * 1.8);
    high = Math.min(1, bandAvg(5000, 12000) * 3.2);
  } else {
    // simulazione autonoma allo stesso tempo: inviluppo di cassa, respiro dei medi, scintille in levare
    const t = (performance.now() - clockStart) / 1000;
    const ph = (t % BEAT) / BEAT;
    low = Math.exp(-ph * 7) * 0.75;
    mid = 0.35 + 0.25 * Math.sin(t * 0.7) * Math.sin(t * 0.31);
    const off = ((t + BEAT / 2) % BEAT) / BEAT;
    high = Math.exp(-off * 18) * 0.5;
  }
  state.low += (low - state.low) * 0.5;
  state.mid += (mid - state.mid) * 0.2;
  state.high += (high - state.high) * 0.5;
  // fronte di salita dei bassi = colpo
  state.beat = low - prevLow > 0.18 ? 1 : state.beat * 0.9;
  const hit = low - prevLow > 0.18;
  prevLow = low;
  return hit;
}
