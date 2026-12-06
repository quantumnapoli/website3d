// 2Buttons — suoni sintetizzati con Web Audio: nessun file da scaricare.
// Revisione "minimal": tutti i suoni del sito nascono da due soli ingredienti, sempre morbidi.
//  - una VOCE: una sinusoide con un armonico leggero, attacco tondo e coda lunga, filtrata (una campana di vetro
//    lontana). Tutte le note stanno nella stessa scala pentatonica di Re: qualunque combinazione resta intonata.
//    Il blu parte dal Re, il rosso dal La (una quinta sopra): i due bottoni suonano insieme senza scontrarsi.
//  - un RESPIRO: rumore filtrato nelle frequenze medie (mai sopra i 2–3 kHz), con inviluppi lenti.
// Niente onde quadre o a dente di sega, niente colpi gravi, niente fruscii acuti: erano loro a stancare.
// La musica prova a partire da sola. Quasi tutti i browser però sbloccano l'audio solo dopo un gesto
// (click, tap, tasto): in quel caso parte al primo gesto, e la presentazione riprende dal punto in cui è arrivata.
// Catena: sorgenti → bus asciutto + riverbero scuro → carattere (soft, hard, rock) → compressore → uscita.
// La musica (music.js) usa la stessa uscita, così l'interruttore generale spegne tutto.
// Il bottone .js-sound apre il mixer (mixer.js); l'accensione generale sta lì (scelta ricordata).

const AC = window.AudioContext || window.webkitAudioContext;
const KEY = '2buttons-sound';
let ctx = null, out = null, dry = null, wet = null, fx = null;
let enabled = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const hums = {};

/* ---------- carattere dei suoni: soft, hard, rock ---------- */
// soft: voce pura e ariosa, riverbero ampio
// hard: voce più asciutta e precisa (un armonico più alto, coda corta), stanza piccola
// rock: voce calda e un poco saturata, come su nastro, con le alte tagliate
const MOODS = ['soft', 'hard', 'rock'];
let mood = (() => { try { const m = localStorage.getItem('2buttons-mood'); return MOODS.includes(m) ? m : 'soft'; } catch { return 'soft'; } })();
const CHAR = {
  soft: { ratio: 2, part: 0.1, tail: 1, wet: 0.5, lp: 7000, drive: 1 },
  hard: { ratio: 3, part: 0.07, tail: 0.6, wet: 0.22, lp: 9000, drive: 1 },
  rock: { ratio: 2, part: 0.16, tail: 0.9, wet: 0.32, lp: 3000, drive: 2.2 },
};
function shape(drive) {
  const n = 1024, c = new Float32Array(n), k = Math.tanh(drive);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * drive) / k; }
  return c;
}
function applyMood() {
  if (!fx) return;
  const t = ctx.currentTime, c = CHAR[mood];
  fx.ws.curve = shape(c.drive);
  fx.lp.frequency.setTargetAtTime(c.lp, t, 0.05);
  fx.trim.gain.setTargetAtTime(mood === 'rock' ? 0.8 : 1, t, 0.05);
  wet.gain.setTargetAtTime(c.wet, t, 0.05);
}
export const moods = () => MOODS;
export const getMood = () => mood;
export function setMood(m) {
  if (!MOODS.includes(m)) return;
  mood = m;
  try { localStorage.setItem('2buttons-mood', m); } catch { /* storage non disponibile */ }
  applyMood();
}

// riverbero: risposta all'impulso generata (rumore stereo che decade), scurito da un passa-basso
function impulse(seconds = 2.4, decay = 3.4) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, decay); }
  }
  return buf;
}

// volume generale: sul telefono gli altoparlanti sono vicini all'orecchio
const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
const LEVEL = TOUCH ? 0.45 : 0.9;

