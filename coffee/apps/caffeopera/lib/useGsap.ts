'use client';
import { useEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger, initMotion } from '@lab/kit/motion';

export type MM = { reduce: boolean; mobile: boolean; desktop: boolean };

// Coda di montaggio: le sale sotto la piega si allestiscono una per task (in ordine di pagina),
// così l'avvio non diventa un unico long task. Alla fine un solo refresh di ScrollTrigger.
const queue: { run: () => void; alive: boolean }[] = [];
let flushing = false;
const idle = (cb: () => void) => {
  const w = window as unknown as { requestIdleCallback?: (c: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 120 });
  else setTimeout(cb, 16);
};
function flush() {
  if (flushing) return;
  flushing = true;
  const step = () => {
    const job = queue.shift();
    if (!job) { flushing = false; document.fonts.ready.then(() => ScrollTrigger.refresh()); return; }
    if (job.alive) job.run();
    idle(step);
  };
  idle(step);
}

/** Monta animazioni GSAP con matchMedia (desktop / mobile / reduced-motion) e revert al cleanup. */
export function useGsap(
  scope: RefObject<HTMLElement | null>,
  setup: (c: MM, el: HTMLElement) => void | (() => void),
  deps: unknown[] = [],
  opts: { defer?: boolean } = {},
) {
  useEffect(() => {
    initMotion();
    // un solo refresh a fine allestimento: niente refresh automatico extra all'evento load
    ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    const el = scope.current;
    if (!el) return;
    let mm: gsap.MatchMedia | null = null;
    const run = () => {
      const t0 = performance.now();
      mm = gsap.matchMedia(el);
      mm.add(
        { reduce: '(prefers-reduced-motion: reduce)', mobile: '(max-width: 860px)', desktop: '(min-width: 861px)' },
        (ctx) => setup(ctx.conditions as MM, el),
      );
      performance.measure(`sala:${el.id}`, { start: t0, end: performance.now() });
    };
    const job = { run, alive: true };
    if (opts.defer === false) run();
    else { queue.push(job); flush(); }
    return () => {
      job.alive = false;
      mm?.revert();
      el.querySelectorAll('.rv').forEach((e) => e.classList.remove('rv', 'in'));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Rivelazione museale: classi CSS + IntersectionObserver (niente trigger né letture di layout per elemento).
 *  start 'top NN%' → la soglia è a NN% dell'altezza della finestra. */
export function reveal(els: Element[], trigger: Element | undefined, start = 'top 80%') {
  if (!els.length || !trigger) return;
  els.forEach((e, i) => { e.classList.add('rv'); (e as HTMLElement).style.setProperty('--d', String(i)); });
  const pct = Number(/(\d+)%/.exec(start)?.[1] ?? 80);
  const io = new IntersectionObserver((en) => {
    if (en.some((x) => x.isIntersecting)) { els.forEach((e) => e.classList.add('in')); io.disconnect(); }
  }, { rootMargin: `0px 0px -${100 - pct}% 0px` });
  io.observe(trigger);
}

export { gsap, ScrollTrigger };
