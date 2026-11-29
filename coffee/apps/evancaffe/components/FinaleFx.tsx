'use client';
// Regia di scroll della sezione #finale (il markup è renderizzato dal server: niente idratazione superflua).
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';

export default function FinaleFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('finale');
    initMotion();
    const mm = gsap.matchMedia();
    const cancel = defer(9, () => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 75%', end: 'top 5%', scrub: 0.4 } });
      tl.fromTo(q('.fin-shutter i:first-child'), { xPercent: 0 }, { xPercent: -101, ease: 'steps(10)' }, 0)
        .fromTo(q('.fin-shutter i:last-child'), { xPercent: 0 }, { xPercent: 101, ease: 'steps(10)' }, 0)
        .fromTo(q('.fin-bg img'), { scale: 1.18 }, { scale: 1, ease: 'none' }, 0);
      gsap.from(q('.fin-content h2 .row > span'), { yPercent: 110, duration: 0.8, ease: 'steps(6)', stagger: 0.1, scrollTrigger: { trigger: q('.fin-content')[0], start: 'top 60%' } });
      gsap.from(q('.fin-ctas > *, .fin-meta > *'), { y: 24, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.06, scrollTrigger: { trigger: q('.fin-content')[0], start: 'top 50%' } });
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}
