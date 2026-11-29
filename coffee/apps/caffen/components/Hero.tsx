'use client';
import { useEffect, useRef } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { enqueue } from './queue';
import { gsap, initMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import Grid from './Grid';

// Sei beat dello storyboard del committente, in frazioni della sequenza (15,1 s).
const BEATS = [
  { n: '01', k: 'Sospensione', t: 'Il pacchetto originale, sospeso come un’opera su piedistallo.', a: 0.0, b: 0.106 },
  { n: '02', k: 'Avvicinamento', t: 'La camera avanza in linea retta: nessuna esitazione, solo misura.', a: 0.106, b: 0.19 },
  { n: '03', k: 'Apertura', t: 'La fascia di garanzia si apre, le pareti d’oro si dispiegano come piani.', a: 0.19, b: 0.285 },
  { n: '04', k: 'Esplosione', t: 'Centinaia di chicchi si liberano e trovano un ordine geometrico.', a: 0.285, b: 0.49 },
  { n: '05', k: 'Trasformazione', t: 'La materia cambia stato: dal chicco al caffè liquido.', a: 0.49, b: 0.77 },
  { n: '06', k: 'Espresso', t: 'Una tazzina, una crema nocciola. Il progetto è compiuto.', a: 0.77, b: 1.0 },
];
const VIDEO_END = 0.84; // oltre: fotogramma finale + compositing del packshot ufficiale

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const shown = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const beats = gsap.utils.toArray<HTMLElement>('.beat', el);
        const ticks = gsap.utils.toArray<HTMLElement>('.ruler__seg i', el);
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => `+=${window.innerHeight * 6}`,
            pin: true,
            scrub: 0.35,
            anticipatePin: 1,
            onUpdate: (self) => {
              const p = Math.min(1, self.progress / VIDEO_END);
              seq.current?.setProgress(p);
              BEATS.forEach((b, i) => {
                const local = gsap.utils.clamp(0, 1, (p - b.a) / (b.b - b.a));
                if (ticks[i]) ticks[i].style.transform = `scaleX(${local.toFixed(3)})`;
                beats[i]?.classList.toggle('is-on', p >= b.a && (p < b.b || (i === BEATS.length - 1 && self.progress < 0.9)));
              });
            },
          },
        });
        // titolo monumentale: maschera rettangolare che si chiude dal basso (lineare)
        tl.fromTo('.hero__title .ln > span', { yPercent: 0 }, { yPercent: -105, stagger: 0.012, duration: 0.07 }, 0.03)
          .to('.hero__lede', { opacity: 0, duration: 0.04 }, 0.03)
          .fromTo('.hero__frame-lines', { opacity: 1 }, { opacity: 0.35, duration: 0.1 }, 0.05)
          // compositing finale
          .fromTo('.plate', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.08 }, VIDEO_END + 0.01)
          .fromTo('.plate__img', { yPercent: 18 }, { yPercent: 0, duration: 0.1 }, VIDEO_END + 0.01)
          .fromTo('.plate .dim', { scaleX: 0 }, { scaleX: 1, duration: 0.05 }, VIDEO_END + 0.06)
          .fromTo('.hero__end', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.06 }, VIDEO_END + 0.07)
          .to({}, { duration: 0.02 });

        // ---- INGRESSO (parte a metà dell'uscita dei solai) ------------------------------------------------
        // Solo transform / opacity / clip-path, su elementi o proprietà che lo scrub non tocca (le righe del
        // titolo sono animate dal wrapper .ln, non dallo span interno che lo scrub muove con yPercent).
        const q = (s: string) => gsap.utils.toArray<HTMLElement>(s, el);
        const gridLines = q('.hero > .grid i');
        const axes = q('.hero__frame-lines line');
        const clips = [q('.hero__kicker'), q('.cgi'), q('.ln'), q('.hero__lede'), q('.beats'), q('.ruler')];
        gsap.set('.hero__media', { scale: 1.09, transformOrigin: '50% 58%' }); // camera: assestamento sulla galleria
        gsap.set(gridLines, { yPercent: -100 }); // fili a piombo calati dall'alto
        gsap.set(axes[0], { scaleY: 0, transformOrigin: '50% 0%' });
        gsap.set(axes.slice(1), { scaleX: 0, transformOrigin: '0% 50%' });
        gsap.set(clips[0], { clipPath: 'inset(0% 100% 0% 0%)' });
        gsap.set(clips[1], { clipPath: 'inset(0% 0% 0% 100%)' });
        gsap.set(clips[2], { clipPath: 'inset(100% 0% 0% 0%)' }); // le righe del titolo si alzano dalla base
        gsap.set(clips[3], { clipPath: 'inset(0% 100% 0% 0%)' });
        gsap.set(clips[4], { clipPath: 'inset(100% 0% 0% 0%)' });
        gsap.set(clips[5], { clipPath: 'inset(0% 100% 0% 0%)' });
        const intro = gsap.timeline({
          paused: true,
          defaults: { ease: 'expo.out' },
          onComplete: () => { gsap.set(clips.flat(), { clearProps: 'clipPath' }); gsap.set('.hero__media', { clearProps: 'transform' }); },
        });
        intro
          .to('.hero__media', { scale: 1, duration: 2, ease: 'power3.out' }, 0)
          .to(gridLines, { yPercent: 0, duration: 1.15, stagger: { each: 0.035, from: 'center' } }, 0)
          .to(axes[0], { scaleY: 1, duration: 1.1 }, 0.15)
          .to(axes.slice(1), { scaleX: 1, duration: 1.1, stagger: 0.12 }, 0.3)
          .to(clips[0], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9 }, 0.2)
          .to(clips[1], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9 }, 0.35)
          .to(clips[2], { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, stagger: 0.16 }, 0.2)
          .to(clips[3], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9 }, 0.75)
          .to(clips[4], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9 }, 0.85)
          .to(clips[5], { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut' }, 0.85);
        const stop = onReveal(() => intro.play());
        return () => stop();
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        seq.current?.setProgress(1);
        gsap.set('.plate, .hero__end', { clipPath: 'none' });
      });
    }, el); });
    return () => (cancel(), ctx?.revert());
  }, []);

  return (
    <section id="hero" ref={root} className="hero" data-section aria-labelledby="hero-title">
      <div className="hero__media">
        <picture>
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/hero/mobile/poster.webp" type="image/webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero__poster" src="/seq/hero/desktop/poster.webp" alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
        </picture>
        <div ref={shown} className="hero__seqwrap">
          <ScrollSequence
            ref={seq}
            base="/seq/hero"
            fit="cover"
            focus={[0.5, 0.5]}
            className="hero__seq"
            label="Sequenza CGI: il pacchetto oro Caffen Linea Espresso Bar sospeso in una galleria di cemento si apre, libera i chicchi che diventano caffè liquido e infine un espresso in tazzina"
            onReady={() => shown.current?.setAttribute('data-ready', 'true')}
          />
        </div>
        <div className="hero__frame">
          <svg className="hero__frame-lines" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
            <line x1="800" y1="0" x2="800" y2="900" />
            <line x1="0" y1="620" x2="1600" y2="620" />
            <line x1="0" y1="450" x2="1600" y2="450" strokeDasharray="4 10" />
          </svg>
          <div className="plate" aria-label="Foto ufficiale in compositing">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="plate__img" src="/media/pack/hero-bags.webp" alt="Confezioni ufficiali Caffen Linea Espresso Bar da 1000 g e 3000 g" width={395} height={500} loading="lazy" decoding="async" />
            <span className="dim dim--b" aria-hidden="true" />
            <p className="plate__cap"><span>Fig. 07</span> Foto ufficiale · Linea Espresso Bar · 1000 g / 3000 g</p>
          </div>
        </div>
      </div>

      <Grid tone="light" />

      <div className="hero__ui">
        <p className="hero__kicker mono">Progetto 01 · Coffee Cinematic Experience Lab</p>
        <h1 id="hero-title" className="hero__title">
          <span className="ln ln--o"><span>The Architecture</span></span>
          <span className="ln ln--s"><span>of Aroma</span></span>
        </h1>
        <p className="hero__lede">
          Caffen, <em>Aroma di Napoli dal 1955</em>. Un pacchetto d’oro, una galleria di cemento e luce, e la materia che cambia stato
          fino alla tazzina.
        </p>

        <ol className="beats" aria-label="Sei momenti della trasformazione">
          {BEATS.map((b, i) => (
            <li key={b.n} className={`beat${i === 0 ? ' is-on' : ''}`}>
              <span className="beat__n">{b.n}</span>
              <span className="beat__k">{b.k}</span>
              <span className="beat__t">{b.t}</span>
            </li>
          ))}
        </ol>

        <div className="ruler" aria-hidden="true">
          {BEATS.map((b) => (
            <span key={b.n} className="ruler__seg" style={{ flexGrow: Math.round((b.b - b.a) * 1000) }}>
              <i />
              <em>{b.n}</em>
            </span>
          ))}
        </div>

        <div className="hero__end">
          <p className="mono">Dal pacchetto alla tazzina</p>
          <a className="btn btn--solid" href="#pianta">Esplora le linee ↓</a>
        </div>

        <p className="cgi mono">CGI · rappresentazione generata con IA</p>
      </div>
    </section>
  );
}
