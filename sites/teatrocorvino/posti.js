// Le poltrone: una sola lista per la sala in 3D e per la pianta. Dodici file di platea (A-L) e quattro di galleria (A-D).
export const FILE = [];
const NF = 12, NG = 4;
for (let f = 0; f < NF + NG; f++) {
  const gal = f >= NF, z = gal ? 15.6 + (f - NF) * 1.15 : 4.6 + f, y = gal ? 4.1 + (f - NF) * 0.62 : f * 0.13 - 0.55, n = gal ? 24 : 16 + Math.min(8, f), posti = [];
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.66 + (i < n / 2 ? -0.55 : 0.55); posti.push([x, y, z - x * x * 0.022]); }
  FILE.push({ lettera: 'ABCDEFGHILMN'[gal ? f - NF : f], gal, posti });
}
