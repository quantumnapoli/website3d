// Vol. 03 — utilità numeriche condivise. Nessuna dipendenza: si possono usare anche fuori dalla scena.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp01((v - a) / (b - a));
export const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeIn = (t) => Math.pow(clamp01(t), 3);
export const easeInOut = (t) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
/** Progresso locale 0..1 di p nell'intervallo [a, b] con easing. */
export const seg = (p, a, b, ease = smooth) => ease(clamp01((p - a) / (b - a)));
/** Inviluppo: sale tra a e b, resta a 1, scende tra c e d. */
export const env = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));
/** Smorzamento esponenziale indipendente dal frame rate: porta a verso b con costante lambda (1/s). */
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const mod = (a, n) => ((a % n) + n) % n;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);

/** Generatore pseudo-casuale deterministico (mulberry32): stessa scena a ogni caricamento. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Traccia a chiavi su p: [{ p, v }] con v numero o array. Interpolazione lineare con easing per tratto
 * (ease: funzione o nome tra 'linear', 'smooth', 'smoother'). Serve per parametri di scena guidati dallo scroll:
 * ogni stato è funzione pura di p, quindi lo scroll è reversibile.
 */
export function track(keys, ease = 'smooth') {
  const fn = typeof ease === 'function' ? ease : ease === 'linear' ? (t) => t : ease === 'smoother' ? smoother : smooth;
  const n = keys.length;
  const isArr = Array.isArray(keys[0].v);
  const dim = isArr ? keys[0].v.length : 1;
  const out = isArr ? new Array(dim) : null;
  return (p) => {
    let i = 0;
    if (p <= keys[0].p) i = 0;
    else if (p >= keys[n - 1].p) i = n - 1;
    else { while (i < n - 2 && p > keys[i + 1].p) i++; }
    const a = keys[i], b = keys[Math.min(n - 1, i + 1)];
    const span = b.p - a.p;
    const k = span > 0 ? (b.ease || fn)(clamp01((p - a.p) / span)) : 0;
    if (!isArr) return a.v + (b.v - a.v) * k;
    for (let d = 0; d < dim; d++) out[d] = a.v[d] + (b.v[d] - a.v[d]) * k;
    return out;
  };
}

/**
 * Insieme di parametri nominati interpolati tra preset: presets = [{ p, name?, values: { wind: .2, … } }].
 * Restituisce (p, target) => target con tutti i valori interpolati. Utile quando lo stesso insieme di
 * parametri è guidato dallo scroll e, in un altro momento, da una console (stesse chiavi, stessa scena).
 */
export function presetTrack(presets, ease = smooth) {
  const names = Object.keys(presets[0].values);
  const n = presets.length;
  return (p, target = {}) => {
    let i = 0;
    if (p >= presets[n - 1].p) i = n - 1;
    else if (p > presets[0].p) { while (i < n - 2 && p > presets[i + 1].p) i++; }
    const a = presets[i], b = presets[Math.min(n - 1, i + 1)];
    const span = b.p - a.p;
    const k = span > 0 ? ease(clamp01((p - a.p) / span)) : 0;
    for (const key of names) {
      const va = a.values[key], vb = b.values[key];
      if (Array.isArray(va)) {
        const o = target[key] || (target[key] = new Array(va.length));
        for (let d = 0; d < va.length; d++) o[d] = va[d] + (vb[d] - va[d]) * k;
      } else target[key] = va + (vb - va) * k;
    }
    return target;
  };
}
