// CAPOGIRO, i modelli del plastico: bianco opaco, pochi colori, proporzioni vere. Unità: metri.
// Usati dal vivo nella scena del tracciato e per i rendering delle attrazioni, dell'arena e della mappa (media/m-*.webp).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mat = (c, r = 0.72, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, ...o });
export const M = {
  bianco: mat(0xfffdf8), corallo: mat(0xff6148, 0.5), giallo: mat(0xffc02a, 0.55), blu: mat(0x17384f, 0.6), cielo: mat(0x8fcdea, 0.35),
  verde: mat(0x9cc7a4, 0.9), verde2: mat(0xb9d9bb, 0.9), prato: mat(0xdcebdc, 0.95), sentiero: mat(0xfbf8f1, 0.9), acqua: mat(0x7cc4e6, 0.18), bifronte: mat(0xfffdf8, 0.72, { side: THREE.DoubleSide }), coralloB: mat(0xff6148, 0.5, { side: THREE.DoubleSide }), gialloB: mat(0xffc02a, 0.55, { side: THREE.DoubleSide }),
};
const TAU = Math.PI * 2;
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cil = (r1, r2, h, m, x, y, z, s = 24) => mesh(new THREE.CylinderGeometry(r1, r2, h, s), m, x, y, z);
export const asta = (a, b, r, m, s = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), s), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
const G = (...o) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; };

/** Unisce le mesh ferme per materiale: un disegno per colore. I gruppi con userData.vivo restano separati. */
export function compatta(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), per = new Map(), via = [];
  const visita = (o) => { if (o !== g && o.userData.vivo) { compatta(o); return; } if (o.isMesh && !o.isInstancedMesh) { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!per.has(o.material)) per.set(o.material, []); per.get(o.material).push(q); via.push(o); } o.children.slice().forEach(visita); };
  visita(g); via.forEach((o) => o.parent.remove(o));
  for (const [m, l] of per) g.add(mesh(mergeGeometries(l), m));
  return g;
}
/** Tetto a spicchi: due colori alternati, bordo a festoni. */
function tetto(R, h, n, m1, m2, r0 = 0.3, balza = 0.9) {
  const g = G(); const [a, b] = [[], []];
  for (let i = 0; i < n; i++) {
    const c = new THREE.CylinderGeometry(r0, R, h, 4, 1, true, i / n * TAU, TAU / n), f = new THREE.CylinderGeometry(R, R, balza, 4, 1, true, i / n * TAU, TAU / n); f.translate(0, -h / 2 - balza / 2, 0);
    (i % 2 ? a : b).push(c, f);
  }
  g.add(mesh(mergeGeometries(a), m1), mesh(mergeGeometries(b), m2)); return g;
}

