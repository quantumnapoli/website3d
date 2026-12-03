import * as THREE from 'three';
import { ALU, type Flavour } from './flavours';
import type { LabelTextures } from './label';

// Materiali di una lattina: corpo verniciato, coperchio anodizzato nel colore del gusto, alluminio a vista.
export type CanMaterials = {
  body: THREE.MeshPhysicalMaterial;
  lid: THREE.MeshStandardMaterial;
  alu: THREE.MeshStandardMaterial;
  score: THREE.MeshStandardMaterial;
};

export function makeCanMaterials(f: Flavour, clippingPlanes: THREE.Plane[]): CanMaterials {
  return {
    body: new THREE.MeshPhysicalMaterial({
      color: f.color, // finché l'etichetta non è pronta
      roughness: 0.6,
      metalness: 0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1,
      clippingPlanes,
    }),
    lid: new THREE.MeshStandardMaterial({ color: f.color, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.9, clippingPlanes }),
    alu: new THREE.MeshStandardMaterial({ color: ALU, metalness: 1, roughness: 0.3, clippingPlanes }),
    score: new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.6, roughness: 0.5, clippingPlanes }),
  };
}

/** Applica l'etichetta: colore, più la mappa delle finiture (opaco, lucido, alluminio). */
export function applyLabel(m: CanMaterials, t: LabelTextures) {
  m.body.color.set('#ffffff');
  m.body.map = t.map;
  m.body.roughnessMap = t.finish;
  m.body.metalnessMap = t.finish;
  m.body.roughness = 1;
  m.body.metalness = 1;
  m.body.needsUpdate = true;
}

export function disposeCanMaterials(m: CanMaterials) {
  m.body.dispose();
  m.lid.dispose();
  m.alu.dispose();
  m.score.dispose();
}
