// Two Buttons Lab, 11 Metallo liquido: il testo è cromo fuso, come mercurio.
// Forma: campo di distanza (SDF) del testo, calcolato in JS dalla maschera del carattere (trasformata di distanza
// esatta, con i bordi sub-pixel), unito con raccordi morbidi alle gocce (coni arrotondati) che si staccano dalle lettere.
// Superficie: un'altezza arrotondata ricavata dalla distanza dal bordo (sezione circolare, come una goccia),
// normali dal gradiente, riflessione di uno studio fotografico procedurale (softbox, strisce, orizzonte) con fresnel
// e una leggera aberrazione cromatica sui bordi. Il puntatore tira fuori una goccia che lo segue e si stacca;
// il click fa vibrare la superficie con un'onda; il testo nuovo nasce da una pozza in cui il vecchio si scioglie.
import { THREE, gsap, webglAvailable, noWebGLFallback, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const DEBUG = new URLSearchParams(location.search).has('debug'); // letto prima che il Lab riscriva l'indirizzo
const lab = initLab({ id: '11', dark: true, hint: 'Avvicinati alle lettere: il metallo ti segue e gocciola. Clicca o tocca per farlo vibrare.' });
const html = document.documentElement;

const MAX_DROPS = 8;   // gocce libere
const NODES = 7;       // nodi della goccia che si allunga
const SEGS = NODES - 1 + MAX_DROPS;
const MAX_WAVES = 4;

/* ------------------------------------------------------------------ */
/* Campo di distanza del testo (px CSS)                                */
/* ------------------------------------------------------------------ */
const INF = 1e20;
function edt1d(grid, offset, stride, length, f, v, z) {
  v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q * stride];
    const q2 = q * q;
    do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k], qr = q - r;
    grid[offset + q * stride] = f[r] + qr * qr;
  }
}
function edt(grid, w, h) {
  const n = Math.max(w, h);
  const f = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) edt1d(grid, x, w, h, f, v, z);
  for (let y = 0; y < h; y++) edt1d(grid, y * w, 1, w, f, v, z);
}

