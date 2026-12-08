// Il barman: sta dietro il bancone, camicia bianca, gilet e grembiule scuri, papillon, capelli brizzolati
// pettinati all'indietro e baffi. Le mani seguono quello che tiene (le prende cocktail.js: bottiglie, shaker,
// mixing glass, cucchiaio, bicchiere) con l'IK a due ossa; si sposta lungo il bancone e si gira verso la parete
// delle bottiglie quando serve. Quando non prepara, passa il panno sul marmo e guarda chi arriva.
import * as THREE from 'three';
import { person } from './models/people.js';
import { createReach } from './ik.js';
import { rbox, sph, cyl, torus, mk, group } from './clay.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HIP_Y = 0.94;      // bacino in piedi (il pavimento del bar è a y 0)
const Z_HOME = 0.02;     // tra il mobile delle bottiglie (z -0,32) e il retro del bancone (z 0,36)
const TOP_Y = 1.06;      // piano in marmo, nel sistema del bar

export function createBarman({ M, bar, hands, reducedMotion = false }) {
  const root = person(M, { outfit: 'vest', hair: M.hairDark, beard: false, pose: 'lounge', look: 'barman' });
  const r = root.userData.rig;
  // materiali suoi, senza toccare quelli condivisi del rig
  const mat = {
    vest: new THREE.MeshStandardMaterial({ color: '#1c1b1f', roughness: 0.62 }),
    pants: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.8 }),
    hair: new THREE.MeshStandardMaterial({ color: '#9a948c', roughness: 0.55 }),
    apron: new THREE.MeshStandardMaterial({ color: '#3b2a20', roughness: 0.78 }),
    strap: new THREE.MeshStandardMaterial({ color: '#2a1c15', roughness: 0.6 }),
    tie: new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.4 }),
    cloth: new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.9 }),
  };
  const swap = new Map([[M.vest, mat.vest], [M.pantsNavy, mat.pants], [M.hairDark, mat.hair]]);
  root.traverse((o) => { if (o.isMesh && swap.has(o.material)) o.material = swap.get(o.material); });
  // papillon
  const bow = group(r.torso, [0, 0.49, 0.085]);
  for (const s of [-1, 1]) mk(cyl(0.004, 0.022, 0.04, 4), mat.tie, { parent: bow, pos: [s * 0.022, 0, 0], rot: [0, 0, s * Math.PI / 2] });
  mk(sph(0.01, 10, 8), mat.tie, { parent: bow });
  // grembiule lungo legato in vita
  mk(rbox(0.34, 0.62, 0.02, 0.01, 3), mat.apron, { parent: r.hips, pos: [0, -0.3, 0.14], rot: [0.06, 0, 0] });
  mk(rbox(0.38, 0.03, 0.29, 0.012, 3), mat.strap, { parent: r.hips, pos: [0, 0.04, 0] });
  // gambe in piedi
  for (const [L, s] of [[r.legL, 1], [r.legR, -1]]) { L.hip.rotation.set(-0.04, 0, s * 0.05); L.knee.rotation.set(0.06, 0, 0); L.foot.rotation.set(-0.02, 0, 0); }
  root.userData.dynamic = true;
  root.position.set(0, HIP_Y, Z_HOME);
  bar.add(root);

  // il panno sul marmo: lo muove la mano destra quando pulisce
  const cloth = mk(rbox(0.15, 0.008, 0.1, 0.004, 2), mat.cloth, { parent: bar, pos: [-0.01, TOP_Y + 0.004, 0.37] });
  cloth.userData.dynamic = true;

  const reach = createReach(r);
  const st = { x: 0, face: 0, kR: 0, kL: 0, greet: 0, t: Math.random() * 10, lean: 0, look: V(), lookOk: false };
  const tR = V(), tL = V(), lp = V(), w = V(), focus = V();
  const inv = new THREE.Matrix4();
  // punto tenuto (in coordinate del bar)
  // se l'oggetto ha un raggio di presa (shaker, vaso di mescola, bicchieri, bottiglie) il polso si ferma fuori dal
  // vetro, dal lato della spalla: la mano appoggia sul fianco invece di attraversarlo
  const GRIP_OFF = 0.075;
  const sw = V(), gd = V();
  const held = (h, out, arm) => {
    h.o.updateWorldMatrix(true, false);
    h.o.localToWorld(out.copy(h.p));
    const R = h.o.userData.gripR;
    if (R && arm) {
      arm.sh.getWorldPosition(sw);
      gd.subVectors(sw, out); gd.y = 0;
      const l = gd.length();
      if (l > 1e-4) out.addScaledVector(gd, (R + GRIP_OFF) / l);
    }
    return bar.worldToLocal(out);
  };
  const toWorld = (v) => bar.localToWorld(v);

  // camera: per guardare l'ospite quando non lavora
  function update(dt, camera) {
    dt = Math.min(dt, 0.05);
    st.t += dt;
    bar.updateWorldMatrix(true, false);
    const busy = !!(hands.R || hands.L);
    // dove lavora: media dei punti tenuti; a riposo davanti al panno
    let n = 0; focus.set(0, 0, 0);
    if (hands.R) { held(hands.R, tR, r.armR); focus.add(tR); n++; }
    if (hands.L) { held(hands.L, tL, r.armL); focus.add(tL); n++; }
    if (n) focus.multiplyScalar(1 / n);
    // a riposo: il panno disegna piccoli cerchi sul marmo
    const wipe = !busy && !reducedMotion;
    const cx = st.x - 0.16;
    if (!busy) {
      const a = st.t * 2.4;
      w.set(cx + Math.cos(a) * 0.07, TOP_Y + 0.004, 0.37 + Math.sin(a) * 0.025);
      if (wipe) { cloth.position.copy(w); cloth.rotation.y = Math.sin(a) * 0.3; }
      tR.set(cloth.position.x, TOP_Y + 0.035, cloth.position.z);
      tL.set(st.x + 0.24, TOP_Y + 0.03, 0.34);
      focus.set(st.x, TOP_Y, 0.5);
    }
    // saluta: la mano sinistra sale e fa cenno, poi torna sul marmo
    if (st.greet > 0) {
      st.greet -= dt;
      if (!busy) tL.set(st.x + 0.34 + Math.sin(st.t * 13) * 0.07, HIP_Y + 0.74, Z_HOME + 0.2);
    }
    // si sposta lungo il bancone: la mano destra (lato -x) arriva sul lavoro
    // a riposo torna al centro, nello spazio libero tra il jigger e la tonica
    const wantX = THREE.MathUtils.clamp(busy ? focus.x + (hands.R ? 0.12 : -0.12) : 0.15, -1.15, 1.15);
    const ease = 1 - Math.exp(-dt * (busy ? 5 : 1.5));
    st.x += (wantX - st.x) * ease;
    // si gira verso il lavoro (anche verso la parete, alle sue spalle)
    const dx = focus.x - st.x, dz = focus.z - Z_HOME;
    let wantFace = busy && Math.hypot(dx, dz) > 0.12 ? Math.atan2(dx, dz) : 0;
    if (!busy) wantFace = 0;
    let df = wantFace - st.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
    st.face += df * (1 - Math.exp(-dt * 7));
    // passetto sul posto quando si sposta o si gira: le gambe alternano
    const moving = Math.abs(wantX - st.x) > 0.03 || Math.abs(df) > 0.2;
    const step = moving ? Math.sin(st.t * 12) * 0.22 : 0;
    r.legL.hip.rotation.x = -0.04 + step; r.legR.hip.rotation.x = -0.04 - step;
    r.legL.knee.rotation.x = 0.06 + Math.max(0, -step) * 1.2; r.legR.knee.rotation.x = 0.06 + Math.max(0, step) * 1.2;
    root.position.set(st.x, HIP_Y + (moving ? Math.abs(Math.sin(st.t * 12)) * 0.012 : 0), Z_HOME);
    root.rotation.set(0, st.face, 0);
    // si piega quando lavora basso o lontano
    const fy = busy ? focus.y : TOP_Y;
    const reachH = Math.hypot(focus.x - st.x, focus.z - Z_HOME);
    const wantLean = THREE.MathUtils.clamp((1.32 - fy) * 0.9 + (reachH - 0.3) * 0.5, 0, 0.42) + (busy ? 0 : 0.12);
    st.lean += (wantLean - st.lean) * (1 - Math.exp(-dt * 5));
    const breathe = Math.sin(st.t * 1.6) * 0.012;
    r.torso.rotation.set(st.lean + breathe, 0, 0);
    root.updateMatrixWorld(true);
    // mani: sfumano tra riposo e presa
    st.kR += ((hands.R || wipe ? 1 : 0) - st.kR) * (1 - Math.exp(-dt * 9));
    st.kL += ((hands.L || !busy ? 1 : 0) - st.kL) * (1 - Math.exp(-dt * 9));
    reach(r.armR, toWorld(lp.copy(tR)), V(-0.6, -1, -0.5), st.kR, 0.15);
    reach(r.armL, toWorld(lp.copy(tL)), V(0.6, -1, -0.5), st.kL, 0.15);
    // lo sguardo: sul lavoro, sull'ospite a riposo o quando serve il bicchiere
    const lk = hands.look;
    if (lk && lk !== 'guest' && lk.isObject3D) lk.getWorldPosition(lp);
    else if (camera) lp.copy(camera.position);
    else toWorld(lp.set(st.x, 1.6, 3));
    if (!st.lookOk) { st.look.copy(lp); st.lookOk = true; }
    st.look.lerp(lp, 1 - Math.exp(-dt * 6));
    r.neck.updateWorldMatrix(true, false);
    inv.copy(r.neck.parent.matrixWorld).invert();
    const L = st.look.clone().applyMatrix4(inv).sub(r.neck.position);
    const yaw = THREE.MathUtils.clamp(Math.atan2(L.x, L.z), -0.9, 0.9);
    const pitch = THREE.MathUtils.clamp(-Math.atan2(L.y - 0.15, Math.hypot(L.x, L.z)), -0.5, 0.75);
    r.neck.rotation.set(pitch * 0.4, yaw * 0.6, 0);
    r.head.rotation.set(pitch * 0.6, yaw * 0.4, 0);
  }
  // il saluto a chi arriva o lo clicca
  const greet = () => { st.greet = reducedMotion ? 0 : 1.5; };
  return { root, update, st, cloth, greet };
}
