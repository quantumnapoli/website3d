// FRANTUMA: l'olio.
// Tre passaggi: 1) simulazione a bassa risoluzione (spessore + velocità + tinta: acqua bassa molto viscosa),
// 2) superficie (B-spline bicubica dello spessore, profilo a goccia, pendenze), 3) composizione a tutto schermo:
// rifrazione della pagina, assorbimento di Beer-Lambert, torbidità, caustiche, ombra, bolle e riflesso della finestra.
import * as THREE from 'three';

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const NOISE = /* glsl */`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.07 + 17.3) * 0.29 + vn(p * 4.3 + 5.1) * 0.16; }
`;

const SIM = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uS;
uniform vec2 uTexel; uniform float uAsp, uDt, uTime;
uniform float uLevel, uLobes, uVisc, uBoost, uShift, uSeed;
uniform vec2 uPa, uPb; uniform float uPr, uPf;
uniform vec4 uBlob;            // x, y, raggio, attivo
uniform vec3 uPath[40]; uniform int uPathN; uniform vec4 uDrop; uniform float uPathOn;
uniform vec4 uDye;             // x, y, raggio, attivo
uniform float uDyeReset;
uniform vec3 uHole;            // foro d'aria (x, y, raggio)
${NOISE}
float seg(vec2 p, vec2 a, vec2 b, out float t){ vec2 d = b - a; t = clamp(dot(p - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0); return length(p - a - d * t); }
void main(){
  vec2 A = vec2(uAsp, 1.0);
  vec2 p = vUv * A;
  vec4 c0 = texture2D(uS, vUv + vec2(0.0, uShift));
  vec2 q = vUv + vec2(0.0, uShift) - c0.yz * uDt / A;
  vec4 c = texture2D(uS, q);
  vec4 l = texture2D(uS, q - vec2(uTexel.x, 0.0)), r = texture2D(uS, q + vec2(uTexel.x, 0.0));
  vec4 b = texture2D(uS, q - vec2(0.0, uTexel.y)), t = texture2D(uS, q + vec2(0.0, uTexel.y));
  float cell = uTexel.y;
  vec2 g = vec2(r.x - l.x, t.x - b.x) * 0.5 / cell;
  float div = (r.y - l.y + t.z - b.z) * 0.5 / cell;
  vec4 avg = (l + r + b + t) * 0.25;
  vec2 v = mix(c.yz, avg.yz, 0.55 + 0.4 * uVisc);
  v -= g * uDt * mix(0.022, 0.008, uVisc);
  v *= exp(-uDt * mix(1.6, 5.0, uVisc));
  // livellamento: la gravità spiana il solco su una distanza più larga di una cella (stabile a ogni passo)
  float wide = (texture2D(uS, q - vec2(uTexel.x * 5.0, 0.0)).x + texture2D(uS, q + vec2(uTexel.x * 5.0, 0.0)).x + texture2D(uS, q - vec2(0.0, uTexel.y * 5.0)).x + texture2D(uS, q + vec2(0.0, uTexel.y * 5.0)).x) * 0.25;
  float f = mix(c.x, avg.x, 0.28);
  f = mix(f, wide, min(0.3, uDt * mix(5.5, 0.9, uVisc)) * smoothstep(0.1, 0.6, f));
  f -= f * clamp(div, -6.0, 6.0) * uDt;
  float dye = c.w;

  // ---- dove l'olio vuole stare ----
  float n = fbm(p * vec2(2.1, 1.25) + vec2(uSeed, -uLevel * 0.55));
  float n2 = fbm(p * vec2(5.2, 3.4) + vec2(3.7 + uSeed, -uLevel * 1.2));
  float F = uLevel - vUv.y + uLobes * ((n - 0.5) * 0.95 + (n2 - 0.5) * 0.16);
  if (uBlob.w > 0.5) {
    vec2 d = p - uBlob.xy; vec2 dn = d / max(length(d), 1e-4);
    float w = (vn(dn * 1.7 + vec2(9.0, uBlob.z * 2.6 + uTime * 0.10)) - 0.5) * 0.55 + (vn(dn * 4.0 + vec2(3.0, uBlob.z * 5.0)) - 0.5) * 0.16;
    F = min(F, (uBlob.z - length(d)) + w * min(uBlob.z, 0.75) * smoothstep(0.05, 0.4, uBlob.z));
  }
  F = min(F, length(p - uHole.xy) - uHole.z);
  float T = smoothstep(-0.015, 0.085, F) * (0.86 + 0.42 * exp(-abs(F - 0.05) * 13.0));
  // filo che scende lungo la pagina
  if (uPathOn > 0.001) {
    float best = -1.0;
    for (int i = 0; i < 39; i++) {
      if (i >= uPathN - 1) break;
      float k; float d = seg(p, uPath[i].xy, uPath[i + 1].xy, k);
      best = max(best, mix(uPath[i].z, uPath[i + 1].z, k) * (0.8 + 0.5 * vn(vec2(p.y * 7.0 + uTime * 0.7, 3.0))) - d);
    }
    best = p.y < uDrop.y ? -1.0 : best;
    float dr = uDrop.z - length((p - uDrop.xy) * vec2(1.0, 0.82));
    float lo = smoothstep(-0.006, 0.016, max(best, dr));
    T = max(T, lo * uPathOn * (0.92 + 0.30 * smoothstep(0.0, 0.05, dr)));
  }
  // vicino al fronte l'olio arriva subito; nel mezzo i solchi si richiudono piano
  float rate = T > f ? mix(mix(1.1, 0.28, uVisc), 7.0, max(exp(-max(F, 0.0) * 7.0), uPathOn * step(F, 0.0))) + uBoost
                     : mix(5.5, 3.2, uVisc) * (0.25 + 0.75 * smoothstep(0.02, 0.4, f)) + uBoost * 0.6;
  f += (T - f) * (1.0 - exp(-rate * uDt));

  // ---- dito / mouse: solco viscoso con i bordi rialzati ----
  if (uPf > 0.0001) {
    float k; float d = seg(p, uPa, uPb, k);
    vec2 mv = uPb - uPa; float sp = length(mv);
    float in_ = exp(-pow(d / uPr, 2.0) * 1.6);
    float side = exp(-pow((d - uPr * 1.55) / (uPr * 0.5), 2.0));
    float wet = smoothstep(0.05, 0.3, f);
    f = mix(f, f * 0.10, in_ * uPf);
    f += side * uPf * 0.24 * wet;
    v += mv / max(uDt, 0.004) * in_ * 0.16 * wet * uPf;
  }

  // ---- olio nuovo che spinge via il vecchio ----
  dye *= 1.0 - uDyeReset;
  if (uDye.w > 0.5) {
    vec2 d = p - uDye.xy; float L = length(d); vec2 dn = d / max(L, 1e-4);
    float D = uDye.z - L + ((vn(dn * 1.6 + vec2(5.0, uDye.z * 1.4)) - 0.5) * 0.40 + (vn(p * 5.0 + 9.0) - 0.5) * 0.14) * min(1.0, uDye.z * 2.0);
    dye = max(dye, smoothstep(0.0, 0.05, D));
    float ring = exp(-pow((D - 0.02) / 0.05, 2.0));
    f += ring * 0.055 * smoothstep(0.1, 0.5, f) * min(1.0, uDt * 60.0);
    v += (d / max(L, 0.02)) * ring * uDt * 2.2;
  }
  v = clamp(v, -2.5, 2.5);
  gl_FragColor = vec4(clamp(f, 0.0, 1.7), v, clamp(dye, 0.0, 1.0));
}`;

const SURF = /* glsl */`
precision highp float;
varying vec2 vUv; uniform sampler2D uS; uniform vec2 uTexel; uniform vec2 uOut;
vec4 cub(float x){ float x2 = x * x, x3 = x2 * x; vec4 w; w.x = -x3 + 3.0 * x2 - 3.0 * x + 1.0; w.y = 3.0 * x3 - 6.0 * x2 + 4.0; w.z = -3.0 * x3 + 3.0 * x2 + 3.0 * x + 1.0; w.w = x3; return w / 6.0; }
vec4 bic(vec2 uv){
  vec2 st = uv / uTexel - 0.5; vec2 i = floor(st), f = st - i;
  vec4 wx = cub(f.x), wy = cub(f.y);
  vec2 gx = vec2(wx.x + wx.y, wx.z + wx.w), gy = vec2(wy.x + wy.y, wy.z + wy.w);
  vec2 hx = vec2(-1.0 + wx.y / gx.x, 1.0 + wx.w / gx.y) + i.x + 0.5, hy = vec2(-1.0 + wy.y / gy.x, 1.0 + wy.w / gy.y) + i.y + 0.5;
  return (texture2D(uS, vec2(hx.x, hy.x) * uTexel) * gx.x + texture2D(uS, vec2(hx.y, hy.x) * uTexel) * gx.y) * gy.x
       + (texture2D(uS, vec2(hx.x, hy.y) * uTexel) * gx.x + texture2D(uS, vec2(hx.y, hy.y) * uTexel) * gx.y) * gy.y;
}
// profilo del menisco: bordo ripido e tondo, centro quasi piano
float H(float f){ float s = max(f - 0.16, 0.0); return sqrt(s * (s + 0.10)) * 1.12; }
void main(){
  vec4 c = bic(vUv);
  vec2 e = 2.0 / uOut;
  float l = H(bic(vUv - vec2(e.x, 0.0)).x), r = H(bic(vUv + vec2(e.x, 0.0)).x);
  float b = H(bic(vUv - vec2(0.0, e.y)).x), t = H(bic(vUv + vec2(0.0, e.y)).x);
  // pendenze in unità di altezza schermo
  gl_FragColor = vec4(H(c.x), vec2(r - l, t - b) / (2.0 * e.y), c.w);
}`;

const COMP = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uBg, uH, uS;
uniform vec2 uRes; uniform float uAsp, uTime, uDepth, uScroll, uWave, uHd;
uniform vec3 uSigA, uSigB, uMudA, uMudB; uniform vec2 uTurb;   // torbidità A, B
uniform float uAny; uniform vec4 uCalm;
uniform vec2 uSun;
${NOISE}
vec3 lin(vec3 c){ return c * c * (c * 0.305306 + 0.682171) + c * 0.012523; }
vec3 srgb(vec3 c){ c = max(c, 0.0); return max(1.055 * pow(c, vec3(0.416667)) - 0.055, 0.0); }
vec4 surf(vec2 uv){ return texture2D(uH, uv); }
// finestra: quattro vetri in alto a sinistra, deformati dalle pendenze
float win(vec2 r){
  vec2 q = (r - vec2(-0.52, 0.50)); q = mat2(0.97, -0.24, 0.24, 0.97) * q; q /= vec2(0.30, 0.38);
  vec2 a = abs(q);
  float e = 0.07;
  float box = smoothstep(1.0, 1.0 - e, a.x) * smoothstep(1.0, 1.0 - e, a.y);
  float bar = smoothstep(0.045, 0.045 + e, a.x) * smoothstep(0.035, 0.035 + e, abs(q.y - 0.12));
  return box * bar * (0.8 + 0.3 * q.y);
}
// bolle d'aria: due strati di celle; ognuna è una piccola lente
vec4 bubbles(vec2 p, float sc, float seed, float dens){
  p.y -= uTime * 0.006 * (1.0 + seed);
  vec2 g = p * sc, i = floor(g), f = fract(g) - 0.5;
  float h = hash(i + seed * 13.7);
  if (h > dens) return vec4(0.0);
  vec2 o = (vec2(hash(i + 3.1 + seed), hash(i + 7.7 + seed)) - 0.5) * 0.5;
  float R = 0.07 + 0.20 * pow(hash(i + 11.3 + seed), 3.0);
  vec2 d = (f - o) / R; float L = length(d);
  float aa = 3.0 * sc / (R * uRes.y);
  return vec4(d, L, smoothstep(1.0 + aa, 1.0 - aa, L));
}
void main(){
  vec2 uv = vUv;
  if (uAny < 0.5) { gl_FragColor = vec4(texture2D(uBg, uv).rgb, 1.0); return; }
  vec4 s = surf(uv);
  vec2 A = vec2(uAsp, 1.0), p = uv * A;
  float h = s.x;
  // ombra portata dal bordo sulla pagina e luce raccolta (caustica) subito oltre
  float hs = surf(uv - uSun * 0.016 / A).x, hs2 = surf(uv - uSun * 0.034 / A).x;
  float cover = smoothstep(0.0, 0.07, h);
  float shadow = (smoothstep(0.02, 0.35, hs) * 0.6 + smoothstep(0.05, 0.5, hs2) * 0.4) * (1.0 - cover);
  if (h < 0.0015) {
    vec3 bg = lin(texture2D(uBg, uv).rgb);
    vec3 tint = mix(uSigA, uSigB, s.w);
    float thr = smoothstep(0.10, 0.45, hs2) * (1.0 - smoothstep(0.02, 0.3, hs));
    bg *= mix(vec3(1.0), exp(-tint * 0.35) * 0.60, shadow);
    bg += bg * exp(-tint * 0.5) * thr * 0.35;
    gl_FragColor = vec4(srgb(bg), 1.0); return;
  }
  // onde lente della superficie
  vec2 wp = p * 1.5 + vec2(0.0, uScroll * 0.6);
  float e = 0.02, tt = uTime * 0.07;
  float w0 = vn(wp + vec2(tt, -tt)) + 0.45 * vn(wp * 2.3 - vec2(tt * 1.7, 4.0));
  float wx = vn(wp + vec2(e, 0) + vec2(tt, -tt)) + 0.45 * vn((wp + vec2(e, 0)) * 2.3 - vec2(tt * 1.7, 4.0));
  float wy = vn(wp + vec2(0, e) + vec2(tt, -tt)) + 0.45 * vn((wp + vec2(0, e)) * 2.3 - vec2(tt * 1.7, 4.0));
  vec2 wave = vec2(wx - w0, wy - w0) / e;
  float body = smoothstep(0.05, 0.6, h);
  vec2 slope = s.yz * 0.115 + wave * uWave * body;
  // dove c'è un testo piccolo da leggere l'olio è fermo; un solco vero lo muove lo stesso
  vec2 qa = smoothstep(uCalm.xy - .05, uCalm.xy, uv) * smoothstep(uCalm.zw + .05, uCalm.zw, uv); slope *= mix(1.0, smoothstep(.10, .55, length(slope)), qa.x * qa.y);
  float gl = length(slope); slope *= min(1.0, 2.6 / max(gl, 1e-4));
  vec3 N = normalize(vec3(-slope, 1.0));

  // bolle
  float bub = 0.0, bubRim = 0.0, bubHi = 0.0; vec2 bubOff = vec2(0.0);
  if (uHd > 0.5) {
    float near = vn(p * 2.3 + 31.0) ;
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      vec4 bb = bubbles(p + vec2(0.0, uScroll * (0.86 + 0.08 * fk)) + slope * 0.02, k == 0 ? 9.0 : 21.0, fk + 1.0, (k == 0 ? 0.16 : 0.24) * smoothstep(0.35, 0.8, near));
      float m = bb.w * smoothstep(0.25, 0.6, h);
      bub = max(bub, m); bubOff += -bb.xy * m * 0.010 / (1.0 + fk);
      bubRim += m * pow(clamp(bb.z, 0.0, 1.0), 5.0) * 0.55;
      bubHi += m * (smoothstep(0.34, 0.12, length(bb.xy - vec2(-0.42, 0.45))) * 0.9 + smoothstep(0.55, 1.0, dot(bb.xy, vec2(0.62, -0.62))) * 0.40);
    }
  }

  // rifrazione con lieve dispersione
  vec2 off = -N.xy * (0.030 + 0.085 * min(h, 1.3)) * uDepth;
  off += bubOff;
  vec2 u1 = uv + off / A;
  vec3 bg = vec3(texture2D(uBg, uv + off * 0.965 / A).r, texture2D(uBg, u1).g, texture2D(uBg, uv + off * 1.045 / A).b);
  bg = lin(bg);

  // assorbimento lungo il cammino, più torbidità
  vec3 sig = mix(uSigA, uSigB, s.w), mud = mix(uMudA, uMudB, s.w); float turb = mix(uTurb.x, uTurb.y, s.w);
  float path = h * uDepth * (0.72 + 0.55 * (1.0 / N.z - 1.0)) * (1.0 - bub * 0.35);
  float nube = fbm(p * 0.9 + (wave + slope) * 0.18 + vec2(uTime * 0.012, 60.0)); path *= 0.66 + 0.72 * nube;
  vec3 Tr = exp(-sig * path);
  float lit = 0.80 + 0.42 * dot(N, normalize(vec3(uSun * vec2(-1.0, -1.0), 1.15)));
  // la luce attraversa l'olio e si concentra dal lato opposto al sole
  float lens = clamp(dot(normalize(slope + 1e-5), uSun) * min(gl, 1.4), -1.0, 1.0);
  vec3 col = bg * Tr;
  col *= 1.0 - 0.34 * max(lens, 0.0) + 0.55 * max(-lens, 0.0) * smoothstep(0.0, 0.5, h);
  float fog = 1.0 - exp(-turb * path);
  col = mix(col, mud * lit, fog);
  col += mud * max(-lens, 0.0) * 0.22 * cover;

  // bordo: sottile linea scura dove il menisco è verticale
  float rim = smoothstep(0.9, 2.3, gl);
  col *= 1.0 - 0.42 * rim;

  // riflessi
  float cosT = N.z; float fr = 0.035 + 0.965 * pow(1.0 - cosT, 5.0);
  vec2 R = N.xy * 1.55 * cosT + (uv - 0.5) * vec2(0.55, 0.62) + vec2(0.02, 0.03);
  float W = win(R) + 0.35 * win(R * 1.25 + vec2(-1.02, 0.30));
  float skyA = smoothstep(-0.9, 1.2, R.y);
  col += fr * mix(vec3(0.42, 0.46, 0.30), vec3(0.92, 0.97, 1.0), skyA) * 0.9 * cover;
  col += W * vec3(1.0, 1.0, 0.96) * (0.12 + 0.6 * fr + 0.24 * min(gl, 1.0)) * smoothstep(0.02, 0.22, h);
  vec3 Hv = normalize(vec3(-uSun, 1.3) + vec3(0.0, 0.0, 1.0));
  float nh = max(dot(N, normalize(vec3(-uSun.x, -uSun.y, 1.45))), 0.0);
  col += (pow(nh, 420.0) * 1.5 + pow(nh, 60.0) * 0.10) * cover;
  col *= 1.0 - bubRim * 0.55; col += bubHi * vec3(0.95, 1.0, 0.72) * 0.55;

  // pellicola sottilissima al limite: si raccorda alla pagina
  vec3 raw = lin(texture2D(uBg, uv).rgb) * mix(vec3(1.0), exp(-sig * 0.35) * 0.60, smoothstep(0.02, 0.35, hs) * 0.8);
  col = mix(raw, col, smoothstep(0.0, 0.035, h));
  col += (hash(uv * uRes) - 0.5) / 255.0;
  gl_FragColor = vec4(srgb(col), 1.0);
}`;

// Tre raccolti: assorbimento (R, G, B), colore della torbidità (lineare), torbidità, viscosità.
export const OLI = [
  { sig: [0.84, 0.62, 6.2], mud: [0.262, 0.305, 0.002], turb: 0.36, visc: 0.96 },   // ottobre: verde acido, torbido, lento
  { sig: [0.46, 0.50, 5.2], mud: [0.440, 0.390, 0.003], turb: 0.26, visc: 0.66 },   // novembre: verde che schiarisce
  { sig: [0.16, 0.36, 4.0], mud: [0.720, 0.500, 0.006], turb: 0.12, visc: 0.22 },   // dicembre: giallo limone, limpido, corre
];

export class Olio {
  constructor(renderer, { rows = 200, cols = 360, hd = true } = {}) {
    this.r = renderer; this.rows = rows; this.cols = cols; this.hd = hd;
    // float pieno se si può filtrare: con il mezzo float i riflessi sull'olio calmo si sgranano
    const full = renderer.extensions.has('OES_texture_float_linear') && renderer.extensions.has('EXT_color_buffer_float');
    const opt = { type: full ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };
    this.a = new THREE.WebGLRenderTarget(16, 16, opt); this.b = this.a.clone(); this.h = this.a.clone();
    const V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4;
    this.sim = {
      uS: { value: null }, uTexel: { value: new V2() }, uAsp: { value: 1.6 }, uDt: { value: 0.016 }, uTime: { value: 0 },
      uLevel: { value: -0.4 }, uLobes: { value: 0.55 }, uVisc: { value: OLI[0].visc }, uBoost: { value: 0 }, uShift: { value: 0 }, uSeed: { value: 0.0 },
      uPa: { value: new V2() }, uPb: { value: new V2() }, uPr: { value: 0.05 }, uPf: { value: 0 },
      uBlob: { value: new V4(0, 0, 9, 0) }, uPath: { value: Array.from({ length: 40 }, () => new V3()) }, uPathN: { value: 0 },
      uDrop: { value: new V4(0, 0, 0, 0) }, uPathOn: { value: 0 }, uDye: { value: new V4(0, 0, 0, 0) }, uDyeReset: { value: 0 }, uHole: { value: new V3(0, 0, -9) },
    };
    this.surf = { uS: { value: null }, uTexel: { value: new V2() }, uOut: { value: new V2() } };
    this.comp = {
      uBg: { value: null }, uH: { value: null }, uS: { value: null }, uRes: { value: new V2() }, uAsp: { value: 1.6 }, uTime: { value: 0 }, uDepth: { value: 1 },
      uScroll: { value: 0 }, uWave: { value: 0.07 }, uHd: { value: hd ? 1 : 0 }, uAny: { value: 0 }, uCalm: { value: new V4(2, 2, 3, 3) }, uSun: { value: new V2(0.62, -0.78) },
      uSigA: { value: new V3(...OLI[0].sig) }, uSigB: { value: new V3(...OLI[0].sig) }, uMudA: { value: new V3(...OLI[0].mud) }, uMudB: { value: new V3(...OLI[0].mud) }, uTurb: { value: new V2(OLI[0].turb, OLI[0].turb) },
    };
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
    this.mSim = mk(SIM, this.sim); this.mSurf = mk(SURF, this.surf); this.mComp = mk(COMP, this.comp);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(g, this.mSim); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.cam = new THREE.Camera();
    this.time = 0; this.level = -0.4; this._last = -0.4; this.awake = 0; this.kind = 0; this.dyeR = 0; this.dyeOn = false; this.acc = 0;
    this.pointer = { x: 0, y: 0, px: 0, py: 0, on: false, moved: 0 };
  }

  size(w, h, sw, sh) { // w,h pixel del buffer finale
    const asp = w / h;
    const rows = asp > 1 ? this.rows : Math.round(this.rows * 1.45), cols = Math.max(48, Math.round(rows * asp));
    if (this.a.width !== cols || this.a.height !== rows) {
      this.a.setSize(cols, rows); this.b.setSize(cols, rows);
      const rt = this.r.getRenderTarget(); [this.a, this.b].forEach((t) => { this.r.setRenderTarget(t); this.r.clear(true, false, false); }); this.r.setRenderTarget(rt);
      this.awake = 2;
    }
    const hw = Math.round(w * 0.5), hh = Math.round(h * 0.5);
    this.h.setSize(hw, hh);
    this.sim.uTexel.value.set(1 / cols, 1 / rows); this.surf.uTexel.value.set(1 / cols, 1 / rows); this.surf.uOut.value.set(hw, hh);
    this.sim.uAsp.value = this.comp.uAsp.value = asp; this.comp.uRes.value.set(w, h);
  }

  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }

  /** Cambia olio: il nuovo entra dal punto (x, y) in uv e spinge via il vecchio. */
  pour(k, x = 0.5, y = 0.5) {
    if (k === this.kind && !this.dyeOn) return;
    if (this.dyeOn) this.settle();
    this.kind = k; const o = OLI[k];
    this.comp.uSigB.value.set(...o.sig); this.comp.uMudB.value.set(...o.mud); this.comp.uTurb.value.y = o.turb;
    this.sim.uDye.value.set(x * this.sim.uAsp.value, y, 0, 1); this.dyeR = 0; this.dyeOn = true; this.awake = 3;
  }
  settle() {
    this.comp.uSigA.value.copy(this.comp.uSigB.value); this.comp.uMudA.value.copy(this.comp.uMudB.value); this.comp.uTurb.value.x = this.comp.uTurb.value.y;
    this.sim.uDyeReset.value = 1; this.sim.uDye.value.w = 0; this.dyeOn = false;
  }
  setKind(k) { this.kind = k; const o = OLI[k]; this.comp.uSigB.value.set(...o.sig); this.comp.uMudB.value.set(...o.mud); this.comp.uTurb.value.y = o.turb; this.settle(); }

  touch(x, y, force = 1) { // uv
    const p = this.pointer;
    if (!p.on) { p.px = x; p.py = y; p.on = true; }
    p.x = x; p.y = y; p.moved = Math.min(1, p.moved + 0.6) * force;
  }
  release() { this.pointer.on = false; }
  muove() { const p = this.pointer; return p.on && Math.hypot(p.x - p.px, p.y - p.py) > 0.0004; }
  /** Solco lasciato da un oggetto della scena (la mola), non dal puntatore. */
  scia(x, y, forza = 0.3, r = 0.085) { if (x === null) { this.sc = null; return; } const s = this.sc; this.sc = s ? { x, y, px: s.x, py: s.y, f: forza, r } : { x, y, px: x, py: y, f: 0 }; }

  step(dt) {
    const u = this.sim, p = this.pointer, asp = u.uAsp.value;
    this.time += dt; u.uTime.value = this.time; u.uDt.value = dt;
    const target = OLI[this.kind].visc; u.uVisc.value += (target - u.uVisc.value) * Math.min(1, dt * 3);
    const mx = p.x - p.px, my = p.y - p.py;
    const sp = Math.hypot(mx * asp, my);
    if (p.on && sp > 0.0004) {
      u.uPa.value.set(p.px * asp, p.py); u.uPb.value.set(p.x * asp, p.y); u.uPr.value = 0.05; u.uPf.value = Math.min(0.92, 0.22 + sp * 26); p.px = p.x; p.py = p.y; this.awake = Math.max(this.awake, 3);
    } else if (this.sc && this.sc.f) { const s = this.sc; u.uPa.value.set(s.px * asp, s.py); u.uPb.value.set(s.x * asp, s.y); u.uPr.value = s.r; u.uPf.value = s.f * Math.min(1, Math.hypot((s.x - s.px) * asp, s.y - s.py) * 90); s.f = 0; }
    else u.uPf.value = 0;
    if (this.dyeOn) {
      this.dyeR += dt * (1.0 - 0.35 * OLI[this.kind].visc) * (0.55 + this.dyeR); u.uDye.value.z = this.dyeR;
      if (this.dyeR > Math.hypot(asp, 1) + 0.6) this.settle();
    }
    const dl = Math.abs(this.level - this._last) / Math.max(dt, 0.001); this._last = this.level;
    u.uBoost.value += (Math.min(9, Math.max(0, dl - 0.35) * 5) - u.uBoost.value) * Math.min(1, dt * 7);
    u.uLevel.value = this.level;
    u.uS.value = this.a.texture;
    this.pass(this.mSim, this.b);
    [this.a, this.b] = [this.b, this.a];
    u.uShift.value = 0; u.uDyeReset.value = 0;
  }

  update(dt, active, cieco = false) {
    if (active) this.awake = 2.5; else this.awake -= dt;
    const on = this.awake > 0; this.comp.uAny.value = on ? 1 : 0;
    if (!on) return false;
    this.acc = Math.min(this.acc + dt, 0.1);
    const n = Math.min(4, Math.max(1, Math.round(this.acc / 0.0167)));
    const st = this.acc / n; this.acc = 0;
    for (let i = 0; i < n; i++) this.step(st);
    if (cieco) return true;
    this.surf.uS.value = this.a.texture;
    this.pass(this.mSurf, this.h);
    return true;
  }
  render(bg, target = null) {
    this.comp.uBg.value = bg; this.comp.uH.value = this.h.texture; this.comp.uTime.value = this.time;
    this.pass(this.mComp, target);
  }
}
