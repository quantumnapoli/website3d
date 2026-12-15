// 2Buttons — /wear: un capo d'abbigliamento 3D alla volta, su fondo grigio da studio, che balla a tempo.
//
// Il capo è un modello fatto in CLO (felpa con cappuccio, cotone pesante), esportato in FBX e convertito in GLB
// compresso (meshopt): le pieghe sono quelle vere della simulazione del cartamodello. La trama del tessuto è la
// normal map originale di CLO, ripetuta sulle UV del cartamodello (in millimetri).
//
// Movimento: il modello è fermo, senza ossa. Lo scheletro invisibile (bacino, schiena, petto, collo, braccia,
// avambracci) e i pesi di ogni vertice si calcolano qui dalla forma: il corpo segue le ossa del busto per altezza,
// le maniche seguono braccio e avambraccio oltre la cucitura della spalla, il cappuccio segue il collo. Le ossa
// ballano sul battito del brano; sopra c'è una simulazione a molle (orlo, cappuccio) che arriva in ritardo.
//
// Scroll: lo scroll verticale fa scorrere di lato quattro pannelli; la felpa gira, si avvicina al cappuccio, balla.
//
// Test: ?auto (niente audio), &p=0..3 (posizione dello scroll), &beat=N (battito fermo), &dance (balla subito).

import * as THREE from 'three';
import { GLTFLoader } from '../_shared/vendor/addons/GLTFLoader.js';
import { MeshoptDecoder } from '../_shared/vendor/addons/libs/meshopt_decoder.module.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const q = new URLSearchParams(location.search);
const isMobile = matchMedia('(max-width: 760px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const ss = (a, b, x) => smoothstep(x, a, b);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ================= renderer e scena ================= */
const canvas = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 2 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;

const BG = new THREE.Color('#dcdcd9');
const scene = new THREE.Scene();
scene.background = BG;

const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 30);

// luce da studio: chiave morbida dall'alto a destra (ombra sul fondale), riempimento freddo, controluce sui bordi
scene.add(new THREE.HemisphereLight(0xf2f2f0, 0x8a8a88, 1.35));
const key = new THREE.DirectionalLight(0xfffaf2, 2.6);
key.position.set(1.6, 2.6, 2.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -1.4; key.shadow.camera.right = 1.4; key.shadow.camera.top = 1.6; key.shadow.camera.bottom = -1.0;
key.shadow.camera.near = 0.5; key.shadow.camera.far = 8;
key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
scene.add(key);
const fill = new THREE.DirectionalLight(0xdfe7f2, 0.9); fill.position.set(-2.2, 1.0, 1.5); scene.add(fill);
const rimLight = new THREE.DirectionalLight(0xffffff, 1.6); rimLight.position.set(-0.8, 2.0, -2.5); scene.add(rimLight);

// fondale: riceve solo l'ombra, il colore è quello dello sfondo (grigio piatto da foto prodotto)
const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.ShadowMaterial({ color: 0x3a3a38, opacity: 0.2 }));
wall.position.set(0, 0.5, -0.75); wall.receiveShadow = true; scene.add(wall);


