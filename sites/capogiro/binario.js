// CAPOGIRO, il binario: da un circuito (tracciato.js) a rotaie, trave, traversine, catena, spinte e piloni.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M } from './modelli.js';
import { PASSO } from './tracciato.js';

const SC = 1.05, GIU = 0.95;                                  // mezzo scartamento, distanza della trave sotto le rotaie
const instanze = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };

function tubi(c) {
  const parti = [[-SC, 0, 0.2, 6], [SC, 0, 0.2, 6], [0, -GIU, 0.42, 8]], per = parti.reduce((s, p) => s + p[3], 0), n = c.n;
  const pos = new Float32Array((n + 1) * per * 3), nor = new Float32Array((n + 1) * per * 3), ix = [];
  for (let i = 0; i <= n; i++) { const e = i % n, P = c.P[e], U = c.U[e], L = c.L[e]; let k = i * per * 3; for (const [dx, dy, r, q] of parti) for (let a = 0; a < q; a++) { const s = Math.sin(a / q * 6.2832), o = Math.cos(a / q * 6.2832); for (let z = 0; z < 3; z++) { const v = L[z] * o + U[z] * s; nor[k] = v; pos[k] = P[z] + L[z] * dx + U[z] * dy + v * r; k++; } } }
  for (let i = 0; i < n; i++) { let b = 0; for (const p of parti) { const q = p[3]; for (let a = 0; a < q; a++) { const u = i * per + b + a, v = i * per + b + (a + 1) % q; ix.push(u, u + per, v, v, u + per, v + per); } b += q; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix); g.userData.passo = per * 6; return g;
}
const traversaG = (() => { const g = [new THREE.BoxGeometry(SC * 2 + 0.5, 0.16, 0.26)]; for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(Math.hypot(SC, GIU), 0.15, 0.2); b.rotateZ(s * Math.atan2(GIU, SC)); b.translate(s * SC / 2, -GIU / 2, 0); g.push(b); } return mergeGeometries(g); })();