export function ruota(R = 17, n = 16) {
  const g = G(), r = G(), H = R + 4; r.userData.vivo = true; r.position.y = H;
  for (const z of [-1.5, 1.5]) { r.add(mesh(new THREE.TorusGeometry(R, 0.22, 8, 96), M.bianco, 0, 0, z), mesh(new THREE.TorusGeometry(R * 0.82, 0.12, 6, 96), M.bianco, 0, 0, z)); for (let i = 0; i < n; i++) { const a = i / n * TAU; r.add(asta([0, 0, z * 0.7], [Math.cos(a) * R, Math.sin(a) * R, z], 0.075, M.bianco, 5)); const b = (i + 0.5) / n * TAU, c = (i + 1) / n * TAU, q = R * 0.82; r.add(asta([Math.cos(a) * R, Math.sin(a) * R, z], [Math.cos(b) * q, Math.sin(b) * q, z], 0.06, M.bianco, 4), asta([Math.cos(b) * q, Math.sin(b) * q, z], [Math.cos(c) * R, Math.sin(c) * R, z], 0.06, M.bianco, 4)); } }
  const hub = cil(1.1, 1.1, 4.4, M.corallo, 0, 0, 0); hub.rotation.x = Math.PI / 2; r.add(hub);
  const cab = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = G(box(2.1, 0.95, 1.9, [M.corallo, M.giallo, M.bianco, M.cielo][i % 4], 0, -1.75, 0, 0.35), box(2.2, 0.22, 2, M.bianco, 0, 0.02, 0, 0.1), asta([-0.8, -1.4, 0.7], [-0.8, 0, 0.7], 0.05, M.bianco, 4), asta([0.8, -1.4, 0.7], [0.8, 0, 0.7], 0.05, M.bianco, 4), asta([-0.8, -1.4, -0.7], [-0.8, 0, -0.7], 0.05, M.bianco, 4), asta([0.8, -1.4, -0.7], [0.8, 0, -0.7], 0.05, M.bianco, 4)); c.userData.vivo = true; c.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); r.add(c, asta([Math.cos(a) * R, Math.sin(a) * R, -1.6], [Math.cos(a) * R, Math.sin(a) * R, 1.6], 0.09, M.bianco, 5)); cab.push(c); }
  for (const z of [-3, 3]) for (const x of [-8, 8]) g.add(asta([x, 0, z * 1.35], [0, H, z * 0.8], 0.42, M.bianco, 12));
  g.add(cil(12, 12.4, 0.5, M.bianco, 0, 0.25, 0, 48), box(9, 1.1, 5, M.bianco, 0, 0.9, 0, 0.15), r);
  g.userData.anima = (t) => { r.rotation.z = t * 0.12; cab.forEach((c) => { c.rotation.z = -r.rotation.z; }); }; return g;
}
const cavalloG = (() => { const s = new THREE.Shape(); s.moveTo(-0.95, 0.1); s.quadraticCurveTo(-1.35, 0.25, -1.4, -0.5); s.lineTo(-1.2, -0.5); s.quadraticCurveTo(-1.12, 0, -0.9, -0.12); s.lineTo(-1.05, -0.62); s.lineTo(-0.78, -1.15); s.lineTo(-0.6, -1.1); s.lineTo(-0.72, -0.62); s.lineTo(-0.42, -0.3); s.lineTo(0.32, -0.32); s.lineTo(0.78, -0.62); s.lineTo(0.5, -0.98); s.lineTo(0.64, -1.1); s.lineTo(1.05, -0.62); s.lineTo(0.68, -0.05); s.quadraticCurveTo(0.8, 0.35, 1.08, 0.52); s.lineTo(1.42, 0.3); s.lineTo(1.55, 0.46); s.lineTo(1.2, 0.98); s.lineTo(1.08, 1.12); s.lineTo(1, 0.95); s.quadraticCurveTo(0.5, 0.85, 0.32, 0.22); s.quadraticCurveTo(-0.3, 0.1, -0.95, 0.1); const q = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 8 }); q.translate(0, 0, -0.17); return q; })();
export function giostra(R = 7.5) {
  const g = G(cil(R + 1.4, R + 1.6, 0.35, M.bianco, 0, 0.18, 0, 64)), r = G(); r.userData.vivo = true;
  r.add(cil(R, R, 0.35, M.corallo, 0, 0.55, 0, 64), cil(R - 0.25, R - 0.25, 0.1, M.bianco, 0, 0.75, 0, 64), cil(1.7, 1.9, 5.4, M.bianco, 0, 3.3, 0, 12));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; r.add(box(0.5, 3, 0.1, M.cielo, Math.cos(a) * 1.78, 3.4, Math.sin(a) * 1.78, 0).rotateY(-a + Math.PI / 2)); }
  const tt = tetto(R + 0.5, 2.6, 24, M.coralloB, M.bifronte); tt.position.y = 7.6; r.add(tt, mesh(new THREE.TorusGeometry(R + 0.5, 0.12, 8, 72), M.giallo, 0, 6.3, 0).rotateX(Math.PI / 2), mesh(new THREE.SphereGeometry(0.5, 20, 14), M.giallo, 0, 9.3, 0), cil(0.06, 0.06, 1.4, M.giallo, 0, 9.8, 0));
  const cav = []; for (let i = 0; i < 18; i++) { const est = i % 3 !== 2, a = i / 18 * TAU, q = est ? R - 1.3 : R - 3.4, c = mesh(cavalloG, [M.bianco, M.giallo, M.cielo][i % 3]); c.userData.vivo = true; c.position.set(Math.cos(a) * q, 2.6, Math.sin(a) * q); c.rotation.y = -a + Math.PI / 2 + Math.PI; c.userData.f = i * 1.3; cav.push(c); const w = G(c); w.userData.vivo = true; r.add(w, cil(0.06, 0.06, 5.6, M.giallo, Math.cos(a) * q, 3.5, Math.sin(a) * q, 8)); }
  g.add(r); g.userData.anima = (t) => { r.rotation.y = t * 0.35; cav.forEach((c) => { c.position.y = 2.5 + Math.sin(t * 1.6 + c.userData.f) * 0.55; }); }; return g;
}
export function torre(H = 38) {
  const g = G(cil(6, 6.4, 0.6, M.bianco, 0, 0.3, 0, 48)), s = 1.5; for (const [x, z] of [[-s, -s], [s, -s], [s, s], [-s, s]]) g.add(asta([x, 0, z], [x, H, z], 0.24, M.bianco));
  for (let y = 1; y < H - 2; y += 3) for (const [a, b] of [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]]) g.add(asta([a[0], y, a[1]], [b[0], y + 3, b[1]], 0.1, M.bianco, 5), asta([a[0], y + 3, a[1]], [b[0], y + 3, b[1]], 0.1, M.bianco, 5));
  g.add(box(5, 1.2, 5, M.corallo, 0, H + 0.5, 0, 0.3), cil(0.08, 0.08, 4, M.giallo, 0, H + 3, 0), mesh(new THREE.SphereGeometry(0.5, 16, 12), M.giallo, 0, H + 5, 0));
  const c = G(mesh(new THREE.TorusGeometry(3.3, 0.55, 12, 40), M.corallo).rotateX(Math.PI / 2)); c.userData.vivo = true; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = G(box(0.9, 1.5, 0.35, M.bianco, 0, 0.35, 0, 0.12), box(0.9, 0.3, 0.9, M.bianco, 0, -0.35, 0.45, 0.1), box(0.75, 0.8, 0.22, M.giallo, 0, 0.35, 0.4, 0.1)); q.position.set(Math.sin(a) * 4, 0, Math.cos(a) * 4); q.rotation.y = a; c.add(q); } c.position.y = H * 0.68; g.add(c);
  g.userData.anima = (t) => { const f = (t * 0.09) % 1; c.position.y = f < 0.7 ? 2.4 + (H - 6) * Math.min(1, f / 0.62) : 2.4 + (H - 6) * Math.max(0, 1 - ((f - 0.7) / 0.1) ** 2); }; return g;
}
export function catene(H = 15) {
  const g = G(cil(8, 8.4, 0.5, M.bianco, 0, 0.25, 0, 56), cil(1, 1.5, H - 1, M.bianco, 0, H / 2, 0, 20)), r = G(); r.userData.vivo = true; r.position.y = H; r.rotation.z = 0.12;
  const tt = tetto(7.6, 1.5, 20, M.gialloB, M.bifronte, 1.2, 0.7); tt.position.y = 1; r.add(tt, cil(7.6, 1.4, 1.5, M.bianco, 0, -0.9, 0, 40), mesh(new THREE.TorusGeometry(7.6, 0.14, 8, 64), M.corallo, 0, 0.25, 0).rotateX(Math.PI / 2));
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q0 = i % 2 ? 7 : 5.2, L = 7, e = 0.72, q1 = q0 + Math.sin(e) * L, y1 = -0.3 - Math.cos(e) * L, C = Math.cos(a), S = Math.sin(a); r.add(asta([C * q0, -0.2, S * q0], [C * q1, y1, S * q1], 0.035, M.bianco, 4)); const s = G(box(0.8, 0.12, 0.7, M.corallo, 0, 0, 0, 0.05), box(0.8, 0.8, 0.1, M.corallo, 0, 0.4, -0.32, 0.04), box(0.45, 0.8, 0.32, M.blu, 0, 0.5, 0, 0.14), mesh(new THREE.SphereGeometry(0.24, 12, 10), M.bianco, 0, 1.12, 0)); s.position.set(C * q1, y1, S * q1); s.rotation.set(0, -a + Math.PI, 0); s.rotateX(0); r.add(s); }
  g.add(r); g.userData.anima = (t) => { r.rotation.y = t * 0.8; }; return g;
}
export function nave() {
  const g = G(box(20, 0.5, 9, M.bianco, 0, 0.25, 0, 0.2)), H = 12.5; for (const z of [-3.2, 3.2]) { g.add(asta([-6, 0, z], [0, H, z], 0.34, M.bianco, 10), asta([6, 0, z], [0, H, z], 0.34, M.bianco, 10), asta([-3, H / 2, z], [3, H / 2, z], 0.16, M.bianco)); } g.add(asta([0, H, -3.7], [0, H, 3.7], 0.42, M.corallo, 14));
  const r = G(); r.userData.vivo = true; r.position.y = H; const s = new THREE.Shape(); s.moveTo(-7.6, 2.5); s.quadraticCurveTo(-6.4, -0.6, -3, -1); s.lineTo(3, -1); s.quadraticCurveTo(6.4, -0.6, 7.6, 2.5); s.quadraticCurveTo(3, 0.9, 0, 0.9); s.quadraticCurveTo(-3, 0.9, -7.6, 2.5);
  const h = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 16 }); h.translate(0, -9.6, -1.5); r.add(mesh(h, M.corallo));
  for (const z of [-1.95, 1.95]) for (const x of [-4.5, 4.5]) r.add(asta([0, 0, z * 0.95], [x, -8.6, z * 0.95], 0.14, M.bianco));
  for (let i = -3; i <= 3; i++) { if (!i) continue; const x = i * 1.55, y = -8.35 + Math.abs(i) ** 2 * 0.12; r.add(box(0.25, 0.9, 2.7, M.bianco, x + Math.sign(i) * 0.4, y, 0, 0.08)); for (const z of [-0.8, 0, 0.8]) r.add(mesh(new THREE.CapsuleGeometry(0.26, 0.5, 4, 10), i % 2 ? M.giallo : M.blu, x, y + 0.25, z), mesh(new THREE.SphereGeometry(0.22, 12, 10), M.bianco, x, y + 0.98, z)); }
  r.rotation.z = 0.42; g.add(r); g.userData.anima = (t) => { r.rotation.z = Math.sin(t * 1.1) * 0.75; }; return g;
}
export function tronchi() {
  const base = cil(1, 1.02, 0.5, M.prato, 0, 0.25, 0, 72); base.scale.set(18.5, 1, 9.4); const g = G(base); const c = new THREE.CatmullRomCurve3([[-13, 1.6, 4.5], [-15, 1.7, 0], [-12, 3, -4.5], [-4, 9.5, -4.5], [1, 11.5, -4.4], [4.8, 11.3, -1.5], [4.4, 11, 2.4], [6, 7.5, 4.5], [10, 1.6, 4.6], [13.5, 1.3, 2.4], [12, 1.3, -1], [6, 1.4, 0.4], [-3, 1.5, 4.6]].map((p) => new THREE.Vector3(...p)), true, 'catmullrom', 0.5);
  const N = 220, pos = [], posA = [], ix = [], ixA = []; const prof = [[-1.3, 0.75], [-1.3, -0.15], [1.3, -0.15], [1.3, 0.75], [1.05, 0.75], [1.05, 0.1], [-1.05, 0.1], [-1.05, 0.75]];
  for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), t = c.getTangentAt(i / N), l = new THREE.Vector3(-t.z, 0, t.x).normalize(); prof.forEach(([a, b]) => pos.push(p.x + l.x * a, p.y + b, p.z + l.z * a)); posA.push(p.x + l.x, p.y + 0.42, p.z + l.z, p.x - l.x, p.y + 0.42, p.z - l.z); if (i < N) { for (let k = 0; k < 8; k++) { const a = i * 8 + k, b = i * 8 + (k + 1) % 8; ix.push(a, b, a + 8, b, b + 8, a + 8); } ixA.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } if (i % 9 === 0 && p.y > 2) g.add(asta([p.x + l.x * 1.1, 0.4, p.z + l.z * 1.1], [p.x + l.x * 1.1, p.y, p.z + l.z * 1.1], 0.13, M.bianco, 6), asta([p.x - l.x * 1.1, 0.4, p.z - l.z * 1.1], [p.x - l.x * 1.1, p.y, p.z - l.z * 1.1], 0.13, M.bianco, 6)); }
  const f = (P, I) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); const u = q.toNonIndexed(); u.computeVertexNormals(); return u; };
  g.add(mesh(f(pos, ix), M.bifronte), mesh(f(posA, ixA), mat(0x6fbde4, 0.2, { side: THREE.DoubleSide })), cil(5.2, 5.2, 0.2, M.acqua, 11.6, 0.55, 2.5, 40));
  const barca = () => { const b = G(box(3.6, 0.8, 1.6, M.corallo, 0, 0, 0, 0.36)); for (const x of [-0.8, 0.5]) b.add(mesh(new THREE.CapsuleGeometry(0.28, 0.6, 4, 10), M.giallo, x, 0.75, 0), mesh(new THREE.SphereGeometry(0.25, 12, 10), M.bianco, x, 1.45, 0)); b.userData.vivo = true; return b; };
  const b = [0.02, 0.36, 0.62].map((o) => { const x = barca(); x.userData.o = o; g.add(x); return x; }), pp = new THREE.Vector3(), tt = new THREE.Vector3();
  g.userData.anima = (t) => b.forEach((x) => { const u = (x.userData.o + t * 0.03) % 1; c.getPointAt(u, pp); c.getTangentAt(u, tt); x.position.copy(pp); x.position.y += 0.75; x.lookAt(pp.clone().add(tt).setY(pp.y + 0.75 + tt.y)); x.rotateY(-Math.PI / 2); }); g.userData.anima(0); return g;
}
export function tazze() {
  const g = G(cil(8.4, 8.8, 0.5, M.bianco, 0, 0.25, 0, 64)), r = G(cil(7.6, 7.6, 0.3, M.cielo, 0, 0.65, 0, 64)); r.userData.vivo = true;
  const L = new THREE.LatheGeometry([[0, 0], [0.9, 0], [1.1, 0.2], [1.75, 1], [1.9, 1.75], [1.78, 1.78], [1.6, 1.05], [0.9, 0.35], [0, 0.32]].map((p) => new THREE.Vector2(...p)), 36), P = new THREE.LatheGeometry([[0, 0], [2.2, 0.12], [2.5, 0.32], [2.4, 0.36], [0, 0.2]].map((p) => new THREE.Vector2(...p)), 40), t = [];
  for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, q = i === 6 ? 0 : 5, m = [M.coralloB, M.bifronte, M.gialloB][i % 3], c = G(mesh(P, M.bifronte), mesh(L, m, 0, 0.25, 0), mesh(new THREE.TorusGeometry(0.62, 0.15, 10, 24, Math.PI * 1.25), m, 2.1, 1.25, 0).rotateZ(-Math.PI * 0.62), cil(0.5, 0.5, 0.12, M.giallo, 0, 1.7, 0), cil(0.1, 0.1, 1.2, M.bianco, 0, 1.1, 0)); for (const [x, z] of [[-1, 0.4], [0.4, 1], [0.5, -0.9]]) c.add(mesh(new THREE.CapsuleGeometry(0.26, 0.5, 4, 10), M.blu, x, 1.55, z), mesh(new THREE.SphereGeometry(0.24, 12, 10), M.bianco, x, 2.2, z)); c.userData.vivo = true; c.position.set(Math.cos(a) * q, 0.8, Math.sin(a) * q); c.rotation.y = i * 1.1; r.add(c); t.push(c); }
  g.add(r); g.userData.anima = (s) => { r.rotation.y = s * 0.3; t.forEach((c, i) => { c.rotation.y = i * 1.1 - s * 1.1; }); }; return g;
}
export function autoscontro() {
  const g = G(box(22, 0.6, 14, M.bianco, 0, 0.3, 0, 0.2), box(20, 0.12, 12, M.cielo, 0, 0.66, 0)); for (const x of [-10.4, 0, 10.4]) for (const z of [-6.4, 6.4]) g.add(cil(0.2, 0.2, 5.4, M.bianco, x, 3.3, z, 12));
  g.add(box(22.4, 0.5, 1, M.corallo, 0, 6.1, 6.4, 0.2), box(22.4, 0.5, 1, M.corallo, 0, 6.1, -6.4, 0.2), box(1, 0.5, 13.6, M.corallo, 10.6, 6.1, 0, 0.2), box(1, 0.5, 13.6, M.corallo, -10.6, 6.1, 0, 0.2)); for (let i = -9; i <= 9; i += 1.5) g.add(asta([i, 6.1, -6], [i, 6.1, 6], 0.05, M.bianco, 4)); for (let i = -4; i <= 4; i += 2) g.add(asta([-10, 6.1, i], [10, 6.1, i], 0.05, M.bianco, 4));
  [[-7, 2.5, 0.4], [-3, -2.6, 2.1], [0.6, 2.2, -0.7], [4.2, -1.2, 1.2], [7.4, 3, 2.8], [-7.2, -3, -0.4], [7, -3.6, 0.2]].forEach(([x, z, a], i) => { const c = G(box(3, 0.5, 2, M.blu, 0, 0.35, 0, 0.24), box(2.5, 0.8, 1.6, [M.corallo, M.giallo, M.bianco][i % 3], 0, 0.8, 0, 0.36), asta([-1.05, 1, 0], [-1.05, 5.2, 0], 0.04, M.bianco, 5), mesh(new THREE.CapsuleGeometry(0.28, 0.5, 4, 10), M.cielo, -0.15, 1.35, 0), mesh(new THREE.SphereGeometry(0.27, 14, 10), M.bianco, -0.15, 2.05, 0)); c.position.set(x, 0.72, z); c.rotation.y = a; g.add(c); });
  return g;
}
export function trenino(rx = 13, rz = 8) {
  const g = G(); const p = (a) => [Math.cos(a) * rx, 0.45, Math.sin(a) * rz]; const giro = (q) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, l = Math.hypot(Math.cos(a) * rz, Math.sin(a) * rx); return new THREE.Vector3(Math.cos(a) * rx + q * Math.cos(a) * rz / l, 0.5, Math.sin(a) * rz + q * Math.sin(a) * rx / l); }), true); return new THREE.TubeGeometry(c, 160, 0.1, 6, true); };
  g.add(mesh(giro(-0.65), M.corallo), mesh(giro(0.65), M.corallo)); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, q = p(a), t = box(0.34, 0.16, 2.1, M.bianco, q[0], 0.3, q[2]); t.rotation.y = Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx); g.add(t); }
  const w = []; for (let i = 0; i < 5; i++) { const c = i ? G(box(2.5, 0.8, 1.7, i % 2 ? M.giallo : M.bianco, 0, 0.9, 0, 0.2), box(2.6, 0.14, 1.8, M.corallo, 0, 2.7, 0, 0.06), ...[[-1.1, 0.75], [1.1, 0.75], [-1.1, -0.75], [1.1, -0.75]].map(([x, z]) => asta([x, 1, z], [x, 2.7, z], 0.05, M.bianco, 4)), mesh(new THREE.CapsuleGeometry(0.27, 0.5, 4, 10), M.blu, -0.5, 1.6, 0), mesh(new THREE.SphereGeometry(0.24, 12, 10), M.bianco, -0.5, 2.2, 0), mesh(new THREE.CapsuleGeometry(0.27, 0.5, 4, 10), M.cielo, 0.6, 1.6, 0), mesh(new THREE.SphereGeometry(0.24, 12, 10), M.bianco, 0.6, 2.2, 0)) : G(cil(0.72, 0.72, 2.2, M.corallo, 0.55, 1.45, 0, 24).rotateZ(Math.PI / 2), box(1.4, 2.1, 1.8, M.corallo, -0.95, 1.6, 0, 0.16), box(1.8, 0.2, 2.1, M.bianco, -0.95, 2.75, 0, 0.08), box(3.4, 0.4, 1.6, M.blu, 0, 0.7, 0, 0.12), cil(0.32, 0.2, 0.9, M.bianco, 1.2, 2.5, 0, 16), mesh(new THREE.SphereGeometry(0.28, 16, 12), M.giallo, 0.3, 2.25, 0)); c.userData.vivo = true; g.add(c); w.push(c); }
  g.userData.anima = (t) => w.forEach((c, i) => { const a = -(t * 0.14 - i * 0.262) + 0.9, q = p(a); c.position.set(q[0], 0.1, q[2]); c.rotation.y = Math.atan2(Math.cos(a) * rz, Math.sin(a) * rx); }); g.userData.anima(0); return g;
}
export function mongolfiere() {
  const g = G(cil(6.6, 7, 0.5, M.bianco, 0, 0.25, 0, 56), cil(0.55, 0.8, 7.4, M.bianco, 0, 4, 0, 20), mesh(new THREE.SphereGeometry(0.8, 20, 14), M.giallo, 0, 8, 0)), r = G(); r.userData.vivo = true; const bb = [];
  const prof = Array.from({ length: 22 }, (_, i) => { const a = i / 21 * Math.PI; return new THREE.Vector2(Math.max(0.0, Math.sin(a) * 1.55 * (1 - 0.2 * (1 + Math.cos(a)) * 0.5)), -Math.cos(a) * 1.8); });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = G(); for (let k = 0; k < 12; k++) c.add(mesh(new THREE.LatheGeometry(prof, 3, k / 12 * TAU, TAU / 12), k % 2 ? M.bifronte : [M.coralloB, M.gialloB, mat(0x8fcdea, 0.5, { side: THREE.DoubleSide })][i % 3], 0, 5.6, 0)); c.add(cil(0.95, 0.8, 1.1, M.bianco, 0, 1.6, 0, 20), mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 28), M.corallo, 0, 2.15, 0).rotateX(Math.PI / 2)); for (let k = 0; k < 4; k++) { const b = k / 4 * TAU + 0.4; c.add(asta([Math.cos(b) * 0.9, 2.1, Math.sin(b) * 0.9], [Math.cos(b) * 0.75, 4.2, Math.sin(b) * 0.75], 0.03, M.bianco, 4)); } c.add(mesh(new THREE.SphereGeometry(0.25, 12, 10), M.bianco, 0.25, 2.45, 0.2), mesh(new THREE.CapsuleGeometry(0.26, 0.3, 4, 10), M.blu, 0.25, 2, 0.2)); c.position.set(Math.cos(a) * 4.9, 0, Math.sin(a) * 4.9); c.userData.vivo = true; bb.push(c); r.add(c, asta([0, 2, 0], [Math.cos(a) * 4.2, 1.5, Math.sin(a) * 4.2], 0.12, M.bianco, 6)); }
  g.add(r); g.userData.anima = (t) => { r.rotation.y = t * 0.3; bb.forEach((c, i) => { c.position.y = 0.6 + Math.sin(t * 0.8 + i * 1.4) * 0.6; }); }; g.userData.anima(1); return g;
}
export function scivoli() {
  const g = G(box(4.6, 0.4, 7, M.bianco, -7, 7.2, 0, 0.1)); for (const x of [-8.8, -5.2]) for (const z of [-3, 3]) g.add(asta([x, 0, z], [x, 7.2, z], 0.2, M.bianco)); const tt = tetto(4.6, 2.4, 16, M.gialloB, M.bifronte, 0.2, 0.5); tt.position.set(-7, 11.4, 0); g.add(tt); for (const x of [-8.8, -5.2]) for (const z of [-3, 3]) g.add(asta([x, 7.2, z], [x, 10.2, z], 0.12, M.bianco));
  [-2.3, 0, 2.3].forEach((z, k) => { const N = 50, P = [], I = []; for (let i = 0; i <= N; i++) { const u = i / N, x = -4.9 + u * 14, y = 7.3 * (1 - u) ** 1.35 + 0.35 + Math.sin(u * TAU * 1.5) * 0.45 * (1 - u); [[-1, 0.5], [-0.95, 0], [0.95, 0], [1, 0.5]].forEach(([a, b]) => P.push(x, y + b, z + a)); if (i < N) for (let j = 0; j < 3; j++) { const a = i * 4 + j; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); g.add(mesh(q, [M.coralloB, M.bifronte, M.gialloB][k])); });
  for (let i = 0; i < 14; i++) g.add(box(0.5, 0.18, 4, M.bianco, -9.4 - i * 0.42, 6.9 - i * 0.5, 0)); return g;
}
export function arena() {
  const g = G(cil(19, 19.5, 0.4, M.bianco, 0, 0.2, 0, 72), cil(7.4, 7.6, 0.9, M.bianco, 0, 0.7, -1, 56), cil(6.9, 6.9, 0.14, M.corallo, 0, 1.2, -1, 56));
  const sett = (r0, r1, h, m) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0.12, Math.PI - 0.12, false); s.absarc(0, 0, r0, Math.PI - 0.12, 0.12, true); const q = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 48 }); q.rotateX(Math.PI / 2); q.translate(0, h + 0.3, 0); return mesh(q, m); };
  for (let i = 0; i < 7; i++) { g.add(sett(9.4 + i * 1.3, 10.7 + i * 1.3, 0.55 + i * 0.62, M.bianco)); const n = 15 + i * 3; for (let k = 0; k < n; k++) { if ((k * 7 + i * 5) % 9 < 2) continue; const a = 0.2 + (k + 0.5) / n * (Math.PI - 0.4), r = 10.1 + i * 1.3, y = 0.85 + i * 0.62, m = [M.blu, M.cielo, M.giallo, M.corallo, M.blu][(k * 3 + i) % 5]; g.add(mesh(new THREE.CapsuleGeometry(0.2, 0.36, 3, 8), m, Math.cos(a) * r, y + 0.42, Math.sin(a) * r), mesh(new THREE.SphereGeometry(0.17, 10, 8), M.bianco, Math.cos(a) * r, y + 0.95, Math.sin(a) * r)); } }
  const v = tetto(8.6, 3, 28, M.coralloB, M.bifronte, 0.4, 0.8); v.position.set(0, 10.6, -1); g.add(v); for (const i of [0, 1, 4, 5]) { const a = Math.PI + i / 5 * Math.PI; g.add(cil(0.16, 0.16, 9, M.bianco, Math.cos(a) * 8.2, 4.6, -1 + Math.sin(a) * 8.2, 10)); } for (const x of [-8.2, 8.2]) g.add(cil(0.16, 0.16, 9, M.bianco, x, 4.6, 1, 10)); g.add(mesh(new THREE.SphereGeometry(0.45, 16, 12), M.giallo, 0, 12.4, -1));
  // acrobati: due sul trapezio, tre a terra
  const om = (x, y, z, rz = 0, m = M.giallo) => { const o = G(mesh(new THREE.CapsuleGeometry(0.24, 0.7, 4, 10), m), mesh(new THREE.SphereGeometry(0.23, 12, 10), M.bianco, 0, 0.8, 0), asta([-0.2, 0.3, 0], [-0.7, 0.95, 0], 0.08, m, 6), asta([0.2, 0.3, 0], [0.7, 0.95, 0], 0.08, m, 6), asta([-0.1, -0.4, 0], [-0.4, -1.1, 0], 0.09, m, 6), asta([0.1, -0.4, 0], [0.4, -1.1, 0], 0.09, m, 6)); o.position.set(x, y, z); o.rotation.z = rz; return o; };
  for (const x of [-2.6, 2.6]) { const k = Math.sign(x) * 0.35; g.add(asta([x - 0.7, 9.4, -1], [x - 0.7 + k * 3, 5.6, -1], 0.035, M.bianco, 4), asta([x + 0.7, 9.4, -1], [x + 0.7 + k * 3, 5.6, -1], 0.035, M.bianco, 4), asta([x - 0.8 + k * 3, 5.6, -1], [x + 0.8 + k * 3, 5.6, -1], 0.06, M.giallo, 6), om(x + k * 3, 4.45, -1, -k)); }
  g.add(om(-2.2, 2.45, 0.6, 0, M.blu), om(0, 2.45, 1.4, 0, M.giallo), om(2.2, 2.45, 0.6, 0, M.blu)); return g;
}
export function chiosco() { const t = tetto(2.8, 1.3, 12, M.gialloB, M.bifronte, 0.1, 0.45); t.position.y = 3.7; return G(cil(2, 2.1, 1.2, M.bianco, 0, 0.6, 0, 24), cil(0.12, 0.12, 3.4, M.bianco, 0, 1.8, 0, 8), t); }
export function portale() { const g = G(); for (const x of [-7, 7]) { g.add(box(3, 9, 3, M.bianco, x, 4.5, 0, 0.12)); const t = tetto(2.5, 3.4, 12, M.coralloB, M.bifronte, 0.05, 0.6); t.position.set(x, 11, 0); g.add(t, mesh(new THREE.SphereGeometry(0.3, 12, 10), M.giallo, x, 12.9, 0)); } g.add(mesh(new THREE.TorusGeometry(5.6, 0.5, 12, 40, Math.PI), M.corallo, 0, 5.4, 0), mesh(new THREE.TorusGeometry(4.6, 0.22, 10, 40, Math.PI), M.giallo, 0, 5.4, 0)); for (const x of [-3, 0, 3]) g.add(box(0.8, 1.2, 1.6, M.bianco, x, 0.6, 0, 0.15)); return g; }

