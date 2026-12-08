// Suoni del loft: tutto sintetizzato con Web Audio sul bus di sound.js (stesso interruttore, stesso riverbero).
// Interfaccia (passaggi, clic, menu), oggetti 3D, voli della camera, tastiera di Massimo, CRT, arcade, flipper,
// biliardo, bar (bottiglie, versate, ghiaccio, shaker, cucchiaino, brindisi). Niente file audio da scaricare.
import { kit } from './sound.js';
import { hasSample, playSample } from './samples.js';

const K = () => kit();
// livello generale dei suoni del loft (il compressore del bus di sound.js tiene a bada i picchi)
const G = 1.75;
// oscillatore "fisico": non segue il carattere soft/hard/rock dei suoni dell'interfaccia
function raw(k, type, f) { const o = k.ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
function ping(k, t, f, dur, peak, p = 0, wet = 0.35, type = 'sine') {
  const o = raw(k, type, f); const g = k.ctx.createGain(); k.env(g, t, 0.001, peak * G, 0, dur);
  const pn = k.panner(p); o.connect(g).connect(pn); k.send(pn, wet); o.start(t); o.stop(t + dur + 0.05);
}
function thud(k, t, f0, f1, dur, peak, wet = 0.15) {
  const o = raw(k, 'sine', f0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = k.ctx.createGain(); k.env(g, t, 0.002, peak * G, 0, dur); o.connect(g); k.send(g, wet); o.start(t); o.stop(t + dur + 0.05);
}
function burst(k, t, f, q, dur, peak, p = 0, wet = 0.2, type = 'bandpass') {
  const n = k.noise(dur + 0.05); const f1 = k.ctx.createBiquadFilter(); f1.type = type; f1.frequency.value = f; f1.Q.value = q;
  const g = k.ctx.createGain(); k.env(g, t, 0.001, peak * G, 0, dur); const pn = k.panner(p);
  n.connect(f1).connect(g).connect(pn); k.send(pn, wet); n.start(t); n.stop(t + dur + 0.08);
}
// campana di metallo (campanelli del flipper, campanello del bancone): parziali di una barra, la più acuta muore prima
function bell(k, t, f, dur = 0.8, peak = 0.06, p = 0, wet = 0.5) {
  [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.93, 0.1]].forEach(([m, a], i) => ping(k, t, f * m, dur / (1 + i * 0.9), peak * a, p, wet));
  burst(k, t, Math.min(9000, f * 3), 1.2, 0.012, peak * 0.5, p, wet * 0.5);
}
// colpo metallico (bersagli, sponde): due oscillatori in modulazione di frequenza, breve
function clank(k, t, f, dur = 0.12, peak = 0.06, p = 0, wet = 0.3) {
  const c = raw(k, 'sine', f), m = raw(k, 'sine', f * 1.41), mg = k.ctx.createGain(); mg.gain.setValueAtTime(f * 2.4, t); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + dur);
  const g = k.ctx.createGain(); k.env(g, t, 0.001, peak * G, 0, dur); const pn = k.panner(p);
  m.connect(mg).connect(c.frequency); c.connect(g).connect(pn); k.send(pn, wet); c.start(t); m.start(t); c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
}
// nota che scivola (elastici, scarico, laser dei respingenti): onda quadra o a dente di sega dentro un passa-basso
function zap(k, t, f0, f1, dur, peak, type = 'square', p = 0, wet = 0.3) {
  const o = raw(k, type, f0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(f0, f1) * 3;
  const g = k.ctx.createGain(); k.env(g, t, 0.002, peak * G, 0, dur); const pn = k.panner(p);
  o.connect(lp).connect(g).connect(pn); k.send(pn, wet); o.start(t); o.stop(t + dur + 0.05);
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
    set(v, ff) { const t = k.ctx.currentTime; g.gain.setTargetAtTime(Math.max(0, v) * G, t, 0.04); if (ff) fl.frequency.setTargetAtTime(ff, t, 0.05); },
    stop(rel = 0.15) { const t = k.ctx.currentTime; g.gain.setTargetAtTime(0, t, rel / 3); n.stop(t + rel + 0.2); },
  };
}
const NOOP = { set() {}, stop() {} };
// campione registrato (samples.js) sul bus degli effetti, con panoramica e riverbero; false se non è ancora pronto
function sm(k, n, { gain = 0.2, p = 0, wet = 0.2, ...o } = {}) {
  if (!hasSample(n)) return false;
  const pn = k.panner(p); k.send(pn, wet);
  return !!playSample(n, pn, { t: k.t, gain: gain * G, ...o });
}

