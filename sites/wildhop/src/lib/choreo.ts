import { CAN } from './canGeometry';
import { CHAPTER_AZIMUTH } from './camera';
import { fx, HOP_HEIGHT, lineupSpacing, shot, topSpacing } from './fx';
import { DROP, HOP, INTRO_END, LINEUP, PRESS_END, SETTLE, SLICE, STRIKE } from './timeline';
import { hero, rimLift } from './hero';

// Coreografia: dove sta ogni lattina e quanto è avanzato ogni passaggio di colore, in funzione
// del solo tempo di regia. Nessuno stato accumulato: lo stesso tempo dà sempre la stessa scena,
// quindi lo scroll all'indietro la riavvolge esattamente.
//
// Il palco è l'origine. Le lattine fuori scena sono parcheggiate lontano (non spente: così gli
// shader si precompilano e non c'è alcuno scatto alla prima apparizione).

export type Pose = {
  x: number;
  /** profondità: diversa da zero solo quando la lattina si piega sul piede (vista dall'alto) */
  z: number;
  /** quota della base: negativa quando la lattina è piantata nel pavimento */
  y: number;
  rx: number;
  ry: number;
  rz: number;
  /** peso dell'ombra a terra */
  shadow: number;
};

const pose = (): Pose => ({ x: 0, z: 0, y: 0, rx: 0, ry: 0, rz: 0, shadow: 0 });
export const poses: Pose[] = [pose(), pose(), pose(), pose()];

/** Poster finale: quanto è sollevata ogni lattina perché il puntatore è sulla sua striscia (0..1, smorzato). */
export const hover = { target: -1, lift: [0, 0, 0, 0] };

export const wipes = {
  /** giallo: cerchio che si allarga dalla base di HAZE */
  flood: 0,
  /** arancione: 0 non ancora in campo, 1 la linea segue le lattine, 2 schermo pieno */
  strike: 0,
  /** verde: 0 non ancora in campo, 1 la linea scende con PINE */
  drop: 0,
  /** verde: cerchio che parte dalla base di PINE quando tocca terra */
  splash: 0,
  /** viola: avanzamento della linea di taglio, 0..1 */
  slice: 0,
  /** finale: una striscia per lattina */
  stripe: [0, 0, 0, 0],
};

const FAR = 400; // parcheggio fuori campo
const TAU = Math.PI * 2;
/** velocità dell'urto, in unità al secondo di regia: la stessa prima e dopo il contatto */
const STRIKE_SPEED = 10;
/** inclinazione della linea di taglio rispetto alla verticale (tangente) */
export const SLICE_LEAN = 0.2;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const out2 = (p: number) => 1 - (1 - p) * (1 - p);
const out3 = (p: number) => 1 - (1 - p) * (1 - p) * (1 - p);
const inOut2 = (p: number) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
const sine = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * p);
const bell = (p: number) => Math.sin(Math.PI * p);
const backOut = (p: number) => {
  const c = 1.5;
  const q = p - 1;
  return 1 + q * q * ((c + 1) * q + c);
};

/** angolo con cui la lattina del capitolo `i` si presenta, e di quanto ruota mentre la si legge */
const face = (i: number) => CHAPTER_AZIMUTH[i] - 0.42;
const READ = 0.82;

// PINE e DUSK condividono posa e rotazione durante il taglio: sono la stessa lattina con due vesti
const PINE_END = face(2) + READ;
const duoTurn = (t: number) =>
  PINE_END + (face(3) + TAU - PINE_END) * inOut2(seg(t, SLICE[0] - 0.05, SLICE[1] + 0.3));
const duoHop = (t: number) => {
  const s = seg(t, SLICE[0] + 0.1, SLICE[1] - 0.1);
  return 0.5 * 4 * s * (1 - s);
};
const duoTilt = (t: number) => Math.sin(TAU * seg(t, SLICE[0] + 0.1, SLICE[1] - 0.1)) * 0.07;

/** la linea di taglio rallenta al centro dello schermo, dove passa sulla lattina */
export const sliceCurve = (s: number) => {
  const u = 2 * s - 1;
  return 0.5 + 0.5 * (0.3 * u + 0.7 * u * u * u);
};

