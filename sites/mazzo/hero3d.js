// MAZZO — il mazzo vero della hero: una sola tela Three.js con dieci carte a spessore.
// Questo modulo disegna e basta: geometria, materiali, luci, texture delle facce, picking e proiezione.
// Tutta la logica (caricamento, distribuzione, ruota, trascinamento, lancio) sta in main.js.
// Unità del mondo = pixel CSS sul piano z = 0, origine al centro della tela, y verso l'alto.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TW = 512, TH = 717;                         // texture delle facce, proporzione 1:1.4
const CW = 1, CH = 1.4, CR = 0.08;                // carta unitaria: si scala con la misura della ruota
const DEPTH = 0.007, BEV = 0.0045;                // spessore esagerato quanto basta per vederlo (circa 4 px su 240)
export const HALF = DEPTH / 2 + BEV;              // mezza grossezza della carta, in unità carta

function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// facce: forma piena con UV normalizzate 0..1 sulla carta
function faceGeometry() {
  const g = new THREE.ShapeGeometry(roundedShape(CW, CH, CR), 10);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / CW + 0.5, pos.getY(i) / CH + 0.5);
  return g;
}

/* ---------------------------------------------------------------- texture disegnate su canvas 2D */
const SUITS = {
  tri: (c) => c.fill(new Path2D('M5 1 9.5 9h-9z')),
  dot: (c) => { c.beginPath(); c.arc(5, 5, 4.2, 0, Math.PI * 2); c.fill(); },
  sq: (c) => c.fillRect(1, 1, 8, 8),
  plus: (c) => c.fill(new Path2D('M3.5.8h3v2.7h2.7v3H6.5v2.7h-3V6.5H.8v-3h2.7z')),
};
function rr(c, x, y, w, h, rx, ry = rx) {
  c.beginPath();
  c.moveTo(x + rx, y); c.lineTo(x + w - rx, y); c.ellipse(x + w - rx, y + ry, rx, ry, 0, -Math.PI / 2, 0);
  c.lineTo(x + w, y + h - ry); c.ellipse(x + w - rx, y + h - ry, rx, ry, 0, 0, Math.PI / 2);
  c.lineTo(x + rx, y + h); c.ellipse(x + rx, y + h - ry, rx, ry, 0, Math.PI / 2, Math.PI);
  c.lineTo(x, y + ry); c.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
  c.closePath();
}
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const svgImg = (markup) => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  markup.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" `)));

function drawIndex(c, p, font) {
  const q = TW / 100;                             // 1cqw
  const one = (x, y) => {
    c.save(); c.translate(x, y);
    c.fillStyle = p.fg; c.font = `900 ${8.5 * q}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText(p.r, 0, 0);
    c.translate(-3 * q, 10.5 * q); c.scale(0.6 * q, 0.6 * q);
    SUITS[p.s](c);
    c.restore();
  };
  c.font = `900 ${8.5 * q}px ${font}`;
  const cx = 6.5 * q + Math.max(c.measureText(p.r).width, 6 * q) / 2;
  one(cx, 6 * q);
  c.save(); c.translate(TW, TH); c.rotate(Math.PI); one(cx, 6 * q); c.restore();
}

async function faceCanvas(p, art, font) {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const c = cv.getContext('2d');
  c.fillStyle = p.bg; c.fillRect(0, 0, TW, TH);
  if (p.img) {
    const im = await loadImg(`media/${p.img}.webp`);
    if (im) { const s = Math.max(TW / im.width, TH / im.height); c.drawImage(im, (TW - im.width * s) / 2, (TH - im.height * s) / 2, im.width * s, im.height * s); }
  } else if (p.art === 'num') {
    c.save(); c.translate(TW / 2, TH / 2); c.transform(1, 0, -Math.tan(10 * Math.PI / 180), 1, 0, 0);
    c.fillStyle = p.fg; c.font = `900 ${TW * 0.5}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('24', 0, -TW * 0.07);
    c.fillStyle = '#f5140c'; c.beginPath(); c.arc(0, TW * 0.24, TW * 0.055, 0, Math.PI * 2); c.fill();
    c.restore();
  } else if (art) {
    const im = await svgImg(art);
    if (im) c.drawImage(im, 0, 0, TW, TH);
  }
  drawIndex(c, p, font);
  return cv;
}

function backCanvas() {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const c = cv.getContext('2d');
  c.fillStyle = '#0c0c0c'; c.fillRect(0, 0, TW, TH);
  const tile = TW * 0.111, ox = (TW / 2) % tile - tile / 2, oy = (TH / 2) % tile - tile / 2;
  c.fillStyle = 'rgba(247,247,244,.5)';
  for (let y = oy - tile; y < TH + tile; y += tile) for (let x = ox - tile; x < TW + tile; x += tile) {
    const k = tile / 10; c.beginPath();
    c.moveTo(x + 5 * k, y + 2.4 * k); c.lineTo(x + 7.6 * k, y + 5 * k); c.lineTo(x + 5 * k, y + 7.6 * k); c.lineTo(x + 2.4 * k, y + 5 * k); c.fill();
  }
  const ix = TW * 0.055, iy = TH * 0.055;
  c.strokeStyle = 'rgba(247,247,244,.6)'; c.lineWidth = 2.4;
  rr(c, ix, iy, TW - ix * 2, TH - iy * 2, (TW - ix * 2) * 0.07, (TH - iy * 2) * 0.05); c.stroke();
  const ex = TW * 0.33, ey = TH * 0.36, ew = TW * 0.34, eh = TH * 0.28;
  rr(c, ex, ey, ew, eh, ew * 0.16, eh * 0.14);
  c.fillStyle = '#0c0c0c'; c.fill(); c.strokeStyle = '#f7f7f4'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#f5140c'; c.beginPath(); c.arc(ex + ew / 2, ey + eh / 2, Math.hypot(ew, eh) / 2 * 0.31, 0, Math.PI * 2); c.fill();
  return cv;
}

