'use client';
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { defer } from './sched';
import { TIMES } from './data';

export default function Roastery() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    if (prefersReducedMotion()) { el.classList.add('is-static'); return defer(3, () => {}); }
    let ctx: gsap.Context | null = null;
    const cancel = defer(3, () => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desk: '(min-width: 768px)', mob: '(max-width: 767px)' }, (c) => {
        const desk = c.conditions!.desk;
        // la porta della torrefazione si apre: luce fredda → calda
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '.roast__door', start: 'top top', end: () => `+=${Math.round(innerHeight * (desk ? 1.8 : 1.4))}`, pin: true, scrub: 0.4, anticipatePin: 1 },
        });
        tl.fromTo('.roast__door', { '--warm': 0 }, { '--warm': 1, duration: 1 }, 0);
        tl.fromTo('.roast__photo', { clipPath: desk ? 'inset(46% 38% 46% 38%)' : 'inset(44% 20% 44% 20%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power1.inOut' }, 0.05);
        tl.fromTo('.roast__photo img', { scale: 1.35 }, { scale: 1, duration: 0.8 }, 0.05);
        tl.fromTo('.roast__k', { x: 0 }, { x: 148, duration: 0.8 }, 0.1);
        tl.fromTo('.roast__kv', { textContent: 5600 }, { textContent: 3200, duration: 0.8, snap: { textContent: 100 } }, 0.1);
        tl.fromTo('.roast__door-t', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.45);
        tl.to('.roast__door-pre', { autoAlpha: 0, y: -30, duration: 0.15 }, 0.25);
      });
      // tempi del metodo: una sola timeline, una sola misura
      const tt = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.times', start: 'top 75%', end: 'bottom 70%', scrub: 0.5 } });
      tt.fromTo('.times__line', { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
      tt.fromTo('.time', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.2, stagger: 0.22, ease: 'power2.out' }, 0);
      gsap.fromTo('.values li', { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, stagger: 0.12, scrollTrigger: { trigger: '.values', start: 'top 80%', end: 'top 45%', scrub: 0.5 } });
    }, el); });
    return () => { cancel(); ctx?.revert(); };
  }, []);

  return (
    <section id="torrefazione" data-section className="roast" ref={root} aria-labelledby="roast-title">
      <div className="roast__door">
        <div className="roast__photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/cooling-tray.webp" width={1600} height={1067} alt="Chicchi appena tostati nella vasca di raffreddamento di una tostatrice." loading="lazy" decoding="async" />
        </div>
        <div className="roast__shade" aria-hidden="true" />
        <p className="roast__door-pre mono">Tappa 02 · Arrivo in torrefazione</p>
        <div className="roast__door-t">
          <p className="kicker">Ovada · 44°38′N 08°39′E</p>
          <h2 id="roast-title">Le cose buone hanno un passo lento.</h2>
          <p className="tag">Foto ufficiale · caffeaco.it</p>
        </div>
        <div className="roast__gauge" aria-hidden="true">
          <span className="mono">Temperatura colore della scena</span>
          <span className="roast__bar"><span className="roast__k" /></span>
          <span className="mono"><span className="roast__kv">5600</span> K</span>
        </div>
      </div>

      <div className="roast__body">
        <div className="roast__intro">
          <p className="kicker">Chi c’è a bordo</p>
          <p className="roast__lead">
            Siamo un’attività famigliare, e ci teniamo a rimanerlo. Amiamo le cose semplici, chiare, concrete e a misura d’uomo.
          </p>
          <ul className="values">
            <li><span className="mono">A</span> Identità artigianale, nella piccola città di provincia in cui siamo nati e cresciuti.</li>
            <li><span className="mono">B</span> Impariamo l’innovazione, scegliamo materiali e tecniche sempre aggiornate, ma non intendiamo cedere all’industrializzazione.</li>
            <li><span className="mono">C</span> Gli aromi delle nostre miscele sono naturalmente presenti e non aggiunti artificialmente.</li>
            <li><span className="mono">D</span> Abbiamo selezionato negli anni i caffè più pregiati, studiato piantagioni, chicchi, territorio e osservato come il prodotto cambia nelle diverse fasi.</li>
          </ul>
          <p className="tag">Fonte: caffeaco.it — Azienda, Torrefazione</p>
        </div>

        <div className="times" aria-labelledby="times-title">
          <span className="times__line" aria-hidden="true" />
          <p className="kicker">Il nostro metodo</p>
          <h3 id="times-title" className="times__title">Quattro tempi, annotati nel giornale di bordo.</h3>
          <ol>
            {TIMES.map((t, i) => (
              <li className="time" key={t.t}>
                <span className="time__n mono">T+{String(i + 1).padStart(2, '0')}</span>
                <h4>{t.t}</h4>
                <p>{t.b}</p>
              </li>
            ))}
          </ol>
          <p className="tag">Fonte: caffeaco.it — “Quanto conta il tempo nel mondo del caffè?”</p>
        </div>
      </div>
    </section>
  );
}