/** group + svela(0..1): il binario cresce lungo il percorso e i piloni salgono da terra. */
export function creaBinario(c) {
  const group = new THREE.Group(), tg = tubi(c), t = new THREE.Mesh(tg, M.corallo); t.castShadow = t.receiveShadow = true; t.frustumCulled = false; group.add(t);
  const m = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const base = (i, y = 0, sx = 1) => { const e = ((i % c.n) + c.n) % c.n, P = c.P[e], U = c.U[e]; A.set(...c.L[e]).multiplyScalar(sx); B.set(...U); C.set(...c.T[e]).negate(); m.makeBasis(A, B, C); m.setPosition(P[0] + U[0] * y, P[1] + U[1] * y, P[2] + U[2] * y); return m; };
  const nt = Math.floor(c.n / 2), tr = instanze(traversaG, M.bianco, nt); for (let i = 0; i < nt; i++) tr.setMatrixAt(i, base(i * 2)); group.add(tr);
  const cat = [], spi = []; for (let i = 0; i < c.n; i++) { if (c.M[i] === 1) cat.push(i); else if (c.M[i] === 2) spi.push(i); }
  const lista = (l, g, mt, y) => { const o = instanze(g, mt, Math.max(1, l.length)); l.forEach((i, k) => o.setMatrixAt(k, base(i, y))); o.count = l.length; o.userData.l = l; group.add(o); return o; };
  const oc = lista(cat, new THREE.BoxGeometry(0.34, 0.12, PASSO * 0.62), M.blu, 0.12), os = lista(spi, new THREE.BoxGeometry(1.1, 0.14, PASSO * 0.55), M.giallo, 0.1);
  /* piloni: appoggio sotto la trave; se sotto passa un altro binario si sposta di lato con un braccio */
  const col = [], bra = [], og = [], libero = (x, z, y, i) => { for (let k = 0; k < c.n; k += 2) { const p = c.P[k]; if (p[1] < y - 1.2 && Math.abs(p[0] - x) < 2.7 && Math.abs(p[2] - z) < 2.7) return false; if (Math.abs(k - i) > 6 && Math.abs(k - i) < c.n - 6 && p[1] >= y - 1.2 && p[1] < y + 2 && Math.hypot(p[0] - x, p[2] - z) < 1.8) return false; } return true; };
  let ult = -99;
  for (let i = 0; i < c.n; i++) {
    const P = c.P[i], U = c.U[i], L = c.L[i], T = c.T[i], verticale = Math.abs(T[1]) > 0.86, dist = i - ult;
    if (dist < (P[1] > 20 ? 9 : 11) || verticale || c.staz[i] > 0.5 && dist < 9) continue;
    const s = [P[0] - U[0] * GIU, P[1] - U[1] * GIU, P[2] - U[2] * GIU], inv = U[1] < 0.35; if (inv && U[1] > -0.8) continue;
    let ok = null; for (const d of inv ? [5.5, -5.5, 7.5, -7.5] : [0, 3.6, -3.6, 6, -6]) { const x = s[0] + (Math.abs(L[2]) > 0.7 ? 0 : L[0] * d), z = s[2] + (Math.abs(L[2]) > 0.7 ? Math.sign(L[2]) * d : L[2] * d); if (libero(x, z, s[1], i)) { ok = [x, z, d]; break; } }
    if (!ok) { ult = i - 7; continue; }
    ult = i; const y = ok[2] ? Math.max(1.5, s[1] + (inv ? 1.2 : -Math.abs(ok[2]) * 0.35)) : s[1] - 0.2;
    if (!ok[2] && s[1] > 13) { for (const q of [-1, 1]) og.push([[s[0] + L[0] * q * s[1] * 0.11, 0, s[2] + L[2] * q * s[1] * 0.11], [s[0], s[1] - 0.2, s[2]], 0.27, i]); og.push([[s[0] + L[0] * s[1] * 0.055, s[1] / 2, s[2] + L[2] * s[1] * 0.055], [s[0] - L[0] * s[1] * 0.055, s[1] / 2, s[2] - L[2] * s[1] * 0.055], 0.14, i]); }
    else col.push([[ok[0], 0, ok[1]], [ok[0], y, ok[1]], 0.3, i]); if (ok[2]) bra.push([[ok[0], y, ok[1]], s, 0.22, i]);
  }
  const tutti = [...col, ...og, ...bra], cg = new THREE.CylinderGeometry(1, 1, 1, 10); cg.translate(0, 0.5, 0);
  const pil = instanze(cg, M.bianco, Math.max(1, tutti.length)), su = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), piedi = instanze(new THREE.CylinderGeometry(0.75, 0.85, 0.3, 14), M.bianco, Math.max(1, tutti.length)); let np = 0;
  tutti.forEach(([a]) => { if (a[1] === 0) { m.makeTranslation(a[0], 0.15, a[2]); piedi.setMatrixAt(np++, m); } }); piedi.count = np; group.add(pil, piedi);
  const ease = (v) => 1 - (1 - v) ** 3, seg = (n0, l) => { let k = 0; while (k < l.length && l[k] < n0) k++; return k; };
  let ultimo = -1;
  function svela(v) {
    v = Math.min(1, Math.max(0, v)); if (v === ultimo) return; ultimo = v; const n0 = Math.round(v * c.n);
    tg.setDrawRange(0, n0 * tg.userData.passo); tr.count = Math.floor(n0 / 2); oc.count = seg(n0, cat); os.count = seg(n0, spi);
    tutti.forEach(([a, b, r, i], k) => { const g = ease(Math.min(1, Math.max(0, (n0 - i + 46) / 40))) || 0.0001; A.set(...a); B.set(...b).sub(A); const l = B.length(); q.setFromUnitVectors(su, B.divideScalar(l)); m.compose(A, q, C.set(r, l * g, r)); pil.setMatrixAt(k, m); }); pil.count = tutti.length; pil.instanceMatrix.needsUpdate = true;
  }
  svela(1);
  return { group, svela, dispose() { tg.dispose(); [tr, oc, os, pil, piedi].forEach((o) => o.dispose()); } };
}

