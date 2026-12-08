// Architettura tessile: ordito e trama, ogni filo è un fascio di 7 fibre ritorte (geometria reale, instanced).
// uSplit separa le fibre dentro il fascio; la separazione fra fili si fa con le matrici delle istanze.
// Rappresentazione illustrativa: non riproduce un tessuto Jaked specifico.
import * as THREE from 'three';
import { patchDissolve } from '../shaders/common.js';

function mergeGeometries(geos) {
  let nPos = 0, nIdx = 0;
  geos.forEach((g) => { nPos += g.attributes.position.count; nIdx += g.index.count; });
  const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), uv = new Float32Array(nPos * 2), split = new Float32Array(nPos * 3);
  const idx = new Uint32Array(nIdx);
  let po = 0, io = 0;
  geos.forEach((g) => {
    pos.set(g.attributes.position.array, po * 3);
    nor.set(g.attributes.normal.array, po * 3);
    uv.set(g.attributes.uv.array, po * 2);
    split.set(g.attributes.aSplit.array, po * 3);
    const gi = g.index.array;
    for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + po;
    po += g.attributes.position.count; io += gi.length;
    g.dispose();
  });
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.setAttribute('aSplit', new THREE.BufferAttribute(split, 3));
  m.setIndex(new THREE.BufferAttribute(idx, 1));
  return m;
}

export function buildWeave({ n = 14, pitch = 0.18, detail = 1 } = {}) {
  const A = pitch * 0.2;
  const yr = pitch * 0.3;
  const half = (n + 1) * pitch / 2;
  const segs = Math.round((n + 2) * 12 * detail);
  const twist = (Math.PI * 2) / (pitch * 2.4);
  const fibers = 7;

  function yarn(axis, parity) {
    const geos = [];
    for (let k = 0; k < fibers; k++) {
      const ro = k === 0 ? 0 : yr * 0.62;
      const fr = k === 0 ? yr * 0.34 : yr * 0.36;
      const th0 = (k - 1) * Math.PI / 3;
      const pts = [];
      const steps = segs;
      for (let s = 0; s <= steps; s++) {
        const a = -half + (2 * half) * (s / steps);
        const wave = A * Math.cos(Math.PI * (a / pitch + 0.5) + parity * Math.PI) * (axis === 'x' ? 1 : -1);
        const th = th0 + twist * a;
        const oy = ro * Math.cos(th), oz = ro * Math.sin(th) * 0.55;
        pts.push(axis === 'x' ? new THREE.Vector3(a, oy, wave + oz) : new THREE.Vector3(oy, a, wave + oz));
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, fr, Math.max(5, Math.round(7 * detail)), false);
      const dir = k === 0 ? new THREE.Vector3(0, 0, 1) : (axis === 'x' ? new THREE.Vector3(0, Math.cos(th0), Math.sin(th0)) : new THREE.Vector3(Math.cos(th0), 0, Math.sin(th0)));
      const sp = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < g.attributes.position.count; i++) { sp[i * 3] = dir.x; sp[i * 3 + 1] = dir.y; sp[i * 3 + 2] = dir.z; }
      g.setAttribute('aSplit', new THREE.BufferAttribute(sp, 3));
      geos.push(g);
    }
    return mergeGeometries(geos);
  }

  const uniforms = { uSplit: { value: 0 }, uTime: { value: 0 } };
  const makeMat = (color, sheen) => {
    const m = new THREE.MeshPhysicalMaterial({
      color, roughness: 0.42, metalness: 0, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color(sheen),
      clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 1.1,
    });
    const d = patchDissolve(m, { edge: 0x35D9FF, scale: 3 });
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh) => {
      prev(sh);
      sh.uniforms.uSplit = uniforms.uSplit; sh.uniforms.uTime = uniforms.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aSplit; uniform float uSplit; uniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float wob = sin(uTime*1.3 + position.x*7. + position.y*5.)*.5+.5;
          transformed += aSplit * uSplit * (${(yr * 0.9).toFixed(4)}) * (0.75 + wob*.5);`);
    };
    m.customProgramCacheKey = () => 'weave';
    return { m, d };
  };
  const warpM = makeMat(0x1a2b57, 0x5b86e0);
  const weftM = makeMat(0x22376b, 0x7fa6ff);

  const group = new THREE.Group();
  const meshes = [];
  const yarns = []; // { mesh, index, base: Vector3, axis }
  ['x', 'y'].forEach((axis) => {
    [0, 1].forEach((parity) => {
      const count = Math.ceil((n - parity) / 2);
      const geo = yarn(axis, parity);
      const mesh = new THREE.InstancedMesh(geo, axis === 'x' ? warpM.m : weftM.m, count);
      mesh.frustumCulled = false;
      let c = 0;
      for (let i = parity; i < n; i += 2) {
        const off = (i - (n - 1) / 2) * pitch;
        yarns.push({ mesh, index: c, axis, base: axis === 'x' ? new THREE.Vector3(0, off, 0) : new THREE.Vector3(off, 0, 0) });
        c++;
      }
      group.add(mesh); meshes.push(mesh);
    });
  });

  const m4 = new THREE.Matrix4();
  const tmp = new THREE.Vector3();
  /** sep: separazione fra strati (0..1), spread: allargamento del passo (0..1) */
  function layout(sep = 0, spread = 0, t = 0) {
    yarns.forEach((y) => {
      tmp.copy(y.base).multiplyScalar(1 + spread * 0.9);
      tmp.z = (y.axis === 'x' ? 1 : -1) * sep * pitch * 1.6 + Math.sin(t * 0.8 + y.index) * sep * pitch * 0.15;
      m4.makeTranslation(tmp.x, tmp.y, tmp.z);
      y.mesh.setMatrixAt(y.index, m4);
    });
    meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }
  layout(0, 0);

  return {
    group, uniforms, layout, pitch, size: 2 * half,
    surfaceZ: A + yr * 0.5,
    setDissolve(v) { warpM.d.uDissolve.value = v; weftM.d.uDissolve.value = v; },
    materials: [warpM.m, weftM.m],
  };
}
