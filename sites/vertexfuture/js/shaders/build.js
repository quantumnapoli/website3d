// Shader di costruzione condiviso da fondazioni, torre e città.
// Ogni istanza ha una posizione finale (instanceMatrix) e, negli attributi, la propria "storia":
//   aWin  = (t0, t1, modo, arco)  finestra nel progress globale, modo 0 traslazione · 1 cresce in Y · 2 cresce in X · 3 emerge in XZ
//   aFrom = offset iniziale (mondo), aRot = asse + angolo iniziale, aExp = offset dell'esploso, aAux = offset del varco
//   aMeta = (gruppo/tipo, seme)
// La GPU calcola la trasformazione da uP: stessa p → stessa geometria, in avanti e all'indietro.
import * as THREE from 'three';

export const BU = {
  uP: { value: 0 },
  uExplode: { value: 0 },
  uOpen: { value: 0 },
  uHL: { value: 0 },
  uHLAmt: { value: 0 },
  uDissolve: { value: 0 },
  uNight: { value: 0 },
  uLights: { value: 0 },
  uTime: { value: 0 },
  uAccent: { value: new THREE.Color('#FF5A1F') },
  uGlowAmt: { value: 1 },
};

const VERT_PRE = /* glsl */ `
attribute vec4 aWin;
attribute vec3 aFrom;
attribute vec4 aRot;
attribute vec3 aExp;
attribute vec3 aAux;
attribute vec2 aMeta;
uniform float uP;
uniform float uExplode;
uniform float uOpen;
uniform float uHL;
uniform float uHLAmt;
varying vec2 vMeta;
varying float vGlow;
varying float vEdge;
varying float vHL;
mat3 vfRotAxis(vec3 a, float ang) {
  float s = sin(ang), c = cos(ang), oc = 1.0 - c;
  return mat3(oc*a.x*a.x + c, oc*a.x*a.y + a.z*s, oc*a.z*a.x - a.y*s,
              oc*a.x*a.y - a.z*s, oc*a.y*a.y + c, oc*a.y*a.z + a.x*s,
              oc*a.z*a.x + a.y*s, oc*a.y*a.z - a.x*s, oc*a.z*a.z + c);
}
mat4 vfBuild() {
  float k = clamp((uP - aWin.x) / max(aWin.y - aWin.x, 1e-5), 0.0, 1.0);
  float mode = aWin.z;
  float eo = 1.0 - pow(1.0 - k, 3.0);
  float eio = k * k * (3.0 - 2.0 * k);
  float on = k > 0.0 ? 1.0 : 1e-4;
  vec3 s = vec3(1.0);
  vec3 off = vec3(0.0);
  float ang = 0.0;
  vEdge = 0.0;
  if (mode < 0.5) {
    s = vec3(max(smoothstep(0.0, 0.06, k), 1e-4));
    off = aFrom * (1.0 - eo) + vec3(0.0, aWin.w * 4.0 * eo * (1.0 - eo), 0.0);
    ang = aRot.w * (1.0 - eo);
  } else if (mode < 1.5) {
    s = vec3(on, max(eio, 1e-4), on);
    off = aFrom * (1.0 - eio);
    ang = aRot.w * (1.0 - eio);
    vEdge = position.y;
  } else if (mode < 2.5) {
    s = vec3(max(eio, 1e-4), on, on);
    off = aFrom * (1.0 - eio);
    vEdge = position.x;
  } else {
    s = vec3(max(eio, 1e-4), on, max(eio, 1e-4));
    off = aFrom * (1.0 - eo);
    vEdge = 1.0 - 2.0 * max(abs(position.x), abs(position.z));
    vEdge = 1.0 - vEdge;
  }
  vGlow = (k > 0.0 && k < 1.0 && mode > 0.5) ? (1.0 - k) : 0.0;
  float hl = (aMeta.x > 0.5 && aMeta.x < 9.5 && abs(aMeta.x - uHL) < 0.5) ? uHLAmt : 0.0;
  vHL = hl;
  vMeta = aMeta;
  mat3 RS = mat3(s.x, 0.0, 0.0, 0.0, s.y, 0.0, 0.0, 0.0, s.z);
  if (abs(ang) + hl > 1e-4) RS = vfRotAxis(normalize(aRot.xyz + vec3(1e-6)), ang) * vfRotAxis(vec3(0.0, 1.0, 0.0), hl * 0.05) * RS * (1.0 + hl * 0.025);
  off += aExp * uExplode + aAux * uOpen;
  mat4 M = instanceMatrix * mat4(vec4(RS[0], 0.0), vec4(RS[1], 0.0), vec4(RS[2], 0.0), vec4(0.0, 0.0, 0.0, 1.0));
  M[3].xyz += off;
  return M;
}
`;

