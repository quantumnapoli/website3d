// MANTECA — piccoli attrezzi comuni a home, pagine dei gusti e passaggi.
import { gsap, clamp } from './_shared/engine/flat/index.js';
export const ROOT = new URL('./', import.meta.url).href;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const mix = (a, b, t) => a + (b - a) * t;
export const liscio = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const tratto = (a, b, x) => clamp((x - a) / (b - a));
export const molla = gsap.parseEase('back.out(1.5)');
export const fuori = gsap.parseEase('power3.out');

// misure dello schermo: su telefono l'altezza non cambia quando la barra del browser si nasconde
export const L = { w: 0, h: 0, mob: false };
export function misura() {
  const w = document.documentElement.clientWidth, h = innerHeight;
  if (w === L.w && matchMedia('(pointer: coarse)').matches && Math.abs(h - L.h) < 140) return false;
  L.w = w; L.h = h; L.mob = w <= 760 || w / h < 0.85;
  document.documentElement.style.setProperty('--vh', `${h / 100}px`);
  return true;
}

// Mette un'immagine con il centro in (x, y), altezza H e rotazione: si muove solo la transform.
export function metti(el, x, y, H, rot = 0, sx = 1, sy = 1) {
  const bh = el._bh || (el._bh = el.offsetHeight), bw = el._bw || (el._bw = el.offsetWidth);
  const s = H / (bh || 1);
  el._posa = { x, y, H, rot };
  el.style.transform = `translate3d(${(x - bw / 2).toFixed(2)}px,${(y - bh / 2).toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg) scale(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)})`;
}
export const mostra = (el, si) => { if (el._on !== si) { el._on = si; el.style.visibility = si ? 'visible' : 'hidden'; } };

// posa del cono: a riposo nella home e all'inizio della pagina del gusto (serve al volo tra le due)
export const posaHome = () => (L.mob ? { x: L.w * 0.5, y: L.h * 0.375, H: L.h * 0.47, rot: 3 } : { x: L.w * 0.53, y: L.h * 0.545, H: L.h * 0.78, rot: 5 });
export const posaGusto = () => (L.mob ? { x: L.w * 0.5, y: L.h * 0.41, H: L.h * 0.56, rot: -5 } : { x: L.w * 0.62, y: L.h * 0.56, H: L.h * 0.92, rot: 7 });
// la parola gigante riempie la larghezza dello schermo senza superare una certa altezza: si misura davvero
export function adattaParola(el) {
  el.style.fontSize = '100px';
  const r = document.createRange(); r.selectNodeContents(el);
  const l = r.getBoundingClientRect().width || 400;
  el.style.fontSize = `${Math.min(L.h * (L.mob ? 0.2 : 0.4), (L.w * (L.mob ? 0.925 : 0.955) * 100) / l).toFixed(1)}px`;
}
