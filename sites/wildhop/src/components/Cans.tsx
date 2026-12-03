'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { fx, pointer, shot, stage, type Quality } from '@/lib/fx';
import { CAN, getCanGeometry } from '@/lib/canGeometry';
import { applyLabel, disposeCanMaterials, makeCanMaterials } from '@/lib/canMaterials';
import { poses, wipes } from '@/lib/choreo';
import { FLAVOURS } from '@/lib/flavours';
import { getLabelTextures, loadLabelFonts } from '@/lib/label';

// Le quattro lattine della collezione. Stessa geometria (un solo set di buffer condiviso),
// quattro etichette disegnate da codice. La posa di ognuna arriva dalla coreografia (lib/choreo.ts).
//
// Due piani di taglio lavorano sui materiali:
// - il pavimento: ciò che scende sotto quota zero sparisce (BLAZE piantata a terra e poi riemersa);
// - la linea del TAGLIO: PINE e DUSK occupano lo stesso posto, una si vede a destra della linea e
//   l'altra a sinistra. Il piano passa per l'occhio della camera, quindi sullo schermo è una retta
//   esatta, la stessa con cui viene ritagliato il colore di fondo.
const PINE = 2;
const DUSK = 3;

export function Cans({ quality, onReady }: { quality: Quality; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const groups = useRef<(THREE.Group | null)[]>([]);

  const geo = useMemo(() => getCanGeometry(quality.segments), [quality.segments]);

  const planes = useMemo(
    () => ({
      floor: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      right: new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5), // tiene PINE a destra della linea
      left: new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5), // tiene DUSK a sinistra
    }),
    [],
  );
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), n: new THREE.Vector3() }), []);

  const mats = useMemo(() => {
    const clip = (i: number) =>
      i === PINE ? [planes.floor, planes.right] : i === DUSK ? [planes.floor, planes.left] : [planes.floor];
    return FLAVOURS.map((f, i) => makeCanMaterials(f, clip(i)));
  }, [planes]);

  // etichette: disegnate dopo il caricamento dei font (una volta per pagina, vedi lib/label)
  useEffect(() => {
    let alive = true;
    loadLabelFonts().then(() => {
      if (!alive) return;
      const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
      FLAVOURS.forEach((f, i) => applyLabel(mats[i], getLabelTextures(f, quality.labelWidth, aniso)));
      onReady();
    });
    return () => {
      alive = false;
    };
  }, [gl, mats, quality.labelWidth, onReady]);

  useEffect(() => () => mats.forEach(disposeCanMaterials), [mats]);

  useFrame(({ camera }) => {
    for (let i = 0; i < FLAVOURS.length; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const p = poses[i];
      g.position.set(p.x, CAN.H / 2 + p.y, p.z);
      // a terra la lattina segue il puntatore: si gira e si piega verso di lui (dall'alto ci pensa la
      // lampada, vedi lib/hero.ts; non in volo, non negli scatti)
      const grounded = 1 - Math.min(1, Math.abs(p.y) * 4);
      const k = quality.reducedMotion || shot.index >= 0 ? 0 : grounded * (1 - fx.top);
      g.rotation.set(p.rx - pointer.sy * 0.07 * k, p.ry + pointer.sx * 0.42 * k, p.rz - pointer.sx * 0.06 * k);
    }

    // piano del taglio: passa per l'occhio e per la linea disegnata sullo schermo
    const cutting = shot.index < 0 && wipes.slice > 0 && wipes.slice < 1;
    if (cutting) {
      tmp.a.set(stage.sliceTop * 2 - 1, 1, 0.5).unproject(camera).sub(camera.position);
      tmp.b.set(stage.sliceBottom * 2 - 1, -1, 0.5).unproject(camera).sub(camera.position);
      tmp.n.crossVectors(tmp.a, tmp.b).normalize(); // punta a sinistra della linea
      planes.left.normal.copy(tmp.n);
      planes.left.constant = -tmp.n.dot(camera.position);
      planes.right.normal.copy(tmp.n).negate();
      planes.right.constant = -planes.left.constant;
    } else {
      // fuori dal taglio i due piani non tolgono nulla
      planes.left.normal.set(0, 1, 0);
      planes.left.constant = 1e5;
      planes.right.normal.set(0, 1, 0);
      planes.right.constant = 1e5;
    }
  });

  return (
    <>
      {FLAVOURS.map((f, i) => (
        <group
          key={f.id}
          ref={(el) => {
            // prima la rotazione sul proprio asse, poi le inclinazioni: restano riferite al mondo
            if (el) el.rotation.order = 'ZXY';
            groups.current[i] = el;
          }}
        >
          <mesh geometry={geo.body} material={mats[i].body} />
          <mesh geometry={geo.seam} material={mats[i].lid} />
          <mesh geometry={geo.lid} material={mats[i].lid} />
          <mesh geometry={geo.score} material={mats[i].score} />
          <mesh geometry={geo.tab} material={mats[i].alu} />
          <mesh geometry={geo.rivet} material={mats[i].alu} />
        </group>
      ))}
    </>
  );
}
