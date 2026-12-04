// Collante dell'esperienza: scroll nativo + Lenis, timeline 0..1, HUD, DEMO PLAY, stage Three.js,
// qualità adattiva, caricamento progressivo, fallback senza WebGL. Ogni sito fornisce solo build().
import * as THREE from 'three';
import {
  gsap, ScrollTrigger, createStage, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile,
} from '../core.js';
import { createTimeline, kineticSplit, progressHUD } from './scroll.js';
import { createDemo } from './demo.js';
import { adaptiveDPR, quality } from './perf.js';

/**
 * @param build async (ctx) => ({ update(p, t, dt, pointer) }) — costruisce la scena del sito.
 * @param stage opzioni di createStage (fov, clearColor, exposure, …)
 */
export async function createExperience({ build, stage: stageOpts = {}, damping = 10, demoDuration = 30, onFallback } = {}) {
  const lenis = smoothScroll();
  kineticSplit();
  const timeline = createTimeline({ damping });
  timeline.lenis = lenis;
  progressHUD(timeline);
  const demo = createDemo(timeline, { lenis, duration: demoDuration });

  const loader = document.querySelector('.loader');
  const bar = loader && loader.querySelector('.loader__bar i');
  const pct = loader && loader.querySelector('[data-loader-pct]');
  const progress = (v) => {
    if (bar) bar.style.transform = `scaleX(${v})`;
    if (pct) pct.textContent = String(Math.round(v * 100)).padStart(2, '0');
  };
  const reveal = () => {
    document.documentElement.classList.add('is-ready');
    if (loader) gsap.to(loader, { autoAlpha: 0, duration: reducedMotion ? 0.01 : 0.9, ease: 'power2.inOut', onComplete: () => loader.remove() });
    ScrollTrigger.refresh();
  };

  const api = { timeline, demo, lenis, seek: (p) => timeline.seek(p), ready: null };
  window.__exp = api;

  if (!webglAvailable()) {
    noWebGLFallback();
    gsap.ticker.add((t, dms) => timeline.tick(dms / 1000));
    if (onFallback) onFallback();
    if (document.fonts) await document.fonts.ready;
    progress(1);
    reveal();
    api.ready = Promise.resolve();
    return api;
  }

  const stage = createStage({ fov: 35, clearAlpha: 1, ...stageOpts });
  stage.renderer.shadowMap.autoUpdate = true;
  adaptiveDPR(stage);
  const ctx = { THREE, gsap, ScrollTrigger, stage, timeline, quality, lenis, demo, isMobile, reducedMotion, progress };
  let scene = null;
  stage.onFrame((t, dt, pointer) => {
    timeline.tick(dt);
    if (scene) scene.update(timeline.p, t, dt, pointer);
  });
  api.stage = stage;
  api.ready = (async () => {
    if (document.fonts) await document.fonts.ready;
    progress(0.1);
    scene = await build(ctx);
    progress(1);
    scene.update(timeline.p, 0, 0.016, stage.pointer);
    // primo frame pronto prima di togliere il loader: niente schermo vuoto
    stage.renderer.compile(stage.scene, stage.camera);
    reveal();
  })();
  await api.ready;
  return api;
}

export { THREE, gsap, ScrollTrigger, isMobile, reducedMotion };
