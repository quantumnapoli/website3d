// Occhialini (con exploded view), cuffia in silicone e pull buoy: prototipi procedurali dimostrativi.
// Le componenti seguono la struttura reale di questi prodotti (lente, montatura, guarnizione, ponte nasale, cinghia).
import * as THREE from 'three';
import { patchDissolve } from '../shaders/common.js';
import { logoImage, printTexture } from './textures.js';

const TAU = Math.PI * 2;

function ribbonLoop(curve, width, seg) {
  const pos = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPointAt(t, P); curve.getTangentAt(t, T);
    N.set(P.x, 0, P.z + 0.55).normalize();
    B.crossVectors(T, N).normalize().multiplyScalar(width / 2);
    pos.push(P.x + B.x, P.y + B.y, P.z + B.z, P.x - B.x, P.y - B.y, P.z - B.z);
    if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function lensMaterial(kind, color) {
  if (kind === 'clear') return new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.75), roughness: 0.02, transmission: 1, thickness: 0.06, ior: 1.49, envMapIntensity: 1.4, specularIntensity: 1 });
  if (kind === 'smoke') return new THREE.MeshPhysicalMaterial({ color: 0x1d232b, roughness: 0.04, transmission: 0.75, thickness: 0.06, ior: 1.49, attenuationColor: new THREE.Color(0x10151b), attenuationDistance: 0.2, envMapIntensity: 1.5 });
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.06, metalness: 1, iridescence: 0.85, iridescenceIOR: 1.35, iridescenceThicknessRange: [220, 520], envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.02 });
}

export function buildGoggles(opts = {}) {
  const group = new THREE.Group();
  const dissolves = [];
  const parts = { lens: [], frame: [], gasket: [], bridge: null, strap: null, clip: [] };
  const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x1d7be0, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const gasketMat = new THREE.MeshPhysicalMaterial({ color: 0x0d1014, roughness: 0.65, sheen: 0.4, sheenColor: new THREE.Color(0x334455) });
  const strapMat = new THREE.MeshPhysicalMaterial({ color: 0x111418, roughness: 0.55, side: THREE.DoubleSide });
  let lensMat = lensMaterial('mirror', 0x1d7be0);
  [frameMat, gasketMat, strapMat].forEach((m) => dissolves.push(patchDissolve(m, { edge: 0x35D9FF })));

  const R = 0.6, TH = 0.62, sx = 1.3, sy = 0.78;
  const lensGeo = new THREE.SphereGeometry(R, 64, 24, 0, TAU, 0, TH);
  lensGeo.rotateX(Math.PI / 2); lensGeo.translate(0, 0, -R * Math.cos(TH)); lensGeo.scale(sx, sy, 0.9);
  const ringR = R * Math.sin(TH);
  const frameGeo = new THREE.TorusGeometry(ringR, 0.032, 14, 96); frameGeo.scale(sx, sy, 1);
  const gasketGeo = new THREE.TorusGeometry(ringR * 0.96, 0.062, 18, 96); gasketGeo.scale(sx, sy, 0.75);

  const eyes = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Group();
    eye.position.x = side * (ringR * sx + 0.06);
    eye.rotation.y = side * 0.16;
    const lens = new THREE.Mesh(lensGeo, lensMat);
    const frame = new THREE.Mesh(frameGeo, frameMat);
    const gasket = new THREE.Mesh(gasketGeo, gasketMat); gasket.position.z = -0.075;
    eye.add(lens, frame, gasket);
    parts.lens.push(lens); parts.frame.push(frame); parts.gasket.push(gasket);
    // aggancio della cinghia sul lato esterno
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.06), frameMat);
    clip.position.set(side * (ringR * sx + 0.02), 0, -0.02);
    eye.add(clip); parts.clip.push(clip);
    group.add(eye); eyes.push(eye);
  });
  const bridgeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.11, 0.03, 0), new THREE.Vector3(0, 0.08, 0.03), new THREE.Vector3(0.11, 0.03, 0)]);
  parts.bridge = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 24, 0.024, 10), frameMat);
  group.add(parts.bridge);

  // cinghia doppia: due anelli dietro la testa
  const strap = new THREE.Group();
  const xEdge = ringR * sx * 2 + 0.1;
  [0.055, -0.055].forEach((yy) => {
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = Math.PI * (i / 64);
      pts.push(new THREE.Vector3(Math.cos(a) * xEdge, yy, -Math.sin(a) * 0.95 - 0.02));
    }
    strap.add(new THREE.Mesh(ribbonLoop(new THREE.CatmullRomCurve3(pts), 0.06, 96), strapMat));
  });
  parts.strap = strap; group.add(strap);

  const base = new Map();
  group.traverse((o) => base.set(o, o.position.clone()));
  let explode = 0;
  function setExplode(v) {
    explode = v;
    eyes.forEach((eye, i) => {
      const side = i ? 1 : -1;
      eye.position.x = base.get(eye).x + side * 0.22 * v;
      parts.lens[i].position.z = 0.42 * v;
      parts.frame[i].position.z = 0.16 * v;
      parts.gasket[i].position.z = -0.075 - 0.3 * v;
      parts.clip[i].position.x = base.get(parts.clip[i]).x + side * 0.2 * v;
    });
    parts.bridge.position.y = 0.32 * v;
    strap.position.z = -0.55 * v;
    strap.scale.setScalar(1 + 0.08 * v);
  }

  function setVariant({ color = '#1d7be0', texture = 'mirror' } = {}) {
    frameMat.color.set(color);
    gasketMat.color.set(new THREE.Color(color).lerp(new THREE.Color(0x0b0d10), 0.85));
    strapMat.color.set(new THREE.Color(color).lerp(new THREE.Color(0x0b0d10), 0.7));
    lensMat.dispose();
    lensMat = lensMaterial(texture, color);
    parts.lens.forEach((l) => { l.material = lensMat; });
  }
  setVariant(opts);

  const anchors = {
    lens: { pos: new THREE.Vector3(-ringR * sx - 0.06, 0.05, 0.12), normal: new THREE.Vector3(0, 0, 1) },
    gasket: { pos: new THREE.Vector3(ringR * sx * 2 + 0.05, -0.12, -0.08), normal: new THREE.Vector3(1, 0, 0.2).normalize() },
    strap: { pos: new THREE.Vector3(-xEdge * 0.85, 0.06, -0.5), normal: new THREE.Vector3(-1, 0, 0) },
  };
  return {
    group, anchors, setVariant, setExplode, get explode() { return explode; },
    setDissolve(v) { dissolves.forEach((u) => { u.uDissolve.value = v; }); parts.lens.forEach((l) => { l.visible = v < 0.55; }); },
    setDissolveEdge(c) { dissolves.forEach((u) => u.uEdge.value.set(c)); },
  };
}

