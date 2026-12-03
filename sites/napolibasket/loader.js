// Loader d'apertura, pulito: una sola idea. Lo stemma spento si riempie di colore dal basso mentre la pagina carica
// e una linea ciano cresce dal centro verso i bordi. A 100 lo stemma pulsa una volta e si ritira,
// poi lo schermo si apre in due lungo la linea (metà sopra in su, metà sotto in giù) e sotto c'è già l'hero.
import { gsap, reducedMotion } from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);

export function introLoader() {
  const root = $('.boot');
  if (!root) return { finish: () => Promise.resolve() };
  root.classList.add('is-live'); // JS presente: il fallback CSS non serve più

  const lit = $('.boot__lit', root), seam = $('.boot__seam', root), num = $('.boot__n', root);
  const mark = $('.boot__mark', root), count = $('.boot__count', root);
  const state = { p: 0 };
  const render = () => {
    const p = state.p;
    lit.style.clipPath = `inset(${((1 - p) * 100).toFixed(2)}% 0 0 0)`;
    seam.style.transform = `scaleX(${p})`;
    num.textContent = String(Math.round(p * 100)).padStart(3, '0');
  };
  render();

  if (reducedMotion) {
    return {
      finish: () => new Promise((res) => {
        state.p = 1; render();
        gsap.to(root, { autoAlpha: 0, duration: 0.4, onComplete: () => root.remove() });
        res();
      }),
    };
  }

  // ingresso: lo stemma spento sale piano, il contatore compare
  gsap.from(mark, { y: 16, autoAlpha: 0, duration: 0.9, ease: 'power3.out' });
  gsap.from(count, { autoAlpha: 0, duration: 0.8, delay: 0.2 });
  // avanzamento fino al 90% mentre la pagina carica; il resto quando è davvero pronta
  const prog = gsap.to(state, { p: 0.9, duration: 1.6, ease: 'power2.out', onUpdate: render });

  return {
    /** Chiude il loader; risolve quando lo schermo inizia ad aprirsi (lì parte l'intro dell'hero). */
    finish: () => new Promise((res) => {
      // il riempimento si vede sempre tutto: se la pagina è pronta prima, si aspetta la fine dell'avanzamento
      prog.then(() => close(res));
    }),
  };

  function close(res) {
    {
      const tl = gsap.timeline({ onComplete: () => root.remove() });
      tl.to(state, { p: 1, duration: 0.45, ease: 'power2.inOut', onUpdate: render })
        // a 100: lo stemma pulsa una volta e la linea si accende
        .to(mark, { scale: 1.08, duration: 0.22, ease: 'power2.out' })
        .to(seam, { boxShadow: '0 0 28px rgba(43,188,240,1)', duration: 0.22 }, '<')
        .to(mark, { scale: 0.92, autoAlpha: 0, duration: 0.35, ease: 'power3.in' }, '+=0.12')
        .to(count, { autoAlpha: 0, duration: 0.25 }, '<')
        // apertura in due lungo la linea
        .add(() => res(), '-=0.05')
        .to('.boot__half--t', { yPercent: -101, duration: 1, ease: 'power4.inOut' }, '>-0.05')
        .to('.boot__half--b', { yPercent: 101, duration: 1, ease: 'power4.inOut' }, '<')
        .to(seam, { scaleY: 3, autoAlpha: 0, duration: 0.5, ease: 'power2.out' }, '<0.15');
    }
  }
}
