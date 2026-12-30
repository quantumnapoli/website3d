// Testo → campo di distanza (SDF) in una texture a un canale. Serve a due cose che un canvas normale non dà:
// bordi netti a qualunque scala e angolo, e peso del carattere variabile lettera per lettera dentro lo shader.
import * as THREE from 'three';

const INF = 1e20;

/** Distanza euclidea 1D (Felzenszwalb e Huttenlocher). */
function edt1d(grid, offset, stride, length, f, v, z) {
  v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q * stride];
    const q2 = q * q;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    grid[offset + q * stride] = f[r] + (q - r) * (q - r);
  }
}

function edt(data, w, h) {
  const n = Math.max(w, h);
  const f = new Float64Array(n), z = new Float64Array(n + 1), v = new Uint16Array(n);
  for (let x = 0; x < w; x++) edt1d(data, x, w, h, f, v, z);
  for (let y = 0; y < h; y++) edt1d(data, y * w, 1, w, f, v, z);
}

/**
 * Crea la texture SDF di una riga di testo, ripetibile in orizzontale.
 * font: es. '800 expanded {s}px "Mona Sans"' ({s} = dimensione); fill: altezza delle maiuscole sulla riga.
 * Ritorna { texture, aspect, text }, con aspect = larghezza / altezza della cella.
 */
export function textSDF(text, { font = '800 {s}px sans-serif', size: outSize = 144, fill = 0.7, gap = 0.45, radius: outRadius = 18, tracking = 0, align = 'cap' } = {}) {
  const size = outSize * 2, radius = outRadius * 2; // calcolo al doppio, poi riduzione: bordi obliqui lisci
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const setFont = (s) => { ctx.font = font.replace('{s}', s.toFixed(2)); if ('letterSpacing' in ctx) ctx.letterSpacing = `${(tracking * s).toFixed(2)}px`; };
  setFont(100);
  const cap = ctx.measureText('H').actualBoundingBoxAscent || 72;
  const s = (size * fill / cap) * 100;
  setFont(s);
  const tw = ctx.measureText(text).width;
  const w = Math.min(8192, Math.max(8, Math.ceil((tw + gap * size) / 2) * 2));
  c.width = w; c.height = size;
  setFont(s);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  // "cap" centra le maiuscole; "text" lascia spazio anche alle discendenti
  const base = align === 'cap' ? size * (0.5 + fill / 2) : size * (0.44 + fill / 2);
  ctx.fillText(text, gap * size / 2, base);
  const img = ctx.getImageData(0, 0, w, size).data;
  const n = w * size;
  const outer = new Float64Array(n), inner = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = img[i * 4 + 3] / 255;
    if (a >= 1) { outer[i] = 0; inner[i] = INF; }
    else if (a <= 0) { outer[i] = INF; inner[i] = 0; }
    else { const d = 0.5 - a; outer[i] = d > 0 ? d * d : 0; inner[i] = d < 0 ? d * d : 0; }
  }
  edt(outer, w, size); edt(inner, w, size);
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) dist[i] = Math.sqrt(inner[i]) - Math.sqrt(outer[i]);
  const ow = w / 2, oh = outSize;
  const out = new Uint8Array(ow * oh);
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      let d = 0;
      for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) {
        const yy = Math.min(size - 1, Math.max(0, y * 2 + j)), xx = (x * 2 + i + w) % w;
        d += dist[yy * w + xx] * ((j === -1 || j === 2 ? 1 : 3) * (i === -1 || i === 2 ? 1 : 3)) / 64;
      }
      // riga 0 in basso: le texture dati non vengono capovolte
      out[(oh - 1 - y) * ow + x] = Math.max(0, Math.min(255, 127.5 + (d / radius) * 127.5));
    }
  }
  const tex = new THREE.DataTexture(out, ow, oh, THREE.RedFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return { texture: tex, aspect: w / size, text };
}

/** GLSL: copertura del testo in un punto, con peso aggiuntivo (−0.15 sottile … +0.15 nerissimo). */
export const SDF_GLSL = /* glsl */`
float sdfText(sampler2D map, vec2 uv, float weight) {
  float d = texture2D(map, uv).r;
  float aa = clamp(fwidth(d) * 0.75, 0.004, 0.45);
  float e = 0.5 - weight;
  return smoothstep(e - aa, e + aa, d);
}
`;