function buildField(gs) {
  const W = window.innerWidth, H = window.innerHeight;
  const narrow = W < 760;
  const gw = Math.ceil(W * gs), gh = Math.ceil(H * gs);
  const info = lab.textCanvas({
    maxW: W * (narrow ? 0.9 : 0.78), maxH: H * (narrow ? 0.36 : 0.5), color: '#fff', scale: gs * 2, pad: 0.1,
    cy: H * (narrow ? 0.45 : 0.47),
  });
  const c = document.createElement('canvas');
  c.width = gw; c.height = gh;
  const g = c.getContext('2d');
  g.drawImage(info.canvas, info.rect.left * gs, info.rect.top * gs, info.rect.width * gs, info.rect.height * gs);
  const a = g.getImageData(0, 0, gw, gh).data;
  const n = gw * gh;
  const outer = new Float64Array(n), inner = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const al = a[i * 4 + 3] / 255;
    if (al >= 1) { outer[i] = 0; inner[i] = INF; } else if (al <= 0) { outer[i] = INF; inner[i] = 0; } else {
      const d = 0.5 - al;
      outer[i] = d > 0 ? d * d : 0; inner[i] = d < 0 ? d * d : 0;
    }
  }
  edt(outer, gw, gh); edt(inner, gw, gh);
  const sd = new Float32Array(n);
  for (let i = 0; i < n; i++) sd[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / gs;
  // il metallo fuso ingrossa un poco le lettere: tratti più pieni, più liquidi
  const dil = info.size * 0.028;
  // quattro passaggi di media 3×3 (quasi una gaussiana): tolgono le scalette e arrotondano la cresta al centro dei
  // tratti, dove il campo cambia verso di colpo e il cromo mostrerebbe linee spezzate
  let src = sd, sm = new Float32Array(n);
  for (let pass = 0; pass < 4; pass++) {
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      let s = 0;
      for (let j = -1; j <= 1; j++) {
        const yy = Math.min(gh - 1, Math.max(0, y + j)) * gw;
        for (let i = -1; i <= 1; i++) s += src[yy + Math.min(gw - 1, Math.max(0, x + i))];
      }
      sm[y * gw + x] = s / 9;
    }
    if (pass < 3) { const t = src === sd ? new Float32Array(n) : src; src = sm; sm = t; }
  }
  for (let i = 0; i < n; i++) sm[i] -= dil;
  const half = new Uint16Array(n);
  for (let i = 0; i < n; i++) half[i] = THREE.DataUtils.toHalfFloat(Math.max(-2000, Math.min(2000, sm[i])));
  const tex = new THREE.DataTexture(half, gw, gh, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.flipY = false;
  tex.needsUpdate = true;
  const sample = (x, y) => {
    const fx = Math.min(gw - 1.001, Math.max(0, x * gs)), fy = Math.min(gh - 1.001, Math.max(0, y * gs));
    const ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, o = iy * gw + ix;
    return (sm[o] * (1 - tx) + sm[o + 1] * tx) * (1 - ty) + (sm[o + gw] * (1 - tx) + sm[o + gw + 1] * tx) * ty;
  };
  return { tex, sample, gw, gh, size: info.size, rect: info.rect, lines: info.lines.length };
}

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uSdfA, uSdfB;
  uniform vec2 uGridA, uGridB;     // dimensioni delle griglie
  uniform float uGs;               // texel per px CSS
  uniform vec2 uRes;               // px CSS
  uniform float uPr, uTime, uSize, uR, uPhase, uK;
  uniform vec4 uPool;              // centro e semiassi della pozza
  uniform vec3 uSegA[${SEGS}];     // coni arrotondati: punto, raggio
  uniform vec3 uSegB[${SEGS}];
  uniform vec4 uWave[${MAX_WAVES}];// centro, inizio, forza
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  // campionamento bicubico (B-spline, 4 letture): normali lisce, niente sfaccettature nei riflessi
  float cubic(sampler2D t, vec2 grid, vec2 px) {
    vec2 st = px * uGs - 0.5;
    vec2 i = floor(st), f = st - i;
    vec2 f2 = f * f, f3 = f2 * f;
    vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
    vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
    vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
    vec2 w3 = f3 / 6.0;
    vec2 s0 = w0 + w1, s1 = w2 + w3;
    vec2 c0 = (i - 0.5 + w1 / s0) / grid, c1 = (i + 1.5 + w3 / s1) / grid;
    float a = texture2D(t, vec2(c0.x, c0.y)).r, b = texture2D(t, vec2(c1.x, c0.y)).r;
    float c = texture2D(t, vec2(c0.x, c1.y)).r, d = texture2D(t, vec2(c1.x, c1.y)).r;
    return mix(mix(d, c, s0.x / (s0.x + s1.x)), mix(b, a, s0.x / (s0.x + s1.x)), s0.y / (s0.y + s1.y));
  }
  float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
  // cono arrotondato tra due cerchi (iq)
  float roundCone(vec2 p, vec2 a, vec2 b, float r1, float r2) {
    vec2 ba = b - a; float l2 = dot(ba, ba);
    if (l2 < 1e-3) return length(p - a) - max(r1, r2);
    float rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.0 / l2;
    vec2 pa = p - a;
    float y = dot(pa, ba), z = y - l2;
    vec2 q = pa * l2 - ba * y; float x2 = dot(q, q);
    float y2 = y * y * l2, z2 = z * z * l2;
    float k = sign(rr) * rr * rr * x2;
    if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
    if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
    return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
  }
  float pool(vec2 p) {
    vec2 q = (p - uPool.xy) / uPool.zw;
    float wob = sin(p.x * 0.021 + uTime * 3.1) * 0.5 + sin(p.x * 0.047 - uTime * 2.3) * 0.3;
    return (length(q) - 1.0) * min(uPool.z, uPool.w) - wob * uPool.w * 0.18;
  }
  // il testo schiacciato verso la pozza (s = 1 intero, s piccolo quasi tutto nella pozza)
  float squash(sampler2D t, vec2 grid, vec2 p, float s) {
    vec2 q = vec2(p.x, uPool.y + (p.y - uPool.y) / s);
    return cubic(t, grid, q) * s;
  }
  float textD(vec2 p) {
    if (uPhase <= 0.0) return cubic(uSdfA, uGridA, p);
    float p1 = clamp(uPhase, 0.0, 1.0), p2 = clamp(uPhase - 1.0, 0.0, 1.0);
    // ogni colonna cola con il suo ritmo
    float drip = noise(vec2(p.x * 0.012, 3.7));
    if (uPhase <= 1.0) {
      float e = clamp(p1 * 1.3 - drip * 0.3, 0.0, 1.0);
      float melt = squash(uSdfA, uGridA, p, mix(1.0, 0.1, e * (2.0 - e) * 0.5 + e * e * 0.5));
      return mix(melt, pool(p), smoothstep(0.55, 1.0, p1));
    }
    float e = clamp(p2 * 1.3 - drip * 0.3, 0.0, 1.0);
    e = 1.0 - (1.0 - e) * (1.0 - e);
    float rise = squash(uSdfB, uGridB, p, mix(0.1, 1.0, e));
    return mix(pool(p), rise, smoothstep(0.0, 0.4, p2));
  }
  float field(vec2 p) {
    float d = textD(p);
    // la goccia che si allunga: i suoi tratti si uniscono tra loro senza gonfiarsi, poi si raccordano alle lettere
    float t = 1e5;
    for (int i = 0; i < ${NODES - 1}; i++) {
      vec3 a = uSegA[i], b = uSegB[i];
      if (max(a.z, b.z) < 0.5) continue;
      t = smin(t, roundCone(p, a.xy, b.xy, a.z, b.z), uR * 0.45);
    }
    d = smin(d, t, uK);
    for (int i = ${NODES - 1}; i < ${SEGS}; i++) {
      vec3 a = uSegA[i], b = uSegB[i];
      if (max(a.z, b.z) < 0.5) continue;
      d = smin(d, roundCone(p, a.xy, b.xy, a.z, b.z), uK);
    }
    return d;
  }
  // altezza: sezione circolare vicino al bordo, poi piatta; qualche onda viva e le onde del click
  float height(vec2 p, float d) {
    float x = clamp(-d / uR, 0.0, 1.0);
    float h = uR * sqrt(max(0.0, 1.0 - (1.0 - x) * (1.0 - x)));
    h += uR * 0.18 * smoothstep(0.0, uR * 1.4, -d); // poi piatto: niente spigolo sulla cresta
    float live = noise(p * 0.012 + vec2(uTime * 0.11, uTime * 0.07)) + 0.5 * noise(p * 0.03 - uTime * 0.13);
    h += uR * 0.07 * live * x;
    for (int i = 0; i < ${MAX_WAVES}; i++) {
      vec4 w = uWave[i];
      float age = uTime - w.z;
      if (age < 0.0 || age > 3.0 || w.w <= 0.0) continue;
      float r = length(p - w.xy);
      float front = age * uSize * 1.6;
      float env = exp(-pow((r - front) / (uSize * 0.35), 2.0)) * exp(-age * 1.4);
      h += w.w * uR * 0.34 * sin((r - front) * (6.2831 / (uSize * 0.22))) * env * x;
    }
    return h;
  }

  // studio fotografico: softbox in alto, strisce ai lati, orizzonte netto, pavimento scuro
  vec3 box(vec2 q, vec4 r, float soft) {
    vec2 a = smoothstep(r.xy - soft, r.xy + soft, q) * (1.0 - smoothstep(r.zw - soft, r.zw + soft, q));
    return vec3(a.x * a.y);
  }
  vec3 env(vec3 r) {
    float up = -r.y, x = r.x, z = r.z;
    vec3 c = mix(vec3(0.020, 0.021, 0.025), vec3(0.13, 0.135, 0.15), smoothstep(-0.1, 0.9, up));
    c = mix(c, vec3(0.05, 0.048, 0.047), smoothstep(0.02, -0.1, up));        // pavimento
    c += vec3(0.42, 0.42, 0.44) * exp(-pow((up + 0.16) / 0.1, 2.0));         // luce che rimbalza dal pavimento
    c += vec3(0.95, 0.97, 1.0) * 1.7 * exp(-pow((up + 0.015) / 0.022, 2.0)) * smoothstep(0.98, 0.3, z); // orizzonte
    vec2 q = vec2(x, up);
    c += vec3(1.0, 0.98, 0.95) * 4.2 * box(q, vec4(-0.55, 0.38, 0.3, 0.86), 0.012);     // softbox grande
    c += vec3(0.85, 0.9, 1.0) * 2.4 * box(q, vec4(-0.97, -0.02, -0.82, 0.62), 0.01);    // striscia a sinistra
    c += vec3(1.0, 0.92, 0.84) * 1.6 * box(q, vec4(0.74, 0.05, 0.8, 0.7), 0.008);       // striscia a destra, calda
    // davanti (quello che riflettono le parti piatte): un grande pannello diffuso in alto che sfuma verso il basso
    float front = smoothstep(0.55, 0.95, z);
    c += front * (mix(vec3(0.05, 0.05, 0.055), vec3(0.95, 0.97, 1.0), smoothstep(-0.16, 0.14, up + 0.03 * x)) * exp(-x * x * 1.5));
    c += front * vec3(1.6) * exp(-pow((up - 0.02 + 0.05 * x) / 0.012, 2.0)) * exp(-x * x * 2.0) * 0.35; // filo di luce netto
    c += vec3(0.5, 0.52, 0.56) * 0.5 * smoothstep(0.86, 0.99, up);                     // soffitto
    return c;
  }
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

  void main() {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;   // px CSS, y in basso come lo schermo
    float d = field(p);
    // fondo: nero, appena acceso al centro, ombra di contatto attorno al metallo
    vec2 cuv = (vUv - vec2(0.5, 0.56)) * vec2(uRes.x / uRes.y, 1.0);
    vec3 bg = mix(vec3(0.052, 0.053, 0.06), vec3(0.012, 0.012, 0.015), smoothstep(0.0, 0.95, length(cuv)));
    bg += (hash(p + fract(uTime)) - 0.5) * 0.008;
    float sh = exp(-max(field(p - vec2(-uR * 0.5, -uR * 1.4)), 0.0) / (uR * 2.2));
    bg *= 1.0 - 0.75 * sh;

    vec3 col = bg;
    if (d < 2.0) {
      float e = 0.9;
      float h = height(p, d);
      float hx = height(p + vec2(e, 0.0), field(p + vec2(e, 0.0))) - height(p - vec2(e, 0.0), field(p - vec2(e, 0.0)));
      float hy = height(p + vec2(0.0, e), field(p + vec2(0.0, e))) - height(p - vec2(0.0, e), field(p - vec2(0.0, e)));
      vec2 g = vec2(hx, hy) / (2.0 * e);
      vec3 v = normalize(vec3((p - uRes * 0.5) / (max(uRes.x, uRes.y) * 0.85), -1.0));
      vec3 F0 = vec3(0.60, 0.62, 0.65);
      vec3 rgb;
      // aberrazione: i tre canali vedono normali appena diverse, solo dove la superficie si piega
      for (int ch = 0; ch < 3; ch++) {
        float k = 1.0 + (float(ch) - 1.0) * 0.035 / (1.0 + length(g) * 0.35);
        vec3 n = normalize(vec3(-g * k, 1.0));
        vec3 r = reflect(v, n);
        float cosT = clamp(dot(-v, n), 0.0, 1.0);
        vec3 F = F0 + (1.0 - F0) * pow(1.0 - cosT, 5.0);
        vec3 c = env(r) * F;
        if (ch == 0) rgb.r = c.r; else if (ch == 1) rgb.g = c.g; else rgb.b = c.b;
      }
      // dove il metallo è sottile o sul bordo la luce si chiude: occlusione morbida verso il fondo
      float ao = mix(0.72, 1.0, smoothstep(0.0, uR * 0.9, -d));
      vec3 metal = aces(rgb * 1.15 * ao);
      float a = clamp(0.5 - d * uPr, 0.0, 1.0);
      col = mix(bg, metal, a);
    }
    col = pow(col, vec3(1.0 / 1.02));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
function build() {
  const canvas = document.querySelector('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  renderer.setPixelRatio(pr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  const gs = isMobile ? 0.75 : 0.5; // texel del campo per px CSS

  const view = { W: window.innerWidth, H: window.innerHeight };
  let fieldA = buildField(gs), fieldB = null;
  let cur = fieldA; // campo usato dalla fisica

  const segA = Array.from({ length: SEGS }, () => new THREE.Vector3());
  const segB = Array.from({ length: SEGS }, () => new THREE.Vector3());
  const waves = Array.from({ length: MAX_WAVES }, () => new THREE.Vector4(0, 0, -99, 0));
  const u = {
    uSdfA: { value: fieldA.tex }, uSdfB: { value: fieldA.tex },
    uGridA: { value: new THREE.Vector2(fieldA.gw, fieldA.gh) }, uGridB: { value: new THREE.Vector2(fieldA.gw, fieldA.gh) },
    uGs: { value: gs }, uRes: { value: new THREE.Vector2(view.W, view.H) }, uPr: { value: pr },
    uTime: { value: 0 }, uSize: { value: fieldA.size }, uR: { value: 10 }, uPhase: { value: 0 }, uK: { value: 20 },
    uPool: { value: new THREE.Vector4() }, uSegA: { value: segA }, uSegB: { value: segB }, uWave: { value: waves },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG });
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // misure legate al corpo del testo
  let S = fieldA.size, R = 10;
  const measure = () => {
    S = cur.size;
    R = Math.max(5, S * 0.075);
    u.uSize.value = S; u.uR.value = R; u.uK.value = R * 1.4;
  };
  measure();
  const reach = () => Math.max(S * 1.3, 150);
  const maxLen = () => Math.max(110, Math.min(S * 0.85, Math.min(view.W, view.H) * 0.3));

  // campo per la fisica: distanza e gradiente
  const sd = (x, y) => cur.sample(x, y);
  const grad = (x, y) => {
    const e = 2;
    const gx = sd(x + e, y) - sd(x - e, y), gy = sd(x, y + e) - sd(x, y - e);
    const l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  };
  const nearest = (x, y) => {
    let qx = x, qy = y;
    for (let i = 0; i < 8; i++) {
      const d = sd(qx, qy); const [gx, gy] = grad(qx, qy);
      qx -= gx * d; qy -= gy * d;
      if (Math.abs(d) < 0.5) break;
    }
    return [qx, qy];
  };

  /* ---- goccia che si allunga verso il puntatore ---- */
  const nodes = Array.from({ length: NODES }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const tend = { on: false, grow: 0, len: 0, ax: 0, ay: 0, cool: 0, ready: false };
  const drops = [];
  const ptr = { x: -1e4, y: -1e4, has: false, down: false, touch: false, last: -10 };
  let now = 0;

  const resetNodes = (x, y) => { for (const n of nodes) { n.x = x; n.y = y; n.vx = 0; n.vy = 0; } };
  window.addEventListener('pointermove', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.touch = e.pointerType === 'touch';
    ptr.has = !ptr.touch || ptr.down; ptr.last = now;
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.lab')) return;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.down = true; ptr.touch = e.pointerType === 'touch'; ptr.has = true; ptr.last = now;
    wave(e.clientX, e.clientY, 1);
  });
  const up = () => {
    ptr.down = false;
    if (ptr.touch) { ptr.has = false; if (tend.on && tend.len > maxLen() * 0.45) detach(); }
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  document.addEventListener('pointerleave', () => { if (!ptr.touch) ptr.has = false; });
  window.addEventListener('blur', () => { ptr.has = false; });

  let waveI = 0;
  const wave = (x, y, k) => {
    // l'onda parte dal punto di metallo più vicino
    const [nx, ny] = sd(x, y) > 0 ? nearest(x, y) : [x, y];
    waves[waveI].set(nx, ny, now, (reducedMotion ? 0.45 : 1) * k);
    waveI = (waveI + 1) % MAX_WAVES;
  };

  function detach() {
    const tip = nodes[NODES - 1];
    if (drops.length >= MAX_DROPS) drops.shift();
    const sp = Math.hypot(tip.vx, tip.vy), cap = Math.min(1, 700 / (sp || 1)) * 0.6;
    drops.push({ x: tip.x, y: tip.y, vx: tip.vx * cap, vy: tip.vy * cap, r: R * 0.95, merge: 0 });
    tend.grow = 0; tend.len = 0; tend.cool = 0.55; tend.ready = false;
  }

  // dimostrazione quando nessuno tocca: una goccia sale da una lettera e ricade
  const ghost = { on: false, t: 0, x0: 0, y0: 0, x1: 0, y1: 0, next: 1.6 };
  const startGhost = () => {
    const r = cur.rect;
    for (let tries = 0; tries < 30; tries++) {
      const x = r.left + r.width * (0.15 + 0.7 * Math.random());
      let y = r.top;
      while (y < r.top + r.height && sd(x, y) > 0) y += 2;
      if (y < r.top + r.height) {
        ghost.x0 = x; ghost.y0 = y + R; ghost.x1 = x + (Math.random() - 0.5) * S * 0.5; ghost.y1 = y - Math.max(S * 1.2, 130);
        ghost.on = true; ghost.t = 0;
        return;
      }
    }
  };

  const target = { x: 0, y: 0, active: false };
  const physics = (dt) => {
    // chi tira: il puntatore, oppure la dimostrazione
    target.active = false;
    const idle = now - ptr.last;
    const pd = ptr.has ? sd(ptr.x, ptr.y) : 1e9;
    if (ptr.has && pd > R * 0.6 && pd < reach()) { target.x = ptr.x; target.y = ptr.y; target.active = true; ghost.on = false; ghost.next = now + 5; }
    else if (!ptr.has && idle > 3 && !reducedMotion) {
      if (!ghost.on && now > ghost.next && u.uPhase.value === 0) startGhost();
      if (ghost.on) {
        ghost.t += dt / 2.2;
        const k = Math.min(1, ghost.t), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        target.x = ghost.x0 + (ghost.x1 - ghost.x0) * e + Math.sin(k * 5) * S * 0.04;
        target.y = ghost.y0 + (ghost.y1 - ghost.y0) * e;
        target.active = true;
        if (ghost.t >= 1) { ghost.on = false; ghost.next = now + 2.8 + Math.random() * 2; if (tend.on && tend.len > maxLen() * 0.4) detach(); }
      }
    }
    if (u.uPhase.value > 0) target.active = false;

    tend.cool = Math.max(0, tend.cool - dt);
    if (target.active && tend.cool <= 0) {
      const [nx, ny] = nearest(target.x, target.y);
      const [gx, gy] = grad(nx, ny);
      const ax = nx - gx * R * 0.6, ay = ny - gy * R * 0.6;
      if (!tend.on || !tend.ready) { tend.ax = ax; tend.ay = ay; resetNodes(ax, ay); tend.on = true; tend.ready = true; }
      // il punto d'attacco più vicino è saltato su un'altra lettera: la goccia si stacca (o rientra) e ne nasce una nuova
      if (Math.hypot(ax - tend.ax, ay - tend.ay) > S * 0.45) {
        if (tend.len > maxLen() * 0.4) detach(); else { tend.cool = 0.3; tend.ready = false; }
      }
      // l'attacco scorre sul bordo, senza salti
      tend.ax += (ax - tend.ax) * Math.min(1, dt * 3);
      tend.ay += (ay - tend.ay) * Math.min(1, dt * 3);
      tend.grow = Math.min(1, tend.grow + dt * 2.2);
    } else {
      // il dito si è allontanato con la goccia già lunga: si stacca e ricade
      if (tend.on && tend.cool <= 0 && tend.len > maxLen() * 0.5) detach();
      tend.grow = Math.max(0, tend.grow - dt * 1.6);
      if (tend.grow <= 0) { tend.on = false; tend.len = 0; }
    }

    if (tend.on) {
      const n0 = nodes[0], tip = nodes[NODES - 1];
      n0.x = tend.ax; n0.y = tend.ay;
      // la punta segue il bersaglio, ma il metallo si allunga solo fino a un certo punto, poi si stacca
      let tx = tend.ax, ty = tend.ay;
      if (target.active && tend.cool <= 0) {
        const dx = target.x - tend.ax, dy = target.y - tend.ay, l = Math.hypot(dx, dy) || 1;
        const L = Math.min(l, maxLen() * 1.25) * tend.grow;
        tx = tend.ax + (dx / l) * L; ty = tend.ay + (dy / l) * L;
      }
      const k = 70, c = 11;
      tip.vx += ((tx - tip.x) * k - tip.vx * c) * dt; tip.vy += ((ty - tip.y) * k - tip.vy * c) * dt;
      tip.x += tip.vx * dt; tip.y += tip.vy * dt;
      for (let i = 1; i < NODES - 1; i++) {
        const t = i / (NODES - 1), n = nodes[i];
        const mx = n0.x + (tip.x - n0.x) * t, my = n0.y + (tip.y - n0.y) * t;
        const kk = 40 - 18 * Math.sin(Math.PI * t), cc = 7;
        n.vx += ((mx - n.x) * kk - n.vx * cc) * dt; n.vy += ((my - n.y) * kk - n.vy * cc) * dt;
        n.x += n.vx * dt; n.y += n.vy * dt;
      }
      tend.len = Math.hypot(tip.x - n0.x, tip.y - n0.y);
      if (tend.len > maxLen() * 0.97 && target.active) detach();
    }

    // gocce libere: cadono verso le lettere e ci si fondono
    for (let i = drops.length - 1; i >= 0; i--) {
      const dr = drops[i];
      const d = sd(dr.x, dr.y);
      if (dr.merge > 0 || d < dr.r * 0.2) {
        dr.merge += dt;
        dr.r *= Math.exp(-dt * 3.2);
        dr.vx *= Math.exp(-dt * 8); dr.vy *= Math.exp(-dt * 8);
        const [gx, gy] = grad(dr.x, dr.y);
        dr.x -= gx * R * dt * 2; dr.y -= gy * R * dt * 2;
      } else {
        const [gx, gy] = grad(dr.x, dr.y);
        const g = 1500 * (reducedMotion ? 0.5 : 1);
        dr.vx += (-gx * g) * dt; dr.vy += (-gy * g + 380) * dt;
        dr.vx *= Math.exp(-dt * 2); dr.vy *= Math.exp(-dt * 2);
      }
      dr.x += dr.vx * dt; dr.y += dr.vy * dt;
      if (dr.r < 0.8 || dr.y > view.H + 200) drops.splice(i, 1);
    }

    // nello shader
    let s = 0;
    const L = tend.len / maxLen();
    for (let i = 0; i < NODES - 1; i++) {
      if (!tend.on) { segA[s].set(0, 0, 0); segB[s].set(0, 0, 0); s++; continue; }
      const t0 = i / (NODES - 1), t1 = (i + 1) / (NODES - 1);
      const rad = (t) => {
        const base = R * 0.85, tip = R * 0.95 * Math.min(1, tend.grow * 1.6);
        const thin = 1 - Math.min(0.78, L * 0.9) * Math.sin(Math.PI * Math.min(1, t * 1.1));
        return (base + (tip - base) * t) * thin * Math.min(1, tend.grow * 2);
      };
      segA[s].set(nodes[i].x, nodes[i].y, rad(t0));
      segB[s].set(nodes[i + 1].x, nodes[i + 1].y, rad(t1));
      s++;
    }
    for (let i = 0; i < MAX_DROPS; i++, s++) {
      const dr = drops[i];
      if (dr) {
        // goccia appena allungata nel verso del moto
        const sp = Math.hypot(dr.vx, dr.vy), st = Math.min(dr.r * 0.9, sp * 0.012);
        const ux = sp ? dr.vx / sp : 0, uy = sp ? dr.vy / sp : 0;
        segA[s].set(dr.x - ux * st, dr.y - uy * st, dr.r * 0.62);
        segB[s].set(dr.x, dr.y, dr.r);
      } else { segA[s].set(0, 0, 0); segB[s].set(0, 0, 0); }
    }
  };

  /* ---- testo nuovo: le lettere si sciolgono in una pozza e risalgono ---- */
  let transition = null;
  const poolOf = (f) => {
    const r = f.rect;
    return new THREE.Vector4(r.left + r.width / 2, r.top + r.height * 0.6, Math.max(r.width * 0.44, f.size * 1.4), Math.max(f.size * 0.16, 14));
  };
  function rebuild() {
    fieldB = buildField(gs);
    u.uSdfB.value = fieldB.tex; u.uGridB.value.set(fieldB.gw, fieldB.gh);
    const pa = poolOf(cur), pb = poolOf(fieldB);
    // la pozza sta a metà strada tra la parola vecchia e quella nuova
    u.uPool.value.set((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, Math.max(pa.z, pb.z), Math.max(pa.w, pb.w));
    if (transition) transition.kill();
    u.uPhase.value = Math.min(u.uPhase.value, 0.001);
    tend.grow = 0; tend.on = false;
    drops.forEach((d) => { d.merge = 0.01; });
    const dur = reducedMotion ? 0.6 : 1;
    transition = gsap.timeline()
      .to(u.uPhase, { value: 1, duration: 1.1 * dur, ease: 'power2.in' })
      .add(() => { cur = fieldB; measure(); })
      .to(u.uPhase, { value: 2, duration: 1.3 * dur, ease: 'power3.out' })
      .add(() => {
        if (fieldA !== fieldB) fieldA.tex.dispose();
        fieldA = fieldB;
        u.uSdfA.value = fieldA.tex; u.uGridA.value.set(fieldA.gw, fieldA.gh);
        u.uPhase.value = 0;
        ghost.next = now + 2;
      });
  }
  lab.onChange(rebuild);

  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      view.W = window.innerWidth; view.H = window.innerHeight;
      renderer.setSize(view.W, view.H, false);
      u.uRes.value.set(view.W, view.H);
      if (transition) transition.progress(1);
      const f = buildField(gs);
      fieldA.tex.dispose();
      fieldA = cur = f;
      u.uSdfA.value = f.tex; u.uGridA.value.set(f.gw, f.gh);
      measure();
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
  function frame() {
    if (!running) return;
    const t = performance.now();
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const n = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < n; i++) { now += dt / n; physics(dt / n); }
    u.uTime.value = now;
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ingresso: il metallo sale da una pozza
  u.uPool.value.copy(poolOf(fieldA));
  u.uSdfB.value = fieldA.tex; u.uGridB.value.set(fieldA.gw, fieldA.gh);
  u.uPhase.value = 1;
  transition = gsap.timeline()
    .to(u.uPhase, { value: 2, duration: reducedMotion ? 0.6 : 1.6, ease: 'power3.out', delay: 0.3 })
    .add(() => { u.uPhase.value = 0; });
  html.classList.add('is-on');

  return {
    wave: (x, y) => wave(x, y, 1),
    get time() { return now; },
    get state() { return { tend: { ...tend }, drops: drops.length, phase: u.uPhase.value }; },
    pull: (x, y) => { ptr.x = x; ptr.y = y; ptr.has = true; ptr.last = now; },
    release: () => { ptr.has = false; },
    rebuild,
    // solo per le verifiche: ferma la transizione in un punto (0..2)
    freeze: (v) => { if (transition) transition.pause(); u.uPhase.value = v; },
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
