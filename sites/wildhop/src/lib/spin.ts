import { COUNT } from './flavours';

// La giostra (sezione "The turntable"): le quattro lattine su un piatto che gira.
// Tutto dipende da un solo numero, `a`: l'angolo del piatto contato in lattine (0 = HAZE davanti,
// 1 = BLAZE davanti, …). La parte intera dice chi è davanti, la parte frazionaria quanto manca alla
// successiva: da lì escono la posa delle lattine (canvas) e la linea di taglio dello sfondo (CSS).
//
// `a` è la somma di due contributi:
//  - lo scroll: mentre la sezione è agganciata, il piatto passa da una lattina all'altra con delle soste;
//  - il visitatore: trascinamento con inerzia, tocco su una lattina, frecce. Questo contributo resta
//    (il piatto è circolare), e quando nessuno lo muove una molla lo porta sulla lattina più vicina.

export const spinFx = {
  /** angolo del piatto, in lattine */
  a: 0,
  /** velocità angolare misurata (lattine al secondo): serve per l'inclinazione delle lattine */
  va: 0,
  /** contributo dello scroll: obiettivo e valore smorzato */
  scroll: 0,
  sScroll: 0,
  /** obiettivo dello scroll al frame precedente */
  lastScroll: 0,
  /** contributo del visitatore e sua velocità */
  user: 0,
  uv: 0,
  /** lattina (angolo intero) su cui la molla porta il piatto; null quando il piatto è libero */
  goal: null as number | null,
  dragging: false,
  /** secondi dall'ultimo movimento dovuto allo scroll */
  idle: 1,
  /** lattina sotto il puntatore (solo mouse) e quanto è sollevata ognuna */
  hover: -1,
  lift: [0, 0, 0, 0],
  reduced: false,
  /** vero mentre il canvas renderizza: allora simulazione e sfondo girano nel suo frame */
  live: false,
  /** legge la posizione di scroll della sezione e aggiorna `scroll` (chiamata all'inizio di ogni frame) */
  track: null as null | (() => void),
  paint: null as null | (() => void),
};

export const wrapIndex = (i: number) => ((Math.round(i) % COUNT) + COUNT) % COUNT;
/** la lattina davanti */
export const frontIndex = () => wrapIndex(spinFx.a);

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Contributo dello scroll. `entry` va da 0 (la sezione affiora dal fondo) a 1 (tocca la cima);
 * `p` da 0 a 1 mentre resta agganciata. Entrando il piatto finisce il giro su HAZE, poi passa per
 * le altre tre con una sosta su ognuna.
 */
export function scrollAngle(entry: number, p: number) {
  const u = Math.min(COUNT - 1, Math.max(0, p * (COUNT - 1)));
  const n = Math.min(COUNT - 2, Math.floor(u));
  return -0.75 * (1 - smooth(0, 1, entry)) + n + smooth(0.2, 0.8, u - n);
}

/** Avanza la simulazione di `dt` secondi. */
export function stepSpin(dt: number) {
  const s = spinFx;
  const prev = s.a;
  s.track?.();
  s.sScroll += (s.scroll - s.sScroll) * (s.reduced ? 1 : 1 - Math.exp(-dt * 9));
  // lo scroll sta muovendo il piatto se l'obiettivo è cambiato o se il valore smorzato non l'ha ancora raggiunto
  // (nelle soste l'obiettivo non cambia, anche se la pagina scorre)
  const scrolling = s.scroll !== s.lastScroll || Math.abs(s.scroll - s.sScroll) > 2e-3;
  s.lastScroll = s.scroll;
  s.idle = scrolling ? 0 : s.idle + dt;

  if (!s.dragging) {
    // lo scroll fa girare il piatto: la molla aspetta che si fermi
    if (scrolling && s.goal !== null) {
      s.goal = null;
      s.uv = 0; // la velocità della molla non deve diventare inerzia
    }
    if (s.goal === null && s.idle > 0.16 && Math.abs(s.uv) < 0.6) s.goal = Math.round(s.sScroll + s.user);
    if (s.goal !== null) {
      const x = s.sScroll + s.user;
      if (s.reduced) {
        s.user = s.goal - s.sScroll;
        s.uv = 0;
      } else {
        // molla appena sotto lo smorzamento critico: arriva con un piccolo rimbalzo
        s.uv += (90 * (s.goal - x) - 14 * s.uv) * dt;
        s.user += s.uv * dt;
        if (Math.abs(s.goal - x) < 2e-4 && Math.abs(s.uv) < 2e-3) {
          s.user = s.goal - s.sScroll;
          s.uv = 0;
        }
      }
    } else if (scrolling && Math.abs(s.uv) < 0.6) {
      // si riprende a scorrere: lo scarto lasciato dall'ultima sosta a metà passaggio sparisce, così
      // ogni punto dello scroll ritrova la sua lattina; restano solo i giri interi dati a mano
      s.user += (Math.round(s.user) - s.user) * (1 - Math.exp(-dt * 6));
      s.uv = 0;
    } else {
      // inerzia libera, poi la molla
      s.user += s.uv * dt;
      s.uv *= Math.exp(-dt * 3.5);
    }
  }

  s.a = s.sScroll + s.user;
  const inst = (s.a - prev) / Math.max(dt, 1e-3);
  s.va += (inst - s.va) * (1 - Math.exp(-dt * 12));
  for (let i = 0; i < COUNT; i++) {
    const want = s.hover === i && !s.reduced ? 1 : 0;
    s.lift[i] += (want - s.lift[i]) * (1 - Math.exp(-dt * 9));
  }
}

/** Porta il piatto a `delta` lattine da quella su cui sta andando (frecce, tastiera). */
export function nudge(delta: number) {
  const base = spinFx.goal ?? Math.round(spinFx.a);
  spinFx.goal = base + delta;
  return wrapIndex(spinFx.goal);
}

/** Porta davanti la lattina `i`, per la via più corta. */
export function bringToFront(i: number) {
  const base = spinFx.goal ?? Math.round(spinFx.a);
  let d = (((i - base) % COUNT) + COUNT) % COUNT;
  if (d > COUNT / 2) d -= COUNT;
  spinFx.goal = base + d;
}

/** Fine del trascinamento: la molla punta dove il lancio porterebbe il piatto. */
export function release(velocity: number) {
  const v = Math.max(-9, Math.min(9, velocity));
  spinFx.dragging = false;
  spinFx.uv = v;
  spinFx.goal = Math.round(spinFx.sScroll + spinFx.user + v / 3.5);
}
