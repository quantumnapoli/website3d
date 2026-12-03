'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { fx, pointer, shot, type Quality } from '@/lib/fx';
import { hero } from '@/lib/hero';
import { Studio } from './Studio';

export { Studio };

// Luce da studio pulita: softbox bianchi generati da codice (nessuna HDRI) per i riflessi,
// più un "sole" direzionale che dà forma alle lattine e decide la direzione delle ombre.
// Il sole gira con lo scroll e segue il puntatore: a destra e a sinistra le ombre ruotano fino a 35°,
// in alto e in basso si allungano e si accorciano. Nella vista dall'alto la luce è quella della lampada
// sospesa (lib/hero.ts), che il puntatore porta con sé.

const SUN_ELEVATION = THREE.MathUtils.degToRad(41);
// nella vista dall'alto il sole è più alto: ombre corte, che non arrivano al titolo
const SUN_ELEVATION_TOP = THREE.MathUtils.degToRad(66);

/** Direzione (unitaria) verso il sole. Usata sia dalla luce sia dalle ombre analitiche. */
export function sunDirection(out: THREE.Vector3) {
  // scatto di prodotto: luce fissa da sinistra, ombra corta verso destra
  if (shot.index >= 0) return out.set(Math.cos(0.9) * Math.sin(-0.75), Math.sin(0.9), Math.cos(0.9) * Math.cos(-0.75));
  const k = 1 - fx.top;
  const az = fx.sun + pointer.sx * 0.62 * k;
  const el = THREE.MathUtils.clamp(
    SUN_ELEVATION + (SUN_ELEVATION_TOP - SUN_ELEVATION) * fx.top + pointer.sy * 0.2 * k,
    0.42,
    1.25,
  );
  return out.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
}

const LAMP_AIM = new THREE.Vector3(0, 1.2, 0);
const lampDir = new THREE.Vector3();

/** Direzione della luce principale: il sole, o nella vista dall'alto la lampada vista dal centro della scena. */
export function keyDirection(out: THREE.Vector3) {
  sunDirection(out);
  const w = shot.index >= 0 ? 0 : hero.lampW;
  if (w <= 0) return out;
  lampDir.set(hero.lamp.x, hero.lamp.y, hero.lamp.z).sub(LAMP_AIM).normalize();
  return out.lerp(lampDir, w).normalize();
}

export function Lighting({ quality }: { quality: Quality }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);

  useFrame(({ camera }) => {
    keyDirection(key.current.position).multiplyScalar(12);
    // luce di schiarita sempre dal lato della camera: nessuna lattina resta in ombra piena
    fill.current.position.copy(camera.position);
    // l'ambiente ruota con lo scroll, con il puntatore e con la lampada: i riflessi scorrono sulla vernice
    if (shot.index >= 0) scene.environmentRotation.y = 0.4;
    else {
      const lamp = Math.atan2(hero.lamp.x, -hero.lamp.z) * 0.9 * hero.lampW;
      scene.environmentRotation.y = fx.t * 0.2 + pointer.sx * 1.1 * (1 - fx.top) + lamp;
    }
  });

  return (
    <>
      <Studio mobile={quality.mobile} />
      <directionalLight ref={key} color="#fffaf0" intensity={1.5} />
      <directionalLight ref={fill} color="#ffffff" intensity={0.25} />
    </>
  );
}
