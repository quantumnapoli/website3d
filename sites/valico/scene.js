// VALICO — la scena: un solo renderer e una sola tela.
// Livelli: fondo pieno disegnato da uno shader (con il fronte di curve di livello che porta il colore del modello
// successivo), pavimento invisibile che riceve solo ombra, ombra di contatto, riflesso tenue e una "rosa altimetrica"
// disegnata; il nome del valico in lettere 3D estruse (contorni veri del font, ExtrudeGeometry) che escono dal
// pavimento; la bici procedurale. RoomEnvironment + PMREM, ACES, ombre morbide. Si disegna solo quando serve.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBike, QUALITY } from './bikes.js';

const gsap = window.gsap;
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const FOV = 24;
const TAN = Math.tan((FOV / 2) * Math.PI / 180);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const LIGHT = new V3(-0.5, 1, 0.55).normalize();
const FLOOR = new THREE.Plane(new V3(0, 1, 0), 0);
const STRETCH = 1.32;                                            // lettere allungate in altezza: più condensate, più monumentali

/* ───────── fondo: colore pieno + fronte topografico ───────── */
const BG_V = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BG_F = /* glsl */`
uniform vec3 uA; uniform vec3 uB; uniform vec3 uLineA; uniform vec3 uLineB;
uniform float uP; uniform float uDir; uniform float uClip; uniform vec2 uRes; uniform float uFaint;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float iso(float v, float k, float w){ float f = abs(fract(v * k) - 0.5) * 2.0; float fw = fwidth(v * k) * 2.0; return 1.0 - smoothstep(w, w + fw * 1.5, 1.0 - f); }
void main(){
  if (gl_FragCoord.y < uClip) discard;
  float asp = uRes.x / uRes.y;
  vec2 q = vec2(vUv.x * asp, vUv.y);
  // campo del terreno: curve di livello leggere sul fondo
  float t = fbm(q * 1.35 + 3.0);
  // fronte che attraversa lo schermo: ondulato, nel verso del cambio
  float x = uDir > 0.0 ? 1.0 - vUv.x : vUv.x;
  float wav = (fbm(vec2(vUv.y * 2.2, 1.7)) - 0.5) * 0.34;
  float d = x + wav - (uP * 1.6 - 0.3);             // < 0: già passato (colore nuovo)
  vec3 col = d < 0.0 ? uB : uA;
  // fascia del fronte: curve di livello del colore nuovo che avanzano sul vecchio
  float band = smoothstep(0.32, 0.0, d) * step(0.0, d);
  float lines = iso(d + t * 0.05, 22.0, 0.08);
  col = mix(col, uB, lines * band * step(0.001, uP) * step(uP, 0.999));
  // dietro il fronte, poche linee del vecchio colore che si spengono
  float back = smoothstep(-0.16, 0.0, d) * step(d, 0.0);
  col = mix(col, uA, iso(d + t * 0.05, 22.0, 0.06) * back * step(0.001, uP) * step(uP, 0.999));
  // curve di livello di fondo, appena visibili
  vec3 lc = d < 0.0 ? uLineB : uLineA;
  col = mix(col, lc, iso(t, 7.0, 0.018) * uFaint);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/* ───────── rosa altimetrica disegnata a terra (canvas 2D → texture) ───────── */
function roseTexture() {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  // curve di livello concentriche, deformate come un rilievo
  const N = (a, k) => Math.sin(a * 3 + k * 1.7) * 0.05 + Math.sin(a * 5 - k) * 0.03 + Math.sin(a * 2 + k * 3.1) * 0.04;
  for (let k = 1; k <= 9; k++) {
    const r0 = (k / 9.6) * S * 0.48;
    g.lineWidth = k % 3 === 0 ? 3.2 : 1.6;
    g.globalAlpha = k % 3 === 0 ? 0.9 : 0.6;
    g.beginPath();
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * TAU, r = r0 * (1 + N(a, k) * (k / 9));
      if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
  }
  // tacche dell'altimetro sull'anello esterno e croce
  g.globalAlpha = 0.9;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU, r1 = S * 0.47, r0 = r1 - (i % 9 === 0 ? 34 : 14);
    g.lineWidth = i % 9 === 0 ? 3.4 : 1.6;
    g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
  }
  g.lineWidth = 1.6; g.globalAlpha = 0.55;
  g.beginPath(); g.moveTo(-S * 0.5, 0); g.lineTo(S * 0.5, 0); g.moveTo(0, -S * 0.5); g.lineTo(0, S * 0.5); g.stroke();
  // stella a quattro punte al centro (la "rosa")
  g.globalAlpha = 0.85; g.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) {
    g.save(); g.rotate((i * Math.PI) / 2);
    g.beginPath(); g.moveTo(0, -S * 0.2); g.lineTo(S * 0.022, -S * 0.022); g.lineTo(0, 0); g.closePath(); g.fill();
    g.globalAlpha = 0.35; g.beginPath(); g.moveTo(0, -S * 0.2); g.lineTo(-S * 0.022, -S * 0.022); g.lineTo(0, 0); g.closePath(); g.fill();
    g.globalAlpha = 0.85; g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function blobTexture() {
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}

/* ───────── lettere 3D dai contorni del font ───────── */
let FONT = null;
export async function loadFont(url) {
  const r = await fetch(url);
  FONT = await r.json();
  return FONT;
}
const glyphCache = {};
function glyphGeo(ch, depth) {
  const key = ch + depth;
  if (glyphCache[key]) return glyphCache[key];
  const gl = FONT.g[ch];
  const path = new THREE.ShapePath();
  for (const c of gl.p) {
    if (c[0] === 'm') path.moveTo(c[1], c[2]);
    else if (c[0] === 'l') path.lineTo(c[1], c[2]);
    else if (c[0] === 'q') path.quadraticCurveTo(c[1], c[2], c[3], c[4]);
    else if (c[0] === 'c') path.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  const shapes = path.toShapes(false);            // contorni TrueType: esterni orari
  const u = 1 / FONT.cap;                                         // unità: altezza delle maiuscole = 1
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: depth / u, curveSegments: QUALITY.lite ? 4 : 7, bevelEnabled: true, bevelThickness: 8, bevelSize: 3.5, bevelSegments: 2 });
  geo.scale(u, u, u);
  geo.translate(-(gl.a * u) / 2, 0, -depth);
  geo.computeVertexNormals();
  return (glyphCache[key] = { geo, adv: gl.a * u });
}

/** Nome del valico: ogni lettera è una mesh (perno al piede) su un arco che abbraccia la bici. */
function buildWord(model, mats) {
  const group = new THREE.Group();
  const letters = [];
  const depth = 0.3, track = -0.015;
  let w = 0;
  const gs = [...model.nome].map((ch) => { const g = glyphGeo(ch, depth); w += g.adv + track; return g; });
  w -= track;
  let x = -w / 2;
  gs.forEach((g) => {
    const m = new THREE.Mesh(g.geo, mats);
    m.receiveShadow = true;
    const holder = new THREE.Group();
    holder.add(m);
    holder.userData.x = x + g.adv / 2;
    letters.push(holder);
    group.add(holder);
    x += g.adv + track;
  });
  return { group, letters, width: w };
}

/* ───────── miniature: render offscreen con tone mapping e sRGB fatti a mano ───────── */
const POST_F = /* glsl */`
uniform sampler2D tMap; varying vec2 vUv;
vec3 RRTAndODTFit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 color){
  const mat3 i = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 o = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  color *= 1.05 / 0.6; color = i * color; color = RRTAndODTFit(color); color = o * color; return clamp(color, 0.0, 1.0); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){ vec4 t = texture2D(tMap, vUv); vec3 c = t.a > 0.0 ? t.rgb / t.a : vec3(0.0); gl_FragColor = vec4(srgb(aces(c)), t.a); }`;

export function createScene(canvas, { mobile = false } = {}) {
  QUALITY.lite = mobile;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.01; key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xffffff, 0.9);
  scene.add(key, key.target, rim, rim.target);

  // fondo
  const bgU = {
    uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uLineA: { value: new THREE.Color() }, uLineB: { value: new THREE.Color() },
    uP: { value: 0 }, uDir: { value: 1 }, uClip: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) }, uFaint: { value: 0.3 },
  };
  const bgMat = new THREE.ShaderMaterial({ uniforms: bgU, vertexShader: BG_V, fragmentShader: BG_F, depthTest: false, depthWrite: false, toneMapped: false });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // pavimento: solo ombra
  const shadowMat = new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.32, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), shadowMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = -5;
  scene.add(floor);
  const roseMat = new THREE.MeshBasicMaterial({ map: roseTexture(), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const rose = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), roseMat);
  rose.rotation.x = -Math.PI / 2; rose.position.y = 0.0005; rose.renderOrder = -6;
  scene.add(rose);
  const blobTex = blobTexture();
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, color: 0x000000 });
  // riflesso: la bici specchiata sotto il pavimento, disegnata in un buffer e stesa a terra con dissolvenza
  const reflRT = new THREE.WebGLRenderTarget(4, 4, { samples: mobile ? 0 : 2 });
  const reflMat = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: reflRT.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uK: { value: mobile ? 0 : 0.16 }, uC: { value: new V3() } },
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform sampler2D tMap; uniform vec2 uRes; uniform float uK; uniform vec3 uC; varying vec3 vW;
      void main(){ vec4 t = texture2D(tMap, gl_FragCoord.xy / uRes); float d = length((vW.xz - uC.xz) * vec2(0.55, 1.6));
        float a = t.a * uK * exp(-d * d * 1.6); gl_FragColor = vec4(t.rgb, a); }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), reflMat);
  refl.rotation.x = -Math.PI / 2; refl.position.y = 0.001; refl.renderOrder = -4;
  scene.add(refl);

  // materiali delle lettere: faccia e fianco, tagliati dal pavimento (escono dal terreno)
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, clippingPlanes: [FLOOR], envMapIntensity: 0.5 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.7, metalness: 0, clippingPlanes: [FLOOR], envMapIntensity: 0.4 });
  const wordMats = [faceMat, sideMat];

  const st = { renderer, scene, camera, W: 1, H: 1, dirty: true, animating: 0, bikes: {}, words: {}, cur: null, view: {}, frames: 0 };

  /* ── bici e parole, create una volta e tenute in cache ── */
  st.bike = (m) => {
    if (st.bikes[m.id]) return st.bikes[m.id];
    const b = createBike(m);
    const holder = new THREE.Group();          // spostamenti e rotazioni della scena
    holder.add(b.root);
    // ombre di contatto: due macchie sotto le gomme e una lunga sotto la bici
    const mk = (x, sx, sz, o) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMat.clone()); p.material.opacity = o; p.rotation.x = -Math.PI / 2; p.position.set(x, 0.002, 0); p.scale.set(sx, sz, 1); p.renderOrder = -3; b.root.add(p); return p; };
    b.blobs = [mk(b.G.AX_R.x, 0.36, 0.14, 0.6), mk(b.G.AX_F.x, 0.36, 0.14, 0.6), mk(0, b.length * 0.9, 0.5, 0.22)];
    holder.visible = false;
    scene.add(holder);
    b.holder = holder;
    b.yaw = 0; b.x = 0; b.drag = 0;
    st.bikes[m.id] = b;
    return b;
  };
  st.word = (m) => {
    if (st.words[m.id]) return st.words[m.id];
    const mats = wordMats.map((x) => x.clone());
    mats[0].color.set(m.word); mats[1].color.set(m.side);
    const w = buildWord(m, mats);
    w.mats = mats;
    w.group.visible = false;
    scene.add(w.group);
    w.rise = w.letters.map(() => 0);
    st.words[m.id] = w;
    return w;
  };

  /** Inquadratura: az/el in radianti attorno al bersaglio, u = pixel per metro sul piano del bersaglio, (cx, cy) = dove cade sullo schermo. */
  const target = new V3(0, 0.5, 0);
  st.cam = ({ az = 0, el = 0.1, u = 400, cx = st.W / 2, cy = st.H / 2, ty = 0.5 }) => {
    const d = st.H / (2 * u * TAN), ce = Math.cos(el);
    target.set(0, ty, 0);
    camera.position.set(d * Math.sin(az) * ce, ty + d * Math.sin(el), d * Math.cos(az) * ce);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.setViewOffset(st.W, st.H, st.W / 2 - cx, st.H / 2 - cy, st.W, st.H);
    st.view = { d, u, cx, cy };
  };

  /** Dispone le lettere: larghezza calcolata sullo spazio visibile al piano delle lettere. */
  st.layoutWord = (w, { z = -0.95, widthPx, capPx = 1e9, maxCap = 1.45, minCap = 0.42, arc = 0.55 }) => {
    const d = st.view.d || 5;
    const k = (d - z) / d;                                          // fattore prospettico alla profondità z
    const worldW = (widthPx / st.view.u) * k;
    const capMax = Math.min(maxCap, ((capPx / st.view.u) * k) / STRETCH);
    const cap = clamp(worldW / w.width, minCap, Math.max(minCap, capMax));
    w.cap = cap;
    w.letters.forEach((l) => {
      const x = l.userData.x * cap;
      const k = x / ((w.width * cap) / 2 || 1);
      l.position.set(x, 0, z + arc * k * k);
      l.rotation.set(0, -Math.atan(arc * 2 * k / ((w.width * cap) / 2)) * 0.9, 0);
      l.scale.set(cap, cap * STRETCH, cap);
      l.userData.base = l.position.clone();
    });
  };
  /** Ogni lettera ha un valore 0..1: 0 = sotto il pavimento ruotata, 1 = in piedi; s = verso di uscita. */
  st.setRise = (w, i, v, s = 1) => {
    const l = w.letters[i], b = l.userData.base;
    w.rise[i] = v;
    const m = l.children[0];
    const t = 1 - v;
    m.rotation.x = s > 0 ? -t * 1.25 : t * 1.1;
    m.position.y = -t * 1.05;
    m.position.z = t * 0.25;
    l.visible = v > 0.001;
    if (!b) return;
  };

  st.setColors = (m) => {
    shadowMat.color.set(m.dark); roseMat.color.set(m.line);
    blobMat.color.set(m.dark);
    for (const id in st.bikes) st.bikes[id].blobs.forEach((b) => b.material.color.set(m.dark));
  };

  /* ── luce che segue la bici: riquadro d'ombra stretto ── */
  const box = new THREE.Box3(), cen = new V3(), tmp = new V3();
  function fitLight() {
    box.makeEmpty();
    for (const id in st.bikes) { const b = st.bikes[id]; if (b.holder.visible) box.expandByObject(b.root); }
    if (box.isEmpty()) return;
    box.getCenter(cen);
    const r = Math.max(0.5, box.getSize(tmp).length() * 0.55);
    key.target.position.copy(cen); key.position.copy(cen).addScaledVector(LIGHT, r * 4);
    const sc = key.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = r * 0.5; sc.far = r * 8;
    sc.updateProjectionMatrix();
    rim.target.position.copy(cen); rim.position.copy(cen).add(tmp.set(0.8, 0.5, -1).multiplyScalar(r * 4));
  }

  st.resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w === st.W && h === st.H) return false;
    st.W = w; st.H = h;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    bgU.uRes.value.set(w * dpr, h * dpr);
    const rw = Math.round(w * dpr * 0.5), rh = Math.round(h * dpr * 0.5);
    reflRT.setSize(rw, rh);
    reflMat.uniforms.uRes.value.set(w * dpr, h * dpr);
    st.dirty = true;
    return true;
  };

  /** Altezza in px (dal basso, in pixel del buffer) sotto la quale il fondo non si disegna: lascia vedere il pannello scuro. */
  st.setClip = (cssPxFromTop) => {
    const dpr = renderer.getPixelRatio();
    bgU.uClip.value = cssPxFromTop >= st.H ? -1 : (st.H - cssPxFromTop) * dpr;
  };

  const mirrorM = new THREE.Matrix4().makeScale(1, -1, 1);
  st.render = () => {
    st.dirty = false;
    st.frames++;
    fitLight();
    scene.updateMatrixWorld(true);
    // riflesso: solo la bici (e le lettere) capovolte, in un buffer a metà risoluzione
    if (reflMat.uniforms.uK.value > 0.001 && refl.visible) {
      const vis = [bg.visible, floor.visible, rose.visible, refl.visible];
      bg.visible = floor.visible = rose.visible = refl.visible = false;
      const saved = [];
      scene.traverse((o) => { if (o.isMesh && o.parent && o !== bg) { saved.push(o, o.matrixWorld.clone()); o.matrixWorld.premultiply(mirrorM); } });
      for (const id in st.bikes) st.bikes[id].blobs.forEach((b) => { b.visible = false; });
      renderer.setRenderTarget(reflRT);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.shadowMap.needsUpdate = false;
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      for (let k = 0; k < saved.length; k += 2) saved[k].matrixWorld.copy(saved[k + 1]);
      for (const id in st.bikes) st.bikes[id].blobs.forEach((b) => { b.visible = true; });
      [bg.visible, floor.visible, rose.visible, refl.visible] = vis;
      const cb = st.cur && st.bikes[st.cur.id];
      if (cb) reflMat.uniforms.uC.value.setFromMatrixPosition(cb.holder.matrixWorld);
    }
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };

  /* ── miniatura di una bici (per le card): render a parte, letto in un'immagine ── */
  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tMap: { value: null } }, vertexShader: BG_V, fragmentShader: POST_F, depthTest: false, depthWrite: false }));
  post.frustumCulled = false;
  const postScene = new THREE.Scene(); postScene.add(post);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  st.thumb = (m, w = 1120, h = 760) => {
    const b = st.bike(m);
    const rtA = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType });
    const rtB = new THREE.WebGLRenderTarget(w, h);
    const cam = new THREE.PerspectiveCamera(20, w / h, 0.1, 40);
    const dist = (b.length * 1.08) / (2 * Math.tan((20 / 2) * Math.PI / 180) * (w / h));
    cam.position.set(0.0, 0.55 + dist * 0.06, dist);
    cam.lookAt(0, 0.5, 0);
    // solo questa bici, di profilo, senza fondo né lettere
    const vis = new Map();
    scene.children.forEach((o) => { vis.set(o, o.visible); o.visible = o === b.holder || o.isLight === true; });
    const prev = { x: b.holder.position.x, ry: b.holder.rotation.y, bl: b.blobs.map((p) => p.visible) };
    b.holder.position.x = 0; b.holder.rotation.y = -0.18; b.holder.visible = true;
    b.blobs.forEach((p) => { p.visible = false; });
    b.holder.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(b.root);
    key.target.position.set(0, 0.5, 0); key.position.copy(LIGHT).multiplyScalar(4);
    renderer.setRenderTarget(rtA); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    post.material.uniforms.tMap.value = rtA.texture;
    renderer.setRenderTarget(rtB); renderer.clear(); renderer.render(postScene, postCam);
    const px = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(rtB, 0, 0, w, h, px);
    renderer.setRenderTarget(null);
    scene.children.forEach((o) => { o.visible = vis.get(o); });
    b.holder.position.x = prev.x; b.holder.rotation.y = prev.ry;
    b.blobs.forEach((p, i) => { p.visible = prev.bl[i]; });
    rtA.dispose(); rtB.dispose();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(img, 0, 0);
    st.dirty = true;
    void box2;
    return c.toDataURL('image/webp', 0.86);
  };

  st.bg = bgU;
  st.shadow = shadowMat;
  st.roseMat = roseMat;
  st.rose = rose;
  st.refl = reflMat;
  st.floorK = (k) => { shadowMat.opacity = 0.32 * k; roseMat.opacity = 0.85 * k; reflMat.uniforms.uK.value = (mobile ? 0 : 0.16) * k; blobMat.opacity = 0.55 * k; for (const id in st.bikes) st.bikes[id].blobs.forEach((b, i) => { b.material.opacity = (i < 2 ? 0.6 : 0.22) * (0.35 + 0.65 * k); }); };
  st.resize();
  return st;
}
export { THREE };
