// TEMPESTA — composizione a piena risoluzione e passata finale.
//
// Composizione: atmosfera analitica + disco del sole + stelle, poi la superficie, poi le nubi sopra tutto:
//   colore = nubi.rgb + nubi.a × (atmosfera × (1 − superficie.a) + superficie.rgb)
// Il target delle nubi è a risoluzione ridotta e porta lo sfasamento per pixel del raymarching: qui si legge
// dopo un filtro 3×3 che lo scioglie (skyFilterFrag). Infine il velo (polvere o pioggia fitta davanti
// alla camera), che porta tutto verso un colore solo.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { atmosphere } from './atmosphere.glsl.js';

/** Filtro 3×3 sul target del cielo, alla sua risoluzione: è la finestra su cui lo sfasamento per pixel del
 *  raymarching (piastrella 3×3, vedi jitter3 in sky.glsl.js) si annulla: ogni finestra contiene i nove
 *  sfasamenti una volta sola. Farlo qui costa un nono che farlo a piena risoluzione. */
export const skyFilterFrag = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uTexel;
void main(){
  vec4 s = vec4(0.);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += texture2D(tMap, vUv + vec2(float(i), float(j)) * uTexel);
  gl_FragColor = s * (1. / 9.);
}
`;

/**
 * Antialiasing dei bordi sul target della superficie, alla sua risoluzione (famiglia FXAA: Lottes, "Fast
 * Approximate Anti-Aliasing", algoritmo pubblico). Il campo d'altezza è reso a risoluzione ridotta e senza
 * campioni multipli: il profilo di un'onda vicina contro il mare lontano in luce è un bordo netto quasi
 * orizzontale, che ingrandito diventa una scala a gradini lunghi. Qui si trova il bordo dal contrasto di
 * luminanza, lo si segue nelle due direzioni fino a 27 texel e si sposta la lettura di una frazione di texel
 * in proporzione alla posizione lungo il gradino: la scala diventa una rampa continua. Dove non c'è bordo il
 * colore passa intatto (cinque letture). Lavora su rgba premoltiplicato, quindi ammorbidisce anche l'orizzonte.
 */
export const surfAAFrag = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uTexel;
const float AA_STEP[8] = float[8](1., 1.5, 2., 2., 2., 4., 6., 8.);
// luminanza percettiva di un colore HDR: compressa, così un riflesso del sole non acceca la ricerca
float lumaAt(vec2 uv){
  vec3 c = texture2D(tMap, uv).rgb;
  return sqrt(dot(c / (1. + c), vec3(.299, .587, .114)));
}
void main(){
  vec4 cM = texture2D(tMap, vUv);
  float lM = sqrt(dot(cM.rgb / (1. + cM.rgb), vec3(.299, .587, .114)));
  float lD = lumaAt(vUv - vec2(0., uTexel.y)), lU = lumaAt(vUv + vec2(0., uTexel.y));
  float lL = lumaAt(vUv - vec2(uTexel.x, 0.)), lR = lumaAt(vUv + vec2(uTexel.x, 0.));
  float lMin = min(lM, min(min(lD, lU), min(lL, lR))), lMax = max(lM, max(max(lD, lU), max(lL, lR)));
  float range = lMax - lMin;
  if (range < max(.012, lMax * .09)){ gl_FragColor = cM; return; }

  float lDL = lumaAt(vUv - uTexel), lUR = lumaAt(vUv + uTexel);
  float lUL = lumaAt(vUv + vec2(-uTexel.x, uTexel.y)), lDR = lumaAt(vUv + vec2(uTexel.x, -uTexel.y));
  float lDU = lD + lU, lLR = lL + lR;
  float lLC = lDL + lUL, lDC = lDL + lDR, lRC = lDR + lUR, lUC = lUR + lUL;
  float eH = abs(lLC - 2. * lL) + abs(lDU - 2. * lM) * 2. + abs(lRC - 2. * lR);
  float eV = abs(lUC - 2. * lU) + abs(lLR - 2. * lM) * 2. + abs(lDC - 2. * lD);
  bool horz = eH >= eV;                       // bordo orizzontale: il gradiente è verticale
  float l1 = horz ? lD : lL, l2 = horz ? lU : lR;
  float g1 = l1 - lM, g2 = l2 - lM;
  float gS = .25 * max(abs(g1), abs(g2));
  float stepLen = horz ? uTexel.y : uTexel.x;
  float lAvg;
  if (abs(g1) >= abs(g2)){ stepLen = -stepLen; lAvg = .5 * (l1 + lM); } else { lAvg = .5 * (l2 + lM); }

  // ci si mette a cavallo del bordo e lo si segue nei due versi finché la luminanza media cambia
  vec2 uv = vUv;
  if (horz) uv.y += stepLen * .5; else uv.x += stepLen * .5;
  vec2 off = horz ? vec2(uTexel.x, 0.) : vec2(0., uTexel.y);
  vec2 uv1 = uv - off, uv2 = uv + off;
  float e1 = lumaAt(uv1) - lAvg, e2 = lumaAt(uv2) - lAvg;
  bool r1 = abs(e1) >= gS, r2 = abs(e2) >= gS;
  for (int i = 0; i < 8; i++){
    if (r1 && r2) break;
    if (!r1){ uv1 -= off * AA_STEP[i]; e1 = lumaAt(uv1) - lAvg; r1 = abs(e1) >= gS; }
    if (!r2){ uv2 += off * AA_STEP[i]; e2 = lumaAt(uv2) - lAvg; r2 = abs(e2) >= gS; }
  }
  float d1 = horz ? vUv.x - uv1.x : vUv.y - uv1.y;
  float d2 = horz ? uv2.x - vUv.x : uv2.y - vUv.y;
  float pixOff = .5 - min(d1, d2) / (d1 + d2);
  bool good = (((d1 < d2) ? e1 : e2) < 0.) != (lM < lAvg);
  float shift = good ? pixOff : 0.;
  // pixel isolati (una cresta larga un texel): una frazione fissa, piccola, per non spegnere i riflessi
  float lAll = (2. * (lDU + lLR) + lLC + lRC) / 12.;
  float sp = clamp(abs(lAll - lM) / range, 0., 1.);
  sp = (3. - 2. * sp) * sp * sp;
  shift = max(shift, sp * sp * .35);
  vec2 fuv = vUv;
  if (horz) fuv.y += shift * stepLen; else fuv.x += shift * stepLen;
  gl_FragColor = texture2D(tMap, fuv);
}
`;

