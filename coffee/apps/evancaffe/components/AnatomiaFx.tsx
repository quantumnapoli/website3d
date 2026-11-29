'use client';
// Regia di scroll della sezione #anatomia (il markup è renderizzato dal server: niente idratazione superflua).
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';

export default function AnatomiaFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('anatomia');
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    const cancel = defer(3, () => {
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', mobile: '(max-width: 767px)' }, (ctx) => {
      const { motion, mobile } = ctx.conditions as { motion: boolean; mobile: boolean };
      if (!motion) return;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top top', end: mobile ? '+=200%' : '+=220%', pin: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true },
      });
      tl.to({}, { duration: 1 }, 0);
      tl.fromTo(q('.an-img img'), { scale: 0.86, autoAlpha: 0.2 }, { scale: 1, autoAlpha: 1, duration: 0.2, ease: 'steps(8)' }, 0);
      const pic = q('.an-img .pic')[0] as HTMLElement;
      if (mobile) tl.fromTo(pic, { x: 0 }, { x: () => -(pic.offsetWidth - el.clientWidth), duration: 0.66 }, 0.12);
      else tl.fromTo(pic, { xPercent: 0 }, { xPercent: -3, duration: 0.6 }, 0.2);
      q('.callout').forEach((c: HTMLElement, i: number) => {
        const t = 0.14 + i * 0.05;
        tl.fromTo(c.querySelector('.dot'), { scale: 0 }, { scale: 1, duration: 0.03, ease: 'back.out(3)' }, t);
        tl.fromTo(c.querySelector('.lead-line'), { scaleX: 0 }, { scaleX: 1, duration: 0.04, ease: 'steps(6)' }, t + 0.01);
        tl.fromTo(c.querySelector('.lbl'), { autoAlpha: 0, clipPath: 'inset(0 100% 0 0)' }, { autoAlpha: 1, clipPath: 'inset(0 0% 0 0)', duration: 0.04, ease: 'steps(6)' }, t + 0.03);
      });
      // serranda: le lamelle d'acciaio si chiudono a scatti
      tl.to(q('.louvers i'), { scaleY: 1.02, duration: 0.12, ease: 'steps(4)', stagger: 0.008 }, 0.82);
      tl.to(q('.louvers .stamp'), { autoAlpha: 1, duration: 0.02, ease: 'steps(2)' }, 0.96);
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}
