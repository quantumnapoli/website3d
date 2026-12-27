// FUCINA — le sei forme come giocattoli veri in vinile morbido (procedurali, solo codice, nessun modello esterno).
// Linguaggio unico: vinile soffiato con vernice lucida (clearcoat), un velo di sheen sui bordi, riflessi d'ambiente
// da una stanza virtuale (RoomEnvironment + PMREM) che scorrono mentre le forme girano. Il fiore è floccato (vellutato).
// Dettagli in geometria: linea di stampo e valvola su stella e anello, fasce in rilievo sulla sfera, scanalature e
// zigrinatura tornite sul disco, cuscinetti in rilievo sul cubo arrotondato. Normali lisce ovunque.
// La scena è ortografica e misurata in pixel CSS: la tela trasparente sta sopra la pagina e ogni forma va dove sta la
// sua maniglia DOM. L'ombra è un'ombra di contatto morbida (piano con sfumatura radiale), coerente con la luce in alto a sinistra.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };

/* ------------------------------------------------------------------ materiali */
// vinile: base lucida ma non specchiata, vernice trasparente sopra, sheen leggero (il «velluto» della plastica morbida)
const VINYL = { roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.12, sheenRoughness: 0.5, sheenColor: '#ffffff' };
const MATS = {
  giallo: { color: '#ffb300' },
  valvolaG: { color: '#ffe17a', roughness: 0.3 },
  blu: { color: '#2440e0', roughness: 0.92, clearcoat: 0.05, clearcoatRoughness: 0.7, sheen: 1, sheenRoughness: 0.3, sheenColor: '#a9b8ff' }, // floccato
  bluLucido: { color: '#8b9dff', roughness: 0.22 },
  ceramica: { color: '#efebf7', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 },
  arancio: { color: '#ff4a0a' },
  viola: { color: '#6f3ff5' },
  ink: { color: '#18181d', roughness: 0.3 },
  teal: { color: '#06a088' },
  etichetta: { color: '#86e8d6', roughness: 0.75, clearcoat: 0.3, clearcoatRoughness: 0.5 },
  lilla: { color: '#9470ff' },
  lillaChiaro: { color: '#e0d5ff', roughness: 0.3 },
  valvolaA: { color: '#fff0e2', roughness: 0.28 },
};

/* ------------------------------------------------------------------ geometrie */
/** Sfuma un profilo radiale chiuso (media mobile circolare): arrotonda punte e gole. */
function blur(R, win, passes) {
  const n = R.length;
  let a = R;
  for (let p = 0; p < passes; p++) {
    const b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = -win; k <= win; k++) s += a[(i + k + n) % n];
      b[i] = s / (win * 2 + 1);
    }
    a = b;
  }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, a[i]);
  for (let i = 0; i < n; i++) a[i] /= max;
  return a;
}

/**
 * Cuscino gonfio: contorno polare R(θ), sezione ellittica dal centro al bordo, due metà speculari che condividono
 * l'anello del bordo (indice unico: normali lisce anche sulla linea di stampo).
 */