/* ---------------- intro da film ---------------- */
// il colpo sul titolo, il ronzio del drone che arriva, il mondo che si monta (campioni ElevenLabs);
// finché i campioni non sono pronti, un sostituto sintetizzato
export function braam() {
  const k = K(); if (!k) return;
  if (sm(k, 'braam', { gain: 0.5, wet: 0.3, jitter: 0 })) return;
  thud(k, k.t, 82, 36, 2.2, 0.3, 0.4); burst(k, k.t, 220, 0.7, 1.4, 0.08, 0, 0.5, 'lowpass');
}
export function droneLoop() {
  const k = K(); if (!k) return NOOP;
  if (hasSample('drone')) {
    const pn = k.panner(0); k.send(pn, 0.15);
    const h = playSample('drone', pn, { t: k.t, gain: 0.5 * G, jitter: 0 });
    if (h) return { set() {}, stop(rel = 0.6) { const t = k.ctx.currentTime; h.gain.gain.setTargetAtTime(0, t, rel / 3); try { h.src.stop(t + rel + 0.4); } catch { /* già fermo */ } } };
  }
  const l = loop(k, { f: 180, q: 1.2, wet: 0.1 }); l.set(0.03, 240);
  return l;
}
// le schede del film: una folata che atterra su un colpo basso (entrata), una folata che svanisce (uscita),
// i due quadratini dei nomi che spuntano, la salita con l'impatto su "Si parte"
export function card(gain = 0.36) { const k = K(); if (!k) return; sm(k, 'card', { gain, wet: 0.32, jitter: 0.02 }); }
export function cardOut(gain = 0.26) { const k = K(); if (!k) return; sm(k, 'cardOut', { gain, wet: 0.35, jitter: 0.04 }); }
export function pop(p = 0, rate = 1) { const k = K(); if (!k) return; if (sm(k, 'pop', { gain: 0.3, p, wet: 0.25, rate, jitter: 0 })) return; ping(k, k.t, 520 * rate, 0.12, 0.05, p, 0.3); }
export function go() { const k = K(); if (!k) return; sm(k, 'go', { gain: 0.42, wet: 0.3, jitter: 0 }); }
export function buildUp() { const k = K(); if (!k) return; sm(k, 'build', { gain: 0.42, wet: 0.25, jitter: 0 }); }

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

