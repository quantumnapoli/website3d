'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap } from '@lab/kit/motion';
import { OFFICIAL, SHOP } from '@/lib/content';

/** Sipario finale: la sequenza della hero ripresa a ritroso — il packaging torna nel velluto mentre i teli si chiudono. */
export function Finale() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '120% 0px' });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add({ any: 'all', ok: '(prefers-reduced-motion: no-preference)', desk: '(min-width: 900px)' }, (c) => {
      const { ok, desk } = c.conditions as { ok: boolean; desk: boolean };
      if (!ok) { seq.current?.setProgress(1); return; }
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el, start: desk ? 'top top' : 'top 70%', end: desk ? '+=140%' : 'bottom bottom', pin: desk, scrub: 1, anticipatePin: 1, refreshPriority: 1,
          // dal fotogramma finale (packaging) a ritroso fino al velluto che lo ricopre
          onUpdate: (s) => seq.current?.setProgress(1 - s.progress * 0.3),
        },
      });
      tl.fromTo('.drape-l', { x: 0, xPercent: -100 }, { x: 0, xPercent: desk ? -64 : -82, ease: 'sine.inOut' }, 0)
        .fromTo('.drape-r', { x: 0, xPercent: 100 }, { x: 0, xPercent: desk ? 64 : 82, ease: 'sine.inOut' }, 0)
        .from('.finale-core > *', { y: 40, autoAlpha: 0, stagger: 0.08, ease: 'expo.out' }, 0.25);
    }, el);
    return () => mm.revert();
  }, []);

  return (
    <section id="sipario" ref={root} className="finale" data-section aria-labelledby="fin-title">
      <div className="finale-bg" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="finale-still" src="/media/still-velvet-d.webp" alt="" width={1920} height={1086} loading="lazy" decoding="async" />
        {near ? (
          <ScrollSequence ref={seq} base="/seq/velvet" fit="cover" initial={1} className="finale-seq" />
        ) : null}
      </div>
      <div className="drape drape-l" aria-hidden="true" />
      <div className="drape drape-r" aria-hidden="true" />
      <div className="finale-core">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="finale-logo" src="/media/logo.webp" alt="Moka Extra" width={480} height={436} loading="lazy" decoding="async" />
        <h2 id="fin-title" className="display-xl">Morbido <em>e vellutato</em></h2>
        <p className="finale-sub">Il caffè di Arezzo, dal 1983.</p>
        <div className="finale-ctas">
          <a className="btn btn-gold btn-l" href={SHOP} target="_blank" rel="noopener">Scopri i prodotti ↗</a>
          <a className="btn btn-ghost" href={OFFICIAL} target="_blank" rel="noopener">mokaextra.it ↗</a>
        </div>
      </div>
      <p className="cgi-tag finale-cgi">CGI · rappresentazione</p>
    </section>
  );
}
