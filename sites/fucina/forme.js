// FUCINA — le sei forme in 3D vero, procedurali (solo codice, nessun modello esterno).
// Ogni forma è una geometria di raggio circa 1 con i colori nei vertici: un solo materiale per tutte.
// La scena è ortografica e misurata in pixel CSS: la tela trasparente sta sopra la pagina e ogni forma
// viene messa dove si trova la sua maniglia DOM. L'ombra è la stessa geometria, nera e schiacciata su un piano.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };

const col = (hex) => new THREE.Color(hex);

/** Colora per faccia (baricentro) e toglie le uv: tutte le geometrie hanno gli stessi attributi. */
function tint(geo, pick) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  const p = g.attributes.position;
  const out = new Float32Array(p.count * 3);
  const c = new THREE.Vector3(), lo = new THREE.Vector3(), hi = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    c.set(0, 0, 0); lo.setScalar(Infinity); hi.setScalar(-Infinity);
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, i + k); c.add(v); lo.min(v); hi.max(v); }
    c.multiplyScalar(1 / 3);
    // secondo argomento: centro dell'ingombro del triangolo (uguale per i due triangoli di una stessa fascia)
    lo.add(hi).multiplyScalar(0.5);
    const k = typeof pick === 'function' ? pick(c, lo) : pick;
    for (let j = 0; j < 3; j++) { out[(i + j) * 3] = k.r; out[(i + j) * 3 + 1] = k.g; out[(i + j) * 3 + 2] = k.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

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
 * Cuscino gonfio: contorno dato in coordinate polari R(θ), sezione ellittica dal centro al bordo,
 * due metà speculari che condividono l'anello del bordo (nessuna cucitura visibile).
 */
function puffy(R, h, M = 14, thin = 0.6) {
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

const BUILD = {
  // stella a cinque punte, gonfia: contorno della stella poligonale sfumato
  stella() {
    const N = 140, a = Math.PI / 5, ro = 1, ri = 0.56;
    const R = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / N) * Math.PI * 2 - Math.PI / 2;
      const m = ((x % (2 * a)) + 2 * a) % (2 * a);
      const f = m <= a ? m : 2 * a - m;
      R[i] = (ro * ri * Math.sin(a)) / (ri * Math.sin(a - f) + ro * Math.sin(f));
    }
    return tint(puffy(blur(R, 4, 2), 0.36, 14, 0.7), col('#ffc21a'));
  },
  // fiore a sei petali tondi (unione di cerchi) con il bottone al centro
  fiore() {
    const N = 144, d = 0.6, rho = 0.4;
    const R = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      let r = 0.46;
      for (let k = 0; k < 6; k++) {
        const al = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const dc = d * Math.cos(th - al), disc = rho * rho - d * d * Math.sin(th - al) ** 2;
        if (disc >= 0) r = Math.max(r, dc + Math.sqrt(disc));
      }
      R[i] = r;
    }
    const body = tint(puffy(blur(R, 2, 2), 0.4, 14, 0.9), col('#2b45e6'));
    const btn = new THREE.SphereGeometry(0.27, 28, 18);
    btn.scale(1, 1, 0.62);
    const front = tint(btn.clone().translate(0, 0, 0.36), col('#8fa0ff'));
    const back = tint(btn.translate(0, 0, -0.36), col('#8fa0ff'));
    return mergeGeometries([body, front, back]);
  },
  // sfera a fasce: senza un disegno sulla superficie non si vedrebbe rotolare
  sfera() {
    const g = new THREE.SphereGeometry(1, 48, 32);
    const grey = col('#e6e1f2'), band = col('#ff5a1f'), cap = col('#7a4dff'), thin = col('#0d0d0d');
    return tint(g, (c, m) => {
      const y = Math.abs(m.y);
      if (y > 0.74) return cap;
      if (y < 0.19) return band;
      if (y > 0.24 && y < 0.34) return thin;
      return grey;
    });
  },
  // disco con il bordo zigrinato: tornito, più le costole sul fianco
  disco() {
    const R = 0.93, h = 0.42, c = 0.1, pts = [];
    const P = (x, y) => pts.push(new THREE.Vector2(x, y));
    P(0.001, -h / 2); P(0.16, -h / 2); P(0.6, -h / 2); P(R - c, -h / 2);
    for (let i = 1; i <= 5; i++) { const a = (i / 6) * Math.PI / 2; P(R - c + Math.sin(a) * c, -h / 2 + c - Math.cos(a) * c); }
    P(R, -h / 2 + c); P(R, h / 2 - c);
    for (let i = 1; i <= 5; i++) { const a = (i / 6) * Math.PI / 2; P(R - c + Math.cos(a) * c, h / 2 - c + Math.sin(a) * c); }
    P(R - c, h / 2); P(0.6, h / 2); P(0.16, h / 2); P(0.001, h / 2);
    const lathe = new THREE.LatheGeometry(pts, 56);
    lathe.rotateX(Math.PI / 2);
    const teal = col('#14a892'), light = col('#63e0cc'), ink = col('#0d0d0d'), dark = col('#0c8271');
    const body = tint(lathe, (v) => {
      const r = Math.hypot(v.x, v.y);
      if (Math.abs(v.z) > h / 2 - 0.02) { if (r < 0.16) return ink; if (r < 0.6) return light; }
      return teal;
    });
    const parts = [body];
    const rib = new THREE.CylinderGeometry(0.048, 0.048, h - c * 1.2, 6);
    rib.rotateX(Math.PI / 2);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      parts.push(tint(rib.clone().translate(Math.cos(a) * R, Math.sin(a) * R, 0), dark));
    }
    // tacca chiara vicino al bordo: fa leggere la rotazione sul proprio asse
    const dot = new THREE.CylinderGeometry(0.08, 0.08, h + 0.03, 16);
    dot.rotateX(Math.PI / 2);
    parts.push(tint(dot.translate(0.38, 0, 0), ink));
    return mergeGeometries(parts);
  },
  // cubo con spigoli e angoli arrotondati
  cubo() {
    const s = 0.64, r = 0.2;
    const g = new THREE.BoxGeometry(s * 2, s * 2, s * 2, 8, 8, 8);
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      q.set(Math.max(-(s - r), Math.min(s - r, v.x)), Math.max(-(s - r), Math.min(s - r, v.y)), Math.max(-(s - r), Math.min(s - r, v.z)));
      v.sub(q).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r);
    }
    const lilla = col('#a98dff'), chiaro = col('#d9ccff');
    // ogni faccia ha un riquadro chiaro al centro (segue la griglia della geometria: bordi netti)
    return tint(g, (c, b) => {
      const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z), m = Math.max(ax, ay, az);
      if (m < s - 0.01) return lilla;
      const u = m === az ? Math.max(ax, ay) : m === ax ? Math.max(ay, az) : Math.max(ax, az);
      return u < s * 0.5 ? chiaro : lilla;
    });
  },
  // anello gonfio
  anello() {
    return tint(new THREE.TorusGeometry(0.66, 0.33, 22, 60), col('#ff5a1f'));
  },
};

