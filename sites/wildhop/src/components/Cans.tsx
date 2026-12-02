'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { canLift, canX, fx, pointer, stage, type Quality } from '@/lib/fx';
import { CAN, buildBodyGeometry, buildLidGeometries } from '@/lib/canGeometry';
import { ALU, FLAVOURS } from '@/lib/flavours';
import { buildLabelTextures, loadLabelFonts, type LabelTextures } from '@/lib/label';

// Le quattro lattine della collezione. Stessa geometria (un solo set di buffer condiviso),
// quattro etichette disegnate da codice. La posa di ognuna è funzione pura dello stato di regia.
export function Cans({ quality, onReady }: { quality: Quality; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const groups = useRef<(THREE.Group | null)[]>([]);

  const geo = useMemo(() => {
    const body = buildBodyGeometry(quality.segments);
    const lid = buildLidGeometries(quality.segments);
    return { body, ...lid };
  }, [quality.segments]);

  const mats = useMemo(() => {
    const bodies = FLAVOURS.map(
      (f) =>
        new THREE.MeshPhysicalMaterial({
          color: f.color, // finché la texture non è pronta
          roughness: 0.6,
          metalness: 0,
          clearcoat: 0.1,
          clearcoatRoughness: 0.4,
          envMapIntensity: 1,
        }),
    );
    // coperchio anodizzato nel colore del gusto: visti dall'alto sono quattro punti di colore
    const lids = FLAVOURS.map(
      (f) => new THREE.MeshStandardMaterial({ color: f.color, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.9 }),
    );
    const alu = new THREE.MeshStandardMaterial({ color: ALU, metalness: 1, roughness: 0.3 });
    const score = new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.6, roughness: 0.5 });
    return { bodies, lids, alu, score };
  }, []);

  // etichette: disegnate dopo il caricamento dei font
  useEffect(() => {
    let alive = true;
    let textures: LabelTextures[] = [];
    loadLabelFonts().then(() => {
      if (!alive) return;
      const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
      textures = FLAVOURS.map((f) => buildLabelTextures(f, quality.labelWidth, aniso));
      textures.forEach((t, i) => {
        const m = mats.bodies[i];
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
      [...mats.bodies, ...mats.lids, mats.alu, mats.score].forEach((m) => m.dispose());
    },
    [geo, mats],
  );

  useFrame(() => {
    for (let i = 0; i < FLAVOURS.length; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const c = fx.cans[i];
      const lift = canLift(c);
      g.position.set(canX(i, stage.aspect), CAN.H / 2 + lift, 0);
      // in volo si inclina appena in avanti e poi indietro; a terra segue il puntatore di qualche grado
      const air = Math.sin(Math.PI * 2 * c.hop) * 0.11 + Math.sin(Math.PI * 2 * c.hop2) * 0.07;
      const grounded = 1 - Math.min(1, lift * 4);
      const k = quality.reducedMotion ? 0 : grounded * (1 - fx.top);
      g.rotation.set(air - pointer.sy * 0.045 * k, c.turn + pointer.sx * 0.22 * k, -pointer.sx * 0.035 * k);
    }
  });

  return (
    <>
      {FLAVOURS.map((f, i) => (
        <group
          key={f.id}
          ref={(el) => {
            groups.current[i] = el;
          }}
        >
          <mesh geometry={geo.body} material={mats.bodies[i]} />
          <mesh geometry={geo.seam} material={mats.lids[i]} />
          <mesh geometry={geo.lid} material={mats.lids[i]} />
          <mesh geometry={geo.score} material={mats.score} />
          <mesh geometry={geo.tab} material={mats.alu} />
          <mesh geometry={geo.rivet} material={mats.alu} />
        </group>
      ))}
    </>
  );
}
