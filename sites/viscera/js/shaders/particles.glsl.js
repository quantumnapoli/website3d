// VISCERA — particelle e organismi alla deriva (scala 05 e finale).
// Nessuna simulazione sulla CPU e nessuno stato sulla GPU: il moto di ogni particella è una funzione del
// tempo, del progresso e di un seme, calcolata nel vertex shader. Per questo lo scroll resta reversibile
// e una perdita di contesto non lascia nulla da ricostruire.
import { PALETTE } from './common.glsl.js';

// ── colonie alla deriva: un quadrato per organismo, il corpo è un campo di metaball 2D ombreggiato ──
export const drifterVertex = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aData;      /* dimensione, seme, velocità, fase */
uniform float uTime;
varying vec2 vQ; varying vec4 vData; varying float vDist;
void main(){
  vec3 p = aPos;
  float sp = aData.z, ph = aData.w * 6.2831;
  p += vec3(sin(uTime * sp + ph), cos(uTime * sp * .8 + ph * 2.), sin(uTime * sp * .6 + ph * 3.)) * 2.4;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vDist = -mv.z; vQ = position.xy; vData = aData;
  mv.xy += position.xy * aData.x;
  gl_Position = projectionMatrix * mv;
}
`;

export const drifterFragment = /* glsl */ `
precision highp float;
uniform float uTime; uniform float uOpacity;
varying vec2 vQ; varying vec4 vData; varying float vDist;
${PALETTE}
float ign(vec2 px){ return fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715)))); }
void main(){
  vec2 q = vQ * 1.25;
  float seed = vData.y;
  float a0 = seed * 6.2831 + uTime * (.06 + .12 * fract(seed * 7.));
  float lobes = 1.5 + fract(seed * 13.) * 2.5;
  float field = 0., nuc = 0.; vec2 grad = vec2(0.);
  for (int k = 0; k < 4; k++){
    float fk = float(k), on = step(fk, lobes);
    vec2 c = (.16 + .3 * fract(seed * (3. + fk * 1.7))) * vec2(cos(a0 + fk * 1.9), sin(a0 * (1. + .2 * fk) + fk * 2.3));
    float r = .44 - .05 * fk;
    vec2 dv = q - c; float d2 = dot(dv, dv) + 1e-3;
    field += on * r * r / d2;
    grad += on * (-2. * r * r * dv / (d2 * d2));
    if (k == 0) nuc = exp(-d2 / .02);                           /* un solo nucleo per colonia, nel lobo maggiore */
  }
  if (field < 1.) discard;
  if (ign(gl_FragCoord.xy) > uOpacity) discard;
  float h = 1. - 1. / field;                                   /* 0 sul bordo, 1 al centro */
  vec3 n = normalize(vec3(-grad / (field * field * 2. * sqrt(h + .03)) * .9, 1.));
  float rim = pow(1. - n.z, 2.);
  vec3 L = normalize(vec3(-.45, .8, .5));
  vec3 col = mix(BIO * .14, DEEP * .34, h) * (.35 + .65 * (dot(n, L) * .5 + .5));
  col += mix(BIO, WHITE, .4) * rim * .7;
  col += BIO * nuc * .8 + mix(BIO, WHITE, .5) * nuc * nuc * 1.6;
  col *= exp(-vDist * .011);                                   /* il mezzo spegne ciò che è lontano */
  gl_FragColor = vec4(col, 1.);
}
`;

// ── plancton: punti additivi, deriva lenta ──
export const planktonVertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime; uniform float uScale; uniform float uOpacity;
varying float vB;
void main(){
  vec3 p = position;
  p += vec3(sin(uTime * .11 + aSeed.x * 40.), sin(uTime * .09 + aSeed.y * 40.), cos(uTime * .1 + aSeed.z * 40.)) * 3.;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float s = .12 + pow(aSeed.w, 5.) * .9;
  gl_PointSize = clamp(uScale * s / -mv.z, 1., 9.);
  float tw = .7 + .3 * sin(uTime * (.6 + aSeed.x) + aSeed.y * 30.);
  vB = (.16 + 2.4 * pow(aSeed.w, 9.)) * tw * exp(mv.z * .008) * uOpacity * smoothstep(3., 10., -mv.z);
}
`;
export const planktonFragment = /* glsl */ `
precision highp float;
varying float vB;
${PALETTE}
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .08, d);
  gl_FragColor = vec4(mix(BIO, WHITE, .3) * vB * a, 1.);
}
`;

