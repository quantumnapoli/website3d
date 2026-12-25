// Molle: shader. La gelatina non usa trasparenze vere: piega il raggio, trova dove cade sulla tovaglia
// e legge lì il disegno (quadretti, parola stampata, ombre colorate) filtrato dal colore della frutta.
import * as THREE from 'three';

export const cloth = {
  uWA: { value: null }, uWB: { value: null }, uShadow: { value: null },
  cFA: { value: new THREE.Color() }, cFB: { value: new THREE.Color() }, cWA: { value: new THREE.Color() }, cWB: { value: new THREE.Color() },
  uWave: { value: 99 }, uBox: { value: new THREE.Vector4(13, 6.5, 0, 0) }, uArea: { value: 9 }, uT: { value: 0 },
  uL: { value: new THREE.Vector3(-.42, .80, -.46).normalize() }, uSugar: { value: 0 }, uFar: { value: new THREE.Vector2(9, 24) },
  uTray: { value: new THREE.Vector3(0, 2.5, .5) }, // quanto è visibile, semilato, raggio degli angoli
};

const CLOTH = /* glsl */`
uniform sampler2D uWA, uWB, uShadow; uniform vec3 cFA, cFB, cWA, cWB, uL; uniform float uWave, uArea, uT; uniform vec4 uBox; uniform vec2 uFar; uniform vec3 uTray;
vec3 field(float d){ return mix(cFB, cFA, smoothstep(uWave - .04, uWave + .04, d)); }
vec3 clothAt(vec2 x, float aa, float lod){
  float d = length(x) * (1. + .035 * sin(atan(x.y, x.x) * 7.));
  float old = smoothstep(uWave - aa - .02, uWave + aa + .02, d);
  vec3 f = mix(cFB, cFA, old), plain = f;
  vec2 g = smoothstep(vec2(.25 - aa * .7), vec2(.25 + aa * .7), abs(fract(x / 1.44 + .25) - .5));
  g = mix(g, vec2(.5), clamp(aa * 1.6 - .3, 0., 1.));
  f *= 1. - .085 * (g.x + g.y);
  vec2 uv = (x - uBox.zw) / uBox.xy; uv = vec2(uv.x + .5, .5 - uv.y);
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
    float t = mix(texture2D(uWB, uv, lod).r, texture2D(uWA, uv, lod).r, old);
    f = mix(f, mix(cWB, cWA, old), t * .94);
  }
  if (uTray.x > .001) { // fondo della scatola: cartoncino a coste
    vec2 b = abs(x) - uTray.y + uTray.z; float e = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - uTray.z;
    vec3 card = vec3(.96, .95, .92) * (1. - .05 * smoothstep(.2, .5, abs(fract(x.x * 3.) - .5)));
    card *= mix(.62, 1., smoothstep(.0, -.5, e));
    f = mix(f, card, smoothstep(aa, -aa, e) * uTray.x);
  }
  f = mix(f, plain, smoothstep(uFar.x, uFar.y, length(x)));
  f += plain * .5 * exp(-pow((d - uWave) / .3, 2.)) * step(uWave, 40.);
  vec2 s = x / (uArea * 2.) + .5;
  if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.) {
    vec4 h = vec4(0.);
    for (int i = 0; i < 6; i++) { float a = float(i) * 2.4, r = .0035 + .0042 * float(i); h += texture2D(uShadow, s + vec2(cos(a), sin(a)) * r, 2.); }
    h /= 6.;
    f *= mix(vec3(1.), h.rgb / max(h.a, .001), h.a);
  }
  return f;
}
vec3 show(vec3 c){ c = c / (1. + max(vec3(0.), c - .9) * .55); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
`;

