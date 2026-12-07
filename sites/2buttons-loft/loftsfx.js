// Suoni del loft: tutto sintetizzato con Web Audio sul bus di sound.js (stesso interruttore, stesso riverbero).
// Interfaccia (passaggi, clic, menu), oggetti 3D, voli della camera, tastiera di Massimo, CRT, arcade, flipper,
// biliardo, bar (bottiglie, versate, ghiaccio, shaker, cucchiaino, brindisi). Niente file audio da scaricare.
import { kit } from './sound.js';

const K = () => kit();
// oscillatore "fisico": non segue il carattere soft/hard/rock dei suoni dell'interfaccia
function raw(k, type, f) { const o = k.ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
function ping(k, t, f, dur, peak, p = 0, wet = 0.35, type = 'sine') {
  const o = raw(k, type, f); const g = k.ctx.createGain(); k.env(g, t, 0.001, peak, 0, dur);
  const pn = k.panner(p); o.connect(g).connect(pn); k.send(pn, wet); o.start(t); o.stop(t + dur + 0.05);
}
function thud(k, t, f0, f1, dur, peak, wet = 0.15) {
  const o = raw(k, 'sine', f0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = k.ctx.createGain(); k.env(g, t, 0.002, peak, 0, dur); o.connect(g); k.send(g, wet); o.start(t); o.stop(t + dur + 0.05);
}
function burst(k, t, f, q, dur, peak, p = 0, wet = 0.2, type = 'bandpass') {
  const n = k.noise(dur + 0.05); const f1 = k.ctx.createBiquadFilter(); f1.type = type; f1.frequency.value = f; f1.Q.value = q;
  const g = k.ctx.createGain(); k.env(g, t, 0.001, peak, 0, dur); const pn = k.panner(p);
  n.connect(f1).connect(g).connect(pn); k.send(pn, wet); n.start(t); n.stop(t + dur + 0.08);
}
// vetro: parziali inarmoniche che decadono in fretta
function glass(k, t, f = 3200, peak = 0.05, p = 0) {
  [1, 2.32, 3.86, 5.4].forEach((m, i) => ping(k, t, f * m * (1 + (Math.random() - 0.5) * 0.01), 0.5 / (1 + i * 0.7), peak / (1 + i * 1.3), p, 0.45));
}
// suono continuo controllabile (rotolio, versata, carica): rumore filtrato con guadagno e filtro modificabili
function loop(k, { f = 300, q = 0.7, type = 'lowpass', wet = 0.2, gain = 0 } = {}) {
  const n = k.noise(10); const fl = k.ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = k.ctx.createGain(); g.gain.value = gain;
  n.connect(fl).connect(g); k.send(g, wet); n.start();
  return {
    set(v, ff) { const t = k.ctx.currentTime; g.gain.setTargetAtTime(Math.max(0, v), t, 0.04); if (ff) fl.frequency.setTargetAtTime(ff, t, 0.05); },
    stop(rel = 0.15) { const t = k.ctx.currentTime; g.gain.setTargetAtTime(0, t, rel / 3); n.stop(t + rel + 0.2); },
  };
}
const NOOP = { set() {}, stop() {} };

/* ---------------- interfaccia ---------------- */
let lastHover = 0, last3D = 0;
export function uiHover() {
  const k = K(); if (!k) return; const now = performance.now(); if (now - lastHover < 50) return; lastHover = now;
  ping(k, k.t, 2400 + Math.random() * 400, 0.05, 0.012, (Math.random() - 0.5) * 0.3, 0.25);
}
export function uiClick(strong = false) {
  const k = K(); if (!k) return;
  ping(k, k.t, 1320, 0.07, strong ? 0.05 : 0.035, 0, 0.25, 'triangle');
  thud(k, k.t, 220, 90, 0.1, strong ? 0.1 : 0.07);
  burst(k, k.t, 5000, 0.8, 0.018, 0.035);
}
export function uiToggle(on) {
  const k = K(); if (!k) return;
  ping(k, k.t, on ? 880 : 660, 0.09, 0.035, 0, 0.3, 'triangle');
  ping(k, k.t + 0.06, on ? 1320 : 495, 0.12, 0.03, 0, 0.35, 'triangle');
}
export function menu(open) {
  const k = K(); if (!k) return;
  k.hiss(k.t, open ? 600 : 3000, open ? 3000 : 600, 0.22, 0.04, 0, 1.4, 0.4);
  ping(k, k.t + 0.05, open ? 990 : 740, 0.2, 0.03, 0, 0.5);
}
export function type() { const k = K(); if (!k) return; key(k, k.t, 0.5); }
export function success() {
  const k = K(); if (!k) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => ping(k, k.t + i * 0.07, f, 0.9, 0.035, (i - 1.5) * 0.3, 0.7));
  glass(k, k.t + 0.3, 3400, 0.04, -0.3); glass(k, k.t + 0.33, 3900, 0.04, 0.3);
}
export function error() { const k = K(); if (!k) return; ping(k, k.t, 300, 0.18, 0.05, 0, 0.2, 'square'); ping(k, k.t + 0.12, 220, 0.25, 0.05, 0, 0.2, 'square'); }

/* ---------------- oggetti 3D e camera ---------------- */
export function hover3D(p = 0) {
  const k = K(); if (!k) return; const now = performance.now(); if (now - last3D < 80) return; last3D = now;
  ping(k, k.t, 1600 + Math.random() * 300, 0.06, 0.018, p, 0.4);
}
export function pick3D(p = 0) {
  const k = K(); if (!k) return;
  thud(k, k.t, 300, 120, 0.09, 0.09);
  ping(k, k.t, 980, 0.12, 0.03, p, 0.4, 'triangle');
  burst(k, k.t, 3500, 1, 0.02, 0.03, p);
}
export function fly(k0 = 0) {
  const k = K(); if (!k) return;
  k.hiss(k.t, 300, 2200, 0.9, 0.05, -0.4, 1.1, 0.6, 0.35);
  void k0;
}
const AREA = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
export function land(i = 0) {
  const k = K(); if (!k) return; const f = AREA[Math.max(0, i) % AREA.length];
  ping(k, k.t, f, 0.9, 0.03, 0, 0.75); ping(k, k.t + 0.06, f * 1.5, 0.7, 0.018, 0.2, 0.75); ping(k, k.t + 0.12, f * 2, 0.6, 0.012, -0.2, 0.8);
}
export function lamp(on) { const k = K(); if (!k) return; burst(k, k.t, 2500, 2, 0.015, 0.06); thud(k, k.t, 140, 70, 0.06, 0.08); if (on) k.hiss(k.t + 0.02, 8000, 6000, 0.15, 0.008, 0, 1, 0.2); }

/* ---------------- tastiera e schermi ---------------- */
function key(k, t, v = 1) {
  burst(k, t, 2800 + Math.random() * 1500, 1.5, 0.012, 0.05 * v, (Math.random() - 0.5) * 0.4, 0.1);
  thud(k, t, 180 + Math.random() * 60, 90, 0.035, 0.05 * v, 0.05);
}
// raffica di tasti (Massimo che scrive codice)
export function typing(dur = 1.6) {
  const k = K(); if (!k) return;
  let t = k.t; const end = t + dur;
  while (t < end) { key(k, t, 0.6 + Math.random() * 0.5); t += 0.045 + Math.random() * 0.11 + (Math.random() < 0.08 ? 0.25 : 0); }
  key(k, end + 0.05, 1.3); // invio
}
export function screenOn() {
  const k = K(); if (!k) return;
  thud(k, k.t, 70, 40, 0.25, 0.14);
  burst(k, k.t, 6000, 0.6, 0.35, 0.03, 0, 0.3, 'highpass');
  ping(k, k.t + 0.05, 15600, 1.4, 0.004, 0, 0.1);
}
export function screenOff() {
  const k = K(); if (!k) return;
  const o = raw(k, 'sine', 2200); o.frequency.setValueAtTime(2200, k.t); o.frequency.exponentialRampToValueAtTime(120, k.t + 0.35);
  const g = k.ctx.createGain(); k.env(g, k.t, 0.005, 0.03, 0, 0.35); o.connect(g); k.send(g, 0.3); o.start(); o.stop(k.t + 0.45);
  burst(k, k.t + 0.3, 800, 1, 0.05, 0.05);
}

/* ---------------- arcade ---------------- */
export function coin() {
  const k = K(); if (!k) return;
  glass(k, k.t, 2600, 0.05, 0.3);
  ping(k, k.t + 0.11, 3100, 0.25, 0.03, 0.3);
  for (let i = 0; i < 5; i++) burst(k, k.t + 0.18 + i * 0.035 + Math.random() * 0.02, 4000, 3, 0.015, 0.02 / (1 + i * 0.4), 0.3);
  thud(k, k.t + 0.4, 220, 140, 0.08, 0.06);
}
export function boot() {
  const k = K(); if (!k) return;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => ping(k, k.t + 0.1 + i * 0.085, f, 0.14, 0.03, 0, 0.3, 'square'));
  ping(k, k.t + 0.58, 1568, 0.5, 0.035, 0, 0.5, 'square');
  ping(k, k.t + 0.58, 784, 0.6, 0.03, 0, 0.5, 'triangle');
}
export function arcadeStep(dir = 1) {
  const k = K(); if (!k) return;
  ping(k, k.t, dir > 0 ? 880 : 660, 0.06, 0.03, dir * 0.3, 0.2, 'square');
  ping(k, k.t + 0.05, dir > 0 ? 1320 : 440, 0.08, 0.03, dir * 0.3, 0.2, 'square');
}
export function button(f = 0) { const k = K(); if (!k) return; burst(k, k.t, 1800 + f * 300, 2.5, 0.025, 0.07); thud(k, k.t, 160, 80, 0.05, 0.06); }
export function powerDown() {
  const k = K(); if (!k) return;
  [1046.5, 783.99, 659.25, 523.25].forEach((f, i) => ping(k, k.t + i * 0.07, f, 0.12, 0.025, 0, 0.3, 'square'));
  const o = raw(k, 'sawtooth', 400); o.frequency.setValueAtTime(400, k.t + 0.3); o.frequency.exponentialRampToValueAtTime(40, k.t + 0.9);
  const g = k.ctx.createGain(); k.env(g, k.t + 0.3, 0.01, 0.02, 0, 0.6); o.connect(g); k.send(g, 0.3); o.start(k.t + 0.3); o.stop(k.t + 1);
}
// brusio della sala giochi mentre si gioca: ronzio dei trasformatori e piccoli bip lontani
export function arcadeAmbience() {
  const k = K(); if (!k) return NOOP;
  const hum = raw(k, 'sawtooth', 50); const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
  const g = k.ctx.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.012, k.t, 0.4);
  hum.connect(lp).connect(g); k.send(g, 0.3); hum.start();
  let alive = true;
  const blips = () => { if (!alive) return; const kk = K(); if (kk) ping(kk, kk.t, 600 + Math.random() * 1800, 0.07, 0.006, (Math.random() - 0.5) * 1.6, 0.8, 'square'); setTimeout(blips, 900 + Math.random() * 2400); };
  setTimeout(blips, 1200);
  return { set() {}, stop() { alive = false; const t = k.ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.2); hum.stop(t + 1); } };
}

