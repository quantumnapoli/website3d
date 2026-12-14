// 2Buttons — /wear: una giacca tecnica nera costruita tutta in codice, su fondo grigio da studio.
//
// Il capo è fatto come un cartamodello: corpo, spalle, maniche raglan, collo a imbuto e cappuccio sono superfici
// generate da funzioni (sezioni squadrate, pieghe di drappeggio sull'orlo, arricciatura dei polsini). Ogni pezzo ha
// due facce: fuori il tessuto nero con cuciture in rilievo (bump map disegnata su canvas), dentro la fodera;
// nel cappuccio la fodera è grigia con il nastro azzurro sulle cuciture.
//
// Movimento: dentro non c'è nessun corpo, solo uno scheletro invisibile di 8 ossa (bacino, schiena, petto, collo,
// braccia e avambracci). Le ossa ballano in codice sul battito del brano; sopra c'è una simulazione a molle
// (orlo, cappuccio, tiretto della zip) che arriva in ritardo, come la stoffa vera.
//
// Scroll: lo scroll verticale fa scorrere di lato quattro pannelli; la giacca gira, si avvicina al cappuccio, balla.
//
// Test: ?auto (niente audio), &p=0..3 (posizione dello scroll), &beat=N (battito fermo), &dance (balla subito).

import * as THREE from 'three';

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

/* ================= texture disegnate: cuciture in rilievo e fodera ================= */
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// rilievo del tessuto: grana fine + cuciture (solco con bordi rialzati) + impunture tratteggiate
function bumpCanvas(w, h, draw, seed = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h); const r = rnd(seed);
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = (i / w) | 0;
    // trama diagonale del tessuto tecnico + un po' di rumore
    const tw = Math.sin((x + y) * 1.9) * 6 + Math.sin((x - y) * 0.7) * 2;
    const v = 128 + tw + (r() - 0.5) * 14;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const seam = (path, wid = 7) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgb(165,165,165)'; g.lineWidth = wid * 2.2; path(); g.stroke(); // bordi rialzati
    g.strokeStyle = 'rgb(55,55,55)'; g.lineWidth = wid * 0.7; path(); g.stroke(); // solco
  };
  const stitch = (path, off = 0) => {
    g.save(); g.setLineDash([7, 6]); g.lineDashOffset = off; g.strokeStyle = 'rgb(175,175,175)'; g.lineWidth = 2.2; path(); g.stroke(); g.restore();
  };
  draw(g, { seam, stitch, w, h });
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
  return t;
}
const line = (g, pts) => () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
const curve = (g, a, c1, c2, b) => () => { g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...c1, ...c2, ...b); };

// corpo: u = giro (0 = centro davanti, 0.25 = fianco sinistro del capo, 0.5 = dietro), v = altezza (0 orlo, in alto in canvas = v 1)
const TORSO_BUMP = bumpCanvas(2048, 1024, (g, { seam, stitch, w, h }) => {
  const Y = (v) => (1 - v) * h, X = (u) => u * w;
  // patta della zip davanti: due cuciture vicine ai due capi del giro
  for (const u of [0.024, 1 - 0.024, 0.006, 1 - 0.006]) { seam(line(g, [[X(u), Y(0.0)], [X(u), Y(1)]]), 5); }
  for (const u of [0.034, 1 - 0.034]) stitch(line(g, [[X(u), Y(0.0)], [X(u), Y(1)]]));
  // sprone sul petto e sulla schiena
  seam(line(g, [[X(0.88), Y(0.78)], [X(1.0), Y(0.79)]])); seam(line(g, [[X(0.0), Y(0.79)], [X(0.12), Y(0.78)]]));
  seam(line(g, [[X(0.36), Y(0.82)], [X(0.64), Y(0.82)]]));
  stitch(line(g, [[X(0.88), Y(0.765)], [X(1.0), Y(0.775)]])); stitch(line(g, [[X(0.0), Y(0.775)], [X(0.12), Y(0.765)]]));
  // pannelli curvi davanti: dall'orlo sul fianco salgono verso il giro manica
  seam(curve(g, [X(0.2), Y(0.0)], [X(0.15), Y(0.3)], [X(0.12), Y(0.55)], [X(0.15), Y(0.78)]));
  seam(curve(g, [X(0.8), Y(0.0)], [X(0.85), Y(0.3)], [X(0.88), Y(0.55)], [X(0.85), Y(0.78)]));
  // pannelli curvi dietro
  seam(curve(g, [X(0.3), Y(0.0)], [X(0.36), Y(0.3)], [X(0.44), Y(0.6)], [X(0.4), Y(0.82)]));
  seam(curve(g, [X(0.7), Y(0.0)], [X(0.64), Y(0.3)], [X(0.56), Y(0.6)], [X(0.6), Y(0.82)]));
  // fianchi
  seam(line(g, [[X(0.25), Y(0)], [X(0.25), Y(0.8)]])); seam(line(g, [[X(0.75), Y(0)], [X(0.75), Y(0.8)]]));
  // orlo ribattuto con la coulisse
  seam(line(g, [[0, Y(0.045)], [w, Y(0.045)]]), 5); stitch(line(g, [[0, Y(0.06)], [w, Y(0.06)]]), 3);
}, 3);

