'use client';
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { ORIGINS, TIMELINE, url } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

export default function Origins() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    initMotion();
    const ctx = gsap.context(() => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.origins-intro > :not(h2)', { autoAlpha: 0, y: 40, stagger: 0.1, duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: '.origins-intro', start: 'top 85%' } });
        gsap.from('.origins-intro h2', { yPercent: 18, duration: 1.2, ease: 'power2.out', scrollTrigger: { trigger: '.origins-intro', start: 'top 85%' } });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // contatore "oltre 30"
      const num = q<HTMLElement>('.count')[0];
      const o = { v: 0 };
      gsap.to(o, {
        v: 30, ease: 'power2.out', duration: 1.6,
        scrollTrigger: { trigger: num, start: 'top 80%', once: true },
        onUpdate: () => { num.textContent = String(Math.round(o.v)); },
      });
      // semi delle origini: crescono lungo una curva
      gsap.fromTo(q('.origin'), { autoAlpha: 0, y: 50, scale: 0.86, rotate: -4 }, {
        autoAlpha: 1, y: 0, scale: 1, rotate: 0, ease: 'power2.out', stagger: 0.12, duration: 1,
        scrollTrigger: { trigger: q('.origin-field')[0], start: 'top 75%' },
      });
      // la foto d'archivio respira
      gsap.fromTo(q('.story-photo img'), { yPercent: -8, scale: 1.12 }, {
        yPercent: 8, scale: 1.02, ease: 'none',
        scrollTrigger: { trigger: q('.story-photo')[0], start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.fromTo(q('.story-photo'), { clipPath: 'ellipse(30% 26% at 50% 50%)' }, {
        clipPath: 'ellipse(80% 80% at 50% 50%)', ease: 'sine.inOut',
        scrollTrigger: { trigger: q('.story-photo')[0], start: 'top 90%', end: 'center 55%', scrub: 0.8 },
      });
      // lo stelo della cronologia
      gsap.fromTo(q('.stem i'), { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: q('.timeline')[0], start: 'top 70%', end: 'bottom 60%', scrub: 0.6 },
      });
      q<HTMLElement>('.tl-item').forEach((it) => {
        gsap.fromTo(it, { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.9, ease: 'power2.out', scrollTrigger: { trigger: it, start: 'top 82%' } });
      });
      gsap.fromTo(q('.quote .q-line'), { autoAlpha: 0, yPercent: 60 }, {
        autoAlpha: 1, yPercent: 0, stagger: 0.12, duration: 1.1, ease: 'power2.out',
        scrollTrigger: { trigger: q('.quote')[0], start: 'top 80%' },
      });
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="chicco" ref={root} className="origins" aria-labelledby="origins-title">
      <div className="origins-intro">
        <p className="kicker">Capitolo III · Chicco</p>
        <h2 id="origins-title">Il verde viaggia.<br /><em>Napoli lo aspetta dal 1936.</em></h2>
      </div>

      <div className="origin-band">
        <p className="big-number">
          <span className="sr-only">Oltre 30 paesi</span>
          <small aria-hidden="true">oltre</small>
          <span className="count" aria-hidden="true">30</span>
          <span className="unit" aria-hidden="true">paesi</span>
        </p>
        <p className="origin-lede">BrasCafè dichiara di selezionare il caffè verde alla fonte in oltre trenta paesi produttori. Il sito ne indica le aree principali — nessuna piantagione propria, nessun produttore nominato: solo origini.</p>
        <ul className="origin-field">
          {ORIGINS.map((o, i) => (
            <li key={o.name} className="origin" style={{ ['--i' as string]: i }}>
              <span className="seed" aria-hidden="true" />
              <h3>{o.name}</h3>
              <p>{o.detail}</p>
            </li>
          ))}
        </ul>
        <p className="source">Fonti: <a href={url('/filiera-del-caffe/')} target="_blank" rel="noopener">Filiera del caffè ↗</a> · <a href={url('/miscele-caffe-napoletano/')} target="_blank" rel="noopener">Origini e miscele ↗</a></p>
      </div>

      <div className="story">
        <figure className="story-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/magazzino-verde.webp" alt="Il magazzino del caffè verde di import diretto, foto ufficiale BrasCafè" width={1400} height={1120} loading="lazy" decoding="async" />
          <figcaption className="tag tag-doc">Foto: brascafe.it · magazzino del verde</figcaption>
        </figure>

        <div className="story-text">
          <blockquote className="quote">
            <p><span className="q-line">«Il caffè buono non si improvvisa.</span> <span className="q-line">Si studia, si sceglie, si tosta.</span> <span className="q-line">E poi si ricomincia.»</span></p>
            <footer>— Alfredo Resi, 1936 <cite>(dalla pagina «Chi siamo»)</cite></footer>
          </blockquote>

          <p className="story-lede"><strong>Stesso cognome, stessa fabbrica.</strong> BrasCafè è il marchio di Resi Bras S.r.l., torrefazione familiare della famiglia Resi, oggi alla quarta generazione: non è passata a fondi o multinazionali.</p>

          <div className="timeline">
            <span className="stem" aria-hidden="true"><i /></span>
            <ol>
            {TIMELINE.map((t) => (
              <li key={t.y} className="tl-item">
                <p className="tl-y">{t.y}</p>
                <h3>{t.t}</h3>
                <p>{t.d}</p>
              </li>
            ))}
            </ol>
          </div>
          <p className="source">Fonte: <a href={url('/chi-siamo/')} target="_blank" rel="noopener">brascafe.it — Chi siamo ↗</a></p>
        </div>
      </div>
    </section>
  );
}