/* ================= felpa: modello CLO + scheletro a catene elastiche ("spring bones") ================= */
// Come nei capi 3D di noomo: niente simulazione di stoffa in tempo reale. Il corpo ha poche ossa rigide
// (bacino, schiena, petto, collo); maniche, orlo e cappuccio sono catene di ossa la cui punta è una piccola
// massa con inerzia: una molla la tira verso la posa del ballo, l'attrito la frena, la gravità la fa pendere.
// Così la stoffa arriva in ritardo, oscilla, si apre quando la felpa gira e segue il dito quando la afferri.
// Coordinate del modello (metri): orlo a y 0.98, spalle 1.46, cima del cappuccio 1.88, braccia aperte a ~45°;
// davanti è +z. I punti sono stati misurati sulla nuvola di vertici del modello.
const Y0 = 0.98;
const P = {
  hips: V(0, 1.05, -0.03), spine: V(0, 1.24, -0.03), chest: V(0, 1.42, -0.035), neck: V(0, 1.56, -0.05),
  sh: V(0.17, 1.46, -0.045), el: V(0.37, 1.19, -0.045), wr: V(0.55, 1.08, -0.04),
};
const mir = (v) => V(-v.x, v.y, v.z);
const mid = (a, b, f = 0.5) => a.clone().lerp(b, f);
const bones = [];
function bone(at, parent) {
  const b = new THREE.Bone(); const pw = parent ? parent.userData.at : V();
  b.position.copy(at).sub(pw); b.userData.at = at.clone(); b.userData.i = bones.length;
  if (parent) parent.add(b); bones.push(b); return b;
}
const bRoot = bone(P.hips);
// catena: un osso per ogni tratto fra due punti; la punta di ogni osso è la testa del successivo
const chains = [];
function chain(pts, parent, opt) {
  const list = []; let par = parent;
  for (let i = 0; i < pts.length - 1; i++) {
    const b = bone(pts[i], par), off = pts[i + 1].clone().sub(pts[i]);
    Object.assign(b.userData, { axis: off.clone().normalize(), len: off.length(), cur: V(), prev: V(), anim: new THREE.Quaternion() });
    list.push(b); par = b;
  }
  const c = { bones: list, pts, ...opt }; chains.push(c); return c;
}
// corpo: anche schiena, petto e collo sono una catena elastica (rigida, ma cede quando tiri una manica)
const core = chain([P.spine, P.chest, P.neck, V(0, 1.68, -0.06)], bRoot, { k: 14, drag: 0.45, grav: 0, max: 0.3 });
const [bSpine, bChest, bNeck] = core.bones;
// maniche: 4 ossa dalla spalla al polsino (la spalla e il gomito li muove anche il ballo)
const ARM_PTS = [P.sh, mid(P.sh, P.el), P.el, mid(P.el, P.wr), P.wr.clone().add(P.wr.clone().sub(P.el).setLength(0.06))];
const armL = chain(ARM_PTS, bChest, { k: 9, drag: 0.4, grav: 0, max: 0.45 });
const armR = chain(ARM_PTS.map(mir), bChest, { k: 9, drag: 0.4, grav: 0, max: 0.45 });
// cappuccio: 3 catene da 2 ossa (fianco sinistro, nuca, fianco destro)
const HOOD_X = [-0.09, 0, 0.09];
const hoods = HOOD_X.map((x) => chain([V(x * 0.8, 1.6, -0.07), V(x * 1.1, 1.74, -0.09 - (x ? 0 : 0.03)), V(x * 0.9, 1.88, -0.1)], bNeck, { k: 5, drag: 0.35, grav: 0.2, max: 0.35 }));
// orlo: 8 catene da 3 ossa tutto intorno al busto, come le stecche di un ombrello
const HEM_N = 8, HEM_Y = [1.3, 1.19, 1.08, 0.97];
const hems = [];
for (let k = 0; k < HEM_N; k++) {
  const th = (k / HEM_N) * TAU, s = Math.sin(th), c = Math.cos(th);
  const r = [[0.1, 0.07], [0.17, 0.11], [0.2, 0.125], [0.21, 0.13]];
  const h = chain(HEM_Y.map((y, j) => V(r[j][0] * s, y, r[j][1] * c - 0.03)), bRoot, { k: 3.5, drag: 0.3, grav: 0.6, max: 0.32 });
  h.th = Math.atan2(s, c); h.out = V(s, 0, c); hems.push(h);
}
const skeleton = new THREE.Skeleton(bones);

// parametro del punto più vicino lungo una spezzata (0 = primo punto, n = ultimo)
function polyParam(pts, p) {
  let best = Infinity, bs = 0; const ab = V(), q = V();
  for (let i = 0; i < pts.length - 1; i++) {
    ab.subVectors(pts[i + 1], pts[i]);
    const t = clamp(q.subVectors(p, pts[i]).dot(ab) / ab.lengthSq(), 0, 1);
    const d = q.copy(pts[i]).addScaledVector(ab, t).distanceToSquared(p);
    if (d < best) { best = d; bs = i + t; }
  }
  return bs;
}
const angDiff = (a, b) => { const d = (a - b + Math.PI) % TAU; return (d < 0 ? d + TAU : d) - Math.PI; };
// i due spicchi d'orlo più vicini a un angolo intorno al busto, con il loro peso
function hemNear(th) {
  return hems.map((h) => [h, Math.exp(-(angDiff(th, h.th) ** 2) / (2 * 0.6 * 0.6))])
    .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([h, w], _, l) => [h, w / (l[0][1] + l[1][1])]);
}

