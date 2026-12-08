// Neon veri sul canvas 3D: bloom (soglia → sfocatura a un quarto di risoluzione → somma) e una leggera
// aberrazione cromatica ai bordi, come un CRT. Il canvas resta trasparente sopra la pagina.
// Non tocca il motore condiviso: intercetta renderer.render solo per la scena del sito.
import { THREE } from '../_shared/engine/core.js';

const VS = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function addGlow(stage, { strength = 0.8, threshold = 0.8 } = {}) {
  const { renderer, scene, camera } = stage;
  const render = renderer.render.bind(renderer);

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri);
  quad.frustumCulled = false;
  const fsScene = new THREE.Scene();
  fsScene.add(quad);
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const opts = { type: THREE.HalfFloatType, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const rtA = new THREE.WebGLRenderTarget(1, 1, opts);
  const rtB = new THREE.WebGLRenderTarget(1, 1, opts);

  const bright = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, uThr: { value: threshold } },
    vertexShader: VS,
    fragmentShader: `
      uniform sampler2D tMap; uniform float uThr; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tMap, vUv);
        float l = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c.rgb * smoothstep(uThr, uThr + 0.35, l), 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const blur = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() } },
    vertexShader: VS,
    fragmentShader: `
      uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
      void main(){
        vec3 s = texture2D(tMap, vUv).rgb * 0.227;
        s += (texture2D(tMap, vUv + uDir * 1.38).rgb + texture2D(tMap, vUv - uDir * 1.38).rgb) * 0.316;
        s += (texture2D(tMap, vUv + uDir * 3.23).rgb + texture2D(tMap, vUv - uDir * 3.23).rgb) * 0.070;
        gl_FragColor = vec4(s, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const final = new THREE.ShaderMaterial({
    uniforms: { tBase: { value: null }, tGlow: { value: null }, uK: { value: strength }, uCA: { value: 0.0018 } },
    vertexShader: VS,
    fragmentShader: `
      uniform sampler2D tBase; uniform sampler2D tGlow; uniform float uK; uniform float uCA; varying vec2 vUv;
      void main(){
        vec2 d = (vUv - 0.5) * uCA * length(vUv - 0.5) * 2.0;
        vec4 b = texture2D(tBase, vUv);
        float r = texture2D(tBase, vUv + d).r, bl = texture2D(tBase, vUv - d).b;
        vec3 g = texture2D(tGlow, vUv).rgb * uK;
        vec3 col = vec3(r, b.g, bl) + g;
        float a = clamp(max(b.a, max(g.r, max(g.g, g.b))), 0.0, 1.0);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
  });

  const size = new THREE.Vector2();
  function resize() {
    renderer.getDrawingBufferSize(size);
    rtScene.setSize(size.x, size.y);
    const qw = Math.max(1, Math.round(size.x / 4)), qh = Math.max(1, Math.round(size.y / 4));
    rtA.setSize(qw, qh); rtB.setSize(qw, qh);
  }
  resize();
  stage.onResize(resize);

  function pass(mat, target) {
    quad.material = mat;
    renderer.setRenderTarget(target);
    render(fsScene, fsCam);
  }

  const glow = { strength, on: true };
  renderer.render = (s, c) => {
    if (s !== scene || c !== camera || !glow.on || glow.strength <= 0.01) { render(s, c); return; }
    renderer.setRenderTarget(rtScene);
    renderer.clear();
    render(scene, camera);
    bright.uniforms.tMap.value = rtScene.texture;
    pass(bright, rtA);
    for (let i = 0; i < 2; i++) {
      blur.uniforms.tMap.value = rtA.texture; blur.uniforms.uDir.value.set((1 + i) / rtA.width, 0); pass(blur, rtB);
      blur.uniforms.tMap.value = rtB.texture; blur.uniforms.uDir.value.set(0, (1 + i) / rtA.height); pass(blur, rtA);
    }
    final.uniforms.tBase.value = rtScene.texture;
    final.uniforms.tGlow.value = rtA.texture;
    final.uniforms.uK.value = glow.strength;
    pass(final, null);
  };
  return glow;
}
