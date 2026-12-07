// Figure clay dei due soci, stilizzate come designer toy (non ritratti): proporzioni morbide, mani,
// scarpe, capelli e, per Guglielmo, la barba come nell'immagine di riferimento.
// Ogni figura ha uno scheletro semplice (anche, ginocchia, spalle, gomiti, collo) per le pose e
// per le piccole animazioni da fermo (respiro, digitare, sguardo).
import * as THREE from 'three';
import { lathe, sph, capsule, rbox, mk, group, torus, cyl } from '../clay.js';

// capsula rastremata da r0 (in alto, y=0) a r1 (in basso, y=-len)
function taper(len, r0, r1, seg = 28) {
  const p = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2); p.push([Math.cos(a) * r1, -len + Math.sin(a) * r1]); }
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * (Math.PI / 2); p.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  return lathe(p, seg);
}

function limb(parent, len, r0, r1, mat, pos = [0, 0, 0]) {
  const joint = group(parent, pos);
  mk(taper(len, r0, r1), mat, { parent: joint });
  const end = group(joint, [0, -len, 0]);
  return { joint, end };
}

function hand(parent, M, side) {
  const g = group(parent, [0, -0.02, 0]);
  mk(sph(0.042, 24, 18), M.skin, { parent: g, scale: [0.78, 1.12, 0.6], pos: [0, -0.035, 0] });
  mk(capsule(0.014, 0.03), M.skin, { parent: g, pos: [side * 0.032, -0.02, 0.012], rot: [0.3, 0, side * 0.7] });
  return g;
}

function shoe(parent, M) {
  const g = group(parent, [0, -0.02, 0]);
  mk(rbox(0.1, 0.07, 0.25, 0.034, 5), M.shoe, { parent: g, pos: [0, -0.02, 0.06] });
  mk(rbox(0.106, 0.026, 0.262, 0.012, 4), M.sole, { parent: g, pos: [0, -0.058, 0.062] });
  return g;
}

/**
 * @param {object} o  { outfit: 'jacket'|'vest', hair, beard, pose: 'desk'|'lounge' }
 */
export function person(M, { outfit = 'jacket', hair = M.hairDark, beard = false, pose = 'desk' } = {}) {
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
  if (outfit === 'vest') {
    // camicia: colletto e scollo a V, bottoni del gilet
    mk(lathe([[0, 0.3], [0.05, 0.31], [0.075, 0.42], [0.09, 0.5], [0.06, 0.53], [0, 0.535]], 28), M.shirt, { parent: torso, scale: [1, 1, 0.75], pos: [0, 0, 0.035] });
    for (let i = 0; i < 4; i++) mk(sph(0.008, 10, 8), M.black, { parent: torso, pos: [0, 0.13 + i * 0.055, 0.118] });
  } else {
    // giacca aperta sulla maglia scura: due revers
    mk(lathe([[0, 0.22], [0.06, 0.24], [0.08, 0.42], [0.075, 0.5], [0, 0.52]], 24), M.tee, { parent: torso, scale: [1, 1, 0.8], pos: [0, 0, 0.04] });
    for (const s of [-1, 1]) mk(rbox(0.05, 0.2, 0.02, 0.008, 3), M.jacketLapel, { parent: torso, pos: [s * 0.075, 0.37, 0.11], rot: [0.05, 0, s * 0.32] });
  }
  // collo e testa
  const neck = group(torso, [0, 0.5, 0]);
  mk(cyl(0.048, 0.055, 0.1, 20), M.skin, { parent: neck, pos: [0, 0.03, 0] });
  const head = group(neck, [0, 0.1, 0.005]);
  mk(sph(0.112, 40, 32), M.skin, { parent: head, scale: [0.94, 1.08, 1.0], pos: [0, 0.1, 0] });
  for (const s of [-1, 1]) mk(sph(0.026, 16, 12), M.skin, { parent: head, scale: [0.6, 1, 0.8], pos: [s * 0.104, 0.095, -0.005] });
  mk(sph(0.02, 16, 12), M.skinDeep, { parent: head, scale: [0.8, 1, 1], pos: [0, 0.085, 0.108] }); // naso
  for (const s of [-1, 1]) {
    mk(sph(0.0125, 14, 10), M.eye, { parent: head, pos: [s * 0.04, 0.118, 0.096] });
    mk(capsule(0.006, 0.026), hair, { parent: head, pos: [s * 0.042, 0.15, 0.098], rot: [0, 0, Math.PI / 2 + s * 0.12] });
  }
  mk(torus(0.022, 0.0055, 8, 20, Math.PI * 0.8), M.lips, { parent: head, pos: [0, 0.058, 0.098], rot: [0.25, 0, Math.PI * 1.1] });
  // capelli: calotta + ciuffo
  mk(sph(0.118, 36, 24), hair, { parent: head, scale: [0.97, 0.86, 1.03], pos: [0, 0.14, -0.012] }).geometry.translate(0, 0, 0);
  mk(rbox(0.17, 0.05, 0.08, 0.025, 4), hair, { parent: head, pos: [0.01, 0.2, 0.055], rot: [0.35, 0.1, -0.08] });
  for (const s of [-1, 1]) mk(rbox(0.03, 0.07, 0.07, 0.014, 3), hair, { parent: head, pos: [s * 0.098, 0.125, 0.0] });
  if (beard) {
    mk(sph(0.106, 32, 22, 0), hair, { parent: head, scale: [0.94, 0.62, 0.9], pos: [0, 0.05, 0.02] });
    mk(torus(0.026, 0.009, 8, 20, Math.PI), hair, { parent: head, pos: [0, 0.068, 0.103], rot: [0.1, 0, Math.PI] }); // baffi
    // la bocca resta visibile davanti alla barba
    head.children.forEach((c) => { if (c.material === M.lips) c.position.z = 0.108; });
  }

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
  const r = root.userData.rig; if (!r || !r.base) return;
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
  if (r.pose === 'desk') {
    r.armL.el.rotation.x = b.elL + Math.max(0, Math.sin(t * 13.0)) * 0.05;
    r.armR.el.rotation.x = b.elR + Math.max(0, Math.sin(t * 11.0 + 1.7)) * 0.05;
  }
}