/* ---------------- flipper ---------------- */
export function flipperUp(p = 0) { const k = K(); if (!k) return; thud(k, k.t, 110, 55, 0.07, 0.14); burst(k, k.t, 2600, 2, 0.02, 0.08, p); burst(k, k.t + 0.01, 900, 3, 0.03, 0.05, p); }
export function flipperDown(p = 0) { const k = K(); if (!k) return; burst(k, k.t, 1400, 2, 0.02, 0.035, p); thud(k, k.t, 90, 60, 0.04, 0.05); }
export function bumper(p = 0, n = 0) {
  const k = K(); if (!k) return;
  thud(k, k.t, 190, 80, 0.08, 0.16);
  burst(k, k.t, 1800, 1.5, 0.03, 0.08, p);
  const f = [1046.5, 1174.7, 1318.5][n % 3];
  ping(k, k.t + 0.01, f, 0.35, 0.04, p, 0.5); ping(k, k.t + 0.01, f * 2.01, 0.2, 0.015, p, 0.5);
}
export function sling(p = 0) { const k = K(); if (!k) return; thud(k, k.t, 150, 60, 0.06, 0.12); burst(k, k.t, 3200, 1.2, 0.03, 0.07, p); }
export function target(p = 0) { const k = K(); if (!k) return; burst(k, k.t, 2200, 4, 0.03, 0.08, p); ping(k, k.t, 1975.5, 0.25, 0.03, p, 0.4); }
export function rail(v = 0.5, p = 0) { const k = K(); if (!k) return; burst(k, k.t, 3500, 3, 0.02, 0.05 * Math.min(1, v), p); }
export function plunger() {
  const k = K(); if (!k) return NOOP;
  const l = loop(k, { f: 500, q: 5, type: 'bandpass', wet: 0.15 });
  return { set(v) { l.set(0.02 + v * 0.04, 400 + v * 1600); }, stop: () => l.stop(0.05) };
}
export function launch(v = 1) {
  const k = K(); if (!k) return;
  thud(k, k.t, 160, 50, 0.12, 0.18 * (0.5 + v * 0.5));
  burst(k, k.t, 2000, 1, 0.05, 0.08);
  const o = raw(k, 'sine', 260); const lfo = raw(k, 'sine', 32); const lg = k.ctx.createGain(); lg.gain.value = 60; lfo.connect(lg).connect(o.frequency);
  const g = k.ctx.createGain(); k.env(g, k.t, 0.003, 0.05, 0, 0.35); o.connect(g); k.send(g, 0.3); o.start(); lfo.start(); o.stop(k.t + 0.4); lfo.stop(k.t + 0.4);
}
export function drain() {
  const k = K(); if (!k) return;
  const o = raw(k, 'sawtooth', 440); o.frequency.setValueAtTime(440, k.t); o.frequency.exponentialRampToValueAtTime(70, k.t + 0.9);
  const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, k.t); lp.frequency.exponentialRampToValueAtTime(300, k.t + 0.9);
  const g = k.ctx.createGain(); k.env(g, k.t, 0.01, 0.05, 0.1, 0.8); o.connect(lp).connect(g); k.send(g, 0.4); o.start(); o.stop(k.t + 1.1);
}
export function score(n = 0) { const k = K(); if (!k) return; ping(k, k.t, 1568 + (n % 4) * 196, 0.18, 0.025, 0, 0.4, 'square'); }
export function replay() { const k = K(); if (!k) return; thud(k, k.t, 90, 40, 0.3, 0.3); [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => ping(k, k.t + 0.15 + i * 0.06, f, 0.3, 0.03, 0, 0.5, 'square')); }
export function roll() { const k = K(); if (!k) return NOOP; const l = loop(k, { f: 320, q: 0.8, wet: 0.08 }); return { set(v) { l.set(Math.min(0.06, v * 0.03), 200 + v * 260); }, stop: () => l.stop() }; }

