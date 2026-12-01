import type gsap from 'gsap';
import { DURATION, fx } from './fx';

// Le sei scene sulla timeline di regia (in secondi di registrazione).
export const SCENES = [
  { id: '01', name: 'THE SPARK', from: 0, to: 2 },
  { id: '02', name: 'THE INGREDIENTS', from: 2, to: 4 },
  { id: '03', name: 'THE CAN IS BORN', from: 4, to: 6 },
  { id: '04', name: 'THE IMPACT', from: 6, to: 8 },
  { id: '05', name: 'REBIRTH', from: 8, to: 10 },
  { id: '06', name: 'FINAL HERO', from: 10, to: 12 },
] as const;

const PI = Math.PI;

/**
 * Timeline unica di tutte le trasformazioni 3D. Ogni tween scrive su `fx`;
 * ScrollTrigger la fa avanzare e arretrare (scrub), quindi tutto è reversibile e si può fermare ovunque.
 */
export function buildSceneTimeline(tl: gsap.core.Timeline) {
  const to = (vars: Partial<typeof fx>, at: number, duration: number, ease = 'none') =>
    tl.to(fx, { ...vars, duration, ease }, at);

  // tempo di regia: guida il percorso continuo della camera
  to({ t: DURATION }, 0, DURATION);

  // 01 — THE SPARK
  to({ dustIn: 1 }, 0.08, 0.9, 'power1.out');
  to({ vortex: 1 }, 0.75, 1.3, 'power2.inOut');
  to({ spin: 15 }, 0.55, 3.0, 'power1.in');

  // 02 — THE INGREDIENTS
  to({ emerge: 1 }, 1.7, 1.4, 'power1.out');
  to({ vortexOut: 1 }, 2.25, 1.2, 'power1.inOut');
  to({ orbit: 5.6 }, 1.7, 2.8);
  to({ converge: 1 }, 3.3, 1.1, 'power2.inOut');
  to({ metalize: 1 }, 3.65, 0.6);

  // 03 — THE CAN IS BORN (base, cilindro, chiusura, linguetta, colori, logo)
  to({ toCan: 1 }, 3.75, 1.0, 'power2.inOut');
  to({ build: 1 }, 4.2, 1.15);
  to({ lid: 1 }, 5.2, 0.35, 'power2.out');
  to({ tab: 1 }, 5.45, 0.22, 'back.out(2.4)');
  to({ paint: 1 }, 5.42, 0.45, 'power1.inOut');
  to({ logo: 1 }, 5.72, 0.36);
  to({ canRot: 2 * PI }, 4.0, 2.0, 'power1.out');

  // 04 — THE IMPACT
  to({ canRot: 8 * PI }, 6.0, 0.95, 'power2.in');
  to({ pulse: 1 }, 6.3, 0.6, 'power1.inOut');
  to({ crack: 1 }, 6.45, 0.45, 'power2.in');
  to({ explode: 1 }, 6.9, 0.9, 'power3.out');
  to({ twist: 0.55 }, 6.9, 0.9, 'power2.out');
  to({ wave: 1 }, 6.92, 1.1, 'power2.out');
  to({ burst: 1 }, 6.9, 1.2, 'power2.out');
  to({ blast: 1 }, 6.9, 1.1, 'power2.out');
  to({ immerse: 1 }, 7.42, 0.45, 'power1.in');

  // 05 — REBIRTH
  to({ canRot: 9 * PI - 0.45 }, 6.95, 3.05, 'power2.out');
  to({ immerse: 0 }, 8.1, 0.5, 'power1.out');
  to({ waveOut: 1 }, 8.2, 1.0, 'power2.inOut');
  to({ twist: -2.3 }, 8.3, 1.3);
  to({ burst: 0 }, 8.35, 1.1, 'power2.in');
  to({ explode: 0 }, 8.45, 1.15, 'power2.inOut');
  to({ crack: 0 }, 9.25, 0.5);
  to({ ring: 1 }, 9.05, 1.15, 'power2.inOut');
  to({ condense: 1 }, 9.5, 0.8);

  // 06 — FINAL HERO
  to({ canRot: 9 * PI + 0.2 }, 10.0, 2.0, 'sine.inOut');
  to({ beam: 1 }, 10.3, 1.4, 'sine.inOut');

  return tl;
}
