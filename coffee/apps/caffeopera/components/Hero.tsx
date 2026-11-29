'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { useGsap, gsap } from '@/lib/useGsap';

const BEATS = [
  { n: 'I', t: 'Goccia sospesa', d: 'Una sola goccia di espresso, ferma nel cono di luce.', a: 0, b: 0.13 },
  { n: 'II', t: 'Espansione', d: 'La materia si apre, lentamente.', a: 0.13, b: 0.27 },
  { n: 'III', t: 'Forme scultoree', d: 'Il liquido diventa nastro, corona, scultura.', a: 0.27, b: 0.4 },
  { n: 'IV', t: 'Attraversamento', d: 'Lo sguardo entra nell’opera: crema, ambra, luce.', a: 0.4, b: 0.64 },
  { n: 'V', t: 'Ricomposizione', d: 'La materia si raccoglie e torna forma.', a: 0.64, b: 0.84 },
  { n: 'VI', t: 'L’opera originale', d: 'Sul piedistallo, la cialda Leonardo · Qualità Oro.', a: 0.84, b: 1.01 },
];

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const poster = useRef<HTMLImageElement>(null);
  const lastP = useRef(0);
  const [armed, setArmed] = useState(false);
  const setP = (p: number) => { lastP.current = p; seq.current?.setProgress(p); };

  // i 186 fotogrammi si caricano dopo il load (il poster resta l'elemento LCP), o subito al primo gesto
  useEffect(() => {
    let t = 0;
    const go = () => { setArmed(true); off(); };
    const evs = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'];
    const off = () => { evs.forEach((e) => window.removeEventListener(e, go)); window.clearTimeout(t); };
    evs.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
    const onLoad = () => { t = window.setTimeout(go, 1200); };
    if (document.readyState === 'complete') onLoad(); else window.addEventListener('load', onLoad, { once: true });
    return () => { off(); window.removeEventListener('load', onLoad); };
  }, []);

  useGsap(root, ({ reduce }, el) => {
    const q = gsap.utils.selector(el);
    const art = q('.art')[0] as HTMLElement;
    const lens = q('.lens')[0] as HTMLElement;
    // l'opera "appesa" alla parete: la scena è centrata nella cornice e in scala ridotta
    const framed = () => {
      const cs = getComputedStyle(art);
      const v = (n: string) => parseFloat(cs.getPropertyValue(n)) || 0;
      const cx = (v('--il') + (100 - v('--ir'))) / 2, cy = (v('--it') + (100 - v('--ib'))) / 2;
      // solo traslazione (niente scala: il canvas misura il proprio rettangolo e perderebbe risoluzione)
      return { xPercent: cx - 50, yPercent: cy - 50 };
    };
    gsap.set(lens, framed());
    if (reduce) {
      setP(0.33);
      gsap.set(q('.original'), { opacity: 1, y: 0 });
      return;
    }
    const proxy = { p: 0 };
    const ticks = q('.tick i');
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el,
        start: 'top top',
        end: '+=520%',
        pin: true,
        scrub: 0.45,
        anticipatePin: 1,
      },
    });
    // dolly-in: l'opera esce dalla cornice e riempie la sala
    tl.to(art, { '--it': '0%', '--ir': '0%', '--ib': '0%', '--il': '0%', duration: 1.4, ease: 'power1.inOut' }, 0)
      .to(lens, { xPercent: 0, yPercent: 0, duration: 1.4, ease: 'power1.inOut' }, 0)
      .to(q('.intro'), { yPercent: -18, opacity: 0, duration: 0.9, ease: 'power1.in' }, 0)
      .to(q('.walllabel, .hint'), { opacity: 0, duration: 0.5 }, 0)
      .to(q('.scrim'), { opacity: 1, duration: 0.8 }, 0.8)
      .to(q('.tick, .cgi-tag'), { opacity: 1, duration: 0.4 }, 1.1)
      .to(proxy, {
        p: 1,
        duration: 8.4,
        onUpdate: () => {
          setP(proxy.p);
          const i = BEATS.findIndex((b) => proxy.p >= b.a && proxy.p < b.b);
          ticks.forEach((t, k) => t.classList.toggle('on', k <= i));
        },
      }, 1.0);
    BEATS.forEach((b, i) => {
      const beat = q('.beat')[i];
      const tin = 1.0 + b.a * 8.4 + (i === 0 ? 0.25 : 0.05);
      const tout = 1.0 + b.b * 8.4 - 0.25;
      tl.fromTo(beat, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, tin);
      if (i < BEATS.length - 1) tl.to(beat, { opacity: 0, y: -18, duration: 0.25, ease: 'power1.in' }, tout);
    });
    tl.fromTo(q('.original'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 1.0 + 0.86 * 8.4)
      .to({}, { duration: 0.6 });
  }, [], { defer: false });

  return (
    <section id="ingresso" data-room="ingresso" className="hero" ref={root} aria-labelledby="h-ingresso">
      <div className="stage">
        <div className="art">
          <div className="lens">
          {armed && <ScrollSequence
            ref={seq}
            initial={lastP.current}
            className="seq"
            style={{ position: 'absolute', inset: 0 }}
            base="/seq/opera"
            fit="cover"
            concurrency={3}
            focus={[0.5, 0.55]}
            label="Sequenza CGI: una goccia di espresso sospesa in una sala di galleria si espande in una scultura liquida, la camera la attraversa e la materia si ricompone nella cialda Caffè OPERA Leonardo"
            onReady={() => { seq.current?.setProgress(lastP.current); requestAnimationFrame(() => requestAnimationFrame(() => poster.current?.setAttribute('data-hidden', 'true'))); }}
          />}
          <picture>
            <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/opera/mobile/poster-lq.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={poster} className="poster" src="/seq/opera/desktop/poster.webp" alt="" fetchPriority="high" decoding="async" width={1280} height={720} />
          </picture>
          </div>
          <div className="scrim" />
        </div>

        <div className="intro">
          <p className="eyebrow">Sala I · Ingresso</p>
          <h1 id="h-ingresso" className="display">
            L’arte del caffè
            <span className="sub">Più di un caffè, un’opera d’arte.</span>
          </h1>
          <p>Caffè OPERA, torrefazione artigianale. Una galleria in otto sale: scorri per entrare nell’opera.</p>
        </div>

        <div className="walllabel">
          <div className="label">
            <b>Scultura liquida</b>
            <i>Espresso in sospensione</i>, 2026<br />
            Sequenza CGI, 15 secondi
            <span className="cgi">Rappresentazione generata con IA</span>
          </div>
        </div>
        <p className="hint">Scorri</p>

        <div className="tick" aria-hidden="true">{BEATS.map((b) => <i key={b.n} />)}</div>
        <p className="cgi-tag" aria-hidden="true">CGI · rappresentazione</p>

        <div className="beats" aria-hidden="true">
          {BEATS.map((b) => (
            <div className="beat" key={b.n}>
              <div className="n">{b.n}.</div>
              <div className="t">{b.t}</div>
              <div className="d">{b.d}</div>
            </div>
          ))}
        </div>
        <ol className="sr-only">
          {BEATS.map((b) => <li key={b.n}>{b.t}: {b.d}</li>)}
        </ol>

        <figure className="original" style={{ margin: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={armed ? '/media/pod-leonardo.webp' : undefined} alt="Cialda Caffè OPERA miscela Leonardo, Qualità Oro (foto di prodotto ufficiale)" width={853} height={882} loading="lazy" decoding="async" />
          <figcaption className="label">
            <b>L’originale</b>
            Cialda ESE 44 mm · Miscela Leonardo, Qualità Oro<br />
            Fotografia di prodotto ufficiale
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