function init() {
  if (ctx || !AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.ratio.value = 2.5; comp.attack.value = 0.01; comp.release.value = 0.3; comp.knee.value = 12;
  out = ctx.createGain(); out.gain.value = enabled ? LEVEL : 0;
  dry = ctx.createGain(); dry.gain.value = 1;
  const verb = ctx.createConvolver(); verb.buffer = impulse();
  const vlp = ctx.createBiquadFilter(); vlp.type = 'lowpass'; vlp.frequency.value = 3200;
  wet = ctx.createGain(); wet.gain.value = 0.5;
  fx = { inp: ctx.createGain(), ws: ctx.createWaveShaper(), lp: ctx.createBiquadFilter(), hp: ctx.createBiquadFilter(), trim: ctx.createGain() };
  fx.lp.type = 'lowpass'; fx.lp.Q.value = 0.5; fx.hp.type = 'highpass'; fx.hp.frequency.value = 70; fx.ws.oversample = '2x';
  dry.connect(fx.inp); wet.connect(verb).connect(vlp).connect(fx.inp);
  fx.inp.connect(fx.ws).connect(fx.hp).connect(fx.lp).connect(fx.trim).connect(comp);
  comp.connect(out).connect(ctx.destination);
  applyMood();
  ctx.onstatechange = () => { flush(); paintBtn(); };
}

// chi aspetta che l'audio sia davvero acceso (la musica della presentazione)
const waiters = [];
export function onReady(cb) { if (ready()) cb(); else waiters.push(cb); }
function flush() { if (!ready()) return; while (waiters.length) waiters.shift()(); }
let paintBtn = () => {};

// avvio senza gesto: solo dove il browser dice che è permesso
export function tryAutoplay() {
  if (!AC || !enabled) return;
  let ok = true;
  if (navigator.getAutoplayPolicy) { try { ok = navigator.getAutoplayPolicy('audiocontext') === 'allowed'; } catch { ok = false; } }
  else if (navigator.userActivation) ok = navigator.userActivation.hasBeenActive;
  if (ok) unlock();
}

export function unlock() {
  init();
  if (ctx && ctx.state === 'suspended') ctx.resume().then(flush, () => {});
  else flush();
}
const ready = () => ctx && ctx.state === 'running' && enabled;
// per la musica: il contesto audio e l'uscita generale (dopo l'interruttore)
export function bus() { init(); return ctx && out ? { ctx, out } : null; }
export const isOn = () => enabled;
export const isRunning = () => !!(ctx && ctx.state === 'running');
const powerCbs = new Set();
export function onPower(cb) { powerCbs.add(cb); }

/* ---------- i due ingredienti ---------- */
// collega un nodo al bus asciutto e al riverbero
function send(node, wetAmt = 0.5, dst = dry, wdst = wet) {
  node.connect(dst);
  const g = ctx.createGain(); g.gain.value = wetAmt;
  node.connect(g).connect(wdst);
}
function panner(p) {
  if (!ctx.createStereoPanner) return ctx.createGain();
  const n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); return n;
}
let noiseBuf;
function noise() {
  if (!noiseBuf) {
    // rumore rosa approssimato: più corpo, meno sibilo del rumore bianco
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    }
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  return s;
}

// LA VOCE: f in Hz; dur = coda; a = attacco (tondo, mai uno schiocco); glide = rapporto di glissato (1 = fermo)
function voice(t, f, { dur = 0.6, peak = 0.04, pan = 0, wetAmt = 0.5, a = 0.008, glide = 1, dst, wdst } = {}) {
  const c = CHAR[mood], d = dur * c.tail;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setTargetAtTime(0, t + a, d / 4);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, f * 5); lp.Q.value = 0.3;
  const pn = panner(pan);
  const end = t + a + d * 1.4 + 0.05;
  const mk = (m, amt, decay) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f * m, t);
    if (glide !== 1) o.frequency.exponentialRampToValueAtTime(f * m * glide, t + a + d * 0.6);
    const og = ctx.createGain();
    if (decay) { og.gain.setValueAtTime(amt, t); og.gain.setTargetAtTime(0, t + a, d / decay); } else og.gain.value = amt;
    o.connect(og).connect(g); o.start(t); o.stop(end);
    return o;
  };
  mk(1, 1, 0);
  mk(c.ratio, c.part, 10);
  g.connect(lp).connect(pn);
  send(pn, wetAmt, dst || dry, wdst || wet);
  return g;
}
// IL RESPIRO: rumore in un passa-banda largo che si sposta da f0 a f1, con un inviluppo a campana
function breath(t, { f0 = 400, f1 = 1200, dur = 0.6, peak = 0.04, pan0 = 0, pan1 = pan0, q = 0.7, wetAmt = 0.5, dst, wdst } = {}) {
  const n = noise(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
  const pn = panner(pan0); if (pn.pan && pan1 !== pan0) pn.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, pan1)), t + dur);
  n.connect(bp).connect(lp).connect(g).connect(pn); send(pn, wetAmt, dst || dry, wdst || wet);
  n.start(t); n.stop(t + dur + 0.05);
  return n;
}
// un tocco di feltro: un respiro brevissimo e scuro (al posto dei "tic" digitali)
function felt(t, { f = 900, peak = 0.02, pan = 0, dur = 0.035, wetAmt = 0.15, dst, wdst } = {}) {
  const n = noise(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.value = f;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, dur / 3);
  const pn = panner(pan); n.connect(bp).connect(g).connect(pn); send(pn, wetAmt, dst || dry, wdst || wet);
  n.start(t); n.stop(t + dur + 0.08);
  return n;
}

