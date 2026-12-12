// STRATUM — shader della camera magmatica: la volta, il lago di lava e il monolite che si raffredda.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { BUMP, FOG_DEEP, HEAT } from './common.js';

const NOISE = `${glsl.hash}\n${glsl.valueNoise}\n${glsl.fbm}`;

export const DOME_VERT = /* glsl */ `
varying vec3 vPos; varying vec3 vN;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vPos = w.xyz;
  // normale verso l'interno della camera (ellissoide: gradiente della forma implicita, cambiato di segno)
  vN = -normalize(position / vec3(modelMatrix[0].x, modelMatrix[1].y, modelMatrix[2].z));
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/**
 * Volta: basalto colonnare visto da dentro (celle di Worley in pianta: nervature verticali sulle pareti, poligoni sul
 * soffitto). I giunti vicini al lago sono ancora incandescenti; la luce arriva dal basso, dal lago. Il foro è l'imbocco
 * del pozzo: lì i frammenti si scartano e si vede l'interno del tubo.
 */
export const DOME_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 4
${NOISE}
${glsl.worley}
${BUMP}
${FOG_DEEP}
${HEAT}
uniform float uTime; uniform float uCool; uniform float uLakeY; uniform vec3 uCenter; uniform vec3 uMouth; uniform vec3 uGlow; uniform vec3 uAmb;
varying vec3 vPos; varying vec3 vN;
void main(){
  vec3 p = vPos;
  if (p.y > uCenter.y && distance(p.xz, uMouth.xy) < uMouth.z) discard;
  vec3 N = normalize(vN);
  float nLow = fbm(p * .09);
  float nHi = fbm(p * .7 + 5.);
  vec2 w = worley(p.xz * .3 + (nLow - .5) * 1.2);
  float joint = 1. - smoothstep(0., .1, w.y - w.x);
  vec3 alb = vec3(.03, .028, .028) * (.45 + 1.1 * nLow) * (1. - .7 * joint);
  float relief = nLow * 2. + nHi * .35 - joint * .9;
  N = bumpNormal(p, N, relief, 1.4);
  // luce del lago: arriva dal basso e si perde salendo
  float h = max(p.y - uLakeY, 0.);
  float lakeK = (.3 + .7 * clamp(-N.y * .7 + .5, 0., 1.)) / (1. + h * h * .0016);
  vec3 col = alb * (uGlow * lakeK + uAmb);
  // giunti incandescenti: più larghi vicino al lago, si spengono con il raffreddamento
  float heatK = exp(-h * .085) * (1. - .82 * uCool);
  float vein = joint * smoothstep(.35, .7, fbm(p * .16 + vec3(0., uTime * .02, 0.))) * heatK;
  col += heatColor(vein * 1.1) * .8;
  col = applyFog(col, p);
  gl_FragColor = vec4(col, 1.);
}
`;

export const LAKE_VERT = /* glsl */ `
varying vec3 vPos;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/**
 * Lago di lava: zolle di crosta scura (celle di Worley deformate da un flusso lento) separate da fessure
 * incandescenti; zone ancora fuse dove un rumore largo supera la soglia. Con il raffreddamento le zone fuse si
 * chiudono e restano le fessure, sempre più deboli. Attorno al monolite il lago resta caldo più a lungo.
 */
export const LAKE_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 4
${NOISE}
${glsl.worley}
${FOG_DEEP}
${HEAT}
uniform float uTime; uniform float uCool; uniform vec3 uMono; uniform vec3 uGlow;
varying vec3 vPos;
void main(){
  vec3 p = vPos;
  vec2 q = p.xz * .13;
  vec2 flow = vec2(fbm(q * .7 + vec2(uTime * .012, 0.)), fbm(q * .7 + vec2(4.7, uTime * .01))) - .5;
  vec2 w = worley(q + flow * 1.1);
  float px = length(fwidth(q)) * 1.5;
  float crackW = mix(.11, .04, uCool);
  float crack = 1. - smoothstep(crackW * .25, crackW + px, w.y - w.x);
  float broad = fbm(p.xz * .04 + vec2(uTime * .006, 3.));
  float molten = smoothstep(.57 + .3 * uCool, .74 + .3 * uCool, broad);
  float dm = distance(p.xz, uMono.xz);
  float near = exp(-dm * dm * .004) * (1. - uCool);
  float pulse = .8 + .2 * sin(uTime * .7 + broad * 20.);
  float e = max(crack * mix(.9, .3, uCool), molten * (.6 + .3 * w.x)) * pulse;
  e = clamp(e + near * .3 * (.5 + w.x), 0., 1.2);
  // crosta: zolle scure, più chiare al centro, lucide dove riflettono il bagliore
  vec3 crust = vec3(.022, .019, .018) * (.6 + .9 * w.x) + uGlow * .012 * (1. - crack);
  vec3 col = crust + heatColor(e);
  col = applyFog(col, p);
  gl_FragColor = vec4(col, 1.);
}
`;

/**
 * Monolite. La stessa mesh è sia la massa irregolare sia il blocco geometrico con i tagli del marchio:
 *  - "position" è la forma finale (i nove pezzi del marchio, già separati dai tagli);
 *  - "aClosed" è la stessa forma con i tagli chiusi: un blocco pieno;
 *  - mapIrr() porta il blocco pieno in una massa tondeggiante e bitorzoluta (cubo → sfera + rumore radiale).
 * uShape porta dalla massa al blocco (dal basso verso l'alto, con un fronte irregolare), uOpen apre i tagli,
 * uSlip è lo scorrimento residuo del lato est lungo la faglia. La normale si ricalcola per differenze finite sulla
 * mappa, così la luce segue la forma in ogni istante.
 */
