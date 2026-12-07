// Livello 2-2 · Inventario 3D. I nove pezzi della console ricostruiti in codice (nessun modello esterno)
// e lasciati fluttuare in un mucchio fisico: il puntatore li spinge, si possono afferrare e lanciare,
// lo scroll li fa sobbalzare. Un clic (o un tocco) su un pezzo lo mette nell'inventario.
// Fisica minima scritta qui: corpi rigidi fatti di sfere, attratti verso il centro, urti con attrito.
import { THREE } from './_shared/engine/core.js';
import { pcbShape, PCB_W, PCB_H } from './console3d.js';

export const PIECE_IDS = ['display', 'joystick', 'buttons', 'shoulder', 'speaker', 'usbc', 'case', 'board', 'chip'];

// ---------------- forme e geometrie ----------------
function rrPath(p, w, h, r, cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}
const rrect = (w, h, r, cx, cy) => rrPath(new THREE.Shape(), w, h, r, cx, cy);
const rrHole = (w, h, r, cx, cy) => rrPath(new THREE.Path(), w, h, r, cx, cy);
const circleHole = (cx, cy, r) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); return p; };
const ext = (shape, depth, bevel = 0.05, segs = 3, curve = 28) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segs, curveSegments: curve });
// tornio: profilo (raggio, altezza) ruotato attorno all'asse, poi girato perché l'asse diventi Z
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg).rotateX(Math.PI / 2);
const cyl = (rt, rb, h, seg = 32) => new THREE.CylinderGeometry(rt, rb, h, seg).rotateX(Math.PI / 2);

/** Unisce più geometrie (stessi attributi) in una sola: meno draw call per piedini e contatti. */
function merge(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const arrs = parts.map((p) => p.attributes[name].array);
    const f = new Float32Array(arrs.reduce((a, b) => a + b.length, 0));
    let o = 0;
    arrs.forEach((a) => { f.set(a, o); o += a.length; });
    out.setAttribute(name, new THREE.BufferAttribute(f, parts[0].attributes[name].itemSize));
  }
  return out;
}
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const geoCache = new Map();
const G = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };

