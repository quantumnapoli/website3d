import { leanLine } from './choreo';

// Stato condiviso della scheda prodotto: lo scrive l'interfaccia (ProductSheet), lo legge la lattina 3D (ProductViewer).
// Il "taglio" è lo stesso dell'esperienza: una linea inclinata attraversa lo schermo; da un lato c'è ciò che
// entra, dall'altro ciò che esce. Vale per l'apertura (pagina → birra), per il cambio (birra → birra) e per
// la chiusura (birra → pagina).

export const sheetFx = {
  /** birra mostrata (indice), -1 se nessuna: sotto c'è la pagina */
  current: -1,
  /** birra che sta entrando con il taglio, -1 se sta rientrando la pagina */
  incoming: -1,
  cutting: false,
  /** avanzamento lineare del taglio, 0..1 */
  p: 0,
  /** avanzamento della linea, 0..1 (rallenta al centro, dove passa sulla lattina) */
  s: 0,
  /** +1: la linea va da sinistra a destra e ciò che entra sta a sinistra; -1: il contrario */
  dir: 1,
  /** posizione della linea sullo schermo (x in frazioni di larghezza, in alto e in basso) */
  top: 0,
  bottom: 0,
  /** rotazione della lattina data dal trascinamento e dai cambi */
  spin: 0,
  velocity: 0,
  dragging: false,
  /** ridisegna i ritagli CSS; lo chiama il frame 3D, così colore e lattina cambiano nello stesso fotogramma */
  paint: null as null | (() => void),
  /** vero mentre il canvas 3D della scheda sta renderizzando */
  live: false,
};

const line = { top: 0, bottom: 0 };

/** Aggiorna la posizione della linea di taglio per lo schermo dato. */
export function sheetLine(aspect: number) {
  leanLine(sheetFx.dir > 0 ? sheetFx.s : 1 - sheetFx.s, aspect, line);
  sheetFx.top = line.top;
  sheetFx.bottom = line.bottom;
}

// La scheda si apre da più punti della pagina (gamma, poster finale, piede): un solo ingresso per tutti.
export const sheetBus = { open: null as null | ((index: number, from?: Element | null) => void) };

/** Apre la scheda della birra `index`. `from` è il pulsante premuto: il taglio parte dal suo lato. */
export function openSheet(index: number, from?: Element | null) {
  sheetBus.open?.(index, from);
}
