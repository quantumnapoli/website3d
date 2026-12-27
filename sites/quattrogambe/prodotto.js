// La sedia: scocca a superficie continua (seduta, curva, schienale) e quattro gambe, fuse in una sola geometria.
import * as THREE from 'three';
import { spl, maglia, tubo } from './_shared/engine/prodotto/forme.js';
const { PI, sin, cos, abs, sign, pow } = Math;
/* unisce geometrie con indici in una sola */
function unisci(l) { let nv = 0, ni = 0; for (const g of l) { nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint32Array(ni); let a = 0, b = 0; for (const g of l) { P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); const x = g.index.array; for (let i = 0; i < x.length; i++) I[b + i] = x[i] + a; a += g.attributes.position.count; b += x.length; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; }
/* profilo laterale: z, y, mezza larghezza, conca */
const ST = [[0.52, 0.84, 0.44, -0.02], [0.47, 0.9, 0.47, 0.0], [0.3, 0.9, 0.49, 0.05], [0.05, 0.875, 0.49, 0.07], [-0.2, 0.865, 0.475, 0.08], [-0.37, 0.9, 0.455, 0.1], [-0.455, 1.03, 0.445, 0.1], [-0.5, 1.22, 0.46, 0.09], [-0.545, 1.42, 0.47, 0.08], [-0.59, 1.62, 0.455, 0.07], [-0.62, 1.74, 0.43, 0.06]];
export function creaSedia(tel) {
  const nu = tel ? 72 : 120, nv = tel ? 90 : 160, th = 0.0235, C = (c, e) => sign(c) * pow(abs(c), e);
  const guscio = maglia(nu, nv, (u, s) => {
    const v = 0.0005 + (1 - cos(s * PI)) / 2 * 0.999, st = spl(ST, v), e = 0.002, p = spl(ST, Math.min(1, v + e)), q = spl(ST, Math.max(0, v - e)); let tz = p[0] - q[0], ty = p[1] - q[1]; const l = Math.hypot(tz, ty); tz /= l; ty /= l; /* normale verso chi siede */ const nz = ty, ny = -tz;
    const k = abs(2 * v - 1), chiudi = pow(Math.max(0, 1 - pow(k, 7)), 1 / 2.6), a = u * 2 * PI, x = st[2] * chiudi * C(cos(a), 0.62), t = th * Math.min(1, chiudi * 1.5) * C(sin(a), 0.8), r = x / st[2], conca = st[3] * (r * r) * chiudi;
    return [x, st[1] + ny * (t + conca), st[0] + nz * (t + conca)];
  });
  const gambe = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const A = z > 0 ? 0.36 : -0.3, B = z > 0 ? 0.5 : -0.56; const g = tubo([[x * 0.35, 0.875, A], [x * 0.385, 0.76, A + (B - A) * 0.14], [x * 0.44, 0.38, A + (B - A) * 0.57], [x * 0.49, 0.012, B]], (v) => 0.05 - v * 0.021, 50, 24), t = tubo([[x * 0.49, 0.013, B], [x * 0.4903, 0.0, B]], (v) => 0.029 * (1 - v * 0.98), 2, 24); return [g, t]; }).flat();
  /* traverse sotto la seduta: tengono insieme le gambe */
  const tr = [tubo([[-0.36, 0.835, 0.36], [0, 0.825, 0.37], [0.36, 0.835, 0.36]], 0.026, 40, 16), tubo([[-0.36, 0.825, -0.3], [0, 0.812, -0.3], [0.36, 0.825, -0.3]], 0.026, 40, 16)];
  const g = unisci([guscio, ...gambe, ...tr]); g.computeBoundingSphere(); return g;
}
/* una parola piatta: canvas alto 512, largo quanto serve */
export function parola(t, colore, h) { const c = document.createElement('canvas'), x = c.getContext('2d'), f = '700 400px "Funnel Display", sans-serif'; x.font = f; x.letterSpacing = '-16px'; const w = Math.ceil(x.measureText(t).width) + 40; c.width = w; c.height = 512; x.font = f; x.letterSpacing = '-16px'; x.fillStyle = colore; x.textBaseline = 'alphabetic'; x.fillText(t, 10, 390); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const s = h / 512, o = new THREE.Mesh(new THREE.PlaneGeometry(w * s, h), new THREE.MeshBasicMaterial({ map: m, transparent: true, toneMapped: false, depthWrite: false })); o.userData.w = w * s; return o; }