const FRAG_PRE = /* glsl */ `
uniform float uDissolve;
uniform float uNight;
uniform float uLights;
uniform float uTime;
uniform float uGlowAmt;
uniform vec3 uAccent;
varying vec2 vMeta;
varying float vGlow;
varying float vEdge;
varying float vHL;
varying vec3 vBW;
varying vec3 vBN;
varying vec3 vCenter;
float vfHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
`;

const chunk = (name) => THREE.ShaderChunk[name].replace(/instanceMatrix/g, 'bMatrix');

function patchVertex(shader, withNormals) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERT_PRE}\nvarying vec3 vBW;\nvarying vec3 vBN;\nvarying vec3 vCenter;`)
    .replace('void main() {', 'void main() {\n  mat4 bMatrix = vfBuild();')
    .replace('#include <defaultnormal_vertex>', chunk('defaultnormal_vertex'))
    .replace('#include <worldpos_vertex>', chunk('worldpos_vertex'))
    .replace('#include <project_vertex>', `${chunk('project_vertex')}
      vBW = (modelMatrix * bMatrix * vec4(transformed, 1.0)).xyz;
      vCenter = (modelMatrix * bMatrix * vec4(0.0, 0.5, 0.0, 1.0)).xyz;
      ${withNormals ? 'vBN = normalize(mat3(modelMatrix) * mat3(bMatrix) * objectNormal);' : 'vBN = vec3(0.0, 1.0, 0.0);'}`);
}

/**
 * Aggiunge il sistema di costruzione a un MeshStandardMaterial.
 * @param {object} o  windows: 'city' | 'facade' | null · dissolve · glow · rim (bordo luminoso dell'highlight)
 */
export function patchBuild(material, o = {}) {
  const defs = [];
  if (o.windows === 'city') defs.push('VF_CITY');
  if (o.windows === 'facade') defs.push('VF_FACADE');
  if (o.dissolve) defs.push('VF_DISSOLVE');
  if (o.glow !== false) defs.push('VF_GLOW');
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, BU, o.uniforms || {});
    patchVertex(shader, true);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${defs.map((d) => `#define ${d}`).join('\n')}\n${FRAG_PRE}`)
      .replace('void main() {', /* glsl */ `void main() {
        float vfDEdge = 0.0;
        #ifdef VF_DISSOLVE
          float dsv = vfHash(floor(vBW * 0.42) + 0.37);
          float dth = uDissolve * 1.4 - 0.22 + vBW.y * 0.0011;
          if (dsv < dth) discard;
          vfDEdge = uDissolve > 0.0 ? 1.0 - smoothstep(0.0, 0.08, dsv - dth) : 0.0;
        #endif`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 vfEmit = vec3(0.0);
        #ifdef VF_CITY
          vec3 wn = normalize(vBN);
          float bType = vMeta.x;
          if (abs(wn.y) < 0.45 && bType < 13.5) {
            float u = abs(wn.x) > abs(wn.z) ? vBW.z : vBW.x;
            if (bType > 12.5) { vec3 rl = vBW - vCenter; u = atan(rl.z, rl.x) * 9.0; }
            vec2 cs = bType > 10.5 && bType < 11.5 ? vec2(1.5, 3.0) : vec2(2.3, 3.7);
            vec2 g = vec2(u / cs.x, (vBW.y + 0.3) / cs.y);
            vec2 cell = floor(g); vec2 fr = fract(g);
            float w = step(0.12, fr.x) * step(fr.x, 0.88) * step(0.24, fr.y) * step(fr.y, 0.9);
            if (bType > 10.5 && bType < 11.5) w = step(0.32, fr.y) * step(fr.y, 0.86);
            if (bType > 11.5 && bType < 12.5) w *= step(1.5, g.y);
            float r = vfHash(vec3(cell, vMeta.y * 31.7 + floor(wn.x * 2.0 + wn.z * 3.0)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.06, 0.075), w * 0.82);
            float lit = w * step(r, uLights * 0.74);
            vec3 warm = mix(vec3(1.0, 0.78, 0.52), vec3(0.86, 0.92, 1.0), step(0.82, fract(r * 7.3)));
            vfEmit += warm * lit * uNight * (0.9 + 0.6 * fract(r * 13.1));
          }
          if (bType > 14.5) vfEmit += vec3(0.75, 0.85, 1.0) * uNight * 0.6;
        #endif
        #ifdef VF_FACADE
          float flit = step(vMeta.y, uLights * 0.78);
          vfEmit += mix(vec3(1.0, 0.8, 0.56), vec3(0.9, 0.95, 1.0), step(0.6, fract(vMeta.y * 17.0))) * flit * uNight * 0.95;
        #endif
        #ifdef VF_GLOW
          vfEmit += uAccent * vGlow * smoothstep(0.72, 1.0, vEdge) * 2.4 * uGlowAmt;
        #endif
        vfEmit += uAccent * vHL * 0.5;
        vfEmit += mix(uAccent, vec3(1.0, 0.9, 0.8), 0.35) * vfDEdge * 2.2;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vfEmit;');
  };
  material.customProgramCacheKey = () => `vfbuild-${defs.join('-')}`;
  material.userData.vf = o;
  return material;
}

