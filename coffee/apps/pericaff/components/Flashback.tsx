'use client';
import { useEffect, useRef } from 'react';
import { ScrubVideo, type ScrubVideoHandle } from '@lab/kit/react';
import { gsap, ScrollTrigger, initMotion, prefersReducedMotion } from '@lab/kit/motion';

/** Flashback della tostatrice a legna: clip CGI scrubbata dallo scroll mentre la scena attraversa lo schermo. */
export default function Flashback() {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<ScrubVideoHandle>(null);
  useEffect(() => {
    initMotion();
    if (prefersReducedMotion()) { vid.current?.setProgress(0.5); return; }
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: box.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (st) => vid.current?.setProgress(st.progress),
      });
    });
    return () => ctx.revert();
  }, []);
  return (
    <figure className="flashback" ref={box}>
      <div className="flashback-frame">
        <ScrubVideo
          ref={vid}
          src="/media/roaster.mp4"
          poster="/media/roaster-poster.webp"
          className="flashback-video"
          label="Ricostruzione CGI in bianco e nero di una piccola tostatrice a legna: solo i chicchi appena tostati sono a colori"
        />
        <span className="frame-edge" aria-hidden>PERICAFF · FLASHBACK · ▸ 24</span>
      </div>
      <figcaption>
        <strong>Flashback · ricostruzione CGI.</strong> Non è un’immagine d’archivio: è una rappresentazione della tostatrice a legna citata
        dall’azienda nella sua storia.
      </figcaption>
    </figure>
  );
}
