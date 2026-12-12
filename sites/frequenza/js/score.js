// FREQUENZA — partitura generativa.
// Un solo orologio e una sola funzione degli eventi: il motore audio la suona, il segnale simulato ne
// calcola gli inviluppi senza emettere suono. Così la scena si muove allo stesso modo con l'audio
// acceso o spento, e l'anello dei sedici passi è sempre a tempo.
export const BPM = 120;
export const STEP = 60 / BPM / 4;      // un sedicesimo: 0.125 s
export const BAR = STEP * 16;          // una battuta: 2 s
export const LOOP_STEPS = 64;          // il registratore a ciclo tiene quattro battute
export const CYCLE = 128;              // la partitura si ripete ogni otto battute

export const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// La minore: Am · F · Dm · Em, due battute per accordo
export const CHORDS = [[57, 60, 64, 71], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]];
export const ROOTS = [33, 29, 26, 28];
const ARP = [0, 2, 1, 3, 2, 0, 3, 1];

/** Cosa suona al sedicesimo n (intero assoluto). Funzione pura: stessa risposta per audio e simulazione. */
function compute(n) {
  const s = n % 16;
  const bar = Math.floor(n / 16);
  const ch = Math.floor(bar / 2) % 4;
  const fill = bar % 4 === 3;
  const ev = { s, bar, ch, kick: 0, clap: 0, hat: 0, sub: 0, arp: 0, arpNote: 0, pad: 0, fill: 0 };
  if (s % 4 === 0) ev.kick = 1; else if (fill && (s === 11 || s === 14)) ev.kick = 0.7;
  if (s === 4 || s === 12) ev.clap = 1; else if (fill && s === 15) ev.clap = 0.6;
  ev.hat = s % 4 === 2 ? 1 : s % 2 === 1 ? 0.32 : 0.5;
  if (s % 4 === 2) ev.sub = 1; else if (s === 7 || (fill && s === 13)) ev.sub = 0.7;
  const a = (s * 5 + bar * 3) % 8;
  if (a !== 0 && a !== 5) {
    ev.arp = s % 4 === 3 ? 1 : 0.7;
    ev.arpNote = CHORDS[ch][ARP[(s + bar) % 8]] + (a > 5 ? 24 : 12);
  }
  if (s === 0 && bar % 2 === 0) ev.pad = 1;
  if (fill && s === 12) ev.fill = 1;
  return ev;
}

const TABLE = Array.from({ length: CYCLE }, (_, n) => compute(n));
export const eventsAt = (n) => TABLE[((n % CYCLE) + CYCLE) % CYCLE];

/**
 * Orologio della partitura (secondi). Senza audio avanza col tempo del browser; con l'audio acceso
 * si aggancia a AudioContext.currentTime, mantenendo la continuità: nessun salto quando si attiva il suono.
 */
export function createClock() {
  let origin = performance.now() / 1000;
  let audio = null;
  const clock = {
    now: () => (audio ? audio.ctx.currentTime - audio.t0 : performance.now() / 1000 - origin),
    /** Aggancia l'orologio al contesto audio; restituisce il tempo del contesto che corrisponde a t = 0. */
    attach(ctx) { const t = clock.now(); audio = { ctx, t0: ctx.currentTime - t }; return audio.t0; },
    detach() { const t = clock.now(); audio = null; origin = performance.now() / 1000 - t; },
    /** tempo del contesto audio per un tempo di partitura */
    toCtx: (t) => (audio ? audio.t0 + t : 0),
    get attached() { return !!audio; },
  };
  return clock;
}

/** Missaggio per sezione: ogni battuta dello scroll sposta i livelli delle voci (stessi valori per audio e simulazione). */
export const MIX = {
  hero:       { kick: 0.75, sub: 0.7, pad: 0.8,  arp: 0.5,  hat: 0.45, clap: 0.0, tone: 0,   drive: 0.08, cutoff: 0.62, master: 1 },
  frequency:  { kick: 0.0,  sub: 0.0, pad: 0.45, arp: 0.0,  hat: 0.0,  clap: 0.0, tone: 1,   drive: 0.04, cutoff: 0.7,  master: 1 },
  rhythm:     { kick: 1.0,  sub: 0.9, pad: 0.12, arp: 0.25, hat: 0.9,  clap: 0.9, tone: 0,   drive: 0.18, cutoff: 0.85, master: 1 },
  resonance:  { kick: 0.0,  sub: 0.0, pad: 0.18, arp: 0.0,  hat: 0.0,  clap: 0.0, tone: 1,   drive: 0.0,  cutoff: 0.5,  master: 1 },
  distortion: { kick: 1.0,  sub: 1.0, pad: 0.55, arp: 0.8,  hat: 0.7,  clap: 0.6, tone: 0,   drive: 1.0,  cutoff: 1.0,  master: 1 },
  synth:      { kick: 0.32, sub: 0.0, pad: 0.0,  arp: 0.0,  hat: 0.22, clap: 0.0, tone: 0,   drive: 0.0,  cutoff: 0.6,  master: 1 },
  silence:    { kick: 0.3,  sub: 0.4, pad: 0.7,  arp: 0.3,  hat: 0.15, clap: 0.0, tone: 0.3, drive: 0.0,  cutoff: 0.5,  master: 1 },
};
