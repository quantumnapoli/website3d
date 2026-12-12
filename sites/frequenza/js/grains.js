// FREQUENZA — particelle su GPU: la stessa nuvola di punti in tre stati, mescolati da uniform.
//   · alone (uHalo): filamenti che escono dalla sfera con gli acuti. Ogni punto appartiene a un filamento
//     (una direzione) e ha un parametro s lungo di esso; la lunghezza segue la banda alta.
//   · grani (uGrain): sabbia sulla lastra di Chladni. Il moto è calcolato nel vertex shader, senza stato:
//     ogni grano parte da una posizione casuale e scende verso la linea nodale più vicina con cinque passi
//     di Newton sulla funzione C(x, y) = cos(nπx)cos(mπy) − cos(mπx)cos(nπy) (p ← p − C·∇C / |∇C|²).
//     Cambiando figura (uChMix) i grani migrano dalla vecchia linea alla nuova, sollevati dalla vibrazione.
//     Essendo funzione pura dei parametri, lo stato è reversibile con lo scroll e non va ricostruito
//     dopo la perdita del contesto WebGL.
//   · convergenza (uCollapse): tutti i punti scendono a spirale verso il centro.
import * as THREE from 'three';
import { rng } from '../_shared/engine/vol3/index.js';
import { PALETTE, BASS_FIELD, CHLADNI } from './shaders/matter.glsl.js';

const VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uBands;
uniform vec3 uAmp;
uniform float uHalo;
uniform float uGrain;
uniform float uSettle;
uniform float uCollapse;
uniform vec4 uChladni;
uniform float uChMix;
uniform float uVib;
uniform float uShake;
uniform float uBurst;
uniform float uSize;
uniform float uPx;
uniform float uFade;
attribute vec3 aDir;
attribute vec4 aSeed;
varying vec3 vCol;
${PALETTE}
${BASS_FIELD}
${CHLADNI}

vec2 settle(vec2 p, float n, float m){
  float a = n * PI, b = m * PI;
  for (int i = 0; i < 5; i++){
    float cnx = cos(a * p.x), snx = sin(a * p.x), cmy = cos(b * p.y), smy = sin(b * p.y);
    float cmx = cos(b * p.x), smx = sin(b * p.x), cny = cos(a * p.y), sny = sin(a * p.y);
    float C = cnx * cmy - cmx * cny;
    vec2 g = vec2(-a * snx * cmy + b * smx * cny, -b * cnx * smy + a * cmx * sny);
    p -= C * g / (dot(g, g) + 5.);
  }
  return clamp(p, .003, .997);
}

