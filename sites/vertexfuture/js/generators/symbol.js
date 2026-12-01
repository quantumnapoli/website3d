// Simbolo VERTEX: un vertice. Due travi che convergono in basso, la linea d'imposta interrotta al centro,
// il filo a piombo che cade nel varco e il nodo arancione dove le forze si incontrano.
// Stessa geometria per l'SVG dell'interfaccia (viewBox 0 0 100 100) e per il bersaglio delle particelle.

// tratti in coordinate SVG: [x0, y0, x1, y1, spessore]
export const STROKES = [
  [8, 16, 40, 16, 5],
  [60, 16, 92, 16, 5],
  [50, 16, 50, 70, 2.2],
  [11, 16, 50, 84, 9],
  [89, 16, 50, 84, 9],
];
export const NODE = { x: 50, y: 84, half: 6 }; // quadrato ruotato di 45°

export function symbolSVG(cls = '') {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#vx-symbol"/></svg>`;
}

/**
 * Campiona n punti del simbolo nello spazio locale (x a destra, y in alto, z profondità), dimensione `size`.
 * Metà dei punti sui contorni (nitidezza), metà nel riempimento; due strati in profondità.
 * @returns {{pos: Float32Array, accent: Float32Array}}
 */
export function sampleSymbol(n, size, rnd) {
  const pos = new Float32Array(n * 3);
  const accent = new Float32Array(n);
  const area = STROKES.map(([x0, y0, x1, y1, w]) => Math.hypot(x1 - x0, y1 - y0) * w);
  const nodeArea = NODE.half * NODE.half * 2;
  const total = area.reduce((a, b) => a + b, 0) + nodeArea * 2.2;
  const S = size / 100;
  for (let i = 0; i < n; i++) {
    let u = rnd() * total;
    let x, y, isNode = 0;
    let k = 0;
    while (k < STROKES.length && u > area[k]) { u -= area[k]; k++; }
    if (k < STROKES.length) {
      const [x0, y0, x1, y1, w] = STROKES[k];
      const t = rnd();
      const len = Math.hypot(x1 - x0, y1 - y0);
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      const edge = rnd() < 0.5;
      const o = edge ? (rnd() < 0.5 ? -0.5 : 0.5) * w : (rnd() - 0.5) * w;
      x = x0 + (x1 - x0) * t + nx * o;
      y = y0 + (y1 - y0) * t + ny * o;
    } else {
      // nodo: quadrato ruotato
      const a = (rnd() - 0.5) * NODE.half * 2, b = (rnd() - 0.5) * NODE.half * 2;
      const edge = rnd() < 0.45;
      const aa = edge ? (rnd() < 0.5 ? -1 : 1) * NODE.half : a;
      const c = Math.SQRT1_2;
      x = NODE.x + (aa - b) * c;
      y = NODE.y + (aa + b) * c;
      isNode = 1;
    }
    pos[i * 3] = (x - 50) * S;
    pos[i * 3 + 1] = (50 - y) * S;
    pos[i * 3 + 2] = (rnd() < 0.5 ? -1 : 1) * size * 0.012 + (rnd() - 0.5) * size * 0.006;
    accent[i] = isNode;
  }
  return { pos, accent };
}
