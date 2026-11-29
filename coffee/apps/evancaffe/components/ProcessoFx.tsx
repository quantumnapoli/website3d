'use client';
// Regia di scroll della sezione #processo (il markup è renderizzato dal server: niente idratazione superflua).
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';

export default function ProcessoFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('processo');
    initMotion();
    const mm = gsap.matchMedia();
    const cancel = defer(6, () => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root);
      gsap.to(q('.steps .rail'), { scaleY: 1, ease: 'none', scrollTrigger: { trigger: q('.steps')[0], start: 'top 60%', end: 'bottom 70%', scrub: true } });
      q('.step').forEach((s: HTMLElement) => {
        gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 75%' } })
          .from(s.querySelector('.partno'), { scale: 0, rotation: -90, duration: 0.5, ease: 'back.out(2.5)' }, 0)
          .from(s.querySelectorAll('h3, blockquote, p'), { autoAlpha: 0, x: 30, duration: 0.5, ease: 'steps(5)', stagger: 0.06 }, 0);
      });
      gsap.fromTo(q('.pr-photo img'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'steps(12)', scrollTrigger: { trigger: q('.pr-photo')[0], start: 'top 80%' } });
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}