// passi di Guglielmo sul pavimento (uno ogni appoggio, mai due nello stesso istante)
let lastStep = 0;
export function step() {
  const k = K(); if (!k) return; const now = performance.now(); if (now - lastStep < 160) return; lastStep = now;
  thud(k, k.t, 110 + Math.random() * 30, 55, 0.08, 0.06, 0.2);
  burst(k, k.t, 700 + Math.random() * 400, 0.8, 0.045, 0.022, (Math.random() - 0.5) * 0.4, 0.25);
}
// le foto escono: otturatore e fruscio della carta
export function photo() {
  const k = K(); if (!k) return;
  burst(k, k.t, 4600, 1.2, 0.02, 0.09); thud(k, k.t, 210, 100, 0.04, 0.07);
  burst(k, k.t + 0.075, 3000, 1.6, 0.03, 0.07);
  k.hiss(k.t + 0.12, 1800, 5200, 0.22, 0.04 * G, -0.3, 1, 0.3);
  k.hiss(k.t + 0.24, 1800, 5200, 0.22, 0.04 * G, 0.3, 1, 0.3);
  ping(k, k.t + 0.3, 1568, 0.5, 0.02, 0, 0.7);
}
export function close3D() {
  const k = K(); if (!k) return;
  k.hiss(k.t, 2800, 700, 0.2, 0.03 * G, 0, 1, 0.3);
  ping(k, k.t + 0.02, 587.33, 0.14, 0.02, 0, 0.4, 'triangle');
}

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
  const k = K(); if (!k) return; if (sm(k, 'coin', { gain: 0.2 })) return;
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
// alette: lo schiocco della bobina (colpo basso, scatto, ronzio breve)
export function flipperUp(p = 0) {
  const k = K(); if (!k) return; if (sm(k, 'flipper', { gain: 0.26, p })) return;
  thud(k, k.t, 150, 46, 0.09, 0.2);
  burst(k, k.t, 2800, 1.6, 0.018, 0.12, p); burst(k, k.t + 0.008, 950, 3, 0.035, 0.08, p);
  zap(k, k.t, 64, 58, 0.07, 0.03, 'square', p, 0.1);
}
export function flipperDown(p = 0) { const k = K(); if (!k) return; burst(k, k.t, 1500, 2, 0.022, 0.05, p); thud(k, k.t, 95, 58, 0.05, 0.07); }
// respingenti: botto, scatto e la sua campana (tre note che girano)
export function bumper(p = 0, n = 0) {
  const k = K(); if (!k) return; if (sm(k, 'bumper', { gain: 0.22, p, rate: 1 + (n % 3) * 0.06 })) return;
  thud(k, k.t, 210, 68, 0.1, 0.22);
  burst(k, k.t, 2000, 1.2, 0.035, 0.12, p);
  bell(k, k.t + 0.006, [987.77, 1174.66, 1318.51][n % 3], 0.7, 0.07, p, 0.5);
  zap(k, k.t, 1400, 500, 0.08, 0.02, 'square', p, 0.3);
}
// elastici: calcio secco e una nota che cade
export function sling(p = 0) { const k = K(); if (!k) return; thud(k, k.t, 175, 55, 0.07, 0.17); burst(k, k.t, 3400, 1, 0.03, 0.11, p); zap(k, k.t, 880, 240, 0.09, 0.03, 'square', p); }
// bersagli e corsie: colpo di metallo e campanello
export function target(p = 0) { const k = K(); if (!k) return; clank(k, k.t, 1400, 0.12, 0.07, p); bell(k, k.t + 0.02, 1567.98, 0.5, 0.045, p, 0.5); }
export function rail(v = 0.5, p = 0) { const k = K(); if (!k) return; const a = Math.min(1, v); burst(k, k.t, 3600, 3, 0.02, 0.07 * a, p); clank(k, k.t, 2600, 0.05, 0.02 * a, p, 0.2); }
// lanciapalla: la molla che si carica (più tirata, più acuta)
export function plunger() {
  const k = K(); if (!k) return NOOP;
  const l = loop(k, { f: 500, q: 5, type: 'bandpass', wet: 0.15 });
  return { set(v) { l.set(0.03 + v * 0.06, 400 + v * 1700); }, stop: () => l.stop(0.05) };
}
export function launch(v = 1) {
  const k = K(); if (!k) return; if (sm(k, 'launch', { gain: 0.24 * (0.5 + v * 0.5) })) return;
  thud(k, k.t, 175, 45, 0.14, 0.24 * (0.5 + v * 0.5));
  burst(k, k.t, 2200, 1, 0.05, 0.1);
  // la molla che vibra
  const o = raw(k, 'sine', 260); const lfo = raw(k, 'sine', 32); const lg = k.ctx.createGain(); lg.gain.value = 60; lfo.connect(lg).connect(o.frequency);
  const g = k.ctx.createGain(); k.env(g, k.t, 0.003, 0.06 * G, 0, 0.4); o.connect(g); k.send(g, 0.3); o.start(); lfo.start(); o.stop(k.t + 0.45); lfo.stop(k.t + 0.45);
  // la pallina che sale nella corsia
  k.hiss(k.t + 0.03, 500, 2800, 0.4, 0.035 * G * (0.5 + v * 0.5), 0.5, 1, 0.3);
}
export function drain() {
  const k = K(); if (!k) return;
  const o = raw(k, 'sawtooth', 440); o.frequency.setValueAtTime(440, k.t); o.frequency.exponentialRampToValueAtTime(70, k.t + 0.9);
  const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, k.t); lp.frequency.exponentialRampToValueAtTime(300, k.t + 0.9);
  const g = k.ctx.createGain(); k.env(g, k.t, 0.01, 0.06 * G, 0.1, 0.8); o.connect(lp).connect(g); k.send(g, 0.4); o.start(); o.stop(k.t + 1.1);
  thud(k, k.t + 0.86, 95, 38, 0.3, 0.2);
}
// punti: i campanelli del contatore elettromeccanico, quattro note a rotazione
export function score(n = 0) { const k = K(); if (!k) return; bell(k, k.t, [1318.51, 1567.98, 1760, 2093][n % 4], 0.3, 0.028, 0, 0.4); }
// il "knocker": il colpo secco dentro il mobile, poi la scala
function knock(k, t) { thud(k, t, 120, 38, 0.09, 0.4); burst(k, t, 1300, 1, 0.03, 0.2); }
export function replay() {
  const k = K(); if (!k) return;
  knock(k, k.t);
  [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => { ping(k, k.t + 0.15 + i * 0.06, f, 0.3, 0.035, 0, 0.5, 'square'); bell(k, k.t + 0.15 + i * 0.06, f * 2, 0.3, 0.02, (i - 2.5) * 0.2, 0.5); });
}
// il premio: due colpi di knocker, fanfara e pioggia di campanelli
export function prize() {
  const k = K(); if (!k) return;
  knock(k, k.t); knock(k, k.t + 0.16);
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => { ping(k, k.t + 0.34 + i * 0.1, f, 0.22, 0.045, 0, 0.5, 'square'); ping(k, k.t + 0.34 + i * 0.1, f / 2, 0.22, 0.03, 0, 0.4, 'triangle'); });
  const end = k.t + 0.34 + notes.length * 0.1;
  [1046.5, 1318.5, 1568].forEach((f, i) => { ping(k, end, f, 1.3, 0.04, (i - 1) * 0.5, 0.8, 'square'); ping(k, end, f / 2, 1.3, 0.03, 0, 0.6, 'triangle'); });
  for (let i = 0; i < 14; i++) bell(k, end + 0.05 + i * 0.07 + Math.random() * 0.03, 2093 + Math.random() * 2400, 0.4, 0.02, (Math.random() - 0.5) * 1.4, 0.8);
}
export function roll() { const k = K(); if (!k) return NOOP; const l = loop(k, { f: 320, q: 0.8, wet: 0.08 }); return { set(v) { l.set(Math.min(0.09, v * 0.045), 190 + v * 380); }, stop: () => l.stop() }; }

