// Vol. 03 — catena di post-processing minima e veloce.
// 1. la scena si disegna in un target HDR (mezzo float, MSAA opzionale);
// 2. bloom "selettivo" per soglia: brilla solo ciò che supera la soglia in HDR (emissivi > 1), con una
//    piramide a doppio filtro (downsample a 5 campioni, upsample a 8) a partire da metà risoluzione;
// 3. passata finale scritta dal sito: `vec3 shade(vec2 uv)` decide tone mapping, grana, vignettatura,
//    aberrazioni. Così la tecnica è condivisa ma l'immagine finale è diversa per ogni sito.
import * as THREE from 'three';
import { color as colorGLSL, hash as hashGLSL, fullscreenVertex } from './glsl.js';

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const quadScene = new THREE.Scene();
const quadCam = new THREE.Camera();
const quad = new THREE.Mesh(tri, null);
quad.frustumCulled = false;
quadScene.add(quad);

/** Disegna un materiale a tutto schermo nel target indicato (null = schermo). */
export function renderPass(renderer, material, target = null) {
  quad.material = material;
  renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam);
}

/** Materiale per una passata a tutto schermo: fragment con `varying vec2 vUv`. */
export function passMaterial(fragment, uniforms = {}, { defines = {}, transparent = false, blending = THREE.NoBlending, depthWrite = false, depthTest = false } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: fullscreenVertex, fragmentShader: fragment, uniforms, defines,
    depthTest, depthWrite, transparent, blending, toneMapped: false,
  });
}

/**
 * Target che segue la dimensione dello stage con un fattore di scala (es. 0.5 per il raymarching volumetrico).
 * Restituisce { target, scale } e si ridimensiona da solo.
 */
export function scaledTarget(stage, scale = 1, { type = THREE.HalfFloatType, depth = false, filter = THREE.LinearFilter, samples = 0, format = THREE.RGBAFormat } = {}) {
  const o = { scale, target: null };
  o.target = new THREE.WebGLRenderTarget(4, 4, { type, format, depthBuffer: depth, minFilter: filter, magFilter: filter, samples });
  stage.onResize((s) => {
    o.target.setSize(Math.max(2, Math.round(s.pw * o.scale)), Math.max(2, Math.round(s.ph * o.scale)));
  });
  o.setScale = (v) => { o.scale = v; o.target.setSize(Math.max(2, Math.round(stage.size.pw * v)), Math.max(2, Math.round(stage.size.ph * v))); };
  return o;
}

const PREFILTER = /* glsl */ `
uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
varying vec2 vUv;
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
void main(){
  // 4 campioni bilineari con media pesata di Karis: toglie i "lucciolii" dei pixel HDR isolati
  vec4 o = uTexel.xyxy * vec4(-1., -1., 1., 1.);
  vec3 a = texture2D(tMap, vUv + o.xy).rgb, b = texture2D(tMap, vUv + o.zy).rgb, c = texture2D(tMap, vUv + o.xw).rgb, d = texture2D(tMap, vUv + o.zw).rgb;
  float wa = 1. / (1. + lum(a)), wb = 1. / (1. + lum(b)), wc = 1. / (1. + lum(c)), wd = 1. / (1. + lum(d));
  vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
  col = min(col, vec3(64.));
  float l = max(col.r, max(col.g, col.b));
  float soft = clamp(l - uThreshold + uKnee, 0., 2. * uKnee);
  soft = soft * soft / (4. * uKnee + 1e-4);
  float k = max(soft, l - uThreshold) / max(l, 1e-4);
  gl_FragColor = vec4(col * k, 1.);
}`;

const DOWN = /* glsl */ `
uniform sampler2D tMap; uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  vec4 o = uTexel.xyxy * vec4(-1., -1., 1., 1.);
  vec3 s = texture2D(tMap, vUv).rgb * 4.;
  s += texture2D(tMap, vUv + o.xy).rgb + texture2D(tMap, vUv + o.zy).rgb + texture2D(tMap, vUv + o.xw).rgb + texture2D(tMap, vUv + o.zw).rgb;
  gl_FragColor = vec4(s / 8., 1.);
}`;

const UP = /* glsl */ `
uniform sampler2D tMap; uniform sampler2D tBase; uniform vec2 uTexel; uniform float uRadius; uniform float uMix;
varying vec2 vUv;
void main(){
  vec2 t = uTexel * uRadius;
  vec3 s = texture2D(tMap, vUv + vec2(-2., 0.) * t).rgb + texture2D(tMap, vUv + vec2(2., 0.) * t).rgb + texture2D(tMap, vUv + vec2(0., -2.) * t).rgb + texture2D(tMap, vUv + vec2(0., 2.) * t).rgb;
  s += (texture2D(tMap, vUv + vec2(-1., 1.) * t).rgb + texture2D(tMap, vUv + vec2(1., 1.) * t).rgb + texture2D(tMap, vUv + vec2(-1., -1.) * t).rgb + texture2D(tMap, vUv + vec2(1., -1.) * t).rgb) * 2.;
  gl_FragColor = vec4(texture2D(tBase, vUv).rgb + s / 12. * uMix, 1.);
}`;

const DEFAULT_SHADE = /* glsl */ `
vec3 shade(vec2 uv){ return toSRGB(tonemapACES(scene(uv))); }
`;

