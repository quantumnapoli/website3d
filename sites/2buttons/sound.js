// 2Buttons — suoni sintetizzati con Web Audio: nessun file da scaricare.
// La musica prova a partire da sola. Quasi tutti i browser però sbloccano l'audio solo dopo un gesto
// (click, tap, tasto): in quel caso parte al primo gesto, e la presentazione riprende dal punto in cui è arrivata.
// Catena: sorgenti → bus asciutto + riverbero generato → compressore → uscita.
// Il bottone .js-sound accende e spegne tutto (scelta ricordata).

const AC = window.AudioContext || window.webkitAudioContext;
const KEY = '2buttons-sound';
let ctx = null, out = null, dry = null, wet = null;
let enabled = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const hums = {};

// riverbero: risposta all'impulso generata (rumore stereo che decade)
function impulse(seconds = 2.8, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function init() {
  if (ctx || !AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.25;
  out = ctx.createGain(); out.gain.value = enabled ? 0.9 : 0;
  dry = ctx.createGain(); dry.gain.value = 1;
  const verb = ctx.createConvolver(); verb.buffer = impulse();
  wet = ctx.createGain(); wet.gain.value = 0.42;
  dry.connect(comp); wet.connect(verb).connect(comp); comp.connect(out).connect(ctx.destination);
  ctx.onstatechange = () => { flush(); paintBtn(); };
}

// chi aspetta che l'audio sia davvero acceso (la musica della presentazione)
const waiters = [];
export function onReady(cb) { if (ready()) cb(); else waiters.push(cb); }
function flush() { if (!ready()) return; while (waiters.length) waiters.shift()(); }
let paintBtn = () => {};

// avvio senza gesto: solo dove il browser dice che è permesso (altrimenti si aspetta il primo gesto,
// senza creare un AudioContext che resterebbe bloccato)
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

// collega un nodo al bus asciutto e al riverbero
function send(node, wetAmt = 0.5) {
  node.connect(dry);
  const g = ctx.createGain(); g.gain.value = wetAmt;
  node.connect(g).connect(wet);
}

let noiseBuf;
function noise(dur) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = dur > 2;
  return s;
}
function env(g, t, a, peak, hold, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
}
function tone(type, f0, f1, t, dur, peak, wetAmt = 0.4, a = 0.005) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); env(g, t, a, peak, 0, dur);
  o.connect(g); send(g, wetAmt);
  o.start(t); o.stop(t + a + dur + 0.05);
}

// timbro di ciascun bottone: il blu più basso e scuro, il rosso più alto e caldo
const VOICE = {
  blue: { root: 110, chord: [220, 277.18, 329.63, 440], bright: 1320 },
  red: { root: 130.81, chord: [196, 246.94, 293.66, 392], bright: 1568 },
};

/* ---------- suoni dei bottoni ---------- */

// ronzio vivo mentre il puntatore è sopra la sfera
export function humStart(theme) {
  if (!ready() || hums[theme]) return;
  const v = VOICE[theme], t = ctx.currentTime;
  const g = ctx.createGain(); g.gain.value = 0.0001;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 6;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.7;
  const lfoG = ctx.createGain(); lfoG.gain.value = 380;
  lfo.connect(lfoG).connect(lp.frequency);
  const oscs = [[v.root, 'sawtooth', 0], [v.root * 1.5, 'triangle', 4], [v.root * 2, 'sine', -3]].map(([f, type, det]) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det;
    o.connect(lp); o.start(t); return o;
  });
  lfo.start(t);
  lp.connect(g); send(g, 0.6);
  g.gain.exponentialRampToValueAtTime(0.05, t + 0.45);
  hums[theme] = { g, oscs: [...oscs, lfo] };
  // scintilla d'ingresso
  tone('sine', v.bright, v.bright, t, 0.9, 0.05, 0.9);
  tone('sine', v.bright * 1.5, v.bright * 1.5, t + 0.06, 0.7, 0.025, 0.9);
}
export function humStop(theme) {
  const h = hums[theme];
  if (!h || !ctx) return;
  delete hums[theme];
  const t = ctx.currentTime;
  h.g.gain.cancelScheduledValues(t);
  h.g.gain.setValueAtTime(Math.max(0.0001, h.g.gain.value), t);
  h.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  h.oscs.forEach((o) => o.stop(t + 0.55));
}

