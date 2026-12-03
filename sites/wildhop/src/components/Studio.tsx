'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

// Studio di softbox bianchi generato da codice, senza librerie: una piccola scena di pannelli luminosi
// fotografata una volta da una CubeCamera e usata come ambiente (riflessi della vernice e dell'alluminio).
// Sostituisce Environment e Lightformer di drei con lo stesso risultato: drei si portava dietro i loader
// HDR/EXR e gainmap, un centinaio di kB che il sito non usa.

type Panel = { intensity: number; position: [number, number, number]; scale: [number, number]; target: [number, number, number] };

const PANELS: Panel[] = [
  { intensity: 3.6, position: [0, 8, 0], scale: [14, 14], target: [0, 0, 0] },
  { intensity: 7, position: [-7, 2, 3], scale: [1.2, 10], target: [0, 1, 0] },
  { intensity: 4, position: [7, 2, 2], scale: [3, 9], target: [0, 1, 0] },
  { intensity: 5, position: [2, 3, -7], scale: [1.6, 9], target: [0, 1, 0] },
  { intensity: 2, position: [0, 2, 8], scale: [8, 5], target: [0, 1, 0] },
];

export function Studio({ mobile }: { mobile: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const resolution = mobile ? 128 : 256;

  const rig = useMemo(() => {
    const target = new THREE.WebGLCubeRenderTarget(resolution);
    target.texture.type = THREE.HalfFloatType;
    const studio = new THREE.Scene();
    studio.background = new THREE.Color('#c9c9c9');
    const plane = new THREE.PlaneGeometry(1, 1);
    const mats: THREE.Material[] = [];
    for (const p of PANELS) {
      const mat = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });
      mat.color.setScalar(1).multiplyScalar(p.intensity);
      mats.push(mat);
      const mesh = new THREE.Mesh(plane, mat);
      mesh.position.set(...p.position);
      mesh.scale.set(p.scale[0], p.scale[1], 1);
      mesh.lookAt(new THREE.Vector3(...p.target));
      studio.add(mesh);
    }
    const camera = new THREE.CubeCamera(0.1, 1000, target);
    studio.add(camera);
    return { target, studio, camera, plane, mats };
  }, [resolution]);

  useLayoutEffect(() => {
    const autoClear = gl.autoClear;
    gl.autoClear = true;
    rig.camera.update(gl, rig.studio);
    gl.autoClear = autoClear;
    const prev = { env: scene.environment, intensity: scene.environmentIntensity };
    scene.environment = rig.target.texture;
    scene.environmentIntensity = 0.62;
    return () => {
      scene.environment = prev.env;
      scene.environmentIntensity = prev.intensity;
    };
  }, [gl, scene, rig]);

  useEffect(
    () => () => {
      rig.target.dispose();
      rig.plane.dispose();
      rig.mats.forEach((m) => m.dispose());
    },
    [rig],
  );

  return null;
}

/**
 * Rendering adattivo: misura il frame rate a finestre di 250 ms; se quasi tutte le ultime dieci stanno
 * sotto la soglia chiama `onDecline`, se quasi tutte stanno sopra chiama `onIncline`.
 */
export function FrameRateWatch({ onDecline, onIncline }: { onDecline: () => void; onIncline: () => void }) {
  const s = useRef({ start: 0, frames: 0, refresh: 0, list: [] as number[] });
  useFrame(() => {
    const st = s.current;
    const now = performance.now();
    if (!st.start) st.start = now;
    st.frames++;
    const ms = now - st.start;
    if (ms < 250) return;
    const fps = (st.frames / ms) * 1000;
    st.start = now;
    st.frames = 0;
    st.refresh = Math.max(st.refresh, fps);
    st.list.push(fps);
    if (st.list.length < 10) return;
    const [low, high] = st.refresh > 100 ? [60, 100] : [40, 60];
    const below = st.list.filter((v) => v < low).length;
    const above = st.list.filter((v) => v >= high).length;
    st.list.length = 0;
    if (below > 7) onDecline();
    else if (above > 7) onIncline();
  });
  return null;
}
