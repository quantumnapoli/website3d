'use client';
import { useEffect, useRef } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { BEATS } from './data';

// soglie dei 6 beat sul progresso del pin (allineate ai 3 clip MAGI-2 da 5 s: A 0–.33, B .33–.66, C .66–1)
const EDGES = [0, 0.1, 0.22, 0.4, 0.58, 0.8, 1.01];
const SEQ_END = 0.9; // ultimo 10% del pin: fotogramma finale fermo + compositing packshot ufficiale
const DUR = 15;

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const beats = q('.beat') as HTMLElement[];
    const title = q('.hero__title')[0] as HTMLElement;
    const era = q('.hero__era')[0] as HTMLElement;
    const fill = q('.hero__fill')[0] as HTMLElement;
    const tc = q('.hero__tc')[0] as HTMLElement;
    const stage = q('.hero__stage')[0] as HTMLElement;
    const fin = q('.hero__final')[0] as HTMLElement;
    const scrollHint = q('.hero__scroll')[0] as HTMLElement;
    let current = -1;

    const show = (i: number) => {
      if (i === current) return;
      const prev = beats[current];
      current = i;
      if (prev) gsap.to(prev, { autoAlpha: 0, y: -18, duration: 0.45, ease: 'power2.in', overwrite: true });
      if (beats[i]) gsap.fromTo(beats[i], { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: prev ? 0.2 : 0, overwrite: true });
      era.textContent = BEATS[i]?.era ?? '';
      gsap.fromTo(era, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', overwrite: true });
      el.dataset.beat = String(i + 1);
    };

    const update = (p: number) => {
      seq.current?.setProgress(Math.min(1, p / SEQ_END));
      let b = 0;
      for (let i = 0; i < 6; i++) if (p >= EDGES[i]) b = i;
      show(p < 0.045 ? -1 : b);
      if (p < 0.045 && current !== -1) current = -1;
      gsap.set(title, { opacity: Math.max(0, 1 - p / 0.06), y: -p * 600 });
      gsap.set(scrollHint, { opacity: Math.max(0, 1 - p / 0.03) });
      gsap.set(fill, { scaleX: p });
      const iris = gsap.utils.clamp(0, 1, (p - 0.9) / 0.1);
      // iris-out da cinema muto che si chiude sul prodotto attuale
      stage.style.clipPath = iris > 0 ? `circle(${(78 - iris * 44).toFixed(2)}% at 50% 56%)` : '';
      gsap.set(fin, { opacity: gsap.utils.clamp(0, 1, (p - 0.84) / 0.06) });
      const s = Math.min(DUR, (p / SEQ_END) * DUR);
      tc.textContent = `BEAT ${String(Math.max(1, b + 1)).padStart(2, '0')}/06 · ${s.toFixed(1).padStart(4, '0')}s / ${DUR}s`;
    };

    const mm = gsap.matchMedia();
    mm.add({ reduce: '(prefers-reduced-motion: reduce)', ok: '(prefers-reduced-motion: no-preference)' }, (c) => {
      if (c.conditions?.reduce) {
        // nessun pin: fotogramma significativo (bar storico) e ultimo beat leggibile
        seq.current?.setProgress(0.5);
        beats.forEach((b) => gsap.set(b, { autoAlpha: 0 }));
        gsap.set(beats[2], { autoAlpha: 1 });
        era.textContent = '1892';
        return;
      }
      update(0);
      // un trigger "fantasma" fa avanzare i fotogrammi anche oltre l'inizio per il test di scroll
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: () => '+=' + Math.round(window.innerHeight * (window.innerWidth < 768 ? 3.6 : 4.4)),
        pin: true,
        scrub: 0.4,
        anticipatePin: 1,
        refreshPriority: 3,
        onUpdate: (self) => update(self.progress),
        onRefresh: (self) => update(self.progress),
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="prologo" ref={root} className="hero grain" data-tone="dark" data-theme="dark" aria-labelledby="hero-title">
      <div className="hero__stage">
        <picture className="hero__poster">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/hero/mobile/poster.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/seq/hero/desktop/poster.webp" alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
        </picture>
        <ScrollSequence
          ref={seq}
          className="hero__seq"
          base="/seq/hero"
          fit="cover"
          focus={[0.5, 0.5]}
          label="Sequenza CGI: un orologio antico, un bar napoletano di fine Ottocento ricostruito, la torrefazione di oggi e i prodotti Kenon"
        />
      </div>
      <div className="hero__shade" />

      <div className="hero__iris" aria-hidden="true" />
      <p className="hero__final cgi-note" aria-hidden="true">Karamell 100% Arabica · Linea Bar 1 Kg — packaging ricostruito in CGI dalle foto ufficiali</p>

      <div className="hero__title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero__logo" src="/media/logo-gold.webp" alt="Caffè Kenon · Inimitabile" width={900} height={416} />
        <h1 id="hero-title">
          Il tempo <em>di un caffè</em>,<br />dal 1892.
        </h1>
        <p className="hero__sub">The Time Machine · Napoli → Arzano</p>
      </div>

      <div className="hero__era numerals" aria-hidden="true" />

      <div className="hero__beats" aria-live="polite">
        {BEATS.map((b) => (
          <div key={b.n} className="beat">
            <div className="beat__n">{b.n}</div>
            <h2 className="beat__title">{b.title}</h2>
            <p className="beat__text">{b.text}</p>
          </div>
        ))}
      </div>

      <div className="hero__scroll" aria-hidden="true">Scorri nel tempo</div>
      <p className="hero__cgi cgi-note">CGI · rappresentazione generata con AI</p>
      <div className="hero__hud" aria-hidden="true">
        <div className="hero__track">
          <div className="hero__fill" />
          {EDGES.slice(1, 6).map((e) => (
            <i key={e} style={{ left: `${(e / SEQ_END) * 100 > 100 ? 100 : e * 100}%` }} />
          ))}
        </div>
        <div className="hero__tc">BEAT 01/06 · 00.0s / 15s</div>
      </div>
    </section>
  );
}
