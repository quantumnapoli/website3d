'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { BEATS, SHOP } from '@/lib/content';

// Rettangolo del sacchetto nell'ultimo fotogramma reale della sequenza (coordinate normalizzate del fotogramma),
// misurato su desktop/mobile: il packshot ufficiale viene composto esattamente sopra.
const PACK = {
  desktop: { x: 0.3496, y: 0.0708, w: 0.2962, h: 0.7932 },
  mobile: { x: 0.2273, y: 0.3056, w: 0.5503, h: 0.4664 },
};

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const pack = useRef<HTMLDivElement>(null);
  const prog = useRef(0);
  // il canvas della sequenza si monta a riposo: il poster (LCP) resta subito visibile
  const [seqOn, setSeqOn] = useState(false);
  useEffect(() => {
    const go = () => setSeqOn(true);
    const id = 'requestIdleCallback' in window ? window.requestIdleCallback(go, { timeout: 900 }) : setTimeout(go, 300);
    return () => { if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(id as number); clearTimeout(id as number); };
  }, []);

  useEffect(() => {
    initMotion();
    // i pin sono creati dall'alto in basso e tutte le immagini hanno dimensioni esplicite: il refresh automatico al
    // "load" (che arriva tardi, dopo i fotogrammi) è superfluo e costoso; resta su resize/visibilità
    ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => ScrollTrigger.refresh());
    const el = root.current!;
    const reduce = prefersReducedMotion();

    // compositing: posiziona il packshot ufficiale sopra il sacchetto dell'ultimo fotogramma
    const place = () => {
      const fs = seq.current?.get();
      const m = fs?.manifest;
      const p = pack.current;
      if (!m || !p) return;
      const r = PACK[fs!.variant] ?? PACK.desktop;
      if (!r.w) return;
      const cw = el.clientWidth, ch = el.clientHeight;
      const s = Math.max(cw / m.width, ch / m.height);
      const dx = (cw - m.width * s) / 2, dy = (ch - m.height * s) / 2;
      p.style.left = `${dx + r.x * m.width * s}px`;
      p.style.top = `${dy + r.y * m.height * s}px`;
      p.style.width = `${r.w * m.width * s}px`;
      p.style.height = `${r.h * m.height * s}px`;
    };
    const ro = new ResizeObserver(place);
    ro.observe(el);
    const poll = window.setInterval(() => { if (seq.current?.get()?.manifest) { place(); window.clearInterval(poll); } }, 120);

    const mm = gsap.matchMedia();
    mm.add({ any: 'all', reduce: '(prefers-reduced-motion: reduce)', mobile: '(max-width: 767px)' }, (c) => {
      const { reduce: r, mobile } = c.conditions as { reduce: boolean; mobile: boolean };
      const beats = gsap.utils.toArray<HTMLElement>('.beat', el);
      const ticks = gsap.utils.toArray<HTMLElement>('.hero-tick', el);
      if (r) {
        prog.current = 1;
        seq.current?.setProgress(1);
        gsap.set(beats, { autoAlpha: 0 });
        gsap.set(beats[beats.length - 1], { autoAlpha: 1 });
        gsap.set('.hero-pack', { autoAlpha: 1, clipPath: 'inset(0% 0 0 0)' });
        gsap.set('.hero-intro', { autoAlpha: 1 });
        // un trigger leggero anche in reduced-motion (indicatore capitolo)
        ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom top' });
        return;
      }
      gsap.set(beats, { autoAlpha: 0, y: 24 });
      const tl = gsap.timeline({
        defaults: { ease: 'sine.inOut' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: mobile ? '+=320%' : '+=440%',
          pin: true,
          refreshPriority: 4,
          scrub: mobile ? 0.4 : 0.8,
          anticipatePin: 1,
          onUpdate: (self) => {
            prog.current = Math.min(1, self.progress / 0.86);
            seq.current?.setProgress(prog.current);
          },
        },
      });
      // intro (logo, titolo) che affonda nel velluto
      tl.to('.hero-intro', { autoAlpha: 0, y: -40, scale: 0.97, duration: 0.08 }, 0.02);
      tl.to('.hero-cue', { autoAlpha: 0, duration: 0.03 }, 0);
      const spans: [number, number][] = [[0.05, 0.11], [0.12, 0.19], [0.2, 0.3], [0.31, 0.47], [0.48, 0.68], [0.74, 1]];
      beats.forEach((b, i) => {
        const [a, z] = spans[i];
        tl.to(b, { autoAlpha: 1, y: 0, duration: 0.035, ease: 'expo.out' }, a);
        if (i < beats.length - 1) tl.to(b, { autoAlpha: 0, y: -18, duration: 0.03 }, z - 0.025);
        if (ticks[i]) tl.to(ticks[i], { '--on': 1, duration: 0.02 }, a);
      });
      // la luce teatrale si chiude leggermente attorno al prodotto
      tl.fromTo('.hero-veil', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.7);
      // il packshot ufficiale emerge dal velluto (compositing sopra il fotogramma CGI)
      tl.fromTo('.hero-pack', { autoAlpha: 0, clipPath: 'inset(100% 0 0 0)' }, { autoAlpha: 1, clipPath: 'inset(0% 0 0 0)', duration: 0.12, ease: 'sine.out' }, 0.86);
      tl.fromTo('.hero-pack-tag', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.92);
      tl.to({}, { duration: 0.04 }, 0.96);

      // ── Ingresso (dopo il loading «Sipario»): stesso linguaggio del velluto ──
      // La camera si assesta, un riflesso di luce scorre sul tessuto, il titolo emerge lentamente come un rilievo
      // illuminato, il filo d'oro ricama il monogramma di navigazione. Solo transform/opacity (+ maschera/tratto: pittura).
      // Non tocca le proprietà pilotate dallo scroll (hero-intro, beat, veil, pack, cue): anima figli e wrapper.
      const doc = el.ownerDocument;
      const q = (sel: string) => Array.from(doc.querySelectorAll<HTMLElement>(sel));
      const title = gsap.utils.toArray<HTMLElement>('.hero-title-a, .hero-title-b', el);
      const kicker = el.querySelector<HTMLElement>('.hero-intro .kicker');
      const sub = el.querySelector<HTMLElement>('.hero-sub');
      const cueTxt = el.querySelector<HTMLElement>('.hero-cue span');
      const cgi = el.querySelector<HTMLElement>('.hero-cgi');
      const intro = el.querySelector<HTMLElement>('.hero-intro');
      const media = el.querySelector<HTMLElement>('.hero-media');
      const band = el.querySelector<HTMLElement>('.hero-sheen i');
      const mono = q('.nav-mono img');
      const thread = q('.nav-mono-thread path');
      const navBits = q('.nav-lab, .nav-links a, .nav-shop, .nav-menu');
      intro?.classList.add('hero-emerge');
      gsap.set(media, { scale: 1.13, transformOrigin: '50% 58%' });
      gsap.set(title, { '--m': 0, y: 22 });
      gsap.set([kicker, sub, cueTxt, cgi], { autoAlpha: 0 });
      gsap.set([kicker, sub], { y: 14 });
      gsap.set(mono, { autoAlpha: 0, scale: 0.84 });
      gsap.set(thread, { strokeDashoffset: 1.012 });
      gsap.set(navBits, { autoAlpha: 0, y: -8 });
      const ent = gsap.timeline({
        paused: true,
        defaults: { ease: 'expo.out' },
        onComplete: () => {
          intro?.classList.remove('hero-emerge');
          gsap.set(title, { clearProps: '--m,transform' });
          gsap.set([kicker, sub, cueTxt, cgi, ...mono, ...navBits], { clearProps: 'opacity,visibility,transform' });
          gsap.set(media, { clearProps: 'transform' });
        },
      });
      ent.to(media, { scale: 1, duration: 2.4 }, 0)
        .fromTo(band, { x: 0, opacity: 0 }, { x: () => window.innerWidth * 1.45, opacity: 1, duration: 2.1, ease: 'sine.inOut' }, 0.05)
        .to(band, { opacity: 0, duration: 0.7, ease: 'sine.in' }, 1.5)
        .to(title[0], { '--m': 150, duration: 2.0, ease: 'power2.inOut' }, 0.1)
        .to(title[0], { y: 0, duration: 2.0, ease: 'expo.out' }, 0.1)
        .to(title[1], { '--m': 150, duration: 2.0, ease: 'power2.inOut' }, 0.45)
        .to(title[1], { y: 0, duration: 2.0, ease: 'expo.out' }, 0.45)
        .to(kicker, { autoAlpha: 1, y: 0, duration: 1.4 }, 0.3)
        .to(sub, { autoAlpha: 1, y: 0, duration: 1.4 }, 1.0)
        .to(cueTxt, { autoAlpha: 1, duration: 1 }, 1.3)
        .to(cgi, { autoAlpha: 1, duration: 1 }, 1.3)
        .to(thread, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' }, 0.35)
        .to(mono, { autoAlpha: 1, scale: 1, duration: 1.3 }, 0.9)
        .to(navBits, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.06 }, 0.8);
      const offReveal = onReveal(() => ent.play());
      return () => offReveal();
    }, el);

    return () => { mm.revert(); ro.disconnect(); window.clearInterval(poll); };
  }, []);

  return (
    <section id="velluto" ref={root} className="hero" aria-labelledby="hero-title">
      <div className="hero-media">
        <picture>
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/velvet/mobile/poster.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero-poster" src="/seq/velvet/desktop/poster.webp" alt="" data-sequence-poster fetchPriority="high" decoding="async" width={1280} height={720} />
        </picture>
        {seqOn && <ScrollSequence ref={seq} base="/seq/velvet" fit="cover" focus={[0.5, 0.5]} initial={prog.current} onReady={() => window.dispatchEvent(new Event('velvet:seq'))} label="Sequenza CGI: il velluto si muove, una goccia di espresso lo attraversa, la trama diventa liquida e il sacchetto Velvet emerge dalle pieghe" className="hero-seq" />}
        <div className="hero-sheen" aria-hidden="true"><i /></div>
        <div className="hero-veil" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div ref={pack} className="hero-pack">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/pack-velvet.webp" alt="Confezione ufficiale Moka Extra Velvet, miscela di caffè torrefatto macinato, 250 g" width={381} height={574} decoding="async" />
        </div>
      </div>

      <div className="hero-intro">
        <p className="kicker">Torrefazione Moka Extra · Arezzo · dal 1983</p>
        <h1 id="hero-title" className="hero-title">
          <span className="hero-title-a">The Velvet</span>
          <em className="hero-title-b">Experience</em>
        </h1>
        <p className="hero-sub">Un racconto in sei movimenti, tra velluto ed espresso.</p>
      </div>

      <ol className="hero-beats" aria-label="I sei movimenti della sequenza">
        {BEATS.map((b) => (
          <li key={b.n} className="beat">
            <span className="beat-n">{b.n}</span>
            <span className="beat-t">{b.t} <em>{b.s}</em></span>
            {b.n === 'VI' && (
              <a className="btn btn-gold beat-cta" href={SHOP} target="_blank" rel="noopener">Scopri i prodotti ↗</a>
            )}
          </li>
        ))}
      </ol>

      <ul className="hero-ticks" aria-hidden="true">
        {BEATS.map((b) => (<li key={b.n} className="hero-tick">{b.n}</li>))}
      </ul>

      <p className="hero-cue" aria-hidden="true"><span>Scorri</span><i /></p>
      <p className="cgi-tag hero-cgi">CGI · rappresentazione</p>
      <p className="cgi-tag hero-pack-tag">Packshot ufficiale Moka Extra</p>
    </section>
  );
}
