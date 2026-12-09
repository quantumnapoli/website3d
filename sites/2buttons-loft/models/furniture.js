// Arredo clay del loft. Ogni funzione restituisce un THREE.Group con l'origine a terra.
// Forme morbide: profili di rotazione, estrusioni con bisello, scatole arrotondate ad alta risoluzione.
import * as THREE from 'three';
import { rbox, lathe, rcyl, rrect, extrude, tube, sph, cyl, torus, capsule, mk, group, rng, canvasTex, DETAIL } from '../clay.js';

/* ---------------- scrivania con cassettiera rossa ---------------- */
export function desk(M, { w = 2.3, d = 0.78, h = 0.76 } = {}) {
  const g = new THREE.Group();
  mk(rbox(w, 0.05, d, 0.022, 5), M.white, { parent: g, pos: [0, h - 0.025, 0] });
  // fianco scuro a sinistra, cassettiera rossa a destra
  mk(rbox(0.06, h - 0.05, d - 0.06, 0.02, 4), M.black, { parent: g, pos: [-w / 2 + 0.06, (h - 0.05) / 2, 0] });
  const cw = 0.5;
  mk(rbox(cw, h - 0.05, d - 0.06, 0.025, 4), M.black, { parent: g, pos: [w / 2 - cw / 2 - 0.03, (h - 0.05) / 2, 0] });
  for (let i = 0; i < 3; i++) {
    const y = 0.13 + i * 0.22;
    mk(rbox(cw - 0.05, 0.19, 0.04, 0.03, 5), M.red, { parent: g, pos: [w / 2 - cw / 2 - 0.03, y, d / 2 - 0.035] });
    mk(rbox(0.16, 0.018, 0.03, 0.009, 3), M.black, { parent: g, pos: [w / 2 - cw / 2 - 0.03, y + 0.055, d / 2 - 0.005] });
  }
  mk(rbox(w - cw - 0.12, 0.42, 0.03, 0.012, 3), M.black, { parent: g, pos: [-cw / 2 + 0.02, h - 0.27, -d / 2 + 0.06] }); // pannello di fondo
  return g;
}

/* ---------------- monitor con cornice sottile e piede ---------------- */
export function monitor(M, { w = 0.68, h = 0.4 } = {}) {
  const g = new THREE.Group();
  const head = group(g, [0, 0.12 + h / 2 + 0.04, 0]);
  mk(rbox(w + 0.03, h + 0.03, 0.035, 0.012, 4), M.black, { parent: head });
  mk(rbox(w * 0.45, h * 0.5, 0.05, 0.03, 4), M.black, { parent: head, pos: [0, 0, -0.035] });
  const screen = mk(new THREE.PlaneGeometry(w, h), M.screenOff, { parent: head, pos: [0, 0, 0.0185], cast: false, dynamic: true });
  mk(cyl(0.018, 0.022, 0.2, 16), M.steel, { parent: g, pos: [0, 0.12, -0.05] });
  mk(lathe([[0, 0], [0.11, 0], [0.12, 0.008], [0.1, 0.018], [0, 0.02]], 32), M.steel, { parent: g, pos: [0, 0, -0.05], scale: [1.2, 1, 0.8] });
  g.userData.screen = screen;
  return g;
}

/* ---------------- tastiera con tasti veri (istanziati) e mouse ---------------- */
export function keyboard(M) {
  const g = new THREE.Group();
  mk(rbox(0.46, 0.022, 0.15, 0.008, 3), M.black, { parent: g, pos: [0, 0.011, 0] });
  const key = rbox(0.022, 0.012, 0.022, 0.005, 2);
  const rows = 5, cols = 16;
  const keys = new THREE.InstancedMesh(key, M.keycap, rows * cols);
  const mtx = new THREE.Matrix4();
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let w = 1;
    if (r === 4 && c >= 5 && c <= 10) { if (c !== 5) continue; w = 6.2; }
    mtx.makeScale(w, 1, 1).setPosition(-0.205 + c * 0.0273 + (w - 1) * 0.0137, 0.026, -0.055 + r * 0.0273);
    keys.setMatrixAt(n++, mtx);
  }
  keys.count = n; keys.castShadow = true; keys.receiveShadow = true;
  g.add(keys);
  const mouse = mk(sph(0.032, 24, 16), M.black, { parent: g, pos: [0.33, 0.012, 0.02], scale: [0.85, 0.5, 1.25] });
  mouse.geometry = mouse.geometry.clone();
  return g;
}

