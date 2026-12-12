// VISCERA — scala 05, ecosistemi: il campo largo. Attorno all'organismo (che resta in raymarching, piccolo
// e lontano) vivono colonie alla deriva, un quadrato istanziato ciascuna, e il plancton: punti additivi
// mossi nel vertex shader. La profondità scritta dalla composizione nasconde ciò che passa dietro l'organismo.
import * as THREE from 'three';
import { quality, rng, seg } from '../_shared/engine/vol3/index.js';
import { drifterVertex, drifterFragment, planktonVertex, planktonFragment } from './shaders/particles.glsl.js';

export async function create({ stage, dir }) {
  const R = rng(19);
  const { P } = dir;
  const group = new THREE.Scene();

  // corridoio della camera: nessuna colonia sul percorso né addosso all'organismo
  const path = [];
  const zero = { sx: 0, sy: 0 };
  for (let i = 0; i <= 36; i++) {
    const c = dir.camera('organism', dir.T4[0] + ((1 - dir.T4[0]) * i) / 36, 0.016, zero);
    path.push([c.position.x, c.position.y, c.position.z]);
  }
  const nearPath = (x, y, z, d) => path.some((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < d * d);

  const n = Math.max(40, Math.round(170 * quality.count));
  const pos = [], data = [];
  let guard = 0;
  while (pos.length / 3 < n && guard++ < 4000) {
    const x = (R() - 0.5) * 190, y = (R() - 0.5) * 96, z = -90 + R() * 150;
    if (Math.hypot(x, y, z) < 17 || nearPath(x, y, z, 12)) continue;
    // niente colonie tra la camera e l'organismo nell'inquadratura dell'editor
    if (z > 0 && Math.hypot(x, y) < 7 + z * 0.35) continue;
    pos.push(x, y, z);
    data.push(1.4 + R() * R() * 5.2, R(), 0.05 + R() * 0.12, R());
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aData', new THREE.InstancedBufferAttribute(new Float32Array(data), 4));
  geo.instanceCount = pos.length / 3;
  const dU = { uTime: { value: 0 }, uOpacity: { value: 0 } };
  const drifters = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: drifterVertex, fragmentShader: drifterFragment, uniforms: dU, toneMapped: false }));
  drifters.frustumCulled = false;
  group.add(drifters);

  const m = Math.round(16000 * quality.count);
  const pp = new Float32Array(m * 3), ps = new Float32Array(m * 4);
  for (let i = 0; i < m; i++) {
    pp[i * 3] = (R() - 0.5) * 230; pp[i * 3 + 1] = (R() - 0.5) * 130; pp[i * 3 + 2] = -100 + R() * 215;
    ps[i * 4] = R(); ps[i * 4 + 1] = R(); ps[i * 4 + 2] = R(); ps[i * 4 + 3] = R();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(ps, 4));
  const pU = { uTime: { value: 0 }, uScale: { value: 1000 }, uOpacity: { value: 0 } };
  const plankton = new THREE.Points(pg, new THREE.ShaderMaterial({
    vertexShader: planktonVertex, fragmentShader: planktonFragment, uniforms: pU,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  plankton.frustumCulled = false;
  group.add(plankton);

  function update(p, t, dt, pointer, cam) {
    // entra con la dissolvenza dalla membrana, si attenua quando l'organismo si dissolve nel logo
    const o = seg(p, dir.T4[0], dir.T4[1]) * (1 - 0.86 * seg(p, P('finale', 0.05), P('finale', 0.28)));
    group.visible = p >= dir.T4[0] && o > 0.002;
    dU.uTime.value = t; pU.uTime.value = t;
    dU.uOpacity.value = seg(p, dir.T4[0], dir.T4[1]) * (1 - seg(p, P('finale', 0.03), P('finale', 0.2)));
    drifters.visible = dU.uOpacity.value > 0.003;
    pU.uOpacity.value = o;
    pU.uScale.value = stage.size.ph / (2 * Math.tan((cam.fov * Math.PI) / 360));
  }

  return { name: 'ecosystem', space: 'organism', material: null, group, update, counts: { drifters: geo.instanceCount, plankton: m } };
}
