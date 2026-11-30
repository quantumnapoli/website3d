'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { EXPERIENCE } from '@/lib/content';

/** Rituale (Coffee Experience): su desktop tre atti che salgono come teli sopra il precedente (pin + solo transform). */
export function Rituale() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const acts = gsap.utils.toArray<HTMLElement>('.act', el);
      if (acts.length !== 3) return;
      const tl = gsap.timeline({ scrollTrigger: { trigger: el.querySelector('.rituale-stage'), start: 'top top', end: '+=200%', pin: true, scrub: 1, anticipatePin: 1, refreshPriority: 2 } });
      tl.fromTo(acts[1], { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, ease: 'sine.inOut' }, 0)
        .to(acts[0].querySelector('.act-inner'), { yPercent: -18, opacity: 0.25, ease: 'sine.inOut' }, 0)
        .fromTo(acts[2], { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, ease: 'sine.inOut' }, 1)
        .to(acts[1].querySelector('.act-inner'), { yPercent: -18, opacity: 0.25, ease: 'sine.inOut' }, 1);
    }, el);
    return () => mm.revert();
  }, []);

  return (
  <section id="rituale" ref={root} className="rituale" data-section aria-labelledby="rit-title">
    <header className="rit-head" data-rise="kids">
      <p className="kicker">Capitolo VI · Coffee Experience</p>
      <h2 id="rit-title" className="display-l">Le regole d’oro <em>del buon caffè</em></h2>
    </header>
    <div className="rituale-stage">
      <article className="act act-1">
        <div className="act-inner">
          <figure className="act-fig"><img src="/media/foto-macinato.webp" alt="Caffè macinato in una paletta, fotografia dal sito ufficiale" width={1400} height={933} loading="lazy" decoding="async" /><figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption></figure>
          <div className="act-copy">
            <p className="act-n">I</p>
            <h3 className="display-m">Scegli <em>la miscela</em></h3>
            <p className="body">La torrefazione è la prima missione produttiva di Moka Extra, svolta in un laboratorio artigianale. La prima regola d’oro, per la casa aretina: la scelta della miscela giusta.</p>
            <a className="link-u" href="#collezione">Torna alla collezione</a>
          </div>
        </div>
      </article>
      <article className="act act-2">
        <div className="act-inner">
          <figure className="act-fig"><img src="/media/foto-moka.webp" alt="Moka Extra antracite sul fornello, fotografia dal sito ufficiale" width={667} height={1000} loading="lazy" decoding="async" /><figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption></figure>
          <div className="act-copy">
            <p className="act-n">II</p>
            <h3 className="display-m">Prepara <em>con misura</em></h3>
            <p className="body">Macina i chicchi sul momento. E ricorda che ogni caffè ha la sua grammatura di caffeina:</p>
            <dl className="mg">
              <div><dt>40<small>mg</small></dt><dd>circa, una tazzina di espresso</dd></div>
              <div><dt>80<small>mg</small></dt><dd>circa, una tazzina di moka</dd></div>
              <div><dt>115<small>mg</small></dt><dd>il filtrato all’americana</dd></div>
            </dl>
          </div>
        </div>
      </article>
      <article className="act act-3">
        <div className="act-inner">
          <figure className="act-fig"><img src="/media/foto-tazzina.webp" alt="Tazzina Moka Extra con piattino, fotografia dal sito ufficiale" width={667} height={1000} loading="lazy" decoding="async" /><figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption></figure>
          <div className="act-copy">
            <p className="act-n">III</p>
            <h3 className="display-m">Gusta <em>all’ora giusta</em></h3>
            <p className="body">Nel tardo pomeriggio un espresso può tenere svegli. Secondo le neuroscienze citate da Moka Extra, il momento ideale per la caffeina è il mattino:</p>
            <p className="hour">9:30 <em>—</em> 11:00</p>
            <a className="link-u" href={EXPERIENCE} target="_blank" rel="noopener">Coffee Experience sul sito ufficiale ↗</a>
          </div>
        </div>
      </article>
    </div>
  </section>
  );
}
