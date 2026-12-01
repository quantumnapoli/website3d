'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ambient, fx, pointer, type Quality } from '@/lib/fx';
import { sampleCamera } from '@/lib/camera';

// Camera cinematografica: un unico percorso continuo campionato dal tempo di regia (quindi dallo scroll).
// Il puntatore aggiunge solo una parallasse smorzata, che non altera la timeline.
export function CameraRig({ quality }: { quality: Quality }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3() }), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!ambient.frozen && !quality.reducedMotion) ambient.time += dt;

    // puntatore smorzato (indipendente dal frame rate)
    const k = 1 - Math.exp(-dt * 4.5);
    const tx = quality.reducedMotion ? 0 : pointer.x;
    const ty = quality.reducedMotion ? 0 : pointer.y;
    pointer.sx += (tx - pointer.sx) * k;
    pointer.sy += (ty - pointer.sy) * k;

    const aspect = state.size.width / state.size.height;
    const portrait = THREE.MathUtils.clamp((1.05 - aspect) / 0.6, 0, 1);
    const s = sampleCamera(fx.t, tmp.pos, tmp.target, portrait);
    // nel finale il prodotto sale un poco; su schermi verticali si allontana per lasciare spazio a titolo e testi
    const lift = THREE.MathUtils.smoothstep(fx.t, 9.6, 10.6);
    tmp.target.y -= lift * (0.16 + 0.32 * portrait);
    tmp.pos.multiplyScalar(1 + 0.24 * portrait * lift);

    camera.position.copy(tmp.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(tmp.target);
    // parallasse: la camera trasla sul proprio piano, gli elementi vicini scorrono di più
    camera.translateX(pointer.sx * 0.3);
    camera.translateY(pointer.sy * 0.2);
    camera.lookAt(tmp.target);
    camera.rotateZ(s.roll);
    if (Math.abs(camera.fov - s.fov) > 0.001) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
