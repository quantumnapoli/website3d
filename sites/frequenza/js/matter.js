// FREQUENZA — la materia: un'icosfera densa divisa in celle di Voronoi dai lati dritti, deformata nel vertex shader.
// Qui si costruisce la geometria (una sola volta, a fette per non bloccare il thread principale) e si
// espone l'interfaccia che la regia usa a ogni frame: parametri di forma, modi, impulsi.
import * as THREE from 'three';
import { rng } from '../_shared/engine/vol3/index.js';
import { MATTER_VERT, MATTER_FRAG, CORE_VERT, CORE_FRAG, PLATE_RIM } from './shaders/matter.glsl.js';

/** Modi dell'onda stazionaria (l, m): armoniche sferiche reali, dal più semplice al più fitto. */
export const MODES = [[2, 0], [3, 2], [4, 2], [5, 3], [6, 4], [7, 4], [8, 6], [10, 5]];
/** Frequenza del modo l di una goccia che oscilla (Rayleigh): ω² ∝ l(l−1)(l+2). Base 110 Hz per l = 2. */
export const modeHz = (l) => 110 * Math.sqrt((l * (l - 1) * (l + 2)) / 8);

function legendre(l, m, x) {
  let pmm = 1;
  if (m > 0) { const s = Math.sqrt(Math.max(0, (1 - x) * (1 + x))); let fact = 1; for (let i = 1; i <= m; i++) { pmm *= -fact * s; fact += 2; } }
  if (l === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pmmp1;
  let pll = 0;
  for (let L = m + 2; L <= l; L++) { pll = ((2 * L - 1) * x * pmmp1 - (L + m - 1) * pmm) / (L - m); pmm = pmmp1; pmmp1 = pll; }
  return pll;
}
/** Normalizzazione: il picco di ogni modo vale 1, così tutti deformano con la stessa ampiezza. */
const MODE_K = MODES.map(([l, m]) => { let mx = 0; for (let i = 0; i <= 400; i++) mx = Math.max(mx, Math.abs(legendre(l, m, -1 + i / 200))); return 1 / mx; });

/**
 * Taglia un poligono convesso (x, y, z in fila) col semispazio n·p ≥ 0. Il piano passa per l'origine, quindi i
 * punti nuovi, riportati sulla sfera unitaria, restano sul piano: i due lati di un taglio combaciano.
 */
function clip(poly, nx, ny, nz) {
  const out = [], n = poly.length / 3, nn = nx * nx + ny * ny + nz * nz;
  let ax = poly[n * 3 - 3], ay = poly[n * 3 - 2], az = poly[n * 3 - 1];
  let da = ax * nx + ay * ny + az * nz;
  for (let i = 0; i < n; i++) {
    const bx = poly[i * 3], by = poly[i * 3 + 1], bz = poly[i * 3 + 2];
    const db = bx * nx + by * ny + bz * nz;
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      let x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      const r = (x * nx + y * ny + z * nz) / nn;
      x -= nx * r; y -= ny * r; z -= nz * r;
      const l = Math.hypot(x, y, z);
      out.push(x / l, y / l, z / l);
    }
    if (db >= 0) out.push(bx, by, bz);
    ax = bx; ay = by; az = bz; da = db;
  }
  return out;
}

/** Come clip(), ma per un parallelo y = h (piano che non passa per l'origine): i punti nuovi restano sul parallelo. */
function clipLat(poly, h, above) {
  const out = [], n = poly.length / 3, s = above ? 1 : -1, rr = Math.sqrt(1 - h * h);
  let ax = poly[n * 3 - 3], ay = poly[n * 3 - 2], az = poly[n * 3 - 1];
  let da = s * (ay - h);
  for (let i = 0; i < n; i++) {
    const bx = poly[i * 3], by = poly[i * 3 + 1], bz = poly[i * 3 + 2];
    const db = s * (by - h);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t, l = Math.hypot(x, z) || 1;
      out.push((x / l) * rr, h, (z / l) * rr);
    }
    if (db >= 0) out.push(bx, by, bz);
    ax = bx; ay = by; az = bz; da = db;
  }
  return out;
}

