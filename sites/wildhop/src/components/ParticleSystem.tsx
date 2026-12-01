'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ambient, fx, pointer, type Quality } from '@/lib/fx';
import { FINAL_TIME, IMPACT_TIME, cameraDirection } from '@/lib/camera';
import { sampleCanSurface } from '@/lib/canGeometry';
import { INGREDIENT_PATH, LIQUID_SHADE, MATH, OUTPUT, STUDIO } from '@/lib/glsl';
import { rng } from '@/lib/patch';

// Due dei tre sistemi particellari (il terzo, i frammenti metallici, è il corpo stesso della lattina):
//  - GOLDEN DUST: punti luminosi che passano da una formazione all'altra (guscio, vortice, nube,
//    sagoma della lattina, onda d'urto, anello finale) e reagiscono al puntatore
//  - LIQUID DROPLETS: gocce tridimensionali istanziate, proiettate dall'impatto e poi richiamate
// Ogni traiettoria è una funzione dei valori di regia: deterministica e reversibile.

const DUST_VERT = /* glsl */ `
attribute vec3 aCloud;
attribute vec3 aCan;
attribute vec3 aRing;
attribute vec4 aSeed;
uniform float uDustIn;
uniform float uVortex;
uniform float uSpin;
uniform float uEmerge;
uniform float uOrbit;
uniform float uToCan;
uniform float uSolid;
uniform float uCanRot;
uniform float uBlast;
uniform float uRing;
uniform float uRingSpin;
uniform float uMetal;
uniform float uTime;
uniform float uPixel;
uniform float uAspect;
uniform float uMagnet;
uniform vec2 uPointer;
uniform vec3 uRingC;
uniform vec3 uRingX;
uniform vec3 uRingY;
uniform vec3 uRingZ;
varying float vAlpha;
varying vec3 vColor;
${MATH}
void main(){
  // 1. guscio attorno alla goccia, con una deriva lenta
  vec3 p = position;
  p += 0.07 * vec3(sin(uTime * 0.5 + aSeed.x * 40.0), cos(uTime * 0.42 + aSeed.y * 40.0), sin(uTime * 0.46 + aSeed.z * 40.0));
  // 2. vortice: più veloce vicino all'asse, risucchio verso l'imbuto
  float rxz = length(p.xz);
  float ang = uVortex * (2.6 / (0.3 + rxz) + uSpin * (0.2 + 0.9 / (0.6 + rxz)));
  p.xz = wh_rot(ang) * p.xz;
  p.xz *= 1.0 - 0.42 * uVortex * smoothstep(3.2, 0.4, rxz);
  // 3. nube attraversata dalla camera insieme agli ingredienti
  float c = wh_ease(wh_stagger(uEmerge, aSeed.x, 0.5));
  p = mix(p, wh_rotY(aCloud, uOrbit * (0.22 + 0.5 * aSeed.y)), c);
  // 4. sagoma della lattina: arrivo a spirale sulla superficie
  float k = wh_ease(wh_stagger(uToCan, aSeed.y, 0.6));
  vec3 cp = wh_rotY(aCan, uCanRot);
  p = wh_rotY(mix(p, cp, k), (1.0 - k) * k * 3.4);
  // 5. onda d'urto dell'impatto
  float b = wh_stagger(uBlast, aSeed.z, 0.4);
  vec3 bdir = normalize(cp + vec3(0.001, (aSeed.x - 0.5) * 0.9, 0.001));
  p += bdir * b * (1.0 + 6.5 * aSeed.w);
  // 6. anello dorato dietro al prodotto (60% delle particelle), il resto resta in sospensione
  float r = wh_ease(wh_stagger(uRing, aSeed.w, 0.5));
  float member = step(aSeed.z, 0.6);
  vec2 rp = wh_rot(uRingSpin * (0.5 + 0.9 * aSeed.x)) * aRing.xy;
  vec3 ringP = uRingC + uRingX * rp.x + uRingY * rp.y + uRingZ * aRing.z;
  vec3 restP = aCloud * 0.75 + vec3(0.0, sin(uTime * 0.3 + aSeed.x * 30.0) * 0.1, 0.0);
  p = mix(p, mix(restP, ringP, member), r);

  vec4 mv = viewMatrix * vec4(p, 1.0);
  // magnete: il puntatore attira e fa ruotare le particelle; quelle vicine alla camera si spostano di più
  vec4 clip0 = projectionMatrix * mv;
  vec2 d = uPointer - clip0.xy / max(clip0.w, 0.0001);
  d.x *= uAspect;
  float fall = exp(-dot(d, d) * 6.0) * uMagnet;
  mv.xy += (d + vec2(-d.y, d.x) * 0.7) * fall * 0.85;
  gl_Position = projectionMatrix * mv;

  float size = (0.012 + 0.03 * aSeed.w * aSeed.w) * uPixel / max(-mv.z, 0.05);
  // da vicino diventano dischi morbidi fuori fuoco
  float soft = clamp(5.0 / max(size, 0.001), 0.12, 1.0);
  gl_PointSize = clamp(size, 1.0, 46.0);

  float appear = smoothstep(aSeed.x * 0.8, aSeed.x * 0.8 + 0.2, uDustIn);
  float twinkle = 0.62 + 0.38 * sin(uTime * 2.2 + aSeed.y * 90.0);
  float onSurface = k * (1.0 - step(0.0005, b)) * (1.0 - r);
  float hidden = mix(1.0, 1.0 - uSolid, onSurface);
  float tail = mix(1.0, mix(0.35, 1.0, member), r);
  vAlpha = appear * twinkle * soft * hidden * tail;

  vec3 gold = mix(vec3(1.0, 0.84, 0.0), vec3(1.0, 0.42, 0.0), aSeed.y * aSeed.y);
  gold = mix(gold, vec3(1.0, 0.95, 0.78), step(0.86, aSeed.x));
  vec3 metal = mix(vec3(0.72, 0.78, 0.9), vec3(1.0), aSeed.w);
  vColor = mix(gold, metal, uMetal * k);
}
`;

