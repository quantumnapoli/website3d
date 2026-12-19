// BRINA — bottiglia 3D procedurale (Three.js, solo codice).
// Profilo tornito con LatheGeometry, etichetta e tappo disegnati su canvas, materiali toon opachi a tinta piena.
// Lunghezza della bottiglia = 1 unità locale, asse lungo = Y (base a -0.5, tappo a +0.5).
// L'ombra è una seconda copia schiacciata sul piano e disegnata una sola volta per pixel con lo stencil (ombra piena al 50%).
import * as THREE from 'three';

const INK = '#14110f', PAPER = '#efe6d6', SUN = '#f39a1e';
const R = 0.124;               // raggio del corpo
const LABEL = { y: -0.155, h: 0.37, arc: 200 };   // centro, altezza e arco dell'etichetta

function toonRamp() {
  const t = new THREE.DataTexture(new Uint8Array([150, 212, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Etichetta: carta, un sole, tre righe lungo l'asse della bottiglia. Nessuna scritta.
function labelTexture() {
  const arcLen = (LABEL.arc * Math.PI / 180) * R;      // sviluppo dell'arco
  const H = 1024, W = Math.round(H * arcLen / LABEL.h);
  return tex(W, H, (g) => {
    const px = H / LABEL.h;                               // pixel per unità
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    g.fillStyle = SUN; g.beginPath(); g.arc(W / 2, H / 2, 0.1 * px, 0, Math.PI * 2); g.fill();
    g.fillStyle = INK;
    for (const o of [-0.018, 0, 0.018]) g.fillRect(W / 2 + o * px - 0.003 * px, 0, 0.006 * px, H);
  });
}

// Retro: una striscia stretta con tre righe (la lista corta) e un piccolo sole.
function backTexture() {
  return tex(360, 512, (g, W, H) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    g.fillStyle = INK;
    [[110, 60, 300], [170, 60, 230], [230, 60, 270]].forEach(([x, y, len]) => g.fillRect(x, y, 22, len));
    g.fillStyle = SUN; g.beginPath(); g.arc(180, 440, 34, 0, Math.PI * 2); g.fill();
  });
}

// Sopra il tappo: lo stesso sole dell'etichetta.
function capTexture() {
  return tex(256, 256, (g, W) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, W, W);
    g.fillStyle = SUN; g.beginPath(); g.arc(W / 2, W / 2, 74, 0, Math.PI * 2); g.fill();
    g.fillStyle = INK;
    for (const o of [-22, 0, 22]) g.fillRect(20, W / 2 + o - 5, W - 40, 10);
  });
}

const v2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));

function geometries() {
  const body = new THREE.LatheGeometry(v2([
    [0, -0.5], [0.108, -0.5], [0.12, -0.492], [R, -0.476], [R, 0.05], [0.121, 0.09], [0.111, 0.128], [0.094, 0.162],
    [0.076, 0.194], [0.062, 0.228], [0.054, 0.268], [0.0505, 0.33], [0.049, 0.43],
  ]), 64);
  const lip = new THREE.LatheGeometry(v2([[0.049, 0.428], [0.057, 0.436], [0.058, 0.458], [0.05, 0.466], [0.04, 0.468], [0, 0.468]]), 48);
  const sleeve = new THREE.LatheGeometry(v2([[0.0965, 0.16], [0.0785, 0.194], [0.0645, 0.228], [0.0565, 0.268], [0.053, 0.33], [0.0515, 0.426]]), 64);
  const a = (LABEL.arc * Math.PI) / 180;
  const label = new THREE.CylinderGeometry(R + 0.0015, R + 0.0015, LABEL.h, 64, 1, true, -a / 2, a);
  const b = (64 * Math.PI) / 180;
  const back = new THREE.CylinderGeometry(R + 0.0015, R + 0.0015, 0.2, 24, 1, true, Math.PI - b / 2, b);
  // tappo a corona: 21 denti sul bordo basso
  const cap = new THREE.CylinderGeometry(0.057, 0.064, 0.036, 42, 1, false);
  const p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0) {
      const ang = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.07 * Math.cos(ang * 21);
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    }
  }
  const capFlat = cap.toNonIndexed();          // facce piatte: i denti si leggono
  capFlat.computeVertexNormals();
  const capTop = new THREE.CircleGeometry(0.0535, 40);
  capTop.rotateX(-Math.PI / 2);
  return { body, lip, sleeve, label, back, cap: capFlat, capTop };
}

