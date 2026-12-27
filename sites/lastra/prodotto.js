// Il telefono e il tunnel: tutto generato. Il retro guarda +Z, lo schermo -Z. Ogni pezzo è cotto nello spazio del telefono,
// così la lama di luce taglia tutto alla stessa quota Y.
import * as THREE from 'three';
import { tornio, tela, caso, lastra, rett, tonda, tubo, mesh, gruppo, grana } from './_shared/engine/prodotto/forme.js';
const { PI, sin, cos } = Math;
export const L = 1.52, A = 3.18, D = 0.17, OCCHIO = [-0.4, 1.17];

const piste = () => { const t = tela(1024, (x, n) => { const R = caso(41); x.fillStyle = '#0b1322'; x.fillRect(0, 0, n, n); x.lineCap = 'round'; x.lineJoin = 'round'; for (let i = 0; i < 260; i++) { let a = R() * n, b = R() * n, d = Math.floor(R() * 8); x.strokeStyle = i % 5 ? '#1d3358' : '#2f5288'; x.lineWidth = 2 + R() * 4; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 5; k++) { const l = 16 + R() * 80; a += cos(d * PI / 4) * l; b += sin(d * PI / 4) * l; x.lineTo(a, b); d += R() > 0.5 ? 1 : -1; } x.stroke(); x.fillStyle = '#d9a24a'; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export function creaTelefono(M, tel) {
  const g = new THREE.Group(), pezzi = [], cs = tel ? 24 : 40;
  const via = (o, tipo) => { o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.clone().applyMatrix4(m.matrixWorld), n = new THREE.Mesh(q, m.material); n.castShadow = m.castShadow; n.receiveShadow = true; n.userData.tipo = tipo; g.add(n); pezzi.push(n); }); };
  /* telaio: anello di alluminio con le fughe delle antenne */
  const buco = rett(L - 0.1, A - 0.1, 0.23, THREE.Path); via(mesh(lastra(L, A, D, 0.27, 0.045, [buco], cs), M.telaio), 'guscio');
  for (const [x, y, r] of [[-0.42, A / 2, 0], [0.42, -A / 2, 0], [L / 2, 1.18, 1], [-L / 2, -1.18, 1]]) { const f = mesh(tonda(r ? 0.012 : 0.022, r ? 0.022 : 0.012, D * 0.98, 0.003, 2), M.fuga, x * 0.9975, y * 0.9985, 0, false); via(f, 'x'); }
  /* tasti */
  for (const [x, y, h] of [[L / 2 + 0.006, 0.52, 0.34], [-L / 2 - 0.006, 0.72, 0.22], [-L / 2 - 0.006, 0.42, 0.22], [-L / 2 - 0.006, 1.02, 0.12]]) via(mesh(tonda(0.03, h, 0.062, 0.014, 5), M.telaio, x, y, 0), 'guscio');
  /* retro in vetro e isola delle fotocamere */
  const v = mesh(lastra(L - 0.085, A - 0.085, 0.03, 0.235, 0.012, [], cs), M.retro, 0, 0, D / 2 - 0.004); via(v, 'guscio');
  via(mesh(lastra(0.74, 0.74, 0.07, 0.2, 0.026, [], cs), M.isola, -0.33, A / 2 - 0.47, D / 2 + 0.03), 'guscio');
  const occhio = (x, y, r) => { const o = gruppo(
    mesh(tornio([[r * 0.82, 0], [r, 0, 0.004], [r, 0.075, 0.018], [r * 0.86, 0.085, 0.012], [r * 0.82, 0.05]], 96), M.cornice),
    mesh(tornio([[0, 0.012], [r * 0.24, 0.014], [r * 0.26, 0.024, 0.003], [r * 0.4, 0.026, 0.004], [r * 0.43, 0.036, 0.003], [r * 0.6, 0.038, 0.004], [r * 0.63, 0.05, 0.003], [r * 0.83, 0.052]], 96), M.buio, 0, 0, 0, false),
    mesh(new THREE.SphereGeometry(r * 0.62, 48, 24, 0, 2 * PI, 0, 0.5).translate(0, -r * 0.62 + 0.036, 0), M.lente, 0, 0, 0, false),
    mesh(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.006, 96), M.vetro, 0, 0.064, 0, false)); o.rotation.x = PI / 2; o.position.set(x, y, D / 2 + 0.062); via(o, 'occhio'); };
  occhio(OCCHIO[0] - 0.09, OCCHIO[1] + 0.15 - 0.01, 0.165); occhio(OCCHIO[0] + 0.24, OCCHIO[1] - 0.19, 0.165);
  const fl = mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 40), M.flash, -0.14, 1.33, D / 2 + 0.068); fl.rotation.x = PI / 2; via(fl, 'x'); const mi = mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 20), M.buio, -0.52, 0.96, D / 2 + 0.066); mi.rotation.x = PI / 2; via(mi, 'x');
  /* schermo */
  via(mesh(lastra(L - 0.075, A - 0.075, 0.022, 0.24, 0.01, [], cs), M.cornicione, 0, 0, -D / 2 + 0.002), 'guscio');
  const sg = new THREE.ShapeGeometry(rett(L - 0.15, A - 0.15, 0.2), cs), p = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / (L - 0.15), p.getY(i) / (A - 0.15) + 0.5);
  const sc = new THREE.Mesh(sg, M.schermo); sc.rotation.y = PI; for (let i = 0; i < p.count; i++) uv.setX(i, p.getX(i) / (L - 0.15) + 0.5); sc.position.z = -D / 2 - 0.0125; g.add(sc);
  const cop = new THREE.Mesh(new THREE.ShapeGeometry(rett(L - 0.12, A - 0.12, 0.21), cs), M.vetroS); cop.rotation.y = PI; cop.position.z = -D / 2 - 0.014; g.add(cop);
  /* interni: si vedono solo come disegno di luce */
  const I = new THREE.Group(), R = caso(17), z0 = 0.01, box = (x, y, w, h, d, r = 0.01) => { I.add(mesh(lastra(w, h, d, Math.min(r, w / 2.1, h / 2.1), 0, [], 6), M.nulla, x, y, z0)); };
  box(-0.02, -0.34, 0.98, 1.5, 0.09, 0.06); box(-0.02, -0.34, 0.9, 1.42, 0.092, 0.05); box(0.3, 1.0, 0.62, 0.92, 0.02, 0.05); box(0.3, 0.78, 0.36, 0.36, 0.05, 0.03); box(0.3, 1.22, 0.3, 0.24, 0.045, 0.02); box(0.52, 1.02, 0.12, 0.3, 0.04, 0.01); box(-0.44, -1.32, 0.42, 0.26, 0.08, 0.04); box(0.4, -1.32, 0.5, 0.26, 0.08, 0.05); box(0, -1.4, 0.24, 0.1, 0.07, 0.03); box(0.62, -0.3, 0.12, 1.3, 0.03, 0.03);
  for (let i = 0; i < 70; i++) box(0.02 + R() * 0.56, 0.58 + R() * 0.84, 0.02 + R() * 0.05, 0.02 + R() * 0.05, 0.03, 0.002);
  for (let i = 0; i < 7; i++) { const t = mesh(new THREE.TorusGeometry(0.42 - i * 0.03, 0.004, 4, 72), M.nulla, -0.02, -0.2, 0.06); I.add(t); }
  for (const [x, y] of [[-0.6, 1.4], [0.62, 1.42], [-0.6, -1.12], [0.62, -1.12], [-0.62, 0.55], [0.62, 0.5]]) { const c = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), M.nulla, x, y, 0.02); c.rotation.x = PI / 2; I.add(c); }
  I.updateMatrixWorld(true); const interni = []; I.traverse((m) => { if (m.isMesh) interni.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); });
  /* disegno: spigoli veri di tutti i pezzi, in un solo oggetto */
  const pos = [], forza = []; const linee = (geo, f, ang) => { const e = new THREE.EdgesGeometry(geo, ang), a = e.attributes.position.array; for (let i = 0; i < a.length; i++) pos.push(a[i]); for (let i = 0; i < a.length / 3; i++) forza.push(f); e.dispose(); };
  for (const m of pezzi) linee(m.geometry, m.userData.tipo === 'occhio' ? 0.45 : 0.9, m.userData.tipo === 'occhio' ? 24 : 14); for (const q of interni) linee(q, 0.95, 30);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('f', new THREE.Float32BufferAttribute(forza, 1)); const dis = new THREE.LineSegments(lg, M.linee); dis.renderOrder = 6; g.add(dis);
  const ombre = new THREE.Group(); for (const m of pezzi) if (m.userData.tipo !== 'x') { const s = new THREE.Mesh(m.geometry, M.spettro); s.renderOrder = 5; ombre.add(s); } g.add(ombre);
  return { g, pezzi, schermo: sc, vetro: cop, dis, ombre };
}

