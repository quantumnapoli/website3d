// TEMPESTA — avvio. Il nucleo condiviso (vol3) dà scroll, stage, caricamento a tappe e fallback;
// il simulatore, la regia e l'interfaccia sono in js/.
import { createApp, quality } from './_shared/engine/vol3/index.js';
import { createLoader } from './js/loader.js';
import { buildScene } from './js/scene.js';
import { initFallback } from './js/ui.js';

const loader = createLoader();
let sim = null;

createApp({
  loader: {
    progress: loader.progress,
    done() { loader.done(); if (sim) sim.reveal(); },
  },
  // il mondo è in metri: piano lontano a 60 km per i fulmini all'orizzonte; densità di pixel contenuta
  // perché l'immagine è fatta di volumi morbidi (il testo, nitido, è HTML)
  stage: { fov: 40, near: 0.5, far: 60000, clearColor: 0x05070a, dpr: quality.pick(1.5, 1.25, 1.15) },
  damping: 6,
  fallback: initFallback,
  async build(ctx) {
    sim = await buildScene(ctx);
    return sim;
  },
});
