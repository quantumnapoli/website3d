'use client';
import { useEffect } from 'react';
import { gsap, ScrollTrigger, initMotion } from '@lab/kit/motion';

/**
 * Regia secondaria (grammatica di montaggio), dichiarata nel markup con attributi:
 *  data-iris      apertura a iride (clip-path circle) legata allo scroll
 *  data-cut       stacco netto: l'elemento compare di colpo (nessuna dissolvenza)
 *  data-dissolve  dissolvenza incrociata legata allo scroll
 *  data-dolly     carrellata laterale (x) legata allo scroll, valore = ampiezza in vw
 *  data-develop   "sviluppo": da bianco e nero a colore all'ingresso
 *  .ciak          il ciak batte all'ingresso della scena
 * Più le scene pinnate: intervallo (iris tra atti), cartellone (carrellata orizzontale), titoli di coda.
 */
export default function Direction() {
  useEffect(() => {
    initMotion();
    const mm = gsap.matchMedia();
    let started = false;
    const start = () => {
    if (started) return;
    started = true;

    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
      },
      (ctx) => {
        const { motion, desktop } = ctx.conditions as Record<string, boolean>;
        if (!motion) return;

        // ciak: la stecca si chiude quando la scena entra
        gsap.utils.toArray<HTMLElement>('.ciak').forEach((c) => {
          const arm = c.querySelector('.ciak-arm');
          if (!arm) return;
          gsap.fromTo(arm, { rotate: -24 }, { rotate: 0, duration: 0.22, ease: 'power4.in', scrollTrigger: { trigger: c, start: 'top 85%', toggleActions: 'play none none reset' } });
        });

        // stacchi netti: IntersectionObserver (nessuna lettura di layout), l'elemento appare di colpo
        document.documentElement.classList.add('motion');
        const io = new IntersectionObserver(
          (entries) => entries.forEach((e) => {
            const el = e.target as HTMLElement;
            if (e.isIntersecting) el.classList.add(el.hasAttribute('data-develop') ? 'is-dev' : 'is-on');
            else if (e.boundingClientRect.top > 0) el.classList.remove('is-on', 'is-dev');
          }),
          { rootMargin: '0px 0px -12% 0px' },
        );
        document.querySelectorAll('[data-cut], [data-develop]').forEach((el) => io.observe(el));

        // dissolvenze incrociate
        gsap.utils.toArray<HTMLElement>('[data-dissolve]').forEach((el) => {
          // a tempo, non legata allo scroll: il testo non resta mai fermo a metà opacità (contrasto WCAG 1.4.3)
          gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } });
        });

        // iris wipe
        gsap.utils.toArray<HTMLElement>('[data-iris]').forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: 'circle(6% at 50% 50%)' },
            { clipPath: 'circle(75% at 50% 50%)', ease: 'power1.in', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 15%', scrub: true } },
          );
        });

        // carrellate laterali
        gsap.utils.toArray<HTMLElement>('[data-dolly]').forEach((el) => {
          const amp = Number(el.dataset.dolly || 6) * (desktop ? 1 : 0.5);
          gsap.fromTo(el, { xPercent: 0, x: () => (innerWidth * amp) / 100 }, { x: () => (-innerWidth * amp) / 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
        });

        // CARTELLONE: carrellata orizzontale pinnata (solo desktop; su mobile scorrimento touch nativo)
        if (desktop) {
          const wrap = document.querySelector<HTMLElement>('.cartellone');
          const track = document.querySelector<HTMLElement>('.cartellone-track');
          if (wrap && track) {
            const dist = () => Math.max(0, track.scrollWidth - innerWidth);
            gsap.to(track, {
              x: () => -dist(),
              ease: 'none',
              scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.4, invalidateOnRefresh: true },
            });
            // ogni locandina: il packshot scorre più lento (profondità 2.5D)
            gsap.utils.toArray<HTMLElement>('.poster-pack').forEach((p) => {
              gsap.fromTo(p, { xPercent: 9 }, { xPercent: -9, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${dist()}`, scrub: true, invalidateOnRefresh: true } });
            });
          }
        }

        // INTERVALLO → Secondo tempo: iride che si apre sull'atto II (pinnata)
        const inter = document.querySelector<HTMLElement>('.intervallo');
        if (inter) {
          const tl = gsap.timeline({ scrollTrigger: { trigger: inter, start: 'top top', end: '+=140%', pin: true, scrub: 0.3 } });
          tl.fromTo('.intervallo-iris', { clipPath: 'circle(0% at 50% 52%)' }, { clipPath: 'circle(80% at 50% 52%)', ease: 'power2.in', duration: 1 }, 0.15)
            .set('.intervallo-card', { autoAlpha: 0 }, 0.55) // stacco netto
            .fromTo('.intervallo-act2', { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 0.35 }, 0.6)
            .to({}, { duration: 0.2 });
        }

        // TITOLI DI CODA: il rullo sale con lo scroll
        const credits = document.querySelector<HTMLElement>('.coda');
        const roll = document.querySelector<HTMLElement>('.coda-roll');
        if (credits && roll) {
          // il rullo entra dal basso e si ferma con la CTA finale a ~80% dell'altezza: nessun vuoto prima del footer
          const y0 = () => innerHeight * 0.55;
          const y1 = () => Math.min(0, innerHeight * 0.82 - roll.scrollHeight);
          gsap.fromTo(roll, { y: y0 }, { y: y1, ease: 'none', scrollTrigger: { trigger: credits, start: 'top top', end: () => `+=${y0() - y1()}`, pin: true, scrub: 0.3, invalidateOnRefresh: true } });
        }
        return () => {
          io.disconnect();
          document.documentElement.classList.remove('motion');
        };
      },
    );

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    };
    // la regia secondaria si arma al primo gesto (scroll, tocco, tasto, clic): tutto ciò che anima è sotto la piega,
    // quindi il primo paint e il main thread del caricamento restano liberi. Senza gesto non serve.
    const events = ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    // mai dentro l'handler dell'input (INP): la regia si costruisce dopo il paint successivo
    const onGesture = () => requestAnimationFrame(() => setTimeout(start, 0));
    events.forEach((ev) => window.addEventListener(ev, onGesture, { once: true, passive: true }));
    // immagini lazy: ricalcola i trigger quando il layout si stabilizza
    const refresh = () => { if (started) { ScrollTrigger.sort(); ScrollTrigger.refresh(); } };
    if (document.readyState !== 'complete') window.addEventListener('load', refresh, { once: true });
    return () => {
      window.removeEventListener('load', refresh);
      events.forEach((ev) => window.removeEventListener(ev, onGesture));
      mm.revert();
    };
  }, []);
  return null;
}
