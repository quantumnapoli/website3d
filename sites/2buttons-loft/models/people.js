// Figure clay dei due soci, stilizzate come designer toy ma riconoscibili dalle loro foto: Massimo ha capelli
// castani corti a spazzola, stempiato, barba corta brizzolata, giacca nera su maglietta bianca; Guglielmo capelli
// scuri pettinati all'indietro raccolti in un codino, barba piena e curata, camicia bianca e gilet blu. Proporzioni morbide, mani, scarpe.
// Ogni figura ha uno scheletro semplice (anche, ginocchia, spalle, gomiti, collo) per le pose e
// per le piccole animazioni da fermo (respiro, digitare, sguardo).
import * as THREE from 'three';
import { lathe, sph, capsule, rbox, mk, group, torus, cyl, at, merge } from '../clay.js';

// capsula rastremata da r0 (in alto, y=0) a r1 (in basso, y=-len)
function taper(len, r0, r1, seg = 28) {
  const p = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2); p.push([Math.cos(a) * r1, -len + Math.sin(a) * r1]); }
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * (Math.PI / 2); p.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  return lathe(p, seg);
}

// punto d'appoggio del colletto, in cima al busto (il collo si crea dopo, quindi un gruppo a parte)
function neck0(torso) { return group(torso, [0, 0.505, 0]); }

function limb(parent, len, r0, r1, mat, pos = [0, 0, 0]) {
  const joint = group(parent, pos);
  mk(taper(len, r0, r1), mat, { parent: joint });
  const end = group(joint, [0, -len, 0]);
  return { joint, end };
}

// la mano: palmo, quattro dita appena piegate verso il palmo e il pollice, fusi in una sola geometria (un solo draw call)
function hand(parent, M, side) {
  const g = group(parent, [0, -0.02, 0]);
  const parts = [at(sph(0.04, 20, 14), [0, -0.03, 0], [0, 0, 0], [0.8, 0.92, 0.55])];
  const fing = [[-0.019, 0.026], [-0.0065, 0.031], [0.0065, 0.03], [0.019, 0.024]];
  for (const [x, len] of fing) parts.push(at(capsule(0.0085, len), [x * side, -0.062 - len / 2, 0.004], [-0.32, 0, 0]));
  parts.push(at(capsule(0.011, 0.026), [side * 0.03, -0.03, 0.012], [0.35, 0, side * 0.75]));
  mk(merge(parts), M.skin, { parent: g });
  return g;
}

function shoe(parent, M) {
  const g = group(parent, [0, -0.02, 0]);
  mk(rbox(0.1, 0.07, 0.25, 0.034, 5), M.shoe, { parent: g, pos: [0, -0.02, 0.06] });
  mk(rbox(0.106, 0.026, 0.262, 0.012, 4), M.sole, { parent: g, pos: [0, -0.058, 0.062] });
  return g;
}

// arco di toro centrato in basso (sorriso) o in alto (baffi)
const arcDown = (R, r, arc) => ({ g: torus(R, r, 8, 24, arc), rz: -(Math.PI / 2 + arc / 2) });
const arcUp = (R, r, arc) => ({ g: torus(R, r, 8, 24, arc), rz: Math.PI / 2 - arc / 2 });

