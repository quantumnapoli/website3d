// CAPOGIRO, tracciato e fisica. Solo matematica, nessuna grafica: una linea disegnata (metri, x verso destra, y verso l'alto)
// diventa un circuito chiuso, con orientamento dei binari e velocità calcolata punto per punto.
//  - energia: v² cambia con la quota media del treno, meno attrito e aria
//  - catena: dove l'energia non basta per salire, il treno viene trainato a passo costante
//  - spinta: se un giro della morte sarebbe troppo lento per tenere il treno sui binari, si aggiunge un lancio nel punto basso prima
export const G = 9.81, PASSO = 0.8, ZR = -11, ZF = 15, STAZ = 26, TRENO = 17.5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));

export function ricampiona(p, passo) {
  const out = [p[0].slice()]; let resto = passo;
  for (let i = 1; i < p.length; i++) {
    let a = p[i - 1], d = dist(a, p[i]);
    while (d >= resto && d > 1e-6) { const t = resto / d; a = a.map((v, k) => lerp(v, p[i][k], t)); out.push(a); d = dist(a, p[i]); resto = passo; }
    resto -= d;
  }
  return out;
}
function liscia(p, sigma, chiuso, comp = [0, 1, 2]) {
  const r = Math.ceil(sigma * 2.6), k = []; let s = 0; for (let i = -r; i <= r; i++) { const w = Math.exp(-i * i / (2 * sigma * sigma)); k.push(w); s += w; }
  const n = p.length;
  return p.map((q, i) => { const o = q.slice(); for (const c of comp) { if (q[c] === undefined) continue; let v = 0; for (let j = -r; j <= r; j++) { const m = i + j, e = chiuso ? (m + n * 4) % n : clamp(m, 0, n - 1); let x = p[e][c]; if (!chiuso && m !== e) x = 2 * p[e][c] - p[clamp(2 * e - m, 0, n - 1)][c]; v += x * k[j + r]; } o[c] = v / s; } return o; });
}
const incrocio = (a, b, c, d) => {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
};

/** Linea grezza → linea percorribile: verso giusto, estremi puliti, anelli tutti verso l'alto e mai troppo stretti. */
function prepara(linea) {
  let p = linea.map((q) => [q[0], q[1]]);
  if (p[p.length - 1][0] < p[0][0]) p.reverse();
  p = liscia(ricampiona(p, 0.8), 2, false);
  while (p.length > 30 && p[2][0] - p[0][0] < 0.35) p.shift();
  while (p.length > 30 && p[p.length - 1][0] - p[p.length - 3][0] < 0.35) p.pop();
  const anelli = [];
  for (let i = 0; i < p.length - 4; i++) {
    let j = -1, P = null;
    for (let m = i + 5; m < Math.min(p.length - 1, i + 210); m++) { P = incrocio(p[i], p[i + 1], p[m], p[m + 1]); if (P) { j = m; break; } }
    if (j < 0) continue;
    let area = 0; for (let m = i + 1; m <= j; m++) { const a = p[m], b = m === j ? p[i + 1] : p[m + 1]; area += (a[0] * b[1] - b[0] * a[1]) / 2; }
    const r = Math.sqrt(Math.abs(area) / Math.PI);
    if (r < 1.1) { for (let m = i + 1; m <= j; m++) p[m] = [lerp(p[i][0], p[j + 1][0], (m - i) / (j + 1 - i)), lerp(p[i][1], p[j + 1][1], (m - i) / (j + 1 - i))]; i = j; continue; }
    if (area < 0) {                                        // anello all'ingiù: diventa un giro della morte vero, verso l'alto, della stessa grandezza
      const q = clamp(r, 8.2, 13), nu = ricampiona(anello(P[0], P[1], q, 2.5), 0.8), k = nu.length;
      p.splice(i + 1, j - i, ...nu); j = i + k; anelli.push([i, j]); i = j; continue;
    }
    const f = clamp(8.2 / r, 1, 5); if (f > 1) for (let m = i + 1; m <= j; m++) p[m] = [P[0] + (p[m][0] - P[0]) * f, P[1] + (p[m][1] - P[1]) * f];
    anelli.push([i, j]); i = j;
  }
  const min = Math.min(...p.map((q) => q[1])), su = Math.max(0, 4 - min); let max = -1; p.forEach((q) => { q[1] = q[1] + su; max = Math.max(max, q[1]); });
  if (max > 50) p.forEach((q) => { q[1] = 4 + (q[1] - 4) * 46 / (max - 4); });
  return { p, anelli };
}

