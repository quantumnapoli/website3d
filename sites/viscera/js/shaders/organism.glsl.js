// VISCERA — l'organismo: metaball in raymarching.
//
// Tecnica. Ogni cellula è una sfera (xyz, raggio) calcolata sulla CPU dall'albero delle divisioni
// (js/colony.js). Lo shader ne fa l'unione morbida (smin polinomiale cubico): quando una figlia si
// allontana dalla madre il ponte che le unisce si assottiglia e si stacca, cioè una mitosi.
// Lo sphere tracing parte dalla sfera di contenimento (i pixel fuori escono subito) e ha un numero di
// passi fissato dal livello di qualità.
//
// Materiale. Membrana traslucida: lo spessore si stima campionando la distanza un po' più avanti lungo
// il raggio (dove c'è poco materiale la membrana è chiara, dove ce n'è molto è scura e profonda).
// Bordo di Fresnel, riflesso bagnato, iridescenza a film sottile solo agli angoli radenti, micro-rilievo
// cellulare sulla normale. Nuclei e vasi non sono geometria: sono bagliori analitici (distanza del raggio
// dal centro del nucleo e dal segmento madre-figlia), attenuati dalla profondità dentro il corpo. I nuclei
// superano 1 in HDR: sono loro, e solo loro, a far scattare il bloom.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { HEAD } from './common.glsl.js';

