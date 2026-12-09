// Il loft di Two Buttons come diorama clay, sul modello dell'immagine di riferimento del committente:
// pedana ottagonale con LED, pavimento scuro lucido, pareti con il bordo bianco spesso, doghe scure,
// pannelli rossi, finestra industriale, logo Two Buttons in rilievo (gli anelli della "o" sono i due bottoni), salotto,
// scrivania, libreria, set video con neon blu, cabinato arcade e flipper, biliardo al centro.
import * as THREE from 'three';
import { FontLoader } from './vendor/addons/loaders/FontLoader.js';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from './vendor/addons/lights/RectAreaLightUniformsLib.js';
import { createBuild } from './build.js';
import { DETAIL, rbox, lathe, rcyl, rrect, extrude, tube, sph, cyl, torus, mk, group, canvasTex, rng, bake, merge } from './clay.js';
import * as F from './models/furniture.js';
import { person, animatePerson } from './models/people.js';
import { createReach } from './ik.js';
import { arcadeCabinet, pinball, arcadeMaterials } from './models/arcade.js';
import { poolTable, cue, ballMaterial, BALL_R } from './models/pool.js';
import { buildBar, djConsole, barMaterials } from './models/bar.js';
import { TRACKS } from './music.js';
import { createReflector } from './reflect.js';
import { buildPark, PARK } from './park.js';
import { buildBath } from './bath.js';
import { t as tx } from './i18n.js';

export const COLORS = { red: '#ff3b47', blue: '#3461ff', paper: '#f3f2ee', ink: '#060607', bg: '#dcdbe4' };

// pianta della pedana (x, z): fronte smussato come nel riferimento
// lo studio è largo 21 m: da x = -11,5 (parete di Massimo, con il bagno nell'angolo in fondo) a x = 9,5
export const XL = -11.5, XR = 9.5;
const OUTLINE = [[XL, -5.5], [XR, -5.5], [XR, 3.5], [XR - 2, 5.5], [XL + 2, 5.5], [XL, 3.5]];
// di quanto si è spostata ogni area rispetto alla pianta di 16 m (le aree lungo i muri seguono il loro muro)
export const ZONE_DX = { mind: -3.5, make: -1.0, work: 1.5, lab: 1.5, bar: 0 };
// la fascia davanti: bar a sinistra, console al centro, biliardo a destra (coordinate del mondo)
export const FRONT = { bar: [-4.7, 3.35], dj: [0.5, 3.0], pool: [6.0, 3.2] };
const WALL_H = 4.2, WALL_T = 0.32;

/* ---------------- materiali ---------------- */
function makeMaterials() {
  const std = (color, roughness = 0.5, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const phys = (color, roughness = 0.35, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, ...extra });
  const emi = (color, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: true });
  const M = {
    white: std('#f2f0eb', 0.42), shell: std('#f4f3f0', 0.55), cream: std('#f1ebe2', 0.62),
    black: std('#1d1d22', 0.42), blackMatte: std('#25252b', 0.7), slat: std('#1b1b20', 0.5), wallDark: std('#202026', 0.6),
    blackMatteDouble: std('#202025', 0.7, { side: THREE.DoubleSide }),
    red: phys('#e3202d', 0.32), redPanel: phys('#d81b28', 0.45, { clearcoat: 0.3 }), blueBtn: phys('#2d55f2', 0.28),
    felt: std('#c8141f', 0.92), cushion: std('#a90f19', 0.85), pocket: std('#0b0b0d', 0.8),
    wood: std('#b88454', 0.5), cueWood: std('#d9b27c', 0.4), coffee: std('#2a160b', 0.2),
    chrome: new THREE.MeshStandardMaterial({ color: '#e9e9ee', roughness: 0.16, metalness: 1 }),
    steel: new THREE.MeshStandardMaterial({ color: '#9a9ca4', roughness: 0.35, metalness: 0.85 }),
    silver: new THREE.MeshStandardMaterial({ color: '#d4d6dc', roughness: 0.22, metalness: 0.95 }),
    keycap: std('#2a2a31', 0.5), bookGrey: std('#8d8b92', 0.55), yellow: std('#f2c230', 0.45),
    skin: std('#e8b592', 0.55), skinDeep: std('#dea381', 0.55), eye: std('#141416', 0.15), lips: std('#a5524c', 0.5),
    hairDark: std('#2a211c', 0.62), hairGrey: std('#5e5955', 0.62), hairBrown: std('#4f3d31', 0.66), stubble: std('#a98b78', 0.72),
    jacket: std('#1f1f25', 0.62), jacketLapel: std('#18181d', 0.55), tee: std('#2c2c33', 0.7), teeWhite: std('#f4f3ef', 0.7),
    vest: std('#262a39', 0.6), shirt: std('#f3f2ee', 0.6), shirtCuff: std('#f3f2ee', 0.6),
    pantsDark: std('#24252d', 0.66), pantsNavy: std('#2a3047', 0.66), sock: std('#1b1b20', 0.7),
    shoe: std('#f6f5f2', 0.42), sole: std('#e3e3e3', 0.6),
    leaf: std('#4a9a2c', 0.5, { side: THREE.DoubleSide }), leafInst: std('#ffffff', 0.5, { side: THREE.DoubleSide }), stem: std('#3f6e22', 0.6), soil: std('#3a2a20', 0.9),
    lensGlass: std('#1a2340', 0.05, { metalness: 0.4 }),
    screenOff: std('#0a0a0d', 0.2), screenSmall: emi('#6d8cff', 1.6),
    bulb: emi('#fff1d6', 4.5), bulbSpot: emi('#fff6e8', 6), bulbOff: std('#efece6', 0.3),
    softbox: emi('#ffffff', 2.4), coinLit: emi('#ff6a2a', 5), startLit: emi('#fff2b0', 3.5),
    led: emi('#ff3b47', 5), neonBlue: emi('#3a68ff', 5.5), neonText: emi('#ffd9dd', 4.2),
    // bersagli dei clic: servono solo al raycast. Con visible:false il renderer li salta (prima un centinaio di
    // scatole invisibili venivano comunque disegnate a ogni passata), mentre il raycast li trova lo stesso
    proxy: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, visible: false }),
  };
  return M;
}

/* ---------------- texture ---------------- */
function floorTextures() {
  // piastrelle 1 m con fughe sottili e una leggera variazione di tono
  const R = rng(5);
  const N = 4, px = 256;
  const map = canvasTex(N * px, N * px, (ctx, w) => {
    ctx.fillStyle = '#121216'; ctx.fillRect(0, 0, w, w);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const v = 52 + Math.floor(R() * 10);
      ctx.fillStyle = `rgb(${v},${v},${v + 6})`;
      ctx.fillRect(i * px + 2, j * px + 2, px - 4, px - 4);
      for (let k = 0; k < 120; k++) { ctx.fillStyle = `rgba(255,255,255,${R() * 0.035})`; ctx.fillRect(i * px + R() * px, j * px + R() * px, 2, 2); }
    }
  }, { repeat: [(XR - XL) / N, 11 / N] });
  const bump = canvasTex(N * px, N * px, (ctx, w) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) ctx.fillRect(i * px + 3, j * px + 3, px - 6, px - 6);
  }, { repeat: [(XR - XL) / N, 11 / N], srgb: false });
  return { map, bump };
}

function skylineTexture() {
  // cielo di giorno, freddo e chiaro, con la città lontana
  const R = rng(9);
  return canvasTex(1024, 768, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7fa6ff'); g.addColorStop(0.6, '#c7d7ff'); g.addColorStop(1, '#eef1ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) {
      const bw = 30 + R() * 70, bh = 120 + R() * 340, x = R() * w;
      ctx.fillStyle = `rgba(${120 + R() * 40},${140 + R() * 40},${200 + R() * 30},0.55)`;
      ctx.fillRect(x, h - bh, bw, bh);
    }
  });
}

