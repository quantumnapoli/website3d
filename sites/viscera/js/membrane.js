// VISCERA — scala 04, materiali autorigeneranti. Il puntatore ferisce la membrana lungo il proprio
// percorso; ogni ferita si richiude da sola con tessuto nuovo. Senza puntatore (tocco, inattività) le
// ferite compaiono da sole, più rade; con reduced-motion ancora più rade e senza lampi.
import * as THREE from 'three';
import { passMaterial, rng } from '../_shared/engine/vol3/index.js';
import { membraneFragment, WOUNDS, LIFE } from './shaders/membrane.glsl.js';

export async function create({ stage, dir }) {
  const wounds = Array.from({ length: WOUNDS }, () => new THREE.Vector4(0, 0, -100, 0));
  const U = {
    uWounds: { value: wounds }, uTime: { value: 0 }, uDisc: { value: 7.5 },
    uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() },
  };
  const material = passMaterial(membraneFragment, U);
  const R = rng(41);
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const debug = { open: 0, healed: 0, total: 0 };
  let head = 0, lastX = 99, lastY = 99, lastT = -10, lastAuto = -10, lastMoved = 0, now = 0;

  function wound(x, y, r, t) {
    wounds[head].set(x, y, t, r);
    head = (head + 1) % WOUNDS;
    debug.total++;
    lastX = x; lastY = y; lastT = t;
  }

  /** Punto del piano della membrana sotto una posizione di schermo (NDC). */
  function planePoint(x, y, cam, out) {
    ndc.set(x, y);
    ray.setFromCamera(ndc, cam);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.z > -1e-4) return false;
    const t = -o.z / d.z;
    out.x = o.x + d.x * t; out.y = o.y + d.y * t;
    return true;
  }
  const pt = { x: 0, y: 0 };

  function update(p, t, dt, pointer, cam) {
    now = t;
    U.uTime.value = t;
    U.uProjInv.value.copy(cam.projectionMatrixInverse);
    U.uViewInv.value.copy(cam.matrixWorld);

    const interactive = p > dir.T3[1] - 0.004 && p < dir.T4[0];
    if (interactive) {
      const moved = pointer.moved !== lastMoved;
      const recent = performance.now() - pointer.moved < 2600 && pointer.moved > 0;
      if (moved && planePoint(pointer.x, pointer.y, cam, pt)) {
        lastMoved = pointer.moved;
        const far = Math.hypot(pt.x - lastX, pt.y - lastY);
        // una ferita ogni tanto lungo il percorso: il taglio segue il gesto e guarisce dalla coda
        if (far > 0.34 && Math.hypot(pt.x, pt.y) < 6.5) wound(pt.x, pt.y, 0.3 + R() * 0.14, t);
      } else if (!recent) {
        const every = stage.motion < 1 ? 1.6 : 2.3;      // il tempo di scena con reduced-motion scorre a un quarto
        if (t - lastAuto > every && planePoint((R() - 0.5) * 1.5, (R() - 0.5) * 1.3, cam, pt)) {
          lastAuto = t;
          wound(pt.x, pt.y, 0.34 + R() * 0.22, t);
        }
      }
    }
    let open = 0;
    for (const w of wounds) if (w.w > 0 && t - w.z >= 0 && t - w.z < LIFE) open++;
    debug.open = open;
    debug.healed = Math.max(0, debug.total - open);
  }

  return { name: 'membrane', material, group: null, update, debug, wound: (x, y, r = 0.4) => wound(x, y, r, now) };
}
