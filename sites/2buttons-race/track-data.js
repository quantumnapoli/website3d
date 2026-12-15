// Tracciato della pista: dati puri, senza Three.js, così si possono verificare anche fuori dal browser.
// Ovale con un misto nel prato interno ("roval"), ispirato alla pista di riferimento indicata dal committente,
// ricostruito da zero: nessuna geometria copiata. Unità: metri. Piano X/Z, Y in alto.
// Convenzione: tangente t = direzione di marcia, sinistra = (t.z, -t.x); lat > 0 = a sinistra del centro.

export const ROAD_W = 13;      // larghezza dell'asfalto
export const RUNOFF = 6.5;     // fascia di erba fra il bordo e il muro
export const WALL_LAT = ROAD_W / 2 + RUNOFF;

// punti di controllo (x, z); il primo è il traguardo, a metà del rettilineo principale
export const CONTROL = [
  [-20, -127], [110, -125], [215, -113],
  [288, -76], [314, 0], [288, 72], [215, 112],
  [130, 121], [72, 112], [46, 72],
  [48, 12], [32, -38], [0, -50], [-26, -24],
  [-30, 30], [-66, 64], [-110, 40], [-148, 16],
  [-184, 46], [-226, 104],
  [-296, 88], [-326, 4], [-302, -78], [-240, -117], [-130, -126],
];

/** Catmull-Rom centripeta chiusa, campionata a passo costante `step` (metri). */
export function sampleTrack(step = 2) {
  const P = CONTROL;
  const n = P.length;
  // prima una polilinea fitta, poi ricampionata a passo costante
  const dense = [];
  const seg = 60;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < seg; k++) dense.push(catmull(p0, p1, p2, p3, k / seg));
  }
  dense.push(dense[0]);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = cum[cum.length - 1];
  const N = Math.round(total / step);
  const ds = total / N;
  const x = new Float32Array(N), z = new Float32Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    x[i] = dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f;
    z[i] = dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f;
  }
  // tangenti, curvatura (con segno: > 0 curva a sinistra) e raggio
  const tx = new Float32Array(N), tz = new Float32Array(N), curv = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    let dx = x[b] - x[a], dz = z[b] - z[a];
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    tx[i] = dx; tz[i] = dz;
  }
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    // variazione dell'angolo della tangente per metro; sinistra = (tz, -tx)
    const cross = tx[a] * tz[b] - tz[a] * tx[b];
    curv[i] = -cross / (2 * ds);
  }
  // curvatura smussata (serve all'IA e ai cordoli, non deve avere picchi di un campione)
  const sm = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let acc = 0;
    for (let k = -4; k <= 4; k++) acc += curv[(i + k + N) % N];
    sm[i] = acc / 9;
  }
  return { N, ds, length: total, x, z, tx, tz, curv: sm };
}

function catmull(p0, p1, p2, p3, t) {
  // parametrizzazione centripeta (alpha 0.5): niente cappi né cuspidi
  const d = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5) || 1e-4;
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const L = (a, b, ta, tb) => [
    ((tb - u) * a[0] + (u - ta) * b[0]) / (tb - ta),
    ((tb - u) * a[1] + (u - ta) * b[1]) / (tb - ta),
  ];
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}

/**
 * Posizione sul tracciato del punto (px, pz): indice del campione più vicino (cercato attorno a `hint`),
 * distanza percorsa `s` e scostamento laterale `lat` (> 0 a sinistra).
 */
