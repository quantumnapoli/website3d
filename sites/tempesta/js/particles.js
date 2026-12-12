// TEMPESTA — particelle su GPU: pioggia, e una corrente radente che è spruzzo sul mare e sabbia sul deserto.
// Due draw call istanziate con lo stesso programma. La CPU aggiorna solo pochi uniform (velocità, spostamento
// accumulato, quantità): posizioni, riavvolgimento attorno alla camera e orientamento stanno nel vertex shader.
import * as THREE from 'three';
import { rng, lerp } from '../_shared/engine/vol3/index.js';
import { streakVert, streakFrag } from './shaders/composite.glsl.js';

export function createParticles({ scene, shared, quality }) {
  const rnd = rng(2207);
  const quad = new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]);

  function system(count, box, size, expo) {
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(quad, 3));
    geo.setIndex([0, 1, 2, 2, 1, 3]);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = rnd();
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    geo.instanceCount = count;
    const mat = new THREE.ShaderMaterial({
      vertexShader: streakVert, fragmentShader: streakFrag,
      uniforms: {
        uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...box) },
        uShift: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -9, 0) },
        uExpo: { value: expo }, uAmount: { value: 0 }, uSway: { value: 0 }, uTime: { value: 0 },
        uRes: shared.uRes, uSize: { value: size }, uColor: { value: new THREE.Vector3(1, 1, 1) },
      },
      blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      side: THREE.DoubleSide,   // i nastri sono costruiti nello spazio schermo: il verso dei triangoli non è garantito
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
    return { mesh, u: mat.uniforms };
  }

  const rain = system(Math.round(5200 * quality.count), [44, 30, 44], 0.01, 0.02);
  const drift = system(Math.round(3600 * quality.count), [60, 16, 60], 0.03, 0.022);

  /**
   * @param W     parametri del simulatore
   * @param L     palette (look.js)
   * @param flash bagliore d'ambiente dei lampi
   */
  function update(t, dt, W, L, camera, flash) {
    const wx = Math.sin(W.windDir), wz = Math.cos(W.windDir);
    const speed = 3 + 24 * W.wind;
    const rainAmt = L.rain * (1 - W.surface) * (1 - W.veil);
    rain.mesh.visible = rainAmt > 0.01;
    if (rain.mesh.visible) {
      const u = rain.u;
      u.uCam.value.copy(camera.position);
      u.uVel.value.set(wx * speed * 0.8, -9.5 - 3 * W.precip, wz * speed * 0.8);
      u.uShift.value.addScaledVector(u.uVel.value, dt);
      u.uAmount.value = rainAmt;
      u.uSway.value = W.turb;
      u.uTime.value = t;
      const k = 0.22 + flash * 0.8;
      u.uColor.value.set(L.ambTop.x * 1.3 + k * 0.1, L.ambTop.y * 1.3 + k * 0.12, L.ambTop.z * 1.3 + k * 0.14).multiplyScalar(0.2 + 0.2 * W.precip);
    }
    // corrente radente: spruzzi strappati alle creste col vento forte, sabbia in volo sul deserto
    const spray = Math.max(0, W.wind - 0.5) * 1.6 * (1 - W.surface) * Math.min(1, Math.max(0, 1 - (camera.position.y - 30) / 120));
    const sand = W.surface * Math.max(0, W.wind - 0.25) * 1.35;
    const amt = Math.min(1, spray + sand);
    drift.mesh.visible = amt > 0.01;
    if (drift.mesh.visible) {
      const u = drift.u;
      u.uCam.value.copy(camera.position);
      u.uVel.value.set(wx * speed * 1.15, lerp(-1.2, -0.25, W.surface), wz * speed * 1.15);
      u.uShift.value.addScaledVector(u.uVel.value, dt);
      u.uAmount.value = amt;
      u.uSway.value = 0.4 + W.turb;
      u.uTime.value = t;
      const s = W.surface;
      const lum = L.sunCol.x * 0.2 + L.ambTop.x * 0.9;
      u.uColor.value.set(
        lerp(L.ambTop.x * 0.9 + 0.05, lum * 0.95, s) + flash * 0.1,
        lerp(L.ambTop.y * 0.9 + 0.05, lum * 0.62, s) + flash * 0.12,
        lerp(L.ambTop.z * 0.9 + 0.05, lum * 0.34, s) + flash * 0.14,
      ).multiplyScalar(lerp(0.5, 0.2, s));
    }
  }

  return { rain, drift, update };
}
