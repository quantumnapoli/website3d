// Astronomia di base: dove stanno stelle, Sole, Luna e pianeti per un istante e un luogo.
// Pianeti: elementi medi JPL (1800-2050). Luna: serie corta di Meeus. Confronto con astropy nel README.
const { sin, cos, asin, atan2, hypot, PI } = Math, R = PI / 180, G = (x, n = 360) => ((x % n) + n) % n;
/** Giorni da J2000 (UT) per un istante in millisecondi. */
export const giorni = (ms) => ms / 864e5 + 2440587.5 - 2451545;

// a, e, I, L, perielio, nodo: valore e variazione per secolo (eclittica J2000)
const EL = {
  Mercurio: [0.38709927, 3.7e-7, 0.20563593, 1.906e-5, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  Venere: [0.72333566, 3.9e-6, 0.00677672, -4.107e-5, 3.39467605, -7.889e-4, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  Terra: [1.00000261, 5.62e-6, 0.01671123, -4.392e-5, -1.531e-5, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  Marte: [1.52371034, 1.847e-5, 0.0933941, 7.882e-5, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  Giove: [5.202887, -1.1607e-4, 0.04838624, -1.3253e-4, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  Saturno: [9.53667594, -0.0012506, 0.05386179, -5.0991e-4, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
};
function elio(n, T) {
  const e = EL[n], [a, ec, I, L, w, O] = [0, 2, 4, 6, 8, 10].map((k) => e[k] + e[k + 1] * T), M = (G(L - w + 180) - 180) * R; let E = M;
  for (let k = 0; k < 9; k++) E -= (E - ec * sin(E) - M) / (1 - ec * cos(E));
  const x = a * (cos(E) - ec), y = a * Math.sqrt(1 - ec * ec) * sin(E), o = (w - O) * R, co = cos(o), so = sin(o), cO = cos(O * R), sO = sin(O * R), cI = cos(I * R), sI = sin(I * R);
  return [(co * cO - so * sO * cI) * x + (-so * cO - co * sO * cI) * y, (co * sO + so * cO * cI) * x + (-so * sO + co * cO * cI) * y, so * sI * x + co * sI * y];
}
const EPS = 23.43928 * R, equat = ([x, y, z]) => [x, cos(EPS) * y - sin(EPS) * z, sin(EPS) * y + cos(EPS) * z];
export const unit = (v) => { const d = hypot(...v); return v.map((x) => x / d); };
export const daRaDec = (ra, de) => [cos(de * R) * cos(ra * R), cos(de * R) * sin(ra * R), sin(de * R)];

/* matrici 3×3 per righe */
export const per = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o; };
/** Precessione: dalle coordinate J2000 a quelle della data (in un secolo il cielo scivola di quasi un grado e mezzo). */
export function precessione(d) {
  const T = d / 36525, z1 = (0.6406161 * T + 8.39e-5 * T * T) * R, z2 = (0.6406161 * T + 3.041e-4 * T * T) * R, th = (0.556753 * T - 1.185e-4 * T * T) * R;
  const [a, b, c, e, f, g] = [cos(z1), sin(z1), cos(z2), sin(z2), cos(th), sin(th)];
  return [a * f * c - b * e, -b * f * c - a * e, -g * c, a * f * e + b * c, -b * f * e + a * c, -g * e, a * g, -b * g, f];
}
/** Dalle coordinate equatoriali della data all'orizzonte: (nord, est, alto). */
export function orizzonte(d, lat, lon) {
  const t = G(280.46061837 + 360.98564736629 * d + lon) * R, c = cos(t), s = sin(t), cf = cos(lat * R), sf = sin(lat * R);
  return [-sf * c, -sf * s, cf, -s, c, 0, cf * c, cf * s, sf];
}
export const altaz = (h) => ({ alt: asin(Math.max(-1, Math.min(1, h[2]))) / R, az: G(atan2(h[1], h[0]) / R) });

/** Direzione di un corpo (versore equatoriale della data, visto dal centro della Terra). */
export function corpo(n, d) {
  const T = d / 36525;
  if (n === 'Luna') {
    const s = (x) => sin(x * R), M = 134.96298 + 13.064993 * d, D = 297.850204 + 12.19074912 * d, F = 93.27191 + 13.22935 * d, S = 357.52772 + 0.98560028 * d;
    const l = 218.316477 + 13.17639648 * d + 6.289 * s(M) + 1.274 * s(2 * D - M) + 0.658 * s(2 * D) + 0.214 * s(2 * M) - 0.185 * s(S) - 0.114 * s(2 * F) + 0.059 * s(2 * D - 2 * M) + 0.057 * s(2 * D - S - M) + 0.053 * s(2 * D + M) + 0.046 * s(2 * D - S) - 0.041 * s(S - M) - 0.035 * s(D) - 0.03 * s(S + M);
    const b = 5.128 * s(F) + 0.281 * s(M + F) + 0.278 * s(M - F) + 0.173 * s(2 * D - F) + 0.055 * s(2 * D - M + F) + 0.046 * s(2 * D - M - F) + 0.033 * s(2 * D + F) + 0.017 * s(2 * M + F);
    return equat([cos(b * R) * cos(l * R), cos(b * R) * sin(l * R), sin(b * R)]);
  }
  const P = precessione(d), t = elio('Terra', T); if (n === 'Sole') return per(P, unit(equat(t.map((x) => -x))));
  const p = elio(n, T); return per(P, unit(equat(p.map((x, i) => x - t[i]))));
}
/** Corpo sull'orizzonte di un luogo; per la Luna conta anche da dove la si guarda (parallasse, fino a un grado). */
export function sulCielo(n, d, H) {
  const h = per(H, corpo(n, d)); if (n !== 'Luna') return h;
  return unit([h[0], h[1], h[2] - 0.0165]);
}
export const altSole = (ms, lat, lon) => { const d = giorni(ms); return altaz(per(orizzonte(d, lat, lon), corpo('Sole', d))).alt; };

/* ---------- ore e luoghi ---------- */
const scarto = (ms, fuso) => { // millisecondi fra l'ora del luogo e il tempo universale
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map((x) => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 6e4) * 6e4;
};
/** «2026-12-27», «21:30», «Europe/Rome» → istante in millisecondi. */
export function istante(data, ora, fuso) { const [a, m, g] = data.split('-').map(Number), [h, k] = ora.split(':').map(Number), u = new Date(0); u.setUTCFullYear(a, m - 1, g); u.setUTCHours(h, k); const q = +u - scarto(+u, fuso); return +u - scarto(q, fuso); }
/** Istante → { data, ora } nel fuso del luogo. */
export function orologio(ms, fuso) { const s = new Date(ms + scarto(ms, fuso)).toISOString(); return { data: s.slice(0, 10), ora: s.slice(11, 16) }; }
export const PUNTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'], verso = (az) => PUNTI[Math.round(G(az) / 45) % 8];
