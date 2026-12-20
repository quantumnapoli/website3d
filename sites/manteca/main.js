// MANTECA — regia della pagina.
// Il cono e il gelato sono 3D veri, costruiti in codice: cialda a tornio con la trama a rombi in rilievo,
// pallina mantecata (sfera deformata con rumore e creste del porzionatore, bordo che trabocca sul cono),
// granelle istanziate sulla superficie, colature che crescono mentre resti su un gusto.
// Tutto è legato allo scroll e quindi reversibile: il cono gira, la pallina vecchia viene sollevata e lanciata via,
// la nuova cade e si schiaccia sul cono, gli ingredienti orbitano ad anello e vengono scagliati fuori al cambio,
// il fondo sfuma da un colore all'altro e due fasce di testo gigante scorrono dietro in versi opposti.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap, ScrollTrigger, smoothScroll, isMobile, reducedMotion, finePointer, clamp } from './_shared/engine/flat/index.js';
import { HERO, GUSTI } from './gusti.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const N = GUSTI.length;
const TAU = Math.PI * 2;
const FOV = 30, VH = 10;
const D = VH / 2 / Math.tan((FOV / 2) * Math.PI / 180);
const params = new URLSearchParams(location.search);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// stato guidato dallo scroll: heroK 0..1 nell'apertura, f 0..N lungo i mesi (continuo)
const st = { heroK: 0, f: 0, fs: 0, intro: 0, ptr: { x: 0, y: 0, sx: 0, sy: 0 }, hud: -1 };
let lenis = null;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
const useGL = !params.has('nowebgl') && webglOK();
if (!useGL) document.body.setAttribute('data-no-webgl', '');

/* ───────────────────────── rumore 3D (valori su reticolo, interpolati) ───────────────────────── */
function hash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d);
  const x1 = mix(c(0, 0, 0), c(1, 0, 0), u), x2 = mix(c(0, 1, 0), c(1, 1, 0), u);
  const x3 = mix(c(0, 0, 1), c(1, 0, 1), u), x4 = mix(c(0, 1, 1), c(1, 1, 1), u);
  return mix(mix(x1, x2, v), mix(x3, x4, v), w) * 2 - 1;
}
const fbm = (x, y, z) => noise3(x, y, z) * 0.6 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.12;

/* ───────────────────────── cono di cialda ───────────────────────── */
const CONE_H = 2.5, RIM_R = 0.78;
function waffleTextures() {
  const S = 1024;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = col.height = bmp.width = bmp.height = S;
  const g = col.getContext('2d'), b = bmp.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, S);
  grd.addColorStop(0, '#d9a15c'); grd.addColorStop(1, '#c7853f');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  b.fillStyle = '#ffffff'; b.fillRect(0, 0, S, S);
  const step = S / 8;
  // le scanalature della piastra: due serie di diagonali, scure nel colore e basse nel rilievo
  for (const dir of [1, -1]) {
    for (let i = -8; i <= 16; i++) {
      const x0 = i * step;
      g.strokeStyle = 'rgba(140,78,26,.85)'; g.lineWidth = 15;
      g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + dir * S, S); g.stroke();
      g.strokeStyle = 'rgba(255,214,150,.35)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x0 + 9, 0); g.lineTo(x0 + 9 + dir * S, S); g.stroke();
      b.strokeStyle = '#000'; b.lineWidth = 18;
      b.beginPath(); b.moveTo(x0, 0); b.lineTo(x0 + dir * S, S); b.stroke();
    }
  }
  // tostatura irregolare
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 1 + Math.random() * 5;
    g.fillStyle = `rgba(${110 + Math.random() * 40},${55 + Math.random() * 30},${15},${0.05 + Math.random() * 0.12})`;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  b.filter = 'blur(3px)'; b.drawImage(bmp, 0, 0);
  const tc = new THREE.CanvasTexture(col), tb = new THREE.CanvasTexture(bmp);
  tc.colorSpace = THREE.SRGBColorSpace;
  for (const t of [tc, tb]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { tc, tb };
}
function makeCone() {
  const g = new THREE.Group();
  const { tc, tb } = waffleTextures();
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const r = 0.035 + (RIM_R - 0.035) * Math.pow(t, 0.97);
    pts.push(new THREE.Vector2(r, t * CONE_H));
  }
  const geo = new THREE.LatheGeometry(pts, 96);
  const mat = new THREE.MeshStandardMaterial({ map: tc, bumpMap: tb, bumpScale: 3.2, roughness: 0.78, side: THREE.DoubleSide });
  mat.map.repeat.set(3, 1.6); tb.repeat.set(3, 1.6);
  g.add(new THREE.Mesh(geo, mat));
  // bordo arrotolato in cima
  const lipTex = tc.clone(); lipTex.repeat.set(6, 0.3); lipTex.needsUpdate = true;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RIM_R + 0.01, 0.075, 16, 96), new THREE.MeshStandardMaterial({ map: lipTex, roughness: 0.7 }));
  lip.rotation.x = Math.PI / 2;
  lip.position.y = CONE_H;
  g.add(lip);
  return g;
}

