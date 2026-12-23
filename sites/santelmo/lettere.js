// Alfabeto a tratto unico e forme: ogni lettera è un tracciato SVG (altezza 6, y verso il basso).
// I tracciati si campionano a passo costante: ogni punto diventa una scintilla.
const O = 'M2.1,0 A2.1,3 0 1 0 2.1,6 A2.1,3 0 1 0 2.1,0';
const L = {
  A: [4, 'M0,6 L2,0 L4,6 M.75,4 L3.25,4'],
  B: [3.9, 'M0,0 V6 M0,0 H2.2 A1.42,1.4 0 0 1 2.2,2.8 H.2 M2.2,2.8 H2.4 A1.6,1.6 0 0 1 2.4,6 H0'],
  C: [3.9, 'M3.8,1.2 A2.2,3 0 1 0 3.8,4.8'],
  D: [4, 'M0,0 V6 H1.4 A2.6,3 0 0 0 1.4,0 H0'],
  E: [3.4, 'M3.4,0 H0 V6 H3.4 M.2,3 H2.8'],
  F: [3.3, 'M3.3,0 H0 V6 M.2,3 H2.7'],
  G: [4.1, 'M3.8,1.2 A2.2,3 0 1 0 3.9,4.6 V3.3 H2.4'],
  H: [3.8, 'M0,0 V6 M3.8,0 V6 M.2,3 H3.6'],
  I: [0.2, 'M.1,0 V6'],
  J: [2.7, 'M2.7,0 V4.5 A1.4,1.5 0 0 1 0,4.7'],
  K: [3.8, 'M0,0 V6 M3.6,0 L.1,3.6 M1.3,2.5 L3.8,6'],
  L: [3.2, 'M0,0 V6 H3.2'],
  M: [4.8, 'M0,6 V0 L2.4,3.8 L4.8,0 V6'],
  N: [3.8, 'M0,6 V0 L3.8,6 V0'],
  O: [4.2, O],
  P: [3.7, 'M0,6 V0 H2.1 A1.6,1.6 0 0 1 2.1,3.2 H.2'],
  Q: [4.3, O + ' M2.7,4.5 L4.3,6.3'],
  R: [3.8, 'M0,6 V0 H2.1 A1.6,1.6 0 0 1 2.1,3.2 H.2 M1.8,3.3 L3.8,6'],
  S: [3.6, 'M3.4,1.1 C3,-.35 .3,-.5 .3,1.5 C.3,3.5 3.6,2.6 3.6,4.5 C3.6,6.6 .4,6.4 0,4.8'],
  T: [4, 'M0,0 H4 M2,.2 V6'],
  U: [3.8, 'M0,0 V4.1 A1.9,1.9 0 0 0 3.8,4.1 V0'],
  V: [4, 'M0,0 L2,6 L4,0'],
  W: [5.4, 'M0,0 L1.35,6 L2.7,1.6 L4.05,6 L5.4,0'],
  X: [3.8, 'M0,0 L3.8,6 M3.8,0 L0,6'],
  Y: [4, 'M0,0 L2,3 L4,0 M2,3.1 V6'],
  Z: [3.7, 'M0,0 H3.7 L0,6 H3.7'],
  0: [4.2, O],
  1: [1.7, 'M0,1.4 L1.6,0 V6'],
  2: [3.7, 'M.2,1.5 C.6,-.6 3.6,-.6 3.5,1.6 C3.4,3 1,4.4 .1,6 H3.7'],
  3: [3.6, 'M.2,.9 C1,-.5 3.4,-.3 3.3,1.5 C3.2,2.8 2.2,2.9 1.4,2.9 C2.4,2.9 3.7,3.2 3.6,4.5 C3.4,6.5 .6,6.5 0,4.9'],
  4: [3.8, 'M2.8,6 V0 L0,4.2 H3.8'],
  5: [3.6, 'M3.3,0 H.6 L.3,2.7 C1.4,1.9 3.6,2.2 3.6,4.1 C3.6,6.5 .7,6.4 0,5'],
  6: [3.7, 'M3,.1 C1,.7 .1,2.6 .1,4.1 M1.85,2.3 A1.8,1.85 0 1 0 1.85,6 A1.8,1.85 0 1 0 1.85,2.3'],
  7: [3.6, 'M0,0 H3.6 L1.2,6'],
  8: [3.6, 'M1.8,0 A1.45,1.4 0 1 0 1.8,2.8 A1.45,1.4 0 1 0 1.8,0 M1.8,2.8 A1.8,1.6 0 1 0 1.8,6 A1.8,1.6 0 1 0 1.8,2.8'],
  9: [3.7, 'M.7,5.9 C2.7,5.3 3.6,3.4 3.6,1.9 M1.85,0 A1.8,1.85 0 1 0 1.85,3.7 A1.8,1.85 0 1 0 1.85,0'],
  '!': [0.3, 'M.15,0 V4.2 M.15,5.6 V6'],
  '?': [3.2, 'M0,1.3 C.3,-.5 3.3,-.5 3.2,1.6 C3.1,3 1.6,2.9 1.6,4.3 M1.6,5.6 V6'],
  "'": [0.3, 'M.2,0 L0,1.4'],
  '-': [2.2, 'M0,3.2 H2.2'],
  '.': [0.3, 'M.1,5.7 V6'],
  '&': [4.3, 'M4.2,6 L.9,1.9 C.2,.7 1,-.1 1.9,0 C3,.1 3.2,1.5 2,2.3 C.6,3.1 0,3.7 0,4.5 C.1,6.5 3.2,6.6 4.1,3.6'],
};

