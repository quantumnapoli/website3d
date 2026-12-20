// SONDA — generatore delle nuvole di punti dei tre organi.
// Non serve alla pagina (che legge solo i .bin in media/): si lancia a mano quando si cambiano le forme.
//
//   node sites/sonda/tools/genera-organi.mjs [punti-per-organo]
//
// Ogni organo è una funzione distanza con segno (SDF) scritta qui sotto. I punti si campionano per rifiuto
// in un guscio sottile attorno alla superficie, si proiettano sulla superficie con il gradiente, si spostano
// un poco verso l'interno (spessore della "sabbia") e una piccola parte verso l'esterno (granelli staccati).
// Per ogni punto si calcolano normale, occlusione ambientale (campionando la SDF lungo la normale) e parte.
//
// Formato del file (little endian): uint32 N, poi N record da 10 byte:
//   int16 x, y, z (×1/10000) · int8 nx, ny, nz (×1/127) · uint8 (occlusione 0..31 << 3) | parte (0..7)
// I punti sono mescolati: un download parziale o i primi N punti sono già un campione uniforme dell'organo.
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'media');
const N = Number(process.argv[2]) || 110000;

// ---------- utilità ----------
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function sdEllipsoid(x, y, z, rx, ry, rz) {
  const k0 = len3(x / rx, y / ry, z / rz);
  const k1 = len3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
function segDist(px, py, pz, a, b) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  return [len3(pax - bax * h, pay - bay * h, paz - baz * h), h];
}
// curva Catmull-Rom campionata in segmenti con raggio interpolato
function tube(ctrl, r0, r1, steps = 10) {
  const pts = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(n - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      pts.push([0, 1, 2].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  pts.push(ctrl[n - 1]);
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const ra = r0 + (r1 - r0) * (i / (pts.length - 1)), rb = r0 + (r1 - r0) * ((i + 1) / (pts.length - 1));
    segs.push({ a: pts[i], b: pts[i + 1], ra, rb });
  }
  // scatola per scartare in fretta
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - r0 - 0.1); hi[k] = Math.max(hi[k], p[k] + r0 + 0.1); }
  return { segs, lo, hi, r0 };
}
function sdTube(t, x, y, z) {
  if (x < t.lo[0] || y < t.lo[1] || z < t.lo[2] || x > t.hi[0] || y > t.hi[1] || z > t.hi[2]) {
    const dx = Math.max(t.lo[0] - x, 0, x - t.hi[0]), dy = Math.max(t.lo[1] - y, 0, y - t.hi[1]), dz = Math.max(t.lo[2] - z, 0, z - t.hi[2]);
    return len3(dx, dy, dz) + 0.05;
  }
  let d = 1e9;
  for (const s of t.segs) {
    const [q, h] = segDist(x, y, z, s.a, s.b);
    d = Math.min(d, q - (s.ra + (s.rb - s.ra) * h));
  }
  return d;
}

// ---------- rumore simplex 3D (Gustavson), permutazione fissa ----------
const perm = new Uint8Array(512);
{ const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const G3 = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
function snoise(xin, yin, zin) {
  const F3 = 1 / 3, G = 1 / 6;
  const s = (xin + yin + zin) * F3;
  const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
  const t = (i + j + k) * G;
  const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
  let i1, j1, k1, i2, j2, k2;
  if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } }
  else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
  const x1 = x0 - i1 + G, y1 = y0 - j1 + G, z1 = z0 - k1 + G;
  const x2 = x0 - i2 + 2 * G, y2 = y0 - j2 + 2 * G, z2 = z0 - k2 + 2 * G;
  const x3 = x0 - 1 + 3 * G, y3 = y0 - 1 + 3 * G, z3 = z0 - 1 + 3 * G;
  const ii = i & 255, jj = j & 255, kk = k & 255;
  const c = (x, y, z, g) => { let tt = 0.6 - x * x - y * y - z * z; if (tt < 0) return 0; tt *= tt; const gg = G3[g % 12]; return tt * tt * (gg[0] * x + gg[1] * y + gg[2] * z); };
  return 32 * (c(x0, y0, z0, perm[ii + perm[jj + perm[kk]]]) + c(x1, y1, z1, perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]]) +
    c(x2, y2, z2, perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]]) + c(x3, y3, z3, perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]]));
}

