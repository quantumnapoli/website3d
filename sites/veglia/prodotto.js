// L'anello: fascia bombata in oro tagliata a metà nello shader, camicia in resina, batteria curva, circuito, tre sensori.
import * as THREE from 'three';
import { tornio, tonda, tubo, mesh, gruppo, maglia } from './_shared/engine/prodotto/forme.js';
const { PI, sin, cos } = Math;
/* settore di anello: raggi interno/esterno, altezza, da angolo ad angolo */
export function arco(ri, re, h, a0, a1, r = 0.008, n = 90) { const s = new THREE.Shape(); s.absarc(0, 0, re - r, a0, a1, false); s.absarc(0, 0, ri + r, a1, a0, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: n }); g.translate(0, 0, -(h - 2 * r) / 2); g.rotateX(PI / 2); return g; }
export function creaAnello(M, tel) {
  const g = new THREE.Group(), seg = tel ? 128 : 256;
  /* fascia: esterno leggermente bombato con uno spigolo lucido */
  const fascia = mesh(tornio([[0.905, -0.3], [0.93, -0.335, 0.012], [1.0, -0.335, 0.05], [1.045, -0.24, 0.05], [1.055, 0, 0.6], [1.045, 0.24, 0.05], [1.0, 0.335, 0.05], [0.93, 0.335, 0.012], [0.905, 0.3], [0.955, 0.3], [0.955, -0.3], [0.905, -0.3]], seg), M.oro);
  const camicia = mesh(tornio([[0.905, 0.3], [0.868, 0.24, 0.05], [0.862, 0, 0.8], [0.868, -0.24, 0.05], [0.905, -0.3]], seg), M.resina);
  const batt = gruppo(mesh(arco(0.875, 0.945, 0.46, 0.35, 2.8), M.batteria), mesh(arco(0.872, 0.948, 0.05, 0.33, 0.36), M.rame));
  /* circuito flessibile con piste, chip e condensatori */
  const circ = new THREE.Group(); circ.add(mesh(arco(0.925, 0.94, 0.48, 3.05, 6.05, 0.003), M.scheda)); const su = (o, a, y = 0, r = 0.915) => { o.position.set(cos(a) * r, y, sin(a) * r); o.rotation.y = -a; circ.add(o); return o; };
  su(mesh(tonda(0.05, 0.25, 0.25, 0.01, 3), M.nero), 3.9); su(mesh(tonda(0.004, 0.06, 0.06, 0.001, 1), M.oro2), 3.9, 0, 0.888); su(mesh(tonda(0.04, 0.17, 0.2, 0.008, 3), M.argento), 3.42, 0.08); su(mesh(tonda(0.035, 0.12, 0.13, 0.006, 3), M.nero), 5.62, -0.06);
  for (let i = 0; i < 26; i++) { const a = 3.15 + (i * 0.731 % 1) * 2.8, y = i % 2 ? 0.19 : -0.19; su(mesh(tonda(0.026, 0.03, 0.045, 0.004, 1), i % 3 ? M.ceramica : M.argento), a, y); }
  for (let k = 0; k < 7; k++) { const p = []; for (let i = 0; i <= 24; i++) { const a = 3.1 + i / 24 * 2.9; p.push([cos(a) * 0.9235, -0.15 + k * 0.05, sin(a) * 0.9235]); } circ.add(mesh(tubo(p, 0.0035, 70, 6), M.oro2, 0, 0, 0, false)); }
  /* tre sensori con cupolina: verde, rosso, infrarosso */
  const led = []; [4.42, 4.71, 5.0].forEach((a, i) => { const s = new THREE.Group(); s.add(mesh(tornio([[0, 0], [0.085, 0, 0.008], [0.085, 0.022, 0.008], [0, 0.024]], 48), M.nero), mesh(tornio([[0.052, 0.022], [0.05, 0.038, 0.02], [0, 0.05]], 48), M.luci[i])); s.rotation.set(0, -a, 0); s.position.set(cos(a) * 0.888, 0, sin(a) * 0.888); const q = new THREE.Group(); q.rotation.z = PI / 2; q.add(...s.children.slice()); s.add(q); circ.add(s); led.push(s); });
  g.add(fascia, camicia, batt, circ); return { g, fascia, camicia, batt, circ, led };
}
/* sala: colonne e pareti ai lati, porta ad arco in fondo */
export function creaSala(M, tel) {
  const g = new THREE.Group(), Zf = -34, L = 60;
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(26, L).rotateX(-PI / 2), M.pav); pav.position.set(0, -2, Zf + L / 2); g.add(pav);
  /* parete con arco */
  const s = new THREE.Shape(); s.moveTo(-13, -2); s.lineTo(13, -2); s.lineTo(13, 9); s.lineTo(-13, 9); s.closePath(); const b = new THREE.Path(); b.moveTo(-2.1, -2); b.lineTo(-2.1, 1.9); b.absarc(0, 1.9, 2.1, PI, 0, true); b.lineTo(2.1, -2); b.closePath(); s.holes.push(b); const pa = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false, curveSegments: 60 }), M.muro); pa.position.z = Zf; g.add(pa);
  const luce = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), M.luce); luce.position.set(0, 2, Zf - 0.4); g.add(luce);
  /* lesene scanalate */
  const col = new THREE.InstancedMesh(tonda(1.5, 11, 1.1, 0.09, 3), M.muro, 2 * 11), m = new THREE.Matrix4(); let k = 0; for (let i = 0; i < 11; i++) for (const d of [-1, 1]) col.setMatrixAt(k++, m.makeTranslation(d * 5.4, 3.5, Zf + 3.5 + i * 4.6)); g.add(col);
  for (const d of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(L, 11).rotateY(-d * PI / 2), M.muro); w.position.set(d * 6.1, 3.5, Zf + L / 2); g.add(w); } const so = new THREE.Mesh(new THREE.PlaneGeometry(14, L).rotateX(PI / 2), M.muro); so.position.set(0, 8, Zf + L / 2); g.add(so);
  return { g, Zf };
}
