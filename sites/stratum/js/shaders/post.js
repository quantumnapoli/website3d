// STRATUM — passata finale (shade): la scena arriva in HDR lineare con il bloom già sommato.
//  1. foschia di calore: nella zona magmatica l'immagine è rifratta da un rumore che sale (più forte in basso,
//     dove sta la fonte di calore). È una distorsione delle uv, non un velo di colore;
//  2. esposizione per zona + tone mapping ACES (nel target HDR quello del renderer non si applica);
//  3. grana leggera nei mezzitoni e vignettatura fotografica. Niente fasce cinematografiche.
export const SHADE = /* glsl */ `
uniform float uHeat; uniform float uExposure; uniform float uGrain; uniform float uVignette;
float hn(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y);
}
vec3 shade(vec2 uv){
  vec2 q = uv;
  if (uHeat > .002){
    vec2 a = vec2(uv.x * uAspect, uv.y);
    float n1 = hn(a * vec2(9., 5.) + vec2(0., -uTime * 1.3));
    float n2 = hn(a * vec2(21., 12.) + vec2(3., -uTime * 2.1));
    vec2 off = (vec2(n1, n2) - .5) * .012 * uHeat * (.3 + .7 * (1. - uv.y));
    q = clamp(uv + off, .001, .999);
  }
  vec3 c = scene(q) * uExposure;
  c = toSRGB(tonemapACES(c));
  float g = hash12(gl_FragCoord.xy + fract(uTime * 7.13) * 251.) - .5;
  c += g * uGrain * (1. - .6 * luma(c));
  vec2 d = uv - .5; d.x *= .82;
  c *= 1. - uVignette * smoothstep(.28, .98, length(d) * 1.32);
  return max(c, 0.);
}
`;
