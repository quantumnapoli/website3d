// FREQUENZA — shader della materia: una sola icosfera densa che resta la stessa in ogni sezione.
//
// VERTEX. Ogni vertice è una direzione d sulla sfera unitaria; la superficie è surf(d):
//   · bassi  → rigonfiamenti lenti e monumentali (somme di seni con dominio deformato: aspetto liquido)
//   · medi   → gradini (rumore quantizzato a terrazze), più le piastre sfaccettate ed estruse (vedi sotto)
//   · acuti  → punte sottili (rumore ad alta frequenza elevato a potenza)
//   · onde stazionarie → armoniche sferiche reali Y(l,m), calcolate con la ricorrenza di Legendre
//   · impulsi → fino a otto pacchetti d'onda che partono da un punto (note e pad del sintetizzatore)
//   · lastra → la sfera si schiaccia in una lastra quadrata che vibra con la funzione di Chladni
// Le normali si ricalcolano per differenze finite: surf() viene valutata in d e in due direzioni vicine
// lungo la base tangente, e il prodotto vettoriale dei due spostamenti dà la normale deformata.
//
// PIASTRE. La geometria è divisa in celle (cluster di triangoli attorno a punti di Fibonacci); i vertici
// sono condivisi dentro la cella e duplicati sul bordo. Ogni vertice conosce il centro della sua cella
// (aCenter): così una cella si può appiattire sul proprio piano tangente (sfaccettatura), sollevare a
// gradini (estrusione) e staccare ruotando su un asse proprio (frammentazione), per poi ricomporsi.
//
// FRAGMENT. Cromo liquido: riflessione speculare pura di un ambiente procedurale (studio nero con
// diffusore argento, tubo ultravioletto, tubo magenta, lama blu; valori HDR sopra 1 per il bloom),
// Fresnel di Schlick sull'argento, film sottile solo a incidenza radente.
import { glsl } from '../../_shared/engine/vol3/index.js';

export const PALETTE = /* glsl */ `
const vec3 C_UV = vec3(.144, .024, 1.);
const vec3 C_MAG = vec3(1., .024, .672);
const vec3 C_BLUE = vec3(.024, .147, 1.);
const vec3 C_SILVER = vec3(.584, .604, .672);
`;

/** Rigonfiamento dei bassi: condiviso con le particelle, che devono restare ancorate alla superficie. */
export const BASS_FIELD = /* glsl */ `
float bassField(vec3 d, float t){
  vec3 q = d * 1.25;
  float a = sin(q.x * 1.9 + t * .7 + 1.3 * sin(q.y * 1.4 - t * .31));
  float b = sin(q.y * 2.3 - t * .53 + 1.1 * sin(q.z * 1.7 + t * .27));
  float c = sin(q.z * 2.1 + t * .41 + 1.2 * sin(q.x * 1.3 + t * .19));
  return (a * b + b * c + c * a) * .5 + .1;
}
`;

/**
 * Punte degli acuti: due famiglie di onde piane non allineate, moltiplicate tra loro. Costa poche funzioni
 * trigonometriche e ha un gradiente esatto: il vertex shader usa l'altezza (.w) per spostare la superficie,
 * il fragment shader usa il gradiente (.xyz) per piegare la normale pixel per pixel. Così il dettaglio fine
 * non dipende dalla densità della maglia e non scaletta.
 */