// scala pentatonica di Re (Re4 = 293,66 Hz): blu dal Re, rosso dal La
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
const D4 = 293.66;
const deg = (k) => { const n = PENTA.length, o = Math.floor(k / n); return D4 * PENTA[((k % n) + n) % n] * 2 ** o; };
const OFF = { blue: 0, red: 3 };
const fq = (theme, k) => deg((OFF[theme] ?? 0) + k);

/* ---------- suoni dei bottoni ---------- */
// sopra la sfera: una nota tenuta, bassa e quieta, che respira piano
export function humStart(theme) {
  if (!ready() || hums[theme]) return;
  const t = ctx.currentTime, f = fq(theme, -5);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + 0.8);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  const trem = ctx.createOscillator(); trem.frequency.value = 0.35;
  const tg = ctx.createGain(); tg.gain.value = 0.006; trem.connect(tg).connect(g.gain);
  const oscs = [[1, 1], [1.5, 0.35], [2, 0.18]].map(([m, amt]) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; o.detune.value = (m - 1) * 3;
    const og = ctx.createGain(); og.gain.value = amt; o.connect(og).connect(lp); o.start(t); return o;
  });
  trem.start(t);
  lp.connect(g); send(g, 0.6);
  hums[theme] = { g, oscs: [...oscs, trem] };
  voice(t + 0.02, fq(theme, 5), { dur: 1.4, peak: 0.022, pan: theme === 'blue' ? -0.3 : 0.3, wetAmt: 0.8, a: 0.02 });
}
export function humStop(theme) {
  const h = hums[theme];
  if (!h || !ctx) return;
  delete hums[theme];
  const t = ctx.currentTime;
  h.g.gain.cancelScheduledValues(t);
  h.g.gain.setValueAtTime(h.g.gain.value, t);
  h.g.gain.linearRampToValueAtTime(0, t + 0.6);
  h.oscs.forEach((o) => o.stop(t + 0.65));
}

// pressione: un tocco di feltro e una nota
export function press(theme = 'blue') {
  if (!ready()) return;
  const t = ctx.currentTime;
  felt(t, { f: 700, peak: 0.03 });
  voice(t + 0.005, fq(theme, 5), { dur: 0.7, peak: 0.05, wetAmt: 0.45 });
}
// rilascio: la stessa nota una quinta sopra, più piano
export function release(theme = 'blue') {
  if (!ready()) return;
  voice(ctx.currentTime, fq(theme, 8), { dur: 0.45, peak: 0.028, wetAmt: 0.5 });
}