/** Texture della cuffia con logo sui due lati (proporzioni del logo compensate sulla mappatura sferica). */
async function capTexture(color, texture) {
  const base = printTexture(texture === 'geo' ? 'geo' : 'solid', color, 'rgba(255,255,255,0.18)', { w: 2048, h: 1024 });
  const c = base.image;
  const ctx = c.getContext('2d');
  const im = await logoImage();
  if (im) {
    const light = new THREE.Color(color).getHSL({}).l > 0.6;
    const tmp = document.createElement('canvas'); tmp.width = im.width; tmp.height = im.height;
    const tctx = tmp.getContext('2d'); tctx.drawImage(im, 0, 0);
    tctx.globalCompositeOperation = 'source-in'; tctx.fillStyle = light ? '#0B1120' : '#F4F7FA'; tctx.fillRect(0, 0, tmp.width, tmp.height);
    const w = 300, h = w / 1.97, y = 0.66 * c.height - h / 2;
    ctx.drawImage(tmp, c.width * 0.5 - w / 2, y, w, h);
    ctx.drawImage(tmp, -w / 2, y, w, h); ctx.drawImage(tmp, c.width - w / 2, y, w, h);
  }
  base.needsUpdate = true;
  return base;
}

export function buildCap(opts = {}) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.62, 128, 64, 0, TAU, 0, Math.PI * 0.56);
  geo.scale(0.92, 0.86, 1.08);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.25, sheen: 0.25, side: THREE.DoubleSide });
  const d = patchDissolve(mat, { edge: 0x35D9FF });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -0.18;
  group.add(mesh);
  // bordo arrotolato
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62 * Math.sin(Math.PI * 0.56), 0.012, 8, 128), mat);
  rim.rotation.x = Math.PI / 2; rim.scale.set(0.92, 1.08, 1); rim.position.y = -0.18 + 0.62 * Math.cos(Math.PI * 0.56) * 0.86;
  group.add(rim);
  let token = 0;
  async function setVariant({ color = '#101317', texture = 'solid' } = {}) {
    const my = ++token;
    mat.color.set(0xffffff);
    const tex = await capTexture(color, texture);
    if (my !== token) { tex.dispose(); return; }
    if (mat.map) mat.map.dispose();
    mat.map = tex; mat.needsUpdate = true;
  }
  setVariant(opts);
  const anchors = { logo: { pos: new THREE.Vector3(0.55, 0.02, 0.05), normal: new THREE.Vector3(1, 0, 0) } };
  return { group, anchors, setVariant, setDissolve(v) { d.uDissolve.value = v; }, setDissolveEdge(c) { d.uEdge.value.set(c); } };
}

export function buildPullBuoy(opts = {}) {
  const group = new THREE.Group();
  const lobeShape = new THREE.Shape();
  lobeShape.absellipse(0, 0, 0.58, 0.27, 0, TAU, false, 0);
  const ext = { depth: 0.36, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 8, curveSegments: 64 };
  const lobeGeo = new THREE.ExtrudeGeometry(lobeShape, ext); lobeGeo.center();
  const mA = new THREE.MeshPhysicalMaterial({ color: 0x1b2a48, roughness: 0.82, sheen: 0.3 });
  const mB = new THREE.MeshPhysicalMaterial({ color: 0xF36B10, roughness: 0.82, sheen: 0.3 });
  const mW = new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: 0.9 });
  const ds = [mA, mB, mW].map((m) => patchDissolve(m, { edge: 0x35D9FF }));
  const top = new THREE.Mesh(lobeGeo, mA); top.position.y = 0.3;
  const bot = new THREE.Mesh(lobeGeo, mB); bot.position.y = -0.3;
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.4, 4, 4, 4), mW);
  group.add(top, bot, waist);
  group.rotation.set(0.2, -0.5, 0.15);
  // colori reali a due toni (NERO/ROSA, NERO/ARANCIO, NERO/GIALLO): il primo sul lobo alto, il secondo su quello basso
  function setVariant({ color = '#1b2a48', accent = '#F36B10' } = {}) { mA.color.set(color); mB.color.set(accent); }
  setVariant(opts);
  const anchors = { body: { pos: new THREE.Vector3(0.45, 0.32, 0.25), normal: new THREE.Vector3(0.6, 0.2, 0.8).normalize() } };
  return { group, anchors, setVariant, setDissolve(v) { ds.forEach((u) => { u.uDissolve.value = v; }); }, setDissolveEdge(c) { ds.forEach((u) => u.uEdge.value.set(c)); } };
}
