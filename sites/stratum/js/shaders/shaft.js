// STRATUM — shader del sottosuolo: il pozzo (un solo materiale che cambia con la profondità), le colonne di
// basalto e i cristalli istanziati, il pulviscolo, le scintille e le braci.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { GRAIN, STRATA, WAVES, BUMP, FOG_DEEP, LAMP, HEAT } from './common.js';
import { FRACTURE_GLSL } from '../world.js';

const NOISE = `${glsl.hash}\n${glsl.valueNoise}\n${glsl.fbm}`;

export const TUBE_VERT = /* glsl */ `
varying vec3 vPos; varying vec3 vNormal;
void main(){
  vPos = position; vNormal = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;

/**
 * Parete del pozzo. Un solo programma, cinque rocce: il peso di ogni zona è una funzione della quota del frammento
 * (con una fascia di transizione), e ogni ramo si valuta solo dove il suo peso non è nullo.
 *  1. sedimenti   stessa funzione degli strati della superficie: la parete continua quella del canyon;
 *  2. basalto     giunti colonnari: celle di Worley proiettate in pianta, quindi verticali sulla parete;
 *  3. geode       bande d'agata concentriche al centro della cavità e drusa che scintilla nel faro;
 *  4. faglie      la coordinata stratigrafica salta di una quantità fissa oltre ogni piano di faglia: gli strati
 *                 non combaciano più; lungo il piano c'è la roccia macinata, e passano le onde (WAVES);
 *  5. magma       basalto nero con vene incandescenti (creste di un fbm deformato) che aumentano con la profondità:
 *                 valori emissivi sopra 1, quindi è il bloom a farle brillare.
 * Luce: faro della macchina (LAMP), luce del cielo che entra dalla frattura (solo in alto), ambiente per zona.
 */
export const TUBE_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 4
${NOISE}
${GRAIN}
${glsl.worley}
${STRATA}
${WAVES}
${BUMP}
${FOG_DEEP}
${LAMP}
${HEAT}
${FRACTURE_GLSL}
uniform float uTime; uniform vec3 uAmb; uniform vec3 uSkyCol; uniform float uSky; uniform float uGap; uniform float uShift;
uniform vec3 uGeodeC; uniform vec3 uFaultP[3]; uniform vec4 uFaultN[3];
uniform vec4 uZones;   // confini tra le zone: sedimenti|basalto, basalto|geode, geode|faglie, faglie|magma
uniform float uFloor;
varying vec3 vPos; varying vec3 vNormal;

void main(){
  vec3 p = vPos;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - p);
  float y = p.y;
  float a1 = smoothstep(uZones.x - 2., uZones.x + 2., y);
  float a2 = smoothstep(uZones.y - 2., uZones.y + 2., y);
  float a3 = smoothstep(uZones.z - 2., uZones.z + 2., y);
  float a4 = smoothstep(uZones.w - 2., uZones.w + 2., y);
  float wSed = a1, wBas = (1. - a1) * a2, wGeo = (1. - a2) * a3, wFau = (1. - a3) * a4, wMag = 1. - a4;

  // grana: rumore quintico a banda limitata con gradiente analitico (px = unità di mondo coperte da un pixel).
  // La normale si piega per frammento con il gradiente; alle derivate di schermo (bumpNormal) restano solo le
  // strutture larghe di ogni zona: giunti del basalto, bande dell'agata, piani di faglia, vene.
  float px = length(fwidth(p));
  vec4 gLow = grain(p * .4, px * .4, 4, .8);
  vec4 gHi = grain(p * 2.6 + 3., px * 2.6, 6, .82);
  float nLow = gLow.x - .03, nHi = gHi.x;
  vec3 alb = vec3(0.), emi = vec3(0.);
  float relief = 0., spec = .03, gloss = 30., lamK = 0., hardK = 0.;

  if (wSed > .001){
    float hard, sp, lam;
    vec3 c = strataColor(strataS(p), hard, sp, lam);
    c *= .8 + .35 * nHi;
    // fondo del canyon: detrito scuro
    float floorK = smoothstep(uFloor - 3.5, uFloor - 1., y) * smoothstep(.45, .8, N.y);
    c = mix(c, vec3(.05, .046, .042) * (.5 + nLow), floorK);
    alb += c * wSed;
    lamK += strataLamD * wSed * (1. - floorK);
    hardK += strataHardD * wSed * (1. - floorK);
  }
  if (wBas > .001){
    vec2 w = worley(p.xz * .8);
    float joint = smoothstep(0., .1, w.y - w.x);
    vec3 c = vec3(.032, .031, .032) * (.55 + .8 * nLow) * (.3 + .7 * joint);
    alb += c * wBas; spec += .08 * wBas;
    relief -= (1. - joint) * .7 * wBas;
  }
  if (wGeo > .001){
    float d = distance(p, uGeodeC);
    float bands = sin(d * 5. + (nLow - .5) * 10.);
    // agata scura: fondo ardesia, chiazze di rame ossidato, sottili bande chiare
    vec3 c = mix(vec3(.012, .017, .018), vec3(.02, .1, .088), smoothstep(.45, .7, nLow));
    c = mix(c, vec3(.045, .047, .046), smoothstep(-.2, .6, bands) * .6);
    c = mix(c, vec3(.2, .19, .16), smoothstep(.92, 1., bands) * .7);
    alb += c * wGeo; spec += .09 * wGeo; gloss = mix(gloss, 24., wGeo);
    // parete levigata: qui la grana fine non fa rilievo (sotto il faro diventerebbe un pulviscolo di riflessi)
    relief += bands * .1 * wGeo;
  }
  if (wFau > .001){
    float sF = strataS(p) * .85, gouge = 0.;
    for (int i = 0; i < 3; i++){
      float dd = dot(p - uFaultP[i], uFaultN[i].xyz);
      sF += uFaultN[i].w * step(0., dd);
      gouge = max(gouge, 1. - smoothstep(.02, .22, abs(dd)));
    }
    float hard, sp, lam;
    vec3 c = strataColor(sF, hard, sp, lam);
    c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))), .45) * vec3(.52, .54, .58);
    c *= .8 + .35 * nHi;
    c = mix(c, vec3(.012), gouge * .9);
    c += vec3(.4, .38, .33) * smoothstep(.86, 1., gouge) * .35;
    alb += c * wFau; spec += (.05 + .25 * gouge) * wFau;
    relief -= gouge * .9 * wFau;
    lamK += strataLamD * wFau * (1. - gouge);
    hardK += strataHardD * wFau * (1. - gouge);
    emi += seismicStrata(p) * wFau;
  }
  if (wMag > .001){
    // vene: le fessure tra celle di Worley 3D (una rete, non chiazze), accese solo dove un rumore largo lo consente;
    // scendendo la rete si infittisce e si allarga
    float depthK = 1. - smoothstep(uZones.w - 40., uZones.w + 4., y);
    vec3 q = p * vec3(.34, .2, .34) + (nLow - .5) * .9;
    vec2 w = worley(q);
    float gate = smoothstep(.62 - .34 * depthK, .78 - .3 * depthK, fbm(p * .11 + vec3(0., uTime * .008, 0.)));
    float wv = .05 + .09 * depthK;
    float vein = (1. - smoothstep(wv * .3, wv, w.y - w.x)) * gate;
    float halo = (1. - smoothstep(wv, wv * 4., w.y - w.x)) * gate;
    float pulse = .8 + .2 * sin(uTime * .8 + nLow * 14.);
    vec3 c = vec3(.021, .019, .018) * (.5 + nLow) * (.55 + .45 * smoothstep(0., .3, w.y - w.x));
    alb += c * wMag; spec += .1 * wMag;
    relief -= vein * .6 * wMag;
    emi += heatColor(clamp(vein * (.75 + .3 * depthK) * pulse + halo * .16, 0., 1.1)) * wMag;
  }

  // forme larghe + grana fine (spenta nella geode), poi le strutture di zona, poi laminazioni e smusso degli strati
  N = tiltNormal(N, gLow.yzw * (.4 * .5) + gHi.yzw * (2.6 * .2 * (1. - wGeo)), 1.7);
  N = bumpNormal(p, N, relief, 1.7);
  strataLamD = lamK; strataHardD = hardK;
  // il faro arriva radente sulle pareti: basta una piega minima perché le laminazioni si leggano
  N = strataNormal(N, .09, .45);
  vec3 L; float att;
  vec3 light = lampLight(p, N, L, att);
  // luce del cielo: entra dalla frattura e illumina il fondo del canyon in una striscia, poi si perde nel pozzo
  float under = exp(-pow((p.x - fractureX(p.z) - uShift) / (uGap * .5 + .8), 2.));
  float skyK = uSky * mix(under, 1., 1. - smoothstep(uFloor - 14., uFloor - 2., y)) * exp(min(y - uFloor, 0.) * .045);
  light += uSkyCol * skyK * (.35 + .65 * max(N.y, 0.));
  light += uAmb * (.6 + .4 * nLow);
  vec3 col = alb * light;
  vec3 Hh = normalize(L + V);
  col += uLampCol * att * pow(max(dot(N, Hh), 0.), gloss) * spec;
  col += emi;
  col = applyFog(col, p);
  gl_FragColor = vec4(col, 1.);
}
`;