export const MONO_VERT = /* glsl */ `
#define FBM_OCTAVES 3
${NOISE}
attribute vec3 aClosed; attribute vec3 aInfo;
uniform float uShape; uniform float uOpen; uniform float uSlip; uniform vec3 uHalf;
varying vec3 vPos; varying vec3 vLocal; varying vec3 vN; varying vec3 vInfo; varying float vK;
vec3 mapIrr(vec3 q){
  vec3 hq = q / uHalf;
  float m = max(abs(hq.x), max(abs(hq.y), abs(hq.z)));
  float r = length(hq);
  vec3 b = mix(hq, hq * (m / max(r, 1e-4)), .82) * uHalf;
  b.xz *= 1.16 + .34 * smoothstep(.1, -1., hq.y);
  b.y = (b.y + uHalf.y) * .9 - uHalf.y - .5;
  vec3 dir = normalize(q + vec3(0., 1e-3, 0.));
  float n1 = fbm(q * .2 + 11.) - .5, n2 = fbm(q * .62 + 3.) - .5;
  return b + dir * (n1 * 5.2 + n2 * 1.5) * m;
}
float shapeK(vec3 q){
  float n = fbm(q * .2 + 3.);
  return smoothstep(0., .45, uShape - (.5 + .5 * q.y / uHalf.y) * .4 - n * .15);
}
vec3 mapAll(vec3 q){ return mix(mapIrr(q), q, shapeK(q)); }
void main(){
  vec3 q = aClosed;
  vec3 p0 = mapAll(q);
  vec3 t1 = normalize(cross(normal, abs(normal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
  vec3 t2 = cross(normal, t1);
  const float e = .12;
  vec3 n = normalize(cross(mapAll(q + t1 * e) - p0, mapAll(q + t2 * e) - p0));
  vec3 pl = p0 + (position - aClosed) * uOpen;
  pl.y += step(0., aInfo.y) * uSlip;
  vK = shapeK(q); vInfo = aInfo; vLocal = pl;
  vec4 w = modelMatrix * vec4(pl, 1.);
  vPos = w.xyz; vN = n;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/**
 * Superficie del monolite: la temperatura locale decide tutto. Caldo: lava viva con isole di crosta. Tiepido: crosta
 * nera e fessure incandescenti (creste di un fbm) che si assottigliano. Freddo: basalto nero, lucido sugli spigoli.
 * Le facce interne ai tagli (aInfo.x = 1) restano calde più a lungo e non si spengono del tutto: sono i tagli del
 * marchio che continuano a brillare.
 */
export const MONO_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 4
${NOISE}
${BUMP}
${FOG_DEEP}
${HEAT}
uniform float uCool; uniform float uTime; uniform vec3 uHalf; uniform vec3 uGlow; uniform vec3 uKeyDir; uniform vec3 uKeyCol; uniform vec3 uAmb; uniform float uEmber;
varying vec3 vPos; varying vec3 vLocal; varying vec3 vN; varying vec3 vInfo; varying float vK;
void main(){
  vec3 p = vLocal;
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vPos);
  float inner = vInfo.x;
  float hy = p.y / uHalf.y;
  float nLow = fbm(p * .35 + 2.);
  float nHi = fbm(p * 2.3 + 9.);
  float rid = 1. - abs(2. * fbm(p * .55 + (nLow - .5) * 1.4 + vec3(0., uTime * .01, 0.)) - 1.);
  // raffreddamento locale: la cima si spegne prima, la base (vicina al lago) resta calda più a lungo
  float cl = clamp(uCool * 1.35 - .3 * smoothstep(.3, -1., hy) - (nLow - .5) * .25, 0., 1.);
  // già all'inizio la massa ha una crosta scura a zolle: la lava viva sta nelle fessure e si ritira
  float th = mix(.5, 1.08, cl);
  float lava = smoothstep(th - .07, th + .07, rid + (nLow - .5) * .3);
  float e = lava * (.35 + .75 * smoothstep(th, 1., rid)) * (1. - .45 * cl);
  // tagli: l'interno resta incandescente e poi lascia un residuo
  float ci = clamp(uCool * 1.9 - .95, 0., 1.);
  float eInner = mix(.85, uEmber * (.55 + .45 * rid), ci) * (.85 + .15 * sin(uTime * .9 + p.x * 2.));
  e = mix(e, eInner, inner);
  // roccia: basalto nero con una grana fine e deboli striature orizzontali
  vec3 alb = vec3(.04, .04, .043) * (.82 + .36 * nLow);
  float relief = nLow * mix(1.3, .1, vK) + nHi * mix(.3, .02, vK) - lava * (1. - cl) * .3;
  N = bumpNormal(vPos, N, relief, 1.);
  float ndl = max(dot(N, uKeyDir), 0.);
  vec3 Hh = normalize(uKeyDir + V);
  float spec = pow(max(dot(N, Hh), 0.), 60.) * .35 + pow(max(dot(N, Hh), 0.), 6.) * .03;
  float fres = pow(1. - max(dot(N, V), 0.), 4.);
  // bagliore del lago: dal basso, e in controluce sui bordi
  vec3 lake = uGlow * (.18 + .5 * clamp(-N.y, 0., 1.) + .5 * fres) * mix(1., .35, smoothstep(-1., 1., hy));
  vec3 col = alb * (uKeyCol * ndl + uAmb + lake) + uKeyCol * spec * (.25 + .75 * cl) * (1. - inner) + lake * fres * .04;
  col *= 1. - .85 * lava * (1. - cl) * (1. - inner);
  col += heatColor(clamp(e, 0., 1.2));
  col = applyFog(col, vPos);
  gl_FragColor = vec4(col, 1.);
}
`;