// manica: u = giro (0 = lato esterno), v = lungo la manica (0 spalla, 1 polsino)
const SLEEVE_BUMP = bumpCanvas(1024, 1024, (g, { seam, stitch, w, h }) => {
  const Y = (v) => v * h, X = (u) => u * w;
  seam(line(g, [[X(0.5), 0], [X(0.5), h]])); // sotto il braccio
  seam(curve(g, [X(0.15), Y(0.42)], [X(0.25), Y(0.5)], [X(0.18), Y(0.62)], [X(0.08), Y(0.72)])); // pannello del gomito
  seam(curve(g, [X(0.85), Y(0.42)], [X(0.75), Y(0.5)], [X(0.82), Y(0.62)], [X(0.92), Y(0.72)]));
  seam(line(g, [[0, Y(0.9)], [w, Y(0.9)]]), 5); stitch(line(g, [[0, Y(0.915)], [w, Y(0.915)]]));
  // elastico del polsino: tante pieghine verticali
  for (let i = 0; i < 90; i++) { const x = (i / 90) * w; g.strokeStyle = i % 2 ? 'rgb(90,90,90)' : 'rgb(170,170,170)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, Y(0.93)); g.lineTo(x + 3, h); g.stroke(); }
}, 5);

// cappuccio: u = longitudine / 2π (0 = davanti, 0.5 = dietro), v = latitudine normalizzata (0 = base, 1 = cima)
const HOOD_LAT = [-0.78, 1.5708];
const hv = (lat) => (lat - HOOD_LAT[0]) / (HOOD_LAT[1] - HOOD_LAT[0]);
const HOOD_BUMP = bumpCanvas(1024, 1024, (g, { seam, stitch, w, h }) => {
  const Y = (v) => (1 - v) * h, X = (u) => u * w;
  seam(line(g, [[X(0.5), Y(0)], [X(0.5), Y(1)]])); // cucitura centrale dietro
  stitch(line(g, [[X(0.488), Y(0)], [X(0.488), Y(1)]])); stitch(line(g, [[X(0.512), Y(0)], [X(0.512), Y(1)]]));
  seam(curve(g, [X(0.3), Y(0)], [X(0.32), Y(0.4)], [X(0.38), Y(0.75)], [X(0.46), Y(0.98)]));
  seam(curve(g, [X(0.7), Y(0)], [X(0.68), Y(0.4)], [X(0.62), Y(0.75)], [X(0.54), Y(0.98)]));
}, 7);

// fodera del cappuccio: grigio con il nastro azzurro sulle cuciture (sono le stesse linee viste da dentro)
const HOOD_LINING = (() => {
  const w = 1024, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const r = rnd(11);
  g.fillStyle = '#76797d'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.035)`; g.fillRect(r() * w, r() * h, 2, 2); }
  const Y = (v) => (1 - v) * h, X = (u) => u * w;
  const tape = (path, wid = 26) => {
    g.lineCap = 'butt'; g.strokeStyle = '#2f8fd0'; g.lineWidth = wid; path(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.setLineDash([]); path(); g.stroke(); // riflesso al centro del nastro
  };
  tape(line(g, [[X(0.5), Y(0)], [X(0.5), Y(1)]]));
  tape(curve(g, [X(0.3), Y(0)], [X(0.32), Y(0.4)], [X(0.38), Y(0.75)], [X(0.46), Y(0.98)]));
  tape(curve(g, [X(0.7), Y(0)], [X(0.68), Y(0.4)], [X(0.62), Y(0.75)], [X(0.54), Y(0.98)]));
  // fasce orizzontali come nella fodera vera: due giri attorno alla testa
  tape(line(g, [[0, Y(0.52)], [w, Y(0.52)]])); tape(line(g, [[0, Y(0.7)], [w, Y(0.7)]]));
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
})();

/* ================= materiali ================= */
const shell = (bump) => new THREE.MeshPhysicalMaterial({
  color: 0x222428, roughness: 0.7, metalness: 0,
  sheen: 0.8, sheenColor: new THREE.Color(0x5d626c), sheenRoughness: 0.55,
  bumpMap: bump, bumpScale: 4, side: THREE.FrontSide,
});
const MAT = {
  torso: shell(TORSO_BUMP), sleeve: shell(SLEEVE_BUMP), hood: shell(HOOD_BUMP), plain: shell(null),
  inside: new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.9, side: THREE.BackSide }),
  lining: new THREE.MeshStandardMaterial({ map: HOOD_LINING, color: 0x9a9a9a, roughness: 0.75, side: THREE.BackSide }),
  metal: new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.35, metalness: 0.9 }),
  cord: new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.8 }),
};

/* ================= scheletro invisibile ================= */
// posizioni a riposo (metri): orlo a y = 0, spalle a 0.63, collo 0.76, cappuccio fino a 1.16
const B = { root: 0, spine: 1, chest: 2, neck: 3, uL: 4, fL: 5, uR: 6, fR: 7 };
const SH = { L: V(0.232, 0.585, -0.01), R: V(-0.232, 0.585, -0.01) };
const EL = { L: V(0.3, 0.33, 0.0), R: V(-0.3, 0.33, 0.0) };
const WR = { L: V(0.335, 0.095, 0.03), R: V(-0.335, 0.095, 0.03) };
const bones = [];
function bone(at, parent) {
  const b = new THREE.Bone(); const pw = parent ? parent.userData.at : V();
  b.position.copy(at).sub(pw); b.userData.at = at.clone(); if (parent) parent.add(b); bones.push(b); return b;
}
const bRoot = bone(V(0, 0.12, 0));
const bSpine = bone(V(0, 0.36, 0), bRoot);
const bChest = bone(V(0, 0.58, 0), bSpine);
const bNeck = bone(V(0, 0.76, 0), bChest);
const bUL = bone(SH.L, bChest), bFL = bone(EL.L, bUL);
const bUR = bone(SH.R, bChest), bFR = bone(EL.R, bUR);
const skeleton = new THREE.Skeleton(bones);

/* ================= generatore di superfici a griglia ================= */
// fn(u, v) → { p: Vector3, w: [[osso, peso], …], flex: [orlo, cappuccio] }
function surface(nu, nv, fn, { wrap = true } = {}) {
  const cols = nu + 1, rows = nv + 1, n = cols * rows;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), fx = new Float32Array(n * 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i, u = i / nu, v = j / nv;
    const s = fn(u, v);
    pos.set([s.p.x, s.p.y, s.p.z], k * 3); uv.set([s.uv ? s.uv[0] : u, s.uv ? s.uv[1] : v], k * 2);
    const w = s.w.slice(0, 4); let tot = 0; w.forEach(([, x]) => (tot += x));
    w.forEach(([b, x], m) => { si[k * 4 + m] = b; sw[k * 4 + m] = x / tot; });
    fx.set(s.flex || [0, 0], k * 2);
  }
  const idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('flex', new THREE.BufferAttribute(fx, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (wrap) { // la cucitura del giro: stessa normale sulla prima e sull'ultima colonna
    const nr = g.attributes.normal;
    for (let j = 0; j < rows; j++) {
      const a = j * cols, b = a + nu; const t = V(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
      nr.setXYZ(a, t.x, t.y, t.z); nr.setXYZ(b, t.x, t.y, t.z);
    }
  }
  return g;
}

// sezione squadrata (superellisse): il tessuto tecnico tiene la forma, non è un tubo tondo
const sq = (t, n) => Math.sign(t) * Math.pow(Math.abs(t), 2 / n);
// rumore liscio per le pieghe
const wob = (a, b) => Math.sin(a * 1.7 + b * 0.6) * 0.5 + Math.sin(a * 3.1 - b * 1.3) * 0.3 + Math.sin(a * 5.3 + b * 2.1) * 0.2;

/* --- corpo + spalle --- */
const TORSO_TOP = 0.86; // da v = 0.86 in su la superficie chiude verso il collo (spalle)
const NECK = { y: 0.75, rx: 0.098, rz: 0.108, z: 0.006 };
function torsoAt(u, v) {
  const th = u * TAU; // 0 davanti
  const sx = Math.sin(th), cz = Math.cos(th);
  const n = 2.7;
  const vt = Math.min(v, TORSO_TOP) / TORSO_TOP; // 0..1 lungo il tubo
  // larghezze: giacca squadrata, leggermente a sacco sopra l'orlo, spalle larghe
  const hw = 0.262 + 0.012 * ss(0, 0.18, vt) - 0.006 * ss(0.3, 0.6, vt) + 0.004 * ss(0.6, 1, vt);
  const hd = 0.15 + 0.012 * ss(0.05, 0.3, vt) + 0.006 * ss(0.5, 0.9, vt) - 0.01 * ss(0.85, 1, vt);
  let x = sq(sx, n) * hw, z = sq(cz, n) * hd + 0.004;
  let y = vt * 0.62;
  // orlo stretto dalla coulisse
  const cinch = 1 - 0.045 * (1 - ss(0, 0.07, vt));
  x *= cinch; z *= cinch;
  // drappeggio: pieghe verticali morbide che si aprono verso l'orlo, più profonde sui fianchi e dietro
  const drape = (1 - vt) ** 1.6 * (0.01 + 0.006 * Math.abs(sx));
  const f = wob(th * 2.2, vt * 3) * drape;
  x += sx * f; z += cz * f;
  // spalle: dal bordo alto del tubo verso l'anello del collo
  if (v > TORSO_TOP) {
    const s = (v - TORSO_TOP) / (1 - TORSO_TOP), e = 1 - (1 - s) ** 1.7;
    const nx = Math.sin(th) * NECK.rx, nz = Math.cos(th) * NECK.rz + NECK.z;
    const side = Math.abs(sx); // sui lati la spalla è inclinata, davanti e dietro sale dritta verso il collo
    x = lerp(x, nx, e); z = lerp(z, nz, e);
    y = 0.62 + (NECK.y - 0.62) * (side * Math.pow(s, 1.35) + (1 - side) * Math.pow(s, 0.8)) + 0.018 * Math.sin(Math.PI * s) * side;
  }
  return V(x, y, z);
}
function torsoWeights(p, v) {
  const y = p.y; const w = [];
  const wr = 1 - ss(0.12, 0.34, y), ws = ss(0.12, 0.34, y) * (1 - ss(0.4, 0.58, y)), wc = ss(0.4, 0.58, y);
  w.push([B.root, wr], [B.spine, ws], [B.chest, wc]);
  // spalle e giro manica seguono un po' il braccio
  const side = p.x > 0 ? 'L' : 'R';
  const dS = p.distanceTo(SH[side]);
  const wa = 0.55 * (1 - ss(0.05, 0.16, dS)) * ss(0.14, 0.22, Math.abs(p.x));
  if (wa > 0.001) w.push([side === 'L' ? B.uL : B.uR, wa]);
  return w;
}
const torsoGeo = surface(isMobile ? 120 : 180, isMobile ? 90 : 130, (u, v) => {
  const p = torsoAt(u, v);
  return { p, w: torsoWeights(p, v), flex: [(1 - ss(0, 0.5, p.y / 0.62)) ** 1.5, 0] };
});

/* --- collo a imbuto --- */
const COLLAR = { y0: NECK.y - 0.015, y1: 0.85 };
const collarGeo = surface(96, 16, (u, v) => {
  const th = u * TAU, y = lerp(COLLAR.y0, COLLAR.y1, v);
  const fl = 1 + 0.05 * v; // si apre un filo verso l'alto
  const p = V(Math.sin(th) * NECK.rx * fl, y, Math.cos(th) * NECK.rz * fl + NECK.z + 0.008 * v);
  return { p, uv: [u, v], w: [[B.chest, 1 - v * 0.8], [B.neck, 0.2 + v * 0.8]], flex: [0, v * 0.2] };
});

/* --- cappuccio --- */
const HOOD = { c: V(0, 0.965, -0.035), rx: 0.15, ry: 0.2, rz: 0.172 };
// semi-larghezza dell'apertura (in longitudine) alla latitudine data
const OPEN = { lo: -0.58, hi: 1.2, w: 0.8 };
const openHalf = (lat) => (lat <= OPEN.lo || lat >= OPEN.hi ? 0 : OPEN.w * Math.sqrt(Math.max(0, 1 - ((2 * (lat - OPEN.lo)) / (OPEN.hi - OPEN.lo) - 1) ** 2)) ** 0.85);
function hoodAt(lon, lat) {
  const cl = Math.cos(lat);
  // a punta dietro in alto e più ampio sui lati del viso
  const peak = 1 + 0.07 * Math.max(0, -Math.cos(lon)) * ss(0.4, 1.2, lat);
  const p = V(HOOD.rx * cl * Math.sin(lon) * (1 + 0.04 * ss(-0.2, 0.5, lat)), HOOD.ry * Math.sin(lat), HOOD.rz * cl * Math.cos(lon) * peak);
  // la base si stringe sul collo
  const b = 1 - ss(-0.78, -0.3, lat);
  p.x = lerp(p.x, Math.sin(lon) * NECK.rx * 1.05, b * 0.6);
  p.z = lerp(p.z, Math.cos(lon) * NECK.rz * 1.05 + NECK.z + 0.018, b * 0.6);
  // pieghe morbide del tessuto sui lati
  const f = 0.004 * wob(lon * 3, lat * 4) * (1 - b);
  p.x += Math.sin(lon) * f; p.z += Math.cos(lon) * f;
  return p.add(HOOD.c);
}
const hoodGeo = surface(110, 70, (u, v) => {
  const lat = lerp(HOOD_LAT[0], HOOD_LAT[1], v);
  const a = openHalf(lat);
  const lon = a + (TAU - 2 * a) * u; // la riga salta l'apertura davanti
  const p = hoodAt(lon, lat);
  const top = ss(-0.2, 1.4, lat);
  return { p, uv: [lon / TAU, v], w: [[B.neck, 0.85 + 0.15 * top], [B.chest, 0.15 * (1 - top)]], flex: [0, top] };
}, { wrap: false });

// bordo arrotolato dell'apertura: un tubo lungo il contorno
function hoodRim() {
  const pts = [];
  const N = 70;
  for (let i = 0; i <= N; i++) { // da un lato in basso, su, e giù dall'altro lato
    const t = i / N;
    const lat = lerp(OPEN.lo + 0.02, OPEN.hi - 0.005, Math.sin(Math.PI * t * 0.5) ** 1) ;
    pts.push(hoodAt(openHalf(lat), lat));
  }
  const side = pts.slice(), other = side.map((p) => V(-p.x, p.y, p.z)).reverse();
  const path = new THREE.CatmullRomCurve3([...side, ...other.slice(1)]);
  const g = new THREE.TubeGeometry(path, 160, 0.013, 10, false);
  // pesi: tutto sul collo, con la cima che oscilla come il cappuccio
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), fx = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { si[i * 4] = B.neck; sw[i * 4] = 1; const y = g.attributes.position.getY(i); fx[i * 2 + 1] = ss(0.9, 1.16, y); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('flex', new THREE.BufferAttribute(fx, 2));
  return { g, ends: [pts[0], V(-pts[0].x, pts[0].y, pts[0].z)] };
}

/* --- maniche raglan --- */
function sleeveGeo(sideKey) {
  const s = sideKey === 'L' ? 1 : -1;
  const inner = V(0.13 * s, 0.6, -0.012);
  const path = new THREE.CatmullRomCurve3([inner, SH[sideKey], EL[sideKey], WR[sideKey], WR[sideKey].clone().add(V(0.004 * s, -0.028, 0.004))], false, 'centripetal');
  const L = path.getLength();
  const tS = 0.11, tE = 0.52; // dove sono spalla e gomito lungo la manica (frazione di lunghezza)
  const NU = 56, NV = isMobile ? 80 : 120;
  const g = surface(NU, NV, (u, v) => {
    const p0 = path.getPointAt(v), T = path.getTangentAt(v);
    const Bn = new THREE.Vector3().crossVectors(T, V(0, 0, 1)).normalize(); // orizzontale, verso fuori/dentro
    const N = new THREE.Vector3().crossVectors(Bn, T).normalize(); // davanti/dietro
    const th = u * TAU;
    // raggio: largo alla spalla, morbido al gomito, sbuffo prima del polsino, polsino elastico stretto
    let r = 0.084 - 0.018 * ss(0.05, 0.5, v) - 0.004 * ss(0.5, 0.85, v) + 0.006 * Math.sin(Math.PI * ss(0.72, 0.9, v)) - 0.022 * ss(0.89, 0.92, v);
    // pieghe che si accumulano sopra il polsino e nell'incavo del gomito
    r += 0.0045 * Math.sin(v * L * 95 + Math.cos(th) * 2) * ss(0.7, 0.88, v) * (1 - ss(0.88, 0.9, v));
    r += 0.003 * Math.sin(v * L * 70) * Math.exp(-(((v - tE) / 0.05) ** 2)) * Math.max(0, Math.cos(th + Math.PI));
    // arricciatura dell'elastico
    r += 0.0018 * Math.sin(th * 34) * ss(0.92, 0.94, v);
    const ex = sq(Math.cos(th), 2.3) * r * s, ez = sq(Math.sin(th), 2.3) * r * 1.06;
    const p = p0.clone().addScaledVector(Bn, ex).addScaledVector(N, ez);
    // pesi lungo la manica: petto → braccio → avambraccio
    const up = s > 0 ? B.uL : B.uR, fo = s > 0 ? B.fL : B.fR;
    const a = ss(tS - 0.08, tS + 0.06, v), b = ss(tE - 0.07, tE + 0.07, v);
    const w = [[B.chest, 1 - a], [up, a * (1 - b)], [fo, b]];
    return { p, uv: [u, v], w, flex: [0, 0] };
  });
  return g;
}

/* ================= montaggio ================= */
const garment = new THREE.Group();
scene.add(garment);
const skinned = [];
function addSkinned(geo, mat, { shadow = true } = {}) {
  const m = new THREE.SkinnedMesh(geo, mat);
  m.castShadow = shadow; m.frustumCulled = false;
  if (!skinned.length) m.add(bRoot);
  m.bind(skeleton); garment.add(m); skinned.push(m);
  return m;
}
// ogni pezzo: fuori tessuto, dentro fodera
addSkinned(torsoGeo, MAT.torso); addSkinned(torsoGeo, MAT.inside, { shadow: false });
addSkinned(collarGeo, MAT.torso); addSkinned(collarGeo, MAT.inside, { shadow: false });
addSkinned(hoodGeo, MAT.hood); addSkinned(hoodGeo, MAT.lining, { shadow: false });
for (const k of ['L', 'R']) { const g = sleeveGeo(k); addSkinned(g, MAT.sleeve); addSkinned(g, MAT.inside, { shadow: false }); }
const rim = hoodRim(); addSkinned(rim.g, MAT.plain);

// fermacorda ai lati dell'apertura e tiretto della zip con il cordino sull'orlo (pendoli con la molla)
const extras = [];
for (const e of rim.ends) {
  const stop = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.022, 14), MAT.metal);
  stop.position.copy(e).sub(bNeck.userData.at).add(V(0, -0.012, 0.004)); stop.castShadow = true; bNeck.add(stop);
}
function pendant(parent, at, len) {
  const piv = new THREE.Group(); piv.position.copy(at).sub(parent.userData.at); parent.add(piv);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, len, 6), MAT.cord); cord.position.y = -len / 2; piv.add(cord);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.006), MAT.metal); tab.position.y = -len - 0.012; tab.castShadow = true; piv.add(tab);
  extras.push({ piv, ax: 0, az: 0, vx: 0, vz: 0 });
  return piv;
}
pendant(bRoot, V(0, 0.012, torsoAt(0, 0.0).z + 0.004), 0.035); // tiretto della zip
pendant(bRoot, V(0.06, 0.02, torsoAt(0.03, 0.0).z + 0.002), 0.05); // coulisse
// linguetta del polsino
for (const k of ['L', 'R']) {
  const s = k === 'L' ? 1 : -1; const fo = k === 'L' ? bFL : bFR;
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.032, 0.022), MAT.plain);
  tab.position.copy(WR[k]).add(V(0.044 * s, 0.03, 0.0)).sub(fo.userData.at); tab.rotation.z = -0.08 * s; tab.castShadow = true; fo.add(tab);
}

/* ================= molle: orlo e cappuccio arrivano in ritardo ================= */
// due uniform condivisi: spostamento dell'orlo (xz) e del cappuccio (xyz), più l'apertura dell'orlo quando gira
const U = { hem: { value: V() }, hood: { value: V() }, flare: { value: 0 }, time: { value: 0 } };
for (const m of skinned) {
  m.material = m.material.clone();
  m.material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uHem: U.hem, uHood: U.hood, uFlare: U.flare, uTime: U.time });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 flex;\nuniform vec3 uHem; uniform vec3 uHood; uniform float uFlare; uniform float uTime;')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        {
          float fh = flex.x, fd = flex.y;
          // l'orlo si sposta come una gonna e si apre quando la giacca gira; un'onda leggera lungo il giro
          vec2 rad = normalize(position.xz + vec2(1e-4));
          float wave = sin(atan(position.x, position.z) * 5.0 - uTime * 6.0) * 0.004 * uFlare;
          transformed.xz += (uHem.xz + rad * (uFlare * 0.03 + wave)) * fh;
          transformed.y += uHem.y * fh + uFlare * 0.012 * fh;
          transformed += uHood * fd;
        }`);
  };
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
const Q = new THREE.Quaternion(), E = new THREE.Euler();
function setRot(b, x, y, z) { E.set(x, y, z, 'YXZ'); b.quaternion.setFromEuler(E); }
const pulse = (ph, k = 6) => Math.exp(-((ph % 1 + 1) % 1) * k); // colpo sul battere, poi coda
let dance = 0; // 0 = fermo e respira, 1 = balla
let beat = 0;
const prev = { root: V(), vel: V(), hood: V() };
const spring = { hem: V(), hemV: V(), hood: V(), hoodV: V(), flare: 0, flareV: 0 };
let spin = 0; // rotazione extra della figura
let lastT = performance.now();

