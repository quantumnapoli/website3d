'use client';
// Effetti del Lab: le schede dei dieci progetti si inclinano verso il puntatore come stampe tenute in mano, con un
// riflesso che scorre sull'anteprima; i collegamenti principali sono leggermente magnetici.
// Solo puntatore fine, solo transform/opacity; niente con reduced-motion.
import { useEffect } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

export default function Fx() {
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const off: Array<() => void> = [];
    const stop = onReveal(() => {
      let cur: HTMLElement | null = null;
      const release = (c: HTMLElement) => gsap.to(c, { rotationX: 0, rotationY: 0, duration: 1, ease: 'power3.out', overwrite: 'auto' });
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const c = (e.target as Element | null)?.closest?.<HTMLElement>('.card') ?? null;
        if (c !== cur) { if (cur) { release(cur); cur.classList.remove('fx-on'); } cur = c; if (c) { gsap.set(c, { transformPerspective: 1400 }); c.classList.add('fx-on'); } }
        if (!c) return;
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5; const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(c, { rotationY: px * 5, rotationX: -py * 4, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
        c.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
        c.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
      };
      const leave = () => { if (cur) { release(cur); cur.classList.remove('fx-on'); cur = null; } };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });
    });
    return () => { stop(); off.forEach((f) => f()); };
  }, []);
  return null;
}
