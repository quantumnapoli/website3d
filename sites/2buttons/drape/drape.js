// 2Buttons — /drape: la felpa simulata come stoffa vera su un manichino che balla, poi "cotta" fotogramma per fotogramma.
//
// Come è fatta (tutto offline, in Blender, gratis):
// - la felpa è il modello CLO di /wear ridotto a uno strato solo (il rovescio tolto), polsini e orlo ricostruiti;
// - il manichino (Mixamo, licenza libera, dagli esempi di three.js) balla un samba; la felpa è legata allo scheletro
//   con pesi presi dal corpo e sopra gira la simulazione di stoffa (collisioni col corpo, ancoraggio debole dove
//   la felpa è aderente, libera su orlo, maniche e cappuccio);
// - ogni fotogramma (24 al secondo) è salvato in millimetri come differenza dalla previsione a velocità costante,
//   compresso in gzip: qui si decomprime nel browser (DecompressionStream) e si ricostruisce.
// Lo scroll fa scorrere il tempo del ballo; Play lo fa andare da solo (avanti e indietro, senza salti).
//
// Test: ?p=0..1 (posizione nel ballo, ferma), &shot (canvas leggibile per gli screenshot), &close (primo piano).

import * as THREE from 'three';
import { GLTFLoader } from '../_shared/vendor/addons/GLTFLoader.js';
import { MeshoptDecoder } from '../_shared/vendor/addons/libs/meshopt_decoder.module.js';

const $ = (s, r = document) => r.querySelector(s);
const q = new URLSearchParams(location.search);
const isMobile = matchMedia('(max-width: 760px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { clamp, lerp } = THREE.MathUtils;

/* ================= renderer e scena ================= */
const canvas = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.75 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !q.has('noshadow');
renderer.shadowMap.type = THREE.VSMShadowMap; // ombre sfumate: sulla stoffa niente bordi seghettati

const BG = new THREE.Color(0xdcdcd9);
const scene = new THREE.Scene();
scene.background = BG;
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);

scene.add(new THREE.HemisphereLight(0xf4f3f0, 0x8d8c88, 1.3));
const key = new THREE.DirectionalLight(0xfffaf2, 2.5);
key.position.set(1.6, 3.2, 2.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.2, bottom: -0.4, near: 0.5, far: 9 });
key.shadow.bias = -0.002; key.shadow.normalBias = 0.035; key.shadow.radius = 9; key.shadow.blurSamples = 16;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xdfe7f2, 0.8); fill.position.set(-2.4, 1.2, 1.6); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.5); rim.position.set(-0.6, 2.2, -2.6); scene.add(rim);
// pavimento: solo l'ombra
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x3a3a38, opacity: 0.18 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* ================= materiali ================= */
const fleece = new THREE.MeshPhysicalMaterial({
  color: 0xebe6d8, roughness: 0.92, metalness: 0,
  sheen: 1, sheenRoughness: 0.75, sheenColor: new THREE.Color(0xffffff),
  side: THREE.DoubleSide,
});
// la normale guarda sempre verso chi osserva: nelle pieghe strette, dove si vede il retro di un triangolo, niente tagli scuri
fleece.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
    `#include <normal_fragment_begin>
  // dove facce di verso opposto si toccano la normale media si annulla (nero): lì vale la normale della faccia
  vec3 fnD = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
  if (dot(fnD, vViewPosition) < 0.0) fnD = -fnD;
  float nL = length(vNormal);
  vec3 nS = nL > 1e-4 ? vNormal / nL : fnD;
  if (dot(nS, vViewPosition) < 0.0) nS = -nS;
  normal = normalize(mix(fnD, nS, smoothstep(0.35, 0.8, nL)));`);
};
const skin = new THREE.MeshStandardMaterial({ color: 0xb9b5ae, roughness: 0.7, metalness: 0 });
// il corpo un poco più lontano nel test di profondità: dove sfiora la stoffa (pochi millimetri) resta sotto e non affiora a spicchi
skin.polygonOffset = true; skin.polygonOffsetFactor = +(q.get('pof') || 6); skin.polygonOffsetUnits = +(q.get('pou') || 12);

