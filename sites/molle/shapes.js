// Molle: forme. Ogni caramella nasce da una funzione distanza e diventa mesh con "surface nets".
// `balls` sono le sfere usate dalla fisica per gli urti (posizione a riposo e raggio).
import * as THREE from 'three';

const hyp = Math.hypot, max = Math.max, min = Math.min, abs = Math.abs;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const segd = (x, y, ax, ay, bx, by) => {
  const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay;
  const h = min(1, max(0, (px * dx + py * dy) / (dx * dx + dy * dy)));
  return hyp(px - dx * h, py - dy * h);
};
// estrude una sagoma 2D con i bordi tondi
const puff = (d2, z, half, r) => { const a = d2 + r, b = abs(z) - half + r; return min(max(a, b), 0) + hyp(max(a, 0), max(b, 0)) - r; };

const stroke = (segs, r) => (x, y, z) => {
  let d = 9;
  for (const s of segs) d = smin(d, hyp(segd(x, y, s[0], s[1], s[2], s[3]), z) - r, .22);
  return d;
};
const along = (segs, r, step = .5) => {
  const out = [];
  for (const [ax, ay, bx, by] of segs) {
    const n = max(1, Math.round(hyp(bx - ax, by - ay) / step));
    for (let i = 0; i <= n; i++) {
      const p = [ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 0, r];
      if (!out.some((q) => hyp(q[0] - p[0], q[1] - p[1]) < step * .6)) out.push(p);
    }
  }
  return out;
};

const M = [[-.78, -.8, -.62, .8], [-.62, .8, 0, -.25], [0, -.25, .62, .8], [.62, .8, .78, -.8]];
const Ls = [[-.5, .85, -.5, -.75], [-.5, -.75, .55, -.75]];
const Es = [[-.5, .8, -.5, -.8], [-.5, .8, .5, .8], [-.5, 0, .36, 0], [-.5, -.8, .52, -.8]];
const ring = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [Math.cos(a) * .66, Math.sin(a) * .72, 0, .36]; });

// lampone: palline disposte a spirale su un cono tondo
const drupes = Array.from({ length: 46 }, (_, i) => {
  const v = (i + .5) / 46, y = 1 - 2 * v, a = i * 2.39996, r = Math.sqrt(1 - y * y);
  const taper = y > 0 ? .86 : .72 + .28 * (1 + y);
  return [Math.cos(a) * r * .74 * taper, y * .84, Math.sin(a) * r * .74 * taper];
});

const half = (R, up) => (x, y, z) => {
  const yy = up ? y + R * .42 : -(y - R * .42);
  return puff(max(hyp(x, yy) - R, -yy), z, .36, .15);
};
const halfBalls = (R, up) => {
  const out = []; const s = up ? 1 : -1, o = R * .42;
  for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6, r = R - .3; out.push([Math.cos(a) * r, s * (Math.max(.3, Math.sin(a) * r) - o), 0, .3]); }
  out.push([0, s * (.32 - o), 0, .32], [-.45, s * (.32 - o), 0, .32], [.45, s * (.32 - o), 0, .32]);
  return out;
};
const wedge = (x, y, z) => { // fetta d'anguria: punta in alto, buccia in basso
  const yy = 1.12 - y, a = .56, X = abs(x);
  return puff(max(hyp(x, yy) - 2.02, X * Math.cos(a) - yy * Math.sin(a)), z, .36, .16);
};

export const SHAPES = {
  M: { sdf: stroke(M, .34), balls: along(M, .34), box: [1.2, 1.25, .42] },
  O: { sdf: (x, y, z) => { const a = Math.atan2(y / .72, x / .66); return hyp(hyp(x - Math.cos(a) * .66, y - Math.sin(a) * .72), z) - .37; }, balls: ring, box: [1.1, 1.17, .44] },
  L: { sdf: stroke(Ls, .36), balls: along(Ls, .36), box: [.98, 1.28, .44] },
  E: { sdf: stroke(Es, .32), balls: along(Es, .32), box: [.92, 1.2, .4] },
  limone: { sdf: half(1.22, true), balls: halfBalls(1.22, true), box: [1.3, .9, .44] },
  arancia: { sdf: half(1.3, false), balls: halfBalls(1.3, false), box: [1.38, .95, .44] },
  anguria: { sdf: wedge, balls: [[0, .72, 0, .3], [-.2, .2, 0, .33], [.2, .2, 0, .33], [-.45, -.25, 0, .34], [.45, -.25, 0, .34], [0, -.3, 0, .36], [-.72, -.42, 0, .3], [.72, -.42, 0, .3], [0, -.56, 0, .33], [-.36, -.52, 0, .33], [.36, -.52, 0, .33]], box: [1.2, 1.16, .44] },
  kiwi: {
    sdf: (x, y, z) => puff(hyp(x, y) - 1.02, z, .36, .2),
    balls: [...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * .7, Math.sin(a) * .7, 0, .32]; }), [0, 0, 0, .36]], box: [1.1, 1.1, .44],
  },
  lampone: {
    sdf: (x, y, z) => { let d = hyp(x / .72, (y) / .8, z / .72) * .72 - .7; for (const p of drupes) d = smin(d, hyp(x - p[0], y - p[1], z - p[2]) - .245, .05); return d; },
    balls: [[0, .55, 0, .42], [0, 0, 0, .7], [0, -.42, 0, .55], [.36, -.2, 0, .5], [-.36, -.2, 0, .5], [0, -.2, .36, .5], [0, -.2, -.36, .5]], box: [1.06, 1.16, 1.06],
  },
};

const cache = {};
export function shapeGeometry(name, cell = .062) {
  if (cache[name]) return cache[name];
  const { sdf, box } = SHAPES[name];
  const n = box.map((b) => Math.ceil(b * 2 / cell) + 1), o = box.map((b, i) => -(n[i] - 1) * cell / 2);
  const [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = sdf(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell);
  const pos = [], nor = [], idx = [], vid = new Int32Array(V.length).fill(-1);
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const c = new Float32Array(8), h = .004;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let q = 0; q < 8; q++) { c[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++;
    }
    const X = o[0] + (i + x / m) * cell, Y = o[1] + (j + y / m) * cell, Z = o[2] + (k + z / m) * cell;
    const gx = sdf(X + h, Y, Z) - sdf(X - h, Y, Z), gy = sdf(X, Y + h, Z) - sdf(X, Y - h, Z), gz = sdf(X, Y, Z + h) - sdf(X, Y, Z - h), l = hyp(gx, gy, gz) || 1;
    vid[id(i, j, k)] = pos.length / 3; pos.push(X, Y, Z); nor.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c2, d, flip) => (flip ? idx.push(a, c2, b, b, c2, d) : idx.push(a, b, c2, b, d, c2));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j - 1, k)], vid[id(i, j, k)], !s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i - 1, j, k)], vid[id(i, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return (cache[name] = g);
}
