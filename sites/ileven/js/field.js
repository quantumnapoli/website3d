// Ileven — il campo: un unico sistema di particelle (una sola draw call) che lo scroll
// trasforma da caos a segno, da segno a database, repliche, reticolo… fino al wordmark.
// Caricato in differita da main.js: la pagina è leggibile prima che il 3D sia pronto.
import * as THREE from 'three';
import * as S from './shapes.js';

const VERT = /* glsl */`
attribute vec3 aTo;
attribute float aCF;
attribute float aCT;
attribute vec4 aRnd;
attribute vec2 aMark;
uniform float uMorph, uTime, uSize, uPR, uScatter, uMotion, uPulse, uChaos, uFade;
uniform vec3 uPtr; uniform float uPtrR, uPtrF;
uniform vec3 uHi; uniform float uHiR;
uniform vec3 uCool, uWarm, uAlert;
uniform float uVel, uPull, uTwin, uFail, uPromo, uSwap;
uniform float uGate, uGateZ, uGateX, uGateA;
varying vec3 vCol;
varying float vA;
void main() {
  float d = aRnd.y * 0.42;
  float m = smoothstep(d, d + 0.58, uMorph);
  vec3 p = mix(position, aTo, m);
  float fly = sin(m * 3.14159265);
  p += (aRnd.xyz - 0.5) * fly * uScatter;
  float t = uTime * uMotion;
  p += vec3(sin(p.y * 1.7 + t * 0.6 + aRnd.x * 6.28), sin(p.z * 1.3 + t * 0.5 + aRnd.y * 6.28), sin(p.x * 1.5 + t * 0.7 + aRnd.z * 6.28)) * (0.018 + uChaos * 0.22) * (0.4 + uMotion * 0.6);
  vec2 dv = p.xy - uPtr.xy;
  float dl = length(dv);
  float f = (1.0 - smoothstep(0.0, uPtrR, dl)) * uPtrF;
  p.xy += dv / (dl + 1e-3) * f * (0.45 + aRnd.w * 0.55);
  p.z += f * 0.5;
  float c = mix(aCF, aCT, m);

  // inerzia dello scroll: a velocità alta le particelle restano indietro e il campo si "allunga"
  p.y += uVel * (aRnd.w - 0.2) * 0.55;
  p.z += abs(uVel) * (aRnd.z - 0.5) * 0.6;

  // pozzo gravitazionale (tieni premuto nella hero): orbite attorno al puntatore, poi onda d'urto al rilascio
  float gr = 0.08 + aRnd.x * aRnd.x * 1.15;
  float gan = aRnd.y * 6.2831853 + uTime * (0.5 + 1.1 / (gr + 0.25));
  vec3 gt = vec3(uPtr.xy + vec2(cos(gan), sin(gan)) * gr, (aRnd.z - 0.5) * 0.35);
  float gw = uPull >= 0.0 ? smoothstep(0.0, 1.0, clamp(uPull * 1.6 - aRnd.w * 0.6, 0.0, 1.0)) : uPull * 1.4;
  p = mix(p, gt, gw);
  float core = max(uPull, 0.0) * (1.0 - smoothstep(0.0, 0.9, length(p.xy - uPtr.xy)));

  // repliche: flusso dal primario alla replica, e la simulazione di failover
  float arc = step(0.5, c) * uTwin;
  float stack = (1.0 - step(0.5, c)) * step(-0.5, c) * uTwin;
  float prim = stack * step(p.x, 0.0), repl = stack * step(0.0, p.x);
  float fp = prim * uFail, fl = arc * uFail, pr = repl * uPromo;
  p.y -= fp * (0.3 + aRnd.y * 1.5);
  p.x += (aRnd.x - 0.5) * fp * 1.3;
  p.z += (aRnd.z - 0.5) * fp * 1.8;
  float dir = mix(1.0, -1.0, uSwap);
  float flow = smoothstep(0.86, 1.0, fract(p.x * 0.32 * dir - uTime * 0.55 * uMotion)) * arc * (1.0 - uFail);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);

  // varco: tra un capitolo e l'altro le particelle si radunano nel marchio ileven (i due "1" inclinati, aMark),
  // che arriva da lontano e lascia passare la camera nello spazio tra l'uno e l'altro. Coordinate di vista.
  float vg = 0.0;
  if (uGate > 0.001) {
    vg = smoothstep(0.0, 1.0, clamp(uGate * 1.7 - aRnd.w * 0.7, 0.0, 1.0));
    // il dato scorre lungo i due "1": un leggero respiro nella direzione dell'asta (30° dalla verticale)
    vec2 g = aMark + vec2(0.5, 0.866) * sin(uTime * 0.9 * uMotion + aRnd.y * 6.2831853) * 0.03;
    float gz = -mix(26.0, 0.9, pow(uGateZ, 0.6)) + (aRnd.x - 0.5) * 0.3;
    // da lontano il marchio sta più in basso, così le bandierine dei due "1" si vedono già sotto il taglio della sezione
    float gl = pow(1.0 - uGateZ, 1.5);
    mv.xyz = mix(mv.xyz, vec3(g.x + uGateX * (1.0 - uGateZ), g.y - 2.2 * gl, gz), vg);
  }
  gl_Position = projectionMatrix * mv;
  vec3 wp = (modelMatrix * vec4(p, 1.0)).xyz;
  float band = fract(dot(wp, vec3(0.16, 0.27, 0.0)) - uTime * 0.11 * uMotion + aRnd.x * 0.03);
  float pulse = smoothstep(0.955, 1.0, band) * uPulse;
  float hi = (1.0 - smoothstep(0.0, uHiR, distance(p, uHi))) * step(0.001, uHiR);
  vec3 col = mix(uCool, uWarm, clamp(max(c, pr), 0.0, 1.0));
  col = mix(col, uAlert, fp);
  col = mix(col, uWarm, vg * 0.55);
  vCol = col * (1.0 + pulse * 0.85 + hi * 1.1 + flow * 1.2 + pr * 0.35 + core * 1.4);
  float dim = mix(0.22, 1.0, smoothstep(-1.0, 0.0, c));
  vA = dim * (0.62 + 0.38 * aRnd.z) * uFade * (1.0 + clamp(c, 0.0, 1.0) * 0.35) * (1.0 - fp * 0.5) * (1.0 - fl * 0.85) * (1.0 + abs(uVel) * 0.25);
  // nel varco: più luce da lontano, dissolvenza quando le barre sfiorano la camera
  float dz = -mv.z;
  vA *= mix(1.0, smoothstep(0.9, 3.6, dz) * (1.0 + clamp((dz - 8.0) / 12.0, 0.0, 1.0) * 0.8) * uGateA, vg);
  gl_PointSize = uSize * (0.55 + aRnd.w * 0.9) * (1.0 + pulse * 0.7 + hi * 0.6 + flow * 0.5 + pr * 0.3 + core * 0.6) * uPR * (10.0 / max(dz, 1.6))
    * mix(1.0, 1.0 + clamp((dz - 6.0) / 10.0, 0.0, 1.4), vg);
}`;