// accordo che si apre piano (tre note, attacco lento)
function bloom(theme, t, peak = 0.026, dur = 2.6) {
  [0, 2, 5, 7].forEach((k, i) => voice(t + i * 0.09, fq(theme, k), { dur, peak: peak * (1 - i * 0.15), pan: (i - 1.5) * 0.3, wetAmt: 0.85, a: 0.12 }));
}
// compatibilità: onda (blu) ed esplosione (rosso) dell'intro storica diventano due fioriture
export function waveIn(delay = 0, settleAt = 3.2) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  breath(t, { f0: 260, f1: 900, dur: 2.4, peak: 0.05, pan0: -0.6, pan1: 0.5, wetAmt: 0.7 });
  bloom('blue', t + settleAt * 0.6);
}
export function burst(delay = 0, snapAt = 3.6) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  breath(t, { f0: 1100, f1: 300, dur: 1.6, peak: 0.05, wetAmt: 0.7 });
  bloom('red', t + snapAt * 0.5);
}

// riapertura nell'altro colore: un respiro che scende e la fioritura dell'altro bottone
export function dissolve() {
  if (!ready()) return;
  const t = ctx.currentTime;
  breath(t, { f0: 1400, f1: 380, dur: 1.1, peak: 0.045, pan0: 0.5, pan1: -0.5, wetAmt: 0.7 });
}

// "Entra": la linea si spezza in due e nascono i bottoni. Due note che si separano nello stereo.
export function open() {
  if (!ctx || !enabled) return;
  const play = () => {
    const t = ctx.currentTime + 0.02;
    breath(t, { f0: 300, f1: 1100, dur: 1.3, peak: 0.035, wetAmt: 0.7 });
    voice(t + 0.35, fq('blue', 0), { dur: 2, peak: 0.04, pan: -0.55, wetAmt: 0.8, a: 0.04, glide: 0.995 });
    voice(t + 0.47, fq('red', 0), { dur: 2, peak: 0.034, pan: 0.55, wetAmt: 0.8, a: 0.04, glide: 1.005 });
  };
  if (ctx.state === 'running') play(); else ctx.resume().then(play).catch(() => {});
}

// microinterazione minima
export function tick() {
  if (!ready()) return;
  voice(ctx.currentTime, deg(10), { dur: 0.12, peak: 0.016, wetAmt: 0.3, a: 0.003 });
}

