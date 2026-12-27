// Figure di Chladni calcolate: lastra di rame rotonda, sottile, con il bordo libero (equazione di Kirchhoff).
// Ogni modo è  W(r,θ) = [ J_m(λr) + C·I_m(λr) ]·cos(mθ); λ esce dalle condizioni sul bordo: momento e taglio nulli.
// A una frequenza qualunque la lastra risponde con tutti i modi insieme, ciascuno pesato dalla sua risonanza.
const NU = 0.34;                    // coefficiente di Poisson del rame
export const PASSO = 9.8;           // hertz = PASSO · λ²: fissa spessore e grandezza della nostra lastra
export const F_MIN = 84, F_MAX = 2090;
const NOTE = ['Do', 'Do diesis', 'Re', 'Re diesis', 'Mi', 'Fa', 'Fa diesis', 'Sol', 'Sol diesis', 'La', 'La diesis', 'Si'];
export const nota = (hz) => NOTE[(((Math.round(12 * Math.log2(hz / 440)) + 9) % 12) + 12) % 12];

/** Serie di Bessel: segno −1 per J, +1 per I. Con λ sotto 18 la doppia precisione basta e avanza. */
function bessel(m, x, segno) { const h = x / 2; let t = 1; for (let k = 1; k <= m; k++) t *= h / k; let s = t; for (let k = 1; k < 70; k++) { t *= (segno * h * h) / (k * (k + m)); s += t; if (Math.abs(t) < 1e-15 * Math.abs(s)) break; } return s; }
const J = (m, x) => bessel(m, x, -1), I = (m, x) => bessel(m, x, 1);
const dJ = (m, x) => (m ? J(m - 1, x) - (m / x) * J(m, x) : -J(1, x)), dI = (m, x) => (m ? I(m - 1, x) - (m / x) * I(m, x) : I(1, x));
function bordo(m, l) {
  const j = J(m, l), jp = dJ(m, l), i = I(m, l), ip = dI(m, l), q = 1 - NU, mm = m * m;
  const a = l * l * j + q * (l * jp - mm * j), b = l * l * i - q * (l * ip - mm * i), c = l ** 3 * jp + q * mm * (l * jp - j), d = l ** 3 * ip - q * mm * (l * ip - i);
  return { det: (a * d - b * c) * Math.exp(-l), C: a / b };
}
/** Tutti i modi fino a λ² = tetto: m diametri fermi, n cerchi fermi, frequenza in hertz. */
export function modi(tetto = 262) {
  const o = [], L = Math.sqrt(tetto);
  for (let m = 0; m < 16; m++) { let a = 0.9, fa = bordo(m, a).det; let n = m > 1 ? 0 : 1;
    for (let b = a + 0.08; b <= L; b += 0.08) { const fb = bordo(m, b).det; if (fa * fb < 0) { let x = a, y = b, fx = fa; for (let k = 0; k < 34; k++) { const c = (x + y) / 2, fc = bordo(m, c).det; if (fx * fc <= 0) y = c; else { x = c; fx = fc; } } const l = (x + y) / 2; o.push({ m, n: n++, l, C: bordo(m, l).C, hz: PASSO * l * l }); } a = b; fa = fb; } }
  return o.sort((p, q) => p.hz - q.hz);
}
const quanti = (n, uno, tanti) => (n === 1 ? `un ${uno}` : `${['', '', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici'][n] || n} ${tanti}`);
/** Il disegno detto a parole: quante linee dritte e quanti cerchi restano fermi. */
export const descrivi = ({ m, n }) => [m && quanti(m, 'diametro', 'diametri'), n && quanti(n, 'cerchio', 'cerchi')].filter(Boolean).join(' e ');

/** La lastra: tabelle dei modi su una griglia N×N e campo di vibrazione alla frequenza chiesta. */
export class Lastra {
  constructor(N = 144) {
    this.N = N; this.modi = modi(); const Q = N * N, R = 400; this.re = new Float32Array(Q); this.im = new Float32Array(Q); this.A = new Float32Array(Q); this.gx = new Float32Array(Q); this.gy = new Float32Array(Q); this.onda = new Float32Array(Q * 2);
    this.dentro = new Uint8Array(Q);
    const rr = new Float32Array(Q), co = new Float32Array(Q); for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const X = ((x + 0.5) / N) * 2.04 - 1.02, Y = ((y + 0.5) / N) * 2.04 - 1.02, r = Math.hypot(X, Y); rr[k] = r; co[k] = r > 1e-6 ? Y / r : 1; this.dentro[k] = r < 1.03 ? 1 : 0; } // l'archetto tocca il bordo in basso: θ si misura da lì
    for (const M of this.modi) {
      const t = new Float32Array(R + 14); let e = 0; for (let i = 0; i < t.length; i++) { const r = Math.max(i / R, 1e-4); t[i] = J(M.m, M.l * r) + M.C * I(M.m, M.l * r); if (i <= R) e += (t[i] * t[i] * r) / R; } e = 1 / Math.sqrt(e * (M.m ? 0.5 : 1)); // stessa energia per ogni modo
      M.tab = new Float32Array(Q); M.orlo = t[R] * e;
      for (let k = 0; k < Q; k++) { if (!this.dentro[k]) continue; const u = rr[k] * R, i = u | 0, f = u - i; let c = 1; if (M.m) { let a = 1, b = co[k]; for (let q = 1; q < M.m; q++) { const z = 2 * co[k] * b - a; a = b; b = z; } c = b; } M.tab[k] = (t[i] + (t[i + 1] - t[i]) * f) * e * c; }
    }
  }
  /** Il modo più vicino alla frequenza (in rapporto, come sente l'orecchio). */
  vicino(hz) { return this.modi.reduce((a, b) => (Math.abs(Math.log(b.hz / hz)) < Math.abs(Math.log(a.hz / hz)) ? b : a)); }
  suona(hz) {
    const { re, im, A, gx, gy, N, onda, dentro } = this, Q = N * N, G = 0.0028; re.fill(0); im.fill(0); this.hz = hz;
    const peso = this.modi.map((M) => { const d = (M.hz * M.hz - hz * hz) / (hz * hz), g = (G * M.hz) / hz, q = d * d + g * g; return [(M.orlo * d) / q, (-M.orlo * g) / q]; }); const max = Math.max(...peso.map((p) => Math.hypot(...p)));
    this.modi.forEach((M, i) => { const [a, b] = peso[i]; if (Math.hypot(a, b) < max * 0.004) return; const t = M.tab; for (let k = 0; k < Q; k++) { re[k] += a * t[k]; im[k] += b * t[k]; } });
    let s = 0, c = 0; for (let k = 0; k < Q; k++) if (dentro[k]) { A[k] = Math.hypot(re[k], im[k]); s += A[k] * A[k]; c++; } const z = 1 / (Math.sqrt(s / c) * 1.5); for (let k = 0; k < Q; k++) { A[k] *= z; onda[2 * k] = re[k] * z; onda[2 * k + 1] = im[k] * z; }
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const k = y * N + x; if (!dentro[k]) continue; const a = dentro[k + 1] ? A[k + 1] : A[k], b = dentro[k - 1] ? A[k - 1] : A[k], d = dentro[k + N] ? A[k + N] : A[k], e = dentro[k - N] ? A[k - N] : A[k]; const X = a - b, Y = d - e, l = Math.hypot(X, Y) || 1; gx[k] = X / l; gy[k] = Y / l; }
    this.versione = (this.versione || 0) + 1; return this;
  }
}
