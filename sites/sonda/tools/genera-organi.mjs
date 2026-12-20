// SONDA — generatore delle nuvole di punti dei tre organi.
// Non serve alla pagina (che legge solo i .bin in media/): si lancia a mano quando si cambiano le forme.
//
//   node sites/sonda/tools/genera-organi.mjs [punti-per-organo] [organi, es. cuore,cervello]
//
// Ogni organo è una funzione distanza con segno (SDF) scritta qui sotto. I punti si campionano per rifiuto
// in un guscio di spessore costante attorno alla superficie (solo nelle celle di una griglia grossolana che la
// toccano), si proiettano sulla superficie con passi di Newton, si spostano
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


// ---------- utilità per cuore e cervello (generatore casuale separato: i polmoni restano identici) ----------
let seed2 = 424242;
const rnd2 = () => { seed2 = (seed2 * 1664525 + 1013904223) >>> 0; return seed2 / 4294967296; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const norm3 = (a) => { const l = len3(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function grad(fn, x, y, z, e = 0.002) {
  return [(fn(x + e, y, z) - fn(x - e, y, z)) / (2 * e), (fn(x, y + e, z) - fn(x, y - e, z)) / (2 * e), (fn(x, y, z + e) - fn(x, y, z - e)) / (2 * e)];
}
// passi di Newton verso la superficie zero di fn (funziona anche quando fn non è una distanza esatta)
function projectN(fn, p, steps = 8) {
  let [x, y, z] = p;
  for (let i = 0; i < steps; i++) {
    const d = fn(x, y, z);
    if (Math.abs(d) < 1e-5) break;
    const g = grad(fn, x, y, z); const g2 = dot3(g, g) || 1;
    x -= g[0] * d / g2; y -= g[1] * d / g2; z -= g[2] * d / g2;
  }
  return [x, y, z];
}
// vaso organico: curva Catmull-Rom con un raggio per punto di controllo e una leggera irregolarità
function vessel(ctrl, radii, steps = 10, wob = 0.05) {
  const pts = [], rs = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(n - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      pts.push([0, 1, 2].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      const ss = smoothstep(0, 1, t);
      rs.push(radii[i] + (radii[i + 1] - radii[i]) * ss);
    }
  }
  pts.push(ctrl[n - 1]); rs.push(radii[n - 1]);
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) segs.push({ a: pts[i], b: pts[i + 1], ra: rs[i], rb: rs[i + 1] });
  const rmax = Math.max(...radii);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - rmax - 0.12); hi[k] = Math.max(hi[k], p[k] + rmax + 0.12); }
  return { segs, lo, hi, wob, ph: rnd2() * 50 };
}
function sdVessel(t, x, y, z) {
  if (x < t.lo[0] || y < t.lo[1] || z < t.lo[2] || x > t.hi[0] || y > t.hi[1] || z > t.hi[2]) {
    const dx = Math.max(t.lo[0] - x, 0, x - t.hi[0]), dy = Math.max(t.lo[1] - y, 0, y - t.hi[1]), dz = Math.max(t.lo[2] - z, 0, z - t.hi[2]);
    return len3(dx, dy, dz) + 0.1;
  }
  let d = 1e9, rr = 0;
  for (const s of t.segs) {
    const [q, h] = segDist(x, y, z, s.a, s.b);
    const r = s.ra + (s.rb - s.ra) * h;
    if (q - r < d) { d = q - r; rr = r; }
  }
  // superficie non perfettamente cilindrica: piccole bozze lungo il vaso
  if (t.wob && d < 0.05) d -= rr * t.wob * snoise(x * 3.4 + t.ph, y * 3.4, z * 3.4);
  return d;
}
// griglia di segmenti per i rilievi ramificati (coronarie)
class SegGrid {
  constructor(cell) { this.c = cell; this.m = new Map(); this.segs = []; }
  key(i, j, k) { return ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512); }
  add(s, pad) {
    const id = this.segs.length; this.segs.push(s);
    const c = this.c;
    const lo = [0, 1, 2].map((k) => Math.floor((Math.min(s.a[k], s.b[k]) - pad) / c));
    const hi = [0, 1, 2].map((k) => Math.floor((Math.max(s.a[k], s.b[k]) + pad) / c));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
      const kk = this.key(i, j, k); let l = this.m.get(kk); if (!l) { l = []; this.m.set(kk, l); } l.push(id);
    }
  }
  at(x, y, z) { return this.m.get(this.key(Math.floor(x / this.c), Math.floor(y / this.c), Math.floor(z / this.c))); }
}
// campionatore di superficie accelerato: griglia grossolana, poi rifiuto solo nelle celle vicine alla superficie
function surfaceCells(fn, box, cell, lip = 3) {
  const [lo, hi] = box;
  const nx = Math.ceil((hi[0] - lo[0]) / cell), ny = Math.ceil((hi[1] - lo[1]) / cell), nz = Math.ceil((hi[2] - lo[2]) / cell);
  const lim = cell * 0.87 * lip;
  const keep = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const x = lo[0] + (i + 0.5) * cell, y = lo[1] + (j + 0.5) * cell, z = lo[2] + (k + 0.5) * cell;
    if (Math.abs(fn(x, y, z)) < lim) keep.push(x - cell / 2, y - cell / 2, z - cell / 2);
  }
  return { keep, cell, n: keep.length / 3 };
}
function randomInCells(cells, rng) {
  const i = Math.floor(rng() * cells.n) * 3;
  return [cells.keep[i] + rng() * cells.cell, cells.keep[i + 1] + rng() * cells.cell, cells.keep[i + 2] + rng() * cells.cell];
}

