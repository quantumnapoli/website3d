// GRAVITY — Zero-G Showroom · mondo 3D
// Carica i 5 GLB, li normalizza (stessa lunghezza, punta verso +X, suola in basso, fianco esterno verso +Z),
// li monta su "pod" sospesi con pad di levitazione, e aggiunge pulviscolo reattivo e scie di velocità.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// yaw: correzione d'origine dei GLB (G-0, G-2, G-3, G-4 hanno la punta su -Z; G-1 è ruotata di circa 30°).
// La verifica automatica della punta (più bassa del tallone) corregge comunque un eventuale verso sbagliato.
export const MODELS = [
  { id: 'g0', name: 'G-0 ORBIT', file: 'models/g0-orbit.glb', bytes: 727080, yaw: -90, accent: '#4a66ff' },
  { id: 'g1', name: 'G-1 PULSE', file: 'models/g1-pulse.glb', bytes: 592096, yaw: -30, accent: '#ff4d1a' },
  { id: 'g2', name: 'G-2 DRIFT', file: 'models/g2-drift.glb', bytes: 643720, yaw: -90, accent: '#f0cf9a' },
  { id: 'g3', name: 'G-3 TERRA', file: 'models/g3-terra.glb', bytes: 544232, yaw: -90, accent: '#c6f432' },
  { id: 'g4', name: 'G-4 HALO', file: 'models/g4-halo.glb', bytes: 494508, yaw: -90, accent: '#8fd6ff' },
];

export const SHOE_LENGTH = 1; // unità mondo: tutte le scarpe lunghe 1

/* ------------------------------------------------------------------ caricamento con avanzamento reale */
export function loadModels(onProgress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const loaded = MODELS.map(() => 0);
  const total = MODELS.reduce((s, m) => s + m.bytes, 0);
  const report = () => onProgress && onProgress(Math.min(1, loaded.reduce((a, b) => a + b, 0) / total));
  return Promise.all(MODELS.map((m, i) => new Promise((resolve, reject) => {
    loader.load(m.file, (g) => { loaded[i] = m.bytes; report(); resolve(g.scene); },
      (e) => { loaded[i] = Math.min(m.bytes, e.loaded || 0); report(); },
      reject);
  })));
}

/* ------------------------------------------------------------------ normalizzazione */
// Restituisce un gruppo con la scarpa centrata nell'origine, lunga SHOE_LENGTH sull'asse X,
// punta verso +X, suola in basso. dims = { L, H, W } in unità mondo.
function normalizeShoe(root, yawDeg) {
  const holder = new THREE.Group();
  root.rotation.set(0, THREE.MathUtils.degToRad(yawDeg), 0);
  holder.add(root);
  holder.updateMatrixWorld(true);

  // punta più bassa del tallone: se il tallone risulta su +X, giro di 180°
  const ends = toeHeelHeights(root);
  if (ends.pos > ends.neg) {
    root.rotation.y += Math.PI;
    holder.updateMatrixWorld(true);
  }
  const box = new THREE.Box3().setFromObject(root, true);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  const s = SHOE_LENGTH / size.x;
  holder.scale.setScalar(s);
  holder.updateMatrixWorld(true);
  return { holder, dims: { L: size.x * s, H: size.y * s, W: size.z * s } };
}

function toeHeelHeights(root) {
  const pts = [];
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y); }
  });
  let mnx = Infinity, mxx = -Infinity, mny = Infinity;
  for (let i = 0; i < pts.length; i += 2) { mnx = Math.min(mnx, pts[i]); mxx = Math.max(mxx, pts[i]); mny = Math.min(mny, pts[i + 1]); }
  const L = mxx - mnx;
  let neg = -Infinity, pos = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i] < mnx + 0.2 * L) neg = Math.max(neg, pts[i + 1]);
    if (pts[i] > mxx - 0.2 * L) pos = Math.max(pos, pts[i + 1]);
  }
  return { neg: neg - mny, pos: pos - mny };
}

