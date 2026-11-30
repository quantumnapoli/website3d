'use client';
// Regia di scroll della sezione #azienda (il markup è renderizzato dal server: niente idratazione superflua).
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';

export default function AziendaFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('azienda');
    initMotion();
    const mm = gsap.matchMedia();
    const cancel = defer(2, () => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root);
      gsap.from(q('.az-title .row > span'), { yPercent: 110, duration: 0.8, ease: 'steps(6)', stagger: 0.1, scrollTrigger: { trigger: q('.az-title')[0], start: 'top 80%' } });
      gsap.fromTo(q('.az-photo figure'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1, ease: 'steps(10)', scrollTrigger: { trigger: q('.az-photo')[0], start: 'top 80%' } });
      gsap.fromTo(q('.az-photo img'), { yPercent: -6, scale: 1.08 }, { yPercent: 6, scale: 1.08, ease: 'none', scrollTrigger: { trigger: q('.az-photo')[0], start: 'top bottom', end: 'bottom top', scrub: true } });
      q('[data-count]').forEach((el: HTMLElement) => {
        const end = Number(el.dataset.count), start = Number(el.dataset.from || 0);
        const o = { v: start };
        gsap.to(o, {
          v: end, duration: end > 100 ? 1.6 : 0.8, ease: `steps(${Math.min(24, Math.max(3, Math.abs(end - start)))})`,
          onUpdate: () => { el.textContent = String(Math.round(o.v)); },
          scrollTrigger: { trigger: el, start: 'top 88%' },
        });
      });
      gsap.from(q('.stat'), { y: 30, autoAlpha: 0, duration: 0.5, ease: 'back.out(1.8)', stagger: 0.08, scrollTrigger: { trigger: q('.stats')[0], start: 'top 85%' } });
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}