/* ---------------- biliardo ---------------- */
export function cue(v = 0.5) {
  const k = K(); if (!k) return;
  ping(k, k.t, 1250, 0.05, 0.06 * (0.4 + v), 0, 0.15, 'triangle');
  burst(k, k.t, 2400, 2, 0.025, 0.07 * (0.4 + v));
  thud(k, k.t, 240, 110, 0.06, 0.08 * (0.4 + v));
}
export function chalk() { const k = K(); if (!k) return; for (let i = 0; i < 4; i++) burst(k, k.t + i * 0.06, 5000, 1, 0.04, 0.02, 0, 0.1, 'highpass'); }
export function cheer() { const k = K(); if (!k) return; [783.99, 987.77, 1174.66].forEach((f, i) => ping(k, k.t + i * 0.05, f, 0.6, 0.025, (i - 1) * 0.4, 0.7)); }

/* ---------------- bar ---------------- */
export function clink(p = 0) { const k = K(); if (!k) return; glass(k, k.t, 2900 + Math.random() * 900, 0.04, p); }
export function bottleUp() { const k = K(); if (!k) return; glass(k, k.t, 1900, 0.03); burst(k, k.t, 700, 1, 0.05, 0.02); }
export function pour(dur = 1) {
  const k = K(); if (!k) return;
  const t = k.t;
  const n = k.noise(dur + 0.2); const bp = k.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
  bp.frequency.setValueAtTime(520, t); bp.frequency.linearRampToValueAtTime(900, t + dur);
  const g = k.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.08); g.gain.setValueAtTime(0.06, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // gorgoglio: il volume pulsa come le bolle
  const lfo = raw(k, 'sine', 14); const lg = k.ctx.createGain(); lg.gain.value = 0.025; lfo.connect(lg).connect(g.gain);
  n.connect(bp).connect(g); k.send(g, 0.35); n.start(t); lfo.start(t); n.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
  for (let i = 0; i < dur * 7; i++) ping(k, t + Math.random() * dur, 500 + Math.random() * 700, 0.04, 0.008, (Math.random() - 0.5) * 0.4, 0.2);
}
export function ice(n = 1) { const k = K(); if (!k) return; for (let i = 0; i < n; i++) glass(k, k.t + i * 0.12 + Math.random() * 0.04, 3600 + Math.random() * 1400, 0.035, (Math.random() - 0.5) * 0.5); }
export function shake(dur = 1.3) {
  const k = K(); if (!k) return;
  for (let t = 0; t < dur; t += 0.09) { burst(k, k.t + t, 3200 + Math.random() * 1500, 1.4, 0.05, 0.05, Math.sin(t * 20) * 0.3, 0.15); burst(k, k.t + t + 0.03, 900, 1, 0.04, 0.025, 0, 0.1); }
}
export function stir(dur = 1.5) { const k = K(); if (!k) return; for (let t = 0; t < dur; t += 0.2 + Math.random() * 0.1) glass(k, k.t + t, 4200 + Math.random() * 600, 0.012); }
export function glassDown() { const k = K(); if (!k) return; thud(k, k.t, 180, 90, 0.06, 0.08); glass(k, k.t, 2400, 0.025); }
export function slide(dur = 0.8) { const k = K(); if (!k) return; k.hiss(k.t, 900, 2400, dur, 0.025, 0, 0.8, 0.2, 0.1); }
export function cheers() { const k = K(); if (!k) return; glass(k, k.t, 3100, 0.06, -0.3); glass(k, k.t + 0.03, 3550, 0.05, 0.3); }
export function garnish() { const k = K(); if (!k) return; thud(k, k.t, 400, 200, 0.05, 0.04); }