/** Circuito completo. Restituisce campioni a passo costante: pos, tangente, alto, lato, velocità, tempi e segmenti speciali. */
export function costruisci(linea) {
  const { p, anelli } = prepara(linea), n0 = p.length;
  const off = 4.4, tot = anelli.length * off;
  const zDi = (i) => ZR + anelli.reduce((s, [a, b]) => s + off * ss((i - a) / (b - a)), 0) - tot / 2 - 3.2 * Math.sin(Math.PI * i / n0);
  let pts = p.map((q, i) => [q[0], q[1], zDi(i), 1]);
  const A = pts[0], B = pts[n0 - 1], agg = (f, l, k = Math.max(8, Math.ceil(l))) => { for (let i = 1; i <= k; i++) pts.push([...f(i / k), 0]); };
  const base = 4, lead = 9, x1 = B[0] + lead, x0 = A[0] - lead, R1 = (ZF - B[2]) / 2, R0 = (ZF - A[2]) / 2;
  const largo = x1 - x0, xs = x0 + Math.max(4, (largo - STAZ) * 0.36);           // la stazione occupa [xs, xs+STAZ], si percorre verso sinistra
  const slB = clamp((B[1] - pts[n0 - 4][1]) / Math.max(0.4, Math.hypot(B[0] - pts[n0 - 4][0], B[1] - pts[n0 - 4][1])), -0.8, 0.5);
  const slA = clamp((pts[3][1] - A[1]) / Math.max(0.4, Math.hypot(pts[3][0] - A[0], pts[3][1] - A[1])), -0.5, 0.75);
  const herm = (h0, m0, h1, m1, L, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * h0 + (t3 - 2 * t2 + t) * m0 * L + (-2 * t3 + 3 * t2) * h1 + (t3 - t2) * m1 * L; };
  const Lr = lead + Math.PI * R1 + 4, h1 = (s) => Math.max(base, herm(B[1], slB, base, 0, Lr, clamp(s / Lr, 0, 1)));
  const drit = x1 - (xs + STAZ), dosso = (x) => { const t = clamp((x1 - 4 - x) / Math.max(1, drit - 4), 0, 1); return drit > 26 ? Math.min(5.5, drit * 0.12) * Math.sin(Math.PI * t) ** 2 : 0; };
  agg((t) => [B[0] + lead * t, h1(lead * t), B[2]], lead);
  agg((t) => { const a = -Math.PI / 2 + Math.PI * t; return [x1 + R1 * Math.cos(a), h1(lead + Math.PI * R1 * t), B[2] + R1 + R1 * Math.sin(a)]; }, Math.PI * R1);
  agg((t) => { const x = lerp(x1, xs + STAZ, t); return [x, h1(lead + Math.PI * R1 + x1 - x) + dosso(x), ZF]; }, drit);
  const iS0 = pts.length; agg((t) => [xs + STAZ - STAZ * t, base, ZF], STAZ); const iS1 = pts.length - 1;
  const Ls = xs - x0 + Math.PI * R0 + lead, h0 = (s) => Math.max(base, herm(base, 0, A[1], slA, Ls, clamp(s / Ls, 0, 1)));
  agg((t) => { const x = lerp(xs, x0, t); return [x, h0(xs - x), ZF]; }, Math.max(1, xs - x0));
  agg((t) => { const a = Math.PI / 2 + Math.PI * t; return [x0 + R0 * Math.cos(a), h0(xs - x0 + Math.PI * R0 * t), A[2] + R0 + R0 * Math.sin(a)]; }, Math.PI * R0);
  agg((t) => [x0 + lead * t * 0.96, h0(xs - x0 + Math.PI * R0 + lead * t * 0.96), A[2]], lead);
  pts.forEach((q, i) => { q[4] = i >= iS0 && i <= iS1 ? 1 : 0; });
  // si parte dalla fine della stazione, così la fisica comincia da fermo
  pts = pts.slice(iS1).concat(pts.slice(0, iS1)); pts.push(pts[0].slice());
  let c = ricampiona(pts, PASSO); if (dist(c[c.length - 1], c[0]) < PASSO * 0.5) c.pop();
  c = liscia(c, 1.8, true);
  for (let it = 0; it < 500; it++) {                         // raggio minimo: si ammorbidisce solo dove la curva è troppo stretta
    if (it % 20 === 19) { c.push(c[0].slice()); c = ricampiona(c, PASSO); if (dist(c[c.length - 1], c[0]) < PASSO * 0.5) c.pop(); }
    let toccati = 0; const n = c.length, o = c.map((q) => q);
    for (let i = 0; i < n; i++) { const a = c[(i + n - 2) % n], b = c[i], d = c[(i + 2) % n]; const u1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u2 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], l1 = Math.hypot(...u1), l2 = Math.hypot(...u2), k = Math.acos(clamp((u1[0] * u2[0] + u1[1] * u2[1] + u1[2] * u2[2]) / (l1 * l2), -1, 1)) / ((l1 + l2) / 2); if (k > 1 / 4.9) { toccati++; for (let m = -6; m <= 6; m++) { const e = (i + m + n) % n, u = c[(e + n - 3) % n], w = c[(e + 3) % n]; o[e] = c[e].map((v, z) => (z > 2 ? v : lerp(v, (u[z] + w[z]) / 2, 0.42 * (1 - Math.abs(m) / 7)))); } } }
    c = o; if (!toccati) break;
  }
  c.push(c[0].slice()); c = ricampiona(c, PASSO); if (dist(c[c.length - 1], c[0]) < PASSO * 0.5) c.pop();
  const n = c.length, P = c.map((q) => [q[0], Math.max(3.2, q[1]), q[2]]), w = c.map((q) => q[3]), staz = c.map((q) => q[4]);
  const idx = (i) => (i + n * 8) % n;
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const T = P.map((_, i) => unit([0, 1, 2].map((k) => P[idx(i + 1)][k] - P[idx(i - 1)][k])));
  const K = T.map((_, i) => [0, 1, 2].map((k) => (T[idx(i + 1)][k] - T[idx(i - 1)][k]) / (2 * PASSO)));
  let U = T.map((t, i) => {
    const piano = unit([-t[1], t[0], 0]);
    const lato = unit([-t[2], 0, t[0]]);                    // destra del senso di marcia, orizzontale
    const kl = dot(K[i], lato), su = unit([-t[1] * t[0], 1 - t[1] * t[1], -t[1] * t[2]]);
    const lenta = i < Ls / PASSO + 6, ang = clamp(kl * (lenta ? 5 : 24), -1.05, 1.05), curvo = su.map((v, k) => v * Math.cos(ang) + lato[k] * Math.sin(ang));
    const q = ss(w[i]); return unit(curvo.map((v, k) => lerp(v, piano[k], q)));
  });
  U = liscia(U, 4, true).map((u, i) => { const d = dot(u, T[i]); return unit(u.map((v, k) => v - d * T[i][k])); });
  const L = T.map((t, i) => [t[1] * U[i][2] - t[2] * U[i][1], t[2] * U[i][0] - t[0] * U[i][2], t[0] * U[i][1] - t[1] * U[i][0]]);

  /* ── fisica ── */
  const fin = Math.round(TRENO / PASSO), hm = P.map((_, i) => { let s = 0; for (let k = 0; k < fin; k++) s += P[idx(i - k)][1]; return s / fin; });
  const iStaz = staz.findIndex((v, i) => i > n * 0.4 && v > 0.5), VC = 6.8, spinte = new Map();
  let V, M;
  for (let giro = 0; giro < 26; giro++) {
    V = new Float32Array(n); M = new Uint8Array(n); let v2 = 9, guasto = null;
    for (let i = 0; i < n; i++) {
      v2 += -2 * G * (hm[i] - hm[idx(i - 1)]) * (i ? 1 : 0) - 2 * PASSO * (0.014 * G + 0.00042 * v2);
      for (const [k, dv] of spinte) if (i > k - 18 && i <= k) { v2 += dv / 18; M[i] = 2; }
      const inv = U[i][1] < -0.05, r = 1 / Math.max(1e-3, Math.hypot(...K[i]));
      if (inv) { const serve = G * Math.min(r, 13) * -U[i][1] * 1.1 + 12; if (v2 < serve) { guasto ||= { i, manca: serve - v2 }; v2 = serve; } }
      else if (v2 < VC * VC) { v2 = VC * VC; if (hm[idx(i + 1)] >= hm[i] - 0.02 || i < 30) M[i] = 1; }
      if (i > iStaz - 26) { const lim = lerp(26, 3.4, clamp((i - iStaz + 26) / (26 + 12), 0, 1)); if (v2 > lim * lim) { v2 = lim * lim; M[i] = 3; } }
      V[i] = Math.sqrt(v2);
    }
    if (!guasto) break;
    let k = guasto.i; while (k > 24 && !(hm[k] < hm[k - 1] && hm[k] <= hm[k + 1] && U[k][1] > 0.6)) k--;
    if (k <= 24) { k = guasto.i; while (k > 24 && U[k][1] < 0.6) k--; k = Math.max(k, 24); }
    spinte.set(k, (spinte.get(k) || 0) + guasto.manca * 1.12 + 6);
  }
  for (let i = 1; i < n - 1; i++) if (!M[i] && M[i - 1] === 1 && M[i + 1] === 1) M[i] = 1;
  const tempi = new Float32Array(n + 1); for (let i = 0; i < n; i++) tempi[i + 1] = tempi[i] + PASSO / V[i];
  return {
    n, P, T, U, L, V, M, staz, tempi, lunghezza: n * PASSO, durata: tempi[n], stazione: { x: xs, z: ZF, y: base },
    anelli: U.filter((u, i) => u[1] < -0.55 && U[idx(i - 1)][1] >= -0.55).length, spinte: [...spinte.keys()], hMax: Math.max(...P.map((q) => q[1])), vMax: Math.max(...V) * 3.6,
    x0: Math.min(...P.map((q) => q[0])), x1: Math.max(...P.map((q) => q[0])),
  };
}

