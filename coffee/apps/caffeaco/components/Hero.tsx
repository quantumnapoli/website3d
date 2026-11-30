'use client';
import { useEffect, useRef } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { defer } from './sched';
import { BEATS, BLENDS } from './data';

const SEQ_END = 0.84; // quota del pin in cui finisce la sequenza: poi entra il compositing dei packshot ufficiali

/** Timbro «GENOVA · ANNI ’30» (lo stesso del diario di bordo): in ingresso si imprime sul titolo. Il ricordo è biografico (Nino, anni ’30). */
function HeroStamp() {
  return (
    <svg className="hero__stamp" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id="c-hero" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
      </defs>
      <circle className="stamp__ripple" cx="60" cy="60" r="56" />
      <circle cx="60" cy="60" r="56" />
      <circle cx="60" cy="60" r="36" />
      <text className="stamp__ring">
        <textPath href="#c-hero">GENOVA · GENOVA · GENOVA ·</textPath>
      </text>
      <text x="60" y="66" textAnchor="middle" className="stamp__mid">ANNI ’30</text>
    </svg>
  );
}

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
    let intro: gsap.Context | null = null;
    let offReveal: (() => void) | null = null;

    // NB LCP: il testo SVG del timbro conta come candidato LCP (box ≈ dimensione del timbro): parte da scala 1,3 e il timbro è piccolo,
    // così non supera mai il paragrafo della hero (misurato: con scala 1,8 il candidato LCP slittava a ~3,9 s, a fine loading).
    // INGRESSO (regia «carta nautica → alba»): stati iniziali impostati qui (solo senza reduced-motion), la timeline parte
    // da onReveal, cioè quando il velo di nebbia del loading sta già scoprendo il porto. Solo transform, opacity, clip-path e colore.
    // Le proprietà pilotate dallo scroll (titolo, nebbie, grading, didascalie) non vengono toccate: si anima la «camera»
    // (wrapper di poster e sequenza), le righe del titolo, il timbro, la linea di rotta e la plancia.
    const armIntro = () => {
      intro = gsap.context(() => {
        const q = <T extends HTMLElement>(sel: string) => gsap.utils.toArray<T>(sel, document);
        const desk = window.matchMedia('(min-width: 1024px)').matches;
        const lineAx = desk ? { scaleY: 0, transformOrigin: '50% 0%' } : { scaleX: 0, transformOrigin: '0% 50%' };
        const lineTo = desk ? { scaleY: 1 } : { scaleX: 1 };
        gsap.set('.hero__cam', { scale: 1.1, transformOrigin: '36% 64%' });
        gsap.set(q('.hero__title .kicker'), { autoAlpha: 0, y: 14 });
        gsap.set(q('.h1__a, .h1__b'), { clipPath: 'inset(0 100% 0 0)', color: '#8da6b5' });
        gsap.set(q('.hero__lede'), { autoAlpha: 0, y: 18 });
        gsap.set(q('.hero__stamp'), { autoAlpha: 0, scale: 1.3, rotation: -18, transformOrigin: '50% 50%' });
        gsap.set(q('.hero__cgi, .hero__hud, .hero__hint'), { autoAlpha: 0 });
        gsap.set(q('.bridge'), { yPercent: -100 });
        gsap.set(q('.route'), { autoAlpha: 0 });
        gsap.set(q('.route__line'), lineAx);
        gsap.set(q('.route li'), desk ? { autoAlpha: 0, x: 22 } : { autoAlpha: 0, y: -8 });

        const clear = () => gsap.set(q('.hero__cam, .hero__title .kicker, .h1__a, .h1__b, .hero__lede, .hero__cgi, .hero__hud, .hero__hint, .bridge, .route, .route__line, .route li'), { clearProps: 'transform,opacity,visibility,clipPath,color' });
        const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' }, onComplete: clear });
        // camera: push-in che si assesta mentre la nebbia sale; un colpetto all'impatto del timbro
        tl.to('.hero__cam', { scale: 1, duration: 2.3, ease: 'power2.out' }, 0)
          .to('.bridge', { yPercent: 0, duration: 0.9 }, 0.1)
          // freddo → caldo: un'alba ambra che si accende all'orizzonte e si ritira
          .to('.hero__dawn', { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0.15)
          .to('.hero__dawn', { opacity: 0, duration: 1.3, ease: 'power1.inOut' }, 1.05)
          .to(q('.hero__title .kicker'), { autoAlpha: 1, y: 0, duration: 0.7 }, 0.3)
          // titolo: scritto da sinistra come la riga di un diario; il colore passa dal blu nebbia al caldo (Voyage si accende)
          .to(q('.h1__a'), { clipPath: 'inset(0 0% 0 0)', duration: 1.05, ease: 'power3.inOut' }, 0.35)
          .to(q('.h1__a'), { color: '#dde3e3', duration: 1.3, ease: 'power1.inOut' }, 0.35)
          .to(q('.h1__b'), { clipPath: 'inset(0 0% 0 0)', duration: 1.05, ease: 'power3.inOut' }, 0.55)
          .to(q('.h1__b'), { keyframes: [{ color: '#f2b266', duration: 0.6 }, { color: '#e2d3b5', duration: 0.8 }], ease: 'power1.inOut' }, 0.55)
          .to(q('.hero__lede'), { autoAlpha: 1, y: 0, duration: 0.8 }, 0.95)
          // timbro «GENOVA · ANNI ’30»: cala, si imprime e lascia un'onda d'inchiostro
          .to(q('.hero__stamp'), { autoAlpha: 0.9, scale: 1, rotation: 0, duration: 0.24, ease: 'power4.in' }, 1.25)
          .fromTo('.hero__stamp .stamp__ripple', { opacity: 0.8, scale: 1 }, { opacity: 0, scale: 1.5, duration: 0.7, ease: 'power2.out' }, 1.49)
          .to('.hero__cam', { y: 5, duration: 0.08, ease: 'power2.out' }, 1.49)
          .to('.hero__cam', { y: 0, duration: 0.35, ease: 'power2.out' }, 1.57)
          // linea di rotta fissa: si traccia e accende le sette tappe
          .to(q('.route'), { autoAlpha: 1, duration: 0.5 }, 0.7)
          .to(q('.route__line'), { ...lineTo, duration: 1.3, ease: 'power2.inOut' }, 0.8)
          .to(q('.route li'), desk ? { autoAlpha: 1, x: 0, duration: 0.5, stagger: 0.12 } : { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.12 }, 0.95)
          .to(q('.hero__cgi, .hero__hud'), { autoAlpha: 1, duration: 0.8 }, 1.4)
          .to(q('.hero__hint'), { autoAlpha: 1, duration: 0.8 }, 1.8);
        offReveal = onReveal(() => { tl.play(); });
        // segnala al loading che gli stati iniziali sono pronti
        document.documentElement.dataset.heroArmed = '1';
        window.dispatchEvent(new Event('aco:armed'));
      });
    };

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
    }, el);
      armIntro();
    });
    return () => { cancel(); offReveal?.(); ctx?.revert(); intro?.revert(); document.documentElement.removeAttribute('data-hero-armed'); };
  }, []);

  return (
    <section id="partenza" data-section className="hero" ref={root} aria-labelledby="hero-title">
      <div className="hero__stage">
        <div className="hero__cam">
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
        </div>
        <div className="hero__grade hero__grade--cold" aria-hidden="true" />
        <div className="hero__grade hero__grade--warm" aria-hidden="true" />
        <div className="hero__fog hero__fog--a" aria-hidden="true" />
        <div className="hero__fog hero__fog--b" aria-hidden="true" />
        <div className="hero__dawn" aria-hidden="true" />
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
          <HeroStamp />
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
