// Sala 07 — Navata. Il finale: le lamelle entrano dal foro del soffitto (lo stesso da cui scende la camera)
// e si dispongono nello spazio fino a comporre il logo KINETICA.
// Il logo non è un modello: la parola viene scritta su un canvas 2D col font della pagina e letta riga per riga;
// ogni tratto pieno di una riga diventa una lamella lunga quanto il tratto (quelli lunghi sono divisi in più
// lamelle). I bordi verticali delle lettere restano esatti, le diagonali diventano gradini di lamelle.
// Il volo è nel vertex shader (partenza, arrivo, sfasamento per istanza): arrivano d'acciaio, si allungano
// alla loro misura e diventano vermiglie quando si fermano. Il modulo arriva con import() vicino alla sala.
import * as THREE from 'three';
import { quality, rng } from '../_shared/engine/vol3/index.js';
import { choreoMaterial, barGeometry, CHOREO_COMMON } from './sculpture.js';
import { C } from './config.js';

const TARGET = quality.pick(1100, 760, 440);
const ROWS = quality.pick(27, 23, 18);
const LOGO_W = 24, LOGO_Y = 9.6, LOGO_Z = -6;

/** Scrive la parola su un canvas e la legge a righe: restituisce i tratti pieni, in unità di larghezza del logo. */
function sampleWord(word, rows, want) {
  const W = 1700, H = 330;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000';
  c.textBaseline = 'alphabetic';
  c.font = '800 260px Geist, Helvetica, Arial, sans-serif';
  if ('letterSpacing' in c) c.letterSpacing = '-5px';
  c.fillText(word, 24, 262);
  const data = c.getImageData(0, 0, W, H).data;
  const ink = (x, y) => data[(y * W + x) * 4 + 3] > 128;
  // riquadro dell'inchiostro
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ink(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return { bars: [], pitch: 0.01 };
  const iw = x1 - x0 + 1, ih = y1 - y0 + 1;
  const pitch = ih / rows;
  // tratti pieni di ogni riga, letti sulla linea di mezzo
  const runs = [];
  for (let r = 0; r < rows; r++) {
    const y = Math.min(y1, Math.round(y0 + (r + 0.5) * pitch));
    let a = -1;
    for (let x = x0; x <= x1 + 1; x++) {
      const on = x <= x1 && ink(x, y);
      if (on && a < 0) a = x;
      else if (!on && a >= 0) { if (x - a >= 3) runs.push([a, x, y]); a = -1; }
    }
  }
  // lunghezza massima di una lamella: la più corta che non supera il numero di elementi disponibili
  const split = (max) => {
    const out = [];
    for (const [a, b, y] of runs) {
      const n = Math.max(1, Math.ceil((b - a) / max));
      const len = (b - a) / n;
      for (let i = 0; i < n; i++) out.push([a + (i + 0.5) * len, y, len]);
    }
    return out;
  };
  let lo = pitch * 0.9, hi = iw;
  for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (split(mid).length > want) lo = mid; else hi = mid; }
  const bars = split(hi).map(([x, y, len]) => [(x - x0) / iw - 0.5, -((y - y0) / iw - ih / iw / 2), len / iw]);
  return { bars, pitch: pitch / iw };
}

const HEAD = /* glsl */ `
${CHOREO_COMMON}
attribute vec3 aFrom; attribute vec4 aTo; attribute vec4 aRnd;
uniform float uProg, uTime, uH;
varying float vSettle;
`;
const BODY = /* glsl */ `
// ogni lamella parte con un ritardo proprio: prima le lettere a sinistra, con un po' di disordine
float kK = clamp(uProg * 2.25 - aRnd.x * 1.25, 0., 1.);
float kE = kK * kK * (3. - 2. * kK);
float kArc = sin(kK * K_PI);
vec3 kP = mix(aFrom, aTo.xyz, kE);
// traiettoria: una spirale che si spegne all'arrivo
kP += vec3(sin(kK * 7. + aRnd.y * K_TAU), .4 * cos(kK * 5. + aRnd.z * K_TAU), cos(kK * 6. + aRnd.w * K_TAU)) * kArc * (1.6 + 3.2 * aRnd.y);
float kSpin = (1. - kE) * (3. + 9. * aRnd.z);
vec3 kAx = normalize(aRnd.yzw - .5 + vec3(1e-3));
vec3 kD = kRotAxis(vec3(1., 0., 0.), kAx, kSpin);
vec3 kN = kRotAxis(vec3(0., 0., 1.), kAx, kSpin);
// da ferme, un'onda lenta le attraversa: il logo non sta mai fermo del tutto
float kWave = sin(uTime * .9 - aTo.x * .42 + aTo.y * .8);
kP.z += .11 * kWave * kE;
kD = kRotAxis(kD, vec3(1., 0., 0.), .22 * kWave * kE);
kN = kRotAxis(kN, vec3(1., 0., 0.), .22 * kWave * kE);
kN = normalize(kN - kD * dot(kN, kD));
vec3 kB = cross(kN, kD);
float kGrow = smoothstep(0., .1, kK);
// in volo hanno tutte la stessa misura; arrivando si allungano fino a quella del loro tratto
vec3 kS = vec3(mix(uH * 3.2, aTo.w, smoothstep(.55, 1., kK)), uH, uH * .34) * kGrow;
vSettle = smoothstep(.86, 1., kK);
`;