/* ---------- micro suoni del sito ---------- */
let lastHover = 0;
// passaggio sopra link e bottoni: appena un soffio, quasi un'idea
export function hover() {
  if (!ready()) return;
  const now = performance.now(); if (now - lastHover < 90) return; lastHover = now;
  voice(ctx.currentTime, deg(12 + ((Math.random() * 3) | 0)), { dur: 0.1, peak: 0.006, pan: (Math.random() - 0.5) * 0.4, wetAmt: 0.5, a: 0.006 });
}
// click: tocco di feltro e una nota media
export function click() {
  if (!ready()) return;
  const t = ctx.currentTime;
  felt(t, { f: 800, peak: 0.025 });
  voice(t + 0.004, deg(7), { dur: 0.32, peak: 0.032, wetAmt: 0.35, a: 0.004 });
}
// glitch dei volti a riposo: due note altissime e brevissime, quasi impercettibili
export function glitch(p = 0) {
  if (!ready()) return;
  const t = ctx.currentTime;
  voice(t, deg(13), { dur: 0.08, peak: 0.007, pan: p - 0.2, wetAmt: 0.6, a: 0.003 });
  voice(t + 0.07, deg(12), { dur: 0.1, peak: 0.006, pan: p + 0.2, wetAmt: 0.6, a: 0.003 });
}
// soffio che attraversa lo stereo (cambi di quadro, card)
export function whoosh(p0 = -0.6, p1 = 0.6, peak = 0.09, dur = 0.7) {
  if (!ready()) return;
  breath(ctx.currentTime, { f0: 320, f1: 1100, dur: dur * 1.1, peak: peak * 0.4, pan0: p0, pan1: p1, wetAmt: 0.55 });
}
// nota singola della scala (k = gradino), per tappe, voci di elenco
export function note(k = 0, peak = 0.04, p = 0, theme = 'blue') {
  if (!ready()) return;
  voice(ctx.currentTime, fq(theme, 5 + k), { dur: 0.7, peak: peak * 0.8, pan: p, wetAmt: 0.6 });
}
// lettera che si posa
export function letter() {
  if (!ready()) return;
  felt(ctx.currentTime, { f: 1000 + Math.random() * 500, peak: 0.008, pan: (Math.random() - 0.5) * 0.6 });
}
// rotazione dei busti (non più usata dalla hero): granelli morbidi
export function grain(who, speed) {
  if (!ready()) return;
  felt(ctx.currentTime, { f: 600 + speed * 600, peak: 0.006 + speed * 0.01, pan: who ? 0.5 : -0.5 });
}
export function grab(who) {
  if (!ready()) return;
  voice(ctx.currentTime, fq(who ? 'red' : 'blue', 3), { dur: 0.3, peak: 0.03, pan: who ? 0.5 : -0.5 });
}
export function fling(who, speed) {
  if (!ready() || speed < 0.15) return;
  whoosh(who ? 0.2 : -0.2, who ? 0.8 : -0.8, 0.04 + speed * 0.05, 0.5);
}
// passaggio dalla hero al resto del sito: un respiro che sale lento
export function warp() {
  if (!ready()) return;
  const t = ctx.currentTime;
  breath(t, { f0: 220, f1: 1300, dur: 1.4, peak: 0.05, wetAmt: 0.6 });
  voice(t + 0.2, deg(-5), { dur: 1.6, peak: 0.03, wetAmt: 0.6, a: 0.5, glide: 2 });
}
// nascono i due bottoni: una fioritura lenta, senza colpi
export function flash(theme = 'blue') {
  if (!ready()) return;
  bloom(theme, ctx.currentTime, 0.022, 2.2);
}
// schede "About" e pulsanti del metodo: tre note che salgono (apre) o una che scende (chiude)
export function chime(theme = 'blue', on = true) {
  if (!ready()) return;
  const t = ctx.currentTime, p = theme === 'blue' ? -0.3 : 0.3;
  if (on) [5, 7, 9].forEach((k, i) => voice(t + i * 0.06, fq(theme, k), { dur: 0.9, peak: 0.026 - i * 0.004, pan: p, wetAmt: 0.75 }));
  else voice(t, fq(theme, 4), { dur: 0.35, peak: 0.022, pan: p, wetAmt: 0.5 });
}
// i due insieme: le due scale si intrecciano
export function merge() {
  if (!ready()) return;
  const t = ctx.currentTime + 0.1;
  [0, 2, 4, 5, 7, 9].forEach((k, i) => voice(t + i * 0.07, fq(i % 2 ? 'red' : 'blue', k), { dur: 1.6, peak: 0.022, pan: i % 2 ? 0.4 : -0.4, wetAmt: 0.85, a: 0.02 }));
}
// galleria: la card si apre, due note che si allontanano di poco
export function stretch(k = 0) {
  if (!ready()) return;
  const t = ctx.currentTime;
  voice(t, deg(5 + (k % 5)), { dur: 0.6, peak: 0.024, pan: -0.5, wetAmt: 0.6, a: 0.02, glide: 0.98 });
  voice(t + 0.05, deg(8 + (k % 5)), { dur: 0.6, peak: 0.018, pan: 0.5, wetAmt: 0.6, a: 0.02, glide: 1.02 });
  breath(t, { f0: 400, f1: 900, dur: 0.5, peak: 0.018, wetAmt: 0.5 });
}

