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

// Normale dentro il solco di una faglia, a distanza d (con segno) dal piano di normale fn. Il profilo del solco è
// uno smoothstep della distanza, quindi la sua pendenza è nota in forma chiusa e la normale si piega per frammento.
// Con le derivate di schermo, costanti su blocchi di 2×2 pixel, un solco così ripido accendeva e spegneva la luce a
// blocchi: i bordi della fascia erano a scaletta.
vec3 grooveN(vec3 N, vec3 fn, float d, float k){
  float t = clamp((abs(d) - .02) / .2, 0., 1.);
  return tiltNormal(N, fn * (sign(d) * 27. * t * (1. - t) * k), 1.7);
}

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
  // La normale si piega per frammento con il gradiente; lo stesso vale per le bande dell'agata (gGeo) e per il solco
  // delle faglie (grooveN), che hanno una pendenza in forma chiusa. Alle derivate di schermo (bumpNormal) restano
  // solo i giunti del basalto e le vene, che nascono da celle di Worley: lì il rilievo piega la sola luce diffusa.
  // le derivate di schermo si prendono qui, fuori dai rami, e solo su grandezze continue
  vec3 dpx = dFdx(p), dpy = dFdy(p);
  float px = length(abs(dpx) + abs(dpy));
  float s0 = strataS(p), fs = fwidth(s0);
  vec4 gLow = grain(p * .4, px * .4, 4, .5, .8);
  vec4 gHi = grain(p * 2.6 + 3., px * 2.6, 6, .6, .75);
  float nLow = gLow.x - .03, nHi = gHi.x;
  vec3 alb = vec3(0.), emi = vec3(0.);
  vec4 grv = vec4(0., 1., 0., 99.); vec2 grk = vec2(0.);   // solco di faglia: (normale del piano, distanza), (impronta, peso)
  vec3 gGeo = vec3(0.);                                    // pendenza delle bande dell'agata
  float relief = 0., spec = .03, gloss = 30., lamK = 0., hardK = 0.;

  if (wSed > .001){
    float hard, sp, lam;
    vec3 c = strataColorW(s0, fs, hard, sp, lam);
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
    vec3 dc = p - uGeodeC;
    float d = length(dc);
    float ph = d * 5. + (nLow - .5) * 10.;
    float bands = sin(ph);
    // agata scura: fondo ardesia, chiazze di rame ossidato, sottili bande chiare
    vec3 c = mix(vec3(.012, .017, .018), vec3(.02, .1, .088), smoothstep(.45, .7, nLow));
    c = mix(c, vec3(.045, .047, .046), smoothstep(-.2, .6, bands) * .6);
    c = mix(c, vec3(.2, .19, .16), smoothstep(.92, 1., bands) * .7);
    alb += c * wGeo; spec += .09 * wGeo; gloss = mix(gloss, 24., wGeo);
    // parete levigata: qui la grana fine non fa rilievo (sotto il faro diventerebbe un pulviscolo di riflessi).
    // Le bande sono in leggero rilievo: l'altezza è .1 · sin(ph) e ph dipende dalla distanza dal centro e dalla grana
    // larga, quindi la pendenza si scrive in forma chiusa. Con le derivate di schermo la parete lucida prendeva la
    // luce a blocchi di 2×2 pixel, come se fosse resa a metà risoluzione
    gGeo = (cos(ph) * .1 * wGeo) * (dc * (5. / max(d, 1e-3)) + gLow.yzw * (10. * .4));
  }
  if (wFau > .001){
    // oltre ogni piano di faglia la coordinata stratigrafica salta; fd = quanto varia in un pixel la distanza dal
    // piano più vicino (la distanza è lineare in p: la sua derivata è continua anche a cavallo del piano)
    float sF = s0 * .85, fwF = fs * .85, dn = 99., slip = 0.;
    vec3 fn = vec3(0., 1., 0.);
    for (int i = 0; i < 3; i++){
      float dd = dot(p - uFaultP[i], uFaultN[i].xyz);
      sF += uFaultN[i].w * step(0., dd);
      if (abs(dd) < abs(dn)){ dn = dd; fn = uFaultN[i].xyz; slip = uFaultN[i].w; }
    }
    float fd = abs(dot(dpx, fn)) + abs(dot(dpy, fn)), x = abs(dn);
    float hard, sp, lam;
    vec3 c = strataColorW(sF, fwF, hard, sp, lam);
    float lamD = strataLamD, hardD = strataHardD;
    vec3 wave = seismicStrata(p);
    // confine di faglia: entro mezzo pixel dal piano si mescolano le due facce (strati e fronte d'onda dell'altro
    // lato), così lo scarto resta netto ma non fa scaletta
    float side = clamp(dn / max(fd, 1e-5) + .5, 0., 1.);
    if (side > 0. && side < 1.){
      float other = dn >= 0. ? 1. - side : side;
      float h2, sp2, lam2;
      vec3 c2 = strataColorW(sF + (dn >= 0. ? -slip : slip), fwF, h2, sp2, lam2);
      c = mix(c, c2, other); lamD = mix(lamD, strataLamD, other); hardD = mix(hardD, strataHardD, other);
      wave = mix(wave, seismicStrata(p), other);
    }
    c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))), .45) * vec3(.52, .54, .58);
    c *= .8 + .35 * nHi;
    // roccia macinata lungo il piano: fascia scura con un filo chiaro al centro. Le larghezze non scendono sotto il
    // pixel: da lontano la fascia si allarga e il filo si attenua, invece di spezzarsi in puntini
    float gouge = 1. - smoothstep(.02, .22 + fd, x);
    float cw = max(.064, fd * 1.25);
    c = mix(c, vec3(.012), gouge * .9);
    c += vec3(.4, .38, .33) * (1. - smoothstep(.3 * cw, cw, x)) * min(1., .064 / cw) * .35;
    alb += c * wFau; spec += (.05 + .25 * gouge) * wFau;
    // il solco si illumina più sotto (vedi grooveN): qui se ne passano piano, distanza, impronta del pixel e peso.
    // Quando un fianco del solco scende sotto i due pixel la piega si spegne
    grv = vec4(fn, dn); grk = vec2(fd, (1. - smoothstep(.08, .2, fd)) * wFau);
    lamK += lamD * wFau * (1. - gouge);
    hardK += hardD * wFau * (1. - gouge);
    emi += wave * wFau;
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
  N = tiltNormal(N, gLow.yzw * (.4 * .5) + gHi.yzw * (2.6 * .13 * (1. - wGeo)) + gGeo, 1.7);
  strataLamD = lamK; strataHardD = hardK;
  // il faro arriva radente sulle pareti: basta una piega minima perché le laminazioni si leggano
  N = strataNormal(N, .09, .45);
  // giunti del basalto e vene: il loro rilievo viene dalle derivate di schermo, che valgono per blocchi di 2×2 pixel.
  // Piega solo la luce diffusa (Nd), su roccia quasi nera; il riflesso del faro usa la normale per frammento (N),
  // altrimenti lungo i bordi delle vene si accendono puntini chiari
  vec3 Nd = bumpNormal(p, N, relief, 1.7);
  vec3 L; float att;
  lampLight(p, N, L, att);
  vec3 Hh = normalize(L + V);
  float dif = max(dot(Nd, L), 0.), hi = pow(max(dot(N, Hh), 0.), gloss);
  if (grk.y > 0. && abs(grv.w) < .22 + grk.x){
    // solco di faglia: un fianco guarda il faro e l'altro gli volta le spalle, e il passaggio da luce a ombra è
    // molto più stretto di un pixel. La luce si calcola in quattro punti lungo l'impronta del pixel e si fa la
    // media: il bordo della fascia in ombra resta netto ma continuo
    dif = 0.; hi = 0.;
    for (int j = 0; j < 4; j++){
      vec3 Nj = grooveN(N, grv.xyz, grv.w + (float(j) - 1.5) * .25 * grk.x, grk.y);
      dif += max(dot(Nj, L), 0.); hi += pow(max(dot(Nj, Hh), 0.), gloss);
    }
    dif *= .25; hi *= .25;
  }
  vec3 light = uLampCol * att * dif;
  // luce del cielo: entra dalla frattura e illumina il fondo del canyon in una striscia, poi si perde nel pozzo
  float under = exp(-pow((p.x - fractureX(p.z) - uShift) / (uGap * .5 + .8), 2.));
  float skyK = uSky * mix(under, 1., 1. - smoothstep(uFloor - 14., uFloor - 2., y)) * exp(min(y - uFloor, 0.) * .045);
  light += uSkyCol * skyK * (.35 + .65 * max(Nd.y, 0.));
  light += uAmb * (.6 + .4 * nLow);
  vec3 col = alb * light;
  col += uLampCol * att * hi * spec;
  col += emi;
  col = applyFog(col, p);
  gl_FragColor = vec4(col, 1.);
}
`;

/**
 * Colonne di basalto (istanze): prismi esagonali a contatto, opachi.
 *  - normale di faccia in forma chiusa: per i fianchi la normale radiale della geometria si aggancia alla faccia
 *    esagonale più vicina, per le teste è la verticale. Niente derivate di schermo: gli spigoli restano puliti;
 *  - basalto quasi nero, con grana quintica a banda limitata (GRAIN) e una tinta diversa per ogni colonna;
 *  - testa: spalla consumata (lo spigolo è arrotondato, più chiaro e più lucido: è lì che il faro lascia un filo
 *    di luce), giunto scuro e sottile con le colonne vicine, una crepa fine, superficie appena a catino o a cupola;
 *  - fianco: spigoli vivi appena consumati, fratture trasversali (i "tamburi" in cui la colonna si spezza), luce di
 *    taglio del faro con un po' di avvolgimento, così le facce si distinguono una dall'altra come canne d'organo.
 * Tutte le linee sottili sono larghe almeno un pixel e sfumate con fwidth.
 */
export const COLUMN_VERT = /* glsl */ `
attribute float aRnd;
varying vec3 vPos; varying vec3 vLocal; varying vec3 vGeoN; varying float vRnd;
void main(){
  vLocal = position; vRnd = aRnd; vGeoN = normal;
  vec4 w = instanceMatrix * vec4(position, 1.);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const COLUMN_FRAG = /* glsl */ `
precision highp float;
${glsl.hash}
${GRAIN}
${FOG_DEEP}
${LAMP}
uniform vec3 uAmb; uniform vec3 uSkyCol; uniform float uSky;
varying vec3 vPos; varying vec3 vLocal; varying vec3 vGeoN; varying float vRnd;
void main(){
  vec3 V = normalize(cameraPosition - vPos);
  float top = step(.5, abs(vGeoN.y));
  float tint = .7 + .7 * fract(vRnd * 7.1);
  // grana allungata lungo la colonna, diversa da una colonna all'altra
  const vec3 sc = vec3(1.7, .4, 1.7);
  vec4 g = grain(vPos * sc + vRnd * 37., length(fwidth(vPos)) * 1.7, 4, .55, .8);
  float n = g.x;
  vec2 h = vLocal.xz;
  // le misure e le loro derivate si calcolano fuori dai rami (dentro un ramo le derivate non sono definite)
  // distanza esagonale dal centro: 0 al centro, .866 sullo spigolo della testa
  float hd = max(abs(h.x), max(abs(h.x * .5 + h.y * .866), abs(h.x * .5 - h.y * .866)));
  float ca = vRnd * 40.;
  float dl = h.x * cos(ca) + h.y * sin(ca) + (n - .5) * .35 + (fract(vRnd * 11.7) - .5) * .5;
  // distanza dallo spigolo verticale più vicino: 0 sullo spigolo, .5 a metà faccia
  float fa = fract(atan(h.x, h.y) / 1.0471976);
  float ed = min(fa, 1. - fa);
  float yy = vPos.y * (.2 + .22 * fract(vRnd * 9.1)) + vRnd * 13.;
  float wHd = fwidth(hd), wDl = fwidth(dl), wEd = fwidth(ed), wYy = fwidth(yy);
  vec3 N, alb; float gloss;
  if (top > .5){
    float seam = smoothstep(.866 - max(.05, 2. * wHd), .866, hd);
    float shoulder = smoothstep(.6, .85, hd);
    float bowl = (fract(vRnd * 5.3) - .5) * .7;
    vec2 slope = h / max(length(h), 1e-4) * (shoulder * shoulder * 1.2 + bowl * hd);
    N = normalize(vec3(slope.x, 1., slope.y)) * sign(vGeoN.y);
    float crack = (1. - smoothstep(.012, .024 + 1.5 * wDl, abs(dl))) * step(.3, fract(vRnd * 3.7));
    alb = vec3(.0105, .011, .0125) * tint * (.86 + .28 * n);
    alb *= (1. + 1.1 * shoulder) * (1. - .7 * crack) * (1. - .8 * seam);
    gloss = .012 + .085 * shoulder * (1. - seam);
    N = tiltNormal(N, g.yzw * sc, .22);
  } else {
    float k = floor(atan(vGeoN.x, vGeoN.z) / 1.0471976);
    float ang = (k + .5) * 1.0471976;
    N = vec3(sin(ang), 0., cos(ang));
    float arris = 1. - smoothstep(0., max(.08, 2. * wEd), ed);
    N = normalize(mix(N, normalize(vec3(h.x, 0., h.y)), arris * .55));
    float drum = 1. - smoothstep(.01, .022 + 1.5 * wYy, abs(fract(yy) - .5));
    alb = vec3(.031, .0315, .034) * tint * (.75 + .5 * n);
    alb *= (1. + .5 * arris) * (1. - .45 * drum);
    gloss = .02 + .05 * arris;
    N = tiltNormal(N, g.yzw * sc, .45);
  }
  vec3 L; float att;
  lampLight(vPos, N, L, att);
  float ndl = dot(N, L);
  float dif = mix(max((ndl + .15) / 1.15, 0.), max(ndl, 0.), top);
  vec3 light = uLampCol * att * dif + uSkyCol * uSky * .5 * max(N.y, 0.) + uAmb;
  vec3 col = alb * light;
  col += uLampCol * att * pow(max(dot(N, normalize(L + V)), 0.), 42.) * gloss;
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
uniform float uSoft; uniform float uAlpha; uniform vec2 uFade;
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
  // il faro vicino vale molte volte 1: un granello morbido (uSoft) non deve mai superare la sua opacità di base,
  // altrimenti accanto all'obiettivo diventa un punto pieno e chiaro
  float lit = mix(1., beam, uLit);
  lit = mix(lit, min(lit, 1.), uSoft);
  vA = uAlpha * tw * lit * edge * smoothstep(.5, 2.5, dist) * (1. - smoothstep(34., 60., dist));
  float size = uPx * uSize * (.45 + ph) / dist;
  // uSoft: i granelli lontani, che diventerebbero punti di un pixel, svaniscono invece di restare accesi
  // (uFade = diametro in pixel a cui un granello è spento e a cui è pieno).
  // Contro il fondo buio del pozzo una nuvola di punti minuscoli si legge come un cielo stellato
  vA *= mix(1., smoothstep(uFade.x, uFade.y, size), uSoft);
  gl_PointSize = min(mix(size, max(size, 2.), uSoft), 40.);
  gl_Position = projectionMatrix * mv;
}
`;

/**
 * BAGLIORE DEL FONDO. Il pozzo sbuca nella volta della camera magmatica, che si accende solo più avanti: fino ad
 * allora la bocca in fondo sarebbe un buco vuoto. Un disco la chiude e mostra ciò che si vedrebbe da lontano:
 * il calore del lago, sfocato dalla distanza e immerso nella foschia della zona. Da molto in alto resta solo la
 * foschia (roccia buia); nelle faglie affiora un bagliore rosso; quando la camera magmatica vera compare, il disco
 * si dissolve (uAlpha).
 * Il bagliore non ha bordo: si spegne verso la parete delle ultime strettoie (uThroat). Per ogni frammento si misura
 * quanto il raggio di vista passa vicino a quella parete (0 lungo l'asse, 1 sul bordo): il calore resta al centro
 * della bocca e sfuma nella foschia prima di toccare la roccia, da qualunque punto lo si guardi.
 */
export const GLOW_VERT = /* glsl */ `
varying vec3 vPos;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const GLOW_FRAG = /* glsl */ `
precision highp float;
#define FBM_OCTAVES 3
${NOISE}
${glsl.worley}
${HEAT}
uniform vec3 uFogCol; uniform float uFogDen; uniform float uTime; uniform float uAlpha; uniform float uGlow;
uniform vec4 uThroat[2];   // ultime strettoie del pozzo: (x e z dell'asse, quota, raggio)
varying vec3 vPos;
void main(){
  vec3 rd = vPos - cameraPosition;
  float rho = 0.;
  for (int i = 0; i < 2; i++){
    float h = cameraPosition.y - uThroat[i].z;
    vec2 c = cameraPosition.xz + rd.xz * (h / max(-rd.y, 1e-3));
    // una strettoia conta finché la macchina le sta sopra
    rho = max(rho, length(c - uThroat[i].xy) / uThroat[i].w * smoothstep(0., 8., h));
  }
  float core = 1. - smoothstep(.05, .9, rho);
  vec2 q = vPos.xz * .3;
  float n = fbm(q * .4 + vec2(uTime * .008, 0.));
  vec2 w = worley(q + (n - .5) * 1.2);
  // crepe larghe e appena accennate: è un bagliore visto da lontano, non il lago a fuoco
  float crack = 1. - smoothstep(0., .7, w.y - w.x);
  vec3 col = heatColor(.38 + .16 * n + .1 * crack) * uGlow * core * core;
  // il calore buca la foschia un po' più della roccia
  float d = length(rd);
  col = mix(uFogCol, col, exp(-d * uFogDen * .7));
  gl_FragColor = vec4(col, uAlpha);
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
