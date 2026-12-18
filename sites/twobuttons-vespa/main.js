// Two Buttons — Vespe: il logo si compone lettera per lettera, poi scooter visti dall'alto sfrecciano sullo schermo
// in curva, come su una strada: alcuni passano SOTTO il logo, altri SOPRA, e lasciano una scia di gas di scarico ad acquerello.
// Ogni scooter è UNA sola immagine (PNG trasparente, Nano Banana 3) su un piano; la strada è una curva di Bézier che
// entra da un bordo ed esce da un altro: lo scooter rallenta in curva e si piega verso l'interno.
// Lo sbuffo è un'unica immagine ad acquerello, ripetuta come particelle che si allargano e svaniscono.
// Premendo sul fondo l'asfalto ondeggia come un miraggio e deforma anche il logo (stesso shader delle koi).
// Uno scooter premuto si afferra, si trascina e si lancia: sbanda girando su se stesso in una nuvola di fumo, poi riparte.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, loadTexture, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const $ = (s) => document.querySelector(s);
const html = document.documentElement;

// i sei scooter: file, lunghezza relativa, velocità relativa, colore che tinge appena il suo fumo
const SCOOTERS = [
  { src: 'media/vespa/scooter-red.webp', len: 0.7, speed: 1.1, tint: [0.95, 0.62, 0.58] },
  { src: 'media/vespa/scooter-mint.webp', len: 0.64, speed: 0.95, tint: [0.7, 0.88, 0.8] },
  { src: 'media/vespa/scooter-yellow.webp', len: 0.66, speed: 1.0, tint: [0.95, 0.88, 0.62] },
  { src: 'media/vespa/scooter-sky.webp', len: 0.68, speed: 0.9, tint: [0.68, 0.8, 0.95] },
  { src: 'media/vespa/scooter-cobalt.webp', len: 0.64, speed: 1.05, tint: [0.62, 0.68, 0.9] },
  { src: 'media/vespa/scooter-cream.webp', len: 0.64, speed: 0.92, tint: [0.92, 0.88, 0.8] },
];
// su telefono ne bastano quattro, più grandi
const ACTIVE = isMobile ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];
const MAX_RIPPLES = 10;
const MAX_PUFFS = isMobile ? 180 : 300; // per ciascuno dei due piani di fumo (sotto e sopra il logo)

/* ------------------------------------------------------------------ */
/* Composizione del logo (SVG in pagina, una traccia per lettera)      */
/* ------------------------------------------------------------------ */
function composeLogo() {
  html.classList.add('is-on');
  if (reducedMotion) return gsap.timeline();
  const letters = gsap.utils.toArray('.lg:not(.lg--dot)');
  const blue = $('.lg[data-l="o-blue"]'), red = $('.lg[data-l="o-red"]');
  // la "o" rossa parte nascosta dietro quella blu e ne esce scivolando a destra
  const shift = blue && red ? blue.getBBox().x - red.getBBox().x : 0;
  return gsap.timeline()
    .from(letters, {
      yPercent: 120, xPercent: () => gsap.utils.random(-25, 25), rotate: () => gsap.utils.random(-24, 24),
      scale: 0.6, autoAlpha: 0, duration: 1.25, ease: 'expo.out', stagger: { each: 0.06, from: 'center' },
    }, 0)
    .from(blue, { scale: 0, duration: 1.1, ease: 'elastic.out(1, 0.5)' }, 0.5)
    .from(red, { scale: 0, duration: 0.01 }, 0.5)
    .from(red, { x: shift, duration: 1.0, ease: 'back.out(2.2)' }, 0.95)
    .from('.js-tag', { autoAlpha: 0, y: 14, duration: 0.9, ease: 'power3.out' }, 1.2);
}

