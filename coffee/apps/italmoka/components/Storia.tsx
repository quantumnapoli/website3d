'use client';
// 03 — Tre generazioni: una miccia che brucia lungo lo scroll e accende le tappe della famiglia Marra.
import { useEffect, useRef } from 'react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion } from '@lab/kit/motion';

const STEPS = [
  {
    when: 'Fine anni Venti',
    who: 'Mario Marra',
    text: 'Fonda Italmoka a Mergellina, in una piccola strada vicino al mare: la brezza del Golfo porta in giro l’odore dei chicchi tostati a legna.',
  },
  {
    when: 'Seconda generazione',
    who: 'Guido e Giuseppe Marra',
    text: 'I figli modernizzano l’azienda senza rinunciare a ciò che la distingue: la tostatura a legna.',
  },
  {
    when: 'Oggi',
    who: 'Alessandro Marra',
    text: 'Terza generazione: seleziona i chicchi nel mondo e mantiene una lavorazione artigianale. La sede è in Via Tiberio, a Napoli.',
  },
];

export default function Storia() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia(el);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.storia__fuse i', { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '.storia__track', start: 'top 70%', end: 'bottom 55%', scrub: 0.6 },
      });
      gsap.utils.toArray<HTMLElement>('.step', el).forEach((s) => {
        gsap.fromTo(s, { '--lit': 0, opacity: 0, y: 40 } as gsap.TweenVars, {
          '--lit': 1, opacity: 1, y: 0, ease: 'power2.out',
          scrollTrigger: { trigger: s, start: 'top 78%', end: 'top 45%', scrub: 0.6 },
        } as gsap.TweenVars);
      });
      gsap.fromTo('.storia__bg', { yPercent: -12, scale: 1.15 }, {
        yPercent: 12, scale: 1.05, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.fromTo('.storia__year', { '--glow': 0 } as gsap.TweenVars, {
        '--glow': 1, ease: 'none',
        scrollTrigger: { trigger: '.storia__year', start: 'top 85%', end: 'top 30%', scrub: true },
      } as gsap.TweenVars);
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="casa" ref={root} className="storia" aria-labelledby="storia-title">
      <div className="storia__bgwrap" aria-hidden="true">
        <img className="storia__bg" src="/media/embers.webp" alt="" width={1600} height={905} loading="lazy" decoding="async" />
      </div>
      <div className="storia__inner">
        <header className="storia__head">
          <p className="label">
            <span className="chap">03</span> Tre generazioni
          </p>
          <p className="storia__year" aria-hidden="true">
            anni <em>’20</em>
          </p>
          <h2 id="storia-title" className="display display--m" data-reveal>
            Una famiglia napoletana, <em>una sola fiamma</em>
          </h2>
          <p className="lede">
            Il caffè di Italmoka non è prodotto per la grande distribuzione: è una scelta per difendere la qualità. Per la torrefazione, una
            casa storica custodisce equilibri di gusto che la produzione di massa ha dimenticato.
          </p>
          <p className="footnote">
            Sulla data di fondazione le fonti non concordano: il blog ufficiale scrive sia «dal 1920» sia «dal 1928», Charme Napoli «fine anni
            Venti». Qui usiamo la formula prudente.
          </p>
        </header>

        <div className="storia__track">
          <span className="storia__fuse" aria-hidden="true">
            <i />
          </span>
          <ol className="storia__steps">
          {STEPS.map((s) => (
            <li key={s.who} className="step">
              <span className="step__dot" aria-hidden="true" />
              <p className="step__when">{s.when}</p>
              <h3 className="step__who">{s.who}</h3>
              <p className="step__text">{s.text}</p>
            </li>
          ))}
          </ol>
        </div>
      </div>
      <p className="cgi-tag">CGI · texture di braci generata</p>
    </section>
  );
}
