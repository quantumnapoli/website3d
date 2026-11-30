'use client';
import { useEffect, useRef } from 'react';
import { enqueue } from './queue';
import { gsap, initMotion } from '@lab/kit/motion';
import Grid from './Grid';

const STEPS = [
  {
    n: 'I', k: 'Origine', img: '/media/photo/slide02.webp', w: 1280, h: 350,
    alt: 'Mani che raccolgono chicchi di caffè tostato',
    t: 'Una buona miscela nasce da una scelta scrupolosa dei crudi: piantagioni che garantiscano qualità, costanza e zero difetti, con attenzione all’ambiente e a chi lavora. Le origini scelte da Caffen: Brasile, Centro America, Colombia e India.',
  },
  {
    n: 'II', k: 'Selezione', img: '/media/photo/ricc1414.webp', w: 1000, h: 600,
    alt: 'Caffè tostato nella vasca di raffreddamento con le pale in movimento',
    t: 'I crudi vengono controllati al loro arrivo: dai sacchi che sbarcano al porto di Napoli si prelevano campioni per l’assaggio. Solo ciò che è conforme agli standard entra nel processo produttivo.',
  },
  {
    n: 'III', k: 'Tostatura', img: '/media/photo/ricc1408.webp', w: 1000, h: 600,
    alt: 'Tostatrice della torrefazione Caffen con il caffè in raffreddamento',
    t: 'Dal 1991 l’impianto di torrefazione Probat permette di tostare le miscele con standard più alti, conservando l’artigianalità e la tradizione napoletana che distinguono l’azienda.',
  },
  {
    n: 'IV', k: 'Controllo', img: '/media/photo/ricc3713.webp', w: 1000, h: 600,
    alt: 'Linea di confezionamento del caffè nello stabilimento Caffen',
    t: 'Azienda certificata ISO 9001:2015, con analisi microbiologiche periodiche sul tostato presso il laboratorio della Camera di Commercio di Napoli. Il macinato è confezionato sottovuoto o in atmosfera protettiva.',
  },
];

export default function Materia() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    initMotion();
    const el = root.current!;
    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.step', el).forEach((s, i) => {
          const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: s, start: 'top 85%', end: 'top 25%', scrub: 0.35 } });
          // parete che scorre via e scopre la fotografia
          tl.fromTo(s.querySelector('.step__wall'), { xPercent: 0 }, { xPercent: i % 2 ? -101 : 101, duration: 1 }, 0)
            .fromTo(s.querySelector('.step__img'), { scale: 1.12 }, { scale: 1, duration: 1 }, 0)
            .fromTo(s.querySelector('.step__rule'), { scaleX: 0 }, { scaleX: 1, duration: 0.6 }, 0.2);
        });
      });
    }, el); });
    return () => (cancel(), ctx?.revert());
  }, []);

  return (
    <section id="materia" ref={root} className="materia dark" data-section aria-labelledby="materia-h">
      <Grid tone="dark" />
      <div className="materia__head">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">03</span>
          <p className="shead__k mono">Processo · dalla pianta al pacchetto</p>
        </header>
        <h2 id="materia-h" className="h2">
          <span className="mask"><span data-rise>La materia</span></span>
          <span className="mask"><span data-rise>prima della forma.</span></span>
        </h2>
        <p className="lead">
          Prima del pacchetto, prima della tazzina: quattro fasi documentate dall’azienda, fotografate nello stabilimento.
        </p>
      </div>
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s.k} className={`step${i % 2 ? ' step--r' : ''}`}>
            <figure className="step__fig">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="step__img" src={s.img} alt={s.alt} width={s.w} height={s.h} loading="lazy" decoding="async" />
              <span className="step__wall" aria-hidden="true" />
              <figcaption className="mono">Foto: Caffen</figcaption>
            </figure>
            <div className="step__txt">
              <p className="step__n" aria-hidden="true">{s.n}</p>
              <h3 className="h3">{s.k}</h3>
              <span className="step__rule" aria-hidden="true" />
              <p>{s.t}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