/** Alberi del plastico: sfere su uno stelo, in istanze. lista = [x, z, raggio] */
export function alberi(lista, dett = 3) {
  const g = G(), S = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, dett), M.verde, lista.length), F = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 1, 6), M.bianco, lista.length), m = new THREE.Matrix4(), c = new THREE.Color();
  lista.forEach(([x, z, r, y0 = 0], i) => { const h = r * 1.5; m.makeScale(r, r * 1.12, r); m.setPosition(x, y0 + h + r * 0.55, z); S.setMatrixAt(i, m); m.makeScale(1, h + 0.4, 1); m.setPosition(x, y0 + h / 2, z); F.setMatrixAt(i, m); c.setHex([0xffffff, 0xe8f4e4, 0xd4ecd8][i % 3]); S.setColorAt(i, c); });
  S.castShadow = S.receiveShadow = F.castShadow = true; S.frustumCulled = F.frustumCulled = false; g.add(S, F); return g;
}
/** Persone: capsule e teste, in istanze. lista = [x, z, y0] */
export function persone(lista) {
  const g = G(), C = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.27, 0.75, 3, 8), mat(0xffffff, 0.7), lista.length), T = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8), M.bianco, lista.length), m = new THREE.Matrix4(), c = new THREE.Color();
  lista.forEach(([x, z, y0 = 0], i) => { const s = i % 5 === 3 ? 0.68 : 1; m.makeScale(s, s, s); m.setPosition(x, y0 + 0.72 * s, z); C.setMatrixAt(i, m); m.setPosition(x, y0 + 1.6 * s, z); T.setMatrixAt(i, m); c.setHex([0x17384f, 0xff6148, 0xffc02a, 0x8fcdea, 0x17384f][i % 5]); C.setColorAt(i, c); });
  C.castShadow = T.castShadow = true; C.frustumCulled = T.frustumCulled = false; g.add(C, T); return g;
}
