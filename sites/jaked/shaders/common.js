// Frammenti GLSL condivisi.
import * as THREE from 'three';

export const noise = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*vnoise(p); p *= 2.03; a *= .5; } return s; }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float vnoise3(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 u = f*f*(3.-2.*f);
  float n000=hash13(i), n100=hash13(i+vec3(1,0,0)), n010=hash13(i+vec3(0,1,0)), n110=hash13(i+vec3(1,1,0));
  float n001=hash13(i+vec3(0,0,1)), n101=hash13(i+vec3(1,0,1)), n011=hash13(i+vec3(0,1,1)), n111=hash13(i+vec3(1,1,1));
  return mix(mix(mix(n000,n100,u.x), mix(n010,n110,u.x), u.y), mix(mix(n001,n101,u.x), mix(n011,n111,u.x), u.y), u.z); }
`;

// UV "cover": adatta un video/immagine al viewport come object-fit: cover, con fuoco orizzontale.
export const cover = /* glsl */`
vec2 coverUV(vec2 uv, float viewAspect, float texAspect, float focusX){
  vec2 s = vec2(1.);
  if (viewAspect > texAspect) s.y = texAspect / viewAspect; else s.x = viewAspect / texAspect;
  vec2 c = vec2(mix(.5, focusX, 1. - s.x), .5);
  return (uv - .5) * s + c;
}
`;

/**
 * Dissolvenza "a fibre": aggiunge a un MeshStandard/Physical un uniform uDissolve (0 visibile → 1 sparito)
 * con un bordo luminoso. È il morphing tra tessuto, fibre e prodotto.
 */
export function patchDissolve(material, { edge = 0xF36B10, scale = 9.0 } = {}) {
  const u = {
    uDissolve: { value: 0 },
    uEdge: { value: new THREE.Color(edge) },
    uScale: { value: scale },
  };
  material.userData.dissolve = u;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDPos = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vDPos; uniform float uDissolve; uniform vec3 uEdge; uniform float uScale;\n${noise}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // trama: rumore allungato in verticale, come fibre che si sfilano
        float dn = vnoise3(vec3(vDPos.x*uScale*2.2, vDPos.y*uScale*.35, vDPos.z*uScale*2.2))*.7 + vnoise3(vDPos*uScale*3.)*.3;
        float dth = uDissolve*1.08 - .04;
        if (dn < dth) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dEdge = 1. - smoothstep(0., .06, dn - dth);
        totalEmissiveRadiance += uEdge * dEdge * step(.001, uDissolve) * 2.2;`);
  };
  material.customProgramCacheKey = () => 'dissolve';
  return u;
}
