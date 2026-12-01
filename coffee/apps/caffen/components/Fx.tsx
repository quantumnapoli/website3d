'use client';
// Effetti «tavolo da disegno»: mirino a fili d'oro con quote che segue il puntatore, schede del catalogo che si
// inclinano come lastre, bottoni magnetici. Solo puntatore fine, solo transform/opacity, niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

export default function Fx() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      // touch: ogni tocco è un rilievo. I fili si incrociano nel punto toccato, la quota lo legge, poi tutto svanisce
      const t = root.current!;
      const th = t.querySelector<HTMLElement>('.fx-h')!; const tv = t.querySelector<HTMLElement>('.fx-v')!; const tt = t.querySelector<HTMLElement>('.fx-tag')!;
      const tap = (e: MouseEvent) => {
        gsap.set(th, { y: e.clientY }); gsap.set(tv, { x: e.clientX });
        gsap.set(tt, { x: Math.min(e.clientX + 10, window.innerWidth - 150), y: Math.max(e.clientY - 30, 8) });
        tt.textContent = `X ${String(Math.round(e.clientX)).padStart(4, '0')} · Y ${String(Math.round(e.clientY + window.scrollY)).padStart(5, '0')}`;
        gsap.fromTo(th, { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: 'expo.out' });
        gsap.fromTo(tv, { scaleY: 0 }, { scaleY: 1, duration: 0.45, ease: 'expo.out' });
        gsap.fromTo(t, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.7, delay: 0.55, ease: 'power2.in', overwrite: true });
      };
      const stopTap = onReveal(() => window.addEventListener('click', tap, { passive: true }));
      return () => { stopTap(); window.removeEventListener('click', tap); };
    }
    const el = root.current!;
    const h = el.querySelector<HTMLElement>('.fx-h')!;
    const v = el.querySelector<HTMLElement>('.fx-v')!;
    const tag = el.querySelector<HTMLElement>('.fx-tag')!;
    const box = el.querySelector<HTMLElement>('.fx-box')!;
    let off: Array<() => void> = [];
    const stop = onReveal(() => {
      const hy = gsap.quickTo(h, 'y', { duration: 0.35, ease: 'power3.out' });
      const vx = gsap.quickTo(v, 'x', { duration: 0.35, ease: 'power3.out' });
      const tx = gsap.quickTo(tag, 'x', { duration: 0.5, ease: 'power3.out' });
      const ty = gsap.quickTo(tag, 'y', { duration: 0.5, ease: 'power3.out' });
      const bx = gsap.quickTo(box, 'x', { duration: 0.22, ease: 'power3.out' });
      const by = gsap.quickTo(box, 'y', { duration: 0.22, ease: 'power3.out' });
      let shown = false;
      let last = 0;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) { shown = true; gsap.to(el, { autoAlpha: 1, duration: 0.4 }); }
        hy(e.clientY); vx(e.clientX); tx(e.clientX + 14); ty(e.clientY + 14); bx(e.clientX); by(e.clientY);
        if (e.timeStamp - last > 60) {
          last = e.timeStamp;
          tag.textContent = `X ${String(Math.round(e.clientX)).padStart(4, '0')} · Y ${String(Math.round(e.clientY + window.scrollY)).padStart(5, '0')}`;
        }
        const hot = !!(e.target as Element | null)?.closest?.('a, button, [role="button"], input, select, label');
        el.classList.toggle('is-hot', hot);
      };
      const leave = () => { shown = false; gsap.to(el, { autoAlpha: 0, duration: 0.3 }); };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });

      // lastre: le schede del catalogo si inclinano verso il puntatore
      document.querySelectorAll<HTMLElement>('.card').forEach((card) => {
        const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
        const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
        gsap.set(card, { transformPerspective: 1100, transformOrigin: '50% 50%' });
        const m = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          ry(px * 7); rx(-py * 5);
          card.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
          card.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
        };
        const out = () => { rx(0); ry(0); };
        card.addEventListener('pointermove', m, { passive: true });
        card.addEventListener('pointerleave', out);
        card.classList.add('fx-slab');
        off.push(() => { card.removeEventListener('pointermove', m); card.removeEventListener('pointerleave', out); card.classList.remove('fx-slab'); gsap.set(card, { clearProps: 'transform' }); });
      });

      // bottoni magnetici
      document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
        const mx = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' });
        const my = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' });
        const m = (e: PointerEvent) => { const r = btn.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.22); my((e.clientY - r.top - r.height / 2) * 0.3); };
        const out = () => { mx(0); my(0); };
        btn.addEventListener('pointermove', m, { passive: true });
        btn.addEventListener('pointerleave', out);
        off.push(() => { btn.removeEventListener('pointermove', m); btn.removeEventListener('pointerleave', out); gsap.set(btn, { clearProps: 'transform' }); });
      });
    });
    return () => { stop(); off.forEach((f) => f()); off = []; };
  }, []);
  return (
    <div ref={root} className="fx" aria-hidden="true">
      <i className="fx-h" /><i className="fx-v" /><i className="fx-box"><b /></i><span className="fx-tag mono">X 0000 · Y 00000</span>
    </div>
  );
}
