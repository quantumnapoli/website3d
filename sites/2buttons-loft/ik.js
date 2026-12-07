// IK a due ossa sulle braccia del rig di models/people.js (spalla → gomito → mano).
// Si lavora nello spazio del busto: la spalla punta il bersaglio, il gomito piega verso "pole";
// k sfuma dalla posa di riposo (0) alla presa piena (1).
import * as THREE from 'three';

export const ARM_L1 = 0.27, ARM_L2 = 0.295; // braccio e avambraccio fino al palmo

export function createReach(r, rest = { L: new THREE.Euler(0.05, 0, 0.12), R: new THREE.Euler(0.05, 0, -0.12) }) {
  const tmp = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const restQ = { L: new THREE.Quaternion().setFromEuler(rest.L), R: new THREE.Quaternion().setFromEuler(rest.R) };
  for (const A of [r.armL, r.armR]) A.el.rotation.order = 'XYZ';
  const L1 = ARM_L1, L2 = ARM_L2;
  return function reach(arm, target, pole, k, wrist = 0.3) {
    r.torso.updateWorldMatrix(true, false);
    const T = r.torso.worldToLocal(tmp.copy(target));
    const v = T.sub(arm.sh.position);
    const d = THREE.MathUtils.clamp(v.length(), 0.08, L1 + L2 - 0.002);
    const dir = v.normalize();
    const A = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const E = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const pl = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const up = dir.clone().multiplyScalar(Math.cos(A)).add(pl.multiplyScalar(Math.sin(A)));
    const fore = dir.clone().multiplyScalar(d).sub(up.clone().multiplyScalar(L1)).normalize();
    const y = up.clone().negate();
    const z = fore.clone().sub(up.clone().multiplyScalar(fore.dot(up)));
    if (z.lengthSq() < 1e-8) z.set(0, 0, 1); else z.normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const q = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, z));
    arm.sh.quaternion.slerpQuaternions(arm === r.armL ? restQ.L : restQ.R, q, k);
    arm.el.rotation.set(-(Math.PI - E) * k - 0.15 * (1 - k), 0, 0);
    arm.hand.rotation.set(wrist * k, 0, 0);
  };
}