/* ───────────────────────── pallina di gelato ───────────────────────── */
const SC_R = 1.0, SC_Y = CONE_H + 0.5;
function makeScoopGeo(seed) {
  const geo = new THREE.SphereGeometry(SC_R, isMobile ? 96 : 140, isMobile ? 72 : 110);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const ang = Math.atan2(v.z, v.x);
    let r = 1;
    r += 0.075 * fbm(v.x * 1.8 + seed, v.y * 1.8, v.z * 1.8);
    r += 0.018 * fbm(v.x * 7 + seed, v.y * 7, v.z * 7);           // grana del gelato
    // creste lasciate dal porzionatore: onde che girano intorno, più marcate in alto
    r += 0.032 * Math.sin(ang * 3 + v.y * 9 + fbm(v.x * 3, v.y * 3 + seed, v.z * 3) * 3) * sstep(-0.3, 0.7, v.y);
    // bordo che trabocca sul cono, frastagliato
    r += (0.08 + 0.07 * noise3(Math.cos(ang) * 4 + seed, Math.sin(ang) * 4, 0)) * Math.exp(-Math.pow((v.y + 0.5) / 0.12, 2));
    let y = v.y * r;
    // la parte bassa entra nel cono: si stringe e si appiattisce
    if (y < -0.55) { const k = (y + 0.55); y = -0.55 + k * 0.6; r *= 1 + k * 0.8; }
    p.setXYZ(i, v.x * r * SC_R, y * SC_R, v.z * r * SC_R);
    // venature: zone appena più chiare o più scure, come una crema lavorata a mano
    const c = 0.93 + 0.1 * fbm(v.x * 2.6 - seed, v.y * 4, v.z * 2.6) + 0.05 * Math.max(0, v.y);
    cols[i * 3] = cols[i * 3 + 1] = cols[i * 3 + 2] = c;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}
