// TEMPESTA — genera il volume di rumore 3D sulla GPU (vedi shaders/noise.glsl.js) e lo rigenera
// quando il contesto WebGL viene ripristinato: è una risorsa che vive solo sulla GPU.
import * as THREE from 'three';
import { passMaterial } from '../_shared/engine/vol3/index.js';
import { noiseFrag } from './shaders/noise.glsl.js';

export function createNoiseVolume(renderer, size = 64) {
  const target = new THREE.WebGL3DRenderTarget(size, size, size, {
    type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
  });
  const tex = target.texture;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  // la texture 3D di un render target nasce con filtro "nearest": le opzioni del costruttore valgono solo per
  // la texture 2D che il target 3D poi sostituisce. Senza questa riga il rumore si legge a cubetti.
  tex.minFilter = tex.magFilter = THREE.LinearFilter;

  // triangolo a tutto schermo proprio: renderPass del nucleo disegna solo nella fetta 0 di un target 3D
  const mat = passMaterial(noiseFrag, { uZ: { value: 0 } });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const cam = new THREE.Camera();

  /** Disegna le fette [from, to): il loader chiama questa funzione a blocchi, così il progresso è reale. */
  function slices(from, to) {
    for (let z = from; z < Math.min(size, to); z++) {
      mat.uniforms.uZ.value = (z + 0.5) / size;
      renderer.setRenderTarget(target, z);
      renderer.render(scene, cam);
    }
    renderer.setRenderTarget(null);
  }
  return { texture: tex, target, size, slices, all: () => slices(0, size), dispose: () => { target.dispose(); mat.dispose(); geo.dispose(); } };
}