/* ---------------- tazza con i due punti del brand ---------------- */
export function mug(M, { color = M.black } = {}) {
  const g = new THREE.Group();
  mk(lathe([[0, 0], [0.04, 0], [0.043, 0.006], [0.045, 0.1], [0.04, 0.1], [0.038, 0.012], [0, 0.012]], 32), color, { parent: g });
  mk(torus(0.026, 0.008, 10, 24, Math.PI), color, { parent: g, pos: [0.045, 0.05, 0], rot: [0, 0, -Math.PI / 2] });
  mk(cyl(0.039, 0.039, 0.004, 24), M.coffee, { parent: g, pos: [0, 0.088, 0], cast: false });
  for (const [x, m] of [[-0.012, M.red], [0.014, M.blueBtn]]) mk(sph(0.0095, 14, 10), m, { parent: g, pos: [x, 0.055, 0.042], scale: [1, 1, 0.35] });
  return g;
}

/* ---------------- portapenne ---------------- */
export function pencilCup(M) {
  const g = new THREE.Group();
  mk(lathe([[0, 0], [0.036, 0], [0.038, 0.09], [0.034, 0.09], [0.032, 0.01], [0, 0.01]], 28), M.black, { parent: g });
  const cols = [M.red, M.yellow, M.blueBtn, M.white, M.red];
  cols.forEach((m, i) => {
    const a = i * 1.3;
    const p = mk(cyl(0.005, 0.005, 0.16, 8), m, { parent: g, pos: [Math.cos(a) * 0.015, 0.1, Math.sin(a) * 0.015], rot: [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18] });
    mk(new THREE.ConeGeometry(0.005, 0.016, 8), M.wood, { parent: p, pos: [0, 0.088, 0] });
  });
  return g;
}

/* ---------------- lampada da scrivania articolata (rossa) ---------------- */
export function deskLamp(M) {
  const g = new THREE.Group();
  mk(rcyl(0.085, 0.03, 0.012, 36), M.red, { parent: g });
  const a1 = group(g, [0, 0.03, 0], [0, 0, 0.35]);
  mk(cyl(0.011, 0.011, 0.36, 12), M.red, { parent: a1, pos: [0, 0.18, 0] });
  mk(sph(0.02, 16, 12), M.red, { parent: a1 });
  const a2 = group(a1, [0, 0.36, 0], [0, 0, -1.25]);
  mk(sph(0.02, 16, 12), M.red, { parent: a2 });
  mk(cyl(0.01, 0.01, 0.3, 12), M.red, { parent: a2, pos: [0, 0.15, 0] });
  const head = group(a2, [0, 0.3, 0], [0, 0, -1.2]);
  mk(lathe([[0.02, 0.05], [0.035, 0.03], [0.07, -0.04], [0.095, -0.09], [0.088, -0.09], [0.064, -0.04], [0.028, 0.03], [0.015, 0.05]], 36), M.red, { parent: head });
  const bulb = mk(sph(0.03, 16, 12), M.bulb, { parent: head, pos: [0, -0.055, 0], cast: false });
  g.userData.bulb = bulb; g.userData.head = head;
  return g;
}

