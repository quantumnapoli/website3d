// Shader library: funzioni GLSL comuni e iniezione nei materiali standard (onBeforeCompile),
// così si mantengono PBR, ombre e riflessi di Three.js aggiungendo solo la logica del sito.
import * as THREE from 'three';

export const GLSL_NOISE = /* glsl */`
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise3(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i + vec3(0,0,0)), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * vnoise3(p); p *= 2.03; a *= 0.5; } return s / 0.9375; }
`;

/**
 * Inietta codice in un materiale standard.
 * opts.uniforms: { nome: { value } } condivisi (stesso oggetto → animazione unica per più materiali)
 * opts.varyingWorld: espone vWorldPos al fragment
 * opts.fragmentHead / opts.fragmentColor: codice prima di main e dopo il calcolo di diffuseColor
 * opts.fragmentEmissive: codice dopo emissivemap_fragment (può modificare totalEmissiveRadiance)
 * opts.fragmentRoughness: codice dopo roughnessmap_fragment (può modificare roughnessFactor)
 */
export function patchMaterial(material, opts) {
  const { uniforms = {}, key = 'patch', varyingWorld = true } = opts;
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    if (varyingWorld) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNormal;\n' + (opts.vertexHead || ''))
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 wp4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp4 = instanceMatrix * wp4;\n#endif\nwp4 = modelMatrix * wp4;\nvWorldPos = wp4.xyz;\nvWorldNormal = normalize(mat3(modelMatrix) * objectNormal);\n' + (opts.vertexWorld || ''));
    }
    const decl = Object.keys(uniforms).map((k) => {
      const v = uniforms[k].value;
      const type = typeof v === 'number' ? 'float' : v?.isColor ? 'vec3' : v?.isVector2 ? 'vec2' : v?.isVector3 ? 'vec3' : v?.isVector4 ? 'vec4' : v?.isTexture ? 'sampler2D' : v?.isMatrix4 ? 'mat4' : Array.isArray(v) ? (v[0]?.isVector3 ? `vec3` : 'float') : 'float';
      const arr = Array.isArray(v) ? `[${v.length}]` : '';
      return `uniform ${type} ${k}${arr};`;
    }).join('\n');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${varyingWorld ? 'varying vec3 vWorldPos;\nvarying vec3 vWorldNormal;' : ''}\n${decl}\n${GLSL_NOISE}\n${opts.fragmentHead || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${opts.fragmentColor || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${opts.fragmentRoughness || ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${opts.fragmentMetalness || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${opts.fragmentEmissive || ''}`);
    material.userData.shader = shader;
  };
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}

/** Cielo/fondale a gradiente verticale su sfera interna (costo minimo, nessuna texture). */
export function gradientSky({ top = '#9fd3ff', middle = '#d9f0ff', bottom = '#ffffff', radius = 120, power = 0.8 } = {}) {
  const uniforms = {
    uTop: { value: new THREE.Color(top) }, uMid: { value: new THREE.Color(middle) }, uBot: { value: new THREE.Color(bottom) },
    uPow: { value: power },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 uTop, uMid, uBot; uniform float uPow; varying vec3 vP;
      void main(){ float y = vP.y; vec3 c = y > 0. ? mix(uMid, uTop, pow(y, uPow)) : mix(uMid, uBot, pow(-y, 0.6));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}
