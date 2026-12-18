// Two Buttons Lab, 09 Sabbia: il testo è un mucchio di decine di migliaia di granelli.
// Simulazione su GPU: ogni granello è un texel di una texture (posizione e velocità) aggiornata a ping-pong;
// una seconda texture, a bassa risoluzione, è il vento: il puntatore lo spinge, lui si trascina da solo e cala.
// Disegno in tre passaggi: 1) altezza del mucchio (ogni granello deposita un poco di sabbia),
// 2) colore dei granelli (ocra, quarzo, granelli scuri, ognuno con la sua piccola ombra),
// 3) composizione con luce radente: rilievo dal gradiente dell'altezza, ombre portate sulla pietra, occlusione.
import { THREE, gsap, webglAvailable, noWebGLFallback, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const DEBUG = new URLSearchParams(location.search).has('debug'); // letto prima che il Lab riscriva l'indirizzo
const lab = initLab({ id: '09', dark: true, hint: 'Il puntatore è vento: soffia via la sabbia. Clicca o tocca per un soffio forte.' });
const html = document.documentElement;

const SIDE = isMobile ? 176 : 272; // granelli = SIDE²: 31 mila su telefono, 74 mila su desktop
const COUNT = SIDE * SIDE;
const STRAY = 0.02; // quota di granelli sparsi sulla pietra attorno alle lettere

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const QUAD_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// rumore e campo a rotore (curl) per scie e vortici
const NOISE = /* glsl */`
  vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
               mix(dot(hash2(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash2(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
  }
  vec2 curl(vec2 p) {
    float e = 0.05;
    float a = noise(p + vec2(0, e)), b = noise(p - vec2(0, e)), c = noise(p + vec2(e, 0)), d = noise(p - vec2(e, 0));
    return vec2(a - b, -(c - d)) / (2.0 * e);
  }
`;

// vento: si trascina da solo (advezione), cala col tempo; il puntatore lo spinge lungo il suo tragitto
const WIND_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uWind;
  uniform vec2 uRes;      // px CSS dello schermo
  uniform float uDt, uDecay;
  uniform vec2 uP0, uP1, uPV; // segmento percorso dal puntatore (px, y in basso) e sua velocità (px/s)
  uniform float uR, uOn;
  uniform vec4 uBlast;    // centro px, forza px/s, raggio px
  varying vec2 vUv;
  ${NOISE}
  float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0); return length(pa - ba * h); }
  void main() {
    vec2 px = vUv * uRes;
    vec2 w0 = texture2D(uWind, vUv).xy;
    vec2 w = texture2D(uWind, (px - w0 * uDt) / uRes).xy * exp(-uDecay * uDt);
    if (uOn > 0.0) {
      float d = seg(px, uP0, uP1);
      float k = exp(-d * d / (uR * uR));
      w = mix(w, uPV, clamp(k * 0.8, 0.0, 1.0));
    }
    if (uBlast.z > 0.0) {
      vec2 q = px - uBlast.xy; float r = length(q);
      w += q / max(r, 1.0) * uBlast.z * exp(-r * r / (uBlast.w * uBlast.w));
    }
    gl_FragColor = vec4(w, 0.0, 1.0);
  }
