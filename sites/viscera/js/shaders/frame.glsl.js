// VISCERA — passate di quadro: il mezzo, la composizione e la finitura.
import { HEAD, BACKDROP } from './common.glsl.js';

// Il mezzo da solo: sfondo della scala molecolare e immagine di attesa mentre un modulo sta arrivando.
export const mediumFragment = /* glsl */ `
precision highp float;
uniform float uTime;
varying vec2 vUv;
${HEAD}
void main(){ gl_FragColor = vec4(interior(viewDir(vUv), uTime), 400.); }
`;

// Il mezzo dell'ecosistema: acqua illuminata dall'alto, non spazio vuoto. Un gradiente verticale (chiaro
// verso la superficie, quasi nero verso il fondo), fasci di luce che scendono da un punto fuori quadro in
// alto e si aprono a ventaglio, una torbidità a grandi macchie. Tutto è ancorato alla direzione nel mondo:
// quando la camera gira o avanza, fasci e macchie scorrono nel quadro come farebbe l'acqua vera.
export const WATER = /* glsl */ `
const vec3 SUN = vec3(-.32, .93, .18);          /* da dove scende la luce */
vec3 water(vec3 wd, float t){
  float up = smoothstep(-.3, .34, wd.y);
  vec3 c = mix(DEEP * .1, DEEP * .7 + BIO * .014, up * up);
  /* fasci: costanti lungo la direzione della luce, quindi funzione del solo angolo attorno al suo asse */
  vec3 ax = normalize(cross(SUN, vec3(0., 0., 1.)));
  vec3 ay = cross(SUN, ax);
  float ang = atan(dot(wd, ay), dot(wd, ax));
  float shaft = vnoise(vec3(ang * 11., t * .05, 1.)) * .62 + vnoise(vec3(ang * 29., t * .08, 5.)) * .38;
  float beam = smoothstep(.46, .82, shaft);
  c += (DEEP * .95 + BIO * .03) * beam * (.12 + .88 * up);
  float murk = vnoise(vec3(wd.xy * 7. + vec2(t * .025, -t * .015), 7. + t * .03));
  c *= .6 + .75 * murk;
  return c;
}
`;

// Composizione: le passate di raymarching vivono a risoluzione ridotta. Qui si riportano a piena
// risoluzione, si sfumano due scale durante un passaggio e si scrive la profondità, così sfere e particelle
// rasterizzate dopo si nascondono dietro l'organismo.
// L'organismo arriva come colore + distanza dal bordo in pixel della passata (un campo di distanza, vedi
// organism.glsl.js): la copertura si ricava qui con una soglia larga un pixel di schermo attorno a "1 pixel
// fuori", quindi la sagoma è netta e antialias a qualsiasi risoluzione della passata. Il fondo dietro
// l'organismo (nero organico, acqua dell'ecosistema, mezzo quando la camera tocca la membrana) si calcola
// qui, a piena risoluzione.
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
varying vec2 vUv;
${HEAD}
${BACKDROP}
${WATER}
void main(){
  vec4 a = texture2D(tA, vUv);
  vec4 b = uMix > 0. ? texture2D(tB, vUv) : a;
  float depth = 1.;
  if (uOrg > .5){
    vec4 o = uOrg < 1.5 ? a : b;
    vec4 x = texture2D(tAux, vUv);            /* r distanza lungo il raggio, g alfa interna */
    float cov = clamp(.5 + (1. - o.a) * uEdge, 0., 1.);
    vec3 view = viewDir(vUv);
    vec3 bg = backdrop(vUv, uAspect);
    float vis = cov;
    if (uWater > 0.){
      bg += water(worldDir(view), uTime) * uWater;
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
