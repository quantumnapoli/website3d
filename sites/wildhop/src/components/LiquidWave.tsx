'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ambient, fx, type Quality } from '@/lib/fx';
import { IMPACT_TIME, cameraDirection } from '@/lib/camera';
import { LIQUID_SHADE, MATH, NOISE, OUTPUT, STUDIO } from '@/lib/glsl';

// Sistema liquido: la birra come materia tridimensionale.
//  - LiquidCore: la goccia iniziale che si apre in un vortice a nastri (stessa mesh, morph nel vertex shader)
//  - Wave: l'onda che erompe dalla lattina, superficie deformata da noise e spinta verso la camera
//  - Veil: il velo dorato quando la camera attraversa il liquido

const CORE_VERT = /* glsl */ `
uniform float uVortex;
uniform float uVortexOut;
uniform float uSpin;
uniform float uTime;
varying vec3 vWorld;
varying vec3 vN;
varying vec2 vUv2;
varying float vMorph;
${NOISE}
${MATH}
vec3 corePos(vec2 q, out float morph){
  float th = q.y * 3.14159265;
  float ph = q.x * WH_TAU;
  // goccia: sfera che respira
  vec3 dir = vec3(sin(th) * sin(ph), cos(th), sin(th) * cos(ph));
  float wob = snoise(dir * 1.05 + vec3(0.0, uTime * 0.3, uSpin * 0.2)) * 0.035;
  vec3 drop = dir * (0.4 + wob);
  // punta superiore appena accennata: è una goccia, non una sfera
  float tip = pow(max(dir.y, 0.0), 2.6);
  drop.xz *= 1.0 - 0.3 * tip;
  drop.y += 0.2 * tip;
  // vortice: imbuto che si allarga verso l'alto, avvitato
  float v = 1.0 - q.y;
  float rv = 0.07 + 1.35 * pow(v, 1.75);
  float av = ph + (1.0 - v) * 5.2 + uSpin + v * uSpin * 0.25;
  float rip = snoise(vec3(q.x * 6.0, v * 4.0 - uSpin * 0.4, uTime * 0.2)) * 0.07 * v;
  rv = (rv + rip) * (1.0 + uVortexOut * 1.4);
  vec3 vort = vec3(sin(av) * rv, (v - 0.42) * 2.5 * (1.0 - uVortexOut * 0.35), cos(av) * rv);
  morph = wh_ease(wh_sat(uVortex * 1.55 - (1.0 - v) * 0.55));
  return mix(drop, vort, morph);
}
void main(){
  float m;
  vec3 p = corePos(uv, m);
  float e = 0.0035;
  float m2;
  vec3 pu = corePos(uv + vec2(e, 0.0), m2);
  vec3 pv = corePos(uv + vec2(0.0, e), m2);
  vec3 n = cross(pv - p, pu - p);
  float l = length(n);
  vec3 sph = normalize(position);
  n = l > 1e-7 ? n / l : sph;
  if (dot(n, sph) < 0.0 && m < 0.5) n = -n;
  vN = normalize(mat3(modelMatrix) * n);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vUv2 = uv;
  vMorph = m;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const CORE_FRAG = /* glsl */ `
