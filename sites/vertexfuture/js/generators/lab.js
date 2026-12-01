// Capitolo 05: Material Intelligence. La trave estratta dalla torre si scompone in particelle;
// nella materia emergono tre materiali con comportamenti diversi:
//   STEEL    nodo strutturale in acciaio lucidato: geometrie rigide, riflessi controllati (luce che segue il puntatore)
//   CONCRETE cubo modulare che si frammenta geometricamente e reagisce al puntatore
//   GLASS    lastre stratificate con shader di fresnel, rifrazione apparente e increspatura sotto il puntatore
import * as THREE from 'three';
import { unitGeos } from './geo.js';
import { rng, seg, smooth, easeInOutCubic, bell } from '../util.js';
import { LAB, STATIONS, ENTRY, ENTRY_N, ENTRY_Y, blockById } from '../world.js';

const HASH = 'float lbHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }';

/** Comparsa/scomparsa a voxel su un materiale standard (con bordo incandescente). */
function patchReveal(mat, U, { scale = 2.2, invert = false, axis = null, aggregate = false } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 lw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lw = instanceMatrix * lw;
        #endif
        vLW = (modelMatrix * lw).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uReveal; uniform vec3 uAxis0; uniform float uAxisLen; uniform vec3 uAccent; uniform float uPulse; uniform float uScan;\nvarying vec3 vLW;\n${HASH}`)
      .replace('void main() {', `void main() {
        float hv = lbHash(floor(vLW * ${scale.toFixed(2)}) + 0.5);
        ${axis ? 'float ax = clamp(dot(vLW - uAxis0, vec3(1.0, 0.0, 0.0)) / uAxisLen, 0.0, 1.0);' : 'float ax = 0.5;'}
        float th = uReveal * 1.35 - 0.2 + ax * 0.25;
        ${invert ? 'if (hv < th) discard; float edge = uReveal > 0.0 ? 1.0 - smoothstep(0.0, 0.06, hv - th) : 0.0;' : 'if (hv > th) discard; float edge = uReveal < 1.0 ? 1.0 - smoothstep(0.0, 0.06, th - hv) : 0.0;'}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${aggregate ? `
        float ag = lbHash(floor(vLW * 9.0));
        float pore = step(0.93, lbHash(floor(vLW * 23.0) + 3.1));
        diffuseColor.rgb *= 0.9 + ag * 0.16 - pore * 0.35;` : ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(uAccent, vec3(1.0, 0.92, 0.85), 0.3) * edge * 2.4 + uAccent * uPulse * 0.25;\n totalEmissiveRadiance += uAccent * exp(-pow((ax - uScan) * 14.0, 2.0)) * step(0.001, uScan) * step(uScan, 0.999) * 2.2;');
  };
  mat.customProgramCacheKey = () => `lab-${scale}-${invert}-${!!axis}-${aggregate}`;
  return mat;
}

export function buildLab(env, profile, lights) {
  const G = unitGeos();
  const group = new THREE.Group();
  group.name = 'laboratorio';
  const accent = new THREE.Color('#FF5A1F');

  // ---------- trave eroe ----------
  const beamU = { uReveal: { value: 0 }, uAxis0: { value: new THREE.Vector3(LAB[0] - 6, 0, 0) }, uAxisLen: { value: 12 }, uAccent: { value: accent }, uPulse: { value: 0 }, uScan: { value: 0 } };
  const beamMat = patchReveal(new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 0.78, roughness: 0.32, envMap: env, envMapIntensity: 1.1 }), beamU, { scale: 2.0, invert: true, axis: true });
  const beam = new THREE.Mesh(G.ibeam, beamMat);
  beam.scale.set(12, 1.7, 1.05);
  beam.name = 'trave-eroe';
  group.add(beam);
  const B = blockById('B');
  const beamFrom = new THREE.Vector3(ENTRY[0] - 6 * Math.cos(B.rot) + ENTRY_N[0] * 7, ENTRY_Y + 3.6, ENTRY[2] + ENTRY_N[2] * 7 + 6 * Math.sin(B.rot));
  const beamTo = new THREE.Vector3(LAB[0] - 6, LAB[1], LAB[2]);
  const beamRot0 = B.rot;

  // ---------- STEEL: nodo strutturale ----------
  const steelU = { uReveal: { value: 0 }, uAxis0: { value: new THREE.Vector3() }, uAxisLen: { value: 1 }, uAccent: { value: accent }, uPulse: { value: 0 }, uScan: { value: 0 } };
  const steelMat = patchReveal(new THREE.MeshStandardMaterial({ color: 0xb7bec6, metalness: 1.0, roughness: 0.12, envMap: env, envMapIntensity: 1.8 }), steelU, { scale: 3.0 });
  const steel = new THREE.Group();
  steel.position.set(...STATIONS.steel);
  steel.scale.setScalar(1.35);
  const arms = [[0, 0, 0], [0, 0, Math.PI / 2], [0, Math.PI / 2, 0]];
  arms.forEach(([rx, ry, rz], i) => {
    const m = new THREE.Mesh(G.ibeam, steelMat);
    const L = 6.2 - i * 0.6;
    m.scale.set(L, 1.05, 0.72);
    m.position.set(-L / 2, 0, 0);
    const holder = new THREE.Group();
    holder.rotation.set(rx, ry, rz);
    holder.add(m);
    steel.add(holder);
  });
  const nodeBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), steelMat);
  steel.add(nodeBox);
  // piastre e bulloni
  const plateGeo = new THREE.BoxGeometry(2.4, 2.4, 0.12);
  for (const [x, y, z, ry] of [[0, 0, 0.84, 0], [0, 0, -0.84, 0], [0.84, 0, 0, Math.PI / 2], [-0.84, 0, 0, Math.PI / 2]]) {
    const pl = new THREE.Mesh(plateGeo, steelMat);
    pl.position.set(x, y, z); pl.rotation.y = ry;
    steel.add(pl);
  }
  const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8).rotateX(Math.PI / 2);
  const bolts = new THREE.InstancedMesh(boltGeo, steelMat, 32);
  const bm = new THREE.Matrix4();
  let bi = 0;
  for (const side of [1, -1]) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    if (bi >= 32) break;
    bm.makeTranslation(-0.85 + a * 0.57, -0.85 + b * 0.57, side * 0.96);
    bolts.setMatrixAt(bi++, bm);
  }
  steel.add(bolts);
  group.add(steel);

  // ---------- CONCRETE: cubo frammentato (BSP deterministico) ----------
  const concU = { uReveal: { value: 0 }, uAxis0: { value: new THREE.Vector3() }, uAxisLen: { value: 1 }, uAccent: { value: accent }, uPulse: { value: 0 }, uScan: { value: 0 } };
  const concMat = patchReveal(new THREE.MeshStandardMaterial({ color: 0xa9a7a1, roughness: 0.93, metalness: 0.0, envMap: env, envMapIntensity: 0.35 }), concU, { scale: 2.6, aggregate: true });
  const r = rng(55);
  const frags = [];
  const split = (min, max, depth) => {
    const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    if (depth === 0 || Math.max(...size) < 1.4) { frags.push({ min, max }); return; }
    const axis = size.indexOf(Math.max(...size));
    const cut = min[axis] + size[axis] * (0.35 + r() * 0.3);
    const a1 = [...max]; a1[axis] = cut;
    const b0 = [...min]; b0[axis] = cut;
    split(min, a1, depth - 1);
    split(b0, max, depth - 1);
  };
  split([-2.8, -2.8, -2.8], [2.8, 2.8, 2.8], 5);
  const concrete = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), concMat, frags.length);
  const cCenter = new THREE.Vector3(...STATIONS.concrete);
  concrete.position.copy(cCenter);
  concrete.scale.setScalar(1.3);
  frags.forEach((f, i) => {
    f.c = new THREE.Vector3((f.min[0] + f.max[0]) / 2, (f.min[1] + f.max[1]) / 2, (f.min[2] + f.max[2]) / 2);
    f.s = new THREE.Vector3(f.max[0] - f.min[0] - 0.07, f.max[1] - f.min[1] - 0.07, f.max[2] - f.min[2] - 0.07);
    f.dir = f.c.clone().normalize().multiplyScalar(0.8 + r() * 0.6);
    f.spin = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    f.push = new THREE.Vector3();
  });
  group.add(concrete);

  // ---------- GLASS: lastre stratificate ----------
  const glassU = {
    uTime: { value: 0 }, uReveal: { value: 0 }, uPointer: { value: new THREE.Vector3(0, -999, 0) }, uRipple: { value: 0 },
    uAccent: { value: accent },
  };
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: glassU,
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying vec3 vV; varying vec2 vUv; varying float vLayer;
      attribute float aLayer;
      void main(){
        vUv = uv; vLayer = aLayer;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `uniform float uTime; uniform float uReveal; uniform vec3 uPointer; uniform float uRipple; uniform vec3 uAccent;
      varying vec3 vN; varying vec3 vW; varying vec3 vV; varying vec2 vUv; varying float vLayer;
      void main(){
        float layerOn = smoothstep(vLayer * 0.11, vLayer * 0.11 + 0.25, uReveal);
        if (layerOn < 0.01) discard;
        vec3 n = normalize(vN);
        float fres = pow(1.0 - abs(dot(n, vV)), 2.6);
        // increspatura sotto il puntatore: anelli concentrici che deviano la normale
        float d = distance(vW, uPointer);
        float ring = sin(d * 5.0 - uTime * 3.0) * exp(-d * 0.45) * uRipple;
        fres = clamp(fres + ring * 0.35, 0.0, 1.0);
        // bordi delle lastre (spessore) più luminosi, come il vetro reale
        vec2 e = min(vUv, 1.0 - vUv);
        float edge = 1.0 - smoothstep(0.0, 0.025, min(e.x, e.y));
        // pellicola sottile: leggero scarto cromatico con l'angolo
        vec3 film = mix(vec3(0.55, 0.8, 0.85), vec3(0.95, 0.8, 0.62), fres);
        vec3 c = film * (0.08 + fres * 0.9) + vec3(0.85, 0.95, 0.95) * edge * 0.9;
        // linee di rifrazione apparente: la griglia dietro la lastra sembra spostata
        float ln = 1.0 - smoothstep(0.0, 0.04, abs(fract((vW.y + ring * 0.6) * 1.2 + vLayer * 0.13) - 0.5));
        c += vec3(0.7, 0.85, 0.9) * ln * 0.05 * (1.0 - fres);
        c += uAccent * smoothstep(0.6, 0.0, d) * uRipple * 0.25;
        float a = (0.1 + fres * 0.65 + edge * 0.6) * layerOn;
        gl_FragColor = vec4(c, a);
      }`,
  });
  const layers = 9;
  const glassGeo = new THREE.BoxGeometry(5.4, 7.4, 0.07);
  const layerAttr = new Float32Array(layers);
  for (let i = 0; i < layers; i++) layerAttr[i] = i;
  glassGeo.setAttribute('aLayer', new THREE.InstancedBufferAttribute(layerAttr, 1));
  const glass = new THREE.InstancedMesh(glassGeo, glassMat, layers);
  glass.position.set(...STATIONS.glass);
  glass.renderOrder = 4;
  group.add(glass);

  // ---------- luci del laboratorio ----------
  // le luci del laboratorio riusano le due PointLight della scena (stesso numero di luci in ogni capitolo:
  // nessuna ricompilazione degli shader e meno calcoli per pixel)
  const key = lights.work, cursor = lights.work2;
  const keyCol = new THREE.Color(0xfff2e6), curCol = new THREE.Color(0xffffff);

  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();
  const ray = new THREE.Ray();
  const fanE = new THREE.Euler();
  const tmpC = new THREE.Vector3();
  const pW = new THREE.Vector3();
  let lastP = -1, pushActive = false;

  /** p: progress globale; pointer: {ray, active, strength}; time: tempo ambientale. */
  function update(p, pointer, time) {
    const on = p > 0.505 && p < 0.657;
    group.visible = on;
    if (!on) return;
    // trave: estratta dalla torre e portata al laboratorio, poi si scompone
    const tb = easeInOutCubic(seg(p, 0.522, 0.552));
    beam.position.lerpVectors(beamFrom, beamTo, tb);
    beam.rotation.set(0, beamRot0 * (1 - tb), (1 - tb) * 0.25);
    beam.visible = p > 0.512 && p < 0.585;
    beamU.uReveal.value = seg(p, 0.562, 0.582);
    beamU.uPulse.value = bell(p, 0.512, 0.56, 0.012) * 0.12;
    beamU.uScan.value = seg(p, 0.546, 0.564);

    // STEEL
    const sOn = seg(p, 0.572, 0.592) * (1 - seg(p, 0.614, 0.624));
    steelU.uReveal.value = sOn;
    steel.visible = sOn > 0;
    steel.rotation.set(0.42 + p * 2.2, -0.6 + p * 5.5, 0.18);
    // CONCRETE: si frammenta mentre la camera passa, poi si ricompone
    const cOn = seg(p, 0.594, 0.614) * (1 - seg(p, 0.634, 0.644));
    concU.uReveal.value = cOn;
    concrete.visible = cOn > 0;
    const frag = smooth(seg(p, 0.6, 0.618)) * (1 - smooth(seg(p, 0.628, 0.645)));
    // GLASS: le lastre si aprono a ventaglio
    const gOn = seg(p, 0.618, 0.638) * (1 - seg(p, 0.647, 0.656));
    glassU.uReveal.value = gOn;
    glass.visible = gOn > 0;
    glassU.uTime.value = time;
    const fan = smooth(seg(p, 0.618, 0.645));
    for (let i = 0; i < layers; i++) {
      const k = i - (layers - 1) / 2;
      tmpE.set(0, -0.5 + k * 0.16 * fan + p * 1.2, k * 0.02 * fan);
      tmpQ.setFromEuler(tmpE);
      tmpP.set(k * 0.12 * fan, 0, k * (0.38 + 0.5 * fan));
      fanE.set(0, -0.5 + p * 1.2, 0);
      tmpP.applyEuler(fanE);
      tmpS.set(1, 1, 1);
      tmpM.compose(tmpP, tmpQ, tmpS);
      glass.setMatrixAt(i, tmpM);
    }
    glass.instanceMatrix.needsUpdate = true;

    // puntatore: punto sul piano della stazione più vicina alla camera
    const st = p < 0.605 ? STATIONS.steel : p < 0.625 ? STATIONS.concrete : STATIONS.glass;
    pushActive = false;
    if (pointer && pointer.ray) {
      ray.copy(pointer.ray);
      tmpC.set(st[0], st[1], st[2]).sub(ray.origin);
      const t = Math.max(0, ray.direction.dot(tmpC));
      ray.at(t, pW);
      if (bell(p, 0.575, 0.66, 0.01) > 0) {
        cursor.position.copy(pW);
        cursor.color.copy(curCol);
        cursor.distance = 16; cursor.decay = 1.6;
        cursor.intensity = 26 * pointer.strength * bell(p, 0.575, 0.66, 0.01);
      }
      glassU.uPointer.value.copy(pW);
      glassU.uRipple.value = pointer.strength * gOn;
      pushActive = pointer.strength > 0.02;
    }

    // frammenti: esplosione ordinata + spinta del puntatore con ritorno graduale
    for (let i = 0; i < frags.length; i++) {
      const f = frags[i];
      tmpP.copy(f.c).addScaledVector(f.dir, frag * 2.6);
      if (pushActive && cOn > 0) {
        const wc = tmpS.copy(tmpP).multiplyScalar(1.3).add(cCenter);
        const d = wc.distanceTo(pW);
        const k = Math.max(0, 1 - d / 3.6) * pointer.strength;
        f.push.lerp(wc.sub(pW).normalize().multiplyScalar(k * 1.3), 0.14);
      } else f.push.multiplyScalar(0.9);
      tmpP.add(f.push);
      tmpQ.setFromAxisAngle(f.spin, frag * 0.5 + f.push.length() * 0.4);
      tmpM.compose(tmpP, tmpQ, f.s);
      concrete.setMatrixAt(i, tmpM);
    }
    concrete.instanceMatrix.needsUpdate = true;

    // luci
    const lab = bell(p, 0.535, 0.66, 0.02);
    if (p > 0.535) {
      key.position.set(st[0] - 4, st[1] + 6, st[2] + 7);
      key.color.copy(keyCol); key.distance = 40; key.decay = 1.6;
      key.intensity = 120 * lab;
    }
    lastP = p;
  }

  /** Punti sulla superficie della trave (alla posa finale nel laboratorio) per la transizione in particelle. */
  function beamSurfacePoints(count, rnd) {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = beamTo.x + rnd() * 12;
      const part = rnd();
      let y, z;
      if (part < 0.36) { y = 0.43 * 1.7 + (rnd() > 0.5 ? 0.07 : -0.07) * 1.7; z = (rnd() - 0.5) * 1.05; }
      else if (part < 0.72) { y = -0.43 * 1.7 + (rnd() > 0.5 ? 0.07 : -0.07) * 1.7; z = (rnd() - 0.5) * 1.05; }
      else { y = (rnd() - 0.5) * 0.72 * 1.7; z = (rnd() > 0.5 ? 0.08 : -0.08) * 1.05; }
      out[i * 3] = x; out[i * 3 + 1] = beamTo.y + y; out[i * 3 + 2] = beamTo.z + z;
    }
    return out;
  }

  const anchors = {
    steel: new THREE.Vector3(...STATIONS.steel).add(new THREE.Vector3(0, -4.2, 0)),
    concrete: new THREE.Vector3(...STATIONS.concrete).add(new THREE.Vector3(0, -5.6, 0)),
    glass: new THREE.Vector3(...STATIONS.glass).add(new THREE.Vector3(0, -5.2, 0)),
  };

  return { group, update, beamSurfacePoints, anchors, beamU };
}
