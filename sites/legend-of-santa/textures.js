// Texture PBR procedurali (colore, normale, rugosità) generate su canvas: niente file, nessun costo.
// Ogni funzione restituisce { map, normalMap, roughnessMap } pronti per MeshStandardMaterial.
import * as THREE from 'three';

function hash(ix, iy, seed) { let h = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
// rumore di valore periodico (si ripete ogni "per" celle: le texture sono continue ai bordi)
function vnoise(x, y, per, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const g = (a, b) => hash(((a % per) + per) % per, ((b % per) + per) % per, seed);
  return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy;
}
function fbm(x, y, per, seed, oct = 5) { let a = 0.5, s = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, per * f, seed + i * 7); a *= 0.5; f *= 2; } return s; }

function build(size, fn, { normalStrength = 3, repeat = 1 } = {}) {
  const N = size;
  const H = new Float32Array(N * N), col = new Uint8ClampedArray(N * N * 4), rough = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = fn(x / N, y / N, x, y);
    const i = y * N + x;
    H[i] = o.h;
    col[i * 4] = o.c[0] * 255; col[i * 4 + 1] = o.c[1] * 255; col[i * 4 + 2] = o.c[2] * 255; col[i * 4 + 3] = 255;
    const rv = o.r * 255; rough[i * 4] = rough[i * 4 + 1] = rough[i * 4 + 2] = rv; rough[i * 4 + 3] = 255;
  }
  const nrm = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const hl = H[y * N + ((x + N - 1) % N)], hr = H[y * N + ((x + 1) % N)], hu = H[((y + N - 1) % N) * N + x], hd = H[((y + 1) % N) * N + x];
    let nx = (hl - hr) * normalStrength, ny = (hu - hd) * normalStrength, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * N + x) * 4;
    nrm[i] = (nx * 0.5 + 0.5) * 255; nrm[i + 1] = (ny * 0.5 + 0.5) * 255; nrm[i + 2] = (nz * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
  }
  const mk = (data, srgb) => {
    const c = document.createElement('canvas'); c.width = c.height = N;
    c.getContext('2d').putImageData(new ImageData(data, N, N), 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
    t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  return { map: mk(col, true), normalMap: mk(nrm, false), roughnessMap: mk(rough, false) };
}

const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Pietra squadrata a corsi irregolari, con malta e macchie. */
export function stoneTexture(size = 512, seed = 3) {
  const rows = 8, rh = 1 / rows;
  return build(size, (u, v) => {
    const row = Math.floor(v / rh), off = hash(row, 0, seed) ; const bw = 0.22 + hash(row, 1, seed) * 0.12;
    const cu = (u + off) % 1, bi = Math.floor(cu / bw);
    const lu = (cu - bi * bw) / bw, lv = (v - row * rh) / rh;
    const edge = Math.min(lu, 1 - lu, lv * 0.6, (1 - lv) * 0.6);
    const mortar = edge < 0.05 ? 1 : 0;
    const tint = hash(bi, row, seed + 5);
    const n = fbm(u * 24, v * 24, 24, seed, 5), fine = fbm(u * 120, v * 120, 120, seed + 9, 2);
    const base = mix3([0.33, 0.31, 0.29], [0.5, 0.47, 0.42], tint * 0.8 + n * 0.4);
    const c = mortar ? [0.2, 0.19, 0.18] : mix3(base, [base[0] * 0.65, base[1] * 0.65, base[2] * 0.65], fine * 0.7);
    const h = mortar ? 0 : 0.55 + n * 0.35 + fine * 0.2 - Math.max(0, 0.12 - edge) * 3;
    return { h, c, r: mortar ? 1 : 0.78 + n * 0.2 };
  }, { normalStrength: 4 });
}

/** Assi di quercia verticali, venature lunghe, giunti scuri. */
export function woodTexture(size = 512, seed = 11, planks = 8) {
  return build(size, (u, v) => {
    const pi = Math.floor(u * planks), lu = u * planks - pi;
    const edge = Math.min(lu, 1 - lu);
    const gap = edge < 0.035 ? 1 : 0;
    const t = hash(pi, 0, seed);
    const grain = fbm(u * planks * 3 + pi * 5, v * 3, planks * 3 + 5, seed + pi, 4);
    const rings = Math.sin((u * planks + grain * 4) * 38) * 0.5 + 0.5;
    const knot = fbm(u * 12 + pi, v * 6, 12, seed + 40, 3);
    const d = mix3([0.16, 0.095, 0.055], [0.3, 0.18, 0.1], 0.35 + t * 0.4 + rings * 0.25);
    const c = gap ? [0.03, 0.02, 0.012] : [d[0] * (0.8 + knot * 0.4), d[1] * (0.8 + knot * 0.4), d[2] * (0.8 + knot * 0.4)];
    return { h: gap ? 0 : 0.6 + rings * 0.15 + grain * 0.2, c, r: gap ? 1 : 0.62 + grain * 0.3 };
  }, { normalStrength: 3.2 });
}

/** Intonaco a calce: macchie, graffi, sfumature calde. */
export function plasterTexture(size = 512, seed = 21, tintA = [0.93, 0.88, 0.78], tintB = [0.78, 0.68, 0.54]) {
  return build(size, (u, v) => {
    const big = fbm(u * 5, v * 5, 5, seed, 4), mid = fbm(u * 28, v * 28, 28, seed + 3, 4), fine = fbm(u * 160, v * 160, 160, seed + 6, 2);
    const stain = Math.pow(big, 1.5);
    const c = mix3(tintA, tintB, stain * 0.9 + mid * 0.25);
    const k = 0.86 + fine * 0.22;
    return { h: mid * 0.5 + fine * 0.5, c: [c[0] * k, c[1] * k, c[2] * k], r: 0.82 + mid * 0.16 };
  }, { normalStrength: 2.2 });
}

/** Acciottolato a celle irregolari (vicoli). */
export function cobbleTexture(size = 512, seed = 31, cells = 9) {
  return build(size, (u, v) => {
    const x = u * cells, y = v * cells, ix = Math.floor(x), iy = Math.floor(y);
    let d1 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = ix + i, cy = iy + j, wx = ((cx % cells) + cells) % cells, wy = ((cy % cells) + cells) % cells;
      const px = cx + 0.2 + hash(wx, wy, seed) * 0.6, py = cy + 0.2 + hash(wx, wy, seed + 1) * 0.6;
      const d = Math.hypot(x - px, y - py);
      if (d < d1) { d1 = d; id = hash(wx, wy, seed + 2); }
    }
    const dome = Math.max(0, 1 - d1 * 1.9);
    const n = fbm(u * 60, v * 60, 60, seed, 3);
    const base = mix3([0.22, 0.2, 0.19], [0.42, 0.38, 0.33], id * 0.9);
    const gap = dome < 0.12;
    const c = gap ? [0.07, 0.065, 0.06] : [base[0] * (0.75 + n * 0.5), base[1] * (0.75 + n * 0.5), base[2] * (0.75 + n * 0.5)];
    return { h: gap ? 0 : 0.4 + Math.sqrt(dome) * 0.5 + n * 0.1, c, r: gap ? 1 : 0.7 + n * 0.25 };
  }, { normalStrength: 4.5 });
}

/** Neve: grana finissima e piccoli cristalli (la rugosità bassa dà lo scintillio con la luce radente). */
export function snowTexture(size = 512, seed = 41) {
  return build(size, (u, v) => {
    const big = fbm(u * 6, v * 6, 6, seed, 4), fine = fbm(u * 220, v * 220, 220, seed + 2, 2);
    const sparkle = hash(Math.floor(u * size), Math.floor(v * size), seed + 8) > 0.985 ? 1 : 0;
    const c = mix3([0.78, 0.84, 0.95], [0.97, 0.98, 1], big * 0.7 + fine * 0.3);
    return { h: big * 0.8 + fine * 0.3, c: sparkle ? [1, 1, 1] : c, r: sparkle ? 0.15 : 0.55 + fine * 0.3 };
  }, { normalStrength: 1.6 });
}