export const FORME = {
  cuore: [12, 'M6,3.2 C5,-.6 0,-.6 0,3.6 C0,7 4,9.2 6,11.4 C8,9.2 12,7 12,3.6 C12,-.6 7,-.6 6,3.2 Z', 11.4],
  stella: [12, 'M6,0 L7.5,4.2 L12,4.35 L8.4,7.05 L9.7,11.4 L6,8.8 L2.3,11.4 L3.6,7.05 L0,4.35 L4.5,4.2 Z', 11.4],
  luna: [9, 'M7.6,.6 A5.6,5.6 0 1 0 9,9.2 A4.9,4.9 0 0 1 7.6,.6', 11.4],
  pesce: [15, 'M0,4 C3,-.6 8,-.6 11,4 C8,8.6 3,8.6 0,4 M10.4,3.1 L14.6,.4 C13.7,2.8 13.7,5.2 14.6,7.6 L10.4,4.9 M2.8,3 V3.4 M4.6,1.6 C5.6,3 5.6,5 4.6,6.4', 8],
};

export const pulisci = (s) => s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'")
  .split('').filter((c) => c === ' ' || L[c]).join('').slice(0, 12);

let SVG = null;
function tracciato(d) {
  SVG = SVG || document.createElementNS('http://www.w3.org/2000/svg', 'path');
  SVG.setAttribute('d', d);
  return SVG;
}

/** Punti (x, y verso l'alto, ordine 0..1) centrati sull'origine, dentro un riquadro maxW × maxH. */
export function campiona(testo, forma, max, maxW, maxH, stretto) {
  const righe = [];
  if (forma) {
    const [w, d, h] = FORME[forma];
    righe.push({ w, h, pezzi: [{ x: 0, d }] });
  } else {
    const parole = testo.trim().split(/\s+/);
    // su schermi stretti due parole vanno su due righe
    const blocchi = stretto && testo.length > 5 && parole.length > 1 ? [parole[0], parole.slice(1).join(' ')] : [parole.join(' ')];
    for (const b of blocchi) {
      let x = 0; const pezzi = [];
      for (const c of b) {
        if (c === ' ') { x += 2.4; continue; }
        const [w, d] = L[c];
        pezzi.push({ x, d }); x += w + 1.35;
      }
      righe.push({ w: x - 1.35, h: 6, pezzi });
    }
  }
  const W = Math.max(...righe.map((r) => r.w), 0.5);
  const passo = 8.4, H = righe.length > 1 ? passo * (righe.length - 1) + 6 : righe[0].h;
  const s = Math.min(maxW / W, maxH / H);
  let tot = 0;
  for (const r of righe) for (const p of r.pezzi) { p.l = tracciato(p.d).getTotalLength(); tot += p.l; }
  const n = Math.min(max, Math.round(tot * 26));
  const punti = [];
  righe.forEach((r, ri) => r.pezzi.forEach((p) => {
    const el = tracciato(p.d), k = Math.max(3, Math.round((n * p.l) / tot));
    for (let i = 0; i < k && punti.length < max; i++) {
      const q = el.getPointAtLength((p.l * (i + 0.5)) / k);
      const x = (p.x + q.x - r.w / 2) * s;
      punti.push([x, (H / 2 - q.y - ri * passo) * s, (x / (W * s)) + 0.5]);
    }
  }));
  return { punti, scala: s, alto: H * s, largo: W * s };
}
