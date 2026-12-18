// Two Buttons Lab, 06 Tessuto: un telo di lino tinto indaco, con il testo stampato, appeso a un'asta di noce.
// Simulazione verlet: griglia di punti con vincoli di distanza (orizzontali, verticali, diagonali), vincoli di
// flessione (un punto sì e uno no) e "tiranti" verso l'asta che impediscono al lino di allungarsi.
// Il vento è un rumore che cambia nel tempo e agisce sulla normale di ogni punto, come una vela.
// Materiale: trama in tela (normal map procedurale di ordito e trama), sfumature delle fibre, lucentezza (sheen)
// sui rilievi; luce radente da sinistra con ombre morbide sul telo e sulla parete.
// Il puntatore soffia sul telo; premendo si afferra un punto e si tira. Al nuovo testo il telo si sgancia, vola
// via col vento e l'asta scende con un telo nuovo.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion,
} from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

// ?debug va letto prima di initLab, che riscrive l'indirizzo
const debug = new URLSearchParams(location.search).has('debug');
const lab = initLab({
  id: '06',
  hint: isMobile ? 'Trascina il telo per tirarlo. Tocca fuori per una raffica.' : 'Passa sul telo per soffiarci sopra. Trascinalo per tirarlo, clicca fuori per una raffica.',
});
const still = document.querySelector('.js-still');
const setStill = () => { if (still) still.textContent = lab.text; };
setStill();


/* ------------------------------------------------------------------ */
/* Texture procedurali                                                 */
/* ------------------------------------------------------------------ */

// rumore deterministico
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// tessere di tela: altezza di ordito (fili verticali) e trama (fili orizzontali) che si incrociano uno sopra e uno sotto,
// poi trasformata in normal map. T fili per lato.
function weaveNormalTile(size = 128, T = 8) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const cell = size / T;
  const r = rng(7);
  // irregolarità dei fili (lino: spessore che varia)
  const warpJ = Array.from({ length: T }, () => 0.85 + r() * 0.3);
  const weftJ = Array.from({ length: T }, () => 0.85 + r() * 0.3);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = Math.floor(x / cell), j = Math.floor(y / cell);
      const fx = (x + 0.5) / cell - i, fy = (y + 0.5) / cell - j;
      // profilo tondo del filo, con un piccolo spazio tra un filo e l'altro
      const wx = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (fx - 0.06) / 0.88)))) ** 0.6 * warpJ[i];
      const wy = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (fy - 0.06) / 0.88)))) ** 0.6 * weftJ[j];
      // su e giù: l'ordito sale dove la trama scende
      const warpZ = 0.5 * Math.sin(Math.PI * (y + 0.5) / cell + Math.PI * i);
      const weftZ = -0.5 * Math.sin(Math.PI * (x + 0.5) / cell + Math.PI * j);
      const a = wx > 0.02 ? warpZ + wx * 0.8 : -1;
      const b = wy > 0.02 ? weftZ + wy * 0.8 : -1;
      // fibre: piccole striature lungo il filo
      const fib = a > b ? Math.sin(y * 2.3 + i * 5.1) * 0.04 : Math.sin(x * 2.1 + j * 4.3) * 0.04;
      h[y * size + x] = Math.max(a, b, -0.6) + fib;
    }
  }
  const k = 2.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x - 1 + size) % size)], rr = h[y * size + ((x + 1) % size)];
      const u = h[((y - 1 + size) % size) * size + x], d = h[((y + 1) % size) * size + x];
      let nx = (l - rr) * k, ny = (d - u) * k, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const o = (y * size + x) * 4;
      img.data[o] = (nx * 0.5 + 0.5) * 255;
      img.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// colore del lino tinto (fiammature delle fibre, orli cuciti) e testo stampato a pigmento