/* ---------------- biliardo ---------------- */
export function cue(v = 0.5) {
  const k = K(); if (!k) return; if (sm(k, 'cue', { gain: 0.2 * (0.4 + v), wet: 0.12 })) return;
  ping(k, k.t, 1250, 0.05, 0.06 * (0.4 + v), 0, 0.15, 'triangle');
  burst(k, k.t, 2400, 2, 0.025, 0.07 * (0.4 + v));
  thud(k, k.t, 240, 110, 0.06, 0.08 * (0.4 + v));
}
export function chalk() { const k = K(); if (!k) return; for (let i = 0; i < 4; i++) burst(k, k.t + i * 0.06, 5000, 1, 0.04, 0.02, 0, 0.1, 'highpass'); }
export function cheer() { const k = K(); if (!k) return; [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => { ping(k, k.t + i * 0.06, f, 0.7, 0.03, (i - 1.5) * 0.35, 0.7); bell(k, k.t + i * 0.06, f * 2, 0.5, 0.012, (i - 1.5) * 0.35, 0.8); }); }

/* ---------------- bar ---------------- */
export function clink(p = 0) { const k = K(); if (!k) return; glass(k, k.t, 2900 + Math.random() * 900, 0.06, p); }
// la bottiglia lascia la mensola: vetro pieno (grave) e un piccolo colpo
export function bottleUp() { const k = K(); if (!k) return; glass(k, k.t, 1500, 0.045); thud(k, k.t, 170, 90, 0.05, 0.05); burst(k, k.t, 700, 1, 0.06, 0.03); }
// versata: lo scroscio, il gorgoglio della bottiglia (glu-glu che sale di tono mentre si svuota) e le bolle
export function pour(dur = 1) {
  const k = K(); if (!k) return; if (sm(k, 'pour', { gain: 0.2, dur: Math.max(0.6, dur), loop: dur > 1.4 })) return;
  const t = k.t;
  const n = k.noise(dur + 0.2); const bp = k.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
  bp.frequency.setValueAtTime(520, t); bp.frequency.linearRampToValueAtTime(950, t + dur);
  const g = k.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.075 * G, t + 0.08); g.gain.setValueAtTime(0.075 * G, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lfo = raw(k, 'sine', 14); const lg = k.ctx.createGain(); lg.gain.value = 0.03 * G; lfo.connect(lg).connect(g.gain);
  n.connect(bp).connect(g); k.send(g, 0.35); n.start(t); lfo.start(t); n.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
  for (let x = 0.06, i = 0; x < dur - 0.08; x += 0.15 + Math.random() * 0.05, i++) thud(k, t + x, 210 + i * 14 + Math.random() * 30, 150 + i * 10, 0.07, 0.05, 0.25);
  for (let i = 0; i < dur * 9; i++) ping(k, t + Math.random() * dur, 500 + Math.random() * 900, 0.04, 0.01, (Math.random() - 0.5) * 0.4, 0.2);
}
// ghiaccio nel bicchiere: il cubetto batte sul fondo e il vetro risponde
export function ice(n = 1) {
  const k = K(); if (!k) return; if (sm(k, 'ice', { gain: 0.18, dur: n <= 1 ? 0.45 : 0 })) return;
  for (let i = 0; i < n; i++) { const t = k.t + i * 0.12 + Math.random() * 0.04, p = (Math.random() - 0.5) * 0.5; glass(k, t, 3600 + Math.random() * 1400, 0.05, p); burst(k, t, 1800, 2, 0.02, 0.04, p); }
}
export function shake(dur = 1.3) {
  const k = K(); if (!k) return; if (sm(k, 'shake', { gain: 0.22, dur, loop: dur > 1.4 })) return;
  for (let t = 0; t < dur; t += 0.09) { burst(k, k.t + t, 3200 + Math.random() * 1500, 1.4, 0.05, 0.07, Math.sin(t * 20) * 0.3, 0.15); burst(k, k.t + t + 0.03, 900, 1, 0.04, 0.035, 0, 0.1); }
}
// si gira il cocktail: il cucchiaio tintinna sul vetro a ogni giro, il ghiaccio fruscia in tondo
export function stir(dur = 1.5) {
  const k = K(); if (!k) return; if (sm(k, 'stir', { gain: 0.2, dur, loop: dur > 1.2 })) return;
  for (let t = 0; t < dur; t += 0.16 + Math.random() * 0.07) { const p = Math.sin(t * 9) * 0.35; glass(k, k.t + t, 4000 + Math.random() * 900, 0.03, p); if (Math.random() < 0.45) burst(k, k.t + t + 0.05, 2600, 3, 0.02, 0.02, -p); }
  k.hiss(k.t, 1300, 1900, dur, 0.016 * G, 0, 1.6, 0.3, 0.15);
}
export function glassDown() { const k = K(); if (!k) return; thud(k, k.t, 190, 85, 0.07, 0.12); glass(k, k.t, 2400, 0.04); }
export function slide(dur = 0.8) { const k = K(); if (!k) return; k.hiss(k.t, 900, 2400, dur, 0.035 * G, 0, 0.8, 0.2, 0.1); }
export function cheers() { const k = K(); if (!k) return; if (sm(k, 'cheers', { gain: 0.24, wet: 0.35 })) return; glass(k, k.t, 3100, 0.09, -0.3); glass(k, k.t + 0.03, 3550, 0.075, 0.3); ping(k, k.t + 0.05, 6200, 0.9, 0.008, 0, 0.9); }
export function garnish() { const k = K(); if (!k) return; thud(k, k.t, 400, 200, 0.05, 0.05); burst(k, k.t, 5200, 1, 0.03, 0.02, 0, 0.2, 'highpass'); }
// il campanello del bancone: il barman accoglie
export { counterBell as bell };
function counterBell() { const k = K(); if (!k) return; if (sm(k, 'bell', { gain: 0.2, wet: 0.45, jitter: 0.01 })) return; burst(k, k.t, 1500, 2, 0.015, 0.05); bell(k, k.t + 0.005, 2093, 1.6, 0.09, 0.1, 0.7); }
// il conto esce: la stampantina che batte le righe e lo strappo della carta
export function paper() {
  const k = K(); if (!k) return;
  for (let i = 0; i < 9; i++) burst(k, k.t + i * 0.045, 2200 + Math.random() * 900, 2.2, 0.028, 0.035, 0.3, 0.15);
  k.hiss(k.t + 0.44, 1500, 6000, 0.16, 0.05 * G, 0.3, 1, 0.25);
}

