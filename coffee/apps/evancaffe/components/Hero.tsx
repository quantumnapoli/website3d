'use client';
// SEZIONE 01 — la macchina: sequenza CGI pinnata (6 beat) con HUD da tavola tecnica sincronizzato.
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger} from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { defer } from '@/lib/schedule';

const BEATS = [
  { code: 'B01', at: 0, tag: 'Componente 01', title: 'Un pezzo nel buio', text: 'La flangia dell’oblò, sola, sotto due lame di luce.' },
  { code: 'B02', at: 0.1, tag: 'Componenti 02–09', title: 'Entrano in asse', text: 'Tamburo, tramoggia, camino, quadrante: ogni parte trova il suo riferimento.' },
  { code: 'B03', at: 0.22, tag: 'Assemblaggio', title: 'La macchina si compone', text: 'Acciaio spazzolato, ottone, vetro. Incastri senza gioco.' },
  { code: 'B04', at: 0.34, tag: 'Attraversamento', title: 'Dentro il dettaglio', text: 'La camera entra nell’oblò, fino al tamburo.' },
  { code: 'B05', at: 0.5, tag: 'In funzione', title: 'Da crudo a cotto', text: 'Il tamburo gira, i chicchi cambiano colore, il calore diventa aroma.' },
  { code: 'B06', at: 0.84, tag: 'Rivelazione', title: 'Il prodotto, reale', text: '“Miscela di caffè torrefatto in grani · Tostatura artigianale”: la busta Evan Caffè, ricostruita in CGI dalla foto ufficiale.' },
];
const SECONDS = 15;

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const [ready, setReady] = useState(false);
  const lastP = useRef(0);
  // la sequenza (7–8 MB di fotogrammi) parte dopo idratazione e LCP: prima il poster, poi i fotogrammi
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    let done = false;
    const arm = () => { if (!done) { done = true; setArmed(true); } };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const t = window.setTimeout(arm, 1400);
    const id = w.requestIdleCallback ? w.requestIdleCallback(arm, { timeout: 1400 }) : 0;
    window.addEventListener('scroll', arm, { once: true, passive: true });
    window.addEventListener('pointerdown', arm, { once: true });
    return () => { done = true; window.clearTimeout(t); if (id && 'cancelIdleCallback' in window) (window as Window & { cancelIdleCallback: (n: number) => void }).cancelIdleCallback(id); window.removeEventListener('scroll', arm); window.removeEventListener('pointerdown', arm); };
  }, []);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const beatsEls = q('.beats li') as HTMLElement[];
    const captions = q('.caption-item') as HTMLElement[];
    const segs = q('.ruler-track b') as HTMLElement[];
    const tc = el.querySelector<HTMLElement>('[data-tc]')!;
    const fr = el.querySelector<HTMLElement>('[data-fr]')!;
    let lastBeat = -1;
    const frames = () => seq.current?.get()?.frameCount || 180;

    const paint = (p: number) => {
      lastP.current = p;
      seq.current?.setProgress(p);
      const n = frames();
      fr.textContent = `${String(Math.round(p * (n - 1)) + 1).padStart(3, '0')}/${n}`;
      tc.textContent = `00:${(p * SECONDS).toFixed(1).padStart(4, '0')}`;
      let b = 0;
      BEATS.forEach((x, i) => { if (p >= x.at) b = i; });
      segs.forEach((s, i) => {
        const a = BEATS[i].at, z = BEATS[i + 1]?.at ?? 1;
        s.style.transform = `scaleX(${Math.min(1, Math.max(0, (p - a) / (z - a)))})`;
      });
      if (b !== lastBeat) {
        beatsEls.forEach((li, i) => { li.dataset.on = String(i === b); li.dataset.done = String(i < b); });
        lastBeat = b;
      }
    };

    const mm = gsap.matchMedia();
    const cancel = defer(1, () => {
    mm.add(
      { reduce: '(prefers-reduced-motion: reduce)', motion: '(prefers-reduced-motion: no-preference)', mobile: '(max-width: 767px)' },
      (ctx) => {
        const { reduce, mobile } = ctx.conditions as { reduce: boolean; mobile: boolean };
        if (reduce) {
          // nessun pin: fotogramma finale significativo, didascalie leggibili in elenco
          paint(1);
          gsap.set(captions[captions.length - 1], { autoAlpha: 1 });
          gsap.set(q('.real-call'), { autoAlpha: 1 });
          ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom top' });
          return;
        }
        // INGRESSO — «accensione del pannello»: la serranda del loading sale, la macchina si assesta, le spie del
        // pannello fanno il test lampade in sequenza, il titolo si compone a scatti. Solo transform/opacity/clip-path.
        // Stati iniziali con gsap.set (la pagina senza JS resta leggibile); con #ancora niente ingresso.
        let offReveal = () => {};
        if (!location.hash) {
          const rows = q('.hud-intro h1 .row > span');
          const stage = q('.hero-stage');
          const panel = gsap.utils.toArray<HTMLElement>('.panel');
          const lampGroups = [gsap.utils.toArray<HTMLElement>('.leds .lamp'), gsap.utils.toArray<HTMLElement>('.dock .lamp')];
          const dock = gsap.utils.toArray<HTMLElement>('.dock');
          const hudFade = q('.hud-intro .kicker, .hud-intro h1 small, .hud-scroll, .hud-top > *');
          const segs2 = q('.ruler-track i');
          const regs = q('.reg');
          const lis = q('.beats li');
          gsap.set(rows, { clipPath: 'inset(0 100% 0 0)', yPercent: 35 });
          gsap.set(hudFade, { autoAlpha: 0 });
          gsap.set(stage, { scale: 1.14, opacity: 0.2, transformOrigin: '50% 55%' });
          gsap.set(panel, { yPercent: -100 });
          gsap.set(dock, { yPercent: 170 });
          gsap.set(segs2, { opacity: 0 });
          gsap.set(q('.ruler-ticks'), { clipPath: 'inset(0 100% 0 0)' });
          gsap.set(q('.ruler-meta'), { autoAlpha: 0 });
          gsap.set(regs, { scale: 0 });
          gsap.set(lis, { autoAlpha: 0, x: 24 });

          const intro = gsap.timeline({
            paused: true,
            defaults: { ease: 'none' },
            onComplete: () => {
              gsap.set([...rows, ...panel, ...dock, ...stage, ...regs, ...lis], { clearProps: 'transform,clipPath,opacity,visibility' });
              gsap.set(segs2, { clearProps: 'opacity' });
              gsap.set(q('.ruler-ticks'), { clearProps: 'clipPath' });
            },
          });
          // camera: assestamento (push-out) e luci che salgono a gradini
          intro.to(stage, { scale: 1, duration: 2, ease: 'power3.out' }, 0)
            .to(stage, { opacity: 1, duration: 0.9, ease: 'steps(6)' }, 0)
            // pannello: scende, poi test lampade in sequenza (ogni spia si accende e torna al suo stato)
            .to(panel, { yPercent: 0, duration: 0.45, ease: 'steps(4)' }, 0.05)
            .to(dock, { yPercent: 0, duration: 0.45, ease: 'steps(4)' }, 0.05);
          lampGroups.forEach((g, gi) => g.forEach((l, i) => {
            const t = 0.3 + i * (gi ? 0.12 : 0.075);
            intro.set(l, { backgroundColor: '#e6cb85', boxShadow: '0 0 10px 2px rgba(230,203,133,.65)' }, t)
              .set(l, { clearProps: 'backgroundColor,boxShadow' }, t + 0.17);
          }));
          // titolo «Torrefazione artigianale romagnola»: ogni riga si compone a scatti da sinistra
          intro.to(hudFade.filter((n) => n.classList.contains('kicker')), { autoAlpha: 1, duration: 0.3, ease: 'steps(3)' }, 0.3)
            .to(rows, { clipPath: 'inset(0 0% 0 0)', yPercent: 0, duration: 0.55, ease: 'steps(9)', stagger: 0.17 }, 0.4)
            .to(hudFade.filter((n) => !n.classList.contains('kicker')), { autoAlpha: 1, duration: 0.4, ease: 'steps(4)', stagger: 0.07 }, 0.95)
            // righello: le sei spie di fase si accendono una dopo l'altra, poi si disegnano le tacche
            .to(segs2, { opacity: 1, duration: 0.01, stagger: 0.09 }, 0.8)
            .to(q('.ruler-ticks'), { clipPath: 'inset(0 0% 0 0)', duration: 0.8, ease: 'steps(30)' }, 0.8)
            .to(q('.ruler-meta'), { autoAlpha: 1, duration: 0.3, ease: 'steps(3)' }, 1.1)
            .to(regs, { scale: 1, duration: 0.4, ease: 'back.out(2.4)', stagger: 0.08 }, 0.7)
            .to(lis, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'steps(4)', stagger: 0.07 }, 1.0);
          offReveal = onReveal(() => { intro.play(); });
        }

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: mobile ? '+=440%' : '+=420%',
            pin: true,
            scrub: 0.35,
            anticipatePin: 1,
            onUpdate: (s) => paint(s.progress),
          },
        });
        tl.to({}, { duration: 1 }, 0); // timeline normalizzata 0..1 = progresso della sequenza
        tl.to(q('.hud-intro'), { autoAlpha: 0, y: -40, duration: 0.07, ease: 'steps(5)' }, 0.04);
        captions.forEach((c, i) => {
          const a = BEATS[i].at, z = BEATS[i + 1]?.at ?? 1.01;
          if (i > 0) tl.fromTo(c, { autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' }, { autoAlpha: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.035, ease: 'steps(5)' }, a + 0.005);
          else tl.set(c, { autoAlpha: 0 }, 0).to(c, { autoAlpha: 1, duration: 0.02, ease: 'steps(3)' }, 0.06);
          if (z <= 1) tl.to(c, { autoAlpha: 0, clipPath: 'inset(100% 0 0% 0)', duration: 0.025, ease: 'steps(4)' }, z - 0.03);
        });
        // B06: la scheda della confezione reale si aggancia con overshoot
        tl.fromTo(q('.real-call'), { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 0.06, ease: 'back.out(2.2)' }, 0.89);
        tl.fromTo(q('.hud-dim'), { scaleY: 0 }, { scaleY: 1, duration: 0.2, ease: 'steps(10)' }, 0.1);
        return () => offReveal();
      },
    );
    paint(0);
    });
    return () => { cancel(); mm.revert(); };
  }, []);

  return (
    <section id="macchina" ref={root} className="hero" data-label="La macchina" aria-labelledby="hero-title">
      <div className="hero-stage">
        {armed && <ScrollSequence
          ref={seq}
          className="seq-fill"
          base="/seq/roaster"
          fit="cover"
          focus={[0.5, 0.5]}
          label="Sequenza CGI: una torrefattrice a tamburo si assembla, entra in funzione e rivela la busta di caffè Evan. Rappresentazione cinematografica, non l’impianto dell’azienda."
          onReady={() => { seq.current?.setProgress(lastP.current); setReady(true); }}
        />}
        <picture className="hero-poster" data-hidden={ready ? 'true' : 'false'} aria-hidden="true">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/roaster/mobile/poster.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/seq/roaster/desktop/poster.webp" alt="" data-sequence-poster="" fetchPriority="high" decoding="async" width={1280} height={720} />
        </picture>
      </div>
      <div className="hero-vignette" />

      <div className="hud">
        <span className="reg tl" aria-hidden="true"><i /></span>
        <span className="reg tr" aria-hidden="true"><i /></span>
        <div className="hud-top">
          <div className="hud-fig">
            <span className="label label--gold">Fig. 01 — Torrefattrice a tamburo</span>
            <span className="label">EV-06 · The Coffee Machine</span>
          </div>
          <span className="tag-cgi">CGI · rappresentazione cinematografica — non è l’impianto di Evan Caffè</span>
        </div>

        <div className="hud-intro">
          <div className="kicker">
            <span className="label label--gold">Evan Caffè · Ravenna · dal 1995</span>
          </div>
          <h1 id="hero-title" className="title">
            <span className="row"><span>Torrefazione</span></span>
            <span className="row"><span>artigianale</span></span>
            <span className="row"><span>romagnola</span></span>
            <small>Evan Caffè — The Coffee Machine</small>
          </h1>
          <div className="hud-scroll">
            <span className="bar" aria-hidden="true" />
            <span className="label">Scorri: la macchina si assembla</span>
          </div>
        </div>

        <ol className="beats" aria-label="Sequenza in sei fasi">
          {BEATS.map((b, i) => (
            <li key={b.code} data-on={i === 0 ? 'true' : 'false'}>{b.code} · {b.tag}</li>
          ))}
        </ol>

        <div className="caption" aria-live="off">
          {BEATS.map((b) => (
            <div className="caption-item" key={b.code}>
              <span className="label"><span className="no">{b.code}</span> / 06 · {b.tag}</span>
              <h2 className="title">{b.title}</h2>
              <p>{b.text}</p>
            </div>
          ))}
        </div>

        <aside className="real-call" aria-label="Confezione reale">
          <span className="mono">Rif. B06 · foto ufficiale</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/prod/p1.webp" alt="Busta Miscela Strong 250 g Evan Caffè, foto ufficiale" width={223} height={560} loading="lazy" decoding="async" />
          <strong>Miscela Strong · 250 g</strong>
          <span className="mono">30% arabica · 70% robusta · grani / moka / espresso</span>
        </aside>

        <div className="hud-dim" aria-hidden="true"><span>Asse verticale · quota di riferimento</span></div>

        <div className="ruler" aria-hidden="true">
          <div className="ruler-meta">
            <span>TC <b data-tc>00:00.0</b> / 00:{SECONDS}.0</span>
            <span>Frame <b data-fr>001/180</b></span>
          </div>
          <div className="ruler-track">{BEATS.map((b) => <i key={b.code}><b /></i>)}</div>
          <div className="ruler-ticks" />
        </div>
      </div>
    </section>
  );
}