function glowTexture() {
  // bagliore del LED sul fondale, sotto la pedana
  return canvasTex(1024, 768, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    const sx = w / 22, sz = h / 16;
    ctx.filter = 'blur(26px)';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 30;
    ctx.beginPath(); OUTLINE.forEach(([x, z], i) => (i ? ctx.lineTo(x * sx, z * sz) : ctx.moveTo(x * sx, z * sz))); ctx.closePath(); ctx.stroke();
    ctx.filter = 'blur(8px)'; ctx.lineWidth = 8;
    ctx.beginPath(); OUTLINE.forEach(([x, z], i) => (i ? ctx.lineTo(x * sx, z * sz) : ctx.moveTo(x * sx, z * sz))); ctx.closePath(); ctx.stroke();
  }, { srgb: true });
}

function backdropTexture() {
  return canvasTex(64, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e6e5ee'); g.addColorStop(0.55, '#d9d8e2'); g.addColorStop(1, '#c9c8d4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function printTexture() {
  return canvasTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#f5f3ee'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e3202d'; ctx.beginPath(); ctx.arc(w * 0.38, h * 0.42, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d55f2'; ctx.beginPath(); ctx.arc(w * 0.62, h * 0.42, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d1d22'; ctx.fillRect(w * 0.2, h * 0.78, w * 0.6, 6); ctx.fillRect(w * 0.3, h * 0.82, w * 0.4, 4);
  });
}

/* ---------------- testo 3D ---------------- */
async function loadFont(url) {
  const json = await (await fetch(url)).json();
  return new FontLoader().parse(json);
}

// neon: i contorni dei glifi diventano tubi luminosi
function neonText(font, lines, size, mat, { r = 0.011, lineH = 1.25 } = {}) {
  const g = new THREE.Group();
  lines.forEach((text, li) => {
    const shapes = font.generateShapes(text, size);
    const geos = [];
    let minX = Infinity, maxX = -Infinity;
    for (const s of shapes) for (const p of s.getPoints(6)) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
    const off = -(minX + maxX) / 2, y = -li * size * lineH;
    for (const s of shapes) {
      for (const path of [s, ...s.holes]) {
        const pts = path.getPoints(6).map((p) => new THREE.Vector3(p.x + off, p.y + y, 0));
        if (pts.length < 3) continue;
        const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.2);
        // tubi senza ombreggiatura (solo la sagoma conta): su telefono bastano meno segmenti, a occhio identici
        geos.push(DETAIL.k < 1 ? new THREE.TubeGeometry(curve, Math.max(16, pts.length * 2), r, 5, true) : new THREE.TubeGeometry(curve, Math.max(24, pts.length * 3), r, 8, true));
      }
    }
    geos.forEach((geo) => mk(geo, mat, { parent: g, cast: false, receive: false }));
  });
  return g;
}