/** Colonne di basalto (istanze): prismi esagonali. La normale viene dalle derivate, quindi le facce restano piane. */
export const COLUMN_VERT = /* glsl */ `
attribute float aRnd;
varying vec3 vPos; varying vec3 vLocal; varying float vRnd;
void main(){
  vLocal = position; vRnd = aRnd;
  vec4 w = instanceMatrix * vec4(position, 1.);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const COLUMN_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 3
${NOISE}
${BUMP}
${FOG_DEEP}
${LAMP}
uniform vec3 uAmb; uniform vec3 uSkyCol; uniform float uSky;
varying vec3 vPos; varying vec3 vLocal; varying float vRnd;
void main(){
  vec3 N = normalize(cross(dFdx(vPos), dFdy(vPos)));
  vec3 V = normalize(cameraPosition - vPos);
  if (dot(N, V) < 0.) N = -N;
  float top = smoothstep(.5, .9, N.y);
  float n = fbm(vPos * vec3(1.5, .3, 1.5) + vRnd * 23.);
  // distanza esagonale dal centro della colonna: gli spigoli consumati sono più chiari
  vec2 h = vLocal.xz;
  float hd = max(abs(h.x), max(abs(h.x * .5 + h.y * .866), abs(h.x * .5 - h.y * .866)));
  float edge = smoothstep(.72, .86, hd);
  vec3 alb = mix(vec3(.036, .035, .036) * (.5 + n), vec3(.046, .045, .044) * (.7 + .6 * n), top) * (.75 + .5 * vRnd);
  // testa della colonna: più scura al centro, spigolo consumato più chiaro, una crepa che la attraversa
  float crk = 1. - smoothstep(0., .035, abs(h.x * cos(vRnd * 40.) + h.y * sin(vRnd * 40.) + (n - .5) * .5));
  alb *= mix(1., (.62 + .5 * hd * hd + .7 * edge) * (1. - .5 * crk), top);
  // fratture orizzontali sui fianchi
  float cr = 1. - smoothstep(0., .03, abs(fract(vPos.y * .31 + vRnd * 9.) - .5));
  alb *= 1. - .6 * cr * (1. - top);
  N = bumpNormal(vPos, N, n, mix(.7, .25, top));
  vec3 L; float att;
  vec3 light = lampLight(vPos, N, L, att);
  light += uSkyCol * uSky * .5 * max(N.y, 0.) + uAmb;
  vec3 col = alb * light;
  col += uLampCol * att * pow(max(dot(N, normalize(L + V)), 0.), 36.) * (.05 + .04 * top);
  col = applyFog(col, vPos);
  gl_FragColor = vec4(col, 1.);
}
`;

