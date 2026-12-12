// VISCERA — il marchio in forma di tracciati: lo stesso disegno dell'intestazione e di media/logo.svg.
// Il finale lo disegna su un canvas e ne campiona i pixel per dare un bersaglio a ogni particella.
/** Cellula in divisione: due cerchi fusi, due nuclei (riquadro 28 × 24, riempimento evenodd). */
export const MARK = 'M16.793 10.312A7 7 0 1 0 16.793 13.688A5 5 0 1 0 16.793 10.312ZM11.2 12a1.7 1.7 0 1 1-3.4 0a1.7 1.7 0 1 1 3.4 0ZM23 12a1.25 1.25 0 1 1-2.5 0a1.25 1.25 0 1 1 2.5 0Z';
/** Wordmark monolinea (riquadro 674 × 100, tratto). */
export const WORD = 'M0 0L42 100L84 0M124 0V100M222 16C214 4 202 0 194 0C176 0 166 10 166 25C166 40 178 46 194 50C210 54 222 60 222 75C222 90 212 100 194 100C184 100 172 96 164 84M352 18A50 50 0 1 0 352 82M448 0H392V100H448M392 50H438M488 100V0H520A27 27 0 0 1 520 54H488M518 54L550 100M590 100L632 0L674 100M607 64H657';
export const WORD_W = 674, WORD_H = 100, MARK_W = 28, MARK_H = 24;
