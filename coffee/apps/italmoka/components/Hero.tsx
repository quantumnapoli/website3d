'use client';
// 01 — La scintilla: sequenza CGI pinnata (6 beat) pilotata dallo scroll.
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { BEATS } from '@/content/data';
import Embers from './Embers';

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const last = useRef(0);
  // la sequenza (148–178 fotogrammi) si monta dopo il load: non ritarda l'evento né il primo rendering
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const go = () => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) ric(() => setArmed(true), { timeout: 600 });
      else setTimeout(() => setArmed(true), 200);
    };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia(el);
    mm.add(
      { motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', small: '(max-width: 767px)' },
      (ctx) => {
        const { reduce, small } = ctx.conditions as { reduce: boolean; small: boolean };
        if (reduce) {
          last.current = 1;
          seq.current?.setProgress(1);
          el.classList.add('is-static');
          return;
        }
        const beats = gsap.utils.toArray<HTMLElement>('.beat', el);
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: small ? '+=330%' : '+=430%',
            pin: true,
            scrub: 0.35,
            onUpdate: (s) => { last.current = s.progress; seq.current?.setProgress(s.progress); },
          },
        });
        // intro: titolo che si spegne nel buio
        tl.to('.hero__intro', { opacity: 0, y: -40, duration: 0.06 }, 0.025);
        tl.to('.hero__cue', { opacity: 0, duration: 0.04 }, 0);
        // beat
        BEATS.forEach((b, i) => {
          if (i === 0) return; // il primo beat vive nel titolo, nel buio
          const next = BEATS[i + 1]?.at ?? 1.02;
          const node = beats[i - 1];
          if (!node) return;
          tl.fromTo(node, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.035, ease: 'power2.out' }, b.at + 0.005);
          if (i < BEATS.length - 1) tl.to(node, { opacity: 0, y: -20, duration: 0.03, ease: 'power1.in' }, next - 0.035);
        });
        // respiro del fuoco: il bagliore cresce verso il prodotto
        tl.fromTo('.hero__bloom', { opacity: 0 }, { opacity: 0.85, duration: 0.3 }, 0.66);
        tl.fromTo('.hero__meter i', { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
        tl.fromTo('.hero__outro', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.05 }, 0.88);
        // dissolvenza attraverso il nero verso il capitolo della legna
        tl.fromTo('.hero__fade', { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.965);
        tl.to(['.hero__outro', '.beat'], { opacity: 0, duration: 0.03 }, 0.97);
      },
    );
    return () => mm.revert();
  }), []);


  // INGRESSO — dopo il loading: la luce dell'inondazione si ritira e il titolo si accende dalla brace, parola per
  // parola (da sinistra a destra, come la miccia); le braci salgono, la fotografia si assesta (push-out), poi la
  // nav e infine la fiamma del menu. Solo transform/opacity/colore: nessun layout. Gli elementi pilotati dallo
  // scrub (.hero__intro, .hero__cue, .hero__meter i) non vengono toccati: si animano i figli o i wrapper interni.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const el = root.current!;
    let off = () => {};
    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>('.hw', el);
      gsap.set('.hero__stage', { scale: 1.14, transformOrigin: '50% 55%' });
      gsap.set('.hero__heat', { opacity: 0, scale: 0.6 });
      gsap.set('.hero__embers', { opacity: 0 });
      // le parole del titolo restano «dipinte» (LCP precoce): partono da un colore quasi nero, mai da opacity 0
      const finals = words.map((w) => getComputedStyle(w).color);
      gsap.set(words, { color: '#140c07', textShadow: '0 0 0px rgba(255,106,26,0)', y: 36 });
      gsap.set('.hero__intro .label, .hero__sub, .hero__first, .hero__cue-in', { opacity: 0, y: 14 });
      gsap.set('.hero__meter', { opacity: 0 });
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
      tl.to('.hero__stage', { scale: 1, duration: 2.2, ease: 'power3.out' }, 0)
        .to('.hero__embers', { opacity: 1, duration: 1.4, ease: 'power1.out' }, 0.2)
        .to('.hero__heat', { opacity: 1, scale: 1, duration: 0.7, ease: 'power2.out' }, 0.2)
        .to('.hero__heat', { opacity: 0, scale: 1.5, duration: 1.5, ease: 'power2.out' }, 0.9)
        .to('.hero__intro .label', { opacity: 1, y: 0, duration: 1, ease: 'power2.out' }, 0.85)
        // le parole si accendono dalla brace: dal buio alla brace incandescente (con alone), poi si raffreddano
        .to(words, { y: 0, duration: 1.3, ease: 'expo.out', stagger: 0.2 }, 0.3)
        .to(words, { color: '#ff6a1a', textShadow: '0 0 90px rgba(255,106,26,0.95)', duration: 0.3, ease: 'power1.out', stagger: 0.2 }, 0.3)
        .to(words, { color: (i: number) => finals[i], textShadow: '0 0 60px rgba(255,106,26,0.25)', duration: 1.4, ease: 'power2.out', stagger: 0.2, clearProps: 'color,textShadow' }, 0.6)
        .to('.hero__sub', { opacity: 1, y: 0, duration: 1, ease: 'power2.out' }, 1.0)
        .to('.hero__first', { opacity: 1, y: 0, duration: 1, ease: 'power2.out' }, 1.2)
        .to('.hero__cue-in', { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 1.4)
        .to('.hero__meter', { opacity: 1, duration: 0.8, ease: 'none' }, 1.4);
      off = onReveal(() => tl.play());
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  return (
    <section id="brace" ref={root} className="hero" aria-labelledby="hero-title">
      <div className="hero__stage">
        <picture className="hero__poster" aria-hidden="true">
          <source media="(max-width: 767px)" srcSet="/seq/fire/mobile/poster.webp" />
          <img src="/seq/fire/desktop/poster.webp" data-sequence-poster="" alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
        </picture>
        {armed && (
        <ScrollSequence
          ref={seq}
          initial={last.current}
          className="hero__seq"
          base="/seq/fire"
          fit="cover"
          focus={[0.5, 0.5]}
          label="Sequenza CGI: nel buio si accende una scintilla, le braci illuminano i chicchi verdi, la tostatura li scurisce e una tazzina di espresso emerge dalla luce."
        />
        )}
        <div className="hero__bloom" aria-hidden="true" />
        <div className="hero__vignette" aria-hidden="true" />
        <div className="hero__fade" aria-hidden="true" />
        <div className="hero__heat" aria-hidden="true" />
        <Embers density={0.6} className="hero__embers" rush />
      </div>

      <div className="hero__intro">
        <p className="label">Italmoka · Napoli · dagli anni Venti</p>
        <h1 id="hero-title" className="hero__title">
          <span className="hw">Nato</span> <em className="hw">dal</em> <span className="hw">fuoco</span>
        </h1>
        <p className="hero__sub">Caffè napoletano tostato a legna</p>
        <p className="hero__first">
          <span className="beat__k">{BEATS[0].k}</span> {BEATS[0].t}
        </p>
      </div>

      <ol className="hero__beats" aria-label="I sei momenti della sequenza">
        {BEATS.slice(1).map((b) => (
          <li key={b.k} className="beat">
            <span className="beat__k">{b.k}</span>
            <span className="beat__t">{b.t}</span>
          </li>
        ))}
      </ol>

      <div className="hero__outro">
        <p>
          Dagli anni Venti, a Napoli, il chicco di Italmoka passa per la fiamma della legna.
        </p>
      </div>

      <p className="hero__cue" aria-hidden="true">
        <span className="hero__cue-in">
          <span>Scorri per accendere</span>
          <i className="hero__cue-line" />
        </span>
      </p>
      <div className="hero__meter" aria-hidden="true">
        <i />
      </div>
      <p className="cgi-tag">CGI · rappresentazione cinematografica</p>
    </section>
  );
}
