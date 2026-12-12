// VISCERA — passate di quadro: il mezzo, la composizione e la finitura.
import { HEAD, BACKDROP, WATER } from './common.glsl.js';

// Il mezzo da solo: sfondo della scala molecolare e immagine di attesa mentre un modulo sta arrivando.
export const mediumFragment = /* glsl */ `
precision highp float;
uniform float uTime;
varying vec2 vUv;
${HEAD}
void main(){ gl_FragColor = vec4(interior(viewDir(vUv), uTime), 400.); }
`;

// Composizione: le passate di raymarching vivono a risoluzione ridotta. Qui si riportano a piena
// risoluzione, si sfumano due scale durante un passaggio e si scrive la profondità, così sfere e particelle
// rasterizzate dopo si nascondono dietro l'organismo.
// L'organismo arriva come colore + distanza dal bordo in pixel della passata (un campo di distanza, vedi
// organism.glsl.js): la copertura si ricava qui con una soglia larga un pixel di schermo attorno a "1 pixel
// fuori", quindi la sagoma è netta e antialias a qualsiasi risoluzione della passata. Il fondo dietro
// l'organismo (nero organico, acqua dell'ecosistema, mezzo quando la camera tocca la membrana) si calcola
// qui, a piena risoluzione; la luce dell'acqua, che varia lentamente, arriva invece già calcolata dalla
// passata dell'organismo (terzo canale del secondo bersaglio) e qui viene solo tinta.
export const compositeFragment = /* glsl */ `
precision highp float;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tAux;
uniform float uMix;
uniform float uOrg;                           /* 0 nessun organismo, 1 nella passata A, 2 nella passata B */
uniform float uEdge;                          /* pendenza della soglia: da pixel di passata a copertura */
uniform float uAspect; uniform float uTime;
uniform float uThrough;                       /* camera a contatto con la membrana o dentro */
uniform float uWater;                         /* presenza dell'acqua dell'ecosistema */
uniform vec2 uProjZ;                          /* elementi [2][2] e [3][2] della proiezione */
uniform vec4 uSub;                            /* parte del target usata dall'organismo: scala xy, limite zw */
varying vec2 vUv;
${HEAD}
${BACKDROP}
${WATER}
void main(){
  /* l'organismo può aver disegnato solo in un angolo del suo target (risoluzione della passata ridotta
     quando riempie il quadro): le sue coordinate si scalano e si fermano mezzo texel prima del bordo */
  vec2 uo = min(vUv * uSub.xy, uSub.zw);
  vec4 a = texture2D(tA, uOrg > .5 && uOrg < 1.5 ? uo : vUv);
  vec4 b = uMix > 0. ? texture2D(tB, uOrg > 1.5 ? uo : vUv) : a;
  float depth = 1.;
  if (uOrg > .5){
    vec4 o = uOrg < 1.5 ? a : b;
    vec4 x = texture2D(tAux, uo);             /* r distanza lungo il raggio, g alfa interna, b luce dell'acqua */
    float cov = clamp(.5 + (1. - o.a) * uEdge, 0., 1.);
    vec3 view = viewDir(vUv);
    vec3 bg = backdrop(vUv, uAspect);
    float vis = cov;
    if (uWater > 0.){
      bg += waterTint(x.b);
      /* il mezzo vela anche l'organismo quando è lontano: nel campo largo appartiene all'acqua */
      vis *= 1. - uWater * (1. - exp(-max(x.r - 26., 0.) * .004));
    }
    if (uThrough > 0.) bg = mix(bg, interior(view, uTime), uThrough);
    vec3 c = bg * (1. - vis * x.g) + o.rgb * vis;
    if (uOrg < 1.5) a.rgb = c; else b.rgb = c;
    if (cov > .5){
      float zv = x.r * view.z;                /* z in spazio vista (negativa) */
      depth = clamp((uProjZ.x * zv + uProjZ.y) / (-zv) * .5 + .5, 0., 1.);
    }
  }
  gl_FragColor = vec4(uMix > 0. ? mix(a.rgb, b.rgb, uMix) : a.rgb, 1.);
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