// il logo SVG diventa un'immagine nitida (alla densità dello schermo) da mettere nella scena
function rasterLogo(svg, scale) {
  const r = svg.getBoundingClientRect();
  const w = Math.round(r.width * scale), h = Math.round(r.height * scale);
  const clone = svg.cloneNode(true);
  clone.setAttribute('width', w); clone.setAttribute('height', h);
  clone.querySelectorAll('[style]').forEach((n) => n.removeAttribute('style'));
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      res({ canvas: c, rect: r });
    };
    img.onerror = () => res(null);
    img.src = src;
  });
}

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
// scooter: piano rigido; in piega si stringe un poco (visto dall'alto si inclina) e il motore lo fa vibrare
const SCOOTER_VERT = /* glsl */`
  uniform vec2 uSize;     // lunghezza e larghezza (mondo)
  uniform float uLean;    // piega: -1..1
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float x = position.x * uSize.x;
    float y = position.y * uSize.y * (1.0 - abs(uLean) * 0.16);
    // in piega il manubrio sporge verso l'interno della curva più della coda
    y += uLean * uSize.y * 0.07 * (uv.x - 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, 0.0, 1.0);
  }
`;
const SCOOTER_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform float uShadow;  // 1 = ombra morbida sull'asfalto
  uniform float uSoft;    // sfocatura dell'ombra
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    if (uShadow > 0.5) {
      float a = texture2D(uMap, vUv, uSoft).a;
      gl_FragColor = vec4(0.07, 0.07, 0.1, a * 0.16 * uAlpha);
    } else {
      vec4 c = texture2D(uMap, vUv);
      gl_FragColor = vec4(c.rgb, c.a * uAlpha);
    }
    if (gl_FragColor.a < 0.004) discard;
  }
