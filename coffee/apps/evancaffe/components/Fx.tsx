'use client';
// Effetti «aggancio»: un mirino a quattro squadrette segue il puntatore a scatti, come un sistema di visione industriale.
// Quando passa su un comando lo aggancia: le squadrette si aprono fino ai suoi angoli e la targhetta ne legge tipo e misura.
// Solo transform (quattro elementi indipendenti: nessuna larghezza/altezza animata). Solo puntatore fine.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

const KIND: Record<string, string> = { A: 'LINK', BUTTON: 'CMD', INPUT: 'INPUT', SELECT: 'SEL', LABEL: 'OPT', SUMMARY: 'TOGGLE' };

export default function Fx() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      // touch: il mirino aggancia per un istante il comando toccato (o segna il punto), poi rilascia
      const t = root.current!;
      const tc = Array.from(t.querySelectorAll<HTMLElement>('.rt-c'));
      const tap = (e: MouseEvent) => {
        const hit = (e.target as Element | null)?.closest?.('a, button, input, select, label, summary, [role="button"]');
        const r = hit ? hit.getBoundingClientRect() : new DOMRect(e.clientX - 16, e.clientY - 16, 32, 32);
        const x0 = r.left - 6; const y0 = r.top - 6; const x1 = r.right + 6; const y1 = r.bottom + 6;
        const from = [[x0 - 16, y0 - 16], [x1 + 16, y0 - 16], [x0 - 16, y1 + 16], [x1 + 16, y1 + 16]];
        const to = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
        tc.forEach((el2, i) => gsap.fromTo(el2, { x: from[i][0], y: from[i][1] }, { x: to[i][0], y: to[i][1], duration: 0.2, ease: 'steps(4)', overwrite: true }));
        gsap.fromTo(t, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, delay: 0.5, ease: 'steps(3)', overwrite: true });
      };
      const stopTap = onReveal(() => window.addEventListener('click', tap, { passive: true }));
      return () => { stopTap(); window.removeEventListener('click', tap); };
    }
    const el = root.current!;
    const c = Array.from(el.querySelectorAll<HTMLElement>('.rt-c'));
    const tag = el.querySelector<HTMLElement>('.rt-tag')!;
    const dot = el.querySelector<HTMLElement>('.rt-dot')!;
    const off: Array<() => void> = [];
    const stop = onReveal(() => {
      let target: Element | null = null; let cx = 0; let cy = 0; let shown = false;
      const place = (x0: number, y0: number, x1: number, y1: number, dur: number) => {
        const o = { duration: dur, ease: dur > 0.12 ? 'steps(4)' : 'none', overwrite: 'auto' as const };
        gsap.to(c[0], { x: x0, y: y0, ...o }); gsap.to(c[1], { x: x1, y: y0, ...o });
        gsap.to(c[2], { x: x0, y: y1, ...o }); gsap.to(c[3], { x: x1, y: y1, ...o });
        gsap.to(tag, { x: x0, y: y1 + 10, ...o });
      };
      const free = () => place(cx - 15, cy - 15, cx + 15, cy + 15, target === null ? 0.07 : 0.2);
      const lock = (dur: number) => {
        if (!target) return;
        const r = target.getBoundingClientRect();
        place(r.left - 7, r.top - 7, r.right + 7, r.bottom + 7, dur);
      };
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        cx = e.clientX; cy = e.clientY;
        if (!shown) { shown = true; gsap.to(el, { autoAlpha: 1, duration: 0.2, ease: 'steps(3)' }); }
        gsap.set(dot, { x: cx, y: cy });
        const hit = (e.target as Element | null)?.closest?.('a, button, input, select, label, summary, [role="button"]') ?? null;
        if (hit !== target) {
          const was = target; target = hit;
          el.classList.toggle('is-lock', !!hit);
          if (hit) {
            const r = hit.getBoundingClientRect();
            tag.textContent = `LOCK ▸ ${KIND[hit.tagName] ?? 'OBJ'} ${Math.round(r.width)}×${Math.round(r.height)}`;
            lock(0.2);
          } else { target = was; free(); target = null; }
        } else if (!hit) free();
      };
      const onScroll = () => { if (target) lock(0); };
      const leave = () => { shown = false; gsap.to(el, { autoAlpha: 0, duration: 0.2 }); };
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); window.removeEventListener('scroll', onScroll); document.documentElement.removeEventListener('pointerleave', leave); });
    });
    return () => { stop(); off.forEach((f) => f()); };
  }, []);
  return (
    <div ref={root} className="rt" aria-hidden="true">
      <i className="rt-c rt-tl" /><i className="rt-c rt-tr" /><i className="rt-c rt-bl" /><i className="rt-c rt-br" />
      <i className="rt-dot" /><span className="rt-tag">LOCK</span>
    </div>
  );
}
