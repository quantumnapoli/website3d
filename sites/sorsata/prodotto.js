// La borraccia: asse Y, base a -1.55. Ogni guscio ha spessore vero, così lo spicchio aperto mostra la doppia parete.
import * as THREE from 'three';
import { raccorda, tornio, tela, tonda, tubo, mesh, gruppo } from './_shared/engine/prodotto/forme.js';
const { PI, sin, cos } = Math;
const FUORI = [[0, -1.5], [0.47, -1.5, 0.05], [0.53, -1.4, 0.05], [0.53, 0.62, 0.26], [0.36, 1.02, 0.16], [0.345, 1.16]], DENTRO = [[0.335, 1.16], [0.335, 1.02, 0.14], [0.465, 0.58, 0.26], [0.465, -1.32, 0.12], [0, -1.36]];
const E = (p, d) => p.map(([x, y, r], i) => [Math.max(0, x + (x > 0 ? d : 0)), y - (i === 0 || i === p.length - 1 ? 0 : d * 0.6), r]);
export function creaBorraccia(M, tel) {
  const g = new THREE.Group(), Z = {}, seg = tel ? 96 : 192, pezzo = (n, ...m) => { const o = gruppo(...m); Z[n] = o; g.add(o); return o; };
  const est = tornio(FUORI, seg), p = est.attributes.position, uv = est.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i)); /* v = quota: serve all'incisione */
  /* corpo: strato colorato, strato interno, camera interna */
  const c1 = mesh(est, M.corpo), c2 = mesh(tornio(E(FUORI, -0.022).reverse(), seg), M.acciaioT), c3 = mesh(tornio(E(DENTRO, 0.018).reverse(), seg), M.acciaioT), c4 = mesh(tornio(DENTRO, seg), M.acciaioT);
  pezzo('corpo', c1, c2, c3, c4);
  /* facce del taglio: sezione piena delle due pareti */
  const pf = (a, b) => { const A = raccorda(a), B = raccorda(b), s = new THREE.Shape(); A.forEach((v, i) => (i ? s.lineTo(v.x, v.y) : s.moveTo(v.x, v.y))); B.forEach((v) => s.lineTo(v.x, v.y)); s.closePath(); return new THREE.ShapeGeometry(s); };
  const f1 = pf(FUORI, E(FUORI, -0.022).reverse()), f2 = pf(E(DENTRO, 0.018).reverse(), DENTRO), facce = [-1, 1].map((d) => { const o = gruppo(new THREE.Mesh(f1, M.taglio), new THREE.Mesh(f2, M.taglio)); o.userData.d = d; Z.corpo.add(o); return o; });
  /* filetto e collo */
  const fil = []; for (let i = 0; i <= 90; i++) { const t = i / 90 * 2 * PI * 1.7; fil.push([cos(t) * 0.352, 1.035 + i / 90 * 0.09, sin(t) * 0.352]); } Z.corpo.add(mesh(tubo(fil, 0.0105, 260, 8), M.acciaio), mesh(tornio([[0.345, 1.15], [0.352, 1.165, 0.006], [0.338, 1.172, 0.006], [0.333, 1.15]], seg), M.acciaio));
  /* acqua e ghiaccio */
  const ac = mesh(tornio([[0, -1.33], [0.43, -1.3, 0.1], [0.445, 0.36], [0, 0.36]], 96), M.acqua, 0, 0, 0, false); ac.renderOrder = 3; const gh = []; for (const [x, y, z, a] of [[-0.14, 0.3, 0.16, 0.4], [0.17, 0.22, 0.1, 1.1], [0.02, 0.02, 0.2, 2], [-0.2, -0.02, -0.02, 0.8], [0.19, -0.1, -0.05, 2.6], [-0.05, 0.33, -0.2, 1.7]]) { const c = mesh(tonda(0.25, 0.25, 0.25, 0.045, 4), M.ghiaccio, x, y, z, false); c.rotation.set(a, a * 1.7, a * 0.6); c.renderOrder = 2; gh.push(c); } const liquido = pezzo('liquido', ac, ...gh);
  /* fondo in gomma, anello, beccuccio, tappo con manico */
  pezzo('fondo', mesh(tornio([[0, -1.575], [0.45, -1.575, 0.02], [0.548, -1.54, 0.05], [0.548, -1.24, 0.012], [0.532, -1.24, 0.006], [0.532, -1.4], [0.46, -1.505], [0, -1.505]], seg), M.gomma));
  pezzo('anello', mesh(tornio([[0.34, 1.17], [0.372, 1.17, 0.012], [0.372, 1.205, 0.012], [0.34, 1.205]], 96), M.gomma), mesh(tornio([[0.34, 1.205], [0.335, 1.17]], 96), M.gomma));
  pezzo('beccuccio', mesh(tornio([[0.3, 1.1], [0.325, 1.1, 0.01], [0.325, 1.21, 0.01], [0.372, 1.215, 0.01], [0.372, 1.262, 0.012], [0.2, 1.3, 0.05], [0.15, 1.4, 0.03], [0.128, 1.4, 0.008], [0.128, 1.1]], 128), M.bianco));
  const co = []; for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI, r = mesh(tonda(0.026, 0.22, 0.022, 0.009, 2), M.tappo, sin(a) * 0.396, 1.34, cos(a) * 0.396); r.rotation.y = a; co.push(r); }
  pezzo('tappo', mesh(tornio([[0.385, 1.195], [0.396, 1.195, 0.008], [0.396, 1.49, 0.06], [0.33, 1.53, 0.05], [0, 1.535]], seg), M.tappo), mesh(tornio([[0.385, 1.2], [0.382, 1.45], [0, 1.45]].reverse(), 96), M.tappo), ...co, mesh(tornio([[0.3, 1.525], [0.3, 1.541, 0.005], [0, 1.543]], 96), M.acciaio), mesh(tubo([[-0.39, 1.36, 0], [-0.43, 1.52, 0], [-0.36, 1.76, 0], [-0.17, 1.88, 0], [0, 1.9, 0], [0.17, 1.88, 0], [0.36, 1.76, 0], [0.43, 1.52, 0], [0.39, 1.36, 0]], (v) => 0.05 + 0.012 * sin(v * PI), 140, 24), M.tappo));
  for (const d of [-1, 1]) { const v = mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 32), M.acciaio, d * 0.42, 1.36, 0); v.rotation.z = PI / 2; Z.tappo.add(v); }
  return { g, Z, facce, liquido };
}
/* incisione: la scritta scopre l'acciaio sotto il colore */
export function incisione() { const t = tela(2048, () => {}), x = t.image.getContext('2d'); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return { t, scrivi(s) { x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048); if (s) { x.save(); x.translate(1024, 1024); x.rotate(-PI / 2); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let c = 430; x.font = `600 ${c}px Lexend, sans-serif`; const w = x.measureText(s).width; if (w > 1640) c *= 1640 / w; x.font = `600 ${c}px Lexend, sans-serif`; x.fillText(s, 0, 0); x.restore(); } t.needsUpdate = true; } }; }
