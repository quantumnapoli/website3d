// Il loft di 2Buttons: stanza in sezione (diorama), tutto procedurale.
// Unità in metri. Pavimento a y = 0, parete di fondo a z = -5.5, parete sinistra a x = -8.
// Ogni area cliccabile restituisce: gruppo, punto di ancoraggio, proxy di picking e oggetti interattivi.
import * as THREE from 'three';
import { roundedBox, roundedRectShape, merge, placed, tube, archShape } from './_shared/engine/immersive/geometry.js';
import { concreteTexture, fabricTexture, woodTexture, proceduralSet, makeNoise, pbr, repeated } from './_shared/engine/immersive/materials.js';
import { shadowLight, studioEnvironment, contactShadow } from './_shared/engine/immersive/lighting.js';
import { typeTexture } from './_shared/engine/immersive/typography.js';

export const COLORS = { red: '#ff3b47', blue: '#3461ff', paper: '#f3f2ee', ink: '#060607' };

// Pianta del pavimento: ottagono con gli angoli anteriori smussati, come un plastico tagliato.
const OUTLINE = [[-8, -5.5], [8, -5.5], [8, 3.5], [6, 5.5], [-6, 5.5], [-8, 3.5]];
const WALL_H = 4.2;

/* ---------- utilità ---------- */
function mk(geo, mat, { pos, rot, scale, cast = true, receive = true, parent, name } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) (typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale));
  m.castShadow = cast; m.receiveShadow = receive;
  if (name) m.name = name;
  if (parent) parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 24) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, ws = 24, hs = 16) => new THREE.SphereGeometry(r, ws, hs);
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);

function canvasTex(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- materiali ---------- */
function makeMaterials(isMobile) {
  const N = makeNoise(41);
  // piastrelle scure lucide 0,8 m (quattro per lato della texture, che copre 3,2 m)
  const floorSet = proceduralSet((u, v, o) => {
    const n = 4, fu = (u * n) % 1, fv = (v * n) % 1;
    const g = Math.min(fu, 1 - fu, fv, 1 - fv);
    const id = Math.floor(u * n) + Math.floor(v * n) * 7;
    const tv = Math.abs(Math.sin(id * 12.9898) * 43758.5453) % 1;
    const nn = N.fbm(u * 10, v * 10, 3, 10);
    const base = 0.15 + tv * 0.035 + (nn - 0.5) * 0.04;
    if (g < 0.006) { o.r = o.g = o.b = 0.055; o.rough = 0.9; o.h = 0.1; return; }
    o.r = base; o.g = base; o.b = base * 1.1;
    o.rough = 0.26 + (nn - 0.5) * 0.18 + tv * 0.06; o.h = 0.6 + (nn - 0.5) * 0.1;
  });
  floorSet.map.repeat.set(1 / 3.2, 1 / 3.2);
  floorSet.roughnessMap.repeat.set(1 / 3.2, 1 / 3.2);
  floorSet.bumpMap.repeat.set(1 / 3.2, 1 / 3.2);

  const conc = concreteTexture({ base: '#2b2c31', dark: '#1c1d21', seed: 9, pores: 0.03 });
  const cream = fabricTexture({ base: '#efe9df', seed: 5, threads: 90 });
  const rugRed = fabricTexture({ base: '#c8202c', seed: 8, threads: 48 });
  const rugCream = fabricTexture({ base: '#d9cfbf', seed: 12, threads: 48 });
  const oak = woodTexture({ light: '#c9a57a', dark: '#93704b', seed: 4 });

  const env = 0.9;
  return {
    floor: pbr(floorSet, { roughness: 1, bumpScale: 0.6, envMapIntensity: 1.2 }),
    wall: pbr({ map: repeated(conc.map, 3, 1), roughnessMap: repeated(conc.roughnessMap, 3, 1), bumpMap: repeated(conc.bumpMap, 3, 1) }, { roughness: 1, bumpScale: 0.8, envMapIntensity: 0.5 }),
    wallSide: new THREE.MeshStandardMaterial({ color: '#1f2024', roughness: 0.9, envMapIntensity: 0.4 }),
    plinth: new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.55, envMapIntensity: env }),
    slat: new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.5, envMapIntensity: 0.8 }),
    red: new THREE.MeshStandardMaterial({ color: '#d81e2c', roughness: 0.5, envMapIntensity: env }),
    redGloss: new THREE.MeshPhysicalMaterial({ color: '#e3202e', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.1 }),
    white: new THREE.MeshStandardMaterial({ color: '#efede7', roughness: 0.42, envMapIntensity: env }),
    rim: new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.35, envMapIntensity: 1 }),
    black: new THREE.MeshStandardMaterial({ color: '#151517', roughness: 0.38, envMapIntensity: env }),
    steel: new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.4, metalness: 0.7, envMapIntensity: 1 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.18, metalness: 1, envMapIntensity: 1.2 }),
    oak: pbr(oak, { roughness: 1, bumpScale: 0.3, envMapIntensity: 0.8 }),
    cream: pbr(cream, { roughness: 1, bumpScale: 0.5, envMapIntensity: 0.6 }),
    rugRed: pbr({ map: repeated(rugRed.map, 5), roughnessMap: null, bumpMap: repeated(rugRed.bumpMap, 5) }, { roughness: 0.95, bumpScale: 0.6, envMapIntensity: 0.4 }),
    rugCream: pbr({ map: repeated(rugCream.map, 5), roughnessMap: null, bumpMap: repeated(rugCream.bumpMap, 5) }, { roughness: 0.95, bumpScale: 0.6, envMapIntensity: 0.4 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#4f9a3c', roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.7 }),
    leafDark: new THREE.MeshStandardMaterial({ color: '#2f6e2c', roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.6 }),
    soil: new THREE.MeshStandardMaterial({ color: '#2a1f18', roughness: 1 }),
    skin: new THREE.MeshStandardMaterial({ color: '#d9a487', roughness: 0.6, envMapIntensity: 0.6 }),
    hair: new THREE.MeshStandardMaterial({ color: '#2b211c', roughness: 0.8 }),
    hairGrey: new THREE.MeshStandardMaterial({ color: '#4a423c', roughness: 0.8 }),
    navy: new THREE.MeshStandardMaterial({ color: '#1c2233', roughness: 0.7 }),
    jacket: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.65 }),
    shirt: new THREE.MeshStandardMaterial({ color: '#f1efea', roughness: 0.7 }),
    sneaker: new THREE.MeshStandardMaterial({ color: '#f6f5f2', roughness: 0.5 }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe3b8').multiplyScalar(1.6), toneMapped: false }),
    screenOff: new THREE.MeshStandardMaterial({ color: '#08090c', roughness: 0.15, metalness: 0.2, envMapIntensity: 1.2 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe3ff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.08, depthWrite: false, envMapIntensity: 1.4 }),
    proxy: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    shadowMul: isMobile ? 0.6 : 1,
  };
}

/* ---------- oggetti ricorrenti ---------- */
function plant(M, { h = 1.1, pot = 0.22, potH = 0.42, leaves = 14, seed = 1, hanging = false } = {}) {
  const g = new THREE.Group();
  const potGeo = cyl(pot, pot * 0.78, potH, 28);
  mk(potGeo, M.white, { pos: [0, potH / 2, 0], parent: g });
  mk(cyl(pot * 0.92, pot * 0.92, 0.02, 24), M.soil, { pos: [0, potH - 0.03, 0], parent: g, cast: false });
  // foglie: ellissoidi schiacciati disposti a ventaglio, uniti in una sola geometria per colore
  const rnd = (i) => Math.abs(Math.sin((i + seed * 31) * 78.233) * 43758.5453) % 1;
  const leafGeo = sph(1, 10, 8);
  const a = [], b = [];
  for (let i = 0; i < leaves; i++) {
    const ang = (i / leaves) * Math.PI * 2 + rnd(i) * 0.6;
    const len = (hanging ? 0.16 : 0.26) + rnd(i + 3) * 0.14;
    const tilt = hanging ? 1.9 + rnd(i + 5) * 0.8 : 0.35 + rnd(i + 7) * 0.75;
    const stemY = potH + (hanging ? 0 : rnd(i + 9) * (h - potH) * 0.55);
    const reach = hanging ? 0.1 + rnd(i) * 0.25 : 0.05;
    const geo = placed(leafGeo, { scale: [len * 0.36, 0.012, len] });
    const m = new THREE.Matrix4().makeRotationX(-tilt);
    geo.applyMatrix4(m);
    geo.translate(0, 0, 0);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationY(ang));
    geo.translate(Math.sin(ang) * reach, stemY - (hanging ? rnd(i + 2) * 0.55 : 0), Math.cos(ang) * reach);
    (i % 3 === 0 ? b : a).push(geo);
  }
  if (a.length) mk(merge(a), M.leaf, { parent: g });
  if (b.length) mk(merge(b), M.leafDark, { parent: g });
  return g;
}

