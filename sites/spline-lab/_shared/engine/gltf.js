// website3d — modelli GLB/GLTF (per esempio esportati da Spline) e ambiente per i riflessi.
// I siti lo importano accanto a core.js: import { loadGLB, studioEnvironment } from './_shared/engine/gltf.js';
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../vendor/three-addons/environments/RoomEnvironment.js';

/**
 * Carica un .glb. Risolve con { scene, animations, source: 'glb' } oppure con null
 * se il file manca o non si legge: il sito decide il ripiego, la pagina non si rompe.
 */
export function loadGLB(url, { onProgress } = {}) {
  return new Promise((resolve) => {
    new GLTFLoader().load(
      url,
      (gltf) => resolve({ scene: gltf.scene, animations: gltf.animations, source: 'glb' }),
      (e) => { if (onProgress && e.total) onProgress(e.loaded / e.total); },
      () => resolve(null),
    );
  });
}

/** Trova le mesh del modello il cui nome soddisfa un test (stringa contenuta o RegExp). */
export function findMeshes(root, test) {
  const match = typeof test === 'string' ? (n) => n.includes(test) : (n) => test.test(n);
  const out = [];
  root.traverse((o) => { if (o.isMesh && match(o.name || '')) out.push(o); });
  return out;
}

/**
 * Ambiente da studio fotografico (RoomEnvironment prefiltrato): dà a metallo e vetro
 * riflessi credibili senza caricare HDR esterni.
 */
export function studioEnvironment(renderer, scene, { intensity = 1, blur = 0.04 } = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), blur).texture;
  pmrem.dispose();
  scene.environment = env;
  if ('environmentIntensity' in scene) scene.environmentIntensity = intensity;
  return env;
}

/**
 * Riscrive le UV di una geometria con una proiezione cilindrica attorno all'asse Y:
 * u = angolo, v = altezza tra y0 e y1 (coordinate locali). Serve per avvolgere un'etichetta
 * su lattine e bottiglie, qualunque UV abbia scritto l'esportatore.
 */
export function cylindricalUV(geometry, { y0, y1 } = {}) {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const lo = y0 ?? bb.min.y, hi = y1 ?? bb.max.y;
  const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - cx, z = pos.getZ(i) - cz;
    uv[i * 2] = Math.atan2(x, z) / (Math.PI * 2) + 0.5;
    uv[i * 2 + 1] = (pos.getY(i) - lo) / (hi - lo);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/** UV planari dall'alto (piano XZ): per coperchi, tappi e piattaforme. */
export function planarUV(geometry) {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const w = bb.max.x - bb.min.x || 1, d = bb.max.z - bb.min.z || 1;
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - bb.min.x) / w;
    uv[i * 2 + 1] = (pos.getZ(i) - bb.min.z) / d;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}
