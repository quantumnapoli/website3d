// FREQUENZA — passata finale (dopo il bloom): è qui che l'immagine prende il suo carattere.
//   · aberrazione cromatica radiale legata agli acuti (uCA)
//   · Distortion: strappi orizzontali a scatti (uTear), separazione RGB (uSplit), riduzione dei livelli (uCrush)
//   · tone mapping ACES, vignettatura leggera, nero che resta nero
// Con prefers-reduced-motion la regia tiene a zero strappi e lampi.
export const SHADE = /* glsl */ `
uniform float uCA;
uniform float uTear;
uniform float uSplit;
uniform float uCrush;
uniform float uSeed;
uniform float uFlash;

vec3 shade(vec2 uv){
  vec2 p = uv;
  if (uTear > .001){
    // fasce di righe: alcune scattano di lato, come un nastro che perde il sincronismo
    float band = floor(p.y * 26. + uSeed * 3.);
    float pick = hash12(vec2(band, floor(uSeed)));
    float on = step(1. - uTear * .4, pick);
    p.x += on * (hash12(vec2(band * 1.7, floor(uSeed) + 9.)) - .5) * .16 * uTear;
    float thin = step(.985 - uTear * .02, hash12(vec2(floor(p.y * 180.), floor(uSeed * 2.))));
    p.x += thin * .03 * uTear;
  }
  vec2 c = p - .5;
  vec2 off = c * (uCA * (.006 + dot(c, c) * .05)) + vec2(uSplit * .011, 0.);
  vec3 col = vec3(scene(p + off).r, scene(p).g, scene(p - off).b);
  col += uFlash * vec3(.35, .2, .6);
  // i riflessi più forti virano al bianco invece di saturare il canale
  float l = luma(col);
  col = mix(col, vec3(l), smoothstep(2., 12., l) * .55);
  col = tonemapACES(col * 1.05);
  if (uCrush > .001){
    float q = mix(48., 4., uCrush);
    col = mix(col, floor(col * q + .5) / q, uCrush);
  }
  col *= 1. - .22 * smoothstep(.25, .95, dot(c, c) * 2.);
  return toSRGB(col);
}
`;
