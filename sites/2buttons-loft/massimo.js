// Massimo è il DJ del loft: quando si apre la console o si cambia un disco si alza dalla scrivania, cammina fino alla
// console (girando dietro il bar) e si mette dietro i piatti. Le mani vanno dove serve: sul disco che vola dalla
// cassetta al piatto, sul comando che si sta toccando, altrimenti sul mixer, a tempo. Finito, torna a sedersi.
// Stesso rig di models/people.js: alzarsi e sedersi sfumano dalla posa seduta, come per Guglielmo.
import * as THREE from 'three';
import { createReach } from './ik.js';

const HIP_Y = 0.92;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function createMassimo({ root, path, spot, face = 0, floorY = 0, reducedMotion = false, onStep = null }) {
  const r = root.userData.rig;
  const parent = root.parent;
  const joints = [r.torso, r.neck, r.head, r.armL.sh, r.armL.el, r.armL.hand, r.armR.sh, r.armR.el, r.armR.hand,
    r.legL.hip, r.legL.knee, r.legL.foot, r.legR.hip, r.legR.knee, r.legR.foot];
  const seatQ = joints.map((j) => j.quaternion.clone());
  const reach = createReach(r);
  joints.forEach((j, i) => j.quaternion.copy(seatQ[i]));

  root.updateWorldMatrix(true, false);
  const seat = { pos: root.getWorldPosition(V()), face: root.rotation.y };
  const fwd0 = V(Math.sin(seat.face), 0, Math.cos(seat.face));
  // si alza spingendo indietro la sedia (davanti ha la scrivania)
  const up0 = seat.pos.clone().addScaledVector(fwd0, -0.6); up0.y = floorY + HIP_Y;
  const go = [up0, ...path.map((p) => V(p[0], floorY + HIP_Y, p[1]))];
  const st = { mode: 'seat', u: 0, t: 0, pos: seat.pos.clone(), face: seat.face, speed: 0, phase: 0, moved: 0, wi: 0, kH: 0, dx: 0 };
  const tmp = V(), tmp2 = V(), qT = new THREE.Quaternion(), local = V();

  function turn(to, dt, rate = 7) {
    let d = to - st.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const step = Math.sign(d) * Math.min(Math.abs(d), rate * dt);
    st.face += step;
    return Math.abs(d - step);
  }
  function walk(to, dt, vmax) {
    const dx = to.x - st.pos.x, dz = to.z - st.pos.z, d = Math.hypot(dx, dz);
    const want = Math.min(vmax, d * 5 + 0.25);
    st.speed += (want - st.speed) * Math.min(1, dt * 8);
    const stepLen = Math.min(d, st.speed * dt);
    if (d > 1e-4) {
      st.pos.x += (dx / d) * stepLen; st.pos.z += (dz / d) * stepLen;
      if (d > 0.1) turn(Math.atan2(dx, dz), dt, 8);
      const before = Math.sin(st.phase);
      st.phase += stepLen / 0.36; st.moved = stepLen / Math.max(dt, 1e-4);
      if (onStep && Math.sign(before) !== Math.sign(Math.sin(st.phase))) onStep();
    }
    return d - stepLen;
  }
  const setMode = (m) => { st.mode = m; st.t = 0; };
  const spotV = V(spot[0], floorY + HIP_Y, spot[1]);

  // want: 'desk' | 'console'. hands: { L, R } punti del mondo (o null), focusX: dove spostarsi lungo la console
  function update(dt, want, hands = {}, t = 0) {
    dt = Math.min(dt, 0.1);
    st.t += dt; st.moved = 0;
    if (st.mode === 'seat') {
      if (want !== 'console') return;
      r.busy = true; setMode('rise');
    }
    if (reducedMotion) {
      if (want === 'console') { st.u = 1; st.pos.copy(spotV); st.face = face; setMode('console'); }
      else { finishSit(); return; }
    }
    if (st.mode === 'rise') {
      st.u = Math.min(1, st.u + dt / 0.55);
      st.pos.lerpVectors(seat.pos, up0, smooth(st.u)); st.face = seat.face;
      if (want !== 'console') setMode('sit'); else if (st.u >= 1) { st.wi = 1; setMode('out'); }
    } else if (st.mode === 'out') {
      // all'andata i punti del percorso in ordine, poi il suo posto dietro i piatti
      if (want !== 'console') { st.wi = Math.max(0, st.wi - 1); setMode('back'); }
      else {
        const to = st.wi < go.length ? go[st.wi] : spotV;
        if (walk(to, dt, 2.4) < (st.wi < go.length ? 0.25 : 0.04)) { if (st.wi < go.length) st.wi++; else setMode('console'); }
      }
    } else if (st.mode === 'console') {
      const fx = hands.focusX ?? 0;
      st.dx += (THREE.MathUtils.clamp(fx * 0.75, -0.55, 0.55) - st.dx) * Math.min(1, dt * 3);
      tmp.set(spotV.x + st.dx, spotV.y, spotV.z);
      walk(tmp, dt, 1.2);
      turn(face, dt, 6);
      if (want !== 'console') { st.wi = go.length - 1; setMode('back'); }
    } else if (st.mode === 'back') {
      if (want === 'console') { st.wi = Math.min(go.length, st.wi + 1); setMode('out'); }
      else if (walk(go[st.wi], dt, 2.4) < (st.wi > 0 ? 0.25 : 0.04)) { if (st.wi > 0) st.wi--; else setMode('turn'); }
    } else if (st.mode === 'turn') {
      if (turn(seat.face, dt, 6) < 0.05) setMode('sit');
    } else if (st.mode === 'sit') {
      turn(seat.face, dt, 6);
      st.u = Math.max(0, st.u - dt / 0.6);
      st.pos.lerpVectors(seat.pos, up0, smooth(st.u));
      if (want === 'console') setMode('rise');
      else if (st.u <= 0) { finishSit(); return; }
    }

    /* ----- posa in piedi ----- */
    const w = Math.min(1, st.moved / 1.4), ph = st.phase;
    const bob = Math.abs(Math.sin(ph)) * 0.022 * w;
    if (st.mode !== 'rise' && st.mode !== 'sit') st.pos.y = floorY + HIP_Y;
    const at = st.mode === 'console';
    root.position.copy(st.pos); root.position.y += bob;
    if (parent) { parent.updateWorldMatrix(true, false); parent.worldToLocal(root.position); }
    root.rotation.set(0, st.face, 0);
    for (const [L, s, o] of [[r.legL, 1, 0], [r.legR, -1, Math.PI]]) {
      const a = Math.sin(ph + o), lift = Math.max(0, Math.cos(ph + o));
      L.hip.rotation.set(-0.08 - a * 0.48 * w, 0, s * 0.06);
      L.knee.rotation.set(0.14 + lift * 0.75 * w, 0, 0);
      L.foot.rotation.set(-0.06, 0, 0);
    }
    // alla console: chino sui piatti, la testa va a tempo
    st.kH += ((at ? 1 : 0) - st.kH) * Math.min(1, dt * 4);
    const nod = hands.beat != null ? Math.max(0, Math.cos(hands.beat * Math.PI * 2)) : 0;
    r.torso.rotation.set(0.03 + 0.28 * st.kH + 0.05 * w, Math.sin(ph) * 0.06 * w, 0);
    r.neck.rotation.set(-0.1 * st.kH, 0, 0);
    r.head.rotation.set(0.18 * st.kH + nod * 0.09 * st.kH, Math.sin(t * 0.5) * 0.15 * (1 - st.kH), 0);
    root.updateMatrixWorld(true);
    // mani: sui punti che gli passa main.js (il disco, il comando toccato, il mixer); camminando oscillano
    const kH = smooth(st.kH);
    if (hands.L) reach(r.armL, hands.L, tmp2.set(1, -0.7, -0.4), kH, 0.25); else reach(r.armL, tmp.set(0, 0, 0), tmp2.set(1, -1, 0), 0);
    if (hands.R) reach(r.armR, hands.R, tmp2.set(-1, -0.7, -0.4), kH, 0.25); else reach(r.armR, tmp.set(0, 0, 0), tmp2.set(-1, -1, 0), 0);
    r.armL.sh.rotation.x += Math.sin(ph + Math.PI) * 0.4 * w * (1 - kH);
    r.armR.sh.rotation.x += Math.sin(ph) * 0.4 * w * (1 - kH);
    if (st.u < 1) { const e = smooth(st.u); joints.forEach((j, i) => { qT.copy(j.quaternion); j.quaternion.slerpQuaternions(seatQ[i], qT, e); }); }
  }
  function finishSit() {
    st.u = 0; st.speed = 0; st.kH = 0; st.dx = 0;
    st.pos.copy(seat.pos); st.face = seat.face;
    local.copy(seat.pos); if (parent) parent.worldToLocal(local);
    root.position.copy(local); root.rotation.set(0, seat.face, 0);
    joints.forEach((j, i) => j.quaternion.copy(seatQ[i]));
    r.busy = false;
    setMode('seat');
  }
  return { root, st, update, atConsole: () => st.mode === 'console', seated: () => st.mode === 'seat' };
}