/* ---------- interruttore ---------- */
// btn: il bottone in alto (apre il mixer con onOpen); power: il tasto di accensione dentro il mixer
export function setEnabled(v) {
  enabled = v;
  try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* storage non disponibile */ }
  unlock();
  if (out) out.gain.setTargetAtTime(enabled ? LEVEL : 0, ctx.currentTime, 0.08);
  if (!enabled) Object.keys(hums).forEach(humStop);
  else flush();
  paintBtn();
  powerCbs.forEach((f) => f(enabled));
  tick();
}
export function setupToggle(btn, { onOpen } = {}) {
  if (!btn || !AC) { if (btn) btn.hidden = true; return; }
  // "Turn sound on": acceso nelle preferenze ma ancora bloccato dal browser
  const paint = paintBtn = () => {
    const waiting = enabled && !(ctx && ctx.state === 'running');
    if (!onOpen) btn.setAttribute('aria-pressed', String(enabled && !waiting));
    btn.classList.toggle('is-on', enabled && !waiting);
    btn.classList.toggle('is-waiting', waiting);
    const T = (s) => (window.I18N ? window.I18N.t(s) : s);
    btn.querySelector('.js-sound-label').textContent = T(waiting ? 'Turn sound on' : enabled ? 'Sound on' : 'Sound off');
  };
  paint();
  btn.addEventListener('click', () => {
    if (enabled && !(ctx && ctx.state === 'running')) { unlock(); if (onOpen) onOpen(); return; }
    if (onOpen) { unlock(); onOpen(); return; }
    setEnabled(!enabled);
  });
  // il primo gesto in qualsiasi punto sblocca l'audio
  const evs = ['pointerdown', 'keydown', 'touchend', 'click'];
  const first = () => { unlock(); if (ctx && ctx.state === 'running') evs.forEach((ev) => window.removeEventListener(ev, first, true)); };
  evs.forEach((ev) => window.addEventListener(ev, first, true));
}

/* ---------- suono della presentazione ---------- */
// Accompagna la lettura senza riempirla: le lettere sono tocchi di feltro appena udibili, ogni parola completa è una
// nota della scala che sale frase dopo frase, sotto un battito lento a due note. In chiusura una fioritura.
// Gli eventi arrivano da main.js (T.events: tempi, tipo, posizione), così suono e testo restano allineati.
// Tutto passa da un bus dedicato che "Skip intro" spegne di colpo.
export function presentation(theme, T) {
  if (!ready()) return { idle: true, stop() {} };
  const now = ctx.currentTime;
  const t0 = now + 0.05 - (T.from || 0);
  // i suoni già passati (audio sbloccato in ritardo) si saltano
  const live = (t, dur) => t + dur >= now + 0.05 && !(t < now - 0.02 && dur < 1);
  // due bus (asciutto e riverbero) con un solo volume: "Skip intro" li chiude insieme, anche le note già in calendario
  const bDry = ctx.createGain(); const bWet = ctx.createGain();
  const bus = { gains: [bDry, bWet] };
  bDry.connect(dry); bWet.connect(wet);
  const at = (s) => Math.max(now, t0 + s);
  const nodes = [];
  const o = { dst: bDry, wdst: bWet };
  const V = (s, f, opt) => { if (live(t0 + s, opt.dur || 0.5)) voice(at(s), f, { ...opt, ...o }); };
  const F = (s, opt) => { if (live(t0 + s, 0.05)) nodes.push(felt(at(s), { ...opt, ...o })); };
  const B = (s, opt) => { if (live(t0 + s, opt.dur || 0.5)) nodes.push(breath(at(s), { ...opt, ...o })); };
  const f = (k) => fq(theme, k);

  (T.events || []).forEach((e) => {
    if (e.kind === 'key') F(e.t, { f: 900 + e.r * 500, peak: e.big ? 0.012 : 0.009, pan: e.pan });
    else if (e.kind === 'del') F(e.t, { f: 650 + e.r * 200, peak: 0.008, pan: e.pan });
    else if (e.kind === 'glitch') { if (e.r > 0.7) V(e.t, f(12), { dur: 0.06, peak: 0.006, pan: e.pan, a: 0.003 }); }
    else if (e.kind === 'shatter') {
      // si frantuma: un respiro che scende e una pioggia di note altissime e lievi
      B(e.t, { f0: 1500, f1: 320, dur: 1.2, peak: 0.05, wetAmt: 0.7 });
      V(e.t, f(-5), { dur: 1.4, peak: 0.04, a: 0.01 });
      for (let k = 0; k < 9; k++) V(e.t + 0.05 + Math.pow(Math.random(), 1.4) * 0.9, f(10 + ((Math.random() * 5) | 0)), { dur: 0.5, peak: 0.008, pan: (Math.random() - 0.5) * 1.6, wetAmt: 0.8, a: 0.004 });
    }
    else if (e.kind === 'stream') {
      for (let k = 0; k < 6; k++) { const u = k / 6; V(e.t + u * e.dur, f(7 + k), { dur: 0.4, peak: 0.009, pan: e.pan * (0.4 + u * 0.6), wetAmt: 0.8, a: 0.005 }); }
    }
    else if (e.kind === 'move') {
      // traslazione: un respiro che attraversa lo stereo e una nota che sale con lui
      B(e.t, { f0: 300, f1: 1200, dur: e.dur + 0.2, peak: 0.035, pan0: e.pan, pan1: e.to, wetAmt: 0.6 });
      V(e.t, f(e.k * 2), { dur: e.dur + 0.6, peak: 0.022, pan: (e.pan + e.to) / 2, wetAmt: 0.7, a: 0.15, glide: 1.5 });
    }
    else if (e.kind === 'welcome') { [5, 7, 9].forEach((k, i) => V(e.t + i * 0.12, f(k), { dur: 1.8, peak: 0.03 - i * 0.006, pan: (i - 1) * 0.3, wetAmt: 0.85, a: 0.02 })); }
    else if (e.kind === 'word') V(e.t, f(e.k), { dur: 0.6, peak: 0.028, pan: e.pan * 0.6, wetAmt: 0.6 });
    else if (e.kind === 'name') V(e.t, f(e.k), { dur: 0.8, peak: 0.026, pan: e.pan, wetAmt: 0.7 });
    // 'glyph' e 'out' restano muti: erano il fruscio di fondo che stancava
  });

  // battito lento: due note gravi che si alternano, entrano e escono con le tre voci di main.js
  const L = T.layers || [];
  const layer = (span, every, fn) => { if (!span) return; let k = 0; for (let s = span[0]; s < span[1]; s += every, k++) fn(Math.round(s * 2) / 2 + 0.25, k); };
  layer(L[0], 2, (s) => V(s, f(-5), { dur: 0.9, peak: 0.02, pan: -0.2, wetAmt: 0.6, a: 0.02 }));
  layer(L[1], 3, (s) => V(s, f(-3), { dur: 0.9, peak: 0.014, pan: 0.3, wetAmt: 0.7, a: 0.02 }));
  layer(L[2], 4, (s) => V(s, f(2), { dur: 1.2, peak: 0.01, pan: 0, wetAmt: 0.85, a: 0.06 }));

  if (T.final != null) { [0, 2, 5].forEach((k, i) => V(T.final + i * 0.14, f(k), { dur: 2.6, peak: 0.028 - i * 0.005, pan: (i - 1) * 0.3, wetAmt: 0.9, a: 0.05 })); }
  return {
    stop() {
      const t = ctx.currentTime;
      bus.gains.forEach((g) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.4); });
      // le voci restano collegate al bus (ormai muto) e si spengono da sole
      setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch { /* già fermo */ } }); bDry.disconnect(); bWet.disconnect(); }, 600);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Mondi paralleli (world.js): click and hold, ricordi                 */
