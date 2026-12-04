// Performance management: livello di qualità per dispositivo, densità di pixel adattiva,
// zone di scena accese solo quando servono (niente draw call per ciò che è fuori dalla battuta).
import { isMobile, reducedMotion } from '../core.js';

const cores = navigator.hardwareConcurrency || 4;
const mem = navigator.deviceMemory || 4;
export const tier = isMobile ? 'low' : (cores <= 4 || mem <= 4) ? 'mid' : 'high';
export const quality = {
  tier,
  mobile: isMobile,
  reducedMotion,
  shadows: tier !== 'low',
  shadowSize: tier === 'high' ? 2048 : 1024,
  particles: tier === 'high' ? 1 : tier === 'mid' ? 0.6 : 0.33,
  segments: tier === 'low' ? 0.6 : 1,
};

/**
 * DPR adattivo: misura il tempo medio dei frame ogni ~1 s e scala la densità di pixel
 * tra min e max per restare sopra l'obiettivo (60 fps desktop, 30 fps mobile).
 */
export function adaptiveDPR(stage, { min = 0.65, max = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5), targetMs = isMobile ? 30 : 17.5 } = {}) {
  let dpr = max, acc = 0, n = 0, cool = 0;
  stage.renderer.setPixelRatio(dpr);
  stage.onFrame((t, dt) => {
    acc += dt * 1000; n++;
    if (acc < 1000) return;
    const avg = acc / n;
    acc = 0; n = 0;
    if (cool > 0) { cool--; return; }
    let next = dpr;
    if (avg > targetMs * 1.25) next = Math.max(min, dpr - 0.15);
    else if (avg < targetMs * 0.75) next = Math.min(max, dpr + 0.1);
    if (Math.abs(next - dpr) > 0.01) {
      dpr = next;
      stage.renderer.setPixelRatio(dpr);
      stage.renderer.setSize(window.innerWidth, window.innerHeight, false);
      cool = 2;
    }
  });
  return { get dpr() { return dpr; } };
}

/** Zone: gruppi visibili solo in un intervallo della timeline (con margine), per tagliare draw call. */
export function zones(list) {
  return (p) => {
    for (const z of list) {
      const on = p >= z.from && p <= z.to;
      if (z.group.visible !== on) z.group.visible = on;
    }
  };
}

/** Esegue una funzione costosa al primo momento libero (caricamento progressivo della scena). */
export const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 120 }) : setTimeout(r, 16)));
