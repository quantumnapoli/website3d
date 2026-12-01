'use client';
// Effetti «visita guidata»: il puntatore è il dito del custode. Un piccolo disco di bronzo lo segue; davanti a
// un'opera del catalogo diventa un cartellino «Vedi» e la cornice si inclina verso chi guarda, come un quadro
// osservato di sbieco. Eventi delegati (le opere cambiano con la sala). Solo puntatore fine; niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

export default function Fx() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      // touch: il disco di bronzo pulsa una volta nel punto toccato, come un dito che indica un dettaglio
      const t = root.current!;
      const td = t.querySelector<HTMLElement>('.eye')!;
      const tap = (e: MouseEvent) => {
        gsap.set(t, { autoAlpha: 1 });
        gsap.set(td, { x: e.clientX, y: e.clientY });
        gsap.fromTo(td, { scale: 0.1, opacity: 0.85 }, { scale: 0.75, opacity: 0, duration: 0.8, ease: 'power3.out', overwrite: true });
      };
      const stopTap = onReveal(() => window.addEventListener('click', tap, { passive: true }));
      return () => { stopTap(); window.removeEventListener('click', tap); };
    }
    const el = root.current!;
    const disc = el.querySelector<HTMLElement>('.eye')!;
    const off: Array<() => void> = [];
    const stop = onReveal(() => {
      const dx = gsap.quickTo(disc, 'x', { duration: 0.28, ease: 'power3.out' });
      const dy = gsap.quickTo(disc, 'y', { duration: 0.28, ease: 'power3.out' });
      let shown = false; let pic: HTMLElement | null = null; let mode = '';
      const release = (p: HTMLElement) => gsap.to(p, { rotationX: 0, rotationY: 0, y: 0, duration: 1.1, ease: 'power3.out', overwrite: 'auto' });
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) { shown = true; gsap.to(el, { autoAlpha: 1, duration: 0.4 }); }
        dx(e.clientX); dy(e.clientY);
        const t = e.target as Element | null;
        const p = t?.closest?.<HTMLElement>('.work-card a.pic') ?? null;
        if (p !== pic) { if (pic) release(pic); pic = p; if (p) gsap.set(p, { transformPerspective: 900 }); }
        if (p) {
          const r = p.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5; const py = (e.clientY - r.top) / r.height - 0.5;
          gsap.to(p, { rotationY: px * 11, rotationX: -py * 8, y: -6, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
        }
        const m = p ? 'work' : t?.closest?.('a, button, [role="button"], [role="tab"], input, label') ? 'hot' : '';
        if (m !== mode) { mode = m; disc.dataset.mode = m; }
      };
      const leave = () => { shown = false; if (pic) { release(pic); pic = null; } gsap.to(el, { autoAlpha: 0, duration: 0.3 }); };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });
    });
    return () => { stop(); off.forEach((f) => f()); };
  }, []);
  return (
    <div ref={root} className="fx" aria-hidden="true">
      <span className="eye"><span className="eye-d"><b>Vedi</b></span></span>
    </div>
  );
}
