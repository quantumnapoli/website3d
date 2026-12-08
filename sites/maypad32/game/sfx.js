// Effetti chiptune sintetizzati (Web Audio, nessun file). Spenti finché il visitatore non li accende dall'HUD.
const KEY = 'maypad32-sfx';
let ac = null;
let on = false;
try { on = localStorage.getItem(KEY) === '1'; } catch { /* storage non disponibile */ }

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(f, d = 0.08, { type = 'square', vol = 0.05, at = 0, slide = 0 } = {}) {
  if (!on) return;
  const a = ctx();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.02);
}

function noise(d = 0.2, vol = 0.06, at = 0) {
  if (!on) return;
  const a = ctx();
  if (!a) return;
  const len = Math.floor(a.sampleRate * d);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  const g = a.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(g).connect(a.destination);
  src.start(a.currentTime + at);
}

const seq = (notes, step = 0.07, opts) => notes.forEach((f, i) => f && tone(f, step * 1.2, { ...opts, at: i * step }));

export const sfx = {
  get on() { return on; },
  set(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage non disponibile */ }
    if (on) ctx();
  },
  blip: () => tone(880, 0.05, { vol: 0.035 }),
  move: () => tone(440, 0.04, { vol: 0.03, type: 'triangle' }),
  coin: () => { tone(988, 0.08); tone(1319, 0.28, { at: 0.08 }); },
  bit: () => seq([1046, 1318, 1568], 0.05, { vol: 0.04 }),
  hurt: () => { tone(220, 0.25, { slide: 0.4, type: 'sawtooth', vol: 0.05 }); noise(0.15, 0.04); },
  start: () => seq([523, 659, 784, 1046, 784, 1046], 0.08),
  item: () => seq([392, 523, 659, 784, 1046], 0.06, { vol: 0.045 }),
  power: () => { tone(110, 0.6, { slide: 8, type: 'sawtooth', vol: 0.04 }); seq([0, 0, 0, 0, 0, 0, 0, 1568, 2093], 0.07, { vol: 0.03 }); },
  hit: () => { tone(160, 0.12, { type: 'square', slide: 0.5, vol: 0.05 }); noise(0.08, 0.05); },
  ko: () => { noise(0.6, 0.08); seq([196, 0, 196, 262, 330, 392, 523], 0.09, { vol: 0.05 }); },
  select: () => seq([659, 880], 0.06, { vol: 0.04 }),
  fanfare: () => seq([523, 523, 523, 698, 0, 659, 698, 880, 0, 1046], 0.1, { vol: 0.05 }),
  achieve: () => seq([784, 988, 1175, 1568], 0.06, { vol: 0.04, type: 'triangle' }),
  tick: () => tone(1200, 0.03, { vol: 0.02 }),
  over: () => seq([392, 370, 349, 330, 311, 294, 277, 262], 0.14, { vol: 0.045, type: 'triangle' }),
  pong: (hi) => tone(hi ? 660 : 330, 0.05, { vol: 0.04 }),
  wipe: () => tone(300, 0.35, { slide: 3, type: 'triangle', vol: 0.03 }),
};
