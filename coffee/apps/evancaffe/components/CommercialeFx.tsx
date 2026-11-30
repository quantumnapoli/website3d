'use client';
// Regia di scroll delle sezioni #aziende e #negozi (markup server-side).
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';

export function AziendeFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('aziende');
    initMotion();
    const mm = gsap.matchMedia();
    const cancel = defer(7, () => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root);
      gsap.from(q('.module'), { y: 60, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.1, scrollTrigger: { trigger: q('.modules')[0], start: 'top 82%' } });
      gsap.from(q('.module .lamp'), { autoAlpha: 0.1, duration: 0.6, ease: 'steps(3)', stagger: 0.2, delay: 0.4, scrollTrigger: { trigger: q('.modules')[0], start: 'top 82%' } });
      gsap.fromTo(q('.direct a'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.5, ease: 'steps(5)', stagger: 0.07, scrollTrigger: { trigger: q('.direct')[0], start: 'top 88%' } });
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}

export function NegoziFx() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    root.current = document.getElementById('negozi');
    initMotion();
    const mm = gsap.matchMedia();
    const cancel = defer(8, () => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root);
      gsap.from(q('.station'), { y: 50, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.5)', stagger: 0.12, scrollTrigger: { trigger: q('.stations')[0], start: 'top 82%' } });
      gsap.from(q('.hours tr'), { autoAlpha: 0, duration: 0.3, ease: 'steps(2)', stagger: 0.03, scrollTrigger: { trigger: q('.stations')[0], start: 'top 70%' } });
    });
    });
    return () => { cancel(); mm.revert(); };
  }, []);
  return null;
}