// =====================================================================================
// CUORE — vista anteriore: x verso destra di chi guarda, y in alto, z verso chi guarda.
// parti: 0 ventricoli · 1 atri · 2 aorta, tronchi sovraortici e vene polmonari · 3 arteria polmonare e vene cave · 4 coronarie
// =====================================================================================
const HA = 0.45, hc = Math.cos(HA), hs = Math.sin(HA);
const VC = [0.05, -0.32, 0.02];
function heartLocal(x, y, z) { // coordinate del ventricolo, asse lungo verso la punta
  const px = x - VC[0], py = y - VC[1];
  return [hc * px - hs * py, hs * px + hc * py, z - VC[2]];
}
function heartBody(x, y, z) {
  const [qx, qy, qz] = heartLocal(x, y, z);
  const taper = 0.66 + 0.34 * smoothstep(-0.9, 0.25, qy);
  let v = sdEllipsoid(qx, qy, qz, 0.78 * taper, 0.95, 0.64 * taper);
  // solco interventricolare (davanti e dietro) e solco coronarico
  const gi = 1 - smoothstep(0, 0.075, Math.abs(qx - 0.12 - 0.14 * qy));
  v += 0.04 * gi * (qz > 0 ? 1 : 0.7) * smoothstep(0.55, 0.2, qy);
  const ra = sdEllipsoid(x + 0.56, y - 0.2, z - 0.06, 0.37, 0.39, 0.34);
  const la = sdEllipsoid(x - 0.28, y - 0.34, z + 0.3, 0.4, 0.29, 0.31);
  const rau = sdEllipsoid(x + 0.36, y - 0.5, z - 0.33, 0.21, 0.13, 0.15);
  const lau = sdEllipsoid(x - 0.52, y - 0.42, z - 0.26, 0.17, 0.11, 0.12);
  let atria = smin(smin(ra, la, 0.16), smin(rau, lau, 0.1), 0.1);
  let d = smin(v, atria, 0.2);
  const gc = 1 - smoothstep(0, 0.06, Math.abs(qy - 0.5));
  d += 0.03 * gc;
  return { d, v, atria };
}
const T_AORTA = tube([[-0.02, 0.2, 0.05], [-0.06, 0.72, 0.14], [0.0, 1.14, 0.06], [0.27, 1.3, -0.14], [0.52, 1.12, -0.32], [0.6, 0.55, -0.42], [0.6, -0.45, -0.46]], 0.185, 0.15);
const T_BRACH = tube([[0.0, 1.2, 0.02], [-0.12, 1.45, 0.03], [-0.2, 1.72, 0.0]], 0.085, 0.07, 6);
const T_CAROT = tube([[0.18, 1.28, -0.08], [0.21, 1.52, -0.1], [0.22, 1.76, -0.1]], 0.066, 0.06, 6);
const T_SUBCL = tube([[0.36, 1.25, -0.22], [0.46, 1.5, -0.25], [0.62, 1.7, -0.25]], 0.07, 0.062, 6);
const T_PT = tube([[0.16, 0.18, 0.4], [0.22, 0.6, 0.37], [0.22, 0.86, 0.16]], 0.16, 0.14, 8);
const T_LPA = tube([[0.22, 0.86, 0.16], [0.5, 0.94, 0.02], [0.84, 0.86, -0.1]], 0.12, 0.1, 8);
const T_RPA = tube([[0.22, 0.86, 0.16], [-0.1, 0.9, -0.16], [-0.78, 0.83, -0.16]], 0.11, 0.095, 8);
const T_SVC = tube([[-0.55, 0.3, 0.0], [-0.5, 0.9, 0.0], [-0.47, 1.36, 0.0]], 0.14, 0.135, 8);
const T_IVC = tube([[-0.5, -0.05, -0.1], [-0.47, -0.62, -0.16]], 0.125, 0.12, 4);
const T_PV = [
  tube([[0.45, 0.38, -0.36], [0.88, 0.47, -0.36]], 0.072, 0.065, 3),
  tube([[0.45, 0.22, -0.38], [0.88, 0.16, -0.36]], 0.072, 0.065, 3),
  tube([[0.12, 0.36, -0.46], [-0.28, 0.5, -0.56]], 0.068, 0.062, 3),
  tube([[0.12, 0.2, -0.46], [-0.28, 0.12, -0.56]], 0.068, 0.062, 3),
];
const RED = [T_AORTA, T_BRACH, T_CAROT, T_SUBCL, ...T_PV];
const BLUE = [T_PT, T_LPA, T_RPA, T_SVC, T_IVC];
// coronarie: curve proiettate sulla superficie del corpo
function project(fn, p, steps = 12) {
  let [x, y, z] = p;
  for (let i = 0; i < steps; i++) {
    const e = 0.002, d = fn(x, y, z);
    const gx = fn(x + e, y, z) - fn(x - e, y, z), gy = fn(x, y + e, z) - fn(x, y - e, z), gz = fn(x, y, z + e) - fn(x, y, z - e);
    const l = len3(gx, gy, gz) || 1;
    x -= (gx / l) * d; y -= (gy / l) * d; z -= (gz / l) * d;
  }
  return [x, y, z];
}
function fromLocal(qx, qy, qz) { // inversa di heartLocal
  return [hc * qx + hs * qy + VC[0], -hs * qx + hc * qy + VC[1], qz + VC[2]];
}
const bodyD = (x, y, z) => heartBody(x, y, z).d;
const cor = [];
{
  const lad = []; for (let i = 0; i <= 10; i++) { const qy = 0.48 - i * 0.13; lad.push(project(bodyD, fromLocal(0.12 + 0.14 * qy, qy, 0.8))); }
  cor.push(tube(lad, 0.034, 0.022, 4));
  const pda = []; for (let i = 0; i <= 8; i++) { const qy = 0.4 - i * 0.14; pda.push(project(bodyD, fromLocal(0.05 + 0.1 * qy, qy, -0.8))); }
  cor.push(tube(pda, 0.03, 0.02, 4));
  const ring = []; for (let i = 0; i <= 16; i++) { const a = -0.3 + (i / 16) * Math.PI * 1.5; ring.push(project(bodyD, fromLocal(Math.cos(a) * 0.9, 0.5, Math.sin(a) * 0.9))); }
  cor.push(tube(ring, 0.032, 0.026, 4));
  for (const [s, dir] of [[0.3, 1], [0.05, 1], [-0.2, 1], [0.15, -1], [-0.15, -1], [-0.4, 1]]) {
    const br = []; for (let i = 0; i <= 5; i++) { const qy = s - i * 0.11; br.push(project(bodyD, fromLocal(0.12 + 0.14 * s + dir * i * 0.075, qy, 0.8))); }
    cor.push(tube(br, 0.022, 0.012, 4));
  }
}
function heartSDF(x, y, z) {
  const b = heartBody(x, y, z);
  let d = b.d;
  let r = 1e9; for (const t of RED) r = Math.min(r, sdTube(t, x, y, z));
  let bl = 1e9; for (const t of BLUE) bl = Math.min(bl, sdTube(t, x, y, z));
  let c = 1e9; for (const t of cor) c = Math.min(c, sdTube(t, x, y, z));
  d = smin(d, r, 0.05); d = smin(d, bl, 0.05); d = smin(d, c, 0.015);
  return d;
}
function heartPart(x, y, z) {
  const b = heartBody(x, y, z);
  let c = 1e9; for (const t of cor) c = Math.min(c, sdTube(t, x, y, z));
  if (c < 0.012) return 4;
  let r = 1e9; for (const t of RED) r = Math.min(r, sdTube(t, x, y, z));
  let bl = 1e9; for (const t of BLUE) bl = Math.min(bl, sdTube(t, x, y, z));
  const m = Math.min(b.v, b.atria, r, bl);
  if (m === r) return 2; if (m === bl) return 3; if (m === b.atria) return 1; return 0;
}