/* ---------------- il bagno segreto ---------------- */
// scatto del meccanismo dietro il libro rosso
// il coperchio del water che si chiude: un colpo sordo di ceramica
export function lid() { const k = K(); if (!k) return; thud(k, k.t, 150, 75, 0.12, 0.12, 0.2); clank(k, k.t, 900, 0.05, 0.02); }
export function latch() { const k = K(); if (!k) return; clank(k, k.t, 1900, 0.06, 0.05); thud(k, k.t + 0.01, 180, 70, 0.08, 0.1); burst(k, k.t + 0.05, 900, 3, 0.03, 0.04); }
// la libreria che gira sul cardine: cigolio a scatti, sempre più lento, sopra un legno che sfrega
export function creak() {
  const k = K(); if (!k) return; if (sm(k, 'creak', { gain: 0.22 })) return;
  let t = k.t;
  for (let i = 0; i < 16; i++) { t += 0.05 + i * 0.006; burst(k, t, 520 + Math.sin(i * 1.7) * 160, 9, 0.028, 0.045 * (1 - i / 22), -0.2, 0.35); }
  zap(k, k.t, 210, 150, 1.3, 0.012, 'sawtooth', -0.2, 0.4);
  const n = loop(k, { f: 380, q: 1.2, type: 'bandpass', wet: 0.3 }); n.set(0.05); setTimeout(() => n.stop(0.4), 1300);
}
// il tetto che si alza e la parete che scende: un motore sordo
export function rumble() {
  const k = K(); if (!k) return;
  const n = loop(k, { f: 140, q: 0.9, type: 'lowpass', wet: 0.25 }); n.set(0.09, 220);
  thud(k, k.t, 70, 45, 1.1, 0.06, 0.2);
  setTimeout(() => n.stop(0.5), 1000);
  ping(k, k.t + 1.15, 1318.5, 0.8, 0.018, 0, 0.8); ping(k, k.t + 1.25, 1975.5, 0.9, 0.014, 0, 0.85);
}
// le palline di plastica che saltano: tanti piccoli toc
export function balls() {
  const k = K(); if (!k) return;
  burst(k, k.t, 1800, 0.7, 0.18, 0.06, 0, 0.2);
  for (let i = 0; i < 34; i++) {
    const t = k.t + 0.05 + Math.random() * 1.1, p = (Math.random() - 0.5) * 0.8;
    ping(k, t, 900 + Math.random() * 1400, 0.05, 0.012 + Math.random() * 0.01, p, 0.2, 'triangle');
    burst(k, t, 2600 + Math.random() * 2400, 3, 0.015, 0.025, p, 0.15);
  }
}
// tastierino a codice: un tono per cifra (sale con il numero), codice giusto = due note e lo scatto, sbagliato = ronzio basso
export function keyBeep(n = 0) { const k = K(); if (!k) return; ping(k, k.t, 880 + (n % 10) * 55, 0.09, 0.05, 0, 0.12, 'square'); burst(k, k.t, 3200, 2, 0.02, 0.012, 0, 0.1); }
export function codeOk() {
  const k = K(); if (!k) return;
  ping(k, k.t, 1318, 0.16, 0.06, 0, 0.3); ping(k, k.t + 0.13, 1760, 0.4, 0.06, 0, 0.45);
  clank(k, k.t + 0.5, 1700, 0.08, 0.05, 0, 0.1); thud(k, k.t + 0.52, 160, 60, 0.12, 0.1);
}
export function codeNo() {
  const k = K(); if (!k) return;
  [0, 0.17].forEach((d) => ping(k, k.t + d, 165, 0.14, 0.06, 0, 0.1, 'sawtooth'));
}
// la paperella di gomma, strizzata: il suo verso (più acuto se la stretta è più forte)
export function squeak(rate = 1) {
  const k = K(); if (!k) return; if (sm(k, 'duck', { gain: 0.5, p: 0.1, rate, jitter: 0.06 })) return;
  if (sm(k, 'squeak', { gain: 0.3, p: 0.1, rate })) return;
  zap(k, k.t, 1150, 1900, 0.09, 0.05, 'triangle', 0.1, 0.25);
  zap(k, k.t + 0.09, 1900, 1250, 0.16, 0.045, 'triangle', 0.1, 0.3);
  burst(k, k.t, 2500, 2, 0.2, 0.012, 0.1, 0.2);
}
// lo sciacquone: la leva, l'acqua che scende in un vortice, il gorgoglio, la vaschetta che si riempie
export function flush() {
  const k = K(); if (!k) return; if (sm(k, 'flush', { gain: 0.2, wet: 0.3 })) return;
  clank(k, k.t, 700, 0.08, 0.05); thud(k, k.t, 160, 80, 0.08, 0.08);
  const w = loop(k, { f: 900, q: 0.6, type: 'bandpass', wet: 0.35 });
  w.set(0.0); setTimeout(() => w.set(0.16, 2400), 150); setTimeout(() => w.set(0.1, 700), 1100); setTimeout(() => w.set(0.05, 1600), 1900); setTimeout(() => w.stop(1.2), 3200);
  for (let i = 0; i < 14; i++) { const t = k.t + 0.9 + Math.random() * 1.2; zap(k, t, 420 + Math.random() * 300, 160 + Math.random() * 80, 0.09, 0.03, 'sine', (Math.random() - 0.5) * 0.4, 0.4); }
  thud(k, k.t + 1.4, 120, 50, 0.4, 0.08, 0.3);
}
// il vapore che appanna lo specchio
export function steam() { const k = K(); if (!k) return; k.hiss(k.t, 4200, 1800, 1.0, 0.03, 0, 0.8, 0.5); }
// il dito sul vetro: brevi stridii
// il bagno: bussare (tre colpi), la voce di chi è dentro ("Occupato!"), la carta, le pagine, lo scratch della paperella
export function knockDoor() {
  const k = K(); if (!k) return;
  if (sm(k, 'knock', { gain: 0.34, wet: 0.12, jitter: 0.03 })) return;
  for (let i = 0; i < 3; i++) { thud(k, k.t + i * 0.2, 240, 110, 0.07, 0.16, 0.08); burst(k, k.t + i * 0.2, 1400, 2, 0.03, 0.05, 0, 0.1); }
}
let occI = 0;
export function occupied(who = 'massimo') {
  const k = K(); if (!k) return;
  const n = (who === 'guglielmo' ? 'occG' : 'occM') + (1 + (occI++ % 2));
  sm(k, n, { gain: 0.5, wet: 0.14, jitter: 0.01 });
}
export function tissue() { const k = K(); if (!k) return; sm(k, 'paper', { gain: 0.3, wet: 0.1, jitter: 0.06 }) || burst(k, k.t, 3200, 0.8, 0.5, 0.05, 0, 0.1, 'highpass'); }
export function page() { const k = K(); if (!k) return; sm(k, 'page', { gain: 0.26, wet: 0.1, jitter: 0.05 }) || burst(k, k.t, 2600, 0.8, 0.25, 0.05, 0, 0.1, 'highpass'); }
export function squeakGlass() {
  const k = K(); if (!k) return;
  [0, 0.3, 0.62, 0.95].forEach((d, i) => zap(k, k.t + d, 1700 + i * 140, 2300 + i * 120, 0.18, 0.018, 'sine', 0, 0.3));
}

