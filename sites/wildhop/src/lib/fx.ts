// Stato di regia condiviso: la timeline GSAP scrive qui, i componenti 3D leggono a ogni frame.
// Tutto è funzione pura dell'avanzamento dello scroll: scorrendo indietro la scena si inverte.

export const DURATION = 14; // secondi "di regia" della timeline

/** distanza tra le lattine nella vista dall'alto */
export const topSpacing = (aspect: number) => (aspect < 0.8 ? 1.3 : 1.7);
/** altezza massima del salto */
export const HOP_HEIGHT = 0.76;

export const fx = {
  t: 0,
  /** peso della vista dall'alto iniziale (1 = quattro punti visti dall'alto) */
  top: 1,
  /** peso dell'allineamento finale */
  lineup: 0,
  /** azimut del sole in radianti: fa ruotare le ombre come una meridiana */
  sun: -0.7,
};

export type Fx = typeof fx;

// Misure dello schermo e punti, in frazioni di schermo (0..1), su cui si appoggiano i passaggi di colore.
export const stage = {
  aspect: 1.6,
  /** frazione dell'altezza in cui inizia la fascia finale */
  bandTop: 0.76,
  /** dove cade la base di ogni lattina */
  origins: [
    { x: 0.2, y: 0.7 },
    { x: 0.4, y: 0.7 },
    { x: 0.6, y: 0.7 },
    { x: 0.8, y: 0.7 },
  ],
  /** urto: x del punto di contatto tra le due lattine */
  strikeX: 1,
  /** martello: y della base della lattina che scende */
  dropY: 0,
  /** taglio: x della linea in alto e in basso allo schermo */
  sliceTop: 0,
  sliceBottom: 0,
  /** ridisegna lo sfondo subito dopo l'aggiornamento della camera, nello stesso frame del canvas */
  paint: null as null | (() => void),
};

// Scatto di prodotto: quando `index` >= 0 la scena mostra una sola lattina in posa da catalogo.
// Serve a generare le immagini delle schede prodotto dallo stesso modello 3D.
export const shot = { index: -1, crop: 1 };

/** Distanza tra le lattine nell'allineamento finale: ognuna al centro di un quarto di schermo. */
export function lineupSpacing(aspect: number) {
  return Math.max(1.15, 1.4 * aspect);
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
