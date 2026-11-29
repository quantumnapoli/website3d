'use client';
import { useEffect, useRef, useState } from 'react';
import { enqueue } from './queue';
import { gsap, ScrollTrigger, initMotion } from '@lab/kit/motion';
import Grid from './Grid';
import { FAMILIES, LINES, SHOP } from './data';

type Fam = (typeof FAMILIES)[number]['id'] | 'all';

export default function Catalogo() {
  const [fam, setFam] = useState<Fam>('all');
  const root = useRef<HTMLElement>(null);
  const first = useRef(true);
  const list = LINES.filter((l) => fam === 'all' || l.family === fam);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const isFirst = first.current;
    first.current = false;
    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo('.card', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power2.inOut', stagger: 0.06, scrollTrigger: isFirst ? { trigger: '.cards', start: 'top 85%', once: true } : undefined });
      });
    }, el); });
    const cards = Array.from(el.querySelectorAll<HTMLElement>('.card'));
    const extra: gsap.Context[] = [];
    // parallax multilivello dentro ogni scheda (piedistallo lento, packshot veloce), a gruppi di 5
    const cancels = [0, 5, 10].map((from) => enqueue(() => { extra.push(gsap.context(() => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        cards.slice(from, from + 5).forEach((c) => {
          gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
            .fromTo(c.querySelector('.card__img'), { yPercent: 10 }, { yPercent: -6 }, 0)
            .fromTo(c.querySelector('.card__ped'), { yPercent: 4 }, { yPercent: -2 }, 0);
        });
      });
    }, el)); if (from === 10 && !isFirst) ScrollTrigger.refresh(); }));
    return () => { cancel(); cancels.forEach((c) => c()); ctx?.revert(); extra.forEach((c) => c.revert()); };
  }, [fam]);

  const tabs: { id: Fam; label: string }[] = [{ id: 'all', label: 'Tutte' }, ...FAMILIES.map((f) => ({ id: f.id as Fam, label: f.short }))];

  return (
    <section id="catalogo" ref={root} className="catalogo" data-section aria-labelledby="cat-h">
      <Grid tone="light" />
      <div className="cat__head">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">05</span>
          <p className="shead__k mono">Catalogo · {LINES.length} linee · foto ufficiali</p>
        </header>
        <h2 id="cat-h" className="h2">
          <span className="mask"><span data-rise>Ogni miscela,</span></span>
          <span className="mask"><span data-rise>la sua misura.</span></span>
        </h2>
        <div className="tabs" role="toolbar" aria-label="Filtra per famiglia">
          {tabs.map((t) => (
            <button key={t.id} type="button" className="tab" aria-pressed={fam === t.id} onClick={() => setFam(t.id)}>
              {t.label}
              <span className="mono">{(t.id === 'all' ? LINES.length : LINES.filter((l) => l.family === t.id).length).toString().padStart(2, '0')}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="cat__swipe mono" aria-hidden="true">Scorri le schede →</p>
      <ul className="cards" aria-live="polite">
        {list.map((l) => (
          <li key={l.id} className="card">
            <div className="card__fig">
              <span className="card__code mono">{l.code}</span>
              <span className="card__ped" aria-hidden="true" />
              <span className="card__stage">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="card__img" src={l.img} alt={l.alt} width={l.w} height={l.h} loading="lazy" decoding="async" />
              </span>
              <span className="card__dim mono" aria-hidden="true">{l.formats}</span>
            </div>
            <div className="card__body">
              <p className="card__tag mono">{l.tag}</p>
              <h3 className="h3">{l.name}</h3>
              <p className="card__fmt"><span className="mono">Formato</span> {l.formats}</p>
              <ul className="blends">
                {l.blends.map((b) => (
                  <li key={b.name}>
                    <p className="blends__h"><strong>{b.name}</strong> <span className="mono">{b.arabica}</span></p>
                    <p className="blends__t">{b.note}</p>
                    {b.shop && (
                      <a className="lnk" href={b.shop} target="_blank" rel="noopener">Acquista {b.name} sullo shop ↗</a>
                    )}
                  </li>
                ))}
              </ul>
              {l.footnote && <p className="card__foot">{l.footnote}</p>}
              <a className="lnk lnk--q" href={l.page} target="_blank" rel="noopener">Scheda ufficiale {l.name} ↗</a>
            </div>
          </li>
        ))}
      </ul>

      <div className="cat__cta">
        <p className="lead">Tutte le miscele sono acquistabili sullo shop ufficiale Caffen; per bar, ristoranti e distribuzione il riferimento è l’azienda.</p>
        <div className="row">
          <a className="btn btn--solid" href={SHOP} target="_blank" rel="noopener">Vai allo shop Caffen ↗</a>
          <a className="btn" href="#cantiere">Forniture per bar e horeca ↓</a>
        </div>
      </div>
    </section>
  );
}