/* tunnel: quadri di luce in fila dietro l'obiettivo, impulsi che corrono, in fondo il processore */
export function creaTunnel(M, tel) {
  const g = new THREE.Group(), N = tel ? 34 : 52, R = caso(99), F = 15, lato = (z) => 0.13 + 1.35 * (1 - Math.exp(-z * 0.55));
  const pos = [], q = [], seg = (a, b, k) => { pos.push(...a, ...b); q.push(k, k); };
  const quadro = (s, z, rot, k, r = 0.12) => { const pt = rett(s * 2, s * 2, s * r).getPoints(5); for (let i = 0; i < pt.length; i++) { const a = pt[i], b = pt[(i + 1) % pt.length], c = cos(rot), d = sin(rot); seg([a.x * c - a.y * d, a.x * d + a.y * c, -z], [b.x * c - b.y * d, b.x * d + b.y * c, -z], k); } };
  for (let i = 0; i < N; i++) { const z = Math.pow(i / N, 1.25) * F, s = lato(z); quadro(s, z, 0, i % 4 ? 0.55 : 1.25); if (i % 4 === 0) { quadro(s * 0.94, z, 0, 0.7); quadro(s * 1.04, z + 0.05, 0, 0.5); } if (i % 6 === 3) quadro(s * 0.8, z, PI / 4, 0.28, 0.02); }
  /* tracce sulle quattro pareti, a 45 gradi come sulle schede */
  for (let i = 0; i < (tel ? 260 : 460); i++) { let z = R() * F, u = (R() * 2 - 1) * 0.96; const w = Math.floor(R() * 4), P = (u, z) => { const s = lato(z) * 1.0, a = [[u * s, s], [s, u * s], [u * s, -s], [-s, u * s]][w]; return [a[0], a[1], -z]; }; const k = 0.18 + R() * 0.5; for (let j = 0; j < 5; j++) { const l = 0.15 + R() * 0.7, o = R() > 0.55 ? (R() > 0.5 ? 1 : -1) * l * 0.16 : 0, z1 = Math.min(F, z + l), u1 = Math.max(-0.97, Math.min(0.97, u + o)); seg(P(u, z), P(u1, z1), k); z = z1; u = u1; } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('f', new THREE.Float32BufferAttribute(q, 1)); const l = new THREE.LineSegments(lg, M.tunnel); g.add(l); l.frustumCulled = false;
  /* quadri pieni ogni tanto: danno spessore alla corsa */
  for (let i = 0; i < 9; i++) { const z = 0.9 + i * 1.6, s = lato(z); const m = new THREE.Mesh(lastra(s * 2.02, s * 2.02, 0.05, s * 0.13, 0.008, [rett(s * 1.86, s * 1.86, s * 0.1, THREE.Path)], 8), M.quadro); m.position.z = -z; g.add(m); }
  /* processore */
  const c = new THREE.Group(); c.position.z = -F - 0.4; const pc = piste();
  c.add(mesh(lastra(3.6, 3.6, 0.08, 0.1, 0.01), new THREE.MeshPhysicalMaterial({ map: pc, roughness: 0.45, clearcoat: 0.6 }), 0, 0, -0.1), mesh(lastra(1.5, 1.5, 0.07, 0.06, 0.02), M.oro, 0, 0, 0), mesh(lastra(1.26, 1.26, 0.12, 0.05, 0.02), M.chip, 0, 0, 0.03)); pc.repeat.set(0.28, 0.28); pc.offset.set(0.5, 0.5);
  const pin = new THREE.InstancedMesh(tonda(0.028, 0.16, 0.03, 0.008, 2), M.oro, 96), O = new THREE.Object3D(); for (let i = 0; i < 96; i++) { const l4 = Math.floor(i / 24), u = (i % 24 - 11.5) * 0.058; O.position.set(...[[u, 0.82], [0.82, u], [u, -0.82], [-0.82, u]][l4], -0.02); O.rotation.z = l4 % 2 ? PI / 2 : 0; O.updateMatrix(); pin.setMatrixAt(i, O.matrix); } c.add(pin);
  const cuore = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), M.cuore); cuore.position.z = 0.094; c.add(cuore); g.add(c);
  return { g, chip: c, F };
}
export { grana };