/**
 * Cuciture: linee lungo cui la maglia ha sempre uno spigolo, [nx, ny, nz, w] con n·p = w.
 * Le due diagonali sono gli angoli della lastra, l'equatore e i due paralleli ±PLATE_RIM il suo bordo.
 */
const SEAMS = [[1, 0, -1, 0], [1, 0, 1, 0], [0, 1, 0, 0], [0, 1, 0, PLATE_RIM], [0, 1, 0, -PLATE_RIM]];
const EPS = 1e-6;
const crosses = (a, b, c) => (a > EPS || b > EPS || c > EPS) && (a < -EPS || b < -EPS || c < -EPS);

/**
 * Costruisce la geometria: icosfera → celle di Voronoi attorno a punti di Fibonacci. I triangoli che stanno a
 * cavallo di due o più celle vengono tagliati lungo le bisettrici (cerchi massimi), così ogni tessera ha lati
 * dritti invece di seguire la maglia. Vertici saldati dentro la cella e duplicati sul bordo, geometria indicizzata.
 */
async function buildGeometry(detail, cells, yieldFrame) {
  const ico = new THREE.IcosahedronGeometry(1, detail);
  const src = ico.attributes.position.array;
  const srcTris = src.length / 9;
  const rand = rng(7);

  // centri delle celle: spirale di Fibonacci con un po' di disordine
  const cx = new Float32Array(cells), cy = new Float32Array(cells), cz = new Float32Array(cells), cr = new Float32Array(cells * 3);
  const ga = Math.PI * (3 - Math.sqrt(5));
  const jit = 0.55 * Math.sqrt((4 * Math.PI) / cells);
  for (let i = 0; i < cells; i++) {
    const y = 1 - (2 * (i + 0.5)) / cells, r = Math.sqrt(1 - y * y), a = i * ga;
    let x = Math.cos(a) * r + (rand() - 0.5) * jit, yy = y + (rand() - 0.5) * jit, z = Math.sin(a) * r + (rand() - 0.5) * jit;
    const n = Math.hypot(x, yy, z);
    cx[i] = x / n; cy[i] = yy / n; cz[i] = z / n;
    cr[i * 3] = rand(); cr[i * 3 + 1] = rand(); cr[i * 3 + 2] = rand();
  }

  const Q = 4096, W = 2 * Q + 1;
  const qkey = (x, y, z) => ((Math.round(x * Q) + Q) * W + (Math.round(y * Q) + Q)) * W + (Math.round(z * Q) + Q);

  // cella più vicina a un vertice dell'icosfera (ogni vertice è condiviso da sei triangoli: si calcola una volta)
  const nearCache = new Map();
  const nearest = (x, y, z) => {
    const k = qkey(x, y, z);
    let b = nearCache.get(k);
    if (b === undefined) {
      let bd = -2; b = 0;
      for (let c = 0; c < cells; c++) { const dd = x * cx[c] + y * cy[c] + z * cz[c]; if (dd > bd) { bd = dd; b = c; } }
      nearCache.set(k, b);
    }
    return b;
  };

  const map = new Map();
  const pos = [], cen = [], rnd = [], index = [];
  let count = 0, t0 = performance.now();
  const vid = (x, y, z, cell) => {
    const key = qkey(x, y, z) * 2048 + cell;
    let id = map.get(key);
    if (id === undefined) {
      id = count++;
      map.set(key, id);
      pos.push(x, y, z);
      cen.push(cx[cell], cy[cell], cz[cell]);
      rnd.push(cr[cell * 3], cr[cell * 3 + 1], cr[cell * 3 + 2]);
    }
    return id;
  };
  // poligono convesso → ventaglio di triangoli (quelli degeneri si saltano)
  const emit = (poly, cell) => {
    const n = poly.length / 3;
    if (n < 3) return;
    const i0 = vid(poly[0], poly[1], poly[2], cell);
    let i1 = vid(poly[3], poly[4], poly[5], cell);
    for (let i = 2; i < n; i++) {
      const i2 = vid(poly[i * 3], poly[i * 3 + 1], poly[i * 3 + 2], cell);
      if (i0 !== i1 && i1 !== i2 && i0 !== i2) index.push(i0, i1, i2);
      i1 = i2;
    }
  };

  const dots = new Float32Array(cells);
  const near = [];
  for (let t = 0; t < srcTris; t++) {
    const o = t * 9;
    const ax = src[o], ay = src[o + 1], az = src[o + 2], bx = src[o + 3], by = src[o + 4], bz = src[o + 5], ex = src[o + 6], ey = src[o + 7], ez = src[o + 8];
    const ka = nearest(ax, ay, az), kb = nearest(bx, by, bz), kc = nearest(ex, ey, ez);
    const same = ka === kb && kb === kc;
    const seam = crosses(ax - az, bx - bz, ex - ez) || crosses(ax + az, bx + bz, ex + ez)
      || crosses(ay, by, ey) || crosses(ay - PLATE_RIM, by - PLATE_RIM, ey - PLATE_RIM) || crosses(ay + PLATE_RIM, by + PLATE_RIM, ey + PLATE_RIM);
    if (same && !seam) {
      // caso comune: il triangolo sta tutto in una cella (le celle sono convesse) e non tocca nessuna cucitura
      index.push(vid(ax, ay, az, ka), vid(bx, by, bz, ka), vid(ex, ey, ez, ka));
    } else {
      let pieces = [[ax, ay, az, bx, by, bz, ex, ey, ez]];
      if (seam) {
        for (const [nx, ny, nz, w] of SEAMS) {
          const next = [];
          for (const p of pieces) {
            let lo = false, hi = false;
            for (let i = 0; i < p.length; i += 3) { const d = p[i] * nx + p[i + 1] * ny + p[i + 2] * nz - w; if (d > EPS) hi = true; else if (d < -EPS) lo = true; }
            if (!(lo && hi)) next.push(p);
            else if (w === 0) next.push(clip(p, nx, ny, nz), clip(p, -nx, -ny, -nz));
            else next.push(clipLat(p, w, true), clipLat(p, w, false));
          }
          pieces = next;
        }
      }
      if (same) {
        for (const p of pieces) emit(p, ka);
      } else {
        // celle che possono possedere un punto del triangolo: quelle entro due raggi del triangolo dalla più vicina al baricentro
        let mx = ax + bx + ex, my = ay + by + ey, mz = az + bz + ez;
        const ml = Math.hypot(mx, my, mz); mx /= ml; my /= ml; mz /= ml;
        const rho = Math.acos(Math.min(1, Math.min(mx * ax + my * ay + mz * az, mx * bx + my * by + mz * bz, mx * ex + my * ey + mz * ez)));
        let bd = -2;
        for (let c = 0; c < cells; c++) { const dd = mx * cx[c] + my * cy[c] + mz * cz[c]; dots[c] = dd; if (dd > bd) bd = dd; }
        const lim = Math.cos(Math.min(Math.PI, Math.acos(Math.min(1, bd)) + 2 * rho + 1e-4));
        near.length = 0;
        for (let c = 0; c < cells; c++) if (dots[c] >= lim) near.push(c);
        for (const p of pieces) {
          for (const k of near) {
            let poly = p;
            for (const j of near) {
              if (j === k) continue;
              poly = clip(poly, cx[k] - cx[j], cy[k] - cy[j], cz[k] - cz[j]);
              if (poly.length < 9) break;
            }
            if (poly.length >= 9) emit(poly, k);
          }
        }
      }
    }
    // si cede il passo al browser ogni ~10 ms: il loader continua a muoversi, nessun blocco lungo
    if ((t & 255) === 0 && performance.now() - t0 > 10) { await yieldFrame(); t0 = performance.now(); }
  }
  ico.dispose();

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  return { geometry: g, tris: index.length / 3, verts: count };
}

