'use client';
import { useEffect, useRef } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { BEATS, SHOP } from '@/lib/data';

// inizio di ciascun beat sul progresso della sequenza (video 15 s: A 0–5, B 5–10, C 10–15)
const BEAT_AT = [0, 0.12, 0.36, 0.53, 0.68, 0.85];
const SEQ_START = 0.1; // prima il titolo esplode e sparisce, solo dopo parte la goccia
const SEQ_END = 0.88; // fine dei fotogrammi; il resto è compositing
const seqAt = (p: number) => SEQ_START + p * (SEQ_END - SEQ_START); // progresso della sequenza → tempo sulla timeline

// .ch è pilotato dallo scroll (esplosione); .ch__i è l'involucro interno animato dall'ingresso: nessun conflitto
// larghezza di ogni lettera in Anton (em, misurata): il riquadro non dipende dal font, quindi nessuno spostamento quando Anton sostituisce il fallback
const ADV: Record<string, number> = { N: 0.4881, A: 0.4754, P: 0.4622, O: 0.4764, L: 0.3875, I: 0.2166, E: 0.4017, R: 0.4666, G: 0.4749, Y: 0.4363 };
const split = (w: string) => w.split('').map((c, i) => <span className="ch" key={i} style={{ width: `${ADV[c.toUpperCase()] ?? 0.47}em` }}><span className="ch__i">{c}</span></span>);

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const ticks = [...el.querySelectorAll<HTMLElement>('.ticks li')];
    let active = -1;
    const setBeat = (p: number) => {
      let i = 0;
      for (let k = 0; k < BEAT_AT.length; k++) if (p >= BEAT_AT[k]) i = k;
      if (i !== active) { active = i; ticks.forEach((t, k) => t.setAttribute('data-on', String(k === i))); }
    };

    if (prefersReducedMotion()) {
      // reduced-motion: niente pin, resta il primo fotogramma (la goccia) sotto il titolo leggibile
      seq.current?.setProgress(0);
      setBeat(0);
      return;
    }


    // ---------- ingresso: parte quando la lama del loading comincia a scoprire la hero ----------
    // Stati iniziali con GSAP (senza JS la pagina resta leggibile); proprietà diverse da quelle dello scrub
    // (.ch__i, .row, wrapper interni): lo scroll della hero resta identico. Solo transform/opacity/clip-path/colore.
    let offReveal = () => {};
    const introCtx = gsap.context(() => {
      if (location.hash) return; // deep link: nessun loading lungo, nessun ingresso
      const letters = '.hero__title .ch__i';
      gsap.set(letters, { x: () => gsap.utils.random(-30, 30) + 'vw', y: () => gsap.utils.random(-42, 42) + 'vh', rotation: () => gsap.utils.random(-80, 80), scale: () => gsap.utils.random(0.35, 2.3), autoAlpha: 0 });
      gsap.set('.hero__title .row:not(.row--r) .ch__i', { color: '#d51422' });
      gsap.set('.hero__title .row', { skewX: -10 });
      gsap.set('.hero__media', { scale: 1.2, transformOrigin: '50% 56%' });
      gsap.set('.hero__top', { y: -46, autoAlpha: 0 });
      gsap.set('.hero__cgi', { x: 26, autoAlpha: 0 });
      gsap.set('.hero__intro-i', { y: 30, clipPath: 'inset(0 0 100% 0)' });
      gsap.set('.ticks li', { x: 44, autoAlpha: 0 });
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'expo.out' },
        onComplete: () => { gsap.set(['.hero__media', '.hero__title .row', letters, '.hero__top', '.hero__cgi', '.hero__intro-i', '.ticks li'], { clearProps: 'all' }); },
      });
      // la scena si assesta: il vortice arretra dal push-in
      tl.to('.hero__media', { scale: 1, duration: 1.9 }, 0)
        // il titolo si assembla: le lettere tornano a posto da ogni parte, NAPOLI raffredda da rosso Moreno a bianco
        .to('.hero__title .row:not(.row--r) .ch__i', { x: 0, y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.95, stagger: { amount: 0.38, from: 'random' } }, 0.02)
        .to('.hero__title .row--r .ch__i', { x: 0, y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.95, stagger: { amount: 0.38, from: 'random' } }, 0.2)
        .to('.hero__title .row', { skewX: 0, duration: 0.7, stagger: 0.1 }, 0.5)
        .to('.hero__title .row:not(.row--r) .ch__i', { color: '#ffffff', duration: 0.5, ease: 'power2.out', stagger: { amount: 0.3, from: 'start' } }, 0.6)
        .to('.hero__top', { y: 0, autoAlpha: 1, duration: 0.8 }, 0.7)
        .to('.hero__cgi', { x: 0, autoAlpha: 1, duration: 0.8 }, 0.85)
        .to('.hero__intro-i', { y: 0, clipPath: 'inset(0 0 -12% 0)', duration: 0.9 }, 0.95)
        .to('.ticks li', { x: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06 }, 1.0);
      offReveal = onReveal(() => tl.play());
    }, el);

    // setup in un task separato: la hydration resta breve (TBT)
    let ctx: gsap.Context | null = null;
    const timer = window.setTimeout(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desk: '(min-width: 761px)', mob: '(max-width: 760px)' }, (c) => {
        const mob = !!c.conditions?.mob;
        const proxy = { f: 0 };
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: mob ? '+=590%' : '+=680%', // allungato del tratto del titolo: la sequenza conserva la stessa corsa di prima
            pin: true,
            scrub: 0.35,
            refreshPriority: 3,
            anticipatePin: 1,
          },
        });
        // la goccia resta ferma sul primo fotogramma finché il titolo non è sparito del tutto
        tl.to(proxy, {
          f: 1, duration: SEQ_END - SEQ_START,
          onUpdate: () => { seq.current?.setProgress(proxy.f); setBeat(proxy.f); },
        }, SEQ_START);

        // titolo: le lettere esplodono con il primo impulso di scroll e sono via entro SEQ_START
        tl.to('.hero__title .ch', {
          x: () => gsap.utils.random(-45, 45) + 'vw',
          y: () => gsap.utils.random(-70, 70) + 'vh',
          rotation: () => gsap.utils.random(-70, 70),
          scale: () => gsap.utils.random(0.3, 2.6),
          autoAlpha: 0,
          ease: 'power4.in',
          duration: 0.07,
          stagger: { each: 0.0022, from: 'random' },
        }, 0.004);
        tl.to('.hero__intro', { autoAlpha: 0, y: -30, duration: 0.04 }, 0);

        // didascalie dei 6 beat
        const beats = gsap.utils.toArray<HTMLElement>('.beat');
        beats.forEach((b, i) => {
          const s = seqAt(BEAT_AT[i]);
          const e = i < beats.length - 1 ? seqAt(BEAT_AT[i + 1]) : 0.9;
          tl.fromTo(b, { autoAlpha: 0, yPercent: 70, skewY: 9 }, { autoAlpha: 1, yPercent: 0, skewY: 0, duration: 0.03, ease: 'expo.out' }, s);
          tl.to(b, { autoAlpha: 0, yPercent: -60, skewY: -6, duration: 0.025, ease: 'power4.in' }, e - 0.03);
        });

        // compositing finale: il packshot ufficiale sopra l'ultimo fotogramma CGI
        tl.to('.hero__dim', { opacity: 0.84, duration: 0.04 }, 0.885);
        tl.set('.hero__slab', { visibility: 'visible' }, 0.914);
        tl.to('.hero__slab', { clipPath: mob ? 'polygon(100% 18%, 100% 68%, 0 108%, 0 58%)' : 'polygon(62% 0, 84% 0, 60% 100%, 38% 100%)', duration: 0.05, ease: 'expo.out' }, 0.915);
        tl.fromTo('.hero__pack', { autoAlpha: 0, y: 140, scale: 0.86, rotate: -4 }, { autoAlpha: 1, y: 0, scale: 1, rotate: 0, duration: 0.06, ease: 'expo.out' }, 0.925);
        tl.fromTo('.hero__packinfo', { autoAlpha: 0, x: -60 }, { autoAlpha: 1, x: 0, duration: 0.05, ease: 'expo.out' }, 0.95);
        tl.to({}, { duration: 0.03 }, 0.98);
      });
    }, el); }, 0);
    return () => { clearTimeout(timer); offReveal(); introCtx.revert(); ctx?.revert(); };
  }, []);

  return (
    <section id="top" className="hero" data-section ref={root} aria-label="Napoli Energy: la sequenza">
      <div className="hero__media">
        <picture className="hero__poster">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/hero/mobile/poster.webp" width={720} height={1280} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/seq/hero/desktop/poster.webp" width={1280} height={720} alt="" fetchPriority="high" decoding="async" />
        </picture>
        <ScrollSequence
          ref={seq}
          className="hero__seq"
          base="/seq/hero"
          fit="cover"
          focus={[0.5, 0.55]}
          label="Sequenza CGI: una goccia di espresso cade nel buio, genera un'onda, poi un vortice che prende la forma del Vesuvio; la camera attraversa il caffè e appare la latta Top Espresso di Caffè Moreno."
        />
        <div className="hero__scrim" />
        <div className="hero__dim" />
        <div className="hero__slab" aria-hidden="true" />
      </div>

      <div className="hero__top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero__logo" src="/brand/logo-moreno.webp" width={640} height={236} alt="Caffè Moreno" />
      </div>
      <span className="hero__cgi tag-cgi">CGI · rappresentazione</span>

      <h1 className="hero__title display">
        <span className="sr-only">Caffè Moreno — Napoli Energy</span>
        <span className="row" aria-hidden="true">{split('Napoli')}</span>
        <span className="row row--r" aria-hidden="true">{split('Energy')}</span>
      </h1>

      <p className="hero__intro">
        <span className="hero__intro-i">
          Il movimento del caffè racconta l’energia di Napoli. <b>Da Casoria, dagli anni ’60.</b>
          <span className="hero__hint" aria-hidden="true"><i /> scorri</span>
        </span>
      </p>

      <div className="beats" aria-hidden="true">
        {BEATS.map((b) => (
          <div className="beat" key={b.n}>
            <span className="kicker beat__n">{b.n} / 06</span>
            <span className="beat__t display">{b.t}</span>
            <span className="beat__s">{b.s}</span>
          </div>
        ))}
      </div>
      <ol className="ticks" aria-label="Beat della sequenza">
        {BEATS.map((b) => (
          <li key={b.n} data-on={b.n === '01'}><span>{b.n}</span><i /></li>
        ))}
      </ol>

      <div className="hero__pack">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/products/top-espresso.webp" width={529} height={760} alt="Latta Caffè Moreno Top Espresso, 3 kg — foto prodotto ufficiale" />
      </div>
      <div className="hero__packinfo">
        <span className="kicker">Foto prodotto ufficiale · Linea Bar</span>
        <p className="display">Top Espresso</p>
        <p>Latta in banda stagnata da 3 kg. Il vero espresso napoletano.</p>
        <a className="btn btn--red" href="#catalogo">Tutte le miscele <span className="arrow">↘</span></a>{' '}
        <a className="btn btn--ghost" href={SHOP} target="_blank" rel="noopener">Shop <span className="arrow">↗</span></a>
      </div>
    </section>
  );
}