// La testa: cranio ovale con il mento, naso con il dorso, sopracciglia, sorriso. Capelli e barba sono calotte
// di sfera inclinate: quella dei capelli ha l'attaccatura alta sulla fronte e bassa sulla nuca, quella della barba
// sale alle orecchie e scende sotto il naso. Così il profilo segue il cranio, senza blocchi squadrati.
function buildHead(head, M, hair, look, beard) {
  const CY = 0.105, SK = [0.9, 1.08, 0.98], R = 0.112;
  const put = (geo, mat, o) => mk(geo, mat, { parent: head, ...o });
  put(sph(R, 40, 32), M.skin, { scale: SK, pos: [0, CY, 0] });
  put(sph(0.072, 28, 20), M.skin, { scale: [1.02, 0.86, 0.94], pos: [0, 0.03, 0.02] }); // mento
  for (const s of [-1, 1]) put(sph(0.024, 16, 12), M.skin, { scale: [0.5, 1, 0.75], pos: [s * 0.099, 0.095, -0.004] });
  put(capsule(0.0115, 0.03), M.skin, { pos: [0, 0.1, 0.1], rot: [-0.24, 0, 0] });       // dorso del naso
  put(sph(0.0165, 16, 12), M.skinDeep, { scale: [0.92, 0.82, 1], pos: [0, 0.082, 0.105] }); // punta
  const cfg = {
    massimo: { brow: [0.0052, 0.024, 0.1], smile: 0.66 },
    guglielmo: { brow: [0.0085, 0.029, 0.035], smile: 0.46 },
    barman: { brow: [0.0065, 0.026, 0.1], smile: 0.5 },
  }[look] || { brow: [0.006, 0.026, 0.12], smile: 0.55 };
  for (const s of [-1, 1]) {
    put(sph(0.0115, 14, 10), M.eye, { pos: [s * 0.038, 0.121, 0.0915] });
    put(capsule(cfg.brow[0], cfg.brow[1]), hair, { pos: [s * 0.04, 0.147, 0.0935], rot: [0, 0, Math.PI / 2 - s * cfg.brow[2]] });
  }
  // calotte: capelli (dal polo in giù) e barba (dal polo sud in su)
  const cap = (r, sc, tilt, theta, mat = hair) => put(new THREE.SphereGeometry(r, 44, 26, 0, Math.PI * 2, 0, theta), mat, { pos: [0, CY, 0], rot: [tilt, 0, 0], scale: sc });
  const chin = (r, sc, tilt, theta, mat) => put(new THREE.SphereGeometry(r, 44, 26, 0, Math.PI * 2, Math.PI - theta, theta), mat, { pos: [0, CY, 0], rot: [tilt, 0, 0], scale: sc });
  let mouthZ = 0.1;
  if (look === 'massimo') {
    // corti a spazzola, attaccatura alta: calotta aderente e un filo di volume davanti
    cap(0.1155, [0.915, 1.085, 1.0], -0.56, Math.PI * 0.42);
    put(sph(0.05, 22, 14), hair, { scale: [1.2, 0.42, 0.8], pos: [0, 0.207, 0.036], rot: [0.5, 0, 0] });
    for (const s of [-1, 1]) put(sph(0.03, 14, 10), hair, { scale: [0.22, 1.2, 0.8], pos: [s * 0.0965, 0.128, 0.018] });
    // barba corta brizzolata: un velo che segue mascella e mento
    chin(0.1142, [0.905, 1.08, 0.985], 0.36, Math.PI * 0.5, M.stubble);
    put(sph(0.0738, 28, 20), M.stubble, { scale: [1.02, 0.86, 0.94], pos: [0, 0.03, 0.0205] });
    mouthZ = 0.104;
  } else if (look === 'guglielmo' || look === 'barman') {
    // pettinati all'indietro con volume, pieni sulla nuca
    cap(0.119, [0.93, 1.11, 1.03], -0.52, Math.PI * 0.43);
    put(sph(0.09, 26, 16), hair, { scale: [0.97, 0.5, 1.1], pos: [0, 0.2, -0.03], rot: [-0.25, 0, 0] });
    put(sph(0.07, 22, 14), hair, { scale: [1.12, 1.0, 0.7], pos: [0, 0.085, -0.072] });
    if (look === 'guglielmo') {
      // barba piena e curata: la linea delle guance sta sotto gli zigomi, il mento è tondo e pieno
      chin(0.1185, [0.915, 1.1, 0.995], 0.5, Math.PI * 0.43, hair);
      put(sph(0.082, 28, 20), hair, { scale: [1.02, 0.95, 0.97], pos: [0, 0.018, 0.024] });
      // basette: legano i capelli alla barba davanti all'orecchio
      for (const s of [-1, 1]) put(sph(0.03, 14, 10), hair, { scale: [0.24, 1.9, 0.85], pos: [s * 0.1, 0.11, 0.012], rot: [0, 0, s * 0.08] });
      // ciuffo sollevato sulla fronte, pettinato all'indietro
      put(sph(0.078, 24, 14), hair, { scale: [1.05, 0.4, 1.0], pos: [0, 0.213, 0.026], rot: [-0.3, 0, 0] });
      // il codino: i capelli tirati indietro si raccolgono sulla nuca, un elastico scuro e una coda corta che scende
      // (la coda si assottiglia verso la punta e scende quasi aderente alla nuca)
      put(sph(0.024, 18, 12), hair, { scale: [1.1, 0.85, 0.8], pos: [0, 0.14, -0.122] });
      const tie = group(head, [0, 0.128, -0.134], [0.32, 0, 0]);
      put(torus(0.0148, 0.0048, 8, 24), M.black, { parent: tie, rot: [Math.PI / 2, 0, 0] });
      put(taper(0.082, 0.0145, 0.0045), hair, { parent: tie, pos: [0, 0.004, 0], scale: [1.05, 1, 0.8] });
      mouthZ = 0.111;
    } else for (const s of [-1, 1]) put(sph(0.03, 14, 10), hair, { scale: [0.22, 1.25, 0.8], pos: [s * 0.0965, 0.125, 0.018] });
    const m = arcUp(look === 'guglielmo' ? 0.026 : 0.03, look === 'guglielmo' ? 0.0105 : 0.0095, Math.PI * (look === 'guglielmo' ? 0.66 : 0.62)); // baffi
    put(m.g, hair, { pos: [0, 0.039, mouthZ - 0.003], rot: [0.12, 0, m.rz] });
  } else {
    // calotta + ciuffo
    put(sph(0.118, 36, 24), hair, { scale: [0.95, 0.86, 1.03], pos: [0, 0.14, -0.012] });
    put(sph(0.06, 22, 14), hair, { scale: [1.35, 0.45, 0.75], pos: [0.01, 0.2, 0.05], rot: [0.35, 0.1, -0.08] });
    if (beard) { chin(0.1175, [0.91, 1.08, 0.99], 0.38, Math.PI * 0.5, hair); put(sph(0.077, 28, 20), hair, { scale: [1.02, 0.88, 0.95], pos: [0, 0.028, 0.022] }); mouthZ = 0.108; }
  }
  const sm = arcDown(0.022, look === 'guglielmo' ? 0.0028 : 0.0042, Math.PI * cfg.smile); // sorriso
  put(sm.g, M.lips, { pos: [0, 0.047 + 0.024, mouthZ], rot: [0.1, 0, sm.rz] });
}

