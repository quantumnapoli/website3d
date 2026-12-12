// Installazione 01 — Infinity. Un nastro di lamelle d'acciaio lungo un nodo torico (2, 3).
// Ogni lamella calcola la propria posizione dal numero d'ordine: scorre lungo la curva e ruota attorno ad essa
// di un giro e mezzo per rivoluzione, quindi il nastro si richiude su se stesso rovesciato (come un nastro di
// Möbius): non ha un dentro né un fuori. Lo scroll "ripiega" il nodo (da anello largo a nodo stretto), il
// puntatore decide il verso dello scorrimento e l'ampiezza della torsione.
import * as THREE from 'three';
import { quality, seg, damp } from '../../_shared/engine/vol3/index.js';
import { choreoMaterial, barGeometry, CHOREO_COMMON } from '../sculpture.js';
import { C } from '../config.js';

export const INFINITY_COUNT = quality.pick(720, 480, 280);

const HEAD = /* glsl */ `
${CHOREO_COMMON}
uniform float uTime, uCount, uScale, uFlow, uFold, uWave, uTurn;
uniform vec3 uElem;
uniform vec4 uPush;
vec3 kKnot(float a, float f){
  float r = 1. + f * cos(3. * a);
  return vec3(r * cos(2. * a), f * 1.15 * sin(3. * a), r * sin(2. * a));
}`;

const BODY = /* glsl */ `
float kI = float(gl_InstanceID);
float kA = ((kI + .5) / uCount + uFlow) * K_TAU;
vec3 kC = kKnot(kA, uFold);
vec3 kDv = kKnot(kA + .003, uFold) - kKnot(kA - .003, uFold);
vec3 kT = normalize(kDv);
float kPitch = length(kDv) / .006 * K_TAU / uCount;
vec3 kCore = vec3(cos(2. * kA), 0., sin(2. * kA));
vec3 kN0 = kC - kCore + vec3(0., 1e-4, 0.);
kN0 = normalize(kN0 - kT * dot(kN0, kT));
vec3 kB0 = cross(kT, kN0);
// un giro e mezzo per rivoluzione: dopo un giro completo il nastro torna su se stesso rovesciato
float kTh = kA * 1.5 + uTurn + uWave * sin(kA * 3. - uTime * .7);
vec3 kD = kN0 * cos(kTh) + kB0 * sin(kTh);
vec3 kN = cross(kD, kT);
vec3 kP = kC;
vec3 kDp = kP - uPush.xyz;
float kF = uPush.w * exp(-dot(kDp, kDp) * 3.);
kP += normalize(kDp + vec3(1e-4)) * kF * .3;
kD = kRotAxis(kD, kT, kF * 1.6); kN = kRotAxis(kN, kT, kF * 1.6);
vec3 kB = cross(kN, kD);
kP *= uScale;
// la lunghezza delle lamelle varia a onde lungo l'ordine: è ciò che rende visibile lo scorrimento
float kLen = uElem.x * (.82 + .18 * sin(kI * .26) * sin(kI * .041 + 1.));
vec3 kS = vec3(kLen, kPitch * uScale * .8, uElem.z);
`;

const _ray = new THREE.Ray(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _ndc = new THREE.Vector3();

export function createInfinity(ctx, room) {
  const { stage } = ctx;
  const group = new THREE.Group();
  const SCALE = 2.15;
  const uniforms = {
    uTime: { value: 0 }, uCount: { value: INFINITY_COUNT }, uScale: { value: SCALE }, uFlow: { value: 0 },
    uFold: { value: 0.3 }, uWave: { value: 0.3 }, uTurn: { value: 0 },
    uElem: { value: new THREE.Vector3(1.55, 0.1, 0.03) }, uPush: { value: new THREE.Vector4() },
  };
  const material = choreoMaterial({ uniforms, head: HEAD, body: BODY, key: 'kinetica-infinity', color: C.steel.clone(), metalness: 1, roughness: 0.12 });
  const geometry = barGeometry();
  const mesh = new THREE.InstancedMesh(geometry, material, INFINITY_COUNT);
  mesh.frustumCulled = false;
  mesh.layers.enable(1);
  mesh.position.set(0, 6, 0);
  mesh.rotation.x = 0.42;
  group.add(mesh);

  let time = 0, flow = 0, dir = 1, wave = 0.3, push = 0;
  const debug = { count: INFINITY_COUNT, flow: 0, dir: 1, fold: 0.3 };

  return {
    group, debug,
    shadow: { center: [0, 0], size: 17, strength: 0.4 },
    update(local, t, dt, pointer, isCurrent) {
      const m = stage.motion;
      const active = isCurrent && pointer.inside && performance.now() - pointer.moved < 4000;
      // verso dello scorrimento: a sinistra del centro il nastro torna indietro
      const want = active ? Math.max(-1, Math.min(1, pointer.sx * 3)) : 1;
      dir = damp(dir, Math.abs(want) < 0.25 ? Math.sign(want || 1) * 0.25 : want, 2.5, dt);
      wave = damp(wave, active ? 0.3 + 1.1 * Math.abs(pointer.sx) : 0.3, 2.5, dt);
      time += dt * m;
      flow += dt * m * 0.021 * dir;
      uniforms.uTime.value = time;
      uniforms.uFlow.value = flow;
      uniforms.uWave.value = wave;
      uniforms.uTurn.value = time * 0.16;
      // lo scroll ripiega il nodo su se stesso
      const fold = 0.22 + 0.36 * seg(local, 0.02, 0.62) - 0.1 * seg(local, 0.8, 1);
      uniforms.uFold.value = fold;
      mesh.rotation.y = time * 0.05 + local * 1.2;
      debug.flow = flow; debug.dir = dir; debug.fold = fold;

      let target = 0;
      if (active) {
        _ndc.set(pointer.sx, pointer.sy, 0.5).unproject(stage.camera);
        _ray.origin.copy(stage.camera.position);
        _ray.direction.copy(_ndc).sub(stage.camera.position).normalize();
        mesh.getWorldPosition(_c);
        _ray.closestPointToPoint(_c, _p);
        if (_p.distanceTo(_c) < 6) {
          mesh.worldToLocal(_p).divideScalar(SCALE);
          uniforms.uPush.value.set(_p.x, _p.y, _p.z, push);
          target = 1;
        }
      }
      push += (target - push) * Math.min(1, dt * 4);
      uniforms.uPush.value.w = push;
    },
    dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); },
  };
}
