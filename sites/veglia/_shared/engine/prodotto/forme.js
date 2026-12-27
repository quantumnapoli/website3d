// Forme di prodotto generate in codice: profili raccordati, tornio, superfici, scatole a spigolo tondo, tubi.
import * as THREE from 'three';
const { PI, sin, cos, abs, sign, pow, min, max, hypot, tan, acos } = Math, V = THREE.Vector2;

/* spigoli sempre raccordati: ogni punto è [raggio, quota, smusso] */
export function raccorda(p, chiusa = false) {
  const o = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = p[i]; if (!r || (!chiusa && (!i || i === n - 1))) { o.push(new V(x, y)); continue; }
    const a = new V(...p[(i - 1 + n) % n].slice(0, 2)).sub(new V(x, y)), b = new V(...p[(i + 1) % n].slice(0, 2)).sub(new V(x, y)), la = a.length(), lb = b.length(); a.divideScalar(la); b.divideScalar(lb);
    const ang = acos(max(-1, min(1, a.dot(b)))); if (PI - ang < 0.02) { o.push(new V(x, y)); continue; }
    const d = min(r / tan(ang / 2), la * 0.49, lb * 0.49), rr = d * tan(ang / 2), bis = a.clone().add(b).normalize(), c = new V(x, y).addScaledVector(bis, rr / sin(ang / 2));
    const P = new V(x, y).addScaledVector(a, d), Q = new V(x, y).addScaledVector(b, d); let t0 = Math.atan2(P.y - c.y, P.x - c.x), dt = Math.atan2(Q.y - c.y, Q.x - c.x) - t0; if (dt > PI) dt -= 2 * PI; if (dt < -PI) dt += 2 * PI;
    const P0 = P.clone().addScaledVector(a, min(0.004, (la * 0.5 - d) * 0.5 + 1e-5)), Q0 = Q.clone().addScaledVector(b, min(0.004, (lb * 0.5 - d) * 0.5 + 1e-5)); o.push(P0);
    for (let k = 0; k <= 9; k++) { const t = t0 + dt * k / 9; o.push(new V(c.x + rr * cos(t), c.y + rr * sin(t))); } o.push(Q0);
  }
  return o;
}
export const tornio = (p, seg = 128) => /* esterno: dal basso verso l'alto */ new THREE.LatheGeometry(raccorda(p).map((v) => new V(max(0, v.x), v.y)), seg);
/* curva morbida per n stazioni */
export const spl = (st, t) => { const n = st.length - 1, f = min(t * n, n - 1e-6), i = Math.floor(f), u = f - i, g = (k) => st[max(0, min(n, k))]; return st[0].map((_, j) => { const a = g(i - 1)[j], b = g(i)[j], c = g(i + 1)[j], d = g(i + 2)[j]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }); };

/* superficie a maglia regolare da una funzione (u,v) -> xyz, chiusa in u */
export function maglia(nu, nv, f, rovescia = false) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = []; let k = 0, q = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f((i % nu) / nu, j / nv); pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2]; uv[q++] = i / nu; uv[q++] = j / nv; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; rovescia ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

export function tela(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export const caso = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;


/* scatola con tutti gli spigoli tondi: normali esatte, riflessi puliti */
export function tonda(w, h, d, r, s = 8) {
  const g = new THREE.BoxGeometry(1, 1, 1, s * 2 + 1, s * 2 + 1, s * 2 + 1), p = g.attributes.position, n = g.attributes.normal, q = new THREE.Vector3(), c = new THREE.Vector3(), m = [w / 2, h / 2, d / 2];
  const L = (u) => { const i = Math.round((u + 0.5) * (2 * s + 1)); return i <= s ? [-1, -tan((1 - i / s) * PI / 4)] : [1, tan((i - s - 1) / s * PI / 4)]; };
  for (let i = 0; i < p.count; i++) { const e = [L(p.getX(i)), L(p.getY(i)), L(p.getZ(i))], nn = [n.getX(i), n.getY(i), n.getZ(i)]; q.set(...e.map((k, a) => (abs(nn[a]) > 0.5 ? nn[a] : k[1]))).normalize(); c.set(...e.map((k, a) => k[0] * (m[a] - r))); p.setXYZ(i, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); n.setXYZ(i, q.x, q.y, q.z); }
  return g;
}
/* lastra: rettangolo con angoli R e bordo smussato r, spessore d lungo Z, centrata */
export function rett(w, h, R, F = THREE.Shape) { const s = new F(), a = w / 2, b = h / 2; s.moveTo(-a + R, -b); s.lineTo(a - R, -b); s.absarc(a - R, -b + R, R, -PI / 2, 0); s.lineTo(a, b - R); s.absarc(a - R, b - R, R, 0, PI / 2); s.lineTo(-a + R, b); s.absarc(-a + R, b - R, R, PI / 2, PI); s.lineTo(-a, -b + R); s.absarc(-a + R, -b + R, R, PI, PI * 1.5); return s; }
export function lastra(w, h, d, R, r, buchi = [], cs = 24) { const s = rett(w - 2 * r, h - 2 * r, max(0.001, R - r)); s.holes.push(...buchi); const g = new THREE.ExtrudeGeometry(s, { depth: max(0.0001, d - 2 * r), bevelEnabled: r > 0, bevelSize: r, bevelThickness: r, bevelSegments: 6, curveSegments: cs }); g.translate(0, 0, -d / 2 + r); return g; }
/* tubo morbido per punti; raggio costante o funzione di v */
export function tubo(pt, r, n = 160, k = 24, chiuso = false, tens = 0.5) { const c = new THREE.CatmullRomCurve3(pt.map((a) => new THREE.Vector3(...a)), chiuso, 'catmullrom', tens), g = new THREE.TubeGeometry(c, n, 1, k, chiuso), p = g.attributes.position, m = g.attributes.normal; for (let j = 0; j <= n; j++) { const q = typeof r === 'function' ? r(j / n) : r; for (let i = 0; i <= k; i++) { const a = j * (k + 1) + i; p.setXYZ(a, p.getX(a) + m.getX(a) * (q - 1), p.getY(a) + m.getY(a) * (q - 1), p.getZ(a) + m.getZ(a) * (q - 1)); } } g.curva = c; return g; }
export const mesh = (g, m, x = 0, y = 0, z = 0, ombra = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = ombra; o.receiveShadow = true; return o; };
export const gruppo = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
/* grana fine per plastiche e metalli satinati */
export const grana = (n = 256, seme = 5) => { const t = tela(n, (x) => { const d = x.createImageData(n, n), R = caso(seme); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + R() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; };
