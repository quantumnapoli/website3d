// VISCERA — il genoma dell'organismo: tre geni (struttura, crescita, luminosità) in [0, 1].
// La sequenza di basi non è decorazione: ogni gene vale 8 bit, cioè quattro basi (A=00, C=01, G=10, T=11),
// tra un codone di inizio (ATG) e uno di stop (TAA). Chi legge la sequenza può risalire ai tre valori.
export const GENES = ['structure', 'growth', 'luminosity'];
export const DEFAULT_GENOME = { structure: 0.1, growth: 0.78, luminosity: 0.55 };

const BASES = 'ACGT';
const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };

export function createGenome() {
  const g = { ...DEFAULT_GENOME };
  const listeners = new Set();
  return {
    values: g,
    set(name, v) {
      v = Math.max(0, Math.min(1, v));
      if (g[name] === v) return;
      g[name] = v;
      listeners.forEach((fn) => fn(g, name));
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

/** Quattro basi per un valore 0..1 (8 bit, dal più significativo). */
export function geneToBases(v) {
  const byte = Math.round(Math.max(0, Math.min(1, v)) * 255);
  let s = '';
  for (let i = 3; i >= 0; i--) s += BASES[(byte >> (i * 2)) & 3];
  return s;
}

/** Sequenza completa e filamento complementare. */
export function sequence(g) {
  const genes = GENES.map((k) => geneToBases(g[k]));
  const strand = `ATG${genes.join('')}TAA`;
  const complement = [...strand].map((b) => PAIR[b]).join('');
  return { genes, strand, complement };
}

/** Nome della topologia dominante per un valore di struttura. */
export function structureName(s) {
  return s < 0.28 ? 'grappolo' : s < 0.72 ? 'catena' : 'ramificazione';
}
