// ECO — la cuffia "Eco Uno" in 3D, costruita in codice (nessun file esterno).
// Oggetto reale su pagina piatta: materiali fisici (plastica soft-touch, similpelle, metallo satinato), luce d'ambiente
// RoomEnvironment filtrata da PMREM, tone mapping ACES, ombra di contatto morbida.
// Pezzi: fascia dell'archetto (sezione arrotondata estrusa lungo l'arco), imbottitura con cuciture, due cassette con i
// cursori di metallo che scorrono, forcella ad arco con perni, due padiglioni fatti di cinque strati (piatto, scocca,
// driver, griglia forata, cuscinetto). Il padiglione destro può aprirsi lungo il suo asse (esploso).
// Un solo canvas fisso e trasparente: la pagina dice dove sta l'oggetto in pixel (posa), qui lo si proietta.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const FOV = 20, DIST = 30;
export const MODEL_H = 2.5;                    // altezza del modello in unità
export const CENTER_Y = -0.145;                // centro verticale del modello
export const CUP = { x: 0.98, y: -0.78 };      // centro di un padiglione (x cambia segno a sinistra)

const span = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const ease = (t) => t * t * (3 - 2 * t);
const V2 = (x, y) => new THREE.Vector2(x, y);

/* ---------------- texture procedurali ---------------- */

// grana della similpelle: rumore sfocato -> mappa delle normali (pori fini e morbidi)
function grainNormal(size, strength, seed = 7) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let h = new Float32Array(size * size).map(() => rnd());
  const blur = (a) => {
    const o = new Float32Array(a.length);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let t = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += a[((y + j + size) % size) * size + ((x + i + size) % size)];
      o[y * size + x] = t / 9;
    }
    return o;
  };
  h = blur(blur(h));
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * strength;
    const dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * strength;
    const l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// fori della griglia: maschera alfa (bianco = metallo, nero = foro), fori su maglia esagonale, bordo pieno