// =====================================================================================
// POLMONI — vista anteriore: a sinistra di chi guarda il polmone destro (tre lobi), a destra il sinistro.
// parti: 0 polmone destro · 1 polmone sinistro · 2 trachea e bronchi
// =====================================================================================
const tree = []; // segmenti dell'albero bronchiale proiettato sulle facce dei polmoni {a,b,r,lv}
function grow(a, ang, length, r, lv, side) {
  const b = [a[0] + side * Math.cos(ang) * length, a[1] + Math.sin(ang) * length, 0];
  tree.push({ a, b, r, lv });
  if (lv >= 3) return;
  const j = () => (rnd() - 0.5) * 0.25;
  grow(b, ang + j(), length * 0.82, r * 0.78, lv + 1, side);
  grow(b, ang + 0.5 + j(), length * 0.58, r * 0.62, lv + 1, side);
  grow(b, ang - 0.5 + j(), length * 0.58, r * 0.62, lv + 1, side);
}
for (const side of [-1, 1]) {
  const hil = [side * 0.3, side < 0 ? 0.04 : 0.0, 0];
  for (let k = 0; k < 7; k++) {
    const ang = (1.75 - (k / 6) * 3.45) + (rnd() - 0.5) * 0.15; // da su (apice) a giù (base), verso l'esterno
    const L = k < 2 ? 0.26 : 0.3;
    grow(hil, ang, L, 0.05, 0, side);
  }
}
const T_TRACH = tube([[0, 0.66, 0], [0, 1.9, 0]], 0.15, 0.145, 2);
const T_BRONCHI = [tube([[0, 0.7, 0], [-0.2, 0.55, 0], [-0.36, 0.42, 0]], 0.1, 0.085, 4), tube([[0, 0.7, 0], [0.2, 0.55, 0], [0.34, 0.4, 0]], 0.1, 0.082, 4)];
const LUNG_R = [-0.68, -0.16, 0], LUNG_L = [0.66, -0.2, 0];
function lungShape(x, y, z, c, side) {
  const qx = x - c[0], qy = y - c[1], qz = z - c[2];
  const t = 0.5 + 0.5 * smoothstep(1.05, -0.35, qy);
  let d = sdEllipsoid(qx, qy, qz, 0.6 * t, 1.04, 0.5 * (0.7 + 0.3 * t));
  // parete mediale più piatta
  d = smax(d, side < 0 ? (x + 0.13) : -(x - 0.11), 0.18);
  // base concava sul diaframma
  d = smax(d, -(len3(x - c[0] * 0.9, y + 1.95, z) - 0.86), 0.08);
  if (side > 0) d = smax(d, -sdEllipsoid(x - 0.24, y + 0.48, z - 0.3, 0.3, 0.4, 0.36), 0.08); // incisura cardiaca
  // scissure
  const ob = (qx * -side * 0.3 + qy * 1 + qz * 0.45) / 1.14 - (side < 0 ? -0.28 : -0.1);
  let g = 1 - smoothstep(0, 0.028, Math.abs(ob));
  if (side < 0) { const hz = qy - 0.16; if (ob > 0) g = Math.max(g, (1 - smoothstep(0, 0.026, Math.abs(hz))) * smoothstep(-0.1, 0.2, qz)); }
  d += 0.035 * g;
  // impronte dell'albero bronchiale (distanza nel piano frontale)
  let gb = 0;
  if (Math.abs(d) < 0.12) for (const s of tree) {
    const [q] = segDist(x, y, 0, [s.a[0], s.a[1], 0], [s.b[0], s.b[1], 0]);
    const w = s.r * 0.6 + 0.01;
    if (q < w * 2) gb = Math.max(gb, (1 - smoothstep(w * 0.35, w * 1.6, q)) * (1 - 0.15 * s.lv));
  }
  d += 0.06 * Math.min(gb, 1);
  return d;
}
function ringed(x, y, z) { // trachea ad anelli
  let d = sdTube(T_TRACH, x, y, z);
  if (d < 0.1) d -= 0.02 * smoothstep(0.1, 0.8, Math.sin(y * 52));
  return d;
}
function lungsSDF(x, y, z) {
  const a = lungShape(x, y, z, LUNG_R, -1), b = lungShape(x, y, z, LUNG_L, 1);
  let br = ringed(x, y, z); for (const t of T_BRONCHI) br = smin(br, sdTube(t, x, y, z), 0.04);
  return smin(Math.min(a, b), br, 0.05);
}
function lungsPart(x, y, z) {
  const a = lungShape(x, y, z, LUNG_R, -1), b = lungShape(x, y, z, LUNG_L, 1);
  let br = ringed(x, y, z); for (const t of T_BRONCHI) br = Math.min(br, sdTube(t, x, y, z));
  const m = Math.min(a, b, br);
  return m === br ? 2 : m === a ? 0 : 1;
}

