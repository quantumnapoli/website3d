// STRATUM — shader del paesaggio: i due blocchi (superficie, tappo del taglio, parete di frattura),
// il cielo, il mare di nebbia e la polvere della frattura.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { GRAIN, STRATA, WAVES, FOG_SURFACE } from './common.js';
import { FRACTURE_GLSL, WORLD } from '../world.js';

const NOISE = `${glsl.hash}\n${glsl.valueNoise}\n${glsl.fbm}`;

/**
 * Vertex dei blocchi. Lo stesso programma disegna tre cose, scelte con una define:
 *  TOP   la superficie del terreno;
 *  CAP   la stessa griglia schiacciata sul piano di taglio (y = uCut): è il "tappo" che chiude la sezione.
 *        Il frammento scarta dove il terreno originale stava sotto il piano, quindi il tappo combacia al pixel
 *        con la superficie rimasta: la sezione è piena, mai cava;
 *  WALL  la parete di frattura.
 * vRock è la posizione "di roccia" (a frattura chiusa): colore e rumore restano solidali al blocco che si sposta.
 */
export const BLOCK_VERT = /* glsl */ `
attribute vec2 aShade; attribute float aEdge;
uniform float uSide; uniform float uOpen; uniform float uCut;
varying vec3 vPos; varying vec3 vRock; varying vec3 vNormal; varying vec3 vTerrN; varying vec2 vShade; varying float vEdge; varying float vH;
void main(){
  vec3 p = position;
  vNormal = normal;
  vTerrN = normal;
  vH = p.y;
  #ifdef CAP
    p.y = uCut;
    vNormal = vec3(0., 1., 0.);
  #endif
  vRock = p;
  p.x += uSide * uOpen;
  vPos = p;
  vShade = aShade; vEdge = aEdge;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;

/**
 * Fragment dei blocchi.
 *  - colore: funzione degli strati (STRATA); sulla superficie i pendii dolci sono coperti di detrito;
 *  - grana e rilievo: rumore quintico a banda limitata con gradiente analitico (GRAIN). La normale si piega per
 *    frammento, non con le derivate di schermo: niente quadretti. Sulla parete gli strati duri sporgono con uno
 *    smusso anch'esso analitico (strataNormal);
 *  - luce: sole radente con ombre d'orizzonte precalcolate sui vertici (vShade.x) e occlusione (vShade.y);
 *    sulla parete l'ombra è analitica: il sole entra nella frattura per una profondità proporzionale alla
 *    larghezza dell'apertura, quindi la sezione si illumina mentre i blocchi si allontanano;
 *  - faro della macchina (uFill): luce di riempimento dalla camera, accesa nella sezione interattiva;
 *  - taglio: tutto ciò che sta sopra uCut è scartato. I bordi dello scarto non sono bordi di geometria, quindi il
 *    multicampionamento da solo non li liscia: la copertura si calcola per frammento con fwidth e va nell'alfa
 *    (alpha to coverage, attivo sui materiali del tappo e della parete). In più il tappo, nel suo ultimo tratto,
 *    prende normale, colore e ombra della superficie che incontra: lungo il bordo le due facce hanno la stessa
 *    luce e non resta un gradino da vedere, nemmeno senza multicampionamento;
 *  - onde sismiche (WAVES) e nebbia analitica (FOG_SURFACE).
 */
export const BLOCK_FRAG = /* glsl */ `
precision highp float;
${glsl.hash}
${glsl.valueNoise}
${GRAIN}
${STRATA}
${WAVES}
${FOG_SURFACE}
uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform float uFill; uniform float uCut; uniform float uGap;
uniform float uCrack; uniform float uXray; uniform vec2 uZRange;
varying vec3 vPos; varying vec3 vRock; varying vec3 vNormal; varying vec3 vTerrN; varying vec2 vShade; varying float vEdge; varying float vH;
void main(){
  float cover = 1.;                        // copertura del frammento lungo il bordo del taglio (0…1)
  #ifdef CAP
    // il tappo esiste dove il terreno stava sopra il piano. Sfuma nel pixel che precede il bordo: lì sotto c'è la
    // superficie rimasta, che riempie i campioni lasciati liberi
    float dH = vH - uCut, fH = max(fwidth(vH), 1e-5);
    cover = clamp(dH / fH + 1., 0., 1.);
  #endif
  #ifdef TOP
    if (vRock.y > uCut) discard;
  #endif
  #ifdef WALL
    // la parete tagliata confina con il tappo, che sta dietro: la copertura parziale lascia vedere il tappo
    cover = clamp((uCut - vRock.y) / max(fwidth(vRock.y), 1e-5) + .5, 0., 1.);
  #endif
  if (cover <= 0.) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vPos);
  float hard, speed, lam;
  float s = strataS(vRock);
  vec3 rock = strataColor(s, hard, speed, lam);

  // px = unità di mondo coperte da un pixel: decide quante ottave di grana sono risolvibili
  float px = length(fwidth(vRock));
  vec4 gLow = grain(vRock * vec3(.33, .6, .33), px * .6, 4, .5, .8);
  vec4 gHi = grain(vRock * 2.3 + 7., px * 2.3, 6, .6, .75);
  float nLow = gLow.x - .03, nHi = gHi.x;
  // gradiente del rilievo in unità di mondo: forme larghe + grana fine
  vec3 gRelief = gLow.yzw * (vec3(.33, .6, .33) * .55) + gHi.yzw * (2.3 * .13);
  float sunVis = 1., ao = 1., ambK = 1.;

  #if defined(TOP) || defined(CAP)
    // superficie del terreno: detrito sui pendii dolci, roccia viva (strati) su quelli ripidi
    vec3 Nt = normalize(vTerrN);
    float slope = 1. - Nt.y;
    vec3 scree = mix(vec3(.05, .047, .043), vec3(.2, .18, .15), nLow);
    float debris = 1. - smoothstep(.2, .5, slope + (nLow - .5) * .28);
    vec3 rockT = mix(rock * .62, scree, debris * .9);
    Nt = tiltNormal(Nt, gRelief, 1.5);
    Nt = strataNormal(Nt, .22 * (1. - debris), 0.);
    float sunT = vShade.x, aoT = vShade.y;
    // con il taglio attivo le ombre d'orizzonte precalcolate non valgono più vicino al piano: i rilievi che le
    // proiettavano sono stati tolti. La superficie rimasta torna in luce man mano che si avvicina al taglio,
    // e il bordo del tappo non confina più con chiazze nere
    float freed = (1. - smoothstep(0., 2.5, uCut - vH)) * step(uCut, ${(WORLD.TOP - 0.05).toFixed(2)});
    sunT = mix(sunT, 1., freed); aoT = mix(aoT, 1., freed * .6);
    // la crepa: una linea scura che corre lungo la frattura prima che i blocchi si separino
    float zf = mix(uZRange.y + 8., uZRange.x - 8., uCrack);
    float passed = smoothstep(zf, zf + 5., vRock.z);
    float w = .07 + .2 * vnoise(vec2(vRock.z * .7, 3.));
    float crack = (1. - smoothstep(w * .35, w, vEdge)) * passed;
    rockT *= 1. - crack * .95;
    aoT *= 1. - .5 * (1. - smoothstep(0., 2.2, vEdge)) * smoothstep(.3, 3., uGap);
  #endif
  #ifdef TOP
    rock = rockT; N = Nt; sunVis = sunT; ao = aoT;
  #endif
  #ifdef WALL
    // roccia fresca: gli strati duri sporgono, le laminazioni fanno rilievo
    N = tiltNormal(N, gRelief, 1.9);
    N = strataNormal(N, .3, .5);
    rock *= .9 + .25 * nHi;
    float rim = min(vShade.x, uCut);
    float below = max(rim - vRock.y, 0.);
    // profondità illuminata dal sole dentro la frattura ≈ larghezza × tan(elevazione) / componente trasversale
    float litDepth = uGap * (uSunDir.y / max(abs(uSunDir.x), .05));
    sunVis = 1. - smoothstep(litDepth * .6, litDepth * 1.25 + .6, below);
    ambK = uGap / (uGap + 1.1 * below + .001);
    ao = .55 + .45 * smoothstep(0., 4., below * .2 + nLow * 3.);
  #endif
  #ifdef CAP
    // superficie tagliata: lucida, quasi levigata, gli strati si leggono come su una carta geologica.
    // inK va da 0 sul bordo (dove il tappo è ancora la superficie del terreno) a 1 all'interno
    float inK = smoothstep(0., 1., dH / max(4. * fH, .12));
    N = normalize(mix(Nt, tiltNormal(N, gHi.yzw * (2.3 * .12), 1.), inK));
    rock = mix(rockT, rock * 1.08, inK);
    sunVis = mix(sunT, 1., inK);
    ao = mix(aoT, .85 + .15 * nLow, inK);
  #endif

  // sulla parete il sole è radente: un terminatore appena avvolgente tiene la grana in mezza luce, senza chiazze nere
  #ifdef WALL
    float diff = max((dot(N, uSunDir) + .3) / 1.3, 0.);
  #else
    float diff = max(dot(N, uSunDir), 0.);
  #endif
  vec3 light = uSunCol * diff * sunVis;
  light += uSkyCol * (.55 + .45 * N.y) * ao * ambK;
  // rimbalzo caldo dal lato in luce
  light += uSunCol * .06 * ao * ambK * max(-N.x * uSunDir.x, 0.);
  // faro della macchina
  vec3 Lf = normalize(cameraPosition - vPos);
  float df = distance(cameraPosition, vPos);
  light += vec3(1., .95, .86) * uFill * (.22 + .78 * max(dot(N, Lf), 0.)) / (1. + df * df * .0009);

  vec3 col = rock * light;
  // riflesso radente: la roccia umida in controluce
  vec3 Hh = normalize(uSunDir + V);
  col += uSunCol * pow(max(dot(N, Hh), 0.), 28.) * sunVis * .05 * (.4 + hard);

  // onde sismiche: la roccia si scurisce (uXray) e i fronti restano leggibili
  col *= 1. - uXray * .55;
  col += seismicStrata(vRock);

  col = applyFog(col, vPos);
  gl_FragColor = vec4(col, cover);
}
`;

/** Cielo: gradiente minerale scuro, bagliore basso verso il sole, striature d'alta quota. Sotto l'orizzonte è nebbia. */
export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
  gl_Position = p.xyww;
}
`;
export const SKY_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 4
${NOISE}
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uTime; uniform float uDim;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float e = d.y;
  float az = dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz));
  vec3 zen = vec3(.004, .0045, .006), mid = vec3(.022, .026, .034);
  vec3 col = mix(mid, zen, smoothstep(0., .45, e));
  float toSun = max(az, 0.);
  // alone largo e fascia calda sull'orizzonte: la luce che passerà nella frattura
  col += vec3(.5, .42, .32) * .34 * exp(-max(e, 0.) * 8.) * pow(toSun, 2.5);
  col += vec3(1., .62, .34) * 1.5 * exp(-max(e, 0.) * 26.) * pow(toSun, 10.);
  col += vec3(1., .34, .08) * 3.4 * exp(-max(e, 0.) * 90.) * pow(toSun, 44.);
  // striature di nubi alte, illuminate da sotto
  vec2 q = d.xz / (abs(e) + .16);
  float cl = fbm(vec2(q.x * .55 + uTime * .004, q.y * 1.7));
  cl = smoothstep(.5, .82, cl) * smoothstep(.02, .2, e) * (1. - smoothstep(.3, .7, e));
  col += (vec3(.6, .46, .32) * .22 * pow(toSun, 2.) + vec3(.01, .011, .014)) * cl;
  col = mix(col, mix(uFogCol, uFogSun, pow(toSun, 8.)), 1. - smoothstep(-.05, .035, e));
  gl_FragColor = vec4(col * uDim, 1.);
}
`;

/**
 * Mare di nebbia: piani orizzontali a quote diverse. Ogni vertice porta la quota del terreno sotto di sé, così il
 * piano sfuma dove incontra la roccia (niente linee nette d'intersezione, e niente texture di profondità).
 * La densità è un fbm che scorre; il controluce accende la nebbia verso il sole.
 */
export const MIST_VERT = /* glsl */ `
attribute float aTerr;
varying vec3 vPos; varying float vTerr;
void main(){
  vPos = position; vTerr = aTerr;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
export const MIST_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 3
${NOISE}
${FRACTURE_GLSL}
uniform vec3 uFogCol; uniform vec3 uFogSun; uniform vec3 uSunDir; uniform float uTime; uniform float uMist; uniform float uSeed; uniform vec2 uGapR;
varying vec3 vPos; varying float vTerr;
void main(){
  // dentro la frattura aperta non c'è nebbia: lì si guarda nel vuoto
  float gx = vPos.x - fractureX(vPos.z);
  float inGap = smoothstep(-uGapR.x - 2., -uGapR.x, gx) * (1. - smoothstep(uGapR.y, uGapR.y + 2., gx)) * step(.02, uGapR.x + uGapR.y);
  if (inGap > .995) discard;
  float above = vPos.y - vTerr;
  float soft = smoothstep(0., 2.6, above);
  vec3 rd = vPos - cameraPosition; float dist = length(rd); rd /= dist;
  // radente la nebbia è spessa, a piombo si dirada; vicino alla camera scompare (la camera la attraversa)
  float graze = 1. - smoothstep(.0, .55, abs(rd.y));
  float near = smoothstep(2., 14., dist) * smoothstep(.3, 2.5, abs(cameraPosition.y - vPos.y));
  float k = soft * (.25 + .75 * graze) * near * uMist * (1. - inGap);
  // prima i fattori che costano poco: dove la nebbia non può esserci il rumore non si calcola
  if (k < .004) discard;
  vec2 q = vPos.xz * .03 + vec2(uTime * .012, uSeed * 3.1);
  float n = fbm(q + fbm(q * 1.9 - uTime * .008) * .6);
  float dens = smoothstep(.42, .8, n);
  float a = k * dens;
  float sunK = pow(max(dot(rd, uSunDir), 0.), 14.);
  vec3 col = mix(uFogCol * 1.6, uFogSun * 1.35, sunK);
  gl_FragColor = vec4(col, clamp(a, 0., .9));
}
`;

/**
 * Polvere della frattura: punti che nascono lungo la curva x = f(z) (stessa formula della geometria), salgono,
 * derivano e si spengono. Il ciclo di vita è nel vertex: nessuno stato sulla CPU.
 * aSeed = (posizione lungo la frattura 0..1, fase, velocità, taglia); aRim = quota del bordo in quel punto.
 */
export const DUST_VERT = /* glsl */ `
${FRACTURE_GLSL}
attribute vec4 aSeed; attribute float aRim;
uniform float uTime; uniform float uDust; uniform float uGap; uniform float uShift; uniform vec2 uZRange; uniform float uCrack; uniform float uPx;
varying float vA;
void main(){
  float z = mix(uZRange.x, uZRange.y, aSeed.x);
  float life = fract(uTime * (.05 + aSeed.z * .09) + aSeed.y);
  float side = fract(aSeed.y * 7.31) * 2. - 1.;
  float x = fractureX(z) + uShift + side * (uGap * .5 + life * 2.4) + sin(life * 5. + aSeed.y * 40.) * .7;
  float y = aRim - 2.5 + life * (5. + aSeed.z * 9.);
  // la polvere esiste solo dove la crepa è già passata
  float zf = mix(uZRange.y + 8., uZRange.x - 8., uCrack);
  float passed = smoothstep(zf - 2., zf + 6., z);
  float burst = 1. + 2.5 * exp(-pow((z - zf - 4.) / 7., 2.));
  vec4 mv = viewMatrix * vec4(x, y, z + sin(life * 3. + aSeed.y * 17.) * 1.2, 1.);
  gl_Position = projectionMatrix * mv;
  float fade = sin(life * 3.14159);
  vA = fade * uDust * passed * burst * (.07 + .14 * aSeed.w);
  // polvere, non fiocchi né stelle: i granelli vicini alla macchina restano piccoli, quelli lontani (che si
  // ridurrebbero a un pixel acceso contro il cielo scuro) svaniscono
  float size = uPx * (.5 + aSeed.w * 1.3) * (.5 + life * 1.5) / max(-mv.z, 1.);
  vA *= smoothstep(.9, 2.6, size);
  gl_PointSize = clamp(size, 2., 8.);
}
`;
export const DUST_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCol;
varying float vA;
void main(){
  vec2 c = gl_PointCoord - .5;
  float r = length(c) * 2.;
  float a = exp(-r * r * 3.2) * (1. - smoothstep(.8, 1., r)) * vA;
  if (a < .003) discard;
  gl_FragColor = vec4(uCol * a, a);
}
`;
