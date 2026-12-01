// CHROMA — sistema di pittura: ogni superficie conosce il colore che ha (uBase) e quello che sta ricevendo (uPaint).
// Un fronte (uOrigin, uRadius) avanza sul pavimento e risale le pareti (uClimb): la propagazione segue la geometria
// dello spazio, con un bordo irregolare (rumore 3D) e una fascia "bagnata" più scura e lucida. Nessuna dissolvenza.
import * as THREE from 'three';
import { patchMaterial } from '../_shared/engine/immersive/index.js';

export const PAL = {
  bianco: { name: 'Bianco caldo', floor: '#e7dfd2', wall: '#f4eee4', accent: '#c8553d' },
  terracotta: { name: 'Terracotta', floor: '#b4513b', wall: '#c8553d', accent: '#f4eee4' },
  cobalto: { name: 'Blu cobalto', floor: '#16348f', wall: '#1f3fa8', accent: '#f08a7e' },
  senape: { name: 'Giallo senape', floor: '#bf8c12', wall: '#d9a21b', accent: '#1f3fa8' },
  salvia: { name: 'Verde salvia', floor: '#85996f', wall: '#9caf88', accent: '#c8553d' },
  corallo: { name: 'Rosa corallo', floor: '#de7466', wall: '#f08a7e', accent: '#16348f' },
};
export const ORDER = ['terracotta', 'cobalto', 'senape', 'salvia', 'corallo'];

/** Fronte di propagazione condiviso da più materiali. */
export function front(origin = [0, 0, 0], radius = 0) {
  return { uOrigin: { value: new THREE.Vector3(...origin) }, uRadius: { value: radius } };
}

const FRAG = /* glsl */`
  float pd = length(vWorldPos.xz - uOrigin.xz) + max(vWorldPos.y - uOrigin.y, 0.0) * uClimb;
  float pe = uRadius - pd;
  float pm = 0.0, prim = 0.0;
  if (pe > 1.6) { pm = 1.0; }
  else if (pe > -1.6) {
    float pn = fbm3(vWorldPos * 0.9) * 1.1 + vnoise3(vWorldPos * 7.0) * 0.18 - 0.64;
    float e = pe + pn * uNoise;
    pm = smoothstep(-0.015, 0.015, e);
    prim = smoothstep(0.0, 0.03, e) * (1.0 - smoothstep(0.03, 0.42, e));
  }
  vec3 pcol = mix(uBase, uPaint, pm) * (1.0 - prim * 0.16);
  diffuseColor.rgb *= pcol;
  pWet = prim;
`;

/**
 * Materiale pittabile. opts.front: fronte condiviso; opts.color: colore iniziale.
 * Restituisce il materiale con m.userData.paint = { base, paint } (THREE.Color) per pilotarlo.
 */
export function paintMaterial({
  color = PAL.bianco.wall, roughness = 0.85, metalness = 0, physical = false, clearcoat = 0, clearcoatRoughness = 0.1,
  map = null, bumpMap = null, bumpScale = 1, climb = 0.65, noise = 1.0, fr = front(), side = THREE.FrontSide, envMapIntensity = 1,
  alphaMap = null, alphaTest = 0, key = '',
} = {}) {
  const M = physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: 0xffffff, roughness, metalness, map, bumpMap, bumpScale, side, envMapIntensity, alphaMap, alphaTest, ...(physical ? { clearcoat, clearcoatRoughness } : {}) });
  const base = new THREE.Color(color), paint = new THREE.Color(color);
  const uniforms = { ...fr, uBase: { value: base }, uPaint: { value: paint }, uClimb: { value: climb }, uNoise: { value: noise } };
  patchMaterial(m, {
    key: `chroma-paint${map ? '-m' : ''}${bumpMap ? '-b' : ''}${physical ? '-p' : ''}${alphaMap ? '-a' : ''}${key}`,
    uniforms,
    fragmentHead: 'float pWet = 0.0;',
    fragmentColor: FRAG,
    fragmentRoughness: 'roughnessFactor = mix(roughnessFactor, 0.22, pWet * 0.8);',
  });
  m.userData.paint = { base, paint, uniforms, fr };
  return m;
}

/** Imposta direttamente lo stato pittorico (per le transizioni guidate dallo scroll). */
export function setPaint(m, from, to) {
  m.userData.paint.base.set(from);
  m.userData.paint.paint.set(to);
}

/**
 * Pittura interattiva: il colore attuale diventa la base, il nuovo colore parte da `origin`.
 * group: lista di { mat, role } che condividono lo stesso fronte; palette: { floor, wall, accent }.
 */
export function repaint(gsap, group, fr, palette, origin, { duration = 2.4, maxR = 40, reduced = false } = {}) {
  gsap.killTweensOf(fr.uRadius);
  group.forEach(({ mat, role }) => {
    const pu = mat.userData.paint;
    // la base è ciò che si vede ora: se il fronte precedente non era finito, si parte dal colore di destinazione
    pu.base.copy(pu.paint);
    pu.paint.set(palette[role] || palette.wall);
  });
  fr.uOrigin.value.copy(origin);
  fr.uRadius.value = 0;
  gsap.to(fr.uRadius, { value: maxR, duration: reduced ? 0.01 : duration, ease: 'power2.inOut' });
}
