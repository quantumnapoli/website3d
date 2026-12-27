// Geometria solare: posizione del sole, impianto dimostrativo e potenza che arriva sui pannelli.
// Coordinate del mondo: 1 unità = 1/38 di metro circa, x verso destra (ovest), y verso il basso (nord), z in alto.
export const LAT = 43;
const R = Math.PI / 180;
export const STAGIONI = { dicembre: -23.4, marzo: 0, giugno: 23.4 };

/** Sole a un'ora solare: vettore verso il sole, altezza e direzione in gradi (0 = sud, + = ovest). */
export function sole(ora, decl) {
  const h = (ora - 12) * 15 * R, d = decl * R, f = LAT * R;
  const z = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h);
  const sud = Math.sin(f) * Math.cos(d) * Math.cos(h) - Math.cos(f) * Math.sin(d);
  const ovest = Math.cos(d) * Math.sin(h);
  return { v: [ovest, -sud, z], alt: Math.asin(z) / R, az: Math.atan2(ovest, sud) / R };
}
export function albaTramonto(decl) {
  const m = Math.acos(-Math.tan(LAT * R) * Math.tan(decl * R)) / R / 15;
  return [12 - m, 12 + m];
}

// Pannelli: [x, y, larghezza, altezza]. Le falde sono quelle della casa nella foto.
const righe = [];
for (let i = 0; i < 11; i++) righe.push([239 + i * 43, 218.5, 41, 57, 'sud']);
for (let i = 0; i < 8; i++) righe.push([290 + i * 43, 277.5, 41, 57, 'sud']);
for (let i = 0; i < 4; i++) righe.push([736, 270 + i * 43, 57, 41, 'est']);
for (let i = 0; i < 2; i++) righe.push([677, 323.5 + i * 43, 57, 41, 'est']);
for (let i = 0; i < 3; i++) righe.push([266, 377 + i * 43, 57, 41, 'ovest']);
righe.push([193, 293, 57, 41, 'ovest'], [193, 388, 57, 41, 'ovest']);
// nella foto il sud è in alto: a sinistra c'è l'est, a destra l'ovest
export const PANNELLI = righe.map(([x, y, w, h, f]) => ({ x, y, w, h, falda: f === 'est' ? 'ovest' : f === 'ovest' ? 'est' : 'sud' }));
export const KWP = 0.44;
const PEND = 0.46, N1 = Math.hypot(1, PEND);
export const NORMALI = { sud: [0, -PEND / N1, 1 / N1], est: [-PEND / N1, 0, 1 / N1], ovest: [PEND / N1, 0, 1 / N1] };

// comignolo: sagoma e altezza sopra la falda sud, per calcolare l'ombra sui pannelli
const COM = { x0: 396, x1: 441, y0: 311, y1: 383, z: 204 };
const quota = (p) => p.falda === 'sud' ? 96 + (p.y - 160) * PEND : p.falda === 'est' ? 96 + (p.x - 130) * PEND : 96 + (794 - p.x) * PEND;
export function ombreggiato(p, v) {
  if (v[2] <= 0) return 1;
  let n = 0;
  for (const [dx, dy] of [[-.3, -.3], [.3, -.3], [0, 0], [-.3, .3], [.3, .3]]) {
    const x = p.x + dx * p.w, y = p.y + dy * p.h, z = quota(p);
    for (let t = 4; t < 420; t += 6) {
      const zz = z + v[2] * t; if (zz > COM.z) break;
      const xx = x + v[0] * t, yy = y + v[1] * t;
      if (xx > COM.x0 && xx < COM.x1 && yy > COM.y0 && yy < COM.y1) { n++; break; }
    }
  }
  return n / 5;
}
/** Potenza in kW per falda, cielo sereno, perdite 14%. Stima dimostrativa. */
export function potenza(ora, decl, falde) {
  const s = sole(ora, decl), out = { sud: 0, est: 0, ovest: 0, tot: 0 };
  if (s.alt <= 0.5) return out;
  const am = 1 / Math.max(Math.sin(s.alt * R), .04), b = 1361 * Math.pow(.7, Math.pow(am, .678)), dif = b * .13 * s.v[2] + 25 * s.v[2];
  for (const p of PANNELLI) {
    if (!falde[p.falda]) continue;
    const n = NORMALI[p.falda], c = Math.max(0, n[0] * s.v[0] + n[1] * s.v[1] + n[2] * s.v[2]);
    const k = KWP * (b * c * (1 - ombreggiato(p, s.v)) + dif) / 1000 * .86;
    out[p.falda] += k; out.tot += k;
  }
  return out;
}
export function giornata(decl, falde, passo = .25) {
  const p = []; let tot = 0;
  for (let o = 4; o <= 20.001; o += passo) { const w = potenza(o, decl, falde); p.push([o, w]); tot += w.tot * passo; }
  return { punti: p, tot };
}
