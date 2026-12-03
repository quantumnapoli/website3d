'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { fx, pointer, shot, stage, type Quality } from '@/lib/fx';
import { sampleCamera } from '@/lib/camera';
import { CAN } from '@/lib/canGeometry';
import { hover, poses, sliceLine, strikeEdge, updateChoreo } from '@/lib/choreo';
import { COUNT } from '@/lib/flavours';
import { hero, stepHero } from '@/lib/hero';

// Camera cinematografica: un unico percorso continuo campionato dal tempo di regia (quindi dallo scroll).
// Il puntatore aggiunge solo una parallasse smorzata, che non altera la timeline.
export function CameraRig({ quality }: { quality: Quality }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      target: new THREE.Vector3(),
      up: new THREE.Vector3(),
      p: new THREE.Vector3(),
      ray: new THREE.Vector3(),
      line: { top: 0, bottom: 0 },
    }),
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
    // poster finale: la lattina indicata dal puntatore si alza, le altre tornano giù
    const kh = 1 - Math.exp(-dt * 9);
    for (let i = 0; i < COUNT; i++) {
      const want = hover.target === i && !quality.reducedMotion ? 1 : 0;
      hover.lift[i] += (want - hover.lift[i]) * kh;
    }
    hero.reduced = quality.reducedMotion;
    stepHero(dt, aspect);
    updateChoreo(aspect);
    const s = sampleCamera(fx.t, fx.top, fx.lineup, aspect, stage.bandTop, tmp.pos, tmp.target, tmp.up);

    camera.position.copy(tmp.pos);
    camera.up.copy(tmp.up);
    camera.lookAt(tmp.target);
    // parallasse: la camera trasla sul proprio piano. Dall'alto e nell'allineamento resta quasi ferma,
    // così i punti e le strisce di colore restano a registro con le lattine.
    const par = shot.index >= 0 ? 0 : (1 - 0.85 * fx.lineup) * (1 - 0.75 * fx.top);
    camera.translateX(pointer.sx * 0.46 * par);
    camera.translateY(pointer.sy * 0.28 * par);
    camera.lookAt(tmp.target);
    camera.rotateZ(s.roll);
    if (Math.abs(camera.fov - s.fov) > 0.001) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    // punto del pavimento sotto il puntatore: lì va la lampada della vista dall'alto
    tmp.ray.set(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position);
    if (tmp.ray.y < -1e-4) {
      const along = -camera.position.y / tmp.ray.y;
      hero.cursor.x = camera.position.x + tmp.ray.x * along;
      hero.cursor.z = camera.position.z + tmp.ray.z * along;
      hero.cursor.ok = true;
    } else hero.cursor.ok = false;

    // dove cade sullo schermo la base di ogni lattina: da lì partono gli allagamenti a cerchio
    for (let i = 0; i < COUNT; i++) {
      tmp.p.set(poses[i].x, 0, 0).project(camera);
      stage.origins[i].x = tmp.p.x * 0.5 + 0.5;
      stage.origins[i].y = 0.5 - tmp.p.y * 0.5;
    }
    // urto: il confine tra i due colori è il punto di contatto tra le lattine
    tmp.p.set(strikeEdge(), CAN.H / 2, 0).project(camera);
    stage.strikeX = tmp.p.x * 0.5 + 0.5;
    // martello: il verde scende insieme alla base di PINE
    tmp.p.set(0, Math.max(0, poses[2].y), 0).project(camera);
    stage.dropY = 0.5 - tmp.p.y * 0.5;
    // taglio: la stessa linea ritaglia lo sfondo (CSS) e le due lattine (piano di taglio)
    sliceLine(aspect, tmp.line);
    stage.sliceTop = tmp.line.top;
    stage.sliceBottom = tmp.line.bottom;

    // lo sfondo si ridisegna qui, nello stesso frame del canvas: colore e lattine restano a registro
    if (shot.index < 0) stage.paint?.();
  }, -1);

  return null;
}
