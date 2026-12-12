// Vol. 03 — nucleo tecnico condiviso da VISCERA, STRATUM, FREQUENZA, TEMPESTA, KINETICA.
// Condiviso è solo ciò che non si vede: ciclo di render, qualità adattiva, perdita del contesto, catena HDR,
// rumore GLSL, timeline dello scroll. Regia, materiali, tipografia e interfaccia sono di ogni sito.
//   stage  → renderer WebGL2, puntatore, risoluzione dinamica, livelli di qualità, contesto perso/ripristinato
//   post   → target HDR, bloom per soglia, passata finale scritta dal sito, passate a tutto schermo
//   glsl   → hash, value/simplex/worley/curl noise, fbm, SDF, colore
//   math   → easing, tracce a chiavi su p, preset interpolati
//   app    → avvio: Lenis, timeline 0..1, caricamento a tappe, fallback, window.__exp
export * from './app.js';
export * from './stage.js';
export * from './post.js';
export * from './math.js';
export * as glsl from './glsl.js';
export { createTimeline, kineticSplit } from '../immersive/scroll.js';
export { CameraRig, makeSpline } from '../immersive/camera.js';
