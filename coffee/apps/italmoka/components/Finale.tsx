'use client';
// 07 — Finale: la tazzina emerge dalla luce mentre il bagliore cresce; CTA verso i canali ufficiali.
import { useEffect, useRef } from 'react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion } from '@lab/kit/motion';
import { CONTACT, OFFICIAL } from '@/content/data';
import Embers from './Embers';

export default function Finale() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia(el);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top 70%', end: 'bottom bottom', scrub: 0.6 },
      });
      tl.fromTo('.finale__img', { opacity: 0, scale: 1.18 }, { opacity: 1, scale: 1, duration: 0.6 }, 0)
        .fromTo('.finale__iris', { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7 }, 0)
        .fromTo('.finale__line span', { yPercent: 110 }, { yPercent: 0, stagger: 0.08, duration: 0.3, ease: 'power2.out' }, 0.35)
        .fromTo('.finale__cta', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.2 }, 0.7);
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="finale" ref={root} className="finale" aria-labelledby="finale-title">
      <div className="finale__sticky">
        <div className="finale__stage" aria-hidden="true">
          <picture>
            <source media="(max-width: 767px)" srcSet="/media/k3-m.webp" />
            <img className="finale__img" src="/media/k3-d.webp" alt="" width={1920} height={1086} loading="lazy" decoding="async" />
          </picture>
          <div className="finale__iris" />
          <Embers density={1} className="finale__embers" />
        </div>
        <div className="finale__content">
          <h2 id="finale-title" className="finale__line display">
            <span>Nato</span> <span><em>dal</em></span> <span>fuoco.</span>
          </h2>
          <p className="finale__sub">Caffè napoletano tostato a legna · Via Tiberio 75/A, Napoli</p>
        </div>
        <div className="finale__cta btns">
          <a className="btn btn--fire" href={OFFICIAL} target="_blank" rel="noopener">
            Visita italmoka.com ↗
          </a>
          <a className="btn" href={`mailto:${CONTACT.email}`}>
            Scrivi una email
          </a>
          <a className="btn" href={CONTACT.phoneHref}>
            Chiama<span className="hide-s">&nbsp;{CONTACT.phone}</span>
          </a>
        </div>
        <p className="cgi-tag">CGI · rappresentazione, tazzina senza marchio</p>
      </div>
    </section>
  );
}
