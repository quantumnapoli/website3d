// VISCERA — particelle e organismi alla deriva (scala 05 e finale).
// Nessuna simulazione sulla CPU e nessuno stato sulla GPU: il moto di ogni particella è una funzione del
// tempo, del progresso e di un seme, calcolata nel vertex shader. Per questo lo scroll resta reversibile
// e una perdita di contesto non lascia nulla da ricostruire.
import { PALETTE } from './common.glsl.js';

// Zona dello schermo da tenere libera (testo o comandi attivi): la stessa maschera delle sfere molecolari.
const ZONE = /* glsl */ `
uniform vec4 uZone; uniform float uMask; uniform vec2 uRes;
float zoneMask(vec2 uv){
  vec2 dz = abs(uv - uZone.xy) / max(uZone.zw, vec2(1e-3));
  return uMask * (1. - smoothstep(.62, 1., dz.x)) * (1. - smoothstep(.55, .9, dz.y));
}
`;

// ── colonie alla deriva: un quadrato per organismo, il corpo è un campo di metaball 2D ──
// Stessa materia dell'organismo eroe, in versione economica: corpo traslucido che assorbe la luce in
// proporzione allo spessore, linea di Fresnel sul bordo, un accenno di film sottile, un nucleo per lobo.
// Ogni colonia ha la sua messa a fuoco: il piano nitido è quello dell'organismo (uFocus), ciò che sta molto
// più vicino o molto più lontano si allarga e si ammorbidisce (cerchio di confusione in unità di mondo),
// fino a diventare una macchia grande e tenue in primo piano. Il mezzo dissolve ciò che è lontano.
export const drifterVertex = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aData;      /* dimensione, seme, velocità, fase */
uniform float uTime; uniform float uFocus; uniform float uBlur;
varying vec2 vQ; varying vec4 vData; varying vec2 vOpt;     /* sfocatura in raggi del corpo, trasmittanza del mezzo */
void main(){
  vec3 p = aPos;
  float sp = aData.z, ph = aData.w * 6.2831;
  p += vec3(sin(uTime * sp + ph), cos(uTime * sp * .8 + ph * 2.), sin(uTime * sp * .6 + ph * 3.)) * 2.4;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float d = max(-mv.z, .01);
  float coc = uBlur * max(abs(d - uFocus) / uFocus - .16, 0.);    /* attorno al piano a fuoco tutto è nitido */
  coc = min(coc, d < uFocus ? uBlur : uBlur * .3);
  float size = aData.x;
  /* il quadrato copre il corpo (che arriva a 0,8 del lato) più l'alone della sfocatura, niente di più */
  vQ = position.xy * (.8 + coc / size);
  vData = aData;
  /* a ridosso della camera una colonia coprirebbe tutto il quadro: svanisce prima (e non costa nulla) */
  float near = smoothstep(9., 19., d);
  vOpt = vec2(coc / size, exp(-max(d - 26., 0.) * .0105) * near);
  mv.xy += position.xy * (size * .8 + coc);
  gl_Position = near > .001 ? projectionMatrix * mv : vec4(2., 2., 2., 1.);
}
`;

export const drifterFragment = /* glsl */ `
precision highp float;
uniform float uTime; uniform float uOpacity;
varying vec2 vQ; varying vec4 vData; varying vec2 vOpt;
${PALETTE}
${ZONE}
const vec3 SIGMA = vec3(.95, .2, .55);
void main(){
  vec2 q = vQ * 1.25;
  float size = vData.x, seed = vData.y;
  float bq = vOpt.x * 1.25;                                    /* raggio di sfocatura nelle unità del corpo */
  float reach = .96 + bq;                                      /* oltre non c'è né corpo né alone */
  if (dot(q, q) > reach * reach) discard;
  float a0 = seed * 6.2831 + uTime * (.05 + .1 * fract(seed * 7.));
  float lobes = 1. + floor(min(size * .5, 3.) + fract(seed * 13.) * 2.7);
  float single = step(lobes, 1.5);
  float nw = .016 + bq * bq * .6;
  float field = 0., nuc = 0.; vec2 grad = vec2(0.);
  for (int k = 0; k < 6; k++){
    float fk = float(k);
    if (fk >= lobes) break;
    /* i lobi stanno entro un cerchio: il corpo non esce mai dal quadrato che lo disegna */
    float off = k == 0 ? .08 * (1. - single) : .2 + .24 * fract(seed * (3. + fk * 1.7));
    float ak = a0 + fk * 2.4 + .35 * sin(a0 * .7 + fk * 1.3);
    vec2 c = off * vec2(cos(ak), sin(ak));
    float r = mix(.42 - .04 * fk, .78, single);
    vec2 dv = q - c; float d2 = dot(dv, dv) + 1e-3;
    field += r * r / d2;
    grad += -2. * r * r * dv / (d2 * d2);
    nuc += exp(-d2 / (nw * (1. + 2. * single))) * .016 / nw * (1. - .12 * fk);
  }
  float R0 = mix(.4, .78, single);
  float sd = R0 * (inversesqrt(max(field, 1e-4)) - 1.);        /* distanza dal bordo: negativa dentro */
  float w = max(bq, fwidth(sd) * .8 + 1e-4);
  float cov = 1. - smoothstep(-w, w, sd);
  float k = cov * vOpt.y * uOpacity * (1. - zoneMask(gl_FragCoord.xy / uRes));
  if (k < .002) discard;

  float nz = sqrt(clamp(1. - 1. / field, 0., 1.));             /* 0 sul bordo, 1 dove il corpo è più spesso */
  vec2 nxy = -normalize(grad + 1e-6) * sqrt(1. - nz * nz);
  float lit = .5 + .5 * dot(nxy, vec2(-.35, .94));             /* la luce scende dall'alto, come i fasci nell'acqua */
  vec3 T = exp(-SIGMA * nz * 2.3);                             /* quanto del fondo attraversa il corpo */
  float F = pow(1. - nz, 3.);
  vec3 col = DEEP * (.3 + .6 * lit) * (1. - T.g) * 1.7;
  col += mix(BIO, WHITE, .35) * F * (.2 + .8 * lit) * .5;
  vec3 film = .5 + .5 * cos(6.2831 * (nz * 1.4 + seed * 3. + vec3(0., .33, .67)));
  col += film * pow(1. - nz, 2.) * nz * .16;
  col += (BIO * nuc * .5 + mix(BIO, WHITE, .5) * nuc * nuc * 1.3) * T.g;
  float alpha = 1. - dot(T, vec3(.3333)) * .9;

  /* fuori fuoco: i dettagli si perdono, restano una macchia tenue e il chiarore del nucleo */
  float soft = smoothstep(.03, .7, bq);
  float e = 1. / (1. + bq * bq * 1.5);
  vec3 haze = (DEEP * .5 + BIO * .008 + BIO * nuc * .07) * e;
  col = mix(col, haze, soft);
  alpha = mix(alpha, .55 * e, soft);
  gl_FragColor = vec4(col * k, alpha * k);                     /* alfa premoltiplicata */
}
`;

// ── plancton in sospensione: punti additivi trascinati dalla corrente dominante ──
// Ogni punto scende lungo la corrente e rientra da capo (il rientro avviene a luminosità zero). Come le
// colonie ha un cerchio di confusione: lontano dal piano a fuoco diventa un disco largo e pallido.
export const CURRENT = /* glsl */ `const vec3 CURRENT = vec3(.857, -.2, .475);`;
export const planktonVertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime; uniform float uScale; uniform float uOpacity; uniform float uFocus; uniform float uMaxSize;
varying float vB; varying float vSoft;
${CURRENT}
${ZONE}
void main(){
  vec3 p = position;
  float s = fract(aSeed.x + uTime * (.012 + .012 * aSeed.y));
  p += CURRENT * (s - .5) * 70.;
  p += vec3(sin(uTime * .11 + aSeed.x * 40.), sin(uTime * .09 + aSeed.y * 40.), cos(uTime * .1 + aSeed.z * 40.)) * 2.;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float d = max(-mv.z, .01);
  float base = min(uScale * (.07 + pow(aSeed.w, 5.) * .5) / d, 6.);
  float coc = min(uScale * .1 * abs(1. / d - 1. / uFocus), uMaxSize);
  float size = clamp(base + coc, 1., uMaxSize);
  gl_PointSize = size;
  vSoft = clamp(coc / max(base, 1.) * .35, 0., 1.);
  float tw = .7 + .3 * sin(uTime * (.6 + aSeed.x) + aSeed.y * 30.);
  float spread = pow((base * base + 1.) / (size * size + 1.), .78);    /* la luce si spalma sul disco */
  float life = smoothstep(0., .12, s) * smoothstep(1., .88, s);
  vec2 uv = gl_Position.xy / gl_Position.w * .5 + .5;
  vB = (.1 + 1.3 * pow(aSeed.w, 9.)) * tw * spread * exp(-d * .008) * uOpacity * life
     * smoothstep(1.5, 5., d) * (1. - .9 * zoneMask(uv));
}
`;
export const planktonFragment = /* glsl */ `
precision highp float;
varying float vB; varying float vSoft;
${PALETTE}
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, mix(.08, .4, vSoft), d);
  a *= 1. + vSoft * .5 * smoothstep(.2, .46, d);               /* il disco fuori fuoco è più chiaro sul bordo */
  gl_FragColor = vec4(mix(BIO, WHITE, .3) * vB * a, 1.);
}
`;

