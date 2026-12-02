// Audio del sito: tifo d'atmosfera in loop a volume molto basso + effetti sonori sintetizzati (Web Audio).
// I browser permettono l'audio solo dopo un gesto dell'utente: il contesto si sblocca al primo tocco/clic/tasto.
// Un pulsante in nav accende e spegne tutto; la scelta resta salvata tra le pagine.
const KEY = 'nb-sound';
const AMB_VOL = 0.07; // tifo: appena percepibile sotto i contenuti
const SFX_VOL = 0.5;

let ctx = null, master = null, sfxBus = null, ambGain = null, ambSrc = null, ambBuf = null, noise = null;
let enabled = readPref();
let duck = 1;
const waiters = [];

function readPref() {
  try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; }
}
function savePref(v) {
  try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { /* storage non disponibile */ }
}

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = enabled ? 1 : 0; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(master);
  ambGain = ctx.createGain(); ambGain.gain.value = 0; ambGain.connect(master);
  // rumore bianco riusato da whoosh e scanner
  noise = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Contesto audio condiviso (la scheda giocatore ci collega la voce della presentazione). */
export function audioContext() { return ensureCtx(); }
export function isRunning() { return !!ctx && ctx.state === 'running'; }

/** Risolve quando l'audio è sbloccato da un gesto (o subito, se lo è già). */
export function whenUnlocked() {
  if (isRunning()) return Promise.resolve(ctx);
  return new Promise((res) => waiters.push(res));
}

async function unlock() {
  if (!ensureCtx()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { return; } }
  if (ctx.state !== 'running') return;
  startAmbience();
  while (waiters.length) waiters.shift()(ctx);
}

async function startAmbience() {
  if (ambSrc || !ctx) return;
  try {
    if (!ambBuf) {
      const res = await fetch('media/audio/crowd.mp3');
      ambBuf = await ctx.decodeAudioData(await res.arrayBuffer());
    }
  } catch (e) { return; }
  if (ambSrc) return;
  ambSrc = ctx.createBufferSource();
  ambSrc.buffer = ambBuf; ambSrc.loop = true;
  ambSrc.connect(ambGain);
  ambSrc.start(0, Math.random() * ambBuf.duration * 0.5);
  setAmb(2.5);
}

function setAmb(time = 0.6) {
  if (!ctx || !ambGain) return;
  const t = ctx.currentTime;
  ambGain.gain.cancelScheduledValues(t);
  ambGain.gain.setValueAtTime(ambGain.gain.value, t);
  ambGain.gain.linearRampToValueAtTime(AMB_VOL * duck, t + time);
}

/** Abbassa il tifo (es. mentre parla lo speaker) e lo riporta su. */
export function duckAmbience(on) { duck = on ? 0.35 : 1; setAmb(on ? 0.4 : 1.2); }

export function soundOn() { return enabled; }

function setEnabled(v) {
  enabled = v; savePref(v);
  if (ctx) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(v ? 1 : 0, t + 0.4);
  }
  document.querySelectorAll('[data-sound]').forEach((b) => {
    b.setAttribute('aria-pressed', String(v));
    b.setAttribute('aria-label', v ? "Disattiva l'audio del sito" : "Attiva l'audio del sito");
    b.classList.toggle('is-on', v);
  });
  window.dispatchEvent(new CustomEvent('nb-sound', { detail: v }));
}

// ------------------------------------------------------------------
// Effetti sonori
// ------------------------------------------------------------------
function ready() { return enabled && isRunning(); }

function panner(pan) {
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; return p; }
  return ctx.createGain();
}

/** Spostamento della card: soffio filtrato che attraversa lo stereo nella direzione dello scorrimento. */
export function whoosh(dir = 1, strength = 1) {
  if (!ready()) return;
  const t = ctx.currentTime, dur = 0.42;
  const src = ctx.createBufferSource(); src.buffer = noise;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(380, t); bp.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.55); bp.frequency.exponentialRampToValueAtTime(900, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * strength, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = panner(-0.6 * dir);
  if (p.pan) p.pan.linearRampToValueAtTime(0.6 * dir, t + dur);
  src.connect(bp).connect(g).connect(p).connect(sfxBus);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}

/** Clic: piccolo "tic" morbido, tonalità più alta per i pulsanti principali. */
export function click(high = false) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'triangle';
  o.frequency.setValueAtTime(high ? 1500 : 1100, t); o.frequency.exponentialRampToValueAtTime(high ? 700 : 520, t + 0.06);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 0.1);
}

/** Linea di scansione tra foto 1 e foto 2: fruscio che sale, come uno scanner. */
export function scan() {
  if (!ready()) return;
  const t = ctx.currentTime, dur = 0.9;
  const src = ctx.createBufferSource(); src.buffer = noise;
  const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 6;
  hp.frequency.setValueAtTime(1800, t); hp.frequency.exponentialRampToValueAtTime(5200, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(hp).connect(g).connect(sfxBus);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}

/** Apertura di un pannello a schermo intero: colpo basso + soffio. */
export function open() {
  if (!ready()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.35);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 0.45);
  whoosh(1, 0.6);
}

// ------------------------------------------------------------------
// Avvio: sblocco al primo gesto, pulsante in nav, clic su link e pulsanti
// ------------------------------------------------------------------
export function initSound() {
  const gesture = () => { unlock(); };
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, gesture, { passive: true }));
  setEnabled(enabled);
  document.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    setEnabled(!enabled);
    if (enabled) { unlock(); click(true); }
  }));
  // ogni link o pulsante fa "tic" (in cattura, prima che una navigazione lo interrompa)
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('a, button');
    if (!el || el.matches('[data-sound]')) return;
    click(el.classList.contains('btn--solid') || el.classList.contains('voice__btn'));
  }, true);
  // scheda in background: il tifo si ferma
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (ctx.state === 'suspended' && enabled) ctx.resume();
  });
}