// =====================================================================================
// CERVELLO — vista laterale: la fronte a sinistra di chi guarda (x negativa), z = asse tra i due emisferi.
// parti: 0 encefalo · 1 cervelletto · 2 tronco encefalico
// =====================================================================================
function cerebrum(x, y, z) {
  const cy = y - 0.28;
  const nar = 0.86 + 0.14 * smoothstep(-1.0, 0.2, x);
  let d = sdEllipsoid(x, cy, z, 1.06, 0.72 * (0.92 + 0.08 * smoothstep(-0.9, 0.3, x)), 0.84 * nar);
  d = smax(d, -(y + 0.32) - 0.0 + (x > 0.35 ? (x - 0.35) * 0.4 : 0), 0.22); // fondo appiattito
  const tl = sdEllipsoid(x + 0.12, y + 0.16, Math.abs(z) - 0.5, 0.64, 0.32, 0.32);
  d = smin(d, tl, 0.16);
  // scissura longitudinale
  const slab = Math.max(Math.abs(z) - 0.022, -(y - 0.02));
  d = smax(d, -slab, 0.035);
  // scissura laterale (di Silvio)
  const [qs] = segDist(x, y, 0, [-0.5, -0.02, 0], [0.38, 0.24, 0]);
  d += 0.065 * (1 - smoothstep(0, 0.045, qs)) * smoothstep(0.35, 0.6, Math.abs(z));
  // circonvoluzioni: zero del rumore con dominio deformato
  const wx = x * 1.95 + 0.42 * snoise(x * 1.1, y * 1.1, z * 1.1);
  const wy = y * 1.95 + 0.42 * snoise(x * 1.1 + 7.1, y * 1.1, z * 1.1);
  const wz = z * 1.95 + 0.42 * snoise(x * 1.1, y * 1.1 + 3.3, z * 1.1);
  const n = snoise(wx, wy, wz) + 0.12 * snoise(wx * 2.3, wy * 2.3, wz * 2.3);
  d += 0.1 * (1 - smoothstep(0.03, 0.2, Math.abs(n)));
  return d;
}
function cerebellum(x, y, z) {
  let d = smin(sdEllipsoid(x - 0.66, y + 0.36, z - 0.3, 0.38, 0.25, 0.34), sdEllipsoid(x - 0.66, y + 0.36, z + 0.3, 0.38, 0.25, 0.34), 0.12);
  const r = len3((x - 0.55) * 1.0, (y + 0.2) * 1.35, z * 0.55);
  d += 0.024 * smoothstep(0.3, 1, Math.sin(r * 60));
  return d;
}
const T_STEM = tube([[0.26, -0.12, 0], [0.33, -0.6, 0], [0.4, -1.0, 0], [0.44, -1.4, 0]], 0.17, 0.115, 6);
function stem(x, y, z) {
  return smin(sdTube(T_STEM, x, y, z), sdEllipsoid(x - 0.22, y + 0.48, z, 0.2, 0.2, 0.22), 0.08);
}
function brainSDF(x, y, z) {
  return smin(Math.min(cerebrum(x, y, z), cerebellum(x, y, z)), stem(x, y, z), 0.05);
}
function brainPart(x, y, z) {
  const a = cerebrum(x, y, z), b = cerebellum(x, y, z), c = stem(x, y, z);
  const m = Math.min(a, b, c);
  return m === b ? 1 : m === c ? 2 : 0;
}

