// VOLT X — scena Three.js narrativa.
// Un campo di particelle passa da nuvola caotica → orbite del campo energetico → silhouette di X-1
// (posizioni campionate da una forma procedurale: ruote senza mozzo, monoscocca, nucleo batteria, faro a lama).
// Frammenti 3D (carbonio, celle, schede) illuminati da una luce che si muove, archi elettrici dinamici,
// anelli del tunnel che sfrecciano nel finale, riflesso sul pavimento bagnato. Le modalità Eco/Sport/Volt
// cambiano colore, intensità, archi, ruote e tunnel.
import { THREE, gsap, dotTexture } from './_shared/engine/core.js';

const FLOOR_Y = -1.6;
const LIFT = 1.4;                 // la forma è disegnata con il suolo a y=0, poi abbassata di LIFT
const WF = [-1.72, 0.92 - LIFT];  // centro ruota anteriore (la moto guarda verso -x)
const WR = [1.66, 0.92 - LIFT];   // centro ruota posteriore
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const remap = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const smooth = (t) => t * t * (3 - 2 * t);

// Profilo laterale della monoscocca (x, y con suolo a 0): muso a sinistra, coda alta a destra.
const PROFILE = [
  [-2.45, 1.62], [-1.95, 1.98], [-1.25, 2.22], [-0.55, 2.4], [0.25, 2.12], [0.95, 2.1],
  [1.75, 2.42], [2.48, 2.58], [2.28, 2.24], [1.35, 1.76], [0.88, 1.24], [0.4, 0.66],
  [-0.55, 0.58], [-1.12, 0.9], [-1.52, 1.36], [-2.18, 1.4],
];
// spigoli interni delle pannellature (pieghe sfaccettate)
const CREASES = [
  [[-2.3, 1.55], [-0.5, 1.02]], [[-0.5, 1.02], [0.86, 1.6]], [[-1.3, 2.12], [0.0, 1.35]],
  [[0.3, 2.05], [1.4, 1.8]], [[-1.9, 1.86], [-1.0, 1.4]], [[1.0, 2.05], [2.3, 2.45]],
];

function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const halfWidth = (x) => 0.15 + 0.25 * (1 - Math.pow(Math.min(1, Math.abs(x + 0.2) / 2.7), 2));
const rand = (a, b) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);