// pesi: maniche oltre la cucitura della spalla (spalla scesa, |x| ≈ 0.2), cappuccio sopra il collo,
// orlo nella parte bassa del busto, il resto sulle ossa del corpo per altezza. Fra un osso e l'altro della
// stessa catena il peso sfuma a triangolo, così la stoffa si piega morbida e non a scatti.
function rig(geo) {
  const pos = geo.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const p = V(), pm = V(), acc = new Map();
  const add = (b, w) => { if (w > 1e-4) acc.set(b.userData.i, (acc.get(b.userData.i) || 0) + w); };
  const tent = (c, s, w) => { const m = c.bones.length; s = clamp(s, 0.5, m - 0.5); c.bones.forEach((b, j) => add(b, w * Math.max(0, 1 - Math.abs(s - (j + 0.5))))); };
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i); acc.clear();
    const ax = Math.abs(p.x), y = p.y;
    const sleeve = ss(0.2, 0.27, ax);
    const hz0 = ss(1.5, 1.62, y) * (1 - ss(0.13, 0.2, ax)), hm0 = 1 - ss(1.16, 1.32, y);
    const hz = (1 - sleeve) * hz0, hm = (1 - sleeve) * (1 - hz0) * hm0, core = (1 - sleeve) * (1 - hz0) * (1 - hm0);
    if (sleeve > 0) tent(p.x >= 0 ? armL : armR, polyParam(ARM_PTS, pm.set(ax, y, p.z)), sleeve);
    if (hz > 0) {
      const u = ss(1.56, 1.64, y); add(bNeck, hz * (1 - u));
      const g = HOOD_X.map((x) => Math.exp(-((p.x - x) ** 2) / (2 * 0.06 * 0.06))), gt = g[0] + g[1] + g[2];
      hoods.forEach((h, j) => tent(h, (y - 1.6) / 0.14, hz * u * g[j] / gt));
    }
    if (hm > 0) for (const [h, w] of hemNear(Math.atan2(p.x, p.z + 0.03))) tent(h, (1.3 - y) / 0.11, hm * w);
    if (core > 0) {
      const a = ss(1.08, 1.3, y), b = ss(1.3, 1.46, y);
      add(bRoot, core * (1 - a)); add(bSpine, core * a * (1 - b)); add(bChest, core * b);
    }
    const list = [...acc].sort((x, z) => z[1] - x[1]).slice(0, 4);
    let tot = 0; for (const w of list) tot += w[1];
    list.forEach(([b, w], m) => { si[i * 4 + m] = b; sw[i * 4 + m] = w / tot; });
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
}

// materiali: felpa in cotone pesante (lucentezza vellutata), costine un filo più scure, puntali in metallo
const fleeceN = new THREE.TextureLoader().load('models/fleece-normal.jpg');
fleeceN.wrapS = fleeceN.wrapT = THREE.RepeatWrapping; fleeceN.colorSpace = THREE.NoColorSpace;
fleeceN.repeat.set(1 / 34, 1 / 34); // UV del cartamodello in millimetri: una ripetizione ogni 34 mm
fleeceN.anisotropy = renderer.capabilities.getMaxAnisotropy();
const fleece = (hex, ns = 0.9) => new THREE.MeshPhysicalMaterial({
  color: hex, roughness: 0.9, metalness: 0,
  sheen: 1, sheenColor: new THREE.Color(0xf4f1e8), sheenRoughness: 0.45,
  normalMap: fleeceN, normalScale: new THREE.Vector2(ns, ns), side: THREE.DoubleSide,
});
const MAT = {
  body: fleece(0xe9e5d6),
  rib: fleece(0xd6d2c2, 1.2),
  metal: new THREE.MeshStandardMaterial({ color: 0xd9d9d9, roughness: 0.28, metalness: 1, side: THREE.DoubleSide }),
};