/* ================= stoffa cotta ================= */
const ui = { load: $('.js-load'), bar: $('.js-bar'), time: $('.js-time'), play: $('.js-play') };
async function loadCloth(url) {
  let buf = await (await fetch(url)).arrayBuffer();
  // gzip (1f 8b): si decomprime qui; se il server l'avesse già decompresso si usa così com'è
  const m = new Uint8Array(buf, 0, 2);
  if (m[0] === 0x1f && m[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const h = new DataView(buf);
  const [nv, nt, nf, fps, mm, nrv] = [4, 8, 12, 16, 20, 24].map((o, i) => (i === 4 ? h.getFloat32(o, true) : h.getUint32(o, true)));
  // triangoli sui vertici di rendering; la mappa dice quale vertice simulato copia ognuno
  const idx = new Uint16Array(buf, 28, nt * 3);
  const map = new Uint16Array(buf, 28 + nt * 6, nrv);
  // per fotogramma: differenza dal precedente, prima tutte le x poi le y poi le z, piano dei byte bassi e poi degli alti
  const n = nv * 3, bytes = new Uint8Array(buf, 28 + nt * 6 + nrv * 2), pos = new Int16Array(nf * n);
  for (let t = 0; t < nf; t++) {
    const lo = t * n * 2, hi = lo + n, a = t * n, b = a - n;
    for (let c = 0; c < 3; c++) {
      for (let v = 0; v < nv; v++) {
        const j = c * nv + v, d = (bytes[lo + j] | (bytes[hi + j] << 8)) << 16 >> 16;
        pos[a + v * 3 + c] = t ? pos[b + v * 3 + c] + d : d;
      }
    }
  }
  return { nv, nt, nf, fps, mm, nrv, idx, map, pos };
}

const state = { t: clamp(+(q.get('p') ?? 0), 0, 1), target: 0, playing: false, dir: 1, ready: false };
state.target = state.t;
let cloth, geo, mesh, mixer, action, hips, dancer;
const F0 = 30; // primo fotogramma della scena salvato nella stoffa (fotogrammi 1-based)

Promise.all([
  loadCloth('models/hoodie-drape.bin.gz'),
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/dancer.glb'),
]).then(([c, gltf]) => {
  cloth = c;
  // copie dello stesso punto di stoffa (la maglia è separata dove le facce cambiano verso): normali da riunire
  const first = new Int32Array(c.nv).fill(-1), twins = [];
  for (let r = 0; r < c.nrv; r++) { const v = c.map[r]; if (first[v] < 0) first[v] = r; else twins.push(first[v], r); }
  cloth.twins = Int32Array.from(twins);
  geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(c.idx, 1));
  const p = new THREE.BufferAttribute(new Float32Array(c.nrv * 3), 3); p.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', p);
  mesh = new THREE.Mesh(geo, fleece);
  mesh.castShadow = true; mesh.frustumCulled = false; // la stoffa non riceve ombre: su sé stessa verrebbero seghettate
  scene.add(mesh);

  dancer = gltf.scene;
  dancer.traverse((o) => {
    if (o.isMesh) { o.material = skin; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
    if (o.isBone && /Hips$/.test(o.name)) hips = o;
  });
  scene.add(dancer);
  if (q.has('nobody')) dancer.visible = false; // prova: solo la stoffa
  mixer = new THREE.AnimationMixer(dancer);
  action = mixer.clipAction(gltf.animations[0]); action.play(); action.paused = true;

  state.ready = true;
  ui.load.classList.add('is-off');
  setFrame(state.t);
  frameCam(true);
}).catch((e) => { ui.load.textContent = 'Could not load'; console.error(e); });

/* un istante del ballo: u in 0..1 → fotogramma (con interpolazione tra due fotogrammi vicini) */
function setFrame(u) {
  const f = u * (cloth.nf - 1), a = Math.floor(f), b = Math.min(a + 1, cloth.nf - 1), k = f - a;
  const n = cloth.nv * 3, A = a * n, B = b * n, P = geo.attributes.position.array, S = cloth.pos, M = cloth.map;
  const s = cloth.mm * 0.001;
  for (let r = 0; r < cloth.nrv; r++) {
    const i = M[r] * 3, o = r * 3;
    P[o] = (S[A + i] + (S[B + i] - S[A + i]) * k) * s;
    P[o + 1] = (S[A + i + 1] + (S[B + i + 1] - S[A + i + 1]) * k) * s;
    P[o + 2] = (S[A + i + 2] + (S[B + i + 2] - S[A + i + 2]) * k) * s;
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  // lungo le separazioni le due copie prendono la stessa normale (ognuna col suo verso): niente crepe scure
  const N = geo.attributes.normal.array, T = cloth.twins;
  for (let j = 0; j < T.length; j += 2) {
    const a3 = T[j] * 3, b3 = T[j + 1] * 3;
    const sg = N[a3] * N[b3] + N[a3 + 1] * N[b3 + 1] + N[a3 + 2] * N[b3 + 2] < 0 ? -1 : 1;
    let x = N[a3] + sg * N[b3], y = N[a3 + 1] + sg * N[b3 + 1], z = N[a3 + 2] + sg * N[b3 + 2];
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    N[a3] = x; N[a3 + 1] = y; N[a3 + 2] = z; N[b3] = sg * x; N[b3 + 1] = sg * y; N[b3 + 2] = sg * z;
  }
  // il manichino: il fotogramma i della stoffa è il fotogramma F0+i della scena, al tempo (F0+i)/24 s
  action.time = (F0 + f * (24 / cloth.fps)) / 24;
  mixer.update(0);
  ui.time.textContent = (f / cloth.fps).toFixed(1) + ' s';
  ui.bar.style.transform = `scaleX(${u})`;
}

/* camera: segue il bacino con calma, inquadra il busto */
const camAt = new THREE.Vector3(), camWant = new THREE.Vector3(), hp = new THREE.Vector3();
function frameCam(snap) {
  if (!hips) return;
  hips.getWorldPosition(hp);
  camWant.set(hp.x, isMobile ? 1.02 : 1.24, hp.z); // su mobile la figura sale: il testo sta in basso
  if (snap) camAt.copy(camWant); else camAt.lerp(camWant, 0.06);
  const dist = isMobile ? 3.6 : (q.has("close") ? 2.2 : 2.9);
  const side = isMobile ? 0 : -0.3; // su desktop la figura sta un po' a destra, il testo a sinistra
  camera.position.set(camAt.x + side + 0.5, 1.58, camAt.z + dist);
  camera.lookAt(camAt.x + side, camAt.y, camAt.z);
  key.target.position.copy(camAt); key.position.set(camAt.x + 1.6, 3.2, camAt.z + 2.4);
}

/* ================= scroll e play ================= */
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
addEventListener('scroll', () => { if (!state.playing) state.target = clamp(scrollY / maxScroll(), 0, 1); }, { passive: true });
ui.play.addEventListener('click', () => {
  state.playing = !state.playing;
  ui.play.setAttribute('aria-pressed', String(state.playing));
  ui.play.textContent = state.playing ? 'Pause' : 'Play';
  if (!state.playing) scrollTo({ top: state.t * maxScroll() });
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 38 : 30;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let last = performance.now(), shown = -1;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.ready) {
    if (state.playing) {
      // avanti e indietro: niente salto alla fine del ballo
      const dur = cloth.nf / cloth.fps;
      state.target += state.dir * dt / dur;
      if (state.target > 1) { state.target = 1; state.dir = -1; }
      if (state.target < 0) { state.target = 0; state.dir = 1; }
      state.t = state.target;
    } else if (!q.has('p')) {
      state.t = reduced ? state.target : lerp(state.t, state.target, 1 - Math.exp(-dt * 8));
    }
    if (Math.abs(state.t - shown) > 1e-5) { setFrame(state.t); shown = state.t; }
    frameCam(q.has('p'));
  }
  renderer.render(scene, camera);
  if (q.has('shot') && state.ready) window.__shotReady = true;
});
window.__drape = state;
