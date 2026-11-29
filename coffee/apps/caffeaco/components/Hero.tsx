'use client';
import { useEffect, useRef } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { defer } from './sched';
import { BEATS, BLENDS } from './data';

const SEQ_END = 0.84; // quota del pin in cui finisce la sequenza: poi entra il compositing dei packshot ufficiali

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const tc = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current!;
    const reduced = prefersReducedMotion();
    if (reduced) {
      el.classList.add('is-static');
      seq.current?.setProgress(0.02);
      return defer(1, () => {});
    }
    let ctx: gsap.Context | null = null;
    const cancel = defer(1, () => { ctx = gsap.context(() => {
      const beats = gsap.utils.toArray<HTMLElement>('.beat');
      const ticks = gsap.utils.toArray<HTMLElement>('.hero__tick');
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${Math.round(innerHeight * 6.5)}`,
          pin: true,
          scrub: 0.35,
          anticipatePin: 1,
          onUpdate: (s) => {
            const p = Math.min(1, s.progress / SEQ_END);
            seq.current?.setProgress(p);
            if (tc.current) tc.current.textContent = `00:${String(Math.floor(p * 15)).padStart(2, '0')}`;
            const b = Math.min(5, Math.floor(p * 6));
            ticks.forEach((t, i) => t.classList.toggle('on', i <= b));
          },
        },
      });
      tl.set({}, {}, 1); // durata totale = 1
      // titolo che si dissolve nella nebbia
      tl.to('.hero__title', { autoAlpha: 0, y: -60, filter: 'blur(6px)', duration: 0.07 }, 0.02);
      tl.to('.hero__hint', { autoAlpha: 0, duration: 0.03 }, 0.01);
      tl.fromTo('.hero__fog--a', { xPercent: -6 }, { xPercent: 10, duration: 0.5 }, 0);
      tl.fromTo('.hero__fog--b', { xPercent: 8 }, { xPercent: -12, duration: 0.5 }, 0);
      tl.to('.hero__fog', { autoAlpha: 0, duration: 0.18 }, 0.26);
      tl.fromTo('.hero__grade--warm', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 0.38);
      tl.to('.hero__grade--cold', { autoAlpha: 0, duration: 0.25 }, 0.38);
      // didascalie dei 6 beat (diario di bordo)
      const slot = SEQ_END / 6;
      beats.forEach((b, i) => {
        const s = i * slot;
        tl.fromTo(b, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: slot * 0.22 }, s + (i === 0 ? 0.04 : 0));
        if (i < beats.length - 1) tl.to(b, { autoAlpha: 0, x: -40, duration: slot * 0.2 }, s + slot * 0.8);
        else tl.to(b, { autoAlpha: 0, duration: 0.04 }, SEQ_END - 0.02);
      });
      // arrivo: compositing dei packshot ufficiali sull'ultimo fotogramma
      tl.fromTo('.hero__veil', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, SEQ_END - 0.04);
      tl.fromTo('.hero__pack', { yPercent: 70, autoAlpha: 0, rotate: (i) => [-6, 0, 6][i] }, { yPercent: 0, autoAlpha: 1, rotate: (i) => [-4, 0, 4][i], stagger: 0.025, duration: 0.11 }, SEQ_END - 0.02);
      tl.fromTo('.hero__arrival', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, SEQ_END + 0.05);
    }, el); });
    return () => { cancel(); ctx?.revert(); };
  }, []);

  return (
    <section id="partenza" data-section className="hero" ref={root} aria-labelledby="hero-title">
      <div className="hero__stage">
        <picture className="hero__poster">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/voyage/mobile/poster.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/seq/voyage/desktop/poster.webp" alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
        </picture>
        <ScrollSequence
          ref={seq}
          base="/seq/voyage"
          className="hero__seq"
          fit="cover"
          focus={[0.5, 0.5]}
          label="Sequenza CGI: alba sul porto di Genova, una nave attraversa l’inquadratura, un sacco di iuta, la torrefazione, i chicchi tostati e l’espresso nella tazzina."
        />
        <div className="hero__grade hero__grade--cold" aria-hidden="true" />
        <div className="hero__grade hero__grade--warm" aria-hidden="true" />
        <div className="hero__fog hero__fog--a" aria-hidden="true" />
        <div className="hero__fog hero__fog--b" aria-hidden="true" />
        <div className="hero__veil" aria-hidden="true" />

        <p className="tag tag--cgi hero__cgi">CGI · rappresentazione cinematografica</p>

        <div className="hero__title">
          <p className="kicker">Caffè ACO · Torrefazione artigianale · Ovada</p>
          <h1 id="hero-title">
            <span className="h1__a">The Coffee</span>
            <span className="h1__b">Voyage</span>
          </h1>
          <p className="hero__lede">
            Dal porto di Genova che accese il sogno di un bambino, fino alla tazzina. Un viaggio in sei tappe nella storia di
            <em> “Creatori di sapori dal 1983”</em>.
          </p>
        </div>
        <p className="hero__hint" aria-hidden="true"><span /> Scorri: si salpa</p>

        <ol className="hero__beats" aria-label="Le sei tappe della sequenza">
          {BEATS.map((b, i) => (
            <li className="beat" key={b.t}>
              <p className="beat__meta">
                <span>Tappa {String(i + 1).padStart(2, '0')}/06</span>
                <span>{b.coord}</span>
              </p>
              <p className="beat__t">{b.t}</p>
              <blockquote className="beat__q">
                <p>{b.quote}</p>
              </blockquote>
              <p className="beat__src">dalla storia di Nino · caffeaco.it</p>
            </li>
          ))}
        </ol>

        <div className="hero__hud" aria-hidden="true">
          <span className="hero__rec">●</span>
          <span ref={tc}>00:00</span> / 00:15
          <span className="hero__ticks">
            {BEATS.map((b) => <span className="hero__tick" key={b.t} />)}
          </span>
        </div>

        <div className="hero__packs" aria-hidden="true">
          {BLENDS.filter((b) => b.cut).map((b, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={b.key} className={`hero__pack hero__pack--${i}`} src={b.cut!.src} width={b.cut!.w} height={b.cut!.h} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
        <div className="hero__arrival">
          <p className="kicker">Approdo · Ovada</p>
          <p className="hero__arrival-t">Miscela Bar, Extrabar, 100% Arabica.</p>
          <p className="tag">Packshot ufficiali in compositing · foto caffeaco.it</p>
        </div>
      </div>
    </section>
  );
}
