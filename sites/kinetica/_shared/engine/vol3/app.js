// Vol. 03 — avvio dell'esperienza: scroll (Lenis + timeline 0..1), stage, caricamento a tappe con progresso
// reale, fallback senza WebGL, reduced-motion, API di prova window.__exp. Il sito fornisce build() e il proprio loader.
import * as THREE from 'three';
import { gsap, ScrollTrigger, smoothScroll } from '../core.js';
import { createTimeline } from '../immersive/scroll.js';
import { createStage, webglAvailable, quality, reducedMotion, isMobile } from './stage.js';

export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
export const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 150 }) : setTimeout(r, 16)));

/**
 * @param build     async (ctx) => ({ update(p, t, dt, pointer), restore?() })
 *                  ctx = { THREE, gsap, ScrollTrigger, stage, timeline, quality, lenis, load, isMobile, reducedMotion }
 *                  ctx.load([{ label, weight, run }]) esegue le tappe in sequenza, cede il passo al browser tra una
 *                  e l'altra (niente blocchi lunghi del thread principale) e aggiorna il loader col peso completato.
 * @param loader    { progress(v, label), done() }: il loader del sito, disegnato dal sito. v è 0..1 reale.
 * @param stage     opzioni di createStage
 * @param fallback  () => void, chiamata quando WebGL2 non c'è (la pagina resta leggibile con html.no-webgl)
 */
export async function createApp({ build, loader = {}, stage: stageOpts = {}, damping = 8, smooth = true, fallback } = {}) {
  const progress = (v, label) => { if (loader.progress) loader.progress(Math.max(0, Math.min(1, v)), label); };
  const reveal = async () => {
    document.documentElement.classList.add('is-ready');
    ScrollTrigger.refresh();
    if (loader.done) await loader.done();
  };

  const api = { ready: null, timeline: null, stage: null, quality, seek: () => {} };
  window.__exp = api;

  if (!webglAvailable()) {
    document.documentElement.classList.add('no-webgl');
    const c = document.querySelector('#gl');
    if (c) c.style.display = 'none';
    api.ready = (async () => {
      if (document.fonts) await document.fonts.ready;
      if (fallback) fallback();
      progress(1, 'ready');
      await reveal();
    })();
    await api.ready;
    return api;
  }

  const lenis = smooth ? smoothScroll() : null;
  const timeline = createTimeline({ damping });
  timeline.lenis = lenis;
  api.timeline = timeline;
  api.seek = (p) => timeline.seek(p);

  const stage = createStage(stageOpts);
  api.stage = stage;

  let done = 0, total = 0;
  async function load(tasks) {
    total += tasks.reduce((s, t) => s + (t.weight || 1), 0);
    const out = [];
    for (const t of tasks) {
      out.push(await t.run());
      done += t.weight || 1;
      progress(done / total, t.label);
      await nextFrame();
    }
    return out;
  }

  const ctx = { THREE, gsap, ScrollTrigger, stage, timeline, quality, lenis, load, progress, isMobile, reducedMotion, nextFrame, idle };
  let scene = null;
  stage.onFrame((t, dt, pointer) => {
    timeline.tick(dt);
    if (scene) scene.update(timeline.p, t, dt, pointer);
  });
  stage.onRestore(() => { if (scene && scene.restore) scene.restore(); });

  api.ready = (async () => {
    if (document.fonts) await document.fonts.ready;
    scene = await build(ctx);
    api.scene = scene;
    // primo fotogramma completo prima di togliere il loader: niente schermo vuoto, niente scatto all'ingresso
    scene.update(timeline.p, stage.time, 0.016, stage.pointer);
    stage.render(stage.time, 0.016);
    await nextFrame();
    progress(1, 'ready');
    await reveal();
  })();
  await api.ready;
  return api;
}

export { THREE, gsap, ScrollTrigger };