/* ======================================================================================= */
export async function buildLoft({ stage, quality, isMobile, progress = () => {} }) {
  const { renderer, scene } = stage;
  DETAIL.k = quality.tier === 'low' ? 0.6 : quality.tier === 'mid' ? 0.85 : 1;
  const M = makeMaterials();
  Object.assign(M, arcadeMaterials());
  // foglie che ondeggiano (come MeshWobbleMaterial dell'esempio pmndrs): la punta si muove più della base,
  // ogni foglia ha la sua fase ricavata dalla posizione dell'istanza
  const wobble = { value: 0 };
  M.leafInst.onBeforeCompile = (sh) => {
    sh.uniforms.uWob = wobble;
    sh.vertexShader = 'uniform float uWob;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float wph = 0.0;
      #ifdef USE_INSTANCING
        wph = instanceMatrix[3].x * 7.0 + instanceMatrix[3].y * 5.0 + instanceMatrix[3].z * 3.0;
      #endif
      float tip = clamp(position.y / 0.36, 0.0, 1.0);
      transformed.z += sin(uWob * 2.1 + wph) * 0.05 * tip * tip;
      transformed.x += sin(uWob * 1.7 + wph * 1.3) * 0.025 * tip;`);
  };
  M.leafInst.customProgramCacheKey = () => 'leaf-wobble';
  const root = new THREE.Group();
  scene.add(root);
  const zones = {};

  /* ---------- ambiente e fondale chiaro ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.55;
  scene.background = backdropTexture();
  RectAreaLightUniformsLib.init();
  progress(0.05);

  /* ---------- luci ---------- */
  const hemi = new THREE.HemisphereLight('#ffffff', '#8b8896', 0.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e8', 2.3);
  sun.position.set(-8, 15, 10); sun.target.position.set(0.5, 0, -1);
  scene.add(sun, sun.target);
  if (quality.shadows !== false) {
    sun.castShadow = true;
    // telefono: mappa 1024 con 8 campioni di sfumatura (stessa penombra in metri). Il ricalcolo costa un ottavo:
    // era il frame lungo che tornava a cadenza fissa
    const lean = quality.tier !== 'high';
    const s = lean ? 1024 : 4096;
    sun.shadow.mapSize.set(s, s);
    const c = sun.shadow.camera; c.left = -15; c.right = 15; c.top = 12; c.bottom = -12; c.near = 2; c.far = 40;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = lean ? 2.5 : 5; sun.shadow.blurSamples = lean ? 8 : 16;
  }
  const fill = new THREE.DirectionalLight('#e6ebff', 0.6);
  fill.position.set(12, 7, 9);
  scene.add(fill);
  const lights = { sun, hemi, fill };

  /* ---------- pedana: basamento, pavimento lucido, LED ---------- */
  const outline = new THREE.Shape();
  OUTLINE.forEach(([x, z], i) => (i ? outline.lineTo(x, -z) : outline.moveTo(x, -z)));
  outline.closePath();
  const base = extrude(outline, 0.5, { bevel: 0.05, bevelSeg: 4, curveSeg: 2 });
  base.rotateX(-Math.PI / 2);
  mk(base, M.black, { parent: root, pos: [0, -0.3, 0] }).userData.build = 'base';
  // pavimento: lastra unica con le piastrelle in texture (bordi netti sullo smusso)
  const ft = floorTextures();
  const floorMat = new THREE.MeshStandardMaterial({ map: ft.map, bumpMap: ft.bump, bumpScale: 1.2, roughness: 0.3, metalness: 0, color: '#ffffff' });
  const floorGeo = new THREE.ShapeGeometry(outline, 4);
  floorGeo.rotateX(-Math.PI / 2);
  { const p = floorGeo.attributes.position, uv = floorGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - XL) / (XR - XL), (p.getZ(i) + 5.5) / 11); }
  const floor = mk(floorGeo, floorMat, { parent: root, pos: [0, -0.049, 0], cast: false });
  floor.userData.dynamic = true;
  floor.userData.build = 'floor';
  let reflector = null;
  // il riflesso del pavimento ridisegna la scena una seconda volta: sul telefono si rinuncia, a favore della fluidità
  if (quality.tier !== 'low' && !isMobile) { reflector = createReflector(renderer, { planeY: -0.049, scale: quality.tier === 'high' ? 0.5 : 0.35 }); reflector.patch(floorMat, { strength: 0.6, blur: 2.4 }); }
  // striscia LED lungo il bordo inferiore della pedana
  const ledPts = OUTLINE.map(([x, z]) => {
    const l = Math.hypot(x, z); const k = (l + 0.06) / l; return new THREE.Vector3(x * k, PARK.plaza + 0.05, z * k);
  });
  const ledCurve = new THREE.CatmullRomCurve3(ledPts, true, 'catmullrom', 0);
  const ledMat = M.led;
  mk(new THREE.TubeGeometry(ledCurve, 240, 0.035, 10, true), ledMat, { parent: root, cast: false, receive: false, dynamic: true }).userData.build = 'floor';
  // bagliore sul fondale e ombra della pedana
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color: COLORS.red, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = mk(new THREE.PlaneGeometry(28, 16), glowMat, { parent: root, pos: [(XL + XR) / 2, PARK.plaza + 0.006, 0], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false, dynamic: true });
  glow.userData.noAO = true;
  glow.userData.build = 'glow';
  glowMat.opacity = 0.55;
  // intorno: il parco (piazza, prato, alberi, panchine, lampioni, cielo, insegna)
  const park = buildPark({ scene, root, M, quality, outline: OUTLINE });
  progress(0.12);

  /* ---------- pareti: guscio bianco spesso, doghe, pannelli rossi, finestra ---------- */
  const wallZ = -5.5, wallLX = XL, wallRX = XR;
  const WIN = { z: -0.75, w: 2.4 }; // finestra sulla parete di Massimo
  // guscio esterno bianco (con il bordo arrotondato in cima)
  const W = (o) => { o.userData.build = 'wall'; return o; }; // nell'intro le pareti salgono dal pavimento
  W(mk(rbox(XR - XL + WALL_T * 2, WALL_H, WALL_T, 0.12, 6), M.shell, { parent: root, pos: [(XL + XR) / 2, WALL_H / 2 - 0.05, wallZ - WALL_T / 2] }));
  // parete sinistra con il vano della finestra (z -1.95 … 0.45, y 0.55 … 3.75): più indietro c'è il bagno
  {
    // la forma è in (z, y) con z che va da -5.5-T a 3.5: centro in z = -1.0 - T/2
    const s = new THREE.Shape();
    const z0 = wallZ - WALL_T, z1 = 3.5;
    rrect(z1 - z0, WALL_H, 0.12, s, (z0 + z1) / 2, WALL_H / 2);
    s.holes.push(rrect(WIN.w, 3.2, 0.06, new THREE.Path(), WIN.z, 2.15));
    const geo = extrude(s, WALL_T, { bevel: 0.1, bevelSeg: 6, curveSeg: 12 });
    geo.rotateY(-Math.PI / 2);
    W(mk(geo, M.shell, { parent: root, pos: [wallLX - WALL_T / 2, -0.05, 0] }));
    const s2 = new THREE.Shape();
    rrect(z1 - z0, WALL_H, 0.12, s2, (z0 + z1) / 2, WALL_H / 2);
    const geo2 = extrude(s2, WALL_T, { bevel: 0.1, bevelSeg: 6, curveSeg: 12 });
    geo2.rotateY(-Math.PI / 2);
    W(mk(geo2, M.shell, { parent: root, pos: [wallRX + WALL_T / 2, -0.05, 0] }));
  }
  // doghe scure (istanziate) dove non ci sono pannelli
  // su telefono una doga è larga pochi pixel: lo smusso ha un solo passo (48 triangoli invece di 588, per 220 doghe)
  const slatGeo = rbox(0.075, WALL_H - 0.3, 0.05, 0.022, DETAIL.k < 1 ? 2 : 3);
  const slatSpots = [];
  const backRuns = [[-8.45, -3.3], [-2.45, 2.55], [3.45, XR - 0.05]];
  for (const [a, b] of backRuns) for (let x = a + 0.05; x < b; x += 0.1) slatSpots.push([x, wallZ + 0.035, 0]);
  for (let z = -5.4; z < -2.6; z += 0.1) slatSpots.push([wallRX - 0.035, z, Math.PI / 2]);
  for (let z = 0.55; z < 3.45; z += 0.1) slatSpots.push([wallLX + 0.035, z, Math.PI / 2]);
  const slats = new THREE.InstancedMesh(slatGeo, M.slat, slatSpots.length);
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  slatSpots.forEach(([x, z, ry], i) => { mtx.compose(new THREE.Vector3(x, (WALL_H - 0.3) / 2 + 0.02, z), qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), one); slats.setMatrixAt(i, mtx); });
  slats.castShadow = true; slats.receiveShadow = true; W(slats);
  root.add(slats);
  // fondo scuro dietro le doghe
  for (const [a, b] of backRuns) W(mk(new THREE.PlaneGeometry(b - a, WALL_H - 0.2), M.wallDark, { parent: root, pos: [(a + b) / 2, WALL_H / 2 - 0.05, wallZ + 0.002], cast: false }));
  W(mk(new THREE.PlaneGeometry(2.9, WALL_H - 0.2), M.wallDark, { parent: root, pos: [wallRX - 0.002, WALL_H / 2 - 0.05, -4.0], rot: [0, -Math.PI / 2, 0], cast: false }));
  W(mk(new THREE.PlaneGeometry(3.0, WALL_H - 0.2), M.wallDark, { parent: root, pos: [wallLX + 0.002, WALL_H / 2 - 0.05, 2.0], rot: [0, Math.PI / 2, 0], cast: false }));
  // pannelli rossi (cambiano colore con il mood)
  const panelMat = M.redPanel;
  const redPanels = [[-2.88, wallZ + 0.05, 0, 0.86], [3.0, wallZ + 0.05, 0, 0.86]];
  for (const [x, z, ry, w] of redPanels) W(mk(rbox(w, WALL_H - 0.2, 0.1, 0.03, 4), panelMat, { parent: root, pos: [x, WALL_H / 2 - 0.05, z], rot: [0, ry, 0] }));
  W(mk(rbox(6.0, WALL_H - 0.2, 0.1, 0.03, 4), panelMat, { parent: root, pos: [wallRX - 0.05, WALL_H / 2 - 0.05, 0.45], rot: [0, Math.PI / 2, 0] }));
  // parete sinistra fra il bagno e la finestra
  W(mk(rbox(0.5, WALL_H - 0.2, 0.1, 0.03, 4), panelMat, { parent: root, pos: [wallLX + 0.05, WALL_H / 2 - 0.05, -2.08], rot: [0, Math.PI / 2, 0] }));
  // finestra industriale: telaio in acciaio scuro a griglia, cielo chiaro
  const win = W(group(root, [wallLX - 0.02, 2.15, WIN.z], [0, Math.PI / 2, 0]));
  const winW = WIN.w, winH = 3.2;
  // dalla finestra si vede il parco vero (niente più fondale dipinto)
  void skylineTexture;
  const fr = new THREE.Shape(); rrect(winW + 0.06, winH + 0.06, 0.04, fr);
  fr.holes.push(rrect(winW - 0.12, winH - 0.12, 0.02, new THREE.Path()));
  mk(extrude(fr, 0.1, { bevel: 0.015, bevelSeg: 3, curveSeg: 6 }), M.black, { parent: win, pos: [0, 0, 0.02] });
  for (let i = 1; i < 4; i++) mk(rbox(0.045, winH - 0.1, 0.06, 0.012, 2), M.black, { parent: win, pos: [-winW / 2 + (i / 4) * winW, 0, 0.01] });
  for (let i = 1; i < 5; i++) mk(rbox(winW - 0.1, 0.045, 0.06, 0.012, 2), M.black, { parent: win, pos: [0, -winH / 2 + (i / 5) * winH, 0.01] });
  mk(rbox(winW + 0.3, 0.06, 0.24, 0.025, 4), M.white, { parent: win, pos: [0, -winH / 2 - 0.06, 0.1] });
  const winLight = new THREE.RectAreaLight('#cfdcff', 3.2, winW, winH);
  winLight.position.set(wallLX + 0.05, 2.15, WIN.z); winLight.lookAt(0, 2.0, WIN.z);
  scene.add(winLight);
  lights.window = winLight;
  progress(0.2);

  /* ---------- logo in rilievo e faretti ---------- */
  // il logo definitivo del committente, versione bianco su nero: lastra nera, lettere bianche estruse dai tracciati
  // del PDF (media/logo/logo.json, generato da scripts/2buttons-loft/logo.py), e la "o" di "Two" fatta dai due anelli,
  // il rosso dietro e il blu davanti: sono i due bottoni che cambiano l'atmosfera della stanza
  const [fontLight, LOGO] = await Promise.all([loadFont('media/type/gatega-light.json'), fetch('media/logo/logo.json').then((r) => r.json())]);
  const logo = group(root, [0.15, 2.4, wallZ + 0.1]);
  const PW = 2.7, ls = PW / LOGO.box[0], PH = LOGO.box[1] * ls;
  // "M x y L x y C x1 y1 x2 y2 x y Z" in punti, y verso il basso → forma three centrata sulla lastra, y verso l'alto
  const svgPath = (d, P = THREE.Shape) => {
    const sh = new P(), n = d.match(/-?\d*\.?\d+/g).map(Number);
    const X = (v) => (v - LOGO.box[0] / 2) * ls, Y = (v) => (LOGO.box[1] / 2 - v) * ls;
    let k = 0;
    for (const c of d.match(/[MLCZ]/g)) {
      if (c === 'M') { sh.moveTo(X(n[k]), Y(n[k + 1])); k += 2; }
      else if (c === 'L') { sh.lineTo(X(n[k]), Y(n[k + 1])); k += 2; }
      else if (c === 'C') { sh.bezierCurveTo(X(n[k]), Y(n[k + 1]), X(n[k + 2]), Y(n[k + 3]), X(n[k + 4]), Y(n[k + 5])); k += 6; }
    }
    return sh;
  };
  const logoShape = (q) => { const sh = svgPath(q.o); for (const h of q.h) sh.holes.push(svgPath(h, THREE.Path)); return sh; };
  const lOpts = (depth) => ({ depth, curveSegments: Math.round(8 * DETAIL.k), bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.005, bevelSegments: Math.max(1, Math.round(2 * DETAIL.k)) });
  mk(rbox(PW, PH, 0.05, 0.035, 4), M.black, { parent: logo, pos: [0, 0, -0.03] });
  const letters = LOGO.shapes.filter((q) => q.c === 'w').map((q) => new THREE.ExtrudeGeometry(logoShape(q), lOpts(0.04)));
  mk(merge(letters), M.white, { parent: logo, pos: [0, 0, -0.005] });
  letters.forEach((g) => g.dispose());
  const mkButton = (color, c, z, mood) => {
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: color, emissiveIntensity: 0.15 });
    const b = group(logo, [0, 0, 0]);
    // la geometria è centrata sull'anello: la posizione del bottone è il suo centro (etichette, tastiera e test lo usano)
    const geo = new THREE.ExtrudeGeometry(logoShape(LOGO.shapes.find((q) => q.c === c)), lOpts(0.035));
    geo.computeBoundingBox();
    const ctr = geo.boundingBox.getCenter(new THREE.Vector3()), size = geo.boundingBox.getSize(new THREE.Vector3());
    geo.translate(-ctr.x, -ctr.y, 0);
    const cap = mk(geo, mat, { parent: b, pos: [ctr.x, ctr.y, z], dynamic: true, cast: false });
    cap.userData.mood = mood; cap.userData.mat = mat;
    // larghezza della lastra e altezza della riga "Two" (il gruppo del bottone è centrato sulla lastra): i richiami in main.js
    cap.userData.plate = [PW, (LOGO.box[1] / 2 - 133) * ls];
    // bersaglio invisibile sul foro: un clic dentro il cerchio prende questo anello e non quello dietro
    const hitDisc = new THREE.Mesh(new THREE.CircleGeometry(Math.max(size.x, size.y) / 2, 24), new THREE.MeshBasicMaterial({ visible: false }));
    hitDisc.position.z = 0.05; hitDisc.userData.noAO = true; cap.add(hitDisc);
    b.userData.dynamic = true;
    return cap;
  };
  // i colori esatti degli anelli del logo (quelli del sito sono un poco diversi)
  const btnRed = mkButton('#ff304f', 'r', -0.005, 'red');
  const btnBlue = mkButton('#2438d9', 'b', 0.04, 'blue');
  // binario con tre faretti
  const rail = group(root, [0.15, WALL_H - 0.25, -4.75]);
  mk(rbox(3.4, 0.06, 0.06, 0.02, 3), M.black, { parent: rail });
  for (const s of [-1, 1]) mk(cyl(0.01, 0.01, 0.25, 8), M.black, { parent: rail, pos: [s * 1.5, 0.15, 0] });
  const spots = [];
  for (const x of [-1.1, 0, 1.1]) {
    const sp = F.trackSpot(M); sp.position.set(x, -0.03, 0); sp.rotation.y = Math.PI; rail.add(sp);
    const L = new THREE.SpotLight('#fff2df', quality.tier === 'low' ? 0 : 9, 7, 0.5, 0.85, 1.6);
    L.position.set(0.15 + x, WALL_H - 0.45, -4.6); L.target.position.set(0.15 + x * 1.1, 1.7, wallZ);
    scene.add(L, L.target);
    spots.push(L);
  }
  progress(0.3);

  /* =============================== AREE =============================== */
  const proxyBox = (w, h, d, pos) => { const p = mk(new THREE.BoxGeometry(w, h, d), M.proxy, { pos, cast: false, receive: false, dynamic: true }); p.userData.noAO = true; return p; };

  /* ---- 01 THE MIND: la scrivania di Massimo lungo la parete sinistra ---- */
  {
    const g = group(root);
    const dk = F.desk(M); dk.position.set(-7.35, 0, 1.6); dk.rotation.y = Math.PI / 2; g.add(dk);
    const monitors = [];
    for (const [z, ry] of [[1.22, 0.12], [1.98, -0.12]]) {
      const mo = F.monitor(M); mo.position.set(-7.5, 0.76, z); mo.rotation.y = Math.PI / 2 + ry; g.add(mo);
      mo.userData.dynamic = true;
      monitors.push(mo.userData.screen);
    }
    const kb = F.keyboard(M); kb.position.set(-7.06, 0.76, 1.6); kb.rotation.y = Math.PI / 2; kb.userData.dynamic = true; g.add(kb);
    const lamp = F.deskLamp(M); lamp.position.set(-7.55, 0.76, 0.65); lamp.rotation.y = 0.4; g.add(lamp);
    const mg = F.mug(M); mg.position.set(-7.05, 0.76, 2.45); mg.rotation.y = 2.2; g.add(mg);
    const pc = F.pencilCup(M); pc.position.set(-7.6, 0.76, 2.55); g.add(pc);
    // la sedia è accostata alla scrivania: le mani arrivano davvero sulla tastiera (IK in main.js)
    const ch = F.officeChair(M); ch.position.set(-6.68, 0, 1.6); ch.rotation.y = -Math.PI / 2; g.add(ch);
    ch.userData.dynamic = true; // quando Massimo si alza la sedia scorre indietro (massimo.js)
    const massimo = person(M, { outfit: 'jacket', hair: M.hairBrown, pose: 'desk', look: 'massimo' });
    massimo.position.set(-6.64, 0.6, 1.6); massimo.rotation.y = -Math.PI / 2; g.add(massimo);
    // le mani stanno sulla tastiera: IK a due ossa verso i tasti, con il battere delle dita a raffiche
    const mr = massimo.userData.rig; mr.ikArms = true; mr.torso.rotation.x = 0.13; mr.base.torso = 0.13;
    const mReach = createReach(mr), keyL = new THREE.Vector3(), keyR = new THREE.Vector3(), poleL = new THREE.Vector3(0.55, -1, -0.35), poleR = new THREE.Vector3(-0.55, -1, -0.35);
    const typeHands = (t, speed = 1) => {
      if (mr.busy) return; // si è alzato (massimo.js): le mani le muove lui
      const burst = THREE.MathUtils.smoothstep(Math.sin(t * 0.55) + Math.sin(t * 0.23 + 1.3), -0.9, -0.3); // ogni tanto si ferma a pensare
      const f = 9.5 * speed;
      kb.updateWorldMatrix(true, false);
      keyL.set(-0.1 + Math.sin(t * 1.3) * 0.035, 0.05 + Math.max(0, Math.sin(t * f)) * 0.014 * burst, 0.015 + Math.sin(t * 0.9 + 1) * 0.012);
      keyR.set(0.1 + Math.sin(t * 1.1 + 2) * 0.04, 0.05 + Math.max(0, Math.sin(t * f * 0.87 + 1.7)) * 0.014 * burst, 0.015 + Math.sin(t * 0.8) * 0.012);
      kb.localToWorld(keyL); kb.localToWorld(keyR);
      massimo.updateMatrixWorld(true);
      mReach(mr.armL, keyL, poleL, 1, -0.25);
      mReach(mr.armR, keyR, poleR, 1, -0.25);
    };
    const massimoPick = proxyBox(0.52, 1.1, 0.6, [0, 0.32, 0.06]); massimoPick.userData.person = 'massimo'; massimo.add(massimoPick);
    // stampa incorniciata sopra la scrivania
    const pr = group(g, [-8 + 0.08, 2.3, 1.55], [0, Math.PI / 2, 0]);
    mk(rbox(0.9, 1.1, 0.04, 0.015, 3), M.white, { parent: pr });
    mk(new THREE.PlaneGeometry(0.78, 0.98), new THREE.MeshStandardMaterial({ map: printTexture(), roughness: 0.8 }), { parent: pr, pos: [0, 0, 0.021], cast: false });
    // la pianta sta per terra accanto alla scrivania: sul piano toccava il secondo monitor con le foglie
    const plantD = F.plant(M, { h: 0.95, potR: 0.15, potH: 0.3, leaves: 22, seed: 4 }); plantD.position.set(-7.55, 0, 2.95); g.add(plantD);
    const deskLight = new THREE.PointLight('#ffd9a8', 1.1, 2.2, 1.8); deskLight.position.set(-7.2 + ZONE_DX.mind, 1.25, 0.85); scene.add(deskLight);
    lights.desk = deskLight;
    const proxy = proxyBox(1.9, 2.1, 3.0, [-7.0, 1.05, 1.6]);
    g.add(proxy);
    g.position.x = ZONE_DX.mind;
    zones.mind = { group: g, anchor: new THREE.Vector3(-6.9 + ZONE_DX.mind, 2.1, 1.6), proxy, monitors, keyboard: kb, person: massimo, chair: ch, personPick: massimoPick, typeHands, typing: 1, lamp, picks: [monitors[0], monitors[1], kb, massimoPick] };
  }
  progress(0.4);

  /* ---- 02 WHAT WE MAKE: libreria, credenza e piedistallo dell'ologramma ---- */
  {
    const g = group(root);
    const cx = -5.25, z = wallZ + 0.18;
    // credenza bassa nera con piano bianco
    mk(rbox(3.3, 0.66, 0.5, 0.03, 4), M.black, { parent: g, pos: [cx, 0.33, wallZ + 0.27] });
    mk(rbox(3.36, 0.05, 0.54, 0.02, 4), M.white, { parent: g, pos: [cx, 0.685, wallZ + 0.27] });
    for (let i = 0; i < 4; i++) mk(rbox(0.78, 0.56, 0.02, 0.02, 3), i % 3 === 0 ? M.red : M.blackMatte, { parent: g, pos: [cx - 1.22 + i * 0.815, 0.33, wallZ + 0.525] });
    const shelvesY = [1.3, 1.85, 2.4, 2.95];
    for (const y of shelvesY) { const s = F.shelf(M, 3.1); s.position.set(cx, y, z); g.add(s); }
    // libri, cuffie, fotocamere, lampada a globo
    const bk = [[-6.6, 1.3, 7, 2], [-4.3, 2.4, 6, 5], [-5.6, 2.95, 5, 8], [-4.05, 1.85, 4, 11]];
    for (const [x, y, n, seed] of bk) { const b = F.books(M, { n, seed, lean: -0.18 }); b.position.set(x, y + 0.025, z); g.add(b); }
    const st = F.books(M, { n: 3, seed: 21, stack: true }); st.position.set(-3.95, 2.975, z); g.add(st);
    const hp = F.headphones(M); hp.position.set(-6.1, 2.975, z); g.add(hp);
    const cam1 = F.photoCamera(M); cam1.position.set(-6.2, 2.425, z + 0.02); cam1.rotation.y = 0.3; g.add(cam1);
    const cam2 = F.photoCamera(M, { big: true }); cam2.position.set(-6.75, 0.71, wallZ + 0.3); cam2.rotation.y = 0.5; g.add(cam2);
    const gl = F.globeLamp(M, 0.12); gl.position.set(-5.05, 2.425, z); g.add(gl);
    const shelfLight = new THREE.PointLight('#ffe2b8', 1.4, 2.2, 1.6); shelfLight.position.set(-5.05 + ZONE_DX.make, 2.6, -4.9); scene.add(shelfLight);
    const p1 = F.plant(M, { h: 0.6, potR: 0.11, potH: 0.2, leaves: 18, seed: 6 }); p1.position.set(-4.0, 1.325, z); g.add(p1);
    const vine = F.plant(M, { h: 1.1, leaves: 46, seed: 7, hanging: true }); vine.position.set(-4.5, 2.95, z + 0.06); g.add(vine);
    const pot2 = F.plant(M, { h: 0.01, potR: 0.1, potH: 0.16, leaves: 0, seed: 7 }); pot2.position.set(-4.5, 2.975, z); g.add(pot2);
    // i quattro oggetti delle categorie, iridescenti, sulla mensola centrale
    const objMat = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.1, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 620], envMapIntensity: 1.6 });
    const bottle = lathe([[0, 0], [0.07, 0], [0.076, 0.012], [0.076, 0.14], [0.062, 0.185], [0.026, 0.21], [0.023, 0.27], [0.027, 0.28], [0, 0.285]], 48);
    const ring = new THREE.Group(); mk(torus(0.08, 0.02, 20, 64), objMat('#f4f2ff'), { parent: ring, pos: [0, 0.1, 0] }); mk(new THREE.OctahedronGeometry(0.04, 1), objMat('#ffd0e0'), { parent: ring, pos: [0, 0.2, 0] });
    const archS = new THREE.Shape(); archS.moveTo(-0.11, 0); archS.lineTo(-0.11, 0.14); archS.absarc(0, 0.14, 0.11, Math.PI, 0, true); archS.lineTo(0.11, 0); archS.lineTo(0.05, 0); archS.lineTo(0.05, 0.14); archS.absarc(0, 0.14, 0.05, 0, Math.PI, false); archS.lineTo(-0.05, 0); archS.closePath();
    const arch = extrude(archS, 0.06, { bevel: 0.012, bevelSeg: 4, curveSeg: 32 });
    const pix = new THREE.Group();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) if ((i + j + k) % 2 === 0 || (i === 1 && j === 1)) mk(rbox(0.05, 0.05, 0.05, 0.01, 2), objMat('#e8f4ff'), { parent: pix, pos: [(i - 1) * 0.055, 0.03 + j * 0.055, (k - 1) * 0.055] });
    const defs = [
      () => { const m = new THREE.Group(); mk(bottle, objMat('#ffffff'), { parent: m }); return m; },
      () => ring,
      () => { const m = new THREE.Group(); mk(arch, objMat('#fff1e8'), { parent: m }); return m; },
      () => pix,
    ];
    const items = defs.map((mkObj, i) => {
      const holder = group(g, [-6.55 + i * 0.55, 1.85 + 0.025, z]);
      mk(rcyl(0.11, 0.05, 0.015, 40), M.white, { parent: holder });
      const it = mkObj(); it.position.set(0, 0.05, 0); holder.add(it);
      it.userData.home = it.position.clone(); it.userData.dynamic = true;
      const px = proxyBox(0.36, 0.44, 0.3, [0, 0.2, 0]); it.add(px); px.userData.item = it;
      it.userData.proxy = px;
      return it;
    });
    // piedistallo con l'anello luminoso dell'ologramma
    const ped = group(g, [-4.75, 0, -3.65]);
    mk(lathe([[0, 0], [0.34, 0], [0.36, 0.02], [0.3, 0.08], [0.22, 0.1], [0.2, 0.96], [0.26, 1.0], [0.28, 1.04], [0, 1.04]], 64), M.white, { parent: ped });
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.red).multiplyScalar(3) });
    mk(torus(0.22, 0.012, 10, 64), ringMat, { parent: ped, pos: [0, 1.045, 0], rot: [Math.PI / 2, 0, 0], cast: false, dynamic: true });
    mk(cyl(0.2, 0.2, 0.01, 48), M.black, { parent: ped, pos: [0, 1.042, 0], cast: false });
    const proxy = proxyBox(3.4, 3.1, 2.2, [-5.25, 1.55, -4.5]);
    g.add(proxy);
    g.position.x = ZONE_DX.make;
    zones.make = { group: g, anchor: new THREE.Vector3(-5.3 + ZONE_DX.make, 3.5, -4.8), proxy, items, picks: [], ringMat, holoAt: new THREE.Vector3(-4.75 + ZONE_DX.make, 1.12, -3.65) };
  }
  progress(0.5);

  /* ---- 03 THE STRATEGY: il salotto di Guglielmo sotto il logo ---- */
  {
    const g = group(root);
    const C = [0.25, -3.35];
    const rugMat = new THREE.MeshStandardMaterial({ map: F.fabricMap('#d4141f', 'rgba(255,120,120,0.35)', 3), roughness: 0.95, color: '#ffffff' });
    const rg = F.rug(rugMat, { r: 1.6, h: 0.025 }); rg.position.set(C[0], 0, C[1]); g.add(rg);
    const a1 = F.armchair(M); a1.position.set(C[0] - 1.0, 0.025, C[1] - 0.15); a1.rotation.y = 0.62; g.add(a1);
    const a2 = F.armchair(M, { cushion: true }); a2.position.set(C[0] + 1.0, 0.025, C[1] - 0.15); a2.rotation.y = -0.62; g.add(a2);
    const tb = F.coffeeTable(M); tb.position.set(C[0], 0.025, C[1] + 0.3); g.add(tb);
    const lamp = F.globeLamp(M, 0.13); lamp.position.set(C[0] - 0.08, 0.405, C[1] + 0.22); lamp.userData.dynamic = true; g.add(lamp);
    const bs = F.books(M, { n: 2, seed: 9, stack: true }); bs.position.set(C[0] - 0.2, 0.405, C[1] + 0.42); bs.rotation.y = 0.3; g.add(bs);
    const mg = F.mug(M); mg.position.set(C[0] + 0.22, 0.405, C[1] + 0.4); mg.rotation.y = -0.6; g.add(mg);
    for (const [x, z, s] of [[-1.95, -4.75, 11], [2.55, -4.75, 12]]) { const p = F.plant(M, { h: 1.75, potR: 0.27, potH: 0.62, leaves: 30, seed: s, spread: 1.4 }); p.position.set(x, 0, z); g.add(p); }
    const guglielmo = person(M, { outfit: 'vest', hair: M.hairDark, beard: true, pose: 'lounge', look: 'guglielmo' });
    guglielmo.position.set(C[0] - 0.98, 0.56, C[1] - 0.12); guglielmo.rotation.y = 0.62; g.add(guglielmo);
    const guglielmoPick = proxyBox(0.52, 1.15, 0.62, [0, 0.3, 0.08]); guglielmoPick.userData.person = 'guglielmo'; guglielmo.add(guglielmoPick);
    const globeLight = new THREE.PointLight('#ffe2b8', 1.4, 2.6, 1.8); globeLight.position.set(C[0] - 0.08, 0.75, C[1] + 0.22); scene.add(globeLight);
    lights.globeLight = globeLight;
    // lo schermo degli storyboard di Guglielmo, su un cavalletto accanto alla sua poltrona
    const easel = group(g, [-1.62, 0, -2.95], [0, 0.77, 0]);
    for (const sx of [-1, 1]) mk(rbox(0.035, 1.72, 0.035, 0.012, 2), M.black, { parent: easel, pos: [sx * 0.38, 0.86, -0.08], rot: [0.06, 0, sx * -0.06] });
    mk(rbox(0.035, 1.6, 0.035, 0.012, 2), M.black, { parent: easel, pos: [0, 0.78, -0.22], rot: [-0.28, 0, 0] });
    mk(rbox(0.86, 0.035, 0.08, 0.012, 2), M.black, { parent: easel, pos: [0, 0.92, 0.06] });
    const sbFrame = group(easel, [0, 1.3, 0.05], [-0.1, 0, 0]);
    mk(rbox(1.04, 0.66, 0.045, 0.02, 4), M.black, { parent: sbFrame });
    const sbScreen = mk(new THREE.PlaneGeometry(0.98, 0.6125), M.screenOff, { parent: sbFrame, pos: [0, 0, 0.0235], cast: false, dynamic: true });
    sbFrame.userData.dynamic = true;
    const proxy = proxyBox(4.2, 2.6, 2.8, [C[0], 1.3, C[1]]);
    g.add(proxy);
    zones.strategy = { group: g, anchor: new THREE.Vector3(C[0], 1.9, C[1]), proxy, lamp, person: guglielmo, personPick: guglielmoPick, buttons: [btnRed, btnBlue], board: sbScreen, picks: [btnRed, btnBlue, lamp.userData.bulb, sbScreen, guglielmoPick] };
  }
  progress(0.6);

  /* ---- 04 THE METHOD: il biliardo su tappeto chiaro ---- */
  {
    const g = group(root);
    const T0 = FRONT.pool; // il biliardo sta a destra nella fascia davanti; la console al centro, il bar a sinistra
    const rugMat = new THREE.MeshStandardMaterial({ map: F.fabricMap('#e8dfd1', 'rgba(255,255,255,0.4)', 8), roughness: 0.97, color: '#ffffff' });
    const rg = F.rug(rugMat, { w: 4.3, d: 3.1, h: 0.025 }); rg.position.set(T0[0], 0, T0[1]); g.add(rg);
    const table = poolTable(M); table.position.set(T0[0], 0.025, T0[1]); g.add(table);
    const ballMats = new Map();
    const bm = (n) => { if (!ballMats.has(n)) ballMats.set(n, ballMaterial(n)); return ballMats.get(n); };
    const yB = table.userData.surfaceY + 0.025;
    // il triangolo: dieci palle vere (5…14), si muovono come le altre
    const rackBalls = [];
    {
      const r = BALL_R; let k = 5;
      for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) {
        const b = mk(sph(r, 36, 26), bm(k), { parent: g, pos: [T0[0] + 0.55 + row * r * 1.75, yB, T0[1] - 0.18 + (i - row / 2) * r * 2.02], rot: [Math.random() * 6, Math.random() * 6, 0], dynamic: true });
        b.userData.n = k++;
        rackBalls.push(b);
      }
    }
    // le quattro palle del metodo e la bianca
    const ballGeo = sph(BALL_R, 40, 30);
    const spots = [[-0.55, -0.3], [-0.15, 0.32], [0.2, -0.38], [-0.75, 0.25]];
    const balls = spots.map(([x, z], i) => {
      const b = mk(ballGeo, bm(i + 1), { parent: g, pos: [T0[0] + x, yB, T0[1] + z], dynamic: true, rot: [0.3, i, 0] });
      b.userData.home = b.position.clone(); b.userData.homeQ = b.quaternion.clone(); b.userData.step = i;
      return b;
    });
    const cueBall = mk(ballGeo, bm(0), { parent: g, pos: [T0[0] - 0.95, yB, T0[1] - 0.05], dynamic: true });
    cueBall.userData.home = cueBall.position.clone();
    // la stecca non sta mai sul panno: il suo posto è il portastecche accanto al salotto di Guglielmo (guglielmo.js)
    const STAND = { x: -1.34, z: -2.3 };
    const stick = cue(M); stick.position.set(STAND.x, 1.5, STAND.z); stick.rotation.z = -Math.PI / 2; g.add(stick);
    const cs = group(g, [STAND.x, 0.025, STAND.z]);
    mk(lathe([[0, 0], [0.17, 0], [0.18, 0.012], [0.17, 0.03], [0.06, 0.045], [0.045, 0.06], [0, 0.06]], 40), M.black, { parent: cs });
    mk(cyl(0.03, 0.034, 0.05, 24), M.red, { parent: cs, pos: [0, 0.07, 0] });
    mk(tube([[0, 0.05, -0.1], [0, 0.5, -0.115], [0, 0.86, -0.1], [0, 0.9, -0.06]], 0.011, { seg: 24, radial: 10 }), M.black, { parent: cs });
    mk(torus(0.03, 0.008, 10, 28), M.red, { parent: cs, pos: [0.012, 0.9, -0.035], rot: [Math.PI / 2, 0, 0] });
    // sgabelli ai lati, fuori dal giro che Guglielmo fa attorno al tavolo
    for (const [x, z] of [[T0[0] + 2.5, T0[1] - 0.85], [T0[0] - 2.55, T0[1] - 1.05]]) { const s = F.stool(M); s.position.set(x, 0.025, z); g.add(s); }
    const pockets = table.userData.pockets.map((p) => p.clone().add(new THREE.Vector3(T0[0], 0.025, T0[1])));
    const proxy = proxyBox(3.3, 1.2, 2.1, [T0[0], 0.6, T0[1]]);
    g.add(proxy);
    zones.method = { group: g, anchor: new THREE.Vector3(T0[0], 1.5, T0[1]), proxy, balls, rackBalls, cueBall, cue: stick, stand: STAND, pockets, surfaceY: yB, center: new THREE.Vector3(T0[0], yB, T0[1]), picks: [] };
  }
  progress(0.7);

  /* ---- 05 PORTFOLIO: set video rialzato con cornice al neon blu ---- */
  let neonBlueMat;
  {
    const g = group(root);
    // pedana rialzata con il suo LED blu
    const ps = new THREE.Shape(); ps.moveTo(3.4, 5.5); ps.lineTo(8, 5.5); ps.lineTo(8, 2.35); ps.lineTo(3.95, 2.35); ps.quadraticCurveTo(3.4, 2.35, 3.4, 2.9); ps.closePath();
    const pg = extrude(ps, 0.18, { bevel: 0.03, bevelSeg: 3, curveSeg: 12 }); pg.rotateX(-Math.PI / 2);
    mk(pg, M.black, { parent: g, pos: [0, 0.09, 0] });
    neonBlueMat = M.neonBlue;
    mk(tube([[3.42, 0.03, -5.45], [3.42, 0.03, -2.9], [3.95, 0.03, -2.37], [7.95, 0.03, -2.37]], 0.018, { seg: 120, radial: 8, tension: 0.2 }), neonBlueMat, { parent: g, cast: false, receive: false });
    // schermo grande dentro la cornice al neon
    const sw = 2.5, sh = 1.5;
    const screenFrame = mk(rbox(sw + 0.1, sh + 0.1, 0.06, 0.02, 3), M.black, { parent: g, pos: [5.65, 2.05, wallZ + 0.12] });
    const screen = mk(new THREE.PlaneGeometry(sw, sh), M.screenOff, { parent: g, pos: [5.65, 2.05, wallZ + 0.152], cast: false, dynamic: true });
    const hw = sw / 2 + 0.32, hh = sh / 2 + 0.32, rr = 0.15;
    const nfShape = rrect(hw * 2, hh * 2, rr, new THREE.Shape(), 5.65, 2.05);
    const nfPts = nfShape.getSpacedPoints(160).map((p) => new THREE.Vector3(p.x, p.y, wallZ + 0.1));
    mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nfPts, true, 'catmullrom', 0.1), 320, 0.022, 10, true), neonBlueMat, { parent: g, cast: false, receive: false });
    const neonBlueLight = new THREE.PointLight('#4a76ff', 3, 4.5, 1.5); neonBlueLight.position.set(5.65 + ZONE_DX.work, 2.1, -4.6); scene.add(neonBlueLight);
    // telecamera, softbox, scrivania di montaggio
    const vc = F.videoCamera(M); vc.position.set(4.35, 0.18, -3.05); vc.rotation.y = Math.PI + 0.55; g.add(vc);
    const sb = F.softbox(M); sb.position.set(7.35, 0.18, -2.9); sb.rotation.y = -2.5; g.add(sb);
    const dk = F.desk(M, { w: 1.3, d: 0.62 }); dk.position.set(7.4, 0.18, -4.25); dk.rotation.y = -Math.PI / 2; g.add(dk);
    const mo = F.monitor(M, { w: 0.6, h: 0.36 }); mo.position.set(7.55, 0.94, -4.25); mo.rotation.y = -Math.PI / 2; g.add(mo);
    // lo schermo è acceso dalla sigla animata (screens.js identScreen): il materiale lo mette main.js
    mo.userData.dynamic = true;
    const ch = F.officeChair(M); ch.position.set(6.75, 0.18, -4.2); ch.rotation.y = Math.PI / 2 - 0.3; g.add(ch);
    const kb = F.keyboard(M); kb.position.set(7.2, 0.94, -4.25); kb.rotation.y = -Math.PI / 2; g.add(kb);
    // faretti sul set
    const rail2 = group(g, [5.65, WALL_H - 0.3, -3.6]);
    mk(rbox(2.6, 0.05, 0.05, 0.02, 3), M.black, { parent: rail2 });
    for (const x of [-0.8, 0.8]) { const sp = F.trackSpot(M); sp.position.set(x, -0.03, 0); sp.rotation.y = Math.PI; rail2.add(sp); }
    const proxy = proxyBox(4.4, 3.3, 3.0, [5.7, 1.65, -4.0]);
    g.add(proxy);
    g.position.x = ZONE_DX.work;
    zones.work = { group: g, anchor: new THREE.Vector3(5.65 + ZONE_DX.work, 3.4, -4.6), proxy, screen, screenFrame, editMonitor: mo.userData.screen, picks: [screen] };
  }
  progress(0.8);

  /* ---- 06 EXPERIMENTS: cabinato arcade, flipper e insegna al neon ---- */
  {
    const g = group(root);
    const ar = arcadeCabinet(M);
    ar.position.set(7.42, 0, -0.55); ar.rotation.y = -Math.PI / 2;
    ar.userData.dynamic = false;
    g.add(ar);
    const pb = pinball(M);
    pb.position.set(7.05, 0, 1.25); pb.rotation.y = -Math.PI / 2;
    g.add(pb);
    // insegna al neon su pannello scuro
    const board = group(g, [8 - 0.12, 3.0, 0.4], [0, -Math.PI / 2, 0]);
    mk(rbox(3.3, 1.2, 0.04, 0.05, 4), M.black, { parent: board });
    for (const [x, y] of [[-1.5, 0.5], [1.5, 0.5], [-1.5, -0.5], [1.5, -0.5]]) mk(cyl(0.02, 0.02, 0.06, 12), M.chrome, { parent: board, pos: [x, y, 0.02], rot: [Math.PI / 2, 0, 0] });
    const neonMat = M.neonText;
    const neon = neonText(fontLight, [tx('Crea qualcosa'), tx('di cui parleranno.')], 0.3, neonMat, { r: 0.009 });
    neon.position.set(0, 0.2, 0.06);
    board.add(neon);
    const moodLight = new THREE.PointLight(COLORS.red, 2.2, 4, 1.6); moodLight.position.set(6.9 + ZONE_DX.lab, 2.6, 0.4); scene.add(moodLight);
    lights.moodLight = moodLight;
    const ud = ar.userData;
    const fwd = new THREE.Vector3(-1, 0, 0);
    const proxy = proxyBox(1.6, 2.4, 3.4, [7.1, 1.2, 0.35]);
    g.add(proxy);
    const pinPick = proxyBox(0.75, 0.6, 1.4, [0, 0.95, 0]); pb.add(pinPick);
    g.position.x = ZONE_DX.lab;
    zones.lab = { group: g, anchor: new THREE.Vector3(7.0 + ZONE_DX.lab, 2.25, 0.35), proxy, crt: ud.crt, crtGlass: ud.glass, bezel: ud.bezel, arcade: ar, fwd, buttons: [ud.prev, ud.next], caps: [ud.prevCap, ud.nextCap], stick: ud.stick, marquee: ud.marquee, neon, neonMat, pinball: pb, pinPick, picks: [ud.prev, ud.next, ud.crt, pinPick] };
  }
  progress(0.85);

  /* ---- 07 THE BAR: bancone a isola, parete delle bottiglie, console DJ ---- */
  {
    const B = barMaterials();
    const g = group(root);
    const bar = buildBar(M, B);
    bar.position.set(FRONT.bar[0], 0, FRONT.bar[1]);
    g.add(bar);
    const bu = bar.userData;
    // insegna al neon sopra la parete delle bottiglie
    const sign = neonText(fontLight, ['Let’s talk.'], 0.26, B.ledWarm, { r: 0.008 });
    sign.position.set(0, 2.9, -0.62);
    bar.add(sign);
    // luce dell'onice sulle bottiglie e sul bancone, più una calda dall'alto
    const onyxLight = new THREE.RectAreaLight('#ffc27a', quality.tier === 'low' ? 1.5 : 3.2, 3.7, 1.5);
    onyxLight.position.set(FRONT.bar[0], 1.72, FRONT.bar[1] - 0.78); onyxLight.lookAt(FRONT.bar[0], 1.5, 6);
    scene.add(onyxLight);
    const barLight = new THREE.PointLight('#ffd2a0', 2.4, 4.2, 1.6); barLight.position.set(FRONT.bar[0], 2.5, FRONT.bar[1] + 0.8); scene.add(barLight);
    lights.bar = barLight;
    // la console DJ sta al centro della fascia davanti, staccata dal bar
    const dj = djConsole(M, B, TRACKS);
    dj.position.set(FRONT.dj[0], 0, FRONT.dj[1]);
    g.add(dj);
    const djPick = proxyBox(2.9, 0.4, 0.85, [0, 1.0, 0.0]); dj.add(djPick);
    const glassPick = proxyBox(3.4, 0.5, 0.5, [0, 1.3, 0.62]); bar.add(glassPick);
    const heroPicks = Object.values(bu.heroes).map((h) => { const p = proxyBox(0.1, 0.36, 0.1, [0, 0.18, 0]); h.add(p); p.userData.bottle = h; return p; });
    const proxy = proxyBox(4.6, 2.8, 2.6, [FRONT.bar[0], 1.4, FRONT.bar[1] + 0.1]);
    g.add(proxy);
    g.position.x = ZONE_DX.bar;
    zones.bar = { group: g, anchor: new THREE.Vector3(FRONT.bar[0] + 0.2, 2.9, FRONT.bar[1] - 0.3), djAnchor: new THREE.Vector3(FRONT.dj[0], 1.4, FRONT.dj[1]), proxy, bar, dj, djPick, djControls: dj.userData.controls, glassPick, heroPicks, B, ledMood: B.ledMood, picks: [djPick, glassPick, ...heroPicks] };
  }
  progress(0.88);

  /* ---- il bagno segreto, dietro la libreria in fondo a sinistra (bath.js) ---- */
  const bath = buildBath({ root, scene, M, xl: XL, quality });

  /* ---------- polvere nella luce della finestra ---------- */
  const dustN = Math.round(420 * (quality.particles ?? 1));
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3), ds = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = XL + 0.4 + Math.random() * 6; dp[i * 3 + 1] = 0.3 + Math.random() * 3.4; dp[i * 3 + 2] = WIN.z - 1.6 + Math.random() * 3.2; ds[i] = Math.random(); }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dg.setAttribute('seed', new THREE.BufferAttribute(ds, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */`
      attribute float seed; uniform float uTime; uniform float uPx; varying float vA;
      void main(){
        vec3 p = position;
        float t = uTime * (0.05 + seed * 0.06);
        p.x += sin(t + seed * 30.0) * 0.35; p.y += sin(t * 0.7 + seed * 11.0) * 0.25; p.z += cos(t * 0.9 + seed * 7.0) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min((1.0 + seed * 1.6) * uPx * (9.0 / -mv.z), 3.5 * uPx);
        vA = 0.35 * (0.4 + 0.6 * seed);
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; gl_FragColor = vec4(vec3(1.0, 0.95, 0.88) * a, a); }`,
  });
  const dust = new THREE.Points(dg, dustMat);
  dust.frustumCulled = false;
  root.add(dust);

  /* ---------- marcatori a terra delle aree ---------- */
  const markTex = canvasTex(256, 256, (ctx, w) => {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(w / 2, w / 2, w * 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(w / 2, w / 2, w * 0.46, 0, Math.PI * 2); ctx.stroke();
  });
  const markers = {};
  const markAt = { mind: [-6.4, 1.6, 2.2, 0.03], make: [-4.75, -3.65, 1.3, 0.03], strategy: [0.25, -3.0, 3.6, 0.04], method: [FRONT.pool[0], FRONT.pool[1], 3.6, 0.04], work: [5.65, -3.6, 2.6, 0.2], lab: [6.4, 0.35, 2.0, 0.03], bar: [FRONT.bar[0] + 0.3, FRONT.bar[1] + 0.95, 2.4, 0.03] };
  Object.entries(markAt).forEach(([k, [x0, z, s, y]]) => {
    const x = x0 + (ZONE_DX[k] || 0);
    const m = mk(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: markTex, color: COLORS.paper, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), { pos: [x, y, z], rot: [-Math.PI / 2, 0, 0], parent: root, cast: false, receive: false, dynamic: true });
    m.userData.noAO = true;
    markers[k] = m;
  });

  /* ---------- unione delle parti statiche ---------- */
  // l'intro: ogni parte unita ricorda da dove crescere (build.js)
  const build = createBuild({ XL, XR });
  const stats = bake(root, build.code);
  build.tagLoose(root);
  root.userData.bake = stats;
  progress(0.96);

  /* ---------- mood: rosso o blu ---------- */
  const moodColor = new THREE.Color(COLORS.red);
  const moodTarget = new THREE.Color(COLORS.red);
  const panelRed = new THREE.Color('#d81b28'), panelBlue = new THREE.Color('#2347e0');
  let moodK = 0, moodKT = 0;
  const setMood = (m) => { moodTarget.set(m === 'blue' ? COLORS.blue : COLORS.red); moodKT = m === 'blue' ? 1 : 0; };

  /* ---------- aggiornamento per frame ---------- */
  const white = new THREE.Color('#ffffff');
  const update = (t, dt) => {
    moodColor.lerp(moodTarget, Math.min(1, dt * 3));
    moodK += (moodKT - moodK) * Math.min(1, dt * 3);
    ledMat.color.copy(moodColor).multiplyScalar(5);
    glowMat.color.copy(moodColor);
    panelMat.color.copy(panelRed).lerp(panelBlue, moodK);
    lights.moodLight.color.copy(moodColor);
    zones.make.ringMat.color.copy(moodColor).multiplyScalar(3);
    zones.lab.neonMat.color.copy(moodColor).lerp(white, 0.7).multiplyScalar(4.2);
    zones.bar.ledMood.color.copy(moodColor).multiplyScalar(4);
    dustMat.uniforms.uTime.value = t;
    wobble.value = t;
    dustMat.uniforms.uPx.value = renderer.getPixelRatio();
    park.update(t);
    animatePerson(zones.mind.person, t, 0);
    zones.mind.typeHands(t, zones.mind.typing);
    animatePerson(zones.strategy.person, t, 2.1);
  };

  progress(1);
  return { root, zones, markers, update, setMood, moodColor, lights, M, envMap, reflector, floor, stats, park, bath, build };
}