// =====================================================================================
// CUORE — vista anteriore: x verso destra di chi guarda, y in alto, z verso chi guarda.
// Il paziente ci guarda: l'apice (la sua sinistra) è in basso a destra di chi guarda.
// parti: 0 ventricoli · 1 atri e auricole · 2 aorta, tronchi sovraortici e vene polmonari
//        3 tronco polmonare, arterie polmonari e vene cave · 4 coronarie e grasso epicardico nei solchi
// =====================================================================================
// sistema del ventricolo: a lungo l'asse base→apice, u verso la destra di chi guarda, w verso chi guarda
const HB = [-0.06, 0.3, 0.02], HAP = [0.42, -1.3, 0.14];
const EA = norm3(sub3(HAP, HB));
const EW = norm3(sub3([0, 0, 1], mul3(EA, EA[2])));
const EU = cross3(EW, EA);
function hLoc(x, y, z) {
  const px = x - HB[0], py = y - HB[1], pz = z - HB[2];
  return [px * EU[0] + py * EU[1] + pz * EU[2], px * EA[0] + py * EA[1] + pz * EA[2], px * EW[0] + py * EW[1] + pz * EW[2]];
}
const hWorld = (u, a, w) => [0, 1, 2].map((k) => HB[k] + EU[k] * u + EA[k] * a + EW[k] * w);

function ventricles(u, a, w) {
  // ventricolo sinistro: più lungo e spesso, fa la punta; destro: più corto, davanti, lo avvolge
  const tl = 1 - 0.46 * smoothstep(0.5, 1.78, a);
  const lv = sdEllipsoid(u - 0.18, a - 0.76, w + 0.08, 0.6 * tl, 0.98, 0.6 * tl);
  const tr = 1 - 0.6 * smoothstep(0.2, 1.4, a);
  const rv = sdEllipsoid(u + 0.18, a - 0.55, w - 0.18, 0.63 * tr, 0.82, 0.47 * tr);
  let v = smin(lv, rv, 0.2);
  v = smax(v, -(a + 0.1), 0.2); // base morbida: sopra ci sono gli atri
  // cono arterioso: il ventricolo destro sale verso il tronco polmonare
  const con = sdEllipsoid(u - 0.03, a + 0.02, w - 0.32, 0.25, 0.36, 0.24);
  v = smin(v, con, 0.15);
  return { v, lv, rv };
}
function auricle(x, y, z, c, r, rot, n, ph) { // lobo appiattito con il bordo festonato e la superficie increspata
  const lx = x - c[0], ly = y - c[1], lz = z - c[2];
  if (lx * lx + ly * ly + lz * lz > 0.36) return len3(lx, ly, lz) - Math.max(...r) * 1.2;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const qx = cr * lx + sr * ly, qy = -sr * lx + cr * ly;
  const th = Math.atan2(qy / r[1], qx / r[0]);
  const f = 1 + 0.08 * Math.sin(th * n + ph) + 0.035 * Math.sin(th * n * 2.3 + ph * 1.7);
  let d = sdEllipsoid(qx, qy, lz, r[0] * f, r[1] * f, r[2] * (1 - 0.25 * smoothstep(0.2, 1, Math.abs(qx) / r[0])));
  d += 0.0035 * Math.sin(qx * 40 + ph) * Math.sin(qy * 30 - ph);
  return d;
}
function atria(x, y, z) {
  const ra = sdEllipsoid(x + 0.64, y - 0.3, z, 0.37, 0.43, 0.37);
  const la = sdEllipsoid(x - 0.2, y - 0.48, z + 0.42, 0.44, 0.3, 0.32);
  const rau = auricle(x, y, z, [-0.37, 0.66, 0.29], [0.3, 0.19, 0.16], -0.55, 5, 0.4);
  const lau = auricle(x, y, z, [0.57, 0.52, 0.15], [0.24, 0.15, 0.14], 0.75, 5, 2.1);
  let d = smin(ra, la, 0.2);
  d = smin(d, rau, 0.07); d = smin(d, lau, 0.07);
  return d;
}
const heartSmooth = (x, y, z) => { const [u, a, w] = hLoc(x, y, z); return smin(ventricles(u, a, w).v, atria(x, y, z), 0.1); };

