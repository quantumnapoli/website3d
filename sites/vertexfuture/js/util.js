// Utilità matematiche condivise: tutte pure e deterministiche (nessun Math.random nella costruzione della scena).

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
/** Progresso locale 0→1 di p dentro la finestra [a, b]. */
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInCubic = (t) => t * t * t;
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
/** Campana 0→1→0 su [a, b] con rampe di larghezza r. */
export const bell = (p, a, b, r) => Math.min(seg(p, a, a + r), 1 - seg(p, b - r, b));

/** Generatore pseudo-casuale con seme (mulberry32): stessa sequenza a ogni caricamento. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * next());
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}

/** Interpolazione a tratti tra coppie [p, valore] (valori numerici). */
export function keys(p, pairs, ease = smooth) {
  if (p <= pairs[0][0]) return pairs[0][1];
  for (let i = 1; i < pairs.length; i++) {
    const [p1, v1] = pairs[i];
    if (p <= p1) {
      const [p0, v0] = pairs[i - 1];
      return v0 + (v1 - v0) * ease((p - p0) / (p1 - p0 || 1));
    }
  }
  return pairs[pairs.length - 1][1];
}

/** Come keys(), ma per colori [r,g,b] 0..1 scritti in un vettore di destinazione. */
export function keysColor(p, pairs, out, ease = smooth) {
  if (p <= pairs[0][0]) return out.copy(pairs[0][1]);
  for (let i = 1; i < pairs.length; i++) {
    if (p <= pairs[i][0]) {
      const t = ease((p - pairs[i - 1][0]) / (pairs[i][0] - pairs[i - 1][0] || 1));
      return out.copy(pairs[i - 1][1]).lerp(pairs[i][1], t);
    }
  }
  return out.copy(pairs[pairs.length - 1][1]);
}
