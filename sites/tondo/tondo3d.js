// TONDO — modelli 3D procedurali e palco WebGL.
// Tutto è costruito in codice: la poltrona è un tubo imbottito piegato una volta sola (TubeGeometry lungo un
// percorso fatto di rette e archi), più seduta, gambe dietro e cerniera. Divano e pouf sono rotoli e ciambelle.
// Il materiale è piatto a tre toni (luce, tinta, ombra) con bordi netti: deve sembrare grafica, non un render.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

THREE.ColorManagement.enabled = false; // i colori sono quelli del CSS, senza conversioni
export { THREE };
const V3 = THREE.Vector3;
const FOV = 22;
const TAN = Math.tan((FOV / 2) * Math.PI / 180);

// uniform condivise da tutti i materiali: passata "ombra piena" e direzione della luce
export const G = {
  uFlat: { value: 0 },
  uFlatCol: { value: new THREE.Color('#10248c') },
  uL: { value: new V3(-0.42, 0.72, 0.55).normalize() },
};

// ———————————————————————————— colori ————————————————————————————
export const THEMES = {
  blu: { c: '#1c43de', lite: '#5b7dff', deep: '#10248c', pale: '#dfe6ff' },
  rosso: { c: '#d4351c', lite: '#ff6a4f', deep: '#8c1c0b', pale: '#ffe1da' },
  verde: { c: '#0b7a48', lite: '#2fb878', deep: '#064a2b', pale: '#d5f1e2' },
};
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
/** Terne luce/tinta/ombra per ogni famiglia di materiale, dato il tema. */
export function tonesFor(name) {
  const t = THEMES[name];
  return {
    body: [mix(t.lite, '#ffffff', 0.3), t.lite, mix(t.lite, t.deep, 0.42), t.deep],
    seat: [mix(t.lite, '#ffffff', 0.62), mix(t.lite, '#ffffff', 0.34), t.lite, t.deep],
    dark: [mix(t.lite, t.deep, 0.45), mix(t.lite, t.deep, 0.62), t.deep, t.deep],
    wad: ['#ffffff', '#ffffff', t.pale, t.deep],
    foam: [mix(t.lite, '#ffffff', 0.72), mix(t.lite, '#ffffff', 0.5), mix(t.lite, '#ffffff', 0.18), t.deep],
    steel: [t.c, t.deep, mix(t.deep, '#000000', 0.25), t.deep],
    white: ['#ffffff', '#ffffff', t.pale, t.deep],
  };
}

