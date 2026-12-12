// VISCERA — scala 03, tessuti sintetici: un tunnel organico in raymarching.
//
// Tecnica. Il tessuto è un giroide (superficie minima a tripla periodicità): |sin·cos| − spessore dà lamine
// porose. Tre operazioni morbide lo trasformano in un tunnel: unione con la parete esterna (le trabecole
// escono dal muro), sottrazione di un corridoio attorno al percorso della camera (lo stesso percorso sta
// in JS: la camera non può toccare le pareti), unione col fondo, che è la membrana della scala successiva.
// Il giroide non è una distanza esatta: il passo è ridotto a 0.62.
// Luce. Una torcia sulla camera, un chiarore più avanti nel percorso, traslucenza dove la lamina è
// sottile, e gli impulsi: vene (un secondo giroide più fitto) percorse da fronti di luce lungo z, sopra 1 in HDR.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { HEAD } from './common.glsl.js';
import { SKIN } from './skin.glsl.js';
import { TUNNEL_PATH } from '../direction.js';

export const tunnelFragment = ({ steps, cap }) => /* glsl */ `
precision highp float;
#define STEPS ${steps}
#define CAP ${cap.toFixed(1)}
uniform float uTime;
uniform float uFog;      /* 1 = immersi nel mezzo (raccordo con la scala precedente) */
uniform float uPulse;    /* intensità degli impulsi */
uniform vec4 uZone;      /* zona del testo in uv: centro e semiassi */
uniform float uMask;     /* quanto gli impulsi si spengono dietro il testo */
varying vec2 vUv;
${HEAD}
${glsl.color}
${SKIN}
${TUNNEL_PATH}

float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k * (1. / 6.); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float gyroid(vec3 p){ return dot(sin(p), cos(p.zxy)); }

float capDist(vec3 p){ return CAP - p.z + .22 * sin(p.x * .9) * sin(p.y * .8); }

float map(vec3 p){
  float len = length(p.xy - path(p.z));
  float g = abs(gyroid(p * 1.22)) / 1.22 - .1 - .035 * sin(p.z * .7 + uTime * .5);
  float d = smin(g, 3. - len, .55);          /* lamine fuse alla parete esterna */
  d = smax(d, .86 - len, .4);                /* corridoio libero attorno al percorso */
  return smin(d, capDist(p), .5);            /* il fondo */
}

vec3 calcNormal(vec3 p){
  const vec2 e = vec2(1., -1.) * .015;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

void main(){
  vec3 v = viewDir(vUv);
  vec3 fogCol = interior(v, uTime);
  if (uFog > .999){ gl_FragColor = vec4(fogCol, 400.); return; }
  vec3 ro = rayOrigin(), rd = worldDir(v);
  float t = .05; bool hit = false;
  for (int i = 0; i < STEPS; i++){
    float d = map(ro + rd * t);
    if (d < .002 * t + .001){ hit = true; break; }
    t += d * .62;
    if (t > 17.) break;
  }
  vec3 col = fogCol;
  if (hit){
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    float onCap = smoothstep(.35, .05, capDist(p));
    float ndv = max(dot(n, -rd), 0.);
    float fres = pow(1. - ndv, 3.);
    /* traslucenza: se a poca distanza dentro la superficie si è già fuori, la lamina è sottile */
    float thin = smoothstep(-.22, .12, map(p - n * .3));
    vec3 base = mix(DEEP * .5, BIO * .13, thin);
    float torch = ndv / (1. + t * t * .045);
    vec3 lp = vec3(path(ro.z + 7.), ro.z + 7.);
    vec3 l2 = lp - p; float dl = length(l2); l2 /= dl;
    float ahead = max(dot(n, l2), 0.) / (1. + dl * dl * .03);
    col = base * (.06 + 1.1 * torch + 1.4 * ahead);
    col += mix(BIO, WHITE, .3) * fres * .22;
    col += mix(BIO, WHITE, .45) * pow(max(dot(n, normalize(l2 - rd)), 0.), 120.) * .3 / (1. + dl * .15);
    /* vene e impulsi */
    float g2 = gyroid(p * 3.3 + 1.7);
    float vein = smoothstep(.3, 0., abs(g2));
    float pulse = pow(.5 + .5 * sin(p.z * 1.05 - uTime * 2.4), 12.) + .5 * pow(.5 + .5 * sin(p.z * .37 - uTime * 1.2 + 2.), 20.);
    /* dietro il blocco di testo l'impulso passa in sordina: una riga non deve sparire sotto un fronte di luce */
    vec2 dz = abs(vUv - uZone.xy) / max(uZone.zw, vec2(1e-3));
    float quiet = 1. - uMask * (1. - smoothstep(.62, 1., dz.x)) * (1. - smoothstep(.55, .9, dz.y));
    col += BIO * vein * (.035 + pulse * 2.6 * uPulse * quiet) * (1. - onCap);
    /* micro-rilievo: grana cellulare sulle pareti */
    col *= .8 + .4 * vnoise(p * 9.);
    if (onCap > 0.){
      float edge;
      vec3 sk = skin(p.xy, .62, vec3(rd.xy, -rd.z), uTime, 0., edge);
      col = mix(col, sk * (.35 + 1.3 * torch), onCap);
    }
  }
  float fog = 1. - exp(-t * (.09 + uFog * uFog * 9.));
  col = mix(col, fogCol * (1. + .7 * (1. - uFog) * smoothstep(.75, 1., -v.z)), hit ? fog : 1.);
  gl_FragColor = vec4(col, 400.);
}
`;
