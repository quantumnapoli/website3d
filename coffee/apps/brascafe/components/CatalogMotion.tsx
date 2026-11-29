'use client';
// Isola client del catalogo: coreografie + filtro (Flip) sul markup statico renderizzato dal server.
import { useEffect } from 'react';
import { initMotion, gsap, ScrollTrigger } from '@lab/kit/motion';
import { Flip } from 'gsap/Flip';
import { whenEngaged } from '@/lib/engage';

export function CatalogMotion() {
  // filtro: delega sugli <button data-cat>, le card nascoste ricevono [hidden]
  useEffect(() => {
    const el = document.getElementById('tazzina')!;
    const tabs = el.querySelector<HTMLElement>('.tabs')!;
    let cur = 'tutti';
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-cat]');
      if (!b || b.dataset.cat === cur) return;
      cur = b.dataset.cat!;
      gsap.registerPlugin(Flip);
      const cards = el.querySelectorAll<HTMLElement>('.card');
      const state = Flip.getState(cards);
      tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cards.forEach((c) => { c.hidden = !(cur === 'tutti' || c.dataset.cat === cur); });
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      Flip.from(state, {
        duration: reduce ? 0 : 0.6, ease: 'power2.inOut', absolute: true, nested: true,
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: reduce ? 0 : 0.45 }),
        onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: reduce ? 0 : 0.3 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    };
    tabs.addEventListener('click', onClick);
    return () => tabs.removeEventListener('click', onClick);
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = document.getElementById('tazzina')!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 900px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;
      // la luce torna calda: l'orlo superiore si apre come un petalo
      gsap.fromTo(q('.cat-skin'), { clipPath: 'ellipse(40% 0% at 50% 0%)' }, {
        clipPath: 'ellipse(160% 150% at 50% 0%)', ease: 'sine.inOut',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 20%', scrub: 0.6 },
      });
      // packshot ufficiali in compositing lungo la scala Arabica → Robusta
      q<HTMLElement>('.sc-bag').forEach((b, i) => {
        gsap.fromTo(b, { y: 120 + i * 18, rotate: (i % 2 ? 5 : -5), autoAlpha: 0 }, {
          y: 0, rotate: 0, autoAlpha: 1, ease: 'power2.out',
          scrollTrigger: { trigger: q('.scale')[0], start: 'top 85%', end: 'top 35%', scrub: 0.8 },
        });
        if (wide) gsap.to(b.querySelector('img'), { yPercent: -6 - (i % 3) * 3, ease: 'none', scrollTrigger: { trigger: q('.scale')[0], start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.fromTo(q('.sc-axis i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: q('.scale')[0], start: 'top 75%', end: 'top 40%', scrub: 0.5 } });
      ScrollTrigger.batch(q('.card'), {
        start: 'top 92%',
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.8, ease: 'power2.out', overwrite: true }),
      });
    });
    return () => mm.revert();
  }), []);
  return null;
}
