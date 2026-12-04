// Il nucleo: cromo liquido su icosfera. Lo spostamento (rumore, frutto, rigonfiamento sotto il puntatore,
// onda al tocco, punte di ferrofluido al clic) è calcolato nel vertex shader; le normali si ricavano per differenze finite,
// così i riflessi PBR seguono davvero la superficie che si muove.
import * as THREE from 'three';
import { SNOISE } from './glsl.js';

export function createNucleus({ detail = 32, iridescence = true } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#e6edf5', metalness: 1, roughness: 0.07,
    clearcoat: 0.5, clearcoatRoughness: 0.12,
    iridescence: iridescence ? 0.32 : 0, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 520],
    envMapIntensity: 1.35,
  });
  const u = {
    uTime: { value: 0 }, uAmp: { value: 0.06 }, uFreq: { value: 0.85 }, uApple: { value: 0 },
    uPtr: { value: new THREE.Vector3(0, 0, 1) }, uPtrAmt: { value: 0 }, uStir: { value: 0 },
    uRipO: { value: new THREE.Vector3(0, 0, 1) }, uRipT: { value: 10 },
    uSplash: { value: 0 }, uSeed: { value: new THREE.Vector3() },
    uPulse: { value: 0 }, uRim: { value: 0.5 }, uRimColor: { value: new THREE.Color('#2bb2fc') },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime, uAmp, uFreq, uApple, uPtrAmt, uRipT, uPulse, uStir, uSplash;
uniform vec3 uPtr, uRipO, uSeed;
${SNOISE}
vec3 nucleus(vec3 p){
  vec3 d = normalize(p);
  float y = d.y;
  // frutto: fianchi pieni, fossetta in alto e in basso, leggermente più largo in alto
  float fruit = 1.0 + 0.11 * (1.0 - y * y) + 0.06 * y - 0.36 * exp(-(1.0 - y) * 13.0) - 0.2 * exp(-(1.0 + y) * 15.0);
  float r = mix(1.0, fruit, uApple);
  float t = uTime;
  float n = snoise(d * uFreq + vec3(0.0, t * 0.2, t * 0.15)) * 0.82 + snoise(d * uFreq * 2.1 - vec3(t * 0.24)) * 0.18;
  r += n * uAmp * (1.0 - uApple * 0.75);
  r += uPulse * 0.05 * snoise(d * 3.0 + t);
  // puntatore: un rigonfiamento largo che segue il mouse, e il metallo che ribolle attorno al punto toccato;
  // più il mouse si muove sopra la palla (uStir), più tutta la superficie si agita
  float k = max(0.0, dot(d, uPtr));
  r += pow(k, 7.0) * uPtrAmt * 0.3;
  // (rami su uniform: a riposo il rumore in più non costa nulla)
  if (uPtrAmt > 0.002) r += pow(k, 3.0) * uPtrAmt * (0.05 + 0.14 * uStir) * snoise(d * 5.0 + vec3(0.0, t * 1.7, t * 1.3));
  if (uStir > 0.002) r += uStir * 0.13 * snoise(d * 2.3 + vec3(t * 0.9, 0.0, -t * 0.7));
  float ang = acos(clamp(dot(d, uRipO), -1.0, 1.0));
  float w = ang - uRipT * 2.4;
  r += sin(w * 16.0) * exp(-w * w * 22.0) * exp(-uRipT * 1.1) * 0.07;
  // clic: il metallo liquido si irrigidisce in punte, come un ferrofluido vicino a un magnete, più alte dal lato colpito
  if (uSplash > 0.002) {
    float sp = max(0.0, snoise(d * 5.5 + uSeed));
    r += uSplash * pow(sp, 2.2) * (0.55 + 0.45 * max(0.0, dot(d, uRipO))) * 0.75;
  }
  return d * r;
}`)
      .replace('#include <beginnormal_vertex>', `
vec3 nd = normalize(position);
vec3 nt = normalize(cross(nd, abs(nd.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
vec3 nb = cross(nd, nt);
vec3 nP0 = nucleus(nd);
vec3 nP1 = nucleus(nd + nt * 0.012);
vec3 nP2 = nucleus(nd + nb * 0.012);
vec3 objectNormal = normalize(cross(nP1 - nP0, nP2 - nP0));
if (dot(objectNormal, nP0) < 0.0) objectNormal = -objectNormal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = nP0;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim;\nuniform vec3 uRimColor;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float nFr = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
totalEmissiveRadiance += uRimColor * nFr * uRim;`);
  };
  mat.customProgramCacheKey = () => 'anyma-nucleus';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.u = u;
  return mesh;
}

/** Texture radiale per aloni e punti di luce (additiva). */
export function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(150,210,255,.35)') {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.12, mid);
  gr.addColorStop(0.45, 'rgba(43,178,252,.08)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
