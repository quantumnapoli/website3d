// VISCERA — scala 03, tessuti sintetici. Una sola passata di raymarching: l'avanzamento nel tunnel è lo
// scroll (la camera segue il percorso definito in direction.js), gli impulsi corrono lungo le pareti.
import * as THREE from 'three';
import { passMaterial, quality, seg } from '../_shared/engine/vol3/index.js';
import { tunnelFragment } from './shaders/tunnel.glsl.js';
import { TUNNEL } from './direction.js';

export async function create({ stage, dir, zone }) {
  const steps = Math.round(60 * quality.steps);
  const U = {
    uTime: { value: 0 }, uFog: { value: 1 }, uPulse: { value: 1 },
    uZone: { value: zone.rect }, uMask: { value: 0 },
    uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() },
  };
  const material = passMaterial(tunnelFragment({ steps, cap: TUNNEL.cap }), U);
  const { P } = dir;

  function update(p, t, dt, pointer, cam) {
    U.uTime.value = t;
    // il mezzo si apre all'ingresso: le pareti emergono dal citoplasma
    U.uFog.value = 1 - seg(p, dir.T2, P('tessuti', 0.05));
    U.uPulse.value = stage.motion < 1 ? 0.55 : 1;
    U.uMask.value = 0.9 * zone.vis;
    U.uProjInv.value.copy(cam.projectionMatrixInverse);
    U.uViewInv.value.copy(cam.matrixWorld);
  }
  return { name: 'tunnel', material, group: null, update };
}