// solchi: coronarico (tra atri e ventricoli) e interventricolare anteriore e posteriore
const ivFront = (a) => 0.1 + 0.11 * a + 0.025 * Math.sin(a * 4.2);
const ivBack = (a) => -0.02 + 0.06 * a;
function grooves(u, a, w, x, y, z) {
  const sc = a - (0.0 + 0.05 * u);
  const mc = 1 - Math.exp(-(((u - 0.02) / 0.3) ** 2)) * smoothstep(0.05, 0.35, w); // davanti c'è il cono arterioso
  const cg = Math.exp(-((sc / 0.075) ** 2)) * mc;
  const ug = ivBack(a) + (ivFront(a) - ivBack(a)) * smoothstep(-0.25, 0.25, w);
  const si = u - ug;
  const mi = smoothstep(0.06, 0.3, a) * (1 - 0.75 * smoothstep(1.45, 1.7, a));
  const ig = Math.exp(-((si / 0.085) ** 2)) * mi;
  const carve = Math.max(cg, ig);
  // grasso epicardico: cordone morbido e un po' bitorzoluto al centro del solco, con l'arteria sopra
  const lump = 0.7 + 0.3 * snoise(x * 7, y * 7, z * 7);
  const fc = Math.exp(-((sc / 0.045) ** 2)) * mc, fi = Math.exp(-((si / 0.05) ** 2)) * mi;
  const fat = Math.max(fc, fi) * lump;
  const art = Math.max(Math.exp(-((sc / 0.014) ** 2)) * mc, Math.exp(-((si / 0.014) ** 2)) * mi);
  return { carve, fat, art };
}

// rami coronarici: camminano sulla superficie verso l'apice, si dividono e si assottigliano
const COR = new SegGrid(0.08);
let corMax = 0;
function corBranch(p, dir, len, r, lvl) {
  const step = 0.03;
  const n = Math.max(3, Math.round(len / step));
  let q = p, dv = dir;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const g = norm3(grad(heartSmooth, q[0], q[1], q[2]));
    let nd = add3(mul3(dv, 0.84), mul3(EA, 0.16));
    nd = add3(nd, [(rnd2() - 0.5) * 0.14, (rnd2() - 0.5) * 0.14, (rnd2() - 0.5) * 0.14]);
    nd = norm3(sub3(nd, mul3(g, dot3(nd, g))));
    const q2 = projectN(heartSmooth, add3(q, mul3(nd, step)), 4);
    const ra = r * (1 - 0.65 * t), rb = r * (1 - 0.65 * (i + 1) / n);
    COR.add({ a: q, b: q2, ra, rb }, ra * 2.6);
    corMax = Math.max(corMax, ra);
    if (lvl < 2 && i > 3 && i < n - 3 && rnd2() < 0.11) {
      const sgn = rnd2() < 0.5 ? -1 : 1, an = 0.55 + rnd2() * 0.4;
      const nd2 = norm3(add3(mul3(nd, Math.cos(an)), mul3(cross3(g, nd), Math.sin(an) * sgn)));
      corBranch(q2, nd2, len * (1 - t) * (0.45 + rnd2() * 0.3), ra * 0.72, lvl + 1);
    }
    q = q2; dv = nd;
  }
}
{
  const onSurf = (u, a, w) => projectN(heartSmooth, hWorld(u, a, w), 10);
  const tang = (p, d) => { const g = norm3(grad(heartSmooth, ...p)); return norm3(sub3(d, mul3(g, dot3(d, g)))); };
  // rami diagonali dall'interventricolare anteriore verso il ventricolo sinistro
  for (const [a, l] of [[0.28, 0.75], [0.55, 0.8], [0.82, 0.65], [1.1, 0.5], [1.35, 0.3]]) {
    const p = onSurf(ivFront(a), a, 0.9); corBranch(p, tang(p, add3(mul3(EA, 0.6), mul3(EU, 0.8))), l, 0.044, 0);
  }
  // rami verso il ventricolo destro
  for (const [a, l] of [[0.42, 0.45], [0.8, 0.4], [1.15, 0.3]]) {
    const p = onSurf(ivFront(a) - 0.02, a, 0.9); corBranch(p, tang(p, add3(mul3(EA, 0.7), mul3(EU, -0.72))), l, 0.028, 1);
  }
  // marginali dalla coronaria destra (davanti a sinistra di chi guarda) e dalla circonflessa (bordo destro)
  for (const [u, w, l, r] of [[-0.55, 0.6, 1.0, 0.044], [-0.3, 0.9, 0.75, 0.036], [-0.7, 0.0, 0.8, 0.036], [0.62, 0.2, 1.05, 0.044], [0.68, 0.55, 0.9, 0.034], [0.45, -0.6, 0.9, 0.036], [-0.2, -0.8, 0.8, 0.034]]) {
    const p = onSurf(u, 0.08 + 0.05 * u, w); corBranch(p, tang(p, EA), l, r, 0);
  }
}
function corBump(x, y, z) {
  const l = COR.at(x, y, z);
  if (!l) return 0;
  let b = 0;
  for (const id of l) {
    const s = COR.segs[id];
    const [q, h] = segDist(x, y, z, s.a, s.b);
    const r = s.ra + (s.rb - s.ra) * h, wd = r * 2.6;
    if (q < wd) { const t = q / wd; const v = r * 0.75 * (1 - t * t) ** 2; if (v > b) b = v; }
  }
  return b;
}

