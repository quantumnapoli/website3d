'use client';
import { useRef } from 'react';
import { useAfterLoad } from '@/lib/useAfterLoad';
import { useGsap, gsap } from '@/lib/useGsap';
import { SHOP, WHATSAPP } from '@/lib/data';

export default function Uscita() {
  const root = useRef<HTMLElement>(null);
  const ready = useAfterLoad();
  useGsap(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 75%', end: 'center 50%', scrub: 0.6 } });
    tl.fromTo(q('.beam'), { opacity: 0, scaleY: 0.35 }, { opacity: 1, scaleY: 1, duration: 1 }, 0)
      .fromTo(q('.logo'), { opacity: 0, y: 40, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.8 }, 0.2)
      .fromTo(q('h2'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7 }, 0.35)
      .fromTo(q('.inner p, .ctas'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.5);
  });
  return (
    <section id="uscita" data-room="uscita" className="uscita dark" ref={root} aria-labelledby="h-uscita">
      <div className="beam" aria-hidden="true" />
      <div className="spot" aria-hidden="true" />
      <div className="inner">
        <p className="eyebrow">Sala VIII · Uscita</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src={ready ? '/media/logo-opera.png' : undefined} alt="Caffè OPERA" width={330} height={126} loading="lazy" decoding="async" />
        <h2 id="h-uscita" className="display">Più di un caffè, <em>un’opera d’arte.</em></h2>
        <p>La visita finisce qui; il caffè continua a casa, in ufficio, al bar. Le opere esposte sono acquistabili sullo shop ufficiale di Caffè OPERA.</p>
        <div className="ctas">
          <a className="btn solid" href={SHOP} target="_blank" rel="noopener">Acquista sullo shop <span className="arrow" aria-hidden="true">↗</span></a>
          <a className="btn" href={WHATSAPP} target="_blank" rel="noopener">Scrivi su WhatsApp <span className="arrow" aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
  );
}
