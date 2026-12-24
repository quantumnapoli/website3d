// Astronomia di base: posizioni di Sole, Luna e pianeti (elementi medi JPL e serie corta per la Luna: precisione di circa mezzo grado).
const { sin, cos, asin, atan2, hypot, PI } = Math, R = PI / 180, G = (x, n = 360) => ((x % n) + n) % n;
export const LUOGO = { lat: 38, lon: 15 }; // Italia meridionale
export const giorni = (ms) => ms / 864e5 + 2440587.5 - 2451545;
const EL = {
  mercurio: [0.38709927, 3.7e-7, 0.20563593, 1.906e-5, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  venere: [0.72333566, 3.9e-6, 0.00677672, -4.107e-5, 3.39467605, -7.889e-4, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  terra: [1.00000261, 5.62e-6, 0.01671123, -4.392e-5, -1.531e-5, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  marte: [1.52371034, 1.847e-5, 0.0933941, 7.882e-5, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  giove: [5.202887, -1.1607e-4, 0.04838624, -1.3253e-4, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  saturno: [9.53667594, -0.0012506, 0.05386179, -5.0991e-4, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
};
function elio(n, T) {
  const e = EL[n], [a, ec, I, L, w, O] = [0, 2, 4, 6, 8, 10].map((k) => e[k] + e[k + 1] * T), M = (G(L - w + 180) - 180) * R; let E = M;
  for (let k = 0; k < 9; k++) E -= (E - ec * sin(E) - M) / (1 - ec * cos(E));
  const x = a * (cos(E) - ec), y = a * Math.sqrt(1 - ec * ec) * sin(E), o = (w - O) * R, co = cos(o), so = sin(o), cO = cos(O * R), sO = sin(O * R), cI = cos(I * R), sI = sin(I * R);
  return [(co * cO - so * sO * cI) * x + (-so * cO - co * sO * cI) * y, (co * sO + so * cO * cI) * x + (-so * sO + co * cO * cI) * y, so * sI * x + co * sI * y];
}
const EPS = 23.43928 * R, equat = ([x, y, z]) => [x, cos(EPS) * y - sin(EPS) * z, sin(EPS) * y + cos(EPS) * z], unit = (v) => { const d = hypot(...v); return v.map((x) => x / d); };
export function corpo(n, d) { // versore equatoriale
  if (n === 'luna') { const M = (134.963 + 13.064993 * d) * R, D = (297.85 + 12.190749 * d) * R, F = (93.272 + 13.22935 * d) * R, Ms = (357.529 + 0.98560028 * d) * R, l = (218.316 + 13.176396 * d + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) - 0.186 * sin(Ms) + 0.214 * sin(2 * M)) * R, b = (5.128 * sin(F)) * R; return equat([cos(b) * cos(l), cos(b) * sin(l), sin(b)]); }
  const T = d / 36525, t = elio('terra', T); if (n === 'sole') return unit(equat(t.map((x) => -x)));
  const p = elio(n, T); return unit(equat(p.map((x, i) => x - t[i])));
}
export const daRaDec = (ra, de) => [cos(de) * cos(ra), cos(de) * sin(ra), sin(de)];
// matrice equatoriale -> orizzonte (nord, est, alto), per righe
export function orizzonte(d, { lat, lon } = LUOGO) { const t = G(280.46061837 + 360.98564736629 * d + lon) * R, c = cos(t), s = sin(t), cf = cos(lat * R), sf = sin(lat * R); return [-sf * c, -sf * s, cf, -s, c, 0, cf * c, cf * s, sf]; }
export const per = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const altaz = (h) => ({ alt: asin(h[2]) / R, az: G(atan2(h[1], h[0]) / R) });
export function luna(d) { const s = corpo('sole', d), l = corpo('luna', d), c = s[0] * l[0] + s[1] * l[1] + s[2] * l[2]; const L = (v) => atan2(cos(EPS) * v[1] + sin(EPS) * v[2], v[0]); return { luce: (1 - c) / 2, cresce: G((L(l) - L(s)) / R) < 180 }; }
export const PUNTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'], verso = (az) => PUNTI[Math.round(az / 45) % 8];