function holesTexture() {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#000';
  const step = 13, r = 4.1, R = S * 0.445;
  for (let row = 0, y = step / 2; y < S; y += step * 0.866, row++) {
    for (let x = (row % 2) * step / 2; x < S; x += step) {
      if (Math.hypot(x - S / 2, y - S / 2) < R) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// ombra di contatto: macchia radiale morbida
function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  // alphaMap legge il canale verde: gradiente grigio opaco su nero (non trasparenza, che perderebbe il verde)
  for (let i = 0; i <= 10; i++) { const r = i / 10, v = Math.round(255 * (1 - r) ** 2.2); gr.addColorStop(r, `rgb(${v},${v},${v})`); }
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------------- geometrie ---------------- */

// sezione a superellisse (rettangolo dai bordi tondi, normali lisce), in senso antiorario nel piano (N, B)
function superellipse(a, b, e, n = 36) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    out.push([a * Math.sign(c) * Math.abs(c) ** e, b * Math.sign(s) * Math.abs(s) ** e]);
  }
  return out;
}

/**
 * Estrude una sezione lungo un percorso. path(u, P, N, B) scrive punto e riferimento (N x B = tangente).
 * scale(u) restringe la sezione (punte arrotondate); caps chiude i due capi.
 */
function sweep(steps, path, profile, { scale = () => 1, caps = true, uv = [1, 1] } = {}) {
  const m = profile.length, pos = [], uvs = [], idx = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, k = scale(u);
    path(u, P, N, B);
    const ring = [];
    for (let j = 0; j < m; j++) {
      const [a, b] = profile[j];
      ring.push([P.x + (N.x * a + B.x * b) * k, P.y + (N.y * a + B.y * b) * k, P.z + (N.z * a + B.z * b) * k]);
      pos.push(...ring[j]); uvs.push(u * uv[0], (j / m) * uv[1]);
    }
    rings.push({ c: P.toArray(), ring });
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + ((j + 1) % m), c = (i + 1) * m + j, d = (i + 1) * m + ((j + 1) % m);
    idx.push(a, b, c, b, d, c);
  }
  if (caps) {
    for (const [r, flip] of [[rings[0], true], [rings[steps], false]]) {
      const base = pos.length / 3;
      pos.push(...r.c); uvs.push(0.5, 0.5);
      r.ring.forEach((p) => { pos.push(...p); uvs.push(0.5, 0.5); });
      for (let j = 0; j < m; j++) {
        const p0 = base + 1 + j, p1 = base + 1 + ((j + 1) % m);
        if (flip) idx.push(base, p1, p0); else idx.push(base, p0, p1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// arco nel piano xy centrato nell'origine, da th0 a th1 (fascia, imbottitura). N = verso l'esterno, B = -z.
const arcXY = (R, th0, th1) => (u, P, N, B) => {
  const t = th0 + (th1 - th0) * u;
  P.set(R * Math.cos(t), R * Math.sin(t), 0); N.set(Math.cos(t), Math.sin(t), 0); B.set(0, 0, -1);
};
// arco nel piano yz attorno al padiglione (forcella), da davanti a dietro passando sopra. N = esterno, B = -x.
const arcYZ = (x0, cy, R) => (u, P, N, B) => {
  const f = -Math.PI / 2 + Math.PI * u;
  P.set(x0, cy + R * Math.cos(f), R * Math.sin(f)); N.set(0, Math.cos(f), Math.sin(f)); B.set(-1, 0, 0);
};

// profilo tornito con spigoli raccordati: punti [r, asse] e raggio di raccordo per ciascuno
function rounded(pts, seg = 6) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y, rad = 0] = pts[i];
    if (!rad || i === 0 || i === pts.length - 1) { out.push(V2(x, y)); continue; }
    const p = V2(x, y), a = V2(pts[i - 1][0], pts[i - 1][1]), b = V2(pts[i + 1][0], pts[i + 1][1]);
    const da = a.clone().sub(p).normalize(), db = b.clone().sub(p).normalize();
    const p0 = p.clone().addScaledVector(da, rad), p1 = p.clone().addScaledVector(db, rad);
    for (let k = 0; k <= seg; k++) {      // curva quadratica tra p0 e p1 con controllo nello spigolo
      const t = k / seg, u = 1 - t;
      out.push(V2(u * u * p0.x + 2 * u * t * p.x + t * t * p1.x, u * u * p0.y + 2 * u * t * p.y + t * t * p1.y));
    }
  }
  return out;
}
// tornio con asse lungo x (x positivo = verso l'esterno dell'orecchio)
const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts, seg).rotateZ(-Math.PI / 2);

/* ---------------- scena ---------------- */

export function createEco3D(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 120);
  camera.position.set(0, 0, DIST);

  // luce d'ambiente vera (stanza bianca con finestre), poi una chiave calda e un controluce freddo che stacca il bordo
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.035).texture;
  scene.environmentIntensity = 0.62;
  room.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
  key.position.set(-0.6, 0.9, 1.0);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 1.9);
  rim.position.set(0.9, 0.5, -1.0);
  scene.add(key, rim);

  const grain = grainNormal(256, 9);
  const M = {
    // plastica opaca soft-touch: ruvida, con un velo vellutato sui bordi
    body: new THREE.MeshPhysicalMaterial({ color: 0x1e4fcc, roughness: 0.52, metalness: 0, sheen: 0.3, sheenRoughness: 0.5, sheenColor: 0xffffff, clearcoat: 0.06, clearcoatRoughness: 0.6 }),
    // similpelle: grana fine, lucido morbido
    leather: new THREE.MeshPhysicalMaterial({ color: 0x1a1a1d, roughness: 0.5, sheen: 0.8, sheenRoughness: 0.4, sheenColor: 0x9a9aa6, clearcoat: 0.25, clearcoatRoughness: 0.45, normalMap: grain, normalScale: V2(0.55, 0.55) }),
    thread: new THREE.MeshStandardMaterial({ color: 0x4a4a52, roughness: 0.85 }),
    // metallo satinato (cursori, forcella, perni, anello del piatto)
    metal: new THREE.MeshPhysicalMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.3 }),
    // griglia forata, metallo scuro
    grille: new THREE.MeshPhysicalMaterial({ color: 0x3b3c41, metalness: 0.85, roughness: 0.42, alphaMap: holesTexture(), alphaTest: 0.5, side: THREE.DoubleSide }),
    cone: new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.92, side: THREE.DoubleSide }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.75, side: THREE.DoubleSide }),
    gloss: new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x0b0b10, alphaMap: blobTexture(), transparent: true, opacity: 0, depthWrite: false }),
  };

  const root = new THREE.Group();
  scene.add(root);
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };

  // tutto tranne il padiglione destro: nell'esploso si alza e si scosta in blocco
  const rest = new THREE.Group();
  root.add(rest);

  /* ---- archetto: una fascia sola, sezione piatta dai bordi tondi estrusa lungo l'arco ---- */
  const TH0 = 0.2;                                           // i capi della fascia entrano nelle cassette
  const band = sweep(96, arcXY(1.0, TH0, Math.PI - TH0), superellipse(0.042, 0.2, 0.45, 40), { uv: [1, 1] });
  mesh(band, M.body, rest);
  // imbottitura: cuscino separato sotto la fascia, punte che si chiudono morbide, grana sulla similpelle
  const PAD_R = 0.918, PAD_A = 0.98;
  const padProf = superellipse(0.036, 0.155, 0.62, 40);
  const pad = sweep(80, arcXY(PAD_R, Math.PI / 2 - PAD_A, Math.PI / 2 + PAD_A), padProf, {
    caps: false, uv: [14, 2], scale: (u) => Math.sin(Math.PI * u) ** 0.22,
  });
  mesh(pad, M.leather, rest);

  // cuciture: trattini sottili lungo i due bordi della faccia interna dell'imbottitura
  const stitchGeo = new THREE.CapsuleGeometry(0.0042, 0.02, 2, 6);
  const stitches = [];
  const Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Object3D();
  function stitchRun(count, at) {
    const im = new THREE.InstancedMesh(stitchGeo, M.thread, count);
    const P = new THREE.Vector3(), T = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      at(i / (count - 1), P, T);
      tmp.position.copy(P); tmp.quaternion.setFromUnitVectors(Y, T.normalize()); tmp.updateMatrix();
      im.setMatrixAt(i, tmp.matrix);
    }
    stitches.push(im);
    return im;
  }
  for (const z of [-0.118, 0.118]) {
    const a = 0.036 * (1 - Math.abs(z / 0.155) ** (2 / 0.62)) ** (0.62 / 2);   // spessore della sezione a quella z
    rest.add(stitchRun(64, (u, P, T) => {
      const t = Math.PI / 2 - PAD_A * 0.86 + 2 * PAD_A * 0.86 * u, k = Math.sin(Math.PI * (0.07 + 0.86 * u)) ** 0.22;
      const r = PAD_R - a * k - 0.001;
      P.set(r * Math.cos(t), r * Math.sin(t), z * k); T.set(-Math.sin(t), Math.cos(t), 0);
    }));
  }

  /* ---- cassette, cursori, forcelle (per lato) ---- */
  const G = {
    housing: new RoundedBoxGeometry(0.15, 0.24, 0.46, 5, 0.055),
    slider: new RoundedBoxGeometry(0.044, 0.34, 0.13, 3, 0.016),
    tick: new THREE.BoxGeometry(0.006, 0.006, 0.09),
    swivel: new RoundedBoxGeometry(0.1, 0.085, 0.2, 4, 0.035),
    yoke: sweep(64, arcYZ(0, 0, 0.675), superellipse(0.024, 0.026, 0.55, 20), { caps: true }),
    pivot: new THREE.CylinderGeometry(0.052, 0.052, 0.085, 32).rotateX(Math.PI / 2),
    pivotCap: new THREE.CylinderGeometry(0.03, 0.03, 0.09, 24).rotateX(Math.PI / 2),
  };
  const HY = 0.2;                                            // centro delle cassette
  for (const s of [-1, 1]) {
    const hx = s * 0.985;
    mesh(G.housing, M.body, rest).position.set(hx, HY, 0);
    // il cursore esce dalla cassetta: la parte nascosta resta dentro, si vedono le tacche di regolazione
    const sl = mesh(G.slider, M.metal, rest);
    sl.position.set(hx + s * 0.012, -0.02, 0);
    for (let i = 0; i < 4; i++) mesh(G.tick, M.rubber, rest).position.set(hx + s * 0.036, 0.04 - i * 0.032, 0);
    // snodo e forcella ad arco attorno al padiglione, perni davanti e dietro
    const yx = s * 1.035;
    mesh(G.swivel, M.body, rest).position.set(yx, -0.12, 0);
    const yoke = mesh(G.yoke, M.metal, rest);
    yoke.position.set(yx, CUP.y, 0);
    for (const z of [-1, 1]) {
      mesh(G.pivot, M.body, rest).position.set(yx, CUP.y, z * 0.64);
      mesh(G.pivotCap, M.metal, rest).position.set(yx, CUP.y, z * 0.64);
    }
  }

  /* ---- padiglione: cinque strati lungo l'asse x locale (x positivo = verso l'esterno) ---- */
  const C = {
    // piatto esterno: disco a cupola bassa, spigolo raccordato
    plate: lathe(rounded([[0, -0.03], [0.48, -0.03, 0.02], [0.5, 0.0, 0.02], [0.5, 0.014, 0.025], [0.43, 0.046, 0.06], [0, 0.058]])),
    ring: new THREE.TorusGeometry(0.36, 0.011, 12, 96).rotateY(Math.PI / 2),
    led: new THREE.CylinderGeometry(0.028, 0.028, 0.012, 24).rotateZ(-Math.PI / 2),
    // scocca tornita: fondo piatto, fianco dritto, spalla tonda verso il piatto
    shell: lathe(rounded([[0, -0.03], [0.585, -0.03, 0.03], [0.6, 0.0, 0.02], [0.6, 0.09, 0.05], [0.53, 0.2, 0.03], [0, 0.2]])),
    // driver: anello del telaio, cono di carta, bordo in gomma, cupola centrale lucida
    frame: lathe(rounded([[0.33, 0.02], [0.33, -0.02], [0.42, -0.02], [0.44, -0.012, 0.01], [0.44, 0.02, 0.01], [0.33, 0.02]])),
    surround: lathe([...Array(9)].map((_, i) => { const t = (i / 8) * Math.PI; return V2(0.375 - 0.045 * Math.cos(t), -0.02 - 0.022 * Math.sin(t)); })),
    cone: lathe([V2(0.12, 0.0), V2(0.18, -0.004), V2(0.26, -0.012), V2(0.33, -0.02)]),
    dust: lathe([...Array(9)].map((_, i) => { const t = (1 - i / 8) * Math.PI / 2; return V2(0.12 * Math.cos(t), -0.04 * Math.sin(t)); })),
    // griglia forata (i fori sono veri: maschera alfa) e il suo anello
    grille: new THREE.CylinderGeometry(0.47, 0.47, 0.01, 72).rotateZ(-Math.PI / 2),
    grilleRim: new THREE.TorusGeometry(0.47, 0.012, 10, 96).rotateY(Math.PI / 2),
    // cuscinetto: anello di similpelle a sezione di cuscino, tornito
    cushion: (() => {
      const pr = superellipse(0.165, 0.112, 0.62, 48).map(([r, a]) => V2(0.412 + r, a));
      pr.push(pr[0].clone());
      return new THREE.LatheGeometry(pr, 96).rotateZ(-Math.PI / 2);
    })(),
  };
  // la grana della similpelle: ripetuta tutto attorno al cuscinetto
  { const u = C.cushion.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 18, u.getY(i) * 3); }

  function buildCup(side, parent) {
    const cup = new THREE.Group();
    cup.position.set(side * CUP.x, CUP.y, 0);
    if (side < 0) cup.rotation.y = Math.PI;
    parent.add(cup);
    const layer = (x) => { const g = new THREE.Group(); g.position.x = x; g.userData.x = x; cup.add(g); return g; };
    const L = { plate: layer(0.225), shell: layer(0), driver: layer(-0.005), grille: layer(-0.045), cushion: layer(-0.19) };
    mesh(C.plate, M.body, L.plate);
    mesh(C.ring, M.metal, L.plate).position.x = 0.043;
    mesh(C.led, M.gloss, L.plate).position.set(0.05, -0.25, 0);
    mesh(C.shell, M.body, L.shell);
    mesh(C.frame, M.rubber, L.driver);
    mesh(C.surround, M.rubber, L.driver);
    mesh(C.cone, M.cone, L.driver);
    mesh(C.dust, M.gloss, L.driver);
    mesh(C.grille, M.grille, L.grille);
    mesh(C.grilleRim, M.grille, L.grille);
    mesh(C.cushion, M.leather, L.cushion);
    // cucitura sul fianco del cuscinetto, verso l'orecchio
    L.cushion.add(stitchRun(110, (u, P, T) => {
      const t = u * Math.PI * 2, r = 0.412 + 0.162;
      P.set(-0.035, r * Math.cos(t), r * Math.sin(t)); T.set(0, -Math.sin(t), Math.cos(t));
    }));
    return { cup, L };
  }
  const left = buildCup(-1, rest);
  const right = buildCup(1, root);

  /* ---- ombra di contatto: macchie morbide sotto i padiglioni e sotto tutto, sul piano d'appoggio ---- */
  const shadow = new THREE.Group();
  shadow.position.y = -1.43;
  root.add(shadow);
  const blob = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const sAll = mesh(blob, M.shadow, shadow); sAll.scale.set(3.2, 1, 1.25);
  const shM2 = M.shadow.clone();
  for (const s of [-1, 1]) { const b = mesh(blob, shM2, shadow); b.position.x = s * 1.0; b.scale.set(0.95, 1, 1.35); }
  shadow.traverse((o) => { o.renderOrder = -1; });

  // esploso del padiglione destro: il resto si alza e si scosta, poi i cinque strati si separano uno dopo l'altro
  const SPREAD = { plate: 1.15, shell: 0.6, driver: 0.08, grille: -0.46, cushion: -1.0 };
  const ORDER = ['plate', 'shell', 'driver', 'grille', 'cushion'];
  let lastEx = -1;
  function explode(e) {
    if (Math.abs(e - lastEx) < 1e-4) return;
    lastEx = e;
    const lift = ease(span(e, 0, 0.4));
    rest.position.set(-0.55 * lift, 0.45 * lift, 0);
    rest.rotation.z = 0.08 * lift;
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
  const tc = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
  let sig = '';

  /**
   * Posa in pixel dello schermo: x,y = dove cade il punto di fuoco; s = altezza a schermo del modello intero;
   * rx,ry,rz = rotazioni; fx,fy,fz = punto di fuoco nel modello; ex = esploso 0..1; vis = 0..1;
   * sh = ombra d'appoggio 0..1 (facoltativa); body/dark = colori sRGB [r,g,b] 0..1. Disegna solo se qualcosa è cambiato.
   */
  function render(p) {
    const sh = p.sh || 0;
    const k = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.s.toFixed(1)},${p.rx.toFixed(3)},${p.ry.toFixed(3)},${p.rz.toFixed(3)},${p.fx.toFixed(2)},${p.fy.toFixed(2)},${p.ex.toFixed(3)},${p.vis.toFixed(3)},${sh.toFixed(2)},${p.body.map((v) => v.toFixed(3))},${p.dark[0].toFixed(3)}`;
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
    M.leather.color.setRGB(p.dark[0], p.dark[1], p.dark[2], THREE.SRGBColorSpace);
    // filo un po' più chiaro della pelle, sempre visibile
    tc.setRGB(Math.min(1, p.dark[0] * 1.9 + 0.09), Math.min(1, p.dark[1] * 1.9 + 0.09), Math.min(1, p.dark[2] * 1.9 + 0.1), THREE.SRGBColorSpace);
    M.thread.color.copy(tc);
    // sui colori chiari il velo vellutato si spegne (altrimenti il Gesso sembra polvere)
    const lum = (p.body[0] + p.body[1] + p.body[2]) / 3;
    M.body.sheen = 0.32 * (1 - lum * 0.8);
    M.body.sheenColor.copy(M.body.color).lerp(WHITE, 0.35);
    M.shadow.opacity = 0.3 * sh; shM2.opacity = 0.5 * sh;
    shadow.visible = sh > 0.01;
    root.visible = p.vis > 0.004;
    renderer.render(scene, camera);
    return true;
  }

  resize();
  window.addEventListener('resize', resize);
  renderer.compile(scene, camera);
  return { render, resize, renderer };
}
