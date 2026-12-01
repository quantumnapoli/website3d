'use client';
// Effetti «carezza sul velluto»: passando la mano sul velluto il pelo cambia verso e la luce lo segue. Due riflessi
// (uno cremisi largo e lento, uno d'oro stretto e rapido) inseguono il puntatore con ritardi diversi, così la scia
// si allunga quando ci si muove in fretta. Su touch il riflesso vaga da solo, lentissimo (solo CSS).
// Solo transform/opacity, nessun blend-mode. Niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

export default function Fx() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = root.current!;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const off: Array<() => void> = [];
    const stop = onReveal(() => {
      if (!fine) { el.classList.add('is-drift'); gsap.to(el, { autoAlpha: 1, duration: 2 }); return; }
      const a = el.querySelector<HTMLElement>('.nap-a')!;
      const b = el.querySelector<HTMLElement>('.nap-b')!;
      const ax = gsap.quickTo(a, 'x', { duration: 1.5, ease: 'power3.out' });
      const ay = gsap.quickTo(a, 'y', { duration: 1.5, ease: 'power3.out' });
      const bx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
      const by = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
      gsap.set([a, b], { x: window.innerWidth * 0.6, y: window.innerHeight * 0.4 });
      let shown = false; let px = 0; let py = 0;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) { shown = true; gsap.to(el, { autoAlpha: 1, duration: 1.4, ease: 'power2.out' }); }
        ax(e.clientX); ay(e.clientY); bx(e.clientX); by(e.clientY);
        // il riflesso d'oro si stira nella direzione della carezza
        const sp = Math.min(Math.hypot(e.clientX - px, e.clientY - py), 90);
        const ang = (Math.atan2(e.clientY - py, e.clientX - px) * 180) / Math.PI;
        px = e.clientX; py = e.clientY;
        gsap.to(b, { rotation: ang, scaleX: 1 + sp / 38, scaleY: 1 - sp / 260, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(b, { scaleX: 1, scaleY: 1, duration: 1.2, delay: 0.25, ease: 'power3.out', overwrite: false });
      };
      const leave = () => { shown = false; gsap.to(el, { autoAlpha: 0, duration: 0.8 }); };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });
    });
    return () => { stop(); off.forEach((f) => f()); };
  }, []);
  return (
    <div ref={root} className="fx" aria-hidden="true">
      <i className="nap-a" /><i className="nap-b" />
    </div>
  );
}