const V_AORTA = vessel([[0.0, 0.18, 0.0], [-0.06, 0.6, 0.1], [-0.1, 0.98, 0.08], [0.0, 1.27, -0.05], [0.24, 1.38, -0.2], [0.47, 1.24, -0.36], [0.56, 0.85, -0.48], [0.56, 0.1, -0.56], [0.55, -0.5, -0.56]],
  [0.2, 0.215, 0.172, 0.16, 0.155, 0.15, 0.145, 0.14, 0.14], 10, 0.05);
const V_BRACH = vessel([[-0.02, 1.22, -0.02], [-0.08, 1.46, 0.0], [-0.15, 1.65, 0.02], [-0.2, 1.79, 0.02]], [0.1, 0.086, 0.076, 0.07], 8, 0.06);
const V_CAROT = vessel([[0.16, 1.34, -0.14], [0.19, 1.55, -0.15], [0.21, 1.79, -0.14]], [0.072, 0.06, 0.054], 8, 0.06);
const V_SUBCL = vessel([[0.34, 1.3, -0.27], [0.42, 1.52, -0.3], [0.54, 1.68, -0.3], [0.65, 1.77, -0.28]], [0.078, 0.066, 0.06, 0.056], 8, 0.06);
const V_PT = vessel([[0.03, 0.34, 0.36], [0.1, 0.58, 0.4], [0.24, 0.8, 0.32], [0.38, 0.98, 0.12]], [0.185, 0.17, 0.155, 0.14], 10, 0.04);
const V_LPA = vessel([[0.38, 0.98, 0.12], [0.52, 1.0, -0.02], [0.64, 0.95, -0.16], [0.74, 0.86, -0.28]], [0.115, 0.098, 0.086, 0.076], 8, 0.05);
const V_RPA = vessel([[0.38, 0.98, 0.12], [0.12, 0.97, -0.14], [-0.2, 0.95, -0.27], [-0.52, 0.9, -0.28]], [0.115, 0.1, 0.09, 0.08], 8, 0.05);
const V_SVC = vessel([[-0.63, 0.4, 0.0], [-0.6, 0.85, 0.03], [-0.56, 1.25, 0.06], [-0.57, 1.5, 0.07], [-0.66, 1.78, 0.05]], [0.155, 0.142, 0.135, 0.125, 0.115], 8, 0.05);
// vena brachiocefalica sinistra: attraversa davanti ai tronchi sovraortici e confluisce nella cava superiore
const V_LBV = vessel([[-0.56, 1.44, 0.08], [-0.25, 1.55, 0.2], [0.15, 1.65, 0.22], [0.55, 1.76, 0.16]], [0.1, 0.09, 0.085, 0.08], 8, 0.06);
const V_PV = [
  vessel([[-0.02, 0.56, -0.5], [-0.4, 0.62, -0.6]], [0.08, 0.066], 4, 0.05), vessel([[-0.02, 0.38, -0.5], [-0.4, 0.32, -0.6]], [0.08, 0.066], 4, 0.05),
  vessel([[0.44, 0.56, -0.5], [0.85, 0.62, -0.52]], [0.08, 0.066], 4, 0.05), vessel([[0.44, 0.38, -0.5], [0.85, 0.32, -0.52]], [0.08, 0.066], 4, 0.05),
];
const HI = { part: 0, cav: 0 }; // informazioni dell'ultima valutazione (parte, profondità del solco)
function heartEval(x, y, z, info) {
  const [u, a, w] = hLoc(x, y, z);
  const V = ventricles(u, a, w);
  const at = atria(x, y, z);
  let body = smin(V.v, at, 0.1);
  let gr = null, cb = 0;
  if (body < 0.2) {
    gr = grooves(u, a, w, x, y, z);
    // fasci muscolari: leggere bande elicoidali sui ventricoli
    const vm = smoothstep(0.05, -0.05, V.v - at);
    const ph = a * 16 + Math.atan2(w, u) * 2.5 + 1.3 * snoise(u * 2, a * 2, w * 2);
    cb = corBump(x, y, z);
    body += 0.055 * gr.carve - 0.036 * gr.fat - 0.011 * gr.art - 0.0035 * Math.sin(ph) * vm * (1 - gr.carve) - cb * (1 - 0.6 * gr.carve);
  }
  // ogni gruppo di vasi si raccorda al corpo, non agli altri vasi
  const aorta = smin(smin(smin(sdVessel(V_AORTA, x, y, z), sdVessel(V_BRACH, x, y, z), 0.06), sdVessel(V_CAROT, x, y, z), 0.05), sdVessel(V_SUBCL, x, y, z), 0.05);
  const pt = smin(smin(sdVessel(V_PT, x, y, z), sdVessel(V_LPA, x, y, z), 0.06), sdVessel(V_RPA, x, y, z), 0.06);
  const cave = smin(sdVessel(V_SVC, x, y, z), sdVessel(V_LBV, x, y, z), 0.07);
  let pv = 1e9; for (const t of V_PV) pv = Math.min(pv, sdVessel(t, x, y, z));
  const dA = smin(body, aorta, 0.11), dP = smin(body, pt, 0.11), dC = smin(body, cave, 0.1), dV = smin(body, pv, 0.06);
  const d = Math.min(dA, dP, dC, dV);
  if (info) {
    const m = Math.min(body, aorta, pt, cave, pv);
    let part = m === aorta || m === pv || m === pt ? 2 : m === cave ? 3 : V.v < at ? 0 : 1;
    info.cav = 0;
    if (part <= 1 && gr) {
      if (gr.fat > 0.45 || cb > 0.006) part = 4;
      info.cav = gr.carve * (1 - Math.min(1, gr.fat * 1.4));
    }
    info.part = part;
  }
  return d;
}
const heartSDF = (x, y, z) => heartEval(x, y, z, null);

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
// Le circonvoluzioni sono un motivo di Turing calcolato sulla superficie (equazione di Swift-Hohenberg su una
// nuvola di punti): strisce che serpeggiano con larghezza quasi costante, come i giri veri. Le scissure
// principali (longitudinale, laterale) sono scolpite nella forma; il solco centrale e la scissura laterale
// guidano il motivo, così i giri vicini corrono paralleli a loro.
// =====================================================================================
const SYLV = [[-0.52, -0.06], [-0.18, 0.04], [0.12, 0.15], [0.4, 0.3]];
const CENT = [[0.12, 1.1], [0.06, 0.86], [-0.02, 0.62], [-0.06, 0.42], [-0.12, 0.2]];
function lineDist2(x, y, pl) { let d = 1e9; for (let i = 0; i < pl.length - 1; i++) { const [q] = segDist(x, y, 0, [...pl[i], 0], [...pl[i + 1], 0]); d = Math.min(d, q); } return d; }
function cerBase(x, y, z) {
  const az = Math.abs(z);
  const cy = y - 0.28;
  const nar = 0.84 + 0.16 * smoothstep(-1.0, 0.25, x);
  let d = sdEllipsoid(x + 0.02, cy, z, 1.06, 0.8 * (0.9 + 0.1 * smoothstep(-0.9, 0.3, x)), 0.86 * nar);
  d = smax(d, -(y + 0.3) + (x > 0.3 ? (x - 0.3) * 0.45 : 0) + (x < -0.55 ? (-0.55 - x) * 0.5 : 0), 0.22); // base
  const tl = sdEllipsoid(x + 0.1, y + 0.15, az - 0.5, 0.66, 0.33, 0.33); // lobo temporale
  d = smin(d, tl, 0.16);
  // scissura longitudinale tra i due emisferi
  const slab = Math.max(az - 0.022, -(y + 0.05));
  d = smax(d, -slab, 0.03);
  // scissura laterale (di Silvio), profonda sul fianco
  const qs = lineDist2(x, y, SYLV);
  d += 0.085 * Math.exp(-((qs / 0.03) ** 2)) * smoothstep(0.3, 0.55, az) * smoothstep(0.45, 0.3, x);
  return d;
}

