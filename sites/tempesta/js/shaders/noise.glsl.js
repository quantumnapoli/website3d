// TEMPESTA — volume di rumore 3D ripetibile (64³, RGBA8), generato una volta sulla GPU, una fetta per draw.
//
// Perché una texture: il raymarching delle nuvole legge la densità centinaia di volte per pixel. Calcolare il
// rumore in modo procedurale a ogni lettura costa decine di hash; una lettura trilineare da una texture 3D ne
// costa una sola. La texture si ripete (wrap) in tutte le direzioni: ogni rumore qui sotto è periodico, con il
// reticolo ripiegato in aritmetica intera (niente cuciture da arrotondamento) e un hash intero (PCG a tre
// componenti, Jarzynski e Olano, "Hash Functions for GPU Rendering") che non lascia direzioni privilegiate.
//
//   R  Perlin-Worley: la forma delle nubi (masse rotonde, "a cavolfiore"), distribuita attorno a 0,5
//   G  Worley invertito ad alta frequenza: erode i bordi (dettaglio)
//   B  rumore a gradiente più fine: raggi dell'aurora, schiuma, venature della sabbia
//   A  rumore a gradiente molto dolce: grandi masse, mappa meteo, nastri dell'aurora, dune
export const noiseFrag = /* glsl */ `
uniform float uZ;
varying vec2 vUv;

vec3 h33(ivec3 c, int seed){
  uvec3 v = uvec3(c + ivec3(seed * 37 + 11, seed * 59 + 5, seed * 83 + 23));
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v) * (1. / 4294967295.);
}
ivec3 wrap(ivec3 c, int per){ return ((c % per) + per) % per; }

// rumore a gradiente periodico (per celle per lato)
float gdot(ivec3 i, vec3 f, ivec3 o, int per, int seed){
  vec3 g = normalize(h33(wrap(i + o, per), seed) * 2. - 1. + 1e-4);
  return dot(g, f - vec3(o));
}
float gnoise(vec3 p, int per, int seed){
  vec3 fl = floor(p); ivec3 i = ivec3(fl); vec3 f = p - fl;
  vec3 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = mix(mix(gdot(i, f, ivec3(0, 0, 0), per, seed), gdot(i, f, ivec3(1, 0, 0), per, seed), u.x), mix(gdot(i, f, ivec3(0, 1, 0), per, seed), gdot(i, f, ivec3(1, 1, 0), per, seed), u.x), u.y);
  float b = mix(mix(gdot(i, f, ivec3(0, 0, 1), per, seed), gdot(i, f, ivec3(1, 0, 1), per, seed), u.x), mix(gdot(i, f, ivec3(0, 1, 1), per, seed), gdot(i, f, ivec3(1, 1, 1), per, seed), u.x), u.y);
  return mix(a, b, u.z);
}
// Worley periodico invertito: 1 al centro della cella, 0 sui bordi
float worley(vec3 p, int per, int seed){
  vec3 fl = floor(p); ivec3 i = ivec3(fl); vec3 f = p - fl; float d = 1.;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    ivec3 g = ivec3(x, y, z);
    vec3 r = vec3(g) + h33(wrap(i + g, per), seed) - f;
    d = min(d, dot(r, r));
  }
  return 1. - clamp(sqrt(d), 0., 1.);
}

void main(){
  vec3 p = vec3(vUv, uZ);
  float g3 = gnoise(p * 3., 3, 1), g6 = gnoise(p * 6., 6, 2), g12 = gnoise(p * 12., 12, 3);
  float g4 = gnoise(p * 4., 4, 4), g8 = gnoise(p * 8., 8, 5), g16 = gnoise(p * 16., 16, 6);
  float w4 = worley(p * 4., 4, 7), w8 = worley(p * 8., 8, 8), w16 = worley(p * 16., 16, 9);

  // Perlin-Worley (Schneider, "Real-time volumetric cloudscapes"): il Perlin dà la continuità, il Worley gonfia
  // le masse. Guadagno e soglia portano l'istogramma a riempire 0..1 attorno a 0,5: così la "copertura" del
  // simulatore corrisponde davvero alla frazione di cielo coperta.
  float perlin = (g4 * .55 + g8 * .3 + g16 * .15) * 1.9;
  float wfbm = w4 * .6 + w8 * .27 + w16 * .13;
  float shape = clamp(.4 + perlin * .86 + (wfbm - .36) * 1.3, 0., 1.);

  float detail = clamp((w8 * .6 + w16 * .4 - .12) * 1.5, 0., 1.);
  float fine = clamp((g8 * .55 + g16 * .45) * 1.75 + .5, 0., 1.);
  float soft = clamp((g3 * .55 + g6 * .32 + g12 * .13) * 2.1 + .54, 0., 1.);
  gl_FragColor = vec4(shape, detail, fine, soft);
}
`;
