'use client';
import { useEffect, useRef } from 'react';
import { enqueue } from './queue';
import { gsap, initMotion } from '@lab/kit/motion';
import { OFFICIAL, SHOP, LAB } from './data';

export default function Finale() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    initMotion();
    const el = root.current!;
    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 75%', end: 'bottom bottom', scrub: 0.35 } });
        // le pareti si richiudono: l'immagine diventa un quadro appeso alla galleria
        tl.fromTo('.fin__pic', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(9% 9% 22% 9%)', duration: 1 }, 0)
          .fromTo('.fin__pic img', { scale: 1.08 }, { scale: 1, duration: 1 }, 0)
          .fromTo('.fin__word', { yPercent: 100 }, { yPercent: 0, duration: 0.5, stagger: 0.1 }, 0.35);
      });
    }, el); });
    return () => (cancel(), ctx?.revert());
  }, []);

  return (
    <section id="finale" ref={root} className="finale" data-section aria-labelledby="fin-h">
      <div className="fin__stage">
        <div className="fin__pic">
          <picture>
            <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/media/finale-m.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/finale-d.webp" alt="Un espresso con crema nocciola su un piedistallo di cemento, ultimo fotogramma della sequenza CGI" width={1920} height={1080} loading="lazy" decoding="async" />
          </picture>
          <p className="cgi mono">CGI · rappresentazione</p>
        </div>
        <div className="fin__txt">
          <p className="shead__k mono"><span aria-hidden="true">09 · </span>Fine del progetto, inizio del rito</p>
          <h2 id="fin-h" className="fin__h">
            <span className="mask"><span className="fin__word">Aroma di Napoli</span></span>
            <span className="mask"><span className="fin__word">dal 1955.</span></span>
          </h2>
          <div className="row">
            <a className="btn btn--solid btn--xl" href={SHOP} target="_blank" rel="noopener">Ordina sullo shop Caffen ↗</a>
            <a className="btn btn--xl" href={OFFICIAL} target="_blank" rel="noopener">Visita caffen.it ↗</a>
          </div>
        </div>
      </div>

      <footer className="concept-note">
        <p>
          Concept dimostrativo indipendente, non affiliato né approvato da Caffen S.r.l. Marchi, loghi e fotografie di prodotto
          appartengono ai rispettivi titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo.
          Contenuti, miscele e contatti provengono dal sito ufficiale <a href={OFFICIAL} target="_blank" rel="noopener">caffen.it</a>.
        </p>
        <p className="mono">
          <a href={LAB}>Coffee Cinematic Experience Lab · Progetto 01</a> · <a href={OFFICIAL} target="_blank" rel="noopener">Sito ufficiale Caffen ↗</a>
        </p>
      </footer>
    </section>
  );
}
