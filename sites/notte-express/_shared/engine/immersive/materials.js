// Material library: texture procedurali generate su canvas (nessuna fotografia), tutte ripetibili
// senza cuciture (rumore periodico), più una cache di materiali PBR condivisi.
import * as THREE from 'three';
import { isMobile } from '../core.js';

export const TEX = isMobile ? 256 : 512;

/* ---------- rumore periodico (value noise su reticolo modulo periodo) ---------- */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export function makeNoise(seed = 1) {
  const r = rng(seed * 9973 + 17);
  const perm = new Uint16Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; vals[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const lat = (x, y) => vals[perm[(perm[x & 255] + y) & 511] & 255];
  const fade = (t) => t * t * (3 - 2 * t);
  /** value noise 2D periodico: x,y in unità di cella, periodo in celle */
  function noise(x, y, px = 256, py = px) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py;
    const x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const u = fade(xf), v = fade(yf);
    const a = lat(x0, y0), b = lat(x1, y0), c = lat(x0, y1), d = lat(x1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 4, px = 8, py = px, gain = 0.5) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f, px * f, py * f); n += a; a *= gain; f *= 2; }
    return s / n;
  }
  return { noise, fbm, random: r };
}

/**
 * Genera una famiglia di texture (colore, rugosità, rilievo) da una funzione per pixel.
 * fn(u, v, out) scrive out.r,g,b (0..1), out.rough (0..1), out.h (0..1). u,v in [0,1).
 */
export function proceduralSet(fn, { size = TEX, rough = true, bump = true, repeat = [1, 1] } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const cc = mk(), rc = rough ? mk() : null, bc = bump ? mk() : null;
  const ci = cc.getContext('2d').createImageData(size, size);
  const ri = rc && rc.getContext('2d').createImageData(size, size);
  const bi = bc && bc.getContext('2d').createImageData(size, size);
  const out = { r: 0, g: 0, b: 0, rough: 0.5, h: 0.5 };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      fn(x / size, y / size, out);
      const i = (y * size + x) * 4;
      ci.data[i] = out.r * 255; ci.data[i + 1] = out.g * 255; ci.data[i + 2] = out.b * 255; ci.data[i + 3] = 255;
      if (ri) { const v = out.rough * 255; ri.data[i] = v; ri.data[i + 1] = v; ri.data[i + 2] = v; ri.data[i + 3] = 255; }
      if (bi) { const v = out.h * 255; bi.data[i] = v; bi.data[i + 1] = v; bi.data[i + 2] = v; bi.data[i + 3] = 255; }
    }
  }
  cc.getContext('2d').putImageData(ci, 0, 0);
  if (rc) rc.getContext('2d').putImageData(ri, 0, 0);
  if (bc) bc.getContext('2d').putImageData(bi, 0, 0);
  const wrap = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cc, true), roughnessMap: rc ? wrap(rc, false) : null, bumpMap: bc ? wrap(bc, false) : null, canvas: cc };
}

const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mix3 = (a, b, t, o) => { o.r = a[0] + (b[0] - a[0]) * t; o.g = a[1] + (b[1] - a[1]) * t; o.b = a[2] + (b[2] - a[2]) * t; };

/* ---------- ricette ---------- */

/** Carta: fibre corte orientate + grana fine. */
export function paperTexture({ base = '#f3efe6', fiber = '#d9d2c4', seed = 3, roughness = 0.82 } = {}) {
  const N = makeNoise(seed); const A = hex(base), B = hex(fiber);
  return proceduralSet((u, v, o) => {
    const g = N.fbm(u * 64, v * 64, 2, 64);
    const f = N.fbm(u * 6, v * 90, 3, 6, 90);
    const fib = Math.pow(Math.max(0, f - 0.5) * 2, 3);
    const t = Math.min(1, g * 0.35 + fib * 0.9);
    mix3(A, B, t, o);
    o.rough = roughness + (g - 0.5) * 0.1;
    o.h = 0.5 + (g - 0.5) * 0.5 + fib * 0.3;
  });
}

/** Kraft: fibre lunghe evidenti, macchie di cottura. */
export function kraftTexture({ base = '#c19a6b', dark = '#8e6a43', seed = 5 } = {}) {
  const N = makeNoise(seed); const A = hex(base), B = hex(dark);
  return proceduralSet((u, v, o) => {
    const blot = N.fbm(u * 4, v * 4, 4, 4);
    const fib = N.fbm(u * 3, v * 120, 3, 3, 120);
    const grain = N.noise(u * 200, v * 200, 200);
    const t = Math.min(1, Math.max(0, (blot - 0.45) * 1.2 + Math.pow(Math.max(0, fib - 0.55) * 2.2, 2) * 0.8 + grain * 0.12));
    mix3(A, B, t, o);
    o.rough = 0.88; o.h = 0.45 + fib * 0.35 + grain * 0.2;
  });
}

