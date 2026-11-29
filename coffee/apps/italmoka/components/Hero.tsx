'use client';
// 01 — La scintilla: sequenza CGI pinnata (6 beat) pilotata dallo scroll.
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion, prefersReducedMotion } from '@lab/kit/motion';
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

  return (
    <section id="brace" ref={root} className="hero" aria-labelledby="hero-title">
      <div className="hero__stage">
        <picture className="hero__poster" aria-hidden="true">
          <source media="(max-width: 767px)" srcSet="/seq/fire/mobile/poster.webp" />
          <img src="/seq/fire/desktop/poster.webp" alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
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
        <Embers density={0.6} className="hero__embers" />
      </div>

      <div className="hero__intro">
        <p className="label">Italmoka · Napoli · dagli anni Venti</p>
        <h1 id="hero-title" className="hero__title">
          Nato <em>dal</em> fuoco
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
        <span>Scorri per accendere</span>
      </p>
      <div className="hero__meter" aria-hidden="true">
        <i />
      </div>
      <p className="cgi-tag">CGI · rappresentazione cinematografica</p>
    </section>
  );
}