export async function createMatter({ detail, cells, yieldFrame }) {
  const { geometry, tris, verts } = await buildGeometry(detail, cells, yieldFrame);

  const U = {
    uTime: { value: 0 },
    uBands: { value: new THREE.Vector3() },
    uAmp: { value: new THREE.Vector3(0.3, 0.05, 0.3) },
    uSH: { value: 0 }, uMode: { value: new THREE.Vector4(3, 2, 4, 2) }, uModeK: { value: new THREE.Vector2(1, 1) }, uModeMix: { value: 0 }, uShOsc: { value: 0 },
    uFacet: { value: 0 }, uExtrude: { value: 0 }, uFrag: { value: 0 }, uPlate: { value: 0 }, uCollapse: { value: 0 },
    uQuant: { value: 0 }, uSlice: { value: 0 }, uSliceSeed: { value: 0 },
    uChladni: { value: new THREE.Vector4(1, 2, 2, 3) }, uChMix: { value: 0 }, uVib: { value: 0 },
    uImpN: { value: 0 },
    uImp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 1, 0, -100)) },
    uImpPar: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 16, 1.6, 2)) },
    uImpCol: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
    uFlat: { value: 0 }, uFade: { value: 0 }, uFilm: { value: 0.5 }, uInner: { value: 1 }, uClosed: { value: 1 }, uHot: { value: 0 },
    // passo delle differenze finite per le normali: circa un lato di triangolo
    uEps: { value: 1.107 / (detail + 1) },
    uPlateGlow: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: MATTER_VERT, fragmentShader: MATTER_FRAG, uniforms: U, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  const coreU = { uGlow: { value: 0 }, uBands: U.uBands, uTime: U.uTime };
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 4), new THREE.ShaderMaterial({ vertexShader: CORE_VERT, fragmentShader: CORE_FRAG, uniforms: coreU }));
  core.visible = false;

  const group = new THREE.Group();
  group.add(mesh, core);

  let slot = 0, impulses = 0, lastImpulse = null;
  const M = {
    group, mesh, core, uniforms: U, tris, verts,
    get impulses() { return impulses; },
    get lastImpulse() { return lastImpulse; },
    /** Imposta i due modi tra cui si sfuma (indici in MODES) e il peso del secondo. */
    setModes(a, b, mix) {
      U.uMode.value.set(MODES[a][0], MODES[a][1], MODES[b][0], MODES[b][1]);
      U.uModeK.value.set(MODE_K[a], MODE_K[b]);
      U.uModeMix.value = mix;
    },
    /**
     * Impulso: un'onda che parte dalla direzione dir. time è il tempo di scena (stage.time).
     * amp ampiezza, k numero d'onda, speed velocità angolare (rad/s), decay smorzamento, color THREE.Color lineare HDR.
     */
    impulse(dir, time, { amp = 0.1, k = 16, speed = 1.7, decay = 1.8, color = null } = {}) {
      const i = slot; slot = (slot + 1) % 8;
      U.uImp.value[i].set(dir.x, dir.y, dir.z, time);
      U.uImpPar.value[i].set(amp, k, speed, decay);
      if (color) U.uImpCol.value[i].set(color.r, color.g, color.b); else U.uImpCol.value[i].set(0, 0, 0);
      U.uImpN.value = Math.max(U.uImpN.value, i + 1);
      impulses++;
      lastImpulse = { dir: [dir.x, dir.y, dir.z], amp, time };
    },
    /** Energia visiva residua degli impulsi (per i test e per il bagliore del bloom). */
    impulseEnergy(time) {
      let e = 0;
      for (let i = 0; i < 8; i++) { const age = time - U.uImp.value[i].w; if (age >= 0 && age < 5) e += U.uImpPar.value[i].x * Math.exp(-age * U.uImpPar.value[i].w); }
      return e;
    },
    dispose() { geometry.dispose(); material.dispose(); core.geometry.dispose(); core.material.dispose(); },
  };
  return M;
}