function puffy(R, h, M = 20, thin = 0.6) {
  const N = R.length;
  const pos = [0, 0, h, 0, 0, -h];
  const idx = [];
  const top = (i, j) => 2 + (j - 1) * N + (i % N);
  const bot = (i, j) => (j === M ? top(i, M) : 2 + M * N + (j - 1) * N + (i % N));
  for (let side = 0; side < 2; side++) {
    const last = side ? M - 1 : M;
    for (let j = 1; j <= last; j++) {
      const u = (j / M) * Math.PI / 2, t = Math.sin(u), z = h * Math.cos(u) * (side ? -1 : 1);
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2, r = t * R[i];
        const k = 1 + (Math.pow(R[i], thin) - 1) * t;
        pos.push(r * Math.cos(th), r * Math.sin(th), z * k);
      }
    }
  }
  for (let i = 0; i < N; i++) {
    idx.push(0, top(i, 1), top(i + 1, 1));
    idx.push(1, bot(i + 1, 1), bot(i, 1));
    for (let j = 1; j < M; j++) {
      let a = top(i, j), b = top(i + 1, j), c = top(i + 1, j + 1), d = top(i, j + 1);
      idx.push(a, d, c, a, c, b);
      a = bot(i, j); b = bot(i + 1, j); c = bot(i + 1, j + 1); d = bot(i, j + 1);
      idx.push(a, c, d, a, b, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** quota della superficie del cuscino in un punto (per appoggiarci sopra la valvola) */
function puffyZ(R, h, thin, x, y) {
  const N = R.length, th = (Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2);
  const Ri = R[Math.round((th / (Math.PI * 2)) * N) % N], t = Math.min(0.99, Math.hypot(x, y) / Ri);
  return h * Math.sqrt(1 - t * t) * (1 + (Math.pow(Ri, thin) - 1) * t);
}
/** linea di stampo: un cordolo sottile che segue il bordo del cuscino */
function seam(R, r = 0.016) {
  const N = R.length, pts = [];
  for (let i = 0; i < N; i += 2) { const th = (i / N) * Math.PI * 2; pts.push(new THREE.Vector3(R[i] * Math.cos(th), R[i] * Math.sin(th), 0)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), N, r, 8, true);
}
/** valvola da gonfiabile: collarino, tappo e anello; asse lungo z */
function valve(scale = 1) {
  const base = new THREE.CylinderGeometry(0.085, 0.1, 0.05, 28).rotateX(Math.PI / 2).translate(0, 0, 0.02);
  const cap = new THREE.CylinderGeometry(0.06, 0.066, 0.05, 28).rotateX(Math.PI / 2).translate(0, 0, 0.065);
  const ring = new THREE.TorusGeometry(0.075, 0.016, 10, 36).translate(0, 0, 0.045);
  const g = mergeGeometries([base, cap, ring].map((x) => { x.deleteAttribute('uv'); return x; }));
  return g.scale(scale, scale, scale);
}
/** fascia in rilievo su una sfera di raggio 1, tornita attorno all'asse y, con i bordi arrotondati */
function band(y0, y1, lift, segs = 160) {
  const pts = [], K = 26, edge = 5;
  const rs = (y) => Math.sqrt(Math.max(0, 1 - y * y));
  pts.push(new THREE.Vector2(rs(y0) - 0.004, y0));
  for (let k = 0; k <= K; k++) {
    const y = y0 + ((y1 - y0) * k) / K, e = Math.min(1, Math.min(k, K - k) / edge);
    pts.push(new THREE.Vector2(rs(y) + lift * Math.sin((e * Math.PI) / 2), y));
  }
  pts.push(new THREE.Vector2(rs(y1) - 0.004, y1));
  return new THREE.LatheGeometry(pts, segs);
}

const BUILD = {
  // stella gonfia: contorno a cinque punte sfumato, linea di stampo sul bordo, valvola sulla faccia
  stella() {
    const N = 200, a = Math.PI / 5, ro = 1, ri = 0.56;
    const R0 = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / N) * Math.PI * 2 - Math.PI / 2;
      const m = ((x % (2 * a)) + 2 * a) % (2 * a);
      const f = m <= a ? m : 2 * a - m;
      R0[i] = (ro * ri * Math.sin(a)) / (ri * Math.sin(a - f) + ro * Math.sin(f));
    }
    const R = blur(R0, 5, 2), h = 0.36, thin = 0.7;
    const vx = 0.2, vy = -0.3;
    const v = valve(0.9).translate(vx, vy, puffyZ(R, h, thin, vx, vy) - 0.025);
    return [[puffy(R, h, 22, thin), 'giallo'], [seam(R), 'giallo'], [v, 'valvolaG']];
  },
  // fiore a sei petali tondi, floccato, con il bottone lucido al centro (davanti e dietro)
  fiore() {
    const N = 192, d = 0.6, rho = 0.4;
    const R0 = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      let r = 0.46;
      for (let k = 0; k < 6; k++) {
        const al = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const dc = d * Math.cos(th - al), disc = rho * rho - d * d * Math.sin(th - al) ** 2;
        if (disc >= 0) r = Math.max(r, dc + Math.sqrt(disc));
      }
      R0[i] = r;
    }
    const R = blur(R0, 3, 2);
    const btn = new THREE.SphereGeometry(0.27, 40, 24);
    btn.deleteAttribute('uv');
    btn.scale(1, 1, 0.6);
    const front = btn.clone().translate(0, 0, 0.36), back = btn.translate(0, 0, -0.36);
    return [[puffy(R, 0.4, 20, 0.9), 'blu'], [seam(R, 0.014), 'blu'], [mergeGeometries([front, back]), 'bluLucido']];
  },
  // sfera smaltata a fasce come una palla da gioco: calotte viola larghe (un terzo per lato), fascia arancio e due filetti neri in rilievo (fanno leggere il rotolamento)
  sfera() {
    const base = new THREE.SphereGeometry(1, 96, 64);
    const c = Math.acos(0.5);
    const capT = new THREE.SphereGeometry(1.007, 96, 16, 0, Math.PI * 2, 0, c);
    const capB = capT.clone().rotateX(Math.PI);
    return [
      [base, 'ceramica'],
      [mergeGeometries([capT, capB]), 'viola'],
      [band(-0.19, 0.19, 0.032), 'arancio'],
      [mergeGeometries([band(0.24, 0.34, 0.018), band(-0.34, -0.24, 0.018)]), 'ink'],
    ];
  },
  // disco tornito: zigrinatura vera sul fianco, scanalature concentriche, etichetta incassata, foro e tacca
  disco() {
    const R = 0.93, h = 0.42, c = 0.1, pts = [];
    const P = (r, y) => pts.push(new THREE.Vector2(r, y));
    const face = (s) => {
      // dal centro al bordo (s = +1 faccia sopra, -1 sotto): incasso dell'etichetta, gradino, tre scanalature
      const y = (s * h) / 2, yr = y - s * 0.016, out = [];
      out.push([0.001, yr], [0.2, yr], [0.4, yr], [0.6, yr], [0.6, y - s * 0.004], [0.615, y]);
      for (const g of [0.67, 0.73, 0.79]) out.push([g - 0.022, y], [g - 0.008, y - s * 0.012], [g + 0.008, y - s * 0.012], [g + 0.022, y]);
      out.push([R - c, y]);
      return out;
    };
    const bottom = face(-1), top = face(1).reverse();
    bottom.forEach(([r, y]) => P(r, y));
    for (let i = 1; i <= 6; i++) { const a = (i / 7) * Math.PI / 2; P(R - c + Math.sin(a) * c, -h / 2 + c - Math.cos(a) * c); }
    for (let i = 0; i <= 12; i++) P(R, -h / 2 + c + ((h - 2 * c) * i) / 12);
    for (let i = 1; i <= 6; i++) { const a = (i / 7) * Math.PI / 2; P(R - c + Math.cos(a) * c, h / 2 - c + Math.sin(a) * c); }
    top.forEach(([r, y]) => P(r, y));
    let lathe = new THREE.LatheGeometry(pts, 320);
    // zigrinatura: 40 costole morbide sul fianco, sfumate verso gli spigoli
    const p = lathe.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const r = Math.hypot(v.x, v.z);
      if (r < R - c * 0.5) continue;
      const fade = Math.min(1, Math.max(0, (h / 2 - Math.abs(v.y)) / (c * 0.9)));
      const th = Math.atan2(v.z, v.x);
      const bump = 0.024 * Math.pow(0.5 + 0.5 * Math.cos(th * 40), 1.6) * fade;
      const k = (r + bump) / r;
      p.setXYZ(i, v.x * k, v.y, v.z * k);
    }
    lathe.deleteAttribute('normal'); lathe.deleteAttribute('uv');
    lathe = mergeVertices(lathe, 1e-5);
    lathe.computeVertexNormals();
    lathe.rotateX(Math.PI / 2);
    const lab = new THREE.CylinderGeometry(0.585, 0.585, 0.01, 72).rotateX(Math.PI / 2);
    lab.deleteAttribute('uv');
    const labs = mergeGeometries([lab.clone().translate(0, 0, h / 2 - 0.011), lab.translate(0, 0, -h / 2 + 0.011)]);
    const hole = new THREE.CylinderGeometry(0.085, 0.085, h - 0.0, 32).rotateX(Math.PI / 2);
    const dot = new THREE.CylinderGeometry(0.06, 0.06, h - 0.004, 24).rotateX(Math.PI / 2).translate(0.38, 0, 0);
    [hole, dot].forEach((x) => x.deleteAttribute('uv'));
    return [[lathe, 'teal'], [labs, 'etichetta'], [mergeGeometries([hole, dot]), 'ink']];
  },
  // cubo morbido con gli spigoli arrotondati e un cuscinetto in rilievo su ogni faccia
  cubo() {
    const body = new RoundedBoxGeometry(1.28, 1.28, 1.28, 6, 0.24);
    const pad = new RoundedBoxGeometry(0.66, 0.66, 0.1, 4, 0.045);
    const pads = [];
    const rots = [[0, 0, 0], [0, Math.PI, 0], [0, Math.PI / 2, 0], [0, -Math.PI / 2, 0], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, 0]];
    for (const [x, y, z] of rots) {
      const g = pad.clone().translate(0, 0, 0.615);
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z)));
      pads.push(g);
    }
    return [[body, 'lilla'], [mergeGeometries(pads), 'lillaChiaro']];
  },
  // anello da piscina: linee di stampo sull'equatore esterno e interno, valvola in cima al tubo
  anello() {
    const body = new THREE.TorusGeometry(0.66, 0.33, 64, 180);
    const s1 = new THREE.TorusGeometry(0.99, 0.012, 8, 220), s2 = new THREE.TorusGeometry(0.33, 0.012, 8, 120);
    const a = Math.PI * 0.3;
    const v = valve(1).translate(0.66 * Math.cos(a), 0.66 * Math.sin(a), 0.3);
    return [[body, 'arancio'], [mergeGeometries([s1, s2]), 'arancio'], [v, 'valvolaA']];
  },
};

