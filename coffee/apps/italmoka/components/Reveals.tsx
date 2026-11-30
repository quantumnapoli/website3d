'use client';
// Titoli che emergono dal buio riga per riga (SplitText con maschera), solo senza reduced-motion.
// Lo split avviene solo quando il titolo entra nel viewport: niente lavoro di layout durante il caricamento.
import { useEffect } from 'react';
import { gsap, initMotion, ScrollTrigger } from '@lab/kit/motion';
import { SplitText } from 'gsap/SplitText';
import { deferSetup } from '@/lib/defer';

export default function Reveals() {
  useEffect(() => deferSetup(() => {
    initMotion();
    gsap.registerPlugin(SplitText);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const splits: SplitText[] = [];
      const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]')).map((el) =>
        ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          once: true,
          onEnter: () => {
            const st = SplitText.create(el, { type: 'lines', mask: 'lines' });
            splits.push(st);
            gsap.from(st.lines, { yPercent: 110, duration: 1.4, ease: 'power4.out', stagger: 0.1, delay: 0.1 });
          },
        }),
      );
      return () => { triggers.forEach((t) => t.kill()); splits.forEach((s) => s.revert()); };
    });
    return () => mm.revert();
  }), []);
  return null;
}