// ── correnti: scie di plancton che seguono linee di flusso ──
// Ogni corrente è una curva lunga e ondulata; le sue particelle la percorrono (la posizione è funzione del
// tempo, del seme e dei parametri della curva) e ciascuna è disegnata come un tratto teso tra dove si trova
// e dove era poco prima: è il tratto a rendere leggibile la direzione dell'acqua.
export const streamVertex = /* glsl */ `
attribute vec3 aO;         /* punto di passaggio della corrente */
attribute vec4 aD;         /* direzione, fase della corrente */
attribute vec4 aS;         /* fase lungo la corrente, raggio, angolo, seme */
attribute vec4 aP;         /* lunghezza, frequenza, ampiezza, velocità */
uniform float uTime; uniform float uScale; uniform float uOpacity; uniform float uMotion;
varying vec2 vQ; varying float vB;
${ZONE}
void main(){
  vec3 D = aD.xyz;
  vec3 n1 = normalize(cross(D, vec3(0., 1., 0.)));
  vec3 n2 = cross(D, n1);
  float L = aP.x;
  float s = fract(aS.x + uTime * aP.w * uMotion / L);
  float u = (s - .5) * L;
  float len = (.5 + 1.2 * aS.w) * (.5 + .5 * uMotion);
  vec3 off = (n1 * cos(aS.z) + n2 * sin(aS.z)) * aS.y;
#define CURVE(u) (aO + D * (u) + n1 * (sin((u) * aP.y + aD.w) * aP.z) + n2 * (cos((u) * aP.y * .63 + aD.w * 1.7) * aP.z * .6) + off * (1. + .4 * sin((u) * .09 + aD.w * 3.)))
  vec4 ch = projectionMatrix * modelViewMatrix * vec4(CURVE(u), 1.);
  vec4 ct = projectionMatrix * modelViewMatrix * vec4(CURVE(u - len), 1.);
  float d = ch.w;
  if (d < 1. || ct.w < 1.){ gl_Position = vec4(2., 2., 2., 1.); vB = 0.; vQ = vec2(0.); return; }
  vec2 a = ch.xy / ch.w, b = ct.xy / ct.w;
  vec2 dir = (a - b) * uRes;
  float l = length(dir);
  dir = l > 1e-3 ? dir / l : vec2(1., 0.);
  vec2 nrm = vec2(-dir.y, dir.x);
  float wpx = clamp(uScale * .06 / d, 1.2, 5.);
  float h = position.x * .5 + .5;
  vec4 c = mix(ct, ch, h);
  c.xy += (nrm * position.y + dir * position.x) * wpx / uRes * 2. * c.w;
  gl_Position = c;
  vQ = position.xy;
  float ends = smoothstep(0., .08, s) * smoothstep(1., .92, s);
  float clump = .35 + .65 * pow(.5 + .5 * sin(aS.x * 37. + aD.w * 9.), 2.);
  float thin = min(1., uScale * .06 / d / 1.2);                /* sotto il pixel il tratto perde luce, non larghezza */
  vB = (.07 + .38 * aS.w * aS.w) * clump * ends * thin * exp(-d * .0075) * smoothstep(8., 22., d)
     * uOpacity * (1. - .9 * zoneMask(a * .5 + .5));
}
`;
export const streamFragment = /* glsl */ `
precision highp float;
varying vec2 vQ; varying float vB;
${PALETTE}
void main(){
  float across = 1. - vQ.y * vQ.y;
  float along = smoothstep(-1., .7, vQ.x) * smoothstep(1., .75, vQ.x);
  gl_FragColor = vec4(mix(BIO, WHITE, .25 + .3 * along) * vB * across * along, 1.);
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