function clothCanvas(W, H, { front = true, seed = 3 } = {}) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(seed);
  g.fillStyle = '#28395c';
  g.fillRect(0, 0, W, H);
  // tintura non uniforme: macchie larghe appena più chiare o scure
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = r() * H, rad = (0.15 + r() * 0.35) * W;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const light = r() > 0.5;
    gr.addColorStop(0, light ? 'rgba(80,100,140,0.10)' : 'rgba(10,16,34,0.14)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }
  // fiammature del lino: fili di trama e ordito più spessi o più chiari
  const s = W / 2048;
  for (let i = 0; i < 520; i++) {
    const y = r() * H, light = r() > 0.45;
    g.strokeStyle = light ? `rgba(150,170,205,${0.03 + r() * 0.07})` : `rgba(6,10,24,${0.05 + r() * 0.08})`;
    g.lineWidth = (0.8 + r() * 2.4) * s;
    const x0 = r() * W * 0.6 - W * 0.2, x1 = x0 + (0.2 + r() * 0.9) * W;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y + (r() - 0.5) * 2 * s); g.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const x = r() * W, light = r() > 0.5;
    g.strokeStyle = light ? `rgba(150,170,205,${0.02 + r() * 0.05})` : `rgba(6,10,24,${0.04 + r() * 0.06})`;
    g.lineWidth = (0.8 + r() * 1.8) * s;
    const y0 = r() * H * 0.6 - H * 0.2, y1 = y0 + (0.3 + r() * 0.9) * H;
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (r() - 0.5) * 2 * s, y1); g.stroke();
  }
  // orli: bordo ripiegato un poco più scuro e cucitura a punti
  const hem = 34 * s;
  g.strokeStyle = 'rgba(8,12,28,0.35)';
  g.lineWidth = 3 * s;
  g.strokeRect(hem, hem, W - hem * 2, H - hem * 2);
  g.fillStyle = 'rgba(8,12,28,0.16)';
  g.fillRect(0, 0, W, hem); g.fillRect(0, H - hem, W, hem); g.fillRect(0, 0, hem, H); g.fillRect(W - hem, 0, hem, H);
  g.setLineDash([9 * s, 7 * s]);
  g.strokeStyle = 'rgba(205,195,170,0.55)';
  g.lineWidth = 1.6 * s;
  g.strokeRect(hem * 0.55, hem * 0.55, W - hem * 1.1, H - hem * 1.1);
  g.setLineDash([]);

  // testo stampato: pigmento chiaro che si consuma tra i fili
  const portrait = H > W * 0.9;
  const info = lab.textCanvas({
    maxW: W * (portrait ? 0.8 : 0.76), maxH: H * (portrait ? 0.42 : 0.5), scale: 1, color: '#efe6d2', pad: 0.08,
  });
  const t = document.createElement('canvas');
  t.width = info.canvas.width; t.height = info.canvas.height;
  const tg = t.getContext('2d');
  tg.drawImage(info.canvas, 0, 0);
  // l'inchiostro non copre tutto: puntini e fili scoperti
  tg.globalCompositeOperation = 'destination-out';
  const pitch = Math.max(2, 4 * s);
  for (let y = 0; y < t.height; y += pitch) {
    tg.fillStyle = `rgba(0,0,0,${0.10 + r() * 0.12})`;
    tg.fillRect(0, y, t.width, pitch * 0.35);
  }
  for (let i = 0; i < t.width * t.height / 260; i++) {
    tg.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.6})`;
    const d = (0.6 + r() * 1.8) * s;
    tg.fillRect(r() * t.width, r() * t.height, d, d);
  }
  g.globalAlpha = front ? 0.95 : 0.13;
  // stampa leggermente sopra il centro, come una bandiera
  g.drawImage(t, (W - t.width) / 2, (H - t.height) / 2 - H * 0.02);
  g.globalAlpha = 1;
  return c;
}

// venature del noce per l'asta
function woodCanvas() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#4a2e1c';
  g.fillRect(0, 0, 512, 64);
  const r = rng(11);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = r() > 0.5 ? `rgba(120,78,46,${0.15 + r() * 0.25})` : `rgba(28,15,8,${0.2 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 2;
    const y = r() * 64;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 2.5);
    g.stroke();
  }
  return c;
}