// pressione: un tic digitale e una nota breve, pura (niente colpi)
export function press(theme) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const n = noise(0.05); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5; bp.frequency.value = 4200;
  const g = ctx.createGain(); env(g, t, 0.0008, 0.09, 0, 0.012);
  n.connect(bp).connect(g); send(g, 0.15); n.start(t); n.stop(t + 0.06);
  tone('sine', VOICE[theme].chord[0] * 2, VOICE[theme].chord[0] * 2, t + 0.01, 0.35, 0.05, 0.6, 0.002);
}
// rilascio senza click: piccolo rimbalzo verso l'alto
export function release(theme) {
  if (!ready()) return;
  const t = ctx.currentTime;
  tone('sine', theme === 'blue' ? 330 : 392, theme === 'blue' ? 660 : 784, t, 0.18, 0.08, 0.5);
}

// accordo che si apre quando i volti sono composti
function pad(theme, t, dur = 4.5, peak = 0.045) {
  VOICE[theme].chord.forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i - 1.5) * 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 1.2 + i * 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); send(g, 0.8); o.start(t); o.stop(t + dur + 0.1);
  });
}

// BLU: onda — rumore che scorre in un filtro che sale, come una corrente che arriva, poi l'accordo
export function waveIn(delay = 0, settleAt = 3.2) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  const n = noise(4); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(180, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 1.6); bp.frequency.exponentialRampToValueAtTime(600, t + 3.2);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.38, t + 1.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
  if (pan) { pan.pan.setValueAtTime(-0.9, t); pan.pan.linearRampToValueAtTime(0.6, t + 3); n.connect(bp).connect(pan).connect(g); } else n.connect(bp).connect(g);
  send(g, 0.6); n.start(t); n.stop(t + 3.6);
  tone('sine', 110, 440, t + 0.2, 2.2, 0.05, 0.7, 0.8);
  pad('blue', t + settleAt);
}

// ROSSO: esplosione — boato con sub che crolla, poi l'implosione che risucchia e lo schiocco finale
export function burst(delay = 0, snapAt = 3.6) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  // boato
  const n = noise(2); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(7000, t); lp.frequency.exponentialRampToValueAtTime(160, t + 1.3);
  const g = ctx.createGain(); env(g, t, 0.004, 0.7, 0.02, 1.4);
  n.connect(lp).connect(g); send(g, 0.55); n.start(t); n.stop(t + 1.6);
  tone('sine', 95, 26, t, 1.4, 0.75, 0.2);
  // implosione: rumore che cresce e si stringe verso l'alto
  const t2 = t + snapAt - 1.6;
  const n2 = noise(2); const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 2.5;
  hp.frequency.setValueAtTime(300, t2); hp.frequency.exponentialRampToValueAtTime(5200, t2 + 1.6);
  const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t2); g2.gain.exponentialRampToValueAtTime(0.32, t2 + 1.58); g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 1.66);
  n2.connect(hp).connect(g2); send(g2, 0.4); n2.start(t2); n2.stop(t2 + 1.7);
  // schiocco quando i volti si chiudono
  const ts = t + snapAt;
  tone('sine', 1568, 1568, ts, 0.9, 0.09, 0.9);
  tone('sine', 196, 98, ts, 0.5, 0.35, 0.3);
  pad('red', ts);
}

// dispersione quando si riapre il sito nell'altro modo
export function dissolve() {
  if (!ready()) return;
  const t = ctx.currentTime;
  const n = noise(2); const hp = ctx.createBiquadFilter(); hp.type = 'highpass';
  hp.frequency.setValueAtTime(400, t); hp.frequency.exponentialRampToValueAtTime(6000, t + 1.2);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  n.connect(hp).connect(g); send(g, 0.7); n.start(t); n.stop(t + 1.4);
}