// ---- motivo di Turing sulla superficie ----
function buildSH() {
  const t0 = Date.now();
  seed2 = +(process.env.SH_SEED || 42); // seme proprio: il motivo non cambia quando si ritoccano le forme del cuore
  const box = [[-1.15, -0.55, -0.95], [1.1, 1.1, 0.95]];
  const cells = surfaceCells(cerBase, box, 0.04);
  // punti a disco di Poisson (distanza minima RMIN): un reticolo irregolare ma uniforme, senza grumi,
  // evita i modi localizzati del laplaciano che darebbero puntinature al posto delle strisce
  // WL è la lunghezza d'onda nominale: sul grafo il motivo esce circa 0,6 volte più fitto (circa 0,15 da un solco all'altro)
  const WL = +(process.env.SH_WL || 0.23), q0 = (2 * Math.PI) / WL, RMIN = 0.0185;
  const cell = 0.06;
  const grid = new Map();
  const key = (i, j, l) => ((i + 512) * 1024 + (j + 512)) * 1024 + (l + 512);
  const Pl = [], Nl = [];
  let M = 0;
  const near = (x, y, z, rad, fn) => {
    const ci = Math.floor(x / cell), cj = Math.floor(y / cell), cl = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const l = grid.get(key(ci + a, cj + b, cl + c)); if (!l) continue;
      for (const j of l) { const dx = Pl[j * 3] - x, dy = Pl[j * 3 + 1] - y, dz = Pl[j * 3 + 2] - z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 < rad * rad) fn(j, d2); }
    }
  };
  let miss = 0;
  while (miss < 60000) {
    const p = randomInCells(cells, rnd2);
    if (Math.abs(cerBase(...p)) > 0.012) continue;
    const q = projectN(cerBase, p, 4);
    let ok = true;
    near(q[0], q[1], q[2], RMIN, () => { ok = false; });
    if (!ok) { miss++; continue; }
    const g = norm3(grad(cerBase, ...q));
    Pl.push(...q); Nl.push(...g);
    const kk = key(Math.floor(q[0] / cell), Math.floor(q[1] / cell), Math.floor(q[2] / cell));
    let l = grid.get(kk); if (!l) { l = []; grid.set(kk, l); } l.push(M); M++;
  }
  const P = Float32Array.from(Pl), Nn = Float32Array.from(Nl);
  // passo medio tra i punti
  let nn = 0;
  for (let s = 0; s < 400; s++) { const i = s * 37; let best = 1e9; near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], 0.06, (j, d2) => { if (j !== i && d2 < best) best = d2; }); nn += Math.sqrt(best); }
  const h = (nn / 400) * 2; // passo del reticolo equivalente (distanza media dal più vicino ≈ metà del passo)
  const rad = Math.min(cell, 2.8 * RMIN);
  // laplaciano su grafo con pesi gaussiani (simmetrico), tarato in modo che approssimi ∇²/q0²:
  // per offset isotropi nel piano, la media pesata di u_j - u_i vale circa (σ²/2)·∇²u, con σ² = media di |d|²/2
  const off = new Int32Array(M + 1), idx = [], ww = [];
  let fsum = 0, fcnt = 0;
  for (let i = 0; i < M; i++) {
    off[i] = idx.length;
    const ni = [Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]];
    let sw = 0, sd = 0;
    near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], rad, (j, d2) => {
      if (j === i) return;
      const nd = ni[0] * Nn[j * 3] + ni[1] * Nn[j * 3 + 1] + ni[2] * Nn[j * 3 + 2];
      if (nd < 0.3) return; // l'altro emisfero, dall'altra parte della scissura
      const wgt = Math.exp(-d2 / ((1.3 * RMIN) ** 2));
      idx.push(j); ww.push(wgt); sw += wgt; sd += wgt * d2;
    });
    if (sw > 0) { const sig2 = sd / (2 * sw); fsum += 2 / (sig2 * q0 * q0) / sw; fcnt++; }
  }
  off[M] = idx.length;
  const fG = fsum / fcnt;
  // numero d'onda che varia piano sulla superficie (±18%): le strisce si piegano e si biforcano invece di
  // allinearsi in file parallele
  const sq = new Float32Array(M), QF = +(process.env.SH_QF || 6);
  for (let i = 0; i < M; i++) sq[i] = 1 + +(process.env.SH_QV || 0.25) * snoise(P[i * 3] * QF + 11, P[i * 3 + 1] * QF, P[i * 3 + 2] * QF);
  const Cw = new Float32Array(idx.length);
  for (let i = 0; i < M; i++) for (let t = off[i]; t < off[i + 1]; t++) Cw[t] = ww[t] * fG * sq[i] * sq[idx[t]];
  const I = Int32Array.from(idx);
  const Csum = new Float32Array(M);
  for (let i = 0; i < M; i++) for (let t = off[i]; t < off[i + 1]; t++) Csum[i] += Cw[t];
  // forzante: il solco centrale e la scissura laterale restano solchi
  const F = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], az = Math.abs(P[i * 3 + 2]);
    const lat = smoothstep(0.15, 0.4, az);
    F[i] = -0.75 * lat * Math.max(Math.exp(-((lineDist2(x, y, CENT) / 0.028) ** 2)), Math.exp(-((lineDist2(x, y, SYLV) / 0.03) ** 2)));
  }
  const lap = (src, dst) => { for (let i = 0; i < M; i++) { let s = -Csum[i] * src[i]; for (let t = off[i]; t < off[i + 1]; t++) s += Cw[t] * src[I[t]]; dst[i] = s; } };
  // Swift-Hohenberg semi-implicito: (1 + dt·(1+Λ)²) u' = u + dt·(r·u − u³ + F), risolto con gradiente coniugato
  const r = +(process.env.SH_R || 0.5), dt = 0.6, T = +(process.env.SH_T || 18), steps = Math.ceil(T / dt);
  const u = new Float32Array(M), t1 = new Float32Array(M), t2 = new Float32Array(M);
  const rhs = new Float32Array(M), res = new Float32Array(M), pp = new Float32Array(M), Ap = new Float32Array(M);
  for (let i = 0; i < M; i++) u[i] = (rnd2() - 0.5) * 0.2;
  const applyA = (v, out) => {
    lap(v, t1); for (let i = 0; i < M; i++) t1[i] += v[i];
    lap(t1, t2); for (let i = 0; i < M; i++) out[i] = v[i] + dt * (t2[i] + t1[i]);
  };
  let iters = 0;
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < M; i++) rhs[i] = u[i] + dt * (r * u[i] - u[i] * u[i] * u[i] + F[i]);
    applyA(u, Ap);
    let rr = 0, bb = 0;
    for (let i = 0; i < M; i++) { res[i] = rhs[i] - Ap[i]; pp[i] = res[i]; rr += res[i] * res[i]; bb += rhs[i] * rhs[i]; }
    for (let it = 0; it < 80 && rr > 1e-8 * bb; it++) {
      applyA(pp, Ap); iters++;
      let pAp = 0; for (let i = 0; i < M; i++) pAp += pp[i] * Ap[i];
      const al = rr / pAp; let rn = 0;
      for (let i = 0; i < M; i++) { u[i] += al * pp[i]; res[i] -= al * Ap[i]; rn += res[i] * res[i]; }
      const be = rn / rr; rr = rn;
      for (let i = 0; i < M; i++) pp[i] = res[i] + be * pp[i];
    }
  }
  const lmax = 2 * Math.max(...Csum);
  let rms = 0; for (let i = 0; i < M; i++) rms += u[i] * u[i]; rms = Math.sqrt(rms / M) * Math.SQRT2;
  for (let i = 0; i < M; i++) u[i] /= rms;
  if (process.env.SH_DUMP) writeFileSync(process.env.SH_DUMP, Buffer.from(new Float32Array([...P, ...Nn, ...u]).buffer));
  console.log(`motivo di Turing: ${M} punti, passo ${h.toFixed(4)}, lambda max ${lmax.toFixed(1)}, ${steps} passi, ${iters} iterazioni CG, ${(Date.now() - t0) / 1000}s`);
  // lettura del campo in un punto qualunque vicino alla superficie (media gaussiana dei vicini con normale simile)
  const sg = h * 0.75;
  function field(x, y, z, n) {
    let s = 0, ws = 0;
    near(x, y, z, 2.4 * sg, (j, d2) => {
      const nd = n[0] * Nn[j * 3] + n[1] * Nn[j * 3 + 1] + n[2] * Nn[j * 3 + 2];
      if (nd < 0.2) return;
      const wgt = Math.exp(-d2 / (sg * sg)) * nd; s += wgt * u[j]; ws += wgt;
    });
    return ws > 1e-6 ? s / ws : 0;
  }
  return { field };
}
let SH_ = null;
const shField = (x, y, z, n) => (SH_ ||= buildSH()).field(x, y, z, n);

