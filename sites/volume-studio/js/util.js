// Utilità condivise dalle sezioni di 2Buttons.
import { THREE, gsap, ScrollTrigger, isMobile, reducedMotion } from '../_shared/engine/core.js';

/**
 * Renderer WebGL per un canvas di sezione (non a tutto schermo fisso: vive nello sticky della sezione).
 * - si ridimensiona sul box del canvas
 * - disegna solo quando la sezione è vicina alla vista (IntersectionObserver), così le altre scene non consumano
 * - DPR massimo 1.5 (1.25 su mobile)
 * onFrame(t, dt) viene chiamato a ogni frame attivo; deve fare lui il renderer.render(...) oppure lasciar fare a render().
 */
export function sectionGL({ canvas, section = canvas.closest('section'), alpha = true, antialias = true, clearColor = 0x000000, clearAlpha = 0, dprMax = 1.5, margin = '25% 0px' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : Math.min(dprMax, 1.5));
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(clearColor, clearAlpha);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const api = { renderer, active: false, w: 1, h: 1, frames: [], resizers: [] };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    api.w = Math.max(1, Math.round(r.width));
    api.h = Math.max(1, Math.round(r.height));
    renderer.setSize(api.w, api.h, false);
    api.resizers.forEach((fn) => fn(api.w, api.h));
  };
  api.onResize = (fn) => { api.resizers.push(fn); fn(api.w, api.h); };
  api.onFrame = (fn) => { api.frames.push(fn); };
  resize();
  new ResizeObserver(resize).observe(canvas);

  const io = new IntersectionObserver(([e]) => { api.active = e.isIntersecting; }, { rootMargin: margin });
  io.observe(section);

  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!api.active) return;
    const t = now / 1000;
    api.frames.forEach((fn) => fn(t, dt));
  });
  return api;
}

/** Stato 0..1 che segue lo scroll della sezione (sticky): p = 0 quando la sezione entra in cima, 1 quando la si lascia. */
export function sectionProgress(section, { start = 'top top', end = 'bottom bottom', scrub = true, onUpdate } = {}) {
  const state = { p: 0, v: 0 };
  ScrollTrigger.create({
    trigger: section, start, end, scrub,
    onUpdate: (self) => { state.p = self.progress; state.v = self.getVelocity(); if (onUpdate) onUpdate(state.p, self); },
  });
  return state;
}

/** Lettere che girano al passaggio (effetto 148): avvolge ogni lettera in .flip__l con la copia in ::after. */
export function flipLetters(el) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const wrap = document.createElement('span');
  wrap.className = 'flip';
  wrap.setAttribute('aria-hidden', 'true');
  [...text].forEach((ch, i) => {
    const s = document.createElement('span');
    s.className = 'flip__l';
    s.style.setProperty('--i', i);
    s.dataset.l = ch === ' ' ? ' ' : ch;
    s.textContent = ch === ' ' ? ' ' : ch;
    wrap.appendChild(s);
  });
  el.appendChild(wrap);
}

/** Carica un'immagine come texture (risoluzione ridotta su mobile: file "-s.webp"). */
export function imgTexture(base, { small = isMobile } = {}) {
  const url = `${base}${small ? '-s' : ''}.webp`;
  return new Promise((resolve) => {
    new THREE.TextureLoader().load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.generateMipmaps = true;
      resolve(tex);
    }, undefined, () => resolve(null));
  });
}

/** Lerp esponenziale indipendente dal frame rate. */
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));

export { THREE, gsap, ScrollTrigger, isMobile, reducedMotion };
