// ABYSS — scena subacquea
// Sfondo in shader (gradiente di profondità, raggi divini, superficie vista da sotto, attraversamento della
// linea d'acqua) renderizzato a mezza risoluzione; fondale con caustiche; bolle instanced e neve marina che si
// avvolgono intorno alla camera; scafo procedurale ABYSS 48 fatto di piastre che arrivano dal buio e si incastrano.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export const FLOOR_Y = -41.2;
export const HULL_Y = -39.75;

/* ------------------------------------------------------------------ GLSL comune */
const NOISE = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
// caustiche "tileable water caustic" (iterazioni ridotte su mobile)
float caustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0;
  vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < CAUSTIC_ITER; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= float(CAUSTIC_ITER);
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.6);
}
`;

const QUAD_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/* ------------------------------------------------------------------ sfondo */
const BACKDROP_FRAG = /* glsl */`
uniform float uTime, uLight, uLook, uSurf, uDive, uAspect, uDrops;
varying vec2 vUv;
${NOISE}
vec3 underwater(vec2 uv){
  float L = uLight;
  float h = uv.y + uLook * 0.45;
  vec3 deep = vec3(0.006, 0.03, 0.058);
  vec3 navy = vec3(0.039, 0.145, 0.251);
  vec3 teal = vec3(0.07, 0.36, 0.47);
  vec3 shallow = vec3(0.40, 0.72, 0.80);
  vec3 lo = mix(deep, navy * 0.75, L);
  vec3 hi = mix(navy * 0.5, mix(teal, shallow, smoothstep(0.55, 1.0, L)), L);
  vec3 col = mix(lo, hi, smoothstep(-0.35, 1.15, h));
  // raggi divini: fasci che partono da sopra lo schermo
  vec2 src = vec2(0.5 + sin(uTime * 0.04) * 0.08, 1.4 + uLook * 0.3);
  vec2 d = uv - src; d.x *= uAspect;
  float ang = atan(d.x, -d.y);
  float r1 = vnoise(vec2(ang * 10.0 + uTime * 0.05, uTime * 0.1));
  float r2 = vnoise(vec2(ang * 27.0 - uTime * 0.08, 7.0 + uTime * 0.05));
  float rays = smoothstep(0.4, 1.0, r1 * 0.65 + r2 * 0.5);
  float fall = smoothstep(2.1, 0.25, length(d));
  col += rays * fall * (0.03 + 0.4 * L * L) * vec3(0.55, 0.85, 0.95);
  // la superficie vista da sotto, quando la luce arriva
  float band = smoothstep(0.72, 1.08, h) * smoothstep(0.2, 0.85, L);
  if (band > 0.001) {
    vec2 cuv = vec2(uv.x * uAspect, h * 2.4) * 0.7;
    float c = caustic(cuv + vec2(0.0, uTime * 0.01), uTime * 0.35);
    col += band * (0.16 + c * 0.5) * vec3(0.75, 0.95, 1.0);
  }
  return col;
}
vec3 air(vec2 uv){
  float hz = 0.4;
  vec3 col;
  if (uv.y > hz) {
    float k = (uv.y - hz) / (1.0 - hz);
    col = mix(vec3(0.83, 0.86, 0.88), vec3(0.45, 0.5, 0.55), pow(k, 0.8));
    float cl = vnoise(vec2(uv.x * uAspect * 2.5 + uTime * 0.01, uv.y * 7.0)) * 0.6 + vnoise(vec2(uv.x * uAspect * 7.0, uv.y * 15.0 - uTime * 0.02)) * 0.4;
    col *= 0.86 + cl * 0.2;
    vec2 sd = uv - vec2(0.64, 0.84); sd.x *= uAspect;
    col += vec3(1.0, 0.97, 0.9) * (exp(-length(sd) * 7.0) * 0.7 + exp(-length(sd) * 2.0) * 0.15);
  } else {
    float k = (hz - uv.y) / hz;
    col = mix(vec3(0.30, 0.38, 0.45), vec3(0.03, 0.10, 0.17), pow(k, 0.55));
    float g = vnoise(vec2(uv.x * uAspect * 90.0, (uv.y * 260.0) / (0.15 + k * 2.0) + uTime * 1.5));
    col += smoothstep(0.78, 0.95, g) * exp(-abs((uv.x - 0.64) * uAspect) * 3.0) * (1.0 - k) * 0.55;
  }
  return col;
}
float waterline(float x, float base){
  return base + sin(x * uAspect * 7.0 + uTime * 1.4) * 0.012 + (vnoise(vec2(x * uAspect * 3.0 + uTime * 0.4, uTime * 0.3)) - 0.5) * 0.05;
}
void main(){
  vec2 uv = vUv;
  vec3 col;
  float a = 1.0;
  if (uSurf > 0.0) {
    // risalita: la linea d'acqua scende sullo schermo, sopra c'è l'aria
    float line = waterline(uv.x, mix(1.2, -0.2, uSurf));
    float dist = uv.y - line;
    float near = exp(-abs(dist) * 26.0);
    vec2 ruv = uv + vec2(0.0, (vnoise(uv * vec2(uAspect * 18.0, 18.0) + uTime * 1.5) - 0.5) * 0.07 * near);
    col = mix(underwater(ruv), air(ruv), smoothstep(-0.006, 0.006, dist));
    col += exp(-abs(dist) * 110.0) * 0.75 * vec3(0.9, 0.98, 1.0);
    // gocce sull'obiettivo appena fuori dall'acqua
    if (uDrops > 0.0) {
      float best = 0.0; vec2 off = vec2(0.0); float rim = 0.0;
      for (int k = 0; k < 6; k++) {
        float fk = float(k);
        vec2 c0 = vec2(hash12(vec2(fk, 1.3)), 0.15 + hash12(vec2(fk, 7.1)) * 0.8);
        c0.y -= uDrops * (0.08 + hash12(vec2(fk, 3.3)) * 0.22);
        float r = 0.012 + hash12(vec2(fk, 5.7)) * 0.022;
        vec2 dd = uv - c0; dd.x *= uAspect;
        float l = length(dd);
        float m = smoothstep(r, r * 0.82, l);
        if (m > best) { best = m; off = dd; }
        rim += smoothstep(r * 0.7, r, l) * smoothstep(r * 1.08, r, l);
      }
      float fade = 1.0 - smoothstep(0.3, 0.75, uDrops);
      col = mix(col, air(uv - off * 2.6) * 1.04, best * 0.75 * fade);
      col += rim * 0.03 * fade;
    }
  } else {
    col = underwater(uv);
  }
  if (uDive < 1.0) {
    // immersione: l'acqua sale dal basso e copre il video; sopra la linea resta trasparente
    float dl = waterline(uv.x, mix(-0.2, 1.2, uDive));
    float dd = uv.y - dl;
    a = 1.0 - smoothstep(-0.006, 0.006, dd);
    float men = exp(-abs(dd) * 90.0);
    col = mix(col, vec3(0.9, 0.98, 1.0), men * 0.8);
    a = max(a, men * 0.8);
  }
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col * a, a);
}`;

/* ------------------------------------------------------------------ scafo: vertici e frammenti */
const HULL_VERT = /* glsl */`
attribute vec3 aCenter; attribute vec4 aRand; attribute float aOrder; attribute vec2 aPUv; attribute float aKind;
uniform float uAssemble; uniform float uTime;
varying vec3 vWPos; varying vec3 vWNorm; varying vec2 vPUv; varying float vKind; varying float vLt; varying float vFlash;
mat3 rotAxis(vec3 ax, float a){
  float s = sin(a), c = cos(a), oc = 1.0 - c;
  return mat3(oc*ax.x*ax.x + c, oc*ax.x*ax.y + ax.z*s, oc*ax.z*ax.x - ax.y*s,
              oc*ax.x*ax.y - ax.z*s, oc*ax.y*ax.y + c, oc*ax.y*ax.z + ax.x*s,
              oc*ax.z*ax.x + ax.y*s, oc*ax.y*ax.z - ax.x*s, oc*ax.z*ax.z + c);
}
void main(){
  float tt = (uAssemble - aOrder * 0.72) / 0.28;
  float lt = clamp(tt, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - lt, 3.0);
  vec3 radial = normalize(aCenter * vec3(0.25, 1.0, 1.0) + vec3(0.0, 0.001, 0.0));
  vec3 dir = normalize((aRand.xyz * 2.0 - 1.0) + radial * 0.9 + vec3(0.0, -0.35, 0.0));
  float far = 6.5 + aRand.w * 9.0;
  vec3 drift = vec3(sin(uTime * 0.21 + aRand.w * 40.0), cos(uTime * 0.17 + aRand.x * 30.0), sin(uTime * 0.13 + aRand.y * 20.0)) * 0.4;
  vec3 off = (dir * far + drift) * (1.0 - e);
  vec3 ax = normalize(aRand.zxy * 2.0 - 1.0 + vec3(0.001, 0.002, 0.0));
  mat3 R = rotAxis(ax, (1.0 - e) * (2.0 + aRand.w * 4.0));
  vec3 p = R * (position - aCenter) + aCenter + off;
  vec3 n = R * normal;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWPos = wp.xyz;
  vWNorm = normalize(mat3(modelMatrix) * n);
  vPUv = aPUv; vKind = aKind; vLt = lt;
  vFlash = tt >= 1.0 ? exp(-(tt - 1.0) * 5.0) : 0.0;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const HULL_FRAG = /* glsl */`
uniform vec3 uKeyDir, uKeyCol, uFog;
uniform float uLight, uFogDen, uTime, uSweep, uCaustic;
varying vec3 vWPos; varying vec3 vWNorm; varying vec2 vPUv; varying float vKind; varying float vLt; varying float vFlash;
${NOISE}
void main(){
  vec3 N = normalize(vWNorm);
  vec3 V = normalize(cameraPosition - vWPos);
  vec3 Ld = normalize(uKeyDir);
  float ndl = max(dot(N, Ld), 0.0);
  vec3 H = normalize(Ld + V);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  vec3 Rf = reflect(-V, N);
  vec3 envLo = vec3(0.012, 0.035, 0.06);
  vec3 envHi = mix(vec3(0.09, 0.24, 0.33), vec3(0.6, 0.84, 0.93), uLight);
  vec3 env = mix(envLo, envHi, smoothstep(-0.3, 0.85, Rf.y));
  env += smoothstep(0.62, 1.0, vnoise(vec2(Rf.x * 3.0 + uTime * 0.05, Rf.z * 3.0))) * 0.14 * smoothstep(0.0, 0.8, Rf.y);
  vec2 e2 = min(vPUv, 1.0 - vPUv);
  vec2 fw = fwidth(vPUv) + 1e-4;
  float edge = min(e2.x / fw.x, e2.y / fw.y);
  float seam = smoothstep(0.6, 1.8, edge);
  vec3 col;
  if (vKind < 0.5) {
    vec3 base = vec3(0.60, 0.645, 0.68);
    float brush = vnoise(vec2(vPUv.x * 3.0, vPUv.y * 90.0)) * 0.5 + vnoise(vec2(vPUv.x * 40.0, vPUv.y * 7.0)) * 0.5;
    base *= 0.8 + brush * 0.32;
    float spec = pow(max(dot(N, H), 0.0), 48.0);
    col = base * (0.06 + ndl * uKeyCol * 0.6) + env * base * 0.95 + spec * uKeyCol * 0.9;
  } else {
    float spec = pow(max(dot(N, H), 0.0), 160.0);
    col = vec3(0.006, 0.02, 0.035) + env * (0.22 + fres * 0.9) + spec * uKeyCol * 1.6;
    col += vec3(0.02, 0.07, 0.09) * smoothstep(0.2, 0.8, vPUv.y) * (1.0 - fres);
  }
  float cw = uCaustic * clamp(N.y * 0.6 + 0.45, 0.0, 1.0);
  if (cw > 0.02) {
    float c = caustic(vWPos.xz * 0.22 + vec2(uTime * 0.01), uTime * 0.45);
    col += c * cw * vec3(0.45, 0.85, 1.0) * (vKind < 0.5 ? 0.9 : 0.35);
  }
  float sw = exp(-pow((vWPos.x - uSweep) * 2.2, 2.0));
  col += sw * vec3(0.2, 0.94, 1.0) * 0.32 * (0.4 + fres);
  col *= mix(0.22, 1.0, seam);
  col += vec3(0.2, 0.94, 1.0) * (1.0 - seam) * ((1.0 - vLt) * 1.5 + vFlash * 2.4);
  col += vec3(0.2, 0.94, 1.0) * vFlash * 0.22;
  col += vec3(0.25, 0.8, 1.0) * fres * 0.16;
  float d = length(cameraPosition - vWPos);
  col = mix(col, uFog, 1.0 - exp(-d * d * uFogDen));
  gl_FragColor = vec4(col, 1.0);
}`;

const LINE_FRAG = /* glsl */`
uniform vec3 uFog; uniform float uFogDen, uTime, uLineProg, uGlow;
varying vec3 vWPos; varying vec3 vWNorm; varying vec2 vPUv; varying float vKind; varying float vLt; varying float vFlash;
void main(){
  float on = smoothstep(vPUv.x - 0.05, vPUv.x, uLineProg);
  on *= 0.82 + 0.18 * sin(uTime * 2.2 - vPUv.x * 14.0);
  float d = length(cameraPosition - vWPos);
  float fog = 1.0 - exp(-d * d * uFogDen);
  vec3 cyan = vec3(0.2, 0.94, 1.0);
  if (uGlow > 0.5) {
    float across = 1.0 - abs(vPUv.y * 2.0 - 1.0);
    float a = pow(across, 3.0) * on * 0.55 * (1.0 - fog) * vLt;
    gl_FragColor = vec4(cyan * a, a);
  } else {
    vec3 col = mix(vec3(0.04, 0.12, 0.15), mix(cyan, vec3(0.85, 1.0, 1.0), 0.45), on);
    col += cyan * (1.0 - vLt) * 0.8;
    col = mix(col, uFog, fog * (1.0 - on * 0.6));
    gl_FragColor = vec4(col, 1.0);
  }
}`;

/* ------------------------------------------------------------------ geometria dello scafo a piastre */
function buildHull() {
  const L = 8, B = 0.95;
  const beam = (u) => (u < 0.55 ? B * (0.9 + 0.1 * Math.sin((u / 0.55) * Math.PI / 2)) : B * Math.pow(Math.max(0, 1 - (u - 0.55) / 0.45), 0.9));
  const deckY = (u) => 0.52 + 0.26 * smooth(0.45, 1, u);
  const keelY = (u) => -0.5 - 0.08 * Math.sin(u * Math.PI);
  const X = (u) => (u - 0.5) * L;
  const sect = (u) => {
    const b = beam(u), yk = keelY(u), yd = deckY(u);
    return [[0, yk], [0.42 * b, yk + 0.08], [0.82 * b, yk + 0.27], [b, yk + 0.5], [b * 0.995, lerp(yk + 0.5, yd, 0.5)], [b * 0.97, yd]];
  };

  const groups = { body: [], line: [], glow: [] };
  let rnd = 7;
  const rand = () => { rnd = (rnd * 16807) % 2147483647; return (rnd - 1) / 2147483646; };
  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  // una piastra = quad a00 → a10 → a11 → a01, uv locali per i giunti
  function plate(g, a00, a10, a11, a01, { kind = 0, order = 0, ref = null, puv = null }) {
    const center = a00.clone().add(a10).add(a11).add(a01).multiplyScalar(0.25);
    const n = new THREE.Vector3().subVectors(a11, a00).cross(new THREE.Vector3().subVectors(a01, a10));
    if (n.lengthSq() < 1e-10) n.set(0, 1, 0);
    n.normalize();
    if (ref && n.dot(center.clone().sub(ref)) < 0) n.negate();
    const r = [rand(), rand(), rand(), rand()];
    const uvs = puv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    groups[g].push({ pts: [a00, a10, a11, a01], uvs, center, n, r, kind, order: clamp(order, 0, 1) });
  }

  const N = 20;
  const us = Array.from({ length: N + 1 }, (_, i) => i / N);
  // carena e murate, specchiate su z
  for (let i = 0; i < N; i++) {
    const u0 = us[i], u1 = us[i + 1];
    const s0 = sect(u0), s1 = sect(u1);
    const ref = v(X((u0 + u1) / 2), 0.05, 0);
    for (let r = 0; r < 5; r++) {
      for (const side of [1, -1]) {
        const p = (s, u, k) => v(X(u), s[k][1], s[k][0] * side);
        const isBottom = r < 2;
        const order = (isBottom ? 0.0 : 0.16 + (r - 2) * 0.07) + u0 * 0.18 + rand() * 0.06;
        plate('body', p(s0, u0, r), p(s1, u1, r), p(s1, u1, r + 1), p(s0, u0, r + 1), { kind: 0, order, ref });
      }
    }
    // ponte: dalla falchetta alla mezzeria
    for (const side of [1, -1]) {
      const yd0 = deckY(u0), yd1 = deckY(u1);
      plate('body', v(X(u0), yd0, s0[5][0] * side), v(X(u1), yd1, s1[5][0] * side), v(X(u1), yd1 + 0.02, 0), v(X(u0), yd0 + 0.02, 0),
        { kind: 0, order: 0.4 + u0 * 0.14 + rand() * 0.05, ref: v(X((u0 + u1) / 2), -0.3, 0) });
    }
  }
  // specchio di poppa
  {
    const s = sect(0);
    for (let r = 0; r < 5; r++) {
      plate('body', v(X(0), s[r][1], s[r][0]), v(X(0), s[r + 1][1], s[r + 1][0]), v(X(0), s[r + 1][1], -s[r + 1][0]), v(X(0), s[r][1], -s[r][0]),
        { kind: r === 3 ? 1 : 0, order: 0.36 + r * 0.02, ref: v(0, 0, 0) });
    }
  }

  // sovrastruttura: due livelli con fascia di vetro scuro e parabrezza inclinato
  function level({ u0, u1, uFront, w, base, top, ord, rows = [0, 0.28, 0.84, 1], kinds = [0, 1, 0], seg = 7 }) {
    const ref = v(X((u0 + u1) / 2), (base(u0) + top) / 2, 0);
    const topY = (u) => (u <= uFront ? top : lerp(top, base(u) + 0.04, (u - uFront) / (u1 - uFront)));
    const halfW = (u) => Math.min(beam(u) * 0.86, u <= uFront ? w : lerp(w, w * 0.7, (u - uFront) / (u1 - uFront)));
    for (let i = 0; i < seg; i++) {
      const a = lerp(u0, u1, i / seg), b = lerp(u0, u1, (i + 1) / seg);
      for (const side of [1, -1]) {
        for (let r = 0; r < rows.length - 1; r++) {
          const y = (u, f) => lerp(base(u), topY(u), f);
          plate('body',
            v(X(a), y(a, rows[r]), halfW(a) * side), v(X(b), y(b, rows[r]), halfW(b) * side),
            v(X(b), y(b, rows[r + 1]), halfW(b) * side), v(X(a), y(a, rows[r + 1]), halfW(a) * side),
            { kind: kinds[r], order: ord + 0.04 * r + (i / seg) * 0.1 + rand() * 0.04, ref });
        }
      }
      // tetto (parabrezza in vetro nel tratto inclinato)
      const glass = a >= uFront - 1e-6;
      plate('body', v(X(a), topY(a), halfW(a)), v(X(b), topY(b), halfW(b)), v(X(b), topY(b), -halfW(b)), v(X(a), topY(a), -halfW(a)),
        { kind: glass ? 1 : 0, order: ord + 0.1 + (i / seg) * 0.08 + rand() * 0.04, ref: v(X((a + b) / 2), base(a) - 0.5, 0) });
    }
    // fronte posteriore
    plate('body', v(X(u0), base(u0), halfW(u0)), v(X(u0), base(u0), -halfW(u0)), v(X(u0), topY(u0), -halfW(u0)), v(X(u0), topY(u0), halfW(u0)),
      { kind: 1, order: ord + 0.12, ref: v(X(u0) + 1, base(u0), 0) });
    return { topY, halfW };
  }
  const lvA = level({ u0: 0.1, u1: 0.74, uFront: 0.62, w: 0.72, base: deckY, top: 1.02, ord: 0.55 });
  level({ u0: 0.2, u1: 0.56, uFront: 0.47, w: 0.52, base: () => 1.02, top: 1.3, ord: 0.68, rows: [0, 0.18, 0.82, 1], seg: 5 });
  // albero radar
  {
    const x0 = X(0.27), x1 = X(0.33), y0 = 1.3, y1 = 1.62, z = 0.07;
    const ref = v((x0 + x1) / 2, (y0 + y1) / 2, 0);
    const o = 0.82;
    plate('body', v(x0, y0, z), v(x1, y0, z), v(x1, y1, z * 0.6), v(x0, y1, z * 0.6), { order: o, ref });
    plate('body', v(x0, y0, -z), v(x1, y0, -z), v(x1, y1, -z * 0.6), v(x0, y1, -z * 0.6), { order: o, ref });
    plate('body', v(x1, y0, z), v(x1, y0, -z), v(x1, y1, -z * 0.6), v(x1, y1, z * 0.6), { order: o, ref });
    plate('body', v(x0, y1, z * 0.6), v(x1, y1, z * 0.6), v(x1, y1, -z * 0.6), v(x0, y1, -z * 0.6), { order: o + 0.02, ref });
  }

  // linee di luce: una lungo la murata, una alla base della fascia di vetro
  function lightLine(path, uA, uB, th, glowTh, ord, seg = 12) {
    for (const side of [1, -1]) {
      for (let i = 0; i < seg; i++) {
        const a = lerp(uA, uB, i / seg), b = lerp(uA, uB, (i + 1) / seg);
        const pa = path(a), pb = path(b);
        const ga = (u) => ((u - uA) / (uB - uA));
        const puv = [[ga(a), 0], [ga(b), 0], [ga(b), 1], [ga(a), 1]];
        const ref = v(X((a + b) / 2), pa.y, 0);
        const order = ord + (i / seg) * 0.06 + rand() * 0.02;
        plate('line', v(X(a), pa.y - th, pa.z * side), v(X(b), pb.y - th, pb.z * side), v(X(b), pb.y + th, pb.z * side), v(X(a), pa.y + th, pa.z * side), { kind: 2, order, ref, puv });
        plate('glow', v(X(a), pa.y - glowTh, (pa.z + 0.02) * side), v(X(b), pb.y - glowTh, (pb.z + 0.02) * side), v(X(b), pb.y + glowTh, (pb.z + 0.02) * side), v(X(a), pa.y + glowTh, (pa.z + 0.02) * side), { kind: 3, order, ref, puv });
      }
    }
  }
  lightLine((u) => {
    const s = sect(u);
    const y = lerp(s[3][1], s[5][1], 0.3 + 0.35 * smooth(0.5, 1, u));
    return { y, z: lerp(s[3][0], s[5][0], 0.3) + 0.012 };
  }, 0.05, 0.985, 0.016, 0.14, 0.84);
  lightLine((u) => ({ y: lerp(deckY(u), lvA.topY(u), 0.28), z: lvA.halfW(u) + 0.012 }), 0.12, 0.72, 0.012, 0.1, 0.86, 8);

  // da piastre a BufferGeometry con gli attributi del montaggio
  function toGeometry(list) {
    const n = list.length * 6;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cen = new Float32Array(n * 3);
    const rnd4 = new Float32Array(n * 4), ord = new Float32Array(n), puv = new Float32Array(n * 2), kind = new Float32Array(n);
    let k = 0;
    for (const p of list) {
      for (const idx of [0, 1, 2, 0, 2, 3]) {
        const q = p.pts[idx];
        pos.set([q.x, q.y, q.z], k * 3);
        nor.set([p.n.x, p.n.y, p.n.z], k * 3);
        cen.set([p.center.x, p.center.y, p.center.z], k * 3);
        rnd4.set(p.r, k * 4);
        ord[k] = p.order;
        puv.set(p.uvs[idx], k * 2);
        kind[k] = p.kind;
        k++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aCenter', new THREE.BufferAttribute(cen, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd4, 4));
    g.setAttribute('aOrder', new THREE.BufferAttribute(ord, 1));
    g.setAttribute('aPUv', new THREE.BufferAttribute(puv, 2));
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    g.computeBoundingSphere();
    g.boundingSphere.radius += 20; // le piastre in volo escono dal volume finale
    return g;
  }
  const orders = groups.body.concat(groups.line).map((p) => p.order).sort((a, b) => a - b);
  return { body: toGeometry(groups.body), line: toGeometry(groups.line), glow: toGeometry(groups.glow), orders };
}

/* ------------------------------------------------------------------ scena completa */
export function createOcean(stage, { mobile = false, reduced = false } = {}) {
  const { renderer, scene, camera } = stage;
  const defines = { CAUSTIC_ITER: mobile ? 3 : 4 };
  const aspect = () => window.innerWidth / window.innerHeight;

  // --- sfondo a mezza risoluzione
  const bgUniforms = {
    uTime: { value: 0 }, uLight: { value: 0 }, uLook: { value: 0 }, uSurf: { value: 0 },
    uDive: { value: 1 }, uAspect: { value: aspect() }, uDrops: { value: 0 },
  };
  const bgScene = new THREE.Scene();
  const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgUniforms, defines, vertexShader: QUAD_VERT, fragmentShader: BACKDROP_FRAG, depthTest: false, depthWrite: false,
  }));
  bgQuad.frustumCulled = false;
  bgScene.add(bgQuad);
  const rtScale = mobile ? 0.45 : 0.5;
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, stencilBuffer: false });
  const sizeRT = () => {
    const dpr = renderer.getPixelRatio();
    rt.setSize(Math.max(2, Math.round(window.innerWidth * dpr * rtScale)), Math.max(2, Math.round(window.innerHeight * dpr * rtScale)));
    bgUniforms.uAspect.value = aspect();
  };
  sizeRT();
  stage.onResize(sizeRT);
  const show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tMap: { value: rt.texture } },
    vertexShader: QUAD_VERT,
    fragmentShader: 'uniform sampler2D tMap; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tMap, vUv); }',
    depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  }));
  show.frustumCulled = false;
  show.renderOrder = -100;
  scene.add(show);

  // --- fondale
  const floorMat = new THREE.ShaderMaterial({
    defines,
    uniforms: { uTime: { value: 0 }, uLight: { value: 0.2 }, uAlpha: { value: 1 }, uShadow: { value: 0 }, uHullX: { value: 0 } },
    vertexShader: 'varying vec3 vWPos; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
      uniform float uTime, uLight, uAlpha, uShadow;
      varying vec3 vWPos;
      ${NOISE}
      void main(){
        float d = length(vWPos.xz - cameraPosition.xz);
        float a = (1.0 - smoothstep(5.0, 24.0, d)) * uAlpha;
        if (a < 0.004) discard;
        float n = vnoise(vWPos.xz * 0.6) * 0.65 + vnoise(vWPos.xz * 2.3) * 0.35;
        float rip = sin(vWPos.x * 3.2 + vnoise(vWPos.xz * 0.5) * 6.0) * 0.5 + 0.5;
        vec3 sand = mix(vec3(0.03, 0.06, 0.09), vec3(0.13, 0.18, 0.22), n) * (0.85 + rip * 0.18);
        float c = caustic(vWPos.xz * 0.11 + uTime * 0.004, uTime * 0.4);
        vec3 col = sand * (0.55 + uLight * 1.2) + c * vec3(0.35, 0.72, 0.85) * (0.12 + uLight * 0.55);
        float e = length(vec2(vWPos.x / 4.6, vWPos.z / 1.5));
        col *= 1.0 - uShadow * 0.65 * smoothstep(1.2, 0.2, e);
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true, premultipliedAlpha: true, depthWrite: false,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 1, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.renderOrder = -50;
  scene.add(floor);

  // --- scafo
  const hullGeo = buildHull();
  const shared = {
    uAssemble: { value: 0 }, uTime: { value: 0 }, uFog: { value: new THREE.Color(0x020b14) }, uFogDen: { value: 0.004 },
    uKeyDir: { value: new THREE.Vector3(-0.3, 1, 0.3) }, uKeyCol: { value: new THREE.Color(0.4, 0.6, 0.85) },
    uLight: { value: 0.2 }, uSweep: { value: -20 }, uCaustic: { value: 0.4 }, uLineProg: { value: 0 },
  };
  const hull = new THREE.Group();
  hull.position.set(0, HULL_Y, 0);
  scene.add(hull);
  const bodyMat = new THREE.ShaderMaterial({ uniforms: shared, defines, vertexShader: HULL_VERT, fragmentShader: HULL_FRAG, side: THREE.DoubleSide });
  hull.add(new THREE.Mesh(hullGeo.body, bodyMat));
  const lineMat = new THREE.ShaderMaterial({ uniforms: { ...shared, uGlow: { value: 0 } }, vertexShader: HULL_VERT, fragmentShader: LINE_FRAG, side: THREE.DoubleSide });
  hull.add(new THREE.Mesh(hullGeo.line, lineMat));
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uGlow: { value: 1 } }, vertexShader: HULL_VERT, fragmentShader: LINE_FRAG,
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Mesh(hullGeo.glow, glowMat);
  glow.renderOrder = 5;
  hull.add(glow);

  // --- bolle instanced
  const bubbleCount = reduced ? 60 : mobile ? 70 : 220;
  const bGeo = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(1, 1));
  bGeo.instanceCount = bubbleCount;
  const seeds = new Float32Array(bubbleCount * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  bGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  const bubbleU = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(18, 20, 18) }, uOpacity: { value: 1 }, uRise: { value: 0 } };
  const bubbles = new THREE.Mesh(bGeo, new THREE.ShaderMaterial({
    uniforms: bubbleU,
    vertexShader: /* glsl */`
      attribute vec4 aSeed; uniform float uTime, uRise; uniform vec3 uCam, uBox;
      varying vec3 vN; varying vec3 vV; varying float vFade;
      void main(){
        vec3 base = (aSeed.xyz - 0.5) * uBox;
        float sp = 0.7 + aSeed.w * 1.4;
        base.y += uTime * sp + uRise * sp * 0.5;
        base.x += sin(uTime * 2.0 + aSeed.w * 30.0) * 0.08;
        base.z += cos(uTime * 1.7 + aSeed.x * 20.0) * 0.06;
        vec3 rel = mod(base - uCam + uBox * 0.5, uBox) - uBox * 0.5;
        vec3 wp = uCam + rel;
        float s = 0.018 + aSeed.w * aSeed.w * 0.085;
        vec3 p = position * s * vec3(1.0, 0.84 + sin(uTime * 7.0 + aSeed.x * 40.0) * 0.08, 1.0);
        vec4 mv = viewMatrix * vec4(wp + p, 1.0);
        vN = normalize(mat3(viewMatrix) * normal);
        vV = normalize(-mv.xyz);
        vFade = smoothstep(uBox.z * 0.5, uBox.z * 0.25, length(rel)) * smoothstep(0.2, 1.2, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity;
      varying vec3 vN; varying vec3 vV; varying float vFade;
      void main(){
        vec3 n = normalize(vN);
        float f = 1.0 - abs(dot(n, normalize(vV)));
        float rim = pow(f, 2.2);
        float spot = pow(max(dot(n, normalize(vec3(-0.4, 0.65, 0.65))), 0.0), 28.0);
        vec3 col = mix(vec3(0.5, 0.86, 1.0), vec3(1.0), spot);
        float a = (rim * 0.7 + spot * 0.9 + 0.03) * vFade * uOpacity;
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 10;
  scene.add(bubbles);

  // --- neve marina (sospensione) che avvolge la camera: parallax naturale quando si sale o si scende
  const snowCount = reduced ? 300 : mobile ? 320 : 950;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(snowCount * 3), sSeed = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) { sPos.set([Math.random(), Math.random(), Math.random()], i * 3); sSeed[i] = Math.random(); }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));
  const snowU = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(26, 22, 26) }, uSize: { value: (mobile ? 30 : 38) * renderer.getPixelRatio() }, uOpacity: { value: 1 }, uLight: { value: 0 } };
  const snow = new THREE.Points(sGeo, new THREE.ShaderMaterial({
    uniforms: snowU,
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uTime, uSize; uniform vec3 uCam, uBox;
      varying float vA;
      void main(){
        vec3 base = (position - 0.5) * uBox;
        base += vec3(sin(uTime * 0.13 + aSeed * 50.0) * 0.6, -uTime * (0.05 + aSeed * 0.08), cos(uTime * 0.11 + aSeed * 30.0) * 0.6);
        vec3 rel = mod(base - uCam + uBox * 0.5, uBox) - uBox * 0.5;
        vec4 mv = viewMatrix * vec4(uCam + rel, 1.0);
        gl_PointSize = min(uSize * (0.25 + aSeed * 0.75) / max(0.5, -mv.z), 22.0);
        vA = smoothstep(uBox.z * 0.5, uBox.z * 0.2, length(rel)) * smoothstep(0.3, 1.5, -mv.z) * (0.35 + aSeed * 0.65);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity, uLight;
      varying float vA;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.0, length(d)) * vA * uOpacity * 0.55;
        gl_FragColor = vec4(mix(vec3(0.55, 0.78, 0.85), vec3(0.9, 0.98, 1.0), uLight), a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  snow.frustumCulled = false;
  snow.renderOrder = 9;
  scene.add(snow);

  /* ------------------------------------------------------------------ stato pilotato dal regista (main.js) */
  const state = {
    light: 0.2, look: 0, surf: 0, dive: 1, drops: 0,
    assemble: 0, lineProg: 0, sweep: -20, caustic: 0.4,
    hullY: 0, hullPitch: 0, shadow: 0, floorAlpha: 1, hullVisible: true,
    bubbles: 1, rise: 0, snow: 1,
    cam: new THREE.Vector3(0, -2, 10), target: new THREE.Vector3(0, -3, 0), shift: 0,
    keyDir: new THREE.Vector3(-0.3, 1, 0.3), keyCol: new THREE.Color(0.4, 0.6, 0.85),
  };
  const fogCol = new THREE.Color();
  const deepC = new THREE.Color(0.006, 0.03, 0.058), navyC = new THREE.Color(0.03, 0.11, 0.19), tealC = new THREE.Color(0.06, 0.26, 0.34);
  let lastShift = null;

  function render(t) {
    const s = state;
    bgUniforms.uTime.value = t;
    bgUniforms.uLight.value = s.light;
    bgUniforms.uLook.value = s.look;
    bgUniforms.uSurf.value = s.surf;
    bgUniforms.uDive.value = s.dive;
    bgUniforms.uDrops.value = s.drops;

    shared.uTime.value = t;
    shared.uAssemble.value = s.assemble;
    shared.uLineProg.value = s.lineProg;
    shared.uSweep.value = s.sweep;
    shared.uCaustic.value = s.caustic;
    shared.uLight.value = s.light;
    shared.uKeyDir.value.copy(s.keyDir);
    shared.uKeyCol.value.copy(s.keyCol);
    // colore della nebbia: lo stesso del fondo dietro allo scafo
    fogCol.copy(deepC).lerp(navyC, clamp(s.light * 1.6)).lerp(tealC, clamp((s.light - 0.5) * 2));
    shared.uFog.value.copy(fogCol);
    shared.uFogDen.value = lerp(0.006, 0.0022, s.light);
    hull.visible = s.hullVisible;
    hull.position.y = HULL_Y + s.hullY;
    hull.rotation.z = s.hullPitch;

    floorMat.uniforms.uTime.value = t;
    floorMat.uniforms.uLight.value = s.light;
    floorMat.uniforms.uAlpha.value = s.floorAlpha;
    floorMat.uniforms.uShadow.value = s.shadow;
    floor.visible = s.floorAlpha > 0.01;

    camera.position.copy(s.cam);
    camera.lookAt(s.target);
    const w = window.innerWidth, h = window.innerHeight;
    const shift = Math.round(s.shift * w);
    if (shift !== lastShift) {
      if (shift === 0) camera.clearViewOffset(); else camera.setViewOffset(w, h, shift, 0, w, h);
      lastShift = shift;
    }

    bubbleU.uTime.value = t;
    bubbleU.uRise.value = s.rise;
    bubbleU.uCam.value.copy(camera.position);
    bubbleU.uOpacity.value = s.bubbles;
    bubbles.visible = s.bubbles > 0.01;
    snowU.uTime.value = t;
    snowU.uCam.value.copy(camera.position);
    snowU.uOpacity.value = s.snow;
    snowU.uLight.value = s.light;
    snow.visible = s.snow > 0.01;

    renderer.setRenderTarget(rt);
    renderer.render(bgScene, bgCam);
    renderer.setRenderTarget(null);
  }
  stage.onResize(() => { lastShift = null; });

  return { state, render, plateOrders: hullGeo.orders, plateCount: hullGeo.orders.length };
}