function animate(t, dt) {
  const b = beat;
  const ph = (b % 1 + 1) % 1;
  const hit = pulse(b);
  const bar = Math.floor(b / 4), move = Math.floor(b / 8) % 4; // ogni due battute cambia figura
  const d = dance;

  // respiro quando è ferma
  const br = Math.sin(t * 1.3);
  // --- bacino: molleggio sul battere, oscillazione sui due tempi ---
  const bounce = -(0.028 * hit + 0.006) * d;
  const sway = Math.sin(b * Math.PI) * 0.035 * d;
  bRoot.position.set(sway, 0.12 + bounce + br * 0.002, 0);
  let ry = Math.sin(b * Math.PI * 0.5) * 0.22 * d;
  if (move === 2) { // giro completo in 4 battiti, per far vedere il retro in movimento
    const k = clamp((b % 8) / 4, 0, 1); ry += ss(0, 1, k) * TAU * d;
  }
  spin = ry;
  setRot(bRoot, 0, ry, -sway * 1.6);
  setRot(bSpine, 0.03 * d * hit, -ry * 0.25, Math.sin(b * Math.PI) * 0.05 * d);
  const shrug = move === 1 ? 0.05 * hit * d : 0;
  setRot(bChest, -0.02 + br * 0.006 - 0.04 * hit * d, Math.sin(b * Math.PI + 0.6) * 0.12 * d, -Math.sin(b * Math.PI) * 0.06 * d);
  bChest.position.y = 0.22 + shrug;
  // --- collo e cappuccio: annuisce sul battere ---
  const nod = (0.13 * hit - 0.03) * d * (move === 3 ? 1.6 : 1);
  setRot(bNeck, nod + br * 0.01, Math.sin(b * Math.PI * 0.5 + 1) * 0.18 * d, Math.sin(b * Math.PI) * 0.06 * d);
  // --- braccia: le maniche vuote ballano senza entrare nel corpo (sempre in fuori o in avanti) ---
  for (const s of [1, -1]) {
    const up = s > 0 ? bUL : bUR, fo = s > 0 ? bFL : bFR;
    const alt = Math.sin(b * Math.PI + (s > 0 ? 0 : Math.PI)); // alternate
    let ax = 0, az = 0.06 + br * 0.01, fx = -0.06;
    if (move === 0) { ax = -0.45 * (0.5 + 0.5 * alt) - 0.1; az = 0.22 + 0.06 * hit; fx = -0.9 - 0.35 * (0.5 + 0.5 * alt); } // pompa avanti/indietro, gomiti piegati
    if (move === 1) { ax = -0.2; az = 0.55 + 0.25 * hit; fx = -0.5 - 0.4 * hit; } // spalle su, braccia larghe
    if (move === 2) { ax = -0.15; az = 0.9 + 0.1 * alt; fx = -0.2; } // giro: maniche aperte per la forza centrifuga
    if (move === 3) { ax = -0.8 - 0.25 * hit * (s > 0 ? 1 : 0.4); az = 0.25; fx = -1.2 + 0.3 * alt; } // mani avanti a tempo
    setRot(up, lerp(0, ax, d), 0, s * lerp(0.04, az, d));
    setRot(fo, lerp(-0.05, fx, d), 0, s * 0.05 * d);
  }

  // --- molle: lo spostamento del bacino guida orlo e cappuccio, con ritardo e rimbalzo ---
  garment.updateMatrixWorld(true);
  const rp = bRoot.position.clone();
  const vel = rp.clone().sub(prev.root).divideScalar(Math.max(dt, 1e-3));
  const acc = vel.clone().sub(prev.vel).divideScalar(Math.max(dt, 1e-3));
  prev.root.copy(rp); prev.vel.copy(vel);
  const k = 90, c = 9;
  const tgt = acc.clone().multiplyScalar(-0.0016).clampLength(0, 0.05);
  tgt.y = clamp(-acc.y * 0.0012, -0.02, 0.02);
  spring.hemV.addScaledVector(tgt.sub(spring.hem).multiplyScalar(k).sub(spring.hemV.clone().multiplyScalar(c)), dt);
  spring.hem.addScaledVector(spring.hemV, dt);
  const htgt = V(Math.sin(b * Math.PI) * 0.01 * d, -0.01 * hit * d, -0.012 * hit * d).addScaledVector(acc, -0.0008).clampLength(0, 0.04);
  spring.hoodV.addScaledVector(htgt.sub(spring.hood).multiplyScalar(60).sub(spring.hoodV.clone().multiplyScalar(7)), dt);
  spring.hood.addScaledVector(spring.hoodV, dt);
  // apertura dell'orlo: cresce con la velocità di rotazione
  const spinV = Math.abs(spin - (prev.spin ?? spin)) / Math.max(dt, 1e-3); prev.spin = spin;
  const ftgt = clamp(spinV * 0.12, 0, 1) + 0.15 * hit * d;
  spring.flareV += ((ftgt - spring.flare) * 70 - spring.flareV * 8) * dt; spring.flare += spring.flareV * dt;
  U.hem.value.copy(spring.hem); U.hood.value.copy(spring.hood); U.flare.value = Math.max(0, spring.flare); U.time.value = t;
  // pendoli: tiretto e cordino
  for (const e of extras) {
    e.vx += ((-acc.z * 0.004 - e.ax) * 120 - e.vx * 6) * dt; e.ax += e.vx * dt;
    e.vz += ((acc.x * 0.004 + spring.flare * 0.4 - e.az) * 120 - e.vz * 6) * dt; e.az += e.vz * dt;
    e.piv.rotation.set(clamp(e.ax, -1, 1), 0, clamp(e.az, -1, 1));
  }
}

