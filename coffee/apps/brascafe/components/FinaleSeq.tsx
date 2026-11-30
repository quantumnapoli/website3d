'use client';
// Isola client del finale: seconda sequenza (l'espresso che si versa), montata solo quando il finale è vicino,
// e le coreografie della sezione.
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { whenEngaged } from '@/lib/engage';

export function FinaleSeq() {
  const seq = useRef<SequenceHandle>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = document.querySelector('#contatti .fin-stage')!;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '150% 0px' });
    io.observe(stage);
    return () => io.disconnect();
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = document.getElementById('contatti')!;
    const stp = ScrollTrigger.create({
      trigger: el.querySelector('.fin-stage'), start: 'top bottom', end: 'bottom bottom',
      onUpdate: (self) => seq.current?.setProgress(prefersReducedMotion() ? 1 : self.progress),
    });
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // l'ultima immagine della sequenza cresce da un seme fino a riempire la scena
      const tl = gsap.timeline({ scrollTrigger: { trigger: q('.fin-stage')[0], start: 'top 85%', end: 'bottom 70%', scrub: 0.8 }, defaults: { ease: 'sine.inOut' } });
      tl.fromTo(q('.fin-img'), { clipPath: 'ellipse(9% 12% at 50% 58%)' }, { clipPath: 'ellipse(75% 85% at 50% 50%)', duration: 1 }, 0)
        .fromTo(q('.fin-img img'), { scale: 1.35 }, { scale: 1, duration: 1 }, 0)
        .fromTo(q('.fin-title .w'), { autoAlpha: 0, yPercent: 80 }, { autoAlpha: 1, yPercent: 0, stagger: 0.06, duration: 0.4 }, 0.35);
      gsap.fromTo(q('.c-card'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: q('.contacts')[0], start: 'top 85%' } });
    });
    return () => { mm.revert(); stp.kill(); };
  }), []);

  if (!near) return null;
  return (
    <ScrollSequence
      ref={seq}
      className="fin-seq"
      style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity .6s' }}
      base="/seq/tazzina-h3"
      fit="cover"
      focus={[0.5, 0.9]}
      initial={prefersReducedMotion() ? 1 : 0}
      onReady={() => setReady(true)}
    />
  );
}