// Costruisce la gerarchia: root > yaw > lift > spin > (corpo, etichetta, fascia, bocca, tappo)
function build(geo, mats) {
  const root = new THREE.Group(), yaw = new THREE.Group(), lift = new THREE.Group(), spin = new THREE.Group(), cap = new THREE.Group();
  root.add(yaw); yaw.add(lift); lift.add(spin);
  spin.add(new THREE.Mesh(geo.body, mats.body));
  spin.add(new THREE.Mesh(geo.lip, mats.lip));
  spin.add(new THREE.Mesh(geo.sleeve, mats.sleeve));
  if (mats.label) {
    const l = new THREE.Mesh(geo.label, mats.label); l.position.y = LABEL.y; spin.add(l);
    const bk = new THREE.Mesh(geo.back, mats.back); bk.position.y = -0.16; spin.add(bk);
  }
  cap.add(new THREE.Mesh(geo.cap, mats.cap));
  if (mats.capTop) { const t = new THREE.Mesh(geo.capTop, mats.capTop); t.position.y = 0.0185; cap.add(t); }
  spin.add(cap);
  return { root, yaw, lift, spin, cap };
}

function setPose(o, p) {
  o.yaw.rotation.set(p.tumble, p.yaw, 0);
  o.lift.rotation.z = -Math.PI / 2 * (1 - p.up) + p.roll;
  o.spin.rotation.y = (p.spin * Math.PI) / 180;
  const k = p.capK;
  o.cap.position.set(k * k * 0.42, 0.4595 + k * 1.15, k * 0.25);
  o.cap.rotation.set(k * 3.2, 0, -k * 5.2);
}

export function createBottle(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const FOV = 24, D = 10;
  const H = 2 * D * Math.tan((FOV * Math.PI) / 360);     // altezza visibile sul piano della bottiglia
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(0.5, 1.2, 1.6);
  scene.add(sun);

  const ramp = toonRamp();
  // la bottiglia scrive lo stencil: l'ombra, disegnata dopo, non le passa mai sopra
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: ramp, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, ...o });
  const mats = {
    body: toon({ color: 0xc4600a }),
    lip: toon({ color: 0xf2c078 }),
    sleeve: toon({ color: 0x2e2824, side: THREE.DoubleSide }),
    label: toon({ map: labelTexture(), side: THREE.DoubleSide }),
    back: toon({ map: backTexture() }),
    cap: toon({ color: 0xefe6d6 }),
    capTop: toon({ map: capTexture() }),
  };
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  const geo = geometries();
  const bottle = build(geo, mats);
  const shadow = build(geo, { body: shadowMat, lip: shadowMat, sleeve: shadowMat, cap: shadowMat });
  shadow.root.traverse((m) => { if (m.isMesh) m.renderOrder = 5; });
  scene.add(shadow.root, bottle.root);

  // bollicine piatte che escono dalla bocca quando si stappa
  const bubbles = new THREE.Group();
  const bGeo = new THREE.CircleGeometry(1, 24);
  const bMats = [new THREE.MeshBasicMaterial({ color: 0xefe6d6 }), new THREE.MeshBasicMaterial({ color: 0xf39a1e })];
  const BUB = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(bGeo, bMats[i % 3 === 0 ? 1 : 0]);
    const rnd = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    BUB.push({ m, d: rnd(1) * 0.34, x: (rnd(2) - 0.5) * 0.5, s: 0.012 + rnd(3) * 0.03, w: rnd(4) * 6 });
    m.visible = false; bubbles.add(m);
  }
  bottle.root.add(bubbles);

  let vw = 1, vh = 1, last = '';
  function resize() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    last = '';
  }
  resize();

  /** p: x, y, len (px); up, yaw, roll, tumble, spin (gradi), capK, bub, shx, shy (px), zoom, tx (px) */
  function render(p) {
    const sig = [p.x, p.y, p.len, p.up, p.yaw, p.roll, p.tumble, p.spin, p.capK, p.bub, p.shx, p.shy, p.zoom, p.tx].map((v) => v.toFixed(3)).join('|');
    if (sig === last) return false;
    last = sig;
    const u = H / vh;                                   // unità di scena per pixel
    const s = p.len * u;
    bottle.root.position.set(p.x * u, -p.y * u, 0);
    bottle.root.scale.setScalar(s);
    setPose(bottle, p); setPose(shadow, p);
    shadow.root.position.set((p.x + p.shx) * u, -(p.y + p.shy) * u, -0.02);
    shadow.root.scale.set(s, s, s * 0.001);
    shadow.root.visible = Math.abs(p.shx) + Math.abs(p.shy) > 0.5;
    camera.position.set(p.tx * u, 0, D / p.zoom);
    for (const b of BUB) {
      const t = (p.bub - b.d) / (1 - b.d);
      if (p.bub <= 0 || t <= 0 || t >= 1) { b.m.visible = false; continue; }
      b.m.visible = true;
      b.m.position.set(b.x * t + Math.sin(t * 7 + b.w) * 0.03, 0.47 + t * 0.5, 0.14);
      b.m.scale.setScalar(b.s * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 1.3 + 0.0001);
    }
    renderer.render(scene, camera);
    return true;
  }

  return { render, resize, LABEL, R, camDist: D, fov: FOV };
}
