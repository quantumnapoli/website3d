import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Finishing pass, in linear HDR before tone mapping:
 * chromatic aberration (scroll speed, portal), radial zoom blur (traverse), vignette, grain, flash.
 */
const FinalShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uCA: { value: 0 }, uZoom: { value: 0 }, uVig: { value: 0.55 }, uGrain: { value: 0.035 }, uFlash: { value: 0 }, uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uCA; uniform float uZoom; uniform float uVig; uniform float uGrain; uniform float uFlash; uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 c = vUv - 0.5;
      float d = length(c);
      vec2 dir = c * uCA * (0.35 + d * 1.6);
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        float t = float(i) / 5.0;
        vec2 uv = vUv - c * uZoom * t;
        acc.r += texture2D(tDiffuse, uv + dir).r;
        acc.g += texture2D(tDiffuse, uv).g;
        acc.b += texture2D(tDiffuse, uv - dir).b;
      }
      vec3 col = acc / 6.0;
      col *= 1.0 - uVig * smoothstep(0.3, 0.95, d);
      float n = fract(sin(dot(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * uGrain * (0.4 + 0.6 * smoothstep(0.0, 0.5, dot(col, vec3(0.333))));
      col += uFlash;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export type Post = {
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  final: ShaderPass;
  setSize: (w: number, h: number, dpr: number) => void;
  dispose: () => void;
};

export function createPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, mobile: boolean): Post {
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.7, 0.6, 1.3);
  composer.addPass(bloom);
  const final = new ShaderPass(FinalShader);
  composer.addPass(final);
  composer.addPass(new OutputPass());
  return {
    composer, bloom, final,
    setSize(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
    },
    dispose() { composer.dispose(); target.dispose(); },
  };
}