/** Campiona la silhouette della moto. Tipi: 0 scocca, 1 luce UV, 2 LED bianco, 3 piega, 4 pneumatico, 5 pulviscolo. */
function sampleBike(n) {
  const tgt = new Float32Array(n * 3);
  const info = new Float32Array(n * 4);
  const glow = [];
  let k = 0;
  const put = (x, y, z, type, wheel = 0) => {
    if (k >= n) return;
    tgt[k * 3] = x; tgt[k * 3 + 1] = y - LIFT; tgt[k * 3 + 2] = z;
    info[k * 4] = Math.random();
    info[k * 4 + 1] = type;
    info[k * 4 + 2] = wheel;
    // ordine di assemblaggio: prima il nucleo batteria, poi la scocca, infine le ruote; più un po' di caso
    const dc = Math.hypot(x - 0.2, y - 1.1) / 3.2;
    info[k * 4 + 3] = clamp(0.55 * dc + 0.45 * Math.random() + (wheel ? 0.18 : 0) - (type === 1 && !wheel ? 0.25 : 0), 0, 1);
    if (type === 1 && Math.random() < 0.08) glow.push(k);
    k++;
  };
  const seg = (a, b, count, type, zr, wheel = 0) => {
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, typeof zr === 'function' ? zr() : rand(-zr, zr), type, wheel);
    }
  };
  const N = (f) => Math.round(n * f);

  // ruote senza mozzo: pneumatico (toro ellittico) + anello ultravioletto interno
  [WF, WR].forEach(([cx, cy0], wi) => {
    const cy = cy0 + LIFT;
    for (let i = 0; i < N(0.12); i++) {
      const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2;
      const r = 0.92 + 0.2 * Math.cos(v);
      put(cx + r * Math.cos(u), cy + r * Math.sin(u), 0.3 * Math.sin(v), 4, wi + 1);
    }
    for (let i = 0; i < N(0.05); i++) {
      const u = Math.random() * Math.PI * 2, r = rand(0.66, 0.72);
      put(cx + r * Math.cos(u), cy + r * Math.sin(u), rand(-0.17, 0.17), 1, wi + 1);
    }
  });

  // monoscocca: guscio chiuso (fianchi a ±w, bordo superiore/inferiore come fascia)
  const edges = PROFILE.map((p, i) => [p, PROFILE[(i + 1) % PROFILE.length]]);
  const lens = edges.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  const total = lens.reduce((s, l) => s + l, 0);
  const nb = N(0.36);
  for (let i = 0; i < nb; i++) {
    if (Math.random() < 0.32) {
      let r = Math.random() * total, e = 0;
      while (r > lens[e]) { r -= lens[e]; e++; }
      const [a, b] = edges[e], t = r / lens[e];
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      put(x, y, rand(-1, 1) * halfWidth(x), 0);
    } else {
      let x, y, guard = 0;
      do { x = rand(-2.5, 2.5); y = rand(0.55, 2.6); guard++; } while (!inPoly(x, y, PROFILE) && guard < 50);
      put(x, y, sign() * halfWidth(x) * rand(0.94, 1.02), 0);
    }
  }
  // pieghe delle pannellature
  const nc = Math.round(N(0.06) / CREASES.length);
  CREASES.forEach(([a, b]) => seg(a, b, nc, 3, () => sign() * halfWidth((a[0] + b[0]) / 2) * 1.02));

  // nucleo batteria: celle verticali sui fianchi
  for (let i = 0; i < N(0.07); i++) {
    const cell = Math.floor(Math.random() * 7);
    const x = -0.36 + cell * 0.18 + rand(-0.03, 0.03);
    put(x, rand(0.76, 1.46), sign() * rand(0.3, 0.34), 1);
  }
  // faro a lama (LED bianco) e luce di coda
  seg([-2.43, 1.63], [-1.58, 1.99], N(0.03), 2, () => rand(-1, 1) * halfWidth(-2.0) * 1.05);
  seg([2.2, 2.47], [2.47, 2.57], N(0.008), 1, 0.12);
  // meccanica: bracci delle ruote, ammortizzatore (molla UV), manubrio
  seg([-1.12, 1.12], [WF[0], WF[1] + LIFT], N(0.012), 0, () => sign() * 0.3);
  seg([0.55, 1.0], [WR[0], WR[1] + LIFT], N(0.016), 0, () => sign() * 0.3);
  seg([0.86, 1.26], [1.22, 1.92], N(0.01), 1, 0.08);
  for (let i = 0; i < N(0.008); i++) put(-0.98 + rand(-0.04, 0.04), 2.33 + rand(-0.03, 0.03), rand(-0.62, 0.62), 0);

  // il resto: pulviscolo energetico che resta in sospensione attorno alla moto
  while (k < n) {
    const a = Math.random() * Math.PI * 2, r = rand(3.2, 7.5);
    put(Math.cos(a) * r, rand(-0.2, 4.4), Math.sin(a) * r * 0.8, 5);
  }
  return { tgt, info, glow };
}

