'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { fx, pointer, shot, stage, type Quality } from '@/lib/fx';
import { CAN, buildBodyGeometry, buildLidGeometries } from '@/lib/canGeometry';
import { poses, wipes } from '@/lib/choreo';
import { ALU, FLAVOURS } from '@/lib/flavours';
import { buildLabelTextures, loadLabelFonts, type LabelTextures } from '@/lib/label';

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

  const geo = useMemo(() => {
    const body = buildBodyGeometry(quality.segments);
    const lid = buildLidGeometries(quality.segments);
    return { body, ...lid };
  }, [quality.segments]);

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
    return FLAVOURS.map((f, i) => ({
      body: new THREE.MeshPhysicalMaterial({
        color: f.color, // finché la texture non è pronta
        roughness: 0.6,
        metalness: 0,
        clearcoat: 0.1,
        clearcoatRoughness: 0.4,
        envMapIntensity: 1,
        clippingPlanes: clip(i),
      }),
      // coperchio anodizzato nel colore del gusto: visti dall'alto sono quattro punti di colore
      lid: new THREE.MeshStandardMaterial({
        color: f.color,
        metalness: 0.55,
        roughness: 0.42,
        envMapIntensity: 0.9,
        clippingPlanes: clip(i),
      }),
      alu: new THREE.MeshStandardMaterial({ color: ALU, metalness: 1, roughness: 0.3, clippingPlanes: clip(i) }),
      score: new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.6, roughness: 0.5, clippingPlanes: clip(i) }),
    }));
  }, [planes]);

  // etichette: disegnate dopo il caricamento dei font
  useEffect(() => {
    let alive = true;
    let textures: LabelTextures[] = [];
    loadLabelFonts().then(() => {
      if (!alive) return;
      const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
      textures = FLAVOURS.map((f) => buildLabelTextures(f, quality.labelWidth, aniso));
      textures.forEach((t, i) => {
        const m = mats[i].body;
        m.color.set('#ffffff');
        m.map = t.map;
        m.roughnessMap = t.finish;
        m.metalnessMap = t.finish;
        m.roughness = 1;
        m.metalness = 1;
        m.needsUpdate = true;
      });
      onReady();
    });
    return () => {
      alive = false;
      textures.forEach((t) => {
        t.map.dispose();
        t.finish.dispose();
      });
    };
  }, [gl, mats, quality.labelWidth, onReady]);

  useEffect(
    () => () => {
      [geo.body, geo.seam, geo.lid, geo.score, geo.tab, geo.rivet].forEach((g) => g.dispose());
      mats.forEach((m) => [m.body, m.lid, m.alu, m.score].forEach((x) => x.dispose()));
    },
    [geo, mats],
  );

  useFrame(({ camera }) => {
    for (let i = 0; i < FLAVOURS.length; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const p = poses[i];
      g.position.set(p.x, CAN.H / 2 + p.y, 0);
      // a terra la lattina segue il puntatore di qualche grado (non dall'alto, non in volo, non negli scatti)
      const grounded = 1 - Math.min(1, Math.abs(p.y) * 4);
      const k = quality.reducedMotion || shot.index >= 0 ? 0 : grounded * (1 - fx.top);
      g.rotation.set(p.rx - pointer.sy * 0.045 * k, p.ry + pointer.sx * 0.22 * k, p.rz - pointer.sx * 0.035 * k);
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