/* ------------------------------------------------------------------ rim light nel materiale */
// Fresnel colorato nel colore d'accento del modello + bagliore di hover, iniettato nel MeshStandardMaterial.
function addRim(material, rim) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uRimColor = rim.color;
    sh.uniforms.uRim = rim.strength;
    sh.uniforms.uGlow = rim.glow;
    sh.fragmentShader = 'uniform vec3 uRimColor;\nuniform float uRim;\nuniform float uGlow;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
      totalEmissiveRadiance += uRimColor * (rimF * (uRim + uGlow * 1.6) + uGlow * 0.06);`,
    );
  };
  material.customProgramCacheKey = () => 'gravity-rim';
  material.needsUpdate = true;
}

/* ------------------------------------------------------------------ pad di levitazione */
function padTexture(hex) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hex);
  const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,.55)');
  g.addColorStop(0.28, 'rgba(0,0,0,.3)');
  g.addColorStop(0.5, `rgba(${rgb},.11)`);
  g.addColorStop(0.68, `rgba(${rgb},.04)`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ pod */
// pod (posizione + orientamento di riposo) → spinner (rotazione idle + sollevamento hover)
// → pivot (rotazione dell'utente in ispezione / line-up) → scarpa normalizzata
function buildPod(model, root, index) {
  const { holder, dims } = normalizeShoe(root, model.yaw);
  const rim = {
    color: { value: new THREE.Color(model.accent) },
    strength: { value: 0.35 },
    glow: { value: 0 },
  };
  holder.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = true;
    const m = o.material;
    m.envMapIntensity = 1;
    if (m.map) m.map.anisotropy = 4;
    addRim(m, rim);
  });

  const pod = new THREE.Group();
  const spinner = new THREE.Group();
  const pivot = new THREE.Group();
  pod.add(spinner);
  spinner.add(pivot);
  pivot.add(holder);

  // proxy per il raycast (box invisibile, molto più leggero dei 30k vertici)
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(dims.L * 1.02, dims.H * 1.05, dims.W * 1.1), new THREE.MeshBasicMaterial());
  proxy.visible = false;
  proxy.userData.index = index;
  pivot.add(proxy);

  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({ map: padTexture(model.accent), transparent: true, depthWrite: false, opacity: 0.9 }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = -dims.H / 2 - 0.16;
  pad.renderOrder = -1;
  pod.add(pad);

  return {
    index, model, dims, pod, spinner, pivot, holder, proxy, pad, rim,
    accent: new THREE.Color(model.accent),
    // stato
    spin: 0, hover: 0, lift: 0,
    base: new THREE.Vector3(), restQuat: new THREE.Quaternion(),
    userQuat: new THREE.Quaternion(),
  };
}

/* ------------------------------------------------------------------ pulviscolo a gravità zero */
const DUST_VS = /* glsl */`
  attribute float aSeed;
  attribute vec3 aRing;
  uniform float uTime;
  uniform float uSize;
  uniform float uMorph;
  uniform vec3 uRingCenter;
  uniform vec3 uPointer;
  uniform float uPointerR;
  uniform float uPR;
  varying float vAlpha;
  varying float vTint;
  void main() {
    vec3 p = position;
    float s = aSeed * 6.2831;
    p += vec3(sin(uTime * 0.11 + s * 3.0), cos(uTime * 0.09 + s * 5.0), sin(uTime * 0.07 + s * 7.0)) * 0.35;
    float a = aRing.x + uTime * (0.04 + aSeed * 0.05);
    vec3 ring = uRingCenter + vec3(cos(a) * aRing.y, aRing.z + sin(a * 3.0 + s) * 0.04, sin(a) * aRing.y);
    // morph: due terzi del pulviscolo si ricompongono nell'anello, il resto resta sospeso
    p = mix(p, ring, uMorph * step(aSeed, 0.66));
    vec3 d = p - uPointer;
    float dist = length(d);
    p += (d / max(dist, 1e-3)) * smoothstep(uPointerR, 0.0, dist) * 0.55;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float z = -mv.z;
    // dimensione limitata: le particelle vicine alla camera non devono riempire lo schermo (overdraw)
    gl_PointSize = min(uSize * uPR * (0.45 + aSeed * 0.9) / max(z, 0.1), 16.0 * uPR);
    vAlpha = smoothstep(0.15, 1.2, z) * (1.0 - smoothstep(14.0, 30.0, z)) * (0.35 + 0.65 * fract(aSeed * 13.7));
    vTint = aSeed;
  }`;
const DUST_FS = /* glsl */`
  uniform vec3 uColA;
  uniform vec3 uColB;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vTint;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    float a = smoothstep(0.5, 0.0, r);
    a *= a;
    vec3 col = mix(uColA, uColB, step(0.82, vTint));
    gl_FragColor = vec4(col, a * vAlpha * uOpacity);
  }`;

function buildDust(count) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const ring = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    seed[i] = Math.random();
    // anello orbitale della line-up (morph): angolo, raggio, quota
    ring[i * 3] = Math.random() * Math.PI * 2;
    ring[i * 3 + 1] = 2.45 + (Math.random() - 0.5) * 0.16 + (Math.random() < 0.25 ? 0.55 : 0);
    ring[i * 3 + 2] = (Math.random() - 0.5) * 0.06 - 0.5;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.setAttribute('aRing', new THREE.BufferAttribute(ring, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);
  const m = new THREE.ShaderMaterial({
    vertexShader: DUST_VS,
    fragmentShader: DUST_FS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uSize: { value: 38 }, uMorph: { value: 0 }, uRingCenter: { value: new THREE.Vector3() },
      uPointer: { value: new THREE.Vector3(999, 999, 999) }, uPointerR: { value: 1.1 }, uPR: { value: 1 },
      uColA: { value: new THREE.Color('#c9d6ff') }, uColB: { value: new THREE.Color('#ff7a4d') }, uOpacity: { value: 0.75 },
    },
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

/* ------------------------------------------------------------------ scie di velocità */
// Segmenti nello spazio camera, orientati lungo la velocità della camera; visibili solo nei passaggi veloci.
function buildStreaks(n) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 6);
  const col = new Float32Array(n * 6);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const seeds = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.5 + Math.pow(Math.random(), 0.7) * 3.2;
    seeds.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.75, z: -1 - Math.random() * 14, k: 0.5 + Math.random() });
  }
  const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const lines = new THREE.LineSegments(g, m);
  lines.frustumCulled = false;
  lines.visible = false;
  return { lines, seeds };
}

/* ------------------------------------------------------------------ mondo */
export function createWorld(stage, roots, { mobile = false } = {}) {
  const { renderer, scene, camera } = stage;
  const fogColor = new THREE.Color('#050a1f');
  scene.fog = new THREE.Fog(fogColor, 6, 19);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  // luce chiave solidale alla camera (le scarpe restano leggibili in ogni inquadratura)
  scene.add(camera);
  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  key.position.set(2.5, 3.5, 2);
  key.target.position.set(0, 0, -6);
  camera.add(key, key.target);
  const top = new THREE.DirectionalLight('#9fb2ff', 0.6);
  top.position.set(-3, 6, -4);
  scene.add(top);
  const hemi = new THREE.HemisphereLight('#c8d4ff', '#0a0f2a', 0.35);
  scene.add(hemi);

  const pods = roots.map((r, i) => buildPod(MODELS[i], r, i));
  pods.forEach((p) => scene.add(p.pod));

  const dust = buildDust(mobile ? 380 : 1100);
  scene.add(dust);

  const streaks = buildStreaks(mobile ? 70 : 140);
  camera.add(streaks.lines);

  const raycaster = new THREE.Raycaster();
  const proxies = pods.map((p) => p.proxy);

  const tmp = new THREE.Vector3();
  const velLocal = new THREE.Vector3();
  const invQ = new THREE.Quaternion();
  const prevCam = new THREE.Vector3().copy(camera.position);
  let speedS = 0;

  function updateStreaks(dt) {
    const v = tmp.copy(camera.position).sub(prevCam).divideScalar(Math.max(dt, 1e-3));
    prevCam.copy(camera.position);
    const speed = v.length();
    speedS += (speed - speedS) * Math.min(1, dt * 8);
    const k = THREE.MathUtils.smoothstep(speedS, 1.6, 7);
    streaks.lines.visible = k > 0.01;
    streaks.lines.material.opacity = k * 0.55;
    if (!streaks.lines.visible) return k;
    invQ.copy(camera.quaternion).invert();
    velLocal.copy(v).applyQuaternion(invQ);
    if (velLocal.lengthSq() < 1e-6) velLocal.set(0, 0, -1);
    const dir = velLocal.normalize();
    const len = 0.25 + k * 1.6;
    const pos = streaks.lines.geometry.attributes.position.array;
    const col = streaks.lines.geometry.attributes.color.array;
    const cA = accentNow;
    streaks.seeds.forEach((s, i) => {
      // le scie scorrono in senso opposto al moto della camera
      s.x -= dir.x * speedS * dt * s.k * 0.6;
      s.y -= dir.y * speedS * dt * s.k * 0.6;
      s.z -= dir.z * speedS * dt * s.k * 0.6;
      if (s.z > -0.6 || s.z < -16 || Math.abs(s.x) > 5 || Math.abs(s.y) > 4) {
        const a = Math.random() * Math.PI * 2, r = 0.5 + Math.pow(Math.random(), 0.7) * 3.2;
        s.x = Math.cos(a) * r; s.y = Math.sin(a) * r * 0.75; s.z = -2 - Math.random() * 13;
      }
      const o = i * 6;
      pos[o] = s.x; pos[o + 1] = s.y; pos[o + 2] = s.z;
      pos[o + 3] = s.x + dir.x * len * s.k; pos[o + 4] = s.y + dir.y * len * s.k; pos[o + 5] = s.z + dir.z * len * s.k;
      const w = i % 4 === 0 ? 1 : 0;
      col[o] = col[o + 3] = w ? cA.r : 0.75;
      col[o + 1] = col[o + 4] = w ? cA.g : 0.82;
      col[o + 2] = col[o + 5] = w ? cA.b : 1.0;
      col[o + 3] *= 0.1; col[o + 4] *= 0.1; col[o + 5] *= 0.1;
    });
    streaks.lines.geometry.attributes.position.needsUpdate = true;
    streaks.lines.geometry.attributes.color.needsUpdate = true;
    return k;
  }

  const accentNow = new THREE.Color('#4a66ff');
  const keyBase = new THREE.Color('#ffffff');

  return {
    THREE, scene, camera, renderer, pods, dust, streaks, accentNow,
    setAccent(color, mix = 0.18) {
      accentNow.copy(color);
      key.color.copy(keyBase).lerp(color, mix);
    },
    updateStreaks,
    setPointer(ndcX, ndcY, depth) {
      // pointer nel mondo alla profondità del soggetto, per spingere via il pulviscolo
      tmp.set(ndcX, ndcY, 0.5).unproject(camera).sub(camera.position).normalize();
      dust.material.uniforms.uPointer.value.copy(camera.position).addScaledVector(tmp, depth);
    },
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(proxies, false)[0];
      return hit ? hit.object.userData.index : -1;
    },
    setQuality(pr, dustFrac) {
      dust.material.uniforms.uPR.value = pr;
      dust.geometry.setDrawRange(0, Math.floor(dust.geometry.attributes.position.count * dustFrac));
    },
  };
}