/* ------------------------------------------------------------------ */
// carica dell'anello: una nota che sale di un'ottava e tocchi sempre più fitti, tutto morbido
export function holdStart(theme = 'blue') {
  if (!ready()) return { stop() {} };
  const t = ctx.currentTime, f = fq(theme, 0);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.04, t + 1.0);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(2400, t + 1.1);
  lp.connect(g); send(g, 0.6);
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + 1.1);
  const o2 = ctx.createOscillator(); o2.type = 'sine';
  o2.frequency.setValueAtTime(f * 1.5, t); o2.frequency.exponentialRampToValueAtTime(f * 3, t + 1.1);
  const g2 = ctx.createGain(); g2.gain.value = 0.3;
  o.connect(lp); o2.connect(g2).connect(lp);
  o.start(t); o2.start(t);
  const taps = [];
  for (let k = 0; k < 8; k++) { const u = k / 8; taps.push(felt(t + Math.pow(u, 0.75) * 1.05, { f: 700 + u * 600, peak: 0.008 + u * 0.008, pan: (Math.random() - 0.5) * 0.6 })); }
  return {
    // done = la carica è arrivata in fondo: la nota si lascia andare, non viene tagliata
    stop(done = false) {
      const n = ctx.currentTime;
      g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n);
      g.gain.linearRampToValueAtTime(0, n + (done ? 0.7 : 0.25));
      if (!done) { o.frequency.cancelScheduledValues(n); o.frequency.setValueAtTime(o.frequency.value, n); o.frequency.exponentialRampToValueAtTime(f * 0.8, n + 0.25); }
      [o, o2].forEach((x) => x.stop(n + 0.75));
      taps.forEach((x) => { try { x.stop(n + 0.01); } catch { /* già fermo */ } });
      if (done) voice(n, fq(theme, 10), { dur: 1.6, peak: 0.024, wetAmt: 0.9, a: 0.02 });
    },
  };
}