// ---------------- texture disegnate in codice ----------------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const texCache = new Map();
const letterTex = (ch, color) => {
  const key = ch + color;
  if (!texCache.has(key)) {
    texCache.set(key, canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = color;
      x.font = "900 84px 'Orbitron', system-ui, sans-serif";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(ch, w / 2, h / 2 + 4);
    }));
  }
  return texCache.get(key);
};
const chipTex = () => G('tex:chip', () => canvasTex(256, 256, (x, w) => {
  x.fillStyle = '#16161b';
  x.fillRect(0, 0, w, w);
  x.fillStyle = '#4a4a55';
  x.beginPath();
  x.arc(40, 40, 14, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#8c8c98';
  x.textAlign = 'center';
  x.font = "900 46px 'Orbitron', system-ui, sans-serif";
  x.fillText('ESP32', w / 2, 128);
  x.font = "700 30px 'Orbitron', system-ui, sans-serif";
  x.fillText('RISC-V', w / 2, 178);
}));

// ---------------- materiali ----------------
// Tre finiture come negli studi 3D: blu saturo opaco, bianco gesso, nero lucido.
const FINISH = ['blue', 'white', 'black'];
function makeMaterials(screenTex, pcbTex) {
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const m = {
    blue: P({ color: 0x2140e8, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    white: P({ color: 0xeeeef2, roughness: 0.52, clearcoat: 0.2, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.6 }),
    black: P({ color: 0x101014, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xd6d9e0, metalness: 1, roughness: 0.24 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe2b24c, metalness: 1, roughness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1b1b21, roughness: 0.85 }),
    paper: new THREE.MeshStandardMaterial({ color: 0x24242c, roughness: 0.92 }),
    paperW: new THREE.MeshStandardMaterial({ color: 0xdedee4, roughness: 0.9 }),
    flex: new THREE.MeshStandardMaterial({ color: 0xd88b22, roughness: 0.4, metalness: 0.15 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x1847c2, roughness: 0.55 }),
    screen: P({ color: 0xffffff, map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.85, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04 }),
    photo: new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.5, alphaTest: 0.5, transparent: false }),
    chipTop: new THREE.MeshStandardMaterial({ map: chipTex(), roughness: 0.35 }),
  };
  m.decal = new Map();
  m.letter = (ch, onFinish) => {
    const color = onFinish === 'white' ? '#2140e8' : '#f2f2f5';
    const key = ch + onFinish;
    if (!m.decal.has(key)) m.decal.set(key, new THREE.MeshStandardMaterial({ map: letterTex(ch, color), transparent: true, roughness: 0.4, depthWrite: false }));
    return m.decal.get(key);
  };
  return m;
}
// colore "complementare" per le parti in due tinte
const pair = (f) => (f === 'blue' ? 'white' : f === 'white' ? 'black' : 'blue');

// ---------------- i nove pezzi ----------------
const BUILD = {
  display(M, f) {
    return [
      [G('disp:carrier', () => ext(rrect(2.2, 1.72, 0.12), 0.1, 0.04)), M[f]],
      [G('disp:frame', () => ext(rrect(1.9, 1.46, 0.05), 0.08, 0.02).translate(0, 0.04, 0.14)), M.black],
      [G('disp:screen', () => new THREE.PlaneGeometry(1.64, 1.22).translate(0, 0.04, 0.245)), M.screen],
      [G('disp:flex', () => box(0.66, 0.46, 0.02, 0, -1.02, 0.03)), M.flex],
      [G('disp:pins', () => merge(Array.from({ length: 9 }, (_, i) => box(0.07, 0.07, 0.2, -0.6 + i * 0.15, 0.76, 0.2)))), M.gold],
    ];
  },
  joystick(M, f) {
    const cap = pair(f);
    return [
      [G('joy:base', () => ext(rrect(1.32, 1.32, 0.16), 0.32, 0.04)), M[f]],
      [G('joy:legs', () => merge([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.12, 0.12, 0.22, a * 0.52, b * 0.52, -0.12)))), M.metal],
      [G('joy:stem', () => cyl(0.17, 0.17, 0.34).translate(0, 0, 0.52)), M.metal],
      [G('joy:cap', () => lathe([[0.001, 0], [0.64, 0], [0.67, 0.06], [0.67, 0.16], [0.61, 0.24], [0.48, 0.25], [0.3, 0.2], [0.001, 0.17]]).translate(0, 0, 0.66)), M[cap]],
      [G('joy:rings', () => merge([new THREE.TorusGeometry(0.33, 0.024, 8, 48).translate(0, 0, 0.88), new THREE.TorusGeometry(0.5, 0.024, 8, 48).translate(0, 0, 0.9)])), M[f === 'black' ? 'metal' : 'black']],
    ];
  },
  buttons(M, f, k) {
    const ch = k % 2 ? 'B' : 'A';
    return [
      [G('btn:skirt', () => cyl(0.72, 0.72, 0.08, 48)), f === 'black' ? M.metal : M.black],
      [G('btn:cap', () => lathe([[0.001, 0], [0.56, 0], [0.57, 0.28], [0.53, 0.36], [0.45, 0.405], [0.001, 0.415]]).translate(0, 0, 0.04)), M[f]],
      [G('btn:decal', () => new THREE.CircleGeometry(0.4, 32).translate(0, 0, 0.458)), M.letter(ch, f)],
    ];
  },
  shoulder(M, f, k) {
    const ch = k % 2 ? 'R' : 'L';
    return [
      [G('sh:body', () => ext(rrect(2.36, 0.7, 0.32), 0.5, 0.08, 4)), M[f]],
      [G('sh:grip', () => merge([0, 1, 2].map((i) => box(0.06, 0.5, 0.05, 0.34 + i * 0.2, 0, 0.6)))), M[pair(f)]],
      [G('sh:decal', () => new THREE.PlaneGeometry(0.5, 0.5).translate(-0.66, 0, 0.583)), M.letter(ch, f)],
    ];
  },
  speaker(M, f) {
    return [
      [G('spk:plate', () => cyl(0.8, 0.8, 0.07, 56)), M[f]],
      [G('spk:rim', () => new THREE.TorusGeometry(0.72, 0.07, 12, 56).translate(0, 0, 0.06)), M[f]],
      [G('spk:cone', () => lathe([[0.66, 0.08], [0.5, 0.0], [0.3, -0.07], [0.22, -0.06]], 56).translate(0, 0, 0.12)), f === 'black' ? M.paperW : M.paper],
      [G('spk:surround', () => new THREE.TorusGeometry(0.64, 0.045, 10, 56).translate(0, 0, 0.19)), M.rubber],
      [G('spk:dust', () => lathe([[0.001, 0.1], [0.14, 0.09], [0.21, 0.04], [0.24, -0.02]], 40).translate(0, 0, 0.12)), M[pair(f)]],
      [G('spk:magnet', () => merge([cyl(0.36, 0.36, 0.3, 40).translate(0, 0, -0.2), cyl(0.4, 0.4, 0.05, 40).translate(0, 0, -0.37)])), M.metal],
    ];
  },
  usbc(M, f) {
    const shell = () => { const s = rrect(0.58, 0.24, 0.12); s.holes.push(rrHole(0.46, 0.13, 0.065)); return ext(s, 0.42, 0, 1, 20).translate(0, 0, -0.42); };
    return [
      [G('usb:boot', () => ext(rrect(0.74, 0.42, 0.19), 0.95, 0.06, 3)), M[f]],
      [G('usb:shell', shell), M.metal],
      [G('usb:tongue', () => box(0.3, 0.04, 0.34, 0, 0, -0.22)), M.black],
      [G('usb:relief', () => cyl(0.13, 0.19, 0.36, 24).translate(0, 0, 1.18)), M[f]],
      [G('usb:cable', () => cyl(0.11, 0.11, 0.9, 20).translate(0, 0, 1.8)), M[f === 'white' ? 'white' : 'black']],
    ];
  },
  case(M, f) {
    const shell = () => {
      const s = rrect(2.8, 1.36, 0.58);
      s.holes.push(rrHole(1.0, 0.74, 0.05, 0, 0.04), circleHole(-0.96, 0, 0.25), circleHole(0.9, 0.17, 0.13), circleHole(1.1, -0.1, 0.13));
      return ext(s, 0.34, 0.07, 4);
    };
    return [
      [G('case:shell', shell), M[f]],
      [G('case:inner', () => ext(rrect(2.5, 1.12, 0.45), 0.06, 0).translate(0, 0, 0.02)), M.black],
      [G('case:screen', () => new THREE.PlaneGeometry(0.98, 0.72).translate(0, 0.04, 0.09)), M.screen],
      [G('case:keys', () => merge([cyl(0.2, 0.2, 0.36, 28).translate(-0.96, 0, 0.2), cyl(0.1, 0.1, 0.34, 20).translate(0.9, 0.17, 0.2), cyl(0.1, 0.1, 0.34, 20).translate(1.1, -0.1, 0.2)])), M[pair(f)]],
    ];
  },
  board(M) {
    const s = 2.9 / PCB_W;
    return [
      [G('pcb:body', () => ext(pcbShape(), 0.1, 0.025, 2).scale(s, s, 1)), M.pcb],
      [G('pcb:photo', () => new THREE.ShapeGeometry(pcbShape(), 24).scale(s, s, 1).translate(0, 0, 0.127)), M.photo],
      [G('pcb:back', () => new THREE.ShapeGeometry(pcbShape(), 24).scale(s, s, 1).rotateY(Math.PI).translate(0, 0, -0.027)), M.pcb],
    ];
  },
  chip(M) {
    const pins = () => {
      const g = [];
      for (let i = 0; i < 8; i++) {
        const o = -0.42 + i * 0.12;
        g.push(box(0.07, 0.26, 0.03, o, 0.62, 0.02), box(0.07, 0.26, 0.03, o, -0.62, 0.02), box(0.26, 0.07, 0.03, 0.62, o, 0.02), box(0.26, 0.07, 0.03, -0.62, o, 0.02));
      }
      return merge(g);
    };
    return [
      [G('chip:body', () => ext(rrect(1.12, 1.12, 0.05), 0.16, 0.025, 2)), M.black],
      [G('chip:top', () => new THREE.PlaneGeometry(1.06, 1.06).translate(0, 0, 0.187)), M.chipTop],
      [G('chip:pins', pins), M.metal],
    ];
  },
};