export const compositeFrag = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSky;
uniform sampler2D tSurf;
uniform vec3 uDiscCol;
uniform vec4 uVeil;       // rgb = colore del velo, a = quantità
uniform float uNight;
${glsl.hash}
${glsl.cameraRay}
${atmosphere}

// stelle: una griglia 3D sulla sfera delle direzioni; ogni cella ha, raramente, una stella al centro
float stars(vec3 rd){
  vec3 d = rd * 190.;
  vec3 id = floor(d), f = fract(d) - .5;
  float h = hash13(id);
  float m = step(.9965, h);
  return m * (1. - smoothstep(0., .36, length(f))) * (.4 + 9. * (h - .9965) / .0035);
}

void main(){
  vec3 rd = rayDir(vUv);
  vec4 sky = texture2D(tSky, vUv);   // già filtrato alla sua risoluzione (skyFilterFrag)
  vec4 srf = texture2D(tSurf, vUv);
  vec3 bg = atmosphere(rd);
  float mu = dot(rd, uDiscDir);
  bg += uDiscCol * smoothstep(.99988, .99996, mu);
  if (uNight > .01 && rd.y > 0.) bg += vec3(.8, .88, 1.) * stars(rd) * uNight * smoothstep(0., .12, rd.y);
  vec3 col = sky.rgb + sky.a * (bg * (1. - srf.a) + srf.rgb);
  col = mix(col, uVeil.rgb, uVeil.a);
  gl_FragColor = vec4(col, 1.);
}
`;

/** Passata finale: esposizione, vignettatura, tone mapping filmico, grana da pellicola. */
export const shade = /* glsl */ `
uniform float uExposure;
uniform float uGrain;
uniform float uGrainT;
uniform float uVignette;
uniform vec3 uGrade;      // dominante leggera nelle alte luci (calda nel finale)
vec3 shade(vec2 uv){
  vec3 c = scene(uv) * uExposure;
  vec2 q = (uv - .5) * vec2(min(uAspect, 1.6) / 1.6 + .35, 1.);
  c *= 1. - uVignette * smoothstep(.28, .95, length(q));
  c = tonemapACES(c * 1.55);
  c = mix(c, c * uGrade, smoothstep(.15, .9, luma(c)));
  c = toSRGB(c);
  float g = hash12(uv * uRes + uGrainT * 61.7) - .5;
  c += g * uGrain * (1. - .6 * luma(c));
  return c;
}
`;

/** Fulmini: ogni segmento è un nastro rivolto alla camera, largo in metri ma mai più sottile di un pixel e mezzo. */
export const boltVert = /* glsl */ `
attribute vec3 aA;
attribute vec3 aB;
attribute vec3 aP;        // x = lungo il segmento (0|1), y = lato (−1|1), z = luminosità del ramo
uniform vec2 uRes;
uniform float uWidth;     // larghezza del canale in metri
uniform float uFogK;
uniform float uBase;      // base delle nubi: sopra, il canale sparisce dentro la nube
varying float vSide;
varying float vI;
void main(){
  vec4 ca = projectionMatrix * viewMatrix * vec4(aA, 1.), cb = projectionMatrix * viewMatrix * vec4(aB, 1.);
  vec4 c = mix(ca, cb, aP.x);
  vec3 w = mix(aA, aB, aP.x);
  if (ca.w < 1. || cb.w < 1.){ gl_Position = vec4(2., 2., 2., 1.); vSide = 0.; vI = 0.; return; }
  vec2 dir = normalize((cb.xy / cb.w - ca.xy / ca.w) * uRes + 1e-5);
  vec2 nrm = vec2(-dir.y, dir.x);
  float px = max(uWidth * (.4 + .6 * aP.z) * projectionMatrix[1][1] * uRes.y * .5 / c.w, 1.5);
  c.xy += nrm * aP.y * px * 2. / uRes * c.w;
  gl_Position = c;
  vSide = aP.y;
  float dist = length(w - cameraPosition);
  vI = aP.z * exp(-dist * uFogK * .6) * (1. - smoothstep(uBase - 60., uBase + 520., w.y));
}
`;
export const boltFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uI;
varying float vSide;
varying float vI;
void main(){
  float core = exp(-vSide * vSide * 5.);
  gl_FragColor = vec4(uColor * (uI * vI * core), 1.);
}
`;

