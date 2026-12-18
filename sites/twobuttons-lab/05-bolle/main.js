// Two Buttons Lab, 05 Bolle. Bolle di sapone davanti a un testo enorme su una parete chiara di studio.
// Ogni bolla è un quadrato che lo shader trasforma in una sfera (anche un poco deformata):
// - film sottile: lo spessore cambia sulla sfera (più sottile in alto, dove il sapone scola) e scorre in vortici;
//   il colore nasce dall'interferenza calcolata su otto lunghezze d'onda (formula di Airy, n = 1,33);
// - riflessi di uno studio procedurale (finestra a quattro vetri, luce a striscia, pavimento), davanti e dietro;
// - rifrazione: il testo visto attraverso la bolla si piega e si capovolge appena verso il bordo.
// Fisica sulla CPU: salgono ondeggiando, si spingono, si deformano; il puntatore le sposta con l'aria;
// un tocco su una bolla la fa scoppiare (il film si strappa, l'anello diventa goccioline che cadono).
import { THREE, gsap, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

// ?debug va letto prima che il Lab riscriva l'indirizzo
const debug = new URLSearchParams(location.search).has('debug');
const lab = initLab({
  id: '05', font: 'gatega',
  hint: 'Muovi l’aria col dito per spostare le bolle. Toccane una per farla scoppiare.',
});
const html = document.documentElement;

const P = {
  count: isMobile ? 7 : 11,          // bolle in scena a regime
  rMin: isMobile ? 26 : 40,
  rMax: isMobile ? 92 : 150,
  rise: reducedMotion ? 18 : 34,     // velocità di salita (px/s)
  gust: isMobile ? 16 : 28,          // bolle della raffica al cambio testo
  drops: 260,                         // goccioline massime
};
const MAXB = 72;

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const QUAD_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// parete e testo: il testo nuovo entra da sinistra dietro il fronte della raffica
const BG_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTextA, uTextB;
  uniform vec4 uRectA, uRectB;   // rettangoli in uv (x0, y0, w, h), y verso l'alto
  uniform float uFront;          // posizione del fronte (px CSS): a sinistra c'è il testo nuovo
  uniform vec2 uRes;
  uniform vec3 uInk;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float txt(sampler2D t, vec4 r) {
    vec2 q = (vUv - r.xy) / r.zw;
    if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
    return texture2D(t, q).a;
  }
  void main() {
    vec2 px = vUv * uRes;
    // parete di studio: luce morbida dall'alto a sinistra, angoli più scuri
    vec3 wall = vec3(0.925, 0.918, 0.895);
    float light = 1.0 - 0.13 * length((vUv - vec2(0.28, 0.9)) * vec2(uRes.x / uRes.y, 1.0) * 0.8);
    wall *= light;
    wall += (hash(floor(px * 0.7)) - 0.5) * 0.012; // grana della carta
    // fronte morbido e appena ondulato
    float edge = uFront + sin(px.y * 0.013) * 26.0 + sin(px.y * 0.041 + 1.3) * 10.0;
    float k = smoothstep(edge + 26.0, edge - 26.0, px.x);
    float m = mix(txt(uTextA, uRectA), txt(uTextB, uRectB), k);
    vec3 col = mix(wall, uInk, m);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const COPY_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  void main() { gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.0); }
`;

// ombra delle bolle sulla parete: un anello tenue con il centro più chiaro (la luce si concentra)
const SHADOW_VERT = /* glsl */`
  attribute vec4 iA; // x, y (px, y in alto), r, alpha
  attribute vec4 iC; // seed, age, pop, _
  uniform vec2 uRes, uOff;
  varying vec2 vP; varying float vA;
  void main() {
    float s = iA.z * 1.5;
    vec2 pos = iA.xy + uOff * iA.z + position.xy * s;
    vP = position.xy * 1.5;
    vA = iA.w * (1.0 - smoothstep(0.0, 0.3, iC.z));
    gl_Position = vec4(pos / uRes * 2.0 - 1.0, 0.0, 1.0);
  }
`;
const SHADOW_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vP; varying float vA;
  void main() {
    float d = length(vP);
    float ring = smoothstep(0.7, 0.98, d) * smoothstep(1.35, 1.0, d);
    float core = smoothstep(0.55, 0.0, d);
    // premoltiplicato: scurisce l'anello, schiarisce appena il centro
    vec3 c = vec3(1.0, 0.98, 0.94) * core * 0.05 * vA;
    float a = ring * 0.07 * vA;
    gl_FragColor = vec4(c, a);
  }
`;

const BUBBLE_VERT = /* glsl */`
  attribute vec4 iA; // x, y (px, y in alto), r, alpha
  attribute vec4 iB; // schiacciamento, angolo, onda a tre lobi, fase
  attribute vec4 iC; // seme, età (0..1), scoppio (0..1), rotazione
  attribute vec2 iD; // punto dello strappo (unità di raggio)
  uniform vec2 uRes;
  varying vec2 vP, vScreen, vHole;
  varying vec4 vB, vC;
  varying float vR, vA;
  void main() {
    float s = iA.z * 1.3;
    vec2 pos = iA.xy + position.xy * s;
    vP = position.xy * 1.3;
    vScreen = pos / uRes;
    vB = iB; vC = iC; vR = iA.z; vA = iA.w; vHole = iD;
    gl_Position = vec4(pos / uRes * 2.0 - 1.0, 0.0, 1.0);
  }
`;

const BUBBLE_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vP, vScreen, vHole;
  varying vec4 vB, vC;
  varying float vR, vA;
  uniform sampler2D uBg;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uL[8];
  uniform vec3 uW[8];

  // rumore di valore 3D
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.03 + 3.1) * 0.3 + noise(p * 4.1 + 7.7) * 0.15; }

  // spessore del film (nm) in un punto della sfera
  float thickness(vec3 n, float seed, float age) {
    float c = cos(vC.w), s = sin(vC.w);
    vec3 q = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z); // la bolla gira piano su sé stessa
    float t = uTime;
    vec3 p = q * 1.7 + vec3(seed * 9.1, seed * 4.3 - t * 0.06, seed * 2.7);
    vec3 w = vec3(fbm(p + vec3(0.0, t * 0.11, 0.0)), fbm(p + vec3(5.2, 1.3, t * 0.09)), fbm(p + vec3(9.1, t * 0.07, 2.4)));
    float f = fbm(p * 1.2 + (w - 0.5) * 3.2);
    float g = 0.5 - 0.5 * n.y;                       // 0 in alto, 1 in basso: il sapone scola
    float base = mix(170.0, 860.0, pow(g, 1.25));
    float th = base + (f - 0.5) * 640.0 * (0.5 + g);
    th *= 1.0 - age * 0.45;                          // invecchiando il film si assottiglia
    return max(th, 12.0);
  }

  // riflettanza del film sottile (Airy) per otto lunghezze d'onda, in RGB
  vec3 film(float th, float cosI) {
    const float n = 1.33;
    float sinT2 = (1.0 - cosI * cosI) / (n * n);
    float cosT = sqrt(max(0.0, 1.0 - sinT2));
    float F = 0.02 + 0.98 * pow(1.0 - cosI, 5.0);
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float c = cos(12.566 * n * th * cosT / uL[i]);
      acc += uW[i] * (2.0 * F * (1.0 - c) / (1.0 + F * F - 2.0 * F * c));
    }
    return acc;
  }

  // lo studio intorno: parete chiara, pavimento più scuro, una finestra a quattro vetri, una luce a striscia
  vec3 env(vec3 d) {
    float u = atan(d.x, d.z), v = asin(clamp(d.y, -1.0, 1.0));
    vec3 c = mix(vec3(0.3, 0.28, 0.27), vec3(0.8, 0.79, 0.77), smoothstep(-0.25, 0.1, v));
    c *= 0.9 + 0.1 * cos(u);
    // finestra
    vec2 w = vec2(u + 0.62, v - 0.42);
    vec2 hs = vec2(0.34, 0.27);
    if (abs(w.x) < hs.x && abs(w.y) < hs.y) {
      vec2 g = abs(w);
      float mull = step(0.018, g.x) * step(0.018, g.y);
      c = mix(vec3(0.25), vec3(3.4, 3.35, 3.2) * (1.0 - 0.25 * (w.y + hs.y) / hs.y * 0.5), mull);
    }
    // luce a striscia a destra
    float st = smoothstep(0.07, 0.04, abs(u - 1.05)) * smoothstep(0.5, 0.42, abs(v - 0.05));
    c = mix(c, vec3(2.4, 2.4, 2.45), st);
    // un mobile scuro in basso a destra (contrasto nei riflessi)
    float dk = smoothstep(0.2, 0.15, abs(u - 0.55)) * smoothstep(0.02, -0.03, v) * smoothstep(-0.5, -0.4, v);
    c = mix(c, vec3(0.08, 0.075, 0.07), dk);
    return c;
  }

  void main() {
    // sagoma deformata: schiacciamento lungo un asse e un'onda a tre lobi
    float ang = atan(vP.y, vP.x);
    float rr = 1.0 + vB.x * cos(2.0 * (ang - vB.y)) + vB.z * cos(3.0 * ang + vB.w);
    float d = length(vP) / rr;
    float aa = 1.5 / vR;
    float cover = smoothstep(1.0, 1.0 - aa, d);
    if (cover <= 0.0) discard;
    vec2 q = vP / rr;
    float z = sqrt(max(0.0, 1.0 - min(1.0, dot(q, q))));
    vec3 N = normalize(vec3(q, z));
    float cosI = max(N.z, 0.001);
    float seed = vC.x, age = vC.y, pop = vC.z;

    // davanti
    vec3 Rf = film(thickness(N, seed, age), cosI);
    vec3 Ef = env(reflect(vec3(0.0, 0.0, -1.0), N));
    // dietro (dall'interno): stessa x,y, z opposta; il riflesso arriva capovolto
    vec3 Nb = vec3(q, -z);
    vec3 Rb = film(thickness(Nb, seed, age), cosI);
    vec3 Db = vec3(-2.0 * z * q, 2.0 * z * z - 1.0);
    vec3 Eb = env(normalize(vec3(Db.xy, max(Db.z, -0.2))));

    // rifrazione: il testo dietro si piega e verso il bordo si capovolge appena
    float d2 = dot(q, q);
    vec2 off = -q * vR * (0.13 * d2 * d2 * d2 + 0.015) / uRes;
    vec3 bg = texture2D(uBg, vScreen + off).rgb;
    bg = mix(bg, texture2D(uBg, vScreen - q * vR * 0.04 / uRes).rgb, 0.25);

    float rf = dot(Rf, vec3(0.333)), rb = dot(Rb, vec3(0.333));
    vec3 col = bg * (1.0 - rf) * (1.0 - rb * 0.9);
    col += Ef * Rf * 1.3;
    col += Eb * Rb * 0.75 * (1.0 - rf);
    // un velo appena più scuro sul bordo: il film di taglio riflette la stanza, non la parete
    col *= 1.0 - smoothstep(0.86, 1.0, d) * 0.06;

    // scoppio: il film si apre dal punto toccato, il bordo dello strappo è più spesso e chiaro
    float alpha = cover * vA;
    if (pop > 0.0) {
      vec3 H = normalize(vec3(vHole, sqrt(max(0.0, 1.0 - dot(vHole, vHole)))));
      float a = acos(clamp(dot(N, H), -1.0, 1.0));
      float ab = acos(clamp(dot(Nb, H), -1.0, 1.0));
      float front = pop * 3.4;
      float hole = smoothstep(front - 0.05, front + 0.05, a);
      float rim = smoothstep(0.22, 0.0, abs(a - front)) * (1.0 - pop);
      float back = smoothstep(front - 0.05, front + 0.05, ab);
      col = mix(bg, col, hole * back);
      col += vec3(0.9, 0.92, 0.95) * rim * 0.35;
      alpha *= max(hole * back, rim);
    }
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// goccioline dello scoppio: piccole lenti con il bordo scuro e un punto di luce
const DROP_VERT = /* glsl */`
  attribute vec4 iA; // x, y (px, y in alto), r, alpha
  uniform vec2 uRes;
  varying vec2 vP, vScreen; varying float vR, vA;
  void main() {
    vec2 pos = iA.xy + position.xy * iA.z;
    vP = position.xy; vScreen = pos / uRes; vR = iA.z; vA = iA.w;
    gl_Position = vec4(pos / uRes * 2.0 - 1.0, 0.0, 1.0);
  }
`;
const DROP_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vP, vScreen; varying float vR, vA;
  uniform sampler2D uBg; uniform vec2 uRes;
  void main() {
    float d = length(vP);
    float cover = smoothstep(1.0, 0.8, d);
    if (cover <= 0.0) discard;
    vec3 bg = texture2D(uBg, vScreen - vP * vR * 2.2 / uRes).rgb;
    vec3 col = bg * mix(1.05, 0.35, smoothstep(0.4, 0.95, d));
    col += vec3(1.0) * smoothstep(0.35, 0.1, length(vP - vec2(-0.3, 0.35))) * 0.8;
    float a = cover * vA;
    gl_FragColor = vec4(col * a, a);
  }
`;

// pesi spettrali: otto lunghezze d'onda verso RGB (gaussiane, normalizzate per canale)
function spectral() {
  const L = [], W = [];
  for (let i = 0; i < 8; i++) L.push(410 + i * 42);
  const g = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
  const raw = L.map((l) => [g(l, 605, 48) + 0.25 * g(l, 430, 28), g(l, 545, 46), g(l, 455, 38)]);
  const sum = [0, 1, 2].map((c) => raw.reduce((a, w) => a + w[c], 0));
  raw.forEach((w) => W.push(new THREE.Vector3(w[0] / sum[0], w[1] / sum[1], w[2] / sum[2])));
  return { L, W };
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
const rnd = (a, b) => a + Math.random() * (b - a);

async function build() {
  const stage = createStage({ toneMapping: THREE.NoToneMapping, clearColor: 0xebeae5, clearAlpha: 1 });
  stage.setActive(false);
  const { renderer } = stage;
  renderer.autoClear = false;
  const cam = new THREE.Camera();
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  quadScene.add(quad);
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target || null); renderer.render(quadScene, cam); };

  let W = window.innerWidth, H = window.innerHeight;
  const db = new THREE.Vector2();
  renderer.getDrawingBufferSize(db);
  const bgRT = new THREE.WebGLRenderTarget(db.x, db.y, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const res = new THREE.Vector2(W, H);

  /* ---- testo ---- */
  const texA = new THREE.Texture(), texB = new THREE.Texture();
  for (const t of [texA, texB]) { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
  const rectA = new THREE.Vector4(), rectB = new THREE.Vector4();
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      uTextA: { value: texA }, uTextB: { value: texB }, uRectA: { value: rectA }, uRectB: { value: rectB },
      uFront: { value: -1e4 }, uRes: { value: res }, uInk: { value: new THREE.Color(0x101012) },
    },
  });
  let textRect = null;
  const makeText = (tex, rect) => {
    const info = lab.textCanvas({ color: '#000', cy: H * (W < 760 ? 0.43 : 0.46), maxW: W * (W < 760 ? 0.88 : 0.8), maxH: H * (W < 760 ? 0.36 : 0.5) });
    tex.dispose();
    tex.image = info.canvas; tex.needsUpdate = true;
    const r = info.rect;
    rect.set(r.left / W, 1 - (r.top + r.height) / H, r.width / W, r.height / H);
    textRect = r;
  };
  await lab.ready();
  makeText(texA, rectA);
  let bgDirty = true;

  const copyMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: COPY_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uTex: { value: bgRT.texture } },
  });

  /* ---- bolle (istanze) ---- */
  const base = new THREE.PlaneGeometry(2, 2);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('uv', base.getAttribute('uv'));
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4);
  const aB = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4);
  const aC = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4);
  const aD = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 2), 2);
  for (const a of [aA, aB, aC, aD]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iA', aA); geo.setAttribute('iB', aB); geo.setAttribute('iC', aC); geo.setAttribute('iD', aD);
  geo.instanceCount = 0;
  const { L, W: SW } = spectral();
  const premult = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const bubbleMat = new THREE.ShaderMaterial({
    vertexShader: BUBBLE_VERT, fragmentShader: BUBBLE_FRAG, ...premult,
    uniforms: { uBg: { value: bgRT.texture }, uRes: { value: res }, uTime: { value: 0 }, uL: { value: L }, uW: { value: SW } },
  });
  const bubbleMesh = new THREE.Mesh(geo, bubbleMat);
  bubbleMesh.frustumCulled = false;
  const shadowGeo = new THREE.InstancedBufferGeometry();
  shadowGeo.index = base.index;
  shadowGeo.setAttribute('position', base.getAttribute('position'));
  shadowGeo.setAttribute('iA', aA); shadowGeo.setAttribute('iC', aC);
  const shadowMat = new THREE.ShaderMaterial({
    vertexShader: SHADOW_VERT, fragmentShader: SHADOW_FRAG, ...premult,
    uniforms: { uRes: { value: res }, uOff: { value: new THREE.Vector2(0.22, -0.34) } },
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.frustumCulled = false;

  const dropGeo = new THREE.InstancedBufferGeometry();
  dropGeo.index = base.index;
  dropGeo.setAttribute('position', base.getAttribute('position'));
  const dA = new THREE.InstancedBufferAttribute(new Float32Array(P.drops * 4), 4);
  dA.setUsage(THREE.DynamicDrawUsage);
  dropGeo.setAttribute('iA', dA);
  dropGeo.instanceCount = 0;
  const dropMat = new THREE.ShaderMaterial({ vertexShader: DROP_VERT, fragmentShader: DROP_FRAG, ...premult, uniforms: { uBg: { value: bgRT.texture }, uRes: { value: res } } });
  const dropMesh = new THREE.Mesh(dropGeo, dropMat);
  dropMesh.frustumCulled = false;

  const fx = new THREE.Scene();
  fx.add(shadowMesh, bubbleMesh, dropMesh);

  /* ---- fisica ---- */
  const bubbles = [];
  const drops = [];
  let now = 0;
  const radius = () => {
    // tante medie, qualche grande
    const k = Math.pow(Math.random(), 1.8);
    return P.rMin + (P.rMax - P.rMin) * k;
  };
  const add = (o) => {
    if (bubbles.length >= MAXB) return null;
    const b = {
      x: 0, y: 0, vx: 0, vy: 0, r: radius(), seed: Math.random(), born: now, life: rnd(26, 50), alpha: 0,
      sq: 0, sqv: 0, sa: 0, w3: 0, w3v: 0, ph: Math.random() * 6.28, spin: Math.random() * 6.28, spinV: rnd(-0.25, 0.25),
      pop: 0, popping: false, hole: [0, 0], extra: false, ...o,
    };
    bubbles.push(b);
    gsap.to(b, { alpha: 1, duration: o.fade ?? 0.6 });
    return b;
  };
  const spawnBottom = () => {
    const r = radius();
    add({ r, x: rnd(r, W - r), y: H + r + rnd(10, 80), vy: -rnd(40, 90), vx: rnd(-20, 20), alpha: 1, fade: 0.01 });
  };
  // all'apertura le bolle sono già in aria, sparse
  const seedScene = () => {
    const n = P.count;
    for (let i = 0; i < n; i++) {
      const r = radius();
      const x = W * ((i + 0.5) / n) + rnd(-W / n * 0.35, W / n * 0.35);
      const y = H * rnd(0.12, 0.92);
      add({ r, x, y, vy: -rnd(10, 40), vx: rnd(-15, 15), born: -rnd(0, 20) });
    }
  };

  // scoppio
  const pop = (b, hx = 0, hy = 0) => {
    if (b.popping) return;
    b.popping = true;
    b.hole = [hx, hy];
    gsap.to(b, { pop: 1, duration: reducedMotion ? 0.2 : 0.11, ease: 'none', onComplete: () => { b.dead = true; } });
    // l'anello del film si strappa in goccioline che volano via e cadono
    const n = Math.round(10 + b.r * 0.22);
    const ha = Math.atan2(-hy, hx); // il punto toccato, in coordinate dello schermo (y in basso)
    for (let i = 0; i < n && drops.length < P.drops; i++) {
      // più gocce dalla parte opposta allo strappo, dove il bordo arriva per ultimo
      const a = ha + Math.PI + (Math.random() - 0.5) * Math.PI * 1.9;
      const rr = b.r * rnd(0.85, 1.02);
      const sp = rnd(60, 260) * (0.5 + b.r / P.rMax);
      drops.push({
        x: b.x + Math.cos(a) * rr, y: b.y + Math.sin(a) * rr,
        vx: Math.cos(a) * sp + b.vx, vy: Math.sin(a) * sp + b.vy - rnd(20, 120),
        r: rnd(1.2, 3.2) * (isMobile ? 0.9 : 1), life: rnd(0.45, 0.9), t: 0, delay: rnd(0, 0.07),
      });
    }
  };

  // puntatore: l'aria spostata dal dito/mouse
  const ptr = { x: -999, y: -999, vx: 0, vy: 0, t: 0, on: false };
  const hit = (x, y) => {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (b.popping) continue;
      const dx = x - b.x, dy = y - b.y;
      if (dx * dx + dy * dy < b.r * b.r * 1.02) return b;
    }
    return null;
  };
  window.addEventListener('pointermove', (e) => {
    const t = performance.now();
    const dt = Math.max(8, t - ptr.t) / 1000;
    if (ptr.on) {
      const k = Math.min(1, dt * 14);
      ptr.vx += ((e.clientX - ptr.x) / dt - ptr.vx) * k;
      ptr.vy += ((e.clientY - ptr.y) / dt - ptr.vy) * k;
    }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = t; ptr.on = true;
    if (e.pointerType === 'mouse') document.body.classList.toggle('on-bubble', !!hit(e.clientX, e.clientY));
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.on = true; ptr.vx = ptr.vy = 0;
    const b = hit(e.clientX, e.clientY);
    if (b) { pop(b, (e.clientX - b.x) / b.r, -(e.clientY - b.y) / b.r); return; }
    // nel vuoto: uno sbuffo d'aria che allontana le bolle vicine
    for (const o of bubbles) {
      const dx = o.x - e.clientX, dy = o.y - e.clientY, d = Math.hypot(dx, dy), R = 280 + o.r;
      if (d < R && d > 1) { const f = (1 - d / R) * 320; o.vx += dx / d * f; o.vy += dy / d * f; o.sqv += (1 - d / R) * 1.2; o.sa = Math.atan2(-dy, dx); }
    }
  });
  const leave = () => { ptr.on = false; ptr.vx = ptr.vy = 0; };
  window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave(); });
  window.addEventListener('pointercancel', leave);
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) leave(); });

  // raffica (cambio testo)
  const gust = { on: false, front: -1e4, speed: 0, t: 0, dur: 1.7 };
  let finishGust = () => {}, moveGust = () => {};

  let spawnT = 0;
  const wrapNoise = (t, s) => Math.sin(t * 0.7 + s * 40) * 0.6 + Math.sin(t * 1.31 + s * 17) * 0.4;

  function step(dt) {
    now += dt;
    if (gust.on) moveGust(dt);
    // decadimento della velocità del puntatore quando sta fermo
    if (performance.now() - ptr.t > 60) { ptr.vx *= Math.exp(-dt * 8); ptr.vy *= Math.exp(-dt * 8); }
    const calm = reducedMotion ? 0.5 : 1;
    for (const b of bubbles) {
      if (b.popping) continue;
      const m = 1 / (0.6 + b.r / P.rMax); // le piccole si lasciano portare di più
      // salita lenta con ondeggiamento
      b.vy += (-P.rise * (0.7 + 0.5 * (1 - b.r / P.rMax)) - b.vy) * dt * 0.5;
      b.vx += wrapNoise(now + b.seed * 10, b.seed) * 22 * dt * calm * m;
      b.vy += wrapNoise(now * 1.3 + 5, b.seed + 0.3) * 14 * dt * calm * m;
      // un richiamo lievissimo verso il centro: le bolle non restano ammucchiate su un bordo
      if (!b.gusty) b.vx += (W / 2 - b.x) / W * 16 * dt;
      // aria del puntatore
      if (ptr.on) {
        const dx = b.x - ptr.x, dy = b.y - ptr.y, d = Math.hypot(dx, dy), R = b.r + 180;
        if (d < R) {
          const f = 1 - d / R;
          b.vx += (ptr.vx * 0.55 - b.vx) * f * f * dt * 6 * m;
          b.vy += (ptr.vy * 0.55 - b.vy) * f * f * dt * 6 * m;
          // il dito non passa dentro la bolla: la spinge
          if (d < b.r + 14 && d > 0.1) { const push = (b.r + 14 - d); b.x += dx / d * push * 0.5; b.y += dy / d * push * 0.5; b.sqv += push * 0.004; b.sa = Math.atan2(-dy, dx); }
          const sp = Math.hypot(ptr.vx, ptr.vy);
          b.sqv += f * Math.min(sp, 1500) * 0.00012 * dt * 60;
          if (sp > 50) b.sa = Math.atan2(-ptr.vy, ptr.vx);
        }
      }
      // raffica: il vento la porta con sé finché il fronte la supera
      if (gust.on && b.x < gust.front + 260 && !(b.stay && b.x > W * 0.25)) {
        const f = Math.min(1, (gust.front + 260 - b.x) / 260);
        b.vx += (gust.speed * (b.extra ? 1 : 0.08) - b.vx) * dt * 2.2 * f * m;
        b.vy += wrapNoise(now * 3 + b.seed * 7, b.seed) * 60 * dt;
      }
      // attrito dell'aria
      const k = Math.exp(-dt * 0.9);
      b.vx *= k; b.vy = b.vy * Math.exp(-dt * 0.3);
      b.x += b.vx * dt; b.y += b.vy * dt;
      // pareti laterali morbide (non per le bolle ancora spinte dalla raffica)
      if (b.gusty && !gust.on && b.vx < 70) b.gusty = false;
      if (!b.gusty) {
        if (b.x < b.r * 0.6) b.vx += (b.r * 0.6 - b.x) * dt * 6;
        if (b.x > W - b.r * 0.6) b.vx -= (b.x - (W - b.r * 0.6)) * dt * 6;
      }
      // il film oscilla: schiacciamento (molla) e lobi
      const kk = 60 / (0.4 + b.r / 60);
      b.sqv += (-kk * b.sq) * dt - b.sqv * dt * 3.2;
      b.sq += b.sqv * dt;
      b.sq = Math.max(-0.12, Math.min(0.12, b.sq));
      b.w3v += (-kk * 1.8 * b.w3) * dt - b.w3v * dt * 3.5 + (Math.random() - 0.5) * 0.25 * dt * calm;
      b.w3 += b.w3v * dt;
      b.w3 = Math.max(-0.05, Math.min(0.05, b.w3));
      b.spin += b.spinV * dt;
      // esce dall'alto o dai lati: sparisce; vecchia: scoppia da sola
      if (b.y < -b.r * 1.4 || b.x < -b.r * 3 - (b.gusty ? W : 0) || b.x > W + b.r * 3) b.dead = true;
      else if (now - b.born > b.life) pop(b, rnd(-0.4, 0.4), rnd(0.4, 0.8));
    }
    // si spingono tra loro: urto morbido, si deformano lungo la linea d'urto
    for (let i = 0; i < bubbles.length; i++) {
      const a = bubbles[i];
      if (a.popping) continue;
      for (let j = i + 1; j < bubbles.length; j++) {
        const b = bubbles[j];
        if (b.popping) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), lim = a.r + b.r;
        if (d < lim && d > 0.01) {
          const nx = dx / d, ny = dy / d, over = lim - d;
          const wa = b.r / lim, wb = a.r / lim;
          a.x -= nx * over * wa * 0.5; a.y -= ny * over * wa * 0.5;
          b.x += nx * over * wb * 0.5; b.y += ny * over * wb * 0.5;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const imp = -rv * 0.6;
            a.vx -= nx * imp * wa; a.vy -= ny * imp * wa;
            b.vx += nx * imp * wb; b.vy += ny * imp * wb;
          }
          const s = Math.min(0.5, over / lim) * 0.9;
          a.sqv -= s; b.sqv -= s; // schiacciate lungo la normale
          a.sa = b.sa = Math.atan2(-ny, nx);
        }
      }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].dead) bubbles.splice(i, 1);
    // nuove bolle dal basso
    const live = bubbles.filter((b) => !b.popping && !b.gusty).length;
    spawnT -= dt;
    if (live < P.count && spawnT <= 0) { spawnBottom(); spawnT = live < P.count * 0.6 ? rnd(0.3, 0.7) : rnd(0.9, 2.2); }
    // dopo la raffica le bolle in più se ne vanno, una alla volta
    if (!gust.on) {
      const extra = bubbles.filter((b) => b.extra && !b.popping);
      if (extra.length && live > P.count + 1 && Math.random() < dt * 1.2) {
        const b = extra[(Math.random() * extra.length) | 0];
        if (now - b.born > 3) pop(b, rnd(-0.7, 0.7), rnd(-0.7, 0.7));
      }
    }
    // goccioline
    for (const d of drops) {
      if (d.delay > 0) { d.delay -= dt; continue; }
      d.t += dt;
      d.vy += 1300 * dt;
      d.vx *= Math.exp(-dt * 2); d.vy *= Math.exp(-dt * 0.6);
      d.x += d.vx * dt; d.y += d.vy * dt;
    }
    for (let i = drops.length - 1; i >= 0; i--) if (drops[i].t > drops[i].life || drops[i].y > H + 10) drops.splice(i, 1);
  }

  function upload() {
    const A = aA.array, B = aB.array, C = aC.array, D = aD.array;
    const n = Math.min(MAXB, bubbles.length);
    for (let i = 0; i < n; i++) {
      const b = bubbles[i];
      A[i * 4] = b.x; A[i * 4 + 1] = H - b.y; A[i * 4 + 2] = b.r; A[i * 4 + 3] = b.alpha;
      B[i * 4] = b.sq; B[i * 4 + 1] = b.sa; B[i * 4 + 2] = b.w3; B[i * 4 + 3] = b.ph;
      C[i * 4] = b.seed; C[i * 4 + 1] = Math.min(1, Math.max(0, (now - b.born) / b.life)); C[i * 4 + 2] = b.pop; C[i * 4 + 3] = b.spin;
      D[i * 2] = b.hole[0]; D[i * 2 + 1] = b.hole[1];
    }
    geo.instanceCount = n; shadowGeo.instanceCount = n;
    aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = aD.needsUpdate = true;
    const E = dA.array;
    let m = 0;
    for (const d of drops) {
      if (d.delay > 0) continue;
      E[m * 4] = d.x; E[m * 4 + 1] = H - d.y; E[m * 4 + 2] = d.r * 1.4; E[m * 4 + 3] = 1 - Math.max(0, (d.t - d.life * 0.6) / (d.life * 0.4));
      m++;
    }
    dropGeo.instanceCount = m;
    dA.needsUpdate = true;
  }

  seedScene();
  for (let i = 0; i < 30; i++) step(1 / 30);

  stage.onFrame((t, dt) => {
    step(dt);
    upload();
    bubbleMat.uniforms.uTime.value = t;
    if (bgDirty || gust.on) { pass(bgMat, bgRT); bgDirty = false; }
    pass(copyMat, null);
    renderer.setRenderTarget(null);
    renderer.render(fx, cam);
  });

  /* ---- cambio testo: una raffica di bolle attraversa lo schermo e lascia il testo nuovo ---- */
  // il fronte avanza con il tempo della simulazione (vedi step), così bolle e testo restano insieme
  finishGust = () => {
    gust.on = false;
    // il nuovo testo diventa quello di riferimento
    texA.dispose(); texA.image = texB.image; texA.needsUpdate = true; rectA.copy(rectB);
    bgMat.uniforms.uFront.value = -1e4; bgDirty = true;
    spawnT = 0.3; // la scena si ripopola dal basso
  };
  moveGust = (dt) => {
    gust.t += dt;
    const p = Math.min(1, gust.t / gust.dur);
    const e = 0.5 - 0.5 * Math.cos(Math.PI * p);
    gust.front = (-0.25 + 1.5 * e) * W;
    bgMat.uniforms.uFront.value = gust.front - W * 0.12;
    if (p >= 1) finishGust();
  };
  lab.onChange(() => {
    if (gust.on) finishGust();
    // il testo attuale resta in A, il nuovo entra come B
    makeText(texB, rectB);
    const n = reducedMotion ? Math.round(P.gust * 0.4) : P.gust;
    const cy = textRect.top + textRect.height / 2, span = Math.max(textRect.height * 1.1, H * 0.45);
    for (let i = 0; i < n; i++) {
      const r = P.rMin * 0.6 + Math.pow(Math.random(), 2.2) * (P.rMax * 0.75 - P.rMin * 0.6);
      // quasi tutte attraversano e se ne vanno; qualcuna, più lenta, resta
      const stay = i % 6 === 0;
      add({
        r, x: -r - rnd(0, W * 0.6), y: cy + (Math.random() - 0.5) * span * 1.3, vx: rnd(500, 900), vy: rnd(-60, 30),
        extra: true, gusty: !stay, stay, alpha: 1, fade: 0.01, life: rnd(14, 30),
      });
    }
    gust.speed = W * (reducedMotion ? 0.6 : 1.25);
    gust.t = 0; gust.dur = reducedMotion ? 2.4 : 1.7;
    gust.front = -0.25 * W;
    gust.on = true;
  });

  window.addEventListener('resize', () => {
    W = window.innerWidth; H = window.innerHeight;
    res.set(W, H);
    renderer.getDrawingBufferSize(db);
    bgRT.setSize(db.x, db.y);
    makeText(texA, rectA);
    bgDirty = true;
  });

  return { bubbles, drops, pop, step, gust, ptr };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  const still = document.querySelector('.js-still');
  const setStill = () => {
    if (!still) return;
    const f = lab.font;
    still.textContent = f.upper ? lab.text.toUpperCase() : lab.text;
    still.style.fontFamily = `"${f.family}", system-ui, sans-serif`;
    still.style.fontStyle = f.style; still.style.fontWeight = f.weight;
  };
  setStill();
  lab.onChange(setStill);
  let exp = null;
  if (webglAvailable()) {
    try { exp = await build(); } catch (e) { console.warn(e); exp = null; }
  }
  if (!exp) noWebGLFallback();
  html.classList.add('is-on');
  if (debug) window.__exp = exp;
}

start();