/** Cemento / microcemento: nuvole tonali, pori, velature. */
export function concreteTexture({ base = '#b9b5ae', dark = '#8d8984', seed = 7, pores = 0.04 } = {}) {
  const N = makeNoise(seed); const A = hex(base), B = hex(dark);
  return proceduralSet((u, v, o) => {
    const c = N.fbm(u * 5, v * 5, 5, 5);
    const d = N.fbm(u * 24, v * 24, 3, 24);
    const p = N.noise(u * 160, v * 160, 160);
    const pore = p > 1 - pores ? 1 : 0;
    const t = Math.min(1, Math.max(0, (c - 0.35) * 1.3 + (d - 0.5) * 0.3 + pore * 0.5));
    mix3(A, B, t, o);
    o.rough = 0.78 + (d - 0.5) * 0.2; o.h = 0.55 + (c - 0.5) * 0.4 - pore * 0.5;
  });
}

/** Rovere: venature lungo v, raggi midollari, nodi rari. */
export function woodTexture({ light = '#c9a57a', dark = '#8f6a45', seed = 11, rings = 26 } = {}) {
  const N = makeNoise(seed); const A = hex(light), B = hex(dark);
  return proceduralSet((u, v, o) => {
    const warp = N.fbm(u * 3, v * 1, 4, 3, 1) * 3.2;
    const ring = (u * rings + warp) % 1;
    const vein = Math.pow(Math.abs(Math.sin(ring * Math.PI)), 7);
    const fine = N.fbm(u * 120, v * 4, 2, 120, 4);
    const t = Math.min(1, vein * 0.55 + (fine - 0.5) * 0.5 + 0.2);
    mix3(A, B, Math.max(0, t), o);
    o.rough = 0.55 + vein * 0.15; o.h = 0.5 + (fine - 0.5) * 0.6 - vein * 0.25;
  });
}

/** Travertino: strati orizzontali, vacuoli allungati. */
export function travertineTexture({ base = '#e3d6c0', band = '#c9b597', seed = 13 } = {}) {
  const N = makeNoise(seed); const A = hex(base), B = hex(band);
  return proceduralSet((u, v, o) => {
    const w = N.fbm(u * 2, v * 6, 4, 2, 6);
    const layer = Math.sin((v * 22 + w * 3) * Math.PI) * 0.5 + 0.5;
    const holes = N.fbm(u * 6, v * 40, 3, 6, 40);
    const hole = holes > 0.68 ? (holes - 0.68) * 6 : 0;
    const t = Math.min(1, layer * 0.45 + (w - 0.5) * 0.4 + hole * 0.6);
    mix3(A, B, Math.max(0, t), o);
    o.rough = 0.62 + hole * 0.3; o.h = 0.6 - hole * 0.7 + (w - 0.5) * 0.2;
  });
}

/** Pietra scura (basalto/pietra lavica levigata): grana fine e screziature. */
export function darkStoneTexture({ base = '#3a3835', fleck = '#5c5a55', seed = 17 } = {}) {
  const N = makeNoise(seed); const A = hex(base), B = hex(fleck);
  return proceduralSet((u, v, o) => {
    const c = N.fbm(u * 8, v * 8, 4, 8);
    const f = N.noise(u * 220, v * 220, 220);
    const t = Math.min(1, Math.max(0, (c - 0.45) * 1.4 + (f > 0.92 ? 0.6 : 0)));
    mix3(A, B, t, o);
    o.rough = 0.42 + (c - 0.5) * 0.2; o.h = 0.5 + (f - 0.5) * 0.25;
  });
}

/** Acciaio spazzolato: strisce anisotrope lungo u. */
export function brushedTexture({ base = '#b8bcc0', seed = 19, dir = 'u' } = {}) {
  const N = makeNoise(seed); const A = hex(base);
  return proceduralSet((u, v, o) => {
    const s = dir === 'u' ? N.fbm(u * 2, v * 260, 3, 2, 260) : N.fbm(u * 260, v * 2, 3, 260, 2);
    const k = 0.86 + (s - 0.5) * 0.28;
    o.r = A[0] * k; o.g = A[1] * k; o.b = A[2] * k;
    o.rough = 0.32 + (s - 0.5) * 0.25; o.h = 0.5 + (s - 0.5) * 0.3;
  });
}

/** Gomma: grana fine opaca con micro-pori. */
export function rubberTexture({ base = '#1c1c1d', seed = 23 } = {}) {
  const N = makeNoise(seed); const A = hex(base);
  return proceduralSet((u, v, o) => {
    const g = N.noise(u * 180, v * 180, 180);
    const c = N.fbm(u * 6, v * 6, 3, 6);
    const k = 0.9 + (c - 0.5) * 0.25 + (g - 0.5) * 0.1;
    o.r = A[0] * k; o.g = A[1] * k; o.b = A[2] * k;
    o.rough = 0.9; o.h = 0.5 + (g - 0.5) * 0.4;
  });
}

