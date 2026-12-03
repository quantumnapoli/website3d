import { CAN } from './canGeometry';
import { COUNT, FLAVOURS } from './flavours';
import { fx, pointer, topSpacing } from './fx';

// La vista dall'alto iniziale non resta ferma.
//
// - Una lampada sospesa sopra il tavolo fa le ombre: quando nessuno la tocca oscilla piano come un pendolo
//   e le ombre ondeggiano a ventaglio; con il mouse (o tenendo il dito sullo schermo) va dove sta il
//   puntatore: le ombre si aprono a raggiera dal punto illuminato, le lattine si piegano verso la luce,
//   intorno alla lampada il pavimento è chiaro e verso i bordi si scurisce.
// - A terra passano delle fasce di colore, una per gusto e a turno, con lo stesso taglio inclinato del
//   resto del sito. Quando una fascia passa sotto una lattina la lattina salta e fa un quarto di giro;
//   quella del colore della fascia salta più in alto e fa mezzo giro.
//
// Tutto pesa `w`, che va a zero appena la camera comincia a scendere: la coreografia dello scroll resta
// quella di sempre. Con "riduci movimento" restano la lampada ferma e le ombre, niente salti né fasce.

/** quota della lampada sopra il pavimento */
export const LAMP_Y = 7.2;
/** inclinazione delle fasce (come la linea di taglio): x si sposta di LEAN per unità di z */
const LEAN = 0.35;
const BAND_WIDTH = 1.35;
/** ogni quanto parte una fascia, quanto dura l'attraversamento */
const PERIOD = 4.2;
const CROSS = 2.5;
/** ritardo della prima fascia dalla comparsa della scena */
const FIRST = 0.15;

