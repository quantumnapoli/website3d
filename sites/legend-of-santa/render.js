// Pipeline di rendering cinematografica: composer in HDR, bloom, color grading, vignettatura, grana, luce d'ambiente.
// Le dipendenze (addon di Three r170) sono in vendor/three-addons/, copiate dal pacchetto npm: nessun build.
import * as THREE from 'three';
import { EffectComposer } from './vendor/three-addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/three-addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/three-addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from './vendor/three-addons/postprocessing/ShaderPass.js';
import { OutputPass } from './vendor/three-addons/postprocessing/OutputPass.js';

// Grading finale: lift/gamma/gain per capitolo, separazione caldo-freddo, vignettatura, grana, leggera aberrazione ai bordi.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 },
    uVig: { value: 0.55 }, uGrain: { value: 0.018 }, uCA: { value: 0.0007 },
    uShadow: { value: new THREE.Color(0.9, 0.95, 1.1) }, uHigh: { value: new THREE.Color(1.08, 1.0, 0.9) },
    uSat: { value: 1.05 }, uContrast: { value: 1.06 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uCA, uSat, uContrast; uniform vec3 uShadow, uHigh; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 d = vUv - .5; float r2 = dot(d,d);
      vec2 o = d * r2 * uCA * 14.;
      vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      float l = dot(c, vec3(.2126,.7152,.0722));
      c *= mix(uShadow, uHigh, smoothstep(.05, .9, l));
      c = mix(vec3(l), c, uSat);
      c = (c - .18) * uContrast + .18;
      c *= 1. - uVig * smoothstep(.18, .78, r2 * 2.2);
      c += (h(vUv * 1800. + fract(uTime) * 91.) - .5) * uGrain;
      gl_FragColor = vec4(max(c, 0.), 1.);
    }`,
};

export function createPipeline(renderer, scene, camera, { mobile = false } = {}) {
  const size = renderer.getSize(new THREE.Vector2());
  const pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.setSize(size.x, size.y);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x * (mobile ? 0.5 : 0.75), size.y * (mobile ? 0.5 : 0.75)), 0.55, 0.7, 0.82);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  composer.addPass(new OutputPass()); // tone mapping + sRGB

  return {
    composer, bloom, grade,
    render(time, dt) { grade.uniforms.uTime.value = time; composer.render(dt); },
    resize(w, h) { composer.setSize(w, h); bloom.setSize(w * (mobile ? 0.5 : 0.75), h * (mobile ? 0.5 : 0.75)); },
    // parametri per capitolo
    set(p) {
      if (p.bloom != null) bloom.strength = p.bloom;
      if (p.bloomThreshold != null) bloom.threshold = p.bloomThreshold;
      if (p.bloomRadius != null) bloom.radius = p.bloomRadius;
      const u = grade.uniforms;
      if (p.vig != null) u.uVig.value = p.vig;
      if (p.grain != null) u.uGrain.value = p.grain;
      if (p.sat != null) u.uSat.value = p.sat;
      if (p.contrast != null) u.uContrast.value = p.contrast;
      if (p.shadow) u.uShadow.value.copy(p.shadow);
      if (p.high) u.uHigh.value.copy(p.high);
    },
  };
}

// Luce d'ambiente generata (niente file da scaricare): un cielo a gradiente più sole, filtrato con PMREM.
// Serve ai materiali PBR per riflettere un ambiente credibile invece del vuoto.
export function makeEnvironment(renderer, { top, mid, bot, sun = null, sunColor = 0xffffff, sunPower = 6 }) {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color(top) }, uMid: { value: new THREE.Color(mid) }, uBot: { value: new THREE.Color(bot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uTop,uMid,uBot; varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 c = y>0. ? mix(uMid,uTop,pow(y,.6)) : mix(uMid,uBot,pow(-y,.5)); gl_FragColor = vec4(c,1.); }',
  });
  s.add(new THREE.Mesh(geo, mat));
  if (sun) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(sunColor).multiplyScalar(sunPower) }));
    m.position.copy(sun).normalize().multiplyScalar(42);
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  geo.dispose(); mat.dispose();
  return rt.texture;
}
