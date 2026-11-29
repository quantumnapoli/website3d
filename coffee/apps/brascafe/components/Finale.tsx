'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { CONTACT, url } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

export default function Finale() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);

  // la seconda sequenza (l'espresso che si versa) si monta solo quando il finale è vicino
  useEffect(() => {
    const stage = root.current!.querySelector('.fin-stage')!;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '150% 0px' });
    io.observe(stage);
    return () => io.disconnect();
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const stp = ScrollTrigger.create({
      trigger: el.querySelector('.fin-stage'), start: 'top bottom', end: 'bottom bottom',
      onUpdate: (self) => seq.current?.setProgress(prefersReducedMotion() ? 1 : self.progress),
    });
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // l'ultima immagine della sequenza cresce da un seme fino a riempire la scena
      const tl = gsap.timeline({ scrollTrigger: { trigger: q('.fin-stage')[0], start: 'top 85%', end: 'bottom 70%', scrub: 0.8 }, defaults: { ease: 'sine.inOut' } });
      tl.fromTo(q('.fin-img'), { clipPath: 'ellipse(9% 12% at 50% 58%)' }, { clipPath: 'ellipse(75% 85% at 50% 50%)', duration: 1 }, 0)
        .fromTo(q('.fin-img img'), { scale: 1.35 }, { scale: 1, duration: 1 }, 0)
        .fromTo(q('.fin-title .w'), { autoAlpha: 0, yPercent: 80 }, { autoAlpha: 1, yPercent: 0, stagger: 0.06, duration: 0.4 }, 0.35);
      gsap.fromTo(q('.c-card'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: q('.contacts')[0], start: 'top 85%' } });
    });
    return () => { mm.revert(); stp.kill(); };
  }), []);

  const title = 'Non devi crederci. Vieni a vederlo.'.split(' ');
  return (
    <section id="contatti" ref={root} className="finale" aria-labelledby="fin-title">
      <div className="fin-stage">
        <figure className="fin-img">
          <picture>
            <source media="(max-width: 767px)" srcSet="/media/finale-m.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/finale.webp" alt="Espresso nella tazzina BrasCafè, fotogramma finale della sequenza CGI" width={1600} height={905} loading="lazy" decoding="async" />
          </picture>
          {near && (
            <ScrollSequence
              ref={seq}
              className="fin-seq"
              style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity .6s' }}
              base="/seq/espresso"
              fit="cover"
              focus={[0.32, 0.5]}
              initial={prefersReducedMotion() ? 1 : 0}
              onReady={() => setReady(true)}
            />
          )}
          <figcaption className="tag">CGI · rappresentazione</figcaption>
        </figure>
        <div className="fin-copy">
          <p className="kicker">Capitolo VII · Contatti</p>
          <h2 id="fin-title" className="fin-title">{title.map((w, i) => <span key={i}><span className="w">{w}</span>{i < title.length - 1 ? ' ' : ''}</span>)}</h2>
          <p className="fin-attr">— dalla pagina «Lo stabilimento» di BrasCafè</p>
          <div className="fin-ctas">
            <a className="btn btn-solid btn-xl" href={url('/catalogo/')} target="_blank" rel="noopener">Acquista sullo shop ufficiale ↗</a>
            <a className="btn btn-ghost btn-xl" href={url('/contatti/')} target="_blank" rel="noopener">Prenota una visita ↗</a>
          </div>
        </div>
      </div>

      <ul className="contacts">
        <li className="c-card">
          <p className="c-k">Lo stabilimento</p>
          <p className="c-v">{CONTACT.address}</p>
          <a href={CONTACT.maps} target="_blank" rel="noopener">Apri in Google Maps ↗</a>
        </li>
        <li className="c-card">
          <p className="c-k">Telefono</p>
          <p className="c-v"><a href={CONTACT.tel}>{CONTACT.phone}</a></p>
          <p className="c-s">{CONTACT.hours}</p>
        </li>
        <li className="c-card">
          <p className="c-k">Email</p>
          <p className="c-v"><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
          <p className="c-s">Forniture, campionature, assistenza</p>
        </li>
        <li className="c-card">
          <p className="c-k">Seguili</p>
          <p className="c-v c-social">
            <a href="https://www.instagram.com/brascafe/" target="_blank" rel="noopener">Instagram ↗</a>
            <a href="https://www.facebook.com/caffeadarte" target="_blank" rel="noopener">Facebook ↗</a>
            <a href="https://www.linkedin.com/company/brascaf%C3%A8/" target="_blank" rel="noopener">LinkedIn ↗</a>
          </p>
        </li>
      </ul>

    </section>
  );
}