export const organismFragment = ({ maxCells, steps }) => /* glsl */ `
precision highp float;
#define MAX_CELLS ${maxCells}
#define STEPS ${steps}
uniform vec4 uCells[MAX_CELLS];   /* xyz centro, w raggio */
uniform vec4 uLinks[MAX_CELLS];   /* xyz centro della cellula collegata, w forza del legame */
uniform int uCount;
uniform float uK;                 /* morbidezza dell'unione */
uniform float uTube;              /* ponti vascolari tra cellule (topologia ramificata) */
uniform float uTime;
uniform float uGlow;              /* emissione dei nuclei */
uniform float uIri;               /* iridescenza */
uniform float uInside;            /* 1 = camera dentro l'organismo */
uniform float uProx;              /* 1 = camera a contatto con la membrana */
uniform float uDissolve;          /* finale: 0 integro, 1 dissolto */
uniform float uAspect;
uniform float uPix;               /* ampiezza angolare di un pixel della passata */
uniform vec4 uTouch;              /* rigonfiamento verso il puntatore: xyz centro, w raggio */
uniform vec4 uRipple;             /* onda del contatto: xyz centro, w ampiezza */
uniform vec4 uBound;              /* sfera di contenimento */
varying vec2 vUv;
${HEAD}
${glsl.color}

float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k * (1. / 6.); }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0., 1.); return length(pa - ba * h) - r; }

float map(vec3 p){
  float d = 1e3;
  for (int i = 0; i < MAX_CELLS; i++){
    if (i >= uCount) break;
    vec4 c = uCells[i];
    d = smin(d, length(p - c.xyz) - c.w, uK);
  }
  if (uTube > .001){
    for (int i = 1; i < MAX_CELLS; i++){
      if (i >= uCount) break;
      vec4 c = uCells[i]; vec4 l = uLinks[i];
      d = smin(d, sdCapsule(p, c.xyz, l.xyz, .2 * uTube * l.w * min(c.w, 1.)), uK * .6);
    }
  }
  if (uTouch.w > .001) d = smin(d, length(p - uTouch.xyz) - uTouch.w, uK * 1.3);
  /* respiro della membrana: tre onde lente, ampiezza piccola rispetto al passo */
  d += .016 * sin(p.x * 4.1 + uTime * .9) * sin(p.y * 3.7 - uTime * .7) * sin(p.z * 4.3 + uTime * .6);
  /* onda che parte dal punto di contatto */
  float rl = length(p - uRipple.xyz);
  d += uRipple.w * sin(rl * 13. - uTime * 5.) * exp(-rl * 1.5);
  return d;
}

vec3 calcNormal(vec3 p){
  const vec2 e = vec2(1., -1.) * .012;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

/* distanza minima tra il raggio e un segmento; tRay è il punto del raggio più vicino, s la posizione sul segmento */
float raySegment(vec3 ro, vec3 rd, vec3 a, vec3 b, out float tRay, out float s){
  vec3 ab = b - a, ao = ro - a;
  float d1 = dot(ab, ab), d2 = dot(ab, rd), d3 = dot(ab, ao), d4 = dot(rd, ao);
  s = clamp((d3 - d2 * d4) / max(d1 - d2 * d2, 1e-5), 0., 1.);
  tRay = s * d2 - d4;
  return length(a + ab * s - ro - rd * tRay);
}

void main(){
  vec3 v = viewDir(vUv);
  /* il mezzo si calcola solo quando serve (camera a contatto o dentro): nell'hero non costa nulla */
  float through = max(uProx * .9, uInside);
  vec3 inner = through > 0. ? interior(v, uTime) : vec3(0.);
  if (uInside > .999){ gl_FragColor = vec4(inner, 400.); return; }
  vec3 ro = rayOrigin(), rd = worldDir(v);

  /* fondo: nero organico con un alone appena percettibile attorno all'organismo */
  vec2 q = (vUv - .5) * vec2(uAspect, 1.);
  vec3 bg = BLACK + BIO * .004 * exp(-dot(q, q) * 5.);
  vec3 col = bg;
  float tHit = 400.;

  vec3 oc = ro - uBound.xyz;
  float b = dot(oc, rd), h = b * b - (dot(oc, oc) - uBound.w * uBound.w);
  if (h > 0. && uDissolve < .999){
    h = sqrt(h);
    float t = max(-b - h, 0.), tMax = -b + h;
    bool hit = false;
    float graze = 1e3;                       /* quanto il raggio ha sfiorato la superficie (in pixel) */
    for (int i = 0; i < STEPS; i++){
      float d = map(ro + rd * t);
      if (d < .0012 * t + .0006){ hit = true; break; }
      graze = min(graze, d / max(t, 1e-3));
      t += d * .92;
      if (t > tMax) break;
    }
    if (hit){
      vec3 p = ro + rd * t;
      vec3 ns = calcNormal(p);
      /* micro-rilievo cellulare: gradiente di un rumore fine sommato alla normale */
      vec3 qn = p * 7.;
      float n0 = vnoise(qn);
      vec3 gr = vec3(vnoise(qn + vec3(.12, 0., 0.)), vnoise(qn + vec3(0., .12, 0.)), vnoise(qn + vec3(0., 0., .12))) - n0;
      vec3 n = normalize(ns - gr * .55);

      float ndv = max(dot(n, -rd), 0.);
      float fres = pow(1. - ndv, 3.);
      /* spessore: quanto corpo c'è subito dietro la superficie lungo lo sguardo (0 sottile, 1 pieno) */
      float th = clamp(-map(p + rd * .5) / .5, 0., 1.);
      vec3 L = normalize(vec3(-.45, .8, .5));
      float lam = dot(n, L);
      float wrap = .35 + .65 * (lam * .5 + .5);
      vec3 body = mix(BIO * .15, DEEP * .34, smoothstep(0., 1., th));
      col = body * wrap;
      col += DEEP * .45 * (1. - th);                                  /* trasmissione nei lembi sottili */
      col += mix(BIO, WHITE, .4) * fres * .8;                         /* la linea della membrana */
      /* film sottile: compare solo quando la superficie è quasi di taglio */
      vec3 film = thinFilm(ndv, 2.4 + 1.6 * vnoise(p * 1.3 + uTime * .04));
      col += film * pow(1. - ndv, 2.2) * .5 * uIri;
      vec3 hv = normalize(L - rd);
      float sp = max(dot(ns, hv), 0.);
      col += WHITE * (pow(sp, 220.) * .95 + pow(sp, 24.) * .05);      /* riflesso bagnato: piccolo e netto */

      /* nuclei e vasi: bagliori analitici visti attraverso la membrana */
      float glow = 0., core = 0., ves = 0.;
      for (int i = 0; i < MAX_CELLS; i++){
        if (i >= uCount) break;
        vec4 c = uCells[i];
        float tca = dot(c.xyz - ro, rd);
        vec3 pc = ro + rd * tca - c.xyz;
        float d2 = dot(pc, pc), rn = c.w * .34 + 1e-4;
        float deep = exp(-max(tca - t, 0.) * .5);
        float pres = smoothstep(.08, .5, c.w);
        glow += exp(-d2 / (rn * rn)) * deep * pres;
        core += exp(-d2 / (rn * rn * .16)) * deep * pres;
        if (i > 0){
          float ts, ss; vec4 l = uLinks[i];
          float ds = raySegment(ro, rd, c.xyz, l.xyz, ts, ss);
          /* vasi sottili, percorsi da un segnale che va dalla madre alla figlia */
          float sig = .45 + .55 * pow(.5 + .5 * sin(ss * 7. + uTime * 1.6 + float(i)), 3.);
          ves += exp(-ds * ds / .0014) * exp(-max(ts - t, 0.) * .6) * l.w * pres * sig;
        }
      }
      col += BIO * glow * uGlow * .9 + mix(BIO, WHITE, .55) * core * uGlow * 2.6;
      col += BIO * ves * (.22 + uGlow * .3);

      /* finale: erosione della superficie con un fronte luminoso */
      if (uDissolve > 0.){
        float nz = vnoise(p * 1.9 + 3.) * .7 + vnoise(p * 6.) * .3;
        float m = smoothstep(uDissolve * 1.25 - .22, uDissolve * 1.25, nz);
        col = mix(bg, col, m) + BIO * 5. * m * (1. - m);
      }
      tHit = t;
    } else {
      /* bordo morbido: i raggi che sfiorano la sagoma prendono una parte del colore del bordo */
      float a = 1. - smoothstep(0., uPix * 1.6, graze);
      col = mix(bg, mix(BIO, WHITE, .4) * .8 + thinFilm(0., 2.6) * .3 * uIri, a * (1. - uDissolve));
    }
  }
  /* a contatto con la membrana lo sguardo la attraversa: il corpo diventa il mezzo */
  col = mix(col, inner, through);
  gl_FragColor = vec4(col, tHit);
}
`;