const garment = new THREE.Group();
garment.position.y = -Y0;
scene.add(garment);
const pieces = [];
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function loadGarment() {
  const gltf = await loader.loadAsync('models/hoodie.glb');
  const meshes = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  let first = true;
  for (const o of meshes) {
    // meshopt salva posizioni e normali come interi a 16 bit: si riportano in float prima di trasformarle
    const geo = new THREE.BufferGeometry(); geo.setIndex(o.geometry.index);
    for (const [k, at] of Object.entries(o.geometry.attributes)) {
      const f = new Float32Array(at.count * at.itemSize);
      for (let i = 0; i < at.count; i++) for (let c = 0; c < at.itemSize; c++) f[i * at.itemSize + c] = at.getComponent(i, c);
      geo.setAttribute(k, new THREE.BufferAttribute(f, at.itemSize));
    }
    geo.applyMatrix4(o.matrixWorld);
    rig(geo);
    const key = o.material.name in MAT ? o.material.name : 'body';
    const m = new THREE.SkinnedMesh(geo, MAT[key]);
    m.castShadow = true; m.frustumCulled = false;
    if (first) { m.add(bRoot); first = false; }
    m.bind(skeleton); garment.add(m); pieces.push(m);
  }
}

/* ================= musica ================= */
const TRACKS = [
  { id: 'floorburn', name: 'Floor Burn', file: '../dance/audio/floorburn.mp3', bpm: 131.998, first: 0.0058 },
  { id: 'coldroom', name: 'Cold Room', file: '../dance/audio/coldroom.mp3', bpm: 124.0, first: 0.0087 },
  { id: 'basement', name: 'Basement', file: '../dance/audio/basement.mp3', bpm: 144.001, first: 0.0087 },
];
let actx = null, master = null;
const buffers = {};
const player = { track: null, src: null, gain: null, startAt: 0, playing: false };
function audio() {
  if (actx) return actx;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain(); master.gain.value = 0.9; master.connect(actx.destination);
  return actx;
}
function buffer(tr) {
  return (buffers[tr.id] ||= fetch(tr.file).then((r) => r.arrayBuffer()).then((b) => audio().decodeAudioData(b)));
}
async function play(tr) {
  const ctx = audio(); if (ctx.state === 'suspended') ctx.resume();
  const buf = await buffer(tr); const t = ctx.currentTime + 0.08;
  stop(true);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const gain = ctx.createGain(); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 0.03);
  src.connect(gain); gain.connect(master); src.start(t);
  src.onended = () => { if (player.src === src) play(TRACKS[(TRACKS.indexOf(tr) + 1) % TRACKS.length]); };
  Object.assign(player, { track: tr, src, gain, startAt: t, playing: true });
  syncButtons();
}
function stop(quiet) {
  if (player.src) {
    const t = actx.currentTime; player.src.onended = null;
    player.gain.gain.setValueAtTime(player.gain.gain.value, t); player.gain.gain.linearRampToValueAtTime(0, t + 0.35); player.src.stop(t + 0.4);
  }
  Object.assign(player, { src: null, gain: null, playing: false });
  if (!quiet) syncButtons();
}
function songBeat() {
  if (!player.playing || !actx) return null;
  const lat = actx.outputLatency || actx.baseLatency || 0;
  return (actx.currentTime - lat - player.startAt - player.track.first) * player.track.bpm / 60;
}
const playBtns = $$('.js-play');
function syncButtons() {
  for (const b of playBtns) { b.setAttribute('aria-pressed', String(player.playing)); b.textContent = player.playing ? 'Stop music' : 'Play music'; }
}
for (const b of playBtns) b.addEventListener('click', () => (player.playing ? stop() : play(player.track || TRACKS[0])));

