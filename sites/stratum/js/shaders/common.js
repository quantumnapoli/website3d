// STRATUM — blocchi GLSL condivisi da terreno, pozzo e camera magmatica.
// Ogni blocco è una stringa: lo shader che lo usa include prima hash + valueNoise + fbm del nucleo condiviso.

/**
 * GRANA. Rumore di valore con interpolazione quintica e gradiente in forma chiusa, sommato in ottave a banda limitata.
 *  - quintica: il rumore e la sua derivata sono continui, quindi né il colore né la normale mostrano la griglia;
 *  - gradiente analitico: la normale si piega con la derivata vera del rilievo, calcolata per frammento. Le derivate
 *    di schermo (dFdx/dFdy) valgono per blocchi di 2×2 pixel: usate sul rumore fine davano una grana a quadretti;
 *  - banda limitata: ogni ottava entra solo se un suo periodo copre almeno tre o quattro pixel e svanisce in modo
 *    continuo prima di scendere sotto quella soglia. Da vicino si aggiungono ottave fini, da lontano la roccia si
 *    liscia senza sfarfallare;
 *  - tra un'ottava e l'altra il dominio ruota: i reticoli non si sovrappongono e la grana non ha direzioni preferite.
 * grain(x, px, ottave, ruvidità): x punto nel dominio del rumore, px unità di dominio coperte da un pixel.
 * Restituisce (valore attorno a .5, gradiente rispetto a x). Richiede hash.
 */
export const GRAIN = /* glsl */ `
#ifndef GRAIN_OCTAVES
#define GRAIN_OCTAVES 6
#endif
vec4 noised(vec3 x){
  vec3 i = floor(x), w = x - i;
  vec3 u = w * w * w * (w * (w * 6. - 15.) + 10.);
  vec3 du = 30. * w * w * (w * (w - 2.) + 1.);
  float a = hash13(i), b = hash13(i + vec3(1, 0, 0)), c = hash13(i + vec3(0, 1, 0)), d = hash13(i + vec3(1, 1, 0));
  float e = hash13(i + vec3(0, 0, 1)), f = hash13(i + vec3(1, 0, 1)), g = hash13(i + vec3(0, 1, 1)), h = hash13(i + vec3(1, 1, 1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}
const mat3 GRAIN_ROT = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
// gain: quanto pesa ogni ottava rispetto alla precedente (.5 = fbm classico, di più = grana più minuta);
// rough: di quanto si attenua, in più, la pendenza delle ottave fini (1 = nessuna attenuazione)
vec4 grain(vec3 x, float px, int octaves, float gain, float rough){
  float amp = 1. - gain, f = 1., g = 1., v = 0.;
  vec3 d = vec3(0.);
  // il reticolo parte già ruotato rispetto agli assi del mondo: su una parete piana le celle non fanno scacchiera.
  // m è la jacobiana accumulata: riporta il gradiente di ogni ottava nel dominio di partenza
  mat3 m = GRAIN_ROT;
  x = GRAIN_ROT * x;
  for (int i = 0; i < GRAIN_OCTAVES; i++){
    if (i >= octaves) break;
    // un'ottava è piena finché il suo periodo copre almeno ~4 pixel e si spegne a due
    float k = 1. - smoothstep(.24, .5, px * f);
    if (k <= 0.) break;                    // le ottave successive sono ancora più fitte: sotto il pixel, valgono la loro media
    vec4 n = noised(x);
    v += amp * k * (n.x - .5);
    d += (amp * k * g) * (n.yzw * m);
    x = GRAIN_ROT * x * 2.02 + vec3(11.3, 7.1, 3.7);
    m = GRAIN_ROT * m * 2.02;
    f *= 2.02; amp *= gain; g *= rough;
  }
  return vec4(.5 + v, d);
}
// piega la normale con il gradiente (in unità di mondo) di un rilievo: equivale al bump dalle derivate, ma per frammento
vec3 tiltNormal(vec3 N, vec3 g, float k){ return normalize(N - k * (g - N * dot(g, N))); }
`;