function makeBits(scoopGeo, recipe) {
  const n = isMobile ? Math.round(recipe.bitsN * 0.7) : recipe.bitsN;
  let geo;
  if (recipe.bits === 'scaglie') geo = new THREE.BoxGeometry(0.09, 0.012, 0.06);
  else if (recipe.bits === 'semi') geo = new THREE.SphereGeometry(0.014, 6, 4);
  else if (recipe.bits === 'granella') geo = new THREE.DodecahedronGeometry(0.035, 0);
  else geo = new THREE.IcosahedronGeometry(0.05, 0);
  const mat = new THREE.MeshStandardMaterial({ color: recipe.bitsColor, roughness: recipe.bits === 'scaglie' ? 0.35 : 0.6 });
  const im = new THREE.InstancedMesh(geo, mat, n);
  const pos = scoopGeo.attributes.position, nor = scoopGeo.attributes.normal;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), P = new THREE.Vector3(), Nn = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let k = 0, guard = 0;
  while (k < n && guard++ < n * 40) {
    const i = Math.floor(Math.random() * pos.count);
    P.fromBufferAttribute(pos, i);
    if (P.y < -0.32 * SC_R) continue;
    Nn.fromBufferAttribute(nor, i);
    P.addScaledVector(Nn, recipe.bits === 'semi' ? 0.002 : -0.018);
    q.setFromUnitVectors(up, Nn);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.random() * TAU));
    const sc = 0.6 + Math.random() * 0.8;
    s.set(sc, sc * (recipe.bits === 'pezzi' ? 0.45 : 0.7 + Math.random() * 0.6), sc * (0.7 + Math.random() * 0.5));
    m.compose(P, q, s);
    im.setMatrixAt(k++, m);
  }
  im.count = k;
  return im;
}
function makeDrips(color, rough, seed) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: rough * 0.7, sheen: 0.4, sheenColor: new THREE.Color(0xffffff), clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = seed * 3 + (i / n) * TAU + Math.sin(seed + i) * 0.5;
    const len = 0.35 + ((Math.sin(seed * 7 + i * 3) + 1) / 2) * 0.55;
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.055 + (i % 2) * 0.02, len, 6, 12), mat);
    d.geometry.translate(0, -len / 2, 0);   // cresce dall'attacco verso il basso
    const hold = new THREE.Group();
    // segue la parete esterna del cono, appena sotto il bordo
    hold.position.set(Math.cos(a) * (RIM_R + 0.05), CONE_H - SC_Y + 0.02, Math.sin(a) * (RIM_R + 0.05));
    hold.rotation.y = -a;
    hold.rotateZ(-Math.atan2(RIM_R, CONE_H));   // scende lungo la parete del cono
    hold.add(d);
    hold.userData.len = len;
    g.add(hold);
  }
  return g;
}