/**
 * Particelle (pioggia, spruzzi, sabbia): strisce istanziate che vivono solo sulla GPU. Ogni istanza ha una
 * posizione di partenza casuale in un volume; il vertex shader la sposta con la velocità accumulata e la
 * riavvolge attorno alla camera (mod), così il volume segue sempre lo sguardo senza aggiornare nulla dalla CPU.
 * La striscia è orientata lungo la velocità e lunga quanto il tratto percorso durante l'esposizione.
 */
export const streakVert = /* glsl */ `
attribute vec4 aSeed;
uniform vec3 uCam;
uniform vec3 uBox;
uniform vec3 uShift;      // spostamento accumulato (m)
uniform vec3 uVel;        // velocità (m/s)
uniform float uExpo;      // tempo di esposizione (s): lunghezza della striscia
uniform float uAmount;    // frazione di particelle visibili
uniform float uSway;      // turbolenza: oscillazione laterale
uniform float uTime;
uniform vec2 uRes;
uniform float uSize;      // spessore in metri
varying float vSide;
varying float vA;
void main(){
  vec3 start = aSeed.xyz * uBox + uShift * (.72 + .56 * aSeed.w);
  start.xz += uSway * vec2(sin(uTime * 1.3 + aSeed.w * 40.), cos(uTime * 1.1 + aSeed.x * 37.)) * 1.4;
  vec3 rel = mod(start - uCam, uBox) - .5 * uBox;
  vec3 a = uCam + rel;
  vec3 b = a - uVel * uExpo * (.7 + .6 * aSeed.w);
  vec4 ca = projectionMatrix * viewMatrix * vec4(a, 1.), cb = projectionMatrix * viewMatrix * vec4(b, 1.);
  float vis = step(fract(aSeed.w * 7.31 + aSeed.y * 3.17), uAmount);
  if (vis < .5 || ca.w < .3 || cb.w < .3){ gl_Position = vec4(2., 2., 2., 1.); vSide = 0.; vA = 0.; return; }
  vec4 c = mix(ca, cb, position.y);
  vec2 dir = normalize((cb.xy / cb.w - ca.xy / ca.w) * uRes + 1e-5);
  vec2 nrm = vec2(-dir.y, dir.x);
  float px = max(uSize * projectionMatrix[1][1] * uRes.y * .5 / c.w, 1.);
  c.xy += nrm * position.x * px * 2. / uRes * c.w;
  gl_Position = c;
  vSide = position.x;
  float dist = length(rel);
  float edge = .5 * min(uBox.x, uBox.z);
  // vicino alla camera le strisce svaniscono (niente righe enormi sullo schermo); in fondo al volume pure
  vA = smoothstep(3., 12., dist) * (1. - smoothstep(edge * .7, edge, dist)) * (.5 + .5 * aSeed.w);
}
`;
export const streakFrag = /* glsl */ `
uniform vec3 uColor;
varying float vSide;
varying float vA;
void main(){
  float core = 1. - vSide * vSide;
  gl_FragColor = vec4(uColor * (vA * core), 1.);
}
`;