/* ---------------- ologramma delle persone ---------------- */
// si accende: un ronzio che sale, un brillio e un colpo basso
export function holoIn() {
  const k = K(); if (!k) return; if (sm(k, 'holoIn', { gain: 0.18, wet: 0.4 })) return;
  zap(k, k.t, 90, 520, 1.1, 0.035, 'sawtooth', 0, 0.4);
  k.hiss(k.t + 0.05, 600, 7000, 1.2, 0.03 * G, 0, 0.9, 0.6);
  thud(k, k.t, 120, 45, 0.3, 0.1);
  [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => bell(k, k.t + 0.9 + i * 0.07, f, 0.9, 0.018, (i - 1.5) * 0.4, 0.7));
}
export function holoOut() {
  const k = K(); if (!k) return;
  zap(k, k.t, 600, 70, 0.45, 0.03, 'sawtooth', 0, 0.3);
  k.hiss(k.t, 5000, 500, 0.35, 0.025 * G, 0, 1, 0.3);
}
// l'ologramma di "Cosa facciamo" cambia forma: un risucchio, un colpo morbido e una scia di cristallo
export function holoMorph(n = 0) {
  const k = K(); if (!k) return;
  zap(k, k.t, 140, 900, 0.5, 0.03, 'sawtooth', 0, 0.45);
  k.hiss(k.t, 1200, 6500, 0.55, 0.022 * G, 0, 0.8, 0.5);
  thud(k, k.t + 0.12, 110, 48, 0.22, 0.09);
  const base = [523.25, 587.33, 659.25, 783.99][n % 4];
  [1, 1.5, 2, 3].forEach((m, i) => bell(k, k.t + 0.28 + i * 0.06, base * m, 0.8, 0.014, (i - 1.5) * 0.5, 0.7));
}
// la mano afferra la luce: un fruscio elettrico breve
export function holoGrab() {
  const k = K(); if (!k) return;
  k.hiss(k.t, 3000, 5200, 0.18, 0.018 * G, 0, 0.5, 0.2);
  zap(k, k.t, 420, 760, 0.12, 0.012, 'sine', 0, 0.3);
}
// il segnale salta: due scatti digitali
export function holoGlitch() {
  const k = K(); if (!k) return;
  for (let i = 0; i < 3; i++) zap(k, k.t + i * 0.045, 1800 - i * 400, 300, 0.035, 0.012, 'square', (Math.random() - 0.5) * 0.6, 0.2);
  burst(k, k.t, 6000, 1, 0.06, 0.02, 0, 0.2, 'highpass');
}
