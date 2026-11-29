// Motore di movimento: GSAP + ScrollTrigger + Lenis (smooth scroll leggero) con rispetto di
// prefers-reduced-motion. Espone window.__lab per i test automatici.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

export { gsap, ScrollTrigger };

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches;

type MotionHandle = { lenis: Lenis | null; destroy: () => void };
let current: MotionHandle | null = null;

declare global {
  interface Window {
    __lab?: { gsap: typeof gsap; ScrollTrigger: typeof ScrollTrigger; lenis: Lenis | null; sequences: unknown[] };
  }
}

/**
 * Registra ScrollTrigger e (se non reduced-motion e non touch) Lenis agganciato al ticker GSAP.
 * Idempotente: chiamarlo più volte restituisce la stessa istanza.
 */
export function initMotion(opts: { smooth?: boolean; lerp?: number } = {}): MotionHandle {
  if (current) return current;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const smooth = (opts.smooth ?? true) && !prefersReducedMotion() && !isTouch();
  let lenis: Lenis | null = null;
  let tick: ((t: number) => void) | null = null;
  if (smooth) {
    lenis = new Lenis({ lerp: opts.lerp ?? 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    tick = (t: number) => lenis!.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }
  window.__lab = { gsap, ScrollTrigger, lenis, sequences: window.__lab?.sequences ?? [] };
  current = {
    lenis,
    destroy() {
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      ScrollTrigger.getAll().forEach((t) => t.kill());
      current = null;
    },
  };
  return current;
}

/** scroll programmatico che rispetta Lenis (ancore della nav) */
export function scrollToTarget(target: string | HTMLElement, offset = 0) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  if (current?.lenis) current.lenis.scrollTo(el, { offset });
  else el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}
