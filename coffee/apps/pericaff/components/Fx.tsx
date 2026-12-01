'use client';
// Effetti «occhio di bue»: la sala si abbassa e un seguipersona caldo insegue il puntatore con il ritardo di un
// operatore di proiezione; sui comandi il cerchio si stringe. Un solo elemento spostato con transform (scalato ×9:
// niente ridisegno a tutto schermo). I bottoni si spostano verso la luce. Solo puntatore fine; niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

export default function Fx() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      // touch: ogni tocco è un lampo di proiettore che si apre dal dito e si spegne
      const t = root.current!;
      const tr = t.querySelector<HTMLElement>('.spot-rim')!;
      const tap = (e: MouseEvent) => {
        gsap.set(t, { autoAlpha: 1 });
        gsap.set(tr, { x: e.clientX, y: e.clientY });
        gsap.fromTo(tr, { scale: 0.15, opacity: 1 }, { scale: 1.25, opacity: 0, duration: 0.9, ease: 'power3.out', overwrite: true });
      };
      const stopTap = onReveal(() => window.addEventListener('click', tap, { passive: true }));
      return () => { stopTap(); window.removeEventListener('click', tap); };
    }
    const el = root.current!;
    const spot = el.querySelector<HTMLElement>('.spot')!;
    const rim = el.querySelector<HTMLElement>('.spot-rim')!;
    const off: Array<() => void> = [];
    const stop = onReveal(() => {
      const sx = gsap.quickTo(spot, 'x', { duration: 0.9, ease: 'power3.out' });
      const sy = gsap.quickTo(spot, 'y', { duration: 0.9, ease: 'power3.out' });
      const rx = gsap.quickTo(rim, 'x', { duration: 0.9, ease: 'power3.out' });
      const ry = gsap.quickTo(rim, 'y', { duration: 0.9, ease: 'power3.out' });
      gsap.set([spot, rim], { x: window.innerWidth / 2, y: window.innerHeight / 2 });
      let shown = false; let hot = false;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) { shown = true; gsap.to(el, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }); }
        sx(e.clientX); sy(e.clientY); rx(e.clientX); ry(e.clientY);
        const h = !!(e.target as Element | null)?.closest?.('a, button, [role="button"], input, label');
        if (h !== hot) {
          hot = h;
          gsap.to(spot, { scale: h ? 6.2 : 9, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
          gsap.to(rim, { scale: h ? 0.62 : 1, opacity: h ? 1 : 0.6, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
        }
      };
      const leave = () => { shown = false; gsap.to(el, { autoAlpha: 0, duration: 0.6 }); };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });

      document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
        const m = (e: PointerEvent) => { const r = btn.getBoundingClientRect(); gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.2, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.5, ease: 'power3.out', overwrite: 'auto' }); };
        const out = () => gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
        btn.addEventListener('pointermove', m, { passive: true });
        btn.addEventListener('pointerleave', out);
        off.push(() => { btn.removeEventListener('pointermove', m); btn.removeEventListener('pointerleave', out); gsap.set(btn, { clearProps: 'transform' }); });
      });
    });
    return () => { stop(); off.forEach((f) => f()); };
  }, []);
  return (
    <div ref={root} className="fx" aria-hidden="true">
      <i className="spot" /><i className="spot-rim" />
    </div>
  );
}