const VERT = /* glsl */ `
  uniform float uTime, uMorph, uIgnite, uSize, uScale, uWheel, uJitter, uGlow, uAlpha, uDust;
  uniform vec3 uAccent, uLight, uLightCol;
  uniform vec2 uWF, uWR;
  attribute vec4 aChaos;
  attribute vec3 aField;
  attribute vec4 aInfo;
  varying vec3 vCol;
  varying float vA;
  vec3 hash3(float n) { return fract(sin(vec3(n, n + 1.31, n + 2.77)) * vec3(43758.5453, 22578.1459, 19642.349)); }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() {
    float seed = aInfo.x, type = aInfo.y, wheel = aInfo.z, delay = aInfo.w;
    vec3 tgt = position;
    if (wheel > 0.5) {
      vec2 c = wheel < 1.5 ? uWF : uWR;
      tgt.xy = c + rot(uWheel) * (tgt.xy - c);
    }
    if (type > 4.5) tgt += vec3(sin(uTime * .4 + seed * 30.), cos(uTime * .33 + seed * 21.), sin(uTime * .27 + seed * 17.)) * .35;
    vec3 chaos = aChaos.xyz + vec3(sin(uTime * .25 + seed * 40.), cos(uTime * .21 + seed * 33.), sin(uTime * .18 + seed * 25.)) * .5;
    float ang = aField.z + uTime * (.55 + fract(seed * 3.7) * .7);
    vec3 orb = vec3(cos(ang) * aChaos.w, 0., sin(ang) * aChaos.w);
    orb.yz = rot(aField.x) * orb.yz;
    orb.xy = rot(aField.y) * orb.xy;
    float m1 = smoothstep(0., 1., clamp((uMorph - delay * .5) / .5, 0., 1.));
    float m2 = smoothstep(0., 1., clamp((uMorph - 1. - delay * .55) / .45, 0., 1.));
    vec3 p = mix(mix(chaos, orb, m1), tgt, m2);
    float transit = m1 * (1. - m2);
    p += (hash3(seed * 97. + floor(uTime * 18.)) - .5) * uJitter * (.05 + transit * .12);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    float tsz = 1.;
    if (type > .5 && type < 1.5) tsz = 1.35;
    else if (type > 1.5 && type < 2.5) tsz = 1.6;
    else if (type > 4.5) tsz = .8;
    gl_PointSize = uSize * tsz * (1. + (1. - m2) * .45) * uScale / -mv.z;
    vec3 metal = vec3(.3, .31, .39);
    vec3 col = metal;
    if (type > 2.5 && type < 3.5) col = vec3(.75, .74, .86);
    else if (type > 3.5 && type < 4.5) col = vec3(.2, .2, .25);
    else if (type > .5 && type < 1.5) col = mix(metal * .9, uAccent * (wheel > .5 ? 1.7 : .8) * uGlow, uIgnite);
    else if (type > 1.5 && type < 2.5) col = mix(metal, vec3(2.6), uIgnite);
    else if (type > 4.5) col = vec3(.55, .48, .8) * uDust;
    col = mix(col, vec3(.79, .65, 1.) * 1.5, transit * .75);
    if (fract(seed * 13.7) > .965) col *= 1.8;
    vec3 wp = (modelMatrix * vec4(p, 1.)).xyz;
    vec3 d = wp - uLight;
    col += uLightCol * (1.3 / (1. + dot(d, d) * 1.1));
    vA = uAlpha * clamp(1.5 - (-mv.z) / 30., .2, 1.) * (type > 4.5 ? .45 : .8);
    vCol = col;
  }
`;
const FRAG = /* glsl */ `
  varying vec3 vCol;
  varying float vA;
  void main() {
    vec2 c = gl_PointCoord - .5;
    float a = exp(-dot(c, c) * 20.);
    if (a < .03) discard;
    gl_FragColor = vec4(vCol, a * vA);
  }
`;

