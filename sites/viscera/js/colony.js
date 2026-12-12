// VISCERA — modello dell'organismo sulla CPU.
// Un albero di divisioni deterministico produce l'elenco delle cellule { posizione, raggio } che lo shader
// unisce in un solo corpo. Tre topologie (grappolo, catena, ramificazione) definiscono dove va a vivere
// ogni cellula e da quale madre nasce; il gene "struttura" le mescola, la crescita g ∈ [0, 1] decide quante
// divisioni sono avvenute. Durante una divisione la figlia parte dal centro della madre e se ne allontana:
// con l'unione morbida dello shader il risultato è una mitosi, non una comparsa.
// Tutto è funzione pura di (g, struttura, raggio, tempo): lo stesso ingresso dà sempre lo stesso organismo.
import { quality, clamp01, smooth } from '../_shared/engine/vol3/index.js';

export const MAX_CELLS = quality.pick(20, 14, 10);

const TAU = Math.PI * 2;
const frac = (x) => x - Math.floor(x);

/** Direzione quasi uniforme sulla sfera (sequenza R2): nessun grumo, nessuna ripetizione. */
function dirR2(i, out, o) {
  const z = 1 - 2 * frac(0.5 + i * 0.7548776662466927);
  const a = TAU * frac(0.5 + i * 0.5698402909980532);
  const s = Math.sqrt(Math.max(0, 1 - z * z));
  out[o] = s * Math.cos(a); out[o + 1] = z; out[o + 2] = s * Math.sin(a);
}

/** Grappolo: gusci concentrici, le prime cellule al centro. Madre: quella della generazione precedente. */
function cluster(N) {
  const pos = new Float32Array(N * 3), rad = new Float32Array(N), par = new Int16Array(N);
  rad[0] = 1;
  for (let i = 1; i < N; i++) {
    dirR2(i, pos, i * 3);
    const rho = 1.15 * Math.cbrt(i + 0.3);
    pos[i * 3] *= rho; pos[i * 3 + 1] *= rho; pos[i * 3 + 2] *= rho;
    rad[i] = 0.92 - 0.2 * frac(i * 0.618);
    par[i] = i - (1 << Math.floor(Math.log2(i)));
  }
  return { pos, rad, par, k: 0.95 };
}

/** Catena: un filamento avvolto a elica, ogni cellula nasce dalla precedente. */
function chain(N) {
  const pos = new Float32Array(N * 3), rad = new Float32Array(N), par = new Int16Array(N);
  const alpha = 0.78, rho = 1.2, dy = 0.29, tilt = 0.45;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  for (let i = 0; i < N; i++) {
    const x = rho * Math.cos(i * alpha), y = (i - (N - 1) / 2) * dy, z = rho * Math.sin(i * alpha);
    pos[i * 3] = x * ct - y * st; pos[i * 3 + 1] = x * st + y * ct; pos[i * 3 + 2] = z;
    rad[i] = 0.6 + 0.06 * Math.sin(i * 1.7);
    par[i] = Math.max(0, i - 1);
  }
  return { pos, rad, par, k: 0.5 };
}

/** Ramificazione: bracci che partono dal centro, si piegano e si assottigliano; madre = anello precedente. */
function branch(N) {
  const pos = new Float32Array(N * 3), rad = new Float32Array(N), par = new Int16Array(N);
  const A = N > 14 ? 5 : 4;
  const dirs = new Float32Array(A * 3);
  for (let a = 0; a < A; a++) {
    const z = 1 - (2 * (a + 0.5)) / A, ang = a * 2.399963, s = Math.sqrt(1 - z * z);
    dirs[a * 3] = s * Math.cos(ang); dirs[a * 3 + 1] = z; dirs[a * 3 + 2] = s * Math.sin(ang);
  }
  rad[0] = 1.05;
  for (let i = 1; i < N; i++) {
    const a = (i - 1) % A, k = Math.floor((i - 1) / A) + 1;
    const dx = dirs[a * 3], dy = dirs[a * 3 + 1], dz = dirs[a * 3 + 2];
    // base perpendicolare al braccio
    let px = -dz, py = 0, pz = dx; const pl = Math.hypot(px, py, pz) || 1; px /= pl; pz /= pl;
    const qx = dy * pz - dz * py, qy = dz * px - dx * pz, qz = dx * py - dy * px;
    const dist = 1.12 + (k - 1) * 1.04;
    const b1 = Math.sin(k * 1.1 + a) * 0.36 * (k - 1), b2 = Math.cos(k * 0.8 + a * 2) * 0.3 * (k - 1);
    pos[i * 3] = dx * dist + px * b1 + qx * b2;
    pos[i * 3 + 1] = dy * dist + py * b1 + qy * b2;
    pos[i * 3 + 2] = dz * dist + pz * b1 + qz * b2;
    rad[i] = 0.74 * Math.pow(0.87, k - 1);
    par[i] = k === 1 ? 0 : i - A;
  }
  return { pos, rad, par, k: 0.42 };
}