export const LOGO_ROWS = ROWS;

export async function createNave(ctx, room, gallery) {
  const { stage } = ctx;
  const group = new THREE.Group();
  if (document.fonts && document.fonts.load) { try { await document.fonts.load('800 260px Geist'); } catch (e) { /* si usa il font di ripiego */ } }

  const { bars, pitch } = sampleWord('KINETICA', ROWS, TARGET);
  const N = Math.max(1, bars.length);
  // la didascalia riporta i numeri veri: dipendono dal livello di qualità e dal font
  const put = (k, v) => document.querySelectorAll(`[data-count="${k}"]`).forEach((el) => { el.textContent = v; });
  put('nave', N); put('naveRows', ROWS);
  const rand = rng(77);
  const hole = room.doors.find((d) => d.wall === 'ceil');
  const hx = hole ? hole.origin.x : 14, hz = hole ? hole.origin.z : 9, hs = hole ? hole.size : 7;
  const from = new Float32Array(N * 3), to = new Float32Array(N * 4), rnd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const [u, v, len] = bars[i] || [0, 0, 0.01];
    to[i * 4] = u * LOGO_W; to[i * 4 + 1] = LOGO_Y + v * LOGO_W; to[i * 4 + 2] = LOGO_Z;
    to[i * 4 + 3] = Math.max(0.04, len * LOGO_W - pitch * LOGO_W * 0.16);
    // partenza: il foro del soffitto
    from[i * 3] = hx + (rand() - 0.5) * (hs - 1.4); from[i * 3 + 1] = room.size[1] + 0.4 + rand() * 1.5; from[i * 3 + 2] = hz + (rand() - 0.5) * (hs - 1.4);
    // ordine d'arrivo: da sinistra a destra, con disordine
    rnd[i * 4] = Math.min(1, Math.max(0, (u + 0.5) * 0.72 + rand() * 0.28));
    rnd[i * 4 + 1] = rand(); rnd[i * 4 + 2] = rand(); rnd[i * 4 + 3] = rand();
  }
  const geo = barGeometry({ bevel: 0.1, crownY: 0.14 });
  geo.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3));
  geo.setAttribute('aTo', new THREE.InstancedBufferAttribute(to, 4));
  geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4));
  const uniforms = { uProg: { value: 0 }, uTime: { value: 0 }, uH: { value: pitch * LOGO_W * 0.74 }, uRed: { value: C.vermilion.clone() } };
  const material = choreoMaterial({
    uniforms, head: HEAD, body: BODY, key: 'kinetica-finale', color: C.steel.clone(), metalness: 1, roughness: 0.16,
    fragHead: 'varying float vSettle; uniform vec3 uRed;',
    // ferme, le lamelle sono vermiglio pieno (un colore, non un metallo): resta solo un accenno di volume
    fragOut: 'outgoingLight = mix(outgoingLight, uRed * (.9 + .1 * normal.y), vSettle);',
  });
  const mesh = new THREE.InstancedMesh(geo, material, N);
  mesh.frustumCulled = false;
  mesh.layers.enable(1);
  group.add(mesh);

  const debug = { count: N, rows: ROWS, progress: 0, settled: false };
  let time = 0;

  return {
    group, debug,
    shadow: { center: [0, LOGO_Z], size: 34, strength: 0.3 },
    update(local, t, dt) {
      time += dt * stage.motion;
      const p = Math.min(1, Math.max(0, (local - 0.1) / 0.25));
      uniforms.uProg.value = p;
      uniforms.uTime.value = time;
      debug.progress = p; debug.settled = p >= 1;
    },
    dispose() { geo.dispose(); material.dispose(); mesh.dispose(); },
  };
}