const FFD = /* glsl */`
uniform vec3 uP[27]; uniform vec3 uHalf; uniform float uScale;
vec3 L(float u){ return vec3((1. - u) * (1. - 2. * u), 4. * u * (1. - u), u * (2. * u - 1.)); }
vec3 D(float u){ return vec3(4. * u - 3., 4. - 8. * u, 4. * u - 1.); }
void bend(vec3 q, vec3 n, out vec3 P, out vec3 Nn){
  vec3 u = (q * uScale / uHalf + 1.) * .5;
  mat3 b = mat3(L(u.x), L(u.y), L(u.z)), d = mat3(D(u.x), D(u.y), D(u.z));
  P = vec3(0.); vec3 X = vec3(0.), Y = vec3(0.), Z = vec3(0.);
  for (int k = 0; k < 3; k++) for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
    vec3 c = uP[i + 3 * j + 9 * k];
    P += c * b[0][i] * b[1][j] * b[2][k]; X += c * d[0][i] * b[1][j] * b[2][k]; Y += c * b[0][i] * d[1][j] * b[2][k]; Z += c * b[0][i] * b[1][j] * d[2][k];
  }
  X /= uHalf.x; Y /= uHalf.y; Z /= uHalf.z;
  Nn = normalize(cross(Y, Z) * n.x + cross(Z, X) * n.y + cross(X, Y) * n.z);
}`;

const FRUIT = /* glsl */`
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
// rgb = colore della polpa, a = quanto è opaca
vec4 citrus(vec2 p, float R, vec3 pulp, vec3 skin){
  float r = length(p) / R, a = atan(p.y, p.x);
  float w = a / 3.14159 * 5.; float m = abs(fract(w) - .5) * 2.;       // 5 spicchi su mezzo giro
  float mem = smoothstep(.86, .97, m * (1. + .06 / max(r, .12))) * step(.09, abs(p.y));
  float streak = vn(vec3(w * 7., r * 5., 3.)) * .5 + vn(vec3(w * 19., r * 9., 7.)) * .5;
  vec3 c = pulp * mix(.80, 1.18, streak); float o = .55;
  float pith = max(mem * smoothstep(.0, .1, r), max(smoothstep(.80, .835, r), smoothstep(.13, .09, r)));
  c = mix(c, vec3(1., .93, .74), pith * .85); o = mix(o, 1.5, pith);
  float sk = smoothstep(.90, .925, r); c = mix(c, skin, sk); o = mix(o, 1.2, sk);
  return vec4(c, o);
}
uniform vec3 uCol; uniform float uType;
vec4 fruit(vec3 q){
  if (uType < .5) return vec4(uCol, .95);
  if (uType < 1.5) return citrus(vec2(q.x, q.y + .512), 1.22, vec3(1., .74, .05), vec3(1., .62, .0));
  if (uType < 2.5) { // anguria
    float r = length(vec2(q.x, 1.12 - q.y));
    vec3 c = vec3(1., .055, .075) * mix(.86, 1.12, vn(q * 5.)); float o = .6;
    vec2 g = vec2(q.x, q.y) * vec2(3.0, 2.7); g.x += step(1., mod(floor(g.y), 2.)) * .5; vec2 id = floor(g), f = fract(g) - .5;
    f += (vec2(h31(vec3(id, 2.)), h31(vec3(id, 5.))) - .5) * .35;
    float s = length(f * vec2(1.7, 1.)) - .15 + f.y * .10;
    if (r < 1.55 && r > .45 && h31(vec3(id, 9.)) > .42) { float k = smoothstep(.03, -.02, s); c = mix(c, vec3(.035, .008, .012), k); o = mix(o, 5., k); }
    float p = smoothstep(1.68, 1.78, r); c = mix(c, vec3(.93, 1., .72), p); o = mix(o, 1.3, p);
    float g2 = smoothstep(1.85, 1.89, r); c = mix(c, vec3(.03, .42, .10) * (1. + .7 * step(.5, fract(q.x * 2.3 + .15 * sin(q.z * 9.)))), g2); o = mix(o, 1.8, g2);
    return vec4(c, o);
  }
  if (uType < 3.5) { // kiwi
    float r = length(q.xy) / 1.02, a = atan(q.y, q.x);
    float ray = vn(vec3(cos(a) * 9., sin(a) * 9., r * 1.5));
    vec3 c = mix(vec3(.22, .62, .02), vec3(.55, .86, .10), ray * smoothstep(.15, .7, r)); float o = .6;
    float core = smoothstep(.27, .20, r * (1. + .1 * sin(a * 5.))); c = mix(c, vec3(.92, 1., .62), core); o = mix(o, 1.2, core);
    float w = a / 6.28318 * 19.; vec2 f = vec2(fract(w) - .5, (r - .37 - .05 * h31(vec3(floor(w), 1., 4.))) * 7.);
    float s = smoothstep(.34, .22, length(f * vec2(1.1, 1.))); c = mix(c, vec3(.012, .014, .008), s); o = mix(o, 5., s);
    float sk = smoothstep(.92, .95, r); c = mix(c, vec3(.30, .20, .03), sk); o = mix(o, 1.7, sk);
    return vec4(c, o);
  }
  if (uType < 4.5) { float r = length(q / vec3(.95, 1.05, .95)); return vec4(mix(vec3(.62, .0, .10), vec3(1., .03, .24), smoothstep(.72, 1.0, r)), .9); }
  return citrus(vec2(q.x, .546 - q.y), 1.3, vec3(1., .30, .01), vec3(1., .20, .0));
}
`;