/**
 * Cristalli (istanze): prisma esagonale con punta. Sono opachi, la trasparenza è finta:
 *  - spigoli: le sei coste del prisma e il collare della punta prendono la luce (dall'angolo in coordinate locali);
 *  - "rifrazione": il raggio di vista rifratto dalla normale pesca in un ambiente procedurale (bande di rumore)
 *    che dipende anche dalla posizione dentro il cristallo: veli e inclusioni che scorrono al muoversi della
 *    macchina; tre indici diversi per rosso, verde e blu scompongono i bordi delle bande come in un prisma;
 *  - riflesso di Fresnel e speculare stretto del faro: sopra 1 in HDR, è il bloom a farli brillare.
 * La luce ricevuta è limitata: un cristallo accanto all'obiettivo non deve accecare.
 * aTint sceglie il minerale: quarzo fumé (lattiginoso alla base, limpido in punta) oppure rame ossidato.
 */
export const CRYSTAL_VERT = /* glsl */ `
attribute vec2 aTint;
varying vec3 vPos; varying vec3 vLocal; varying vec2 vTint;
void main(){
  vLocal = position; vTint = aTint;
  vec4 w = instanceMatrix * vec4(position, 1.);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const CRYSTAL_FRAG = /* glsl */ `
precision highp float;
${NOISE}
${FOG_DEEP}
${LAMP}
uniform vec3 uAmb;
varying vec3 vPos; varying vec3 vLocal; varying vec2 vTint;
float envBands(vec3 d, float seed){
  float n = vnoise(d * 2.6 + seed * 17.);
  return smoothstep(.42, .6, n) * (1. - smoothstep(.72, .8, n));
}
void main(){
  vec3 N = normalize(cross(dFdx(vPos), dFdy(vPos)));
  vec3 V = normalize(cameraPosition - vPos);
  if (dot(N, V) < 0.) N = -N;
  float ndv = max(dot(N, V), 0.);
  float fres = pow(1. - ndv, 3.);
  vec3 L; float att;
  vec3 diff = lampLight(vPos, N, L, att);
  float la = min(att, 1.4);
  vec3 body = mix(vec3(.4, .41, .44), vec3(.03, .33, .28), vTint.x);
  float h = vLocal.y;
  float clear = smoothstep(.1, 1.25, h);
  // spigoli
  float fa = fract(atan(vLocal.z, vLocal.x) / 1.0471976);
  float ridge = 1. - smoothstep(0., .06, min(fa, 1. - fa));
  float collar = 1. - smoothstep(0., .035, abs(h - 1.));
  float edge = max(ridge, collar * .7);
  // interno
  vec3 q = vLocal * vec3(1.3, .55, 1.3) + vTint.y * 31.;
  vec3 refr = vec3(
    envBands(refract(-V, N, .69) + q * .35, vTint.y),
    envBands(refract(-V, N, .665) + q * .35, vTint.y),
    envBands(refract(-V, N, .64) + q * .35, vTint.y));
  float veil = smoothstep(.5, .9, vnoise(q * 1.7));
  vec3 col = body * min(diff, vec3(1.2)) * mix(.2, .045, clear);
  col += refr * body * la * (.5 + 1.5 * clear);
  col += body * la * .22 * veil * (1. - .6 * clear);
  col += body * uAmb * 1.5;
  float sp = pow(max(dot(N, normalize(L + V)), 0.), 120.);
  col += vec3(1., .98, .94) * la * (sp * 2.6 + edge * (.3 + .9 * fres) + fres * .22 * envBands(reflect(-V, N) + q * .2, vTint.y + .3));
  col = applyFog(col, vPos);
  gl_FragColor = vec4(col, 1.);
}
`;

/**
 * Particelle del sottosuolo: un solo shader per pulviscolo (visibile solo nel fascio del faro), scintille della
 * geode (intermittenti) e braci (emissive, che salgono). Il moto è una funzione del tempo: nessuno stato su CPU.
 * aSeed = (x, y, z di partenza, fase).
 */
export const MOTE_VERT = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime; uniform float uRise; uniform vec2 uSpan; uniform float uSize; uniform float uPx; uniform float uTwinkle; uniform float uLit; uniform float uWobble;
uniform vec3 uLampPos; uniform vec3 uLampDir; uniform float uLamp;
varying float vA;
void main(){
  vec3 p = aSeed.xyz;
  float ph = aSeed.w;
  p.y = uSpan.x + mod(p.y - uSpan.x + uTime * uRise * (.4 + ph), uSpan.y);
  p.x += sin(uTime * .31 + ph * 41.) * uWobble; p.z += cos(uTime * .27 + ph * 33.) * uWobble;
  vec4 mv = viewMatrix * vec4(p, 1.);
  float dist = max(-mv.z, .01);
  float tw = mix(1., pow(.5 + .5 * sin(uTime * (1.6 + ph * 4.) + ph * 63.), 8.), uTwinkle);
  vec3 dl = p - uLampPos; float ld = length(dl);
  float beam = smoothstep(.55, .95, dot(dl / ld, uLampDir)) * uLamp / (1. + ld * ld * .012);
  // le particelle svaniscono ai due capi dell'intervallo: niente comparse improvvise
  float edge = smoothstep(0., 4., p.y - uSpan.x) * (1. - smoothstep(uSpan.y - 4., uSpan.y, p.y - uSpan.x));
  vA = tw * mix(1., beam, uLit) * edge * smoothstep(.5, 2.5, dist) * (1. - smoothstep(34., 60., dist));
  gl_PointSize = min(uPx * uSize * (.45 + ph) / dist, 40.);
  gl_Position = projectionMatrix * mv;
}
`;
export const MOTE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCol;
varying float vA;
void main(){
  vec2 c = gl_PointCoord - .5;
  float r = length(c) * 2.;
  float a = exp(-r * r * 4.) * (1. - smoothstep(.75, 1., r)) * vA;
  if (a < .004) discard;
  gl_FragColor = vec4(uCol * a, a);
}
`;