const DUST_FRAG = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  vec3 col = vColor * (1.0 + 2.4 * smoothstep(0.22, 0.0, d));
  gl_FragColor = vec4(col, a * vAlpha);
  ${OUTPUT}
}
`;

const DROP_VERT = /* glsl */ `
attribute vec4 aSeed;
attribute vec4 aDir; // xyz direzione del getto, w = 1 se partecipa anche alla scena degli ingredienti
uniform float uBurst;
uniform float uTwist;
varying vec3 vWorld;
varying vec3 vN;
${MATH}
${INGREDIENT_PATH}
void main(){
  float life;
  vec3 ip = wh_ingredient(aSeed, life);
  float size = 0.011 + 0.075 * pow(aSeed.z, 4.0);

  // getto dell'impatto: traiettoria balistica dal centro, poi richiamo a spirale
  float e = wh_stagger(uBurst, aSeed.x, 0.35);
  float dist = e * (0.55 + 1.2 * aSeed.y + 5.2 * aSeed.y * aSeed.y);
  vec3 bp = aDir.xyz * dist;
  bp.y -= e * e * 0.9 * aSeed.w;
  bp = wh_rotY(bp, uTwist * e);
  vec3 vel = normalize(wh_rotY(aDir.xyz, uTwist * e) + vec3(0.0, -e * 0.6 * aSeed.w, 0.0));

  float burstOn = step(0.0005, uBurst);
  vec3 center = mix(ip, bp, burstOn);
  float s = mix(life * aDir.w, smoothstep(0.0, 0.1, e), burstOn) * size;

  // finché è veloce la goccia lascia una coda: si allunga solo la metà posteriore (forma a lacrima)
  float stretch = 1.0 + burstOn * 1.5 * (1.0 - e) * step(0.001, e);
  vec3 local = position * s;
  local += vel * min(dot(local, vel), 0.0) * (stretch - 1.0);
  vec3 n = normal;
  n = normalize(n - vel * dot(n, vel) * (1.0 - 1.0 / stretch));

  vec4 w = modelMatrix * vec4(center + local, 1.0);
  vWorld = w.xyz;
  vN = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const DROP_FRAG = /* glsl */ `
varying vec3 vWorld;
varying vec3 vN;
${MATH}
${STUDIO}
${LIQUID_SHADE}
void main(){
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 col = wh_liquid(normalize(vN), V, 0.0, 0.1);
  gl_FragColor = vec4(col, 1.0);
  ${OUTPUT}
}
`;

export function ParticleSystem({ quality }: { quality: Quality }) {
  const objects = useMemo(() => {
    // ---------- GOLDEN DUST ----------
    const rand = rng(4242);
    const n = quality.dust;
    const shell = new Float32Array(n * 3);
    const cloud = new Float32Array(n * 3);
    const can = new Float32Array(n * 3);
    const ring = new Float32Array(n * 3);
    const seed = new Float32Array(n * 4);
    const v = new THREE.Vector3();
    const gauss = () => (rand() + rand() + rand() + rand() - 2) / 2;
    for (let i = 0; i < n; i++) {
      // guscio: direzione uniforme, raggio concentrato vicino alla goccia
      v.set(gauss(), gauss(), gauss()).normalize().multiplyScalar(0.62 + 2.6 * Math.pow(rand(), 1.6));
      shell.set([v.x, v.y, v.z], i * 3);
      // nube: cilindro largo attraversato dalla camera
      const ca = rand() * Math.PI * 2;
      const cr = 0.9 + 6.2 * Math.sqrt(rand());
      cloud.set([Math.sin(ca) * cr, (rand() - 0.5) * 6.4, Math.cos(ca) * cr], i * 3);
      // sagoma della lattina (appena fuori dalla superficie)
      const s = sampleCanSurface(rand);
      s.position.addScaledVector(s.normal, 0.012 + rand() * 0.02);
      can.set([s.position.x, s.position.y, s.position.z], i * 3);
      // anello: corona sottile con un alone esterno
      const ra = rand() * Math.PI * 2;
      const halo = rand() > 0.72;
      const rr = halo ? 1.78 + Math.abs(gauss()) * 1.1 : 1.78 + gauss() * 0.07;
      ring.set([Math.cos(ra) * rr, Math.sin(ra) * rr, gauss() * (halo ? 0.35 : 0.05)], i * 3);
      seed.set([rand(), rand(), rand(), rand()], i * 4);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(shell, 3));
    dustGeo.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3));
    dustGeo.setAttribute('aCan', new THREE.BufferAttribute(can, 3));
    dustGeo.setAttribute('aRing', new THREE.BufferAttribute(ring, 3));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    dustGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);

    // base dell'anello: perpendicolare alla camera dell'inquadratura finale, dietro la lattina
    const D = cameraDirection(FINAL_TIME).clone();
    const X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), D).normalize();
    const Y = new THREE.Vector3(0, 1, 0);
    const ringC = D.clone().multiplyScalar(-1.25).add(new THREE.Vector3(0, 0.02, 0));

    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uDustIn: { value: 0 },
        uVortex: { value: 0 },
        uSpin: { value: 0 },
        uEmerge: { value: 0 },
        uOrbit: { value: 0 },
        uToCan: { value: 0 },
        uSolid: { value: 0 },
        uCanRot: { value: 0 },
        uBlast: { value: 0 },
        uRing: { value: 0 },
        uRingSpin: { value: 0 },
        uMetal: { value: 0 },
        uTime: { value: 0 },
        uPixel: { value: 1000 },
        uAspect: { value: 1 },
        uMagnet: { value: 0 },
        uPointer: { value: new THREE.Vector2() },
        uRingC: { value: ringC },
        uRingX: { value: X },
        uRingY: { value: Y },
        uRingZ: { value: D },
      },
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    dust.renderOrder = 3;

    // ---------- LIQUID DROPLETS ----------
    const rd = rng(9001);
    const m = quality.droplets;
    const base = new THREE.IcosahedronGeometry(1, quality.dropletDetail);
    const dropGeo = new THREE.InstancedBufferGeometry();
    dropGeo.setAttribute('position', base.getAttribute('position'));
    dropGeo.setAttribute('normal', base.getAttribute('normal'));
    dropGeo.instanceCount = m;
    const dSeed = new Float32Array(m * 4);
    const dDir = new Float32Array(m * 4);
    const toCam = cameraDirection(IMPACT_TIME).clone();
    const dir = new THREE.Vector3();
    for (let i = 0; i < m; i++) {
      dSeed.set([rd(), rd(), rd(), rd()], i * 4);
      // 60% in un cono verso la camera dell'impatto, il resto in tutte le direzioni
      dir.set(rd() - 0.5, rd() - 0.5, rd() - 0.5).normalize();
      if (rd() < 0.6) dir.multiplyScalar(0.95).add(toCam).normalize();
      dDir.set([dir.x, dir.y, dir.z, rd() < 0.22 ? 1 : 0], i * 4);
    }
    dropGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(dSeed, 4));
    dropGeo.setAttribute('aDir', new THREE.InstancedBufferAttribute(dDir, 4));
    dropGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
    const dropMat = new THREE.ShaderMaterial({
      vertexShader: DROP_VERT,
      fragmentShader: DROP_FRAG,
      uniforms: {
        uBurst: { value: 0 },
        uTwist: { value: 0 },
        uEmerge: { value: 0 },
        uOrbit: { value: 0 },
        uConverge: { value: 0 },
        uLightDir: { value: new THREE.Vector3(0.45, 0.75, 0.5).normalize() },
        uGlow: { value: 1.05 },
      },
    });
    const drops = new THREE.Mesh(dropGeo, dropMat);
    drops.frustumCulled = false;

    const group = new THREE.Group();
    group.add(dust, drops);
    return { group, dust, drops, dustGeo, dustMat, dropGeo, dropMat, base };
  }, [quality]);

  useEffect(
    () => () => {
      [objects.dustGeo, objects.dustMat, objects.dropGeo, objects.dropMat, objects.base].forEach((o) => o.dispose());
    },
    [objects],
  );

  useFrame((state) => {
    const u = objects.dustMat.uniforms;
    u.uDustIn.value = fx.dustIn;
    u.uVortex.value = fx.vortex;
    u.uSpin.value = fx.spin;
    u.uEmerge.value = fx.emerge;
    u.uOrbit.value = fx.orbit;
    u.uToCan.value = fx.toCan;
    u.uSolid.value = fx.build;
    u.uCanRot.value = fx.canRot;
    u.uBlast.value = fx.blast;
    u.uRing.value = fx.ring;
    u.uRingSpin.value = ambient.time * 0.05 + fx.t * 0.18;
    u.uMetal.value = fx.metalize * (1 - fx.explode);
    u.uTime.value = ambient.time;
    u.uPixel.value = state.size.height * state.viewport.dpr;
    u.uAspect.value = state.size.width / state.size.height;
    u.uMagnet.value = pointer.active && !quality.reducedMotion ? 1 : 0;
    (u.uPointer.value as THREE.Vector2).set(pointer.sx, pointer.sy);

    const d = objects.dropMat.uniforms;
    d.uBurst.value = fx.burst;
    d.uTwist.value = fx.twist;
    d.uEmerge.value = fx.emerge;
    d.uOrbit.value = fx.orbit;
    d.uConverge.value = fx.converge;
    objects.drops.visible = fx.burst > 0.0005 || (fx.emerge > 0.001 && fx.converge < 0.999);
  });

  return <primitive object={objects.group} />;
}
