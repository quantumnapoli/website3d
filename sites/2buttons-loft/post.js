// Catena di render del loft:
// 1. scena in un render target HDR con MSAA
// 2. GTAO: occlusione ambientale negli angoli e sotto gli oggetti (è la "pasta" del look clay)
// 3. bloom sui neon, sui LED della pedana e sulle lampade (solo ciò che supera la soglia HDR)
// 4. lente fisheye: barilotto, aberrazione cromatica ai bordi, vignetta, grana, tone mapping e sRGB.
//    La distorsione cresce durante i voli e quando si entra nello schermo del cabinato.
import * as THREE from 'three';
import { EffectComposer } from './vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from './vendor/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from './vendor/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from './vendor/addons/postprocessing/UnrealBloomPass.js';

const LensShader = {
  name: 'LoftLens',
  uniforms: {
    tDiffuse: { value: null }, uK: { value: 0.1 }, uAspect: { value: 1 }, uCA: { value: 0.0025 },
    uVig: { value: 0.22 }, uVigColor: { value: new THREE.Color('#4a4658') }, uTime: { value: 0 }, uFade: { value: 0 }, uFadeColor: { value: new THREE.Color('#000000') },
    uWarp: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uK; uniform float uAspect; uniform float uCA; uniform float uVig; uniform vec3 uVigColor;
    uniform float uTime; uniform float uFade; uniform vec3 uFadeColor; uniform float uWarp;
    varying vec2 vUv;
    vec2 lens(vec2 uv, float k){
      vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
      float r2 = dot(p, p) / (0.25 * (uAspect * uAspect + 1.0)); // 1 sull'angolo
      p *= (1.0 - k) + k * r2;                                     // barilotto: centro ingrandito, angoli fermi
      return p / vec2(uAspect, 1.0) + 0.5;
    }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5;
      float r = length(c * vec2(uAspect, 1.0));
      float ca = uCA * (0.4 + r * 2.0) + uWarp * 0.02;
      // tuffo nello schermo: il centro si gonfia come il vetro di un tubo catodico
      vec2 uv = vUv;
      if (uWarp > 0.0) { vec2 q = uv - 0.5; uv = 0.5 + q * (1.0 - uWarp * 0.55 * (1.0 - dot(q, q) * 2.0)); }
      vec3 col;
      col.r = texture2D(tDiffuse, lens(uv, uK + ca)).r;
      col.g = texture2D(tDiffuse, lens(uv, uK)).g;
      col.b = texture2D(tDiffuse, lens(uv, uK - ca)).b;
      float v = smoothstep(0.42, 1.1, r);
      col = mix(col, col * uVigColor * 1.4, uVig * v);
      col += (h(vUv * 1000.0 + uTime) - 0.5) * 0.004;
      col = mix(col, uFadeColor, uFade);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createPipeline(renderer, scene, camera, { tier = 'high' } = {}) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const samples = tier === 'low' ? 0 : 4;
  // la lente ingrandisce il centro di circa il 10%: si disegna un po' più grande perché il centro resti nitido
  const SS = tier === 'low' ? 1 : 1.15;
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio() * SS);
  composer.setSize(innerWidth, innerHeight);

  composer.addPass(new RenderPass(scene, camera));

  // occlusione ambientale: risoluzione ridotta (più morbida e più leggera), sfumata dal denoise
  let gtao = null;
  if (tier !== 'low') {
    const scaleAO = tier === 'high' ? 1 : 0.6;
    gtao = new GTAOPass(scene, camera, Math.round(size.x * scaleAO), Math.round(size.y * scaleAO));
    const setSize0 = gtao.setSize.bind(gtao);
    gtao.setSize = (w, h) => setSize0(Math.round(w * scaleAO), Math.round(h * scaleAO));
    gtao.updateGtaoMaterial({ radius: 0.42, distanceExponent: 1.6, thickness: 1.2, scale: 1.15, samples: tier === 'high' ? 16 : 10, distanceFallOff: 1, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 7, radiusExponent: 1, rings: 2, samples: tier === 'high' ? 16 : 8 });
    gtao.blendIntensity = 1.0;
    composer.addPass(gtao);
  }

  // bagliore: solo l'HDR sopra soglia (neon, LED, lampadine)
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), tier === 'low' ? 0.4 : 0.5, 0.45, 2.1);
  composer.addPass(bloom);

  const lens = new ShaderPass(LensShader);
  lens.material.toneMapped = true;
  composer.addPass(lens);

  let lastDpr = renderer.getPixelRatio(), lastW = innerWidth, lastH = innerHeight;
  return {
    composer, gtao, bloom,
    uniforms: lens.uniforms,
    render(dt) {
      const dpr = renderer.getPixelRatio();
      if (dpr !== lastDpr || lastW !== innerWidth || lastH !== innerHeight) {
        lastDpr = dpr; lastW = innerWidth; lastH = innerHeight;
        composer.setPixelRatio(dpr * SS);
        composer.setSize(innerWidth, innerHeight);
      }
      renderer.getDrawingBufferSize(size);
      lens.uniforms.uAspect.value = size.x / size.y;
      composer.render(dt);
    },
  };
}