/* ---------------- sedia da ufficio bianca e rossa ---------------- */
// fascia curva vista dall'alto (lo schienale avvolge chi siede), estrusa in altezza
function arcBand(R, T, A, h, bevel = 0.02) {
  const sh = new THREE.Shape();
  const yc = -R, n = 18;
  for (let i = 0; i <= n; i++) { const f = -A + (i / n) * 2 * A; const x = Math.sin(f) * R, y = yc + Math.cos(f) * R; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const f = -A + (i / n) * 2 * A; sh.lineTo(Math.sin(f) * (R - T), yc + Math.cos(f) * (R - T)); }
  sh.closePath();
  const g = extrude(sh, h, { bevel, bevelSeg: 4, curveSeg: 4 });
  g.rotateX(-Math.PI / 2); // la profondità dell'estrusione diventa l'altezza; il dorso guarda -z
  return g;
}
export function officeChair(M) {
  const g = new THREE.Group();
  // base a cinque razze che scendono verso le ruote doppie
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.31;
    const arm = group(g, [0, 0, 0], [0, a, 0]);
    mk(rbox(0.046, 0.03, 0.31, 0.013, 3), M.white, { parent: arm, pos: [0, 0.088, 0.165], rot: [0.13, 0, 0] });
    mk(cyl(0.011, 0.011, 0.045, 10), M.steel, { parent: arm, pos: [0, 0.058, 0.305] });
    for (const sd of [-1, 1]) mk(cyl(0.029, 0.029, 0.018, 20), M.black, { parent: arm, pos: [sd * 0.014, 0.029, 0.305], rot: [0, 0, Math.PI / 2] });
  }
  mk(rcyl(0.06, 0.05, 0.015, 24), M.white, { parent: g, pos: [0, 0.085, 0] });
  // pistone a gas: fodero nero e stelo cromato, meccanismo sotto la seduta
  mk(cyl(0.03, 0.034, 0.15, 18), M.black, { parent: g, pos: [0, 0.2, 0] });
  mk(cyl(0.02, 0.02, 0.16, 16), M.chrome, { parent: g, pos: [0, 0.33, 0] });
  mk(rbox(0.2, 0.045, 0.26, 0.02, 3), M.black, { parent: g, pos: [0, 0.412, -0.01] });
  mk(cyl(0.008, 0.008, 0.16, 8), M.black, { parent: g, pos: [0.16, 0.41, 0.04], rot: [0, 0, Math.PI / 2] }); // leva
  // seduta: guscio bianco e cuscino rosso con il bordo davanti che scende
  mk(rbox(0.5, 0.034, 0.5, 0.017, 5), M.white, { parent: g, pos: [0, 0.447, 0] });
  mk(rbox(0.468, 0.075, 0.468, 0.036, 8), M.red, { parent: g, pos: [0, 0.492, 0.004] });
  mk(cyl(0.036, 0.036, 0.44, 20), M.red, { parent: g, pos: [0, 0.482, 0.218], rot: [0, 0, Math.PI / 2] });
  // schienale curvo: guscio bianco, imbottitura rossa, supporto lombare
  const back = group(g, [0, 0.86, -0.25], [-0.1, 0, 0]);
  mk(arcBand(0.4, 0.04, 0.6, 0.52, 0.018), M.white, { parent: back });
  mk(arcBand(0.352, 0.03, 0.5, 0.43, 0.015), M.red, { parent: back, pos: [0, 0.005, 0] });
  mk(tube([[0, 0.42, -0.08], [0, 0.44, -0.3], [0, 0.6, -0.325], [0, 0.82, -0.3]], 0.022, { seg: 28, radial: 10 }), M.white, { parent: g });
  // braccioli: montante curvo e poggiabraccio morbido
  for (const sd of [-1, 1]) {
    mk(tube([[sd * 0.2, 0.43, -0.02], [sd * 0.29, 0.45, -0.02], [sd * 0.3, 0.56, -0.02], [sd * 0.3, 0.665, -0.02]], 0.015, { seg: 24, radial: 10 }), M.black, { parent: g });
    mk(rbox(0.068, 0.03, 0.27, 0.014, 4), M.black, { parent: g, pos: [sd * 0.3, 0.682, 0.01] });
  }
  return g;
}

