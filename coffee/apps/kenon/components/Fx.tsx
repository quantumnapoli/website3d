'use client';
// Effetti «echi del tempo»: il puntatore lascia dietro di sé cinque anelli d'ottone, ognuno in ritardo sul precedente
// (il passato che insegue il presente); sugli elementi cliccabili gli anelli si chiudono in un quadrante con la lancetta.
// I bottoni tornano al loro posto con l'elastico delle lancette. Solo puntatore fine; niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

const LAGS = [0.12, 0.26, 0.44, 0.66, 0.95];

export default function Fx() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      // touch: ogni tocco è un rintocco. Gli anelli partono dal dito e si allargano in ritardo l'uno sull'altro
      const t = root.current!;
      const tr = Array.from(t.querySelectorAll<HTMLElement>('.echo'));
      const tap = (e: MouseEvent) => {
        gsap.set(t, { autoAlpha: 1 });
        gsap.set(tr, { x: e.clientX, y: e.clientY });
        gsap.fromTo(tr, { scale: 0.3, opacity: 0.9 }, { scale: 2.6, opacity: 0, duration: 1.1, ease: 'power2.out', stagger: 0.09, overwrite: true });
      };
      const stopTap = onReveal(() => window.addEventListener('click', tap, { passive: true }));
      return () => { stopTap(); window.removeEventListener('click', tap); };
    }
    const el = root.current!;
    const rings = Array.from(el.querySelectorAll<HTMLElement>('.echo'));
    const hand = el.querySelector<HTMLElement>('.echo-hand')!;
    const off: Array<() => void> = [];
    const stop = onReveal(() => {
      const xs = rings.map((r, i) => gsap.quickTo(r, 'x', { duration: LAGS[i], ease: 'power3.out' }));
      const ys = rings.map((r, i) => gsap.quickTo(r, 'y', { duration: LAGS[i], ease: 'power3.out' }));
      const hx = gsap.quickTo(hand, 'x', { duration: 0.12, ease: 'power3.out' });
      const hy = gsap.quickTo(hand, 'y', { duration: 0.12, ease: 'power3.out' });
      const hr = gsap.quickTo(hand, 'rotation', { duration: 0.6, ease: 'power3.out' });
      let shown = false; let px = 0; let py = 0; let turn = 0;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) { shown = true; gsap.to(el, { autoAlpha: 1, duration: 0.5 }); }
        xs.forEach((f) => f(e.clientX)); ys.forEach((f) => f(e.clientY)); hx(e.clientX); hy(e.clientY);
        // la lancetta gira in proporzione alla strada fatta dal puntatore
        turn += Math.hypot(e.clientX - px, e.clientY - py) * 0.9; px = e.clientX; py = e.clientY; hr(turn);
        el.classList.toggle('is-hot', !!(e.target as Element | null)?.closest?.('a, button, [role="button"], input, select, label'));
      };
      const leave = () => { shown = false; gsap.to(el, { autoAlpha: 0, duration: 0.3 }); };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });

      document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
        const m = (e: PointerEvent) => { const r = btn.getBoundingClientRect(); gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: 'power3.out', overwrite: 'auto' }); };
        const out = () => gsap.to(btn, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
        btn.addEventListener('pointermove', m, { passive: true });
        btn.addEventListener('pointerleave', out);
        off.push(() => { btn.removeEventListener('pointermove', m); btn.removeEventListener('pointerleave', out); gsap.set(btn, { clearProps: 'transform' }); });
      });
    });
    return () => { stop(); off.forEach((f) => f()); };
  }, []);
  return (
    <div ref={root} className="fx" aria-hidden="true">
      {LAGS.map((_, i) => <i key={i} className="echo" style={{ ['--i' as string]: i }}><b /></i>)}
      <i className="echo-hand" />
    </div>
  );
}