export const hero = {
  /** la scena è comparsa: da qui parte l'orologio dell'animazione */
  live: false,
  time: 0,
  reduced: false,
  /** peso del movimento (fasce, salti, inclinazioni): 1 nella vista dall'alto */
  w: 0,
  /** peso della lampada rispetto al sole: 1 nella vista dall'alto, anche con "riduci movimento" */
  lampW: 1,
  /** posizione della lampada (mondo) */
  lamp: { x: 0, y: LAMP_Y, z: -3.2 },
  /** 0 lampada che oscilla da sola, 1 lampada sotto il puntatore */
  follow: 0,
  /** punto del pavimento sotto il puntatore, calcolato dalla camera del frame precedente */
  cursor: { x: 0, z: 0, ok: false },
  /** fascia di colore: posizione lungo x (a z = 0), larghezza, inclinazione, opacità, colore (indice) */
  band: { pos: -99, width: BAND_WIDTH, lean: LEAN, alpha: 0, color: 0 },
  /** per lattina: quota, inclinazioni e giro aggiunti alla posa */
  y: [0, 0, 0, 0],
  rx: [0, 0, 0, 0],
  rz: [0, 0, 0, 0],
  ry: [0, 0, 0, 0],
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

/** metà della larghezza inquadrata nella vista dall'alto, in unità del mondo (approssimata) */
function halfWidth(aspect: number) {
  const portrait = aspect < 0.75;
  return ((3 * topSpacing(aspect) + 1 + (portrait ? 0.5 : 1.7)) / 2) * 1.05;
}

/** Avanza l'animazione della vista dall'alto di `dt` secondi. */
export function stepHero(dt: number, aspect: number) {
  const h = hero;
  const still = h.reduced;
  if (h.live && !still) h.time += dt;
  const top = fx.top;
  h.lampW = smooth(0.15, 0.95, top);
  h.w = still || !h.live ? 0 : smooth(0.55, 1, top);

  // ---------- lampada ----------
  const half = halfWidth(aspect);
  const t = h.time;
  // pendolo: oscilla in larghezza, con un piccolo otto in profondità
  const sx = still ? 0 : 0.78 * half * Math.sin((TAU * t) / 9);
  const sz = -3.2 + (still ? 0 : 0.55 * Math.sin((2 * TAU * t) / 9));
  const want = !still && pointer.active && h.cursor.ok ? 1 : 0;
  h.follow += (want - h.follow) * (1 - Math.exp(-dt * (want ? 4 : 1.6)));
  const cx = Math.max(-half - 1, Math.min(half + 1, h.cursor.x));
  const cz = Math.max(-4.5, Math.min(3.5, h.cursor.z));
  const tx = sx + (cx - sx) * h.follow;
  const tz = sz + (cz - sz) * h.follow;
  const k = still ? 1 : 1 - Math.exp(-dt * 7);
  h.lamp.x += (tx - h.lamp.x) * k;
  h.lamp.z += (tz - h.lamp.z) * k;

  // ---------- fasce di colore e salti ----------
  const spacing = topSpacing(aspect);
  const reach = half + BAND_WIDTH + LEAN * 4 + 0.5;
  const u = t - FIRST;
  const n = Math.max(0, Math.floor(u / PERIOD));
  const phase = u - n * PERIOD;
  const s = u < 0 ? 0 : clamp01(phase / CROSS);
  // quasi a velocità costante, con un minimo di avvio e frenata
  const e = 0.65 * s + 0.35 * s * s * (3 - 2 * s);
  const crossing = u >= 0 && phase < CROSS;
  h.band.pos = crossing ? -reach + 2 * reach * e : -99;
  h.band.alpha = crossing ? h.w : 0;
  h.band.color = n % COUNT;

  for (let i = 0; i < COUNT; i++) {
    const x = (i - 1.5) * spacing;
    const match = h.band.color === i;
    // salto: comincia quando il bordo della fascia arriva alla lattina, finisce dopo che è passata
    const p = crossing ? clamp01((h.band.pos - x + 0.9) / 2.4) : u < 0 ? 0 : 1;
    const arc = 4 * p * (1 - p);
    h.y[i] = arc * (match ? 0.95 : 0.42);
    // giri: un quarto per ogni fascia passata, uno in più per quelle del proprio colore
    const done = u < 0 ? 0 : n + Math.floor((n - i + COUNT - 1) / COUNT) * (n > i ? 1 : 0);
    const turn = (done + smooth(0, 1, p) * (match ? 2 : 1)) * (Math.PI / 2);
    // mezzo giro al massimo da disfare quando la camera scende
    const dir = i % 2 === 0 ? 1 : -1;
    h.ry[i] = dir * (((turn + Math.PI) % TAU) - Math.PI);
    // la fascia spinge: la lattina si piega all'indietro e poi in avanti
    const push = -Math.sin(TAU * p) * (match ? 0.2 : 0.12);

    // si piega verso la lampada (di più quando la lampada è il puntatore)
    const lx = h.lamp.x - x;
    const lz = h.lamp.z;
    const d = Math.hypot(lx, lz);
    const lean = (0.05 + 0.11 * h.follow) * smooth(0.2, 1.6, d);
    const nx = d > 1e-4 ? lx / d : 0;
    const nz = d > 1e-4 ? lz / d : 0;
    h.rz[i] = -nx * lean + push;
    h.rx[i] = nz * lean;
  }
}

/** colore (sRGB, 0..1) della fascia `i`: lo stesso del fondo CSS */
export function bandColor(i: number, out: { r: number; g: number; b: number }) {
  const hex = FLAVOURS[i].color;
  out.r = parseInt(hex.slice(1, 3), 16) / 255;
  out.g = parseInt(hex.slice(3, 5), 16) / 255;
  out.b = parseInt(hex.slice(5, 7), 16) / 255;
  return out;
}

/** quota del piede della lattina quando poggia sul bordo inclinata di `tilt` radianti */
export const rimLift = (tilt: number) => CAN.R * Math.sin(Math.min(0.6, Math.abs(tilt)));