// ---------- campionamento ----------
function sample(name, sdf, part, box, n, opts = {}) {
  const t0 = Date.now();
  const eps = opts.eps || 0.009;
  const out = new ArrayBuffer(4 + n * 10);
  const dv = new DataView(out);
  dv.setUint32(0, n, true);
  const pts = [];
  let tries = 0;
  const [lo, hi] = box;
  while (pts.length < n) {
    tries++;
    const x = lo[0] + rnd() * (hi[0] - lo[0]), y = lo[1] + rnd() * (hi[1] - lo[1]), z = lo[2] + rnd() * (hi[2] - lo[2]);
    const d = sdf(x, y, z);
    if (Math.abs(d) > eps) continue;
    const e = 0.003;
    let gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = len3(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    let sx = x - gx * d, sy = y - gy * d, sz = z - gz * d;
    // occlusione ambientale lungo la normale
    let occ = 0, w = 1;
    for (const h of [0.03, 0.06, 0.11, 0.18, 0.28]) { occ += w * Math.max(0, h - sdf(sx + gx * h, sy + gy * h, sz + gz * h)) / h; w *= 0.62; }
    const ao = clamp(1 - occ * 0.55, 0, 1);
    const p = part(sx, sy, sz);
    // spessore della sabbia e granelli staccati
    const r = rnd();
    if (r < 0.06) { const o = 0.008 + Math.pow(rnd(), 2.2) * 0.09; sx += gx * o; sy += gy * o; sz += gz * o; }
    else { const o = Math.pow(rnd(), 1.6) * 0.018; sx -= gx * o; sy -= gy * o; sz -= gz * o; }
    pts.push([sx, sy, sz, gx, gy, gz, ao, p]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const parts = [0, 0, 0, 0, 0, 0];
  pts.forEach((q, i) => {
    const o = 4 + i * 10;
    dv.setInt16(o, Math.round(q[0] * 10000), true); dv.setInt16(o + 2, Math.round(q[1] * 10000), true); dv.setInt16(o + 4, Math.round(q[2] * 10000), true);
    dv.setInt8(o + 6, Math.round(q[3] * 127)); dv.setInt8(o + 7, Math.round(q[4] * 127)); dv.setInt8(o + 8, Math.round(q[5] * 127));
    // byte 9: occlusione a 5 bit (32 livelli) nei bit alti, parte nei 3 bit bassi
    dv.setUint8(o + 9, (Math.round(q[6] * 31) << 3) | (q[7] & 7));
    parts[q[7]]++;
  });
  writeFileSync(join(OUT, `${name}.bin`), Buffer.from(out));
  const aos = pts.map((q) => q[6]); const mean = aos.reduce((a, b) => a + b, 0) / aos.length;
  console.log(`${name}: ${n} punti, ${tries} tentativi, ${(Date.now() - t0) / 1000}s, occlusione media ${mean.toFixed(2)}, min ${Math.min(...aos).toFixed(2)}, parti ${parts.join('/')}`);
}

const which = process.argv[3] || 'cuore,polmoni,cervello';
if (which.includes('cuore')) sample('cuore', heartSDF, heartPart, [[-1.05, -1.35, -0.85], [1.0, 2.0, 0.85]], N);
if (which.includes('polmoni')) sample('polmoni', lungsSDF, lungsPart, [[-1.25, -1.35, -0.6], [1.25, 1.95, 0.6]], N);
if (which.includes('cervello')) sample('cervello', brainSDF, brainPart, [[-1.2, -1.5, -1.0], [1.15, 1.1, 1.0]], N);
