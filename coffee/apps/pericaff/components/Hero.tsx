'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { gsap, initMotion } from '@lab/kit/motion';
import { BLENDS, SHOP } from '@/data/content';

// I 6 beat dello storyboard del committente, sincronizzati al progresso della sequenza (0..1).
const BEATS = [
  { from: 0.0, to: 0.17, ciak: 'Ciak 1 · Il sipario', sub: 'Si spengono le luci. Il sipario si apre.' },
  { from: 0.17, to: 0.36, ciak: 'Ciak 2 · La strada', sub: 'Roma, una strada al mattino. Il selciato è ancora bagnato.' },
  { from: 0.36, to: 0.62, ciak: 'Ciak 3 · Il bar', sub: 'Dietro la porta, il cromo di una macchina a leva e il primo vapore.' },
  { from: 0.62, to: 0.76, ciak: 'Ciak 4 · L’espresso', sub: 'In tutta la pellicola, solo il caffè ha un colore.' },
  { from: 0.76, to: 0.9, ciak: 'Ciak 5 · Dissolvenza', sub: 'Dalla pellicola al presente.' },
  { from: 0.9, to: 1.01, ciak: 'Ciak 6 · Il prodotto', sub: 'Fior di Crema, miscela Pericaff per il bar.' },
];

const FDC = BLENDS.find((b) => b.slug === 'fior-di-crema')!;

