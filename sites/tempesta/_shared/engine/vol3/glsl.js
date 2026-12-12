// Vol. 03 — libreria GLSL condivisa (stringhe da comporre negli shader dei siti).
// Ogni blocco è indipendente: si include solo ciò che serve, per tenere corti i tempi di compilazione.
// Convenzione: i nomi non hanno prefisso; chi li include evita di ridefinirli.

/** Hash senza seni (Dave Hoskins): stabili tra GPU diverse, niente pattern a bande su mobile. */
export const hash = /* glsl */ `
float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec3 hash33(vec3 p3){ p3 = fract(p3 * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yxx) * p3.zyx); }
`;

/** Value noise 2D/3D con interpolazione quintica: economico, adatto a fbm con molte ottave. */
export const valueNoise = /* glsl */ `
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float vnoise(vec3 p){
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3. - 2. * f);
  float n000 = hash13(i), n100 = hash13(i + vec3(1, 0, 0)), n010 = hash13(i + vec3(0, 1, 0)), n110 = hash13(i + vec3(1, 1, 0));
  float n001 = hash13(i + vec3(0, 0, 1)), n101 = hash13(i + vec3(1, 0, 1)), n011 = hash13(i + vec3(0, 1, 1)), n111 = hash13(i + vec3(1, 1, 1));
  return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y), mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}
`;

/** Simplex noise 3D (Ian McEwan / Stefan Gustavson, licenza MIT): uscita in [-1, 1]. */
export const simplex3 = /* glsl */ `
vec4 _permute(vec4 x){ return mod(((x * 34.) + 1.) * x, 289.); }
vec4 _taylorInvSqrt(vec4 r){ return 1.79284291400159 - .85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1. / 6., 1. / 3.); const vec4 D = vec4(0., .5, 1., 2.);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1. - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.);
  vec4 p = _permute(_permute(_permute(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
  float n_ = 1. / 7.; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49. * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7. * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1. - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2. + 1.; vec4 s1 = floor(b1) * 2. + 1.; vec4 sh = -step(h, vec4(0.));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = _taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.); m = m * m;
  return 42. * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/** fbm su value noise: FBM_OCTAVES va definito prima dell'inclusione (default 5). Richiede hash + valueNoise. */
export const fbm = /* glsl */ `
#ifndef FBM_OCTAVES
#define FBM_OCTAVES 5
#endif
float fbm(vec2 p){
  float a = .5, s = 0.; mat2 r = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < FBM_OCTAVES; i++){ s += a * vnoise(p); p = r * p * 2.02; a *= .5; }
  return s;
}
float fbm(vec3 p){
  float a = .5, s = 0.;
  for (int i = 0; i < FBM_OCTAVES; i++){ s += a * vnoise(p); p = p * 2.02 + vec3(11.3, 7.1, 3.7); a *= .5; }
  return s;
}
`;

/** Rumore a creste (ridged): creste montuose, vene, fulmini. Richiede hash + valueNoise. */
export const ridged = /* glsl */ `
float ridged(vec2 p, int oct){
  float a = .5, s = 0., w = 1.; mat2 r = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < oct; i++){ float n = 1. - abs(vnoise(p) * 2. - 1.); n *= n; s += n * a * w; w = clamp(n * 1.6, 0., 1.); p = r * p * 2.03; a *= .5; }
  return s;
}
`;

/** Rumore cellulare (Worley) 2D e 3D: vec2(distanza al più vicino, distanza al secondo). Richiede hash. */
export const worley = /* glsl */ `
vec2 worley(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)); vec2 o = hash22(i + g); float d = length(g + o - f);
    if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2);
}
vec2 worley(vec3 p){
  vec3 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec3 g = vec3(float(x), float(y), float(z)); vec3 o = hash33(i + g); float d = length(g + o - f);
    if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2);
}
`;

/** Curl noise 3D a divergenza nulla (per campi di flusso di particelle). Richiede simplex3. */
export const curl = /* glsl */ `
vec3 _snoiseVec3(vec3 x){ return vec3(snoise(x), snoise(x + vec3(31.4, -17.3, 9.2)), snoise(x + vec3(-11.7, 23.1, 41.9))); }
vec3 curlNoise(vec3 p){
  const float e = .1; vec3 dx = vec3(e, 0., 0.), dy = vec3(0., e, 0.), dz = vec3(0., 0., e);
  vec3 px0 = _snoiseVec3(p - dx), px1 = _snoiseVec3(p + dx), py0 = _snoiseVec3(p - dy), py1 = _snoiseVec3(p + dy), pz0 = _snoiseVec3(p - dz), pz1 = _snoiseVec3(p + dz);
  float x = py1.z - py0.z - pz1.y + pz0.y, y = pz1.x - pz0.x - px1.z + px0.z, z = px1.y - px0.y - py1.x + py0.x;
  return normalize(vec3(x, y, z) / (2. * e) + 1e-5);
}
`;

/** Primitive SDF e operatori (Inigo Quilez, licenza MIT). */
export const sdf = /* glsl */ `
float sdSphere(vec3 p, float r){ return length(p) - r; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float sdRoundBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float sdEllipsoid(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float sdGyroid(vec3 p, float scale, float thickness, float bias){ p *= scale; return abs(dot(sin(p), cos(p.zxy)) - bias) / scale - thickness; }
float opUnion(float a, float b){ return min(a, b); }
float opSub(float a, float b){ return max(a, -b); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k * (1. / 6.); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

/** Colore: palette a coseni, tone mapping, spazio colore, dithering. */
export const color = /* glsl */ `
vec3 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d){ return a + b * cos(6.28318 * (c * t + d)); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 tonemapACES(vec3 x){ x *= .6; const float a = 2.51, b = .03, c = 2.43, d = .59, e = .14; return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0., 1.); }
vec3 tonemapReinhard(vec3 x){ return x / (1. + luma(x)); }
/* Tony McMapface-like filmico morbido: comprime gli estremi senza saturarli (adatto a scene chiare) */
vec3 tonemapSoft(vec3 x){ x = max(x, 0.); vec3 y = x / (x + .155) * 1.019; return clamp(y, 0., 1.); }
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
/* Rumore a gradiente interleaved (Jimenez): dithering a costo quasi nullo contro il banding dei gradienti scuri */
float ign(vec2 px){ return fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715)))); }
vec3 thinFilm(float cosTheta, float thickness){ return .5 + .5 * cos(6.28318 * (thickness * cosTheta + vec3(0., .33, .67))); }
`;

/** Vertex shader per il triangolo a tutto schermo (geometria di post.js: 3 vertici in clip space). */
export const fullscreenVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }
`;

/** Ricostruzione del raggio di vista da uv (0..1) con le matrici inverse della camera. */
export const cameraRay = /* glsl */ `
uniform mat4 uProjInv; uniform mat4 uViewInv;
vec3 rayDir(vec2 uv){
  vec4 c = uProjInv * vec4(uv * 2. - 1., 1., 1.);
  return normalize((uViewInv * vec4(normalize(c.xyz / c.w), 0.)).xyz);
}
vec3 rayOrigin(){ return uViewInv[3].xyz; }
`;

export const all = [hash, valueNoise, simplex3, fbm, ridged, worley, sdf, color].join('\n');