export function createForge(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 40000);
  cam.position.z = 20000;
  // luce piatta: una chiave dall'alto a sinistra (l'ombra cade in basso a destra) e molto ambiente
  const key = new THREE.DirectionalLight(0xffffff, 2.05);
  key.position.set(-0.55, 0.9, 1.25);
  const fill = new THREE.DirectionalLight(0xffffff, 0.35);
  fill.position.set(0.9, -0.4, 0.6);
  scene.add(key, fill, new THREE.AmbientLight(0xffffff, 1.5));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x0d0d0d });
  const geos = {};
  let W = 1, H = 1;

  return {
    renderer,
    build(name) { geos[name] = BUILD[name](); return geos[name]; },
    add(name) {
      const root = new THREE.Group(), mesh = new THREE.Mesh(geos[name], mat);
      const shRoot = new THREE.Group(), sh = new THREE.Mesh(geos[name], shadowMat);
      root.add(mesh); shRoot.add(sh);
      root.visible = shRoot.visible = false;
      scene.add(root, shRoot);
      return { root, mesh, shRoot, sh };
    },
    resize() {
      W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
      renderer.setSize(W, H, false);
      cam.right = W; cam.bottom = -H;
      cam.updateProjectionMatrix();
    },
    compile() { renderer.compile(scene, cam); },
    render() { renderer.render(scene, cam); },
    get size() { return { W, H }; },
  };
}