/* ── tracciati pronti ── */
const curva = (c) => { const o = []; for (let i = 0; i < c.length - 1; i++) { const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)]; for (let t = 0; t < 1; t += 0.05) { const f = (k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t); o.push([f(0), f(1)]); } } o.push(c[c.length - 1]); return o; };
const anello = (cx, y, r, d = 5) => { const o = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = -Math.PI / 2 + t * 2 * Math.PI, q = r * (1 - 0.13 * Math.sin(a)); o.push([cx + q * Math.cos(a) * 0.94 + d * (t - 0.5), y + r * 1.13 + q * Math.sin(a)]); } return o; };
export const PRONTI = {
  dolce: curva([[-50, 15], [-40, 19], [-28, 8], [-16, 14.5], [-5, 6], [6, 12], [17, 5.5], [28, 10], [39, 5], [50, 8]]),
  forte: curva([[-52, 33], [-44, 39], [-37, 30], [-30, 9], [-24, 5], ...anello(-12, 5, 8.6), [0, 7], [9, 21], [19, 7], [28, 15.5], [38, 6], [50, 9]]),
  capogiro: curva([[-56, 40], [-49, 46], [-43, 36], [-37, 11], [-31, 5], ...anello(-20, 5, 10.6), [-9, 7], [-3, 14], [3, 7], ...anello(13, 5, 8.6), [23, 5.5], ...anello(32, 5, 6.9), [42, 8], [47, 13], [55, 9]]),
};
