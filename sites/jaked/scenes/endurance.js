// 04 — BEYOND THE POOL · NO LANES. NO LIMITS.
// Tre clip (acqua, bici, corsa) scrubbate in sequenza. I match cut avvengono in WebGL, mai nel video:
// acqua → bici: una panoramica a frusta (whip pan) orizzontale, con scia di movimento;
// bici → corsa: un wipe direzionale con scia di movimento, nel verso della corsa.
// Ingresso: la superficie riflettente dello showroom si increspa e diventa il mare.
// Uscita: il movimento rallenta, l'immagine vira in bicromia e si chiude in un riquadro editoriale (ICON).
import * as THREE from 'three';
import { fullscreenQuad, videoTexture, isMobile } from '../lib/gl.js';
import { noise, cover } from '../shaders/common.js';

const frag = /* glsl */`
precision highp float;
uniform sampler2D uA; uniform sampler2D uB;
uniform float uAspA, uAspB, uView, uMix, uMode, uTime, uRipple, uDuo, uFocus, uFade;
uniform vec3 uTint; uniform vec4 uRect; uniform vec2 uIris;
varying vec2 vUv;
${noise}
${cover}
vec3 samp(sampler2D t, vec2 uv, float asp){ return texture2D(t, coverUV(uv, uView, asp, uFocus)).rgb; }
void main(){
  vec2 uv = vUv;
  // increspatura d'ingresso (superficie riflettente → mare)
  vec2 rp = (uv - .5) * vec2(uView, 1.);
  float rr = length(rp);
  float wave = sin(rr*38. - uTime*3.) * exp(-rr*1.6) * uRipple;
  uv += rp/(rr+1e-4) * wave * .02 + (vec2(vnoise(uv*7.+uTime*.3), vnoise(uv*7.-uTime*.3)) - .5) * .03 * uRipple;
  vec3 a = samp(uA, uv, uAspA);
  vec3 col = a;
  if (uMix > 0.) {
    if (uMode < 1.5) {
      // panoramica a frusta: l'inquadratura scorre verso sinistra come una camera girata di scatto,
      // la clip successiva entra da destra; la scia orizzontale è massima a metà e nulla ai bordi
      float e = uMix * uMix * (3. - 2. * uMix);
      float blur = sin(e * 3.14159) * .09;
      float sx = uv.x + e;
      vec3 acc = vec3(0.);
      for (int i = 0; i < 12; i++) {
        float o = (float(i) / 11. - .5) * blur;
        float x = sx + o;
        acc += x < 1. ? samp(uA, vec2(x, uv.y), uAspA) : samp(uB, vec2(x - 1., uv.y), uAspB);
      }
      col = acc / 12.;
    } else {
      // wipe direzionale con scia
      float x = uv.x + (vnoise(vec2(uv.y*6., uTime))-.5)*.05;
      float m = smoothstep(uMix*1.2 - .15, uMix*1.2, 1. - x);
      m = 1. - m;
      vec3 b = vec3(0.);
      for (int i = 0; i < 6; i++) { b += samp(uB, uv + vec2(float(i)*.012*(1.-m), 0.), uAspB); }
      b /= 6.;
      vec3 a2 = vec3(0.);
      for (int i = 0; i < 6; i++) { a2 += samp(uA, uv - vec2(float(i)*.012*m, 0.), uAspA); }
      a2 /= 6.;
      col = mix(a2, b, smoothstep(0., 1., m));
    }
  }
  col = mix(col, col * uTint * 1.6, uRipple * .45);
  // bicromia editoriale navy/ice
  float l = dot(col, vec3(.299,.587,.114));
  vec3 duo = mix(vec3(.012,.024,.05), vec3(.93,.95,.97), smoothstep(.02, .85, l));
  col = mix(col, duo, uDuo);
  vec2 vv = vUv - .5; col *= 1. - dot(vv, vv)*.5;
  // riquadro editoriale finale
  float inR = step(uRect.x, vUv.x) * step(vUv.x, uRect.z) * step(uRect.y, vUv.y) * step(vUv.y, uRect.w);
  gl_FragColor = vec4(col, inR * uFade);
  #include <colorspace_fragment>
}`;

export function mountEndurance(gl, { section, chain }) {
  const texes = chain.videos.map((v) => videoTexture(v));
  const u = {
    uA: { value: texes[0] }, uB: { value: texes[1] }, uAspA: { value: 16 / 9 }, uAspB: { value: 16 / 9 },
    uView: { value: 1 }, uMix: { value: 0 }, uMode: { value: 1 }, uTime: { value: 0 }, uRipple: { value: 0 },
    uDuo: { value: 0 }, uFocus: { value: 0.5 }, uTint: { value: new THREE.Color(0x35D9FF) },
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uIris: { value: new THREE.Vector2(0.5, 0.42) }, uFade: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: frag,
  });
  const quad = fullscreenQuad(mat);
  const asp = (v) => (v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9);

  const layer = {
    order: 8, active: false,
    resize(w, h) { u.uView.value = w / h; },
    update(t) { u.uTime.value = t; },
    render(r) { r.render(quad.scene, quad.camera); },
  };
  gl.add(layer);

  // segmenti: [acqua][→bici][bici][→corsa][corsa]
  const W = [0.3, 0.06, 0.28, 0.06, 0.3];
  function setProgress(p) {
    // il movimento rallenta verso la fine (BEYOND THE POOL → ICON)
    const q = p < 0.85 ? p : 0.85 + (p - 0.85) * 0.35;
    let acc = 0, seg = 0, lp = 0;
    for (let i = 0; i < W.length; i++) { if (q <= acc + W[i] || i === W.length - 1) { seg = i; lp = Math.min(1, Math.max(0, (q - acc) / W[i])); break; } acc += W[i]; }
    const v = chain.videos;
    const set = (i, local) => { chain.set((i + local) / 3); };
    if (seg === 0) { set(0, lp * 0.96); u.uA.value = texes[0]; u.uAspA.value = asp(v[0]); u.uMix.value = 0; }
    else if (seg === 1) {
      set(1, 0.02 + lp * 0.04);
      u.uA.value = texes[0]; u.uAspA.value = asp(v[0]); u.uB.value = texes[1]; u.uAspB.value = asp(v[1]);
      u.uMode.value = 1; u.uMix.value = lp;
    } else if (seg === 2) { set(1, 0.06 + lp * 0.9); u.uA.value = texes[1]; u.uAspA.value = asp(v[1]); u.uMix.value = 0; }
    else if (seg === 3) {
      set(2, 0.02 + lp * 0.04);
      u.uA.value = texes[1]; u.uAspA.value = asp(v[1]); u.uB.value = texes[2]; u.uAspB.value = asp(v[2]);
      u.uMode.value = 2; u.uMix.value = lp;
    } else { set(2, 0.06 + lp * 0.93); u.uA.value = texes[2]; u.uAspA.value = asp(v[2]); u.uMix.value = 0; }
    // i video fermi durante la transizione mostrano l'ultimo fotogramma decodificato: teniamo la clip uscente
    return { seg, lp };
  }
  function setRipple(v, tint) { u.uRipple.value = v; if (tint) u.uTint.value.set(tint); }
  function setOutro(v, rect) {
    u.uDuo.value = v;
    if (rect) u.uRect.value.copy(rect); else u.uRect.value.set(0, 0, 1, 1);
  }
  return { layer, setProgress, setRipple, setOutro, uniforms: u, setActive(v) { layer.active = v; } };
}