uniform float uVortexOut;
uniform float uSpin;
varying vec3 vWorld;
varying vec3 vN;
varying vec2 vUv2;
varying float vMorph;
${MATH}
${STUDIO}
${LIQUID_SHADE}
void main(){
  // il foglio liquido si apre in tre nastri a spirale
  float v = 1.0 - vUv2.y;
  float arms = sin(vUv2.x * WH_TAU * 5.0 + v * 9.0 - uSpin * 0.6) + 0.35 * sin(vUv2.x * WH_TAU * 2.0 - v * 5.0 + uSpin * 0.3);
  float thr = mix(-1.5, 0.12, vMorph) + uVortexOut * 1.4 + smoothstep(0.7, 1.0, v) * vMorph * 1.0;
  if (arms < thr) discard;
  float rim = 1.0 - smoothstep(0.0, 0.35, arms - thr);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 N = normalize(vN);
  if (dot(N, V) < 0.0) N = -N;
  vec3 col = wh_liquid(N, V, 0.0, rim * vMorph * 0.6 + (1.0 - vMorph) * 0.3);
  gl_FragColor = vec4(col, 1.0);
  ${OUTPUT}
}
`;

const WAVE_VERT = /* glsl */ `
uniform float uWave;
uniform float uWaveOut;
uniform float uTime;
uniform vec3 uToCam;
varying vec3 vWorld;
varying vec3 vN;
varying float vFoam;
varying float vThin;
${NOISE}
${MATH}
vec3 wavePos(vec3 dir, out float crest){
  float g = uWave;
  float flow = uTime * 0.06;
  float n1 = snoise(dir * 1.25 + vec3(0.0, -g * 0.9, flow));
  float n2 = snoise(dir * 2.9 + vec3(g * 1.6, flow, 3.1));
  float n3 = snoise(dir * 6.5 + vec3(1.7, g * 2.2, -flow));
  float lobe = pow(max(dot(dir, uToCam), 0.0), 1.6);     // la massa che avanza verso l'obiettivo
  float crown = pow(1.0 - abs(dir.y), 2.2);               // corona orizzontale
  // lingue di liquido: larghe all'uscita, si ritirano per prime quando l'onda viene risucchiata
  float tend = pow(max(n2, 0.0), 1.35) * (1.0 - uWaveOut);
  float r = 0.5 + 0.85 * crown * (0.55 + 0.45 * n1) + 2.7 * lobe * (0.78 + 0.22 * n1) + 1.0 * tend * (0.35 + g) + 0.085 * n3;
  crest = tend;
  // risucchio: il liquido torna verso il centro assottigliandosi
  float back = wh_ease(uWaveOut);
  r *= g * (1.0 - back);
  vec3 p = dir * r;
  p.y = p.y * 0.86 + 0.12 * g * crown;
  return p;
}
void main(){
  vec3 dir = normalize(position);
  float crest;
  vec3 p = wavePos(dir, crest);
  // normale da differenze finite sulla superficie deformata
  vec3 ref = abs(dir.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 t1 = normalize(cross(ref, dir));
  vec3 t2 = cross(dir, t1);
  float e = 0.012;
  float c2;
  vec3 p1 = wavePos(normalize(dir + t1 * e), c2);
  vec3 p2 = wavePos(normalize(dir + t2 * e), c2);
  vec3 n = normalize(cross(p1 - p, p2 - p));
  if (dot(n, dir) < 0.0) n = -n;
  vN = normalize(mat3(modelMatrix) * n);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vFoam = smoothstep(0.6, 1.0, crest) * smoothstep(0.15, 0.6, uWave);
  vThin = crest * 0.35;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const WAVE_FRAG = /* glsl */ `
varying vec3 vWorld;
varying vec3 vN;
varying float vFoam;
varying float vThin;
${MATH}
${STUDIO}
${LIQUID_SHADE}
void main(){
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 N = normalize(vN);
  float inside = step(dot(N, V), 0.0);
  N = mix(N, -N, inside);
  vec3 col = wh_liquid(N, V, vFoam * (1.0 - inside) * 0.5, vThin * (1.0 - inside) + inside * 0.12);
  gl_FragColor = vec4(col, 1.0);
  ${OUTPUT}
}
`;

const VEIL_VERT = /* glsl */ `
varying vec2 vUv2;
void main(){
  vUv2 = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const VEIL_FRAG = /* glsl */ `
uniform float uImmerse;
uniform float uTime;
uniform float uPhase;
uniform float uAspect;
varying vec2 vUv2;
${NOISE}
${MATH}
void main(){
  vec2 p = (vUv2 - 0.5) * vec2(uAspect, 1.0);
  float r = length(p);
  float a = atan(p.y, p.x);
  // tunnel: il liquido scorre dal centro verso i bordi mentre la camera lo attraversa
  float travel = uPhase * 2.6 + uTime * 0.12;
  vec3 q = vec3(cos(a) * 1.4, sin(a) * 1.4, log(r + 0.05) * 1.25 - travel);
  float n = snoise(q);
  float n2 = snoise(q * 2.3 + vec3(3.1, 0.0, n * 0.4));
  float streak = pow(1.0 - abs(n2), 6.0);
  vec3 deep = vec3(0.19, 0.045, 0.0);
  vec3 amber = vec3(0.66, 0.24, 0.006);
  vec3 gold = vec3(1.0, 0.56, 0.03);
  vec3 col = mix(deep, amber, smoothstep(-0.8, 0.35, n + (0.45 - r) * 1.3));
  col = mix(col, gold, smoothstep(0.1, 1.0, n + (0.3 - r) * 1.6));
  col += vec3(1.0, 0.82, 0.4) * streak * (0.1 + 0.3 * smoothstep(0.0, 0.7, r));
  // il liquido è più denso ai bordi dell'inquadratura
  float density = uImmerse * mix(0.38, 0.86, smoothstep(0.1, 0.85, r));
  gl_FragColor = vec4(col, density);
  ${OUTPUT}
}
`;

export function LiquidWave({ quality }: { quality: Quality }) {
  const objects = useMemo(() => {
    const lightDir = new THREE.Vector3(0.45, 0.75, 0.5).normalize();
    const toCam = cameraDirection(IMPACT_TIME).clone();
    toCam.y = 0.04;
    toCam.normalize();

    const coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERT,
      fragmentShader: CORE_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uVortex: { value: 0 },
        uVortexOut: { value: 0 },
        uSpin: { value: 0 },
        uTime: { value: 0 },
        uLightDir: { value: lightDir },
        uGlow: { value: 1.5 },
      },
    });
    const coreGeo = new THREE.SphereGeometry(1, quality.mobile ? 96 : 176, quality.mobile ? 64 : 120);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.frustumCulled = false;

    const waveMat = new THREE.ShaderMaterial({
      vertexShader: WAVE_VERT,
      fragmentShader: WAVE_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uWave: { value: 0 },
        uWaveOut: { value: 0 },
        uTime: { value: 0 },
        uToCam: { value: toCam },
        uLightDir: { value: lightDir },
        uGlow: { value: 1.0 },
      },
    });
    const waveGeo = new THREE.SphereGeometry(1, quality.waveSegments[0], quality.waveSegments[1]);
    const wave = new THREE.Mesh(waveGeo, waveMat);
    wave.frustumCulled = false;

    const veilMat = new THREE.ShaderMaterial({
      vertexShader: VEIL_VERT,
      fragmentShader: VEIL_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uImmerse: { value: 0 },
        uTime: { value: 0 },
        uPhase: { value: 0 },
        uAspect: { value: 1 },
      },
    });
    const veilGeo = new THREE.PlaneGeometry(2, 2);
    const veil = new THREE.Mesh(veilGeo, veilMat);
    veil.frustumCulled = false;
    veil.renderOrder = 10;

    const group = new THREE.Group();
    group.add(core, wave, veil);
    return { group, core, wave, veil, coreMat, waveMat, veilMat, coreGeo, waveGeo, veilGeo };
  }, [quality]);

  useEffect(
    () => () => {
      [objects.coreGeo, objects.waveGeo, objects.veilGeo, objects.coreMat, objects.waveMat, objects.veilMat].forEach((o) => o.dispose());
    },
    [objects],
  );

  useFrame((state) => {
    const { core, wave, veil, coreMat, waveMat, veilMat } = objects;
    const t = ambient.time;

    core.visible = fx.vortexOut < 0.999 && fx.build < 0.2;
    coreMat.uniforms.uVortex.value = fx.vortex;
    coreMat.uniforms.uVortexOut.value = fx.vortexOut;
    coreMat.uniforms.uSpin.value = fx.spin;
    coreMat.uniforms.uTime.value = t;
    // la goccia galleggia finché non diventa vortice
    core.position.y = Math.sin(t * 1.1) * 0.05 * (1 - fx.vortex);

    wave.visible = fx.wave > 0.001 && fx.waveOut < 0.999;
    waveMat.uniforms.uWave.value = fx.wave;
    waveMat.uniforms.uWaveOut.value = fx.waveOut;
    waveMat.uniforms.uTime.value = t;

    veil.visible = fx.immerse > 0.001;
    veilMat.uniforms.uImmerse.value = fx.immerse;
    veilMat.uniforms.uTime.value = t;
    veilMat.uniforms.uPhase.value = fx.wave + fx.waveOut;
    veilMat.uniforms.uAspect.value = state.size.width / state.size.height;
  });

  return <primitive object={objects.group} />;
}
