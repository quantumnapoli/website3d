'use client';
// Regia di scroll della sezione #formati (il markup è renderizzato dal server: niente idratazione superflua).
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';
import { COMPS, AX } from '@/lib/formati-data';

export default function FormatiFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('formati');
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    const cancel = defer(4, () => {
    mm.add({ desk: '(min-width: 768px) and (prefers-reduced-motion: no-preference)', mob: '(max-width: 767px) and (prefers-reduced-motion: no-preference)' }, (ctx) => {
      const { desk } = ctx.conditions as { desk: boolean; mob: boolean };
      if (!desk) {
        gsap.from(q('.comp'), { y: 40, autoAlpha: 0, duration: 0.5, ease: 'back.out(1.7)', stagger: { each: 0.05 }, scrollTrigger: { trigger: q('.comp')[0], start: 'top 88%' } });
        return;
      }
      const board = q('.board')[0] as HTMLElement;
      const comps = q('.comp') as HTMLElement[];
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top top', end: '+=230%', pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true },
      });
      tl.to({}, { duration: 1 }, 0);
      // apertura serranda (continua quella dell'anatomia)
      tl.fromTo(q('.louvers i'), { scaleY: 1.02 }, { scaleY: 0, duration: 0.14, ease: 'steps(4)', stagger: { each: 0.008, from: 'end' } }, 0);
      tl.fromTo(q('.board-head'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'steps(4)' }, 0.1);
      // fase 1: pacco assemblato al centro
      comps.forEach((c, i) => {
        const d = COMPS[i];
        tl.fromTo(c,
          { x: () => (0.5 - d.x) * board.clientWidth, y: () => (AX - d.y) * board.clientHeight, scale: 0.55, rotation: (i % 2 ? 1 : -1) * (4 + i), autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.05, ease: 'steps(3)' }, 0.12 + i * 0.008);
      });
      tl.fromTo(q('.axis'), { scaleX: 0 }, { scaleX: 1, duration: 0.18, ease: 'steps(12)' }, 0.22);
      // fase 2: esplosione lungo l'asse, aggancio con overshoot
      comps.forEach((c, i) => {
        tl.to(c, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.2, ease: 'back.out(1.5)' }, 0.34 + Math.abs(i - 6) * 0.018);
        tl.fromTo(c.querySelector('.lbl'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03, ease: 'steps(3)' }, 0.5 + Math.abs(i - 6) * 0.018);
      });
      tl.fromTo(q('.stem'), { scaleY: 0 }, { scaleY: 1, duration: 0.1, ease: 'steps(6)', stagger: 0.01 }, 0.6);
      // fase 3: parallasse multilivello
      comps.forEach((c, i) => tl.to(c.querySelector('.shot'), { y: -36 * COMPS[i].depth, duration: 0.3 }, 0.7));
      tl.to(q('.axis-v'), { autoAlpha: 0.2, duration: 0.2 }, 0.75);
      tl.fromTo(q('.cartiglio'), { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 0.05, ease: 'back.out(2)' }, 0.8);
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}