/** Finestre di nascita: le generazioni (1 → 2 → 4 → 8 …) si susseguono, dentro ognuna le cellule sono sfalsate. */
function birthWindows(N) {
  const gens = Math.ceil(Math.log2(N));
  const W = [1, 1.1, 1.35, 1.7, 1.5].slice(0, gens);
  const total = W.reduce((s, v) => s + v, 0);
  const g0 = 0.04, span = 0.94;
  const S = [], D = [];
  let c = 0;
  for (let k = 0; k < gens; k++) { S.push(g0 + (c / total) * span); D.push((W[k] / total) * span); c += W[k]; }
  const start = new Float32Array(N), dur = new Float32Array(N);
  start[0] = -1; dur[0] = 1;
  for (let i = 1; i < N; i++) {
    const k = Math.floor(Math.log2(i)), first = 1 << k, inGen = Math.min(first, N - first);
    start[i] = S[k] + ((i - first) / inGen) * 0.55 * D[k];
    dur[i] = 0.45 * D[k];
  }
  return { start, dur };
}

export function createColony() {
  const N = MAX_CELLS;
  const T = [cluster(N), chain(N), branch(N)];
  const birth = birthWindows(N);
  const cur = [new Float32Array(N * 3), new Float32Array(N * 3), new Float32Array(N * 3)];
  const appear = new Float32Array(N);
  const cells = new Float32Array(N * 4);
  const links = new Float32Array(N * 4);
  const state = { count: 1, k: 0.9, tube: 0, bound: 2, extent: 1, growth: 0, weights: [1, 0, 0], topology: 0 };

  /** Crescita alla quale esistono n cellule complete (n reale: interpola tra due cellule). */
  function gAt(n) {
    n = Math.max(1, Math.min(N, n));
    const end = (i) => (i <= 0 ? 0 : birth.start[i] + birth.dur[i]);
    const a = Math.floor(n) - 1, b = Math.min(N - 1, a + 1);
    return end(a) + (end(b) - end(a)) * (n - Math.floor(n));
  }

  /**
   * @param g          crescita 0..1
   * @param structure  gene struttura 0..1 (grappolo → catena → ramificazione)
   * @param radius     scala dei raggi
   * @param time       tempo della scena (respiro, deriva)
   * @param yaw, pitch rotazione dell'organismo
   * @param expand     finale: dilatazione
   */
  function update({ g, structure, radius = 1, time = 0, yaw = 0, pitch = 0, expand = 0 }) {
    const s = clamp01(structure);
    const wA = smooth((0.5 - s) / 0.5), wC = smooth((s - 0.5) / 0.5), wB = 1 - wA - wC;
    const w = [wA, wB, wC];
    const dom = wA >= wB && wA >= wC ? 0 : wB >= wC ? 1 : 2;
    const second = Math.max(...w.filter((_, i) => i !== dom));
    const linkStrength = clamp01((w[dom] - second) * 2.5);
    state.weights = w; state.topology = dom; state.growth = g;
    state.k = (T[0].k * wA + T[1].k * wB + T[2].k * wC) * radius * (1 + expand * 0.8);
    state.tube = wC;

    let count = 0;
    for (let i = 0; i < N; i++) {
      const a = i === 0 ? 1 : clamp01((g - birth.start[i]) / birth.dur[i]);
      appear[i] = a;
      if (a > 0) count = i + 1;
      const e = smooth(a);
      for (let t = 0; t < 3; t++) {
        const tp = T[t].pos, c = cur[t], p = T[t].par[i] * 3, o = i * 3;
        if (i === 0) { c[0] = tp[0]; c[1] = tp[1]; c[2] = tp[2]; continue; }
        c[o] = c[p] + (tp[o] - c[p]) * e;
        c[o + 1] = c[p + 1] + (tp[o + 1] - c[p + 1]) * e;
        c[o + 2] = c[p + 2] + (tp[o + 2] - c[p + 2]) * e;
      }
    }
    state.count = count;

    // miscela delle topologie, raggi, baricentro
    let cx = 0, cy = 0, cz = 0, cw = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 3, q = i * 4;
      const x = cur[0][o] * wA + cur[1][o] * wB + cur[2][o] * wC;
      const y = cur[0][o + 1] * wA + cur[1][o + 1] * wB + cur[2][o + 1] * wC;
      const z = cur[0][o + 2] * wA + cur[1][o + 2] * wB + cur[2][o + 2] * wC;
      const a = appear[i];
      const pulse = 1 + 0.035 * Math.sin(time * 1.15 + i * 1.7);
      const r = (T[0].rad[i] * wA + T[1].rad[i] * wB + T[2].rad[i] * wC) * smooth(a / 0.55) * radius * pulse * (1 + expand * 0.55);
      cells[q] = x; cells[q + 1] = y; cells[q + 2] = z; cells[q + 3] = i < count ? r : 0;
      const m = r * r * r;
      cx += x * m; cy += y * m; cz += z * m; cw += m;
    }
    cx /= cw || 1; cy /= cw || 1; cz /= cw || 1;

    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    let bound = 0, extent = 0;
    const ex = 1 + expand * 0.9;
    for (let i = 0; i < N; i++) {
      const q = i * 4;
      // deriva lenta: ogni cellula galleggia un poco per conto suo
      let x = (cells[q] - cx) * ex + 0.07 * Math.sin(time * 0.6 + i * 2.1) * appear[i];
      let y = (cells[q + 1] - cy) * ex + 0.07 * Math.sin(time * 0.5 + i * 1.3) * appear[i];
      let z = (cells[q + 2] - cz) * ex + 0.07 * Math.cos(time * 0.55 + i * 0.7) * appear[i];
      const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      cells[q] = x1; cells[q + 1] = y2; cells[q + 2] = z2;
      if (i < count) {
        const d = Math.hypot(x1, y2, z2);
        bound = Math.max(bound, d + cells[q + 3]);
        // ingombro senza il respiro dei raggi: serve all'inquadratura, che non deve inseguire la pulsazione
        extent = Math.max(extent, d + cells[q + 3] / (1 + 0.035 * Math.sin(time * 1.15 + i * 1.7)));
      }
    }
    state.bound = bound + 0.55 + state.k * 0.2;
    state.extent = extent;

    for (let i = 0; i < N; i++) {
      const q = i * 4, j = T[dom].par[i] * 4;
      links[q] = cells[j]; links[q + 1] = cells[j + 1]; links[q + 2] = cells[j + 2];
      links[q + 3] = i === 0 ? 0 : linkStrength * smooth(appear[i]);
    }
    return state;
  }

  /** Distanza con segno dal corpo (stessa unione morbida dello shader, senza onde): serve alla camera. */
  function sdf(x, y, z) {
    let d = 1e3;
    const k = state.k;
    for (let i = 0; i < state.count; i++) {
      const q = i * 4;
      const di = Math.hypot(x - cells[q], y - cells[q + 1], z - cells[q + 2]) - cells[q + 3];
      const h = Math.max(k - Math.abs(d - di), 0) / k;
      d = Math.min(d, di) - h * h * h * k * (1 / 6);
    }
    return d;
  }

  /**
   * Punto della membrana più vicino a un raggio (il puntatore). Restituisce in out: punto, normale, raggio
   * della cellula e miss (distanza del raggio dalla superficie, 0 se la colpisce).
   */
  function probe(ro, rd, out) {
    let best = 1e9, found = false;
    for (let i = 0; i < state.count; i++) {
      const q = i * 4, r = cells[q + 3];
      if (r < 0.05) continue;
      const ox = cells[q] - ro.x, oy = cells[q + 1] - ro.y, oz = cells[q + 2] - ro.z;
      const tca = ox * rd.x + oy * rd.y + oz * rd.z;
      if (tca < 0) continue;
      const d2 = ox * ox + oy * oy + oz * oz - tca * tca;
      const miss = Math.sqrt(Math.max(d2, 0)) - r;
      let t, score;
      if (miss <= 0) { t = tca - Math.sqrt(r * r - d2); score = t - 1e4; } else { t = tca; score = miss; }
      if (score < best) {
        best = score; found = true;
        const px = ro.x + rd.x * t, py = ro.y + rd.y * t, pz = ro.z + rd.z * t;
        let nx = px - cells[q], ny = py - cells[q + 1], nz = pz - cells[q + 2];
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        out.x = cells[q] + nx * r; out.y = cells[q + 1] + ny * r; out.z = cells[q + 2] + nz * r;
        out.nx = nx; out.ny = ny; out.nz = nz; out.r = r; out.miss = Math.max(miss, 0);
      }
    }
    return found;
  }

  return { N, cells, links, state, update, sdf, probe, gAt };
}
