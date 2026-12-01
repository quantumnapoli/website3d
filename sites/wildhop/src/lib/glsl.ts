// Frammenti GLSL condivisi da tutti i materiali della scena.

// Simplex noise 3D (Ian McEwan / Ashima Arts, licenza MIT).
export const NOISE = /* glsl */ `
vec3 wh_mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 wh_mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 wh_permute(vec4 x){ return wh_mod289(((x * 34.0) + 1.0) * x); }
vec4 wh_taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = wh_mod289(i);
  vec4 p = wh_permute(wh_permute(wh_permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = wh_taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export const MATH = /* glsl */ `
#define WH_TAU 6.28318530718
float wh_hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float wh_sat(float x){ return clamp(x, 0.0, 1.0); }
float wh_ease(float x){ x = wh_sat(x); return x * x * (3.0 - 2.0 * x); }
float wh_easeOut(float x){ x = wh_sat(x); return 1.0 - (1.0 - x) * (1.0 - x) * (1.0 - x); }
// ritardo per elemento: ogni particella parte in un momento diverso ma tutte arrivano a 1 quando k = 1
float wh_stagger(float k, float seed, float spread){ return wh_sat((k * (1.0 + spread) - seed * spread)); }
mat2 wh_rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 wh_rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
// rotazione attorno a un asse qualsiasi (Rodrigues)
vec3 wh_rotAxis(vec3 p, vec3 axis, float a){
  float c = cos(a), s = sin(a);
  return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
}
`;

// Posizione degli ingredienti (luppoli, malto, gocce) in funzione dello scroll.
// seed.x = raggio, seed.y = angolo, seed.z = quota, seed.w = ritardo.
export const INGREDIENT_PATH = /* glsl */ `
uniform float uEmerge;
uniform float uOrbit;
uniform float uConverge;
// restituisce la posizione; in "life" la scala (0 = invisibile)
vec3 wh_ingredient(vec4 seed, out float life){
  float e = wh_easeOut(wh_stagger(uEmerge, seed.w, 0.45));
  float c = wh_ease(wh_stagger(uConverge, seed.x, 0.35));
  float R = 1.25 + 4.4 * pow(seed.x, 0.85);
  float ang = seed.y * WH_TAU + uOrbit * (0.55 + 0.9 * seed.z) * (2.2 / (0.8 + R * 0.45));
  float y = (seed.z - 0.5) * (2.2 + 2.6 * seed.w);
  float r = R * e;
  ang += (1.0 - e) * 4.2;           // esce a spirale dal vortice
  r = mix(r, 0.34 + 0.2 * seed.w, c); // converge sulla futura sagoma della lattina
  y = mix(y * e, y * 0.42, c);
  ang += c * 2.6;
  life = smoothstep(0.0, 0.22, e) * (1.0 - smoothstep(0.62, 1.0, c));
  return vec3(sin(ang) * r, y, cos(ang) * r);
}
`;

// Ambiente da studio procedurale per i riflessi del liquido: softbox, strip laterali, controluce caldo.
export const STUDIO = /* glsl */ `
vec3 wh_studio(vec3 r){
  vec3 col = vec3(0.010, 0.008, 0.006);
  // softbox alto
  float top = smoothstep(0.62, 0.95, r.y) * smoothstep(0.6, 0.15, abs(r.x));
  col += vec3(1.0, 0.96, 0.88) * top * 1.7;
  // strip verticali ai lati
  float az = atan(r.x, r.z);
  float strip1 = smoothstep(0.13, 0.02, abs(az - 0.95)) * smoothstep(0.7, 0.1, abs(r.y));
  float strip2 = smoothstep(0.1, 0.02, abs(az + 1.25)) * smoothstep(0.75, 0.1, abs(r.y - 0.1));
  col += vec3(1.0, 0.93, 0.8) * strip1 * 2.6;
  col += vec3(1.0, 0.84, 0.0) * strip2 * 1.6;
  // controluce arancione dal basso/dietro
  float back = smoothstep(0.2, 0.95, -r.z) * smoothstep(0.5, -0.4, r.y);
  col += vec3(1.0, 0.36, 0.0) * back * 0.9;
  return col;
}
`;

// Shading del liquido "birra": assorbimento ambrato dove è spesso, oro luminoso dove è sottile,
// riflessi netti da studio, un filo di schiuma sulle creste.
export const LIQUID_SHADE = /* glsl */ `
uniform vec3 uLightDir;   // luce principale (spazio mondo)
uniform float uGlow;      // luminosità interna (controluce)
vec3 wh_liquid(vec3 N, vec3 V, float foam, float thin){
  float ndv = wh_sat(dot(N, V));
  float fres = pow(1.0 - ndv, 4.0);
  vec3 c0 = vec3(0.17, 0.038, 0.0);   // massa spessa
  vec3 c1 = vec3(0.58, 0.19, 0.004);  // ambra
  vec3 c2 = vec3(1.0, 0.52, 0.02);    // oro birra
  vec3 c3 = vec3(1.0, 0.8, 0.26);     // bordo incandescente
  float t = wh_sat(pow(1.0 - ndv, 1.7) * 0.92 + thin);
  vec3 body = mix(c0, c1, smoothstep(0.0, 0.34, t));
  body = mix(body, c2, smoothstep(0.3, 0.76, t));
  body = mix(body, c3, smoothstep(0.76, 1.0, t) * 0.55);
  float wrap = wh_sat(dot(N, uLightDir) * 0.5 + 0.5);
  vec3 col = body * (0.22 + 0.78 * wrap * wrap) * uGlow;
  // luce che attraversa il liquido verso l'osservatore
  col += c2 * pow(wh_sat(dot(-V, uLightDir)), 3.0) * 0.35 * t;
  // riflessi dello studio (fresnel dielettrico) + speculari nette
  vec3 R = reflect(-V, N);
  col += wh_studio(R) * (0.022 + 0.9 * fres);
  vec3 H = normalize(uLightDir + V);
  col += vec3(1.0, 0.97, 0.9) * pow(wh_sat(dot(N, H)), 320.0) * 5.0;
  vec3 H2 = normalize(normalize(vec3(-0.7, 0.25, 0.4)) + V);
  col += vec3(1.0, 0.8, 0.45) * pow(wh_sat(dot(N, H2)), 90.0) * 0.8;
  // schiuma: crema calda, opaca
  vec3 foamCol = vec3(0.92, 0.78, 0.52) * (0.3 + 0.7 * wrap);
  col = mix(col, foamCol, wh_sat(foam));
  return col;
}
`;

export const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
