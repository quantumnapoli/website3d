// Massimo è il DJ del loft: quando si apre la console o si cambia un disco si alza dalla scrivania, cammina fino alla
// console (girando dietro il bar) e si mette dietro i piatti. Le mani vanno dove serve: sul disco che vola dalla
// cassetta al piatto, sul comando che si sta toccando, altrimenti sul mixer, a tempo. Finito, torna a sedersi.
// Stesso rig di models/people.js: alzarsi e sedersi sfumano dalla posa seduta, come per Guglielmo.
// Niente attraversamenti: alzandosi spinge indietro la sedia, resta in piedi davanti alla scrivania ed esce di lato;
// al ritorno rientra di lato, si siede e la sedia torna sotto di lui.
import * as THREE from 'three';
import { createReach } from './ik.js';

const HIP_Y = 0.92;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function createMassimo({ root, path, spot, face = 0, floorY = 0, reducedMotion = false, onStep = null, chair = null, side = -1, wc = null }) {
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
  const lat0 = V(Math.cos(seat.face), 0, -Math.sin(seat.face)).multiplyScalar(side);
  // in piedi dove era seduto (la sedia intanto è scivolata indietro), poi un passo di lato e uno indietro, lontano
  // dallo schienale: da lì il percorso nel loft
  const up0 = seat.pos.clone().addScaledVector(fwd0, -0.05); up0.y = floorY + HIP_Y;
  const out1 = up0.clone().addScaledVector(lat0, 0.72);
  const out2 = out1.clone().addScaledVector(fwd0, -0.75);
  const go = [up0, out1, out2, ...path.map((p) => V(p[0], floorY + HIP_Y, p[1]))];
  // la gita al bagno: stessa uscita dalla scrivania, poi fino alla porta (K), dove bussa o aspetta che si apra;
  // entra passando dalla soglia, resta dentro, riesce per la stessa strada. W è dove aspetta il suo turno
  const P = (p) => V(p[0], floorY + HIP_Y, p[1]);
  const wcGo = wc ? [up0, out1, out2, ...(wc.path || []).map(P), P(wc.knock)] : [];
  const wcK = wc ? P(wc.knock) : null, wcS = wc ? P(wc.sill) : null, wcI = wc ? P(wc.inside) : null, wcW = wc ? P(wc.wait) : null;
  const WC_MODES = new Set(['toWc', 'door', 'wait', 'toDoor', 'enter', 'in', 'exit', 'fromWc']);
  // la sedia: scorre indietro di 45 cm quando si alza, torna sotto di lui quando si siede
  const chair0 = chair ? chair.position.clone() : null;
  const chairBack = chair && chair.parent ? (() => {
    const a = chair.parent.worldToLocal(seat.pos.clone()), b = chair.parent.worldToLocal(seat.pos.clone().addScaledVector(fwd0, -1));
    return b.sub(a).setY(0).normalize().multiplyScalar(0.45);
  })() : null;
  const setChair = (k) => { if (chair) chair.position.copy(chair0).addScaledVector(chairBack, k); };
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
      if (want !== 'console' && !(want === 'wc' && wc)) return;
      r.busy = true; setMode('rise');
    }
    if (reducedMotion && want !== 'wc' && !WC_MODES.has(st.mode)) {
      if (want === 'console') { st.u = 1; st.pos.copy(spotV); st.face = face; setMode('console'); }
      else { finishSit(); return; }
    }
    if (st.mode === 'rise') {
      st.u = Math.min(1, st.u + dt / 0.55);
      st.pos.lerpVectors(seat.pos, up0, smooth(st.u)); st.face = seat.face;
      setChair(smooth(Math.min(1, st.u * 1.4)));
      if (want !== 'console' && want !== 'wc') setMode('sit'); else if (st.u >= 1) { st.wi = 1; setMode(want === 'wc' ? 'toWc' : 'out'); }
    } else if (st.mode === 'out') {
      // all'andata i punti del percorso in ordine, poi il suo posto dietro i piatti
      if (want !== 'console') { st.wi = Math.max(0, st.wi - 1); setMode('back'); }
      else {
        const to = st.wi < go.length ? go[st.wi] : spotV;
        if (walk(to, dt, 2.4) < (st.wi < go.length ? 0.25 : 0.04)) { if (st.wi < go.length) st.wi++; else setMode('console'); }
      }
    } else if (st.mode === 'console') {
      const fx = hands.focusX ?? 0;
      st.dx += (THREE.MathUtils.clamp(fx * 0.75, -0.85, 0.85) - st.dx) * Math.min(1, dt * 3.5);
      tmp.set(spotV.x + st.dx, spotV.y, spotV.z);
      walk(tmp, dt, 1.2);
      turn(face, dt, 6);
      if (want !== 'console') { st.wi = go.length - 1; setMode('back'); }
    } else if (st.mode === 'back') {
      if (want === 'console') { st.wi = Math.min(go.length, st.wi + 1); setMode('out'); }
      else if (walk(go[st.wi], dt, 2.4) < (st.wi > 0 ? 0.25 : 0.04)) { if (st.wi > 0) st.wi--; else if (want === 'wc' && wc) { st.wi = 1; setMode('toWc'); } else setMode('turn'); }
    } else if (st.mode === 'turn') {
      if (want === 'wc' && wc) { st.wi = 1; setMode('toWc'); }
      else if (turn(seat.face, dt, 6) < 0.05) setMode('sit');
    } else if (st.mode === 'sit') {
      turn(seat.face, dt, 6);
      st.u = Math.max(0, st.u - dt / 0.6);
      st.pos.lerpVectors(seat.pos, up0, smooth(st.u));
      setChair(smooth(Math.min(1, st.u * 1.4)));
      if (want === 'console' || (want === 'wc' && wc)) setMode('rise');
      else if (st.u <= 0) { finishSit(); return; }
    } else if (WC_MODES.has(st.mode)) {
      wcStep(dt, want, hands.wc || {});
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
    // gomiti in fuori e un po' indietro, polsi piegati: il palmo va sui comandi invece di pendere dritto
    // i bersagli arrivano a scatti (un comando, il disco, il mixer): la mano li insegue morbida, senza teletrasporti
    const hL = follow('L', hands.L, dt), hR = follow('R', hands.R, dt);
    if (hL) reach(r.armL, hL, tmp2.set(1, -0.35, -0.75), kH, hands.wL ?? 0.85); else reach(r.armL, tmp.set(0, 0, 0), tmp2.set(1, -1, 0), 0);
    if (hR) reach(r.armR, hR, tmp2.set(-1, -0.35, -0.75), kH, hands.wR ?? 0.85); else reach(r.armR, tmp.set(0, 0, 0), tmp2.set(-1, -1, 0), 0);
    // bussa: la mano destra sulla libreria, tre colpi
    const kk = hands.wc?.knock;
    if (kk != null && kk >= 0 && kk < 1.3 && wc?.knockAt) {
      const e = Math.sin(Math.min(1, kk / 1.3) * Math.PI), tap = Math.max(0, Math.sin(kk * 15)) * 0.05;
      tmp.copy(wc.knockAt); tmp.z += 0.04 + tap;
      reach(r.armR, tmp, tmp2.set(-1, -0.6, -0.4), Math.min(1, e * 1.6), 0.6);
    }
    r.armL.sh.rotation.x += Math.sin(ph + Math.PI) * 0.4 * w * (1 - kH);
    r.armR.sh.rotation.x += Math.sin(ph) * 0.4 * w * (1 - kH);
    if (st.u < 1) { const e = smooth(st.u); joints.forEach((j, i) => { qT.copy(j.quaternion); j.quaternion.slerpQuaternions(seatQ[i], qT, e); }); }
  }
  const hS = { L: new THREE.Vector3(), R: new THREE.Vector3(), on: { L: false, R: false } };
  function follow(k, tgt, dt) {
    if (!tgt) { hS.on[k] = false; return null; }
    if (!hS.on[k]) { hS[k].copy(tgt); hS.on[k] = true; } else hS[k].lerp(tgt, Math.min(1, dt * 13));
    return hS[k];
  }
  // la gita al bagno, passo per passo. g: { gate (la porta è aperta per lui), wait (occupato: aspetta il turno),
  // out (il tempo dentro è finito e la porta è aperta) }
  function wcStep(dt, want, g) {
    const giveUp = () => { st.wi = wcGo.length - 2; setMode('fromWc'); };
    const m = st.mode;
    if (m === 'toWc') {
      if (want !== 'wc') { st.wi = Math.min(st.wi, wcGo.length - 2); setMode('fromWc'); return; }
      const last = st.wi >= wcGo.length - 1;
      if (walk(wcGo[st.wi], dt, 2.2) < (last ? 0.05 : 0.25)) { if (last) setMode('door'); else st.wi++; }
    } else if (m === 'door') {
      turn(Math.PI, dt, 6);
      if (want !== 'wc') giveUp();
      else if (g.wait && st.t > 1.6) setMode('wait');
      else if (g.gate) setMode('enter');
    } else if (m === 'wait') {
      if (want !== 'wc') giveUp();
      else if (!g.wait) setMode('toDoor');
      else if (walk(wcW, dt, 1.3) < 0.05) turn(Math.atan2(wcK.x - wcW.x, wcK.z - wcW.z), dt, 5);
    } else if (m === 'toDoor') {
      if (want !== 'wc') giveUp();
      else if (walk(wcK, dt, 1.3) < 0.05) setMode('door');
    } else if (m === 'enter') {
      // dalla soglia dritto dentro
      const to = st.wi === 0 ? wcS : wcI;
      if (walk(to, dt, 1.2) < (st.wi === 0 ? 0.12 : 0.05)) { if (st.wi === 0) st.wi = 1; else { st.wi = 0; setMode('in'); } }
    } else if (m === 'in') {
      turn(-Math.PI / 2, dt, 4);
      if (g.out) setMode('exit');
    } else if (m === 'exit') {
      const to = st.wi === 0 ? wcS : wcK;
      if (walk(to, dt, 1.3) < (st.wi === 0 ? 0.12 : 0.1)) { if (st.wi === 0) st.wi = 1; else giveUp(); }
    } else if (m === 'fromWc') {
      if (walk(wcGo[st.wi], dt, 2.2) < (st.wi > 0 ? 0.25 : 0.04)) {
        if (st.wi > 0) st.wi--;
        else if (want === 'console') { st.wi = 1; setMode('out'); }
        else if (want === 'wc') { st.wi = 1; setMode('toWc'); }
        else setMode('turn');
      }
    }
  }
  function finishSit() {
    st.u = 0; st.speed = 0; st.kH = 0; st.dx = 0;
    setChair(0);
    st.pos.copy(seat.pos); st.face = seat.face;
    local.copy(seat.pos); if (parent) parent.worldToLocal(local);
    root.position.copy(local); root.rotation.set(0, seat.face, 0);
    joints.forEach((j, i) => j.quaternion.copy(seatQ[i]));
    r.busy = false;
    setMode('seat');
  }
  return { root, st, update, atConsole: () => st.mode === 'console', seated: () => st.mode === 'seat', onWc: () => WC_MODES.has(st.mode) };
}