// i ricordi: un tappeto caldo e lontano (tre note con l'oscillazione di un nastro), un velo d'aria; a ogni immagine
// un respiro breve, come una pagina che gira, e a volte una nota che cala appena. Alla chiusura il nastro rallenta.
export function memOpen(theme = 'blue', withMusic = false) {
  if (!ready()) return { cut() {}, stop() {} };
  const t = ctx.currentTime, f = fq(theme, -5);
  const master = ctx.createGain(); master.gain.setValueAtTime(0, t); master.gain.linearRampToValueAtTime(1, t + 0.9);
  send(master, 0.7);
  breath(t, { f0: 300, f1: 1000, dur: 1.1, peak: 0.04, wetAmt: 0.7 });
  // velo d'aria quieto e scuro
  const air = noise(); const alp = ctx.createBiquadFilter(); alp.type = 'lowpass'; alp.frequency.value = 900;
  const ag = ctx.createGain(); ag.gain.value = 0.012;
  air.connect(alp).connect(ag).connect(master); air.start(t);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.3;
  lp.connect(master);
  const oscs = [], lfos = [];
  (withMusic ? [] : [[1, 0.035], [1.5, 0.022], [2.5, 0.01]]).forEach(([m, peak], k) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
    const wow = ctx.createOscillator(); wow.frequency.value = 0.3 + k * 0.11; const wg = ctx.createGain(); wg.gain.value = 9;
    wow.connect(wg).connect(o.detune);
    const og = ctx.createGain(); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(peak, t + 1.4 + k * 0.4);
    o.connect(og).connect(lp);
    o.start(t); wow.start(t);
    oscs.push(o); lfos.push(wow);
  });
  return {
    cut() {
      const n = ctx.currentTime;
      breath(n, { f0: 500, f1: 1200, dur: 0.28, peak: 0.022, pan0: (Math.random() - 0.5) * 0.8, wetAmt: 0.5, dst: master, wdst: master });
      if (!withMusic && Math.random() < 0.5) voice(n + 0.04, fq(theme, 5 + ((Math.random() * 5) | 0)), { dur: 0.9, peak: 0.02, wetAmt: 0.8, a: 0.03, glide: 0.985 });
    },
    stop() {
      const n = ctx.currentTime;
      master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value, n);
      master.gain.linearRampToValueAtTime(0, n + 0.9);
      oscs.forEach((o) => { o.frequency.setValueAtTime(o.frequency.value, n); o.frequency.exponentialRampToValueAtTime(o.frequency.value * 0.5, n + 0.8); o.stop(n + 0.95); });
      lfos.forEach((o) => o.stop(n + 0.95)); air.stop(n + 0.95);
      breath(n, { f0: 1100, f1: 280, dur: 0.8, peak: 0.03, wetAmt: 0.6 });
    },
  };
}

// cambio di quadro (manifesto, categorie, tappe): un respiro breve nel verso dello scroll e una nota
export function change(k = 0, dir = 1, theme = 'blue') {
  if (!ready()) return;
  const t = ctx.currentTime;
  breath(t, { f0: dir > 0 ? 420 : 1000, f1: dir > 0 ? 1000 : 420, dur: 0.3, peak: 0.018, wetAmt: 0.4 });
  voice(t + 0.03, fq(theme === 'red' ? 'red' : 'blue', 5 + (((k % 5) + 5) % 5)), { dur: 0.6, peak: 0.026, pan: dir > 0 ? 0.15 : -0.15, wetAmt: 0.6 });
}