// "Entra": la linea si spezza in due e nascono i bottoni. Due note (blu e rosso) che si aprono
// a ventaglio, con un soffio che sale. Aspetta che il contesto audio sia davvero acceso.
export function open() {
  if (!ctx || !enabled) return;
  const play = () => {
    const t = ctx.currentTime + 0.02;
    const n = noise(2); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 1.1);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    n.connect(bp).connect(g); send(g, 0.6); n.start(t); n.stop(t + 1.6);
    // le due voci si separano: il blu scende, il rosso sale
    const pan = (v) => { const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pn) pn.pan.value = v; return pn; };
    [[VOICE.blue.chord[1], VOICE.blue.chord[0], -0.6], [VOICE.red.chord[1], VOICE.red.chord[3], 0.6]].forEach(([f0, f1, pv], i) => {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(f0, t + 0.35); o.frequency.exponentialRampToValueAtTime(f1, t + 1.6);
      const og = ctx.createGain(); env(og, t + 0.35 + i * 0.06, 0.08, 0.07, 0.5, 1.6);
      const pn = pan(pv);
      if (pn) { o.connect(og).connect(pn); send(pn, 0.55); } else { o.connect(og); send(og, 0.55); }
      o.start(t + 0.3); o.stop(t + 2.6);
    });
  };
  if (ctx.state === 'running') play(); else ctx.resume().then(play).catch(() => {});
}

// tick leggero per microinterazioni (link, bottoni secondari)
export function tick() {
  if (!ready()) return;
  tone('sine', 2200, 1800, ctx.currentTime, 0.05, 0.04, 0.3);
}