/** Il trenino: muso, cinque carrozze, sagome dei passeggeri. posa(circuito, s in metri) */
export const VAGONI = 5, INTER = 3.55;
export function creaTreno() {
  const group = new THREE.Group(), v = [], primi = [], cap = new THREE.CapsuleGeometry(0.27, 0.46, 4, 10), te = new THREE.SphereGeometry(0.25, 14, 10);
  const add = (g, geo, mt, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (let i = 0; i < VAGONI; i++) {
    const g = new THREE.Group(), l = i ? 3 : 2.9; add(g, new RoundedBoxGeometry(2.2, 0.62, l, 4, 0.26), M.giallo, 0, 0.72, 0); add(g, new RoundedBoxGeometry(2.26, 0.2, l * 0.96, 3, 0.09), M.bianco, 0, 0.52, 0); add(g, new RoundedBoxGeometry(1.5, 0.4, l * 0.8, 3, 0.12), M.blu, 0, 0.3, 0);
    for (const z of [-0.95, 0.95]) for (const x of [-SC, SC]) { const w = add(g, new THREE.CylinderGeometry(0.26, 0.26, 0.26, 16), M.blu, x, 0.3, z); w.rotation.z = Math.PI / 2; }
    for (const z of [-0.42, 0.98]) { add(g, new RoundedBoxGeometry(1.9, 0.92, 0.22, 3, 0.1), M.blu, 0, 1.36, z + 0.34, 0.16); for (const x of [-0.5, 0.5]) { const k = (i * 4 + (z > 0 ? 2 : 0) + (x > 0 ? 1 : 0)), a = add(g, cap, [M.corallo, M.cielo, M.giallo, M.corallo, M.cielo][k % 5], x, 1.4, z), t = add(g, te, M.bianco, x, 2.02, z); if (!i) primi.push(a, t); } add(g, new RoundedBoxGeometry(1.8, 0.12, 0.12, 2, 0.05), M.giallo, 0, 1.42, z - 0.42); }
    if (!i) { const n = add(g, new THREE.SphereGeometry(1.1, 28, 18, 0, 6.3, 0, 1.6), M.giallo, 0, 0.42, -1.3); n.scale.set(1, 0.62, 1.15); const s = add(g, new THREE.TorusGeometry(1.1, 0.07, 8, 32, Math.PI), M.bianco, 0, 0.5, -1.3); s.rotation.set(-Math.PI / 2, 0, 0); s.scale.set(1, 1.16, 1); }
    group.add(g); v.push(g);
  }
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m = new THREE.Matrix4(), out = { p: new THREE.Vector3(), t: new THREE.Vector3(), u: new THREE.Vector3() };
  const leggi = (c, s, o = out) => { const f = ((s / PASSO) % c.n + c.n) % c.n, i = Math.floor(f) % c.n, j = (i + 1) % c.n, w = f - Math.floor(f), mix = (r, V) => V.set(r[i][0] + (r[j][0] - r[i][0]) * w, r[i][1] + (r[j][1] - r[i][1]) * w, r[i][2] + (r[j][2] - r[i][2]) * w); mix(c.P, o.p); mix(c.T, o.t).normalize(); mix(c.U, o.u).normalize(); return o; };
  function posa(c, s) { v.forEach((g, i) => { const { p, t, u } = leggi(c, s - i * INTER); Z.copy(t).negate(); X.crossVectors(u, Z).normalize(); Y.crossVectors(Z, X); m.makeBasis(X, Y, Z); g.quaternion.setFromRotationMatrix(m); g.position.copy(p); }); }
  return { group, posa, leggi, prima: primi, vagoni: v };
}
