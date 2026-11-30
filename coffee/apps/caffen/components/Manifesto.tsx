'use client';
import { useEffect, useRef } from 'react';
import { enqueue } from './queue';
import { gsap, initMotion } from '@lab/kit/motion';
import Grid from './Grid';

const WORD1 = 'CAFFÈ';
const WORD2 = 'NAPOLETANO';
// lettere che formano l'acronimo C-A-F-F-E-N (fonte: pagina Azienda)
const KEEP1 = [0, 1, 2, 3, 4];
const KEEP2 = [0];

export default function Manifesto() {
  const root = useRef<HTMLElement>(null);
  const qW = useRef<HTMLSpanElement>(null);
  const qH = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      const quotes = () => {
        const w = el.querySelector<HTMLElement>('.win');
        if (!w || !qW.current || !qH.current) return;
        const r = w.getBoundingClientRect();
        const cs = getComputedStyle(w).clipPath.match(/[\d.]+%/g)?.map(parseFloat) ?? [0, 0, 0, 0];
        const [t, rr, b, l] = cs.length === 4 ? cs : [0, 0, 0, 0];
        qW.current.textContent = String(Math.round(r.width * (1 - (l + rr) / 100))).padStart(4, '0');
        qH.current.textContent = String(Math.round(r.height * (1 - (t + b) / 100))).padStart(4, '0');
      };
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${window.innerHeight * 1.6}`, pin: true, scrub: 0.35, onUpdate: quotes },
        });
        tl.fromTo('.win', { clipPath: 'inset(34% 40% 34% 40%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42 })
          .fromTo('.win__img', { scale: 1.18 }, { scale: 1, duration: 0.42 }, 0)
          .fromTo('.win__frame', { opacity: 1 }, { opacity: 0, duration: 0.06 }, 0.4)
          .fromTo('.acr .x', { opacity: 1 }, { opacity: 0.16, stagger: 0.01, duration: 0.08 }, 0.46)
          .fromTo('.acr .k', { color: 'var(--ink)' }, { color: 'var(--gold-text)', stagger: 0.01, duration: 0.08 }, 0.46)
          .fromTo('.acr__eq', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.12 }, 0.58)
          .fromTo('.manifesto__quote', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.14 }, 0.66)
          .to({}, { duration: 0.12 });
      });
      mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo('.win', { clipPath: 'inset(22% 22% 22% 22%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
          scrollTrigger: { trigger: '.win', start: 'top 90%', end: 'top 30%', scrub: 0.3, onUpdate: quotes },
        });
        gsap.fromTo('.acr .x', { opacity: 1 }, { opacity: 0.16, ease: 'none', stagger: 0.02, scrollTrigger: { trigger: '.acr', start: 'top 80%', end: 'top 45%', scrub: 0.3 } });
      });
    }, el); });
    return () => (cancel(), ctx?.revert());
  }, []);

  return (
    <section id="manifesto" ref={root} className="manifesto" data-section aria-labelledby="manifesto-h">
      <Grid tone="light" />
      <div className="manifesto__stage">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">01</span>
          <p className="shead__k mono">Caffè Napoletano · dal 1955</p>
        </header>

        <div className="win" aria-hidden="false">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="win__img" src="/media/photo/ricc1410.webp" alt="Chicchi appena tostati nella vasca di raffreddamento della torrefazione Caffen" width={1000} height={600} loading="lazy" decoding="async" />
          <div className="win__frame" aria-hidden="true">
            <span className="q q--w mono">L <span ref={qW}>0000</span></span>
            <span className="q q--h mono">H <span ref={qH}>0000</span></span>
          </div>
          <p className="win__cap mono">Foto: Caffen · galleria aziendale</p>
        </div>

        <div className="manifesto__text">
          <h2 id="manifesto-h" className="acr" aria-label="Caffè Napoletano: l’acronimo che dà il nome a Caffen">
            <span className="acr__w" aria-hidden="true">
              {WORD1.split('').map((c, i) => <span key={i} className={KEEP1.includes(i) ? 'k' : 'x'}>{c}</span>)}
            </span>
            <span className="acr__w" aria-hidden="true">
              {WORD2.split('').map((c, i) => <span key={i} className={KEEP2.includes(i) ? 'k' : 'x'}>{c}</span>)}
            </span>
            <span className="acr__eq" aria-hidden="true">= CAFFEN</span>
          </h2>
          <div className="manifesto__quote">
            <blockquote>
              <p>“Il caffè, più che una semplice bevanda, è un rito sociale, un piacere quotidiano che apre alla vita; una passione tutta napoletana che ha superato i confini locali conquistando tutto il mondo.”</p>
            </blockquote>
            <p className="small">
              Il marchio nasce come acronimo di <strong>Caffè Napoletano</strong>: una passione che il fondatore, Don Luigi Percuoco, trasforma
              nel 1955 in un prodotto dal gusto riconoscibile, nel cuore dell’antica città partenopea.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
