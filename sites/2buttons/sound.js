// 2Buttons — suoni sintetizzati con Web Audio: nessun file da scaricare.
// Il browser sblocca l'audio solo dopo un gesto (click, tap, tasto): il primo pointerdown lo attiva.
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
}

export function unlock() {
  init();
  if (ctx && ctx.state === 'suspended') ctx.resume();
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

// pressione: colpo sordo che si comprime + click
export function press(theme) {
  if (!ready()) return;
  const t = ctx.currentTime;
  tone('sine', theme === 'blue' ? 150 : 175, 48, t, 0.28, 0.55, 0.15);
  const n = noise(0.05); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
  const g = ctx.createGain(); env(g, t, 0.001, 0.25, 0, 0.04);
  n.connect(hp).connect(g); send(g, 0.2); n.start(t); n.stop(t + 0.08);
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

/* ---------- interruttore ---------- */
export function setupToggle(btn) {
  if (!btn || !AC) { if (btn) btn.hidden = true; return; }
  const paint = () => { btn.setAttribute('aria-pressed', String(enabled)); btn.classList.toggle('is-on', enabled); btn.querySelector('.js-sound-label').textContent = enabled ? 'Suono on' : 'Suono off'; };
  paint();
  btn.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* storage non disponibile */ }
    unlock();
    if (out) out.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.08);
    if (!enabled) Object.keys(hums).forEach(humStop);
    paint();
    tick();
  });
  // il primo gesto in qualsiasi punto sblocca l'audio
  const first = () => { unlock(); window.removeEventListener('pointerdown', first, true); window.removeEventListener('keydown', first, true); };
  window.addEventListener('pointerdown', first, true);
  window.addEventListener('keydown', first, true);
}
