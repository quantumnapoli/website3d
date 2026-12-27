// Lettura dei pacchetti compatti (gzip + delta + byte separati) prodotti da tools/pack.py
import * as THREE from 'three';
const A = 'media/';
export async function gunzip(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const b = new Uint8Array(await r.arrayBuffer()); onBytes?.(b.length);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;                            // alcuni server decomprimono da soli
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
const u8 = (b, o, n, out, s, k) => { let p = 0; for (let i = 0; i < n; i++) { p = (p + b[o + i]) & 255; out[i * s + k] = p; } };
const u16 = (b, o, n, out, s, k) => { let p = 0; for (let i = 0; i < n; i++) { p = (p + (b[o + i] << 8) + b[o + n + i]) & 65535; out[i * s + k] = p; } };
const u24 = (b, o, n) => { const out = new Uint32Array(n); let p = 0; for (let i = 0; i < n; i++) { p = (p + (b[o + i] << 16) + (b[o + n + i] << 8) + b[o + 2 * n + i]) & 0xffffff; out[i] = p; } return out; };
export const col16 = (b, offs, n) => { const s = offs.length, o = new Uint16Array(n * s); offs.forEach((f, k) => u16(b, f, n, o, s, k)); return o; };
const col8 = (b, offs, n) => { const s = offs.length, o = new Uint8Array(n * s); offs.forEach((f, k) => u8(b, f, n, o, s, k)); return o; };
const giAttr = (b, offs, n) => { const g = new Uint16Array(n * 4); offs.forEach((f, k) => u16(b, f, n, g, 4, k)); return new THREE.BufferAttribute(g, 4, true); };
/** Costruisce una BufferGeometry; la dequantizzazione della posizione sta nella matrice `quant` */
export function geometry(b, e, Geo = THREE.BufferGeometry) {
  const g = new Geo(), n = e.nv; g.setAttribute('position', new THREE.BufferAttribute(col16(b, e.pos, n), 4, true));
  g.setAttribute('nrm', new THREE.BufferAttribute(new Int16Array(col16(b, e.nrm, n).buffer), 2, true));
  if (e.uv) { const q = col16(b, e.uv, n), f = new Float32Array(n * 2), [a, c] = e.uvlo, sx = (e.uvhi[0] - a) / 65535, sy = (e.uvhi[1] - c) / 65535; for (let i = 0; i < n; i++) { f[2 * i] = a + q[2 * i] * sx; f[2 * i + 1] = c + q[2 * i + 1] * sy; } g.setAttribute('uv', new THREE.BufferAttribute(f, 2)); }
  if (e.col) g.setAttribute('col', new THREE.BufferAttribute(col8(b, e.col, n), 4, true));
  if (e.gi) g.setAttribute('gi', giAttr(b, e.gi, n));
  if (e.ji) { g.setAttribute('ji', new THREE.BufferAttribute(col8(b, e.ji, n), 4)); g.setAttribute('jw', new THREE.BufferAttribute(col8(b, e.jw, n), 4, true)); }
  if (e.ao) g.setAttribute('ao', new THREE.BufferAttribute(col16(b, e.ao, n), 1, true));
  g.setIndex(new THREE.BufferAttribute(u24(b, e.idx, e.ni), 1));
  const lo = new THREE.Vector3(...e.lo), hi = new THREE.Vector3(...e.hi), sz = hi.clone().sub(lo);
  g.userData.quant = new THREE.Matrix4().makeTranslation(lo).multiply(new THREE.Matrix4().makeScale(sz.x || 1e-6, sz.y || 1e-6, sz.z || 1e-6));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(.5, .5, .5), .8661); g.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1)); return g;
}
export const withGI = (b, geo, offs, n) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setAttribute('gi', giAttr(b, offs, n)); g.userData = geo.userData; g.boundingSphere = geo.boundingSphere; return g; };
/** RGBE a piani con delta orizzontale -> Float16 RGBA */
export function rgbe(b, w, h, layers = 1) {
  const n = w * h, out = new Uint16Array(n * layers * 4), H = THREE.DataUtils.toHalfFloat, row = new Uint8Array(n * 4), one = H(1);
  for (let l = 0; l < layers; l++) { const o = l * n * 4; for (let c = 0; c < 4; c++) for (let y = 0; y < h; y++) { let p = 0, k = o + c * n + y * w; for (let x = 0; x < w; x++) { p = (p + b[k + x]) & 255; row[(y * w + x) * 4 + c] = p; } }
    for (let i = 0; i < n; i++) { const f = row[4 * i + 3] ? 2 ** (row[4 * i + 3] - 128) / 255 : 0, q = (l * n + i) * 4; out[q] = H(Math.min(6e4, row[4 * i] * f)); out[q + 1] = H(Math.min(6e4, row[4 * i + 1] * f)); out[q + 2] = H(Math.min(6e4, row[4 * i + 2] * f)); out[q + 3] = one; } }
  return out;
}
export const image = (url, onBytes) => fetch(A + url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); }).then(b => { onBytes?.(b.size); return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); });
export function texture(img, { srgb = false, wrap = THREE.RepeatWrapping, aniso = 8, mip = true } = {}) { const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = wrap; t.flipY = false; t.premultiplyAlpha = false; t.anisotropy = aniso; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true; return t; }
export function textureArray(imgs, aniso = 8) {
  const w = imgs[0].width, h = imgs[0].height, d = new Uint8Array(w * h * 4 * imgs.length), c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' });
  imgs.forEach((im, i) => { x.drawImage(im, 0, 0); d.set(x.getImageData(0, 0, w, h).data, i * w * h * 4); });
  const t = new THREE.DataArrayTexture(d, w, h, imgs.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
