// Biliardo giocabile: fisica 2D sul piano del panno, tiro dell'utente, guida di mira.
// - Passo fisso a 240 Hz (scorrevole anche a 30 fps): attrito di rotolamento + resistenza dell'aria del panno,
//   urti elastici fra palle di uguale massa (restituzione 0,94), sponde che restituiscono il 72% e frenano un poco
//   il moto lungo la sponda, sei buche che "inghiottono" la palla quando il suo centro entra nella bocca.
// - Le palle rotolano davvero: la rotazione segue lo spazio percorso (angolo = distanza / raggio).
// - Nessun tiro automatico: la stecca si allinea dietro la bianca, l'utente tira indietro (trascinando sul tavolo
//   o con il cursore di potenza) e rilascia. La guida mostra la traiettoria, la palla fantasma e dove va la colpita.
// - Suoni sintetizzati (Web Audio, dal bus di sound.js): schiocco fra palle, colpo sordo in sponda, buca.
import * as THREE from 'three';
import { BALL_R, TABLE } from './models/pool.js';
import { playSample } from './samples.js';

const R = BALL_R;
const HZ = 240, H = 1 / HZ;
const ROLL = 0.42; // decelerazione di rotolamento (m/s²)
const DRAG = 0.2; // resistenza proporzionale alla velocità (1/s)
const E_BALL = 0.94, E_RAIL = 0.72;
const VMAX = 3.4; // velocità della bianca a piena potenza (m/s)
const STOP = 0.006;

function dashTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 1, 34, 6);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createBilliards({ gsap, zone, reducedMotion = false, audio = () => null, onPot, onScratch, onRest, onShot }) {
  const C = zone.center; // centro del piano all'altezza dei centri delle palle
  const hw = TABLE.w / 2, hd = TABLE.d / 2;
  const XM = hw - R, ZM = hd - R;
  // bocche delle buche, come nel modello (models/pool.js): sponde lunghe fra |x| = SIDE e CORX, corte fino a |z| = CORZ
  const SIDE = 0.075, CORX = hw - 0.075, CORZ = hd - 0.1;
  const jaws = [];
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) jaws.push([sx * SIDE, sz * hd], [sx * CORX, sz * hd], [sx * hw, sz * CORZ]);
  const JAW_R = 0.006;
  // dove si mira per mandare in buca: la bocca (fra le punte delle sponde), non il centro del foro oltre la sponda
  const mouths = [];
  for (const sz of [-1, 1]) { mouths.push({ x: 0, z: sz * hd }); for (const sx of [-1, 1]) mouths.push({ x: sx * (hw - 0.035), z: sz * (hd - 0.035) }); }
  const feltY = C.y - R + 0.004;
  const pockets = zone.pockets.map((p, k) => ({ x: p.x - C.x, z: p.z - C.z, r: k === 1 || k === 4 ? 0.071 : 0.079 }));

  // tutte le palle: la bianca, le quattro del metodo, le dieci del triangolo
  const balls = [];
  const add = (mesh, n, step = -1) => {
    const b = { mesh, n, step, cue: n === 0, x: mesh.position.x - C.x, z: mesh.position.z - C.z, vx: 0, vz: 0, on: true, sink: null, px: 0, pz: 0 };
    b.home = { x: b.x, z: b.z, q: mesh.quaternion.clone() };
    balls.push(b);
    return b;
  };
  const cue = add(zone.cueBall, 0);
  zone.balls.forEach((m, i) => add(m, i + 1, i));
  (zone.rackBalls || []).forEach((m) => add(m, m.userData.n || 9));

  /* ---------- guida di mira ---------- */
  const guide = new THREE.Group();
  guide.visible = false;
  zone.group.add(guide);
  const ribbon = (w, op) => {
    const tex = dashTexture();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: '#ffffff', transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
    m.geometry.rotateX(-Math.PI / 2);
    m.userData = { tex, w, noAO: true };
    m.renderOrder = 3;
    guide.add(m);
    return m;
  };
  const lineMain = ribbon(0.012, 0.9), lineObj = ribbon(0.01, 0.75), lineCue = ribbon(0.008, 0.45);
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
  const ghostRing = new THREE.Mesh(new THREE.RingGeometry(R * 0.92, R * 1.08, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  ghost.userData.noAO = true; ghostRing.userData.noAO = true;
  guide.add(ghost, ghostRing);
  const setRibbon = (m, x0, z0, x1, z1) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    m.visible = len > 0.01;
    if (!m.visible) return;
    m.position.set(C.x + (x0 + x1) / 2, feltY, C.z + (z0 + z1) / 2);
    m.rotation.y = -Math.atan2(dz, dx);
    m.scale.set(len, 1, m.userData.w);
    m.userData.tex.repeat.x = len / 0.045;
  };

  /* ---------- stato del tiro ---------- */
  const st = { moving: false, aim: { x: 1, z: 0 }, power: 0.5, pull: 0, cooling: false, potted: [], scratch: false, shot: 0 };
  const stick = zone.cue;
  const stickAt = { on: false };
  let shotTl = null;

  // dove va la bianca: primo contatto con una palla (palla fantasma) o con una sponda
  function trace(dx, dz) {
    let best = Infinity, hitBall = null;
    for (const b of balls) {
      if (b === cue || !b.on || b.sink) continue;
      const ox = b.x - cue.x, oz = b.z - cue.z;
      const t = ox * dx + oz * dz;
      if (t <= 0) continue;
      const d2 = ox * ox + oz * oz - t * t, rr = 4 * R * R;
      if (d2 > rr) continue;
      const tt = t - Math.sqrt(rr - d2);
      if (tt < best) { best = tt; hitBall = b; }
    }
    // sponde
    let tr = Infinity, nx = 0, nz = 0;
    if (dx > 1e-6) { const t = (XM - cue.x) / dx; if (t < tr) { tr = t; nx = -1; nz = 0; } }
    if (dx < -1e-6) { const t = (-XM - cue.x) / dx; if (t < tr) { tr = t; nx = 1; nz = 0; } }
    if (dz > 1e-6) { const t = (ZM - cue.z) / dz; if (t < tr) { tr = t; nx = 0; nz = -1; } }
    if (dz < -1e-6) { const t = (-ZM - cue.z) / dz; if (t < tr) { tr = t; nx = 0; nz = 1; } }
    if (hitBall && best < tr) return { t: best, ball: hitBall };
    return { t: tr, nx, nz };
  }
  function drawGuide() {
    const { x: dx, z: dz } = st.aim;
    const h = trace(dx, dz);
    const gx = cue.x + dx * h.t, gz = cue.z + dz * h.t;
    setRibbon(lineMain, cue.x + dx * R * 1.2, cue.z + dz * R * 1.2, gx - dx * R, gz - dz * R);
    ghost.position.set(C.x + gx, C.y, C.z + gz);
    ghostRing.position.set(C.x + gx, feltY + 0.001, C.z + gz);
    if (h.ball) {
      // la colpita parte lungo la linea dei centri; la bianca devia sulla tangente
      let nx = h.ball.x - gx, nz = h.ball.z - gz; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const cosA = Math.max(0, dx * nx + dz * nz);
      const L = 0.12 + 0.38 * cosA * (0.4 + st.power * 0.6);
      setRibbon(lineObj, h.ball.x + nx * R * 1.1, h.ball.z + nz * R * 1.1, h.ball.x + nx * (R + L), h.ball.z + nz * (R + L));
      let tx = dx - nx * cosA, tz = dz - nz * cosA; const tl = Math.hypot(tx, tz);
      if (tl > 0.05) { tx /= tl; tz /= tl; const Lc = 0.2 * tl; setRibbon(lineCue, gx + tx * R * 1.2, gz + tz * R * 1.2, gx + tx * (R + Lc), gz + tz * (R + Lc)); } else lineCue.visible = false;
      ghost.visible = true;
    } else {
      // rimbalzo sulla sponda
      const rx = h.nx ? -dx : dx, rz = h.nz ? -dz : dz;
      setRibbon(lineObj, gx + rx * R, gz + rz * R, gx + rx * 0.3, gz + rz * 0.3);
      lineCue.visible = false;
      ghost.visible = true;
    }
  }

  // la stecca dietro la bianca, a una distanza che cresce con la potenza
  const tmpQ = new THREE.Quaternion(), axis = new THREE.Vector3();
  function placeStick(gap, instant = false) {
    const { x: dx, z: dz } = st.aim;
    const px = C.x + cue.x - dx * (R + gap), pz = C.z + cue.z - dz * (R + gap), py = C.y + 0.012;
    const ry = Math.atan2(dz, -dx);
    if (instant || reducedMotion) { gsap.killTweensOf(stick.position); gsap.killTweensOf(stick.rotation); stick.position.set(px, py, pz); stick.rotation.set(0, ry, 0.085); return; }
    // rotazione sul percorso più corto
    let cy = stick.rotation.y; while (ry - cy > Math.PI) cy += Math.PI * 2; while (ry - cy < -Math.PI) cy -= Math.PI * 2; stick.rotation.y = cy;
    gsap.to(stick.position, { x: px, y: py, z: pz, duration: 0.45, ease: 'power3.out', overwrite: true });
    gsap.to(stick.rotation, { x: 0, y: ry, z: 0.085, duration: 0.45, ease: 'power3.out', overwrite: true });
  }
  function stickTo(on) {
    if (on === stickAt.on) return;
    stickAt.on = on;
    if (on) { placeStick(0.06 + st.pull * 0.26); return; }
    // a tiro finito la stecca non torna sul panno: la riprende in mano Guglielmo (guglielmo.js)
    gsap.killTweensOf(stick.position); gsap.killTweensOf(stick.rotation);
  }
  const stickBusy = () => stickAt.on;

  /* ---------- API di mira ---------- */
  const ready = () => !st.moving && !st.cooling && cue.on && !cue.sink;
  function setAim(dx, dz, power = st.power, { pull = null } = {}) {
    const l = Math.hypot(dx, dz);
    if (l < 1e-6) return;
    st.aim.x = dx / l; st.aim.z = dz / l;
    st.power = Math.max(0, Math.min(1, power));
    if (pull !== null) st.pull = pull;
    if (!ready()) return;
    if (stickAt.on) placeStick(0.06 + st.pull * 0.26, true);
    drawGuide();
  }
  // mira verso un punto del mondo (il puntatore sul tavolo)
  function aimAt(wx, wz) { setAim(wx - (C.x + cue.x), wz - (C.z + cue.z)); }
  // aiuto: mira alla palla i del metodo, verso la buca con il colpo più dritto (non tira)
  function aimBall(step) {
    const b = balls.find((x) => x.step === step);
    if (!b || !b.on || b.sink) return false;
    let best = null;
    for (const p of mouths) {
      let ux = p.x - b.x, uz = p.z - b.z; const ul = Math.hypot(ux, uz); ux /= ul; uz /= ul;
      const gx = b.x - ux * 2 * R, gz = b.z - uz * 2 * R;
      let ax = gx - cue.x, az = gz - cue.z; const al = Math.hypot(ax, az); ax /= al; az /= al;
      const cut = ax * ux + az * uz; // 1 = colpo dritto
      const h = trace(ax, az);
      if (h.ball !== b) continue;
      if (cut < 0.2) continue;
      // le linee pulite vincono sempre; se non ce n'è nessuna resta il colpo migliore, difficile
      const score = cut * 2 - ul * 0.3 - al * 0.2 + (reaches(b, ux, uz, ul) ? 10 : 0);
      if (!best || score > best.score) best = { score, ax, az };
    }
    if (!best) { const ax = b.x - cue.x, az = b.z - cue.z; setAim(ax, az); return true; }
    setAim(best.ax, best.az);
    return true;
  }
  // la palla colpita arriva in buca su quella linea? niente palle in mezzo, e la sponda la incontra solo dentro la bocca
  function reaches(b, ux, uz, len) {
    for (const o of balls) {
      if (o === b || o.cue || !o.on || o.sink) continue;
      const ox = o.x - b.x, oz = o.z - b.z, t = ox * ux + oz * uz;
      if (t <= 0 || t > len) continue;
      if (Math.abs(ox * uz - oz * ux) < 2 * R) return false;
    }
    let t = Infinity, side = '';
    if (Math.abs(ux) > 1e-6) { const tx = ((ux > 0 ? XM : -XM) - b.x) / ux; if (tx < t) { t = tx; side = 'x'; } }
    if (Math.abs(uz) > 1e-6) { const tz = ((uz > 0 ? ZM : -ZM) - b.z) / uz; if (tz < t) { t = tz; side = 'z'; } }
    if (t >= len) return true;
    const x = Math.abs(b.x + ux * t), z = Math.abs(b.z + uz * t);
    return side === 'z' ? (x < SIDE - 0.006 || x > CORX + 0.006) : z > CORZ + 0.006;
  }
  function showGuide(on) {
    const v = on && ready();
    guide.visible = v;
    if (v) drawGuide();
  }
  // la stecca va dietro la bianca solo quando chi gioca è al suo posto (lo decide main.js): altrimenti resta in mano.
  // Durante il colpo è della sua animazione: toglierla qui fermerebbe il tiro prima dell'impatto
  function holdStick(on) {
    if (st.cooling) return;
    stickTo(on && ready());
  }

  /* ---------- tiro ---------- */
  function shoot(power = st.power) {
    if (!ready()) return false;
    st.power = power = Math.max(0.04, Math.min(1, power));
    st.cooling = true;
    guide.visible = false;
    st.potted = []; st.scratch = false; st.shot++;
    const { x: dx, z: dz } = st.aim;
    const v = 0.25 + Math.pow(power, 1.3) * (VMAX - 0.25);
    const strike = () => {
      cue.vx = dx * v; cue.vz = dz * v;
      st.moving = true; st.cooling = false;
      sound('ball', Math.min(1, v / 2.2) * 0.9);
      if (onShot) onShot(power);
    };
    if (reducedMotion) { strike(); stickAt.on = true; stickTo(false); return true; }
    const back = 0.06 + Math.max(st.pull, power) * 0.26;
    stickAt.on = true;
    const p = (gap) => ({ x: C.x + cue.x - dx * (R + gap), z: C.z + cue.z - dz * (R + gap) });
    const a = p(back), b = p(-0.004), c = p(-0.06 - power * 0.06);
    // l'impatto è una chiamata del timeline, non l'onComplete di un tween: se un altro tween della stecca
    // sovrascrive questi, il colpo parte lo stesso
    const shot = st.shot;
    shotTl?.kill();
    gsap.killTweensOf(stick.position);
    shotTl = gsap.timeline()
      .to(stick.position, { x: a.x, z: a.z, duration: st.pull > 0.02 ? 0.05 : 0.3, ease: 'sine.inOut' })
      .to(stick.position, { x: b.x, z: b.z, duration: 0.05 + (1 - power) * 0.07, ease: 'power2.in' })
      .call(strike)
      .to(stick.position, { x: c.x, z: c.z, duration: 0.18, ease: 'power2.out' })
      .add(() => { if (shot !== st.shot) return; st.pull = 0; stickAt.on = true; stickTo(false); }, '+=0.25');
    return true;
  }

  /* ---------- suoni ---------- */
  let sndBudget = 0;
  function sound(kind, v) {
    const a = audio();
    if (!a || sndBudget > 6 || v < 0.03) return;
    sndBudget++;
    const { ctx, out } = a, t = ctx.currentTime + 0.005;
    if (kind === 'pocket' && playSample('pocket', out, { t, gain: 0.55 })) return;
    const g = ctx.createGain(); g.connect(out);
    if (kind === 'ball') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(3300 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(2200, t + 0.03);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 * v, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); o.start(t); o.stop(t + 0.06);
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 1150; const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.12 * v, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); o2.connect(g2).connect(out); o2.start(t); o2.stop(t + 0.04);
    } else if (kind === 'rail') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g); o.start(t); o.stop(t + 0.14);
    } else {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      o.connect(g); o.start(t); o.stop(t + 0.4);
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(900, t + 0.09); o2.frequency.exponentialRampToValueAtTime(500, t + 0.2);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0, t + 0.09); g2.gain.linearRampToValueAtTime(0.08, t + 0.1); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o2.connect(g2).connect(out); o2.start(t + 0.09); o2.stop(t + 0.26);
    }
  }

  /* ---------- fisica ---------- */
  function nearestPocket(b) {
    let best = pockets[0], bd = Infinity;
    for (const p of pockets) { const d = (b.x - p.x) ** 2 + (b.z - p.z) ** 2; if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function pot(b, p) {
    b.vx *= 0.35; b.vz *= 0.35;
    b.sink = { t: 0, x0: b.x, z0: b.z, px: p.x, pz: p.z };
    sound('pocket', 1);
    if (b.cue) st.scratch = true; else st.potted.push(b);
  }
  function step() {
    const n = balls.length;
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      if (!b.on || b.sink) continue;
      const s = Math.hypot(b.vx, b.vz);
      if (s > 0) {
        const ns = Math.max(0, s - (ROLL + DRAG * s) * H);
        if (ns < STOP) { b.vx = 0; b.vz = 0; } else { const k = ns / s; b.vx *= k; b.vz *= k; }
        b.x += b.vx * H; b.z += b.vz * H;
      }
    }
    // urti fra palle
    for (let i = 0; i < n; i++) {
      const a = balls[i];
      if (!a.on || a.sink) continue;
      for (let j = i + 1; j < n; j++) {
        const b = balls[j];
        if (!b.on || b.sink) continue;
        const dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz;
        if (d2 >= 4 * R * R || d2 < 1e-12) continue;
        // urto continuo: si riportano le due palle all'istante esatto del contatto dentro il passo,
        // così la normale (e quindi l'angolo della palla colpita) è quella vera e non quella della compenetrazione
        const rvx = a.vx - b.vx, rvz = a.vz - b.vz, rv2 = rvx * rvx + rvz * rvz;
        const dv = dx * rvx + dz * rvz;
        let back = 0;
        if (rv2 > 1e-10 && dv < 0) {
          const disc = dv * dv - rv2 * (d2 - 4 * R * R);
          if (disc >= 0) back = Math.min(H * 2, (dv + Math.sqrt(disc)) / rv2);
          if (back < 0) back = 0;
        }
        if (back > 0) { a.x -= a.vx * back; a.z -= a.vz * back; b.x -= b.vx * back; b.z -= b.vz * back; }
        const ex = a.x - b.x, ez = a.z - b.z, d = Math.hypot(ex, ez) || 1e-9, nx = ex / d, nz = ez / d;
        const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (vn < 0) {
          const J = -(1 + E_BALL) * vn * 0.5;
          a.vx += J * nx; a.vz += J * nz; b.vx -= J * nx; b.vz -= J * nz;
          sound('ball', Math.min(1, -vn / 2.2));
        }
        if (back > 0) { a.x += a.vx * back; a.z += a.vz * back; b.x += b.vx * back; b.z += b.vz * back; }
        // eventuale compenetrazione residua (palle ferme a contatto)
        const fx = a.x - b.x, fz = a.z - b.z, f = Math.hypot(fx, fz);
        if (f < 2 * R && f > 1e-9) { const over = (2 * R - f) * 0.5; a.x += fx / f * over; a.z += fz / f * over; b.x -= fx / f * over; b.z -= fz / f * over; }
      }
    }
    // buche e sponde
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      if (!b.on || b.sink) continue;
      let potted = false;
      for (const p of pockets) { const dx = b.x - p.x, dz = b.z - p.z; if (dx * dx + dz * dz < p.r * p.r) { pot(b, p); potted = true; break; } }
      if (potted) continue;
      const ax = Math.abs(b.x), az = Math.abs(b.z);
      // nella bocca di una buca la sponda non c'è: oltre la linea della sponda la palla cade
      const mouthZ = ax < SIDE || ax > CORX, mouthX = az > CORZ;
      if ((mouthZ && az > hd) || (mouthX && ax > hw)) { pot(b, nearestPocket(b)); continue; }
      if (b.x > XM && !mouthX) { b.x = XM - (b.x - XM); sound('rail', b.vx / 2.4); b.vx = -b.vx * E_RAIL; b.vz *= 0.94; }
      else if (b.x < -XM && !mouthX) { b.x = -XM + (-XM - b.x); sound('rail', -b.vx / 2.4); b.vx = -b.vx * E_RAIL; b.vz *= 0.94; }
      if (b.z > ZM && !mouthZ) { b.z = ZM - (b.z - ZM); sound('rail', b.vz / 2.4); b.vz = -b.vz * E_RAIL; b.vx *= 0.94; }
      else if (b.z < -ZM && !mouthZ) { b.z = -ZM + (-ZM - b.z); sound('rail', -b.vz / 2.4); b.vz = -b.vz * E_RAIL; b.vx *= 0.94; }
      // le punte delle sponde ai lati delle buche: una palla che entra storta ci sbatte
      if (ax > XM - 0.02 || az > ZM - 0.02) {
        for (const [jx, jz] of jaws) {
          const ex = b.x - jx, ez = b.z - jz, e2 = ex * ex + ez * ez, rr = R + JAW_R;
          if (e2 >= rr * rr || e2 < 1e-12) continue;
          const e = Math.sqrt(e2), nx = ex / e, nz = ez / e;
          b.x = jx + nx * rr; b.z = jz + nz * rr;
          const vn = b.vx * nx + b.vz * nz;
          if (vn < 0) { b.vx -= (1 + E_RAIL) * vn * nx; b.vz -= (1 + E_RAIL) * vn * nz; sound('rail', -vn / 2.4); }
        }
      }
    }
  }

  let acc = 0;
  function update(dt) {
    sndBudget = Math.max(0, sndBudget - dt * 40);
    if (!st.moving && !balls.some((b) => b.sink)) return;
    for (const b of balls) { b.px = b.x; b.pz = b.z; }
    acc += Math.min(dt, 0.1);
    let k = 0;
    while (acc >= H && k < 40) { step(); acc -= H; k++; }
    // posa delle palle e rotolamento
    let any = false;
    for (const b of balls) {
      if (!b.on) continue;
      if (b.sink) {
        // la palla scivola nella bocca della buca e cade
        const s = b.sink; s.t += dt;
        const e = Math.min(1, s.t / 0.16), f = Math.min(1, s.t / 0.42);
        b.x = s.x0 + (s.px - s.x0) * e; b.z = s.z0 + (s.pz - s.z0) * e;
        b.mesh.position.set(C.x + b.x, C.y - f * f * 0.11, C.z + b.z);
        if (f >= 1) { b.on = false; b.sink = null; b.mesh.visible = false; if (onPot && !b.cue) onPot(b); }
        any = true;
        continue;
      }
      const dx = b.x - b.px, dz = b.z - b.pz, d = Math.hypot(dx, dz);
      if (d > 1e-7) {
        axis.set(dz / d, 0, -dx / d);
        b.mesh.quaternion.premultiply(tmpQ.setFromAxisAngle(axis, d / R));
      }
      b.mesh.position.set(C.x + b.x, C.y, C.z + b.z);
      if (b.vx || b.vz) any = true;
    }
    if (st.moving && !any) {
      st.moving = false; acc = 0;
      const res = { potted: st.potted.slice(), scratch: st.scratch };
      if (st.scratch) respotCue();
      if (onRest) onRest(res);
    }
  }
  // la bianca in buca torna sul punto di partenza (o accanto, se è occupato)
  function respotCue() {
    let x = cue.home.x, z = cue.home.z;
    for (let k = 0; k < 30; k++) {
      if (balls.every((b) => b === cue || !b.on || Math.hypot(b.x - x, b.z - z) > 2.2 * R)) break;
      z += (k % 2 ? -1 : 1) * 0.09 * (k + 1);
      z = Math.max(-ZM, Math.min(ZM, z));
    }
    cue.x = x; cue.z = z; cue.vx = cue.vz = 0; cue.on = true; cue.sink = null;
    cue.mesh.visible = true;
    cue.mesh.position.set(C.x + x, C.y + (reducedMotion ? 0 : 0.2), C.z + z);
    if (!reducedMotion) gsap.to(cue.mesh.position, { y: C.y, duration: 0.6, ease: 'bounce.out' });
    if (onScratch) onScratch();
  }
  function rerack() {
    st.moving = false; st.cooling = false; acc = 0; st.pull = 0;
    for (const b of balls) {
      gsap.killTweensOf(b.mesh.position);
      b.vx = b.vz = 0; b.sink = null; b.on = true; b.mesh.visible = true;
      b.x = b.home.x; b.z = b.home.z;
      b.mesh.quaternion.copy(b.home.q);
      b.mesh.position.set(C.x + b.x, C.y + (reducedMotion ? 0 : 0.22), C.z + b.z);
      if (!reducedMotion) gsap.to(b.mesh.position, { y: C.y, duration: 0.7, delay: Math.random() * 0.15, ease: 'bounce.out' });
    }
    if (stickAt.on) placeStick(0.06);
  }
  // palla del metodo i già in buca?
  const isIn = (step) => { const b = balls.find((x) => x.step === step); return !!b && !b.on; };
  const cueWorld = (v = new THREE.Vector3()) => v.set(C.x + cue.x, C.y, C.z + cue.z);

  return { st, balls, cue, guide, stickBusy, holdStick, ready, setAim, aimAt, aimBall, showGuide, shoot, rerack, update, isIn, cueWorld, feltY, bounds: { x: C.x, z: C.z, hw, hd } };
}