/* ================= camera e coreografia dello scroll ================= */
// p: 0 fronte · 1 retro · 2 dentro il cappuccio · 3 balla. Su desktop la giacca sta a destra del testo.
const camT = V(), camP = V();
function stageFor(p) {
  const wide = camera.aspect > 1;
  const side = wide ? 0.52 : 0; // spostamento della giacca verso destra
  const seg = [
    { x: side, yaw: 0.0, dist: 3.7, ty: 0.6, h: 0 },
    { x: side, yaw: Math.PI, dist: 3.6, ty: 0.6, h: 0 },
    { x: wide ? 0.32 : 0, yaw: -0.4, dist: 1.6, ty: 0.92, h: 0.1 },
    { x: side, yaw: 0.0, dist: 3.9, ty: 0.58, h: 0 },
  ];
  const i = Math.min(Math.floor(p), seg.length - 2), f = ss(0, 1, p - i);
  const a = seg[i], c = seg[i + 1];
  const o = {}; for (const k in a) o[k] = lerp(a[k], c[k], f);
  if (!wide) { o.dist *= 1.35; o.ty -= 0.08 * (1 - o.h * 5); }
  return o;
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
  // binario orizzontale
  rail.style.transform = `translate3d(${-pSmooth * 100}vw,0,0)`;
  bar.style.transform = `scaleX(${pSmooth / (PANELS - 1)})`;
  count.textContent = `0${Math.round(pSmooth) + 1} / 0${PANELS}`;

  // battito: musica vera se c'è, altrimenti un orologio a 120 BPM (solo per l'oscillazione da fermo)
  const sb = songBeat();
  beat = fixedBeat ?? (sb ?? t * 2);
  const want = forceDance || player.playing || p > 2.5 ? (player.playing || forceDance ? 1 : 0.35) : 0;
  dance = reduced ? 0 : lerp(dance, want, 1 - Math.exp(-dt * 3));
  if (fixedBeat !== null || forceDance) dance = forceDance ? 1 : dance;
  animate(t, fixedBeat !== null ? 1 / 60 : dt);

  const st = stageFor(pSmooth);
  garment.position.x = st.x;
  garment.rotation.y = st.yaw + pointerX * 0.15 * (fixedP === null ? 1 : 0);
  // la camera resta al centro: la giacca si sposta di lato e lascia spazio al testo
  const cx = st.x * 0.12;
  camT.set(cx, st.ty, 0);
  camP.set(cx + Math.sin(st.h) * st.dist, st.ty + 0.12 + st.h * 0.6, Math.cos(st.h) * st.dist);
  camera.position.copy(camP); camera.lookAt(camT);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// pronto: la geometria è tutta in codice, l'audio si scarica solo quando serve
loadEl.classList.add('is-off');
window.__wear = { ready: true, bones: { bRoot, bNeck }, U };
if (!q.has('auto')) buffer(TRACKS[0]).catch(() => {});
requestAnimationFrame(frame);
