// Bandiere del Codice internazionale dei segnali: V E L A L U N G A. Forme su un quadrato 60x60, asta a sinistra.
const B = '#1d4f9c', R = '#d3342b', G = '#f3c21d', N = '#14181b', W = '#fbfaf6';
const r = (x, y, w, h, c) => ({ p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c });
const TUTTO = r(0, 0, 60, 60, W);
export const FORME = {
  V: [TUTTO, { p: [[0, 0], [9, 0], [60, 51], [60, 60], [51, 60], [0, 9]], c: R }, { p: [[60, 0], [60, 9], [9, 60], [0, 60], [0, 51], [51, 0]], c: R }],
  E: [r(0, 0, 60, 30, B), r(0, 30, 60, 30, R)],
  L: [r(0, 0, 30, 30, G), r(30, 0, 30, 30, N), r(0, 30, 30, 30, N), r(30, 30, 30, 30, G)],
  A: [r(0, 0, 28, 60, W), { p: [[28, 0], [60, 0], [44, 30], [60, 60], [28, 60]], c: B }],
  U: [r(0, 0, 30, 30, R), r(30, 0, 30, 30, W), r(0, 30, 30, 30, W), r(30, 30, 30, 30, R)],
  N: [TUTTO, ...Array.from({ length: 16 }, (_, i) => i).filter((i) => ((i % 4) + (i >> 2)) % 2 === 0).map((i) => r((i % 4) * 15, (i >> 2) * 15, 15, 15, B))],
  G: [0, 1, 2, 3, 4, 5].map((i) => r(i * 10, 0, 10, 60, i % 2 ? B : G)),
};
export const svg = (l) => `<svg viewBox="-1 -1 62 62" aria-hidden="true">${FORME[l].map((f) => `<path d="M${f.p.map((q) => q.join(' ')).join('L')}Z" fill="${f.c}"/>`).join('')}</svg>`;
export function disegna(ctx, l, s) {
  for (const f of FORME[l]) { ctx.fillStyle = f.c; ctx.beginPath(); f.p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo']((x / 60) * s, (y / 60) * s)); ctx.closePath(); ctx.fill(); }
}
