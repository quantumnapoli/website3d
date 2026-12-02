import type gsap from 'gsap';
import { DURATION, fx } from './fx';
import { CHAPTER_AZIMUTH } from './camera';
import { COUNT } from './flavours';

// Regia: un'unica timeline di 14 "secondi", fatta avanzare dallo scroll.
//  0.0 –  2.0  quattro punti visti dall'alto, la camera scende e diventano lattine
//  2.0 – 11.6  quattro capitoli da 2.4: la lattina salta, atterra, il suo colore allaga lo sfondo
// 11.6 – 14.0  allineamento: una striscia di colore per ogni lattina, poi la fascia finale

export const INTRO_END = 2.0;
export const CHAPTER = 2.4;
export const LINEUP = INTRO_END + CHAPTER * COUNT; // 11.6
export const HOP_START = 0.05;
export const HOP_LAND = 0.85;
export const chapterStart = (i: number) => INTRO_END + CHAPTER * i;

const TAU = Math.PI * 2;

export function buildSceneTimeline(tl: gsap.core.Timeline) {
  tl.to(fx, { t: DURATION, duration: DURATION }, 0);
  tl.to(fx, { top: 0, duration: 1.5, ease: 'power2.inOut' }, 0.45);

  // il sole gira tra un capitolo e l'altro: le ombre ruotano come su una meridiana
  const sun: [number, number, number][] = [
    // [inizio, durata, azimut]
    [0.0, 2.0, -0.6],
    [2.0, 2.4, -0.32],
    [4.4, 1.0, 0.52],
    [5.4, 1.4, 0.68],
    [6.8, 1.0, -0.56],
    [7.8, 1.4, -0.34],
    [9.2, 1.0, 0.72],
    [10.2, 1.4, 0.54],
    [LINEUP, 1.2, 0.36],
    [LINEUP + 1.2, DURATION - LINEUP - 1.2, 0.26],
  ];
  sun.forEach(([at, duration, value], i) =>
    tl.to(fx, { sun: value, duration, ease: i % 2 === 0 && i > 1 ? 'power2.inOut' : 'sine.inOut' }, at),
  );

  fx.cans.forEach((c, i) => {
    const s = chapterStart(i);
    const az = CHAPTER_AZIMUTH[i];
    // salto con giro completo: la lattina si presenta di fronte alla camera
    tl.to(c, { hop: 1, duration: HOP_LAND - HOP_START }, s + HOP_START);
    tl.to(c, { turn: TAU + az - 0.42, duration: 0.95, ease: 'power2.out' }, s + HOP_START);
    // all'atterraggio il colore si allarga dalla base
    tl.to(c, { flood: 1, duration: 0.8, ease: 'power2.out' }, s + HOP_LAND);
    // poi ruota piano per farsi leggere
    tl.to(c, { turn: TAU + az + 0.4, duration: CHAPTER - 1.05, ease: 'sine.inOut' }, s + 1.0);

    // finale: onda di salti, ogni lattina torna frontale e accende la propria striscia
    const w = LINEUP + 0.25 + i * 0.14;
    tl.to(c, { hop2: 1, duration: 0.7 }, w);
    tl.to(c, { turn: TAU * 2, duration: 0.95, ease: 'power2.inOut' }, w - 0.1);
    tl.to(c, { stripe: 1, duration: 0.6, ease: 'power3.out' }, w + 0.7);
  });

  tl.to(fx, { lineup: 1, duration: 1.1, ease: 'power2.inOut' }, LINEUP);
}