/* ================= scroll orizzontale ================= */
const PANELS = 4;
const rail = $('.js-rail'), bar = $('.js-bar'), count = $('.js-count');
const fixedP = q.has('p') ? clamp(+q.get('p'), 0, PANELS - 1) : null;
function layout() {
  document.body.style.height = `${(PANELS - 1) * 100 + 100}vh`;
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', layout); layout();
let pSmooth = fixedP ?? 0;
const scrollP = () => {
  if (fixedP !== null) return fixedP;
  const max = document.documentElement.scrollHeight - innerHeight;
  return max > 0 ? (scrollY / max) * (PANELS - 1) : 0;
};


/* ================= ballo: ossa mosse sul battito ================= */
const fixedBeat = q.has('beat') ? +q.get('beat') : null;
const forceDance = q.has('dance');
const E = new THREE.Euler();
function setRot(b, x, y, z) { E.set(x, y, z, 'YXZ'); b.quaternion.setFromEuler(E); }
const pulse = (ph, k = 6) => Math.exp(-((ph % 1 + 1) % 1) * k); // colpo sul battere, poi coda
let dance = 0; // 0 = ferma e respira, 1 = balla
let beat = 0;
let lastT = performance.now();

function animate(t, dt) {
  const b = beat;
  const hit = pulse(b);
  const move = Math.floor(b / 8) % 4; // ogni due battute cambia figura
  const d = dance;
  const br = Math.sin(t * 1.3); // respiro
  for (const c of chains) for (const bn of c.bones) bn.quaternion.identity(); // la fisica riparte dalla posa

  // --- bacino: molleggio sul battere, oscillazione sui due tempi ---
  const bounce = -(0.026 * hit + 0.006) * d;
  const sway = Math.sin(b * Math.PI) * 0.03 * d;
  bRoot.position.set(P.hips.x + sway, P.hips.y + bounce + br * 0.002, P.hips.z);
  let ry = Math.sin(b * Math.PI * 0.5) * 0.2 * d;
  if (move === 2) { const k = clamp((b % 8) / 4, 0, 1); ry += ss(0, 1, k) * TAU * d; } // un giro intero in 4 battiti
  setRot(bRoot, 0, ry, -sway * 1.4);
  setRot(bSpine, 0.03 * d * hit, -ry * 0.2, Math.sin(b * Math.PI) * 0.04 * d);
  const shrug = move === 1 ? 0.035 * hit * d : 0;
  setRot(bChest, -0.015 + br * 0.006 - 0.035 * hit * d, Math.sin(b * Math.PI + 0.6) * 0.1 * d, -Math.sin(b * Math.PI) * 0.05 * d);
  bChest.position.y = P.chest.y - P.spine.y + shrug;
  // --- cappuccio: annuisce sul battere ---
  const nod = (0.12 * hit - 0.03) * d * (move === 3 ? 1.5 : 1);
  setRot(bNeck, nod + br * 0.01, Math.sin(b * Math.PI * 0.5 + 1) * 0.16 * d, Math.sin(b * Math.PI) * 0.05 * d);
  // --- maniche: partono aperte a 45° (posa del modello); oscillano senza entrare nel corpo ---
  for (const s of [1, -1]) {
    const arm = s > 0 ? armL : armR, up = arm.bones[0], fo = arm.bones[2];
    const alt = 0.5 + 0.5 * Math.sin(b * Math.PI + (s > 0 ? 0 : Math.PI));
    let ax = 0, az = 0, fx = 0;
    if (move === 0) { ax = -0.38 * alt; az = 0.06 * hit; fx = -0.35 - 0.35 * alt; } // pompa avanti e indietro, gomiti piegati
    if (move === 1) { ax = -0.1; az = 0.22 + 0.18 * hit; fx = -0.3 - 0.25 * hit; } // spalle su, maniche larghe
    if (move === 2) { ax = -0.05; az = 0.35 + 0.05 * alt; fx = -0.1; } // giro: maniche aperte
    if (move === 3) { ax = -0.55 - 0.15 * hit; az = -0.05; fx = -0.7 + 0.25 * alt; } // mani avanti a tempo
    setRot(up, ax * d, 0, s * (az * d + br * 0.008));
    setRot(fo, fx * d, 0, 0);
  }
  applyGrab(dt);
}

/* ================= fisica delle catene ================= */
// Per ogni osso, dal padre verso la punta: la punta (in coordinate del mondo) conserva parte della sua velocità,
// viene tirata verso la direzione che le dà il ballo, cade un po' per gravità e, se la stai trascinando,
// segue il dito; poi si rimette alla giusta distanza dalla testa e l'osso ruota per puntarla.
// Passo fisso a 60 Hz, così su ogni schermo la stoffa si muove allo stesso modo.
const STEP = 1 / 60;
const _hd = V(), _nx = V(), _dir = V(), _t = V(), _pw = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _o = V();
let physReady = false, physAcc = 0;
function physics(dt) {
  for (const c of chains) for (const b of c.bones) b.userData.anim.copy(b.quaternion);
  garment.updateMatrixWorld(true);
  grabDelta();
  if (!physReady || dt > 0.25) { solve(0, true); physReady = true; physAcc = 0; return; }
  physAcc = Math.min(physAcc + dt, STEP * 4);
  let n = 0;
  while (physAcc >= STEP) { physAcc -= STEP; solve(STEP); n++; }
  if (!n) solve(0);
}
function solve(h, reset = false) {
  for (const c of chains) {
    c.bones.forEach((b, i) => {
      const u = b.userData;
      b.parent.getWorldQuaternion(_pw);
      _hd.copy(b.position).applyMatrix4(b.parent.matrixWorld);
      _qa.multiplyQuaternions(_pw, u.anim);
      _dir.copy(u.axis).applyQuaternion(_qa); // dove punterebbe l'osso senza stoffa
      if (reset) { u.cur.copy(_hd).addScaledVector(_dir, u.len); u.prev.copy(u.cur); }
      else if (h > 0) {
        _nx.subVectors(u.cur, u.prev).multiplyScalar(1 - c.drag).add(u.cur).addScaledVector(_dir, c.k * h);
        _nx.y -= c.grav * h;
        const f = u.gf * grab.amt;
        if (f > 0.01) {
          _t.copy(_hd).addScaledVector(_dir, u.len).addScaledVector(grab.D, f);
          // il fondo sollevato si apre verso l'esterno invece di rientrare nel busto
          if (c.out) _t.addScaledVector(_o.copy(c.out).applyQuaternion(grab.q), grab.D.length() * 0.6 * f);
          _nx.lerp(_t, 0.3 * f);
        }
        _nx.sub(_hd); if (_nx.lengthSq() < 1e-12) _nx.copy(_dir);
        // limite d'angolo: la stoffa può staccarsi dalla posa solo fino a un certo punto, così nel giro
        // l'orlo si apre invece di attorcigliarsi e le maniche non si avvolgono sul busto
        _nx.normalize(); _qb.setFromUnitVectors(_dir, _nx);
        const ang = 2 * Math.acos(Math.min(1, Math.abs(_qb.w)));
        const mx = c.max + (c.out ? 0.25 : 0.6) * u.gf * grab.amt; // dove tiri la stoffa può piegarsi di più
        if (ang > mx) _nx.copy(_dir).applyQuaternion(_qc.identity().slerp(_qb, mx / ang));
        _nx.multiplyScalar(u.len).add(_hd);
        u.prev.copy(u.cur); u.cur.copy(_nx);
      }
      _t.subVectors(u.cur, _hd).normalize().applyQuaternion(_qb.copy(_qa).invert());
      b.quaternion.copy(u.anim).multiply(_qb.setFromUnitVectors(u.axis, _t));
      b.updateMatrixWorld(true);
    });
  }
}

/* ================= camera e coreografia dello scroll ================= */
// p: 0 fronte · 1 retro · 2 cappuccio da vicino · 3 balla. Su desktop la felpa sta a destra del testo.
const camT = V(), camP = V();
function stageFor(p) {
  const wide = camera.aspect > 1;
  const side = wide ? 0.55 : 0;
  const seg = [
    { x: side, yaw: 0.0, dist: 3.0, ty: 0.47, h: 0 },
    { x: side, yaw: Math.PI, dist: 2.95, ty: 0.47, h: 0 },
    { x: wide ? 0.34 : 0, yaw: -0.55, dist: 1.45, ty: 0.66, h: 0.05 },
    { x: side, yaw: 0.0, dist: 3.2, ty: 0.45, h: 0 },
  ];
  const i = Math.min(Math.floor(p), seg.length - 2), f = ss(0, 1, p - i);
  const a = seg[i], c = seg[i + 1];
  const o = {}; for (const k in a) o[k] = lerp(a[k], c[k], f);
  if (!wide) { o.dist *= 1.5; o.ty += 0.12 * (1 - Math.abs(o.h) * 10); }
  return o;
}

/* ================= presa: la fisica parte dal punto che tocchi ================= */
// Il punto toccato è l'origine della forza: ogni osso viene tirato verso il dito tanto più quanto è vicino
// a quel punto (e ciò che sta più in fondo sulla stessa catena lo segue), così tirando una manica si muove la
// manica, poi la spalla, il petto, l'orlo e un po' anche l'altra manica. Intanto tutta la felpa pende dal dito
// come un pendolo: ruota attorno al punto preso e oscilla quando lasci. Trascinando fuori dalla felpa la fai girare.
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const grab = {
  on: false, part: null, plane: new THREE.Plane(), start: V(), target: V(), D: V(), q: new THREE.Quaternion(), amt: 0,
  pend: { x: V(), v: V(), t: V() }, move: { x: V(), v: V(), t: V() }, pivot: V(P.chest.x, P.chest.y, P.chest.z),
  yaw: 0, yawV: 0, lastX: 0, dragYaw: false,
};
for (const c of chains) for (const b of c.bones) b.userData.gf = 0;
const COM = V(0, 1.22, -0.03); // baricentro della felpa
function pointerRay(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
const toLocal = (w) => garment.worldToLocal(w.clone()); // coordinate del modello (quelle dei pesi)
function hitGarment(e) {
  pointerRay(e);
  return ray.intersectObjects(pieces, false)[0] || null;
}
// quanto ogni osso sente la presa: gaussiana sulla distanza dal punto toccato al tratto dell'osso,
// poi lungo ogni catena chi sta più in fondo segue almeno quanto chi sta sopra
const _sa = V(), _sb = V();
function setFalloff(p) {
  for (const c of chains) {
    let up = 0;
    c.bones.forEach((b, i) => {
      _sa.subVectors(c.pts[i + 1], c.pts[i]);
      const t = clamp(_sb.subVectors(p, c.pts[i]).dot(_sa) / _sa.lengthSq(), 0, 1);
      const d2 = _sb.copy(c.pts[i]).addScaledVector(_sa, t).distanceToSquared(p);
      up = Math.max(Math.exp(-d2 / (2 * 0.2 * 0.2)), up * 0.97);
      b.userData.gf = c === core ? up * 0.6 : up;
    });
  }
}
function begin(e) {
  const h = hitGarment(e);
  grab.lastX = e.clientX;
  if (!h) { grab.dragYaw = true; return false; }
  const p = toLocal(h.point);
  grab.part = p.y > 1.55 && Math.abs(p.x) < 0.2 ? 'hood' : Math.abs(p.x) > 0.24 ? (p.x > 0 ? 'armL' : 'armR') : p.y < 1.2 ? 'hem' : 'body';
  setFalloff(p); grab.pivot.copy(p);
  grab.on = true; grab.start.copy(p); grab.target.copy(p);
  grab.plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()).negate(), h.point);
  canvas.classList.add('is-grab');
  return true;
}
function move(e) {
  if (grab.dragYaw) { const dx = e.clientX - grab.lastX; grab.lastX = e.clientX; grab.yawV = dx * 0.012; grab.yaw += grab.yawV; return; }
  if (!grab.on) return;
  pointerRay(e);
  const w = ray.ray.intersectPlane(grab.plane, V());
  if (w) grab.target.copy(toLocal(w));
}
function end() { grab.on = false; grab.dragYaw = false; canvas.classList.remove('is-grab'); }
canvas.addEventListener('pointerdown', (e) => { if (begin(e)) canvas.setPointerCapture(e.pointerId); });
addEventListener('pointermove', move);
addEventListener('pointerup', end); addEventListener('pointercancel', end);
// sul telefono: se il dito parte sulla felpa la pagina non scorre, altrimenti lo scroll resta libero
canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t && hitGarment(t)) e.preventDefault(); }, { passive: false });