// ---------------- ambiente di luce: uno studio con soft box, generato in codice ----------------
function studioEnv(renderer) {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x24242a, side: THREE.BackSide })));
  const panel = (w, h, pos, k, tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(7, 3, [0, 5.8, 1], 5);            // soft box dall'alto
  panel(3, 5, [-5.8, 1, 2], 3);           // finestra a sinistra
  panel(2.2, 5, [5.8, -0.5, 1], 1.6);     // riempimento a destra
  panel(6, 1.4, [0, 1.5, -5.8], 2.2);     // controluce
  panel(5, 1, [0, -5.8, 2], 0.6, 0x9fb4ff); // rimbalzo freddo dal basso
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0.04).texture;
  pm.dispose();
  return tex;
}

// ---------------- corpi rigidi a sfere ----------------
const V = () => new THREE.Vector3();
function spheresFor(size) {
  // le sfere coprono il pezzo lungo le due dimensioni maggiori
  const axes = [['x', size.x], ['y', size.y], ['z', size.z]].sort((a, b) => b[1] - a[1]);
  const [A, B, C] = axes;
  const r = Math.max(C[1] / 2, B[1] * 0.27);
  const na = Math.max(1, Math.round(A[1] / (2 * r)));
  const nb = Math.max(1, Math.round(B[1] / (2 * r)));
  const out = [];
  for (let i = 0; i < na; i++) {
    for (let j = 0; j < nb; j++) {
      const o = V();
      o[A[0]] = na === 1 ? 0 : -(A[1] / 2 - r) + (i * (A[1] - 2 * r)) / (na - 1);
      o[B[0]] = nb === 1 ? 0 : -(B[1] / 2 - r) + (j * (B[1] - 2 * r)) / (nb - 1);
      out.push({ o, r, c: V() });
    }
  }
  return out;
}

