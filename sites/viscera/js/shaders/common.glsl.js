// VISCERA — blocchi GLSL comuni a tutte le scene.
// La palette vive qui in lineare (i colori del brief sono sRGB): nero organico, verde bioluminescente,
// verde profondo, bianco microscopico. Nessun altro colore entra nelle scene, tranne l'iridescenza
// a film sottile che vive solo sulle membrane.
import { glsl } from '../../_shared/engine/vol3/index.js';

export const PALETTE = /* glsl */ `
const vec3 BLACK = vec3(.0009, .0018, .0015);   /* #030605 */
const vec3 BIO   = vec3(.047, 1., .36);         /* #3dffa2 */
const vec3 DEEP  = vec3(.0033, .047, .025);     /* #0b3d2c */
const vec3 WHITE = vec3(.85, .91, .86);         /* #eef5ef */
`;

// Il "mezzo": ciò che si vede quando la camera è immersa nel citoplasma. È funzione della sola direzione
// in spazio vista (x destra, y alto) e del tempo, non della posizione nel mondo: per questo due scene con
// camere diverse producono la stessa immagine quando sono completamente immerse nel mezzo, e il passaggio
// da una scala all'altra può essere un taglio invisibile invece di una dissolvenza al nero.
export const INTERIOR = /* glsl */ `
vec3 interior(vec3 v, float t){
  float up = v.y * .5 + .5;
  vec3 c = mix(DEEP * .3, BIO * .06, smoothstep(.05, 1., up));
  float n  = vnoise(vec3(v.xy * 3.2 + vec2(t * .03, -t * .02), t * .05));
  float n2 = vnoise(vec3(v.xy * 7.5 - vec2(t * .02, t * .04), 4. + t * .07));
  c += BIO * .045 * smoothstep(.45, .9, n) * (.4 + .6 * up);  /* caustiche lente */
  c *= .72 + .55 * n2;
  c += BIO * .03 * exp(-dot(v.xy, v.xy) * 5.);                /* chiarore davanti alla camera */
  return c;
}
`;

// Il fondo dietro l'organismo: nero organico con un chiarore appena percettibile al centro. Lo calcola la
// composizione a piena risoluzione (js/shaders/frame.glsl.js), non la passata di raymarching.
export const BACKDROP = /* glsl */ `
vec3 backdrop(vec2 uv, float aspect){
  vec2 q = (uv - .5) * vec2(aspect, 1.);
  return BLACK + BIO * .004 * exp(-dot(q, q) * 5.);
}
`;

// Il mezzo dell'ecosistema: acqua illuminata dall'alto, non spazio vuoto. Un gradiente verticale (chiaro
// verso la superficie, quasi nero verso il fondo), fasci di luce che scendono da un punto fuori quadro in
// alto e si aprono a ventaglio, una torbidità a grandi macchie. Tutto è ancorato alla direzione nel mondo:
// quando la camera gira o avanza, fasci e macchie scorrono nel quadro come farebbe l'acqua vera.
// È una sola quantità di luce (waterLight), calcolata dalla passata dell'organismo a risoluzione ridotta
// perché varia lentamente, e tinta dalla composizione (waterTint).
export const WATER = /* glsl */ `
const vec3 SUN = vec3(-.32, .93, .18);          /* da dove scende la luce */
float waterLight(vec3 wd, float t){
  float up = smoothstep(-.3, .34, wd.y);
  float s = mix(.1, .7, up * up);
  /* fasci: costanti lungo la direzione della luce, quindi funzione del solo angolo attorno al suo asse */
  vec3 ax = normalize(cross(SUN, vec3(0., 0., 1.)));
  vec3 ay = cross(SUN, ax);
  float ang = atan(dot(wd, ay), dot(wd, ax));
  float shaft = vnoise(vec2(ang * 11., t * .05)) * .62 + vnoise(vec2(ang * 29. + 40., t * .08)) * .38;
  s += smoothstep(.46, .82, shaft) * (.12 + .88 * up);
  float murk = vnoise(wd.xy * 7. + vec2(t * .025 + 3., -t * .015));
  return s * (.6 + .75 * murk);
}
vec3 waterTint(float s){ return (DEEP + BIO * .028) * s; }
`;

// Raggio di vista: direzione nel mondo e in spazio vista dallo stesso uv.
export const RAYS = /* glsl */ `
uniform mat4 uProjInv; uniform mat4 uViewInv;
vec3 viewDir(vec2 uv){ vec4 c = uProjInv * vec4(uv * 2. - 1., 1., 1.); return normalize(c.xyz / c.w); }
vec3 worldDir(vec3 v){ return normalize((uViewInv * vec4(v, 0.)).xyz); }
vec3 rayOrigin(){ return uViewInv[3].xyz; }
`;

export const HEAD = [glsl.hash, glsl.valueNoise, PALETTE, INTERIOR, RAYS].join('\n');