/**
 * STRATI. La roccia non ha texture: il colore è una funzione della posizione.
 *  1. strataS(p)  coordinata stratigrafica = quota + pieghe (somme di seni: identica alla versione JS in world.js);
 *  2. strataU(s)  rimappa s in modo monotòno ma irregolare: gli strati hanno spessori diversi;
 *  3. floor(u)    indice dell'unità → colore, durezza e velocità delle onde da una tabella di 16 voci (uniform);
 *  4. laminazioni: righe sottili dentro l'unità, attenuate con fwidth quando scendono sotto il pixel (niente moiré);
 *  5. giunto di strato: linea scura dove cambia l'unità, larga almeno un pixel e sfumata con fwidth;
 *  6. scalino: tra un'unità tenera e una dura la parete fa uno smusso. La sua pendenza è nota in forma chiusa
 *     (strataHardD): la normale si piega per frammento e il confine resta netto ma liscio, senza puntini.
 */
export const STRATA = /* glsl */ `
uniform vec3 uPal[16];
uniform vec2 uUnit[16];
float strataS(vec3 p){
  return p.y + 1.9 * sin(p.x * .043 + p.z * .021 + .7) + 1.2 * sin(p.z * .067 - p.x * .018 + 2.3) + .5 * sin(p.x * .13 + p.z * .11) + p.x * .03;
}
float strataU(float s){ return s * .5 + .6 * sin(s * .31 + 1.2) + .25 * sin(s * .83 + .4); }
// scritte da strataColor. Sono pendenze lungo la coordinata stratigrafica, note in forma chiusa: la normale si piega
// senza derivate di schermo, quindi il rilievo non si spezza in blocchi di 2×2 pixel.
float strataLamD = 0.;    // laminazioni (−1…1)
float strataHardD = 0.;   // smusso tra due unità di durezza diversa
// velocità delle onde nelle due unità a cavallo del giunto e peso della seconda: il fronte si calcola per ciascuna
// e si mescola, così sul confine non compaiono velocità intermedie (che accendevano puntini lungo i giunti)
vec2 strataSpeed = vec2(1.); float strataMix = 0.;
vec3 strataNormal(vec3 N, float kLam, float kHard){
  return normalize(N - (kLam * strataLamD + kHard * strataHardD) * (vec3(0., 1., 0.) - N * N.y));
}
// fw = quanto varia s in un pixel. È un parametro, non un fwidth interno: dove s ha un salto (i piani di faglia)
// chi chiama passa la larghezza della coordinata continua, e la funzione si può usare anche dentro un ramo
vec3 strataColorW(float s, float fw, out float hard, out float speed, out float lam){
  float u = strataU(s);
  float du = .5 + .186 * cos(s * .31 + 1.2) + .2075 * cos(s * .83 + .4);
  float id = floor(u), f = u - id;
  int i0 = int(mod(id, 16.)), i1 = int(mod(id + 1., 16.));
  float fu = fw * du;                      // = fwidth(u): u è funzione monotòna di s
  float aa = clamp(fu * 1.5, .003, .5);
  float k = smoothstep(1. - aa, 1., f);
  vec3 c = mix(uPal[i0], uPal[i1], k);
  vec2 un = mix(uUnit[i0], uUnit[i1], k);
  hard = un.x; speed = un.y;
  strataSpeed = vec2(uUnit[i0].y, uUnit[i1].y); strataMix = k;
  // smusso centrato sul giunto: largo una quantità fissa di roccia, mai meno di tre pixel
  float wl = min(max(.1, fu * 3.), .5);
  float dh, t;
  if (f > .5){ dh = uUnit[i1].x - uUnit[i0].x; t = (f - 1. + wl * .5) / wl; }
  else { dh = uUnit[i0].x - uUnit[int(mod(id - 1., 16.))].x; t = (f + wl * .5) / wl; }
  t = clamp(t, 0., 1.);
  strataHardD = dh * 6. * t * (1. - t) / wl * du;
  float g1 = s * 17. + 2.5 * sin(s * 1.9), g2 = s * 53. + 1.7 * sin(s * 7.3);
  // le laminazioni svaniscono prima di scendere sotto i quattro pixel per periodo: niente moiré
  float f1 = (1. - smoothstep(.02, .07, fw)) * .6, f2 = (1. - smoothstep(.007, .024, fw)) * .4;
  lam = sin(g1) * f1 + sin(g2) * f2;
  strataLamD = cos(g1) * f1 + cos(g2) * f2;
  c *= 1. + lam * .1 * (.5 + hard);
  float w = max(.03, aa * .6);
  float joint = 1. - smoothstep(w, w + aa + .01, min(f, 1. - f));
  c *= 1. - joint * .5;
  return c;
}
vec3 strataColor(float s, out float hard, out float speed, out float lam){
  return strataColorW(s, fwidth(s), hard, speed, lam);
}
`;