/* ---------- micro suoni del sito ---------- */
// scala pentatonica su cui suonano tutte le note brevi: qualunque combinazione resta intonata
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4];
let lastHover = 0;
function panner(p) {
  if (!ctx.createStereoPanner) return ctx.createGain();
  const n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); return n;
}
function blip(t, f, dur, peak, p = 0, type = 'sine', wetAmt = 0.45) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
  const g = ctx.createGain(); env(g, t, 0.002, peak, 0, dur);
  const pn = panner(p); o.connect(g).connect(pn); send(pn, wetAmt);
  o.start(t); o.stop(t + dur + 0.05);
}
function hiss(t, f0, f1, dur, peak, p = 0, q = 1.2, wetAmt = 0.5, a = 0.002) {
  const n = noise(dur + 0.1); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
  bp.frequency.setValueAtTime(f0, t); if (f1 !== f0) bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); env(g, t, a, peak, 0, dur);
  const pn = panner(p); n.connect(bp).connect(g).connect(pn); send(pn, wetAmt);
  n.start(t); n.stop(t + dur + 0.15);
}
// passaggio sopra link, card e bottoni: un graffio di luce appena udibile
export function hover() {
  if (!ready()) return;
  const now = performance.now(); if (now - lastHover < 45) return; lastHover = now;
  const t = ctx.currentTime;
  blip(t, 2600 + Math.random() * 500, 0.04, 0.016, (Math.random() - 0.5) * 0.4, 'sine', 0.3);
}
// click su link e bottoni: tocco morbido + scatto
export function click() {
  if (!ready()) return;
  const t = ctx.currentTime;
  blip(t, 880, 0.08, 0.05, 0, 'triangle', 0.3);
  tone('sine', 210, 90, t, 0.12, 0.12, 0.1);
  hiss(t, 5000, 5000, 0.02, 0.05, 0, 0.8, 0.1);
}
// soffio che attraversa lo stereo (cambi di quadro, territori, card)
export function whoosh(p0 = -0.6, p1 = 0.6, peak = 0.09, dur = 0.7) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const n = noise(dur + 0.1); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.55); bp.frequency.exponentialRampToValueAtTime(700, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const pn = panner(p0); if (pn.pan) pn.pan.linearRampToValueAtTime(p1, t + dur);
  n.connect(bp).connect(g).connect(pn); send(pn, 0.55); n.start(t); n.stop(t + dur + 0.1);
}
// nota singola della scala (k = gradino), per tappe, voci di elenco, lettere
export function note(k = 0, peak = 0.04, p = 0, theme = 'blue') {
  if (!ready()) return;
  const f = VOICE[theme].chord[0] * 2 * PENTA[((k % PENTA.length) + PENTA.length) % PENTA.length];
  const t = ctx.currentTime;
  blip(t, f, 0.5, peak, p, 'sine', 0.7);
  blip(t, f * 2, 0.25, peak * 0.3, p, 'triangle', 0.7);
}
// lettera che cade al suo posto
export function letter() {
  if (!ready()) return;
  const t = ctx.currentTime;
  blip(t, 1800 + Math.random() * 1600, 0.03, 0.02, (Math.random() - 0.5) * 0.8, 'triangle', 0.25);
}
// rotazione dei busti: granelli che seguono la velocità della mano
export function grain(who, speed) {
  if (!ready()) return;
  const t = ctx.currentTime;
  blip(t, 700 + who * 260 + speed * 900, 0.025, 0.018 + speed * 0.03, who ? 0.5 : -0.5, 'triangle', 0.2);
}
export function grab(who) {
  if (!ready()) return;
  const t = ctx.currentTime;
  tone('sine', who ? 260 : 220, who ? 150 : 120, t, 0.12, 0.08, 0.15);
  hiss(t, 3000, 3000, 0.02, 0.03, who ? 0.5 : -0.5, 1, 0.2);
}
export function fling(who, speed) {
  if (!ready() || speed < 0.15) return;
  whoosh(who ? 0.2 : -0.2, who ? 0.8 : -0.8, 0.03 + speed * 0.06, 0.5);
}
// hero: i busti si sciolgono e la polvere vola contro lo schermo; lampo; nascono i bottoni
export function warp() {
  if (!ready()) return;
  const t = ctx.currentTime;
  hiss(t, 200, 6000, 1.1, 0.14, 0, 1.6, 0.5, 0.6);
  tone('sine', 60, 220, t, 1.1, 0.12, 0.2, 0.5);
}
export function flash(theme = 'blue') {
  if (!ready()) return;
  const t = ctx.currentTime, v = VOICE[theme];
  tone('sine', 90, 40, t, 0.7, 0.4, 0.2);
  hiss(t, 8000, 1200, 1.2, 0.12, 0, 0.7, 0.8);
  [1, 1.5, 2].forEach((m, i) => blip(t + 0.15 + i * 0.07, v.bright * m, 1.2, 0.03, (i - 1) * 0.6, 'sine', 0.9));
}
// pulsanti del metodo: accesi da soli e insieme
export function chime(theme, on) {
  if (!ready()) return;
  const t = ctx.currentTime, v = VOICE[theme];
  if (on) { v.chord.forEach((f, i) => blip(t + i * 0.05, f * 2, 0.9, 0.04, theme === 'blue' ? -0.4 : 0.4, i % 2 ? 'triangle' : 'sine', 0.8)); }
  else blip(t, v.chord[1], 0.3, 0.05, 0, 'triangle', 0.4);
}
export function merge() {
  if (!ready()) return;
  const t = ctx.currentTime + 0.12;
  [...VOICE.blue.chord, ...VOICE.red.chord].forEach((f, i) => blip(t + i * 0.045, f * (i < 4 ? 2 : 3), 2.2, 0.03, i < 4 ? -0.6 + i * 0.1 : 0.3 + (i - 4) * 0.1, 'sine', 0.9));
  tone('sine', 70, 140, t, 0.8, 0.18, 0.2);
  hiss(t, 1200, 7000, 1, 0.06, 0, 1, 0.8);
}
// portfolio: i due bottoni tirano gli angoli, la card si apre
export function stretch(k = 0) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const f = 330 * PENTA[k % 6];
  [[f, f * 0.75, -0.6], [f * 1.5, f * 2, 0.6]].forEach(([a, b, p]) => {
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + 0.45);
    const g = ctx.createGain(); env(g, t, 0.01, 0.035, 0.1, 0.6);
    const pn = panner(p); o.connect(g).connect(pn); send(pn, 0.6); o.start(t); o.stop(t + 0.8);
  });
  hiss(t, 600, 3200, 0.45, 0.04, 0, 1.2, 0.6, 0.15);
}

/* ---------- interruttore ---------- */
export function setupToggle(btn) {
  if (!btn || !AC) { if (btn) btn.hidden = true; return; }
  // "Attiva il suono": acceso nelle preferenze ma ancora bloccato dal browser
  const paint = paintBtn = () => {
    const waiting = enabled && !(ctx && ctx.state === 'running');
    btn.setAttribute('aria-pressed', String(enabled && !waiting));
    btn.classList.toggle('is-on', enabled && !waiting);
    btn.classList.toggle('is-waiting', waiting);
    btn.querySelector('.js-sound-label').textContent = waiting ? 'Turn sound on' : enabled ? 'Sound on' : 'Sound off';
  };
  paint();
  btn.addEventListener('click', () => {
    // se aspettava il primo gesto, il click accende e basta
    if (enabled && !(ctx && ctx.state === 'running')) { unlock(); return; }
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* storage non disponibile */ }
    unlock();
    if (out) out.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.08);
    if (!enabled) Object.keys(hums).forEach(humStop);
    else flush();
    paint();
    tick();
  });
  // il primo gesto in qualsiasi punto sblocca l'audio
  const evs = ['pointerdown', 'keydown', 'touchend', 'click'];
  const first = () => { unlock(); if (ctx && ctx.state === 'running') evs.forEach((ev) => window.removeEventListener(ev, first, true)); };
  evs.forEach((ev) => window.addEventListener(ev, first, true));
}

