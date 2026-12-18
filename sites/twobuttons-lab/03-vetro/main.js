// Two Buttons Lab, 03 Vetro bagnato. Una finestra di notte sotto la pioggia.
// Dietro il vetro: il testo come insegna accesa, calda, e una città fuori fuoco (bokeh procedurale, auto che passano).
// Il vetro è appannato: fuori dalle gocce l'immagine è sfocata. Ogni goccia è una lente: rifrange l'immagine nitida
// rimpicciolita e capovolta, con il bordo scuro e un riflesso.
// Le gocce sono simulate sulla CPU (nascono, crescono, scendono a scatti, si uniscono, lasciano la scia) e disegnate
// in una "mappa dell'acqua": per ogni pixel R,G = normale della goccia, B = raggio, A = copertura.
// Il dito (o il mouse) pulisce l'appannatura e sposta le gocce; il vetro si riappanna piano.
import { THREE, gsap, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

// ?debug va letto prima che il Lab riscriva l'indirizzo
const debug = new URLSearchParams(location.search).has('debug');
const lab = initLab({
  id: '03', dark: true, font: 'serif',
  hint: 'Passa il dito sul vetro appannato per pulirlo. Tocca per far cadere una goccia grande.',
});
const html = document.documentElement;

// parametri della pioggia (px CSS)
const P = {
  maxR: isMobile ? 26 : 38,            // goccia più grande
  slideR: isMobile ? 9.5 : 13,         // oltre questo raggio la goccia comincia a scendere
  spawn: (isMobile ? 26 : 46) * (reducedMotion ? 0.5 : 1), // nuove gocce al secondo
  mist: isMobile ? 260 : 520,          // goccioline al secondo (la nebbia di gocce minuscole)
  maxDrops: isMobile ? 320 : 620,
  wipeR: isMobile ? 34 : 46,           // raggio del dito che pulisce
  fogBack: reducedMotion ? 0.06 : 0.09, // velocità con cui il vetro si riappanna (frazione al secondo)
  water: isMobile ? 0.75 : 0.6,        // risoluzione della mappa dell'acqua rispetto ai px CSS
  speed: reducedMotion ? 0.55 : 1,
};
const BUCKETS = 12; // raggi codificati nel canale B

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// la scena dietro il vetro, nitida: città (texture) + auto che passano + insegna
const SCENE_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uCity, uText, uSoft, uGlow;
  uniform vec4 uRect;      // rettangolo del testo in uv (x0, y0, w, h) con y verso l'alto
  uniform float uNeon;     // 0 spenta, 1 accesa
  uniform float uTime;
  uniform vec2 uRes;       // px CSS
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  // un disco di bokeh: bordo morbido, appena più luminoso sul bordo (come un obiettivo vero)
  float bokeh(vec2 p, vec2 c, float r) {
    float d = length(p - c) / r;
    return smoothstep(1.0, 0.86, d) * (0.75 + 0.25 * smoothstep(0.55, 0.95, d));
  }
  void main() {
    vec2 px = vUv * uRes;
    vec3 col = texture2D(uCity, vUv).rgb;

    // il traffico in fondo alla strada: fari bianchi da destra, luci rosse verso destra
    float u = min(uRes.x, uRes.y);
    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      float dir = mod(fi, 2.0) < 1.0 ? 1.0 : -1.0;
      float sp = (0.025 + 0.03 * hash(fi * 3.1)) * dir;
      float x = fract(hash(fi * 7.7) + uTime * sp) * (uRes.x + 200.0) - 100.0;
      float y = uRes.y * (0.13 + 0.07 * hash(fi * 1.3) + (dir > 0.0 ? 0.0 : 0.03));
      float r = u * (0.012 + 0.016 * hash(fi * 5.9));
      vec3 c = dir > 0.0 ? vec3(1.0, 0.16, 0.08) : vec3(1.0, 0.9, 0.75);
      // due luci per auto
      float b = bokeh(px, vec2(x, y), r) + bokeh(px, vec2(x + r * 2.6, y), r);
      col += c * b * (dir > 0.0 ? 0.55 : 0.45);
    }

    // l'insegna: texture del testo nel suo rettangolo
    vec2 tuv = (vUv - uRect.xy) / uRect.zw;
    float m = 0.0;
    if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0) m = texture2D(uText, tuv).a;
    float soft = texture2D(uSoft, vUv).a;   // il testo appena sfocato: il centro dei tratti è più bianco
    vec4 gl4 = texture2D(uGlow, vUv);
    vec3 glow = gl4.rgb * gl4.a;           // alone colorato largo (il canvas arriva non premoltiplicato)
    // spenta: lettere scure che riflettono appena la città
    vec3 off = col * 0.25 + vec3(0.025, 0.022, 0.02);
    vec3 tube = mix(vec3(1.0, 0.38, 0.15), vec3(1.0, 0.8, 0.58), smoothstep(0.3, 0.98, soft));
    vec3 lit = mix(off, tube, uNeon);
    col = mix(col, lit, m);
    col += glow * uNeon;
    // la luce dell'insegna scalda un poco la città intorno
    col += vec3(0.05, 0.018, 0.006) * uNeon * smoothstep(0.9, 0.0, length((vUv - (uRect.xy + uRect.zw * 0.5)) * vec2(uRes.x / uRes.y, 1.0)));
    gl_FragColor = vec4(col, 1.0);
  }
