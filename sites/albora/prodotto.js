// La lampada: base a disco, stelo ad arco, paralume a cupola con diffusore, anello di led, cordicella con pallina.
import * as THREE from 'three';
import { tornio, tonda, tubo, mesh, gruppo } from './_shared/engine/prodotto/forme.js';
const { PI, sin, cos } = Math;
export function creaLampada(M, tel) {
  const g = new THREE.Group(), seg = tel ? 80 : 160;
  /* base */
  g.add(mesh(tornio([[0, 0], [0.62, 0, 0.02], [0.66, 0.03, 0.03], [0.66, 0.11, 0.05], [0.2, 0.135, 0.1], [0.1, 0.24, 0.06], [0.068, 0.3]], seg), M.pelle));
  /* stelo: sale dritto e curva a pastorale */
  const pt = [[0, 0.2, 0], [0, 0.8, 0], [0, 1.5, 0], [0.02, 2.05, 0], [0.18, 2.5, 0], [0.52, 2.72, 0], [0.86, 2.64, 0], [1.02, 2.44, 0]]; g.add(mesh(tubo(pt, (v) => 0.062 - v * 0.012, 240, 32), M.pelle));
  /* testa: tutto quello che sta sotto lo stelo, si apre lungo il suo asse */
  const testa = new THREE.Group(); testa.position.set(1.035, 2.42, 0); testa.rotation.z = 0.1; g.add(testa);
  const cupola = mesh(tornio([[0.745, -0.62], [0.775, -0.62, 0.012], [0.775, -0.58, 0.04], [0.68, -0.2, 0.34], [0.3, 0.02, 0.2], [0.1, 0.05, 0.04], [0.085, 0.14, 0.02], [0, 0.14]], seg), M.pelle), dentro = mesh(tornio([[0.745, -0.62], [0.735, -0.58, 0.04], [0.64, -0.23, 0.32], [0.29, -0.02, 0.2], [0, -0.02]].reverse(), seg), M.bianco); const guscio = gruppo(cupola, dentro);
  /* dissipatore ad alette */
  const diss = new THREE.Group(); diss.add(mesh(tornio([[0, -0.2], [0.33, -0.2, 0.012], [0.33, -0.16, 0.012], [0.15, -0.16, 0.02], [0.15, -0.04, 0.01], [0, -0.04]], 128), M.alu)); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, l = mesh(tonda(0.17, 0.1, 0.009, 0.004, 1), M.alu, cos(a) * 0.235, -0.11, -sin(a) * 0.235); l.rotation.y = a; diss.add(l); }
  /* anello di led: piastra e 24 punti */
  const led = new THREE.Group(); led.add(mesh(tornio([[0.24, -0.245], [0.5, -0.245, 0.006], [0.5, -0.215, 0.006], [0.24, -0.215], [0.24, -0.245]], 128), M.piastra)); const pu = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, b = new THREE.Group(); b.position.set(cos(a) * 0.4, -0.25, -sin(a) * 0.4); b.rotation.y = a; b.add(mesh(tonda(0.056, 0.016, 0.056, 0.005, 2), M.bianco, 0, 0, 0, false), mesh(tonda(0.04, 0.012, 0.04, 0.005, 2), M.led, 0, -0.008, 0, false)); led.add(b); pu.push(b); }
  for (const a of [0.4, 2.5, 4.6]) { const v = mesh(tornio([[0, -0.262], [0.02, -0.262, 0.004], [0.02, -0.244], [0, -0.244]], 24), M.ottone, cos(a) * 0.29, 0, sin(a) * 0.29); led.add(v); }
  /* diffusore */
  const diff = gruppo(mesh(tornio([[0, -0.61], [0.45, -0.605, 0.3], [0.715, -0.55, 0.04], [0.71, -0.52, 0.01], [0.44, -0.565, 0.3], [0, -0.572]], seg), M.diff, 0, 0, 0, false)); const ghiera = gruppo(mesh(tornio([[0.7, -0.6], [0.738, -0.6, 0.008], [0.738, -0.54, 0.008], [0.7, -0.54], [0.7, -0.6]], seg), M.ottone));
  testa.add(guscio, diss, led, diff, ghiera);
  /* cordicella: catena di perline appesa sotto la testa */
  const corda = new THREE.Group(); corda.position.set(-0.5, -0.56, 0.42); const n = 19, sf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0145, 16, 12), M.ottone, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) sf.setMatrixAt(i, m4.makeTranslation(0, -i * 0.034, 0)); sf.castShadow = true; const palla = mesh(new THREE.SphereGeometry(0.066, 40, 30), M.pelle, 0, -n * 0.034 - 0.045, 0); corda.add(sf, palla); testa.add(corda);
  return { g, testa, guscio, diss, led, diff, ghiera, corda, palla };
}
