'use client';
import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { defer } from './sched';
import { BLENDS, MANIFEST, SHOP, product, type Item } from './data';

const CATS: { k: 'tutto' | Item['cat']; l: string }[] = [
  { k: 'tutto', l: 'Tutto il carico' },
  { k: 'monodose', l: 'Cialde e capsule' },
  { k: 'regali', l: 'Kit e regali' },
  { k: 'accessori', l: 'KAFA e accessori' },
];

export default function Cargo() {
  const root = useRef<HTMLElement>(null);
  const [blend, setBlend] = useState(0);
  const [cat, setCat] = useState<(typeof CATS)[number]['k']>('tutto');
  const rows = MANIFEST.filter((m) => cat === 'tutto' || m.cat === cat);

  useEffect(() => {
    const el = root.current!;
    const reduced = prefersReducedMotion();
    let ctx: gsap.Context | null = null;
    const cancel = defer(4, () => { ctx = gsap.context(() => {
      // un solo trigger sull'elenco: la miscela attiva è quella che attraversa il 60% del viewport
      const blends = gsap.utils.toArray<HTMLElement>('.blend');
      let cur = 0;
      ScrollTrigger.create({
        trigger: '.cargo__list', start: 'top 60%', end: 'bottom 60%',
        onUpdate: () => {
          const y = innerHeight * 0.6;
          let i = 0;
          blends.forEach((b, k) => { if (b.getBoundingClientRect().top <= y) i = k; });
          if (i !== cur) { cur = i; setBlend(i); }
        },
      });
      if (reduced) return;
      gsap.fromTo('.cargo__porthole', { rotate: -8 }, { rotate: 8, ease: 'none', scrollTrigger: { trigger: '.cargo__blends', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.cargo__title .w', { yPercent: 110 }, { yPercent: 0, stagger: 0.06, ease: 'power3.out', duration: 1, scrollTrigger: { trigger: '.cargo__title', start: 'top 85%' } });
    }, el); });
    return () => { cancel(); ctx?.revert(); };
  }, []);

  // l'entrata del packshot attivo nell'oblò
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const packs = root.current?.querySelectorAll<HTMLElement>('.stage__pack');
    packs?.forEach((p, i) => {
      gsap.to(p, i === blend
        ? { autoAlpha: 1, yPercent: 0, rotate: 0, scale: 1, duration: 0.9, ease: 'expo.out', overwrite: true }
        : { autoAlpha: 0, yPercent: i < blend ? -30 : 30, rotate: i < blend ? -10 : 10, scale: 0.9, duration: 0.5, ease: 'power2.in', overwrite: true });
    });
  }, [blend]);

  return (
    <section id="carico" data-section className="cargo" ref={root} aria-labelledby="cargo-title" style={{ '--sig': BLENDS[blend].sig } as React.CSSProperties}>
      <header className="cargo__head">
        <p className="kicker">Tappa 03 · Manifesto di carico</p>
        <h2 id="cargo-title" className="cargo__title">
          <span className="line"><span className="w">Quattro</span> <span className="w">miscele,</span></span>{' '}
          <span className="line"><span className="w">un</span> <span className="w">solo</span> <span className="w">porto</span> <span className="w">d’arrivo:</span></span>{' '}
          <span className="line"><span className="w">la</span> <span className="w">tazzina.</span></span>
        </h2>
        <p className="cargo__lede">
          Il catalogo è quello reale dello shop ufficiale: ogni collo porta il nome, i formati e le note di degustazione scritti da Caffè ACO.
          Le confezioni sono sottovuoto in atmosfera protetta.
        </p>
      </header>

      <div className="cargo__blends">
        <div className="cargo__stage" aria-hidden="true">
          <div className="cargo__porthole">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="porthole__bg" src="/media/jute-sack.webp" width={1600} height={900} alt="" loading="lazy" decoding="async" />
            {Array.from({ length: 8 }).map((_, i) => <span key={i} className="bolt" style={{ '--a': `${i * 45}deg` } as React.CSSProperties} />)}
          </div>
          {BLENDS.map((b, i) => (
            <div className={`stage__pack ${b.cut ? '' : 'stage__pack--photo'}`} key={b.key} style={{ opacity: i === 0 ? 1 : 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.cut ? <img src={b.cut.src} width={b.cut.w} height={b.cut.h} alt="" loading="lazy" decoding="async" /> : <img src={b.photo} width={560} height={700} alt="" loading="lazy" decoding="async" />}
            </div>
          ))}
          <p className="stage__label mono">
            <span>Collo {String(blend + 1).padStart(2, '0')}/04</span>
            <span>{BLENDS[blend].name}</span>
          </p>
          <p className="stage__credit tag">Packshot ufficiali caffeaco.it</p>
        </div>

        <ol className="cargo__list">
          {BLENDS.map((b, i) => (
            <li className={`blend ${i === blend ? 'is-on' : ''}`} key={b.key} style={{ '--c': b.sig } as React.CSSProperties}>
              <article className="blend__inner" aria-labelledby={`blend-${b.key}`}>
                <p className="blend__meta mono">
                  <span>Collo {String(i + 1).padStart(2, '0')}</span>
                  <span className="blend__price">{b.from}</span>
                </p>
                <figure className="blend__photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.photo} width={560} height={700} alt={`${b.name}: confezione ufficiale Caffè ACO.`} loading="lazy" decoding="async" />
                </figure>
                <h3 id={`blend-${b.key}`}>{b.name}</h3>
                <p className="blend__notes">{b.notes}</p>
                {b.extra && <p className="blend__extra">{b.extra}</p>}
                <ul className="blend__formats" aria-label="Formati disponibili">
                  {b.formats.map((f) => <li key={f}>{f}</li>)}
                </ul>
                <a className="btn btn--line" href={product(b.slug)} target="_blank" rel="noopener">
                  Scheda e acquisto <span className="sr">di {b.name}</span> <span aria-hidden="true">↗</span>
                </a>
              </article>
            </li>
          ))}
        </ol>
      </div>

      <div className="manifest" aria-labelledby="manifest-title">
        <div className="manifest__head">
          <h3 id="manifest-title">Il resto del carico</h3>
          <div className="manifest__tabs" role="group" aria-label="Filtra il manifesto">
            {CATS.map((c) => (
              <button key={c.k} type="button" aria-pressed={cat === c.k} onClick={() => setCat(c.k)}>{c.l}</button>
            ))}
          </div>
        </div>
        <div className="manifest__cols mono" aria-hidden="true">
          <span>N°</span><span>Collo</span><span>Descrizione</span><span>Prezzo</span><span />
        </div>
        <ul className="manifest__rows">
          {rows.map((m) => (
            <li key={m.slug}>
              <a href={product(m.slug)} target="_blank" rel="noopener" className="row">
                <span className="row__n mono">{String(MANIFEST.indexOf(m) + 5).padStart(2, '0')}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="row__img" src={`/media/p/${m.img}.webp`} width={560} height={700} alt="" loading="lazy" decoding="async" />
                <span className="row__name">{m.name}</span>
                <span className="row__detail">{m.detail}</span>
                <span className="row__price mono">{m.price}</span>
                <span className="row__go" aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="manifest__note tag">Prezzi IVA inclusa rilevati sullo shop ufficiale il 29/11/2026: fa fede caffeaco.it. Le immagini sono le foto prodotto ufficiali.</p>
        <div className="cargo__cta">
          <p>Imbarca il tuo ordine dove nasce: lo shop di Caffè ACO.</p>
          <a className="btn btn--signal btn--big" href={SHOP} target="_blank" rel="noopener">Vai allo shop ufficiale <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
  );
}
