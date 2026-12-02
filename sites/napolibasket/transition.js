// Transizione tra le pagine: quattro lame diagonali chiudono lo schermo, al centro lo stemma del Napoli
// si accende dentro un anello neon che si disegna; nella pagina d'arrivo lo stemma fa un lampo,
// le lame si aprono verso l'alto e la pagina si rivela.
import { gsap, reducedMotion } from './_shared/engine/core.js';

const $ = (s) => document.querySelector(s);

function parts() {
  const v = $('.veil');
  return v ? { v, label: v.querySelector('.veil__label'), blades: v.querySelectorAll('.veil__b'), logo: v.querySelector('.veil__logo'), ring: v.querySelector('.veil__ring circle'), flash: v.querySelector('.veil__flash') } : null;
}

/** Copre la pagina e poi naviga; label è il nome della destinazione mostrato sotto lo stemma. */
export function veilOut(href, label = '') {
  const P = parts();
  if (!P || reducedMotion) { location.href = href; return; }
  if (P.label) P.label.textContent = label;
  const len = 2 * Math.PI * 92;
  gsap.set(P.v, { autoAlpha: 1 });
  gsap.set(P.blades, { yPercent: 110 });
  gsap.set(P.logo, { autoAlpha: 0, scale: 0.6, rotation: -12 });
  gsap.set(P.ring, { strokeDasharray: len, strokeDashoffset: len });
  gsap.timeline({ onComplete: () => { location.href = href; } })
    .to(P.blades, { yPercent: 0, duration: 0.6, stagger: 0.06, ease: 'power4.inOut' }, 0)
    .to(P.logo, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(1.8)' }, 0.42)
    .to(P.ring, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, 0.45)
    .fromTo(P.label, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' }, 0.6)
    .to({}, { duration: 0.15 });
}

/** Rivela la pagina partendo dallo stato coperto (stemma al centro). Ritorna la timeline. */
export function veilIn() {
  const P = parts();
  if (!P) return gsap.timeline();
  P.v.classList.remove('is-hold');
  if (reducedMotion) { gsap.set(P.v, { autoAlpha: 0 }); return gsap.timeline(); }
  const len = 2 * Math.PI * 92;
  gsap.set(P.v, { autoAlpha: 1 });
  gsap.set(P.blades, { yPercent: 0 });
  gsap.set(P.logo, { autoAlpha: 1, scale: 1 });
  gsap.set(P.ring, { strokeDasharray: len, strokeDashoffset: 0 });
  return gsap.timeline({ onComplete: () => gsap.set(P.v, { autoAlpha: 0 }) })
    .to(P.ring, { rotation: 200, transformOrigin: '50% 50%', duration: 0.7, ease: 'power2.in' }, 0)
    .fromTo(P.flash, { scale: 0.2, autoAlpha: 0 }, { scale: 2.6, autoAlpha: 1, duration: 0.35, ease: 'power2.out' }, 0.45)
    .to(P.flash, { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.8)
    .to(P.logo, { scale: 1.18, duration: 0.25, ease: 'power2.out' }, 0.45)
    .to(P.logo, { scale: 0.4, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, 0.7)
    .to(P.label, { y: -20, autoAlpha: 0, duration: 0.35, ease: 'power3.in' }, 0.65)
    .to(P.blades, { yPercent: -110, duration: 0.8, stagger: { each: 0.07, from: 'center' }, ease: 'power4.inOut' }, 0.75);
}

/** Tornando indietro col browser (bfcache) il velo non deve restare chiuso. */
export function veilReset() {
  window.addEventListener('pageshow', (e) => {
    const P = parts();
    if (P && e.persisted) { P.v.classList.remove('is-hold'); gsap.set(P.v, { autoAlpha: 0 }); }
  });
}