function cerebrum(x, y, z, info) {
  const d0 = cerBase(x, y, z);
  if (d0 > 0.16 || d0 < -0.3) { if (info) info.cav = 0; return d0; }
  const g = grad(cerBase, x, y, z, 0.003);
  const g2 = dot3(g, g) || 1, gl = Math.sqrt(g2);
  const n = [g[0] / gl, g[1] / gl, g[2] / gl];
  const qx = x - g[0] * d0 / g2, qy = y - g[1] * d0 / g2, qz = z - g[2] * d0 / g2;
  const u = shField(qx, qy, qz, n);
  // profilo a S: dorso del giro arrotondato, pareti ripide, fondo del solco stretto
  const sul = 1 - smoothstep(-0.3, 0.3, u + 0.05);
  // sotto e dentro la scissura i solchi sono meno profondi
  const dep = 0.1 * (0.55 + 0.45 * smoothstep(-0.35, -0.05, qy));
  if (info) info.cav = smoothstep(0.2, 1, sul);
  return d0 + dep * sul;
}
function cerebellum(x, y, z, info) {
  const az = Math.abs(z);
  let d = smin(sdEllipsoid(x - 0.64, y + 0.42, az - 0.27, 0.4, 0.26, 0.35), sdEllipsoid(x - 0.6, y + 0.38, z, 0.3, 0.23, 0.2), 0.1);
  if (d > 0.1) { if (info) info.cav = 0; return d; }
  // lamelle parallele fitte e scissura orizzontale
  const r = len3(x - 0.5, (y + 0.24) * 1.25, z * 0.5);
  const f = Math.sin(r * 82 + 0.5 * snoise(x * 2.5, y * 2.5, z * 2.5));
  const gr = smoothstep(0.5, 0.95, f);
  const fh = Math.exp(-(((r - 0.37) / 0.016) ** 2));
  if (info) info.cav = Math.max(gr * 0.7, fh);
  return d + 0.017 * gr + 0.045 * fh;
}
// debug: immagine del campo delle circonvoluzioni vista di lato (SH_PGM=file.pgm)
if (process.env.SH_PGM) {
  const W = 520, H = 360, img = Buffer.alloc(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = -1.2 + (i / W) * 2.4, y = 1.15 - (j / H) * 1.75;
    let z = 1.0, hit = false;
    for (let k = 0; k < 80; k++) { const d = cerBase(x, y, z); if (d < 0.002) { hit = true; break; } z -= Math.max(d * 0.8, 0.004); if (z < 0) break; }
    if (!hit) { img[j * W + i] = 255; continue; }
    const g = norm3(grad(cerBase, x, y, z));
    const u = shField(x, y, z, g);
    img[j * W + i] = Math.round(clamp(0.5 + 0.45 * u, 0, 1) * 220);
  }
  writeFileSync(process.env.SH_PGM, Buffer.concat([Buffer.from(`P5 ${W} ${H} 255\n`), img]));
  process.exit(0);
}
const T_STEM = tube([[0.26, -0.12, 0], [0.33, -0.6, 0], [0.4, -1.0, 0], [0.44, -1.4, 0]], 0.17, 0.115, 6);
function stem(x, y, z) {
  return smin(sdTube(T_STEM, x, y, z), sdEllipsoid(x - 0.22, y + 0.5, z, 0.21, 0.2, 0.23), 0.08); // ponte
}
function brainEval(x, y, z, info) {
  const ia = { cav: 0 }, ib = { cav: 0 };
  const a = cerebrum(x, y, z, info ? ia : null), b = cerebellum(x, y, z, info ? ib : null), c = stem(x, y, z);
  if (info) {
    const m = Math.min(a, b, c);
    info.part = m === b ? 1 : m === c ? 2 : 0;
    info.cav = m === a ? ia.cav : m === b ? ib.cav : 0;
  }
  return smin(Math.min(a, b), c, 0.05);
}
const brainSDF = (x, y, z) => brainEval(x, y, z, null);