const FRAG = /* glsl */`
varying vec3 vCol;
varying float vA;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(q));
  gl_FragColor = vec4(vCol, a * a * vA);
}`;

// Inquadrature per forma: posizione del gruppo, rotazione, scala, oscillazione, camera.
// m = variante mobile (schermo verticale, testo sopra e sotto).
const VIEWS = [
  { name: 'chaos', x: 0.6, y: 0, rx: 0, ry: 0, sc: 1, sway: 0.25, cz: 11, chaos: 1, m: { x: 0, y: 0.6, sc: 0.75 } },
  { name: 'mark', x: 2.55, y: -0.05, rx: 0, ry: -0.32, sc: 1, sway: 0.1, cz: 10, m: { x: 0, y: 1.98, sc: 0.4, ry: -0.2 } },
  { name: 'data', x: 2.45, y: 0.55, rx: 0.42, ry: 0, sc: 0.86, sway: 0.7, cz: 10, m: { x: 0, y: 0.42, sc: 0.54 } },
  { name: 'twins', x: 2.4, y: 0.55, rx: 0.3, ry: -0.2, sc: 0.79, sway: 0.35, cz: 10, m: { x: 0, y: 0.55, sc: 0.5 } },
  { name: 'lattice', x: 2.45, y: 0.55, rx: 0.5, ry: 0.6, sc: 0.84, sway: 0.6, cz: 10, m: { x: 0, y: 0.55, sc: 0.6 } },
  { name: 'layers', x: 2.4, y: 0.55, rx: 0.55, ry: 0.62, sc: 0.84, sway: 0.3, cz: 10, m: { x: 0, y: 0.55, sc: 0.6 } },
  { name: 'shield', x: 2.45, y: 0.55, rx: 0.2, ry: 0, sc: 0.86, sway: 0.9, cz: 10, m: { x: 0, y: 0.55, sc: 0.6 } },
  { name: 'network', x: 2.4, y: 0.55, rx: 0.12, ry: -0.35, sc: 0.82, sway: 0.35, cz: 10, m: { x: 0, y: 0.55, sc: 0.5, ry: -0.2 } },
  { name: 'hubsApart', x: 0.9, y: -0.15, rx: -0.18, ry: 0, sc: 0.95, sway: 0.18, cz: 10.5, m: { x: 0, y: -0.4, sc: 0.55 } },
  { name: 'hubsLinked', x: 0.9, y: -0.15, rx: -0.18, ry: 0, sc: 0.95, sway: 0.18, cz: 10, m: { x: 0, y: -0.4, sc: 0.55 } },
  { name: 'path', x: 0, y: -0.75, rx: 0.16, ry: 0, sc: 1, sway: 0, cz: 9.5, m: { x: 0, y: 0.95, sc: 0.62 } },
  { name: 'constellation', x: 0, y: 0, rx: 0, ry: 0, sc: 1, sway: 0, cz: 10, m: { x: 0, y: 0, sc: 1 } },
  { name: 'wordmark', x: 0, y: 1.45, rx: 0, ry: 0, sc: 0.8, sway: 0.06, cz: 10, m: { x: 0, y: 1.75, sc: 0.4 } },
];
export const SHAPE_COUNT = VIEWS.length;

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

