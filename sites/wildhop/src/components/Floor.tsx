'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { canLift, canX, fx, stage } from '@/lib/fx';
import { CAN } from '@/lib/canGeometry';
import { COUNT } from '@/lib/flavours';
import { focusAt } from '@/lib/camera';
import { sunDirection } from './Lighting';

// Pavimento invisibile: riceve solo le ombre, così lo sfondo resta un colore piatto.
// Le ombre sono analitiche: l'ombra di un cilindro sotto una luce direzionale è una "capsula"
// (il cerchio della base e quello della cima proiettati a terra, uniti). Si calcola per pixel:
// nessuna shadow map, nessun rumore, bordo che si sfuma man mano che ci si allontana dalla lattina.

const VERT = /* glsl */ `
varying vec2 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uSun;            // direzione verso la luce
uniform vec3 uCan[${COUNT}];  // x della lattina, quota della base, peso dell'ombra
uniform float uRadius;
uniform float uHeight;
uniform vec3 uColor;
uniform float uStrength;
varying vec2 vWorld;

float capsule(vec2 p, vec2 a, vec2 b, out float h){
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

void main(){
  vec2 slope = uSun.xz / uSun.y; // spostamento a terra per unità di quota
  float light = 1.0;
  for (int i = 0; i < ${COUNT}; i++) {
    float lift = uCan[i].y;
    vec2 foot = vec2(uCan[i].x, 0.0);
    vec2 a = foot - slope * lift;
    vec2 b = foot - slope * (lift + uHeight);
    float h;
    float d = capsule(vWorld, a, b, h) - uRadius;
    // penombra: cresce con la quota di ciò che fa ombra
    float z = lift + uHeight * h;
    float soft = 0.01 + 0.05 * z;
    float shade = 1.0 - smoothstep(-soft, soft, d);
    shade *= mix(1.0, 0.62, h) / (1.0 + 0.55 * lift);
    // ombra di contatto: stretta e scura, sparisce appena la lattina si stacca
    float c = 1.0 - smoothstep(uRadius - 0.07, uRadius + 0.2, length(vWorld - foot));
    c *= 0.5 * (1.0 - smoothstep(0.0, 0.3, lift));
    light *= 1.0 - max(shade, c) * uCan[i].z;
  }
  float a = (1.0 - light) * uStrength;
  gl_FragColor = vec4(uColor, a);
}
`;

export function Floor() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSun: { value: new THREE.Vector3(0, 1, 0) },
          uCan: { value: Array.from({ length: COUNT }, () => new THREE.Vector3()) },
          uRadius: { value: CAN.R * 0.985 },
          uHeight: { value: CAN.H },
          uColor: { value: new THREE.Color(0.075, 0.03, 0.09) },
          uStrength: { value: 0.3 },
        },
      }),
    [],
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(90, 70).rotateX(-Math.PI / 2), []);

  useEffect(
    () => () => {
      mat.dispose();
      geo.dispose();
    },
    [mat, geo],
  );

  useFrame(() => {
    sunDirection(mat.uniforms.uSun.value);
    const cans = mat.uniforms.uCan.value as THREE.Vector3[];
    const focus = focusAt(fx.t);
    for (let i = 0; i < COUNT; i++) {
      // nei capitoli fa ombra solo la lattina in scena (e quella verso cui si sta andando):
      // l'ombra di una vicina fuori campo entrerebbe nell'inquadratura senza la sua lattina
      const near = THREE.MathUtils.clamp(2.2 - 2.2 * Math.abs(focus - i), 0, 1);
      cans[i].set(canX(i, stage.aspect), canLift(fx.cans[i]), Math.max(fx.top, fx.lineup, near));
    }
  });

  return <mesh geometry={geo} material={mat} renderOrder={-1} frustumCulled={false} />;
}
