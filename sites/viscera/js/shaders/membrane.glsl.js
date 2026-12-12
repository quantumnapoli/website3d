// VISCERA — scala 04, materiali autorigeneranti: una membrana che si ferisce e si richiude.
//
// Tecnica. Il raggio di vista interseca il piano z = 0; il punto colpito indicizza la pelle cellulare
// (js/shaders/skin.glsl.js). Le ferite sono un piccolo elenco di cerchi (centro, istante di nascita,
// raggio) scritto dalla CPU: ognuna si apre in fretta, resta aperta un attimo, poi il suo raggio torna a
// zero. Dentro il foro si vede lo strato profondo, con un po' di parallasse; sul bordo corre un fronte
// luminoso (l'unica parte sopra 1 in HDR); dove la ferita è passata resta per qualche secondo tessuto
// nuovo, fatto di cellule più piccole e più chiare che poi maturano.
// Il disco ha un bordo: quando la camera arretra diventa un organismo tra gli altri nel campo largo.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { HEAD } from './common.glsl.js';
import { SKIN } from './skin.glsl.js';

export const WOUNDS = 12;
export const LIFE = 5.2;

export const membraneFragment = /* glsl */ `
precision highp float;
#define WOUNDS ${WOUNDS}
#define LIFE ${LIFE.toFixed(1)}
uniform vec4 uWounds[WOUNDS];   /* xy centro, z nascita, w raggio */
uniform float uTime;
uniform float uDisc;            /* raggio del disco */
varying vec2 vUv;
${HEAD}
${glsl.color}
${SKIN}

void main(){
  vec3 v = viewDir(vUv);
  vec3 ro = rayOrigin(), rd = worldDir(v);
  vec3 col = BLACK;
  if (rd.z < -1e-4){
    float t = -ro.z / rd.z;
    vec2 uv = ro.xy + rd.xy * t;
    float wob = vnoise(vec3(uv * 5.5, uTime * .3)) - .5;

    float hole = 0., rim = 0., fresh = 0.;
    for (int i = 0; i < WOUNDS; i++){
      vec4 w = uWounds[i];
      float age = uTime - w.z;
      if (w.w <= 0. || age < 0. || age > LIFE + 4.) continue;
      float open = smoothstep(0., .16, age), close = smoothstep(.8, LIFE, age);
      float r = w.w * open * (1. - close);
      float d = length(uv - w.xy) + wob * .16;
      hole = max(hole, smoothstep(r, r - .05, d));
      rim = max(rim, smoothstep(.055, 0., abs(d - r)) * open * (1. - smoothstep(LIFE - .5, LIFE, age)));
      fresh = max(fresh, smoothstep(w.w * 1.08, w.w * .75, d) * smoothstep(.3, 1.2, age) * (1. - smoothstep(LIFE + 1., LIFE + 4., age)));
    }

    float e1, e2;
    vec3 old = skin(uv, 2.1, rd, uTime, 0., e1);
    col = old;
    if (fresh > .001){
      vec3 young = skin(uv + 7.3, 5.2, rd, uTime, 1., e2);
      col = mix(old, young, fresh);
    }
    if (hole > .001){
      /* strato profondo: stessa pelle, più grande, scura, spostata dalla parallasse */
      float e3;
      vec3 deep = skin(uv + rd.xy * .5 + 3.1, 1.15, rd, uTime * .5, 0., e3) * .1 + DEEP * .05;
      col = mix(col, deep, hole);
    }
    col += (BIO * 1.45 + WHITE * .22) * rim * rim;
    /* luce radente dall'alto: profondità anche a camera ferma */
    col *= .8 + .35 * smoothstep(-3., 3., uv.y);
    /* bordo del disco */
    float rr = length(uv) + wob * .5;
    float inside = smoothstep(uDisc, uDisc - .7, rr);
    col = mix(BLACK, col + mix(BIO, WHITE, .4) * .6 * smoothstep(uDisc - 1.1, uDisc - .2, rr), inside);
  }
  gl_FragColor = vec4(col, 400.);
}
`;