// spostamento del dito in coordinate del mondo, limitato (serve alla fisica delle catene)
function grabDelta() {
  if (!grab.on) return grab.D.set(0, 0, 0);
  garment.getWorldQuaternion(grab.q);
  grab.D.subVectors(grab.target, grab.start).clampLength(0, 0.5).multiplyScalar(0.65).applyQuaternion(grab.q);
}
const _q = new THREE.Quaternion();
function springStep(s, k, c, dt) {
  s.v.addScaledVector(s.t.clone().sub(s.x).multiplyScalar(k).sub(s.v.clone().multiplyScalar(c)), dt);
  s.x.addScaledVector(s.v, dt);
}
function rotvec(a, b, max) {
  if (a.lengthSq() < 1e-4 || b.lengthSq() < 1e-4) return V();
  _q.setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  const ang = 2 * Math.acos(clamp(_q.w, -1, 1)); if (ang < 1e-5) return V();
  return V(_q.x, _q.y, _q.z).normalize().multiplyScalar(Math.min(ang, max));
}
function applyGrab(dt) {
  dt = Math.min(dt, 1 / 30);
  grab.amt = lerp(grab.amt, grab.on ? 1 : 0, 1 - Math.exp(-dt * (grab.on ? 10 : 4)));
  grab.pend.t.set(0, 0, 0); grab.move.t.set(0, 0, 0);
  if (grab.on) {
    const Dl = grab.target.clone().sub(grab.start).clampLength(0, 0.5);
    // il capo segue il dito solo in parte, e pende: il baricentro resta indietro rispetto al punto preso
    grab.move.t.copy(Dl).multiplyScalar(0.35);
    const a = COM.clone().sub(grab.start), b = a.clone().sub(Dl.clone().multiplyScalar(0.6));
    grab.pend.t.copy(rotvec(a, b, 0.6));
  }
  springStep(grab.move, 45, 6, dt);
  springStep(grab.pend, 32, 3.2, dt); // poco smorzato: quando lasci la felpa oscilla
  // ruota tutta la felpa attorno al punto preso, poi la sposta verso il dito
  const r = grab.pend.x, ang = r.length();
  if (ang > 1e-5) {
    _q.setFromAxisAngle(r.clone().normalize(), ang);
    bRoot.position.sub(grab.pivot).applyQuaternion(_q).add(grab.pivot);
    bRoot.quaternion.premultiply(_q);
  }
  bRoot.position.add(grab.move.x);
  if (!grab.on && grab.amt < 0.01) for (const c of chains) for (const b of c.bones) b.userData.gf = 0;
  // giro libero con inerzia
  if (!grab.dragYaw) { grab.yawV *= Math.exp(-dt * 3); grab.yaw += grab.yawV; }
}