/** Lamiera mandorlata (antiscivolo): rilievi a losanga alternati. */
export function treadTexture({ base = '#7d8286', seed = 29, cells = 10 } = {}) {
  const N = makeNoise(seed); const A = hex(base);
  return proceduralSet((u, v, o) => {
    const cx = u * cells, cy = v * cells;
    const ix = Math.floor(cx), iy = Math.floor(cy);
    let fx = cx - ix - 0.5, fy = cy - iy - 0.5;
    const flip = (ix + iy) % 2 === 0;
    const a = flip ? 0.785 : -0.785;
    const rx = fx * Math.cos(a) - fy * Math.sin(a), ry = fx * Math.sin(a) + fy * Math.cos(a);
    const d = Math.pow(Math.abs(rx) / 0.36, 2) + Math.pow(Math.abs(ry) / 0.1, 2);
    const bumpv = d < 1 ? Math.sqrt(1 - d) : 0;
    const n = N.fbm(u * 30, v * 30, 2, 30);
    const k = 0.8 + bumpv * 0.25 + (n - 0.5) * 0.15;
    o.r = A[0] * k; o.g = A[1] * k; o.b = A[2] * k;
    o.rough = 0.45 - bumpv * 0.15 + (n - 0.5) * 0.1; o.h = 0.3 + bumpv * 0.7;
  });
}

/** Zigrinatura (impugnature del bilanciere): griglia a diamante. */
export function knurlTexture({ base = '#b5b8bb', cells = 40 } = {}) {
  const A = hex(base);
  return proceduralSet((u, v, o) => {
    const a = Math.abs(((u + v) * cells) % 1 - 0.5) * 2;
    const b = Math.abs(((u - v + 1) * cells) % 1 - 0.5) * 2;
    const h = Math.min(a, b);
    const k = 0.7 + h * 0.4;
    o.r = A[0] * k; o.g = A[1] * k; o.b = A[2] * k;
    o.rough = 0.5 - h * 0.2; o.h = h;
  });
}

/** Imbottitura in similpelle: grana a cellette + leggero lucido. */
export function leatherTexture({ base = '#202021', seed = 31 } = {}) {
  const N = makeNoise(seed); const A = hex(base);
  return proceduralSet((u, v, o) => {
    const c = N.fbm(u * 60, v * 60, 3, 60);
    const cell = Math.abs(N.noise(u * 90, v * 90, 90) - 0.5) * 2;
    const k = 0.88 + (c - 0.5) * 0.3;
    o.r = A[0] * k; o.g = A[1] * k; o.b = A[2] * k;
    o.rough = 0.55 + cell * 0.2; o.h = 0.5 + (c - 0.5) * 0.5 - cell * 0.2;
  });
}

/** Tessuto (divani, tappeti): trama ortogonale. */
export function fabricTexture({ base = '#d8cfc2', seed = 37, threads = 120 } = {}) {
  const N = makeNoise(seed); const A = hex(base);
  return proceduralSet((u, v, o) => {
    const wx = Math.sin(u * threads * Math.PI * 2) * 0.5 + 0.5;
    const wy = Math.sin(v * threads * Math.PI * 2) * 0.5 + 0.5;
    const over = (Math.floor(u * threads) + Math.floor(v * threads)) % 2 === 0 ? wx : wy;
    const n = N.fbm(u * 8, v * 8, 3, 8);
    const k = 0.85 + over * 0.12 + (n - 0.5) * 0.15;
    o.r = A[0] * k; o.g = A[1] * k; o.b = A[2] * k;
    o.rough = 0.95; o.h = over;
  });
}

/* ---------- materiali condivisi ---------- */
const mats = new Map();
/** Materiale riutilizzato: stessa chiave → stessa istanza (meno programmi shader, meno draw state). */
export function material(key, make) {
  if (!mats.has(key)) mats.set(key, make());
  return mats.get(key);
}

/** Materiale PBR da set procedurale. */
export function pbr(set, { color = 0xffffff, roughness = 1, metalness = 0, bumpScale = 1, envMapIntensity = 1, physical = false, ...rest } = {}) {
  const M = physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  return new M({
    color, roughness, metalness, envMapIntensity,
    map: set?.map || null, roughnessMap: set?.roughnessMap || null, bumpMap: set?.bumpMap || null, bumpScale,
    ...rest,
  });
}

/** Dispone una texture con ripetizione specifica (clone leggero che condivide l'immagine). */
export function repeated(tex, rx, ry = rx) {
  if (!tex) return null;
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(rx, ry);
  return t;
}