/** ombra di contatto: macchia radiale con una caduta quasi gaussiana */
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,.78)');
  g.addColorStop(0.6, 'rgba(255,255,255,.3)');
  g.addColorStop(0.82, 'rgba(255,255,255,.08)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createForge(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 40000);
  cam.position.z = 20000;
  // una chiave calda in alto a sinistra (le ombre cadono in basso a destra); il resto lo fa la stanza riflessa
  const key = new THREE.DirectionalLight(0xfff4e8, 2.3);
  key.position.set(-0.6, 0.95, 1.1);
  scene.add(key);
  const matCache = {};
  const mat = (k) => (matCache[k] ||= new THREE.MeshPhysicalMaterial({ ...VINYL, ...MATS[k] }));
  const shTex = shadowTexture();
  const shGeo = new THREE.PlaneGeometry(1, 1);
  const parts = {};
  let W = 1, H = 1;

  const api = {
    renderer, scene, cam,
    /** stanza virtuale filtrata (PMREM): dà i riflessi che scorrono sul vinile */
    env() {
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.5;
      pm.dispose();
    },
    build(name) { parts[name] = BUILD[name]().map(([g, k]) => [g, mat(k)]); },
    /** compila gli shader della forma subito (con le luci vere della scena), così il primo fotogramma non si inceppa */
    compile(name) {
      const g = api.make(name);
      scene.add(g);
      const sh = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false }));
      scene.add(sh);
      const hidden = [];
      scene.children.forEach((c) => { if (c !== g && c !== sh && c !== key && c.visible) { hidden.push(c); c.visible = false; } });
      renderer.compile(scene, cam);
      hidden.forEach((c) => { c.visible = true; });
      scene.remove(g, sh);
    },
    make(name) {
      const grp = new THREE.Group();
      for (const [g, m] of parts[name]) grp.add(new THREE.Mesh(g, m));
      return grp;
    },
    add(name) {
      const root = new THREE.Group(), mesh = api.make(name);
      const sh = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, color: 0x24113f, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }));
      root.add(mesh);
      root.visible = sh.visible = false;
      scene.add(root, sh);
      return { root, mesh, shRoot: sh, sh };
    },
    resize() {
      W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
      renderer.setSize(W, H, false);
      cam.right = W; cam.bottom = -H;
      cam.updateProjectionMatrix();
    },
    render() { renderer.render(scene, cam); },
    get size() { return { W, H }; },
  };
  return api;
}