/* ---------- suono della presentazione: lettura digitale ---------- */
// Niente musica a tempo: solo suoni singoli che accompagnano la lettura.
// - ogni lettera che compare: un tic digitale brevissimo (rumore filtrato), nello stereo dove sta la lettera
// - ogni parola completa: una nota pura, presa da una scala, che sale frase dopo frase
// - sotto, tre voci in levare che entrano una alla volta e si compongono (ogni 1, 1,5 e 2 s: si incastrano e non
//   tornano mai uguali), poi escono in ordine inverso
// - in chiusura due note pure che si aprono
// Gli eventi arrivano da main.js (T.events: tempi, tipo, posizione), così suono e testo restano allineati.
// Tutto passa da un bus dedicato che "Skip intro" spegne di colpo.
export function presentation(theme, T) {
  if (!ready()) return { idle: true, stop() {} };
  const v = VOICE[theme];
  // T.from: secondi già passati (audio sbloccato in ritardo): i suoni già passati si saltano, quelli lunghi si accorciano
  const now = ctx.currentTime;
  const t0 = now + 0.05 - (T.from || 0);
  const fit = (t, dur) => (t + dur < now + 0.05 || (t < now - 0.02 && dur < 1) ? null : t < now ? [now, t + dur - now] : [t, dur]);
  const bus = ctx.createGain(); bus.gain.value = 1;
  const bDry = ctx.createGain(); const bWet = ctx.createGain();
  bus.connect(bDry).connect(dry); bus.connect(bWet).connect(wet);
  const at = (s) => t0 + s;
  const nodes = [];
  const toBus = (node, wetAmt = 0.3) => {
    const d = ctx.createGain(); d.gain.value = 1 - wetAmt * 0.5; node.connect(d).connect(bDry);
    const w = ctx.createGain(); w.gain.value = wetAmt; node.connect(w).connect(bWet);
  };
  // nota pura breve (o lunga), con la sua posizione nello stereo
  const ping = (t, f, dur, peak, p = 0, type = 'sine', wetAmt = 0.5, a = 0.002) => {
    { const ft = fit(t, dur); if (!ft) return; [t, dur] = ft; }
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const g = ctx.createGain(); env(g, t, a, peak, 0, dur);
    const pn = panner(p); o.connect(g).connect(pn); toBus(pn, wetAmt); o.start(t); o.stop(t + a + dur + 0.05); nodes.push(o);
  };
  // tic digitale: un granello di rumore filtrato
  const tic = (t, f, peak, p = 0, q = 4, dur = 0.012) => {
    { const ft = fit(t, dur); if (!ft) return; [t, dur] = ft; }
    const n = noise(dur + 0.05); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.value = f;
    const g = ctx.createGain(); env(g, t, 0.0008, peak, 0, dur);
    const pn = panner(p); n.connect(bp).connect(g).connect(pn); toBus(pn, 0.15); n.start(t); n.stop(t + dur + 0.06); nodes.push(n);
  };
  const base = v.chord[0];
  // scala minore senza la sesta: suona sospesa, digitale, mai "canzone"
  const SC = [1, 9 / 8, 6 / 5, 3 / 2, 9 / 5];
  const fr = (k) => base * 2 * SC[k % SC.length] * 2 ** Math.floor(k / SC.length);

  (T.events || []).forEach((e) => {
    const t = at(e.t);
    if (e.kind === 'key') tic(t, 3200 + e.r * 3600, e.big ? 0.05 : 0.035, e.pan, 5);
    else if (e.kind === 'glyph') tic(t, 6500 + e.r * 2500, 0.012, e.pan, 6, 0.006);
    else if (e.kind === 'del') tic(t, 2200 - e.r * 900, 0.03, e.pan, 6);
    else if (e.kind === 'out') tic(t, 5000 + e.r * 3000, 0.014, e.pan, 6, 0.008);
    else if (e.kind === 'line') {
      // il filo di luce: una sinusoide pura che sale appena e si apre nello stereo, quasi un respiro
      { const ft = fit(t, 1.6); if (ft) {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(base * 4, ft[0]); o.frequency.exponentialRampToValueAtTime(base * 6, ft[0] + 0.9);
        const g = ctx.createGain(); env(g, ft[0], 0.25, 0.018, 0.2, 1.1);
        const pn = panner(0); if (pn.pan) { pn.pan.setValueAtTime(-0.4, ft[0]); pn.pan.linearRampToValueAtTime(0.4, ft[0] + 1.4); }
        o.connect(g).connect(pn); toBus(pn, 0.8); o.start(ft[0]); o.stop(ft[0] + 1.8); nodes.push(o);
      } }
    }
    else if (e.kind === 'word') { ping(t, fr(e.k), 0.42, 0.035, e.pan * 0.6, 'sine', 0.55); }
    else if (e.kind === 'name') { ping(t, fr(e.k), 0.6, 0.03, e.pan, 'sine', 0.65); ping(t, fr(e.k) * 2, 0.1, 0.008, e.pan, 'triangle', 0.6); }
  });

  // le tre voci in levare (mezzo passo dopo la griglia di 0,5 s): entrano una alla volta, escono al contrario
  const L = T.layers || [];
  const layer = (span, every, fn) => {
    if (!span) return;
    let k = 0;
    for (let s = span[0]; s < span[1]; s += every, k++) fn(at(Math.round(s * 2) / 2 + 0.25), k);
  };
  layer(L[0], 1, (t, k) => ping(t, base * 2, 0.09, 0.022, -0.35, 'sine', 0.7));
  layer(L[1], 1.5, (t, k) => ping(t, base * 3, 0.07, 0.016, 0.4, 'sine', 0.75));
  layer(L[2], 2, (t, k) => { ping(t, base, 0.22, 0.03, 0, 'triangle', 0.3); tic(t + 0.25, 7500, 0.012, k % 2 ? 0.6 : -0.6, 6, 0.006); });

  // chiusura: due note pure che si aprono, nient'altro
  if (T.final != null) {
    ping(at(T.final), base * 2, 2.6, 0.035, -0.25, 'sine', 0.85, 0.04);
    ping(at(T.final + 0.14), base * 3, 2.4, 0.025, 0.25, 'sine', 0.85, 0.04);
  }
  return {
    stop() {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch { /* già fermo */ } }); bus.disconnect(); }, 600);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Mondi paralleli (world.js)                                          */
