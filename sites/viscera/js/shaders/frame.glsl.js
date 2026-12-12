// VISCERA — passate di quadro: il mezzo, la composizione e la finitura.
import { HEAD } from './common.glsl.js';

// Il mezzo da solo: sfondo della scala molecolare e immagine di attesa mentre un modulo sta arrivando.
export const mediumFragment = /* glsl */ `
precision highp float;
uniform float uTime;
varying vec2 vUv;
${HEAD}
void main(){ gl_FragColor = vec4(interior(viewDir(vUv), uTime), 400.); }
`;

// Composizione: le passate di raymarching vivono a risoluzione ridotta (rgb = colore HDR, a = distanza
// lungo il raggio). Qui si riportano a piena risoluzione, si sfumano due scale durante un passaggio e si
// scrive la profondità, così sfere e particelle rasterizzate dopo si nascondono dietro l'organismo.
export const compositeFragment = /* glsl */ `
precision highp float;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tDepth;
uniform float uMix; uniform float uDepthOn;
uniform mat4 uProjInv; uniform vec2 uProjZ;   /* elementi [2][2] e [3][2] della proiezione */
varying vec2 vUv;
void main(){
  vec3 c = texture2D(tA, vUv).rgb;
  if (uMix > 0.) c = mix(c, texture2D(tB, vUv).rgb, uMix);
  gl_FragColor = vec4(c, 1.);
  float depth = 1.;
  if (uDepthOn > .5){
    float t = texture2D(tDepth, vUv).a;
    vec4 v = uProjInv * vec4(vUv * 2. - 1., 1., 1.);
    float zv = t * normalize(v.xyz / v.w).z;               /* z in spazio vista (negativa) */
    depth = clamp((uProjZ.x * zv + uProjZ.y) / (-zv) * .5 + .5, 0., 1.);
  }
  gl_FragDepth = depth;
}
`;

// Finitura: velo scuro dietro i testi (la leggibilità si ottiene nell'immagine, non con pannelli),
// vignettatura da oculare, tone mapping, grana fine. Nessuna aberrazione: l'iridescenza resta sulle membrane.
export const SHADE = /* glsl */ `
uniform vec4 uVeil; uniform float uVeilK; uniform float uGrain; uniform float uGrainT;
vec3 shade(vec2 uv){
  vec3 c = scene(uv);
  vec2 d = (uv - uVeil.xy) / max(uVeil.zw, vec2(1e-3));
  c *= 1. - uVeilK * smoothstep(1., .4, length(d));
  vec2 q = (uv - .5) * vec2(min(uAspect, 1.6), 1.);
  c *= 1. - smoothstep(.35, 1.05, length(q)) * .75;
  c = toSRGB(tonemapACES(c * 1.25));
  c = max(c, vec3(3., 6., 5.) / 255.);
  float g = hash12(gl_FragCoord.xy + uGrainT * 61.3) - .5;
  c += g * uGrain * (1. - .6 * luma(c));
  return c;
}
`;
