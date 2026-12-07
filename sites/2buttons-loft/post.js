// Lente fisheye in post-processing: la scena si disegna in un render target HDR, poi un unico passaggio
// a schermo intero applica distorsione a barilotto, aberrazione cromatica ai bordi, vignetta, grana,
// tone mapping e conversione sRGB. La distorsione cresce durante i voli della camera.
import * as THREE from 'three';

export function createLens(renderer, { samples = 4 } = {}) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples, colorSpace: THREE.LinearSRGBColorSpace });
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: rt.texture }, uK: { value: 0.1 }, uAspect: { value: 1 }, uCA: { value: 0.0025 },
      uVig: { value: 0.35 }, uTime: { value: 0 }, uFade: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tScene; uniform float uK; uniform float uAspect; uniform float uCA; uniform float uVig; uniform float uTime; uniform float uFade;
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
        float ca = uCA * (0.4 + r * 2.0);
        vec3 col;
        col.r = texture2D(tScene, lens(vUv, uK + ca)).r;
        col.g = texture2D(tScene, lens(vUv, uK)).g;
        col.b = texture2D(tScene, lens(vUv, uK - ca)).b;
        col *= 1.0 - uVig * smoothstep(0.35, 1.05, r);
        col += (h(vUv * 1000.0 + uTime) - 0.5) * 0.012;
        col = mix(col, vec3(0.0), uFade);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);

  return {
    uniforms: mat.uniforms,
    render(sceneToDraw, camera) {
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      mat.uniforms.uAspect.value = size.x / size.y;
      renderer.setRenderTarget(rt);
      renderer.render(sceneToDraw, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
  };
}