/* ---------------- poltrona imbottita (guscio estruso con bisello) ---------------- */
export function armchair(M, { cushion = false } = {}) {
  const g = new THREE.Group();
  // guscio a U visto dall'alto, estruso in altezza: braccioli e schienale in un pezzo morbido
  const W = 0.86, D = 0.8, T = 0.17;
  const s = new THREE.Shape();
  s.moveTo(-W / 2, D / 2 - 0.08);
  s.lineTo(-W / 2, -D / 2 + 0.2); s.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + 0.2, -D / 2);
  s.lineTo(W / 2 - 0.2, -D / 2); s.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + 0.2);
  s.lineTo(W / 2, D / 2 - 0.08); s.quadraticCurveTo(W / 2, D / 2, W / 2 - T / 2, D / 2);
  s.quadraticCurveTo(W / 2 - T, D / 2, W / 2 - T, D / 2 - 0.08);
  s.lineTo(W / 2 - T, -D / 2 + T + 0.08); s.quadraticCurveTo(W / 2 - T, -D / 2 + T, W / 2 - T - 0.1, -D / 2 + T);
  s.lineTo(-W / 2 + T + 0.1, -D / 2 + T); s.quadraticCurveTo(-W / 2 + T, -D / 2 + T, -W / 2 + T, -D / 2 + T + 0.08);
  s.lineTo(-W / 2 + T, D / 2 - 0.08); s.quadraticCurveTo(-W / 2 + T, D / 2, -W / 2 + T / 2, D / 2);
  s.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - 0.08);
  const shell = extrude(s, 0.5, { bevel: 0.06, bevelSeg: 8, curveSeg: 20 });
  shell.rotateX(-Math.PI / 2);
  // la U va aperta in avanti: girata di mezzo giro, la parte piena fa da schienale e i braccioli finiscono sul
  // davanti. Prima era al contrario e la parete davanti, alta come i braccioli, tagliava le cosce di chi si siede
  shell.rotateY(Math.PI);
  // lo schienale è più alto dei braccioli: si allungano i vertici posteriori
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const back = THREE.MathUtils.smoothstep(-z, D / 2 - 0.35, D / 2 - 0.05);
    if (y > 0) p.setY(i, y + back * 0.3);
  }
  shell.computeVertexNormals();
  mk(shell, M.cream, { parent: g, pos: [0, 0.42, 0] });
  // seduta e cuscino dello schienale
  mk(rbox(W - 2 * T + 0.02, 0.17, D - T - 0.02, 0.07, 7), M.cream, { parent: g, pos: [0, 0.31, 0.04] });
  mk(rbox(W - 2 * T - 0.02, 0.38, 0.14, 0.06, 7), M.cream, { parent: g, pos: [0, 0.6, -D / 2 + T + 0.04], rot: [-0.12, 0, 0] });
  mk(rbox(W - 0.02, 0.12, D - 0.02, 0.05, 6), M.cream, { parent: g, pos: [0, 0.22, 0] });
  if (cushion) mk(rbox(0.36, 0.3, 0.12, 0.06, 7), M.red, { parent: g, pos: [0.04, 0.55, -0.12], rot: [-0.3, 0.2, 0.1] });
  // gambe di legno affusolate
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    mk(lathe([[0, 0], [0.018, 0], [0.026, 0.16], [0, 0.16]], 16), M.wood, { parent: g, pos: [x * (W / 2 - 0.08), 0, z * (D / 2 - 0.08)], rot: [z * 0.12, 0, -x * 0.12] });
  }
  return g;
}

/* ---------------- tavolino rotondo nero ---------------- */
export function coffeeTable(M, { r = 0.42, h = 0.38 } = {}) {
  const g = new THREE.Group();
  mk(lathe([[0, 0], [r * 0.8, 0], [r * 0.82, 0.02], [r * 0.82, h - 0.06], [r, h - 0.04], [r + 0.012, h - 0.02], [r, h], [0, h]], 64), M.black, { parent: g });
  return g;
}

/* ---------------- lampada a globo ---------------- */
export function globeLamp(M, r = 0.13) {
  const g = new THREE.Group();
  mk(rcyl(0.06, 0.04, 0.012, 24), M.black, { parent: g });
  mk(cyl(0.012, 0.012, 0.06, 12), M.black, { parent: g, pos: [0, 0.05, 0] });
  const bulb = mk(sph(r, 40, 28), M.bulb, { parent: g, pos: [0, 0.07 + r, 0], cast: false, dynamic: true });
  g.userData.bulb = bulb;
  return g;
}