/**
 * @param stage  createStage()
 * @param msaa   campioni MSAA del target di scena (0 per scene di solo raymarching)
 * @param depthTexture  se true il target espone la profondità (post.target.depthTexture) per nebbie e fuoco
 * @param bloom  false oppure { strength, threshold, knee, radius, levels, spread }
 * @param shade  GLSL che definisce `vec3 shade(vec2 uv)`. Ha a disposizione: scene(uv) → HDR lineare con bloom,
 *               sceneRaw(uv) → senza bloom, bloomAt(uv), uTime, uRes (px), uAspect, gli helper di colore e hash
 *               e gli uniform passati in `uniforms`. Deve restituire il colore finale già in sRGB.
 */
export function createPost(stage, { msaa = 0, depthTexture = false, bloom = {}, shade = DEFAULT_SHADE, uniforms = {}, type = THREE.HalfFloatType } = {}) {
  const { renderer, quality } = stage;
  const target = new THREE.WebGLRenderTarget(4, 4, {
    type, samples: msaa, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  if (depthTexture) {
    target.depthTexture = new THREE.DepthTexture(4, 4);
    target.depthTexture.type = THREE.UnsignedIntType;
  }

  const B = bloom === false ? null : { strength: 0.7, threshold: 1, knee: 0.6, radius: 1, spread: 0.85, levels: quality.pick(5, 4, 3), ...bloom };
  const chain = [];
  let prefilter, down, up;
  if (B) {
    const mk = () => new THREE.WebGLRenderTarget(2, 2, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    for (let i = 0; i < B.levels; i++) chain.push({ d: mk(), u: i < B.levels - 1 ? mk() : null });
    prefilter = passMaterial(PREFILTER, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: B.threshold }, uKnee: { value: B.knee } });
    down = passMaterial(DOWN, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
    up = passMaterial(UP, { tMap: { value: null }, tBase: { value: null }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: B.radius }, uMix: { value: B.spread } });
  }

  const U = {
    tScene: { value: target.texture },
    tBloom: { value: null },
    uBloom: { value: B ? B.strength : 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    ...uniforms,
  };
  const final = passMaterial(/* glsl */ `
    uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uBloom; uniform vec2 uRes; uniform float uAspect; uniform float uTime;
    varying vec2 vUv;
    ${hashGLSL}
    ${colorGLSL}
    vec3 sceneRaw(vec2 uv){ return texture2D(tScene, uv).rgb; }
    vec3 bloomAt(vec2 uv){ return ${B ? 'texture2D(tBloom, uv).rgb * uBloom' : 'vec3(0.)'}; }
    vec3 scene(vec2 uv){ return sceneRaw(uv) + bloomAt(uv); }
    ${shade}
    void main(){
      vec3 c = shade(vUv);
      c += (ign(gl_FragCoord.xy) - .5) / 255.;
      gl_FragColor = vec4(c, 1.);
    }`, U);

  function setSize(pw, ph) {
    target.setSize(pw, ph);
    U.uRes.value.set(pw, ph);
    U.uAspect.value = pw / ph;
    let w = pw, h = ph;
    for (const l of chain) {
      w = Math.max(2, Math.floor(w / 2)); h = Math.max(2, Math.floor(h / 2));
      l.d.setSize(w, h);
      if (l.u) l.u.setSize(w, h);
    }
  }
  stage.onResize((s) => setSize(s.pw, s.ph));

  function runBloom(source) {
    // soglia a metà risoluzione, poi discesa
    let src = source;
    for (let i = 0; i < chain.length; i++) {
      const l = chain[i];
      const m = i === 0 ? prefilter : down;
      m.uniforms.tMap.value = src.texture;
      m.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      renderPass(renderer, m, l.d);
      src = l.d;
    }
    // risalita: ogni livello somma quello più piccolo, sfocato
    let acc = chain[chain.length - 1].d;
    for (let i = chain.length - 2; i >= 0; i--) {
      const l = chain[i];
      up.uniforms.tMap.value = acc.texture;
      up.uniforms.tBase.value = l.d.texture;
      up.uniforms.uTexel.value.set(1 / acc.width, 1 / acc.height);
      renderPass(renderer, up, l.u);
      acc = l.u;
    }
    return acc.texture;
  }

  const post = {
    target, uniforms: U, final, bloom: B,
    enabled: true,
    /** Disegna la scena nel target HDR, poi bloom e passata finale a schermo. `draw` permette un render personalizzato. */
    render(scene = stage.scene, camera = stage.camera, draw = null) {
      renderer.setRenderTarget(target);
      if (draw) draw(target); else renderer.render(scene, camera);
      post.finish();
    },
    /** Solo bloom + finale, quando il sito ha già riempito post.target con più passate. */
    finish(output = null) {
      if (B) {
        prefilter.uniforms.uThreshold.value = B.threshold;
        prefilter.uniforms.uKnee.value = B.knee;
        up.uniforms.uRadius.value = B.radius;
        up.uniforms.uMix.value = B.spread;
        U.uBloom.value = B.strength;
        U.tBloom.value = runBloom(target);
      }
      U.uTime.value = stage.time;
      renderPass(renderer, final, output);
      renderer.setRenderTarget(null);
    },
    setSize,
    dispose() { target.dispose(); chain.forEach((l) => { l.d.dispose(); if (l.u) l.u.dispose(); }); final.dispose(); },
  };
  return post;
}
