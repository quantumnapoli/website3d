'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { canX, fx, pointer, stage, type Quality } from '@/lib/fx';
import { sampleCamera } from '@/lib/camera';
import { COUNT } from '@/lib/flavours';

// Camera cinematografica: un unico percorso continuo campionato dal tempo di regia (quindi dallo scroll).
// Il puntatore aggiunge solo una parallasse smorzata, che non altera la timeline.
export function CameraRig({ quality }: { quality: Quality }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const tmp = useMemo(
    () => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(), p: new THREE.Vector3() }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    // puntatore smorzato (indipendente dal frame rate)
    const k = 1 - Math.exp(-dt * 4.5);
    const tx = quality.reducedMotion ? 0 : pointer.x;
    const ty = quality.reducedMotion ? 0 : pointer.y;
    pointer.sx += (tx - pointer.sx) * k;
    pointer.sy += (ty - pointer.sy) * k;

    const aspect = state.size.width / state.size.height;
    stage.aspect = aspect;
    const s = sampleCamera(fx.t, fx.top, fx.lineup, aspect, stage.bandTop, tmp.pos, tmp.target, tmp.up);

    camera.position.copy(tmp.pos);
    camera.up.copy(tmp.up);
    camera.lookAt(tmp.target);
    // parallasse: la camera trasla sul proprio piano. Dall'alto e nell'allineamento resta quasi ferma,
    // così i punti e le strisce di colore restano a registro con le lattine.
    const par = (1 - 0.85 * fx.lineup) * (1 - 0.6 * fx.top);
    camera.translateX(pointer.sx * 0.34 * par);
    camera.translateY(pointer.sy * 0.2 * par);
    camera.lookAt(tmp.target);
    camera.rotateZ(s.roll);
    if (Math.abs(camera.fov - s.fov) > 0.001) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    // dove cade sullo schermo la base di ogni lattina: da lì parte l'allagamento del colore
    for (let i = 0; i < COUNT; i++) {
      tmp.p.set(canX(i, aspect), 0, 0).project(camera);
      stage.origins[i].x = tmp.p.x * 0.5 + 0.5;
      stage.origins[i].y = 0.5 - tmp.p.y * 0.5;
    }
  }, -1);

  return null;
}