/**
 * ONDE SISMICHE. Due famiglie partono dall'ipocentro a intervalli regolari:
 *  P (compressione): veloci, un fronte sottile e doppio, color rame ossidato;
 *  S (taglio): più lente, un fronte largo e increspato, arancione magmatico.
 * Il raggio del fronte è tempo × velocità × velocità relativa dello strato in cui cade il frammento:
 * nelle unità lente il fronte resta indietro, in quelle veloci avanza, e l'anello si spezza ai giunti.
 * Niente simulazione: è una funzione di distanza e tempo, quindi costa pochissimo e non ha stato.
 */
export const WAVES = /* glsl */ `
uniform vec3 uHypo; uniform float uWaveT; uniform float uWaveOn; uniform vec3 uColP; uniform vec3 uColS;
vec3 seismic(vec3 pr, float speed){
  if (uWaveOn < .002) return vec3(0.);
  float d = distance(pr, uHypo);
  const float T = 4.4;
  vec3 e = vec3(0.);
  for (int k = 0; k < 2; k++){
    float tau = mod(uWaveT + float(k) * T * .5, T);
    float life = smoothstep(0., .2, tau) * (1. - smoothstep(T * .7, T, tau));
    float rp = tau * 12.5 * speed;
    float rs = tau * 7.2 * speed;
    float wp = exp(-pow((d - rp) / .2, 2.)) + .55 * exp(-pow((d - rp + .75) / .14, 2.));
    float ws = exp(-pow((d - rs) / .55, 2.)) * (.62 + .38 * sin((d - rs) * 13.));
    e += (uColP * wp * 1.5 + uColS * ws * 2.) * life;
  }
  e *= 1. / (1. + d * d * .0022);
  // l'ipocentro: un punto incandescente
  e += uColS * 3. * exp(-d * d * 2.2);
  return e * uWaveOn;
}
// fronte nella roccia stratificata: sul giunto si mescolano i fronti delle due unità (va incluso dopo STRATA e
// chiamato dopo strataColor)
vec3 seismicStrata(vec3 pr){
  if (uWaveOn < .002) return vec3(0.);
  if (strataMix <= .001) return seismic(pr, strataSpeed.x);
  if (strataMix >= .999) return seismic(pr, strataSpeed.y);
  return mix(seismic(pr, strataSpeed.x), seismic(pr, strataSpeed.y), strataMix);
}
`;

/** Rilievo dalle derivate di un'altezza procedurale (Mikkelsen): niente normal map, niente tangenti. */
export const BUMP = /* glsl */ `
vec3 bumpNormal(vec3 p, vec3 N, float h, float k){
  vec3 dpx = dFdx(p), dpy = dFdy(p);
  float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dpy, N), r2 = cross(N, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * N - k * g);
}
`;

