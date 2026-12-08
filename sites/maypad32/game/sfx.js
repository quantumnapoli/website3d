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

// ---------- colonna sonora chiptune: basso, arpeggio e batteria a rumore, generati dal vivo ----------
const MKEY = 'maypad32-music';
const BPM = 132;
const S16 = 60 / BPM / 4;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// La minore · Fa · Do · Sol, una battuta per accordo
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
let musicOn = false, mGain = null, mTimer = 0, mNext = 0, mStep = 0;
function mTone(f, t, d, type, vol) {
  const a = ac;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(mGain); o.start(t); o.stop(t + d + 0.02);
}
let nBuf = null;
function mNoise(t, d, vol, hp) {
  const a = ac;
  if (!nBuf) {
    nBuf = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp;
  src.buffer = nBuf;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(f).connect(g).connect(mGain); src.start(t); src.stop(t + d + 0.02);
}
function schedule() {
  const a = ac;
  while (mNext < a.currentTime + 0.12) {
    const s = mStep % 16, bar = Math.floor(mStep / 16) % 4;
    const ch = CHORDS[bar];
    // basso a ottave
    if (s % 2 === 0) mTone(hz(ch[0] - 12 + (s % 8 === 4 ? 12 : 0)), mNext, S16 * 1.8, 'triangle', 0.16);
    // arpeggio
    mTone(hz(ch[s % 3] + 12), mNext, S16 * 0.9, 'square', 0.022);
    // cassa, rullante, charleston
    if (s === 0 || s === 8) { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, mNext); o.frequency.exponentialRampToValueAtTime(40, mNext + 0.12); g.gain.setValueAtTime(0.3, mNext); g.gain.exponentialRampToValueAtTime(0.0001, mNext + 0.14); o.connect(g).connect(mGain); o.start(mNext); o.stop(mNext + 0.16); }
    if (s === 4 || s === 12) mNoise(mNext, 0.12, 0.12, 1200);
    if (s % 2 === 1) mNoise(mNext, 0.03, 0.04, 7000);
    // melodia ogni due giri
    if (Math.floor(mStep / 64) % 2 === 1 && [0, 3, 6, 10, 12].includes(s)) mTone(hz(ch[[0, 1, 2, 1, 0][[0, 3, 6, 10, 12].indexOf(s)]] + 24), mNext, S16 * 2.6, 'square', 0.028);
    mNext += S16; mStep += 1;
  }
}
function setMusic(v) {
  musicOn = !!v;
  try { localStorage.setItem(MKEY, musicOn ? '1' : '0'); } catch { /* storage non disponibile */ }
  const a = ctx();
  if (!a) return;
  if (!mGain) { mGain = a.createGain(); mGain.gain.value = 0; mGain.connect(a.destination); }
  mGain.gain.cancelScheduledValues(a.currentTime);
  mGain.gain.setTargetAtTime(musicOn ? 0.55 : 0, a.currentTime, 0.15);
  clearInterval(mTimer);
  if (musicOn) { mNext = a.currentTime + 0.05; mTimer = setInterval(schedule, 25); schedule(); }
}
document.addEventListener('visibilitychange', () => {
  if (!ac || !musicOn) return;
  if (document.hidden) ac.suspend(); else ac.resume();
});

const seq = (notes, step = 0.07, opts) => notes.forEach((f, i) => f && tone(f, step * 1.2, { ...opts, at: i * step }));

export const sfx = {
  get on() { return on; },
  get music() { return musicOn; },
  setMusic,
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
  laser: () => tone(1400, 0.09, { slide: 0.25, type: 'square', vol: 0.03 }),
  dash: () => tone(500, 0.12, { slide: 2.5, type: 'triangle', vol: 0.035 }),
  cut: () => { noise(0.08, 0.07); tone(2200, 0.06, { slide: 0.4, type: 'sawtooth', vol: 0.03 }); },
  coinIn: () => { tone(1568, 0.05); tone(2093, 0.18, { at: 0.05 }); noise(0.05, 0.04, 0.12); },
};
