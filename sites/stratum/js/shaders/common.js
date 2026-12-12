// STRATUM — blocchi GLSL condivisi da terreno, pozzo e camera magmatica.
// Ogni blocco è una stringa: lo shader che lo usa include prima hash + valueNoise + fbm del nucleo condiviso.

/**
 * STRATI. La roccia non ha texture: il colore è una funzione della posizione.
 *  1. strataS(p)  coordinata stratigrafica = quota + pieghe (somme di seni: identica alla versione JS in world.js);
 *  2. strataU(s)  rimappa s in modo monotòno ma irregolare: gli strati hanno spessori diversi;
 *  3. floor(u)    indice dell'unità → colore, durezza e velocità delle onde da una tabella di 16 voci (uniform);
 *  4. laminazioni: righe sottili dentro l'unità, attenuate con fwidth quando scendono sotto il pixel (niente moiré);
 *  5. giunto di strato: linea scura dove cambia l'unità.
 */
export const STRATA = /* glsl */ `
uniform vec3 uPal[16];
uniform vec2 uUnit[16];
float strataS(vec3 p){
  return p.y + 1.9 * sin(p.x * .043 + p.z * .021 + .7) + 1.2 * sin(p.z * .067 - p.x * .018 + 2.3) + .5 * sin(p.x * .13 + p.z * .11) + p.x * .03;
}
float strataU(float s){ return s * .5 + .6 * sin(s * .31 + 1.2) + .25 * sin(s * .83 + .4); }
// pendenza delle laminazioni (−1…1), scritta da strataColor: è nota in forma chiusa, quindi la normale si piega
// senza derivate di schermo e il rilievo non si spezza in blocchi di 2×2 pixel
float strataLamD = 0.;
vec3 lamNormal(vec3 N, float k){ return normalize(N - k * strataLamD * (vec3(0., 1., 0.) - N * N.y)); }
vec3 strataColor(float s, out float hard, out float speed, out float lam){
  float u = strataU(s);
  float id = floor(u), f = u - id;
  int i0 = int(mod(id, 16.)), i1 = int(mod(id + 1., 16.));
  float aa = clamp(fwidth(u) * 1.5, .003, .5);
  float k = smoothstep(1. - aa, 1., f);
  vec3 c = mix(uPal[i0], uPal[i1], k);
  vec2 un = mix(uUnit[i0], uUnit[i1], k);
  hard = un.x; speed = un.y;
  float fw = fwidth(s);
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