/**
 * NEBBIA DI SUPERFICIE ("volumetrica simulata"). La densità decresce con la quota in modo esponenziale, quindi lo
 * spessore ottico lungo il raggio camera → frammento ha una soluzione analitica (niente marcia nel volume).
 * Un rumore animato campionato a due terzi del raggio la rende disomogenea; verso il sole la nebbia si accende
 * (diffusione in avanti).
 */
export const FOG_SURFACE = /* glsl */ `
uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uFogDen; uniform float uFogH; uniform float uFogY; uniform vec3 uSunDir; uniform float uTime;
float fogAmount(vec3 p, out float sunK){
  // sotto la base della nebbia la densità non cresce più: dentro la frattura l'aria è limpida e le pareti si leggono
  p.y = max(p.y, uFogY - 1.5);
  vec3 rd = p - cameraPosition; float dist = length(rd); rd /= dist;
  float a = uFogDen * exp(-(cameraPosition.y - uFogY) / uFogH);
  float k = rd.y * dist / uFogH;
  float od = a * dist * (abs(k) > 1e-3 ? (1. - exp(-k)) / k : 1.);
  vec3 q = cameraPosition + rd * dist * .66;
  float n = vnoise(vec3(q.xz * .035 + vec2(uTime * .02, 0.), q.y * .12 + uTime * .015));
  od *= .5 + n * 1.1;
  sunK = pow(max(dot(rd, uSunDir), 0.), 20.);
  return 1. - exp(-od);
}
vec3 applyFog(vec3 col, vec3 p){
  float sunK; float f = fogAmount(p, sunK);
  return mix(col, mix(uFogCol, uFogSun, sunK), f);
}
`;

/**
 * NEBBIA DEL SOTTOSUOLO. Nel pozzo la densità non dipende dalla quota ma dalla zona in cui si trova la macchina:
 * colore e densità arrivano già interpolati da JS (pulviscolo beige, aria asciutta, foschia di calore…).
 */
export const FOG_DEEP = /* glsl */ `
uniform vec3 uFogCol; uniform float uFogDen;
vec3 applyFog(vec3 col, vec3 p){
  float d = distance(p, cameraPosition);
  return mix(uFogCol, col, exp(-d * uFogDen));
}
`;

/** CALORE. Rampa da corpo nero semplificata: rosso cupo → arancione magmatico → giallo. Sopra 1 lavora il bloom. */
export const HEAT = /* glsl */ `
vec3 heatColor(float e){
  vec3 c = mix(vec3(.5, .02, .0), vec3(1., .22, .03), smoothstep(0., .55, e));
  c = mix(c, vec3(1., .52, .15), smoothstep(.55, 1.15, e));
  return c * e * (.85 + 1.35 * e);
}
`;

/**
 * FARO DELLA MACCHINA. Una luce solidale alla camera: parte da un punto appena scostato dall'obiettivo (così le
 * superfici hanno un minimo di modellato), punta dove guarda la macchina, si attenua con la distanza e ha un cono
 * morbido. Sotto il primo tratto del pozzo è l'unica luce che non viene dalla roccia stessa.
 */
export const LAMP = /* glsl */ `
uniform vec3 uLampPos; uniform vec3 uLampDir; uniform vec3 uLampCol; uniform float uLamp;
vec3 lampLight(vec3 p, vec3 N, out vec3 L, out float att){
  vec3 d = uLampPos - p; float dist = length(d); L = d / dist;
  float cone = smoothstep(.5, .97, dot(-L, uLampDir));
  // vicino all'obiettivo la luce è tenuta bassa: le pareti accanto alla macchina non devono bruciare
  att = uLamp * (.03 + .97 * cone) * mix(.04, 1., smoothstep(2., 14., dist)) / (1. + dist * .05 + dist * dist * .008);
  return uLampCol * att * max(dot(N, L), 0.);
}
`;
