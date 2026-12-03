import type gsap from 'gsap';
import { DURATION, fx } from './fx';

// Regia: un'unica timeline di 14 "secondi", fatta avanzare dallo scroll.
//  0.0 –  2.0  quattro punti visti dall'alto, la camera scende su HAZE
//  2.0 –  4.3  HAZE salta, atterra, il giallo allaga lo sfondo a cerchio
//  4.3 –  5.5  URTO      BLAZE entra da destra spingendo l'arancione e sbatte fuori HAZE
//  6.9 –  7.8  MARTELLO  PINE cade dall'alto e pianta BLAZE nel pavimento, il verde scende con lei
//  9.2 – 10.3  TAGLIO    una linea attraversa lo schermo e ridipinge la lattina: PINE diventa DUSK
// 11.6 – 14.0  le quattro tornano in fila, ognuna da dove era uscita, poi la fascia finale
//
// Le pose delle lattine e i passaggi di colore sono funzioni pure del tempo (lib/choreo.ts):
// qui restano solo i valori che hanno bisogno di una curva propria.

export const INTRO_END = 2.0;
export const LINEUP = 11.6;
/** salto di HAZE: stacco e atterraggio */
export const HOP: [number, number] = [2.05, 2.85];
/** istante in cui BLAZE tocca HAZE */
export const STRIKE = 4.9;
/** istante in cui PINE tocca il coperchio di BLAZE, e fine della pressa */
export const DROP = 7.3;
export const PRESS_END = 7.78;
/** passaggio della linea che trasforma PINE in DUSK */
export const SLICE: [number, number] = [9.2, 10.3];
/** quando la lattina di ogni capitolo è in scena (entra il nome) e quando il capitolo si chiude */
export const ARRIVE = [2.85, 5.02, 7.74, 9.9];
export const LEAVE = [3.95, 6.45, 8.9, 11.35];
/** finale: quando ogni lattina è al suo posto e accende la propria striscia */
export const SETTLE = [12.3, 12.42, 12.54, 12.62];

export function buildSceneTimeline(tl: gsap.core.Timeline) {
  tl.to(fx, { t: DURATION, duration: DURATION }, 0);
  tl.to(fx, { top: 0, duration: 1.5, ease: 'power2.inOut' }, 0.45);

  // il sole gira tra un capitolo e l'altro: le ombre ruotano come su una meridiana
  const sun: [number, number, number][] = [
    // [inizio, durata, azimut]
    [0.0, 2.0, -0.6],
    [2.0, 2.3, -0.32],
    [4.3, 1.1, 0.52],
    [5.4, 1.4, 0.68],
    [6.8, 1.0, -0.56],
    [7.8, 1.4, -0.34],
    [9.2, 1.1, 0.72],
    [10.3, 1.3, 0.54],
    [LINEUP, 1.2, 0.36],
    [LINEUP + 1.2, DURATION - LINEUP - 1.2, 0.26],
  ];
  sun.forEach(([at, duration, value], i) =>
    tl.to(fx, { sun: value, duration, ease: i % 2 === 0 && i > 1 ? 'power2.inOut' : 'sine.inOut' }, at),
  );

  tl.to(fx, { lineup: 1, duration: 1.1, ease: 'power2.inOut' }, LINEUP);
}