export const HIGH_FIELD = /* glsl */ `
const vec3 HA = vec3(7.1, 2.3, -3.2);
const vec3 HB = vec3(-2.6, 6.8, 3.9);
const vec3 HC = vec3(3.4, -3.1, 7.3);
vec4 highField(vec3 d, float t){
  vec3 ph = vec3(t * 1.1, -t * .8, t * .6);
  vec3 a = vec3(dot(d, HA), dot(d, HB), dot(d, HC)) + ph;
  vec3 s = sin(a), c = cos(a);
  float m = max(s.x * s.y * s.z, 0.);
  vec3 g = c.x * s.y * s.z * HA + s.x * c.y * s.z * HB + s.x * s.y * c.z * HC;
  vec3 a2 = vec3(dot(d, HB.zxy), dot(d, HC.zxy), dot(d, HA.zxy)) * 1.7 - ph.yzx * 1.3;
  vec3 s2 = sin(a2), c2 = cos(a2);
  float m2 = max(s2.x * s2.y * s2.z, 0.);
  vec3 g2 = (c2.x * s2.y * s2.z * HB.zxy + s2.x * c2.y * s2.z * HC.zxy + s2.x * s2.y * c2.z * HA.zxy) * 1.7;
  return vec4(2.8 * m * g + 1. * m2 * g2, 1.4 * m * m + .5 * m2 * m2);
}
`;

export const CHLADNI = /* glsl */ `
#define PI 3.14159265
/* Figura di Chladni di una lastra quadrata libera: cos(nπx)cos(mπy) − cos(mπx)cos(nπy), x e y in [0, 1] */
float chladni(vec2 p, float n, float m){
  return cos(n * PI * p.x) * cos(m * PI * p.y) - cos(m * PI * p.x) * cos(n * PI * p.y);
}
/* Gradiente della figura rispetto a p: serve alla normale esatta della lastra */
vec2 chladniGrad(vec2 p, float n, float m){
  float a = n * PI, b = m * PI;
  return vec2(-a * sin(a * p.x) * cos(b * p.y) + b * sin(b * p.x) * cos(a * p.y),
              -b * cos(a * p.x) * sin(b * p.y) + a * cos(b * p.x) * sin(a * p.y));
}
`;

/**
 * Semialtezza (in |d.y|) della fascia attorno all'equatore che diventa il bordo verticale della lastra.
 * La geometria ha uno spigolo esatto sull'equatore e sui due paralleli ±PLATE_RIM (vedi js/matter.js):
 * così le due facce arrivano dritte fino all'orlo e il bordo è una parete netta.
 */
export const PLATE_RIM = 0.004;