/* ------------------------------------------------------------------ */
// apertura del portale: un soffio che sale, una nota pura che si apre e un granello digitale in cima
export function worldOpen(theme = 'blue') {
  if (!ready()) return;
  const t = ctx.currentTime, f = VOICE[theme].chord[0];
  hiss(t, 300, 4200, 1.1, 0.05, 0, 1.4, 0.6, 0.4);
  tone('sine', f, f * 2, t, 1.2, 0.05, 0.7, 0.05);
  blip(t + 0.9, f * 6, 0.4, 0.02, 0.3, 'sine', 0.8);
  blip(t + 1.0, f * 9, 0.3, 0.012, -0.3, 'triangle', 0.8);
}
// ogni fotogramma che lampeggia: un tic appena udibile (più acuto nel mondo del codice)
let lastShot = 0;
export function worldShot(mind = true) {
  if (!ready()) return;
  const now = performance.now(); if (now - lastShot < 90) return; lastShot = now;
  const t = ctx.currentTime;
  hiss(t, mind ? 6200 + Math.random() * 2500 : 2600 + Math.random() * 1500, mind ? 6200 : 2600, 0.012, 0.012, (Math.random() - 0.5) * 1.2, 7, 0.2, 0.0008);
}
// chiusura: la nota scende e si spegne
export function worldClose() {
  if (!ready()) return;
  const t = ctx.currentTime;
  hiss(t, 3600, 260, 0.8, 0.04, 0, 1.4, 0.5, 0.02);
  tone('sine', 660, 220, t, 0.7, 0.035, 0.6, 0.01);
}