void main(){
  float s = position.z;
  float alpha = 0.;
  vec3 col = vec3(0.);

  // ---- alone: filamenti dagli acuti ----
  vec3 hp = vec3(0.);
  if (uGrain < .999){
    float fire = .5 + .5 * sin(uTime * (1.4 + aSeed.x * 2.) + aSeed.y * 40.);
    fire = fire * fire * fire;
    float L = (.04 + uBands.z * (.25 + 1.3 * fire)) * uHalo + uBurst * (.25 + .9 * aSeed.w);
    vec3 dir = normalize(aDir + .3 * s * s * vec3(sin(uTime * 1.3 + aDir.y * 9.), sin(uTime * 1.1 + aDir.z * 7.), sin(uTime * .9 + aDir.x * 8.)));
    float base = 1. + uAmp.x * (.3 + uBands.x) * bassField(aDir, uTime * .6);
    hp = dir * (base * .985 + s * L);
    float vis = smoothstep(.015, .12, s * L);
    alpha = vis * (1. - s) * (1. - uGrain);
    col = mix(C_UV * 2.6, C_MAG * 2.2, aSeed.z * aSeed.z) * (.4 + 1.6 * uBands.z + 2. * uBurst) + C_SILVER * 1.4 * (1. - s) * (1. - s);
  }

  // ---- grani sulla lastra ----
  vec3 gp = vec3(0.);
  if (uGrain > .001){
    vec2 b = position.xy;
    vec2 pa = settle(b, uChladni.x, uChladni.y);
    vec2 pb = uChMix > .001 ? settle(b, uChladni.z, uChladni.w) : pa;
    float stray = step(aSeed.w, .1);
    float k = uSettle * (1. - .55 * stray) * (.86 + .14 * aSeed.x);
    vec2 q = mix(b, mix(pa, pb, smoothstep(0., 1., uChMix)), k);
    // durante il cambio di figura i grani saltano e scivolano
    float hopT = uShake * (.6 + .8 * aSeed.z);
    q += hopT * .05 * vec2(sin(uTime * 9. + aSeed.x * 60.), cos(uTime * 8. + aSeed.y * 60.));
    q += (aSeed.xy - .5) * .011;
    float C = mix(chladni(q, uChladni.x, uChladni.y), chladni(q, uChladni.z, uChladni.w), uChMix);
    float hop = abs(sin(uTime * 17. + aSeed.z * 30.)) * (abs(C) * uVib * 1.6 + hopT * .12);
    gp = vec3((q.x * 2. - 1.) * 1.62, .034 + C * uVib + hop, (q.y * 2. - 1.) * 1.62);
    float ga = uGrain * (.55 + .45 * aSeed.x);
    vec3 gc = mix(C_SILVER * 2.3, C_UV * 2.2 + C_SILVER * .8, step(.82, aSeed.z)) * (1. + uShake * 1.2);
    col = mix(col, gc, uGrain);
    alpha = mix(alpha, ga, uGrain);
  }

  vec3 P = mix(hp, gp, smoothstep(0., 1., uGrain));

  // ---- convergenza ----
  if (uCollapse > .001){
    float cc = clamp(uCollapse * (1. + .7 * aSeed.x), 0., 1.);
    cc = cc * cc * (3. - 2. * cc);
    float ang = cc * (3. + 6. * aSeed.z);
    float cs = cos(ang), sn = sin(ang);
    P = vec3(P.x * cs - P.z * sn, P.y, P.x * sn + P.z * cs) * (1. - cc);
    alpha *= 1. + cc * 1.5;
    alpha *= 1. - smoothstep(.9, 1., cc);
  }

  vec4 mv = modelViewMatrix * vec4(P, 1.);
  gl_Position = projectionMatrix * mv;
  float size = uSize * uPx * (.55 + .9 * aSeed.w) / max(-mv.z, .4);
  gl_PointSize = max(size, 1.);
  vCol = col * alpha * min(1., size) * uFade;
}`;

const FRAG = /* glsl */ `
varying vec3 vCol;
void main(){
  float r = length(gl_PointCoord - .5);
  if (r > .5) discard;
  gl_FragColor = vec4(vCol * smoothstep(.5, .12, r), 1.);
}`;

export function createGrains({ count, matterUniforms }) {
  const rand = rng(21);
  const per = 48;
  const filaments = Math.max(1, Math.floor(count / per));
  const dirs = new Float32Array(filaments * 3);
  for (let i = 0; i < filaments; i++) {
    const y = 1 - 2 * rand(), r = Math.sqrt(1 - y * y), a = rand() * Math.PI * 2;
    dirs[i * 3] = Math.cos(a) * r; dirs[i * 3 + 1] = y; dirs[i * 3 + 2] = Math.sin(a) * r;
  }
  const pos = new Float32Array(count * 3), dir = new Float32Array(count * 3), seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const f = i % filaments;
    pos[i * 3] = rand(); pos[i * 3 + 1] = rand(); pos[i * 3 + 2] = Math.pow(rand(), 0.8);
    dir[i * 3] = dirs[f * 3]; dir[i * 3 + 1] = dirs[f * 3 + 1]; dir[i * 3 + 2] = dirs[f * 3 + 2];
    seed[i * 4] = rand(); seed[i * 4 + 1] = rand(); seed[i * 4 + 2] = rand(); seed[i * 4 + 3] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);

  const U = {
    uTime: matterUniforms.uTime, uBands: matterUniforms.uBands, uAmp: matterUniforms.uAmp,
    uHalo: { value: 1 }, uGrain: { value: 0 }, uSettle: { value: 0 }, uCollapse: matterUniforms.uCollapse,
    uChladni: matterUniforms.uChladni, uChMix: matterUniforms.uChMix, uVib: matterUniforms.uVib,
    uShake: { value: 0 }, uBurst: { value: 0 }, uSize: { value: 11 }, uPx: { value: 1 }, uFade: matterUniforms.uFade,
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: U,
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(g, material);
  points.frustumCulled = false;
  return { points, uniforms: U, count, dispose() { g.dispose(); material.dispose(); } };
}
