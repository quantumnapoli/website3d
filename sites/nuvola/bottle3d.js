// NUVOLA — la bottiglia in 3D vero, costruita in codice (nessun file modello).
// Corpo: solido di rotazione dal profilo misurato sulla foto di riferimento (media/b0.webp, 480×1238).
// Tappo: secondo solido di rotazione con righe verticali. Etichetta: maschera disegnata su canvas
// (nuvola davanti, tre gocce dietro), colorata nello shader così ogni gusto ha i suoi colori.
// Materiale a toni piatti (toon a tre gradini): deve sembrare parte della grafica, non un render.
import * as THREE from 'three';

const PX = 1 / 1225;                                   // la bottiglia è alta 1
const yb = (ypx) => (1235 - ypx) * PX - 0.5;           // da pixel della foto a quota (-0.5 fondo, +0.5 cima)
const R_MAX = 236 * PX;
export const MOUTH_Y = yb(24);

function bodyGeometry(seg) {
  const smooth = [[0, 1235], [120, 1234], [190, 1228], [222, 1208], [234, 1180], [236, 1140], [236, 900], [236, 600], [235, 520], [229, 460],
    [215, 410], [196, 365], [170, 318], [146, 275], [130, 240], [122, 205], [121, 182]];
  const pts = new THREE.SplineCurve(smooth.map(([r, y]) => new THREE.Vector2(r * PX, yb(y)))).getPoints(46);
  pts.forEach((p) => { p.x = Math.max(0, Math.min(R_MAX, p.x)); });
  // collare e collo: spigoli vivi, niente curva
  [[128, 174], [136, 166], [136, 152], [128, 143], [119, 138], [118, 100], [118, 24], [112, 20], [104, 22], [104, 36]]
    .forEach(([r, y]) => pts.push(new THREE.Vector2(r * PX, yb(y))));
  const g = new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2);   // u = 0.5 guarda la camera
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, pos.getY(i) + 0.5);   // v lineare in altezza: l'etichetta non si deforma
  return g;
}

const CAP_Y0 = yb(130), CAP_Y1 = yb(8), CAP_C = (CAP_Y0 + CAP_Y1) / 2;
function capGeometry(seg) {
  const pts = [[108, 130], [134, 130], [137, 124], [137, 32], [134, 20], [124, 11], [100, 8], [0, 8]].map(([r, y]) => new THREE.Vector2(r * PX, yb(y) - CAP_C));
  const g = new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + CAP_C - CAP_Y0) / (CAP_Y1 - CAP_Y0));
  return g;
}

