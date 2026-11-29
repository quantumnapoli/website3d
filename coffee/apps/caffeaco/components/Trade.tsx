'use client';
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { defer } from './sched';
import { OFFICIAL } from './data';

const KIT = [
  'Assistenza e fornitura costanti',
  'Formazione specifica, dove serve',
  'Supporto tecnico continuo',
  'Soluzioni personalizzate per il locale',
  'Targa in metallo, dentro e fuori il locale',
  'Stoviglie in ceramica italiana',
  'Materiale usa e getta e grembiuli in cotone',
];

export default function Trade() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return defer(5, () => {});
    let ctx: gsap.Context | null = null;
    const cancel = defer(5, () => { ctx = gsap.context(() => {
      const par = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.bar', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.utils.toArray<HTMLElement>('[data-speed]').forEach((l) => par.fromTo(l, { yPercent: 0 }, { yPercent: -Number(l.dataset.speed), duration: 1 }, 0));
      gsap.fromTo('.kit li', { autoAlpha: 0, x: 24 }, { autoAlpha: 1, x: 0, stagger: 0.08, scrollTrigger: { trigger: '.kit', start: 'top 85%', end: 'bottom 70%', scrub: 0.5 } });
      const lab = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.label', start: 'top bottom', end: 'center 50%', scrub: 0.4 } });
      lab.fromTo('.label__big span', { xPercent: (i) => (i ? 30 : -30) }, { xPercent: 0, duration: 1 }, 0);
      lab.fromTo('.label__mask', { clipPath: 'circle(8% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.7 }, 0.3);
    }, root); });
    return () => { cancel(); ctx?.revert(); };
  }, []);

  return (
    <div ref={root} className="trade">
      <section id="bar" data-section className="bar" aria-labelledby="bar-title">
        <div className="bar__text">
          <p className="kicker">Tappa 04 · Mondo Bar</p>
          <h2 id="bar-title">Bar, Pasticcerie, Laboratori e Ristoranti.</h2>
          <p className="bar__lead">
            “Abbiamo scelto di restare una torrefazione pura e semplice per non andare in concorrenza con i nostri clienti.”
          </p>
          <p>
            Caffè ACO lavora per la qualità piuttosto che per la quantità e conosce bene il lavoro di bar e pasticcerie: normative, necessità
            dell’imprenditore, problemi di ogni giorno. Studia con il cliente l’allestimento più adatto al locale, per arredare il “momento del caffè”.
          </p>
          <ul className="kit" aria-label="Servizi per i professionisti">
            {KIT.map((k, i) => (
              <li key={k}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{k}</li>
            ))}
          </ul>
          <p className="tag">Fonte: caffeaco.it — Mondo Bar, Azienda</p>
          <div className="bar__cta">
            <a className="btn btn--signal" href="mailto:info@caffeaco.it?subject=Richiesta%20informazioni%20Mondo%20Bar">Scrivi a info@caffeaco.it</a>
            <a className="btn btn--line" href={`${OFFICIAL}/mondo-bar-1`} target="_blank" rel="noopener">Pagina Mondo Bar <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div className="bar__collage" aria-label="Foto ufficiali Caffè ACO">
          <figure className="bar__ph bar__ph--a" data-speed="8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/bar-cup.webp" width={1400} height={933} alt="Tazzina ACO al banco di un bar." loading="lazy" decoding="async" />
          </figure>
          <figure className="bar__ph bar__ph--b" data-speed="26">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/portafilter.webp" width={1200} height={800} alt="Pressatura del caffè nel portafiltro." loading="lazy" decoding="async" />
          </figure>
          <figure className="bar__ph bar__ph--c" data-speed="44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/tin-sugar.webp" width={1400} height={933} alt="Barattolo e portabustine con il marchio ACO sui chicchi tostati." loading="lazy" decoding="async" />
          </figure>
          <p className="tag bar__credit">Foto ufficiali · caffeaco.it</p>
        </div>
      </section>

      <section id="marchio" data-section className="label" aria-labelledby="label-title">
        <p className="kicker">Tappa 05 · Con il tuo logo</p>
        <h2 id="label-title" className="label__big">
          <span>La nostra qualità…</span>
          <span>Il tuo marchio!</span>
        </h2>
        <div className="label__grid">
          <figure className="label__mask">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/private-label.webp" width={1100} height={1084} alt="Confezioni di caffè personalizzate con i marchi di diversi locali clienti." loading="lazy" decoding="async" />
          </figure>
          <div className="label__text">
            <p className="label__lead">
              Tu sei unico, e come tale potrai mostrarlo con il tuo nome e il tuo logo sulle confezioni.
            </p>
            <p>
              Caffè ACO offre ai professionisti l’opportunità di distinguersi proponendo ai propri clienti un prodotto artigianale ed esclusivo, che mette
              al centro la qualità del loro brand. Ogni cliente si porterà a casa l’esperienza di un caffè di qualità elevata: il “tuo” caffè.
            </p>
            <figure className="label__side">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/private-label-2.webp" width={506} height={900} alt="Confezioni personalizzate in carta kraft." loading="lazy" decoding="async" />
            </figure>
            <p className="tag">Foto ufficiali e testi · caffeaco.it — Con il tuo Logo</p>
            <a className="btn btn--signal" href={`${OFFICIAL}/progetto-personal`} target="_blank" rel="noopener">Distinguiti: progetto “Con il tuo Logo” <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>
    </div>
  );
}
