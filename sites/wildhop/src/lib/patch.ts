import * as THREE from 'three';

// Innesta codice GLSL nei materiali PBR di three (Standard/Physical) senza riscriverli:
// la geometria si deforma nel vertex shader, colore/rugosità/metallo si decidono nel fragment.
export type Patch = {
  key: string;
  uniforms: Record<string, THREE.IUniform>;
  vertexPars?: string;
  /** può modificare `whPos` (posizione oggetto) e `objectNormal` */
  vertexTransform?: string;
  fragmentPars?: string;
  /** dopo color_fragment: può modificare `diffuseColor` */
  color?: string;
  /** dopo roughnessmap_fragment: può modificare `roughnessFactor` */
  roughness?: string;
  /** dopo metalnessmap_fragment: può modificare `metalnessFactor` */
  metalness?: string;
  /** dopo normal_fragment_maps: può modificare `normal` */
  normal?: string;
  /** dopo emissivemap_fragment: può modificare `totalEmissiveRadiance` */
  emissive?: string;
};

export function patchMaterial<T extends THREE.Material>(mat: T, p: Patch): T {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, p.uniforms);
    let vs = shader.vertexShader;
    let fs = shader.fragmentShader;
    if (p.vertexPars) vs = vs.replace('#include <common>', `#include <common>\n${p.vertexPars}`);
    if (p.vertexTransform) {
      vs = vs
        .replace(
          '#include <beginnormal_vertex>',
          `vec3 objectNormal = vec3(normal);\nvec3 whPos = vec3(position);\n${p.vertexTransform}\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = whPos;');
    }
    if (p.fragmentPars) fs = fs.replace('#include <common>', `#include <common>\n${p.fragmentPars}`);
    if (p.color) fs = fs.replace('#include <color_fragment>', `#include <color_fragment>\n${p.color}`);
    if (p.roughness) fs = fs.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${p.roughness}`);
    if (p.metalness) fs = fs.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${p.metalness}`);
    if (p.normal) fs = fs.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${p.normal}`);
    if (p.emissive) fs = fs.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${p.emissive}`);
    shader.vertexShader = vs;
    shader.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => p.key;
  return mat;
}

/** Generatore pseudo-casuale deterministico (mulberry32): stessa scena a ogni caricamento. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