/** Arco elettrico 3D: spezzata + punti luminosi sugli stessi vertici (spessore percepito). */
class Arc3D {
  constructor(parent, segs = 32) {
    this.n = segs + 1;
    this.pos = new Float32Array(this.n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.lineMat = new THREE.LineBasicMaterial({ color: 0xf4f4f6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.ptMat = new THREE.PointsMaterial({ color: 0x8b2cff, size: 0.16, map: dotTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.line = new THREE.Line(g, this.lineMat);
    this.pts = new THREE.Points(g, this.ptMat);
    this.line.frustumCulled = this.pts.frustumCulled = false;
    parent.add(this.line, this.pts);
    this.life = 0;
  }
  fire(a, b, jag) {
    const pts = [a.clone(), b.clone()];
    let list = pts, d = jag;
    const dir = new THREE.Vector3(), off = new THREE.Vector3();
    while (list.length < this.n) {
      const out = [list[0]];
      for (let i = 0; i < list.length - 1; i++) {
        dir.subVectors(list[i + 1], list[i]).normalize();
        off.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
        off.addScaledVector(dir, -off.dot(dir)).normalize().multiplyScalar((Math.random() - 0.5) * d);
        out.push(list[i].clone().lerp(list[i + 1], 0.5).add(off), list[i + 1]);
      }
      list = out;
      d *= 0.55;
    }
    for (let i = 0; i < this.n; i++) {
      const p = list[Math.min(i, list.length - 1)];
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
    }
    this.line.geometry.attributes.position.needsUpdate = true;
    this.line.geometry.computeBoundingSphere();
    this.life = 1;
  }
  tick(dt, strength) {
    this.life = Math.max(0, this.life - dt * 7);
    const o = this.life * strength * (0.6 + Math.random() * 0.4);
    this.lineMat.opacity = o;
    this.ptMat.opacity = o * 0.8;
  }
}

export const MODES = {
  eco: { glow: 0.75, arcs: 0.25, wheel: 2.2, jitter: 0, tunnel: 0, speed: 4, accent: '#C9A6FF', light: '#9d6bff', dust: 0.8, exposure: 0.95 },
  sport: { glow: 1.0, arcs: 1.1, wheel: 6, jitter: 0.25, tunnel: 0.55, speed: 14, accent: '#c9a6ff', light: '#f4f4f6', dust: 1, exposure: 1.05 },
  volt: { glow: 1.45, arcs: 4, wheel: 15, jitter: 1, tunnel: 1, speed: 34, accent: '#8B2CFF', light: '#8B2CFF', dust: 1.4, exposure: 1.2 },
};

export function createBikeScene(stage, { count = 20000, mobile = false, reduced = false } = {}) {
  const { scene, camera, renderer } = stage;
  const rig = new THREE.Group();
  scene.add(rig);
  scene.fog = null;

  // ---------- particelle
  const { tgt, info, glow } = sampleBike(count);
  const chaos = new Float32Array(count * 4);
  const field = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 4.5 + Math.pow(Math.random(), 0.7) * 9;
    const s = Math.sqrt(1 - u * u);
    chaos[i * 4] = Math.cos(a) * s * r * 1.3;
    chaos[i * 4 + 1] = u * r * 0.55;
    chaos[i * 4 + 2] = Math.sin(a) * s * r;
    const band = Math.floor(Math.random() * 7);
    chaos[i * 4 + 3] = 2.4 + band * 0.13 + (Math.random() - 0.5) * 0.08; // raggio dell'orbita
    field[i * 3] = band * 0.62 - 1.6 + (Math.random() - 0.5) * 0.05;     // inclinazione x
    field[i * 3 + 1] = band * 1.37 + (Math.random() - 0.5) * 0.05;       // inclinazione z
    field[i * 3 + 2] = Math.random() * Math.PI * 2;                       // fase
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(tgt, 3));
  geo.setAttribute('aChaos', new THREE.BufferAttribute(chaos, 4));
  geo.setAttribute('aField', new THREE.BufferAttribute(field, 3));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

  const U = {
    uTime: { value: 0 }, uMorph: { value: 0 }, uIgnite: { value: 0 }, uSize: { value: mobile ? 0.05 : 0.034 },
    uScale: { value: 1 }, uWheel: { value: 0 }, uJitter: { value: 0 }, uGlow: { value: 1 }, uDust: { value: 1 },
    uAccent: { value: new THREE.Color('#c9a6ff') }, uLight: { value: new THREE.Vector3(0, 1, 3) },
    uLightCol: { value: new THREE.Color('#8B2CFF') },
    uWF: { value: new THREE.Vector2(...WF) }, uWR: { value: new THREE.Vector2(...WR) },
  };
  const mkMat = (alpha) => new THREE.ShaderMaterial({
    uniforms: { ...U, uAlpha: { value: alpha } }, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mkMat(1));
  // riflesso sul pavimento bagnato: stessi attributi, ma una particella su due e niente pulviscolo (metà del costo)
  const reflGeo = new THREE.BufferGeometry();
  ['position', 'aChaos', 'aField', 'aInfo'].forEach((n) => reflGeo.setAttribute(n, geo.getAttribute(n)));
  const idx = [];
  for (let i = 0; i < count; i += 2) if (info[i * 4 + 1] < 4.5) idx.push(i);
  reflGeo.setIndex(idx);
  reflGeo.boundingSphere = geo.boundingSphere;
  const refl = new THREE.Points(reflGeo, mkMat(0.2));
  refl.scale.y = -1;
  refl.position.y = FLOOR_Y * 2;
  rig.add(points, refl);

  function resizeScale() {
    const v = new THREE.Vector2();
    renderer.getDrawingBufferSize(v);
    U.uScale.value = v.y / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  resizeScale();
  stage.onResize(resizeScale);

  // ---------- pavimento bagnato: alone ultravioletto sotto la moto
  const fc = document.createElement('canvas');
  fc.width = fc.height = 256;
  const fx = fc.getContext('2d');
  const gr = fx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(139,44,255,1)');
  gr.addColorStop(0.35, 'rgba(139,44,255,.35)');
  gr.addColorStop(1, 'rgba(139,44,255,0)');
  fx.fillStyle = gr;
  fx.fillRect(0, 0, 256, 256);
  // il pavimento si vede di taglio: anisotropia massima per non impastare l'alone in lontananza
  const floorTex = new THREE.CanvasTexture(fc);
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 6), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y + 0.005;
  rig.add(floor);

  // ---------- nucleo del campo: un bagliore al centro che pulsa, cresce con le orbite e diventa la batteria
  const cc = document.createElement('canvas');
  cc.width = cc.height = 128;
  const cx = cc.getContext('2d');
  const cg = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
  cg.addColorStop(0, 'rgba(244,244,246,1)');
  cg.addColorStop(0.12, 'rgba(201,166,255,.85)');
  cg.addColorStop(0.4, 'rgba(139,44,255,.25)');
  cg.addColorStop(1, 'rgba(139,44,255,0)');
  cx.fillStyle = cg;
  cx.fillRect(0, 0, 128, 128);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  core.position.set(0.2, 1.1 - LIFT, 0);
  rig.add(core);

  // ---------- frammenti 3D attratti dal campo (carbonio, celle, schede), con luci vere
  scene.add(new THREE.AmbientLight(0x7a70a8, 0.6));
  const key = new THREE.DirectionalLight(0xf4f4f6, 1.6);
  key.position.set(4, 7, 6);
  scene.add(key);
  const uvLight = new THREE.PointLight(0x8b2cff, 40, 0, 2);
  scene.add(uvLight);

  const shardTypes = [
    { geo: new THREE.BoxGeometry(0.62, 0.035, 0.34), mat: new THREE.MeshStandardMaterial({ color: 0x3a3c48, metalness: 0.45, roughness: 0.38 }), n: mobile ? 26 : 70 },
    { geo: new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10), mat: new THREE.MeshStandardMaterial({ color: 0x4a4458, metalness: 0.5, roughness: 0.35, emissive: 0x8b2cff, emissiveIntensity: 0.35 }), n: mobile ? 12 : 30 },
    { geo: new THREE.BoxGeometry(0.34, 0.025, 0.26), mat: new THREE.MeshStandardMaterial({ color: 0x2c3a34, metalness: 0.4, roughness: 0.5, emissive: 0xc9a6ff, emissiveIntensity: 0.12 }), n: mobile ? 10 : 26 },
  ];
  const shards = shardTypes.map(({ geo: g, mat, n }) => {
    const mesh = new THREE.InstancedMesh(g, mat, n);
    mesh.frustumCulled = false;
    const data = [];
    for (let i = 0; i < n; i++) {
      const j = Math.floor(Math.random() * count);
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = rand(4, 11), s = Math.sqrt(1 - u * u);
      data.push({
        chaos: new THREE.Vector3(Math.cos(a) * s * r * 1.3, u * r * 0.5, Math.sin(a) * s * r),
        orbitR: rand(2.2, 3.4), tiltX: rand(-1.2, 1.2), tiltZ: rand(0, Math.PI), phase: Math.random() * 6.28, speed: rand(0.4, 1),
        target: new THREE.Vector3(tgt[j * 3], tgt[j * 3 + 1], tgt[j * 3 + 2]),
        d1: Math.random(), d2: Math.random(), axis: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(),
        spin: rand(0.6, 2.4), scale: rand(0.6, 1.25),
      });
    }
    rig.add(mesh);
    return { mesh, data };
  });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _o = new THREE.Vector3();
  function updateShards(morph, t) {
    const visible = morph < 1.98;
    shards.forEach(({ mesh, data }) => {
      mesh.visible = visible;
      if (!visible) return;
      data.forEach((d, i) => {
        const m1 = smooth(clamp((morph - d.d1 * 0.5) / 0.5, 0, 1));
        const m2 = smooth(clamp((morph - 1 - d.d2 * 0.55) / 0.45, 0, 1));
        const ang = d.phase + t * d.speed;
        _o.set(Math.cos(ang) * d.orbitR, 0, Math.sin(ang) * d.orbitR);
        _o.applyAxisAngle(new THREE.Vector3(1, 0, 0), d.tiltX).applyAxisAngle(new THREE.Vector3(0, 0, 1), d.tiltZ);
        _p.copy(d.chaos).addScaledVector(new THREE.Vector3(Math.sin(t * 0.3 + i), Math.cos(t * 0.25 + i), 0), 0.4);
        _p.lerp(_o, m1).lerp(d.target, m2);
        _q.setFromAxisAngle(d.axis, t * d.spin * (1 - m2) + i);
        const sc = d.scale * (1 - smooth(remap(m2, 0.55, 1)));
        _s.set(sc, sc, sc);
        _m.compose(_p, _q, _s);
        mesh.setMatrixAt(i, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- archi elettrici 3D
  const arcs = Array.from({ length: mobile ? 4 : 7 }, () => new Arc3D(rig));
  const glowPt = (i) => new THREE.Vector3(tgt[i * 3], tgt[i * 3 + 1], tgt[i * 3 + 2]);
  const rndDir = () => new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
  function fireArc(arc, morph) {
    if (morph < 0.3) {
      const a = rndDir().multiplyScalar(rand(1, 4)), b = a.clone().add(rndDir().multiplyScalar(rand(2, 4)));
      arc.fire(a, b, 1.6);
    } else if (morph < 1.6) {
      arc.fire(rndDir().multiplyScalar(0.15), rndDir().multiplyScalar(rand(2.3, 3.2)), 1.2);
    } else if (glow.length > 2) {
      const a = glowPt(glow[Math.floor(Math.random() * glow.length)]);
      const b = Math.random() < 0.35
        ? new THREE.Vector3(a.x + rand(-0.8, 0.8), FLOOR_Y, a.z + rand(-0.6, 0.6))
        : glowPt(glow[Math.floor(Math.random() * glow.length)]);
      arc.fire(a, b, a.distanceTo(b) * 0.7 + 0.35);
    }
  }

  // ---------- tunnel: archi luminosi sul soffitto + scie di velocità
  const tunnel = new THREE.Group();
  rig.add(tunnel);
  const ringMats = [
    new THREE.MeshBasicMaterial({ color: 0xf4f4f6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: 0x8b2cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  ];
  const ringGeo = new THREE.TorusGeometry(8.5, 0.06, 4, 96, Math.PI * 1.16);
  const RINGS = 18, SPACING = 3.4, SPAN = RINGS * SPACING;
  const rings = [];
  for (let i = 0; i < RINGS; i++) {
    const m = new THREE.Mesh(ringGeo, ringMats[i % 3 === 0 ? 1 : 0]);
    m.rotation.y = Math.PI / 2;
    m.rotation.x = -Math.PI * 0.08;
    m.position.set(-SPAN + 12 + i * SPACING, FLOOR_Y, 0);
    tunnel.add(m);
    rings.push(m);
  }
  const NS = mobile ? 60 : 140;
  const streakPos = new Float32Array(NS * 6);
  const streakData = [];
  for (let i = 0; i < NS; i++) {
    const a = rand(0.05, Math.PI - 0.05), r = rand(4.5, 8.2), len = rand(1, 4);
    streakData.push({ y: FLOOR_Y + Math.sin(a) * r, z: Math.cos(a) * r, x: rand(-SPAN + 12, 12), len, v: rand(0.8, 1.4) });
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  const streakMat = new THREE.LineBasicMaterial({ color: 0xc9a6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const streaks = new THREE.LineSegments(streakGeo, streakMat);
  streaks.frustumCulled = false;
  tunnel.add(streaks);
  function updateTunnel(dt, amount, speed) {
    tunnel.visible = amount > 0.01;
    if (!tunnel.visible) return;
    const k = fit() * (S.view === 'modes' && camera.aspect >= 1 ? 1.4 : 1);
    tunnel.scale.set(1, k, k);
    const ro = S.view === 'modes' ? 0.45 : 1;
    ringMats[0].opacity = 0.75 * amount * ro;
    ringMats[1].opacity = 0.9 * amount * ro;
    streakMat.opacity = 0.6 * amount;
    rings.forEach((r) => {
      r.position.x += speed * dt;
      if (r.position.x > 12) r.position.x -= SPAN;
    });
    streakData.forEach((s, i) => {
      s.x += speed * s.v * 1.4 * dt;
      if (s.x > 12) s.x -= SPAN;
      streakPos.set([s.x, s.y, s.z, s.x - s.len * (0.4 + speed / 30), s.y, s.z], i * 6);
    });
    streakGeo.attributes.position.needsUpdate = true;
  }

  // ---------- camera
  const FIELD_PATH = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.5, 0.8, 15.5),
    new THREE.Vector3(6.5, 2.6, 10.5),
    new THREE.Vector3(6.8, 1.6, 5.2),
    new THREE.Vector3(1.2, 1.1, 7.6),
    new THREE.Vector3(-3.2, 0.9, 7.1),
    new THREE.Vector3(-6.4, 0.05, 4.2),
  ], false, 'centripetal');
  const LOOK_A = new THREE.Vector3(0, 0.1, 0), LOOK_B = new THREE.Vector3(0.9, -0.35, 0);

  const S = {
    view: 'field', fieldP: reduced ? 0.76 : 0, fieldTarget: reduced ? 0.76 : 0,
    rot: 0, rotVel: 0, wheelAngle: 0, shift: { x: 0, y: 0 }, time: 0, live: true,
    mode: { ...MODES.sport, accent: new THREE.Color(MODES.sport.accent), light: new THREE.Color(MODES.sport.light) },
  };

  function fit() { return clamp(1.62 / camera.aspect, 1, 2.45); }
  function applyShift(sx, sy) {
    S.shift.x += (sx - S.shift.x) * 0.08;
    S.shift.y += (sy - S.shift.y) * 0.08;
    const w = innerWidth, h = innerHeight;
    camera.setViewOffset(w, h, -S.shift.x * w, S.shift.y * h, w, h);
  }

  const tmpLook = new THREE.Vector3();
  let arcClock = 0;

  stage.onFrame((t, dt, pointer) => {
    if (!S.live) return;
    const time = reduced ? 4 : t;
    S.time = time;
    U.uTime.value = time;
    const portrait = camera.aspect < 1;
    let morph, ignite, wheelSpeed, tunnelAmt, tunnelSpeed, arcRate, jitter, glowK, dust, exposure;

    if (S.view === 'field') {
      S.fieldP += (S.fieldTarget - S.fieldP) * (reduced ? 1 : 0.12);
      const p = S.fieldP;
      morph = p < 0.36 ? remap(p, 0.04, 0.34) : 1 + remap(p, 0.38, 0.68);
      ignite = remap(p, 0.69, 0.79);
      wheelSpeed = reduced ? 0 : smooth(remap(p, 0.77, 0.92)) * 16;
      tunnelAmt = reduced ? 0 : smooth(remap(p, 0.8, 0.9));
      tunnelSpeed = 8 + 32 * remap(p, 0.82, 1);
      arcRate = reduced ? 0 : (p < 0.1 ? 1.5 : p < 0.66 ? 3 : 1.5 + 4 * ignite * (1 - remap(p, 0.82, 0.95)));
      jitter = reduced ? 0 : 0.6 * Math.sin(Math.PI * clamp(morph / 2, 0, 1)) + tunnelAmt * 0.3;
      glowK = 1 + tunnelAmt * 0.3;
      dust = 1;
      exposure = 1;
      U.uAccent.value.set('#a970ff');
      U.uLightCol.value.set('#8b2cff').lerp(new THREE.Color('#f4f4f6'), ignite * 0.4);
      // camera lungo il percorso
      const cp = FIELD_PATH.getPoint(smooth(clamp(p, 0, 1)));
      const k = fit();
      camera.position.copy(cp).multiplyScalar(k);
      camera.position.y = cp.y + (k - 1) * 0.6;
      if (!reduced) {
        camera.position.x += pointer.sx * 0.5;
        camera.position.y += pointer.sy * 0.3;
        if (tunnelAmt > 0) { camera.position.y += Math.sin(t * 41) * 0.012 * tunnelAmt; camera.position.z += Math.sin(t * 37) * 0.012 * tunnelAmt; }
      }
      tmpLook.copy(LOOK_A).lerp(LOOK_B, smooth(remap(p, 0.6, 1)));
      camera.lookAt(tmpLook);
      rig.rotation.y += (0 - rig.rotation.y) * 0.1;
      applyShift(portrait ? 0 : 0.13, portrait ? 0.14 : 0);
      // luce dinamica: orbita nel campo, poi scorre lungo la moto
      const lp = U.uLight.value;
      if (morph < 1.7) lp.set(Math.cos(time * 0.9) * 3.4, 0.6 + Math.sin(time * 1.3) * 0.8, Math.sin(time * 0.9) * 3.4);
      else lp.set(Math.sin(time * 0.8) * 3.2, 0.5 + Math.sin(time * 1.7) * 0.3, 1.6);
    } else {
      const M = S.mode;
      morph = 2; ignite = 1;
      wheelSpeed = reduced ? 0 : M.wheel;
      tunnelAmt = reduced ? 0 : M.tunnel;
      tunnelSpeed = M.speed;
      arcRate = reduced ? 0 : M.arcs;
      jitter = reduced ? 0 : M.jitter;
      glowK = M.glow;
      dust = M.dust;
      exposure = M.exposure;
      U.uAccent.value.copy(M.accent);
      U.uLightCol.value.copy(M.light);
      if (!reduced) {
        S.rot += S.rotVel;
        S.rotVel *= 0.93;
        S.rot += dt * 0.08 * (1 - Math.min(1, Math.abs(S.rotVel) * 20));
      }
      rig.rotation.y = S.rot;
      const k = fit();
      const km = k * (portrait ? 1 : 1.22);
      camera.position.set(-3.6 * km, 1.15 + (km - 1) * 0.5, 7.4 * km);
      if (!reduced) { camera.position.x += pointer.sx * 0.4; camera.position.y += pointer.sy * 0.25; }
      if (!reduced && M.jitter > 0.5) camera.position.y += Math.sin(t * 47) * 0.01;
      camera.lookAt(0.3, -0.25, 0);
      applyShift(portrait ? 0 : 0.21, portrait ? 0.24 : 0);
      U.uLight.value.set(Math.sin(time * 0.8) * 3.2, 0.6 + Math.sin(time * 1.7) * 0.3, 1.8);
    }

    U.uMorph.value = morph;
    U.uIgnite.value = ignite;
    S.wheelAngle += wheelSpeed * dt;
    U.uWheel.value = S.wheelAngle;
    U.uJitter.value = jitter;
    U.uGlow.value = glowK;
    U.uDust.value = dust;
    renderer.toneMappingExposure += (exposure - renderer.toneMappingExposure) * 0.1;
    uvLight.position.copy(U.uLight.value);
    uvLight.color.copy(U.uLightCol.value);
    floorMat.opacity = 0.08 + 0.32 * ignite * glowK;
    S.morph = morph;

    // nucleo: piccolo e instabile nella nuvola, pieno nel campo, poi si stringe dentro la batteria
    const fieldness = smooth(clamp(morph, 0, 1)) * (1 - smooth(remap(morph, 1.3, 1.9)));
    const pulse = reduced ? 1 : 0.85 + Math.sin(time * 9) * 0.08 + Math.random() * 0.07;
    core.material.opacity = (0.35 + 0.65 * fieldness) * (morph > 1.9 ? 0.55 * glowK : 1);
    core.scale.setScalar((0.9 + fieldness * 2.6) * pulse * (morph > 1.9 ? 0.9 : 1));
    updateShards(morph, time);
    updateTunnel(dt, tunnelAmt, tunnelSpeed);

    // archi: probabilità di scarica proporzionale al ritmo richiesto
    arcClock += dt;
    arcs.forEach((arc) => {
      if (arc.life <= 0.05 && arcRate > 0 && Math.random() < arcRate * dt * 1.6) fireArc(arc, morph);
      arc.tick(dt, arcRate > 0 ? 1 : 0);
    });
  });

  const anchors = [
    new THREE.Vector3(-2.0, 1.8 - LIFT, 0.36),
    new THREE.Vector3(0.2, 1.1 - LIFT, 0.36),
    new THREE.Vector3(WR[0], WR[1] + 0.7, 0.22),
  ];
  const _v = new THREE.Vector3();
  function project(i) {
    _v.copy(anchors[i]);
    rig.updateMatrixWorld();
    _v.applyMatrix4(rig.matrixWorld);
    const facing = _v.clone().sub(camera.position);
    _v.project(camera);
    return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, ok: _v.z < 1, dist: facing.length() };
  }

  function setMode(name, instant = false) {
    const m = MODES[name];
    if (!m) return;
    const target = { ...m };
    const M = S.mode;
    const dur = instant || reduced ? 0 : 1.1;
    gsap.to(M, { glow: target.glow, arcs: target.arcs, wheel: target.wheel, jitter: target.jitter, tunnel: target.tunnel, speed: target.speed, dust: target.dust, exposure: target.exposure, duration: dur, ease: 'power3.out', overwrite: true });
    const ca = new THREE.Color(target.accent), cl = new THREE.Color(target.light);
    gsap.to(M.accent, { r: ca.r, g: ca.g, b: ca.b, duration: dur, ease: 'power2.out', overwrite: true });
    gsap.to(M.light, { r: cl.r, g: cl.g, b: cl.b, duration: dur, ease: 'power2.out', overwrite: true });
    // scarica di benvenuto della nuova modalità
    if (!reduced) arcs.forEach((a) => { if (Math.random() < 0.7) fireArc(a, 2); });
  }

  return { S, U, setMode, project, count, dragBy: (dx) => { S.rotVel += dx; } };
}
