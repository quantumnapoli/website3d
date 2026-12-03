'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CAN } from '@/lib/canGeometry';
import { COUNT } from '@/lib/flavours';
import { poses } from '@/lib/choreo';
import { shot } from '@/lib/fx';
import { bandColor, hero } from '@/lib/hero';
import { sunDirection } from './Lighting';

// Pavimento invisibile: riceve solo le ombre, così lo sfondo resta un colore piatto.
// Le ombre sono analitiche: l'ombra di un cilindro è una "capsula" (il cerchio della base e quello della
// cima proiettati a terra, uniti). Si calcola per pixel: nessuna shadow map, nessun rumore, bordo che si
// sfuma man mano che ci si allontana dalla lattina.
//
// Due sorgenti, mescolate dal peso della lampada: il sole (luce parallela, ombre tutte uguali) e, nella
// vista dall'alto, la lampada sospesa (luce da un punto: ombre a raggiera, più larghe in cima, e un alone
// chiaro intorno alla lampada che si scurisce verso i bordi). Sotto le ombre passano le fasce di colore
// dell'apertura (lib/hero.ts).

const VERT = /* glsl */ `
varying vec2 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uSun;              // direzione verso il sole
uniform vec4 uLamp;             // posizione della lampada, peso rispetto al sole
uniform vec4 uBase[${COUNT}];   // piede della lattina (sopra il pavimento) e peso dell'ombra
uniform vec3 uTop[${COUNT}];    // centro del coperchio
uniform float uRadius;
uniform vec3 uColor;
uniform float uStrength;
uniform float uPool;            // quanto si scurisce il pavimento lontano dalla lampada
uniform vec4 uBand;             // fascia: posizione (a z = 0), larghezza, inclinazione, opacità
uniform vec3 uBandColor;
varying vec2 vWorld;

float capsule(vec2 p, vec2 a, vec2 b, out float h){
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

// punto a terra in cui cade l'ombra di P, e di quanto si allarga
vec3 project(vec3 P){
  vec2 s = P.xz - (uSun.xz / uSun.y) * P.y;
  float k = uLamp.y / max(uLamp.y - P.y, 0.3);
  vec2 l = uLamp.xz + (P.xz - uLamp.xz) * k;
  return vec3(mix(s, l, uLamp.w), mix(1.0, k, uLamp.w));
}

void main(){
  float light = 1.0;
  for (int i = 0; i < ${COUNT}; i++) {
    vec3 B = uBase[i].xyz;
    vec3 T = uTop[i];
    vec3 a = project(B);
    vec3 b = project(T);
    float h;
    float d = capsule(vWorld, a.xy, b.xy, h) - uRadius * mix(a.z, b.z, h);
    // penombra: cresce con la quota di ciò che fa ombra
    float z = mix(B.y, T.y, h);
    float soft = 0.01 + (0.05 + 0.03 * uLamp.w) * z;
    float shade = 1.0 - smoothstep(-soft, soft, d);
    shade *= mix(1.0, 0.62, h) / (1.0 + 0.55 * B.y);
    // ombra di contatto: stretta e scura, sparisce appena la lattina si stacca
    float c = 1.0 - smoothstep(uRadius - 0.07, uRadius + 0.2, length(vWorld - B.xz));
    c *= 0.5 * (1.0 - smoothstep(0.0, 0.3, B.y));
    light *= 1.0 - max(shade, c) * uBase[i].w;
  }
  // alone della lampada: chiaro sotto, più scuro verso i bordi
  light *= 1.0 - smoothstep(1.2, 8.5, length(vWorld - uLamp.xz)) * uPool;
  float sa = (1.0 - light) * uStrength;

  // fascia di colore, sotto le ombre, bordo netto
  float q = vWorld.x - uBand.z * vWorld.y - uBand.x;
  float aa = fwidth(q);
  float band = (1.0 - smoothstep(uBand.y * 0.5 - aa, uBand.y * 0.5 + aa, abs(q))) * uBand.w;

  float A = 1.0 - (1.0 - band) * (1.0 - sa);
  vec3 C = (uBandColor * band * (1.0 - sa) + uColor * sa) / max(A, 1e-4);
  gl_FragColor = vec4(C, A);
}
`;

const tmp = { c: new THREE.Vector3(), col: { r: 0, g: 0, b: 0 } };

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
          uLamp: { value: new THREE.Vector4(0, 6.5, -3, 0) },
          uBase: { value: Array.from({ length: COUNT }, () => new THREE.Vector4()) },
          uTop: { value: Array.from({ length: COUNT }, () => new THREE.Vector3()) },
          uRadius: { value: CAN.R * 0.985 },
          uColor: { value: new THREE.Color(0.075, 0.03, 0.09) },
          uStrength: { value: 0.3 },
          uPool: { value: 0 },
          uBand: { value: new THREE.Vector4(-99, 1, 0, 0) },
          uBandColor: { value: new THREE.Color() },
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
    const u = mat.uniforms;
    sunDirection(u.uSun.value);
    // negli scatti di prodotto niente lampada né fasce: solo il sole fisso
    const still = shot.index >= 0;
    const lw = still ? 0 : hero.lampW;
    (u.uLamp.value as THREE.Vector4).set(hero.lamp.x, hero.lamp.y, hero.lamp.z, lw);
    u.uPool.value = 0.36 * lw;
    const band = hero.band;
    (u.uBand.value as THREE.Vector4).set(band.pos, band.width, band.lean, still ? 0 : band.alpha);
    const c = bandColor(band.color, tmp.col);
    (u.uBandColor.value as THREE.Color).setRGB(c.r, c.g, c.b);

    const base = u.uBase.value as THREE.Vector4[];
    const top = u.uTop.value as THREE.Vector3[];
    const half = CAN.H / 2;
    for (let i = 0; i < COUNT; i++) {
      const p = poses[i];
      // asse della lattina (stesso ordine di rotazione dei gruppi: prima il giro, poi le inclinazioni)
      const ux = -Math.sin(p.rz) * Math.cos(p.rx);
      const uy = Math.cos(p.rz) * Math.cos(p.rx);
      const uz = Math.sin(p.rx);
      tmp.c.set(p.x, half + p.y, p.z);
      const bx = tmp.c.x - half * ux;
      const by = tmp.c.y - half * uy;
      const bz = tmp.c.z - half * uz;
      const tx = tmp.c.x + half * ux;
      const ty = tmp.c.y + half * uy;
      const tz = tmp.c.z + half * uz;
      if (ty <= 0) {
        base[i].set(0, 0, 0, 0);
        top[i].set(0, 0, 0);
        continue;
      }
      // una lattina piantata nel pavimento fa ombra solo con la parte che sporge
      const k = by < 0 ? -by / (ty - by) : 0;
      base[i].set(bx + (tx - bx) * k, by + (ty - by) * k, bz + (tz - bz) * k, p.shadow);
      top[i].set(tx, ty, tz);
    }
  });

  return <mesh geometry={geo} material={mat} renderOrder={-1} frustumCulled={false} />;
}
