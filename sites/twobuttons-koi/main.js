// Two Buttons — Koi: il logo si compone lettera per lettera, poi sei carpe nuotano SOPRA il logo.
// Ogni carpa è UNA sola immagine (PNG trasparente, Nano Banana 3) su un piano suddiviso: il vertex shader
// la piega a onda lungo la spina (più in coda che in testa) e la curva verso il lato in cui vira.
// Acqua: la scena (logo compreso) viene disegnata in una texture e poi ripassata con uno shader di gocce:
// piccole gocce cadono da sole e dove si preme; i loro anelli fitti e brevi deformano appena anche il logo.
// Una carpa premuta si afferra, si trascina e si lancia; poi riprende a nuotare.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, loadTexture, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const $ = (s) => document.querySelector(s);
const html = document.documentElement;

// le sei carpe: file, lunghezza relativa, velocità relativa
const KOI = [
  { src: 'media/koi/koi-kohaku.webp', len: 1.6, speed: 0.8 }, // la protagonista, più grande
  { src: 'media/koi/koi-black.webp', len: 0.68, speed: 1.15 },
  { src: 'media/koi/koi-red.webp', len: 0.82, speed: 0.95 },
  { src: 'media/koi/koi-gold.webp', len: 0.78, speed: 1.05 },
  { src: 'media/koi/koi-blue.webp', len: 0.74, speed: 0.9 },
  { src: 'media/koi/koi-platinum.webp', len: 0.86, speed: 0.85 },
];
// su telefono ne bastano quattro: lo schermo è stretto e le carpe restano grandi
const ACTIVE = isMobile ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];
const MAX_RIPPLES = 24; // gocce attive insieme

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
const KOI_VERT = /* glsl */`
  uniform vec2 uSize;     // lunghezza e larghezza della carpa (mondo)
  uniform float uPhase;   // fase dell'onda, avanza con il nuoto
  uniform float uAmp;     // ampiezza dell'onda, in frazioni di lunghezza
  uniform float uTurn;    // curvatura di virata
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float L = uSize.x;
    float x = position.x * L;              // testa verso +x
    float y = position.y * uSize.y;
    float tail = 1.0 - uv.x;               // 0 in testa, 1 in coda
    // l'onda cresce verso la coda: la testa quasi ferma, la coda frusta
    float a = uAmp * L * (0.035 + 0.965 * pow(tail, 1.7));
    float k = 1.15 * 6.28318;
    float ph = k * tail - uPhase;
    float s = a * sin(ph);
    float dtail = -1.0 / L;
    float da = uAmp * L * 0.965 * 1.7 * pow(max(tail, 1e-3), 0.7) * dtail;
    float ds = da * sin(ph) + a * cos(ph) * k * dtail;
    // virata: il corpo si curva a C verso l'interno della curva
    s += uTurn * x * x / L;
    ds += uTurn * 2.0 * x / L;
    // pinne: un leggero battito ai bordi, sfasato lungo il corpo
    float edge = smoothstep(0.18, 0.5, abs(position.y));
    y *= 1.0 + 0.07 * edge * sin(uTime * 3.2 + uv.x * 9.0);
    vec2 n = normalize(vec2(-ds, 1.0));
    vec2 p = vec2(x, s) + n * y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }
`;
const KOI_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform float uShadow;  // 1 = ombra morbida sul fondo
  uniform float uSoft;    // sfocatura dell'ombra (più alta quando la carpa è sollevata)
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    if (uShadow > 0.5) {
      float a = texture2D(uMap, vUv, uSoft).a;   // mip alto = ombra sfocata
      gl_FragColor = vec4(0.07, 0.08, 0.12, a * 0.13 * uAlpha);
    } else {
      vec4 c = texture2D(uMap, vUv);
      gl_FragColor = vec4(c.rgb, c.a * uAlpha);
    }
    if (gl_FragColor.a < 0.004) discard;
  }
