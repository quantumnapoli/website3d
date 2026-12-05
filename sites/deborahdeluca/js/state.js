// Stato centrale dell'esperienza: un solo oggetto letto da shader, audio e interfaccia.
// Le timeline GSAP scrivono qui; il render loop legge da qui. Nessun modulo anima direttamente un altro.

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = window.matchMedia('(pointer: coarse)').matches;
export const isMobile = window.matchMedia('(max-width: 760px)').matches;

/** Qualità adattiva: 2 alta, 1 media, 0 bassa (si abbassa da sola se gli fps crollano). */
const cores = navigator.hardwareConcurrency || 4;
const mem = navigator.deviceMemory || 4;

export const state = {
  quality: isMobile || cores <= 4 || mem <= 2 ? 1 : 2,

  // camera sul piano della materia (unità mondo)
  cam: { x: 0, y: 5.2, z: 2.4, tx: 0, ty: 0, tz: 0.15, fov: 38 },

  // pressione: 0..1 mentre si tiene premuto; energia accumulata rilasciata in onda
  press: 0,
  pressActive: false,
  pressAt: { x: 0, z: 0.4 },

  // materia
  textAmp: 1,          // rilievo del nome
  textSquash: 0,       // compressione tipografica (pressione)
  reveal: 0,           // apertura della superficie sul ritratto (cap. 02)
  fracture: 0,         // frattura in celle → punti (cap. 04)
  dark: 0,             // velatura al nero per le transizioni
  spikesBase: 0,       // punte di ferrofluido sempre presenti (release)
  density: 0.4, pulse: 0.4, freq: 0.4, mode: 0, // comportamento per release (cap. 03)
  swell: 1,            // ampiezza del moto lento
  tension: 0,          // tensione globale (cap. 01)
  surfaceOpacity: 1,

  // audio (0..1), reale con FFT o simulato
  low: 0, mid: 0, high: 0, beat: 0,
  audioOn: false,

  chapter: 'experience',
};

/** Piccolo bus di eventi per i cambi di capitolo e di stato. */
const listeners = {};
export function on(evt, fn) { (listeners[evt] ||= []).push(fn); }
export function emit(evt, data) { (listeners[evt] || []).forEach((fn) => fn(data)); }