`;

// sfocatura gaussiana separabile (9 campioni)
const BLUR_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uDir; // passo in uv
  void main() {
    vec3 c = texture2D(uTex, vUv).rgb * 0.227027;
    c += texture2D(uTex, vUv + uDir * 1.3846).rgb * 0.316216;
    c += texture2D(uTex, vUv - uDir * 1.3846).rgb * 0.316216;
    c += texture2D(uTex, vUv + uDir * 3.2308).rgb * 0.070270;
    c += texture2D(uTex, vUv - uDir * 3.2308).rgb * 0.070270;
    gl_FragColor = vec4(c, 1.0);
  }
`;

// il vetro: appannatura, gocce-lente, riflessi
const GLASS_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uSharp, uBlur, uWater, uFog;
  uniform vec2 uRes;      // px CSS
  uniform float uMaxR;    // raggio massimo codificato (px CSS)
  uniform float uTime;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec4 w = texture2D(uWater, vUv);
    vec2 n = w.rg * 2.0 - 1.0;          // normale della goccia (xy), già con y verso l'alto
    float a = w.a;
    float drop = smoothstep(0.18, 0.42, a);
    float rad = max(w.b * uMaxR, 1.0);   // raggio in px CSS
    float fog = texture2D(uFog, vUv).a;

    // vetro: nitido dove è pulito, sfocato e lattiginoso dove è appannato
    vec3 sharp = texture2D(uSharp, vUv).rgb;
    vec3 blur = texture2D(uBlur, vUv).rgb;
    vec3 misty = blur * 0.78 + vec3(0.03, 0.034, 0.042) + blur * blur * 0.35;
    vec3 glass = mix(sharp * 0.96, misty, smoothstep(0.0, 1.0, fog));

    // goccia: lente convessa, l'immagine dietro arriva rimpicciolita e capovolta
    float nl = clamp(length(n), 0.0, 1.0);
    vec2 off = -n * rad * 2.4 / uRes;
    vec3 refr = texture2D(uSharp, vUv + off).rgb;
    // il bordo della goccia è scuro (la luce esce di lato), il centro è più chiaro
    float rim = smoothstep(0.45, 0.98, nl);
    refr *= mix(1.08, 0.12, rim);
    // riflesso del lampione in alto a sinistra e caustica in basso
    vec3 N = normalize(vec3(n, sqrt(max(0.0, 1.0 - nl * nl)) * 1.1));
    float spec = pow(max(dot(N, normalize(vec3(-0.45, 0.55, 0.7))), 0.0), 38.0);
    float caus = smoothstep(0.55, 0.85, nl) * smoothstep(0.1, 0.8, -n.y) * smoothstep(0.98, 0.8, nl);
    refr += vec3(1.0, 0.95, 0.88) * spec * 0.85;
    refr += texture2D(uSharp, vUv - n * rad * 0.8 / uRes).rgb * caus * 0.35;
    vec3 col = mix(glass, refr, drop);

    // il vetro riflette appena la stanza: una luce fioca dall'alto a sinistra
    col += vec3(0.022, 0.024, 0.03) * smoothstep(1.2, 0.0, length(vUv - vec2(0.0, 1.0)));
    // vignetta e grana
    vec2 q = vUv - 0.5;
    col *= 1.0 - dot(q, q) * 0.55;
    col += (hash(vUv * uRes + fract(uTime) * 91.0) - 0.5) * 0.022;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ------------------------------------------------------------------ */