export async function createField({ canvas, state, mobile, reduced, logoUrl, tier }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const dprMax = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  let dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 10);

  // quante particelle: dipende dal dispositivo, poi si adatta agli fps misurati
  const N = mobile ? 15000 : tier === 'high' ? 46000 : 30000;

  const img = new Image();
  img.src = logoUrl;
  await img.decode();
  const logo = S.sampleLogo(img);

  const R = S.rng(2005);
  const gens = [
    () => S.chaos(N, R), () => S.mark(N, R, logo), () => S.data(N, R), () => S.twins(N, R),
    () => S.lattice(N, R), () => S.layers(N, R), () => S.shield(N, R), () => S.network(N, R),
    () => S.hubsApart(N, R), () => S.hubsLinked(N, R), () => S.path(N, R),
    () => S.constellation(N, R, [[-3, 1.5, 0], [3, 1.5, 0], [-3, -1.5, 0], [3, -1.5, 0]]),
    () => S.wordmark(N, R, logo),
  ];
  // le prime due subito (intro), le altre in differita per non bloccare il thread principale
  const shapes = new Array(gens.length);
  shapes[0] = gens[0]();
  shapes[1] = gens[1]();
  const ensure = (k) => { if (!shapes[k]) shapes[k] = gens[k](); return shapes[k]; };
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 30));
  let lazyK = 2;
  const buildNext = () => { if (lazyK < gens.length) { ensure(lazyK++); idle(buildNext); } };
  idle(buildNext);

  const geo = new THREE.BufferGeometry();
  const aFrom = new Float32Array(N * 3), aTo = new Float32Array(N * 3);
  const aCF = new Float32Array(N), aCT = new Float32Array(N), aRnd = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) aRnd[i] = R();
  geo.setAttribute('position', new THREE.BufferAttribute(aFrom, 3));
  geo.setAttribute('aTo', new THREE.BufferAttribute(aTo, 3));
  geo.setAttribute('aCF', new THREE.BufferAttribute(aCF, 1));
  geo.setAttribute('aCT', new THREE.BufferAttribute(aCT, 1));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 4));
  // il marchio del varco: ogni particella ha il suo posto nei due "1", centrati sullo spazio tra l'uno e l'altro
  const aMark = new Float32Array(N * 2), RM = S.rng(1111), msc = 3.8 / 134;
  for (let i = 0; i < N; i++) { const [x, y] = S.markPoint(RM); aMark[i * 2] = (x - 62.7) * msc; aMark[i * 2 + 1] = -(y - 67) * msc; }
  geo.setAttribute('aMark', new THREE.BufferAttribute(aMark, 2));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

  const uniforms = {
    uMorph: { value: 0 }, uTime: { value: 0 }, uSize: { value: mobile ? 3.2 : 3.2 }, uPR: { value: dpr },
    uScatter: { value: 1.4 }, uMotion: { value: reduced ? 0 : 1 }, uPulse: { value: reduced ? 0 : 1 },
    uChaos: { value: 0 }, uFade: { value: 0 },
    uPtr: { value: new THREE.Vector3(99, 99, 0) }, uPtrR: { value: 0.9 }, uPtrF: { value: 0 },
    uHi: { value: new THREE.Vector3() }, uHiR: { value: 0 },
    uCool: { value: new THREE.Color('#c7d5e8') }, uWarm: { value: new THREE.Color('#ff7a36') }, uAlert: { value: new THREE.Color('#ff3d2e') },
    uVel: { value: 0 }, uPull: { value: 0 }, uTwin: { value: 0 }, uFail: { value: 0 }, uPromo: { value: 0 }, uSwap: { value: 0 },
    uGate: { value: 0 }, uGateZ: { value: 0 }, uGateX: { value: mobile ? 0 : 4.4 }, uGateA: { value: mobile ? 0.32 : 1 },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  let seg = -1;
  function setSegment(k) {
    if (k === seg) return;
    seg = k;
    const a = ensure(k), b = ensure(Math.min(k + 1, shapes.length - 1));
    aFrom.set(a.p); aTo.set(b.p); aCF.set(a.c); aCT.set(b.c);
    for (const n of ['position', 'aTo', 'aCF', 'aCT']) geo.attributes[n].needsUpdate = true;
  }

  // costellazione agganciata alle card HTML dei partner
  function setConstellation(nodes, center) {
    shapes[11] = S.constellation(N, S.rng(11), nodes, center);
    if (seg === 10 || seg === 11) { const k = seg; seg = -1; setSegment(k); }
  }

  // metà dell'altezza visibile sul piano z=0 (unità mondo)
  const halfH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;

  // ingombro di ogni forma sullo schermo (pulviscolo escluso), con la rotazione della sua inquadratura e
  // l'oscillazione massima: serve a farla stare in un riquadro dello schermo senza mai finire sotto il testo
  const ext = [];
  const eul = new THREE.Euler(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
  function extent(k, rx, ry, sway) {
    if (ext[k]) return ext[k];
    const s = ensure(k);
    const xs = [], ys = [];
    let sx = 0, sy = 0, n = 0;
    const rots = sway ? [ry - sway, ry, ry + sway] : [ry];
    for (const a of rots) {
      m4.makeRotationFromEuler(eul.set(rx, a, 0));
      // passo 7, non 6: in alcune forme il pulviscolo occupa esattamente un indice su sei
      for (let i = 0; i < N; i += 7) {
        if (s.c[i] < -0.5) continue;
        v3.set(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]).applyMatrix4(m4);
        const g = 10 / Math.max(4, 10 - v3.z); // prospettiva: ciò che è più vicino appare più grande
        xs.push(v3.x * g); ys.push(v3.y * g); sx += v3.x * g; sy += v3.y * g; n++;
      }
    }
    if (!n) return { cx: 0, cy: 0, hx: 3, hy: 3 };
    const cx = sx / n, cy = sy / n;
    const q = (arr, c) => { const d = arr.map((v) => Math.abs(v - c)).sort((a, b) => a - b); return d[Math.floor(d.length * 0.985)] || 3; };
    return (ext[k] = { cx, cy, hx: q(xs, cx) * 1.06, hy: q(ys, cy) * 1.06 });
  }

  function view(k) {
    const v = VIEWS[k];
    const o = mobile ? { ...v, ...v.m } : v;
    const r = { x: o.x, y: o.y, rx: o.rx ?? v.rx, ry: o.ry ?? v.ry, sc: o.sc, sway: v.sway, cz: v.cz, chaos: v.chaos || 0 };
    if (v.name === 'path') r.x = lerp(8, -8, state.pathP) * r.sc;
    if (v.name === 'constellation') { r.x = 0; r.y = state.constY; r.cz = 10; }
    if (v.name === 'mark') {
      // schermi bassi (telefoni piccoli): il segno si riduce e sale, per non coprire il titolo
      // su telefoni bassi non c'è spazio sopra il testo: il segno sta dietro il titolo, più tenue (vedi main.js)
      if (mobile && state.markY != null) { r.y = state.markY; r.sc = 0.52; }
      // uscita dalla hero: la camera entra tra le due barre
      // anche alla fine del prologo la camera è tra le due barre (state.pro), poi arretra
      // sosta nella hero (state.markTurn 0..1): il segno ruota verso chi guarda e si avvicina un poco
      const mt = ease(state.markTurn || 0);
      r.ry = lerp(r.ry, 0, mt * 0.9);
      r.cz = lerp(r.cz, r.cz - (mobile ? 0.6 : 1.1), mt);
      const h = ease(Math.max(state.hero, state.pro || 0));
      r.cz = lerp(r.cz, mobile ? 3.4 : 3.2, h);
      r.x = lerp(r.x, mobile ? 0 : 0.6, h);
      r.ry = lerp(r.ry, 0, h);
    }
    // riquadro libero indicato da main.js (px): la forma ci sta dentro, senza mai finire sotto il testo.
    // fit.mix (0..1) miscela tra la posizione propria e il riquadro; fit.flat mette la forma di fronte, ferma
    // (serve al prologo: il segno di particelle si sovrappone esattamente a quello del video)
    const fit = state.fit;
    if (fit && fit.ks.includes(k)) {
      const mix = fit.mix ?? 1;
      const rx0 = r.rx, ry0 = r.ry;
      if (fit.flat) { r.rx = 0; r.ry = 0; }
      const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * r.cz;
      const ppw = innerHeight / 2 / th;
      const E = extent(k, r.rx, r.ry, fit.flat ? 0 : Math.min(0.5, r.sway * 0.6));
      const fsc = Math.min(r.sc * (fit.grow || 1), fit.w / 2 / (E.hx * ppw), fit.h / 2 / (E.hy * ppw));
      const wx = ((fit.x / innerWidth) * 2 - 1) * th * (innerWidth / innerHeight);
      const wy = -((fit.y / innerHeight) * 2 - 1) * th;
      r.x = lerp(r.x, wx - E.cx * fsc, mix); r.y = lerp(r.y, wy - E.cy * fsc, mix); r.sc = lerp(r.sc, fsc, mix);
      if (fit.flat) { r.rx = lerp(rx0, 0, mix); r.ry = lerp(ry0, 0, mix); }
    }
    return r;
  }

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, active: 0, target: 0 };
  const onPtr = (e) => {
    ptr.x = (e.clientX / innerWidth) * 2 - 1;
    ptr.y = -(e.clientY / innerHeight) * 2 + 1;
    ptr.target = 1;
  };
  window.addEventListener('pointermove', onPtr, { passive: true });
  window.addEventListener('pointerdown', onPtr, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.target = 0; });
  window.addEventListener('touchend', () => { ptr.target = 0; }, { passive: true });

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // qualità adattiva: se i frame superano il budget riduce prima la densità di pixel, poi le particelle
  let acc = 0, frames = 0, drawN = N;
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 1.2) return;
    const ms = (acc / frames) * 1000;
    acc = 0; frames = 0;
    if (ms > (mobile ? 30 : 19)) {
      if (dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); uniforms.uPR.value = dpr; resize(); }
      else if (drawN > N * 0.45) { drawN = Math.floor(drawN * 0.8); geo.setDrawRange(0, drawN); }
    } else if (ms < 13 && dpr < dprMax) {
      dpr = Math.min(dprMax, dpr + 0.25); renderer.setPixelRatio(dpr); uniforms.uPR.value = dpr; resize();
    }
  }

  let active = true, running = !document.hidden;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });

  const clock = new THREE.Clock();
  const cur = { x: 0, y: 0, rx: 0, ry: 0, sc: 1, cz: 11 };
  let first = true;
  const center = new THREE.Vector3();

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (!active) return;
    adapt(dt);

    const s = Math.max(0, Math.min(state.s, SHAPE_COUNT - 1 - 1e-4));
    const k = Math.floor(s), f = s - k;
    setSegment(k);
    uniforms.uMorph.value = f;
    uniforms.uTime.value = t;

    const A = view(k), B = view(Math.min(k + 1, SHAPE_COUNT - 1));
    const e = ease(Math.min(1, Math.max(0, (f - 0.1) / 0.8)));
    const tx = lerp(A.x, B.x, e), ty = lerp(A.y, B.y, e);
    const trx = lerp(A.rx, B.rx, e), tryy = lerp(A.ry, B.ry, e);
    const tsc = lerp(A.sc, B.sc, e), tcz = lerp(A.cz, B.cz, e), sway = lerp(A.sway, B.sway, e);
    uniforms.uChaos.value = lerp(A.chaos, B.chaos, f) + (reduced ? 0 : (state.ignite || 0) * 0.55);
    uniforms.uPulse.value = reduced ? 0 : 1 + (state.ignite || 0) * 2.4 + (state.markTurn || 0) * 0.6;

    // segno frontale e fermo (prologo): niente oscillazione né parallasse del puntatore, e nessun ritardo
    const calm = state.fit && state.fit.flat ? (state.fit.mix ?? 1) : 0;
    // inseguimento morbido: la camera non scatta mai, nemmeno con salti di scroll
    const kk = first || calm >= 1 ? 1 : 1 - Math.exp(-dt * 6);
    first = false;
    cur.x += (tx - cur.x) * kk; cur.y += (ty - cur.y) * kk;
    cur.rx += (trx - cur.rx) * kk; cur.ry += (tryy - cur.ry) * kk;
    cur.sc += (tsc - cur.sc) * kk; cur.cz += (tcz - cur.cz) * kk;

    ptr.sx += (ptr.x - ptr.sx) * 0.06; ptr.sy += (ptr.y - ptr.sy) * 0.06;
    ptr.active += (ptr.target - ptr.active) * 0.05;

    const motion = reduced ? 0 : 1 - calm;
    group.position.set(cur.x, cur.y, 0);
    group.rotation.set(cur.rx + ptr.sy * 0.12 * motion, cur.ry + Math.sin(t * 0.16) * sway * motion + ptr.sx * 0.22 * motion, 0);
    group.scale.setScalar(cur.sc);
    camera.position.set(ptr.sx * 0.35 * motion, ptr.sy * 0.22 * motion, cur.cz);
    camera.lookAt(0, 0, 0);
    // dissolvenza dello scatter: in transizione le particelle "volano" un poco
    uniforms.uScatter.value = mobile ? 1.0 : 1.4;

    // puntatore nello spazio locale del gruppo: le particelle si scostano al passaggio
    group.updateMatrixWorld();
    ray.setFromCamera({ x: ptr.x, y: ptr.y }, camera);
    if (ray.ray.intersectPlane(plane, hit)) {
      group.worldToLocal(hit);
      uniforms.uPtr.value.copy(hit);
    }
    uniforms.uPtrF.value = ptr.active * (mobile ? 0.26 : 0.34) * (reduced ? 0.4 : 1) / cur.sc * (1 - Math.min(1, Math.abs(state.pull || 0)));
    // velocità di scroll (già smorzata da main.js), gravità, failover: valori scritti da main.js nello stato
    uniforms.uVel.value = reduced ? 0 : (state.vel || 0);
    uniforms.uPull.value = state.pull || 0;
    uniforms.uTwin.value = Math.max(0, 1 - Math.abs(state.s - 3) * 2.5);
    uniforms.uFail.value = state.fail || 0;
    uniforms.uPromo.value = state.promo || 0;
    uniforms.uSwap.value = state.swap || 0;
    uniforms.uGate.value = reduced ? 0 : (state.gate || 0);
    uniforms.uGateZ.value = state.gateZ || 0;
    if (!mobile && state.gate > 0) uniforms.uGateX.value = state.gateX;
    // il varco aperto dal puntatore: stretto, quanto basta a vedere che il campo reagisce (prima era quasi il doppio)
    uniforms.uPtrR.value = 0.52 / cur.sc;

    // evidenziazione di un nodo (hover su un partner)
    const hiT = state.hi >= 0 ? (state.hiR || 0.75) : 0;
    uniforms.uHiR.value += (hiT - uniforms.uHiR.value) * 0.12;
    if (state.hi >= 0 && state.hiPos) uniforms.uHi.value.set(state.hiPos[0], state.hiPos[1], 0);

    uniforms.uFade.value += ((state.visible ?? 1) - uniforms.uFade.value) * 0.06;
    renderer.render(scene, camera);
  }
  window.gsap.ticker.add(frame);

  // proiezione dei poli dell'ecosistema sullo schermo (per le etichette HTML)
  const tmp = new THREE.Vector3();
  function project(local) {
    tmp.set(local[0], local[1], local[2]);
    points.localToWorld(tmp);
    tmp.project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * innerWidth, y: (-tmp.y * 0.5 + 0.5) * innerHeight, z: tmp.z };
  }
  // dallo schermo (px) al piano z=0 del mondo, con la camera a riposo (z=10, nessun puntatore)
  function screenToWorld(px, py) {
    const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 10;
    return [((px / innerWidth) * 2 - 1) * hh * (innerWidth / innerHeight), -((py / innerHeight) * 2 - 1) * hh, 0];
  }

  // tre punti veri del segno (particelle, non pulviscolo) per i richiami della hero: cima della barra destra,
  // piede della barra sinistra, fianco esterno della barra sinistra a metà altezza
  let anchors = null;
  function markAnchors() {
    if (anchors) return anchors;
    const { p, c } = shapes[1];
    let top = -1e9, bot = 1e9, side = 1e9, iT = 0, iB = 0, iS = 0;
    for (let i = 0; i < N; i++) {
      if (c[i] < 0 || Math.abs(p[i * 3 + 2]) > 0.3) continue;
      const x = p[i * 3], y = p[i * 3 + 1], d = 0.3 * x + y;
      if (d > top) { top = d; iT = i; }
      if (d < bot) { bot = d; iB = i; }
      if (Math.abs(y) < 0.4 && x < side) { side = x; iS = i; }
    }
    const pt = (i) => [p[i * 3], p[i * 3 + 1], 0];
    return (anchors = [pt(iT), pt(iB), pt(iS)]);
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.add('no-webgl'); });
  window.addEventListener('pagehide', () => { geo.dispose(); mat.dispose(); renderer.dispose(); });

  return {
    hubs: S.HUBS,
    project, screenToWorld, setConstellation, halfH, markAnchors,
    setActive: (v) => { active = !!v; if (active) clock.getDelta(); },
    rev: THREE.REVISION,
    get count() { return drawN; },
    get dpr() { return dpr; },
  };
}