`;

// passaggio finale: l'acqua. Ogni goccia apre pochi anelli piccoli e fitti che si spengono in fretta;
// spostano appena i pixel della scena (logo compreso) e accendono un filo di luce sulle creste.
const POST_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const POST_FRAG = /* glsl */`
  uniform sampler2D uScene;
  uniform vec2 uRes;                    // pixel CSS dello schermo
  uniform float uTime;
  uniform float uK;                     // scala delle gocce (più piccole su telefono)
  uniform vec4 uRip[${MAX_RIPPLES}];   // x, y (px), istante di nascita, forza
  varying vec2 vUv;

  // altezza dell'acqua in un punto (px)
  float height(vec2 p) {
    float h = 0.0;
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRip[i];
      if (r.w <= 0.0) continue;
      float age = uTime - r.z;
      if (age < 0.0 || age > 2.4) continue;
      float d = distance(p, r.xy) / uK;
      if (d > 40.0 + age * 95.0) continue;               // oltre il fronte l'acqua è ferma
      float front = age * 70.0;                          // il fronte corre piano: 70 px/s
      float x = d - front;
      float band = 10.0 + age * 22.0;                    // tre o quattro anelli fitti dietro al fronte
      float env = exp(-x * x / (band * band)) * exp(-age * 2.1) * r.w;
      h += env * sin(x * 0.42);
      // il tonfo: una piccola cupola nel punto d'impatto, che dura un attimo
      h += r.w * exp(-d * d / 30.0) * max(0.0, 1.0 - age * 5.0) * 1.4;
    }
    return h;
  }

  void main() {
    vec2 p = vUv * uRes;
    float h = height(p);
    float hx = height(p + vec2(1.5, 0.0)) - h;
    float hy = height(p + vec2(0.0, 1.5)) - h;
    vec2 grad = vec2(hx, hy) / 1.5;
    // rifrazione leggera: pochi pixel
    vec2 off = grad * 16.0 * uK / uRes;
    vec4 c;
    c.r = texture2D(uScene, vUv + off * 1.06).r;
    c.g = texture2D(uScene, vUv + off).g;
    c.b = texture2D(uScene, vUv + off * 0.94).b;
    c.a = texture2D(uScene, vUv + off).a;
    // luce: un filo chiaro sulle creste e un'ombra appena azzurra nelle valli
    vec3 n = normalize(vec3(-grad * 3.2, 1.0));
    float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0), 40.0);
    float shade = clamp(dot(n.xy, vec2(0.6, -0.55)) * 2.6, -1.0, 1.0);
    float hl = clamp(spec * 0.7 + max(shade, 0.0) * 0.3, 0.0, 0.7);
    float dk = clamp(-shade * 0.38, 0.0, 0.4);
    vec3 tint = vec3(0.4, 0.52, 0.64);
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
async function build() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
  const { renderer, scene, camera } = stage;
  stage.setActive(false); // disegno io: prima nella texture, poi l'acqua sullo schermo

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

  // texture della scena e passaggio dell'acqua
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthBuffer: false });
  const rip = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const post = new THREE.ShaderMaterial({
    uniforms: { uScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }, uTime: { value: 0 }, uK: { value: isMobile ? 0.8 : 1 }, uRip: { value: rip } },
    vertexShader: POST_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, // copia esatta (premoltiplicata)
  });
  const postScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let ripI = 0;
  const ripple = (px, py, force = 1, age = 0) => {
    rip[ripI].set(px, window.innerHeight - py, post.uniforms.uTime.value - age, force * (reducedMotion ? 0.5 : 1));
    ripI = (ripI + 1) % MAX_RIPPLES;
  };

  const texs = await Promise.all(ACTIVE.map((i) => loadTexture(KOI[i].src)));
  if (texs.some((t) => !t)) throw new Error('koi texture missing');

  // maschera alfa di ogni carpa, per sapere se il dito è davvero sul pesce (non sul trasparente)
  const maskOf = (img) => {
    const w = 256, h = Math.max(8, Math.round(256 * img.height / img.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return { w, h, a: ctx.getImageData(0, 0, w, h).data };
  };

  const geo = new THREE.PlaneGeometry(1, 1, 64, 8);
  const fish = ACTIVE.map((idx, n) => {
    const k = KOI[idx], tex = texs[n];
    tex.anisotropy = 8;
    const aspect = tex.image.width / tex.image.height;
    const u = {
      uMap: { value: tex }, uSize: { value: new THREE.Vector2(1, 1 / aspect) }, uPhase: { value: Math.random() * 6 },
      uAmp: { value: 0.05 }, uTurn: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 }, uShadow: { value: 0 }, uSoft: { value: 3.5 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: KOI_VERT, fragmentShader: KOI_FRAG, transparent: true, depthWrite: false, depthTest: false });
    const smat = new THREE.ShaderMaterial({ uniforms: { ...u, uShadow: { value: 1 } }, vertexShader: KOI_VERT, fragmentShader: KOI_FRAG, transparent: true, depthWrite: false, depthTest: false });
    const body = new THREE.Mesh(geo, mat);
    const shadow = new THREE.Mesh(geo, smat);
    body.frustumCulled = shadow.frustumCulled = false; // il vertex shader sposta i vertici fuori dal piano
    // ordine: logo (-100), tutte le ombre, poi tutte le carpe sopra il logo
    shadow.renderOrder = -50 + n; body.renderOrder = n;
    scene.add(shadow, body);
    return {
      k, u, body, shadow, aspect, mask: maskOf(tex.image),
      x: 0, y: 0, th: 0, v: 0, w: 0, turn: 0, seed: Math.random() * 100, flee: 0, inAt: 0, live: false,
      grab: false, lift: 0, tv: null, off: { x: 0, y: 0 },
    };
  });

  const sizeFish = () => fish.forEach((f) => {
    const L = unit() * f.k.len;
    f.L = L; f.W = L / f.aspect;
    f.u.uSize.value.set(L, f.W);
    f.speed = L * 0.16 * f.k.speed * (reducedMotion ? 0.35 : 1);
  });
  sizeFish();

  // ingresso: ogni carpa parte fuori dallo schermo e punta verso un punto vicino alla scritta
  const enter = (f, i) => {
    const side = i % 4;
    const mx = view.w / 2 + f.L * 0.7, my = view.h / 2 + f.L * 0.7;
    const r = Math.random() * 0.8 - 0.4;
    if (side === 0) { f.x = -mx; f.y = r * view.h; }
    else if (side === 1) { f.x = mx; f.y = r * view.h; }
    else if (side === 2) { f.x = r * view.w; f.y = my; }
    else { f.x = r * view.w; f.y = -my; }
    const tx = gsap.utils.random(-0.25, 0.25) * view.w, ty = gsap.utils.random(-0.2, 0.2) * view.h;
    f.th = Math.atan2(ty - f.y, tx - f.x);
    f.v = f.speed * 1.6;
  };
  // movimento ridotto: le carpe sono già in scena, in una composizione, e si spostano appena
  const place = (f, i) => {
    const spots = [[0.18, 0.2, -0.5], [-0.3, -0.28, 0.3], [-0.28, 0.26, 2.7], [0.3, -0.3, 2.3], [0.05, -0.4, 0.1], [-0.05, 0.38, 3.0]];
    const [sx, sy, a] = spots[i % spots.length];
    f.x = sx * view.w; f.y = sy * view.h; f.th = a; f.v = f.speed;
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
      logo.renderOrder = -100;
      scene.add(logo);
    } else { logo.material.map.dispose(); logo.material.map = tex; }
    logo.scale.set(rect.width / window.innerWidth * view.w, rect.height / window.innerHeight * view.h, 1);
    logo.position.set(toWorldX(rect.left + rect.width / 2), toWorldY(rect.top + rect.height / 2), 0);
    html.classList.add('logo-gl'); // da qui il logo in pagina resta solo per il layout
  };

  /* ---- puntatore: fuga, presa, lancio, onde ---- */
  const ptr = { x: 0, y: 0, px: 0, py: 0, on: false, hist: [] };
  let held = null, lastTrail = 0, topOrder = fish.length;
  const setPtr = (e) => {
    ptr.px = e.clientX; ptr.py = e.clientY;
    ptr.x = toWorldX(e.clientX); ptr.y = toWorldY(e.clientY);
  };
  // la carpa sotto il puntatore (la più in alto), usando la sua maschera alfa
  const fishAt = (x, y) => {
    const byTop = fish.filter((f) => f.live).sort((a, b) => b.body.renderOrder - a.body.renderOrder);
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
    const f = fishAt(ptr.x, ptr.y);
    if (f) {
      // presa: la carpa sale sopra le altre, si solleva dall'acqua e si dimena
      held = f; f.grab = true; f.tv = null;
      f.off = { x: f.x - ptr.x, y: f.y - ptr.y };
      f.body.renderOrder = ++topOrder;
      gsap.to(f, { lift: 1, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      ripple(e.clientX, e.clientY, 0.5);
      document.body.classList.add('is-grabbing');
    } else {
      // al click cadono due o tre gocce vicine, una dopo l'altra
      ripple(e.clientX, e.clientY, 1);
      const n = 1 + Math.floor(Math.random() * 2);
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.283, r = 14 + Math.random() * 30;
        gsap.delayedCall(0.08 + k * 0.11 + Math.random() * 0.08, () => ripple(e.clientX + Math.cos(a) * r, e.clientY + Math.sin(a) * r, 0.45 + Math.random() * 0.3));
      }
    }
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    setPtr(e); ptr.on = true;
    const t = performance.now();
    ptr.hist.push({ x: ptr.x, y: ptr.y, t });
    while (ptr.hist.length > 2 && t - ptr.hist[0].t > 90) ptr.hist.shift();
    if (held && t - lastTrail > 120) { lastTrail = t; ripple(e.clientX, e.clientY, 0.3); }
    if (!held && e.pointerType === 'mouse') document.body.classList.toggle('on-koi', !!fishAt(ptr.x, ptr.y));
  }, { passive: true });
  const release = (e) => {
    if (e && e.pointerType === 'touch') ptr.on = false;
    if (!held) return;
    const f = held; held = null;
    document.body.classList.remove('is-grabbing');
    // lancio: velocità degli ultimi 90 ms del puntatore
    const h = ptr.hist, a = h[0], b = h[h.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
    let vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    const sp = Math.hypot(vx, vy), max = view.w * 1.4;
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    f.grab = false;
    f.tv = { x: vx, y: vy };
    if (Math.hypot(vx, vy) > 0.2) f.th = Math.atan2(vy, vx);
    // ricade in acqua: un tonfo dove tocca
    gsap.to(f, { lift: 0, duration: 0.45, ease: 'power2.in', overwrite: 'auto', onComplete: () => ripple(...toPx(f.x, f.y), 0.9) });
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) ptr.on = false; });

  window.addEventListener('resize', () => {
    measure(); sizeFish();
    renderer.getDrawingBufferSize(size); rt.setSize(size.x, size.y);
    post.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
    if (logo) adoptLogo();
  });

  // nuoto: virata morbida guidata da due sinusoidi lente, richiamo verso lo schermo, fuga dal puntatore
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let now = 0;
  const swim = (f, i, t, dt) => {
    const lt = t + f.seed;
    let want = 0.38 * Math.sin(lt * 0.23) + 0.22 * Math.sin(lt * 0.61 + 1.7); // vagare
    const bx = view.w * 0.5 + f.L * 0.15, by = view.h * 0.5 + f.L * 0.15;
    if (Math.abs(f.x) > bx || Math.abs(f.y) > by || t - f.inAt < 4) {
      const tx = Math.sin(lt * 0.17) * view.w * 0.2, ty = Math.cos(lt * 0.13) * view.h * 0.18;
      want += wrapA(Math.atan2(ty - f.y, tx - f.x) - f.th) * 1.1;
    }
    // separazione: le carpe non si sovrappongono a lungo
    for (let j = 0; j < fish.length; j++) {
      const o = fish[j];
      if (j === i || !o.live) continue;
      const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy), lim = (f.L + o.L) * 0.34;
      if (d < lim && d > 1e-4) want += wrapA(Math.atan2(dy, dx) - f.th) * 0.6 * (1 - d / lim);
    }
    // puntatore: dentro il raggio la carpa vira via e accelera (non mentre se ne tiene un'altra in mano)
    if (ptr.on && !held) {
      const dx = f.x - ptr.x, dy = f.y - ptr.y, d = Math.hypot(dx, dy), R = unit() * 0.6;
      if (d < R) { want += wrapA(Math.atan2(dy, dx) - f.th) * 2.4 * (1 - d / R); f.flee = Math.max(f.flee, 0.6 * (1 - d / R)); }
    }
    want = THREE.MathUtils.clamp(want, -1.6, 1.6);
    f.w += (want - f.w) * Math.min(1, dt * 1.8);
    f.th += f.w * dt;
    f.flee = Math.max(0, f.flee - dt * 0.6);
    const target = f.speed * (1 + f.flee * 2.2);
    f.v += (target - f.v) * Math.min(1, dt * 1.4);
    f.x += Math.cos(f.th) * f.v * dt;
    f.y += Math.sin(f.th) * f.v * dt;
  };

  // gocce che cadono da sole: rade, in punti a caso, ogni tanto una coppia
  let nextDrop = 1.5;
  const rain = (t) => {
    if (t < nextDrop) return;
    nextDrop = t + (reducedMotion ? 2.5 : 0.35) + Math.random() * (reducedMotion ? 3 : 1.1);
    const x = Math.random() * window.innerWidth, y = Math.random() * window.innerHeight;
    ripple(x, y, 0.35 + Math.random() * 0.45);
    if (Math.random() < 0.25) gsap.delayedCall(0.12, () => ripple(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 50, 0.3));
  };

  stage.onFrame((t, dt) => {
    now = t;
    rain(t);
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      if (!f.live) continue;
      let push = 1;
      if (f.grab) {
        // in mano: segue il dito con un poco di ritardo e punta dove va
        const tx = ptr.x + f.off.x, ty = ptr.y + f.off.y;
        const nx = f.x + (tx - f.x) * Math.min(1, dt * 16), ny = f.y + (ty - f.y) * Math.min(1, dt * 16);
        const mvx = (nx - f.x) / Math.max(dt, 1e-3), mvy = (ny - f.y) / Math.max(dt, 1e-3);
        if (Math.hypot(mvx, mvy) > f.speed * 0.5) {
          const dTh = wrapA(Math.atan2(mvy, mvx) - f.th) * Math.min(1, dt * 6);
          f.th += dTh; f.w = dTh / Math.max(dt, 1e-3) * 0.5;
        } else f.w *= 0.9;
        f.x = nx; f.y = ny;
        push = 3.2; // si dimena
      } else if (f.tv) {
        // lanciata: scivola per inerzia, rimbalza sui bordi, poi riprende a nuotare
        f.x += f.tv.x * dt; f.y += f.tv.y * dt;
        const hw = view.w / 2 - f.L * 0.2, hh = view.h / 2 - f.L * 0.2;
        if ((f.x > hw && f.tv.x > 0) || (f.x < -hw && f.tv.x < 0)) { f.tv.x *= -0.55; ripple(...toPx(f.x, f.y), 0.5); }
        if ((f.y > hh && f.tv.y > 0) || (f.y < -hh && f.tv.y < 0)) { f.tv.y *= -0.55; ripple(...toPx(f.x, f.y), 0.5); }
        const sp = Math.hypot(f.tv.x, f.tv.y);
        if (sp > 0.05) {
          const dTh = wrapA(Math.atan2(f.tv.y, f.tv.x) - f.th) * Math.min(1, dt * 5);
          f.th += dTh; f.w = dTh / Math.max(dt, 1e-3) * 0.4;
        }
        const k = Math.exp(-dt * 1.7);
        f.tv.x *= k; f.tv.y *= k;
        push = 1 + Math.min(3, sp / f.speed);
        if (sp < f.speed * 1.2) { f.v = Math.max(sp, f.speed); f.tv = null; f.flee = 0.8; f.inAt = t - 3; }
      } else {
        swim(f, i, t, dt);
        push = f.v / f.speed;
      }
      // onda più rapida e ampia quando la carpa spinge
      f.u.uPhase.value += dt * (2.2 + push * 2.6) * (reducedMotion ? 0.4 : 1);
      f.u.uAmp.value += ((0.045 + 0.03 * Math.min(push - 1, 2.2)) * (reducedMotion ? 0.5 : 1) - f.u.uAmp.value) * Math.min(1, dt * 3);
      f.turn += (THREE.MathUtils.clamp(f.w * 0.16, -0.22, 0.22) - f.turn) * Math.min(1, dt * 4);
      f.u.uTurn.value = f.turn;
      f.u.uTime.value = t;
      // sollevata dall'acqua: un poco più grande, ombra più lontana e più morbida
      const s = 1 + f.lift * 0.08;
      f.body.scale.set(s, s, 1);
      f.body.position.set(f.x, f.y, 0);
      f.body.rotation.z = f.th;
      const off = 0.08 + f.lift * 0.14;
      f.shadow.position.set(f.x + f.L * off * 0.6, f.y - f.L * off, 0);
      f.shadow.rotation.z = f.th;
      f.u.uSoft.value = 3.5 + f.lift * 1.5;
    }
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
    swimIn(delay = 0) {
      fish.forEach((f, i) => {
        if (reducedMotion) place(f, i); else enter(f, i);
        gsap.to(f.u.uAlpha, { value: 1, duration: reducedMotion ? 1.2 : 0.6, delay: reducedMotion ? 0 : delay + i * 0.45 });
        gsap.delayedCall(reducedMotion ? 0 : delay + i * 0.45, () => { f.live = true; f.inAt = now; });
      });
    },
    _fish: fish,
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
  // finita la composizione, il logo passa nella scena 3D: così le onde lo deformano
  if (scene) {
    if (reducedMotion) scene.adoptLogo();
    else tl.eventCallback('onComplete', () => scene.adoptLogo());
    scene.swimIn(reducedMotion ? 0 : 0.9);
  }
  if (new URLSearchParams(location.search).has('debug')) window.__koi = scene;
}

start();