function mug(M, parent, pos) {
  const g = new THREE.Group();
  mk(cyl(0.045, 0.042, 0.1, 20), M.black, { pos: [0, 0.05, 0], parent: g });
  mk(new THREE.TorusGeometry(0.028, 0.008, 8, 16), M.black, { pos: [0.05, 0.05, 0], parent: g, cast: false });
  const dot = new THREE.CircleGeometry(0.011, 16);
  const red = new THREE.MeshBasicMaterial({ color: COLORS.red });
  const blue = new THREE.MeshBasicMaterial({ color: COLORS.blue });
  mk(dot, red, { pos: [-0.013, 0.06, 0.0455], parent: g, cast: false });
  mk(dot, blue, { pos: [0.013, 0.06, 0.0455], parent: g, cast: false });
  g.position.set(...pos);
  parent.add(g);
  return g;
}

function globeLamp(M, r = 0.13) {
  const g = new THREE.Group();
  mk(cyl(0.05, 0.07, 0.05, 20), M.black, { pos: [0, 0.025, 0], parent: g });
  mk(sph(r, 28, 20), M.bulb, { pos: [0, 0.05 + r * 0.95, 0], parent: g, cast: false });
  return g;
}

/* ---------- persone (stile designer toy, senza volto) ---------- */
function person(M, { jacket, pants, hair, beard = true, pose = 'desk', shirt = null }) {
  const g = new THREE.Group();
  const rig = {};
  mk(roundedBox(0.36, 0.16, 0.3, 0.07), pants, { pos: [0, 0.07, 0], parent: g });
  const torso = new THREE.Group(); torso.position.set(0, 0.12, 0); g.add(torso); rig.torso = torso;
  mk(cap(0.165, 0.24), jacket, { pos: [0, 0.27, 0], scale: [1.18, 1, 0.78], parent: torso });
  if (shirt) mk(new THREE.CircleGeometry(0.07, 3), shirt, { pos: [0, 0.47, 0.128], rot: [0, 0, -Math.PI / 2], scale: [1.5, 0.8, 1], parent: torso, cast: false });
  mk(cyl(0.05, 0.055, 0.1, 14), M.skin, { pos: [0, 0.58, 0], parent: torso });
  const head = new THREE.Group(); head.position.set(0, 0.73, 0); torso.add(head); rig.head = head;
  mk(sph(0.112, 28, 20), M.skin, { scale: [0.92, 1.08, 0.98], parent: head });
  mk(new THREE.SphereGeometry(0.118, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, { pos: [0, 0.012, -0.01], rot: [-0.32, 0, 0], scale: [0.95, 1.08, 1.02], parent: head });
  if (beard) mk(new THREE.SphereGeometry(0.114, 24, 12, Math.PI * 0.05, Math.PI * 0.9, Math.PI * 0.55, Math.PI * 0.3), hair, { scale: [0.93, 1.08, 1], parent: head, cast: false });
  mk(sph(0.018, 10, 8), M.skin, { pos: [0, -0.005, 0.11], parent: head, cast: false });

  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.215, 0.43, 0); torso.add(sh);
    mk(cap(0.056, 0.2), jacket, { pos: [0, -0.14, 0], parent: sh });
    const el = new THREE.Group(); el.position.set(0, -0.28, 0); sh.add(el);
    mk(cap(0.05, 0.18), jacket, { pos: [0, -0.12, 0], parent: el });
    mk(sph(0.045, 14, 10), M.skin, { pos: [0, -0.26, 0], scale: [0.9, 1.1, 0.8], parent: el });
    return { sh, el };
  };
  const leg = (side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.1, 0.06, 0.02); g.add(hip);
    hip.rotation.x = -Math.PI / 2;
    mk(cap(0.078, 0.3), pants, { pos: [0, -0.2, 0], parent: hip });
    const knee = new THREE.Group(); knee.position.set(0, -0.42, 0); hip.add(knee);
    knee.rotation.x = Math.PI / 2;
    mk(cap(0.066, 0.3), pants, { pos: [0, -0.2, 0], parent: knee });
    mk(roundedBox(0.1, 0.08, 0.24, 0.035), M.sneaker, { pos: [0, -0.42, 0.06], parent: knee });
    return { hip, knee };
  };
  rig.armL = arm(-1); rig.armR = arm(1);
  rig.legL = leg(-1); rig.legR = leg(1);

  if (pose === 'desk') {
    // mani sulla tastiera
    for (const [a, s] of [[rig.armL, -1], [rig.armR, 1]]) { a.sh.rotation.set(-0.55, 0, s * 0.1); a.el.rotation.set(-1.0, 0, -s * 0.05); }
    torso.rotation.x = 0.08;
  } else {
    // braccia conserte e gambe accavallate, appoggiato allo schienale
    torso.rotation.x = -0.14;
    for (const [a, s] of [[rig.armL, -1], [rig.armR, 1]]) {
      a.sh.rotation.set(-0.42, 0, s * 0.06);
      a.el.rotation.order = 'YXZ';
      a.el.rotation.set(-1.5, -s * 1.05, 0);
    }
    rig.armR.sh.position.z += 0.02;
    rig.legR.hip.rotation.set(-1.25, 0, -0.32);
    rig.legR.knee.rotation.set(1.05, 0, 0.1);
    rig.legR.hip.position.y += 0.1;
    rig.legL.knee.rotation.x = 1.25;
  }
  g.userData.rig = rig;
  return g;
}

function officeChair(M) {
  const g = new THREE.Group();
  mk(roundedBox(0.5, 0.08, 0.48, 0.035), M.white, { pos: [0, 0.46, 0], parent: g });
  mk(roundedBox(0.44, 0.05, 0.42, 0.022), M.red, { pos: [0, 0.505, 0.01], parent: g, cast: false });
  mk(roundedBox(0.46, 0.56, 0.07, 0.035), M.white, { pos: [0, 0.84, -0.25], rot: [-0.08, 0, 0], parent: g });
  mk(roundedBox(0.36, 0.3, 0.03, 0.014), M.red, { pos: [0, 0.86, -0.21], rot: [-0.08, 0, 0], parent: g, cast: false });
  mk(cyl(0.025, 0.025, 0.32), M.chrome, { pos: [0, 0.27, 0], parent: g });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    mk(roundedBox(0.3, 0.03, 0.05, 0.012), M.white, { pos: [Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15], rot: [0, -a, 0], parent: g });
    mk(sph(0.03, 12, 8), M.black, { pos: [Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29], parent: g, cast: false });
  }
  for (const s of [-1, 1]) mk(roundedBox(0.04, 0.2, 0.28, 0.015), M.white, { pos: [s * 0.27, 0.6, -0.02], parent: g });
  return g;
}

function armchair(M, { cushion = false } = {}) {
  const g = new THREE.Group();
  mk(roundedBox(0.9, 0.34, 0.82, 0.12), M.cream, { pos: [0, 0.32, 0], parent: g });
  mk(roundedBox(0.92, 0.62, 0.24, 0.11), M.cream, { pos: [0, 0.7, -0.34], rot: [-0.12, 0, 0], parent: g });
  for (const s of [-1, 1]) mk(roundedBox(0.2, 0.36, 0.78, 0.09), M.cream, { pos: [s * 0.4, 0.58, -0.01], parent: g });
  mk(roundedBox(0.62, 0.1, 0.6, 0.05), M.cream, { pos: [0, 0.52, 0.06], parent: g });
  if (cushion) mk(roundedBox(0.42, 0.34, 0.12, 0.06), M.redGloss, { pos: [0.02, 0.76, -0.2], rot: [-0.25, 0.1, 0.06], parent: g });
  for (const [x, z] of [[-0.36, -0.3], [0.36, -0.3], [-0.36, 0.3], [0.36, 0.3]]) mk(cyl(0.022, 0.016, 0.16, 10), M.oak, { pos: [x, 0.08, z], rot: [z * 0.3, 0, -x * 0.3], parent: g });
  return g;
}

/* ---------- testo 3D (logo a strati, insegne al neon) ---------- */
function layeredText(text, width, { font, front = '#f4f2ee', side = '#2a2a2f', layers = 6, depth = 0.05 } = {}) {
  const { texture, aspect } = typeTexture(text, { font, color: '#ffffff', padding: 0.04 });
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, width / aspect);
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const mat = new THREE.MeshStandardMaterial({ map: texture, color: new THREE.Color(side).lerp(new THREE.Color(front), i === layers - 1 ? 1 : t * 0.15), alphaTest: 0.5, alphaToCoverage: true, roughness: i === layers - 1 ? 0.35 : 0.6, envMapIntensity: 1 });
    const m = mk(geo, mat, { pos: [0, 0, t * depth], parent: g, receive: i === layers - 1, cast: i === 0 });
    m.renderOrder = 2;
  }
  return g;
}