`;

// granelli: stato = posizione (0..1, y in basso come le texture) e velocità (1/s)
const SIM_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uState, uHome, uWind;
  uniform vec2 uRes;
  uniform float uDt, uTime, uReturn, uRetSpeed;
  uniform vec4 uBlast;    // centro px, forza px/s, raggio px
  uniform vec3 uGust;     // direzione e forza (px/s) della folata che spazza la parola
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec4 s = texture2D(uState, vUv);
    vec4 h = texture2D(uHome, vUv);
    vec2 p = s.xy * uRes, v = s.zw * uRes;
    float seed = h.z;
    float r1 = fract(seed * 7.31), r2 = fract(seed * 31.7), r3 = fract(seed * 13.13);
    vec2 home = h.xy * uRes;

    vec2 w = texture2D(uWind, s.xy).xy;
    // la folata spazza in diagonale, più forte in alto: la parola si sfalda a strisce
    float band = 0.75 + 0.5 * noise(vec2(p.y * 0.012, uTime * 0.7));
    w += uGust.xy * uGust.z * band * (0.65 + 0.7 * r3);
    float wm = length(w);
    float lift = smoothstep(18.0, 140.0, wm);
    float mob = mix(0.6, 1.35, r1);                // i granelli piccoli volano più lontano
    v += (w * mob - v) * min(1.0, lift * 5.0 * uDt);
    vec2 c = curl(p * 0.0045 + vec2(uTime * 0.11, -uTime * 0.07));
    v += c * wm * 1.9 * lift * uDt;                // vortici nella scia
    v.y -= 55.0 * lift * uDt;                       // gravità leggera (y verso l'alto nelle texture)

    // ritorno: quando il vento cala i granelli tornano al loro posto, a scie, uno dopo l'altro
    vec2 to = home - p; float d = length(to);
    float gate = smoothstep(seed * 0.75, seed * 0.75 + 0.25, uReturn) * (1.0 - lift);
    if (gate > 0.0) {
      float vmax = mix(220.0, 680.0, r2) * uRetSpeed;
      vec2 dir = to / max(d, 1e-3);
      vec2 side = vec2(-dir.y, dir.x) * c.x * 0.9 * smoothstep(6.0, 140.0, d);
      vec2 desired = (dir + side) * min(d * 3.5, vmax);
      v += (desired - v) * min(1.0, 5.0 * uDt) * gate;
      if (d < 1.2) { v *= 0.5; p = mix(p, home, 0.35 * gate); }
    }
    // attrito: a terra la sabbia si ferma subito, in volo scorre
    v *= exp(-mix(6.5, 0.7, lift) * uDt * (1.0 - gate * 0.85));

    if (uBlast.z > 0.0) {
      vec2 q = p - uBlast.xy; float r = length(q);
      v += q / max(r, 1.0) * uBlast.z * exp(-r * r / (uBlast.w * uBlast.w)) * mob * (0.6 + 0.8 * r2);
    }
    p += v * uDt;
    gl_FragColor = vec4(p / uRes, v / uRes);
  }
`;

// attributi comuni dei granelli
const GRAIN_HEAD = /* glsl */`
  uniform sampler2D uState, uHome;
  uniform float uPx, uGrain;
  attribute vec2 aRef;
  varying float vSeed;
  vec4 grainPos(out vec4 h) {
    vec4 s = texture2D(uState, aRef);
    h = texture2D(uHome, aRef);
    vSeed = h.z;
    return vec4(s.xy * 2.0 - 1.0, 0.0, 1.0);
  }
`;

// 1) altezza: ogni granello lascia una gobba gaussiana; sommate fanno il mucchio
const HEIGHT_VERT = /* glsl */`
  ${GRAIN_HEAD}
  uniform float uHScale, uKernel;
  void main() {
    vec4 h; gl_Position = grainPos(h);
    gl_PointSize = uKernel * 2.0 * uPx * uHScale;
  }
`;
const HEIGHT_FRAG = /* glsl */`
  precision highp float;
  uniform float uDeposit;
  varying float vSeed;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    gl_FragColor = vec4(exp(-3.0 * r2) * uDeposit * (0.9 + 0.2 * fract(vSeed * 3.7)), 0.0, 0.0, 1.0);
  }
`;

// 2) colore: granelli irregolari, ognuno con luce e ombra proprie
const COLOR_VERT = /* glsl */`
  ${GRAIN_HEAD}
  varying vec3 vCol;
  varying float vSize, vSpark;
  vec3 palette(float k, float j) {
    vec3 c;
    if (k < 0.30) c = vec3(0.80, 0.60, 0.36);        // ocra
    else if (k < 0.58) c = vec3(0.88, 0.76, 0.57);   // sabbia chiara
    else if (k < 0.70) c = vec3(0.95, 0.92, 0.86);   // quarzo
    else if (k < 0.84) c = vec3(0.66, 0.40, 0.24);   // terracotta
    else if (k < 0.95) c = vec3(0.34, 0.27, 0.21);   // granelli scuri
    else c = vec3(0.10, 0.09, 0.085);                // magnetite
    return c * (0.82 + 0.36 * j);
  }
  void main() {
    vec4 h; gl_Position = grainPos(h);
    float k = fract(vSeed * 17.77), j = fract(vSeed * 51.3), z = fract(vSeed * 91.1);
    vCol = palette(k, j);
    vSpark = step(0.58, k) * step(k, 0.70);
    vSize = (0.62 + 0.75 * z * z) * uGrain;
    gl_PointSize = max(1.0, vSize * 2.0 * uPx + 1.0);
  }
`;
const COLOR_FRAG = /* glsl */`
  precision highp float;
  uniform vec3 uLight;
  varying float vSeed;
  varying vec3 vCol;
  varying float vSize, vSpark;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    // forma irregolare: ellisse ruotata, appena schiacciata
    float a = vSeed * 40.0;
    mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
    vec2 e = R * q; e.x *= 1.0 + 0.45 * fract(vSeed * 5.3);
    float r2 = dot(e, e);
    if (r2 > 1.0) discard;
    vec3 n = vec3(q.x, -q.y, sqrt(max(0.0, 1.0 - r2)));
    float dif = 0.42 + 0.75 * max(dot(n, uLight), 0.0);
    vec3 col = vCol * dif;
    vec3 hv = normalize(uLight + vec3(0.0, 0.0, 1.0));
    col += vSpark * pow(max(dot(n, hv), 0.0), 24.0) * 0.9 * step(0.55, fract(vSeed * 77.7));
    gl_FragColor = vec4(col, 1.0);
  }
`;

