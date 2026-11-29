'use client';
// 06 — Per il tuo locale: percorsi commerciali reali (bar/horeca, miscele su misura, casa e ufficio) + contatti verificati.
import { useEffect, useRef } from 'react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion } from '@lab/kit/motion';
import { CONTACT, PAGES } from '@/content/data';

const PATHS = [
  {
    n: 'A',
    t: 'Bar, ristoranti, alberghi',
    d: 'Grani e macinato per il banco: cinque miscele da bar, dall’80% Arabica al 100% Robusta, in confezioni da 1 e 3 kg.',
    href: PAGES.bar,
    cta: 'Miscele bar ↗',
  },
  {
    n: 'B',
    t: 'Una miscela solo tua',
    d: 'Italmoka studia miscele dedicate ed esclusive sul gusto del cliente. L’unica condizione richiesta: l’impegno di un consumo minimo garantito.',
    href: PAGES.personalizzate,
    cta: 'Miscele personalizzate ↗',
  },
  {
    n: 'C',
    t: 'Casa e ufficio',
    d: 'Macinato in confezioni da 250 g e cialde in filtro di carta per le macchine a cialde.',
    href: PAGES.prodotti,
    cta: 'Prodotti ↗',
  },
];

export default function Contatti() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia(el);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.path', {
        opacity: 0, y: 60, duration: 1.2, ease: 'power3.out', stagger: 0.14,
        scrollTrigger: { trigger: '.paths', start: 'top 78%' },
      });
      gsap.fromTo('.contact__line', { scaleX: 0 }, {
        scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 85%', end: 'top 40%', scrub: true },
      });
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="contatti" ref={root} className="commerce" aria-labelledby="commerce-title">
      <header className="commerce__head">
        <p className="label">
          <span className="chap">06</span> Per il tuo locale
        </p>
        <h2 id="commerce-title" className="display display--m" data-reveal>
          Il fuoco, <em>dal banco</em> alla tazzina di casa
        </h2>
      </header>

      <ol className="paths">
        {PATHS.map((p) => (
          <li key={p.n} className="path">
            <span className="path__n" aria-hidden="true">
              {p.n}
            </span>
            <h3 className="path__t">{p.t}</h3>
            <p className="path__d">{p.d}</p>
            <a className="link-ember" href={p.href} target="_blank" rel="noopener">
              {p.cta}
            </a>
          </li>
        ))}
      </ol>

      <div className="contact">
        <span className="contact__line" aria-hidden="true" />
        <div className="contact__grid">
          <div>
            <p className="label">Telefono</p>
            <a className="contact__big" href={CONTACT.phoneHref}>
              {CONTACT.phone}
            </a>
          </div>
          <div>
            <p className="label">Email</p>
            <a className="contact__big" href={`mailto:${CONTACT.email}`}>
              {CONTACT.email}
            </a>
          </div>
          <div>
            <p className="label">Torrefazione</p>
            <p className="contact__addr">
              {CONTACT.address}, {CONTACT.city}
            </p>
            <a className="link-ember" href={CONTACT.maps} target="_blank" rel="noopener">
              Apri la mappa ↗
            </a>
          </div>
        </div>
        <p className="contact__src">
          Recapiti dalla pagina{' '}
          <a href={PAGES.contatti} target="_blank" rel="noopener">
            Contatti di italmoka.com ↗
          </a>{' '}
          e dalla scheda Beverfood. Questo concept non raccoglie dati e non vende: ordini e richieste vanno fatti direttamente alla
          torrefazione.
        </p>
      </div>
    </section>
  );
}
