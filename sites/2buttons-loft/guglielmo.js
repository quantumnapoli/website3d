// Guglielmo è una persona sola: sta in poltrona e, quando si va al biliardo, si alza, prende la stecca dal suo
// portastecche, cammina fino al tavolo girandoci attorno, tira, e a fine partita rimette la stecca a posto e torna
// a sedersi. Niente doppioni che compaiono e scompaiono: lo stesso rig di models/people.js cambia posa.
// La stecca non resta mai sul panno: o è nel portastecche, o è nelle sue mani.
// Quando si gioca al cabinato va lui ai comandi: cammina fino al cabinato, una mano sulla leva e l'altra sui tasti,
// e preme davvero il tasto ◀ o ▶ quando si cambia esperimento.
import * as THREE from 'three';
import { createReach } from './ik.js';

const HIP_Y = 0.92;   // altezza del bacino in piedi
const CUE_L = 1.45;   // lunghezza della stecca (models/pool.js)
const RAIL = 0.14;    // sponde attorno al piano di gioco
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const X_AXIS = V(1, 0, 0);

export function createGuglielmo({ root, pool, stick, stand, arcade = null, wc = null, floorY = 0.025, reducedMotion = false, onStep = null }) {
  const r = root.userData.rig;
  const parent = root.parent;
  // posa seduta, presa com'è prima che l'IK cambi l'ordine degli angoli dei gomiti
  const joints = [r.torso, r.neck, r.head, r.armL.sh, r.armL.el, r.armL.hand, r.armR.sh, r.armR.el, r.armR.hand,
    r.legL.hip, r.legL.knee, r.legL.foot, r.legR.hip, r.legR.knee, r.legR.foot];
  const seatQ = joints.map((j) => j.quaternion.clone());
  const reach = createReach(r);
  joints.forEach((j, i) => j.quaternion.copy(seatQ[i]));

  const seat = { pos: root.position.clone(), face: root.rotation.y };
  const fwd0 = V(Math.sin(seat.face), 0, Math.cos(seat.face));
  const up0 = seat.pos.clone().addScaledVector(fwd0, 0.5); up0.y = floorY + HIP_Y;   // dove si alza in piedi
  const cueSpot = V(stand.x + 0.44, floorY + HIP_Y, stand.z - 0.04);                  // dove prende la stecca
  const bd = pool.bounds;

  const st = { mode: 'seat', u: 0, k: 0, t: 0, pos: seat.pos.clone(), face: seat.face, speed: 0, phase: 0, hasCue: false, hold: 0, tDist: 1.4, moved: 0, wi: 0, kA: 0, press: null };
  // il percorso fino al cabinato (dal punto in cui si alza) e il posto ai comandi
  const arcGo = arcade ? [up0, ...arcade.path.map((p) => V(p[0], floorY + HIP_Y, p[1])), V(arcade.spot[0], floorY + HIP_Y, arcade.spot[1])] : [];
  // la gita al bagno: dal punto in cui si alza fino alla porta (knock), dove bussa o aspetta; poi soglia, dentro e ritorno
  const P = (p) => V(p[0], floorY + HIP_Y, p[1]);
  const wcGo = wc ? [up0, ...wc.path.map(P), P(wc.knock)] : [];
  const wcK = wc ? P(wc.knock) : null, wcS = wc ? P(wc.sill) : null, wcI = wc ? P(wc.inside) : null, wcW = wc ? P(wc.wait) : null;
  const WC_MODES = new Set(['toWc', 'door', 'wait', 'toDoor', 'enter', 'in', 'exit', 'fromWc']);
  const tgt = V(), tmp = V(), tmp2 = V(), qT = new THREE.Quaternion(), upV = V();

  /* ---------- la stecca: nel portastecche o in mano ---------- */
  // una posa della stecca è data dal calcio (in basso) e dalla direzione verso la punta
  function cuePose(butt, up, outPos, outQ) {
    upV.copy(up).normalize();
    outPos.copy(butt).addScaledVector(upV, CUE_L);
    outQ.setFromUnitVectors(X_AXIS, tmp2.copy(upV).negate());
  }
  const standPos = V(), standQ = new THREE.Quaternion();
  cuePose(V(stand.x, floorY + 0.045, stand.z), V(0.02, 1, -0.05), standPos, standQ);
  const heldPos = V(), heldQ = new THREE.Quaternion();
  function heldPose(lift) {
    const c = Math.cos(st.face), s = Math.sin(st.face);
    const lx = -0.3, lz = 0.2; // a destra del corpo, un passo avanti
    tmp.set(st.pos.x + lx * c + lz * s, floorY + 0.012 + lift, st.pos.z - lx * s + lz * c);
    cuePose(tmp, tmp2.set(s * 0.1 - c * 0.03, 1, c * 0.1 + s * 0.03), heldPos, heldQ);
  }
  // la stecca parte nel portastecche
  stick.position.copy(standPos); stick.quaternion.copy(standQ);

  /* ---------- giro attorno al tavolo ---------- */
  const KEEP = 0.3, RING = 0.52;
  function segHits(a, b, m) { // il segmento a→b attraversa il tavolo allargato di m?
    const X = bd.hw + RAIL + m, Z = bd.hd + RAIL + m;
    let t0 = 0, t1 = 1;
    for (const [p, d, lim] of [[a.x - bd.x, b.x - a.x, X], [a.z - bd.z, b.z - a.z, Z]]) {
      if (Math.abs(d) < 1e-7) { if (Math.abs(p) >= lim) return false; continue; }
      let u0 = (-lim - p) / d, u1 = (lim - p) / d; if (u0 > u1) [u0, u1] = [u1, u0];
      t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
      if (t0 >= t1) return false;
    }
    return true;
  }
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => V(bd.x + sx * (bd.hw + RAIL + RING), 0, bd.z + sz * (bd.hd + RAIL + RING)));
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function waypoint(from, to) {
    if (!segHits(from, to, KEEP)) return to;
    let best = null, cost = Infinity;
    for (let i = 0; i < 4; i++) {
      const c1 = corners[i];
      if (segHits(from, c1, KEEP)) continue;
      if (!segHits(c1, to, KEEP)) { const c = d2(from, c1) + d2(c1, to); if (c < cost) { cost = c; best = c1; } continue; }
      for (const j of [(i + 1) % 4, (i + 3) % 4]) {
        const c2 = corners[j];
        if (segHits(c2, to, KEEP)) continue;
        const c = d2(from, c1) + d2(c1, c2) + d2(c2, to);
        if (c < cost) { cost = c; best = c1; }
      }
    }
    return best || to;
  }
  // quanto si esce dal tavolo (sponde comprese) andando da (x, z) lungo (dx, dz)
  function exitDist(x, z, dx, dz) {
    let t = Infinity;
    const X = bd.hw + RAIL, Z = bd.hd + RAIL, lx = x - bd.x, lz = z - bd.z;
    if (Math.abs(dx) > 1e-6) t = Math.min(t, ((dx > 0 ? X : -X) - lx) / dx);
    if (Math.abs(dz) > 1e-6) t = Math.min(t, ((dz > 0 ? Z : -Z) - lz) / dz);
    return Math.max(0, t);
  }
  // dove stare per questo tiro: dietro la bianca, fuori dalla sponda
  const shot = { p: V(), face: 0, t: 1.4 };
  function standFor() {
    const aim = pool.st.aim, b = pool.cueWorld(tmp);
    const t = THREE.MathUtils.clamp(exitDist(b.x, b.z, -aim.x, -aim.z) + 0.34, 1.25, 2.3);
    const face = Math.atan2(aim.x, aim.z);
    shot.p.set(b.x - aim.x * t + Math.cos(face) * 0.17, floorY + HIP_Y, b.z - aim.z * t - Math.sin(face) * 0.17);
    // mai dentro il tavolo: se la bianca è in mezzo, si resta sul bordo
    const X = bd.hw + RAIL + KEEP + 0.02, Z = bd.hd + RAIL + KEEP + 0.02, lx = shot.p.x - bd.x, lz = shot.p.z - bd.z;
    if (Math.abs(lx) < X && Math.abs(lz) < Z) { if (X - Math.abs(lx) < Z - Math.abs(lz)) shot.p.x = bd.x + Math.sign(lx || 1) * X; else shot.p.z = bd.z + Math.sign(lz || 1) * Z; }
    shot.face = face; shot.t = t;
    return shot;
  }

  /* ---------- camminata ---------- */
  function turn(to, dt, rate = 7) {
    let d = to - st.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const step = Math.sign(d) * Math.min(Math.abs(d), rate * dt);
    st.face += step;
    return Math.abs(d - step);
  }
  // un passo verso "to" (girando attorno al tavolo se serve); torna la distanza che resta
  function walk(to, dt, vmax, around = true) {
    const wp = around ? waypoint(st.pos, to) : to;
    const dx = wp.x - st.pos.x, dz = wp.z - st.pos.z, d = Math.hypot(dx, dz);
    const rest = wp === to ? d : d + d2(wp, to);
    const want = Math.min(vmax, rest * 5 + 0.15);
    st.speed += (want - st.speed) * Math.min(1, dt * 8);
    const stepLen = Math.min(d, st.speed * dt);
    if (d > 1e-4) {
      st.pos.x += (dx / d) * stepLen; st.pos.z += (dz / d) * stepLen;
      if (rest > 0.12) turn(Math.atan2(dx, dz), dt, 9);
      const before = Math.sin(st.phase);
      st.phase += stepLen / 0.36; st.moved = stepLen / Math.max(dt, 1e-4);
      if (onStep && Math.sign(before) !== Math.sign(Math.sin(st.phase))) onStep();
    }
    return rest - stepLen;
  }

  function setMode(m) { st.mode = m; st.t = 0; }

  // want: 'table' | 'seat'. aiming: è chino sulla stecca (guida accesa, carica o colpo)
  // hurry: lo si aspetta per tirare, allunga il passo
  function update(dt, want, aiming, t = 0, hurry = false, wcg = {}) {
    dt = Math.min(dt, 0.1);
    if (hurry && st.mode !== 'table' && st.mode !== 'seat') dt *= 1.6;
    const free = !pool.stickBusy();
    st.t += dt; st.moved = 0;
    let lean = 0, look = 0;
    const m = st.mode;
    if (m === 'seat') {
      if (want === 'table' || (want === 'arcade' && arcade) || (want === 'wc' && wc)) { r.busy = true; setMode('rise'); }
      else { if (free) { stick.position.lerp(standPos, 1 - Math.exp(-dt * 10)); stick.quaternion.slerp(standQ, 1 - Math.exp(-dt * 10)); } return; }
    }
    if (reducedMotion && want !== 'wc' && !WC_MODES.has(st.mode)) { // senza animazioni: si passa direttamente da seduto a pronto al tavolo
      if (want === 'table') { st.u = 1; st.hasCue = true; st.pos.copy(standFor().p); st.face = shot.face; setMode('table'); }
      else if (want === 'arcade' && arcade) { st.u = 1; st.hasCue = false; st.pos.copy(arcGo[arcGo.length - 1]); st.face = arcade.face; setMode('arc'); }
      else { finishSit(); if (free) { stick.position.copy(standPos); stick.quaternion.copy(standQ); } return; }
    }
    if (st.mode === 'rise') {
      st.u = Math.min(1, st.u + dt / 0.55);
      st.pos.lerpVectors(seat.pos, up0, smooth(st.u)); st.face = seat.face;
      if (want === 'seat') setMode('sit'); else if (st.u >= 1) { if (want === 'wc') { st.wi = 1; setMode('toWc'); } else if (want === 'arcade') { st.wi = 1; setMode('toArc'); } else setMode('toCue'); }
    } else if (st.mode === 'toCue') {
      if (want !== 'table') setMode('toSeat');
      else if (walk(cueSpot, dt, 2.1, false) < 0.05) setMode('grab');
    } else if (st.mode === 'grab') {
      turn(Math.atan2(stand.x - st.pos.x, stand.z - st.pos.z), dt, 9);
      st.hold = Math.min(1, st.hold + dt / 0.26);
      if (st.t > 0.3) st.hasCue = true;
      if (st.t > 0.46) setMode(want !== 'table' ? 'drop' : 'toTable');
    } else if (st.mode === 'toTable') {
      if (want === 'seat') setMode('toDrop');
      else if (walk(standFor().p, dt, 2.6) < 0.08) setMode('table');
    } else if (st.mode === 'table') {
      const S = standFor();
      const far = d2(st.pos, S.p);
      // si china solo quando è al suo posto; se la mira gira dall'altra parte, si rialza e fa il giro del tavolo
      const settle = aiming && far < 0.4;
      if (aiming || far > 1.2) { walk(S.p, dt, 2.8); if (far < 0.5) turn(S.face, dt, 8); }
      st.k += ((settle ? 1 : 0) - st.k) * Math.min(1, dt * (settle ? 6 : 4));
      st.tDist = S.t;
      lean = st.k; look = 1 - st.k;
      if (want !== 'table' && !aiming && free) setMode('toDrop');
    } else if (st.mode === 'toDrop') {
      st.k += (0 - st.k) * Math.min(1, dt * 5);
      if (want === 'table') setMode('toTable');
      else if (walk(cueSpot, dt, 2.2) < 0.05) setMode('drop');
    } else if (st.mode === 'drop') {
      turn(Math.atan2(stand.x - st.pos.x, stand.z - st.pos.z), dt, 9);
      if (st.t > 0.22) st.hasCue = false;
      if (st.t > 0.3) st.hold = Math.max(0, st.hold - dt / 0.3);
      if (st.t > 0.62) setMode(want === 'table' ? 'grab' : 'toSeat');
    } else if (st.mode === 'toSeat') {
      if (want === 'table') setMode('toCue');
      else if (want === 'wc' && wc) { st.wi = 1; setMode('toWc'); }
      else if (want === 'arcade' && arcade) { st.wi = 1; setMode('toArc'); }
      else if (walk(up0, dt, 1.9, false) < 0.05 && turn(seat.face, dt, 6) < 0.06) setMode('sit');
    } else if (st.mode === 'sit') {
      turn(seat.face, dt, 6);
      st.u = Math.max(0, st.u - dt / 0.6);
      st.pos.lerpVectors(seat.pos, up0, smooth(st.u));
      if (want === 'table' || (want === 'arcade' && arcade) || (want === 'wc' && wc)) setMode('rise');
      else if (st.u <= 0) { finishSit(); return; }
    } else if (st.mode === 'toArc') {
      // il percorso in ordine fino ai comandi; se cambia idea torna indietro per la stessa strada
      if (want !== 'arcade') { st.wi = Math.max(0, st.wi - 1); setMode('fromArc'); }
      else { const last = st.wi >= arcGo.length - 1; if (walk(arcGo[st.wi], dt, 2.4, false) < (last ? 0.04 : 0.25)) { if (last) setMode('arc'); else st.wi++; } }
    } else if (st.mode === 'arc') {
      walk(arcGo[arcGo.length - 1], dt, 1, false);
      turn(arcade.face, dt, 6);
      if (want !== 'arcade') { st.wi = arcGo.length - 2; setMode('fromArc'); }
    } else if (st.mode === 'fromArc') {
      if (want === 'arcade') { st.wi = Math.min(arcGo.length - 1, st.wi + 1); setMode('toArc'); }
      else if (walk(arcGo[st.wi], dt, 2.4, false) < (st.wi > 0 ? 0.25 : 0.05)) { if (st.wi > 0) st.wi--; else setMode(want === 'table' ? 'toCue' : 'toSeat'); }
    } else if (WC_MODES.has(st.mode)) {
      wcStep(dt, want, wcg);
    }
    if (st.mode !== 'table') st.k += (0 - st.k) * Math.min(1, dt * 5);
    lean = st.k;

    /* ----- posa in piedi ----- */
    const w = Math.min(1, st.moved / 1.4);              // quanto sta camminando
    const ph = st.phase;
    const bob = Math.abs(Math.sin(ph)) * 0.022 * w;
    if (st.mode !== 'rise' && st.mode !== 'sit') st.pos.y = floorY + HIP_Y;
    root.position.copy(st.pos); root.position.y += bob - lean * 0.03;
    if (parent) parent.worldToLocal(root.position);
    root.rotation.set(0, st.face, 0);
    for (const [L, s, o] of [[r.legL, 1, 0], [r.legR, -1, Math.PI]]) {
      const a = Math.sin(ph + o), lift = Math.max(0, Math.cos(ph + o));
      L.hip.rotation.set(-0.08 - a * 0.48 * w - lean * 0.05, 0, s * 0.06);
      L.knee.rotation.set(0.14 + lift * 0.75 * w + lean * 0.1, 0, 0);
      L.foot.rotation.set(-0.06 - lean * 0.05, 0, 0);
    }
    const kL = smooth(lean);
    const bend = 0.25 + 0.75 * THREE.MathUtils.clamp((st.tDist - 1.0) / 0.9, 0.6, 1);
    r.torso.rotation.set(bend * kL + 0.03 * (1 - kL) + 0.05 * w, Math.sin(ph) * 0.06 * w, 0);
    r.neck.rotation.set(-0.25 * kL, 0, 0);
    const kA0 = smooth(st.kA);
    r.head.rotation.set(-0.7 * kL + Math.sin(t * 0.7) * 0.03 * look + 0.22 * kA0, Math.sin(t * 0.43) * 0.22 * look * (1 - w) * (1 - kA0), 0);
    root.updateMatrixWorld(true);

    /* ----- stecca e braccia ----- */
    if (free) {
      const f = 1 - Math.exp(-dt * 14);
      if (st.hasCue) { heldPose(0.02 + 0.05 * w); stick.position.lerp(heldPos, f); stick.quaternion.slerp(heldQ, f); }
      else { stick.position.lerp(standPos, f); stick.quaternion.slerp(standQ, f); }
    }
    stick.updateWorldMatrix(true, false);
    // mano destra: impugna la stecca (in piedi a metà asta, al tiro vicino al calcio)
    const gripAim = THREE.MathUtils.clamp(st.tDist - 0.2, 0.9, 1.32);
    const gripX = THREE.MathUtils.lerp(0.46, gripAim, free ? 0 : Math.max(kL, 0.35));
    const hold = st.mode === 'grab' || st.mode === 'drop' ? smooth(st.hold) : st.hasCue ? 1 : 0;
    reach(r.armR, stick.localToWorld(tmp.set(gripX, 0, 0)), tmp2.set(-0.35, -0.3 + 1.3 * kL, -0.9 + 0.3 * kL), hold, 0.2);
    // mano sinistra: il ponte sul panno davanti alla bianca (o sulla sponda); camminando, il braccio oscilla
    const aim = pool.st.aim, b = pool.cueWorld(tmp);
    const db = THREE.MathUtils.clamp(st.tDist - 0.82, 0.18, 0.55);
    tgt.set(b.x - aim.x * db, pool.feltY + 0.035, b.z - aim.z * db);
    if (exitDist(b.x, b.z, -aim.x, -aim.z) < db) tgt.y = pool.feltY + 0.075;
    // ai comandi del cabinato: sinistra sulla leva, destra sui tasti (e li preme)
    st.kA += ((st.mode === 'arc' ? 1 : 0) - st.kA) * Math.min(1, dt * 5);
    const kA = smooth(st.kA);
    if (kA > 0.01 && arcade) {
      if (st.press) { st.press.t += dt; if (st.press.t > 0.35) st.press = null; }
      const pi = st.press ? st.press.i : 1, tap = st.press ? Math.sin(Math.min(1, st.press.t / 0.35) * Math.PI) : 0;
      const bt = arcade.btn(pi, tmp); bt.y += 0.07 - tap * 0.06 + Math.sin(t * 2.3) * 0.004;
      reach(r.armR, bt, tmp2.set(-0.6, -0.8, -0.2), kA, 0.3);
      const sk = arcade.stick(tgt); sk.y += 0.06; sk.x += Math.sin(t * 1.7) * 0.012;
      reach(r.armL, sk, tmp2.set(0.6, -0.8, -0.2), kA, 0.3);
    } else {
      reach(r.armL, tgt, tmp2.set(1, -0.6, 0.2), kL);
      r.armL.sh.rotation.x += Math.sin(ph + Math.PI) * 0.4 * w * (1 - kL);
    }

    // bussa: la mano destra sulla libreria, tre colpi
    const kk = wcg.knock;
    if (kk != null && kk >= 0 && kk < 1.3 && wc?.knockAt) {
      const e = Math.sin(Math.min(1, kk / 1.3) * Math.PI), tap = Math.max(0, Math.sin(kk * 15)) * 0.05;
      tmp.copy(wc.knockAt); tmp.z += 0.04 + tap;
      reach(r.armR, tmp, tmp2.set(-1, -0.6, -0.4), Math.min(1, e * 1.6), 0.6);
    }
    /* ----- alzarsi e sedersi: si sfuma dalla posa seduta ----- */
    if (st.u < 1) { const e = smooth(st.u); joints.forEach((j, i) => { qT.copy(j.quaternion); j.quaternion.slerpQuaternions(seatQ[i], qT, e); }); }
  }
  // la gita al bagno, passo per passo (stessa logica di Massimo). g: { gate, wait, out }
  function wcStep(dt, want, g) {
    const giveUp = () => { st.wi = wcGo.length - 2; setMode('fromWc'); };
    const m = st.mode;
    if (m === 'toWc') {
      if (want !== 'wc') { st.wi = Math.min(st.wi, wcGo.length - 2); setMode('fromWc'); return; }
      const last = st.wi >= wcGo.length - 1;
      if (walk(wcGo[st.wi], dt, 2.2, false) < (last ? 0.05 : 0.25)) { if (last) setMode('door'); else st.wi++; }
    } else if (m === 'door') {
      turn(Math.PI, dt, 6);
      if (want !== 'wc') giveUp();
      else if (g.wait && st.t > 1.6) setMode('wait');
      else if (g.gate) setMode('enter');
    } else if (m === 'wait') {
      if (want !== 'wc') giveUp();
      else if (!g.wait) setMode('toDoor');
      else if (walk(wcW, dt, 1.3, false) < 0.05) turn(Math.atan2(wcK.x - wcW.x, wcK.z - wcW.z), dt, 5);
    } else if (m === 'toDoor') {
      if (want !== 'wc') giveUp();
      else if (walk(wcK, dt, 1.3, false) < 0.05) setMode('door');
    } else if (m === 'enter') {
      const to = st.wi === 0 ? wcS : wcI;
      if (walk(to, dt, 1.2, false) < (st.wi === 0 ? 0.12 : 0.05)) { if (st.wi === 0) st.wi = 1; else { st.wi = 0; setMode('in'); } }
    } else if (m === 'in') {
      turn(-Math.PI / 2, dt, 4);
      if (g.out) setMode('exit');
    } else if (m === 'exit') {
      const to = st.wi === 0 ? wcS : wcK;
      if (walk(to, dt, 1.3, false) < (st.wi === 0 ? 0.12 : 0.1)) { if (st.wi === 0) st.wi = 1; else giveUp(); }
    } else if (m === 'fromWc') {
      if (walk(wcGo[st.wi], dt, 2.2, false) < (st.wi > 0 ? 0.25 : 0.04)) {
        if (st.wi > 0) st.wi--;
        else if (want === 'table') setMode('toCue');
        else if (want === 'arcade' && arcade) { st.wi = 1; setMode('toArc'); }
        else if (want === 'wc') { st.wi = 1; setMode('toWc'); }
        else setMode('toSeat');
      }
    }
  }
  function finishSit() {
    st.u = 0; st.k = 0; st.hasCue = false; st.hold = 0; st.speed = 0; st.kA = 0; st.press = null;
    st.pos.copy(seat.pos); st.face = seat.face;
    root.position.copy(seat.pos); root.rotation.set(0, seat.face, 0);
    joints.forEach((j, i) => j.quaternion.copy(seatQ[i]));
    r.busy = false;
    setMode('seat');
  }

  // al suo posto di tiro: solo allora la stecca va sulla bianca
  const inPlace = () => st.mode === 'table' && d2(st.pos, standFor().p) < 0.45;
  // preme il tasto i (0 = ◀, 1 = ▶) se è ai comandi
  const press = (i) => { if (st.mode === 'arc') st.press = { i, t: 0 }; };
  return { root, st, update, press, atTable: () => st.mode === 'table', atArcade: () => st.mode === 'arc', onWc: () => WC_MODES.has(st.mode), seated: () => st.mode === 'seat', inPlace };
}