/* ───────────────────────── scena ───────────────────────── */
async function buildScene(onProgress) {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.75 : 1.6));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  cam.position.set(0, 0, D);
  sc.add(new THREE.HemisphereLight(0xfff6ee, 0x8a7064, 0.9));
  const key = new THREE.DirectionalLight(0xfff4e8, 2.4);
  key.position.set(-4, 7, 6);
  key.castShadow = !isMobile;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -4;
  key.shadow.camera.right = key.shadow.camera.top = 4;
  key.shadow.bias = -0.0005;
  sc.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4);
  rim.position.set(5, 2, -4);
  sc.add(rim);
  onProgress(0.1);

  // ingredienti fotografici
  const ingrNames = [...new Set([...HERO.ingr, ...GUSTI.flatMap((g) => g.ingr)])];
  const tex = {};
  const loader = new THREE.TextureLoader();
  let done = 0;
  await Promise.all(ingrNames.map((n) => loader.loadAsync(`media/i-${n}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; tex[n] = t; }).catch(() => {}).finally(() => onProgress(0.1 + 0.5 * (++done / ingrNames.length)))));

  /* rig: inclinazione e posizione; spin: rotazione col scroll */
  const rig = new THREE.Group();
  sc.add(rig);
  const spin = new THREE.Group();
  spin.position.y = -(SC_Y + SC_R) / 2 - 0.05;   // centra cono + pallina
  rig.add(spin);
  const cone = makeCone();
  cone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  spin.add(cone);

  // sei palline pronte (più quella dell'apertura = fragola)
  const scoops = [];
  for (let i = 0; i < N; i++) {
    const r = GUSTI[i].scoop;
    const geo = makeScoopGeo(i * 3.7 + 1.3);
    const mat = new THREE.MeshPhysicalMaterial({ color: r.color, vertexColors: true, roughness: r.rough, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff), clearcoat: r.rough < 0.4 ? 0.5 : 0.12, clearcoatRoughness: 0.4 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    const holder = new THREE.Group();
    holder.add(mesh);
    holder.add(makeBits(geo, r));
    const drips = makeDrips(r.color, r.rough, i + 1);
    holder.add(drips);
    holder.position.y = SC_Y;
    holder.visible = false;
    spin.add(holder);
    scoops.push({ holder, drips });
    onProgress(0.6 + 0.4 * ((i + 1) / N));
  }

  /* ingredienti ad anello (cartelli rivolti alla camera) */
  const plane = new THREE.PlaneGeometry(1, 1);
  const rings = [HERO, ...GUSTI].map((t) => t.ingr.map((n, i) => {
    const tx = tex[n];
    const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
    const asp = tx && tx.image ? tx.image.width / tx.image.height : 1;
    m.userData = { asp, a0: (i / t.ingr.length) * TAU + Math.random() * 0.3, h: (Math.random() - 0.5) * 0.9, sz: 0.5 + Math.random() * 0.3, rot: Math.random() * TAU, sp: (Math.random() - 0.5) * 0.8 };
    m.visible = false;
    sc.add(m);
    return m;
  }));

  /* brina */
  const FN = isMobile ? 50 : 110;
  const fGeo = new THREE.BufferGeometry();
  const fPos = new Float32Array(FN * 3), fSeed = new Float32Array(FN);
  for (let i = 0; i < FN; i++) fSeed[i] = Math.random();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const c2 = document.createElement('canvas'); c2.width = c2.height = 32;
  const g2 = c2.getContext('2d'); const rg = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, '#fff'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 32, 32);
  const fMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c2), size: 0.08, transparent: true, opacity: 0.8, depthWrite: false });
  sc.add(new THREE.Points(fGeo, fMat));

  /* layout */
  const L = { VW: 16, mob: false };
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    L.VW = VH * cam.aspect;
    L.mob = cam.aspect < 1 || w <= 760;
  }
  const MODEL_H = SC_Y + SC_R + 0.1;
  function place(k) {
    // apertura: cono grande, basso e inclinato; mesi: centrato, un po' più piccolo, inclinato dall'altra parte
    let sh, yh, ss, ys;
    if (L.mob) {
      sh = Math.min(VH * 0.56, L.VW * 1.3) / MODEL_H; yh = -VH * 0.17;
      const top = VH / 2 - VH * 0.2, bot = -VH / 2 + VH * 0.3;
      ss = Math.min((top - bot) * 0.98, L.VW * 1.25) / MODEL_H; ys = (top + bot) / 2;
    } else {
      sh = (VH * 0.74) / MODEL_H; yh = -VH * 0.1;
      ss = (VH * 0.7) / MODEL_H; ys = -VH * 0.04;
    }
    rig.scale.setScalar(mix(sh, ss, k));
    rig.position.set(0, mix(yh, ys, k), 0);
    rig.rotation.z = mix(-0.2, 0.14, sstep(0, 1, k));
    rig.rotation.x = 0.16;
  }

  /* frame: tutto dipende da f (scroll) e un poco dal tempo */
  const clock = new THREE.Clock();
  let tAcc = 0;
  const W = new THREE.Vector3();
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    tAcc += reducedMotion ? 0 : dt;
    st.fs += (st.f - st.fs) * (reducedMotion ? 1 : 0.14);
    const f = st.fs, P = st.ptr;
    P.sx += (P.x - P.sx) * 0.05; P.sy += (P.y - P.sy) * 0.05;
    cam.position.set(P.sx * 0.45, -P.sy * 0.3, D);
    cam.lookAt(0, 0, 0);
    place(st.heroK);
    // scambio: attorno a ogni confine k (k=1..N-1) c'è una finestra di scroll in cui la pallina cambia
    const fc = clamp(f, 0, N - 1e-4);
    const k = Math.round(fc);
    const inWin = k >= 1 && k <= N - 1;
    const s = inWin ? sstep(k - 0.28, k + 0.28, fc) : 0;
    // giri accumulati: mezzo giro in più per ogni scambio, continuo anche fuori dalle finestre
    let swaps = 0;
    for (let j = 1; j < N; j++) swaps += sstep(j - 0.28, j + 0.28, fc);
    spin.rotation.y = tAcc * 0.25 + f * 1.4 + swaps * Math.PI;
    scoops.forEach((o) => { o.holder.visible = false; });
    const lift = (o, u) => {        // sollevata e lanciata via in alto a destra, girando
      o.holder.visible = u < 0.98;
      o.holder.position.set(u * u * 2.4, SC_Y + u * u * 5.5, 0);
      o.holder.rotation.set(u * 1.6, 0, -u * 2.2);
      o.holder.scale.setScalar(1 - u * 0.25);
    };
    const drop = (o, u) => {        // cade dall'alto, tocca il cono, si schiaccia e torna
      o.holder.visible = u > 0.02;
      const fall = 1 - sstep(0, 0.62, u);
      const land = sstep(0.55, 0.7, u) * (1 - sstep(0.7, 1, u));
      o.holder.position.set(0, SC_Y + fall * fall * 6, 0);
      o.holder.rotation.set(0, (1 - u) * 2, 0);
      o.holder.scale.set(1 + land * 0.16, 1 - land * 0.22, 1 + land * 0.16);
    };
    let curIdx = !inWin ? (k < 1 ? 0 : N - 1) : (s < 0.5 ? k - 1 : k);
    if (inWin && s > 0 && s < 1) {
      lift(scoops[k - 1], sstep(0, 0.55, s));
      drop(scoops[k], sstep(0.3, 1, s));
    } else {
      const ri = inWin ? (s >= 1 ? k : k - 1) : curIdx;
      drop(scoops[ri], ri === 0 ? st.intro : 1);
    }
    // colature: crescono restando su un gusto (metà finestra), rientrano durante lo scambio
    scoops.forEach((o, i) => {
      const local = clamp(fc - i + 0.5, 0, 1);
      const melt = sstep(0.15, 0.85, local) * (1 - sstep(0.85, 1, local)) + (st.heroK < 0.5 && i === 0 ? 0.6 : 0);
      o.drips.children.forEach((h, j) => {
        const g = clamp(melt * 1.2 - j * 0.08 + Math.sin(tAcc * 0.6 + j) * 0.04, 0.001, 1);
        h.scale.set(1, g, 1);
        h.visible = g > 0.02;
      });
    });
    // anelli di ingredienti: quello dell'apertura, poi uno per gusto; scagliati fuori al cambio
    W.set(0, SC_Y, 0); spin.localToWorld(W);
    const scale = rig.scale.x;
    const ringOf = (ri, out, inK) => {
      rings[ri].forEach((m) => {
        const u = m.userData;
        const vis = inK > 0.01 && out < 0.99;
        m.visible = vis;
        if (!vis) return;
        const a = u.a0 + tAcc * 0.18 + f * 0.9;
        const R = scale * (1.55 + out * 3.2 + (1 - inK) * 2.4) * (L.mob ? 0.95 : 1.15);
        m.position.set(W.x + Math.cos(a) * R, W.y + u.h * scale + Math.sin(a) * R * 0.22 + out * 2, W.z + Math.sin(a) * R * 0.75);
        m.quaternion.copy(cam.quaternion);
        m.rotateZ(u.rot + tAcc * u.sp + out * 4);
        const sz = u.sz * scale * (L.mob ? 0.75 : 0.62) * (0.4 + 0.6 * inK);
        m.scale.set(sz * Math.min(1, u.asp), sz / Math.max(1, u.asp), 1);
        m.material.opacity = Math.min(1, inK * 2) * (1 - out);
      });
    };
    rings.forEach((r) => r.forEach((m) => { m.visible = false; }));
    const hk = st.heroK;
    ringOf(0, sstep(0.2, 0.8, hk), 1);
    for (let i = 0; i < N; i++) {
      const inK = i === 0 ? sstep(0.3, 1, hk) : sstep(i - 0.2, i + 0.2, fc);
      const out = i === N - 1 ? 0 : sstep(i + 1 - 0.25, i + 1 + 0.1, fc);
      if (inK > 0 && out < 1) ringOf(i + 1, out, inK);
    }
    // brina
    for (let i = 0; i < FN; i++) {
      const sd = fSeed[i];
      const life = (tAcc * (0.02 + sd * 0.035) + sd * 13) % 1;
      fPos[i * 3] = Math.sin(sd * 77.1) * 0.55 * L.VW + Math.sin(tAcc * 0.6 + sd * 30) * 0.3;
      fPos[i * 3 + 1] = VH * 0.6 - life * VH * 1.2;
      fPos[i * 3 + 2] = Math.cos(sd * 41.3) * 3;
    }
    fGeo.attributes.position.needsUpdate = true;
    renderer.render(sc, cam);
    pageFrame(f, curIdx);
  }
  addEventListener('resize', resize);
  resize();
  return { frame };
}

/* ───────────────────────── pagina: fondo, fasce, HUD ───────────────────────── */
const C = (h) => new THREE.Color(h);
const THEMES = GUSTI.map((g) => ({ bg: C(g.bg), ink: C(g.ink), word: C(g.word3d) }));
const HTH = { bg: C(HERO.bg), ink: C(HERO.ink), word: C(HERO.word3d) };
const tmp = { bg: new THREE.Color(), ink: new THREE.Color(), word: new THREE.Color() };
const mq = { a: null, b: null, wa: 1, wb: 1, txt: '' };
function setMarquee(t) {
  const key = t.word;
  if (mq.txt === key) return;
  mq.txt = key;
  const a = (t.word + ' · ').repeat(6), b = ((t.nome || t.riga) + ' — ').repeat(8);
  mq.a.firstElementChild.textContent = a + a;
  mq.b.firstElementChild.textContent = b + b;
  mq.wa = mq.a.firstElementChild.offsetWidth / 2;
  mq.wb = mq.b.firstElementChild.offsetWidth / 2;
}
let tAcc2 = 0, last = performance.now();
function pageFrame(f, idx) {
  const now = performance.now(); tAcc2 += reducedMotion ? 0 : (now - last) / 1000; last = now;
  const fc = clamp(f, 0, N - 1e-4);
  const hk = st.heroK;
  // colore di fondo: sfuma con lo scroll nelle finestre di scambio (e dall'apertura al primo mese)
  const k = Math.round(fc);
  const s = k >= 1 && k <= N - 1 ? sstep(k - 0.28, k + 0.28, fc) : 0;
  const A = k >= 1 && k <= N - 1 ? THEMES[k - 1] : THEMES[fc < 0.5 ? 0 : N - 1];
  const B = k >= 1 && k <= N - 1 ? THEMES[k] : A;
  for (const key of ['bg', 'ink', 'word']) tmp[key].copy(A[key]).lerp(B[key], s);
  const hm = 1 - sstep(0.45, 0.95, hk);
  for (const key of ['bg', 'ink', 'word']) tmp[key].lerp(HTH[key], hm);
  const rs = root.style;
  rs.setProperty('--bg', '#' + tmp.bg.getHexString());
  rs.setProperty('--ink', '#' + tmp.ink.getHexString());
  rs.setProperty('--word', '#' + tmp.word.getHexString());
  // fasce di testo: contenuto del gusto corrente, posizione legata allo scroll
  setMarquee(hm > 0.5 ? HERO : GUSTI[idx]);
  const px = (scrollY * 0.9 + tAcc2 * 40);
  mq.a.style.transform = `translate3d(${-(px % mq.wa)}px,0,0)`;
  mq.b.style.transform = `translate3d(${-mq.wb + (px * 0.8 % mq.wb)}px,0,0)`;
  // HUD: il testo cambia a metà dello scambio
  if (hk > 0.5 && idx !== st.hud) { fillHud(idx, st.hud >= 0); st.hud = idx; }
}

/* ───────────────────────── HUD ───────────────────────── */
function buildHud() {
  $('#mesi').innerHTML = GUSTI.map((g, i) => `<li><button type="button" data-k="${i}" aria-label="${g.mese}: ${g.nome}"><i style="--c:${g.scoop.color}"></i><span>${g.mese.slice(0, 3)}</span></button></li>`).join('');
  $('#mesi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.k); });
  $('#prev').addEventListener('click', () => goTo(Math.max(0, st.hud) - 1 < 0 ? N - 1 : st.hud - 1));
  $('#next').addEventListener('click', () => goTo((Math.max(0, st.hud) + 1) % N));
}
const tempObj = { v: -12 };
function fillHud(k, animate) {
  const g = GUSTI[k];
  const apply = () => {
    $('#hMese').textContent = g.mese;
    $('#hN').textContent = String(k + 1).padStart(2, '0');
    $('#hNome').textContent = g.nome;
    $('#hFrase').textContent = g.frase;
    $('#hTesto').textContent = g.testo;
    $('#hBase').textContent = g.base;
    $('#hIngr').innerHTML = g.ingredienti.map((t) => `<li>${t}</li>`).join('');
    document.querySelectorAll('#mesi button').forEach((b, i) => b.setAttribute('aria-current', i === k ? 'true' : 'false'));
  };
  gsap.to(tempObj, { v: g.temp, duration: reducedMotion || !animate ? 0 : 0.9, ease: 'power2.out', onUpdate: () => { $('#hTemp').textContent = String(Math.round(tempObj.v)); } });
  if (!animate || reducedMotion) { apply(); return; }
  // il nome scorre di lato come la pallina che viene lanciata via
  const els = ['#hNome', '#hFrase'];
  gsap.killTweensOf(els);
  gsap.to(els, { xPercent: 40, opacity: 0, duration: 0.22, ease: 'power2.in', stagger: 0.03, onComplete: () => {
    apply();
    gsap.fromTo(els, { xPercent: -30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.05 });
  } });
}

/* ───────────────────────── scroll ───────────────────────── */
function sectionY(k) {
  const s = $('.gusti');
  const top = s.getBoundingClientRect().top + scrollY;
  return top + (s.offsetHeight - innerHeight) * ((k + 0.5) / N);
}
function goTo(k) {
  const y = sectionY(k);
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
function setupScroll() {
  ScrollTrigger.create({ trigger: '.banco', start: 'top top', end: 'bottom top', onUpdate: (s) => { st.heroK = s.progress; } });
  ScrollTrigger.create({
    trigger: '.gusti', start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { st.f = s.progress * N; },
  });
  ScrollTrigger.create({ trigger: '.gusti', start: 'top 55%', end: 'bottom bottom', onToggle: (s) => $('#hud').classList.toggle('is-on', s.isActive) });
}

/* ───────────────────────── avvio ───────────────────────── */
async function start() {
  mq.a = $('#mq1'); mq.b = $('#mq2');
  buildHud();
  const ldT = $('#ldT'), bar = $('#ldBar');
  const prog = (p) => { const v = Math.round(20 - p * 32); ldT.textContent = v > 0 ? `+${v}` : String(v); bar.style.transform = `scaleX(${p})`; };
  await (document.fonts ? document.fonts.ready : Promise.resolve());
  setMarquee(HERO);
  let scene = null;
  if (useGL) {
    try { scene = await buildScene(prog); } catch (e) { console.warn('3D non disponibile', e); document.body.setAttribute('data-no-webgl', ''); }
  }
  prog(1);
  lenis = smoothScroll();
  if (finePointer) addEventListener('pointermove', (e) => { st.ptr.x = (e.clientX / innerWidth) * 2 - 1; st.ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  fillHud(0, false);
  setupScroll();
  gsap.ticker.add(scene ? scene.frame : () => pageFrame(st.f, clamp(Math.round(st.f - 0.5), 0, N - 1)));
  const ld = $('#loader');
  gsap.to(ld, { clipPath: 'inset(0 0 100% 0)', duration: reducedMotion ? 0.01 : 0.9, delay: 0.3, ease: 'power3.inOut', onComplete: () => ld.remove() });
  gsap.from(['.banco__kicker', '.banco__claim', '.banco__foot', '.nav'], { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, delay: reducedMotion ? 0 : 0.9, ease: 'power3.out' });
  // entrata: la prima pallina cade sul cono mentre il loader si ritira
  if (reducedMotion) st.intro = 1; else gsap.to(st, { intro: 1, duration: 1.5, delay: 0.55, ease: 'none' });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
start();