/* ---------------- libri, impilati o in fila ---------------- */
export function books(M, { n = 6, seed = 3, lean = 0, stack = false } = {}) {
  const g = new THREE.Group();
  const R = rng(seed);
  const pal = [M.red, M.white, M.black, M.red, M.white, M.bookGrey];
  let x = 0;
  for (let i = 0; i < n; i++) {
    const h = stack ? 0.035 + R() * 0.02 : 0.2 + R() * 0.07, t = stack ? 0.2 + R() * 0.05 : 0.035 + R() * 0.03, d = 0.15 + R() * 0.04;
    const m = pal[Math.floor(R() * pal.length)];
    if (stack) { mk(rbox(t, h, d, 0.008, 3), m, { parent: g, pos: [0, x + h / 2, 0], rot: [0, (R() - 0.5) * 0.3, 0] }); x += h; }
    else { mk(rbox(t, h, d, 0.008, 3), m, { parent: g, pos: [x + t / 2, h / 2, 0], rot: [0, 0, i === n - 1 ? lean : 0] }); x += t + 0.004; }
  }
  return g;
}

/* ---------------- cuffie sul loro supporto ---------------- */
export function headphones(M) {
  const g = new THREE.Group();
  mk(rcyl(0.05, 0.016, 0.008, 24), M.black, { parent: g });
  mk(cyl(0.007, 0.007, 0.2, 10), M.black, { parent: g, pos: [0, 0.1, 0] });
  const top = group(g, [0, 0.21, 0]);
  mk(torus(0.085, 0.012, 12, 40, Math.PI), M.white, { parent: top, pos: [0, -0.06, 0] });
  for (const s of [-1, 1]) {
    mk(rcyl(0.045, 0.035, 0.015, 28), M.white, { parent: top, pos: [s * 0.088, -0.09, 0], rot: [0, 0, s * Math.PI / 2] });
    mk(rcyl(0.04, 0.02, 0.012, 28), M.red, { parent: top, pos: [s * 0.068, -0.09, 0], rot: [0, 0, s * Math.PI / 2] });
  }
  return g;
}

/* ---------------- fotocamera ---------------- */
export function photoCamera(M, { big = false } = {}) {
  const g = new THREE.Group();
  const k = big ? 1.25 : 1;
  mk(rbox(0.13 * k, 0.085 * k, 0.07 * k, 0.014, 4), M.black, { parent: g, pos: [0, 0.0425 * k, 0] });
  mk(rbox(0.05 * k, 0.03 * k, 0.05 * k, 0.01, 3), M.black, { parent: g, pos: [0, 0.095 * k, 0] });
  mk(rbox(0.035 * k, 0.09 * k, 0.03 * k, 0.012, 3), M.blackMatte, { parent: g, pos: [0.05 * k, 0.045 * k, 0.03 * k] });
  const lens = group(g, [-0.01 * k, 0.045 * k, 0.035 * k], [Math.PI / 2, 0, 0]);
  mk(lathe([[0.03, 0], [0.034, 0.005], [0.034, 0.03], [0.031, 0.032], [0.031, 0.05], [0.034, 0.052], [0.034, 0.07], [0.026, 0.072], [0, 0.072]].map(([r, y]) => [r * k, y * k]), 32), M.blackMatte, { parent: lens });
  mk(cyl(0.022 * k, 0.022 * k, 0.002, 24), M.lensGlass, { parent: lens, pos: [0, 0.073 * k, 0], cast: false });
  mk(cyl(0.008 * k, 0.008 * k, 0.008, 12), M.red, { parent: g, pos: [0.04 * k, 0.09 * k, 0] });
  return g;
}

/* ---------------- telecamera professionale su treppiede ---------------- */
export function videoCamera(M) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = group(g, [0, 1.12, 0], [0, a, 0]);
    mk(cyl(0.014, 0.01, 1.2, 10), M.black, { parent: leg, pos: [0, -0.56, 0.2], rot: [0.36, 0, 0] });
  }
  mk(cyl(0.02, 0.02, 0.25, 12), M.black, { parent: g, pos: [0, 1.22, 0] });
  const head = group(g, [0, 1.38, 0], [0, 0, 0]);
  mk(rbox(0.22, 0.17, 0.42, 0.03, 5), M.black, { parent: head });
  mk(rbox(0.16, 0.05, 0.3, 0.02, 4), M.blackMatte, { parent: head, pos: [0, 0.11, -0.02] });
  mk(cyl(0.018, 0.018, 0.2, 10), M.black, { parent: head, pos: [0, 0.16, 0.05], rot: [Math.PI / 2, 0, 0] });
  const lens = group(head, [0, 0, 0.21], [Math.PI / 2, 0, 0]);
  mk(lathe([[0.06, 0], [0.064, 0.02], [0.064, 0.12], [0.075, 0.13], [0.075, 0.2], [0.06, 0.205], [0, 0.205]], 36), M.blackMatte, { parent: lens });
  mk(cyl(0.055, 0.055, 0.002, 28), M.lensGlass, { parent: lens, pos: [0, 0.206, 0], cast: false });
  mk(rbox(0.1, 0.07, 0.01, 0.006, 2), M.screenSmall, { parent: head, pos: [0.14, 0.04, -0.05], rot: [0, 0.7, 0], cast: false });
  mk(rbox(0.12, 0.02, 0.02, 0.008, 2), M.red, { parent: head, pos: [0, 0.03, -0.215] });
  return g;
}

