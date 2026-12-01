'use client';

import gsap from 'gsap';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';

// Tipografia HTML sovrapposta alla scena, animata dalla stessa timeline dello scroll.
// Il livello "back" sta dietro al canvas trasparente: gli oggetti 3D passano davanti alle lettere.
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
    <div className="type-layer z-0" aria-hidden="true">
      {/* 01 — attraversa lo schermo in profondità */}
      <div data-t1 className="type-stage">
        <p className="type-giant text-ice">
          <span className="block whitespace-nowrap">
            <Chars text="NOT JUST" />
          </span>
          <span className="block whitespace-nowrap text-volt">
            <Chars text="BEER." />
          </span>
        </p>
      </div>

      {/* 02 — arriva dal fondo, l'ultima parola esplode */}
      <div data-t2 className="type-stage">
        <p className="type-giant type-giant--tight text-ice">
          <span className="block whitespace-nowrap">
            <span data-word data-lead className="inline-block will-change-transform">
              CRAFTED
            </span>{' '}
            <span data-word data-lead className="inline-block will-change-transform">
              TO
            </span>
          </span>
          <span data-word className="block whitespace-nowrap text-blaze will-change-transform">
            <Chars text="EXPLODE." attr="data-boom" />
          </span>
        </p>
      </div>

      {/* 06 — il marchio gigante dietro al prodotto */}
      <div data-hero className="hero-words">
        <span className="hero-word hero-word--left">
          <Chars text="WILD" attr="data-hero-char" />
        </span>
        <span className="hero-gap" />
        <span className="hero-word hero-word--right">
          <Chars text="HOP" attr="data-hero-char" />
        </span>
      </div>
    </div>
  );
}

export function TypographyFront() {
  const magnet = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    gsap.to(el, {
      x: (e.clientX - (r.left + r.width / 2)) * 0.28,
      y: (e.clientY - (r.top + r.height / 2)) * 0.4,
      duration: 0.35,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };
  const release = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
  };
  // WILD HOP è un brand immaginario: la CTA riporta all'inizio dell'esperienza
  const replay = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className="type-layer z-20">
      <div className="final">
        <p data-claim className="final__claim" aria-hidden="true">
          <span className="block whitespace-nowrap">
            <Chars text="BREAK THE" attr="data-claim-char" />
          </span>
          <span className="block whitespace-nowrap">
            <Chars text="ORDINARY." attr="data-claim-char" />
          </span>
        </p>
        <div className="final__side">
          <p data-sub className="final__sub">
            CRAFTED FOR THE BOLD.
          </p>
          {/* la timeline anima il contenitore, il magnete solo il pulsante: nessun conflitto tra i due */}
          <div data-cta className="cta-wrap">
            <a href="#top" className="cta" onPointerMove={magnet} onPointerLeave={release} onClick={replay}>
              <span className="cta__label">DISCOVER THE BREW</span>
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

/** Aggiunge alla timeline di regia i movimenti della tipografia (stessi tempi delle scene 3D). */
export function buildTypeTimeline(tl: gsap.core.Timeline, root: HTMLElement) {
  const q = gsap.utils.selector(root);

  // 01 — NOT JUST BEER.: entra dal fondo a destra, esce verso l'obiettivo a sinistra
  const t1 = q('[data-t1] [data-char]');
  tl.fromTo(
    t1,
    { autoAlpha: 0, z: -1600, rotationY: -78, xPercent: 150 },
    { autoAlpha: 1, z: 0, rotationY: 0, xPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.028 },
    0.38,
  );
  tl.to(t1, { autoAlpha: 0, z: 720, rotationY: 58, xPercent: -190, duration: 0.5, ease: 'power2.in', stagger: 0.024 }, 1.5);

  // 02 — CRAFTED TO EXPLODE.
  const words = q('[data-t2] [data-word]');
  const lead = q('[data-t2] [data-lead]');
  const boom = q('[data-t2] [data-boom]');
  tl.fromTo(
    words,
    { autoAlpha: 0, z: -1300, rotationX: 82, yPercent: 70 },
    { autoAlpha: 1, z: 0, rotationX: 0, yPercent: 0, duration: 0.5, ease: 'power3.out', stagger: 0.1 },
    2.3,
  );
  tl.to(lead, { autoAlpha: 0, z: 480, yPercent: -90, duration: 0.42, ease: 'power2.in', stagger: 0.05 }, 3.45);
  const n = boom.length;
  tl.to(
    boom,
    {
      x: (i: number) => `${(i - (n - 1) / 2) * 15}vw`,
      y: (i: number) => `${(i % 2 === 0 ? -1 : 1) * (14 + ((i * 37) % 23))}vh`,
      z: (i: number) => 260 + ((i * 53) % 300),
      rotation: (i: number) => (i % 2 === 0 ? -1 : 1) * (25 + ((i * 29) % 60)),
      autoAlpha: 0,
      duration: 0.55,
      ease: 'power2.in',
    },
    3.42,
  );

  // 06 — WILD HOP / BREAK THE ORDINARY. / CRAFTED FOR THE BOLD. / CTA
  tl.fromTo(
    q('[data-hero-char]'),
    { autoAlpha: 0, yPercent: 60, rotationX: -75, z: -400 },
    { autoAlpha: 1, yPercent: 0, rotationX: 0, z: 0, duration: 0.65, ease: 'power3.out', stagger: 0.055 },
    10.2,
  );
  tl.fromTo(
    q('[data-claim-char]'),
    { autoAlpha: 0, yPercent: 110 },
    { autoAlpha: 1, yPercent: 0, duration: 0.4, ease: 'power3.out', stagger: 0.014 },
    10.8,
  );
  tl.fromTo(q('[data-sub]'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 11.15);
  tl.fromTo(q('[data-cta]'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 11.3);

  return tl;
}
