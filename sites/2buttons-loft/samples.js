// Campioni registrati (generati con ElevenLabs, poi tagliati e normalizzati: media/sfx/*.mp3).
// Si caricano una volta sola sul contesto audio di sound.js; finché un file non è pronto, o se manca,
// chi li usa ripiega sul suono sintetizzato di prima. Pesano in tutto meno di mezzo megabyte.
import { bus } from './sound.js';

// i suoni dell'intro per primi: servono pochi secondi dopo l'ingresso
const NAMES = ['card', 'cardOut', 'pop', 'braam', 'go', 'drone', 'build', 'duck', 'horn', 'scratch', 'laser', 'clap', 'riser', 'siren', 'rewind', 'crash', 'cue', 'pocket', 'flipper', 'bumper',
  'launch', 'pour', 'ice', 'shake', 'stir', 'cheers', 'bell', 'coin', 'creak', 'flush', 'squeak', 'holoIn',
  'occM1', 'occM2', 'occG1', 'occG2', 'knock', 'paper', 'page'];
const buf = {};
let started = false;

export function loadSamples(base = 'media/sfx/') {
  if (started) return;
  const b = bus();
  if (!b) return;
  started = true;
  for (const n of NAMES) {
    fetch(`${base}${n}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(n))))
      .then((a) => new Promise((ok, ko) => b.ctx.decodeAudioData(a, ok, ko)))
      .then((x) => { buf[n] = x; })
      .catch(() => {});
  }
}

export const hasSample = (n) => !!buf[n];

// suona un campione verso dst. Opzioni: t (istante), gain, rate (intonazione), jitter (variazione casuale
// dell'intonazione, perché due colpi uguali non suonino identici), dur (taglia con una breve coda), loop.
export function playSample(n, dst, { t, gain = 1, rate = 1, jitter = 0.05, dur = 0, loop = false } = {}) {
  const x = buf[n];
  if (!x || !dst) return null;
  const ctx = dst.context;
  const s = ctx.createBufferSource();
  s.buffer = x;
  s.loop = loop;
  s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * jitter);
  const g = ctx.createGain();
  g.gain.value = gain;
  s.connect(g).connect(dst);
  const t0 = t ?? ctx.currentTime;
  s.start(t0);
  if (dur) { g.gain.setTargetAtTime(0, t0 + dur, 0.06); s.stop(t0 + dur + 0.5); }
  return { src: s, gain: g };
}