/* ================= ciclo ================= */
const loadEl = $('.js-load');
let pointerX = 0;
addEventListener('pointermove', (e) => { pointerX = (e.clientX / innerWidth) * 2 - 1; });
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const t = now / 1000;
  const p = scrollP();
  pSmooth = fixedP !== null ? fixedP : lerp(pSmooth, p, 1 - Math.exp(-dt * 7));
  rail.style.transform = `translate3d(${-pSmooth * 100}vw,0,0)`;
  bar.style.transform = `scaleX(${pSmooth / (PANELS - 1)})`;
  count.textContent = `0${Math.round(pSmooth) + 1} / 0${PANELS}`;

  // battito: musica vera se c'è, altrimenti un orologio a 120 BPM (solo per l'oscillazione da ferma)
  const sb = songBeat();
  beat = fixedBeat ?? (sb ?? t * 2);
  const want = forceDance || player.playing ? 1 : p > 2.5 ? 0.35 : 0;
  dance = reduced ? 0 : forceDance ? 1 : lerp(dance, want, 1 - Math.exp(-dt * 3));
  animate(t, fixedBeat !== null ? 1 / 60 : dt);

  const st = stageFor(pSmooth);
  garment.position.x = st.x;
  garment.rotation.y = st.yaw + grab.yaw + (grab.on ? 0 : pointerX * 0.12 * (fixedP === null ? 1 : 0));
  // la camera resta quasi al centro: la felpa si sposta di lato e lascia spazio al testo
  const cx = st.x * 0.12;
  camT.set(cx, st.ty, 0);
  camP.set(cx + Math.sin(st.h) * st.dist, st.ty + 0.1 + st.h * 0.6, Math.cos(st.h) * st.dist);
  camera.position.copy(camP); camera.lookAt(camT);
  physics(fixedBeat !== null ? STEP : dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

loadGarment().then(() => {
  loadEl.classList.add('is-off');
  window.__wear = { ready: true, bones: { bRoot, bNeck }, chains, grab, screen: (x, y, z) => { const v = garment.localToWorld(V(x, y, z)).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
  requestAnimationFrame(frame);
}).catch((e) => { loadEl.textContent = 'Could not load the model'; console.error(e); });
if (!q.has('auto')) buffer(TRACKS[0]).catch(() => {});
