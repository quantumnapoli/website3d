'use client';
// 04 — Dal verde al bruno: la progressione cromatica della tostatura guidata dallo scroll.
import { useEffect, useRef } from 'react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion } from '@lab/kit/motion';
import { ORIGINS, PAGES, ROAST_STAGES } from '@/content/data';

export default function Tostatura() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia(el);
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', small: '(max-width: 767px)' }, (ctx) => {
      const { reduce, small } = ctx.conditions as { reduce: boolean; small: boolean };
      if (reduce) { el.classList.add('is-static'); return; }
      const band = el.querySelector<HTMLElement>('.roast__band')!;
      const stages = gsap.utils.toArray<HTMLElement>('.stage', el);
      const dist = () => Math.max(0, band.scrollWidth - window.innerWidth);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${Math.round(dist() * (small ? 2.2 : 1.4) + window.innerHeight)}`,
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });
      tl.fromTo(band, { x: 0 }, { x: () => -dist(), duration: 1 }, 0);
      // il colore dell'ambiente segue il chicco: verde crudo → bruno scuro
      const hues = ['#141a0d', '#1d1a0b', '#1f1309', '#170c06', '#0b0604'];
      hues.forEach((h, i) => { if (i) tl.to(el, { '--roast-bg': h, duration: 0.25 } as gsap.TweenVars, (i - 1) * 0.25); });
      tl.fromTo('.roast__meter i', { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
      stages.forEach((s, i) => {
        const at = i / (stages.length - 1);
        tl.to(s, { '--on': 1, duration: 0.06 } as gsap.TweenVars, Math.max(0, at - 0.06));
        if (i < stages.length - 1) tl.to(s, { '--on': 0.3, duration: 0.06 } as gsap.TweenVars, at + 0.16);
      });
      tl.fromTo('.roast__end', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.12 }, 0.86);
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="tostatura" ref={root} className="roast" aria-labelledby="roast-title" style={{ '--roast-bg': '#141a0d' } as React.CSSProperties}>
      <div className="roast__top">
        <p className="label">
          <span className="chap">04</span> Dal verde al bruno
        </p>
        <h2 id="roast-title" className="display display--m">
          Il fuoco di legna lascia <em>governare</em> la cottura
        </h2>
        <p className="lede roast__lede">
          Per Italmoka la fiamma di legna consente un controllo preciso della cottura del chicco; una fiamma lenta e costante rende la
          tostatura uniforme.
        </p>
      </div>

      <div className="roast__rail">
        <div className="roast__band">
          <picture>
            <source media="(max-width: 767px)" srcSet="/media/roaststrip-m.webp" />
            <img src="/media/roaststrip.webp" alt="Chicchi di caffè in fila, dal verde crudo al bruno scuro: illustrazione CGI delle fasi della tostatura." width={2688} height={550} loading="lazy" decoding="async" />
          </picture>
        </div>
      </div>

      <div className="roast__bottom">
        <ol className="roast__stages" aria-label="Fasi generali della tostatura">
          {ROAST_STAGES.map((s) => (
            <li key={s.name} className="stage" style={{ '--c': s.hue, '--on': 0.3 } as React.CSSProperties}>
              <span className="stage__swatch" aria-hidden="true" />
              {s.name}
            </li>
          ))}
        </ol>
        <div className="roast__meter" aria-hidden="true">
          <i />
        </div>
        <div className="roast__end">
          <p className="label">Origini dichiarate</p>
          <p className="roast__origins">{ORIGINS.join(' · ')}</p>
          <p className="roast__note">
            Chicchi scelti dopo l’analisi dei campioni e fatti riposare nei Paesi d’origine; dall’India arriva soltanto la robusta.{' '}
            <a href={PAGES.qualita} target="_blank" rel="noopener">
              La produzione, sul sito ufficiale ↗
            </a>
          </p>
        </div>
      </div>
      <p className="cgi-tag">CGI · fasi generali della tostatura, non profilo aziendale</p>
    </section>
  );
}