// ———————————————————————————— materiale piatto a tre toni ————————————————————————————
const VERT = /* glsl */`
uniform float uPuff, uBall, uRad, uEdge;
uniform vec3 uCen;
varying vec3 vN;
varying vec3 vP;
void main() {
  vec3 dir = normalize(position - uCen + vec3(0.0, 1e-4, 0.0));
  // uBall = 1: ogni punto finisce su una sfera (la "palla"); 0: la forma vera. uPuff gonfia lungo la normale.
  vec3 p = mix(position + normal * (uPuff + uEdge), uCen + dir * (uRad + uEdge), uBall);
  vec3 n = normalize(mix(normal, dir, uBall));
  vN = normalize(mat3(modelMatrix) * n);
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */`
uniform vec3 uA, uB, uC, uA2, uB2, uC2, uL, uFlatCol, uO;
uniform float uWipe, uFlat, uHull;
uniform vec2 uH;
varying vec3 vN;
varying vec3 vP;
void main() {
  if (uFlat > 0.5) { gl_FragColor = vec4(uFlatCol, 1.0); return; }
  if (uHull > 0.5) { gl_FragColor = vec4(uO, 1.0); return; }
  float d = dot(normalize(vN), uL);
  float aa = fwidth(d) * 1.2 + 1e-4;
  float t0 = smoothstep(0.02 - aa, 0.02 + aa, d);
  float t1 = smoothstep(0.8 - aa, 0.8 + aa, d);
  // il colore nuovo cola dall'alto con un bordo ondulato
  float y = (vP.y - uH.x) / (uH.y - uH.x);
  float thr = 1.1 - 1.25 * uWipe + 0.035 * sin(vP.x * 17.0 + vP.z * 11.0);
  float k = smoothstep(thr - 0.006, thr + 0.006, y);
  vec3 a = mix(uA, uA2, k), b = mix(uB, uB2, k), c = mix(uC, uC2, k);
  gl_FragColor = vec4(mix(mix(c, b, t0), a, t1), 1.0);
}`;
export function toon(tones, { center = [0, 0.39, 0], radius = 0.4, h = [0, 0.78], edge = 0.0075 } = {}) {
  const c = (v) => new THREE.Color(v);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uO: { value: c(tones[3] || tones[2]) }, uEdge: { value: 0 }, uHull: { value: 0 },
      uA: { value: c(tones[0]) }, uB: { value: c(tones[1]) }, uC: { value: c(tones[2]) },
      uA2: { value: c(tones[0]) }, uB2: { value: c(tones[1]) }, uC2: { value: c(tones[2]) },
      uWipe: { value: 0 }, uPuff: { value: 0 }, uBall: { value: 0 },
      uCen: { value: new V3(...center) }, uRad: { value: radius }, uH: { value: new THREE.Vector2(...h) },
      uFlat: G.uFlat, uFlatCol: G.uFlatCol, uL: G.uL,
    },
    vertexShader: VERT, fragmentShader: FRAG,
  });
  // contorno: lo stesso oggetto gonfiato di poco e disegnato solo da dietro, in tinta scura
  if (edge) {
    m.userData.hull = new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, uEdge: { value: edge }, uHull: { value: 1 } },
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide,
    });
  }
  return m;
}
/** Imposta subito i tre toni (senza colata). */
export function setTones(mat, tones) {
  const u = mat.uniforms;
  u.uA.value.set(tones[0]); u.uB.value.set(tones[1]); u.uC.value.set(tones[2]);
  u.uA2.value.set(tones[0]); u.uB2.value.set(tones[1]); u.uC2.value.set(tones[2]);
  u.uO.value.set(tones[3] || tones[2]);
  u.uWipe.value = 0;
}
/** Prepara la colata verso nuovi toni: poi si anima uWipe 0 → 1 e si chiama setTones. */
export function aimTones(mat, tones) {
  const u = mat.uniforms;
  u.uA2.value.set(tones[0]); u.uB2.value.set(tones[1]); u.uC2.value.set(tones[2]);
}

// ———————————————————————————— geometrie ————————————————————————————
const R = 0.155;            // raggio del tubo imbottito
const X = 0.325, ZF = 0.27, HH = 0.625, RB = 0.22, ZC = ZF - RB;
const L1 = HH - RB, L2 = Math.PI / 2 * RB, L3 = Math.PI * X, LT = L1 * 2 + L2 * 2 + L3;

/** Il tratto della poltrona: gamba, curva, ferro di cavallo dietro la schiena, curva, gamba. */
class ChairPath extends THREE.Curve {
  getPoint(t, target = new V3()) {
    let s = Math.min(1, Math.max(0, t)) * LT;
    if (s <= L1) return target.set(-X, s, ZF);
    s -= L1;
    if (s <= L2) { const a = s / RB; return target.set(-X, HH - RB + RB * Math.sin(a), ZC + RB * Math.cos(a)); }
    s -= L2;
    if (s <= L3) { const b = s / X; return target.set(-X * Math.cos(b), HH, ZC - X * Math.sin(b)); }
    s -= L3;
    if (s <= L2) { const a = Math.PI / 2 - s / RB; return target.set(X, HH - RB + RB * Math.sin(a), ZC + RB * Math.cos(a)); }
    s -= L2;
    return target.set(X, Math.max(0, L1 - s), ZF);
  }
}
/** La cerniera: corre sulla pelle del tubo, sul lato esterno. */
class SeamPath extends THREE.Curve {
  constructor(base) { super(); this.base = base; this.c = new V3(0, 0.2, 0.02); }
  getPoint(t, target = new V3()) {
    const p = this.base.getPoint(t, target);
    const tan = this.base.getTangent(Math.min(0.999, Math.max(0.001, t)));
    const d = p.clone().sub(this.c);
    d.addScaledVector(tan, -d.dot(tan)).normalize();
    return p.addScaledVector(d, R + 0.003);
  }
}
const clean = (g) => { g.deleteAttribute('uv'); return g; };
/** Scatola arrotondata (superellissoide): un cuscino. */
function cushion(hx, hy, hz, x, y, z) {
  let g = clean(new THREE.SphereGeometry(1, 36, 24));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.5);
    p.setXYZ(i, f(p.getX(i)) * hx, f(p.getY(i)) * hy, f(p.getZ(i)) * hz);
  }
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  g.translate(x, y, z);
  return g;
}
const capsuleX = (r, len, x, y, z) => clean(new THREE.CapsuleGeometry(r, len, 10, 22)).rotateZ(Math.PI / 2).translate(x, y, z);
const capsuleZ = (r, len, x, y, z) => clean(new THREE.CapsuleGeometry(r, len, 10, 22)).rotateX(Math.PI / 2).translate(x, y, z);

let GEO = null;
const path = new ChairPath();
function geos() {
  if (GEO) return GEO;
  const SEG = 150, RAD = 24;
  const tube = clean(new THREE.TubeGeometry(path, SEG, R, RAD, false));
  const foot = (x) => clean(new THREE.CircleGeometry(R, RAD)).rotateX(Math.PI / 2).translate(x, 0, ZF);
  const arc = mergeGeometries([tube, foot(-X), foot(X)]);
  const lx = X * Math.SQRT1_2, lz = ZC - X * Math.SQRT1_2, lr = R * 0.9;
  const leg = (x) => mergeGeometries([
    clean(new THREE.CylinderGeometry(lr, lr, 0.6, RAD, 1, true)).translate(x, 0.3, lz),
    clean(new THREE.CircleGeometry(lr, RAD)).rotateX(Math.PI / 2).translate(x, 0, lz),
  ]);
  const legs = mergeGeometries([leg(-lx), leg(lx)]);
  const seat = cushion(0.245, 0.125, 0.3, 0, 0.3, 0.1);
  const seam = clean(new THREE.TubeGeometry(new SeamPath(path), 120, 0.0065, 6, false));

  // pouf: ciambella schiacciata, centro pieno, bottone e pieghe (così si vede che rotola)
  const tor = clean(new THREE.TorusGeometry(0.2, 0.17, 22, 56)).rotateX(Math.PI / 2);
  const fill = clean(new THREE.SphereGeometry(0.2, 28, 16)).scale(1, 0.5, 1).translate(0, 0.03, 0);
  const pouf = mergeGeometries([tor, fill]).scale(1, 1.1, 1).translate(0, 0.187, 0);
  const pleats = [];
  for (let i = 0; i < 12; i++) {
    pleats.push(clean(new THREE.TorusGeometry(0.173, 0.006, 6, 30)).translate(0.2, 0, 0).rotateY((i / 12) * Math.PI * 2));
  }
  pleats.push(clean(new THREE.SphereGeometry(0.055, 18, 12)).scale(1, 0.55, 1).translate(0, 0.115, 0));
  const poufDark = mergeGeometries(pleats).scale(1, 1.1, 1).translate(0, 0.187, 0);

  // divano: base morbida, tre rotoli per la schiena, due per le braccia
  const sofa = mergeGeometries([
    cushion(0.74, 0.17, 0.36, 0, 0.17, 0.06),
    capsuleX(0.1, 1.28, 0, 0.4, -0.3), capsuleX(0.1, 1.28, 0, 0.535, -0.35), capsuleX(0.1, 1.28, 0, 0.66, -0.31),
    capsuleZ(0.13, 0.48, -0.76, 0.42, 0.0), capsuleZ(0.13, 0.48, 0.76, 0.42, 0.0),
  ]);
  const ring = (x) => clean(new THREE.TorusGeometry(0.133, 0.006, 6, 30)).translate(x, 0.42, 0.0);
  const sofaDark = mergeGeometries([ring(-0.76), ring(0.76)]);

  GEO = { arc, legs, seat, seam, pouf, poufDark, sofa, sofaDark, SEG, RAD };
  return GEO;
}
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m); o.frustumCulled = false;
  if (m.userData && m.userData.hull) { const h = new THREE.Mesh(g, m.userData.hull); h.frustumCulled = false; o.add(h); }
  return o;
};

/** Poltrona. mats: { body, dark } (materiali toon). L'origine è a terra, al centro. */
export function makeChair(mats) {
  const g = geos(), root = new THREE.Group();
  const arc = mesh(g.arc, mats.body), legs = mesh(g.legs, mats.body), seat = mesh(g.seat, mats.seat || mats.body), seam = mesh(g.seam, mats.dark);
  root.add(arc, legs, seat, seam);
  return { root, arc, legs, seat, seam, mats, width: 0.96, height: 0.78, center: 0.39 };
}
export function makePouf(mats) {
  const g = geos(), root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group();
  body.add(mesh(g.pouf, mats.body), mesh(g.poufDark, mats.dark));
  body.position.y = -0.187; // il centro della ciambella sta nell'origine di spin: può rotolare
  spin.add(body); tilt.add(spin); root.add(tilt);
  return { root, tilt, spin, mats, width: 0.74, height: 0.374, center: 0.187 };
}
export function makeSofa(mats) {
  const g = geos(), root = new THREE.Group();
  root.add(mesh(g.sofa, mats.body), mesh(g.sofaDark, mats.dark));
  return { root, mats, width: 1.78, height: 0.76, center: 0.38 };
}

/** Poltrona "sbucciata": quattro guaine concentriche sullo stesso tratto, ognuna si ritira lungo il tubo. */
export function makePeel(mats) {
  const g = geos(), root = new THREE.Group();
  const radii = [R, R * 0.86, R * 0.66, R * 0.2];
  const keys = ['body', 'wad', 'foam', 'steel'];
  const shells = radii.map((r, i) => {
    const geo = i === 0 ? clean(new THREE.TubeGeometry(path, g.SEG, r, g.RAD, false)) : clean(new THREE.TubeGeometry(path, g.SEG, r, i === 3 ? 12 : g.RAD, false));
    const rad = i === 3 ? 12 : g.RAD;
    const m = mesh(geo, mats[keys[i]]);
    const cap = mesh(clean(new THREE.CircleGeometry(r, rad)), mats[keys[i]]);
    cap.visible = false;
    root.add(m, cap);
    return { m, cap, geo, rad };
  });
  const footR = mesh(clean(new THREE.CircleGeometry(R, g.RAD)).rotateX(Math.PI / 2).translate(X, 0, ZF), mats.body);
  const legs = mesh(g.legs, mats.body), seat = mesh(g.seat, mats.seat || mats.body);
  root.add(footR, legs, seat);
  const tan = new V3(), pos = new V3();
  /** Ritira la guaina i fino alla frazione t del tratto (0 = intera). */
  function set(i, t) {
    const s = shells[i], seg = Math.round(Math.min(0.98, Math.max(0, t)) * g.SEG);
    s.geo.setDrawRange(seg * s.rad * 6, Infinity);
    s.cap.visible = seg > 0;
    if (seg > 0) {
      path.getPointAt(seg / g.SEG, pos); path.getTangentAt(Math.min(0.999, seg / g.SEG), tan);
      s.cap.position.copy(pos);
      s.cap.lookAt(pos.clone().sub(tan));
    }
  }
  return { root, set, seat, legs, mats, width: 0.96, height: 0.78, center: 0.39 };
}

/** Foglio delle misure: griglia a terra e quattro quote che si disegnano (scala lungo il proprio asse). */
export function makePlan() {
  const root = new THREE.Group();
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pts = [];
  const GX = 1.2, GZ = 0.8, ST = 0.2;
  for (let x = -GX; x <= GX + 1e-6; x += ST) pts.push(x, 0, -GZ, x, 0, GZ);
  for (let z = -GZ; z <= GZ + 1e-6; z += ST / 1) pts.push(-GX, 0, z, GX, 0, z);
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 }));
  grid.frustumCulled = false;
  root.add(grid);
  const TH = 0.011;
  const bar = (len, axis) => {
    const g = new THREE.Group();
    const b = (sx, sy, sz, x = 0, y = 0, z = 0) => { const m = mesh(new THREE.BoxGeometry(sx, sy, sz), white); m.position.set(x, y, z); g.add(m); };
    if (axis === 'x') { b(len, TH, TH); b(TH, TH, 0.09, -len / 2); b(TH, TH, 0.09, len / 2); }
    if (axis === 'z') { b(TH, TH, len); b(0.09, TH, TH, 0, 0, -len / 2); b(0.09, TH, TH, 0, 0, len / 2); }
    if (axis === 'y') { b(TH, len, TH); b(0.09, TH, TH, 0, -len / 2); b(0.09, TH, TH, 0, len / 2); }
    return g;
  };
  const dims = [
    { g: bar(0.96, 'x'), axis: 'x', at: [0, 0.006, 0.66], label: [0, 0.006, 0.8] },
    { g: bar(0.855, 'z'), axis: 'z', at: [0.72, 0.006, -0.0025], label: [0.88, 0.006, 0] },
    { g: bar(0.78, 'y'), axis: 'y', at: [-0.68, 0.39, -0.43], label: [-0.82, 0.42, -0.43] },
    { g: bar(0.43, 'y'), axis: 'y', at: [0.68, 0.215, 0.5], label: [0.82, 0.24, 0.5] },
  ];
  dims.forEach((d) => { d.g.position.set(...d.at); d.label = new V3(...d.label); root.add(d.g); });
  /** Disegna la quota i fino a k (0..1). */
  function draw(i, k) {
    const d = dims[i];
    d.g.visible = k > 0.002;
    d.g.scale.set(d.axis === 'x' ? k : 1, d.axis === 'y' ? k : 1, d.axis === 'z' ? k : 1);
  }
  return { root, dims, draw, grid };
}

// ———————————————————————————— palco ————————————————————————————
/**
 * Un solo renderer e una sola tela, che il sito sposta nel DOM da una scena all'altra (tra due livelli di testo).
 * Ogni "attore" può avere un'ombra piena: 'wall' (sagoma spostata sullo schermo) o 'floor' (proiettata a terra).
 */
export function createStage(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const st = { renderer, scene, camera, actors: [], dirty: true, W: 1, H: 1, cx: 0, cy: 0 };
  const P = new THREE.Matrix4(), saved = [], tmpC = new THREE.Color();

  st.resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w === st.W && h === st.H) return;
    st.W = w; st.H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    st.dirty = true;
  };
  st.add = (obj, shadow = null) => { const a = { obj, shadow }; obj.visible = false; scene.add(obj); st.actors.push(a); return a; };
  st.hideAll = () => { for (const a of st.actors) a.obj.visible = false; };

  /** Camera: az/el in radianti attorno a target, u = pixel per unità al piano del target, (cx, cy) = dove cade il target sullo schermo. */
  st.cam = ({ az = 0, el = 0, u = 400, target = null, cx = st.W / 2, cy = st.H / 2 }) => {
    const d = st.H / (2 * u * TAN), ce = Math.cos(el);
    const tx = target ? target.x : 0, ty = target ? target.y : 0, tz = target ? target.z : 0;
    camera.position.set(tx + d * Math.sin(az) * ce, ty + d * Math.sin(el), tz + d * Math.cos(az) * ce);
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld();
    st.cx = cx; st.cy = cy;
    camera.setViewOffset(st.W, st.H, st.W / 2 - cx, st.H / 2 - cy, st.W, st.H);
  };
  /** Punto mondo → pixel della tela. */
  st.project = (v, out = {}) => {
    const p = v.clone().project(camera);
    out.x = (p.x * 0.5 + 0.5) * st.W; out.y = (-p.y * 0.5 + 0.5) * st.H; out.z = p.z;
    return out;
  };

  function scissor(clip) {
    if (!clip) { renderer.setScissorTest(false); return; }
    const x = Math.max(0, clip.x), y = Math.max(0, clip.y);
    const w = Math.max(0, Math.min(st.W, clip.x + clip.w) - x), h = Math.max(0, Math.min(st.H, clip.y + clip.h) - y);
    renderer.setScissor(x, st.H - y - h, w, h);
    renderer.setScissorTest(true);
  }
  st.render = () => {
    st.dirty = false;
    scene.updateMatrixWorld(true);
    renderer.setScissorTest(false);
    renderer.clear();
    const vis = st.actors.map((a) => a.obj.visible);
    let any = false;
    // 1. ombre piene, un attore alla volta
    for (let i = 0; i < st.actors.length; i++) {
      const a = st.actors[i], s = a.shadow;
      if (!vis[i] || !s || s.off) continue;
      any = true;
      st.actors.forEach((b, k) => { b.obj.visible = k === i; });
      G.uFlat.value = 1;
      G.uFlatCol.value.copy(tmpC.set(s.color));
      scissor(s.clip);
      if (s.mode === 'floor') {
        const l = s.l || [0.5, -1, 0.3], fy = a.obj.position.y + (s.fy || 0), kx = -l[0] / l[1], kz = -l[2] / l[1];
        P.set(1, kx, 0, -fy * kx, 0, 0, 0, fy + 0.002, 0, kz, 1, -fy * kz, 0, 0, 0, 1);
        saved.length = 0;
        a.obj.traverse((m) => { if (m.isMesh) { saved.push(m, m.matrixWorld.clone()); m.matrixWorld.premultiply(P); } });
        renderer.render(scene, camera);
        for (let k = 0; k < saved.length; k += 2) saved[k].matrixWorld.copy(saved[k + 1]);
      } else {
        camera.setViewOffset(st.W, st.H, st.W / 2 - st.cx - (s.dx || 0), st.H / 2 - st.cy - (s.dy || 0), st.W, st.H);
        renderer.render(scene, camera);
        camera.setViewOffset(st.W, st.H, st.W / 2 - st.cx, st.H / 2 - st.cy, st.W, st.H);
      }
    }
    // 2. gli oggetti
    st.actors.forEach((b, k) => { b.obj.visible = vis[k]; });
    G.uFlat.value = 0;
    renderer.setScissorTest(false);
    if (any) renderer.clearDepth();
    renderer.render(scene, camera);
  };
  st.resize();
  return st;
}
