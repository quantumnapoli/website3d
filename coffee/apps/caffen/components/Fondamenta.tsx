'use client';
import { useEffect, useRef } from 'react';
import { enqueue } from './queue';
import { gsap, initMotion } from '@lab/kit/motion';
import Grid from './Grid';
import { TIMELINE } from './data';

/** La storia come prospetto architettonico: 19 pilastri (anni) che crescono, scorrendo in orizzontale. */
export default function Fondamenta() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const track = el.querySelector<HTMLElement>('.elev__track')!;
        const dist = () => Math.max(0, track.scrollWidth - el.querySelector<HTMLElement>('.elev')!.clientWidth);
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '.elev', start: 'center center', end: () => `+=${dist() * 1.1}`, pin: el.querySelector('.elev__pin'),
            scrub: 0.35, invalidateOnRefresh: true,
          },
        });
        tl.to(track, { x: () => -dist(), duration: 1 }, 0)
          .fromTo('.elev__ground i', { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
          .fromTo('.pier__bar', { scaleY: 0 }, { scaleY: 1, stagger: 0.04, duration: 0.25 }, 0)
          .fromTo('.pier__head', { opacity: 0, y: 40 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.25 }, 0.02);
      });
      mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.pier').forEach((p) => {
          gsap.fromTo(p.querySelector('.pier__bar'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 85%', end: 'top 55%', scrub: 0.3 } });
        });
      });
    }, el); });
    return () => (cancel(), ctx?.revert());
  }, []);

  return (
    <section id="fondamenta" ref={root} className="fond" data-section aria-labelledby="fond-h">
      <Grid tone="light" />
      <div className="fond__intro">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">02</span>
          <p className="shead__k mono">Storia · 1955 — 2019</p>
        </header>
        <h2 id="fond-h" className="h2">
          <span className="mask"><span data-rise>Fondamenta</span></span>
          <span className="mask"><span data-rise>napoletane.</span></span>
        </h2>
        <div className="fond__cols">
          <p className="lead">
            Tutto comincia in un piccolo locale dei Quartieri Spagnoli. Don Luigi Percuoco, da solo, crea la prima miscela seguendo
            l’intuito; poi gira il mondo per selezionare i migliori crudi e sperimentare tostature e miscele.
          </p>
          <p>
            Dal 1955 ad oggi, racconta l’azienda, poche cose sono cambiate: una sede nuova e organizzata in modo moderno, un controllo
            qualità più evoluto in tutte le fasi. L’entusiasmo è lo stesso, passato di generazione in generazione fino a Stefano,
            nipote del fondatore.
          </p>
          <figure className="fond__photo" data-inset>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/photo/02.webp" alt="Ritratto di famiglia dall’archivio Caffen" width={1000} height={600} loading="lazy" decoding="async" />
            <figcaption className="mono">Foto: archivio Caffen</figcaption>
          </figure>
        </div>
      </div>

      <div className="elev" aria-label="Cronologia Caffen dal 1955 al 2019">
        <div className="elev__pin">
          <p className="elev__scale mono" aria-hidden="true">Prospetto cronologico · quota ±0,00 = 1955 · ogni pilastro un anno chiave</p>
          <ol className="elev__track">
            {TIMELINE.map((e, i) => (
              <li key={e.y} className="pier" style={{ ['--h' as string]: `${4 + (i / (TIMELINE.length - 1)) * 56}%` }}>
                <span className="pier__bar" aria-hidden="true" />
                <span className="pier__head">
                  <span className="pier__y">{e.y}</span>
                  <span className="pier__t">{e.t}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="elev__ground" aria-hidden="true"><i /></div>
        </div>
      </div>
    </section>
  );
}
