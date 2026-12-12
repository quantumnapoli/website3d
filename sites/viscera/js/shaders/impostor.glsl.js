// VISCERA — sfere "impostor": ogni atomo è un quadrato rivolto alla camera, ombreggiato come una sfera.
//
// Tecnica. Un solo draw call istanziato per migliaia di sfere: il vertex shader sposta i quattro vertici
// in spazio vista attorno al centro dell'istanza; il fragment ricostruisce la normale dalla posizione nel
// quadrato (z = sqrt(1 − x² − y²)), scarta ciò che cade fuori dal cerchio e scrive la profondità vera
// del punto sulla sfera (gl_FragDepth), così due sfere che si toccano si intersecano come solidi.
// La nebbia porta ogni sfera al colore del mezzo: quando è totale la scena coincide con lo sfondo.
import { PALETTE, INTERIOR } from './common.glsl.js';
import { glsl } from '../../_shared/engine/vol3/index.js';

export const impostorVertex = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aData;        /* raggio, tinta, tipo (0 filamento, 1 base, 2 reticolo, 3 molecola libera), seme */
uniform float uTime;
uniform float uSpin;
varying vec2 vQ; varying vec3 vC; varying float vR; varying vec4 vData; varying vec3 vW;
void main(){
  vec3 p = aPos;
  float kind = aData.z;
  /* l'elica ruota lentamente attorno al proprio asse */
  if (kind < 1.5){ float a = uSpin; float c = cos(a), s = sin(a); p.xy = mat2(c, -s, s, c) * p.xy; }
  /* agitazione termica: piccola per i legami, ampia per le molecole libere */
  float amp = kind > 2.5 ? .45 : .018;
  float sp = kind > 2.5 ? .35 : 1.;
  p += vec3(sin(uTime * 1.7 * sp + aData.w * 40.), sin(uTime * 1.3 * sp + aData.w * 71.), cos(uTime * 1.5 * sp + aData.w * 53.)) * amp;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vC = mv.xyz; vR = aData.x; vQ = position.xy; vData = aData; vW = p;
  mv.xy += position.xy * aData.x;
  gl_Position = projectionMatrix * mv;
}
`;

export const impostorFragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uFog;
uniform vec2 uProjZ;
uniform vec4 uZone;          /* zona del testo in uv: centro e semiassi */
uniform float uMask;         /* quanto la zona del testo va tenuta libera */
uniform vec2 uRes;
varying vec2 vQ; varying vec3 vC; varying float vR; varying vec4 vData; varying vec3 vW;
${glsl.hash}
${glsl.valueNoise}
${PALETTE}
${INTERIOR}
float ign(vec2 px){ return fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715)))); }
void main(){
  float r2 = dot(vQ, vQ);
  if (r2 > 1.) discard;
  vec3 n = vec3(vQ, sqrt(1. - r2));
  vec3 pv = vC + n * vR;
  float zv = pv.z;
  /* le sfere che arrivano addosso alla camera si dissolvono a retino invece di tagliarsi sul piano vicino */
  if (-zv < 1.1 && ign(gl_FragCoord.xy) > (-zv - .25) / .85) discard;
  gl_FragDepth = clamp((uProjZ.x * zv + uProjZ.y) / (-zv) * .5 + .5, 0., 1.);

  vec3 v = normalize(pv);
  vec3 L = normalize(vec3(-.45, .7, .55));
  float dif = max(dot(n, L), 0.);
  float fres = pow(1. - max(dot(n, -v), 0.), 3.);
  float kind = vData.z, tint = vData.y;
  vec3 col;
  if (kind < .5){
    /* filamento: perle scure e lucide, lette dal bordo chiaro come le membrane della scala precedente */
    col = DEEP * (.25 + 1.1 * dif) + mix(BIO, WHITE, .6) * fres * .85;
  } else if (kind < 1.5){
    /* basi: una metà luminosa, l'altra chiara e opaca */
    col = tint < .5 ? BIO * (.16 + .5 * dif) + BIO * .32 : WHITE * (.06 + .34 * dif);
    col += mix(BIO, WHITE, .5) * fres * .3;
  } else if (kind < 2.5){
    /* reticolo: nodi scuri; un fronte d'onda li accende a turno (i soli punti sopra 1) */
    col = DEEP * (.3 + .9 * dif) + mix(BIO, WHITE, .4) * fres * .5;
    float wave = pow(.5 + .5 * sin(vW.z * .42 + vW.x * .2 - uTime * 1.1), 40.);
    col += BIO * wave * 2.6;
  } else {
    col = mix(BIO, WHITE, .25) * (.22 + .4 * dif);
  }
  col += WHITE * pow(max(dot(n, normalize(L - v)), 0.), 80.) * .6;
  float fog = 1. - exp(zv * uFog);
  /* dietro il paragrafo e la tabella le sfere si sciolgono nel mezzo: il testo ha dietro solo citoplasma,
     il resto della scena resta acceso. Il riquadro ha i bordi sfumati, non si legge come una finestra */
  vec2 dz = abs(gl_FragCoord.xy / uRes - uZone.xy) / max(uZone.zw, vec2(1e-3));
  float mask = uMask * (1. - smoothstep(.58, .92, dz.x)) * (1. - smoothstep(.5, .8, dz.y));
  col = mix(col, interior(v, uTime), max(fog, mask));
  gl_FragColor = vec4(col, 1.);
}
`;