export const MATTER_VERT = /* glsl */ `
#define HALF_PI 1.57079633
uniform float uTime;
uniform vec3 uBands;
uniform vec3 uAmp;
uniform float uSH;
uniform vec4 uMode;
uniform vec2 uModeK;
uniform float uModeMix;
uniform float uShOsc;
uniform float uFacet;
uniform float uExtrude;
uniform float uFrag;
uniform float uPlate;
uniform float uCollapse;
uniform float uQuant;
uniform float uSlice;
uniform float uSliceSeed;
uniform vec4 uChladni;
uniform float uChMix;
uniform float uVib;
uniform float uImpN;
uniform vec4 uImp[8];
uniform vec4 uImpPar[8];
uniform vec3 uImpCol[8];
uniform float uEps;

attribute vec3 aCenter;
attribute vec3 aRand;

varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vTint;
varying float vSh;
varying float vRand;
varying float vCh;
varying vec3 vDir;

${glsl.hash}
${glsl.simplex3}
${BASS_FIELD}
${HIGH_FIELD}
${CHLADNI}

float midField(vec3 d, float t){
  float n = snoise(d * 2.3 + vec3(0., t * .13, t * .07));
  float x = n * 4.;
  float f = floor(x);
  return (f + smoothstep(.5, 1., x - f)) * .25;
}


/* Funzione associata di Legendre P(l,m)(x) per ricorrenza: l ≤ 12, m ≤ 8 */
float legendre(float lf, float mf, float x){
  int l = int(lf + .5), m = int(mf + .5);
  float pmm = 1.;
  if (m > 0){
    float s = sqrt(max(0., (1. - x) * (1. + x)));
    float fact = 1.;
    for (int i = 1; i <= 8; i++){ if (i > m) break; pmm *= -fact * s; fact += 2.; }
  }
  if (l == m) return pmm;
  float pmmp1 = x * (2. * float(m) + 1.) * pmm;
  if (l == m + 1) return pmmp1;
  float pll = 0.;
  for (int k = 2; k <= 12; k++){
    int L = m + k;
    if (L > l) break;
    pll = ((2. * float(L) - 1.) * x * pmmp1 - (float(L + m) - 1.) * pmm) / float(L - m);
    pmm = pmmp1; pmmp1 = pll;
  }
  return pll;
}

float shField(vec3 d){
  float phi = atan(d.z, d.x + 1e-6);
  float a = uModeK.x * legendre(uMode.x, uMode.y, d.y) * cos(uMode.y * phi);
  float b = uModeK.y * legendre(uMode.z, uMode.w, d.y) * cos(uMode.w * phi);
  return mix(a, b, uModeMix);
}

/* Pacchetto d'onda che parte da un punto e corre sulla sfera: I.xyz punto, I.w istante; P = ampiezza, numero d'onda, velocità, smorzamento */
float ripple(vec3 d, vec4 I, vec4 P, out float glow){
  float age = uTime - I.w;
  glow = 0.;
  if (P.x <= 0. || age < 0. || age > 5.) return 0.;
  float a = acos(clamp(dot(d, I.xyz), -1., 1.));
  float x = a - age * P.z;
  float pk = exp(-x * x * 9.) * exp(-age * P.w);
  glow = pk * P.x;
  return P.x * pk * cos(x * P.y);
}

float ripples(vec3 d){
  float w = 0., g;
  for (int i = 0; i < 8; i++){ if (float(i) >= uImpN) break; w += ripple(d, uImp[i], uImpPar[i], g); }
  return w;
}

/* Campo liscio (bassi, medi, onde stazionarie, impulsi): da qui si ricavano le normali per differenze finite.
   Le punte degli acuti si aggiungono dopo, e la loro normale si calcola nel fragment shader. */
float field(vec3 d){
  float f = 0.;
  if (uAmp.x > .001) f += uAmp.x * (.3 + uBands.x) * bassField(d, uTime * .6);
  if (uAmp.y > .001) f += uAmp.y * (.15 + uBands.y) * midField(d, uTime);
  if (uSH > .001) f += uSH * uShOsc * shField(d);
  if (uImpN > .5) f += ripples(d);
  return f;
}

/* Sfera → lastra: i due emisferi si stendono (proiezione azimutale equidistante) sulle due facce di una
   lastra sottile; il disco diventa quadrato con la mappa ellittica inversa. uv esce in [0, 1]².
   Ogni faccia arriva fino all'orlo (r = 1 al parallelo ±PLATE_RIM); la fascia tra i due paralleli è la parete. */
const float PLATE_RIM = ${PLATE_RIM.toFixed(4)};
vec3 plateMap(vec3 d, out vec2 uv){
  float r = min(1., acos(clamp(abs(d.y), 0., 1.)) / (HALF_PI - asin(PLATE_RIM)));
  float ph = atan(d.z, d.x + 1e-6);
  vec2 c = r * vec2(cos(ph), sin(ph));
  float x2 = c.x * c.x, y2 = c.y * c.y;
  const float S2 = 2.8284271;
  vec2 sq = vec2(
    .5 * sqrt(max(0., 2. + x2 - y2 + S2 * c.x)) - .5 * sqrt(max(0., 2. + x2 - y2 - S2 * c.x)),
    .5 * sqrt(max(0., 2. - x2 + y2 + S2 * c.y)) - .5 * sqrt(max(0., 2. - x2 + y2 - S2 * c.y)));
  uv = sq * .5 + .5;
  float side = clamp(d.y / PLATE_RIM, -1., 1.);
  return vec3(sq.x * 1.62, side * .028, sq.y * 1.62);
}

/* Normale della lastra, esatta: sulle facce segue la pendenza della figura, sulla parete guarda in fuori. */
vec3 plateNormal(vec3 d){
  vec2 uv;
  vec3 pp = plateMap(d, uv);
  vec2 g = mix(chladniGrad(uv, uChladni.x, uChladni.y), chladniGrad(uv, uChladni.z, uChladni.w), uChMix) * (uVib / 3.24);
  float s = clamp(d.y / PLATE_RIM, -1., 1.);
  vec3 outw = abs(pp.x) > abs(pp.z) ? vec3(sign(pp.x), 0., 0.) : vec3(0., 0., sign(pp.z));
  return normalize(vec3(-g.x, 1., -g.y) * s + outw * (1. - abs(s)));
}

float gCh = 0.;
vec3 surf(vec3 d){
  vec3 p = d * (1. + field(d) * (1. - uPlate));
  if (uPlate > .001){
    vec2 uv;
    vec3 pp = plateMap(d, uv);
    float w = mix(chladni(uv, uChladni.x, uChladni.y), chladni(uv, uChladni.z, uChladni.w), uChMix);
    gCh = w;
    pp.y += w * uVib;
    p = mix(p, pp, uPlate);
  }
  return p;
}

vec3 rotAxis(vec3 v, vec3 a, float ang){
  float c = cos(ang), s = sin(ang);
  return v * c + cross(a, v) * s + a * dot(a, v) * (1. - c);
}

void main(){
  vec3 d = normalize(position);
  vec3 up = abs(d.y) < .99 ? vec3(0., 1., 0.) : vec3(1., 0., 0.);
  vec3 t1 = normalize(cross(d, up));
  vec3 t2 = cross(d, t1);
  // passo delle differenze finite = passo della maglia: sotto quella scala le normali farebbero solo rumore
  float e = uEps;
  vec3 P = surf(d);
  vCh = gCh;
  vec3 p1 = surf(normalize(d + t1 * e));
  vec3 p2 = surf(normalize(d + t2 * e));
  vec3 n = normalize(cross(p1 - P, p2 - P));
  // sulla lastra le differenze finite scavalcherebbero l'orlo: lì la normale si calcola in forma chiusa
  if (uPlate > .001) n = normalize(mix(n, plateNormal(d), uPlate));
  // punte degli acuti: solo spostamento, lungo la direzione radiale
  float hk = uAmp.z * uBands.z * (1. - uPlate);
  if (hk > .0005) P += d * hk * highField(d, uTime).w;
  vDir = d;

  float shards = uFacet + uExtrude + uFrag + uCollapse;
  if (shards > .001){
    vec3 c = aCenter;
    vec3 Cp = surf(c);
    float sphereish = 1. - uPlate;
    // sfaccettatura: la cella giace sul piano tangente al proprio centro
    float fa = uFacet * sphereish;
    if (fa > .001){
      float k = max(dot(d, c), .25);
      vec3 flatP = Cp + (d / k - c) * length(Cp);
      P = mix(P, flatP, fa);
      n = normalize(mix(n, c, fa));
    }
    // estrusione a gradini: cinque altezze, guidate dai medi
    float ex = uExtrude * floor(aRand.y * 5.) * .25 * sphereish;
    P += c * ex; Cp += c * ex;
    // frammentazione: la cella si stacca lungo la normale del centro e ruota su un asse proprio
    float fr = uFrag * (.35 + .65 * aRand.x);
    if (fr > .0005){
      vec3 axis = normalize(aRand * 2. - 1. + vec3(.0013));
      float ang = fr * (1.1 + 2.6 * aRand.z) * (aRand.y > .5 ? 1. : -1.);
      vec3 rel = rotAxis(P - Cp, axis, ang) * (1. - .3 * min(fr, 1.));
      n = rotAxis(n, axis, ang);
      P = Cp + rel + c * fr * (.2 + 1.15 * aRand.x);
    }
    // convergenza: ogni cella scende a spirale verso il centro
    if (uCollapse > .001){
      float cc = clamp(uCollapse * (1. + .6 * aRand.x), 0., 1.);
      cc = cc * cc * (3. - 2. * cc);
      float ang = cc * (2.2 + 5. * aRand.z);
      float cs = cos(ang), sn = sin(ang);
      P = vec3(P.x * cs - P.z * sn, P.y, P.x * sn + P.z * cs) * (1. - cc);
      n = vec3(n.x * cs - n.z * sn, n.y, n.x * sn + n.z * cs);
    }
  }

  // distorsione: la forma viene quantizzata in fasce orizzontali, come un'onda ridotta a pochi bit
  // (ogni fascia si schiaccia sul proprio livello), e le fasce scorrono di lato a scatti
  if (uSlice > .001 || uQuant > .001){
    float band = floor(P.y * 9. + .5);
    P.y = mix(P.y, band / 9., uQuant * .88);
    float sd = floor(uSliceSeed);
    P.x += (hash11(band * 7.13 + sd) - .5) * uSlice;
    P.z += (hash11(band * 3.71 + sd + 5.) - .5) * uSlice * .5;
  }

  // colore degli impulsi (cresta dell'onda) e linee nodali
  vec3 tint = vec3(0.);
  if (uImpN > .5){
    float g;
    for (int i = 0; i < 8; i++){ if (float(i) >= uImpN) break; ripple(d, uImp[i], uImpPar[i], g); tint += uImpCol[i] * g; }
  }
  vTint = tint;
  vSh = uSH > .001 ? shField(d) : 1.;
  vRand = aRand.x;

  vec4 world = modelMatrix * vec4(P, 1.);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/** Ambiente procedurale: lo studio nero riflesso dal cromo. Le luci reagiscono alle bande. */
export const ENV = /* glsl */ `
float strip(float x, float w, float s){ return smoothstep(w + s, w, abs(x)); }
float angd(float a, float b){ float d = a - b; return atan(sin(d), cos(d)); }
vec3 envMap(vec3 r, vec3 bands){
  float az = atan(r.z, r.x);
  float el = asin(clamp(r.y, -1., 1.));
  // studio nero: un filo di luce fredda all'orizzonte
  vec3 c = vec3(.006, .006, .01) + C_SILVER * .05 * strip(el, 0., .5);
  // diffusore argento a soffitto, con caduta morbida
  c += C_SILVER * 1.1 * smoothstep(.55, 1.35, el);
  // softbox principale: in alto, davanti a sinistra
  c += vec3(1., .98, .95) * 3.6 * strip(angd(az, 2.2), .5, .1) * strip(el - .55, .2, .08);
  // lama d'argento orizzontale: la riga lunga che fa leggere il cromo
  c += C_SILVER * 1.7 * strip(el - .07, .03, .025) * strip(angd(az, 1.1), 1.9, .5);
  // riempimento freddo dal lato opposto
  c += C_SILVER * .4 * strip(angd(az, .9), .3, .3) * strip(el - .25, .3, .3);
  // tubo ultravioletto verticale a destra, con il suo alone: respira coi bassi
  float uvA = angd(az, .28);
  c += C_UV * (4.5 + 7. * bands.x) * strip(uvA, .04, .03) * strip(el, .95, .12);
  c += C_UV * (.45 + 1.2 * bands.x) * strip(uvA, 0., .9) * strip(el, .5, .7);
  // tubo magenta alle spalle, a sinistra, con il suo alone: si accende con gli acuti
  float mgA = angd(az, -2.65);
  c += C_MAG * (1.6 + 7. * bands.z) * strip(mgA, .03, .03) * strip(el - .1, .8, .12);
  c += C_MAG * (.22 + .9 * bands.z) * strip(mgA, 0., .8) * strip(el - .1, .4, .7);
  // lama blu orizzontale bassa, con il suo alone
  float blA = strip(angd(az, 1.4), 1.6, .4);
  c += C_BLUE * (2. + 2.5 * bands.y) * strip(el + .6, .03, .03) * blA;
  c += C_BLUE * (.3 + .5 * bands.y) * strip(el + .6, 0., .4) * blA;
  // pavimento lucido
  c += C_SILVER * .45 * strip(el + 1.15, .2, .15);
  return c;
}
`;

export const MATTER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uBands;
uniform float uFlat;
uniform float uFade;
uniform float uSH;
uniform float uFilm;
uniform float uInner;
uniform float uClosed;
uniform float uHot;
uniform float uPlate;
uniform float uPlateGlow;
uniform vec3 uAmp;

varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vTint;
varying float vSh;
varying float vRand;
varying float vCh;
varying vec3 vDir;

${PALETTE}
${glsl.color}
${ENV}
${HIGH_FIELD}

void main(){
  bool back = !gl_FrontFacing;
  if (back && uClosed > .5) discard;
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 N = normalize(vNormal);
  // punte degli acuti: la normale si piega pixel per pixel con il gradiente esatto del campo
  float hk = uAmp.z * uBands.z * (1. - uPlate);
  if (hk > .0005){
    vec3 g = highField(normalize(vDir), uTime).xyz;
    N = normalize(N - hk * (g - N * dot(g, N)));
  }
  if (back) N = -N;
  if (uFlat > .001){
    vec3 fn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (dot(fn, V) < 0.) fn = -fn;
    N = normalize(mix(N, fn, uFlat));
  }
  float ndv = clamp(dot(N, V), 0., 1.);
  vec3 R = reflect(-V, N);
  vec3 env = envMap(R, uBands);
  float fres = pow(1. - ndv, 5.);
  vec3 col = env * mix(vec3(.62, .64, .7), vec3(1.), fres);
  // film sottile: iridescenza solo a incidenza radente, mai sul corpo
  vec3 film = thinFilm(ndv, 2.1 + vRand * .5);
  col *= mix(vec3(1.), film * 1.6, uFilm * smoothstep(.5, 0., ndv));
  // lastra: metallo scuro; i ventri della vibrazione si accendono di ultravioletto, le linee nodali restano nere
  if (uPlate > .001){
    float a = abs(vCh) * .5;
    vec3 plate = col * .1 + (C_UV * .5 + C_BLUE * .1) * a * a * a * uPlateGlow + C_SILVER * .015;
    col = mix(col, plate, uPlate);
  }
  // interno delle schegge: metallo in ombra, acceso dal nucleo ultravioletto
  if (back) col = col * .2 + C_UV * uInner * (.35 + 1.2 * uBands.x) * (1. - uPlate);
  // linee nodali dell'onda stazionaria: dove la superficie resta ferma
  if (uSH > .001){
    float w = fwidth(vSh) * 1.3 + .01;
    col += (C_UV * 2.6 + C_MAG * .5) * (1. - smoothstep(0., w, abs(vSh))) * uSH;
  }
  col += vTint;
  col += col * uHot;
  gl_FragColor = vec4(col * uFade, 1.);
}
`;

/** Nucleo: la luce che si vede tra le schegge quando la materia si apre. */
export const CORE_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const CORE_FRAG = /* glsl */ `
uniform float uGlow; uniform vec3 uBands; uniform float uTime;
varying vec3 vN; varying vec3 vW;
${PALETTE}
void main(){
  vec3 V = normalize(cameraPosition - vW);
  float f = pow(clamp(dot(normalize(vN), V), 0., 1.), 1.6);
  float k = .5 + .5 * sin(vW.y * 5. + uTime * 1.3 + vW.x * 3.);
  vec3 col = mix(C_UV, C_MAG, k * (.25 + .5 * uBands.z)) * (1.3 + 3.2 * uBands.x) * f;
  gl_FragColor = vec4(col * uGlow, 1.);
}`;
