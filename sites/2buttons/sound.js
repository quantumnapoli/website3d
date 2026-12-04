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

/* ---------- colonna sonora della presentazione ---------- */
// 120 BPM (un battito = 0,5 s). I tempi arrivano da main.js (oggetto PRES), così musica e particelle restano allineate.
// Tutto passa da un bus dedicato che "Salta" può spegnere di colpo.
export function presentation(theme, T) {
  if (!ready()) return { stop() {} };
  const v = VOICE[theme];
  const t0 = ctx.currentTime + 0.05;
  const bus = ctx.createGain(); bus.gain.value = 1;
  const bDry = ctx.createGain(); bDry.gain.value = 1;
  const bWet = ctx.createGain(); bWet.gain.value = 1;
  bus.connect(bDry).connect(dry); bus.connect(bWet).connect(wet);
  const at = (s) => t0 + s;
  const nodes = [];
  // sorgente con inviluppo, collegata al bus (wetAmt = quanto va nel riverbero)
  const toBus = (node, wetAmt = 0.3) => {
    const d = ctx.createGain(); d.gain.value = 1 - wetAmt * 0.5; node.connect(d).connect(bDry);
    const w = ctx.createGain(); w.gain.value = wetAmt; node.connect(w).connect(bWet);
  };
  const osc = (type, f0, f1, t, dur, peak, wetAmt = 0.2, a = 0.004) => {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a, peak, 0, dur);
    o.connect(g); toBus(g, wetAmt); o.start(t); o.stop(t + a + dur + 0.05); nodes.push(o);
  };
  const nz = (type, f0, f1, t, dur, peak, wetAmt = 0.2, q = 1, a = 0.002) => {
    const n = noise(dur + 0.1); const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a, peak, 0, dur);
    n.connect(f).connect(g); toBus(g, wetAmt); n.start(t); n.stop(t + dur + 0.15); nodes.push(n);
  };
  const kick = (t, amp = 0.8) => { osc('sine', 160, 42, t, 0.32, amp, 0.05); nz('highpass', 3000, 3000, t, 0.02, amp * 0.18, 0); };
  const hat = (t, amp = 0.06) => nz('highpass', 8000, 8000, t, 0.05, amp, 0.1);
  const clap = (t, amp = 0.3) => { nz('bandpass', 1500, 1100, t, 0.16, amp, 0.45, 1.2); nz('bandpass', 1500, 1100, t + 0.012, 0.14, amp * 0.7, 0.45, 1.2); };
  const bass = (t, f, dur, amp = 0.16) => {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + dur);
    const g = ctx.createGain(); env(g, t, 0.01, amp, dur * 0.4, dur * 0.6);
    o.connect(lp).connect(g); toBus(g, 0.1); o.start(t); o.stop(t + dur + 0.1); nodes.push(o);
  };
  const chord = (t, dur, peak = 0.04, mul = 1) => v.chord.forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f * mul; o.detune.value = (i - 1.5) * 5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + Math.min(1.2, dur * 0.3)); g.gain.setValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); toBus(g, 0.8); o.start(t); o.stop(t + dur + 0.1); nodes.push(o);
  });
  // colpo che accompagna l'arrivo di una frase
  const hit = (t, big) => {
    kick(t, big ? 1 : 0.8);
    nz('highpass', 5000, 1500, t, big ? 1.8 : 0.9, big ? 0.2 : 0.1, 0.7);
    osc('sine', v.bright, v.bright, t, 1.4, 0.06, 0.9);
    osc('sine', v.bright * 1.5, v.bright * 1.5, t + 0.05, 1.1, 0.03, 0.9);
    if (big) osc('sine', 70, 34, t, 1.4, 0.6, 0.1);
  };
  const B = 0.5;
  // 1) prima frase: tappeto e cassa a metà tempo
  chord(at(0), T.charge[0] + 0.2, 0.035);
  for (let s = T.form1[0]; s < T.swap2[0]; s += B * 2) kick(at(s), 0.55);
  hit(at(T.form1[1]), false);
  // 2) seconda frase: cassa in quattro, hi-hat in levare, basso
  for (let s = T.swap2[0]; s < T.swap3[0]; s += B) { kick(at(s), 0.7); hat(at(s + B / 2)); }
  for (let s = T.swap2[0]; s < T.charge[0]; s += B * 4) bass(at(s), v.root / 2, B * 3.6);
  hit(at(T.swap2[0] + 0.5), false);
  // 3) terza frase: si apre tutto, poi quattro battiti pieni (le pulsazioni della scritta)
  for (let s = T.swap3[0]; s < T.pulses[0]; s += B) { kick(at(s), 0.8); hat(at(s + B / 2), 0.08); hat(at(s + B / 4), 0.03); if (Math.round(s / B) % 2) clap(at(s)); }
  hit(at(T.swap3[0] + 0.5), true);
  T.pulses.forEach((s) => { kick(at(s), 1); clap(at(s), 0.38); osc('sine', v.root, v.root, at(s), 0.4, 0.12, 0.3); });
  // carica: la cassa accelera, il rumore sale, poi silenzio
  const [c0, c1] = T.charge;
  for (let s = c0; s < c1 - 0.01; s += (s < (c0 + c1) / 2 ? B / 2 : B / 4)) kick(at(s), 0.45 + 0.5 * (s - c0) / (c1 - c0));
  nz('bandpass', 300, 7000, at(c0), c1 - c0, 0.3, 0.5, 2.2, c1 - c0 - 0.05);
  {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(v.root, at(c0)); o.frequency.exponentialRampToValueAtTime(v.root * 8, at(c1));
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at(c0)); g.gain.exponentialRampToValueAtTime(0.05, at(c1) - 0.02);
    g.gain.linearRampToValueAtTime(0, at(c1));
    o.connect(g); toBus(g, 0.4); o.start(at(c0)); o.stop(at(c1) + 0.05); nodes.push(o);
  }
  // 4) esplosione
  const tb = at(T.boom);
  nz('lowpass', 9000, 120, tb, 2.4, 0.75, 0.6);
  osc('sine', 95, 24, tb, 2.2, 0.85, 0.2);
  osc('sine', v.bright * 2, v.bright, tb, 2.5, 0.05, 1);
  // 5) presentazioni: tappeto lungo, battito lento, campanelle sui nomi
  chord(at(T.boom + 0.6), T.end - T.boom + 1.5, 0.03, 0.5);
  for (let s = T.boom + 2; s < T.end; s += B * 2) kick(at(s), 0.28);
  const bell = (t, mul) => [1, 1.5, 2, 3].forEach((m, i) => osc('sine', v.chord[0] * mul * m, v.chord[0] * mul * m, t + i * 0.12, 1.6, 0.04 / (i * 0.5 + 1), 0.9));
  bell(at(T.nameA), 2);
  bell(at(T.nameB), 2.5);
  // 6) finale: accordo pieno quando arriva la hero
  chord(at(T.final), 5, 0.05);
  osc('sine', v.bright, v.bright, at(T.final), 2, 0.07, 0.9);
  return {
    stop() {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch { /* già fermo */ } }); bus.disconnect(); }, 600);
    },
  };
}
