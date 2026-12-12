// Joseph Capriati — i dischi in WebGL.
// Un solo oggetto che cambia formato: i frammenti del volto si raccolgono in un 12", che poi diventa
// doppio vinile, CD, cassetta, triplo vinile e di nuovo 12". Alla fine il disco riempie lo schermo (nero),
// resta come giradischi gigante sotto la storia e chiude con l'etichetta che riempie lo schermo (cremisi).
// Tutto è disegnato da shader su piani: nessuna luce di scena, colori sRGB scritti così come sono
// (l'etichetta piena deve coincidere al pixel col cremisi del CSS).
import { THREE, loadTexture, isMobile } from './_shared/engine/core.js';

const PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Stati della composizione, uno per uscita. Unità: raggio del 12" = 1.
//   s: copertina [x, larghezza, altezza]   d: tre dischi [x, raggio, opacità]
//   cd: 0 vinile / 1 compact disc          shell: opacità della cassetta   k: zoom dell'insieme
const STATES = [
  { s: [-0.55, 2.05, 2.05], d: [[0.62, 1, 1], [0.62, 1, 0], [0.62, 1, 0]], cd: 0, shell: 0, k: 1 },        // 12"
  { s: [-0.66, 2.05, 2.05], d: [[0.36, 1, 1], [0.86, 1, 1], [0.86, 1, 0]], cd: 0, shell: 0, k: 0.96 },     // 2×12"
  { s: [-0.46, 1.62, 1.42], d: [[0.52, 0.68, 1], [0.52, 0.68, 0], [0.52, 0.68, 0]], cd: 1, shell: 0, k: 1.06 }, // CD
  { s: [-0.66, 1.14, 1.80], d: [[0.44, 0.5, 0], [0.44, 0.5, 0], [0.44, 0.5, 0]], cd: 1, shell: 1, k: 1.06 },   // cassetta
  { s: [-0.74, 2.05, 2.05], d: [[0.16, 1, 1], [0.52, 1, 1], [0.88, 1, 1]], cd: 0, shell: 0, k: 0.9 },      // 3×12"
  { s: [-0.55, 2.05, 2.05], d: [[0.62, 1, 1], [0.62, 1, 0], [0.62, 1, 0]], cd: 0, shell: 0, k: 1 },        // 12"
];
const SHELL = { x: 0.44, w: 1.62, h: 1.03 };
// fasce del disco gigante nella storia (raggio del centro di ogni "brano")
export const TRACKS = [0.885, 0.735, 0.59, 0.46];

const VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const COMMON = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  const float PI = 3.14159265;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  float box(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
  float line(float d, float w) { return 1.0 - smoothstep(0.0, w, abs(d)); }`;

// Disco: vinile (solchi, riflessi a spicchio, etichetta che gira) che può diventare un CD
const DISC = COMMON + /* glsl */`
  uniform sampler2D uLabels;
  uniform vec4 uLabA, uLabB;
  uniform vec3 uRed;
  uniform float uAlpha, uCD, uSpin, uLight, uLabelMix, uSolid, uMark, uTrack, uTrackOn;
  // righe concentriche che si spengono quando scendono sotto il pixel (niente moiré)
  float ring(float r, float f, float fw) { return sin(r * f) * smoothstep(1.0, 0.3, f * fw / PI); }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float fw = fwidth(r) + 1e-5;
    float edge = 1.0 - smoothstep(1.0 - fw * 1.5, 1.0, r);
    if (edge <= 0.0) discard;
    float la = atan(p.y, p.x) - uLight;

    // vinile
    float g = ring(r, 250.0, fw) * 0.5 + ring(r, 790.0, fw) * 0.35 + ring(r, 2400.0, fw) * 0.25;
    float cut = smoothstep(0.385, 0.40, r) * (1.0 - smoothstep(0.955, 0.965, r));   // zona incisa
    float gaps = line(r - 0.52, 0.006) + line(r - 0.66, 0.006) + line(r - 0.81, 0.006);
    float sheen = pow(abs(cos(la)), 18.0) + pow(abs(cos(la - 0.9)), 60.0) * 0.4;
    vec3 vinyl = vec3(0.0392);
    vinyl += cut * (sheen * (0.17 + 0.11 * g) + 0.010 * (g + 1.0));
    vinyl += cut * gaps * (0.03 + sheen * 0.12);
    vinyl += (1.0 - cut) * pow(abs(cos(la)), 7.0) * 0.11;                            // bordo e zona liscia
    float band = smoothstep(uTrack - 0.085, uTrack - 0.07, r) * (1.0 - smoothstep(uTrack + 0.07, uTrack + 0.085, r));
    vinyl += uTrackOn * band * cut * (0.04 + sheen * 0.12 + 0.03 * g);               // il brano in ascolto si accende

    // etichetta: campo di colore preso dalla copertina, gira col disco
    float labelR = 0.345;
    vec2 q = rot(uSpin) * p / labelR;                                                // gira in senso orario, come un piatto vero
    float lr = length(q);
    vec2 luv = clamp(q * 0.5 + 0.5, 0.0, 1.0);
    vec3 lab = mix(texture2D(uLabels, uLabA.xy + luv * uLabA.zw).rgb, texture2D(uLabels, uLabB.xy + luv * uLabB.zw).rgb, uLabelMix);
    float arc = line(lr - 0.58, 0.035) * smoothstep(0.2, 0.5, cos(atan(q.y, q.x)));  // un arco chiaro: fa leggere la rotazione
    lab = mix(lab, lab * 0.7, line(lr - 0.85, 0.02) * 0.8);
    lab = mix(lab, vec3(0.95, 0.94, 0.91), arc * 0.85);
    lab *= 0.93 + 0.09 * pow(abs(cos(la)), 3.0);
    lab = mix(lab, mix(uRed, vec3(0.95, 0.94, 0.91), arc * uMark), uSolid);          // etichetta piena cremisi
    vec3 col = mix(vinyl, lab, 1.0 - smoothstep(labelR - fw * 1.5, labelR, r));
    float alpha = smoothstep(0.022, 0.022 + fw * 1.5, r);                            // foro

    // compact disc
    if (uCD > 0.0) {
      vec3 silver = vec3(0.80, 0.82, 0.84);
      float d1 = pow(abs(cos(la)), 2.5);
      vec3 rainbow = 0.5 + 0.5 * cos(2.0 * PI * (vec3(0.0, 0.33, 0.67) + r * 1.3 + la * 0.95));
      float data = smoothstep(0.375, 0.385, r) * (1.0 - smoothstep(0.965, 0.975, r));
      vec3 cd = mix(silver * 0.6, silver * 1.06, d1);
      cd = mix(cd, rainbow, data * 0.62 * pow(abs(sin(la)), 1.2));
      cd += data * ring(r, 900.0, fw) * 0.02;
      float mirror = smoothstep(0.295, 0.305, r) * (1.0 - smoothstep(0.375, 0.385, r));
      cd = mix(cd, silver * (0.55 + 0.5 * d1), mirror);
      float hub = 1.0 - smoothstep(0.295, 0.305, r);                                  // mozzo di plastica trasparente
      float rim = smoothstep(0.965, 0.975, r);
      cd = mix(cd, vec3(0.93), max(hub, rim));
      cd *= 1.0 - 0.45 * line(r - 0.245, 0.006);                                      // anello di impilamento
      float cdAlpha = mix(1.0, 0.4, hub);
      cdAlpha = mix(cdAlpha, 0.55, rim) * smoothstep(0.125, 0.125 + fw * 1.5, r);
      col = mix(col, cd, uCD);
      alpha = mix(alpha, cdAlpha, uCD);
    }
    gl_FragColor = vec4(col, alpha * edge * uAlpha);
  }`;

// Copertina: davanti l'uscita corrente, dietro la successiva (si vede quando il piano si gira)
const SLEEVE = COMMON + /* glsl */`
  uniform sampler2D uCovers;
  uniform vec4 uCellA, uCellB;
  uniform float uAlpha, uShade, uSheen;
  void main() {
    vec2 uv = vUv;
    vec4 cell = uCellA;
    if (!gl_FrontFacing) { uv.x = 1.0 - uv.x; cell = uCellB; }
    vec3 c = texture2D(uCovers, cell.xy + uv * cell.zw).rgb;
    vec2 e = min(uv, 1.0 - uv);
    c *= 0.93 + 0.07 * smoothstep(0.0, 0.012, min(e.x, e.y));                         // filo del cartone
    float sh = max(0.0, 1.0 - abs((uv.x + uv.y) * 0.5 - uSheen) * 2.4);
    c += sh * sh * 0.07;                                                              // riflesso satinato
    gl_FragColor = vec4(c * uShade, uAlpha);
  }`;

// Cassetta: guscio, etichetta, finestra con le due bobine che girano
const SHELL_FRAG = COMMON + /* glsl */`
  uniform sampler2D uLabels;
  uniform vec4 uLab;
  uniform float uAlpha, uSpin, uSheen;
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * vec2(1.574, 1.0);
    float fw = fwidth(p.y) * 1.5 + 1e-5;
    float body = box(p, vec2(1.574, 1.0), 0.07);
    float a = 1.0 - smoothstep(-fw, 0.0, body);
    if (a <= 0.0) discard;
    vec3 col = vec3(0.075) + 0.035 * smoothstep(-1.0, 1.0, p.y);
    col += 0.06 * pow(max(0.0, 1.0 - abs(p.x * 0.45 + p.y * 0.8 - uSheen)), 3.0);
    col += 0.05 * smoothstep(-0.05, 0.0, body);
    // etichetta: campo di colore della copertina, due righe chiare in alto
    vec2 lp = p - vec2(0.0, 0.2);
    vec3 lc = texture2D(uLabels, uLab.xy + clamp(lp / vec2(1.36, 0.66) * 0.5 + 0.5, 0.0, 1.0) * uLab.zw).rgb;
    lc = mix(lc, vec3(0.95, 0.94, 0.91), 0.85 * (line(p.y - 0.72, 0.012) + line(p.y - 0.60, 0.012)) * step(abs(p.x), 1.16));
    col = mix(col, lc, 1.0 - smoothstep(-fw, 0.0, box(lp, vec2(1.36, 0.66), 0.05)));
    // finestra e bobine
    vec2 wp = p - vec2(0.0, 0.1);
    float inWin = 1.0 - smoothstep(-fw, 0.0, box(wp, vec2(0.72, 0.26), 0.08));
    vec3 wc = vec3(0.045);
    for (int i = 0; i < 2; i++) {
      float sx = i == 0 ? -1.0 : 1.0;
      vec2 h = wp - vec2(sx * 0.5, 0.0);
      float hr = length(h);
      float pack = i == 0 ? 0.44 : 0.29;                                             // nastro avvolto
      wc = mix(wc, vec3(0.14, 0.105, 0.09), 1.0 - smoothstep(pack - fw, pack, hr));
      wc = mix(wc, vec3(0.9), 1.0 - smoothstep(0.17 - fw, 0.17, hr));               // mozzo
      float teeth = step(0.5, cos((atan(h.y, h.x) + uSpin) * 6.0));
      wc = mix(wc, vec3(0.05), (1.0 - smoothstep(0.105 - fw, 0.105, hr)) * (1.0 - teeth * step(0.06, hr)));
    }
    wc += 0.05 * smoothstep(0.1, 0.5, 1.0 - abs(wp.x * 0.7 + wp.y * 2.0 - uSheen * 0.6));
    col = mix(col, wc, inWin);
    // piastra in basso con i fori
    float trap = max(abs(p.x) - (1.05 - (p.y + 1.0) * 0.2), max(p.y + 0.5, -p.y - 1.0));
    col = mix(col, col * 0.7 + 0.008, 1.0 - smoothstep(-fw, 0.0, trap));
    float holes = min(min(length(vec2(abs(p.x) - 0.62, p.y + 0.78)) - 0.075, length(vec2(abs(p.x) - 0.3, p.y + 0.8)) - 0.045), length(vec2(p.x, p.y + 0.7)) - 0.04);
    col = mix(col, vec3(0.02), 1.0 - smoothstep(-fw, 0.0, holes));
    float screws = length(vec2(abs(p.x) - 1.42, abs(p.y) - 0.86)) - 0.04;
    col = mix(col, vec3(0.03), 1.0 - smoothstep(-fw, 0.0, screws));
    gl_FragColor = vec4(col, a * uAlpha);
  }`;

// Ombra morbida: un rettangolo arrotondato (o un cerchio) sfumato
const SHADOW = COMMON + /* glsl */`
  uniform vec2 uHalf;
  uniform float uRound, uAlpha;
  void main() {
    float a = 1.0 - smoothstep(-0.14, 0.24, box(vUv * 2.0 - 1.0, uHalf, uRound));
    gl_FragColor = vec4(0.0, 0.0, 0.0, a * a * uAlpha);
  }`;

// Frammenti: triangoli neri sparsi come nell'ultimo fotogramma del volto; all'arrivo compongono il disco
const SHARD_VERT = /* glsl */`
  attribute vec3 aStart;     // centro di partenza (xy in frazioni di mezzo schermo, z in unità)
  attribute vec2 aLocal;     // vertice del frammento attorno al suo centro
  attribute vec2 aEnd;       // vertice d'arrivo sul disco (raggio 1)
  attribute vec3 aSeed;      // ritardo, fase, tono
  uniform float uP, uTime, uDiscR;
  uniform vec2 uDisc, uHalf;
  varying float vTone;
  void main() {
    float e = clamp(uP * 1.6 - aSeed.x * 0.6, 0.0, 1.0);
    e = e * e * (3.0 - 2.0 * e);
    float ang = aSeed.y * 6.2832 + uTime * (aSeed.z - 0.5) * 0.5;
    float c = cos(ang), s = sin(ang);
    vec3 a = vec3(aStart.xy * uHalf * 1.2, aStart.z);
    a.xy += vec2(sin(uTime * 0.31 + aSeed.y * 20.0), cos(uTime * 0.27 + aSeed.z * 17.0)) * 0.06;
    a.xy += vec2(c * aLocal.x - s * aLocal.y, s * aLocal.x + c * aLocal.y);
    vec3 b = vec3(uDisc + aEnd * uDiscR, 0.0);
    vec3 p = mix(a, b, e);
    // a metà strada i frammenti girano attorno al centro del disco, come attirati dal piatto
    float sw = e * (1.0 - e) * 2.4;
    vec2 d = p.xy - uDisc;
    p.xy = uDisc + vec2(cos(sw) * d.x - sin(sw) * d.y, sin(sw) * d.x + cos(sw) * d.y);
    vTone = mix(aSeed.z, 0.0, e);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const SHARD_FRAG = /* glsl */`
  precision highp float;
  uniform float uAlpha;
  varying float vTone;
  void main() { gl_FragColor = vec4(vec3(0.0392 + vTone * 0.07), uAlpha); }`;

export function createRecords(stage, D) {
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  camera.fov = 35;
  camera.position.set(0, 0, 6);

  const rig = new THREE.Group();
  scene.add(rig);
  const quad = new THREE.PlaneGeometry(1, 1);
  const mesh = (fragmentShader, uniforms, order, extra = {}) => {
    const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader, uniforms, transparent: true, depthTest: false, depthWrite: false, ...extra,
    }));
    m.renderOrder = order;
    m.frustumCulled = false;
    rig.add(m);
    return m;
  };

  // texture: valori sRGB letti e scritti senza conversioni
  const blank = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1);
  blank.needsUpdate = true;
  const tex = { covers: { value: blank }, labels: { value: blank } };
  const ready = Promise.all([
    loadTexture('media/records/covers.webp', { srgb: false }).then((t) => { if (t) tex.covers.value = t; }),
    loadTexture('media/records/labels.webp', { srgb: false }).then((t) => { if (t) tex.labels.value = t; }),
  ]);
  // celle degli atlanti (rientro di qualche pixel: le mipmap non pescano dalla cella accanto)
  const coverCell = (k) => new THREE.Vector4((k % 3) / 3 + 3 / 1920, 1 - (Math.floor(k / 3) + 1) / 2 + 3 / 1280, 1 / 3 - 6 / 1920, 1 / 2 - 6 / 1280);
  const labelCell = (k) => new THREE.Vector4(k / 6 + 3 / 960, 0.02, 1 / 6 - 6 / 960, 0.96);
  const COVER = STATES.map((_, k) => coverCell(k));
  const LABEL = STATES.map((_, k) => labelCell(k));

  // ombre
  const shadow = (round) => mesh(SHADOW, { uHalf: { value: new THREE.Vector2(0.72, 0.72) }, uRound: { value: round }, uAlpha: { value: 0 } }, 2);
  const shSleeve = shadow(0.03), shShell = shadow(0.06), shDisc = [shadow(0.72), shadow(0.72), shadow(0.72)];

  // dischi (il terzo sta più in fondo, il primo esce dalla copertina)
  const discs = [0, 1, 2].map((j) => mesh(DISC, {
    uLabels: tex.labels, uLabA: { value: LABEL[0] }, uLabB: { value: LABEL[0] }, uRed: { value: new THREE.Color(0xd1 / 255, 0x1f / 255, 0x22 / 255) },
    uAlpha: { value: 0 }, uCD: { value: 0 }, uSpin: { value: 0 }, uLight: { value: 0.9 }, uLabelMix: { value: 0 },
    uSolid: { value: 0 }, uMark: { value: 0 }, uTrack: { value: TRACKS[0] }, uTrackOn: { value: 0 },
  }, 5 - j));
  const shell = mesh(SHELL_FRAG, { uLabels: tex.labels, uLab: { value: LABEL[3] }, uAlpha: { value: 0 }, uSpin: { value: 0 }, uSheen: { value: 0.3 } }, 6);
  const sleeve = mesh(SLEEVE, { uCovers: tex.covers, uCellA: { value: COVER[0] }, uCellB: { value: COVER[1] }, uAlpha: { value: 0 }, uShade: { value: 1 }, uSheen: { value: 0.5 } }, 7, { side: THREE.DoubleSide });

  // frammenti: una griglia polare del disco, due triangoli per cella
  const rings = isMobile ? 7 : 9, sectors = isMobile ? 20 : 32;
  const N = rings * sectors * 2;
  const aStart = new Float32Array(N * 9), aLocal = new Float32Array(N * 6), aEnd = new Float32Array(N * 6), aSeed = new Float32Array(N * 9);
  const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  let n = 0;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sectors; j++) {
      const r0 = i / rings, r1 = (i + 1) / rings, a0 = (j / sectors) * PI * 2, a1 = ((j + 1) / sectors) * PI * 2;
      const P = [[r0, a0], [r1, a0], [r1, a1], [r0, a1]].map(([r, a]) => [Math.cos(a) * r, Math.sin(a) * r]);
      [[P[0], P[1], P[2]], [P[0], P[2], P[3]]].forEach((tri) => {
        // partenza: esplosione dal centro, pezzi più grandi verso i bordi e verso la camera
        const th = rnd() * PI * 2, rr = 0.12 + 0.9 * Math.pow(rnd(), 0.9);
        const cx = Math.cos(th) * rr, cy = Math.sin(th) * rr, cz = (rnd() - 0.45) * 2.2;
        const size = (0.025 + 0.16 * rnd() * rnd() * rnd()) * (0.5 + rr * 1.2);
        const seed = [rnd(), rnd(), rnd()];
        const rot = rnd() * PI * 2;
        for (let v = 0; v < 3; v++) {
          const o = n * 3 + v, la = rot + v * 2.1 + (rnd() - 0.5) * 0.9, lr = size * (0.55 + rnd() * 0.75);
          aStart.set([cx, cy, cz], o * 3);
          aLocal.set([Math.cos(la) * lr, Math.sin(la) * lr], o * 2);
          aEnd.set(tri[v], o * 2);
          aSeed.set(seed, o * 3);
        }
        n++;
      });
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 9), 3));
  sg.setAttribute('aStart', new THREE.BufferAttribute(aStart, 3));
  sg.setAttribute('aLocal', new THREE.BufferAttribute(aLocal, 2));
  sg.setAttribute('aEnd', new THREE.BufferAttribute(aEnd, 2));
  sg.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 3));
  const shardU = { uP: { value: 0 }, uTime: { value: 0 }, uDiscR: { value: 1 }, uAlpha: { value: 1 }, uDisc: { value: new THREE.Vector2() }, uHalf: { value: new THREE.Vector2(3, 2) } };
  const shards = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    vertexShader: SHARD_VERT, fragmentShader: SHARD_FRAG, uniforms: shardU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  }));
  shards.renderOrder = 1;
  shards.frustumCulled = false;
  rig.add(shards);

  // misure che dipendono dallo schermo
  const L = {};
  function layout() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z, halfW = halfH * camera.aspect;
    const portrait = camera.aspect < 0.9;
    L.halfW = halfW; L.halfH = halfH; L.portrait = portrait;
    const hd = Math.hypot(halfW, halfH);
    if (portrait) {
      L.fit = Math.min(0.64, (halfW * 2 * 0.95) / 3.2);           // la composizione (3,2 unità) sta nel 95% della larghezza
      L.cx = 0; L.cy = halfH * 0.4;                                // oggetto nella metà alta, testo sotto
      L.ix = 0; L.iy = halfH * 0.36; L.ir = Math.min(halfW * 0.84, halfH * 0.42);
      L.fdx = 0; L.fdy = -1;                                       // il disco riempie lo schermo salendo
      L.storyS = halfW * 1.75; L.sx = 0; L.sy = halfH * 0.46; L.tilt = -0.98;
    } else {
      L.fit = Math.min(1.05, Math.max(0.6, halfW / 3.36));
      L.cx = halfW * 0.39; L.cy = halfH * 0.04;                    // oggetto a destra, testo a sinistra
      L.ix = halfW * 0.44; L.iy = 0; L.ir = L.fit * 1.12;
      L.fdx = -0.75; L.fdy = 0.66;
      L.storyS = 3.5 * L.fit; L.sx = halfW * 0.5; L.sy = -halfH * 0.52; L.tilt = -1.06;
    }
    L.floodS = (hd / 0.335) * 1.08;                                // la fascia incisa copre tutto lo schermo
    L.redS = (hd / (0.345 * 0.5)) * 1.08;                          // l'etichetta copre tutto lo schermo (foro escluso)
    shardU.uHalf.value.set(halfW, halfH);
  }
  layout();
  stage.onResize(layout);

  // campionamento dello stato a una posizione decimale tra le uscite
  const S = { d: [{}, {}, {}] };
  function sample(rel) {
    const i = Math.min(STATES.length - 2, Math.max(0, Math.floor(rel)));
    const t = ease(clamp01((rel - i - 0.25) / 0.5));              // metà del tratto è sosta, metà passaggio
    const A = STATES[i], B = STATES[i + 1];
    const tuck = Math.sin(PI * t);                                 // 0 agli estremi, 1 a metà passaggio
    S.i = i; S.t = t; S.tuck = tuck;
    S.k = lerp(A.k, B.k, t) * (1 - tuck * 0.05);
    S.sx = lerp(A.s[0], B.s[0], t); S.sw = lerp(A.s[1], B.s[1], t); S.sh = lerp(A.s[2], B.s[2], t);
    for (let j = 0; j < 3; j++) {
      const a = A.d[j], b = B.d[j], o = S.d[j];
      const x = lerp(a[0], b[0], t);
      o.x = x - tuck * (x - S.sx) * 0.92;                          // il disco rientra nella copertina mentre si gira
      o.r = lerp(a[1], b[1], t);
      o.a = lerp(a[2], b[2], t);
      o.cd = a[2] > 0 && b[2] > 0 ? lerp(A.cd, B.cd, t) : a[2] > 0 ? A.cd : B.cd;
    }
    S.shell = lerp(A.shell, B.shell, t);
    S.shx = SHELL.x - tuck * (SHELL.x - S.sx) * 0.92;
    return S;
  }

  let spin = 0, spinVel = 1.5, kick = 0;
  const pose = { x: 0, y: 0, r: 1, tilt: 0 };

  stage.onFrame((t, dt, ptr) => {
    if (!D.on) return;
    const st = sample(D.rel);
    const intro = ease(clamp01(D.intro));
    const fl = clamp01(D.flood), efl = ease(fl);
    const esy = ease(clamp01(D.story));
    const rd = clamp01(D.red), erd = ease(rd);
    const k = L.fit * st.k;
    const inView = smooth(clamp01((D.shards - 0.78) / 0.22));     // il disco prende il posto dei frammenti

    // inclinazione col puntatore (su touch resta la sola oscillazione); si spegne quando il disco riempie lo schermo
    const tiltAmt = (1 - efl) + esy * 0.6 * (1 - erd);
    rig.rotation.y = (ptr.sx * 0.2 + Math.sin(t * 0.5) * 0.035) * tiltAmt;
    rig.rotation.x = (-ptr.sy * 0.12 + Math.cos(t * 0.37) * 0.022) * tiltAmt;

    // rotazione: velocità di crociera, più la spinta dello scroll e del trascinamento
    const cruise = lerp(1.5, 0.55, efl) + clamp01(Math.abs(D.vel) / 60) * 5 * Math.sign(D.vel || 1);
    spinVel += (cruise + kick - spinVel) * Math.min(1, dt * 4);
    kick *= Math.exp(-dt * 2.2);
    spin += spinVel * dt;
    const light = 0.32 + ptr.sx * 0.5 + st.tuck * 1.3 + Math.sin(spin) * 0.02;
    const sheen = 0.5 + ptr.sx * 0.35 + Math.sin(t * 0.6) * 0.12;

    // copertina
    const flip = st.t * PI;
    const sa = intro * (1 - smooth(clamp01(fl * 3.5)));
    sleeve.visible = sa > 0.003;
    const sxw = L.cx + k * (st.sx - (1 - intro) * 0.9 - efl * 1.6);
    sleeve.position.set(sxw, L.cy, 0.06);
    sleeve.scale.set(k * st.sw, k * st.sh, 1);
    sleeve.rotation.y = flip;
    const su = sleeve.material.uniforms;
    su.uCellA.value = COVER[st.i]; su.uCellB.value = COVER[st.i + 1];
    su.uAlpha.value = sa; su.uShade.value = 0.5 + 0.5 * Math.abs(Math.cos(flip)); su.uSheen.value = sheen;
    const face = Math.abs(Math.cos(flip));
    shSleeve.visible = sleeve.visible;
    shSleeve.position.set(sxw + 0.06 * k, L.cy - 0.09 * k, -0.2);
    shSleeve.scale.set((k * st.sw * Math.max(face, 0.05)) / 0.72, (k * st.sh) / 0.72, 1);
    shSleeve.material.uniforms.uAlpha.value = sa * 0.34 * Math.sqrt(face);

    // dischi
    for (let j = 0; j < 3; j++) {
      const d = st.d[j], m = discs[j], u = m.material.uniforms;
      let x = L.cx + k * d.x, y = L.cy, r = k * d.r, a = d.a * inView, tilt = 0;
      if (j === 0) {
        // dall'ingresso (disco da solo accanto al titolo) alla composizione con la copertina
        x = lerp(L.ix, x, intro); y = lerp(L.iy, y, intro); r = lerp(L.ir, r, intro);
        if (fl > 0) {                                              // riempie lo schermo: la fascia incisa al centro
          const s = r * Math.pow(L.floodS / r, efl);
          x = lerp(x, 0, efl) - 0.665 * s * L.fdx * efl; y = lerp(y, 0, efl) - 0.665 * s * L.fdy * efl; r = s;
        }
        if (esy > 0) {                                             // giradischi gigante inclinato
          r = L.floodS * Math.pow(L.storyS / L.floodS, esy);
          x = lerp(x, L.sx, esy); y = lerp(y, L.sy, esy); tilt = L.tilt * esy;
        }
        if (rd > 0) {                                              // l'etichetta riempie lo schermo
          const s = r * Math.pow(L.redS / r, erd);
          x = lerp(x, 0, erd) - 0.1725 * s * 0.7 * erd; y = lerp(y, 0, erd) - 0.1725 * s * 0.7 * erd; r = s; tilt *= 1 - erd;
        }
        pose.x = x; pose.y = y; pose.r = r; pose.tilt = tilt;
        u.uSolid.value = smooth(clamp01(fl * 1.6));
        u.uMark.value = esy * (1 - smooth(clamp01(rd * 3)));
        u.uTrack.value = D.track;
        u.uTrackOn.value = esy * (1 - erd);
      } else {
        a *= 1 - smooth(clamp01(fl * 4));
      }
      m.visible = a > 0.003;
      m.position.set(x, y, -0.03 * j);
      m.scale.set(r * 2, r * 2, 1);
      m.rotation.x = tilt;
      u.uAlpha.value = a; u.uCD.value = d.cd; u.uSpin.value = spin + j * 1.3; u.uLight.value = light + j * 0.07;
      u.uLabA.value = LABEL[st.i]; u.uLabB.value = LABEL[st.i + 1]; u.uLabelMix.value = st.t;
      const sh = shDisc[j], off = 1 - smooth(clamp01(fl * 4));
      sh.visible = m.visible && off > 0.003;
      sh.position.set(x + 0.05 * k, y - 0.08 * k, -0.2);
      sh.scale.set((r * 2) / 0.72, (r * 2) / 0.72, 1);
      sh.material.uniforms.uAlpha.value = a * 0.3 * off * lerp(1, 0.75, d.cd);
    }

    // cassetta
    const sha = st.shell * intro * (1 - smooth(clamp01(fl * 4)));
    shell.visible = sha > 0.003;
    const shs = k * lerp(0.86, 1, st.shell);
    shell.position.set(L.cx + k * st.shx, L.cy, -0.02);
    shell.scale.set(shs * SHELL.w, shs * SHELL.h, 1);
    shell.material.uniforms.uAlpha.value = sha;
    shell.material.uniforms.uSpin.value = spin * 0.8;
    shell.material.uniforms.uSheen.value = sheen * 0.8;
    shShell.visible = shell.visible;
    shShell.position.set(L.cx + k * st.shx + 0.05 * k, L.cy - 0.08 * k, -0.2);
    shShell.scale.set((shs * SHELL.w) / 0.72, (shs * SHELL.h) / 0.72, 1);
    shShell.material.uniforms.uAlpha.value = sha * 0.32;

    // frammenti
    const fa = 1 - smooth(clamp01((D.shards - 0.86) / 0.14));
    shards.visible = fa > 0.003;
    shardU.uP.value = D.shards; shardU.uTime.value = t; shardU.uAlpha.value = fa;
    shardU.uDisc.value.set(L.ix, L.iy); shardU.uDiscR.value = L.ir;
  });

  const v = new THREE.Vector3();
  return {
    ready,
    layout,
    /** aggiunge una rotazione al disco (trascinamento): l'ultima spinta resta come inerzia */
    spinBy(angle, dt = 0.016) { spin += angle; kick = Math.max(-14, Math.min(14, angle / Math.max(dt, 0.008))); },
    /** centro e raggio del primo disco in pixel dello schermo */
    discPx() {
      v.set(pose.x, pose.y, 0).applyMatrix4(rig.matrixWorld).project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height, r: (pose.r / L.halfH) * rect.height * 0.5 };
    },
  };
}
