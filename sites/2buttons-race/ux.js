// Rifiniture dell'esperienza: suoni dell'interfaccia, vibrazione, replay degli ultimi secondi, coriandoli, preferenze salvate.
import { EngineSound } from './engine-sound.js';

// ---------------------------------------------------------------------------------------------
// Suoni dell'interfaccia: sintetizzati sul contesto audio dei motori, niente file da scaricare
// ---------------------------------------------------------------------------------------------
export function createUiSound() {
  let volume = 1, muted = false;
  const ctx = () => EngineSound.ctx;
  function tone(freq, dur, { type = 'sine', gain = 0.12, at = 0, to = null } = {}) {
    const c = ctx();
    if (!c || c.state !== 'running' || muted || volume <= 0) return;
    const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, { gain = 0.08, from = 600, to = 4000, at = 0 } = {}) {
    const c = ctx();
    if (!c || c.state !== 'running' || muted || volume <= 0) return;
    const t = c.currentTime + at;
    const n = Math.round(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * volume, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }
  return {
    setVolume(v) { volume = v; },
    setMuted(m) { muted = m; },
    /** clic di un pulsante */
    click() { tone(1800, 0.05, { type: 'square', gain: 0.035 }); tone(900, 0.06, { gain: 0.05, at: 0.01 }); },
    /** scelta confermata (auto, colore, opzione) */
    select() { tone(660, 0.08, { type: 'triangle', gain: 0.08 }); tone(990, 0.12, { type: 'triangle', gain: 0.08, at: 0.06 }); },
    /** passaggio da un'auto all'altra nello showroom */
    swoosh() { noise(0.28, { gain: 0.07, from: 500, to: 3500 }); },
    /** vittoria: arpeggio in maggiore */
    jingle() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i === 4 ? 0.7 : 0.18, { type: 'triangle', gain: 0.1, at: i * 0.11 })); },
    /** arrivo non al primo posto */
    finish() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.08, at: i * 0.13 })); },
    /** ultimo giro */
    alert() { tone(880, 0.12, { type: 'square', gain: 0.05 }); tone(1175, 0.2, { type: 'square', gain: 0.05, at: 0.14 }); },
  };
}

// ---------------------------------------------------------------------------------------------
// Vibrazione: telefono (navigator.vibrate) e gamepad (vibrationActuator), spegnibile dalle impostazioni
// ---------------------------------------------------------------------------------------------
export function createHaptics(touch) {
  let on = true;
  return {
    get on() { return on; },
    set on(v) { on = !!v; },
    /** strength 0..1, ms durata; pad: indice del gamepad del pilota */
    pulse(strength, ms, pad = 0) {
      if (!on) return;
      if (touch && navigator.vibrate) navigator.vibrate(Array.isArray(ms) ? ms : Math.round(ms));
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      const g = pads[pad];
      const act = g && g.vibrationActuator;
      if (act && act.playEffect) {
        act.playEffect('dual-rumble', { duration: Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms, strongMagnitude: strength, weakMagnitude: Math.min(1, strength * 1.3) }).catch(() => {});
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Replay: gli ultimi secondi di tutte le auto, registrati 30 volte al secondo
// ---------------------------------------------------------------------------------------------
const KEYS = ['s', 'x', 'y', 'z', 'h', 'drift', 'v', 'steer', 'burn', 'accel', 'latAcc', 'rollA', 'air', 'ground', 'vy', 'brakeLight', 'rpm', 'seed', 'wheelOff', 'wreckT', 'boost', 'spool', 'damage', 'charge', 'gear'];
const LERP = ['x', 'y', 'z', 'v', 'accel', 'latAcc', 'rpm'];
export function createReplay(seconds = 9, hz = 30) {
  const max = seconds * hz;
  let frames = [], acc = 0;
  return {
    reset() { frames = []; acc = 0; },
    get length() { return frames.length / hz; },
    /** sims: una per auto in gara; t: tempo di gara */
    record(dt, sims, t) {
      acc += dt;
      if (acc < 1 / hz) return;
      acc = 0;
      frames.push({ t, cars: sims.map((s) => { const o = {}; for (const k of KEYS) o[k] = s[k]; return o; }) });
      if (frames.length > max) frames.shift();
    },
    /** stato delle auto al tempo relativo u (0 = inizio del replay), interpolato fra due fotogrammi */
    at(u, out) {
      if (frames.length < 2) return null;
      const t = frames[0].t + u;
      let k = 0;
      while (k < frames.length - 2 && frames[k + 1].t < t) k++;
      const a = frames[k], b = frames[k + 1];
      const f = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)));
      a.cars.forEach((ca, i) => {
        const cb = b.cars[i] || ca;
        const o = out[i] || (out[i] = { events: [] });
        for (const key of KEYS) o[key] = f < 0.5 ? ca[key] : cb[key];
        for (const key of LERP) o[key] = ca[key] + (cb[key] - ca[key]) * f;
        let dh = cb.h - ca.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        o.h = ca.h + dh * f;
      });
      return out;
    },
    get duration() { return frames.length > 1 ? frames[frames.length - 1].t - frames[0].t : 0; },
  };
}

// ---------------------------------------------------------------------------------------------
// Coriandoli sulla vittoria: canvas 2D a tutto schermo, qualche secondo e poi si spegne
// ---------------------------------------------------------------------------------------------
export function confetti(canvas, colors = ['#2438d9', '#ff304f', '#f3f2ee', '#ffcf5a', '#7d8cff']) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = canvas.width = Math.round(innerWidth * dpr), H = canvas.height = Math.round(innerHeight * dpr);
  const g = canvas.getContext('2d');
  const bits = Array.from({ length: 160 }, () => ({
    x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 3 * dpr, vy: (2 + Math.random() * 4) * dpr,
    w: (6 + Math.random() * 8) * dpr, h: (3 + Math.random() * 5) * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  canvas.hidden = false;
  const t0 = performance.now();
  const step = () => {
    const el = performance.now() - t0;
    g.clearRect(0, 0, W, H);
    g.globalAlpha = el > 4200 ? Math.max(0, 1 - (el - 4200) / 800) : 1;
    for (const b of bits) {
      b.x += b.vx + Math.sin(el / 400 + b.a) * 0.6 * dpr; b.y += b.vy; b.a += b.va;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.a * 2))); g.restore();
    }
    if (el < 5000) requestAnimationFrame(step); else { g.clearRect(0, 0, W, H); canvas.hidden = true; }
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------------------------------------
// Preferenze e impostazioni su questo dispositivo
// ---------------------------------------------------------------------------------------------
const PREFS_KEY = 'twobuttons-race-prefs', SET_KEY = 'twobuttons-race-settings';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria non disponibile */ } };
export const prefs = {
  get: () => read(PREFS_KEY),
  set(patch) { write(PREFS_KEY, { ...read(PREFS_KEY), ...patch }); },
  clear() { try { localStorage.removeItem(PREFS_KEY); } catch (e) { /* niente */ } },
};
export const settings = {
  get: () => ({ music: 0.7, sfx: 1, quality: 'auto', vibe: true, ...read(SET_KEY) }),
  set(patch) { write(SET_KEY, { ...settings.get(), ...patch }); },
};