export function locate(T, px, pz, hint = -1, out = {}) {
  const { N, x, z } = T;
  let best = -1, bd = Infinity;
  if (hint >= 0) {
    for (let k = -25; k <= 40; k++) {
      const i = (hint + k + N) % N;
      const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  // senza suggerimento, o se il punto è lontano (respawn, salto), ricerca completa
  if (best < 0 || bd > 900) {
    for (let i = 0; i < N; i++) {
      const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  const dx = px - x[best], dz = pz - z[best];
  out.i = best;
  out.s = best * T.ds + dx * T.tx[best] + dz * T.tz[best];
  out.lat = dx * T.tz[best] - dz * T.tx[best];
  return out;
}

/** Punto sul tracciato alla distanza s con scostamento lat. */
export function pointAt(T, s, lat = 0, out = {}) {
  const { N, ds } = T;
  const f = ((s / ds) % N + N) % N;
  const i = Math.floor(f), j = (i + 1) % N, k = f - i;
  const x = T.x[i] + (T.x[j] - T.x[i]) * k, z = T.z[i] + (T.z[j] - T.z[i]) * k;
  const tx = T.tx[i] + (T.tx[j] - T.tx[i]) * k, tz = T.tz[i] + (T.tz[j] - T.tz[i]) * k;
  const l = Math.hypot(tx, tz);
  out.tx = tx / l; out.tz = tz / l;
  out.x = x + out.tz * lat; out.z = z - out.tx * lat;
  out.i = i;
  return out;
}

// ---------------------------------------------------------------------------------------------
// Superficie: rampe fisse e zone dinamiche (ghiaccio, olio, ponte aperto…) decise durante la gara
// ---------------------------------------------------------------------------------------------
/** Rampa di salto sul secondo rettilineo: sale per `len` metri fino a `h`, poi il vuoto. */
export const RAMPS = [{ s: 540, len: 16, h: 1.7 }];
/** Zone attive: { s0, s1, lat0, lat1, grip, gap, push } — le aggiunge e le toglie main.js */
export const ZONES = [];

/** Altezza del fondo e aderenza nel punto (s, lat). gap = buco (ponte aperto, tratto sparito). */
export function surfaceAt(T, s, lat, out = {}) {
  const L = T.length;
  out.h = 0; out.grip = 1; out.gap = false; out.ramp = 0;
  if (Math.abs(lat) <= ROAD_W / 2 + 0.3) {
    for (const r of RAMPS) {
      const d = ((s - r.s) % L + L) % L;
      if (d >= 0 && d <= r.len) { out.h = r.h * d / r.len; out.ramp = r.h / r.len; }
    }
  }
  for (const z of ZONES) {
    const d0 = ((s - z.s0) % L + L) % L, len = ((z.s1 - z.s0) % L + L) % L;
    if (d0 > len) continue;
    if (z.lat0 !== undefined && (lat < z.lat0 || lat > z.lat1)) continue;
    if (z.grip !== undefined) out.grip = Math.min(out.grip, z.grip);
    if (z.gap) out.gap = true;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Corsia dei box: sul lato destro del rettilineo del traguardo il muro si apre; la corsia è separata
// dalla pista da un muretto (con entrata e uscita libere) e ha una piazzola dove fermarsi a riparare.
// s negativi = prima del traguardo.
// ---------------------------------------------------------------------------------------------
export const PIT = {
  s0: -110, s1: 110,          // muro di destra aperto
  b0: -80, b1: 80,            // muretto fra pista e corsia
  out: WALL_LAT + 8,          // bordo esterno della corsia (davanti ai garage)
  bay: { s0: -8, s1: 8, lat0: -(WALL_LAT + 7.4), lat1: -(WALL_LAT + 1.2) },  // piazzola di riparazione
};
const pitS = (T, s) => { const L = T.length; s = ((s % L) + L) % L; return s > L / 2 ? s - L : s; };

/** Limiti laterali (lat minimo e massimo del centro auto, al netto di `m`) nel punto s, per un'auto a `lat`. */
export function wallLimits(T, s, lat, m, out = {}) {
  const sp = pitS(T, s);
  out.lo = -WALL_LAT + m; out.hi = WALL_LAT - m; out.pit = false;
  if (sp > PIT.s0 && sp < PIT.s1) {
    const inLane = lat < -WALL_LAT + 0.2;
    if (sp > PIT.b0 && sp < PIT.b1) {
      // muretto: chi è in pista resta in pista, chi è in corsia resta in corsia
      if (inLane) { out.lo = -PIT.out + m; out.hi = -WALL_LAT - 0.3 - m; out.pit = true; }
    } else {
      out.lo = -PIT.out + m;
      out.pit = lat < -ROAD_W / 2 - 1;
    }
  }
  return out;
}

/** true se l'auto è ferma nella piazzola dei box */
export function inPitBay(T, s, lat) {
  const sp = pitS(T, s);
  return sp > PIT.bay.s0 && sp < PIT.bay.s1 && lat > PIT.bay.lat0 && lat < PIT.bay.lat1;
}