/* Città notturna fuori fuoco (canvas)                                 */
/* ------------------------------------------------------------------ */
function rnd(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

function drawCity(W, H) {
  const s = 0.5;
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * s); c.height = Math.ceil(H * s);
  const g = c.getContext('2d');
  g.scale(s, s);
  const u = Math.min(W, H);
  // cielo e strada
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#04060b');
  sky.addColorStop(0.45, '#090c15');
  sky.addColorStop(0.72, '#120f15');
  sky.addColorStop(1, '#1b100c');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // palazzi: sagome appena più chiare, finestre come piccole luci sfocate
  let x = -20;
  while (x < W + 20) {
    const bw = rnd(u * 0.12, u * 0.3), top = H * rnd(0.18, 0.5);
    g.fillStyle = `rgba(${rnd(14, 22) | 0}, ${rnd(16, 24) | 0}, ${rnd(26, 36) | 0}, 1)`;
    g.fillRect(x, top, bw, H - top);
    const cols = Math.max(2, Math.round(bw / (u * 0.03))), rows = Math.round((H * 0.78 - top) / (u * 0.034));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (Math.random() > 0.3) continue;
      const wx = x + (i + 0.5) * bw / cols, wy = top + (j + 0.6) * u * 0.034;
      const warm = Math.random() < 0.72;
      const r = u * rnd(0.006, 0.011);
      const gr = g.createRadialGradient(wx, wy, 0, wx, wy, r * 1.6);
      const col = warm ? '255,190,120' : '170,205,255';
      gr.addColorStop(0, `rgba(${col},${rnd(0.25, 0.6)})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(wx - r * 2, wy - r * 2, r * 4, r * 4);
    }
    x += bw + rnd(-u * 0.02, u * 0.04);
  }
  // alone della strada
  const street = g.createRadialGradient(W * 0.5, H * 1.05, 0, W * 0.5, H * 1.05, H * 0.7);
  street.addColorStop(0, 'rgba(255,140,70,.28)'); street.addColorStop(1, 'rgba(255,140,70,0)');
  g.fillStyle = street; g.fillRect(0, 0, W, H);
  // bokeh: lampioni, insegne lontane, semafori
  g.globalCompositeOperation = 'lighter';
  const palette = [
    ['255,176,90', 5], ['255,150,60', 4], ['255,214,160', 3], ['190,215,255', 3], ['120,200,255', 1.5], ['255,80,60', 1.2], ['120,255,190', 0.5],
  ];
  const tot = palette.reduce((a, p) => a + p[1], 0);
  const pickCol = () => { let r = Math.random() * tot; for (const p of palette) { r -= p[1]; if (r <= 0) return p[0]; } return palette[0][0]; };
  const n = Math.round((W * H) / (isMobile ? 2600 : 3600));
  for (let i = 0; i < n; i++) {
    const y = H * (0.25 + Math.pow(Math.random(), 0.6) * 0.75);
    const px = Math.random() * W;
    const r = u * rnd(0.008, 0.045) * (0.6 + (y / H) * 0.6);
    const a = rnd(0.12, 0.55);
    const col = pickCol();
    const gr = g.createRadialGradient(px, y, 0, px, y, r);
    gr.addColorStop(0, `rgba(${col},${a * 0.8})`);
    gr.addColorStop(0.78, `rgba(${col},${a})`);
    gr.addColorStop(0.9, `rgba(${col},${a * 0.5})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(px, y, r, 0, Math.PI * 2); g.fill();
  }
  // qualche lampione grande e vicino
  for (let i = 0; i < 5; i++) {
    const px = rnd(0, W), y = H * rnd(0.2, 0.45), r = u * rnd(0.05, 0.09);
    const gr = g.createRadialGradient(px, y, 0, px, y, r);
    gr.addColorStop(0, 'rgba(255,170,90,.32)'); gr.addColorStop(0.85, 'rgba(255,160,80,.26)'); gr.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(px, y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}

/* ------------------------------------------------------------------ */
/* Sprite delle gocce: R,G normale, B raggio, A copertura              */
/* ------------------------------------------------------------------ */
function makeSprites() {
  const S = 64, out = [];
  for (let b = 0; b < BUCKETS; b++) {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const img = g.createImageData(S, S);
    const B = Math.round(((b + 0.5) / BUCKETS) * 255);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x + 0.5) / (S / 2) - 1;
      // la goccia vera è più piena in basso: il centro ottico scende un poco
      const dy = (y + 0.5) / (S / 2) - 1;
      const d = Math.hypot(dx, dy * (dy < 0 ? 1.06 : 0.96));
      const k = (y * S + x) * 4;
      if (d >= 1) { img.data[k + 3] = 0; continue; }
      img.data[k] = Math.round((0.5 + dx * 0.5) * 255);
      img.data[k + 1] = Math.round((0.5 - dy * 0.5) * 255);
      img.data[k + 2] = B;
      img.data[k + 3] = Math.round(Math.min(1, (1 - d) / 0.3) * 255);
    }
    g.putImageData(img, 0, 0);
    out.push(c);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
async function build() {
  const stage = createStage({ toneMapping: THREE.NoToneMapping, clearColor: 0x07080c, clearAlpha: 1 });
  stage.setActive(false); // il render lo facciamo noi, a passaggi
  const { renderer } = stage;
  renderer.autoClear = false;
  const quadCam = new THREE.Camera();
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(quadGeo);
  quad.frustumCulled = false;
  quadScene.add(quad);
  const pass = (mat, target) => {
    quad.material = mat;
    renderer.setRenderTarget(target || null);
    renderer.render(quadScene, quadCam);
  };
  const rtOpts = { depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };

  let W = window.innerWidth, H = window.innerHeight;
  const db = new THREE.Vector2();
  renderer.getDrawingBufferSize(db);
  const sharpRT = new THREE.WebGLRenderTarget(db.x, db.y, rtOpts);
  const blurA = new THREE.WebGLRenderTarget(8, 8, rtOpts);
  const blurB = new THREE.WebGLRenderTarget(8, 8, rtOpts);
  const sizeBlur = () => {
    const bw = Math.max(16, Math.round(W / 5.5)), bh = Math.max(16, Math.round(H / 5.5));
    blurA.setSize(bw, bh); blurB.setSize(bw, bh);
  };
  sizeBlur();

  // texture della città
  const cityTex = new THREE.CanvasTexture(drawCity(W, H));
  cityTex.minFilter = THREE.LinearFilter; cityTex.generateMipmaps = false;

  // insegna: testo nitido, testo appena sfocato (centro dei tratti), alone largo
  const textTex = new THREE.Texture(); textTex.minFilter = THREE.LinearFilter; textTex.generateMipmaps = false;
  const softCanvas = document.createElement('canvas');
  const glowCanvas = document.createElement('canvas');
  const softTex = new THREE.CanvasTexture(softCanvas);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const rectU = new THREE.Vector4();
  let signRect = { left: 0, top: 0, width: W, height: H * 0.3 };

  const sceneMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: SCENE_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      uCity: { value: cityTex }, uText: { value: textTex }, uSoft: { value: softTex }, uGlow: { value: glowTex },
      uRect: { value: rectU }, uNeon: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) },
    },
  });
  const blurMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uTex: { value: null }, uDir: { value: new THREE.Vector2() } },
  });

  // l'insegna: disegna i tre livelli del testo
  function makeSign() {
    const info = lab.textCanvas({
      color: '#ffffff',
      maxW: W * (W < 760 ? 0.84 : 0.72),
      maxH: H * (W < 760 ? 0.3 : 0.42),
      cy: H * (W < 760 ? 0.42 : 0.44),
    });
    // misura nuova: la texture va ricreata (la memoria della vecchia ha un'altra dimensione)
    textTex.dispose(); softTex.dispose(); glowTex.dispose();
    textTex.image = info.canvas; textTex.needsUpdate = true;
    const r = info.rect;
    signRect = r;
    rectU.set(r.left / W, 1 - (r.top + r.height) / H, r.width / W, r.height / H);
    const draw = (cv, scale, layers) => {
      cv.width = Math.ceil(W * scale); cv.height = Math.ceil(H * scale);
      const g = cv.getContext('2d');
      g.clearRect(0, 0, cv.width, cv.height);
      g.globalCompositeOperation = 'lighter';
      for (const [blur, color, alpha] of layers) {
        // solo l'ombra sfocata: il testo vero sta fuori dal canvas
        g.save();
        g.shadowColor = color; g.shadowBlur = blur * scale * info.size; g.globalAlpha = alpha;
        g.shadowOffsetX = 10000;
        g.drawImage(info.canvas, r.left * scale - 10000, r.top * scale, r.width * scale, r.height * scale);
        g.restore();
      }
    };
    draw(softCanvas, Math.min(1, Math.max(0.5, 700 / W)), [[0.035, 'rgba(255,255,255,1)', 1], [0.02, 'rgba(255,255,255,1)', 0.6]]);
    const gs = Math.min(1, Math.max(0.5, 700 / W));
    draw(glowCanvas, gs, [
      [0.03, 'rgba(255,120,70,0.85)', 1], [0.11, 'rgba(255,85,40,0.5)', 1], [0.36, 'rgba(255,80,45,0.26)', 1], [0.85, 'rgba(255,100,60,0.12)', 1],
    ]);
    softTex.needsUpdate = true; glowTex.needsUpdate = true;
  }
  await lab.ready();
  makeSign();

  /* ---- acqua, appannatura ---- */
  const sprites = makeSprites();
  const ws = P.water;
  const waterCanvas = document.createElement('canvas');
  const mistCanvas = document.createElement('canvas');
  const fogCanvas = document.createElement('canvas');
  const wctx = waterCanvas.getContext('2d');
  const mctx = mistCanvas.getContext('2d');
  const fctx = fogCanvas.getContext('2d');
  const FS = 0.2; // risoluzione dell'appannatura
  const sizeCanvases = () => {
    waterCanvas.width = mistCanvas.width = Math.ceil(W * ws);
    waterCanvas.height = mistCanvas.height = Math.ceil(H * ws);
    fogCanvas.width = Math.ceil(W * FS); fogCanvas.height = Math.ceil(H * FS);
    fctx.fillStyle = '#fff'; fctx.fillRect(0, 0, fogCanvas.width, fogCanvas.height);
  };
  sizeCanvases();
  const waterTex = new THREE.CanvasTexture(waterCanvas);
  const fogTex = new THREE.CanvasTexture(fogCanvas);
  for (const t of [waterTex, fogTex]) { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.premultiplyAlpha = false; }

  const glassMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: GLASS_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      uSharp: { value: sharpRT.texture }, uBlur: { value: blurA.texture }, uWater: { value: waterTex }, uFog: { value: fogTex },
      uRes: { value: new THREE.Vector2(W, H) }, uMaxR: { value: P.maxR * 1.25 }, uTime: { value: 0 },
    },
  });

  /* ---- simulazione delle gocce ---- */
  const drops = [];
  const newDrop = (x, y, r, o = {}) => {
    const d = { x, y, r, vy: 0, vx: 0, sx: rnd(0.9, 1.08), trail: 0, dead: false, still: rnd(0.4, 3), ...o };
    drops.push(d);
    return d;
  };
  const sprite = (r) => sprites[Math.min(BUCKETS - 1, Math.max(0, Math.floor((r / (P.maxR * 1.25)) * BUCKETS)))];
  // goccia minuscola nella nebbia di gocce
  const mist = (x, y, r) => {
    const s = sprite(r);
    mctx.drawImage(s, (x - r) * ws, (y - r) * ws, r * 2 * ws, r * 2 * ws);
  };
  // cancella le goccioline e l'appannatura lungo un tratto (scia delle gocce, dito)
  const clearAt = (x, y, r, fogR = r, fogA = 1) => {
    mctx.save(); mctx.globalCompositeOperation = 'destination-out';
    mctx.beginPath(); mctx.arc(x * ws, y * ws, r * ws, 0, Math.PI * 2); mctx.fill(); mctx.restore();
    fctx.save(); fctx.globalCompositeOperation = 'destination-out';
    const gr = fctx.createRadialGradient(x * FS, y * FS, 0, x * FS, y * FS, fogR * FS);
    gr.addColorStop(0, `rgba(0,0,0,${fogA})`); gr.addColorStop(0.55, `rgba(0,0,0,${fogA * 0.85})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = gr; fctx.fillRect((x - fogR) * FS, (y - fogR) * FS, fogR * 2 * FS, fogR * 2 * FS);
    fctx.restore();
  };

  const merge = (a, b) => {
    // l'acqua si somma (volume ~ r³), la grande assorbe la piccola
    a.r = Math.min(P.maxR, Math.cbrt(a.r ** 3 + b.r ** 3 * 0.9));
    a.vy = Math.max(a.vy, b.vy) + (b.r > a.r * 0.3 ? 12 : 0);
    b.dead = true;
  };

  let fogAcc = 0, mistAcc = 0, spawnAcc = 0;
  function step(dt) {
    dt *= P.speed;
    // nuove gocce: quasi tutte piccole, qualcuna media
    spawnAcc += P.spawn * dt;
    while (spawnAcc >= 1 && drops.length < P.maxDrops) {
      spawnAcc -= 1;
      const r = 2 + Math.pow(Math.random(), 3) * (P.slideR * 1.15 - 2);
      newDrop(Math.random() * W, Math.random() * H * 1.02 - 10, r);
    }
    if (spawnAcc > 1) spawnAcc = 1;
    mistAcc += P.mist * dt;
    while (mistAcc >= 1) { mistAcc -= 1; mist(Math.random() * W, Math.random() * H, rnd(0.8, 2.4)); }
    // il vetro si riappanna, piano (a passi da almeno 3/255 per non perdersi negli 8 bit)
    fogAcc += P.fogBack * dt;
    if (fogAcc > 0.012) {
      fctx.fillStyle = `rgba(255,255,255,${fogAcc})`; fctx.fillRect(0, 0, fogCanvas.width, fogCanvas.height); fogAcc = 0;
    }

    for (const d of drops) {
      if (d.dead) continue;
      // le gocce ferme crescono piano (la pioggia continua a colpirle)
      if (d.vy < 1 && Math.random() < dt * 0.35) d.r = Math.min(P.maxR, d.r + rnd(0.2, 0.8));
      // oltre la soglia cominciano a scendere, a scatti: si fermano, ripartono
      if (d.r > P.slideR) {
        d.still -= dt;
        const heavy = (d.r - P.slideR) / (P.maxR - P.slideR);
        if (d.still <= 0 && Math.random() < dt * (2 + heavy * 10)) {
          d.vy += (60 + heavy * 260) * rnd(0.5, 1.3);
          d.vx = rnd(-1, 1) * 18;
        }
      }
      if (d.vy > 0) {
        d.vy *= Math.exp(-dt * (2.6 - Math.min(1.8, d.r / P.maxR * 2)));
        d.vy = Math.min(d.vy, 520);
        if (d.vy < 6) { d.vy = 0; d.still = rnd(0.1, 0.9); }
        const dy = d.vy * dt;
        d.y += dy;
        d.vx *= Math.exp(-dt * 3);
        d.x += d.vx * dt + Math.sin(d.y * 0.05 + d.sx * 20) * dy * 0.12;
        d.trail += dy;
        // scia: vetro pulito dietro la goccia e piccole gocce rimaste indietro
        clearAt(d.x, d.y - d.r * 0.3, d.r * 0.85, d.r * 1.05, 0.9);
        if (d.trail > d.r * rnd(0.7, 1.6)) {
          d.trail = 0;
          if (drops.length < P.maxDrops * 1.15 && Math.random() < 0.85) newDrop(d.x + rnd(-1, 1) * d.r * 0.2, d.y - d.r * rnd(0.9, 1.3), d.r * rnd(0.15, 0.32), { still: 99 });
          d.r *= 0.975;
        }
      }
      if (d.y - d.r > H + 4) d.dead = true;
    }
    // le gocce in movimento inglobano quelle che toccano
    for (const a of drops) {
      if (a.dead || a.vy <= 0) continue;
      for (const b of drops) {
        if (b === a || b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const lim = (a.r + b.r) * 0.72;
        if (dx * dx + dy * dy < lim * lim) {
          if (b.r > a.r * 1.4 && b.vy <= 0) merge(b, a); else merge(a, b);
          if (a.dead) break;
        }
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) if (drops[i].dead) drops.splice(i, 1);
  }

  function drawWater() {
    wctx.globalCompositeOperation = 'copy';
    wctx.drawImage(mistCanvas, 0, 0);
    wctx.globalCompositeOperation = 'source-over';
    for (const d of drops) {
      const s = sprite(d.r);
      // in discesa la goccia si allunga un poco verso l'alto
      const st = Math.min(0.35, d.vy / 900);
      const w = d.r * 2 * d.sx * (1 - st * 0.3), h = d.r * 2 * (1 + st);
      wctx.drawImage(s, (d.x - w / 2) * ws, (d.y - h * 0.58) * ws, w * ws, h * ws);
    }
    waterTex.needsUpdate = true;
    fogTex.needsUpdate = true;
  }

  // dito/mouse: pulisce il vetro e sposta le gocce
  const ptr = { x: 0, y: 0, has: false, down: false, sx: 0, sy: 0, moved: 0, t: 0 };
  const wipeTo = (x, y) => {
    if (!ptr.has) { ptr.x = x; ptr.y = y; ptr.has = true; }
    const dx = x - ptr.x, dy = y - ptr.y, len = Math.hypot(dx, dy);
    const R = P.wipeR * (ptr.down ? 1.15 : 1);
    const steps = Math.max(1, Math.ceil(len / (R * 0.35)));
    for (let i = 1; i <= steps; i++) {
      const px = ptr.x + dx * (i / steps), py = ptr.y + dy * (i / steps);
      clearAt(px, py, R * 0.95, R * 1.25, 1);
      // le gocce sotto il dito vengono spinte sul bordo della pulitura e lì si uniscono
      for (const d of drops) {
        if (d.dead) continue;
        const ex = d.x - px, ey = d.y - py, e = Math.hypot(ex, ey), lim = R + d.r * 0.3;
        if (e < lim) {
          const k = e > 0.01 ? lim / e : 1;
          const nx = e > 0.01 ? ex : dx || 1, ny = e > 0.01 ? ey : dy;
          if (e > 0.01) { d.x = px + nx * k; d.y = py + ny * k; } else { d.x += R; }
          if (d.r > P.slideR * 0.8) d.vy = Math.max(d.vy, 40);
        }
      }
    }
    // unisci le gocce ammucchiate sul bordo
    for (const a of drops) {
      if (a.dead) continue;
      const ex = a.x - x, ey = a.y - y;
      if (ex * ex + ey * ey > (R * 2) ** 2) continue;
      for (const b of drops) {
        if (b === a || b.dead) continue;
        const qx = b.x - a.x, qy = b.y - a.y, lim = (a.r + b.r) * 0.7;
        if (qx * qx + qy * qy < lim * lim) { if (a.r >= b.r) merge(a, b); else { merge(b, a); break; } }
      }
    }
    ptr.moved += len;
    ptr.x = x; ptr.y = y;
  };
  // goccia grande dove si tocca, con qualche schizzo intorno
  const bigDrop = (x, y) => {
    const r = P.maxR * rnd(0.72, 0.95);
    newDrop(x, y, r, { vy: 120, still: 0 });
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, dist = r * rnd(1.3, 2.6);
      newDrop(x + Math.cos(a) * dist, y + Math.sin(a) * dist, r * rnd(0.12, 0.3), { still: 99 });
    }
    clearAt(x, y, r * 1.1, r * 1.6, 0.8);
  };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && !ptr.down) return;
    wipeTo(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    ptr.down = true; ptr.has = false; ptr.moved = 0; ptr.t = performance.now();
    wipeTo(e.clientX, e.clientY);
  });
  const up = (e) => {
    if (!ptr.down) return;
    ptr.down = false;
    // tocco breve e fermo: cade una goccia grande
    if (ptr.moved < 12 && performance.now() - ptr.t < 400) bigDrop(e.clientX, e.clientY);
    if (e.pointerType !== 'mouse') ptr.has = false;
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', () => { ptr.down = false; ptr.has = false; });
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) ptr.has = false; });

  /* ---- render ---- */
  const renderScene = (t) => {
    sceneMat.uniforms.uTime.value = t;
    pass(sceneMat, sharpRT);
    // sfocatura: riduci, poi due giri orizzontale + verticale
    blurMat.uniforms.uTex.value = sharpRT.texture;
    blurMat.uniforms.uDir.value.set(1.4 / blurA.width, 0);
    pass(blurMat, blurB);
    for (let i = 0; i < 2; i++) {
      if (i > 0) { blurMat.uniforms.uTex.value = blurA.texture; blurMat.uniforms.uDir.value.set(1.6 / blurA.width, 0); pass(blurMat, blurB); }
      blurMat.uniforms.uTex.value = blurB.texture; blurMat.uniforms.uDir.value.set(0, (i ? 1.6 : 1.4) / blurA.height);
      pass(blurMat, blurA);
    }
  };

  // pioggia già in corso all'apertura: qualche secondo di simulazione prima di mostrare
  for (let i = 0; i < 1400 && drops.length < P.maxDrops * 0.55; i++) {
    const r = 2 + Math.pow(Math.random(), 2.4) * (P.slideR * 1.1);
    newDrop(Math.random() * W, Math.random() * H, r, { still: rnd(0, 4) });
  }
  for (let i = 0; i < (isMobile ? 1200 : 3000); i++) mist(Math.random() * W, Math.random() * H, rnd(0.8, 2.4));
  for (let i = 0; i < 90; i++) step(1 / 30);

  stage.onFrame((t, dt) => {
    step(dt);
    drawWater();
    sceneMat.uniforms.uTime.value = t;
    // la città si muove (il traffico): la scena nitida si ridisegna a ogni fotogramma
    renderScene(t);
    glassMat.uniforms.uTime.value = t;
    pass(glassMat, null);
  });

  /* ---- insegna: accensione e cambio testo ---- */
  const neon = sceneMat.uniforms.uNeon;
  const flickerOn = (tl, at = 0) => {
    // il neon che parte: due tre colpi incerti, poi resta acceso
    const seq = reducedMotion ? [[1, 0.6]] : [[0.7, 0.05], [0.05, 0.08], [0.9, 0.04], [0.15, 0.12], [0.6, 0.05], [0.1, 0.06], [1, 0.25]];
    let tt = at;
    for (const [v, d] of seq) { tl.to(neon, { value: v, duration: d, ease: 'none' }, tt); tt += d + (reducedMotion ? 0 : 0.03); }
    return tt;
  };
  const intro = gsap.timeline({ delay: 0.5 });
  flickerOn(intro);

  // all'apertura un dito invisibile pulisce una striscia sul testo: si capisce subito cosa fare
  const demoWipe = (delay) => {
    if (reducedMotion) return;
    // due passate, come chi pulisce il vetro con il palmo per guardare fuori: andata in alto, ritorno in basso
    const o = { p: 0 };
    const r = signRect, x0 = r.left + r.width * 0.04, x1 = r.left + r.width * 0.97;
    const yA = r.top + r.height * 0.36, yB = r.top + r.height * 0.64;
    gsap.to(o, {
      p: 1, duration: 2.2, delay, ease: 'power1.inOut',
      onStart: () => { ptr.has = false; ptr.down = true; },
      onUpdate: () => {
        // andata (0..0.44), discesa sul bordo destro (0.44..0.56), ritorno (0.56..1)
        const p = o.p;
        let x, y;
        if (p < 0.44) { const k = p / 0.44; x = x0 + (x1 - x0) * k; y = yA + Math.sin(k * Math.PI * 3) * 6; }
        else if (p < 0.56) { x = x1; y = yA + (yB - yA) * (p - 0.44) / 0.12; }
        else { const k = (p - 0.56) / 0.44; x = x1 - (x1 - x0) * k; y = yB + Math.sin(k * Math.PI * 3) * 6; }
        wipeTo(x, y);
      },
      onComplete: () => { ptr.down = false; ptr.has = false; },
    });
  };
  demoWipe(1.1);

  lab.onChange(() => {
    const tl = gsap.timeline();
    // si spegne a strappi, cambia scritta, si riaccende
    const off = reducedMotion ? [[0, 0.4]] : [[0.3, 0.04], [0.9, 0.05], [0.1, 0.06], [0.5, 0.04], [0, 0.12]];
    let tt = 0;
    for (const [v, d] of off) { tl.to(neon, { value: v, duration: d, ease: 'none' }, tt); tt += d + 0.03; }
    tl.call(() => { makeSign(); }, null, tt + 0.25);
    flickerOn(tl, tt + 0.4);
    // e il dito ripulisce il vetro sul testo nuovo
    tl.call(() => demoWipe(0), null, tt + 0.5);
  });

  window.addEventListener('resize', () => {
    W = window.innerWidth; H = window.innerHeight;
    renderer.getDrawingBufferSize(db);
    sharpRT.setSize(db.x, db.y);
    sizeBlur();
    sceneMat.uniforms.uRes.value.set(W, H);
    glassMat.uniforms.uRes.value.set(W, H);
    cityTex.dispose(); cityTex.image = drawCity(W, H); cityTex.needsUpdate = true;
    waterTex.dispose(); fogTex.dispose();
    // le gocce restano, l'acqua si ridisegna alla nuova misura
    const keep = document.createElement('canvas'); keep.width = mistCanvas.width; keep.height = mistCanvas.height;
    keep.getContext('2d').drawImage(mistCanvas, 0, 0);
    sizeCanvases();
    mctx.drawImage(keep, 0, 0, mistCanvas.width, mistCanvas.height);
    makeSign();
  });

  return { drops, wipeTo, bigDrop, neon, step, ptr, P };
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
    still.style.fontFamily = `"${f.family}", serif`;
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