// ── finale: le particelle nascono sulla membrana di ogni cellula, esplodono con l'organismo che si
// dilata, poi si ricompongono nel logo. uCells è lo stesso elenco di cellule dello shader dell'organismo:
// le particelle si staccano dalla forma che il visitatore ha scritto nell'editor, qualunque essa sia.
export const finaleVertex = ({ maxCells }) => /* glsl */ `
#define MAX_CELLS ${maxCells}
attribute vec3 aTarget;    /* posizione nel logo */
attribute vec4 aSeed;
uniform vec4 uCells[MAX_CELLS];
uniform int uCount;
uniform float uProg; uniform float uTime; uniform float uScale; uniform float uMotion; uniform float uFit; uniform float uGain;
varying float vB; varying float vMix;
vec3 flow(vec3 p, float t){
  return vec3(sin(p.y * .7 + t * .4) + cos(p.z * .5 - t * .3), sin(p.z * .6 + t * .35) + cos(p.x * .55 + t * .25), sin(p.x * .65 - t * .3) + cos(p.y * .6 + t * .2));
}
void main(){
  int ci = int(floor(aSeed.x * float(uCount) * .9999));
  vec4 c = uCells[ci];
  float z = aSeed.y * 2. - 1., a = aSeed.z * 6.2831, s = sqrt(max(0., 1. - z * z));
  vec3 dir = vec3(s * cos(a), z, s * sin(a));
  vec3 start = c.xyz + dir * c.w * (.92 + .16 * aSeed.w);

  /* tre tempi: le particelle affiorano sulla membrana (l'organismo diventa un disegno di luce),
     si staccano in un vortice lento attorno all'asse dello sguardo, poi cadono ognuna nel proprio punto del logo */
  float delay = fract(aSeed.x * 17.3 + aSeed.w * 5.1);
  float e = clamp((uProg - .06 - delay * .2) / .42, 0., 1.);       /* distacco */
  float b = clamp((uProg - .46 - delay * .2) / .34, 0., 1.);       /* ricomposizione */
  float ee = e * e * (3. - 2. * e);
  float far = aSeed.w * aSeed.w * aSeed.w;                         /* poche vanno lontano: nube densa, alone rado */
  vec3 burst = start + dir * ee * (.5 + 6.5 * far) + flow(start * .8 + aSeed.xyz * 3., uTime) * ee * .9 * uMotion;
  float bb = b * b * b * (b * (b * 6. - 15.) + 10.);
  float ang = ee * (1. - bb) * (1.1 + 1.3 * aSeed.y) * (.35 + .65 * uMotion);
  float ca = cos(ang), sa = sin(ang);
  burst.xy = mat2(ca, -sa, sa, ca) * burst.xy;
  vec3 tgt = vec3(aTarget.xy * uFit, aTarget.z);
  vec3 pos = mix(burst, tgt, bb);
  pos += flow(aTarget * 2. + aSeed.xyz * 9., uTime * 1.3) * .035 * bb * uMotion;   /* il logo respira */

  vec4 mv = modelViewMatrix * vec4(pos, 1.);
  gl_Position = projectionMatrix * mv;
  float size = (.03 + .045 * aSeed.w) * mix(1.2, 1., bb);
  gl_PointSize = clamp(uScale * size / -mv.z, 1.2, 9.);
  float tw = .75 + .25 * sin(uTime * (1.2 + aSeed.y * 2.) + aSeed.z * 40.);
  float flight = ee * (1. - bb);
  vB = smoothstep(0., .1, uProg - delay * .05) * tw * (.3 + .35 * flight + .6 * bb) * uGain;
  vMix = aSeed.w * .6 + .3 * bb;
}
`;
export const finaleFragment = /* glsl */ `
precision highp float;
varying float vB; varying float vMix;
${PALETTE}
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .05, d);
  gl_FragColor = vec4(mix(BIO, WHITE, vMix) * vB * a, 1.);
}
`;