// ---------- campionamento ----------
// sdf(x,y,z) → distanza; opts.info(x,y,z,obj) compila obj.part (0..7) e obj.cav (profondità del solco 0..1)
// opts.rng: generatore (i polmoni usano quello storico)
function sample(name, sdf, part, box, n, opts = {}) {
  const t0 = Date.now();
  const eps = opts.eps || 0.009;
  const rng = opts.rng || rnd;
  const cells = surfaceCells(sdf, box, opts.cell || 0.035, opts.lip || 3);
  const out = new ArrayBuffer(4 + n * 10);
  const dv = new DataView(out);
  dv.setUint32(0, n, true);
  const pts = [];
  let tries = 0;
  const inf = { part: 0, cav: 0 };
  const ys = [1e9, -1e9];
  while (pts.length < n) {
    tries++;
    const [x, y, z] = randomInCells(cells, rng);
    const d = sdf(x, y, z);
    // guscio di spessore costante: |d|/|∇d| (distanza stimata), così le pareti ripide dei solchi
    // ricevono tanti granelli quanto il resto della superficie
    if (Math.abs(d) > eps * 6) continue;
    const g0 = grad(sdf, x, y, z, 0.003);
    if (Math.abs(d) / (len3(g0[0], g0[1], g0[2]) || 1) > eps) continue;
    // proiezione sulla superficie (Newton: corretta anche dove la funzione non è una distanza esatta)
    const [sx0, sy0, sz0] = projectN(sdf, [x, y, z], 3);
    // scarta le rare proiezioni che scappano (dove il gradiente è quasi nullo)
    if ((sx0 - x) ** 2 + (sy0 - y) ** 2 + (sz0 - z) ** 2 > (eps * 3) ** 2 || Math.abs(sdf(sx0, sy0, sz0)) > eps * 0.5) continue;
    let sx = sx0, sy = sy0, sz = sz0;
    let [gx, gy, gz] = norm3(grad(sdf, sx, sy, sz, 0.003));
    // occlusione ambientale lungo la normale
    let occ = 0, w = 1;
    for (const h of [0.02, 0.045, 0.08, 0.13, 0.2, 0.3]) { occ += w * Math.max(0, h - sdf(sx + gx * h, sy + gy * h, sz + gz * h)) / h; w *= 0.66; }
    let ao = clamp(1 - occ * 0.5, 0, 1);
    let p;
    if (opts.info) { inf.cav = 0; opts.info(sx, sy, sz, inf); p = inf.part; ao *= 1 - (opts.cavK || 0) * inf.cav; } else p = part(sx, sy, sz);
    // spessore della sabbia e granelli staccati
    const r = rng();
    if (r < 0.06) { const o = 0.008 + Math.pow(rng(), 2.2) * 0.09; sx += gx * o; sy += gy * o; sz += gz * o; }
    else { const o = Math.pow(rng(), 1.6) * (opts.thick ?? 0.018); sx -= gx * o; sy -= gy * o; sz -= gz * o; }
    ys[0] = Math.min(ys[0], sy); ys[1] = Math.max(ys[1], sy);
    pts.push([sx, sy, sz, gx, gy, gz, ao, p]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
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
  console.log(`${name}: ${n} punti, ${tries} tentativi, ${(Date.now() - t0) / 1000}s, y ${ys[0].toFixed(2)}..${ys[1].toFixed(2)}, occlusione media ${mean.toFixed(2)}, parti ${parts.join('/')}`);
}

const which = process.argv[3] || 'cuore,polmoni,cervello';
if (which.includes('cuore')) sample('cuore', heartSDF, null, [[-1.05, -1.45, -0.9], [1.05, 1.92, 0.85]], N, { info: heartEval, cavK: 0.45, rng: rnd2 });
if (which.includes('polmoni')) sample('polmoni', lungsSDF, lungsPart, [[-1.25, -1.35, -0.6], [1.25, 1.95, 0.6]], N);
if (which.includes('cervello')) sample('cervello', brainSDF, null, [[-1.2, -1.6, -1.0], [1.15, 1.1, 1.0]], N, { info: brainEval, cavK: 0.7, rng: rnd2 });