/** Maschera dell'etichetta: rosso = nuvola (davanti), verde = tre gocce (dietro). Nessuna scritta, nessun marchio. */
function labelTexture() {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  const circ = Math.PI * 2 * R_MAX, wpx = (w) => (w / circ) * S, vy = (v) => (1 - v) * S;
  const cloud = new Path2D('M22 60a19 19 0 0 1-2-38A26 26 0 0 1 70 16a22 22 0 0 1 4 44Z');
  const cw = wpx(0.345), ch = 0.2 * S;
  x.save(); x.translate(S / 2 - cw / 2, vy(0.482) - ch / 2); x.scale(cw / 96, ch / 60); x.fillStyle = '#f00'; x.fill(cloud); x.restore();
  const drop = new Path2D('M20 0C24 14 40 24 40 37a20 19 0 0 1-40 0C0 24 16 14 20 0Z');
  const dw = wpx(0.07), dh = 0.094 * S;
  x.fillStyle = '#0f0';
  for (const [u, v] of [[0, 0.56], [-0.05, 0.44], [0.05, 0.44]]) {
    for (const wrap of [0, 1]) { x.save(); x.translate((u + wrap) * S - dw / 2, vy(v) - dh / 2); x.scale(dw / 40, dh / 56); x.fill(drop); x.restore(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** Righe del tappo: grigi che moltiplicano il colore del materiale. */
function capTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 64);
  x.fillStyle = '#d3d3d3';
  for (let i = 0; i < 32; i++) x.fillRect(i * 16, 64 * 0.2, 7, 64 * 0.68);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export const VARIANTS = [
  { name: 'Avena', body: '#e3c59c', cap: '#ffd21f', label: '#ffffff', accent: '#ffd21f', milk: '#fff7e6' },
  { name: 'Mandorla', body: '#c98a4b', cap: '#0a1466', label: '#fff7e6', accent: '#0a1466', milk: '#fff7e6' },
  { name: 'Tostata', body: '#ffd21f', cap: '#fff7e6', label: '#ffffff', accent: '#0a1466', milk: '#fff7e6' },
  { name: 'Barista', body: '#fff7e6', cap: '#1b3bff', label: '#1b3bff', accent: '#ffd21f', milk: '#ffffff' },
];

export function createStage(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const FOV = 28, CAM_Z = 10;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.set(0, 0, CAM_Z);
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * 0.78));
  const sun = new THREE.DirectionalLight(0xffffff, Math.PI * 0.22);
  sun.position.set(-4, 5, 7);
  scene.add(sun);

  const seg = mobile ? 48 : 64;
  const gBody = bodyGeometry(seg), gCap = capGeometry(seg), gMouth = new THREE.CircleGeometry(104 * PX, 28).rotateX(-Math.PI / 2);
  const tLabel = labelTexture(), tCap = capTexture();
  const grad = new THREE.DataTexture(new Uint8Array([0, 150, 255]), 3, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;

  const bottles = VARIANTS.map((v) => {
    const uLabel = { value: new THREE.Color(v.label) }, uAccent = { value: new THREE.Color(v.accent) };
    const mBody = new THREE.MeshToonMaterial({ color: v.body, gradientMap: grad, map: tLabel });
    mBody.onBeforeCompile = (sh) => {
      sh.uniforms.uLabel = uLabel; sh.uniforms.uAccent = uAccent;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uLabel;\nuniform vec3 uAccent;')
        .replace('#include <map_fragment>', '#ifdef USE_MAP\n vec4 lt = texture2D( map, vMapUv );\n diffuseColor.rgb = mix( mix( diffuseColor.rgb, uLabel, lt.r ), uAccent, lt.g );\n#endif');
    };
    const mCap = new THREE.MeshToonMaterial({ color: v.cap, gradientMap: grad, map: tCap });
    const group = new THREE.Group();
    group.rotation.order = 'ZXY';                       // prima gira su sé stessa (Y), poi si inclina (X), poi rolla (Z)
    const body = new THREE.Mesh(gBody, mBody);
    const mouth = new THREE.Mesh(gMouth, new THREE.MeshBasicMaterial({ color: v.milk }));
    mouth.position.y = yb(34);
    const cap = new THREE.Mesh(gCap, mCap);
    cap.position.y = CAP_C;
    group.add(body, mouth, cap);
    group.visible = false;
    scene.add(group);
    return { group, cap, v };
  });

  const st = { renderer, scene, camera, bottles, W: 1, H: 1, upp: 1, visH: 1, CAM_Z, tan: Math.tan((FOV * Math.PI) / 360) };
  st.resize = () => {
    const W = window.innerWidth, H = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    st.W = W; st.H = H; st.visH = 2 * CAM_Z * st.tan; st.upp = st.visH / H;
  };
  st.resize();

  const D2R = Math.PI / 180;
  /** Posa in coordinate di schermo: centro e altezza in px, angoli in gradi (roll orario come in CSS). */
  st.place = (b, o) => {
    const g = b.group, s = o.h * st.upp * (o.scale || 1);
    g.visible = true;
    g.position.set((o.cx - st.W / 2) * st.upp, -(o.cy - st.H / 2) * st.upp, o.z || 0);
    g.scale.set(s, s * (o.squash || 1), s);
    g.rotation.set((o.pitch || 0) * D2R, (o.spin || 0) * D2R, -(o.roll || 0) * D2R);
    // tappo: c da 0 (avvitato) a 1 (volato via)
    const c = o.cap || 0;
    b.cap.visible = c < 0.995;
    b.cap.position.set(c * c * 0.55, CAP_C + c * 0.9, c * 0.7);
    b.cap.rotation.set(c * 2.6, c * 9, -c * 1.9);
  };
  const v3 = new THREE.Vector3();
  /** Punto locale della bottiglia proiettato sullo schermo (px). */
  st.project = (b, x, y, z) => {
    b.group.updateMatrixWorld();
    v3.set(x, y, z).applyMatrix4(b.group.matrixWorld).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * st.W, y: (-v3.y * 0.5 + 0.5) * st.H };
  };
  st.render = () => renderer.render(scene, camera);
  st.clear = () => renderer.clear();
  st.warm = () => { bottles.forEach((b) => { b.group.visible = true; }); renderer.compile(scene, camera); bottles.forEach((b) => { b.group.visible = false; }); };
  return st;
}
