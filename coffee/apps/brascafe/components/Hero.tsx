'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget } from '@lab/kit/motion';
import { BEATS, url } from '@/lib/content';

const SEQ = '/seq/filiera';
// il fotogramma finale (espresso) viene raggiunto all'88% del pin; poi resta fermo mentre entra il marchio
const SEQ_END = 0.88;

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const poster = useRef<HTMLPictureElement>(null);
  const lastP = useRef(0);
  // la sequenza si monta dopo il load (il poster resta l'elemento LCP): meno lavoro sul main thread all'avvio
  const [seqOn, setSeqOn] = useState(false);
  useEffect(() => {
    const go = () => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) ric(() => setSeqOn(true), { timeout: 1200 }); else window.setTimeout(() => setSeqOn(true), 300);
    };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();

    // il pin si costruisce in un task separato dopo l'idratazione (meno blocco del main thread all'avvio)
    const build = () => mm.add(
      { motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', small: '(max-width: 767px)' },
      (ctx) => {
        const { reduce, small } = ctx.conditions as { reduce: boolean; small: boolean };
        if (reduce) {
          lastP.current = 1;
          seq.current?.setProgress(1);
          return;
        }
        const beats = q<HTMLElement>('.beat');
        const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
        // intro: titolo e sottotitolo si dissolvono come nebbia
        tl.to(q('.hero-intro'), { autoAlpha: 0, y: -60, filter: 'blur(6px)', duration: 0.055, ease: 'power2.in' }, 0.012);
        tl.to(q('.scroll-cue'), { autoAlpha: 0, duration: 0.03 }, 0.02);
        beats.forEach((b, i) => {
          const at = i === 0 ? 0.075 : BEATS[i].at * SEQ_END;
          const next = (i < BEATS.length - 1 ? BEATS[i + 1].at * SEQ_END : 0.93);
          tl.fromTo(b, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.035, ease: 'power2.out' }, at);
          tl.fromTo(b.querySelector('.beat-note'), { autoAlpha: 0, x: -18 }, { autoAlpha: 1, x: 0, duration: 0.03 }, at + 0.012);
          if (i < BEATS.length - 1) tl.to(b, { autoAlpha: 0, y: -30, duration: 0.03, ease: 'power2.in' }, next - 0.03);
          else tl.to(b, { autoAlpha: 0, y: -20, duration: 0.03 }, next - 0.02);
        });
        // anello del beat
        tl.fromTo(q('.beat-meter i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: SEQ_END }, 0);
        // calore: la luce passa dall'alba al fuoco della tostatura
        tl.fromTo(q('.hero-grade'), { opacity: 0.0 }, { opacity: 1, duration: 0.2 }, 0.5 * SEQ_END);
        tl.to(q('.hero-grade'), { opacity: 0.25, duration: 0.12 }, 0.78 * SEQ_END);
        // finale: il fotogramma si raccoglie in un seme, entra il marchio
        tl.to(q('.hero-frame'), { clipPath: small ? 'inset(11% 8% 42% 8% round 48% 48% 48% 48% / 40% 40% 40% 40%)' : 'inset(11% 50% 11% 9% round 50% 50% 50% 50% / 46% 46% 46% 46%)', duration: 0.09, ease: 'power2.inOut' }, 0.9);
        tl.fromTo(q('.hero-sign'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, 0.93);
        tl.set({}, {}, 1);

        const st = ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: small ? '+=380%' : '+=460%',
          pin: true,
          scrub: 0.4,
          animation: tl,
          onUpdate: (self) => { lastP.current = Math.min(1, self.progress / SEQ_END); seq.current?.setProgress(lastP.current); },
        });
        return () => st.kill();
      },
    );
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const run = () => { build(); ScrollTrigger.refresh(); }; // i pochi trigger già creati ricalcolano la posizione col pin
    const id = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 300 }) : window.setTimeout(run, 30);
    return () => { if (w.cancelIdleCallback) w.cancelIdleCallback(id); else window.clearTimeout(id); mm.revert(); };
  }, []);

  return (
    <section id="pianta" ref={root} className="hero" aria-label="Pianta — dalla natura all’espresso">
      <div className="hero-frame">
        {seqOn && <ScrollSequence
          ref={seq}
          initial={lastP.current}
          className="hero-seq"
          style={{ position: 'absolute', inset: 0 }}
          base={SEQ}
          fit="cover"
          focus={[0.5, 0.5]}
          label="Sequenza CGI: alba su una piantagione di caffè, una pianta, la ciliegia, il chicco, la tostatura, l’espresso"
          onReady={() => poster.current?.setAttribute('data-hidden', 'true')}
        />}
        <picture ref={poster} className="hero-poster">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet={`${SEQ}/mobile/poster.webp`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${SEQ}/desktop/poster.webp`} alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
        </picture>
        <div className="hero-grade" aria-hidden="true" />
        <div className="hero-vignette" aria-hidden="true" />
      </div>

      <p className="cgi-tag"><span>CGI</span> rappresentazione della filiera del caffè · non sono piantagioni né impianti BrasCafè</p>

      <div className="hero-intro">
        <p className="kicker">BrasCafè · Napoli · dal 1936</p>
        <h1>
          <span className="l1">Dalla natura</span>
          <span className="l2"><em>all’</em>espresso</span>
        </h1>
        <p className="lede">Il viaggio di un chicco, dalla pianta alla tazzina. E il punto preciso in cui una torrefazione familiare di Napoli lo prende in mano.</p>
      </div>

      <ol className="beats" aria-label="Le sei tappe della sequenza">
        {BEATS.map((b) => (
          <li key={b.n} className="beat">
            <p className="beat-n">{b.n} <span>/ 06</span></p>
            <h2 className="beat-title">{b.title}</h2>
            <p className="beat-body">{b.body}</p>
            <p className="beat-note">{b.note}</p>
          </li>
        ))}
      </ol>

      <div className="beat-meter" aria-hidden="true"><i /></div>

      <div className="hero-sign">
        <p className="kicker">Fin qui, la natura.</p>
        <p className="sign-line">Da qui, <strong>BrasCafè</strong>: il verde importato, selezionato e tostato a Napoli.</p>
        <div className="sign-ctas">
          <a className="btn btn-solid" href="#ciliegia" onClick={(e) => { e.preventDefault(); scrollToTarget('#ciliegia'); }}>Segui il sentiero</a>
          <a className="btn btn-ghost" href={url('/catalogo/')} target="_blank" rel="noopener">Lo shop ufficiale ↗</a>
        </div>
      </div>

      <p className="scroll-cue" aria-hidden="true"><span>Scorri</span><i /></p>
    </section>
  );
}
