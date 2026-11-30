'use client';
// 05 — Miscele e formati: catalogo autentico (miscele bar, macinato, cialde) dalle pagine ufficiali.
import { useEffect, useRef, useState } from 'react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion, prefersReducedMotion } from '@lab/kit/motion';
import { BAR_BLENDS, CONTACT, PAGES } from '@/content/data';

const HOME = [
  {
    id: 'macinato',
    img: '/media/ground.webp',
    title: 'Macinato',
    format: 'Confezioni da 250 g e da 1 kg',
    text: 'Per la moka di casa: macinato sempre fresco, con la stessa tostatura a legna delle miscele da bar.',
    href: PAGES.prodotti,
    alt: 'Macinato di caffè su ghisa illuminato dalle braci (CGI).',
  },
  {
    id: 'cialde',
    img: '/media/pod.webp',
    title: 'Cialde',
    format: 'Circa 7 g in filtro di carta',
    text: 'Un espresso corposo e dall’aroma equilibrato, con la caratteristica tostatura a legna, per le macchine a cialde di casa e ufficio.',
    href: PAGES.cialde,
    alt: 'Cialda in filtro di carta senza marchio, illuminata dalle braci (CGI).',
  },
  {
    id: 'grani',
    img: '/media/beans.webp',
    title: 'In grani',
    format: 'Miscele bar da 1 kg e 3 kg',
    text: 'Le miscele per bar, ristoranti e alberghi, in grani appena tostati.',
    href: PAGES.bar,
    alt: 'Chicchi di caffè tostati su ghisa, luce di brace (CGI).',
  },
];

export default function Miscele() {
  const root = useRef<HTMLElement>(null);
  const [cur, setCur] = useState(0);
  const b = BAR_BLENDS[cur];

  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia(el);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.blend__panel, .blend__tabs', {
        opacity: 0, y: 40, duration: 1.2, ease: 'power3.out', stagger: 0.1,
        scrollTrigger: { trigger: '.blend', start: 'top 75%' },
      });
      gsap.utils.toArray<HTMLElement>('.fmt').forEach((c, i) => {
        gsap.fromTo(c, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0.2 }, {
          clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 1.4, ease: 'power3.inOut', delay: i * 0.12,
          scrollTrigger: { trigger: '.formats', start: 'top 80%' },
        });
      });
    });
    return () => mm.revert();
  }), []);

  useEffect(() => {
    const el = root.current!;
    const dur = prefersReducedMotion() ? 0 : 1.1;
    gsap.to(el.querySelector('.ratio__a'), { scaleX: b.arabica / 100, duration: dur, ease: 'power3.inOut' });
    gsap.to(el.querySelector('.ratio__r'), { scaleX: b.robusta / 100, duration: dur, ease: 'power3.inOut' });
    if (dur) gsap.fromTo(el.querySelector('.blend__name'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
  }, [b]);

  const light = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <section id="miscele" ref={root} className="miscele" aria-labelledby="miscele-title">
      <header className="miscele__head">
        <p className="label">
          <span className="chap">05</span> Miscele e formati
        </p>
        <h2 id="miscele-title" className="display display--m" data-reveal>
          Cinque miscele per il banco, <em>tre formati</em> per casa
        </h2>
      </header>

      <div className="blend">
        <div className="blend__tabs" role="tablist" aria-label="Miscele per bar">
          {BAR_BLENDS.map((x, i) => (
            <button
              key={x.name}
              role="tab"
              id={`tab-${i}`}
              aria-selected={i === cur}
              aria-controls="blend-panel"
              tabIndex={i === cur ? 0 : -1}
              className="blend__tab"
              onClick={() => setCur(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (cur + 1) % BAR_BLENDS.length; setCur(n); document.getElementById(`tab-${n}`)?.focus(); }
                if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (cur + BAR_BLENDS.length - 1) % BAR_BLENDS.length; setCur(n); document.getElementById(`tab-${n}`)?.focus(); }
              }}
            >
              <span className="blend__tab-n">0{i + 1}</span>
              <span>{x.name}</span>
              <span className="blend__tab-mix">
                {x.arabica}/{x.robusta}
              </span>
            </button>
          ))}
        </div>

        <div className="blend__panel" id="blend-panel" role="tabpanel" aria-labelledby={`tab-${cur}`} onPointerMove={light}>
          <p className="label">Miscela per bar · in grani</p>
          <h3 className="blend__name">{b.name}</h3>
          <div className="ratio" aria-label={`${b.arabica}% Arabica, ${b.robusta}% Robusta`} role="img">
            <div className="ratio__row">
              <span className="ratio__k">Arabica</span>
              <span className="ratio__track">
                <i className="ratio__a" />
              </span>
              <span className="ratio__v">{b.arabica}%</span>
            </div>
            <div className="ratio__row">
              <span className="ratio__k">Robusta</span>
              <span className="ratio__track">
                <i className="ratio__r" />
              </span>
              <span className="ratio__v">{b.robusta}%</span>
            </div>
          </div>
          <dl className="blend__facts">
            <div>
              <dt>Origini</dt>
              <dd>{b.origins.join(' · ')}</dd>
            </div>
            <div>
              <dt>Confezioni</dt>
              <dd>1 kg · 3 kg</dd>
            </div>
            <div>
              <dt>Tostatura</dt>
              <dd>a legna</dd>
            </div>
          </dl>
          <a className="link-ember" href={PAGES.bar} target="_blank" rel="noopener">
            Listino e scheda sul sito ufficiale <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <div className="formats">
        {HOME.map((f) => (
          <article key={f.id} className="fmt" onPointerMove={light}>
            <div className="fmt__img">
              <img src={f.img} alt={f.alt} width={720} height={900} loading="lazy" decoding="async" />
              <span className="cgi-chip">CGI · formato, non packaging ufficiale</span>
            </div>
            <h3 className="fmt__title">{f.title}</h3>
            <p className="fmt__format">{f.format}</p>
            <p className="fmt__text">{f.text}</p>
            <a className="link-ember" href={f.href} target="_blank" rel="noopener">
              Vedi su italmoka.com <span aria-hidden="true">↗</span>
            </a>
          </article>
        ))}
      </div>

      <div className="miscele__cta">
        <p>
          Prezzi e disponibilità sono indicati dalla torrefazione: per ordini e listini scrivi o chiama direttamente.
        </p>
        <div className="btns">
          <a className="btn btn--fire" href={`mailto:${CONTACT.email}?subject=Richiesta%20informazioni%20miscele`}>
            Scrivi a {CONTACT.email}
          </a>
          <a className="btn" href={PAGES.prodotti} target="_blank" rel="noopener">
            Tutti i prodotti ↗
          </a>
        </div>
      </div>
    </section>
  );
}
