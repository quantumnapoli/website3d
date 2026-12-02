'use client';

import gsap from 'gsap';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { FLAVOURS, ICE } from '@/lib/flavours';
import { CHAPTER, HOP_LAND, LINEUP, chapterStart } from '@/lib/timeline';

// Tipografia HTML, animata dalla stessa timeline dello scroll.
// Il livello "back" sta dietro al canvas trasparente: le lattine e le loro ombre passano davanti alle lettere.
// Il livello "front" contiene i testi che devono restare sempre leggibili e la call to action.

function Chars({ text, attr = 'data-char' }: { text: string; attr?: string }) {
  return (
    <>
      {[...text].map((c, i) => (
        <span key={i} {...{ [attr]: '' }} className="inline-block will-change-transform">
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </>
  );
}

export function TypographyBack() {
  return (
    <div className="type-layer" aria-hidden="true">
      {/* apertura: titolo sopra i quattro punti */}
      <div className="intro">
        <p className="intro__title">
          <span className="mask">
            <Chars text="MEET THE" attr="data-intro-char" />
          </span>{' '}
          <span className="mask">
            <Chars text="CORE FOUR." attr="data-intro-char" />
          </span>
        </p>
      </div>

      {/* capitoli: il nome gigante dietro alla lattina */}
      {FLAVOURS.map((f, i) => (
        <div key={f.id} className="name">
          <p data-name={i} className="name__word mask" style={{ ['--n' as string]: f.name.length }}>
            <Chars text={f.name} />
          </p>
        </div>
      ))}

      {/* finale: un nome per ogni striscia di colore */}
      <div className="poster">
        {FLAVOURS.map((f, i) => (
          <div key={f.id} data-poster={i} className="poster__col">
            <span className="mask poster__num">
              <span data-rise className="inline-block">
                {f.num}
              </span>
            </span>
            <span className="mask poster__name">
              <span data-rise className="inline-block">
                {f.name}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TypographyFront() {
  // CTA magnetica: il wrapper è animato dalla timeline, l'ancora segue il puntatore
  const magnet = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    gsap.to(e.currentTarget, {
      x: (e.clientX - (r.left + r.width / 2)) * 0.22,
      y: (e.clientY - (r.top + r.height / 2)) * 0.3,
      duration: 0.4,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };
  const release = (e: ReactPointerEvent<HTMLAnchorElement>) =>
    gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
  // marchio immaginario, nessuna pagina di destinazione: la CTA riporta all'inizio dell'esperienza
  const restart = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="type-layer z-20">
      <p data-intro-hint className="intro__hint" aria-hidden="true">
        Scroll to make them hop ↓
      </p>

      {FLAVOURS.map((f, i) => (
        <div key={f.id} data-info={i} className="info" aria-hidden="true">
          <div className="info__main">
            <p data-info-row className="info__num">
              {f.num}
              <span> / 04</span>
            </p>
            <p data-info-row className="info__style">
              {f.style}
            </p>
            <p data-info-row className="info__meta">
              {f.abv}% ABV · 440 ml
            </p>
          </div>
          <ul className="info__notes">
            {f.notes.map((n) => (
              <li key={n} data-info-row>
                {n}
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div data-band className="band">
        <p className="band__claim mask" aria-hidden="true">
          <Chars text="BREAK THE ORDINARY." attr="data-claim-char" />
        </p>
        <div className="band__side">
          <p data-band-sub className="band__sub" aria-hidden="true">
            CRAFTED FOR THE BOLD.
          </p>
          <div data-cta className="cta-wrap">
            <a href="#top" className="cta" onPointerMove={magnet} onPointerLeave={release} onClick={restart}>
              DISCOVER THE BREW
              <span className="cta__arrow" aria-hidden="true">
                →
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Aggiunge alla timeline principale le animazioni dei testi. */
export function buildTypeTimeline(tl: gsap.core.Timeline, root: HTMLElement) {
  const q = gsap.utils.selector(root);

  // apertura: il titolo sale via mentre la camera scende
  tl.to(q('[data-intro-char]'), { yPercent: -115, duration: 0.45, ease: 'power2.in', stagger: 0.016 }, 0.4);
  tl.to(q('[data-intro-hint]'), { autoAlpha: 0, duration: 0.3 }, 0.2);

  FLAVOURS.forEach((_, i) => {
    const s = chapterStart(i);
    const word = q(`[data-name="${i}"]`)[0];
    const chars = word.querySelectorAll('[data-char]');
    // il nome sale lettera per lettera quando la lattina atterra, poi scorre piano dietro di lei
    tl.fromTo(chars, { yPercent: 112 }, { yPercent: 0, duration: 0.55, ease: 'power3.out', stagger: 0.05 }, s + HOP_LAND);
    tl.fromTo(word, { xPercent: 3.5 }, { xPercent: -3.5, duration: CHAPTER, ease: 'none' }, s + 0.4);
    tl.to(chars, { yPercent: -112, duration: 0.38, ease: 'power2.in', stagger: 0.03 }, s + CHAPTER - 0.2);

    const info = q(`[data-info="${i}"]`)[0];
    tl.fromTo(
      info.querySelectorAll('[data-info-row]'),
      { autoAlpha: 0, y: 22 },
      { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out', stagger: 0.05 },
      s + HOP_LAND + 0.2,
    );
    tl.to(info, { autoAlpha: 0, y: -14, duration: 0.3, ease: 'power1.in' }, s + CHAPTER - 0.3);

    // finale: numero e nome salgono nella propria striscia
    tl.fromTo(
      q(`[data-poster="${i}"] [data-rise]`),
      { yPercent: 112 },
      { yPercent: 0, duration: 0.5, ease: 'power3.out', stagger: 0.07 },
      LINEUP + 1.15 + i * 0.14,
    );
  });

  // fascia finale con claim e CTA; la barra di avanzamento cambia colore per restare leggibile
  const band = LINEUP + 1.3;
  tl.fromTo(q('[data-band]'), { yPercent: 101 }, { yPercent: 0, duration: 0.55, ease: 'power3.out' }, band);
  tl.to(root.querySelector('.hud'), { '--hud-low': ICE, '--hud-bar': '#FFD600', duration: 0.3 }, band + 0.1);
  tl.fromTo(
    q('[data-claim-char]'),
    { yPercent: 112 },
    { yPercent: 0, duration: 0.45, ease: 'power3.out', stagger: 0.014 },
    band + 0.25,
  );
  tl.fromTo(q('[data-band-sub]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, band + 0.55);
  tl.fromTo(
    q('[data-cta]'),
    { autoAlpha: 0, y: 18 },
    { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' },
    band + 0.62,
  );
}
