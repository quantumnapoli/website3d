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
      if (!(col.r >= 0.0 && col.g >= 0.0 && col.b >= 0.0 && col.r < 1e4 && col.g < 1e4 && col.b < 1e4)) col = vec3(0.0); // ultima difesa
      float v = smoothstep(0.42, 1.1, r);
      col = mix(col, col * uVigColor * 1.4, uVig * v);
      col += (h(vUv * 1000.0 + uTime) - 0.5) * 0.004;
      col = mix(col, uFadeColor, uFade);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

// Pulizia dell'HDR prima del bagliore: su alcune GPU (es. Apple via Metal) un riflesso speculare troppo forte
// supera il limite dei float a 16 bit (Inf) o un calcolo dà NaN. Il bloom sfoca quel singolo pixel in un grande
// rettangolo nero. Qui ogni pixel non valido diventa la media dei vicini validi e i valori estremi si limitano.
// Il controllo è sui bit (esponente tutto a 1), perché isnan() può sparire con le ottimizzazioni del compilatore.
const SanitizeShader = {
  name: 'LoftSanitize',
  uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 uTexel; varying vec2 vUv;
    bool bad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }
    bool bad3(vec4 c){ return bad(c.r) || bad(c.g) || bad(c.b) || bad(c.a); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      if (bad3(c)) {
        vec4 acc = vec4(0.0); float n = 0.0;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * 0.7853982;
          vec4 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * uTexel * 2.0);
          if (!bad3(s)) { acc += s; n += 1.0; }
        }
        c = n > 0.0 ? acc / n : vec4(0.0, 0.0, 0.0, 1.0);
      }
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 24.0), clamp(c.a, 0.0, 1.0)); // i neon più forti stanno sotto 10
    }`,
};

export function createPipeline(renderer, scene, camera, { tier = 'high', mobile = false } = {}) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  // telefono: MSAA 2× e niente sovracampionamento; l'occlusione a metà risoluzione con meno campioni
  const samples = tier === 'low' ? 0 : mobile ? 2 : 4;
  // la lente ingrandisce il centro di circa il 10%: si disegna un po' più grande perché il centro resti nitido
  const SS = tier === 'low' || mobile ? 1 : 1.15;
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio() * SS);
  composer.setSize(innerWidth, innerHeight);

  composer.addPass(new RenderPass(scene, camera));

  // occlusione ambientale: risoluzione ridotta (più morbida e più leggera), sfumata dal denoise
  let gtao = null;
  if (tier !== 'low') {
    const scaleAO = tier === 'high' ? 1 : mobile ? 0.5 : 0.6;
    gtao = new GTAOPass(scene, camera, Math.round(size.x * scaleAO), Math.round(size.y * scaleAO));
    const setSize0 = gtao.setSize.bind(gtao);
    gtao.setSize = (w, h) => setSize0(Math.round(w * scaleAO), Math.round(h * scaleAO));
    gtao.updateGtaoMaterial({ radius: 0.42, distanceExponent: 1.6, thickness: 1.2, scale: 1.15, samples: tier === 'high' ? 16 : mobile ? 8 : 10, distanceFallOff: 1, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 7, radiusExponent: 1, rings: 2, samples: tier === 'high' ? 16 : 8 });
    gtao.blendIntensity = 1.0;
    composer.addPass(gtao);
  }

  // serve sulle GPU vere; il rendering software (livello low) non produce questi valori
  const clean = new ShaderPass(SanitizeShader);
  clean.enabled = tier !== 'low';
  composer.addPass(clean);

  // bagliore: solo l'HDR sopra soglia (neon, LED, lampadine)
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), tier === 'low' ? 0.4 : 0.5, 0.45, 2.1);
  composer.addPass(bloom);

  const lens = new ShaderPass(LensShader);
  lens.material.toneMapped = true;
  composer.addPass(lens);

  let lastDpr = renderer.getPixelRatio(), lastW = innerWidth, lastH = innerHeight;
  return {
    composer, gtao, bloom, clean,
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
      clean.uniforms.uTexel.value.set(1 / (size.x * SS), 1 / (size.y * SS));
      composer.render(dt);
    },
  };
}