/* ---------------- softbox su stativo ---------------- */
export function softbox(M) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = group(g, [0, 0.42, 0], [0, a, 0]);
    mk(cyl(0.011, 0.009, 0.5, 8), M.black, { parent: leg, pos: [0, -0.21, 0.13], rot: [0.55, 0, 0] });
  }
  mk(cyl(0.016, 0.016, 1.4, 10), M.black, { parent: g, pos: [0, 1.1, 0] });
  const head = group(g, [0, 1.82, 0], [0.15, 0, 0]);
  const box = new THREE.CylinderGeometry(0.06, 0.4, 0.38, 4, 1, true);
  box.rotateY(Math.PI / 4);
  mk(box, M.blackMatteDouble, { parent: head, pos: [0, 0, 0.19], rot: [Math.PI / 2, 0, 0] });
  mk(rbox(0.56, 0.56, 0.01, 0.01, 2), M.softbox, { parent: head, pos: [0, 0, 0.385], cast: false });
  return g;
}

/* ---------------- pianta in vaso: foglie curve istanziate ---------------- */
let LEAF = null;
function leafGeo() {
  if (LEAF) return LEAF;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.09, 0.08, 0.1, 0.25, 0, 0.36);
  s.bezierCurveTo(-0.1, 0.25, -0.09, 0.08, 0, 0);
  const g = new THREE.ShapeGeometry(s, DETAIL.k < 1 ? 6 : 14); // sul telefono metà dei triangoli: la sagoma resta
  // la foglia si incurva e si piega lungo la nervatura
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, -Math.pow(y / 0.36, 2) * 0.09 + Math.abs(x) * 0.35);
  }
  g.computeVertexNormals();
  LEAF = g;
  return g;
}
export function plant(M, { h = 1.1, potR = 0.2, potH = 0.42, leaves = 26, seed = 1, spread = 1, potMat = M.white, hanging = false } = {}) {
  const g = new THREE.Group();
  const R = rng(seed);
  if (!hanging) {
    mk(lathe([[0, 0], [potR * 0.78, 0], [potR * 0.82, 0.012], [potR, potH - 0.02], [potR + 0.012, potH], [potR - 0.012, potH + 0.006], [potR - 0.02, potH - 0.04], [0, potH - 0.04]], 48), potMat, { parent: g });
    mk(cyl(potR - 0.02, potR - 0.02, 0.01, 32), M.soil, { parent: g, pos: [0, potH - 0.035, 0], cast: false });
  }
  const leaf = leafGeo();
  const inst = new THREE.InstancedMesh(leaf, M.leafInst, leaves);
  const stems = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const base = hanging ? 0 : potH - 0.03;
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 * 2.39 + R() * 0.4;
    const t = i / leaves;
    let px, py, pz, rx, ry;
    if (hanging) {
      const len = 0.1 + R() * h;
      px = Math.cos(a) * 0.08; pz = Math.sin(a) * 0.08 + 0.04; py = -len;
      rx = 0.6 + R() * 0.6; ry = a;
      sc.setScalar(0.32 + R() * 0.1);
    } else {
      const rr = (0.03 + t * 0.2) * spread;
      px = Math.cos(a) * rr; pz = Math.sin(a) * rr; py = base + (h - 0.25) * (0.35 + 0.65 * Math.pow(R(), 0.7));
      rx = -(0.25 + t * 0.9) - R() * 0.2; ry = -a + Math.PI / 2;
      sc.setScalar((0.75 + R() * 0.5) * (h / 1.1));
      stems.push([[0, base, 0], [px * 0.5, (base + py) / 2, pz * 0.5], [px, py, pz]]);
    }
    e.set(rx, ry, (R() - 0.5) * 0.4, 'YXZ');
    m.compose(p.set(px, py, pz), q.setFromEuler(e), sc);
    inst.setMatrixAt(i, m);
    inst.setColorAt(i, new THREE.Color().copy(M.leaf.color).offsetHSL((R() - 0.5) * 0.05, (R() - 0.5) * 0.12, (R() - 0.3) * 0.14));
  }
  inst.castShadow = true; inst.receiveShadow = true;
  g.add(inst);
  if (hanging) {
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7;
      mk(tube([[0, 0, 0.04], [Math.cos(a) * 0.08, -h * 0.4, 0.06 + Math.sin(a) * 0.05], [Math.cos(a) * 0.1, -h * 0.9, 0.08]], 0.006, { seg: 24, radial: 6 }), M.stem, { parent: g, cast: false });
    }
  } else {
    for (const s of stems.filter((_, i) => i % 3 === 0)) mk(tube(s, 0.008, { seg: 12, radial: 6 }), M.stem, { parent: g, cast: false });
  }
  return g;
}

