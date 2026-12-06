import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Smooth scroll (Lenis) driven by the GSAP ticker, in sync with ScrollTrigger. One instance per app. */
let lenis: Lenis | null = null;
let tick: ((t: number) => void) | null = null;

export const scrollState = { velocity: 0, y: 0 };

export function initScroll(reducedMotion: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  if (lenis || reducedMotion) return lenis;
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), wheelMultiplier: 0.9, touchMultiplier: 1.4 });
  lenis.on('scroll', (l: Lenis) => {
    scrollState.velocity = l.velocity;
    scrollState.y = l.scroll;
    ScrollTrigger.update();
  });
  tick = (t: number) => lenis?.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function scrollToY(y: number, opts: { duration?: number; immediate?: boolean } = {}) {
  if (lenis) lenis.scrollTo(y, { duration: opts.duration ?? 1.4, immediate: opts.immediate, force: true });
  else window.scrollTo({ top: y, behavior: opts.immediate ? 'auto' : 'smooth' });
}

export function stopScroll() { lenis?.stop(); }
export function startScroll() { lenis?.start(); }
export function getLenis() { return lenis; }