function timecode(p: number) {
  // 15,6 s di girato alla cadenza di 24 fotogrammi (rappresentazione)
  const f = Math.round(p * 15.6 * 24);
  const s = Math.floor(f / 24), fr = f % 24;
  return `00:00:${String(s).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const prog = useRef(0);
  // la sequenza (≈150–190 fotogrammi) si carica dopo il load: il poster resta l'elemento LCP e il main thread resta libero
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    let t = 0;
    const arm = () => { t = window.setTimeout(() => setArmed(true), 350); };
    if (document.readyState === 'complete') arm();
    else window.addEventListener('load', arm, { once: true });
    return () => { window.removeEventListener('load', arm); window.clearTimeout(t); };
  }, []);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const subs = gsap.utils.toArray<HTMLElement>('[data-beat]', el);
    const tc = el.querySelector<HTMLElement>('[data-tc]');
    const ciak = el.querySelector<HTMLElement>('[data-ciak]');
    const bar = el.querySelector<HTMLElement>('[data-reelbar]');
    let current = -1;
    const setBeat = (p: number) => {
      const i = BEATS.findIndex((b) => p >= b.from && p < b.to);
      if (i === current || i < 0) return;
      current = i;
      // stacco netto: nessuna dissolvenza tra i sottotitoli
      subs.forEach((s, k) => s.toggleAttribute('data-on', k === i));
      if (ciak) ciak.textContent = `SC. 1 — ${BEATS[i].ciak}`;
      el.dataset.beat = String(i + 1);
    };

    setBeat(0);
    const mm = gsap.matchMedia();
    mm.add({ reduce: '(prefers-reduced-motion: reduce)', ok: '(prefers-reduced-motion: no-preference)' }, (c) => {
      if (c.conditions?.reduce) {
        prog.current = 1;
        seq.current?.setProgress(1);
        setBeat(0.95);
        gsap.set('[data-final]', { autoAlpha: 1, x: 0 });
        gsap.set('[data-lb]', { scaleY: 0 });
        gsap.set('[data-titlecard]', { autoAlpha: 0 });
        return;
      }
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: '+=420%',
          pin: true,
          scrub: 0.35,
          onUpdate: (st) => {
            const p = st.progress;
            const sp = Math.min(1, p / 0.94);
            prog.current = sp;
            seq.current?.setProgress(sp);
            setBeat(sp);
            if (tc) tc.textContent = timecode(sp);
            if (bar) bar.style.transform = `scaleX(${sp})`;
          },
        },
      });
      // titoli di testa: cartello che si stacca al primo movimento
      tl.to('[data-titlecard]', { autoAlpha: 0, duration: 0.02 }, 0.06)
        .fromTo('[data-titlecard] .tc-inner', { yPercent: 0 }, { yPercent: -8, duration: 0.06 }, 0)
        // il formato panoramico si apre al presente (beat 5)
        .to('[data-lb]', { scaleY: 0, duration: 0.12, ease: 'power1.inOut' }, 0.72)
        .to('[data-hud]', { autoAlpha: 0, duration: 0.03 }, 0.8)
        // beat 6: carrellata laterale del cartello prodotto
        .fromTo('[data-final]', { autoAlpha: 0, x: 80 }, { autoAlpha: 1, x: 0, duration: 0.08, ease: 'power2.out' }, 0.86)
        .to({}, { duration: 0.06 }, 0.94);
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="sc1" ref={root} className="hero" aria-label="Scena 1 — Titoli di testa" data-beat="1">
      <div className="hero-media">
        <picture>
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/seq/hero/mobile/poster.webp" />
          <img className="hero-poster" src="/seq/hero/desktop/poster.webp" alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
        </picture>
        {armed && <ScrollSequence
          ref={seq}
          initial={prog.current}
          base="/seq/hero"
          fit="cover"
          focus={[0.5, 0.5]}
          className="hero-canvas"
          style={{ position: 'absolute', inset: 0 }}
          label="Sequenza CGI in bianco e nero: un sipario si apre su una strada romana d’epoca, un bar con macchina a leva, un espresso a colori e infine la confezione Pericaff Fior di Crema"
        />}
        <div className="hero-vignette" aria-hidden />
      </div>

      {/* bande nere del formato 2.39:1 */}
      <div className="lb lb-top" data-lb aria-hidden>
        <div className="hud hud-top" data-hud>
          <span data-ciak className="hud-ciak">SC. 1 — Ciak 1 · Il sipario</span>
          <span className="hud-tc" data-tc aria-hidden>00:00:00:00</span>
        </div>
      </div>
      <div className="lb lb-bottom" data-lb aria-hidden>
        <div className="hud-reel"><span data-reelbar /></div>
      </div>

      <ol className="subs" aria-label="Sottotitoli della sequenza">
        {BEATS.map((b, i) => (
          <li key={i} data-beat={i + 1} data-on={i === 0 ? '' : undefined}>
            <span className="subs-n">{String(i + 1).padStart(2, '0')}</span> {b.sub}
          </li>
        ))}
      </ol>

      <div className="titlecard" data-titlecard>
        <div className="tc-inner">
          <p className="tc-pre">Coffee &amp; Cinema · un concept in nove scene</p>
          <h1 className="tc-title">
            <span className="sr-only">Pericaff — </span>
            <span aria-hidden className="tc-word">Pericaff</span>
            <span className="tc-sub">Il caffè secondo passione</span>
          </h1>
          <p className="tc-note">Roma · torrefazione da oltre 60 anni</p>
          <p className="tc-scroll" aria-hidden>
            <span>Scorri</span> il film comincia
          </p>
        </div>
      </div>

      <aside className="final" data-final aria-label="Il prodotto della scena">
        <p className="final-kicker">Ciak 6 · in sala, oggi</p>
        <img src="/products/fior-di-crema.webp" alt="Confezione ufficiale Pericaff Fior di Crema, caffè in grani 1 kg" width={226} height={477} loading="lazy" decoding="async" className="final-pack" />
        <h2 className="final-title">{FDC.name}</h2>
        <p className="final-meta">{FDC.tag} · {FDC.ratio}</p>
        <p className="final-line">{FDC.line}</p>
        <div className="final-cta">
          <a className="btn btn-solid" href={FDC.url} target="_blank" rel="noopener">Scheda prodotto</a>
          <a className="btn" href={SHOP} target="_blank" rel="noopener">Tutto lo shop</a>
        </div>
      </aside>

      <p className="cgi-tag" aria-hidden>CGI · rappresentazione cinematografica</p>
    </section>
  );
}