/** Materiale di profondità per le ombre, con la stessa trasformazione di costruzione. */
export function buildDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, BU);
    patchVertex(shader, false);
  };
  m.customProgramCacheKey = () => 'vfbuild-depth';
  return m;
}

let depthShared;
/**
 * Crea un InstancedMesh dai record di costruzione.
 * record: { pos, size, rx, ry, rz, quat, t0, t1, mode, arc, from, rot:[ax,ay,az,ang], exp, aux, group, seed, color }
 */
export function buildInstanced(geometry, material, recs, { shadow = false, receive = false, name = '' } = {}) {
  const g = geometry.clone();
  const n = recs.length;
  const mesh = new THREE.InstancedMesh(g, material, n);
  mesh.name = name;
  const aWin = new Float32Array(n * 4), aFrom = new Float32Array(n * 3), aRot = new Float32Array(n * 4);
  const aExp = new Float32Array(n * 3), aAux = new Float32Array(n * 3), aMeta = new Float32Array(n * 2);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const col = new THREE.Color();
  let extra = 0;
  let hasColor = false;
  for (let i = 0; i < n; i++) {
    const r = recs[i];
    p.set(r.pos[0], r.pos[1], r.pos[2]);
    if (r.quat) q.copy(r.quat); else { e.set(r.rx || 0, r.ry || 0, r.rz || 0, 'YXZ'); q.setFromEuler(e); }
    s.set(r.size[0], r.size[1], r.size[2]);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    if (r.color !== undefined) { hasColor = true; mesh.setColorAt(i, col.set(r.color)); }
    aWin[i * 4] = r.t0 ?? 0; aWin[i * 4 + 1] = r.t1 ?? 0.0001; aWin[i * 4 + 2] = r.mode ?? 0; aWin[i * 4 + 3] = r.arc ?? 0;
    const f = r.from || [0, 0, 0], x = r.exp || [0, 0, 0], a = r.aux || [0, 0, 0], ro = r.rot || [0, 1, 0, 0];
    aFrom.set(f, i * 3); aExp.set(x, i * 3); aAux.set(a, i * 3); aRot.set(ro, i * 4);
    aMeta[i * 2] = r.group ?? 0; aMeta[i * 2 + 1] = r.seed ?? 0;
    extra = Math.max(extra, Math.hypot(...f) + Math.abs(r.arc || 0), Math.hypot(...x) + Math.hypot(...a));
  }
  if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  g.setAttribute('aWin', new THREE.InstancedBufferAttribute(aWin, 4));
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(aFrom, 3));
  g.setAttribute('aRot', new THREE.InstancedBufferAttribute(aRot, 4));
  g.setAttribute('aExp', new THREE.InstancedBufferAttribute(aExp, 3));
  g.setAttribute('aAux', new THREE.InstancedBufferAttribute(aAux, 3));
  g.setAttribute('aMeta', new THREE.InstancedBufferAttribute(aMeta, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  // gli elementi in volo o esplosi escono dalla posizione finale: allarghiamo la sfera per il frustum culling
  mesh.boundingSphere.radius += extra;
  mesh.castShadow = shadow;
  mesh.receiveShadow = receive;
  if (shadow) { depthShared = depthShared || buildDepthMaterial(); mesh.customDepthMaterial = depthShared; }
  return mesh;
}