/* ---------------- mensola galleggiante ---------------- */
export function shelf(M, w = 2.4) {
  const g = new THREE.Group();
  mk(rbox(w, 0.05, 0.3, 0.02, 4), M.white, { parent: g });
  return g;
}

/* ---------------- sgabello ---------------- */
export function stool(M) {
  const g = new THREE.Group();
  mk(rcyl(0.17, 0.05, 0.02, 32), M.white, { parent: g, pos: [0, 0.6, 0] });
  mk(cyl(0.022, 0.022, 0.6, 12), M.chrome, { parent: g, pos: [0, 0.3, 0] });
  mk(torus(0.13, 0.01, 8, 32), M.chrome, { parent: g, pos: [0, 0.25, 0], rot: [Math.PI / 2, 0, 0] });
  mk(rcyl(0.18, 0.02, 0.01, 32), M.chrome, { parent: g });
  return g;
}

/* ---------------- faretto da binario ---------------- */
export function trackSpot(M) {
  const g = new THREE.Group();
  mk(cyl(0.012, 0.012, 0.12, 10), M.black, { parent: g, pos: [0, -0.06, 0] });
  const can = group(g, [0, -0.14, 0], [0.5, 0, 0]);
  mk(lathe([[0, -0.1], [0.05, -0.1], [0.055, -0.09], [0.055, 0.08], [0.062, 0.1], [0.05, 0.1], [0.045, 0.085], [0, 0.085]], 32), M.black, { parent: can });
  const lens = mk(cyl(0.044, 0.044, 0.004, 24), M.bulbSpot, { parent: can, pos: [0, 0.088, 0], cast: false });
  g.userData.can = can; g.userData.lens = lens;
  return g;
}

/* ---------------- tappeto con bordo morbido ---------------- */
export function rug(mat, { r = null, w = 2, d = 1.4, h = 0.02 } = {}) {
  let geo;
  if (r) geo = lathe([[0, h], [r - 0.02, h], [r, h * 0.5], [r - 0.01, 0], [0, 0]], 96);
  else { geo = extrude(rrect(w, d, 0.04), h, { bevel: h * 0.45, bevelSeg: 3, curveSeg: 8 }); geo.rotateX(-Math.PI / 2); geo.translate(0, h / 2, 0); }
  const m = mk(geo, mat, { cast: false });
  return m;
}

/* ---------------- texture: tessuto dei tappeti ---------------- */
export function fabricMap(base, accent, seed = 2) {
  const R = rng(seed);
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      ctx.fillStyle = R() > 0.5 ? accent : 'rgba(0,0,0,0.06)';
      ctx.globalAlpha = 0.25 + R() * 0.3;
      ctx.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
    }
    ctx.globalAlpha = 1;
  }, { repeat: [3, 3] });
}