export function initInventory({ stage, canvas, tip, mobile = false, reduced = false, onPick, onHover }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 80);
  camera.position.set(0, 0, 17);

  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(-7, 10, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 2, far: 50 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9d4ff, 1.1);
  rim.position.set(8, -3, -6);
  scene.add(rim);

  const loader = new THREE.TextureLoader();
  const loadTex = (url) => {
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const screenTex = loadTex('media/official/screen-prg32.webp');
  const pcbTex = loadTex('media/official/pcb-prg32-1024.webp');
  pcbTex.repeat.set(1 / PCB_W, 1 / PCB_H);
  pcbTex.offset.set(0.5, 0.5);
  const M = makeMaterials(screenTex, pcbTex);

  // ---- i corpi: ogni tipo in più copie, con le tre finiture che si alternano ----
  const copies = mobile ? 3 : 5;
  const bodies = [];
  PIECE_IDS.forEach((id, t) => {
    for (let k = 0; k < copies; k++) {
      const f = FINISH[(t + k) % 3];
      const g = new THREE.Group();
      BUILD[id](M, f, k).forEach(([geo, mat]) => {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = mesh.receiveShadow = !(mat.transparent);
        g.add(mesh);
      });
      // centra il pezzo sul suo baricentro visivo
      const bb = new THREE.Box3().setFromObject(g);
      const c = bb.getCenter(V());
      g.children.forEach((ch) => ch.position.sub(c));
      const size = bb.getSize(V());
      const holder = new THREE.Group();
      holder.add(g);
      scene.add(holder);
      const spheres = spheresFor(size);
      const R = size.length() / 2;
      bodies.push({
        id, f, k, holder, inner: g, spheres, R, size: Math.max(size.x, size.y, size.z),
        I: 0.3 * R * R,
        p: V(), v: V(), w: V(), q: new THREE.Quaternion(),
        pop: 0, scale: 1,
      });
    }
  });

  // ---- disposizione: tutti fuori campo in alto, poi piovono nel mucchio ----
  let aspect = 1.6;
  const scatter = (rain) => {
    bodies.forEach((b, i) => {
      const a = (i / bodies.length) * Math.PI * 2 * 3.7;
      const rad = 1 + Math.random() * 3.2;
      b.p.set(Math.cos(a) * rad * Math.min(aspect, 1.8), Math.sin(a) * rad * 0.7, (Math.random() - 0.5) * 3);
      if (rain) { b.p.y += 11 + Math.random() * 12; b.p.x *= 1.4; }
      b.v.set(0, rain ? -4 - Math.random() * 4 : 0, 0);
      b.q.setFromEuler(new THREE.Euler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28));
      b.w.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    });
  };
  scatter(!reduced);

  // ---- puntatore ----
  const ray = new THREE.Ray();
  const ndc = new THREE.Vector2();
  const ptr = { in: false, x: 0, y: 0, last: 0, hit: V(), prev: V(), vel: V(), down: null, ghost: false };
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let hovered = null;
  let grabbed = null;
  let spot = null;
  let spotUntil = 0;
  let scrollV = 0;
  const grabPlane = new THREE.Plane();
  const grabTarget = V();

  const setRay = (x, y) => {
    ndc.set(x * 2 - 1, -(y * 2 - 1));
    ray.origin.copy(camera.position);
    ray.direction.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position).normalize();
  };
  const pick = () => {
    let best = null, bestT = Infinity;
    const oc = V();
    for (const b of bodies) {
      for (const s of b.spheres) {
        oc.subVectors(s.c, ray.origin);
        const tca = oc.dot(ray.direction);
        if (tca < 0) continue;
        const d2 = oc.lengthSq() - tca * tca;
        const rr = s.r * 1.08;
        if (d2 > rr * rr) continue;
        const t = tca - Math.sqrt(rr * rr - d2);
        if (t < bestT) { bestT = t; best = b; }
      }
    }
    return best;
  };
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  canvas.addEventListener('pointermove', (e) => {
    [ptr.x, ptr.y] = local(e);
    ptr.in = true;
    ptr.ghost = false;
    ptr.last = performance.now();
  });
  canvas.addEventListener('pointerleave', () => { ptr.in = false; if (!grabbed) setHover(null); });
  canvas.addEventListener('pointerdown', (e) => {
    [ptr.x, ptr.y] = local(e);
    ptr.in = true;
    ptr.last = performance.now();
    setRay(ptr.x, ptr.y);
    const b = pick();
    ptr.down = { t: performance.now(), x: e.clientX, y: e.clientY, b };
    if (!b) return;
    if (e.pointerType === 'mouse') {
      grabbed = b;
      grabPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()).negate(), b.p);
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    } else {
      // variante touch: il tocco dà una spinta al pezzo (il trascinamento resta allo scroll della pagina)
      b.v.add(V().copy(ray.direction).multiplyScalar(6)).add(V(0, 5, 0));
      b.w.add(V((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14));
    }
  });
  const release = (e) => {
    const d = ptr.down;
    ptr.down = null;
    if (grabbed) { try { canvas.releasePointerCapture(e.pointerId); } catch { /* già rilasciato */ } }
    const was = grabbed;
    grabbed = null;
    canvas.style.cursor = hovered ? 'grab' : '';
    if (d && d.b && performance.now() - d.t < 320 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) {
      celebrate(d.b.id);
      onPick && onPick(d.b.id);
    } else if (was) {
      // lancio: il pezzo parte con la velocità del puntatore
      was.v.add(V().copy(ptr.vel).multiplyScalar(0.9));
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', (e) => { grabbed = null; ptr.down = null; ptr.in = false; release(e); });

  const setHover = (b) => {
    if (b === hovered) return;
    hovered = b;
    if (!grabbed) canvas.style.cursor = b ? 'grab' : '';
    onHover && onHover(b ? b.id : null);
    tip.classList.toggle('is-on', !!b);
    if (b) tip.dataset.piece = b.id;
  };

  function celebrate(id) {
    bodies.forEach((b) => {
      if (b.id !== id) return;
      b.pop = 1;
      b.v.add(V((Math.random() - 0.5) * 3, 4 + Math.random() * 3, 5));
      b.w.add(V((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10));
    });
    spot = id;
    spotUntil = performance.now() + 1600;
  }

  // ---- passo di simulazione ----
  const K = 3.2;
  const tmp = { d: V(), n: V(), cp: V(), ra: V(), rb: V(), va: V(), vb: V(), rel: V(), t: V(), x1: V(), x2: V(), f: V(), oc: V() };
  // vetrina: le copie del pezzo scelto si mettono in fila davanti al mucchio, rivolte alla camera
  const SHOW_Z = 4.5;
  const PRESENT = { usbc: [0.35, Math.PI / 2, 0], shoulder: [-0.5, 0, 0], board: [-0.25, 0, 0] };
  const qT = new THREE.Quaternion(), qI = new THREE.Quaternion(), eul = new THREE.Euler();
  const slot = V();
  const isLit = (b) => spot && b.id === spot && b.k < showN;
  const integrate = (dt, now) => {
    const sx = aspect > 1 ? 1 / Math.pow(aspect * 0.92, 2) : 1;
    const ghostOn = !ptr.in && !reduced && !grabbed;
    const back = spot ? -3 : 0;
    for (const b of bodies) {
      // attrazione verso un ellissoide schiacciato sulla forma del riquadro
      const lit = isLit(b);
      if (lit) {
        const gap = Math.min(b.size * 1.25, (showW * 0.82) / showN);
        slot.set((b.k - (showN - 1) / 2) * gap, 0.15 + Math.sin(now / 600 + b.k) * 0.12, SHOW_Z);
        tmp.f.subVectors(slot, b.p).multiplyScalar(26).addScaledVector(b.v, -7);
        // molla d'orientamento verso la posa di presentazione, che oscilla piano
        const pr = PRESENT[b.id] || [-0.3, 0, 0];
        qT.setFromEuler(eul.set(pr[0], pr[1] + Math.sin(now / 900 + b.k * 1.3) * 0.45, pr[2]));
        qI.copy(b.q).invert();
        qT.multiply(qI);
        if (qT.w < 0) qT.set(-qT.x, -qT.y, -qT.z, -qT.w);
        const ang = 2 * Math.acos(Math.min(1, qT.w));
        const sn = Math.sqrt(Math.max(1e-8, 1 - qT.w * qT.w));
        tmp.x2.set(qT.x / sn, qT.y / sn, qT.z / sn).multiplyScalar(ang * 40).addScaledVector(b.w, -10);
        b.w.addScaledVector(tmp.x2, dt);
      } else {
        tmp.f.set(-b.p.x * K * sx, -b.p.y * K, -(b.p.z - back) * K * 1.3);
      }
      tmp.f.y -= scrollV * 0.9;
      b.v.addScaledVector(tmp.f, dt);
      // il puntatore (o il "fantasma" che vaga quando nessuno muove il mouse) spinge via i pezzi
      if ((ptr.in || ghostOn) && b !== grabbed) {
        const strength = ptr.in ? 1 : 0.45;
        for (const s of b.spheres) {
          tmp.oc.subVectors(s.c, ray.origin);
          const tca = tmp.oc.dot(ray.direction);
          tmp.d.copy(ray.direction).multiplyScalar(tca).add(ray.origin);
          tmp.n.subVectors(s.c, tmp.d);
          const dist = tmp.n.length();
          const reach = 1.5 + s.r;
          if (dist > reach || dist < 1e-4) continue;
          const k = 1 - dist / reach;
          tmp.n.multiplyScalar(1 / dist);
          tmp.f.copy(tmp.n).multiplyScalar(70 * k * k * strength).addScaledVector(ptr.vel, 1.6 * k * strength);
          b.v.addScaledVector(tmp.f, dt / b.spheres.length);
          tmp.ra.subVectors(s.c, b.p);
          tmp.x1.crossVectors(tmp.ra, tmp.f);
          b.w.addScaledVector(tmp.x1, dt / (b.I * b.spheres.length));
        }
      }
      if (b === grabbed) {
        if (ray.intersectPlane(grabPlane, grabTarget)) {
          tmp.f.subVectors(grabTarget, b.p).multiplyScalar(120).addScaledVector(b.v, -18);
          b.v.addScaledVector(tmp.f, dt);
        }
      }
      const damp = Math.exp(-(lit ? 3.5 : 1.9) * dt);
      b.v.multiplyScalar(damp);
      b.w.multiplyScalar(Math.exp(-1.4 * dt));
      b.p.addScaledVector(b.v, dt);
      const wl = b.w.length();
      if (wl > 1e-5) {
        const dq = new THREE.Quaternion().setFromAxisAngle(tmp.x1.copy(b.w).multiplyScalar(1 / wl), wl * dt);
        b.q.premultiply(dq).normalize();
      }
      for (const s of b.spheres) s.c.copy(s.o).applyQuaternion(b.q).add(b.p);
    }
    // urti tra pezzi (fase larga con la sfera che contiene il pezzo, poi sfera per sfera)
    for (let i = 0; i < bodies.length; i++) {
      const A = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const B = bodies[j];
        const rr0 = A.R + B.R;
        if (A.p.distanceToSquared(B.p) > rr0 * rr0) continue;
        if (spot && isLit(A) !== isLit(B)) continue;
        for (const sa of A.spheres) {
          for (const sb of B.spheres) {
            tmp.d.subVectors(sb.c, sa.c);
            const rr = sa.r + sb.r;
            const d2 = tmp.d.lengthSq();
            if (d2 >= rr * rr) continue;
            const dist = Math.sqrt(d2) || 1e-4;
            tmp.n.copy(tmp.d).multiplyScalar(1 / dist);
            const pen = rr - dist;
            // correzione di posizione morbida
            const corr = pen * 0.35;
            if (A !== grabbed) A.p.addScaledVector(tmp.n, -corr);
            if (B !== grabbed) B.p.addScaledVector(tmp.n, corr);
            // impulso nel punto di contatto
            tmp.cp.copy(sa.c).addScaledVector(tmp.n, sa.r - pen / 2);
            tmp.ra.subVectors(tmp.cp, A.p);
            tmp.rb.subVectors(tmp.cp, B.p);
            tmp.va.crossVectors(A.w, tmp.ra).add(A.v);
            tmp.vb.crossVectors(B.w, tmp.rb).add(B.v);
            tmp.rel.subVectors(tmp.vb, tmp.va);
            const vn = tmp.rel.dot(tmp.n);
            if (vn >= 0) continue;
            const ran = tmp.x1.crossVectors(tmp.ra, tmp.n);
            const rbn = tmp.x2.crossVectors(tmp.rb, tmp.n);
            const jn = (-(1 + 0.25) * vn) / (2 + ran.lengthSq() / A.I + rbn.lengthSq() / B.I);
            A.v.addScaledVector(tmp.n, -jn);
            B.v.addScaledVector(tmp.n, jn);
            A.w.addScaledVector(ran, -jn / A.I);
            B.w.addScaledVector(rbn, jn / B.I);
            // attrito
            tmp.t.copy(tmp.rel).addScaledVector(tmp.n, -vn);
            const tl = tmp.t.length();
            if (tl > 1e-4) {
              tmp.t.multiplyScalar(1 / tl);
              const rat = tmp.x1.crossVectors(tmp.ra, tmp.t);
              const rbt = tmp.x2.crossVectors(tmp.rb, tmp.t);
              const jt = Math.min(0.35 * jn, tl / (2 + rat.lengthSq() / A.I + rbt.lengthSq() / B.I));
              A.v.addScaledVector(tmp.t, jt);
              B.v.addScaledVector(tmp.t, -jt);
              A.w.addScaledVector(rat, jt / A.I);
              B.w.addScaledVector(rbt, -jt / B.I);
            }
          }
        }
      }
    }
    if (spot && now > spotUntil && !legendSpot) spot = null;
  };

  // ---- ciclo: gira solo quando il riquadro è a schermo ----
  let running = false, raf = 0, last = 0, started = false, legendSpot = false, showN = 3, showW = 10;
  const proj = V();
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    // raggio del puntatore (vero o fantasma)
    if (ptr.in || grabbed) setRay(ptr.x, ptr.y);
    else if (!reduced) {
      const t = now / 1000;
      setRay(0.5 + 0.36 * Math.sin(t * 0.37), 0.5 + 0.3 * Math.sin(t * 0.61 + 1.2));
      ptr.ghost = true;
    }
    plane.constant = 0;
    if (ray.intersectPlane(plane, ptr.hit)) {
      tmp.f.subVectors(ptr.hit, ptr.prev).multiplyScalar(1 / dt);
      if (tmp.f.length() > 40) tmp.f.setLength(40);
      ptr.vel.lerp(tmp.f, 0.35);
      ptr.prev.copy(ptr.hit);
    }
    if (!ptr.in && !grabbed) ptr.vel.multiplyScalar(0.5);
    const sub = 3;
    for (let i = 0; i < sub; i++) integrate(dt / sub, now);
    scrollV *= 0.88;

    // hover e cartellino
    if (ptr.in && !grabbed && performance.now() - ptr.last < 4000) setHover(pick());
    else if (!grabbed && !ptr.in) setHover(null);
    const shown = grabbed || hovered;
    if (shown) {
      proj.copy(shown.p).project(camera);
      const r = canvas.getBoundingClientRect();
      const x = Math.max(70, Math.min(r.width - 70, (proj.x * 0.5 + 0.5) * r.width));
      const y = Math.max(40, (-proj.y * 0.5 + 0.5) * r.height - 70);
      tip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }

    for (const b of bodies) {
      b.pop = Math.max(0, b.pop - dt * 1.6);
      const target = (b === hovered || b === grabbed ? 1.08 : 1) + Math.sin(b.pop * Math.PI) * 0.3;
      b.scale += (target - b.scale) * Math.min(1, dt * 12);
      b.holder.position.copy(b.p);
      b.holder.quaternion.copy(b.q);
      b.holder.scale.setScalar(b.scale);
    }
    renderer.render(scene, camera);
  };
  const play = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  const resize = () => {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    // il mucchio riempie il riquadro: in verticale si allontana la camera
    camera.position.z = aspect < 1 ? 17 + (1 - aspect) * 16 : 17;
    camera.updateProjectionMatrix();
    showN = aspect < 1.1 ? 1 : 3;
    showW = 2 * (camera.position.z - SHOW_Z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect;
  };
  resize();
  new ResizeObserver(resize).observe(stage);

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!started) { started = true; scatter(!reduced); }
      play();
    } else stop();
  }, { threshold: 0.12 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  return {
    kick(v) { if (!reduced) scrollV = Math.max(-30, Math.min(30, scrollV + v * 0.12)); },
    spotlight(id) { spot = id; legendSpot = !!id; if (id) spotUntil = performance.now() + 99999; },
    celebrate,
  };
}
