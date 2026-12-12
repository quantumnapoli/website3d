// VISCERA — scala 02, struttura molecolare. Dentro la cellula: una doppia elica con le basi appaiate e,
// attorno, un reticolo a passo costante. Tutto è un solo draw call di sfere "impostor" istanziate.
// Lo sfondo è il mezzo (la stessa funzione che chiude la scala precedente): la nebbia si apre all'ingresso
// e si richiude all'uscita, così i due raccordi sono tagli invisibili.
import * as THREE from 'three';
import { quality, rng, seg } from '../_shared/engine/vol3/index.js';
import { impostorVertex, impostorFragment } from './shaders/impostor.glsl.js';

export async function create({ stage, dir, zone }) {
  const R = rng(7);
  const pos = [], data = [];
  const add = (x, y, z, r, tint, kind) => { pos.push(x, y, z); data.push(r, tint, kind, R()); };

  // doppia elica lungo z: due filamenti sfalsati (solco maggiore e minore), cinque sfere per ogni coppia di basi
  const pairs = Math.round(quality.pick(170, 130, 100));
  const z0 = 3, z1 = 60, turns = 8.6, rad = 1.75, groove = 2.35;
  const tw = (turns * Math.PI * 2) / pairs;
  for (let i = 0; i < pairs; i++) {
    const z = z0 + ((z1 - z0) * i) / (pairs - 1);
    const a = i * tw, b = a + groove;
    const ax = Math.cos(a) * rad, ay = Math.sin(a) * rad, bx = Math.cos(b) * rad, by = Math.sin(b) * rad;
    add(ax, ay, z, 0.29, 0, 0); add(bx, by, z, 0.29, 0, 0);
    // anello intermedio del filamento: la catena è continua
    const am = a + tw / 2, bm = b + tw / 2, zm = z + (z1 - z0) / (pairs - 1) / 2;
    add(Math.cos(am) * rad, Math.sin(am) * rad, zm, 0.22, 0, 0); add(Math.cos(bm) * rad, Math.sin(bm) * rad, zm, 0.22, 0, 0);
    // coppia di basi: metà chiara, metà profonda; quale delle due sta a sinistra dipende dalla coppia
    const flip = R() > 0.5 ? 1 : 0;
    for (let k = 1; k <= 5; k++) {
      const u = k / 6;
      add(ax + (bx - ax) * u, ay + (by - ay) * u, z, 0.15, (u < 0.5 ? 0 : 1) ^ flip, 1);
    }
  }

  // percorso della camera: il reticolo lascia libero un corridoio attorno
  const path = [];
  const zero = { sx: 0, sy: 0 };
  for (let i = 0; i <= 40; i++) {
    const c = dir.camera('molecular', dir.T1 + ((dir.T2 - dir.T1) * i) / 40, 0.016, zero);
    path.push([c.position.x, c.position.y, c.position.z]);
  }
  const nearPath = (x, y, z, d) => path.some((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < d * d);

  // reticolo cubico a facce centrate attorno all'elica
  const a = quality.pick(2.5, 2.9, 3.5);
  const basis = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  for (let ix = -6; ix <= 6; ix++) for (let iy = -5; iy <= 5; iy++) for (let iz = 8; iz <= 26; iz++) {
    for (const bs of basis) {
      const x = (ix + bs[0]) * a, y = (iy + bs[1]) * a, z = (iz + bs[2]) * a;
      const rr = Math.hypot(x, y);
      if (rr < 5.4 || rr > 15 || z > 66 || z < 22) continue;
      if (nearPath(x, y, z, 2.3)) continue;
      add(x, y, z, 0.16, R() * 0.6, 2);
    }
  }

  // molecole libere: polvere viva vicino al percorso della camera
  const motes = Math.round(260 * quality.count);
  for (let i = 0; i < motes; i++) {
    const q = path[Math.floor(R() * path.length)];
    const x = q[0] + (R() - 0.5) * 9, y = q[1] + (R() - 0.5) * 6, z = q[2] + (R() - 0.2) * 12;
    if (nearPath(x, y, z, 2.4)) continue;
    add(x, y, z, 0.025 + R() * 0.04, 0, 3);
  }

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aData', new THREE.InstancedBufferAttribute(new Float32Array(data), 4));
  geo.instanceCount = pos.length / 3;
  const U = {
    uTime: { value: 0 }, uSpin: { value: 0 }, uFog: { value: 8 }, uProjZ: { value: new THREE.Vector2() },
    uZone: { value: zone.rect }, uMask: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
  };
  stage.onResize((s) => U.uRes.value.set(s.pw, s.ph));
  const mat = new THREE.ShaderMaterial({ vertexShader: impostorVertex, fragmentShader: impostorFragment, uniforms: U, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const group = new THREE.Scene();
  group.add(mesh);

  const span = dir.T2 - dir.T1;
  function update(p, t, dt, pointer, cam) {
    group.visible = p >= dir.T1 && p < dir.T2;
    U.uTime.value = t;
    U.uSpin.value = t * 0.05 + (p - dir.T1) * 6;
    // nebbia: chiusa ai due raccordi, aperta in mezzo
    const closed = Math.max(1 - seg(p, dir.T1, dir.T1 + span * 0.14), seg(p, dir.T1 + span * 0.88, dir.T2));
    U.uFog.value = 0.03 + 9 * closed * closed;
    U.uMask.value = zone.vis;
    U.uProjZ.value.set(cam.projectionMatrix.elements[10], cam.projectionMatrix.elements[14]);
  }

  return { name: 'molecular', material: null, group, update, count: geo.instanceCount };
}