// 3) composizione: pietra, granelli, luce radente, ombre portate e occlusione
const COMP_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uColor, uHeight;
  uniform vec2 uRes;         // px CSS
  uniform vec3 uLight;       // direzione della luce (y in alto)
  uniform float uTime, uRelief;
  varying vec2 vUv;
  ${NOISE}
  float H(vec2 px) { return texture2D(uHeight, px / uRes).r; }
  void main() {
    vec2 px = vUv * uRes;
    float h = H(px);
    float e = 3.0;
    vec2 g = vec2(H(px + vec2(e, 0)) - H(px - vec2(e, 0)), H(px + vec2(0, e)) - H(px - vec2(0, e))) / (2.0 * e);
    vec3 n = normalize(vec3(-g * uRelief, 1.0));
    float flat0 = uLight.z;
    float dif = max(dot(n, uLight), 0.0) / flat0;

    // ombra portata: cammino verso la luce nella mappa delle altezze
    vec2 L2 = normalize(uLight.xy);
    float tanE = uLight.z / length(uLight.xy);
    float sh = 1.0;
    for (int i = 1; i <= 14; i++) {
      float t = float(i) * float(i) * 0.38 + float(i) * 1.2;
      float hh = H(px + L2 * t);
      sh = min(sh, 1.0 - clamp((hh - h - t * tanE) * 0.55, 0.0, 1.0));
    }
    sh = mix(0.18, 1.0, sh);
    // occlusione: dove i granelli sono fitti e nelle conche
    float blur = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      blur += H(px + vec2(cos(a), sin(a)) * 9.0);
    }
    blur /= 8.0;
    float ao = clamp(1.0 - (blur - h) * 0.22, 0.55, 1.0);
    float contact = clamp(1.0 - blur * 0.09, 0.35, 1.0);

    // la pietra: scura e calda, grana fine, appena più chiara verso la luce
    vec2 uv = px / max(uRes.x, uRes.y);
    float grainN = noise(px * 0.9) * 0.5 + noise(px * 0.23) * 0.35 + noise(px * 0.031) * 0.6;
    vec3 stone = vec3(0.078, 0.062, 0.050) * (1.0 + 0.16 * grainN);
    float spot = smoothstep(1.25, 0.0, length((vUv - vec2(0.18, 0.95)) * vec2(uRes.x / uRes.y, 1.0) * 0.8));
    stone *= 0.62 + 0.75 * spot;
    vec3 light = vec3(1.0, 0.92, 0.80);
    vec3 amb = vec3(0.30, 0.31, 0.36);

    vec4 c = texture2D(uColor, vUv);
    vec3 sand = c.rgb * (amb * 0.55 * ao + light * dif * sh * 0.78 * ao) * (0.78 + 0.35 * spot);
    vec3 floorC = stone * (amb * 0.8 + light * sh * contact * 0.6);
    vec3 col = mix(floorC, sand, c.a);
    // vignetta e leggero tono pellicola
    col *= 1.0 - 0.35 * smoothstep(0.55, 1.25, length((vUv - 0.5) * vec2(1.25, 1.0)) * 1.25);
    col = col / (1.0 + col * 0.35);
    col = pow(col, vec3(0.92));
    col += (fract(sin(dot(px + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ------------------------------------------------------------------ */
/* Dove stanno i granelli: dentro le lettere, più fitti al centro dei tratti */
/* ------------------------------------------------------------------ */
function layoutHomes() {
  const W = window.innerWidth, H = window.innerHeight;
  const narrow = W < 760;
  const info = lab.textCanvas({
    maxW: W * (narrow ? 0.93 : 0.8), maxH: H * (narrow ? 0.34 : 0.52), color: '#000', scale: 1, pad: 0.3,
    cy: H * (narrow ? 0.44 : 0.48),
  });
  const { canvas, rect, size } = info;
  const cw = canvas.width, ch = canvas.height;
  const a = canvas.getContext('2d').getImageData(0, 0, cw, ch).data;
  // la stessa scritta sfocata: pesa i punti verso il centro dei tratti, così la sabbia fa un mucchio
  const bc = document.createElement('canvas');
  bc.width = cw; bc.height = ch;
  const bx = bc.getContext('2d');
  bx.filter = `blur(${Math.max(1.5, size * 0.03)}px)`;
  bx.drawImage(canvas, 0, 0);
  const b = bx.getImageData(0, 0, cw, ch).data;
  // campionamento stratificato sulla distribuzione dei pesi: densità regolare, niente grumi casuali nel mucchio
  const inside = [];
  const cdf = [];
  let tot = 0;
  for (let i = 0, n = cw * ch; i < n; i++) {
    if (a[i * 4 + 3] > 120) { inside.push(i); tot += 0.3 + 0.7 * (b[i * 4 + 3] / 255) ** 1.8; cdf.push(tot); }
  }
  const area = Math.max(1, inside.length);
  const homes = new Float32Array(COUNT * 4);
  const nStray = Math.floor(COUNT * STRAY);
  const nMain = COUNT - nStray;
  // ordine casuale dei texel: i granelli vicini nella texture non sono vicini sullo schermo
  const order = new Uint32Array(COUNT);
  for (let k = 0; k < COUNT; k++) order[k] = k;
  for (let k = COUNT - 1; k > 0; k--) { const r = (Math.random() * (k + 1)) | 0; const t = order[k]; order[k] = order[r]; order[r] = t; }
  let ci = 0;
  for (let m = 0; m < COUNT; m++) {
    const k = order[m];
    let x, y;
    if (m < nMain) {
      const target = ((m + Math.random()) / nMain) * tot;
      while (ci < cdf.length - 1 && cdf[ci] < target) ci++;
      const i = inside[ci];
      x = (i % cw) + Math.random(); y = ((i / cw) | 0) + Math.random();
    } else {
      // granelli sparsi: una polvere che si dirada allontanandosi dalle lettere
      const i = inside[(Math.random() * inside.length) | 0];
      const rr = size * (0.04 + 0.32 * Math.random() ** 2.6), th = Math.random() * Math.PI * 2;
      x = (i % cw) + Math.cos(th) * rr; y = ((i / cw) | 0) + Math.sin(th) * rr;
    }
    const sx = rect.left + x, sy = rect.top + y;
    homes[k * 4] = sx / W;
    homes[k * 4 + 1] = 1 - sy / H; // y in alto, come le texture
    homes[k * 4 + 2] = Math.random();
    homes[k * 4 + 3] = 0;
  }
  // grandezza del granello: la sabbia copre le lettere con più strati, qualunque sia la loro superficie
  const grain = Math.min(2.1, Math.max(0.75, Math.sqrt((3.2 * area) / (COUNT * Math.PI))));
  return { homes, area, size, grain, rect };
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
function build() {
  const canvas = document.querySelector('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  renderer.setPixelRatio(pr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.autoClear = false;
  const ext = renderer.extensions;
  const fullFloat = ext.has('EXT_color_buffer_float');
  if (!fullFloat && !ext.has('EXT_color_buffer_half_float')) throw new Error('niente texture float');
  const stateType = fullFloat ? THREE.FloatType : THREE.HalfFloatType;

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const pass = (mat) => { const s = new THREE.Scene(); const m = new THREE.Mesh(quadGeo, mat); m.frustumCulled = false; s.add(m); return s; };
  const rtOpts = (type, filter) => ({ type, format: THREE.RGBAFormat, minFilter: filter, magFilter: filter, depthBuffer: false, generateMipmaps: false });

  const view = { W: window.innerWidth, H: window.innerHeight };
  const res = new THREE.Vector2(view.W, view.H);

  // stato dei granelli
  let lay = layoutHomes();
  const homeTex = new THREE.DataTexture(lay.homes, SIDE, SIDE, THREE.RGBAFormat, THREE.FloatType);
  homeTex.needsUpdate = true;
  const start = new Float32Array(COUNT * 4);
  for (let k = 0; k < COUNT; k++) {
    // all'inizio la sabbia è sparsa attorno alle lettere, come dopo una folata: poi il vento cala e si raccoglie
    const r = Math.sqrt(-2 * Math.log(Math.random() + 1e-6)) * 0.16, th = Math.random() * Math.PI * 2;
    start[k * 4] = lay.homes[k * 4] + Math.cos(th) * r * (view.H / view.W) + 0.06;
    start[k * 4 + 1] = lay.homes[k * 4 + 1] + Math.sin(th) * r * 0.8;
    start[k * 4 + 2] = 0; start[k * 4 + 3] = 0;
  }
  const startTex = new THREE.DataTexture(start, SIDE, SIDE, THREE.RGBAFormat, THREE.FloatType);
  startTex.needsUpdate = true;
  let stA = new THREE.WebGLRenderTarget(SIDE, SIDE, rtOpts(stateType, THREE.NearestFilter));
  let stB = stA.clone();

  // vento a bassa risoluzione
  const windW = Math.round(Math.min(160, view.W / 9)), windH = Math.round(windW * view.H / view.W);
  let wA = new THREE.WebGLRenderTarget(windW, windH, rtOpts(THREE.HalfFloatType, THREE.LinearFilter));
  let wB = wA.clone();

  const copy = new THREE.ShaderMaterial({ uniforms: { uT: { value: startTex } }, vertexShader: QUAD_VERT, fragmentShader: 'precision highp float; uniform sampler2D uT; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uT, vUv); }' });
  const copyScene = pass(copy);
  renderer.setRenderTarget(stA); renderer.render(copyScene, cam);
  renderer.setRenderTarget(wA); renderer.setClearColor(0x000000, 1); renderer.clear();
  renderer.setRenderTarget(wB); renderer.clear();

  const windMat = new THREE.ShaderMaterial({
    uniforms: {
      uWind: { value: null }, uRes: { value: res }, uDt: { value: 0 }, uDecay: { value: 1.25 },
      uP0: { value: new THREE.Vector2() }, uP1: { value: new THREE.Vector2() }, uPV: { value: new THREE.Vector2() },
      uR: { value: 60 }, uOn: { value: 0 }, uBlast: { value: new THREE.Vector4() },
    },
    vertexShader: QUAD_VERT, fragmentShader: WIND_FRAG,
  });
  const windScene = pass(windMat);
  const simMat = new THREE.ShaderMaterial({
    uniforms: {
      uState: { value: null }, uHome: { value: homeTex }, uWind: { value: null }, uRes: { value: res },
      uDt: { value: 0 }, uTime: { value: 0 }, uReturn: { value: 0 }, uRetSpeed: { value: 1 },
      uBlast: { value: new THREE.Vector4() }, uGust: { value: new THREE.Vector3() },
    },
    vertexShader: QUAD_VERT, fragmentShader: SIM_FRAG,
  });
  const simScene = pass(simMat);

  // granelli come punti
  const geo = new THREE.BufferGeometry();
  const ref = new Float32Array(COUNT * 2);
  for (let k = 0; k < COUNT; k++) { ref[k * 2] = ((k % SIDE) + 0.5) / SIDE; ref[k * 2 + 1] = (Math.floor(k / SIDE) + 0.5) / SIDE; }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
  geo.setAttribute('aRef', new THREE.BufferAttribute(ref, 2));

  // luce radente da sinistra in alto, 17° sull'orizzonte
  const elev = THREE.MathUtils.degToRad(17);
  const az = new THREE.Vector2(-0.86, 0.5).normalize();
  const light = new THREE.Vector3(az.x * Math.cos(elev), az.y * Math.cos(elev), Math.sin(elev));
  const grainLight = new THREE.Vector3(az.x, az.y, 0.9).normalize();

  const hScale = 0.5; // la mappa delle altezze è a metà risoluzione
  const common = () => ({ uState: { value: null }, uHome: { value: homeTex }, uPx: { value: pr }, uGrain: { value: lay.grain } });
  const heightMat = new THREE.ShaderMaterial({
    uniforms: { ...common(), uHScale: { value: hScale }, uKernel: { value: 4 }, uDeposit: { value: 0.1 } },
    vertexShader: HEIGHT_VERT, fragmentShader: HEIGHT_FRAG,
    blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  const colorMat = new THREE.ShaderMaterial({
    uniforms: { ...common(), uLight: { value: grainLight } },
    vertexShader: COLOR_VERT, fragmentShader: COLOR_FRAG, depthTest: false, depthWrite: false,
  });
  const heightScene = new THREE.Scene();
  const hp = new THREE.Points(geo, heightMat); hp.frustumCulled = false; heightScene.add(hp);
  const colorScene = new THREE.Scene();
  const cp = new THREE.Points(geo, colorMat); cp.frustumCulled = false; colorScene.add(cp);

  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const colorRT = new THREE.WebGLRenderTarget(size.x, size.y, rtOpts(THREE.UnsignedByteType, THREE.LinearFilter));
  const heightRT = new THREE.WebGLRenderTarget(Math.ceil(size.x * hScale), Math.ceil(size.y * hScale), rtOpts(THREE.HalfFloatType, THREE.LinearFilter));

  const compMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: colorRT.texture }, uHeight: { value: heightRT.texture }, uRes: { value: res }, uLight: { value: light }, uTime: { value: 0 }, uRelief: { value: 1 } },
    vertexShader: QUAD_VERT, fragmentShader: COMP_FRAG,
  });
  const compScene = pass(compMat);

  // altezza del mucchio: proporzionale al corpo del testo; deposito tarato sulla densità dei granelli
  const tune = () => {
    const kernel = Math.max(8, lay.grain * 6.5); // raggio px CSS
    const density = (COUNT * (1 - STRAY)) / lay.area;
    const pile = Math.min(16, Math.max(5, lay.size * 0.04)); // altezza in px CSS
    heightMat.uniforms.uKernel.value = kernel;
    heightMat.uniforms.uDeposit.value = pile / (density * kernel * kernel);
    heightMat.uniforms.uGrain.value = lay.grain;
    colorMat.uniforms.uGrain.value = lay.grain;
    compMat.uniforms.uRelief.value = 1.0;
  };
  tune();

  /* ---- interazione: il puntatore è vento ---- */
  const ptr = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, has: false, moved: false, down: false, t: 0 };
  let lastWind = -10, now = 0;
  const blast = { x: 0, y: 0, f: 0, r: 0 };
  const onMove = (e) => {
    const x = e.clientX, y = view.H - e.clientY;
    if (!ptr.has) { ptr.px = x; ptr.py = y; ptr.has = true; }
    ptr.x = x; ptr.y = y; ptr.moved = true;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.lab')) return;
    ptr.has = false; onMove(e);
    doBlast(e.clientX, view.H - e.clientY, 1);
  });
  window.addEventListener('pointerleave', () => { ptr.has = false; });
  const doBlast = (x, y, k) => {
    const s = Math.min(view.W, view.H);
    blast.x = x; blast.y = y; blast.f = (reducedMotion ? 380 : 900) * k; blast.r = s * (isMobile ? 0.26 : 0.2);
    lastWind = now;
  };

  // folata che spazza la parola: poi la sabbia si deposita nelle lettere nuove
  const gust = { v: 0 };
  let swapAt = -1;
  function rebuild() {
    gust.v = 0;
    gsap.killTweensOf(gust);
    gsap.timeline()
      .to(gust, { v: reducedMotion ? 260 : 620, duration: 0.35, ease: 'power2.in' })
      .to(gust, { v: 0, duration: 0.9, ease: 'power2.out' });
    lastWind = now;
    swapAt = now + 0.45;
  }
  const swapHomes = () => {
    lay = layoutHomes();
    homeTex.image.data.set(lay.homes);
    homeTex.needsUpdate = true;
    tune();
  };
  lab.onChange(rebuild);

  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      view.W = window.innerWidth; view.H = window.innerHeight; res.set(view.W, view.H);
      renderer.setSize(view.W, view.H, false);
      renderer.getDrawingBufferSize(size);
      colorRT.setSize(size.x, size.y);
      heightRT.setSize(Math.ceil(size.x * hScale), Math.ceil(size.y * hScale));
      swapHomes();
    }, 200);
  });

  /* ---- ciclo ---- */
  let last = performance.now();
  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    last = performance.now();
    if (running) requestAnimationFrame(frame);
  });
  const step = (dt) => {
    now += dt;
    // vento del puntatore
    const wm = windMat.uniforms;
    wm.uDt.value = dt;
    wm.uOn.value = 0;
    if (ptr.has && ptr.moved) {
      const vx = (ptr.x - ptr.px) / dt, vy = (ptr.y - ptr.py) / dt;
      const sp = Math.hypot(vx, vy);
      if (sp > 30) {
        const cap = reducedMotion ? 500 : 1400, k = Math.min(1, cap / sp) * (reducedMotion ? 0.5 : 0.85);
        wm.uP0.value.set(ptr.px, ptr.py); wm.uP1.value.set(ptr.x, ptr.y);
        wm.uPV.value.set(vx * k, vy * k);
        wm.uR.value = Math.min(view.W, view.H) * (isMobile ? 0.09 : 0.06);
        wm.uOn.value = 1;
        if (sp > 140) lastWind = now;
      }
    }
    ptr.px = ptr.x; ptr.py = ptr.y; ptr.moved = false;
    const b = blast.f > 0 ? new THREE.Vector4(blast.x, blast.y, blast.f, blast.r) : new THREE.Vector4();
    wm.uBlast.value.copy(b).multiplyScalar(1).setZ(b.z * 0.5);
    wm.uWind.value = wA.texture;
    renderer.setRenderTarget(wB); renderer.render(windScene, cam);
    [wA, wB] = [wB, wA];

    if (swapAt > 0 && now >= swapAt) { swapAt = -1; swapHomes(); }
    // il ritorno parte quando il vento cala: lento all'inizio, poi i granelli scorrono a scie
    const calm = now - lastWind;
    const sm = simMat.uniforms;
    sm.uReturn.value = THREE.MathUtils.smoothstep(calm, 0.7, reducedMotion ? 2.2 : 3.4) * 1.0;
    sm.uRetSpeed.value = reducedMotion ? 0.6 : 1;
    sm.uGust.value.set(0.94, 0.34, gust.v);
    sm.uDt.value = dt; sm.uTime.value = now;
    sm.uBlast.value.copy(b);
    sm.uState.value = stA.texture; sm.uWind.value = wA.texture;
    renderer.setRenderTarget(stB); renderer.render(simScene, cam);
    [stA, stB] = [stB, stA];
    blast.f = 0;
  };
  function frame() {
    if (!running) return;
    const t = performance.now();
    let dt = Math.min(0.12, (t - last) / 1000);
    last = t;
    // passi piccoli: la simulazione resta stabile anche quando i fotogrammi rallentano
    const n = Math.max(1, Math.ceil(dt / (1 / 45)));
    for (let i = 0; i < n; i++) step(dt / n);
    heightMat.uniforms.uState.value = stA.texture;
    colorMat.uniforms.uState.value = stA.texture;
    renderer.setRenderTarget(heightRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(heightScene, cam);
    renderer.setRenderTarget(colorRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(colorScene, cam);
    compMat.uniforms.uTime.value = now;
    renderer.setRenderTarget(null); renderer.render(compScene, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  lastWind = -1.4;
  html.classList.add('is-on');
  return {
    blast: (x, y, k = 1) => doBlast(x, y, k),
    get time() { return now; },
    rebuild,
    renderer,
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  await lab.ready();
  const still = document.querySelector('.js-still');
  const setStill = () => { if (still) { still.textContent = lab.font.upper ? lab.text.toUpperCase() : lab.text; still.style.fontFamily = `"${lab.font.family}"`; still.style.fontStyle = lab.font.style; still.style.fontWeight = lab.font.weight; } };
  setStill();
  lab.onChange(setStill);
  let exp = null;
  if (webglAvailable()) {
    try { exp = build(); } catch (e) { console.warn(e); exp = null; }
  }
  if (!exp) noWebGLFallback();
  if (DEBUG) window.__exp = { lab, exp };
}

start();
