'use client';
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { TRACKS, url } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

export default function DualPath() {
  const root = useRef<HTMLElement>(null);

  // titolo del capitolo: rivelazione leggera creata subito (pochi nodi, un solo trigger)
  useEffect(() => {
    initMotion();
    const ctx = gsap.context(() => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.dual-head > :not(h2)', { autoAlpha: 0, y: 34, stagger: 0.08, duration: 1, ease: 'power2.out', scrollTrigger: { trigger: '.dual-head', start: 'top 85%' } });
        gsap.from('.dual-head h2', { yPercent: 18, duration: 1.2, ease: 'power2.out', scrollTrigger: { trigger: '.dual-head', start: 'top 85%' } });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 900px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;
      // il sentiero centrale cresce come uno stelo
      if (wide) {
        gsap.fromTo(q('.spine-path'), { strokeDashoffset: 1 }, {
          strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: q('.rows')[0], start: 'top 65%', end: 'bottom 70%', scrub: 0.6 },
        });
      }
      q<HTMLElement>('.row').forEach((row) => {
        const gen = row.querySelector('.fig-nature');
        const doc = row.querySelector('.fig-doc');
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', end: 'top 30%', scrub: 0.8 }, defaults: { ease: 'sine.out' } });
        tl.fromTo(gen, { clipPath: 'ellipse(9% 7% at 50% 62%)' }, { clipPath: 'ellipse(78% 74% at 50% 50%)', duration: 1 }, 0)
          .fromTo(gen!.querySelector('img'), { scale: 1.35, yPercent: 6 }, { scale: 1, yPercent: 0, duration: 1 }, 0)
          .fromTo(doc, { clipPath: 'inset(46% 40% 46% 40% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 1 }, wide ? 0.25 : 0.1)
          .fromTo(doc!.querySelector('img'), { scale: 1.25 }, { scale: 1, duration: 1 }, wide ? 0.25 : 0.1)
          .fromTo(row.querySelector('.node'), { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: 0.4, ease: 'back.out(2)' }, 0.2)
          .fromTo(row.querySelectorAll('.copy > *'), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.4 }, 0.15);
      });
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="ciliegia" ref={root} className="dual" aria-labelledby="dual-title">
      <header className="dual-head">
        <p className="kicker">Capitolo II · Ciliegia</p>
        <h2 id="dual-title">Due sentieri, <em>una tazzina</em>.</h2>
        <p className="lede">A sinistra la filiera del caffè com’è nel mondo: un racconto generale. A destra soltanto ciò che BrasCafè fa e documenta sul proprio sito. Non si confondono: si incontrano nella tostatura.</p>
        <ul className="legend">
          <li className="lg-nature"><i aria-hidden="true" /> <strong>La filiera del caffè</strong> — racconto generale · immagini CGI</li>
          <li className="lg-doc"><i aria-hidden="true" /> <strong>Cosa fa BrasCafè</strong> — pratiche documentate · foto brascafe.it</li>
        </ul>
      </header>

      <div className="rows">
        <svg className="spine" viewBox="0 0 40 1000" preserveAspectRatio="none" aria-hidden="true">
          <path className="spine-ghost" d="M20 0 C 36 120, 4 240, 20 360 S 36 600, 20 720 S 4 900, 20 1000" />
          <path className="spine-path" pathLength={1} d="M20 0 C 36 120, 4 240, 20 360 S 36 600, 20 720 S 4 900, 20 1000" />
        </svg>
        {TRACKS.map((r) => (
          <article key={r.step} className="row">
            <div className="track track-nature">
              <figure className="fig fig-nature">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.general.img} alt={r.general.alt} width={r.general.w} height={r.general.h} loading="lazy" decoding="async" />
                <figcaption className="tag">CGI · rappresentazione</figcaption>
              </figure>
              <div className="copy">
                <p className="track-label">Filiera del caffè · {r.step}</p>
                <h3>{r.general.title}</h3>
                <p>{r.general.text}</p>
                <p className="botanic">{r.general.note}</p>
              </div>
            </div>

            <div className="node" aria-hidden="true">
              <svg viewBox="0 0 40 40"><path d="M20 4c9 6 12 15 8 24-3 6-8 8-8 8s-5-2-8-8C8 19 11 10 20 4z" /><path className="vein" d="M20 8v26" /></svg>
            </div>

            <div className="track track-doc">
              <figure className="fig fig-doc">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.brand.img} alt={r.brand.alt} width={r.brand.w} height={r.brand.h} loading="lazy" decoding="async" />
                <figcaption className="tag tag-doc">Foto: brascafe.it</figcaption>
              </figure>
              <div className="copy">
                <p className="track-label">BrasCafè · documentato</p>
                <h3>{r.brand.title}</h3>
                <p>{r.brand.text}</p>
                <p className="source">Fonte: <a href={url(r.brand.href)} target="_blank" rel="noopener">brascafe.it — {r.brand.src} ↗</a></p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
