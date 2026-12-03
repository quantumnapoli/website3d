'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { fx, pointer, shot, type Quality } from '@/lib/fx';

// Luce da studio pulita: softbox bianchi generati da codice (nessuna HDRI) per i riflessi,
// più un "sole" direzionale che dà forma alle lattine e decide la direzione delle ombre.
// Il sole gira con lo scroll e segue un poco il puntatore.

const SUN_ELEVATION = THREE.MathUtils.degToRad(41);
// nella vista dall'alto il sole è più alto: ombre corte, che non arrivano al titolo
const SUN_ELEVATION_TOP = THREE.MathUtils.degToRad(66);

/** Direzione (unitaria) verso il sole. Usata sia dalla luce sia dalle ombre analitiche. */
export function sunDirection(out: THREE.Vector3) {
  // scatto di prodotto: luce fissa da sinistra, ombra corta verso destra
  if (shot.index >= 0) return out.set(Math.cos(0.9) * Math.sin(-0.75), Math.sin(0.9), Math.cos(0.9) * Math.cos(-0.75));
  const az = fx.sun + pointer.sx * 0.16;
  const el = SUN_ELEVATION + (SUN_ELEVATION_TOP - SUN_ELEVATION) * fx.top + pointer.sy * 0.07;
  return out.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
}

/** Studio di softbox bianchi generato da codice: lo usano l'esperienza e la scheda prodotto. */
export function Studio({ mobile }: { mobile: boolean }) {
  return (
    <Environment resolution={mobile ? 128 : 256} frames={1} background={false} environmentIntensity={0.62}>
      <color attach="background" args={['#c9c9c9']} />
      <Lightformer form="rect" intensity={3.6} color="#ffffff" position={[0, 8, 0]} scale={[14, 14, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={7} color="#ffffff" position={[-7, 2, 3]} scale={[1.2, 10, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[7, 2, 2]} scale={[3, 9, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[2, 3, -7]} scale={[1.6, 9, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={2} color="#ffffff" position={[0, 2, 8]} scale={[8, 5, 1]} target={[0, 1, 0]} />
    </Environment>
  );
}

export function Lighting({ quality }: { quality: Quality }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);

  useFrame(({ camera }) => {
    sunDirection(key.current.position).multiplyScalar(12);
    // luce di schiarita sempre dal lato della camera: nessuna lattina resta in ombra piena
    fill.current.position.copy(camera.position);
    // l'ambiente ruota con lo scroll e con il puntatore: i riflessi scorrono sulla vernice
    scene.environmentRotation.y = shot.index >= 0 ? 0.4 : fx.t * 0.2 + pointer.sx * 0.5;
  });

  return (
    <>
      <Studio mobile={quality.mobile} />
      <directionalLight ref={key} color="#fffaf0" intensity={1.5} />
      <directionalLight ref={fill} color="#ffffff" intensity={0.25} />
    </>
  );
}