/** Aggiorna pose e passaggi di colore per il tempo di regia corrente. */
export function updateChoreo(aspect: number) {
  const t = fx.t;
  const top = fx.top;
  const row = (i: number) => (i - 1.5) * topSpacing(aspect);
  const slot = (i: number) => (i - 1.5) * lineupSpacing(aspect);
  // quando la camera scende su HAZE le altre tre scivolano fuori a destra
  const away = (1 - top) * 14;

  for (const p of poses) {
    p.x = FAR;
    p.z = 0;
    p.y = 0;
    p.rx = 0;
    p.ry = 0;
    p.rz = 0;
    p.shadow = 0;
  }

  // scatto di prodotto: una sola lattina, ferma, di tre quarti
  if (shot.index >= 0) {
    const p = poses[shot.index];
    p.x = 0;
    p.ry = 0.3;
    p.shadow = 1;
    return;
  }

  // ---------- 01 HAZE: salta sul posto, poi viene sbattuta fuori a sinistra ----------
  {
    const p = poses[0];
    if (t < STRIKE + 1.25) {
      const h = seg(t, HOP[0], HOP[1]);
      const u = Math.max(0, t - STRIKE);
      // colpita: per un attimo la cima resta indietro
      const lean = -0.22 * seg(u, 0, 0.06) * (1 - out2(seg(u, 0.08, 0.7)));
      p.x = row(0) * top - STRIKE_SPEED * u;
      p.y = HOP_HEIGHT * 4 * h * (1 - h) + Math.abs(Math.sin(lean)) * CAN.R;
      p.rx = Math.sin(TAU * h) * 0.11;
      p.rz = lean;
      p.ry = (TAU + face(0)) * out2(seg(t, HOP[0], HOP[0] + 0.95)) + READ * sine(seg(t, 3.0, STRIKE)) + 6.5 * u;
      p.shadow = 1;
    } else if (t >= LINEUP) {
      // finale: rientra da sinistra frenando
      const e = out3(seg(t, LINEUP + 0.1, SETTLE[0]));
      p.x = slot(0) - 9 * (1 - e);
      p.ry = -5 * (1 - e);
      p.rz = -0.1 * bell(seg(t, LINEUP + 0.1, SETTLE[0] + 0.1));
      p.shadow = 1;
    }
  }

  // ---------- 02 BLAZE: entra da destra e colpisce, poi viene piantata nel pavimento ----------
  {
    const p = poses[1];
    if (t < INTRO_END + 0.2) {
      p.x = row(1) + away;
      p.shadow = 1;
    } else if (t >= STRIKE - 1.2 && t < PRESS_END + 0.02) {
      const settle = out2(seg(t, STRIKE, STRIKE + 0.55));
      const press = out2(seg(t, DROP, PRESS_END));
      p.x = 2 * CAN.R * (1 - settle) + STRIKE_SPEED * Math.max(0, STRIKE - t);
      p.y = -CAN.H * press;
      // arriva protesa in avanti, all'urto si impunta
      p.rz = 0.07 * (1 - out2(seg(t, STRIKE, STRIKE + 0.45))) + 0.12 * bell(seg(t, STRIKE, STRIKE + 0.4));
      p.y += Math.abs(Math.sin(p.rz)) * CAN.R * (1 - press);
      p.ry =
        face(1) +
        READ * sine(seg(t, STRIKE + 0.5, DROP - 0.3)) -
        6 * (1 - out2(seg(t, STRIKE - 1.2, STRIKE + 0.7)));
      p.shadow = 1;
    } else if (t >= LINEUP) {
      // finale: riemerge dal pavimento con un piccolo slancio
      const e = backOut(seg(t, LINEUP + 0.25, SETTLE[1] + 0.1));
      p.x = slot(1);
      p.y = -(CAN.H + 0.05) * (1 - e);
      p.ry = -2.6 * (1 - Math.min(1, e));
      p.shadow = clamp01((CAN.H + p.y) / 0.5);
    }
  }

  // ---------- 03 PINE: cade dall'alto su BLAZE e la pianta a terra; poi il taglio la sostituisce ----------
  {
    const p = poses[2];
    if (t < INTRO_END + 0.2) {
      p.x = row(2) + away;
      p.shadow = 1;
    } else if (t >= DROP - 0.7 && t < SLICE[1] + 0.02) {
      const fall = seg(t, DROP - 0.62, DROP);
      const press = out2(seg(t, DROP, PRESS_END));
      p.x = 0;
      p.y = CAN.H * (1 - press) + 5.4 * (1 - fall * fall) + duoHop(t);
      p.rx = duoTilt(t);
      p.ry =
        t < SLICE[0] - 0.05
          ? face(2) +
            READ * sine(seg(t, PRESS_END, SLICE[0] - 0.05)) +
            4 * (1 - out2(seg(t, DROP - 0.62, PRESS_END + 0.4)))
          : duoTurn(t);
      p.shadow = 1;
    } else if (t >= LINEUP) {
      // finale: ricade dall'alto al suo posto
      const fall = seg(t, LINEUP + 0.45, SETTLE[2]);
      p.x = slot(2);
      p.y = 6.5 * (1 - fall * fall);
      p.ry = 2.4 * (1 - out2(fall));
      p.shadow = 1;
    }
  }

  // ---------- 04 DUSK: nasce dal taglio, nel finale scivola al suo posto ----------
  {
    const p = poses[3];
    if (t < INTRO_END + 0.2) {
      p.x = row(3) + away;
      p.shadow = 1;
    } else if (t >= SLICE[0] - 0.02) {
      const e = inOut2(seg(t, LINEUP, SETTLE[3]));
      p.x = slot(3) * e;
      p.y = duoHop(t);
      p.rx = duoTilt(t);
      p.ry = duoTurn(t) + READ * sine(seg(t, SLICE[1] + 0.3, LINEUP)) + (TAU - face(3) - READ) * e;
      // finché le due vesti coincidono l'ombra è una sola
      p.shadow = t < SLICE[1] + 0.02 ? 0 : 1;
    }
  }

  // ---------- vista dall'alto viva: salti, giri e inclinazioni verso la lampada (lib/hero.ts) ----------
  const w = hero.w;
  if (w > 0) {
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i];
      const rx = hero.rx[i] * w;
      const rz = hero.rz[i] * w;
      // si piega sul piede: il centro si sposta, il piede resta dov'è e poggia sul bordo
      const ux = -Math.sin(rz) * Math.cos(rx);
      const uy = Math.cos(rz) * Math.cos(rx);
      const uz = Math.sin(rx);
      p.x += (CAN.H / 2) * ux;
      p.z += (CAN.H / 2) * uz;
      p.y += hero.y[i] * w + (CAN.H / 2) * (uy - 1) + rimLift(Math.hypot(rx, rz));
      p.rx += rx;
      p.rz += rz;
      p.ry += hero.ry[i] * w;
    }
  }

  // ---------- passaggi di colore ----------
  wipes.flood = out2(seg(t, HOP[1], HOP[1] + 0.8));
  wipes.strike = t < STRIKE - 1.2 ? 0 : t < STRIKE + 1.25 ? 1 : 2;
  wipes.drop = t < DROP - 0.62 ? 0 : 1;
  wipes.splash = out2(seg(t, PRESS_END - 0.03, PRESS_END + 0.6));
  wipes.slice = sliceCurve(seg(t, SLICE[0], SLICE[1]));
  for (let i = 0; i < 4; i++) {
    wipes.stripe[i] = out3(seg(t, SETTLE[i] - 0.02, SETTLE[i] + 0.6));
    // poster: la lattina sotto il puntatore fa un piccolo salto sul posto
    const k = hover.lift[i] * fx.lineup;
    poses[i].y += 0.2 * k;
    poses[i].ry += 0.5 * k;
  }
}

/** Punto del mondo (x) in cui passa il confine tra giallo e arancione durante l'urto. */
export function strikeEdge() {
  return fx.t < STRIKE ? poses[1].x - CAN.R : poses[0].x + CAN.R;
}

/**
 * Linea di taglio inclinata all'avanzamento `k` (0..1): x (frazioni di larghezza) in alto e in basso.
 * Parte con la cima già fuori campo a sinistra e finisce con il piede fuori campo a destra.
 */
export function leanLine(k: number, aspect: number, out: { top: number; bottom: number }) {
  const lean = (SLICE_LEAN * 0.5) / aspect;
  const mid = -lean + k * (1 + 2 * lean);
  out.top = mid + lean;
  out.bottom = mid - lean;
  return out;
}

/** Posizione della linea di taglio dell'esperienza (PINE → DUSK). */
export function sliceLine(aspect: number, out: { top: number; bottom: number }) {
  return leanLine(wipes.slice, aspect, out);
}