const ENV = /* glsl */`
// due finestre di studio e un cielo chiaro
float pane(vec2 p, vec2 c, vec2 b){ vec2 d = abs(p - c) - b; return smoothstep(.05, -.03, max(d.x, d.y)); }
vec3 studio(vec3 r){
  float up = r.y; vec3 e = mix(vec3(.18), vec3(.72), smoothstep(-.2, .9, up));
  if (up > .02) { vec2 p = r.xz / (up + .25);
    float w = pane(p, vec2(-.85, -.75), vec2(.55, .42)); w *= 1. - .8 * pane(p, vec2(-.85, -.75), vec2(.025, .5));
    e += w * 3.4 + pane(p, vec2(1.35, .3), vec2(.18, .75)) * 1.7; }
  return e;
}`;

export function jellyMaterial(type, color, half, scale) {
  const own = {
    uP: { value: Array.from({ length: 27 }, () => new THREE.Vector3()) }, uHalf: { value: new THREE.Vector3(...half) }, uScale: { value: scale },
    uCol: { value: new THREE.Color(color) }, uType: { value: type }, uDust: { value: 0 },
  };
  const uniforms = { ...cloth, ...own };
  const body = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `${FFD} varying vec3 vW, vN, vR;
      void main(){ vec3 P, n; bend(position, normal, P, n); vW = P; vN = n; vR = position; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: `${CLOTH}${FRUIT}${ENV}
      varying vec3 vW, vN, vR; uniform float uScale, uDust;
      void main(){
        vec3 V = normalize(vW - cameraPosition), N = normalize(vN);
        // zucchero: granelli a sfaccettature casuali
        vec3 g = vR * 21., gi = floor(g), best = vec3(0.); float bd = 9.; vec3 bh = vec3(0.);
        float dust = uDust; 
        if (dust > .01) {
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 o = vec3(x, y, z), h = h33(gi + o); float d = length(o + h - fract(g)); if (d < bd) { bd = d; bh = h; }
          }
          N = normalize(N + (bh - .5) * 1.1 * dust);
        }
        float nv = clamp(dot(-V, N), .0, 1.);
        vec4 m = fruit(vR);
        vec3 R = refract(V, N, 1. / 1.33);
        float t = R.y < -.03 ? vW.y / -R.y : 40.;
        float d = min(t, (.25 + 1.15 * nv) * uScale);
        // sotto la pelle il disegno si legge un po' più in profondità
        vec4 in2 = fruit(vR * (1. - .04)); m = mix(m, in2, .5);
        vec3 under = t < 14. ? clothAt(vW.xz + R.xz * t, .06, 1.) : field(30.);
        vec3 T = exp(-(vec3(1.02) - m.rgb) * m.a * d * 3.1);
        float op = 1. - exp(-m.a * d * .95);
        float wrap = .5 + .5 * dot(N, uL), back = pow(clamp(dot(V, uL) * .5 + .62, 0., 1.), 3.);
        float ground = mix(.58, 1., smoothstep(.0, .9, vW.y));
        vec3 glow = m.rgb * (.46 + .92 * wrap * wrap + .95 * back * exp(-d * .8)) * ground;
        // luce che entra dal bordo e si accende dentro
        glow += m.rgb * sqrt(m.rgb) * pow(1. - nv, 1.6) * .75 * (.4 + wrap);
        vec3 c = mix(under * T * 1.06, glow, op);
        // bollicine
        vec3 q = vR * 5.2 + (N - V) * .35, bi = floor(q); vec3 hh = h33(bi + 3.); float br = length(fract(q) - .5 - (hh - .5) * .6);
        float bub = step(.80, hh.x) * (smoothstep(.115, .09, br) - .8 * smoothstep(.09, .055, br)); c += bub * .22 * (m.rgb + .3) * (1. - dust);
        float F = .035 + .75 * pow(1. - nv, 5.);
        vec3 e = studio(reflect(V, N));
        c += e * F * (1. - .4 * dust) + max(vec3(0.), e - 1.2) * .11 * (1. - .75 * dust);
        vec3 H = normalize(uL - V); float ns = max(dot(N, H), 0.);
        c += pow(ns, 260.) * 2.2 * (1. - dust);
        if (dust > .01) { float gr = smoothstep(.62, .2, bd); c = mix(c, c * .55 + vec3(.52, .50, .50) * (.55 + .6 * wrap), gr * .62 * dust); c += pow(ns, 60.) * 1.9 * dust + step(.985, bh.y) * dust * .8; }
        gl_FragColor = vec4(show(c), 1.);
      }`,
  });
  // ombra: la stessa mesh proiettata lungo la luce sulla tovaglia, vista dall'alto
  const shadow = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `${FFD} uniform float uArea; uniform vec3 uL; varying vec3 vR; varying float vH, vC;
      void main(){ vec3 P, n; bend(position, normal, P, n); vR = position; vH = P.y; vC = abs(dot(n, uL));
        vec2 s = P.xz - uL.xz / uL.y * P.y; gl_Position = vec4(s / uArea, 0., 1.); }`,
    fragmentShader: `${FRUIT} varying vec3 vR; varying float vH, vC;
      void main(){ vec4 m = fruit(vR); float a = mix(.92, .34, smoothstep(0., 4.5, vH));
        vec3 c = mix(m.rgb * .62 + .05, m.rgb * 1.25 + .16, pow(vC, 3.)) ; gl_FragColor = vec4(c * a, a); }`,
  });
  return { body, shadow, own };
}

export function clothMesh() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: cloth,
    vertexShader: 'varying vec2 vX; void main(){ vX = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `${CLOTH} varying vec2 vX; void main(){ vec2 f = fwidth(vX); gl_FragColor = vec4(show(clothAt(vX, max(f.x, f.y), 0.)), 1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1;
  return m;
}

// oggetti opachi (scatola, pressa): stessa luce di studio, colore proprio
export function solidMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { ...cloth, uCol: { value: new THREE.Color(color) }, uAo: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${CLOTH}${ENV} varying vec3 vW, vN; uniform vec3 uCol; uniform float uAo;
      void main(){ vec3 V = normalize(vW - cameraPosition), N = normalize(vN); if (dot(N, V) > 0.) N = -N;
        float w = .5 + .5 * dot(N, uL), nv = clamp(dot(-V, N), 0., 1.);
        vec3 c = uCol * (.34 + .78 * w * w) ; c = mix(c, c * mix(cFB, cFA, 0.) * 1.2, .28 * (1. - N.y) );
        c *= mix(1., mix(.62, 1., smoothstep(0., .5, vW.y)), uAo);
        c += studio(reflect(V, N)) * (.03 + .4 * pow(1. - nv, 5.)) * .8;
        gl_FragColor = vec4(show(c), 1.); }`,
  });
}