`;

// sbuffi di scarico: punti grandi con l'immagine ad acquerello, ruotata, tinta e sfumata
const PUFF_VERT = /* glsl */`
  attribute float aSize;   // diametro (mondo)
  attribute float aAlpha;
  attribute float aRot;
  attribute vec3 aTint;
  uniform float uScale;    // pixel del buffer per unità di mondo
  uniform float uMax;      // punto più grande che la scheda sa disegnare
  varying float vA;
  varying float vR;
  varying vec3 vT;
  void main() {
    vA = aAlpha; vR = aRot; vT = aTint;
    gl_PointSize = aAlpha > 0.0 ? min(aSize * uScale, uMax) : 0.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const PUFF_FRAG = /* glsl */`
  uniform sampler2D uMap;
  varying float vA;
  varying float vR;
  varying vec3 vT;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vR), s = sin(vR);
    vec2 uv = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
    vec4 t = texture2D(uMap, uv);
    gl_FragColor = vec4(t.rgb * vT, t.a * vA);
    if (gl_FragColor.a < 0.004) discard;
  }
`;

// passaggio finale: l'asfalto che ondeggia. Ogni onda è un anello che si allarga e si smorza;
// sposta i pixel della scena (rifrazione, con i tre colori un poco separati) e li illumina sulle creste.
const POST_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const POST_FRAG = /* glsl */`
  uniform sampler2D uScene;
  uniform vec2 uRes;                    // pixel CSS dello schermo
  uniform float uTime;
  uniform vec4 uRip[${MAX_RIPPLES}];   // x, y (px), istante di nascita, forza
  varying vec2 vUv;

  // altezza dell'acqua in un punto (px)
  float height(vec2 p) {
    float h = 0.0;
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRip[i];
      if (r.w <= 0.0) continue;
      float age = uTime - r.z;
      if (age < 0.0 || age > 6.0) continue;
      float d = distance(p, r.xy);
      float front = age * 330.0;                  // il fronte corre a 330 px/s
      float width = 110.0 + age * 120.0;          // e si allarga
      float x = d - front;
      float env = exp(-x * x / (width * width)) * exp(-age * 0.55) * r.w;
      // dentro l'anello resta l'acqua mossa, che si calma piano
      float inner = smoothstep(front, 0.0, d) * exp(-age * 0.95) * 0.6 * r.w;
      h += env * sin(x * 0.045) + inner * sin(d * 0.06 - age * 6.0);
    }
    return h;
  }

  void main() {
    vec2 p = vUv * uRes;
    float h = height(p);
    float hx = height(p + vec2(2.0, 0.0)) - h;
    float hy = height(p + vec2(0.0, 2.0)) - h;
    vec2 grad = vec2(hx, hy) * 0.5;
    // rifrazione: i pixel si spostano lungo la pendenza dell'onda (in px), il rosso un po' più del blu
    vec2 off = grad * 620.0 / uRes;
    vec4 c;
    c.r = texture2D(uScene, vUv + off * 1.12).r;
    c.g = texture2D(uScene, vUv + off).g;
    c.b = texture2D(uScene, vUv + off * 0.88).b;
    c.a = texture2D(uScene, vUv + off).a;
    // luce sull'acqua: creste chiare e valli appena azzurrate, anche sul fondo bianco
    vec3 n = normalize(vec3(-grad * 12.0, 1.0));
    float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0), 28.0);
    float shade = clamp(dot(n.xy, vec2(0.6, -0.55)) * 3.4, -1.0, 1.0);
    float hl = clamp(spec * 0.85 + max(shade, 0.0) * 0.3, 0.0, 0.9);
    float dk = clamp(-shade * 0.32, 0.0, 0.5);
    vec3 tint = vec3(0.42, 0.44, 0.5);        // valli: un velo d'asfalto bagnato
    // la scena è premoltiplicata: velo e luce si stendono sopra come strati
    c.rgb = c.rgb * (1.0 - dk) + tint * dk;  c.a = c.a * (1.0 - dk) + dk;
    c.rgb = c.rgb * (1.0 - hl) + vec3(1.0) * hl; c.a = c.a * (1.0 - hl) + hl;
    // da lineare a sRGB (togliendo e rimettendo la premoltiplicazione)
    vec3 col = c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
    col = mix(col * 12.92, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
    gl_FragColor = vec4(col * c.a, c.a);
  }
`;

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
// ordine di disegno: ombre di sotto, fumo di sotto, scooter di sotto, LOGO, ombre di sopra, fumo di sopra, scooter di sopra
const ORDER = { underShadow: -300, underPuff: -250, under: -200, logo: -100, overShadow: -60, overPuff: -40, over: 0 };
const rnd = (a, b) => a + Math.random() * (b - a);

// curva di Bézier cubica: punto, derivata prima e seconda
const bez = (P, t) => {
  const u = 1 - t;
  return [
    u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
    u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1],
  ];
};
const bezD = (P, t) => {
  const u = 1 - t;
  return [
    3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]),
    3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1]),
  ];
};
const bezDD = (P, t) => {
  const u = 1 - t;
  return [
    6 * u * (P[2][0] - 2 * P[1][0] + P[0][0]) + 6 * t * (P[3][0] - 2 * P[2][0] + P[1][0]),
    6 * u * (P[2][1] - 2 * P[1][1] + P[0][1]) + 6 * t * (P[3][1] - 2 * P[2][1] + P[1][1]),
  ];
};
const SAMPLES = 96;
// tabella delle lunghezze: così lo scooter avanza a velocità vera, non a passi di t
function routeOf(P) {
  const cum = new Float32Array(SAMPLES + 1);
  let prev = bez(P, 0);
  for (let i = 1; i <= SAMPLES; i++) {
    const p = bez(P, i / SAMPLES);
    cum[i] = cum[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return { P, cum, len: cum[SAMPLES], i: 0 };
}
function tAt(r, s) {
  while (r.i < SAMPLES - 1 && r.cum[r.i + 1] < s) r.i++;
  const a = r.cum[r.i], b = r.cum[r.i + 1];
  return Math.min(1, (r.i + (b > a ? (s - a) / (b - a) : 0)) / SAMPLES);
}

// un piano di fumo: punti in un anello di memoria, aggiornati sulla CPU
function puffLayer(tex, cap, order) {
  const pos = new Float32Array(cap * 3), size = new Float32Array(cap), alpha = new Float32Array(cap);
  const rot = new Float32Array(cap), tint = new Float32Array(cap * 3).fill(1);
  const st = Array.from({ length: cap }, () => ({ vx: 0, vy: 0, age: 1, life: 0, s0: 0, s1: 0, a0: 0, rs: 0 }));
  const geo = new THREE.BufferGeometry();
  const attr = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr(pos, 3));
  geo.setAttribute('aSize', attr(size, 1));
  geo.setAttribute('aAlpha', attr(alpha, 1));
  geo.setAttribute('aRot', attr(rot, 1));
  geo.setAttribute('aTint', attr(tint, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: tex }, uScale: { value: 100 }, uMax: { value: 256 } },
    vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG, transparent: true, depthTest: false, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = order;
  let next = 0;
  return {
    points, mat,
    emit(x, y, vx, vy, s0, s1, life, a0, t) {
      const i = next; next = (next + 1) % cap;
      const p = st[i];
      Object.assign(p, { vx, vy, age: 0, life, s0, s1, a0, rs: rnd(-0.7, 0.7) });
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = 0;
      rot[i] = Math.random() * 6.283;
      // il fumo è grigio azzurro, appena tinto del colore dello scooter
      tint[i * 3] = 0.75 + 0.25 * t[0]; tint[i * 3 + 1] = 0.75 + 0.25 * t[1]; tint[i * 3 + 2] = 0.75 + 0.25 * t[2];
      size[i] = s0; alpha[i] = 0;
    },
    update(dt) {
      const drag = Math.exp(-dt * 1.6);
      for (let i = 0; i < cap; i++) {
        const p = st[i];
        if (p.age >= p.life) { alpha[i] = 0; continue; }
        p.age += dt;
        const u = Math.min(1, p.age / p.life);
        p.vx *= drag; p.vy *= drag;
        pos[i * 3] += p.vx * dt; pos[i * 3 + 1] += p.vy * dt;
        // si gonfia in fretta e poi si allarga piano, mentre l'acquerello sbiadisce
        size[i] = p.s0 + (p.s1 - p.s0) * (1 - (1 - u) * (1 - u));
        alpha[i] = p.a0 * Math.min(1, u * 7) * Math.pow(1 - u, 1.4);
        rot[i] += p.rs * dt;
      }
      for (const k of ['position', 'aSize', 'aAlpha', 'aRot', 'aTint']) geo.attributes[k].needsUpdate = true;
    },
  };
}

async function build() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
  const { renderer, scene, camera } = stage;
  stage.setActive(false); // disegno io: prima nella texture, poi l'asfalto che ondeggia sullo schermo

  const view = { w: 1, h: 1 };
  const measure = () => {
    view.h = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
    view.w = view.h * (window.innerWidth / window.innerHeight);
  };
  measure();
  const unit = () => (view.w > view.h ? Math.min(view.w * 0.42, view.h * 0.78) : Math.min(view.w * 0.9, view.h * 0.42));
  const toWorldX = (px) => (px / window.innerWidth - 0.5) * view.w;
  const toWorldY = (py) => -(py / window.innerHeight - 0.5) * view.h;
  const toPx = (x, y) => [(x / view.w + 0.5) * window.innerWidth, (0.5 - y / view.h) * window.innerHeight];

  // texture della scena e passaggio finale
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthBuffer: false });
  const rip = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const post = new THREE.ShaderMaterial({
    uniforms: { uScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }, uTime: { value: 0 }, uRip: { value: rip } },
    vertexShader: POST_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, // copia esatta (premoltiplicata)
  });
  const postScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let ripI = 0;
  const ripple = (px, py, force = 1) => {
    rip[ripI].set(px, window.innerHeight - py, post.uniforms.uTime.value, force * (reducedMotion ? 0.5 : 1));
    ripI = (ripI + 1) % MAX_RIPPLES;
  };

  const [puffTex, ...texs] = await Promise.all([loadTexture('media/vespa/puff.webp'), ...ACTIVE.map((i) => loadTexture(SCOOTERS[i].src))]);
  if (!puffTex || texs.some((t) => !t)) throw new Error('scooter texture missing');

  // due piani di fumo: quello degli scooter che passano sotto il logo e quello di chi passa sopra
  const puffs = { under: puffLayer(puffTex, MAX_PUFFS, ORDER.underPuff), over: puffLayer(puffTex, MAX_PUFFS, ORDER.overPuff) };
  const gl = renderer.getContext();
  const maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 256;
  const setPuffScale = () => {
    for (const l of Object.values(puffs)) { l.mat.uniforms.uScale.value = size.y / view.h; l.mat.uniforms.uMax.value = maxPoint; }
  };
  setPuffScale();
  scene.add(puffs.under.points, puffs.over.points);

  // maschera alfa di ogni scooter, per sapere se il dito è davvero sullo scooter (non sul trasparente)
  const maskOf = (img) => {
    const w = 256, h = Math.max(8, Math.round(256 * img.height / img.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return { w, h, a: ctx.getImageData(0, 0, w, h).data };
  };

  const geo = new THREE.PlaneGeometry(1, 1, 8, 2);
  const rides = ACTIVE.map((idx, n) => {
    const k = SCOOTERS[idx], tex = texs[n];
    tex.anisotropy = 8;
    const aspect = tex.image.width / tex.image.height;
    const u = {
      uMap: { value: tex }, uSize: { value: new THREE.Vector2(1, 1 / aspect) }, uLean: { value: 0 },
      uAlpha: { value: 1 }, uShadow: { value: 0 }, uSoft: { value: 3.5 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SCOOTER_VERT, fragmentShader: SCOOTER_FRAG, transparent: true, depthWrite: false, depthTest: false });
    const smat = new THREE.ShaderMaterial({ uniforms: { ...u, uShadow: { value: 1 } }, vertexShader: SCOOTER_VERT, fragmentShader: SCOOTER_FRAG, transparent: true, depthWrite: false, depthTest: false });
    const body = new THREE.Mesh(geo, mat);
    const shadow = new THREE.Mesh(geo, smat);
    body.frustumCulled = shadow.frustumCulled = false;
    body.visible = shadow.visible = false;
    scene.add(shadow, body);
    return {
      k, n, u, body, shadow, aspect, mask: maskOf(tex.image), seed: Math.random() * 100,
      state: 'off', wait: 0, route: null, s: 0, x: 0, y: 0, th: 0, v: 0, lean: 0, dodge: 0, em: 0,
      over: true, lift: 0, tv: null, spin: 0, off: { x: 0, y: 0 },
    };
  });

  const sizeRides = () => rides.forEach((f) => {
    const L = unit() * f.k.len;
    f.L = L; f.W = L / f.aspect;
    f.u.uSize.value.set(L, f.W);
    // attraversa lo schermo in tre secondi e mezzo circa
    f.speed = (view.w + view.h) * 0.2 * f.k.speed * (reducedMotion ? 0.35 : 1);
  });
  sizeRides();

  // sotto o sopra il logo
  const setLayer = (f, over) => {
    f.over = over;
    f.shadow.renderOrder = (over ? ORDER.overShadow : ORDER.underShadow) + f.n;
    f.body.renderOrder = (over ? ORDER.over : ORDER.under) + f.n;
  };

  /* ---- strade: entrano da un bordo ed escono da un altro ---- */
  const SIDES = [[-1, 0], [1, 0], [0, 1], [0, -1]]; // sinistra, destra, alto, basso
  const edgePt = (side, r, m) => {
    const hw = view.w / 2 + m, hh = view.h / 2 + m;
    return side === 0 ? [-hw, r * view.h / 2] : side === 1 ? [hw, r * view.h / 2] : side === 2 ? [r * view.w / 2, hh] : [r * view.w / 2, -hh];
  };
  const inside = (s) => [rnd(-s, s) * view.w / 2, rnd(-s, s) * view.h / 2];
  let lastSide = -1;
  const newRoute = (f, from) => {
    const m = f.L * 0.75;
    let P0, P1, b;
    if (from) {
      // riparte da dove si è fermato, nella direzione in cui guarda, verso il bordo che ha davanti
      P0 = [f.x, f.y];
      const d = view.w * 0.22;
      P1 = [f.x + Math.cos(f.th) * d, f.y + Math.sin(f.th) * d];
      let best = -9;
      SIDES.forEach(([nx, ny], s) => { const sc = Math.cos(f.th) * nx + Math.sin(f.th) * ny + Math.random() * 0.6; if (sc > best) { best = sc; b = s; } });
    } else {
      let a;
      do { a = Math.floor(Math.random() * 4); } while (a === lastSide);
      lastSide = a;
      // in orizzontale lo schermo è largo: più spesso si entra dai lati
      if (view.w > view.h && a > 1 && Math.random() < 0.5) a = Math.random() < 0.5 ? 0 : 1;
      P0 = edgePt(a, rnd(-0.75, 0.75), m);
      P1 = inside(0.6);
      // l'uscita: il lato opposto metà delle volte, altrimenti uno accanto (così la strada curva)
      const opp = a ^ 1;
      b = Math.random() < 0.5 ? opp : [0, 1, 2, 3].filter((s) => s !== a && s !== opp)[Math.random() < 0.5 ? 0 : 1];
    }
    const P3 = edgePt(b, rnd(-0.75, 0.75), m);
    const q = inside(0.65);
    const P2 = [q[0] * 0.65 + P3[0] * 0.35, q[1] * 0.65 + P3[1] * 0.35];
    f.route = routeOf([P0, P1, P2, P3]);
    f.s = 0;
    f.state = 'ride';
    f.body.visible = f.shadow.visible = true;
    if (!from) {
      const p = bez(f.route.P, 0), d = bezD(f.route.P, 0);
      f.x = p[0]; f.y = p[1]; f.th = Math.atan2(d[1], d[0]); f.v = f.speed;
      setLayer(f, Math.random() < 0.5);
    }
  };

  /* ---- scarico: sbuffi dalla marmitta, più fitti quando accelera o sbanda ---- */
  const exhaust = (f, burst = 0) => {
    const c = Math.cos(f.th), s = Math.sin(f.th);
    // marmitta: in coda, un poco sul lato destro
    const rx = f.x - c * f.L * 0.46 + s * f.W * 0.16, ry = f.y - s * f.L * 0.46 - c * f.W * 0.16;
    const back = f.state === 'ride' ? f.v * 0.12 : 0;
    const spread = f.L * (0.12 + burst * 0.5);
    (f.over ? puffs.over : puffs.under).emit(
      rx + rnd(-0.03, 0.03) * f.L, ry + rnd(-0.03, 0.03) * f.L,
      -c * back + rnd(-1, 1) * spread, -s * back + rnd(-1, 1) * spread,
      f.L * rnd(0.1, 0.16), f.L * rnd(0.45, 0.7) * (1 + burst * 0.6),
      rnd(1.2, 1.9) * (reducedMotion ? 0.7 : 1), rnd(0.28, 0.44) * (reducedMotion ? 0.6 : 1), f.k.tint,
    );
  };

  /* ---- logo nella scena (dopo la composizione) ---- */
  let logo = null;
  const adoptLogo = async () => {
    const svg = $('.logo__svg');
    if (!svg) return;
    const res = await rasterLogo(svg, Math.min(3, renderer.getPixelRatio() * 1.5));
    if (!res) return;
    const { canvas, rect } = res;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    if (!logo) {
      logo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
      logo.renderOrder = ORDER.logo;
      scene.add(logo);
    } else { logo.material.map.dispose(); logo.material.map = tex; }
    logo.scale.set(rect.width / window.innerWidth * view.w, rect.height / window.innerHeight * view.h, 1);
    logo.position.set(toWorldX(rect.left + rect.width / 2), toWorldY(rect.top + rect.height / 2), 0);
    html.classList.add('logo-gl'); // da qui il logo in pagina resta solo per il layout
  };

  /* ---- puntatore: scansare, prendere, lanciare, onde ---- */
  const ptr = { x: 0, y: 0, on: false, hist: [] };
  let held = null, lastTrail = 0, topOrder = 20;
  const setPtr = (e) => { ptr.x = toWorldX(e.clientX); ptr.y = toWorldY(e.clientY); };
  // lo scooter sotto il puntatore (il più in alto), usando la sua maschera alfa
  const rideAt = (x, y) => {
    const byTop = rides.filter((f) => f.body.visible).sort((a, b) => b.body.renderOrder - a.body.renderOrder);
    for (const f of byTop) {
      const dx = x - f.x, dy = y - f.y, c = Math.cos(-f.th), s = Math.sin(-f.th);
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      const u = lx / f.L + 0.5, v = ly / f.W + 0.5;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const m = f.mask, mx = Math.min(m.w - 1, Math.floor(u * m.w)), my = Math.min(m.h - 1, Math.floor((1 - v) * m.h));
      if (m.a[(my * m.w + mx) * 4 + 3] > 90) return f;
    }
    return null;
  };
  window.addEventListener('pointerdown', (e) => {
    setPtr(e); ptr.on = true;
    ptr.hist = [{ x: ptr.x, y: ptr.y, t: performance.now() }];
    const f = rideAt(ptr.x, ptr.y);
    if (f) {
      // presa: lo scooter passa sopra a tutto, si solleva e resta col motore acceso
      held = f; f.state = 'grab'; f.tv = null; f.spin = 0;
      f.off = { x: f.x - ptr.x, y: f.y - ptr.y };
      f.over = true; f.shadow.renderOrder = ORDER.overShadow + f.n; f.body.renderOrder = ++topOrder;
      gsap.to(f, { lift: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
      ripple(e.clientX, e.clientY, 0.45);
      document.body.classList.add('is-grabbing');
    } else {
      ripple(e.clientX, e.clientY, 1);
    }
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    setPtr(e); ptr.on = true;
    const t = performance.now();
    ptr.hist.push({ x: ptr.x, y: ptr.y, t });
    while (ptr.hist.length > 2 && t - ptr.hist[0].t > 90) ptr.hist.shift();
    if (held && t - lastTrail > 160) { lastTrail = t; ripple(e.clientX, e.clientY, 0.18); }
    if (!held && e.pointerType === 'mouse') document.body.classList.toggle('on-ride', !!rideAt(ptr.x, ptr.y));
  }, { passive: true });
  const release = (e) => {
    if (e && e.pointerType === 'touch') ptr.on = false;
    if (!held) return;
    const f = held; held = null;
    document.body.classList.remove('is-grabbing');
    // lancio: velocità degli ultimi 90 ms del puntatore
    const h = ptr.hist, a = h[0], b = h[h.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
    let vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    const sp = Math.hypot(vx, vy), max = view.w * 1.6;
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    f.tv = { x: vx, y: vy };
    // sbandata: più forte il lancio, più giri su se stesso
    f.spin = (Math.random() < 0.5 ? -1 : 1) * Math.min(11, 1.5 + Math.hypot(vx, vy) / f.L * 1.4);
    f.state = 'thrown';
    for (let i = 0; i < 8; i++) exhaust(f, 1);
    gsap.to(f, { lift: 0, duration: 0.4, ease: 'power2.in', overwrite: 'auto', onComplete: () => ripple(...toPx(f.x, f.y), 0.7) });
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) ptr.on = false; });

  window.addEventListener('resize', () => {
    measure(); sizeRides();
    renderer.getDrawingBufferSize(size); rt.setSize(size.x, size.y);
    post.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
    setPuffScale();
    if (logo) adoptLogo();
  });

  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const offscreen = (f) => Math.abs(f.x) > view.w / 2 + f.L || Math.abs(f.y) > view.h / 2 + f.L;
  const toWait = (f, a = 1.0, b = 3.6) => { f.state = 'wait'; f.wait = rnd(a, b); f.body.visible = f.shadow.visible = false; };

  // sulla strada: avanza lungo la curva, rallenta e piega nelle curve, scansa il puntatore
  const ride = (f, dt) => {
    const r = f.route, t = tAt(r, f.s);
    const p = bez(r.P, t), d = bezD(r.P, t), dd = bezDD(r.P, t);
    const dl = Math.hypot(d[0], d[1]) || 1;
    const kappa = (d[0] * dd[1] - d[1] * dd[0]) / (dl * dl * dl); // curvatura con segno
    let target = f.speed * (1 - Math.min(0.42, Math.abs(kappa) * f.L * 0.4));
    // distanza di sicurezza: chi ha uno scooter dello stesso piano davanti frena
    for (const o of rides) {
      if (o === f || !o.body.visible || o.over !== f.over) continue;
      const dx = o.x - f.x, dy = o.y - f.y, dist = Math.hypot(dx, dy), lim = (f.L + o.L) * 0.6;
      if (dist < lim && dx * Math.cos(f.th) + dy * Math.sin(f.th) > dist * 0.3) target *= Math.max(0.2, (dist / lim) ** 2);
    }
    f.v += (target - f.v) * Math.min(1, dt * 2.2);
    f.s += f.v * dt;
    const th = Math.atan2(d[1], d[0]);
    const nx = -Math.sin(th), ny = Math.cos(th);
    // scarto laterale: chi ha il puntatore davanti sterza via e poi torna in corsia
    let want = 0;
    if (ptr.on && !held) {
      const dx = ptr.x - (p[0] + nx * f.dodge), dy = ptr.y - (p[1] + ny * f.dodge), dist = Math.hypot(dx, dy), R = unit() * 0.55;
      if (dist < R) want = -Math.sign(dx * nx + dy * ny || 1) * (1 - dist / R) * f.L * 0.9;
    }
    const prev = f.dodge;
    f.dodge += (want - f.dodge) * Math.min(1, dt * 4);
    const side = (f.dodge - prev) / Math.max(dt, 1e-3);
    f.x = p[0] + nx * f.dodge; f.y = p[1] + ny * f.dodge;
    f.th = th + Math.atan2(side, Math.max(f.v, 1e-3));
    f.lean += (THREE.MathUtils.clamp(kappa * f.L * 0.9 + side / f.speed * 0.6, -1, 1) - f.lean) * Math.min(1, dt * 5);
    f.em += dt * 18 * (f.v / f.speed) * (reducedMotion ? 0.4 : 1);
    if (f.s >= r.len) toWait(f);
  };

  let now = 0;
  stage.onFrame((t, dt) => {
    now = t;
    for (const f of rides) {
      if (f.state === 'off') continue;
      if (f.state === 'wait') {
        f.wait -= dt;
        if (f.wait <= 0) newRoute(f);
        continue;
      }
      if (f.state === 'ride') ride(f, dt);
      else if (f.state === 'grab') {
        // in mano: segue il dito e punta dove va, col motore che borbotta
        const tx = ptr.x + f.off.x, ty = ptr.y + f.off.y;
        const nx = f.x + (tx - f.x) * Math.min(1, dt * 16), ny = f.y + (ty - f.y) * Math.min(1, dt * 16);
        const mvx = (nx - f.x) / Math.max(dt, 1e-3), mvy = (ny - f.y) / Math.max(dt, 1e-3);
        if (Math.hypot(mvx, mvy) > f.speed * 0.15) f.th += wrapA(Math.atan2(mvy, mvx) - f.th) * Math.min(1, dt * 6);
        f.x = nx; f.y = ny;
        f.lean *= 0.9;
        f.em += dt * 7;
      } else if (f.state === 'thrown') {
        // lanciato: scivola per inerzia girando su se stesso in una nuvola di fumo
        f.x += f.tv.x * dt; f.y += f.tv.y * dt;
        const k = Math.exp(-dt * 1.5);
        f.tv.x *= k; f.tv.y *= k;
        f.th += f.spin * dt;
        f.spin *= Math.exp(-dt * 1.4);
        const sp = Math.hypot(f.tv.x, f.tv.y);
        f.lean += (THREE.MathUtils.clamp(f.spin * 0.12, -1, 1) - f.lean) * Math.min(1, dt * 5);
        f.em += dt * (8 + Math.abs(f.spin) * 5 + sp / f.L * 4);
        if (offscreen(f)) toWait(f, 0.3, 1.2);
        else if (sp < f.speed * 0.3 && Math.abs(f.spin) < 1.2) {
          // si riprende e riparte verso il bordo che ha davanti
          f.v = Math.max(sp, f.speed * 0.35); f.lean = 0; f.dodge = 0;
          newRoute(f, true);
          for (let i = 0; i < 4; i++) exhaust(f, 0.6);
        }
      }
      while (f.em >= 1) { f.em -= 1; exhaust(f, f.state === 'thrown' ? 0.7 : 0); }
      // vibrazione del motore e piega
      const vib = f.state === 'grab' ? 0.006 : 0.0025;
      const jx = Math.sin(t * 53 + f.seed) * f.L * vib, jy = Math.cos(t * 47 + f.seed * 2) * f.L * vib;
      f.u.uLean.value = f.lean;
      const s = 1 + f.lift * 0.08;
      f.body.scale.set(s, s, 1);
      f.body.position.set(f.x + jx, f.y + jy, 0);
      f.body.rotation.z = f.th + f.lean * 0.06;
      // ombra: la luce viene da in alto a sinistra; in piega l'ombra si sposta verso l'esterno della curva
      const off = 0.05 + f.lift * 0.14;
      const lx = -Math.sin(f.th) * f.lean * f.W * 0.12, ly = Math.cos(f.th) * f.lean * f.W * 0.12;
      f.shadow.position.set(f.x + f.L * off * 0.7 - lx, f.y - f.L * off - ly, 0);
      f.shadow.rotation.z = f.body.rotation.z;
      f.u.uSoft.value = 3.2 + f.lift * 1.6;
    }
    puffs.under.update(dt);
    puffs.over.update(dt);
    post.uniforms.uTime.value = t;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(postScene, postCam);
  });

  return {
    adoptLogo,
    ripple,
    rideIn(delay = 0) {
      // i primi due arrivano quasi insieme, uno sotto e uno sopra il logo; poi gli altri a ritmo sfalsato
      const at = [0, 0.55, 1.5, 2.3, 3.1, 3.9];
      rides.forEach((f, i) => {
        gsap.delayedCall(delay + at[i % at.length], () => {
          newRoute(f);
          if (i < 2) setLayer(f, i === 1);
        });
        f.state = 'off';
      });
    },
    _rides: rides,
    get _now() { return now; },
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  const fonts = document.fonts ? Promise.race([document.fonts.load('700 1em Gatega'), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  let scene = null;
  if (webglAvailable()) {
    try { scene = await build(); } catch (e) { console.warn(e); scene = null; }
  }
  if (!scene) noWebGLFallback();
  await fonts;
  const tl = composeLogo();
  // finita la composizione, il logo passa nella scena 3D: così le onde lo deformano e gli scooter gli passano sotto
  if (scene) {
    // gli scooter arrivano quando il logo è già nella scena, così chi passa sotto passa davvero sotto le lettere
    const go = async () => { await scene.adoptLogo(); scene.rideIn(0.15); };
    if (reducedMotion) go();
    else tl.eventCallback('onComplete', go);
  }
  if (new URLSearchParams(location.search).has('debug')) window.__vespa = scene;
}

start();