/* ---------------------------------------------------------------- scena */
export function createHero3D(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;     // tiene i colori pieni del sito (ACES spegne il rosso)
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 10, 8000);

  // luce principale da sinistra in alto, davanti: ombre morbide in basso a destra, come quelle piatte del sito
  const sun = new THREE.DirectionalLight(0xffffff, 1.15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  // la luce del puntatore: fa scorrere il riflesso sulla vernice lucida delle carte
  const lamp = new THREE.PointLight(0xffffff, 0, 0, 0);
  scene.add(lamp);

  // piano invisibile che raccoglie le ombre, poco dietro la ruota
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.2 }));
  catcher.receiveShadow = true;
  scene.add(catcher);

  const fGeo = faceGeometry();
  const bodyGeo = new THREE.ExtrudeGeometry(roundedShape(CW - BEV * 2, CH - BEV * 2, CR - BEV), {
    depth: DEPTH, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 3, curveSegments: 10,
  });
  bodyGeo.translate(0, 0, -DEPTH / 2);
  bodyGeo.computeVertexNormals();
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: 0xf1efe8, roughness: 0.5, sheen: 0.4, sheenRoughness: 0.6 });
  const backTex = new THREE.CanvasTexture(backCanvas());
  backTex.colorSpace = THREE.SRGBColorSpace; backTex.anisotropy = maxAniso;
  // vernice da carta da gioco: base satinata e una mano di trasparente lucido sopra
  const paint = { roughness: 0.46, clearcoat: 0.8, clearcoatRoughness: 0.24, envMapIntensity: 0.55 };
  const backMat = new THREE.MeshPhysicalMaterial({ map: backTex, ...paint });

  const cards = [];
  const root = new THREE.Group();
  scene.add(root);
  function addCard(i) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, edgeMat);
    body.castShadow = true; body.receiveShadow = true;
    const front = new THREE.Mesh(fGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, ...paint }));
    front.position.z = HALF + 0.0006; front.receiveShadow = true;
    const back = new THREE.Mesh(fGeo, backMat);
    back.rotation.y = Math.PI; back.position.z = -HALF - 0.0006; back.receiveShadow = true;
    g.add(body, front, back);
    g.rotation.order = 'XYZ';
    body.userData.i = i;
    root.add(g);
    cards.push({ g, body, front });
  }

  // texture delle facce: una carta per volta, così il contatore può seguirle
  async function buildFace(i, p, art, font) {
    const tex = new THREE.CanvasTexture(await faceCanvas(p, art, font));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const m = cards[i].front.material; m.map = tex; m.needsUpdate = true;
    renderer.initTexture(tex);
  }

  const S = { w: 1, h: 1, dist: 1 };
  function resize(w, h, dpr) {
    S.w = w; S.h = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    S.dist = (h / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, S.dist);
    camera.near = S.dist * 0.05; camera.far = S.dist * 3;
    camera.updateProjectionMatrix();
    const L = Math.max(w, h) * 0.75;
    sun.position.set(-0.34, 0.58, 1).multiplyScalar(S.dist);
    sun.target.position.set(0, 0, 0);
    Object.assign(sun.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: S.dist * 0.3, far: S.dist * 2 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 1.2;
    catcher.scale.set(w * 1.6, h * 1.6, 1);
  }
  function setCatcherZ(z) { catcher.position.z = z; }

  // posa di una carta: posizione in px, rotazioni in radianti, misura in px (larghezza)
  function setPose(i, x, y, z, rx, ry, rz, w) {
    const g = cards[i].g;
    g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(w);
  }
  function setVisible(i, v) { cards[i].g.visible = v; }
  function setLamp(x, y, z, k) { lamp.position.set(x, y, z); lamp.intensity = k; }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), bodies = () => cards.map((c) => c.body);
  // carta sotto il punto (coordinate della tela): indice e punto locale (-.5..+.5 in larghezza)
  function pick(px, py) {
    ndc.set(px / S.w * 2 - 1, -(py / S.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(bodies().filter((b) => b.parent.visible), false)[0];
    if (!hit) return null;
    const local = hit.object.parent.worldToLocal(hit.point.clone());
    return { i: hit.object.userData.i, u: local.x / CW, v: local.y / CH };
  }
  // proiezione sullo schermo (coordinate della tela) del centro di una carta e della sua altezza apparente
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  function project(i) {
    const g = cards[i].g; g.updateMatrixWorld(true);
    v1.set(0, 0, 0).applyMatrix4(g.matrixWorld).project(camera);
    v2.set(0, CH / 2, 0).applyMatrix4(g.matrixWorld).project(camera);
    const x = (v1.x + 1) / 2 * S.w, y = (1 - v1.y) / 2 * S.h, x2 = (v2.x + 1) / 2 * S.w, y2 = (1 - v2.y) / 2 * S.h;
    return { x, y, h: Math.hypot(x2 - x, y2 - y) * 2, a: Math.atan2(x2 - x, y - y2) * 57.2958 };
  }
  // da coordinate della tela a punto sul piano z
  function toWorld(px, py, z = 0) {
    const k = (S.dist - z) / S.dist;
    return { x: (px - S.w / 2) * k, y: (S.h / 2 - py) * k };
  }
  const render = () => renderer.render(scene, camera);
  return { cards, addCard, buildFace, resize, setPose, setVisible, setLamp, setCatcherZ, pick, project, toWorld, render, renderer, backCanvas };
}