// rumore liscio a una dimensione, per le raffiche
const NOISE = (() => { const r = rng(42); return Array.from({ length: 256 }, () => r() * 2 - 1); })();
function vnoise(x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return NOISE[i & 255] * (1 - u) + NOISE[(i + 1) & 255] * u;
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
function start() {
  const stage = createStage({
    fov: 30, cameraPosition: [0, 0, 10], toneMapping: THREE.NeutralToneMapping, exposure: 1.0,
  });
  const { renderer, scene, camera } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  camera.lookAt(0, 0, 0);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // luci: chiave radente da sinistra in alto (ombre morbide), cielo e riempimento caldo
  scene.add(new THREE.HemisphereLight(0xf2f0ff, 0xd8cbb4, 0.55));
  const key = new THREE.DirectionalLight(0xfff3e2, 3.1);
  key.position.set(-7.5, 5, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  key.shadow.radius = 10;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xd8e2ff, 0.55);
  rim.position.set(6, 2, 3);
  scene.add(rim);

  // parete: riceve soltanto l'ombra, il colore lo dà il fondo della pagina
  const WALL_Z = -0.75;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ color: 0x2a2118, opacity: 0.17 }));
  wall.position.z = WALL_Z;
  wall.receiveShadow = true;
  scene.add(wall);

  // materiali del telo
  const weave = new THREE.CanvasTexture(weaveNormalTile());
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.anisotropy = maxAniso;
  const frontMat = new THREE.MeshPhysicalMaterial({
    roughness: 0.86, normalMap: weave, normalScale: new THREE.Vector2(0.45, 0.45),
    sheen: 0.85, sheenRoughness: 0.42, sheenColor: new THREE.Color('#9fb0d8'), side: THREE.FrontSide,
  });
  const backMat = frontMat.clone();
  backMat.side = THREE.BackSide;
  backMat.normalMap = weave;

  // asta di noce, puntali e cordini
  const woodTex = new THREE.CanvasTexture(woodCanvas());
  woodTex.colorSpace = THREE.SRGBColorSpace;
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0 });
  const rodGroup = new THREE.Group();
  scene.add(rodGroup);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), woodMat);
  rod.rotation.z = Math.PI / 2;
  rod.castShadow = true;
  const capL = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), woodMat);
  const capR = capL.clone();
  capL.castShadow = capR.castShadow = true;
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.9 });
  const cordL = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6), cordMat);
  const cordR = cordL.clone();
  cordL.castShadow = cordR.castShadow = false;
  rodGroup.add(rod, capL, capR, cordL, cordR);

  /* ---- simulazione ---- */
  const sim = {
    NX: 0, NY: 0, N: 0, pos: null, prev: null, inv: null, rest: null, pinX: null, pinY: null, pinZ: null,
    ca: null, cb: null, cl: null, ck: null, nc: 0, attached: true, tether: true,
  };
  const L = { W: 3, H: 2, cx: 0, rodY: 1, visW: 1, visH: 1, r: 0.62 };
  const rodOffset = { y: 0 }; // sollevamento dell'asta (entrata e cambio telo)
  let geo, frontMesh, backMesh;

  function layout() {
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    const portrait = camera.aspect < 0.8;
    const r = portrait ? 1.12 : 0.62;
    const availW = visW * (portrait ? 0.8 : 0.52), availH = visH * (portrait ? 0.5 : 0.58);
    const W = Math.min(availW, availH / r);
    const H = W * r;
    const cy = visH * (portrait ? 0.08 : 0.0);
    Object.assign(L, { W, H, cx: 0, rodY: cy + H / 2 + W * 0.02, visW, visH, r, portrait });
  }

  function build() {
    layout();
    const NX = L.portrait ? 44 : 72;
    const NY = Math.round(NX * L.r * (L.portrait ? 1.0 : 1.0));
    const N = NX * NY;
    Object.assign(sim, { NX, NY, N });
    sim.pos = new Float32Array(N * 3);
    sim.prev = new Float32Array(N * 3);
    sim.inv = new Float32Array(N).fill(1);
    sim.pinX = new Float32Array(NX);
    const dx = L.W / (NX - 1), dy = L.H / (NY - 1);
    sim.dx = dx; sim.dy = dy;
    for (let i = 0; i < NX; i++) sim.pinX[i] = -L.W / 2 + i * dx;

    // vincoli: [a, b, lunghezza, rigidità]
    const A = [], B = [], Lr = [], K = [];
    const id = (i, j) => j * NX + i;
    const add = (a, b, l, k) => { A.push(a); B.push(b); Lr.push(l); K.push(k); };
    const diag = Math.hypot(dx, dy);
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        if (i < NX - 1) add(id(i, j), id(i + 1, j), dx, 1);
        if (j < NY - 1) add(id(i, j), id(i, j + 1), dy, 1);
        if (i < NX - 1 && j < NY - 1) { add(id(i, j), id(i + 1, j + 1), diag, 0.5); add(id(i + 1, j), id(i, j + 1), diag, 0.5); }
        // flessione: il lino resiste alle pieghe strette
        if (i < NX - 2) add(id(i, j), id(i + 2, j), dx * 2, 0.22);
        if (j < NY - 2) add(id(i, j), id(i, j + 2), dy * 2, 0.22);
      }
    }
    sim.ca = Int32Array.from(A); sim.cb = Int32Array.from(B);
    sim.cl = Float32Array.from(Lr); sim.ck = Float32Array.from(K); sim.nc = A.length;

    // geometria
    if (geo) geo.dispose();
    geo = new THREE.BufferGeometry();
    const uv = new Float32Array(N * 2);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      uv[id(i, j) * 2] = i / (NX - 1); uv[id(i, j) * 2 + 1] = 1 - j / (NY - 1);
    }
    const idx = [];
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(sim.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (!frontMesh) {
      frontMesh = new THREE.Mesh(geo, frontMat);
      backMesh = new THREE.Mesh(geo, backMat);
      frontMesh.castShadow = true;
      frontMesh.receiveShadow = backMesh.receiveShadow = true;
      frontMesh.frustumCulled = backMesh.frustumCulled = false;
      scene.add(frontMesh, backMesh);
    } else {
      frontMesh.geometry = backMesh.geometry = geo;
    }
    // trama: fili di dimensione uguale in larghezza e altezza
    const threads = L.portrait ? 150 : 260;
    frontMat.normalScale.setScalar(L.portrait ? 0.3 : 0.45);
    backMat.normalScale.setScalar(L.portrait ? 0.3 : 0.45);
    weave.repeat.set(threads / 8, (threads / 8) * L.r);

    // asta
    const rr = Math.max(0.026, L.W * 0.011);
    rod.scale.set(rr, L.W + rr * 6, rr);
    capL.scale.setScalar(rr * 1.7); capR.scale.setScalar(rr * 1.7);
    capL.position.set(-(L.W / 2 + rr * 3.6), 0, 0); capR.position.set(L.W / 2 + rr * 3.6, 0, 0);
    const cordLen = L.visH;
    for (const [cord, x] of [[cordL, -L.W / 2 - rr * 2.5], [cordR, L.W / 2 + rr * 2.5]]) {
      cord.scale.set(0.006, cordLen, 0.006);
      cord.position.set(x, cordLen / 2, 0);
    }
    sim.rr = rr;
    texture();
    resetCloth();
  }

  // il telo appeso all'asta, fermo, nella posizione corrente dell'asta
  function resetCloth() {
    const { NX, NY, pos, prev, inv, dx, dy } = sim;
    const top = L.rodY + rodOffset.y - sim.rr * 0.6;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = (j * NX + i) * 3;
      pos[k] = -L.W / 2 + i * dx;
      pos[k + 1] = top - j * dy;
      pos[k + 2] = sim.rr * 0.8 + Math.sin(i * 0.9) * 0.004;
      prev[k] = pos[k]; prev[k + 1] = pos[k + 1]; prev[k + 2] = pos[k + 2];
      inv[j * NX + i] = j === 0 ? 0 : 1;
    }
    sim.attached = true; sim.tether = true;
  }

  let frontTex, backTex;
  function texture() {
    const W = isMobile ? 1024 : 2048;
    const H = Math.round(W * L.r);
    frontTex?.dispose(); backTex?.dispose();
    frontTex = new THREE.CanvasTexture(clothCanvas(W, H, { front: true }));
    backTex = new THREE.CanvasTexture(clothCanvas(W, H, { front: false }));
    for (const t of [frontTex, backTex]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; }
    frontMat.map = frontTex; backMat.map = backTex;
    frontMat.needsUpdate = backMat.needsUpdate = true;
  }

  /* ---- vento ---- */
  const wind = { strength: reducedMotion ? 3 : 7, gust: 0, extra: new THREE.Vector3() };
  const normals = () => geo.attributes.normal ? geo.attributes.normal.array : null;

  /* ---- puntatore ---- */
  const ptr = { patch: [], x: 0, y: 0, wx: 0, wy: 0, vx: 0, vy: 0, inside: false, down: false, grab: -1, gz: 0, tx: 0, ty: 0, tz: 0, last: 0 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  function toWorld(cx, cy, z) {
    ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plane.constant = -z;
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  }
  const pv = new THREE.Vector3();
  function nearest(cx, cy, maxPx) {
    let best = -1, bd = maxPx * maxPx;
    const { pos, N } = sim;
    for (let n = 0; n < N; n++) {
      pv.set(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]).project(camera);
      const sx = (pv.x * 0.5 + 0.5) * window.innerWidth, sy = (-pv.y * 0.5 + 0.5) * window.innerHeight;
      const d = (sx - cx) ** 2 + (sy - cy) ** 2;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  window.addEventListener('pointermove', (e) => {
    const w = toWorld(e.clientX, e.clientY, 0.2);
    if (w) {
      const now = performance.now(), dt = Math.max(8, now - ptr.last) / 1000;
      ptr.vx = ptr.vx * 0.6 + ((w.x - ptr.wx) / dt) * 0.4;
      ptr.vy = ptr.vy * 0.6 + ((w.y - ptr.wy) / dt) * 0.4;
      ptr.wx = w.x; ptr.wy = w.y; ptr.last = now;
    }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.inside = true;
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    ptr.down = true; ptr.x = e.clientX; ptr.y = e.clientY;
    const w = toWorld(e.clientX, e.clientY, 0.2);
    if (w) { ptr.wx = w.x; ptr.wy = w.y; ptr.vx = ptr.vy = 0; }
    ptr.inside = true;
    if (!sim.attached) return;
    const n = nearest(e.clientX, e.clientY, e.pointerType === 'touch' ? 70 : 46);
    if (n >= 0 && sim.inv[n] > 0) {
      ptr.grab = n;
      ptr.gz = sim.pos[n * 3 + 2];
      // la presa: i punti vicini (nella griglia) seguono con un peso che cala con la distanza
      const R = L.portrait ? 3 : 4, gi = n % sim.NX, gj = Math.floor(n / sim.NX);
      ptr.patch = [];
      for (let j = Math.max(1, gj - R); j <= Math.min(sim.NY - 1, gj + R); j++) {
        for (let i = Math.max(0, gi - R); i <= Math.min(sim.NX - 1, gi + R); i++) {
          const d = Math.hypot(i - gi, j - gj) / (R + 1);
          if (d < 1) ptr.patch.push({ n: j * sim.NX + i, w: 1 - d * d });
        }
      }
      document.body.classList.add('is-grabbing');
    } else {
      // fuori dal telo: una raffica
      simTimeline().fromTo(wind, { gust: 1.6 }, { gust: 0, duration: 2.2, ease: 'power2.out', overwrite: true });
    }
  });
  const release = (e) => {
    ptr.down = false;
    if (e && e.pointerType === 'touch') ptr.inside = false; // il dito alzato non soffia più
    if (ptr.grab >= 0) sim.inv[ptr.grab] = 1;
    ptr.grab = -1;
    document.body.classList.remove('is-grabbing');
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('pointerleave', () => { ptr.inside = false; });
  window.addEventListener('blur', () => release());

  /* ---- passo di simulazione ---- */
  const DT = 1 / 60;
  const simTls = [];
  const ITER = isMobile ? 10 : 14;
  let simT = 0;
  function step() {
    const { pos, prev, inv, N, NX, NY } = sim;
    simT += DT;
    const nrm = normals();
    const g = 0.55 + 0.45 * vnoise(simT * 0.32 + 3.1);
    // il vento si misura sulla larghezza del telo: su telefono il telo è più piccolo
    const S = (wind.strength * (0.35 + g * 0.9) + wind.gust * 6) * Math.min(1, L.W / 3.2);
    const ang = 0.5 * vnoise(simT * 0.11 + 9.7);
    const Wx = S * (0.55 * Math.cos(ang)) + wind.extra.x;
    const Wy = S * 0.04 + wind.extra.y;
    const Wz = S * (0.42 + 0.25 * Math.sin(ang)) + wind.extra.z;
    const G = sim.attached ? -11 : -3.5;
    const damp = 0.988;
    const dt2 = DT * DT;
    // soffio del puntatore
    const blow = ptr.inside && ptr.grab < 0 && sim.attached;
    const pSpeed = Math.min(4, Math.hypot(ptr.vx, ptr.vy));
    const bR = Math.max(0.45, L.W * 0.16), bR2 = bR * bR;
    for (let n = 0; n < N; n++) {
      if (inv[n] === 0) continue;
      const k = n * 3;
      const x = pos[k], y = pos[k + 1], z = pos[k + 2];
      const vx = (x - prev[k]) / DT, vy = (y - prev[k + 1]) / DT, vz = (z - prev[k + 2]) / DT;
      // turbolenza che scorre sul telo
      const tx = Wx + S * 0.35 * Math.sin(x * 1.7 - simT * 2.4 + y * 0.8);
      const tz = Wz + S * (0.75 * Math.sin(x * 2.6 - simT * 3.1 + y * 0.9) + 0.45 * Math.sin(y * 2.2 + simT * 2.3 - x * 1.3));
      const ty = Wy + S * 0.12 * Math.sin(x * 2.3 + simT * 1.3);
      let ax = 0, ay = G, az = 0;
      const rx = tx - vx, ry = ty - vy, rz = tz - vz;
      if (nrm) {
        const nx = nrm[k], ny = nrm[k + 1], nz = nrm[k + 2];
        const d = (nx * rx + ny * ry + nz * rz) * 1.5;
        ax += nx * d; ay += ny * d; az += nz * d;
      }
      // attrito dell'aria
      ax += rx * 0.05; ay += ry * 0.05; az += rz * 0.05;
      if (blow) {
        const ddx = x - ptr.wx, ddy = y - ptr.wy, d2 = ddx * ddx + ddy * ddy;
        if (d2 < bR2) {
          const f = 1 - d2 / bR2, f2 = f * f;
          az -= f2 * (10 + pSpeed * 14);
          ax += ptr.vx * f2 * 3.2; ay += ptr.vy * f2 * 3.2;
        }
      }
      const nx2 = x + (x - prev[k]) * damp + ax * dt2;
      const ny2 = y + (y - prev[k + 1]) * damp + ay * dt2;
      const nz2 = z + (z - prev[k + 2]) * damp + az * dt2;
      prev[k] = x; prev[k + 1] = y; prev[k + 2] = z;
      pos[k] = nx2; pos[k + 1] = ny2; pos[k + 2] = nz2;
    }
    // punti cuciti all'asta
    if (sim.attached) {
      const top = L.rodY + rodOffset.y - sim.rr * 0.6;
      for (let i = 0; i < NX; i++) {
        if (inv[i] !== 0) continue;
        const k = i * 3;
        prev[k] = pos[k]; prev[k + 1] = pos[k + 1]; prev[k + 2] = pos[k + 2];
        pos[k] = sim.pinX[i]; pos[k + 1] = top; pos[k + 2] = sim.rr * 0.8;
      }
    }
    // punto afferrato: segue il dito, un po' verso chi guarda; i vicini lo seguono in parte (si tira una "presa" di stoffa)
    if (ptr.grab >= 0) {
      const w = toWorld(ptr.x, ptr.y, ptr.gz + 0.5);
      if (w) {
        const g = ptr.grab, gi = g % NX, gj = Math.floor(g / NX);
        // non oltre la lunghezza del telo sotto l'asta
        const top0 = L.rodY + rodOffset.y - sim.rr * 0.6;
        const axp = sim.pinX[gi], ayp = top0, azp = sim.rr * 0.8;
        let tx = w.x - axp, ty = w.y - ayp, tz = w.z - azp;
        const tl = Math.hypot(tx, ty, tz), maxL = gj * sim.dy * 1.06;
        if (tl > maxL) { tx *= maxL / tl; ty *= maxL / tl; tz *= maxL / tl; }
        tx += axp; ty += ayp; tz += azp;
        const c = pos.subarray(g * 3, g * 3 + 3);
        const mx = (tx - c[0]) * 0.3, my = (ty - c[1]) * 0.3, mz = (tz - c[2]) * 0.3;
        for (const q of ptr.patch) {
          const k = q.n * 3;
          if (q.n === g) { inv[g] = 0; prev[k] = pos[k]; prev[k + 1] = pos[k + 1]; prev[k + 2] = pos[k + 2]; }
          pos[k] += mx * q.w; pos[k + 1] += my * q.w; pos[k + 2] += mz * q.w;
        }
      }
    }
    const { ca, cb, cl, ck, nc } = sim;
    const top = L.rodY + rodOffset.y - sim.rr * 0.6;
    for (let it = 0; it < ITER; it++) {
      for (let c = 0; c < nc; c++) {
        const a = ca[c], b = cb[c];
        const wa = inv[a], wb = inv[b], w = wa + wb;
        if (w === 0) continue;
        const ka = a * 3, kb = b * 3;
        const dx = pos[kb] - pos[ka], dy = pos[kb + 1] - pos[ka + 1], dz = pos[kb + 2] - pos[ka + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1e-6) continue;
        const s = ((d - cl[c]) / (d * w)) * ck[c];
        pos[ka] += dx * s * wa; pos[ka + 1] += dy * s * wa; pos[ka + 2] += dz * s * wa;
        pos[kb] -= dx * s * wb; pos[kb + 1] -= dy * s * wb; pos[kb + 2] -= dz * s * wb;
      }
      // tiranti: nessun punto può allontanarsi dal suo punto sull'asta più della lunghezza del telo
      if (sim.tether) {
        for (let j = 1; j < NY; j++) {
          const maxL = j * sim.dy * 1.03;
          for (let i = 0; i < NX; i++) {
            const n = j * NX + i;
            if (inv[n] === 0) continue;
            const k = n * 3;
            const ax = sim.pinX[i], ay = top, az = sim.rr * 0.8;
            const dx = pos[k] - ax, dy = pos[k + 1] - ay, dz = pos[k + 2] - az;
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (d > maxL) { const s = maxL / d; pos[k] = ax + dx * s; pos[k + 1] = ay + dy * s; pos[k + 2] = az + dz * s; }
          }
        }
      }
    }
    // la parete
    for (let n = 0; n < N; n++) { const k = n * 3 + 2; if (pos[k] < WALL_Z + 0.04) pos[k] = WALL_Z + 0.04; }
  }

  /* ---- cambio testo: il telo si sgancia e vola via, l'asta sale e torna con un telo nuovo ---- */
  let busy = false, pending = false;
  function swap() {
    if (busy) { pending = true; return; }
    busy = true;
    release();
    const tl = simTimeline({ onComplete: () => { busy = false; if (pending) { pending = false; swap(); } } });
    if (reducedMotion) {
      tl.to(rodOffset, { y: L.visH * 0.9, duration: 0.8, ease: 'power2.in' })
        .add(() => { texture(); resetCloth(); })
        .to(rodOffset, { y: 0, duration: 1.2, ease: 'power2.out' });
      return;
    }
    // si sgancia da sinistra a destra
    const order = { k: 0 };
    tl.to(order, {
      k: sim.NX, duration: 0.45, ease: 'none',
      onUpdate: () => { for (let i = 0; i < Math.floor(order.k); i++) sim.inv[i] = 1; },
    }, 0)
      .add(() => { sim.tether = false; }, 0)
      .fromTo(wind.extra, { x: 0, y: 0, z: 0 }, { x: 16, y: 9, z: 6, duration: 0.7, ease: 'power2.in' }, 0)
      .add(() => { sim.attached = false; }, 0.45)
      .to(rodOffset, { y: L.visH * 0.62, duration: 0.8, ease: 'power2.in' }, 0.5)
      .add(() => {
        wind.extra.set(0, 0, 0);
        texture();
        resetCloth();
      }, 1.45)
      .to(rodOffset, { y: 0, duration: 1.7, ease: 'sine.inOut' }, 1.5);
  }

  /* ---- ciclo ---- */
  // le animazioni che muovono l'asta o il vento avanzano con il tempo della simulazione, non con l'orologio:
  // anche su un dispositivo lento il telo e l'asta restano sincronizzati
  function simTimeline(vars) {
    const tl = gsap.timeline({ ...vars, paused: true });
    simTls.push(tl);
    return tl;
  }
  function advanceTimelines() {
    for (let i = simTls.length - 1; i >= 0; i--) {
      const tl = simTls[i];
      tl.time(Math.min(tl.duration(), tl.time() + DT));
      if (tl.time() >= tl.duration()) simTls.splice(i, 1);
    }
  }
  let acc = 0;
  let nearT = 0;
  stage.onFrame((t, dt) => {
    if (!geo) return;
    acc += Math.min(dt, 1 / 15);
    let steps = 0;
    while (acc >= DT && steps < 4) { advanceTimelines(); step(); acc -= DT; steps++; }
    if (steps === 4) acc = 0;
    if (steps > 0) {
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
    rodGroup.position.y = L.rodY + rodOffset.y;
    // cursore a mano aperta sopra il telo
    if (!isMobile && (nearT += dt) > 0.15 && ptr.grab < 0) {
      nearT = 0;
      document.body.classList.toggle('on-cloth', sim.attached && ptr.inside && nearest(ptr.x, ptr.y, 30) >= 0);
    }
  });

  stage.onResize(() => { if (geo) build(); });
  lab.ready().then(() => {
    build();
    // entrata: il telo è già appeso, il vento si alza piano
    const full = wind.strength;
    wind.strength = full * 0.25;
    for (let i = 0; i < 40; i++) step();
    geo.computeVertexNormals();
    simTimeline().to(wind, { strength: full, duration: 2.5, ease: 'sine.inOut' });
  });
  lab.onChange(() => { setStill(); swap(); });

  if (debug) window.__exp = { sim, wind, L, rodOffset, stage, ptr, swap, step };
}

// avvio (in fondo: le costanti degli shader devono essere già definite)
if (!webglAvailable()) {
  noWebGLFallback();
  lab.onChange(setStill);
} else {
  start();
}
