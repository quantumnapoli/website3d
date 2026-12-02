// Stato di regia condiviso: la timeline GSAP scrive qui, i componenti 3D leggono a ogni frame.
// Tutto è funzione pura dell'avanzamento dello scroll: scorrendo indietro la scena si inverte.

export const DURATION = 14; // secondi "di regia" della timeline

/** distanza tra le lattine: vicine nella vista dall'alto, larghe nei capitoli (in scena resta la protagonista) */
export const topSpacing = (aspect: number) => (aspect < 0.8 ? 1.3 : 1.7);
export const SPACING = 4.2;
/** altezza massima del salto */
export const HOP_HEIGHT = 0.76;

export type CanFx = {
  /** salto del capitolo, 0..1 (la quota è una parabola: 0 a terra, 1 di nuovo a terra) */
  hop: number;
  /** salto dell'allineamento finale */
  hop2: number;
  /** rotazione sull'asse verticale, in radianti */
  turn: number;
  /** allagamento del colore sullo sfondo, 0..1 */
  flood: number;
  /** striscia di colore del finale, 0..1 */
  stripe: number;
};

const can = (): CanFx => ({ hop: 0, hop2: 0, turn: 0, flood: 0, stripe: 0 });

export const fx = {
  t: 0,
  /** peso della vista dall'alto iniziale (1 = quattro punti visti dall'alto) */
  top: 1,
  /** peso dell'allineamento finale */
  lineup: 0,
  /** azimut del sole in radianti: fa ruotare le ombre come una meridiana */
  sun: -0.7,
  cans: [can(), can(), can(), can()],
};

export type Fx = typeof fx;

// Misure dello schermo e punti da cui parte l'allagamento del colore (base di ogni lattina, 0..1).
export const stage = {
  aspect: 1.6,
  /** frazione dell'altezza in cui inizia la fascia finale */
  bandTop: 0.76,
  origins: [
    { x: 0.2, y: 0.7 },
    { x: 0.4, y: 0.7 },
    { x: 0.6, y: 0.7 },
    { x: 0.8, y: 0.7 },
  ],
};

/** Distanza tra le lattine nell'allineamento finale: ognuna al centro di un quarto di schermo. */
export function lineupSpacing(aspect: number) {
  return Math.max(1.15, 1.4 * aspect);
}

/** Distanza corrente tra le lattine. */
export function spacing(aspect: number) {
  const d = SPACING + (topSpacing(aspect) - SPACING) * fx.top;
  return d + (lineupSpacing(aspect) - d) * fx.lineup;
}

/** Posizione orizzontale della lattina `i`. */
export function canX(i: number, aspect: number) {
  return (i - 1.5) * spacing(aspect);
}

/** Quota della lattina `i` (parabola del salto). */
export function canLift(c: CanFx) {
  return HOP_HEIGHT * 4 * (c.hop * (1 - c.hop) + 0.62 * c.hop2 * (1 - c.hop2));
}

// Puntatore normalizzato (-1..1). `x/y` è il valore grezzo, `sx/sy` quello smorzato usato dalla scena.
export const pointer = { x: 0, y: 0, sx: 0, sy: 0, active: false };

// Profilo di qualità deciso una volta al mount.
export type Quality = {
  mobile: boolean;
  reducedMotion: boolean;
  labelWidth: number;
  segments: number;
  dpr: [number, number];
};

export function detectQuality(): Quality {
  const mobile =
    typeof window !== 'undefined' &&
    (window.matchMedia('(max-width: 820px)').matches || window.matchMedia('(pointer: coarse)').matches);
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return mobile
    ? { mobile, reducedMotion, labelWidth: 1024, segments: 64, dpr: [1, 2] }
    : { mobile, reducedMotion, labelWidth: 2048, segments: 112, dpr: [1, 2] };
}