function neonTexture(lines, color, { font = '300 120px Gatega', w = 1400, h = 420 } = {}) {
  return canvasTex(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = font;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lh = h / (lines.length + 0.4);
    const draw = (blur, style, width) => {
      ctx.shadowColor = color; ctx.shadowBlur = blur;
      ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      lines.forEach((l, i) => ctx.strokeText(l, w / 2, lh * (i + 0.7)));
    };
    draw(46, color, 10); draw(18, color, 8); draw(0, '#ffffff', 2.5);
  });
}

/* =================================================================================== */
export async function buildLoft({ stage, quality, isMobile, progress = () => {} }) {
  const { renderer, scene } = stage;
  const M = makeMaterials(isMobile);
  progress(0.35);
  const root = new THREE.Group();
  scene.add(root);

  // ambiente di riflessione scuro con due strisce calde (finestre) e una fredda (insegna)
  const envMap = studioEnvironment(renderer, {
    top: '#2f3138', horizon: '#1b1c21', bottom: '#09090b',
    panels: [
      { pos: [-9, 2, -2], rot: [0, Math.PI / 2, 0], size: [5, 3.5], color: '#ffc9a8', intensity: 2.2 },
      { pos: [0, 7, 0], rot: [Math.PI / 2, 0, 0], size: [8, 3], color: '#ffffff', intensity: 0.8 },
      { pos: [8, 2.5, -1], rot: [0, -Math.PI / 2, 0], size: [3, 0.6], color: '#ff3b47', intensity: 1.4 },
      { pos: [5, 2.5, -7], rot: [0, 0, 0], size: [4, 0.3], color: '#3461ff', intensity: 1.4 },
    ],
  });
  scene.environment = envMap.texture;
  scene.environmentIntensity = 0.85;

  /* ---------- luci ---------- */
  const hemi = new THREE.HemisphereLight('#aab4d6', '#140f12', 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb98f', 3.2);
  sun.position.set(-17, 7.5, -1.2);
  sun.target.position.set(-1, 0, -2.6);
  scene.add(sun, sun.target);
  if (quality.shadows) shadowLight(renderer, sun, { size: quality.shadowSize, area: 10, near: 4, far: 40, bias: -0.0005, normalBias: 0.03, radius: 3 });
  const fill = new THREE.DirectionalLight('#c9d4ff', 0.5);
  fill.position.set(10, 12, 14);
  scene.add(fill);
  const spot = new THREE.SpotLight('#fff3e4', 42, 9, 0.55, 0.65, 2);
  spot.position.set(0.2, 4.15, -3.9);
  spot.target.position.set(0.2, 2.6, -5.5);
  scene.add(spot, spot.target);
  const deskLight = new THREE.PointLight('#ffcf9c', 2.2, 3.2, 2);
  scene.add(deskLight);
  const globeLight = new THREE.PointLight('#ffd7a8', 2.6, 4.2, 2);
  globeLight.position.set(-0.25, 0.95, -2.4);
  scene.add(globeLight);
  const moodLight = new THREE.PointLight(COLORS.red, 9, 9, 2);
  moodLight.position.set(5.8, 2.6, -1.4);
  scene.add(moodLight);
  progress(0.45);

  /* ---------- piattaforma, pavimento, striscia LED ---------- */
  const shape = new THREE.Shape();
  OUTLINE.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  shape.closePath();
  const base = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false });
  base.rotateX(-Math.PI / 2); base.translate(0, -0.36, 0);
  mk(base, M.plinth, { parent: root, cast: false });
  const floorGeo = new THREE.ShapeGeometry(shape);
  floorGeo.rotateX(-Math.PI / 2); floorGeo.translate(0, 0.001, 0);
  const floor = mk(floorGeo, M.floor, { parent: root, cast: false });
  floor.name = 'floor';

  // LED rosso lungo i bordi visibili, più alone sul "vuoto" sotto il plastico
  const ledPath = new THREE.CurvePath();
  const ledPts = [[-8.04, -5.5], [-8.04, 3.52], [-6.02, 5.54], [6.02, 5.54], [8.04, 3.52], [8.04, -5.5]];
  for (let i = 0; i < ledPts.length - 1; i++) ledPath.add(new THREE.LineCurve3(new THREE.Vector3(ledPts[i][0], -0.33, ledPts[i][1]), new THREE.Vector3(ledPts[i + 1][0], -0.33, ledPts[i + 1][1])));
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.red).multiplyScalar(2.2), toneMapped: false });
  mk(new THREE.TubeGeometry(ledPath, 240, 0.022, 6, false), ledMat, { parent: root, cast: false, receive: false });
  const glowTex = canvasTex(1024, 768, (ctx, w, h) => {
    const sx = (x) => ((x + 10) / 20) * w, sz = (z) => ((z + 7.5) / 15) * h;
    ctx.strokeStyle = '#ffffff'; ctx.lineJoin = 'round';
    for (const [blur, lw, a] of [[60, 26, 0.5], [26, 12, 0.7], [8, 4, 0.9]]) {
      ctx.shadowColor = '#ffffff'; ctx.shadowBlur = blur; ctx.lineWidth = lw; ctx.globalAlpha = a;
      ctx.beginPath(); ledPts.forEach(([x, z], i) => (i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)))); ctx.stroke();
    }
  });
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: COLORS.red, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  mk(new THREE.PlaneGeometry(20, 15), glowMat, { pos: [0, -0.38, 0], rot: [-Math.PI / 2, 0, 0], parent: root, cast: false, receive: false });
  // un secondo alone verticale, come la luce del LED che sale sul fianco
  progress(0.5);

  /* ---------- pareti con il bordo bianco del plastico ---------- */
  const walls = new THREE.Group(); root.add(walls);
  const T = 0.25;
  mk(box(16 + T * 2, WALL_H, T), M.wall, { pos: [0, WALL_H / 2, -5.5 - T / 2], parent: walls });
  // parete sinistra con il vano della grande finestra industriale (z -4.9 → -0.7, y 0.55 → 3.75)
  const LX = -8 - T / 2;
  const win = { z0: -4.9, z1: -0.7, y0: 0.55, y1: 3.75 };
  mk(box(T, win.y0, 9), M.wall, { pos: [LX, win.y0 / 2, -1], parent: walls });
  mk(box(T, WALL_H - win.y1, 9), M.wall, { pos: [LX, (WALL_H + win.y1) / 2, -1], parent: walls });
  mk(box(T, win.y1 - win.y0, win.z0 + 5.5), M.wall, { pos: [LX, (win.y0 + win.y1) / 2, (win.z0 - 5.5) / 2], parent: walls });
  mk(box(T, win.y1 - win.y0, 3.5 - win.z1), M.wall, { pos: [LX, (win.y0 + win.y1) / 2, (win.z1 + 3.5) / 2], parent: walls });
  // parete destra corta
  mk(box(T, WALL_H, 6.7), M.wall, { pos: [8 + T / 2, WALL_H / 2, -5.5 + 3.35], parent: walls });
  // bordo bianco: cimasa e testate tagliate
  const rimH = 0.16, rimW = T + 0.12;
  mk(roundedBox(16 + T * 2 + 0.12, rimH, rimW, 0.05), M.rim, { pos: [0, WALL_H + rimH / 2, -5.5 - T / 2], parent: walls });
  mk(roundedBox(rimW, rimH, 9.1, 0.05), M.rim, { pos: [LX, WALL_H + rimH / 2, -1], parent: walls });
  mk(roundedBox(rimW, rimH, 6.8, 0.05), M.rim, { pos: [8 + T / 2, WALL_H + rimH / 2, -5.5 + 3.35], parent: walls });
  mk(roundedBox(rimW, WALL_H + rimH, 0.12, 0.04), M.rim, { pos: [LX, (WALL_H + rimH) / 2, 3.5], parent: walls });
  mk(roundedBox(rimW, WALL_H + rimH, 0.12, 0.04), M.rim, { pos: [8 + T / 2, (WALL_H + rimH) / 2, 1.2], parent: walls });
  // zoccolo nero lungo le pareti
  mk(box(16, 0.1, 0.03), M.black, { pos: [0, 0.05, -5.485], parent: walls, cast: false });

  // finestra: telaio in acciaio a riquadri, vetro, cielo al tramonto con skyline dietro
  const frameParts = [];
  const fw = win.z1 - win.z0, fh = win.y1 - win.y0, fz = (win.z0 + win.z1) / 2, fy = (win.y0 + win.y1) / 2;
  const bar = 0.05;
  for (let i = 0; i <= 6; i++) frameParts.push(placed(box(0.07, fh, i % 6 === 0 ? 0.09 : bar), { pos: [0, fy, win.z0 + (fw * i) / 6] }));
  for (let j = 0; j <= 4; j++) frameParts.push(placed(box(0.07, j % 4 === 0 ? 0.09 : bar, fw), { pos: [0, win.y0 + (fh * j) / 4, fz] }));
  const frame = mk(merge(frameParts), M.steel, { pos: [-8.05, 0, 0], parent: walls });
  frame.name = 'window';
  mk(new THREE.PlaneGeometry(fw, fh), M.glass, { pos: [-8.07, fy, fz], rot: [0, Math.PI / 2, 0], parent: walls, cast: false, receive: false });
  mk(roundedBox(0.34, 0.06, fw + 0.1, 0.02), M.rim, { pos: [-7.95, win.y0 - 0.03, fz], parent: walls });
  const skyTex = canvasTex(1024, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#161b33'); g.addColorStop(0.45, '#3c3a63'); g.addColorStop(0.72, '#c56a6a'); g.addColorStop(0.86, '#f2a27a'); g.addColorStop(1, '#f7c193');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rnd = (i) => Math.abs(Math.sin(i * 91.17) * 3758.5453) % 1;
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer ? '#151526' : '#2b2a45';
      let x = 0, i = layer * 100;
      while (x < w) {
        const bw = 30 + rnd(i) * 70, bh = (layer ? 120 : 80) + rnd(i + 1) * (layer ? 240 : 160);
        ctx.fillRect(x, h - bh, bw, bh);
        if (layer) {
          for (let wy = h - bh + 12; wy < h - 10; wy += 16) for (let wx = x + 6; wx < x + bw - 6; wx += 12) {
            if (rnd(wx * 3.1 + wy * 7.7) > 0.72) { ctx.fillStyle = 'rgba(255,205,150,.85)'; ctx.fillRect(wx, wy, 5, 7); ctx.fillStyle = '#151526'; }
          }
        }
        x += bw + rnd(i + 2) * 8; i += 3;
      }
    }
    // sole basso dietro i palazzi
    const s = ctx.createRadialGradient(w * 0.62, h * 0.78, 4, w * 0.62, h * 0.78, 200);
    s.addColorStop(0, 'rgba(255,226,190,.9)'); s.addColorStop(1, 'rgba(255,190,140,0)');
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = s; ctx.fillRect(0, 0, w, h);
  });
  mk(new THREE.PlaneGeometry(9, 5.6), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }), { pos: [-10.2, fy + 0.2, fz], rot: [0, Math.PI / 2, 0], parent: walls, cast: false, receive: false });

  // fasci di luce che entrano dalla finestra (piani additivi, nessun costo di ombra)
  const beamTex = canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const v = ctx.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.2, 'rgba(0,0,0,0)'); v.addColorStop(0.8, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  });
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, color: '#ffb88a', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beams = new THREE.Group(); root.add(beams);
  for (let i = 0; i < 3; i++) {
    const b = mk(new THREE.PlaneGeometry(6.5, 1.25), beamMat, { parent: beams, cast: false, receive: false });
    b.position.set(-5.0, 1.65, -4.25 + i * 1.45);
    b.rotation.set(0, 0, -0.38);
  }
  progress(0.55);

  /* ---------- parete di fondo: doghe, pannelli rossi, logo ---------- */
  const slatGeo = roundedBox(0.075, 3.95, 0.06, 0.012, 2);
  const slatXs = [];
  for (let x = -3.05; x <= 3.05; x += 0.105) slatXs.push([x, -5.45]);
  for (let x = 4.45; x <= 7.85; x += 0.105) slatXs.push([x, -5.45]);
  const slats = new THREE.InstancedMesh(slatGeo, M.slat, slatXs.length);
  const tmp = new THREE.Object3D();
  slatXs.forEach(([x, z], i) => { tmp.position.set(x, 1.98, z); tmp.updateMatrix(); slats.setMatrixAt(i, tmp.matrix); });
  slats.castShadow = false; slats.receiveShadow = true;
  root.add(slats);
  for (const x of [-3.55, 3.75]) mk(roundedBox(0.8, WALL_H, 0.06, 0.02), M.red, { pos: [x, WALL_H / 2, -5.45], parent: root, cast: false });
  mk(roundedBox(0.06, WALL_H, 1.6, 0.02), M.red, { pos: [7.96, WALL_H / 2, -1.2], parent: root, cast: false });

  // binario con faretti sopra il logo
  const rail = new THREE.Group(); root.add(rail);
  mk(box(4.6, 0.04, 0.05), M.black, { pos: [0.2, 4.02, -4.75], parent: rail });
  for (const x of [-1.6, 0.2, 2.0]) {
    mk(cyl(0.012, 0.012, 0.12, 8), M.black, { pos: [x, 3.95, -4.75], parent: rail });
    const head = mk(cyl(0.07, 0.085, 0.22, 20), M.black, { pos: [x, 3.86, -4.72], rot: [0.75, 0, 0], parent: rail });
    mk(new THREE.CircleGeometry(0.06, 20), M.bulb, { pos: [0, -0.111, 0], rot: [Math.PI / 2, 0, 0], parent: head, cast: false });
  }

  const logo = new THREE.Group(); root.add(logo);
  const lTwo = layeredText('Two', 1.55, { font: '700 220px Gatega' });
  lTwo.position.set(-0.55, 3.12, -5.43); logo.add(lTwo);
  const lBut = layeredText('buttons', 2.75, { font: '700 220px Gatega' });
  lBut.position.set(0.0, 2.38, -5.43); logo.add(lBut);
  // i due bottoni del logo: cliccabili, cambiano il mood della stanza
  const btnGeo = (() => { const g = cyl(0.2, 0.2, 0.1, 40); g.rotateX(Math.PI / 2); return g; })();
  const capGeo = new THREE.SphereGeometry(0.2, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.18);
  capGeo.rotateX(Math.PI / 2); capGeo.scale(1, 1, 0.55);
  const mkBtn = (color, x) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, emissive: color, emissiveIntensity: 0.25, envMapIntensity: 1.2 });
    mk(btnGeo, mat, { parent: g });
    mk(capGeo, mat, { pos: [0, 0, 0.03], parent: g });
    mk(cyl(0.23, 0.23, 0.04, 40).rotateX(Math.PI / 2), M.black, { pos: [0, 0, -0.05], parent: g });
    g.position.set(x, 3.17, -5.34);
    g.userData.mat = mat;
    logo.add(g);
    return g;
  };
  const btnRed = mkBtn(COLORS.red, 0.58);
  const btnBlue = mkBtn(COLORS.blue, 1.08);
  btnRed.userData.mood = 'red'; btnBlue.userData.mood = 'blue';
  progress(0.62);

  /* =============================== AREE =============================== */
  const zones = {};

  /* ---- 01 THE MIND: la scrivania di Massimo lungo la parete sinistra ---- */
  {
    const g = new THREE.Group(); root.add(g);
    const D = { x: -7.42, z: 1.55, len: 2.7, depth: 0.82, y: 0.76 };
    mk(roundedBox(D.depth, 0.05, D.len, 0.015), M.white, { pos: [D.x, D.y, D.z], parent: g });
    mk(roundedBox(D.depth - 0.04, D.y - 0.03, 0.04, 0.01), M.black, { pos: [D.x, (D.y - 0.03) / 2, D.z - D.len / 2 + 0.05], parent: g });
    // cassettiera rossa e nera sotto il piano
    mk(roundedBox(D.depth - 0.06, D.y - 0.04, 0.5, 0.015), M.black, { pos: [D.x, (D.y - 0.04) / 2, D.z + D.len / 2 - 0.28], parent: g });
    for (let i = 0; i < 3; i++) mk(roundedBox(0.03, 0.2, 0.46, 0.01), M.red, { pos: [D.x + D.depth / 2 - 0.02, 0.14 + i * 0.23, D.z + D.len / 2 - 0.28], parent: g, cast: false });
    // monitor
    const monitors = [];
    const mon = (z, rotY) => {
      const m = new THREE.Group();
      mk(roundedBox(0.04, 0.42, 0.68, 0.012), M.black, { parent: m });
      const scr = mk(new THREE.PlaneGeometry(0.64, 0.38), M.screenOff, { pos: [0.021, 0, 0], rot: [0, Math.PI / 2, 0], parent: m, cast: false });
      mk(box(0.03, 0.2, 0.05), M.black, { pos: [-0.04, -0.27, 0], parent: m });
      mk(roundedBox(0.22, 0.015, 0.2, 0.006), M.black, { pos: [-0.04, -0.37, 0], parent: m });
      m.position.set(D.x - 0.12, D.y + 0.39, z);
      m.rotation.y = rotY;
      g.add(m);
      monitors.push(scr);
      return m;
    };
    mon(D.z - 0.38, 0.14); mon(D.z + 0.34, -0.14);
    const kb = mk(roundedBox(0.15, 0.022, 0.44, 0.008), M.black, { pos: [D.x + 0.12, D.y + 0.035, D.z - 0.02], parent: g });
    mk(roundedBox(0.09, 0.025, 0.06, 0.02), M.black, { pos: [D.x + 0.14, D.y + 0.035, D.z + 0.34], parent: g });
    mug(M, g, [D.x + 0.18, D.y + 0.025, D.z + 0.72]);
    // lampada da tavolo rossa a braccio
    const lamp = new THREE.Group();
    mk(cyl(0.08, 0.09, 0.03, 20), M.red, { pos: [0, 0.015, 0], parent: lamp });
    mk(cyl(0.012, 0.012, 0.42), M.red, { pos: [0.06, 0.22, 0], rot: [0, 0, -0.3], parent: lamp });
    mk(cyl(0.012, 0.012, 0.36), M.red, { pos: [0.2, 0.48, 0], rot: [0, 0, 1.0], parent: lamp });
    const shade = mk(cyl(0.035, 0.1, 0.16, 20, 1, true), M.red, { pos: [0.33, 0.5, 0], rot: [0, 0, 0.5], parent: lamp });
    mk(sph(0.035, 12, 8), M.bulb, { pos: [0.36, 0.45, 0], parent: lamp, cast: false });
    lamp.position.set(D.x - 0.2, D.y + 0.025, D.z + D.len / 2 - 0.2);
    lamp.rotation.y = 0.4;
    g.add(lamp);
    deskLight.position.set(D.x + 0.0, D.y + 0.42, D.z + D.len / 2 - 0.36);
    // portapenne
    mk(cyl(0.035, 0.035, 0.1, 16), M.black, { pos: [D.x - 0.05, D.y + 0.075, D.z + 1.0], parent: g });
    for (let i = 0; i < 5; i++) mk(cyl(0.004, 0.004, 0.16, 6), i % 2 ? M.red : M.white, { pos: [D.x - 0.05 + (i - 2) * 0.01, D.y + 0.14, D.z + 1.0 + ((i * 7) % 3 - 1) * 0.01], rot: [0.1 * (i - 2), 0, 0.12 * (i % 3 - 1)], parent: g, cast: false });
    // stampa incorniciata sopra la scrivania: due cerchi, rosso e blu
    const printTex = canvasTex(512, 640, (ctx, w, h) => {
      ctx.fillStyle = '#f1efe9'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(w * 0.38, h * 0.42, 92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.arc(w * 0.66, h * 0.42, 92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111'; ctx.font = '700 44px Gatega'; ctx.textAlign = 'center'; ctx.fillText('2Buttons', w / 2, h * 0.82);
    });
    const print = new THREE.Group();
    mk(roundedBox(0.04, 1.06, 0.86, 0.01), M.black, { parent: print });
    mk(new THREE.PlaneGeometry(0.76, 0.96), new THREE.MeshStandardMaterial({ map: printTex, roughness: 0.7 }), { pos: [0.021, 0, 0], rot: [0, Math.PI / 2, 0], parent: print, cast: false });
    print.position.set(-7.97, 2.35, 1.55);
    g.add(print);
    const pl = plant(M, { h: 1.3, seed: 4, leaves: 16 }); pl.position.set(-7.3, 0, 3.3); g.add(pl);
    const chair = officeChair(M);
    chair.position.set(-6.55, 0, D.z - 0.02); chair.rotation.y = -Math.PI / 2 + 0.12;
    g.add(chair);
    const massimo = person(M, { jacket: M.jacket, pants: M.jacket, hair: M.hair, pose: 'desk', shirt: M.shirt });
    massimo.position.set(-6.6, 0.5, D.z - 0.02); massimo.rotation.y = -Math.PI / 2 + 0.12;
    g.add(massimo);
    const sh = contactShadow(1.4, 1.4, { opacity: 0.5 }); sh.position.set(-6.6, 0.004, D.z); g.add(sh);
    const proxy = mk(box(2.4, 2.2, 3.4), M.proxy, { pos: [-6.9, 1.1, 1.55], parent: g, cast: false, receive: false });
    zones.mind = { group: g, anchor: new THREE.Vector3(-6.9, 1.95, 1.6), proxy, monitors, keyboard: kb, person: massimo, lamp, picks: [monitors[0].parent, monitors[1].parent, kb] };
  }
  progress(0.68);

  /* ---- 02 WHAT WE MAKE: libreria con i quattro oggetti e il plinto ologramma ---- */
  {
    const g = new THREE.Group(); root.add(g);
    const X0 = -7.75, X1 = -4.3, Z = -5.29;
    const W = X1 - X0, XC = (X0 + X1) / 2;
    mk(roundedBox(W, 0.72, 0.46, 0.02), M.black, { pos: [XC, 0.36, -5.22], parent: g });
    for (let i = 0; i < 4; i++) mk(roundedBox(W / 4 - 0.04, 0.6, 0.02, 0.008), i % 2 ? M.red : M.black, { pos: [X0 + W / 8 + (W / 4) * i, 0.38, -4.985], parent: g, cast: false });
    const ys = [1.25, 1.85, 2.45, 3.05];
    ys.forEach((y) => mk(roundedBox(W, 0.045, 0.34, 0.01), M.white, { pos: [XC, y, Z + 0.02], parent: g }));
    // libri (instanced, colori del brand)
    const books = [];
    const rnd = (i) => Math.abs(Math.sin(i * 51.37) * 9758.5453) % 1;
    const rows = [[ys[0], -7.65, -6.4], [ys[1], -5.3, -4.45], [ys[2], -7.6, -6.75], [ys[3], -5.55, -4.5], [0.72, -7.6, -6.2]];
    let bi = 0;
    rows.forEach(([y, a, b]) => { let x = a; while (x < b) { const w = 0.03 + rnd(bi) * 0.03, h = 0.2 + rnd(bi + 1) * 0.1; books.push({ x: x + w / 2, y: y + h / 2 + 0.023, w, h, c: bi % 5 === 0 ? '#d81e2c' : bi % 3 === 0 ? '#efede7' : bi % 2 ? '#1a1a1d' : '#2c2d33', tilt: rnd(bi + 3) > 0.9 ? 0.18 : 0 }); x += w + 0.004; bi++; } });
    const bookMesh = new THREE.InstancedMesh(roundedBox(1, 1, 1, 0.08, 1), new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.7 }), books.length);
    books.forEach((b, i) => { tmp.position.set(b.x, b.y, Z + 0.02); tmp.rotation.set(0, 0, b.tilt); tmp.scale.set(b.w, b.h, 0.22); tmp.updateMatrix(); bookMesh.setMatrixAt(i, tmp.matrix); bookMesh.setColorAt(i, new THREE.Color(b.c)); });
    bookMesh.castShadow = true; bookMesh.receiveShadow = true;
    g.add(bookMesh);
    // macchine fotografiche, cuffie su supporto, lampada a globo, pianta rampicante
    const camera = (x, y) => { const c = new THREE.Group(); mk(roundedBox(0.16, 0.1, 0.08, 0.015), M.black, { parent: c }); mk(cyl(0.035, 0.035, 0.07, 20).rotateX(Math.PI / 2), M.black, { pos: [0, 0, 0.07], parent: c }); mk(new THREE.CircleGeometry(0.026, 20), M.screenOff, { pos: [0, 0, 0.106], parent: c, cast: false }); c.position.set(x, y + 0.073, Z + 0.05); g.add(c); };
    camera(-6.3, ys[1]); camera(-6.0, ys[0]); camera(-5.95, 0.72);
    const hp = new THREE.Group();
    mk(cyl(0.008, 0.008, 0.26, 8), M.black, { pos: [0, 0.13, 0], parent: hp });
    mk(new THREE.TorusGeometry(0.09, 0.012, 8, 24, Math.PI), M.white, { pos: [0, 0.24, 0], parent: hp });
    for (const s of [-1, 1]) mk(cyl(0.045, 0.045, 0.04, 20).rotateZ(Math.PI / 2), s < 0 ? M.white : M.red, { pos: [s * 0.09, 0.22, 0], parent: hp });
    hp.position.set(-5.0, ys[3] + 0.023, Z + 0.04); g.add(hp);
    const gl1 = globeLamp(M, 0.1); gl1.position.set(-6.4, ys[2] + 0.023, Z + 0.05); g.add(gl1);
    const vine = plant(M, { pot: 0.1, potH: 0.16, leaves: 18, seed: 9, hanging: true }); vine.position.set(-7.25, ys[3] + 0.023, Z + 0.06); g.add(vine);
    // i quattro oggetti delle categorie, in vetro lucido e iridescente
    const objMat = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.7, iridescenceIOR: 1.4, transparent: true, opacity: 0.88, envMapIntensity: 1.6, emissive: color, emissiveIntensity: 0.05 });
    const items = [];
    const bottle = (() => { const pts = []; const prof = [[0, 0], [0.07, 0], [0.075, 0.01], [0.075, 0.14], [0.06, 0.18], [0.025, 0.21], [0.022, 0.27], [0.026, 0.28], [0, 0.28]]; prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y))); return new THREE.LatheGeometry(pts, 32); })();
    const ring = new THREE.Group(); mk(new THREE.TorusGeometry(0.085, 0.018, 18, 48), objMat('#e6e9ff'), { pos: [0, 0.11, 0], parent: ring }); mk(new THREE.OctahedronGeometry(0.035), objMat('#ff6b75'), { pos: [0, 0.205, 0], parent: ring });
    const archG = new THREE.ExtrudeGeometry(archShape(0.22, 0.26, { hole: { w: 0.12, h: 0.18, y: 0 } }), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 24 });
    archG.translate(0, 0, -0.03);
    const cube = new THREE.Group(); { const cg = roundedBox(0.055, 0.055, 0.055, 0.008, 1); const parts = []; for (let i = 0; i < 27; i++) { const x = i % 3, y = Math.floor(i / 3) % 3, z = Math.floor(i / 9); parts.push(placed(cg, { pos: [(x - 1) * 0.063, y * 0.063 + 0.03, (z - 1) * 0.063] })); } mk(merge(parts), objMat('#8fa7ff'), { parent: cube }); }
    const defs = [
      { key: 'product', obj: (() => { const m = new THREE.Group(); mk(bottle, objMat('#ffffff'), { parent: m }); return m; })(), at: [-7.05, ys[3]] },
      { key: 'brand', obj: ring, at: [-5.75, ys[2]] },
      { key: 'cultural', obj: (() => { const m = new THREE.Group(); mk(archG, objMat('#ffd9c9'), { parent: m }); return m; })(), at: [-6.75, ys[1]] },
      { key: 'digital', obj: cube, at: [-5.1, ys[0]] },
    ];
    defs.forEach((d) => {
      const holder = new THREE.Group();
      holder.position.set(d.at[0], d.at[1] + 0.023, Z + 0.04);
      holder.add(d.obj);
      // piccolo piedistallo nero
      mk(cyl(0.09, 0.09, 0.02, 24), M.black, { pos: [0, 0.01, 0], parent: holder });
      // area cliccabile più larga dell'oggetto (l'anello ha un buco, il cubo è piccolo)
      mk(box(0.34, 0.42, 0.3), M.proxy, { pos: [0, 0.2, 0], parent: holder, cast: false, receive: false });
      d.obj.position.y = 0.02;
      g.add(holder);
      holder.userData.cat = d.key;
      holder.userData.home = holder.position.clone();
      items.push(holder);
    });
    // plinto dell'ologramma
    const plinth = new THREE.Group();
    mk(cyl(0.48, 0.52, 0.5, 48), M.black, { pos: [0, 0.25, 0], parent: plinth });
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.red).multiplyScalar(1.8), toneMapped: false });
    mk(new THREE.TorusGeometry(0.44, 0.012, 8, 64), ringMat, { pos: [0, 0.505, 0], rot: [Math.PI / 2, 0, 0], parent: plinth, cast: false });
    mk(cyl(0.42, 0.42, 0.012, 48), M.screenOff, { pos: [0, 0.502, 0], parent: plinth, cast: false });
    plinth.position.set(-5.9, 0, -3.55);
    g.add(plinth);
    const proxy = mk(box(3.8, 3.4, 2.6), M.proxy, { pos: [-6.0, 1.7, -4.3], parent: g, cast: false, receive: false });
    zones.make = { group: g, anchor: new THREE.Vector3(-6.0, 3.3, -4.6), proxy, items, plinth, ringMat, holoAt: new THREE.Vector3(-5.9, 1.42, -3.55), picks: items };
  }
  progress(0.74);

  /* ---- 03 THE STRATEGY: il salotto di Guglielmo sotto il logo ---- */
  {
    const g = new THREE.Group(); root.add(g);
    const C = [-0.25, -2.55];
    mk(new THREE.CircleGeometry(1.75, 64), M.rugRed, { pos: [C[0], 0.012, C[1]], rot: [-Math.PI / 2, 0, 0], parent: g, cast: false });
    mk(cyl(1.75, 1.75, 0.012, 64, 1, true), M.red, { pos: [C[0], 0.006, C[1]], parent: g, cast: false });
    const a1 = armchair(M); a1.position.set(C[0] - 1.05, 0, C[1] - 0.15); a1.rotation.y = 0.55; g.add(a1);
    const a2 = armchair(M, { cushion: true }); a2.position.set(C[0] + 1.1, 0, C[1] - 0.25); a2.rotation.y = -0.6; g.add(a2);
    // tavolino nero con libri, tazze e lampada a globo
    mk(cyl(0.5, 0.5, 0.06, 48), M.black, { pos: [C[0], 0.42, C[1] + 0.15], parent: g });
    mk(cyl(0.34, 0.38, 0.39, 40), M.black, { pos: [C[0], 0.195, C[1] + 0.15], parent: g });
    mk(roundedBox(0.26, 0.04, 0.34, 0.01), M.red, { pos: [C[0] - 0.18, 0.47, C[1] + 0.22], rot: [0, 0.3, 0], parent: g });
    mk(roundedBox(0.24, 0.035, 0.3, 0.01), M.white, { pos: [C[0] - 0.18, 0.505, C[1] + 0.22], rot: [0, 0.2, 0], parent: g });
    mug(M, g, [C[0] + 0.2, 0.45, C[1] + 0.32]);
    const lampG = globeLamp(M, 0.15); lampG.position.set(C[0] + 0.02, 0.45, C[1] - 0.05); g.add(lampG);
    globeLight.position.set(C[0] + 0.02, 0.8, C[1] - 0.05);
    const p1 = plant(M, { h: 1.6, pot: 0.26, potH: 0.6, leaves: 18, seed: 2 }); p1.position.set(-2.7, 0, -4.75); p1.scale.setScalar(1.25); g.add(p1);
    const p2 = plant(M, { h: 1.6, pot: 0.26, potH: 0.6, leaves: 18, seed: 6 }); p2.position.set(2.55, 0, -4.75); p2.scale.setScalar(1.25); g.add(p2);
    const guglielmo = person(M, { jacket: M.navy, pants: M.navy, hair: M.hair, pose: 'lounge', shirt: M.shirt });
    guglielmo.position.set(C[0] - 1.02, 0.5, C[1] - 0.1); guglielmo.rotation.y = 0.55;
    g.add(guglielmo);
    const proxy = mk(box(4.6, 2.0, 3.4), M.proxy, { pos: [C[0], 1, C[1] - 0.2], parent: g, cast: false, receive: false });
    zones.strategy = { group: g, anchor: new THREE.Vector3(C[0], 1.75, C[1]), proxy, lamp: lampG, person: guglielmo, buttons: [btnRed, btnBlue], picks: [btnRed, btnBlue, lampG] };
  }
  progress(0.8);

  /* ---- 04 THE METHOD: tavolo da progetto con le quattro carte ---- */
  {
    const g = new THREE.Group(); root.add(g);
    const T0 = [0.5, 2.25];
    mk(roundedBox(4.6, 0.025, 3.1, 0.012), M.rugCream, { pos: [T0[0], 0.012, T0[1]], parent: g, cast: false });
    mk(roundedBox(2.7, 0.07, 1.35, 0.025), M.oak, { pos: [T0[0], 0.8, T0[1]], parent: g });
    for (const [x, z] of [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]]) mk(roundedBox(0.08, 0.77, 0.08, 0.02), M.black, { pos: [T0[0] + x, 0.385, T0[1] + z], parent: g });
    mk(box(2.3, 0.05, 0.04), M.black, { pos: [T0[0], 0.72, T0[1] - 0.5], parent: g, cast: false });
    for (const [x, z] of [[-0.75, 0.95], [0.75, 0.95], [-0.2, -0.95]]) {
      const st = new THREE.Group();
      mk(cyl(0.19, 0.19, 0.05, 28), M.white, { pos: [0, 0.68, 0], parent: st });
      mk(cyl(0.02, 0.02, 0.66, 10), M.chrome, { pos: [0, 0.34, 0], parent: st });
      mk(new THREE.TorusGeometry(0.15, 0.01, 8, 28), M.chrome, { pos: [0, 0.24, 0], rot: [Math.PI / 2, 0, 0], parent: st });
      mk(cyl(0.17, 0.2, 0.02, 28), M.chrome, { pos: [0, 0.01, 0], parent: st });
      st.position.set(T0[0] + x, 0, T0[1] + z);
      g.add(st);
    }
    // fogli di schizzi sparsi
    const sketch = canvasTex(256, 320, (ctx, w, h) => {
      ctx.fillStyle = '#f7f5f0'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8b8f99'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.rect(20 + (i % 2) * 112, 24 + Math.floor(i / 2) * 96, 100, 80); ctx.stroke(); }
      ctx.strokeStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(40, 60); ctx.bezierCurveTo(90, 20, 150, 120, 210, 80); ctx.stroke();
    });
    const paperMat = new THREE.MeshStandardMaterial({ map: sketch, roughness: 0.85 });
    [[-0.95, 0.25, 0.3], [-0.6, -0.35, -0.4], [1.0, 0.3, 0.2]].forEach(([x, z, r]) => mk(new THREE.PlaneGeometry(0.3, 0.38), paperMat, { pos: [T0[0] + x, 0.837, T0[1] + z], rot: [-Math.PI / 2, 0, r], parent: g, cast: false }));
    mug(M, g, [T0[0] + 1.12, 0.835, T0[1] - 0.42]);
    // le quattro carte: davanti il titolo, dietro il retro con i due punti
    const steps = [['01', 'Attract.', 'Capture attention.'], ['02', 'Engage.', 'Turn curiosity into engagement.'], ['03', 'Remember.', 'Leave a lasting impression.'], ['04', 'Act.', 'Prompt an action.']];
    const cardBack = canvasTex(256, 360, (ctx, w, h) => {
      ctx.fillStyle = '#121214'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(w / 2 - 26, h / 2, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.arc(w / 2 + 26, h / 2, 22, 0, Math.PI * 2); ctx.fill();
    });
    const cards = steps.map(([n, t, s], i) => {
      const face = canvasTex(512, 720, (ctx, w, h) => {
        ctx.fillStyle = '#f4f2ee'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = i === 3 ? COLORS.red : '#111'; ctx.font = '400 40px Gatega'; ctx.fillText(n, 40, 74);
        ctx.fillStyle = '#111'; ctx.font = '700 86px Gatega'; ctx.fillText(t, 40, h - 170);
        ctx.font = '400 30px Gatega'; ctx.fillStyle = '#555';
        const words = s.split(' '); let line = '', y = h - 110;
        words.forEach((wd) => { if (ctx.measureText(line + wd).width > w - 80) { ctx.fillText(line, 40, y); line = ''; y += 38; } line += wd + ' '; });
        ctx.fillText(line, 40, y);
        ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(w - 80, 80, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(w - 80, 80, 8 + i * 5, 0, Math.PI * 2); ctx.fillStyle = i % 2 ? COLORS.blue : COLORS.red; ctx.fill();
      });
      const c = new THREE.Group();
      const geo = new THREE.PlaneGeometry(0.4, 0.56);
      mk(geo, new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }), { pos: [0, 0, 0.0022], parent: c, cast: false });
      mk(geo, new THREE.MeshStandardMaterial({ map: cardBack, roughness: 0.5 }), { pos: [0, 0, -0.0022], rot: [0, Math.PI, 0], parent: c, cast: false });
      mk(box(0.398, 0.558, 0.003), M.white, { parent: c });
      // a riposo: a faccia in giù sul tavolo
      c.position.set(T0[0] - 0.75 + i * 0.5, 0.842, T0[1] + 0.05);
      c.rotation.set(Math.PI / 2, 0, (i - 1.5) * 0.05);
      c.userData.home = { pos: c.position.clone(), rot: c.rotation.clone() };
      c.userData.step = i;
      g.add(c);
      return c;
    });
    const proxy = mk(box(3.6, 1.6, 2.6), M.proxy, { pos: [T0[0], 0.8, T0[1]], parent: g, cast: false, receive: false });
    zones.method = { group: g, anchor: new THREE.Vector3(T0[0], 1.4, T0[1]), proxy, cards, picks: cards };
  }
  progress(0.86);

  /* ---- 05 PORTFOLIO: il set con lo schermo grande, la telecamera e il softbox ---- */
  {
    const g = new THREE.Group(); root.add(g);
    const st = new THREE.Shape(); st.moveTo(4.25, 5.45); st.lineTo(7.95, 5.45); st.lineTo(7.95, 2.55); st.lineTo(4.25, 2.55); st.closePath();
    const sg = new THREE.ExtrudeGeometry(st, { depth: 0.2, bevelEnabled: false }); sg.rotateX(-Math.PI / 2);
    mk(sg, M.black, { parent: g });
    const edge = new THREE.CurvePath();
    edge.add(new THREE.LineCurve3(new THREE.Vector3(4.24, 0.02, -2.54), new THREE.Vector3(7.95, 0.02, -2.54)));
    edge.add(new THREE.LineCurve3(new THREE.Vector3(4.24, 0.02, -5.45), new THREE.Vector3(4.24, 0.02, -2.54)));
    mk(new THREE.TubeGeometry(edge, 60, 0.014, 6, false), ledMat, { parent: g, cast: false, receive: false });
    // cornice al neon blu attorno al fondale
    const fr = roundedRectShape(3.35, 3.45, 0.12).getPoints(12).map((p) => new THREE.Vector3(6.1 + p.x, 2.05 + p.y, -5.36));
    const neonBlue = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.blue).multiplyScalar(2.2), toneMapped: false });
    mk(tube(fr, 0.02, { segments: 160, radial: 6, closed: true }), neonBlue, { parent: g, cast: false, receive: false });
    // schermo
    const screenFrame = mk(roundedBox(2.72, 1.76, 0.06, 0.02), M.black, { pos: [6.1, 2.05, -5.38], parent: g });
    const screen = mk(new THREE.PlaneGeometry(2.6, 1.625), M.screenOff, { pos: [6.1, 2.05, -5.348], parent: g, cast: false });
    // telecamera su treppiede
    const cam = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; mk(cyl(0.012, 0.012, 1.32, 8), M.black, { pos: [Math.cos(a) * 0.2, 0.62, Math.sin(a) * 0.2], rot: [Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32], parent: cam }); }
    mk(roundedBox(0.2, 0.22, 0.42, 0.03), M.black, { pos: [0, 1.38, 0], parent: cam });
    mk(cyl(0.07, 0.08, 0.2, 20).rotateX(Math.PI / 2), M.black, { pos: [0, 1.38, -0.3], parent: cam });
    mk(new THREE.CircleGeometry(0.06, 20), M.screenOff, { pos: [0, 1.38, -0.402], rot: [0, Math.PI, 0], parent: cam, cast: false });
    mk(roundedBox(0.12, 0.08, 0.02, 0.01), M.screenOff, { pos: [0.12, 1.46, 0.1], rot: [0, 0.8, 0], parent: cam });
    cam.position.set(4.95, 0.2, -2.95); cam.rotation.y = -0.55;
    g.add(cam);
    // softbox
    const sb = new THREE.Group();
    mk(cyl(0.015, 0.015, 1.9, 8), M.black, { pos: [0, 0.95, 0], parent: sb });
    const boxG = mk(cyl(0.12, 0.5, 0.45, 4, 1, false), M.black, { pos: [0, 1.95, 0.12], rot: [Math.PI / 2 - 0.25, Math.PI / 4, 0], parent: sb });
    mk(new THREE.PlaneGeometry(0.68, 0.68), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.4), toneMapped: false }), { pos: [0, 2.02, 0.35], rot: [-0.25, 0, Math.PI / 4], parent: sb, cast: false });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; mk(cyl(0.01, 0.01, 0.45, 6), M.black, { pos: [Math.cos(a) * 0.16, 0.12, Math.sin(a) * 0.16], rot: [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0], parent: sb }); }
    sb.position.set(7.4, 0.2, -3.05); sb.rotation.y = -2.23;
    g.add(sb);
    void boxG;
    const proxy = mk(box(3.8, 3.6, 3.0), M.proxy, { pos: [6.1, 1.8, -4.0], parent: g, cast: false, receive: false });
    zones.work = { group: g, anchor: new THREE.Vector3(6.1, 3.35, -4.6), proxy, screen, screenFrame, picks: [screen] };
  }

  /* ---- 06 EXPERIMENTS: il cabinato arcade e l'insegna al neon ---- */
  {
    const g = new THREE.Group(); root.add(g);
    const ar = new THREE.Group();
    // fianchi sagomati
    const side = new THREE.Shape();
    side.moveTo(0, 0); side.lineTo(0.78, 0); side.lineTo(0.78, 0.95); side.lineTo(0.58, 1.05); side.lineTo(0.5, 1.55); side.lineTo(0.62, 1.88); side.lineTo(0, 1.9); side.lineTo(0, 0);
    const sideG = new THREE.ExtrudeGeometry(side, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    sideG.rotateY(-Math.PI / 2);
    for (const s of [-1, 1]) mk(sideG, M.red, { pos: [s * 0.36 + (s > 0 ? 0.04 : 0), 0, -0.39], parent: ar });
    mk(box(0.72, 0.95, 0.7), M.black, { pos: [0, 0.475, -0.03], parent: ar });
    mk(roundedBox(0.74, 0.06, 0.3, 0.015), M.black, { pos: [0, 1.0, 0.27], rot: [0.32, 0, 0], parent: ar });
    mk(box(0.72, 0.55, 0.06), M.black, { pos: [0, 1.32, 0.12], rot: [-0.18, 0, 0], parent: ar });
    const crt = mk(new THREE.PlaneGeometry(0.58, 0.44), M.screenOff, { pos: [0, 1.33, 0.155], rot: [-0.18, 0, 0], parent: ar, cast: false });
    // marquee con i due punti
    const marq = canvasTex(512, 160, (ctx, w, h) => {
      const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a1a1e'); gr.addColorStop(1, '#0c0c0e');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(w / 2 - 44, h / 2, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.arc(w / 2 + 44, h / 2, 34, 0, Math.PI * 2); ctx.fill();
    });
    mk(box(0.72, 0.22, 0.2), M.black, { pos: [0, 1.79, 0.0], parent: ar });
    mk(new THREE.PlaneGeometry(0.66, 0.18), new THREE.MeshBasicMaterial({ map: marq, toneMapped: false }), { pos: [0, 1.79, 0.101], parent: ar, cast: false });
    // comandi: joystick e due pulsanti arcade (rosso indietro, blu avanti)
    const panel = new THREE.Group(); panel.position.set(0, 1.04, 0.3); panel.rotation.x = 0.32; ar.add(panel);
    mk(cyl(0.012, 0.012, 0.09, 8), M.chrome, { pos: [-0.18, 0.06, 0], parent: panel });
    mk(sph(0.032, 16, 12), M.redGloss, { pos: [-0.18, 0.11, 0], parent: panel });
    const aBtn = (color, x) => { const b = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, emissive: color, emissiveIntensity: 0.4 }); mk(cyl(0.042, 0.042, 0.03, 24), mat, { pos: [0, 0.03, 0], parent: b }); mk(cyl(0.05, 0.05, 0.012, 24), M.black, { pos: [0, 0.01, 0], parent: b }); b.position.set(x, 0, 0.0); b.userData.mat = mat; panel.add(b); return b; };
    const arPrev = aBtn(COLORS.red, 0.06), arNext = aBtn(COLORS.blue, 0.2);
    ar.position.set(7.05, 0, 0.45);
    ar.rotation.y = -0.72;
    g.add(ar);
    const cs = contactShadow(1.3, 1.3, { opacity: 0.6 }); cs.position.set(7.05, 0.004, 0.45); g.add(cs);
    // insegna al neon sulla parete destra
    const neonTex = neonTexture(['Create something', 'they’ll talk about.'], COLORS.red, { font: '300 118px Gatega' });
    const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(1.3) });
    const neon = mk(new THREE.PlaneGeometry(2.5, 0.75), neonMat, { pos: [7.86, 2.95, -1.6], rot: [0, -Math.PI / 2, 0], parent: g, cast: false, receive: false });
    // giradischi su mobiletto (musica dello studio: rock e house)
    const rp = new THREE.Group();
    mk(roundedBox(0.9, 0.62, 0.5, 0.02), M.oak, { pos: [0, 0.31, 0], parent: rp });
    mk(roundedBox(0.5, 0.08, 0.4, 0.015), M.black, { pos: [0, 0.66, 0], parent: rp });
    const vinyl = mk(cyl(0.15, 0.15, 0.006, 40), M.black, { pos: [-0.04, 0.705, 0], parent: rp });
    mk(cyl(0.05, 0.05, 0.007, 24), new THREE.MeshStandardMaterial({ color: COLORS.red, roughness: 0.5 }), { pos: [0, 0.001, 0], parent: vinyl, cast: false });
    for (let i = 0; i < 6; i++) mk(roundedBox(0.012, 0.3, 0.3, 0.004), i % 2 ? M.red : M.white, { pos: [-0.36 + i * 0.03, 0.18, 0], parent: rp, cast: false });
    rp.position.set(7.3, 0, 2.75); rp.rotation.y = -Math.PI / 2 - 0.4;
    g.add(rp);
    const proxy = mk(box(1.6, 2.4, 1.6), M.proxy, { pos: [7.05, 1.2, 0.45], parent: g, cast: false, receive: false });
    const fwd = new THREE.Vector3(Math.sin(ar.rotation.y), 0, Math.cos(ar.rotation.y));
    zones.lab = { group: g, anchor: new THREE.Vector3(7.05, 2.25, 0.45), proxy, crt, arcade: ar, fwd, buttons: [arPrev, arNext], neon, neonMat, vinyl, picks: [arPrev, arNext, crt] };
  }
  progress(0.92);

  /* ---------- polvere nel fascio di luce ---------- */
  const dustN = Math.round(520 * quality.particles);
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3), ds = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = -7.6 + Math.random() * 7; dp[i * 3 + 1] = 0.2 + Math.random() * 3.6; dp[i * 3 + 2] = -5.2 + Math.random() * 5.5; ds[i] = Math.random(); }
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
        gl_PointSize = min((1.0 + seed * 1.8) * uPx * (10.0 / -mv.z), 4.0 * uPx);
        // più luminose dentro il fascio della finestra
        float beam = smoothstep(4.0, 0.0, abs((p.y - 1.7) + (p.x + 5.0) * 0.38));
        vA = (0.18 + 0.82 * beam) * (0.4 + 0.6 * seed);
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; gl_FragColor = vec4(vec3(1.0, 0.86, 0.72) * a, a); }`,
  });
  const dust = new THREE.Points(dg, dustMat);
  dust.frustumCulled = false;
  root.add(dust);

  /* ---------- marcatori a terra delle aree (visibili dalla vista d'insieme) ---------- */
  const markTex = canvasTex(256, 256, (ctx, w) => {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.shadowColor = '#fff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(w / 2, w / 2, w * 0.4, 0, Math.PI * 2); ctx.stroke();
  });
  const markers = {};
  const markAt = { mind: [-6.4, 1.6, 2.3], make: [-5.9, -3.55, 1.5], strategy: [-0.25, -2.55, 3.9], method: [0.5, 2.25, 3.4], work: [6.1, -3.9, 3.2], lab: [7.05, 0.45, 1.8] };
  Object.entries(markAt).forEach(([k, [x, z, s]]) => {
    const m = mk(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: markTex, color: COLORS.paper, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), { pos: [x, k === 'work' ? 0.215 : 0.03, z], rot: [-Math.PI / 2, 0, 0], parent: root, cast: false, receive: false });
    markers[k] = m;
  });
  progress(0.96);

  /* ---------- mood: rosso o blu ---------- */
  const moodColor = new THREE.Color(COLORS.red);
  const moodTarget = new THREE.Color(COLORS.red);
  const setMood = (m) => { moodTarget.set(m === 'blue' ? COLORS.blue : COLORS.red); };

  /* ---------- aggiornamento per frame ---------- */
  const update = (t, dt) => {
    moodColor.lerp(moodTarget, Math.min(1, dt * 3));
    ledMat.color.copy(moodColor).multiplyScalar(2.2);
    glowMat.color.copy(moodColor);
    moodLight.color.copy(moodColor);
    zones.make.ringMat.color.copy(moodColor).multiplyScalar(1.8);
    zones.lab.neonMat.color.copy(moodColor).lerp(new THREE.Color('#ffffff'), 0.55).multiplyScalar(1.4);
    dustMat.uniforms.uTime.value = t;
    dustMat.uniforms.uPx.value = renderer.getPixelRatio();
    zones.lab.vinyl.rotation.y = t * 3.5;
    // respiro e piccoli gesti dei due personaggi
    const rm = zones.mind.person.userData.rig, rg = zones.strategy.person.userData.rig;
    rm.head.rotation.set(0.12 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.33) * 0.12, 0);
    rm.armL.el.rotation.x = -1.0 + Math.sin(t * 13) * 0.03; rm.armR.el.rotation.x = -1.0 + Math.sin(t * 11 + 1) * 0.03;
    rm.torso.scale.y = 1 + Math.sin(t * 1.6) * 0.008;
    rg.head.rotation.set(Math.sin(t * 0.5) * 0.04, 0.35 + Math.sin(t * 0.27) * 0.18, 0);
    rg.torso.scale.y = 1 + Math.sin(t * 1.3 + 1) * 0.008;
  };

  progress(1);
  return { root, zones, markers, update, setMood, moodColor, lights: { sun, spot, deskLight, globeLight, moodLight, hemi }, M, envMap };
}
