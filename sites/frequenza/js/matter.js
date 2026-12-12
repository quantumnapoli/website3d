// FREQUENZA — la materia: un'icosfera densa divisa in celle, deformata nel vertex shader.
// Qui si costruisce la geometria (una sola volta, a fette per non bloccare il thread principale) e si
// espone l'interfaccia che la regia usa a ogni frame: parametri di forma, modi, impulsi.
import * as THREE from 'three';
import { rng } from '../_shared/engine/vol3/index.js';
import { MATTER_VERT, MATTER_FRAG, CORE_VERT, CORE_FRAG } from './shaders/matter.glsl.js';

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
 * Costruisce la geometria: icosfera non indicizzata → celle attorno a punti di Fibonacci → vertici saldati
 * dentro la cella e duplicati sul bordo (indicizzata: circa un quarto dei vertici della versione non indicizzata).
 */
async function buildGeometry(detail, cells, yieldFrame) {
  const ico = new THREE.IcosahedronGeometry(1, detail);
  const src = ico.attributes.position.array;
  const tris = src.length / 9;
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

  const map = new Map();
  const pos = [], cen = [], rnd = [];
  const index = new Uint32Array(tris * 3);
  let count = 0, t0 = performance.now();
  const Q = 4096, W = 2 * Q + 1;
  for (let t = 0; t < tris; t++) {
    const o = t * 9;
    const mx = (src[o] + src[o + 3] + src[o + 6]) / 3, my = (src[o + 1] + src[o + 4] + src[o + 7]) / 3, mz = (src[o + 2] + src[o + 5] + src[o + 8]) / 3;
    let best = 0, bd = -2;
    for (let c = 0; c < cells; c++) { const dd = mx * cx[c] + my * cy[c] + mz * cz[c]; if (dd > bd) { bd = dd; best = c; } }
    for (let v = 0; v < 3; v++) {
      const x = src[o + v * 3], y = src[o + v * 3 + 1], z = src[o + v * 3 + 2];
      const key = (((Math.round(x * Q) + Q) * W + (Math.round(y * Q) + Q)) * W + (Math.round(z * Q) + Q)) * 2048 + best;
      let id = map.get(key);
      if (id === undefined) {
        id = count++;
        map.set(key, id);
        pos.push(x, y, z);
        cen.push(cx[best], cy[best], cz[best]);
        rnd.push(cr[best * 3], cr[best * 3 + 1], cr[best * 3 + 2]);
      }
      index[t * 3 + v] = id;
    }
    // si cede il passo al browser ogni ~10 ms: il loader continua a muoversi, nessun blocco lungo
    if ((t & 1023) === 0 && performance.now() - t0 > 10) { await yieldFrame(); t0 = performance.now(); }
  }
  ico.dispose();

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  return { geometry: g, tris, verts: count };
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
