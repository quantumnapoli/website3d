// Guglielmo al biliardo: quando si mira lascia la poltrona e tira lui. Sta dietro la palla bianca, fuori dalla sponda,
// piegato sul tavolo; la mano del ponte poggia sul panno davanti alla bianca, l'altra impugna la stecca e la segue
// mentre carica e colpisce (IK a due ossa sulle braccia del rig di models/people.js).
import * as THREE from 'three';
import { person } from './models/people.js';
import { createReach } from './ik.js';

const HIP_Y = 0.92;              // altezza del bacino in piedi, gambe appena piegate
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createCuePlayer({ M, parent, pool, stick, floorY = 0.025, gsap, reducedMotion = false }) {
  const root = person(M, { outfit: 'vest', hair: M.hairDark, beard: true, pose: 'lounge' });
  const r = root.userData.rig;
  root.visible = false;
  parent.add(root);
  // gambe in piedi
  for (const [L, s] of [[r.legL, 1], [r.legR, -1]]) { L.hip.rotation.set(-0.1, 0, s * 0.07); L.knee.rotation.set(0.18, 0, 0); L.foot.rotation.set(-0.08, 0, 0); }

  const bd = pool.bounds, RAIL = 0.14;
  const st = { k: 0, want: 0, pos: V(), face: 0, placed: false, lean: 0 };
  const tgt = V();

  // quanto si esce dal tavolo (sponde comprese) andando da (x, z) lungo (dx, dz)
  function exitDist(x, z, dx, dz) {
    let t = Infinity;
    const X = bd.hw + RAIL, Z = bd.hd + RAIL, lx = x - bd.x, lz = z - bd.z;
    if (Math.abs(dx) > 1e-6) t = Math.min(t, ((dx > 0 ? X : -X) - lx) / dx);
    if (Math.abs(dz) > 1e-6) t = Math.min(t, ((dz > 0 ? Z : -Z) - lz) / dz);
    return Math.max(0, t);
  }
  const reach = createReach(r);

  // dove stare per questo tiro
  function standFor(aim) {
    const b = pool.cueWorld(V());
    const t = THREE.MathUtils.clamp(exitDist(b.x, b.z, -aim.x, -aim.z) + 0.3, 1.25, 2.3);
    const face = Math.atan2(aim.x, aim.z);
    const left = V(Math.cos(face), 0, -Math.sin(face));
    const p = b.clone().addScaledVector(V(aim.x, 0, aim.z), -t).addScaledVector(left, 0.17);
    p.y = floorY + HIP_Y;
    return { p, face, t };
  }

  // present: Guglielmo è al tavolo (si è al biliardo); aiming: è chino sulla stecca
  function update(dt, present, aiming) {
    root.visible = present;
    if (!present) { st.placed = false; st.k = 0; return; }
    st.k += ((aiming ? 1 : 0) - st.k) * Math.min(1, dt * (aiming ? 5 : 3));
    const aim = pool.st.aim;
    const S = aiming || !st.placed ? standFor(aim) : { p: st.pos.clone(), face: st.face, t: st.t ?? 1.4 };
    st.t = S.t;
    // giro del tavolo: se la posizione nuova è lontana, ci arriva con un piccolo salto (giocattolo di clay)
    if (!st.placed || st.pos.distanceTo(S.p) > 0.9) {
      st.pos.copy(S.p); st.face = S.face; st.placed = true;
      if (!reducedMotion && gsap) gsap.fromTo(root.scale, { x: 1.06, y: 0.88, z: 1.06 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
    } else {
      const f = 1 - Math.exp(-dt * 10);
      st.pos.lerp(S.p, f);
      let df = S.face - st.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
      st.face += df * f;
    }
    root.position.copy(st.pos);
    root.rotation.set(0, st.face, 0);
    // chino sul tavolo: più lontano sta, più si allunga
    const k = THREE.MathUtils.smoothstep(st.k, 0, 1);
    const lean = 0.25 + 0.75 * THREE.MathUtils.clamp((S.t - 1.0) / 0.9, 0.6, 1);
    r.torso.rotation.set(lean * k + 0.02 * (1 - k), 0, 0);
    r.neck.rotation.set(-0.25 * k, 0, 0);
    r.head.rotation.set(-0.7 * k, 0, 0);
    root.updateMatrixWorld(true);
    // mano del ponte: sul panno davanti alla bianca (o sulla sponda, se la bianca è lontana)
    const b = pool.cueWorld(V());
    const db = THREE.MathUtils.clamp(S.t - 0.82, 0.18, 0.55);
    tgt.set(b.x - aim.x * db, pool.feltY + 0.035, b.z - aim.z * db);
    if (exitDist(b.x, b.z, -aim.x, -aim.z) < db) tgt.y = pool.feltY + 0.075; // sulla sponda
    reach(r.armL, tgt, V(1, -0.6, 0.2), k);
    // mano della stecca: impugna la stecca 1,15 m dietro la punta e la segue nel tiro
    stick.updateWorldMatrix(true, false);
    const grip = stick.localToWorld(V(THREE.MathUtils.clamp(S.t - 0.2, 0.9, 1.32), 0, 0));
    reach(r.armR, grip, V(-0.2, 1, -0.6), k);
  }
  return { root, update, st };
}
