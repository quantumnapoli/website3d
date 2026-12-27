// Testa da manichino e casco integrale. Le superfici sono raggi attorno a un centro: r(direzione), così calotta, schiuma e imbottitura
// sono lo stesso guscio a spessori diversi e le aperture (oblò, collo) si ritagliano nello shader con bordo netto.
import * as THREE from 'three';
import { tornio, tonda, tubo, mesh, gruppo } from './_shared/engine/prodotto/forme.js';
const { PI, sin, cos, exp, abs, pow, max, min, hypot, atan2, sqrt } = Math;
const g2 = (x, s) => exp(-x * x / (2 * s * s)), sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function sfera(nu, nv, f) { /* polo in alto, u=0 davanti (+z) */ const g = new THREE.SphereGeometry(1, nu, nv), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), o = f(x, y, z); p.setXYZ(i, o[0], o[1], o[2]); } g.computeVertexNormals(); /* cucitura liscia */ const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; }
/* testa: cranio ovale, mento, naso accennato, orbite appena scavate, niente lineamenti veri */
export function creaTesta(tel) {
  const f = (x, y, z) => {
    let X = x * 0.66, Y = y * 0.9, Z = z * 0.8; /* nuca più piena in alto */ if (z < 0) { Z *= 1 + 0.12 * sm(-0.5, 0.5, y); }
    const giu = sm(0.15, -0.95, y); X *= 1 - giu * 0.3; Z = z > 0 ? Z * (1 - giu * 0.12) + giu * 0.06 : Z * (1 - giu * 0.42); Y -= giu * 0.12;
    const ax = X, fr = sm(0.25, 0.75, z);
    Z += fr * (0.17 * g2(ax, 0.065 + 0.05 * sm(0.15, -0.2, Y)) * g2(Y + 0.12, 0.11) + 0.1 * g2(ax, 0.055) * g2(Y - 0.05, 0.13)); /* naso */
    Z -= fr * 0.085 * g2(abs(ax) - 0.24, 0.1) * g2(Y - 0.06, 0.075); /* orbite */ Z += fr * 0.035 * g2(Y - 0.23, 0.07) * g2(ax, 0.3); /* fronte */
    Z += fr * (0.05 * g2(ax, 0.14) * g2(Y + 0.4, 0.05) - 0.03 * g2(ax, 0.2) * g2(Y + 0.53, 0.04) + 0.07 * g2(ax, 0.15) * g2(Y + 0.72, 0.11)); /* bocca e mento */
    return [X, Y, Z];
  };
  const testa = sfera(tel ? 120 : 200, tel ? 120 : 200, f), g = new THREE.Group(); g.userData.pezzi = [testa];
  const collo = tornio([[0, -1.95], [1.25, -1.95, 0.05], [1.12, -1.6, 0.35], [0.52, -1.36, 0.3], [0.4, -1.05, 0.2], [0.41, -0.55]], 128); return { testa, collo, orecchie: [-1, 1].map((d) => { const o = new THREE.SphereGeometry(1, 40, 30); o.scale(0.05, 0.17, 0.1); o.rotateX(-0.12); o.translate(d * 0.655, -0.04, -0.06); return o; }) };
}
/* casco: forma esterna; d = quanto si rientra */
export function forma(x, y, z, d) {
  let X = x * (0.98 - d), Y = y * (1.13 - d), Z = z * (1.18 - d); const giu = sm(0.05, -0.9, y);
  if (z > 0) { Z += giu * 0.17 * sm(0, 0.8, z); X *= 1 - 0.13 * giu * sm(0.1, 0.9, z); } else { Z *= 1 + 0.05 * sm(-0.2, 0.6, y); Z *= 1 - giu * 0.2; }
  /* spigolo aerodinamico dietro e nervatura centrale */
  Z -= z < 0 ? 0.1 * g2(y - 0.18, 0.17) * sm(0.35, 0.95, -z) : 0; Y += 0.035 * g2(X, 0.2) * sm(0.35, 0.9, y); Z += 0.05 * g2(X, 0.12) * sm(0.55, 0.95, z) * sm(-0.35, -0.7, y);
  return [X, Y + 0.05, Z - 0.04];
}
export function gusci(tel) { const n = tel ? 130 : 220; return { calotta: sfera(n, n, (x, y, z) => forma(x, y, z, 0)), interno: sfera(n, n, (x, y, z) => forma(x, y, z, 0.03)), schiuma: sfera(n, n, (x, y, z) => forma(x, y, z, 0.035)), schiumaI: sfera(n, n, (x, y, z) => forma(x, y, z, 0.13)), fodera: sfera(n, n, (x, y, z) => { const p = forma(x, y, z, 0.135), k = 1 - 0.012 * pow(abs(sin(p[0] * 13) * sin((p[1] + p[2] * 0.4) * 13)), 0.4); return p.map((v) => v * (2 - k) * 0.99); }), foderaI: sfera(90, 90, (x, y, z) => forma(x, y, z, 0.2)), visiera: sfera(n, n, (x, y, z) => { const p = forma(x, y, z, 0); return [p[0] * 1.018, p[1] * 1.004, p[2] * 1.02]; }) }; }
/* contorno dell'oblò nello stesso spazio dello shader: serve per la guarnizione */
export function bordo(d = 0.004) { const pt = []; for (let i = 0; i < 180; i++) { const a = i / 180 * 2 * PI, c = cos(a), s = sin(a), e = 0.5, u = Math.sign(c) * pow(abs(c), e) * 1.02, h = Math.sign(s) * pow(abs(s), e); /* angolo laterale e quota */ const y = 0.13 + h * 0.3 - 0.07 * u * u * (h < 0 ? 0 : 1), cy = min(0.99, max(-0.99, (y) / 1.13)); let r = sqrt(1 - cy * cy), p = forma(sin(u) * r, cy, cos(u) * r, -d); for (let k = 0; k < 6; k++) { /* centra la quota voluta */ } pt.push(p); } return pt; }
