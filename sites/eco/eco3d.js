// ECO — la cuffia "Eco Uno" in 3D, costruita in codice (nessun file esterno).
// Forme semplici e tinte piene: archetto, due astine per lato, due padiglioni fatti di cinque strati
// (piatto, scocca, driver, griglia, cuscinetto). Il padiglione destro può aprirsi lungo il suo asse.
// Un solo canvas fisso e trasparente: la pagina dice dove sta l'oggetto in pixel (posa), qui lo si proietta.
import * as THREE from 'three';

const FOV = 20, DIST = 30;
export const MODEL_H = 2.5;                    // altezza del modello in unità
export const CENTER_Y = -0.145;                // centro verticale del modello
export const CUP = { x: 0.98, y: -0.78 };      // centro di un padiglione (x cambia segno a sinistra)

const span = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const ease = (t) => t * t * (3 - 2 * t);

function toonRamp() {
  // tre toni netti: ombra, mezzo tono, luce. Niente sfumature: resta grafica piatta.
  const t = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

function dotsTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#eae3d2'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#111112';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.beginPath(); g.arc(x * 16 + 8, y * 16 + 8, 3.1, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function createEco3D(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 120);
  camera.position.set(0, 0, DIST);

  // luce ferma rispetto a chi guarda: è l'oggetto che gira sotto la luce
  const key = new THREE.DirectionalLight(0xffffff, 2.55);
  key.position.set(-0.55, 0.9, 1.1);
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.62));

  const ramp = toonRamp();
  const M = {
    body: new THREE.MeshToonMaterial({ color: 0x1e4fcc, gradientMap: ramp }),
    dark: new THREE.MeshToonMaterial({ color: 0x1a1a1d, gradientMap: ramp }),
    paper: new THREE.MeshToonMaterial({ color: 0xeae3d2, gradientMap: ramp }),
    line: new THREE.MeshBasicMaterial({ color: 0x111112 }),
    dots: new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp, map: dotsTexture() }),
  };

  const root = new THREE.Group();
  scene.add(root);
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };

  /* ---- archetto: mezzo anello a sezione larga, con imbottitura, due collari e quattro astine ---- */
  const arc = new THREE.Group();
  root.add(arc);
  const A = Math.PI * 0.95;
  const band = mesh(new THREE.TorusGeometry(1, 0.085, 14, 56, A), M.body, arc);
  band.rotation.z = (Math.PI - A) / 2; band.scale.z = 2.7;
  const pad = mesh(new THREE.TorusGeometry(0.925, 0.05, 10, 40, A * 0.56), M.dark, arc);
  pad.rotation.z = (Math.PI - A * 0.56) / 2; pad.scale.z = 3.3;
  for (const s of [-1, 1]) {
    const collar = mesh(new THREE.BoxGeometry(0.2, 0.2, 0.5), M.body, arc);
    collar.position.set(s * 0.995, 0.02, 0);
    for (const z of [-0.1, 0.1]) {
      const stem = mesh(new THREE.BoxGeometry(0.04, 0.42, 0.075), M.dark, arc);
      stem.position.set(s * 0.995, -0.24, z);
    }
  }

  /* ---- padiglione: cinque strati lungo l'asse x locale (x positivo = verso l'esterno) ---- */
  const G = {
    plate: new THREE.CylinderGeometry(0.5, 0.5, 0.055, 56).rotateZ(-Math.PI / 2),
    groove: new THREE.TorusGeometry(0.355, 0.009, 6, 56).rotateY(Math.PI / 2),
    dot: new THREE.CylinderGeometry(0.036, 0.036, 0.02, 20).rotateZ(-Math.PI / 2),
    shell: new THREE.LatheGeometry([[0, -0.03], [0.6, -0.03], [0.6, 0.1], [0.575, 0.165], [0.525, 0.2], [0, 0.2]].map((p) => new THREE.Vector2(p[0], p[1])), 56).rotateZ(-Math.PI / 2),
    driver: new THREE.CylinderGeometry(0.43, 0.43, 0.045, 48).rotateZ(-Math.PI / 2),
    ringA: new THREE.TorusGeometry(0.31, 0.014, 6, 48).rotateY(Math.PI / 2),
    ringB: new THREE.TorusGeometry(0.21, 0.014, 6, 40).rotateY(Math.PI / 2),
    cap: new THREE.CylinderGeometry(0.11, 0.11, 0.03, 32).rotateZ(-Math.PI / 2),
    grille: new THREE.CylinderGeometry(0.47, 0.47, 0.022, 48).rotateZ(-Math.PI / 2),
    cushion: new THREE.TorusGeometry(0.4, 0.165, 18, 56).rotateY(Math.PI / 2),
  };
  // la griglia mostra i puntini sulle due facce piane: uv ripetute
  G.grille.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2.2; });

  function buildCup(side) {
    const cup = new THREE.Group();
    cup.position.set(side * CUP.x, CUP.y, 0);
    if (side < 0) cup.rotation.y = Math.PI;
    root.add(cup);
    const layer = (x) => { const g = new THREE.Group(); g.position.x = x; g.userData.x = x; cup.add(g); return g; };
    const L = { plate: layer(0.225), shell: layer(0), driver: layer(-0.005), grille: layer(-0.045), cushion: layer(-0.19) };
    mesh(G.plate, M.body, L.plate);
    mesh(G.groove, M.line, L.plate).position.x = 0.028;
    mesh(G.dot, M.line, L.plate).position.set(0.03, -0.25, 0);
    mesh(G.shell, M.body, L.shell);
    mesh(G.driver, M.body, L.driver);
    mesh(G.ringA, M.paper, L.driver).position.x = -0.024;
    mesh(G.ringB, M.paper, L.driver).position.x = -0.024;
    mesh(G.cap, M.paper, L.driver).position.x = -0.03;
    mesh(G.grille, M.dots, L.grille);
    mesh(G.cushion, M.dark, L.cushion).scale.x = 0.8;
    return { cup, L };
  }
  const left = buildCup(-1);
  const right = buildCup(1);

  // esploso del padiglione destro: l'archetto si alza, poi i cinque strati si separano uno dopo l'altro
  const SPREAD = { plate: 1.15, shell: 0.6, driver: 0.08, grille: -0.46, cushion: -1.0 };
  const ORDER = ['plate', 'shell', 'driver', 'grille', 'cushion'];
  let lastEx = -1;
  function explode(e) {
    if (Math.abs(e - lastEx) < 1e-4) return;
    lastEx = e;
    const lift = ease(span(e, 0, 0.4));
    arc.position.y = 0.5 * lift;
    left.cup.position.y = CUP.y + 0.5 * lift;
    left.cup.position.x = -CUP.x - 0.75 * lift;
    arc.position.x = -0.38 * lift;
    arc.rotation.z = 0.1 * lift;
    ORDER.forEach((k, i) => {
      const g = right.L[k];
      g.position.x = g.userData.x + SPREAD[k] * ease(span(e, 0.12 + i * 0.12, 0.52 + i * 0.12));
    });
  }

  let W = 1, H = 1, upp = 1;
  function resize() {
    W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    upp = (2 * DIST * Math.tan((FOV * Math.PI) / 360)) / H;
    sig = '';
  }
  const eul = new THREE.Euler(0, 0, 0, 'ZXY');
  const f = new THREE.Vector3();
  let sig = '';

  /**
   * Posa in pixel dello schermo: x,y = dove cade il punto di fuoco; s = altezza a schermo del modello intero;
   * rx,ry,rz = rotazioni; fx,fy,fz = punto di fuoco nel modello; ex = esploso 0..1; vis = 0..1;
   * body/dark = colori sRGB [r,g,b] 0..1. Disegna solo se qualcosa è cambiato.
   */
  function render(p) {
    const k = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.s.toFixed(1)},${p.rx.toFixed(3)},${p.ry.toFixed(3)},${p.rz.toFixed(3)},${p.fx.toFixed(2)},${p.fy.toFixed(2)},${p.ex.toFixed(3)},${p.vis.toFixed(3)},${p.body.map((v) => v.toFixed(3))},${p.dark[0].toFixed(3)}`;
    if (k === sig) return false;
    sig = k;
    const sc = Math.max(1e-4, (p.s * p.vis * upp) / MODEL_H);
    eul.set(p.rx, p.ry, p.rz);
    root.rotation.copy(eul);
    root.scale.setScalar(sc);
    f.set(p.fx, p.fy, p.fz).applyEuler(eul).multiplyScalar(sc);
    root.position.set((p.x - W / 2) * upp - f.x, (H / 2 - p.y) * upp - f.y, -f.z);
    explode(p.ex);
    M.body.color.setRGB(p.body[0], p.body[1], p.body[2], THREE.SRGBColorSpace);
    M.dark.color.setRGB(p.dark[0], p.dark[1], p.dark[2], THREE.SRGBColorSpace);
    root.visible = p.vis > 0.004;
    renderer.render(scene, camera);
    return true;
  }

  resize();
  window.addEventListener('resize', resize);
  renderer.compile(scene, camera);
  return { render, resize, renderer };
}