/**
 * @param {object} o  { outfit: 'jacket'|'vest', hair, beard, pose: 'desk'|'lounge' }
 */
export function person(M, { outfit = 'jacket', hair = M.hairDark, beard = false, pose = 'desk', look = '' } = {}) {
  const root = new THREE.Group();
  root.userData.dynamic = true;
  const top = outfit === 'vest' ? M.vest : M.jacket;
  const pants = outfit === 'vest' ? M.pantsNavy : M.pantsDark;
  const sleeve = outfit === 'vest' ? M.shirt : M.jacket;

  // bacino e busto
  const hips = group(root, [0, 0, 0]);
  mk(sph(0.17, 32, 20), pants, { parent: hips, scale: [1.05, 0.62, 0.82], pos: [0, 0.02, 0] });
  const torso = group(hips, [0, 0.05, 0]);
  // busto da profilo di rotazione: vita stretta, petto pieno, spalle tonde
  const torsoProfile = [[0, 0], [0.15, 0.0], [0.165, 0.08], [0.175, 0.2], [0.19, 0.32], [0.18, 0.42], [0.14, 0.49], [0.07, 0.52], [0, 0.525]];
  mk(lathe(torsoProfile, 40), top, { parent: torso, scale: [1, 1, 0.68] });
  // superfici che seguono il davanti del busto (scollo del gilet, maglia sotto la giacca aperta, revers)
  const front = (y) => { // raggio del busto all'altezza y (profilo interpolato)
    for (let i = 1; i < torsoProfile.length; i++) {
      const [r1, y1] = torsoProfile[i - 1], [r2, y2] = torsoProfile[i];
      if (y <= y2) return r1 + (r2 - r1) * ((y - y1) / (y2 - y1));
    }
    return torsoProfile[torsoProfile.length - 1][0];
  };
  const zOn = (x, y, lift) => { const r = front(y); return Math.sqrt(Math.max(0.0004, r * r - x * x)) * 0.68 + lift; };
  // fascia tra x0(k) e x1(k), da y0 a y1, sollevata di lift sulla superficie del busto
  const strip = (y0, y1, x0Of, x1Of, lift, rows = 22, cols = 10) => {
    const pos = [], idx = [];
    for (let i = 0; i <= rows; i++) {
      const k = i / rows, y = y0 + (y1 - y0) * k, a = x0Of(k, y), b = x1Of(k, y);
      for (let j = 0; j <= cols; j++) { const x = a + (b - a) * (j / cols); pos.push(x, y, zOn(x, y, lift)); }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j; idx.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const dbl = (m) => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
  if (outfit === 'vest') {
    // il busto è il panciotto. La camicia si vede nello scollo a V (una fascia che segue la superficie del busto,
    // larga zero alla punta e sempre più larga verso il collo), con i bordi del gilet in rilievo e i bottoni sotto la V
    const V0 = 0.255, V1 = 0.5, HW = 0.092;
    const vw = (k) => HW * Math.pow(k, 0.85);
    const shirtD = dbl(M.shirt), vestD = dbl(M.vest);
    mk(strip(V0, V1, (k) => -vw(k), (k) => vw(k), 0.004), shirtD, { parent: torso, cast: false });
    // bordi del gilet: due fasce sottili lungo la V, in rilievo
    for (const sd of [-1, 1]) mk(strip(V0, V1, (k) => vw(k) * sd, (k) => (vw(k) + 0.013) * sd, 0.007, 22, 1), vestD, { parent: torso, cast: false });
    // colletto aperto: due punte della camicia che escono dal gilet
    for (const sd of [-1, 1]) mk(rbox(0.07, 0.016, 0.07, 0.006, 3), M.shirt, { parent: neck0(torso), pos: [sd * 0.058, 0.0, 0.062], rot: [0.55, sd * -0.5, sd * -0.45] });
    // bottoni sotto la V
    for (let i = 0; i < 3; i++) { const y = 0.075 + i * 0.058; mk(sph(0.0085, 10, 8), M.black, { parent: torso, pos: [0, y, front(y) * 0.68 + 0.006] }); }
    // orlo del gilet in vita
    mk(torus(front(0.02) * 0.99, 0.006, 8, 40), M.vest, { parent: torso, scale: [1, 0.68, 1], rot: [Math.PI / 2, 0, 0], pos: [0, 0.012, 0] });
  } else {
    // giacca nera aperta su una t-shirt girocollo (bianca per Massimo, come nella sua foto): la maglia si vede in una
    // fascia che dalla vita sale al collo allargandosi, chiusa ai lati dai revers della giacca, larghi sul petto
    const T0 = 0.02, T1 = 0.5;
    const tw = (k, y) => Math.min(0.04 + 0.075 * Math.pow(k, 1.3), front(y) * 0.78);
    const teeM = look === 'massimo' ? M.teeWhite : M.tee;
    mk(strip(T0, T1, (k, y) => -tw(k, y), (k, y) => tw(k, y), 0.003), dbl(teeM), { parent: torso, cast: false });
    // revers: partono sottili all'altezza del bottone e si allargano verso le spalle, poi girano dietro il collo
    const lw = (k) => 0.012 + 0.04 * Math.sin(Math.min(1, Math.max(0, (k - 0.3) / 0.62)) * Math.PI * 0.62);
    const lapD = dbl(M.jacketLapel);
    for (const sd of [-1, 1]) mk(strip(T0, T1 - 0.015, (k, y) => tw(k, y) * sd, (k, y) => (tw(k, y) + lw(k)) * sd, 0.008, 26, 4), lapD, { parent: torso, cast: false });
    // il girocollo della maglia
    mk(torus(0.058, 0.009, 8, 36), teeM, { parent: torso, pos: [0, 0.502, 0.006], rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1, 0.86, 1], cast: false });
  }
  // collo e testa
  const neck = group(torso, [0, 0.5, 0]);
  mk(cyl(0.048, 0.055, 0.1, 20), M.skin, { parent: neck, pos: [0, 0.03, 0] });
  const head = group(neck, [0, 0.1, 0.005]);
  buildHead(head, M, hair, look, beard);

  // braccia (sinistra = +x)
  const arms = {};
  for (const side of [1, -1]) {
    const sh = group(torso, [side * 0.2, 0.43, 0]);
    mk(sph(0.07, 24, 18), top, { parent: sh, scale: [1, 0.9, 0.9] });
    const up = limb(sh, 0.27, 0.058, 0.048, sleeve);
    const el = group(up.end, [0, 0, 0]);
    mk(sph(0.048, 18, 14), sleeve, { parent: el });
    const fore = limb(el, 0.24, 0.046, 0.04, sleeve);
    mk(cyl(0.04, 0.04, 0.03, 16), outfit === 'vest' ? M.shirtCuff : M.tee, { parent: fore.end, pos: [0, 0.01, 0] });
    const h = hand(fore.end, M, side);
    arms[side > 0 ? 'L' : 'R'] = { sh, el, hand: h };
  }
  // gambe
  const legs = {};
  for (const side of [1, -1]) {
    const hip = group(hips, [side * 0.095, 0, 0]);
    const thigh = limb(hip, 0.42, 0.085, 0.07, pants);
    const knee = group(thigh.end, [0, 0, 0]);
    mk(sph(0.07, 18, 14), pants, { parent: knee });
    const shin = limb(knee, 0.4, 0.066, 0.052, pants);
    mk(cyl(0.05, 0.048, 0.05, 16), M.sock, { parent: shin.end, pos: [0, 0.01, 0] });
    const foot = shoe(shin.end, M);
    legs[side > 0 ? 'L' : 'R'] = { hip, knee, foot };
  }

  const rig = { hips, torso, neck, head, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, pose };
  root.userData.rig = rig;
  applyPose(rig, pose);
  return root;
}

export function applyPose(r, pose) {
  if (pose === 'desk') {
    // seduto, mani sulla tastiera, testa girata un poco verso la stanza
    r.torso.rotation.x = 0.06;
    for (const [L, s] of [[r.legL, 1], [r.legR, -1]]) { L.hip.rotation.set(-1.55, 0, s * 0.06); L.knee.rotation.set(1.5, 0, 0); L.foot.rotation.set(0.05, 0, 0); }
    for (const [A, s] of [[r.armL, 1], [r.armR, -1]]) { A.sh.rotation.set(-0.62, 0, s * 0.16); A.el.rotation.set(-1.0, -s * 0.25, 0); A.hand.rotation.set(-0.2, 0, 0); }
    r.head.rotation.set(-0.08, 0.5, 0);
  } else {
    // in poltrona: gambe accavallate, braccia conserte
    r.torso.rotation.x = -0.16;
    r.legL.hip.rotation.set(-1.5, 0, 0.1); r.legL.knee.rotation.set(1.5, 0, 0);
    r.legR.hip.rotation.set(-1.85, 0.42, 0.04); r.legR.knee.rotation.set(1.28, 0, -0.25); r.legR.foot.rotation.set(-0.35, 0, 0);
    r.armL.sh.rotation.set(-0.38, 0, 0.18); r.armL.el.rotation.order = 'YXZ'; r.armL.el.rotation.set(-1.62, -1.2, 0);
    r.armR.sh.rotation.set(-0.42, 0, -0.18); r.armR.el.rotation.order = 'YXZ'; r.armR.el.rotation.set(-1.45, 1.22, 0);
    r.head.rotation.set(0.05, 0.28, 0.04);
  }
  r.base = {
    torso: r.torso.rotation.x, head: r.head.rotation.clone(),
    elL: r.armL.el.rotation.x, elR: r.armR.el.rotation.x,
  };
}

// piccole animazioni da fermo
export function animatePerson(root, t, phase = 0) {
  const r = root.userData.rig; if (!r || !r.base || r.busy) return; // busy: lo muove qualcun altro (guglielmo.js)
  const b = r.base;
  // la testa "vaga" come nell'esempio pmndrs: ogni tanto sceglie un nuovo punto da guardare
  // e ci arriva con una molla smorzata (scatto, piccolo rimbalzo, quiete)
  const w = r.wander || (r.wander = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, next: 0, last: t });
  const dt = Math.min(0.05, Math.max(0, t - w.last)); w.last = t;
  if (t > w.next) {
    w.tx = (Math.random() - 0.5) * 0.5; w.ty = (Math.random() - 0.5) * 0.16;
    w.next = t + (1 + Math.random() * 2) * 0.8;
  }
  const K = 120, D = 14; // rigidità e attrito della molla
  w.vx += ((w.tx - w.x) * K - w.vx * D) * dt; w.x += w.vx * dt;
  w.vy += ((w.ty - w.y) * K - w.vy * D) * dt; w.y += w.vy * dt;
  r.torso.rotation.x = b.torso + Math.sin(t * 1.4 + phase) * 0.012;
  r.torso.rotation.y = (r.torso.userData.y0 ?? (r.torso.userData.y0 = r.torso.rotation.y)) + w.x * 0.12;
  r.head.rotation.y = b.head.y + w.x;
  r.head.rotation.x = b.head.x + w.y + Math.sin(t * 0.61 + phase) * 0.015;
  if (r.pose === 'desk' && !r.ikArms) {
    r.armL.el.rotation.x = b.elL + Math.max(0, Math.sin(t * 13.0)) * 0.05;
    r.armR.el.rotation.x = b.elR + Math.max(0, Math.sin(t * 11.0 + 1.7)) * 0.05;
  }
}
