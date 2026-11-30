'use client';
import { useEffect, useRef } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { SplitText } from 'gsap/SplitText';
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
    const scrollIn = q('.hero__scroll-in')[0] as HTMLElement;
    const logo = q('.hero__logo')[0] as HTMLElement;
    const h1 = q('h1')[0] as HTMLElement;
    const sub = q('.hero__sub')[0] as HTMLElement;
    const hud = q('.hero__hud')[0] as HTMLElement;
    const cgi = q('.hero__cgi')[0] as HTMLElement;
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

    gsap.registerPlugin(SplitText);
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

      // ——— INGRESSO (parte da onReveal, a iride del loading aperta) ———
      // Il linguaggio è quello del loading: il tempo che torna al presente. Il titolo si compone dal centro verso
      // l'esterno (come l'iride si apre), il logo si «sviluppa» a tendina, il sottotitolo si apre dal centro, la
      // scena si assesta (push-in) e passa dalla seppia al colore. Solo transform / opacity / clip-path / filter.
      let split: SplitText | null = null;
      let ent: gsap.core.Timeline | null = null;
      let cancelled = false;
      const SEPIA = '#8a6a49';
      const prep = () => {
        if (split || cancelled) return;
        split = SplitText.create(h1, { type: 'chars,words', charsClass: 'ch', wordsClass: 'wd' });
        const chars = split.chars as HTMLElement[];
        const finals = chars.map((c) => getComputedStyle(c).color);
        gsap.set(chars, { autoAlpha: 0, yPercent: 32, color: SEPIA });
        gsap.set(h1, { autoAlpha: 1 });
        gsap.set(stage, { scale: 1.1, transformOrigin: '50% 50%', filter: 'sepia(.9) brightness(.55) saturate(.8)' });
        gsap.set(logo, { clipPath: 'inset(0 0 100% 0)', y: 12 });
        gsap.set(sub, { clipPath: 'inset(0 50% 0 50%)', autoAlpha: 0 });
        gsap.set(scrollIn, { autoAlpha: 0, y: 10 });
        gsap.set([hud, cgi], { autoAlpha: 0, y: 12 });
        ent = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
        ent.to(stage, { scale: 1, filter: 'sepia(0) brightness(1) saturate(1)', duration: 1.9, ease: 'power2.out', clearProps: 'transform,filter' }, 0)
          .to(logo, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.95, ease: 'power3.inOut', clearProps: 'clipPath,transform' }, 0.05)
          .to(chars, { autoAlpha: 1, yPercent: 0, duration: 0.9, stagger: { amount: 0.85, from: 'center' }, clearProps: 'yPercent,transform' }, 0.12)
          .to(chars, { color: (i: number) => finals[i], duration: 1.1, ease: 'power1.inOut', stagger: { amount: 0.85, from: 'center' }, clearProps: 'color' }, 0.3)
          .to(sub, { clipPath: 'inset(0 0% 0 0%)', autoAlpha: 1, duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 1.0)
          .to(scrollIn, { autoAlpha: 1, y: 0, duration: 0.8, clearProps: 'transform' }, 1.35)
          .to([hud, cgi], { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12, clearProps: 'transform' }, 1.2);
      };
      gsap.set(h1, { autoAlpha: 0 }); // finché i font non sono pronti il titolo non si vede (l'overlay lo copre comunque)
      document.fonts.ready.then(prep);
      const offReveal = onReveal(() => { prep(); ent?.play(); });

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
      return () => { cancelled = true; offReveal(); ent?.kill(); split?.revert(); };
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

      <div className="hero__scroll" aria-hidden="true"><span className="hero__scroll-in">Scorri nel tempo</span></div>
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
