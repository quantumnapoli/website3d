// Tuffo — quattro lattine che galleggiano, si tuffano e cambiano gusto.
// Scena: lattina procedurale (Three.js) con etichette Nano Banana 3, acqua vista "ad acquario":
// pelo dell'acqua in prospettiva con riflesso planare, e sotto la linea del vetro la parte
// sommersa rifratta. Tre passate: riflesso (lattina specchiata), sott'acqua (lattina tagliata), scena.
// Il tempo della scena (simT) guida anche GSAP: con __tuffo.fixed(1/30) ogni fotogramma avanza
// di un passo fisso, così i test catturano la stessa sequenza anche con rendering lento.
import { THREE, gsap, isMobile, reducedMotion, webglAvailable, noWebGLFallback } from './_shared/engine/core.js';

const FLAVORS = [
  { key: 'arancia', num: '01', name: 'Arancia amara', amp: '& rosmarino', ghost: 'Arancia', bot: "Arancia amara · Rosmarino · Fiori d'arancio", fizzW: 'Vivaci', fizz: 0.62,
    desc: 'Scorza amara, rosmarino appena colto e tante bollicine. Amara il giusto, fresca fino in fondo.',
    bg: '#fdf0dc', bg2: '#f7d6a8', ink: '#3a1a06', ink2: '#6b3a14', accent: '#e8730c', water: '#f2920f', deep: '#a8410a', slices: ['orange', 'orange', 'orange', 'orange', 'orange'] },
  { key: 'mirtillo', num: '02', name: 'Mirtillo', amp: '& limone', ghost: 'Mirtillo', bot: 'Mirtillo · Limone · Fiori di limone', fizzW: 'Elettriche', fizz: 0.8,
    desc: 'Mirtilli scuri e una spremuta di limone. Il viola diventa elettrico quando lo agiti.',
    bg: '#eeedff', bg2: '#d6d2ff', ink: '#1a1650', ink2: '#3d3790', accent: '#4a3bd0', water: '#5c4de2', deep: '#1f167f', slices: ['lemon', 'lemon', 'berry', 'lemon', 'berry'] },
  { key: 'cetriolo', num: '03', name: 'Cetriolo', amp: '& menta', ghost: 'Cetriolo', bot: 'Cetriolo · Menta · Fiore di cetriolo', fizzW: 'Fini', fizz: 0.42,
    desc: 'Cetriolo croccante e menta fresca. Verde, pulita, da bere ghiacciata.',
    bg: '#ecf7f0', bg2: '#cce9d8', ink: '#0f3324', ink2: '#255a43', accent: '#1f8f5a', water: '#3caf7c', deep: '#0f6043', slices: ['cucumber', 'cucumber', 'cucumber', 'cucumber', 'cucumber'] },
  { key: 'lampone', num: '04', name: 'Lampone', amp: '& rosa', ghost: 'Lampone', bot: 'Lampone · Rosa damascena · Petali', fizzW: 'Brillanti', fizz: 0.7,
    desc: 'Lamponi maturi e petali di rosa. Rosa acceso, profumata, con un finale asciutto.',
    bg: '#fdedf2', bg2: '#f6cddb', ink: '#3d0b1c', ink2: '#7a2343', accent: '#d42a62', water: '#e2416f', deep: '#86123c', slices: ['petal', 'petal', 'petal', 'petal', 'petal'] },
];

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
if (!webglAvailable()) { noWebGLFallback(); document.documentElement.classList.add('is-loaded'); throw new Error('WebGL non disponibile'); }

// ---------- caricamento ----------
let loaded = 0; const toLoad = 9;
const tick = () => { loaded++; $('#loadbar').style.width = Math.round((loaded / toLoad) * 100) + '%'; };
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { tick(); res(i); }; i.onerror = rej; i.src = src; });

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
const LOOK = new THREE.Vector3(0, 0.55, 0);
const W0 = 0;                 // livello dell'acqua a riposo
const Z_FRONT = 2.4;          // bordo del "vetro" frontale
const CAN_R = 0.5, CAN_H = 1.71, CM = 0.855;
const REST = W0 + 0.42;       // centro della lattina a riposo: un quarto sott'acqua

// ---------- ambiente: softbox + rimbalzo colorato dall'acqua ----------
function makeEnv(r, f) {
  const env = new THREE.Scene();
  const bg = new THREE.Color(f ? f.bg : '#f4efe6');
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: bg.clone().lerp(new THREE.Color('#2a2c33'), 0.72), side: THREE.BackSide })));
  const panel = (w, h, pos, rot, col, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); env.add(m);
  };
  panel(16, 7, [0, 12, 2], [Math.PI / 2, 0, 0], '#ffffff', 5);         // softbox alto
  panel(2.2, 16, [-11, 3, 4], [0, Math.PI / 2, 0], '#ffffff', 6);
  panel(1.2, 16, [-6, 3, 10], [0, Math.PI * 0.8, 0], '#ffffff', 5);        // strisce laterali: le righe chiare sul metallo
  panel(3, 16, [11, 3, -2], [0, -Math.PI / 2, 0], '#ffffff', 3);
  panel(22, 3, [0, 1, 14], [0, Math.PI, 0], '#ffffff', 1.6);           // fronte
  panel(40, 40, [0, -3, 0], [-Math.PI / 2, 0, 0], f ? f.water : '#bbbbbb', 1.4); // acqua sotto: tinge il metallo
  const pm = new THREE.PMREMGenerator(r);
  const tex = pm.fromScene(env, 0.025).texture; pm.dispose();
  return tex;
}
const envs = FLAVORS.map((f) => makeEnv(renderer, f));
scene.environment = envs[0];
const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-3, 5, 6); key.layers.enableAll(); scene.add(key);
const sunDir = new THREE.Vector3(-0.35, 0.8, 0.5).normalize();

// ---------- condensa: mappa delle normali procedurale (gocce e scie) ----------
function dropletNormalMap(W = 1024, H = 512, n = 1400) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const dot = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (let i = 0; i < n; i++) { const r = 1 + Math.pow(Math.random(), 3) * 9; const x = Math.random() * W, y = Math.random() * H; dot(x, y, r); if (x < r) dot(x + W, y, r); if (x > W - r) dot(x - W, y, r); }
  for (let i = 0; i < 26; i++) { // scie di gocce che scendono
    const x = Math.random() * W, y0 = Math.random() * H * 0.6, len = 40 + Math.random() * 160, w = 2 + Math.random() * 3;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.8)');
    g.fillStyle = gr; g.fillRect(x - w / 2, y0, w, len); dot(x, y0 + len, w * 1.8);
  }
  const src = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4), S = 3.2;
  const h = (x, y) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * S, dy = (h(x, y + 1) - h(x, y - 1)) * S;
    const l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    out[i] = (-dx / l * 0.5 + 0.5) * 255; out[i + 1] = (dy / l * 0.5 + 0.5) * 255; out[i + 2] = (1 / l * 0.5 + 0.5) * 255; out[i + 3] = 255;
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  return t;
}
const dropN = dropletNormalMap();
dropN.repeat.set(2, 1.4);

// ---------- etichette: illustrazione Nano Banana + marchio ----------
const LABEL_W = 2048, LABEL_H = Math.round(LABEL_W / ((2 * Math.PI * CAN_R) / 1.28));
function composeLabel(img, f) {
  const c = document.createElement('canvas'); c.width = LABEL_W; c.height = LABEL_H;
  const g = c.getContext('2d');
  // colore di fondo preso dall'immagine (angolo), poi l'illustrazione più piccola e più in basso
  const p = document.createElement('canvas').getContext('2d'); p.canvas.width = p.canvas.height = 4; p.drawImage(img, 4, 4, 40, 40, 0, 0, 4, 4);
  const d = p.getImageData(1, 1, 1, 1).data; g.fillStyle = `rgb(${d[0]},${d[1]},${d[2]})`; g.fillRect(0, 0, LABEL_W, LABEL_H);
  const ih = LABEL_H * 0.9, iw = ih * (img.width / img.height);
  g.drawImage(img, (LABEL_W - iw) / 2, LABEL_H * 0.11, iw, ih);
  // fasce stampate
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 10, LABEL_W, 4); g.fillRect(0, LABEL_H - 14, LABEL_W, 4);
  // marchio sul fronte
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 18; g.shadowOffsetY = 4;
  g.fillStyle = '#fff'; g.font = `800 ${Math.round(LABEL_H * 0.2)}px Fraunces, Georgia, serif`;
  g.fillText('tuffo', LABEL_W / 2, LABEL_H * 0.235);
  g.shadowBlur = 8; g.font = `500 ${Math.round(LABEL_H * 0.036)}px "IBM Plex Mono", monospace`;
  const sub = (f.name + ' ' + f.amp).toUpperCase().split('').join(String.fromCharCode(8202));
  g.fillText(sub, LABEL_W / 2, LABEL_H * 0.93);
  // retro (avvolto sul bordo sinistro/destro del canvas)
  g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = 'rgba(255,255,255,.92)';
  for (const x of [0, LABEL_W]) {
    g.font = `800 ${Math.round(LABEL_H * 0.13)}px Fraunces, Georgia, serif`; g.fillText('tuffo.', x, LABEL_H * 0.42);
    g.font = `500 ${Math.round(LABEL_H * 0.032)}px "IBM Plex Mono", monospace`;
    g.fillText('SODA BOTANICA FRIZZANTE', x, LABEL_H * 0.52); g.fillText('330 ML · N° ' + f.num, x, LABEL_H * 0.58);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping; t.offset.x = 0.5; // centro del disegno sul fronte (u = 0 guarda la camera)
  return t;
}

// ---------- lattina ----------
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 96);
const geoBottom = lathe([[0, 0.05], [0.22, 0.045], [0.33, 0.012], [0.365, 0.0], [0.4, 0.008], [0.44, 0.04], [0.475, 0.085], [0.495, 0.125], [0.5, 0.14]]);
const geoNeck = lathe([[0.5, 1.42], [0.498, 1.47], [0.486, 1.52], [0.462, 1.575], [0.438, 1.625], [0.427, 1.655], [0.428, 1.68], [0.436, 1.695], [0.437, 1.708], [0.428, 1.714], [0.418, 1.708], [0.413, 1.69], [0.409, 1.672], [0.398, 1.664], [0.388, 1.671], [0.384, 1.676], [0, 1.676]]);
const geoBody = new THREE.CylinderGeometry(CAN_R, CAN_R, 1.28, 96, 1, true);
const tabShape = new THREE.Shape();
tabShape.absellipse(0, 0, 0.16, 0.085, 0, Math.PI * 2, false, 0);
const tabHole = new THREE.Path(); tabHole.absellipse(0.06, 0, 0.055, 0.04, 0, Math.PI * 2, true, 0); tabShape.holes.push(tabHole);
const geoTab = new THREE.ExtrudeGeometry(tabShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 2, curveSegments: 32 });
geoTab.rotateX(-Math.PI / 2);
const geoRivet = new THREE.CylinderGeometry(0.022, 0.026, 0.014, 24);
const geoScore = new THREE.TorusGeometry(0.11, 0.004, 6, 48, Math.PI * 1.4);
geoScore.rotateX(Math.PI / 2);

const clipBelow = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); // tiene y <= W

function makeCan(layer, clip) {
  const root = new THREE.Group();
  const inner = new THREE.Group(); inner.position.y = -CM; root.add(inner);
  const cp = clip ? [clipBelow] : null;
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.2, normalMap: dropN, normalScale: new THREE.Vector2(0.35, 0.35), clippingPlanes: cp });
  const body = new THREE.MeshPhysicalMaterial({ metalness: 0.42, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, clearcoatNormalMap: dropN, clearcoatNormalScale: new THREE.Vector2(1.1, 1.1), normalMap: dropN, normalScale: new THREE.Vector2(0.45, 0.45), clippingPlanes: cp });
  const tabM = new THREE.MeshPhysicalMaterial({ color: 0xc9cfd6, metalness: 1, roughness: 0.28, clippingPlanes: cp });
  const bottom = new THREE.Mesh(geoBottom, metal), top = new THREE.Group();
  const neck = new THREE.Mesh(geoNeck, metal); top.add(neck);
  const tab = new THREE.Group();
  const tabMesh = new THREE.Mesh(geoTab, tabM); tabMesh.position.set(0.07, 0, 0); tab.add(tabMesh);
  const rivet = new THREE.Mesh(geoRivet, tabM); rivet.position.set(0, -0.002, 0); tab.add(rivet);
  tab.position.set(0, 1.686, 0); tab.rotation.y = Math.PI / 2;
  const score = new THREE.Mesh(geoScore, tabM); score.position.set(0, 1.679, -0.18); score.rotation.y = Math.PI * 0.8; top.add(score);
  const bodyMesh = new THREE.Mesh(geoBody, body); bodyMesh.position.y = 0.78;
  inner.add(bottom, bodyMesh, top, tab);
  root.traverse((o) => o.layers.set(layer));
  return { root, inner, body, bodyMesh, metal, parts: { bottom, top, tab }, mats: [metal, body, tabM] };
}
const canMain = makeCan(0, false);   // scena
const canUW = makeCan(1, true);      // sott'acqua (solo la parte sommersa)
const canMir = makeCan(2, true);     // riflesso (specchiata, sotto il pelo)
scene.add(canMain.root, canUW.root, canMir.root);
const cans = [canMain, canUW, canMir];

// ---------- anatomia: etichetta che si srotola, corpo nudo in alluminio, pezzi separati ----------
// Solo sulla lattina della scena. L'etichetta è un foglio di SHEET_N colonne ricalcolato a ogni fotogramma:
// la parte ancora avvolta sta sul cilindro, quella staccata prosegue dritta sulla tangente (come un nastro
// che si svolge), poi il foglio si appiattisce davanti alla camera e mostra tutta l'illustrazione.
const SHEET_N = 160, RS = 0.503, SHEET_L = 2 * Math.PI * RS, LY0 = 0.14, LY1 = 1.42, LYM = (LY0 + LY1) / 2;
const sheetGeo = new THREE.BufferGeometry();
{
  const pos = new Float32Array((SHEET_N + 1) * 2 * 3), uv = new Float32Array((SHEET_N + 1) * 2 * 2), idx = [];
  for (let i = 0; i <= SHEET_N; i++) {
    uv.set([i / SHEET_N, 1], i * 4); uv.set([i / SHEET_N, 0], i * 4 + 2);
    if (i < SHEET_N) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
  }
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sheetGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  sheetGeo.setIndex(idx);
}
const sheetMat = new THREE.MeshPhysicalMaterial({ metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
const sheet = new THREE.Mesh(sheetGeo, sheetMat); sheet.frustumCulled = false; sheet.visible = false; scene.add(sheet);
let labelsFlat = [], sheetFlavor = -1;

// corpo nudo: esterno spazzolato, interno più scuro, bordi con spessore
const bareMat = new THREE.MeshPhysicalMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.26, clearcoat: 0.3, clearcoatRoughness: 0.3 });
const innerMat = new THREE.MeshStandardMaterial({ color: 0x8b9199, metalness: 0.9, roughness: 0.45, side: THREE.BackSide });
const bare = new THREE.Group(); bare.visible = false;
{
  const out = new THREE.Mesh(new THREE.CylinderGeometry(CAN_R, CAN_R, LY1 - LY0, 96, 1, true), bareMat);
  const inn = new THREE.Mesh(new THREE.CylinderGeometry(CAN_R - 0.012, CAN_R - 0.012, LY1 - LY0, 96, 1, true), innerMat);
  out.position.y = inn.position.y = LYM;
  const rimG = new THREE.TorusGeometry(CAN_R - 0.006, 0.008, 8, 96); rimG.rotateX(Math.PI / 2);
  const r0 = new THREE.Mesh(rimG, bareMat), r1 = new THREE.Mesh(rimG, bareMat); r0.position.y = LY0; r1.position.y = LY1;
  bare.add(out, inn, r0, r1);
}
canMain.inner.add(bare);
// pezzi pieni: il coperchio ha un fondo, il fondo bombato un bordo spesso; si vede l'interno in metallo
canMain.metal.side = THREE.DoubleSide;
{
  const lidG = new THREE.CircleGeometry(CAN_R, 96); lidG.rotateX(Math.PI / 2);
  const lid = new THREE.Mesh(lidG, innerMat.clone()); lid.material.side = THREE.FrontSide; lid.position.y = LY1 + 0.001;
  const rimG = new THREE.TorusGeometry(CAN_R - 0.004, 0.01, 8, 96); rimG.rotateX(Math.PI / 2);
  const rt = new THREE.Mesh(rimG, canMain.metal); rt.position.y = LY1; canMain.parts.top.add(lid, rt);
  const rb = new THREE.Mesh(rimG, canMain.metal); rb.position.y = LY0; canMain.parts.bottom.add(rb);
}
const sv = new THREE.Vector3();
// p: quanto è svolta (0..1); q: quanto è appiattita davanti alla camera; away: spostamento d'uscita
function updateSheet(p, q, disp, away) {
  if (labels.length && sheetFlavor !== state.cur) { sheetFlavor = state.cur; sheetMat.map = labelsFlat[state.cur]; sheetMat.needsUpdate = true; }
  canMain.inner.updateMatrixWorld(true);
  const m = canMain.inner.matrixWorld, pos = sheetGeo.attributes.position.array;
  const sp = 1 - p, thp = Math.PI + 2 * Math.PI * sp;
  const px = RS * Math.sin(thp), pz = RS * Math.cos(thp), tx = Math.cos(thp), tz = -Math.sin(thp);
  for (let i = 0; i <= SHEET_N; i++) {
    const s = i / SHEET_N;
    let x, z;
    if (s <= sp) { const th = Math.PI + 2 * Math.PI * s; x = RS * Math.sin(th); z = RS * Math.cos(th); }
    else {
      const d = (s - sp) * SHEET_L, lift = Math.min(0.35, d * d * 0.03) * (1 - q); // il lembo staccato si alza un po'
      x = px + tx * d + Math.sin(thp) * lift; z = pz + tz * d + Math.cos(thp) * lift;
    }
    for (let r = 0; r < 2; r++) {
      const y = r ? LY0 : LY1;
      sv.set(x, y, z).applyMatrix4(m);
      // posa piatta: centrata in disp, leggermente ondulata
      const fx = disp.x + (s - 0.5) * SHEET_L * disp.k, fy = disp.y + (y - LYM) * disp.k, fz = disp.z + Math.sin(s * Math.PI) * 0.12 * disp.k;
      const k = i * 6 + r * 3, arc = Math.sin(q * Math.PI) * 0.35;
      pos[k] = sv.x + (fx - sv.x) * q + away.x;
      pos[k + 1] = sv.y + (fy - sv.y) * q + away.y;
      pos[k + 2] = sv.z + (fz - sv.z) * q + arc + away.z;
    }
  }
  sheetGeo.attributes.position.needsUpdate = true;
  sheetGeo.computeVertexNormals();
}

// ---------- render target ----------
const rtOpts = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace };
const reflRT = new THREE.WebGLRenderTarget(4, 4, rtOpts);
const uwRT = new THREE.WebGLRenderTarget(4, 4, rtOpts);

// ---------- pelo dell'acqua (piano in prospettiva) ----------
const GLSL_NOISE = /* glsl */`
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;
const surfU = {
  uTime: { value: 0 }, uW: { value: W0 }, uCol: { value: new THREE.Color(FLAVORS[0].water) }, uDeep: { value: new THREE.Color(FLAVORS[0].deep) },
  uSky: { value: new THREE.Color(FLAVORS[0].bg2) }, uRefl: { value: reflRT.texture }, uRes: { value: new THREE.Vector2(1, 1) },
  uRip: { value: [new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0)] },
  uCan: { value: new THREE.Vector4(0, 0, 0.012, 0) }, uSun: { value: sunDir },
};
const WAVES = /* glsl */`
  uniform float uTime; uniform vec4 uRip[4]; uniform vec4 uCan;
  float hgt(vec2 p){
    float t=uTime;
    float h=.022*sin(.9*p.x+1.1*t)+.016*sin(1.3*p.y-.9*t+.4*p.x)+.009*sin(2.7*p.x+2.1*p.y+1.7*t)+.005*sin(5.1*p.x-3.3*p.y+2.9*t)+.003*sin(9.*p.x+7.*p.y-4.*t);
    vec2 d=p-uCan.xy; float r=length(d);
    h+=uCan.z*sin(r*12.-t*3.2)*exp(-(r-.5)*1.3)*smoothstep(.42,.62,r);
    for(int i=0;i<4;i++){ vec4 R=uRip[i]; float age=t-R.z; if(age<0.||age>5.) continue;
      float rr=length(p-R.xy); float fr=age*1.7; float e=exp(-pow((rr-fr)*2.,2.))*exp(-age*.75);
      h+=R.w*e*sin((rr-fr)*11.); }
    return h; }`;
const surfMat = new THREE.ShaderMaterial({
  uniforms: surfU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: /* glsl */`
    varying vec3 vW; uniform vec3 uCol,uDeep,uSky,uSun; uniform sampler2D uRefl; uniform vec2 uRes;
    ${WAVES}
    void main(){
      vec2 p=vW.xz; float e=.015; float h0=hgt(p);
      vec3 N=normalize(vec3(-(hgt(p+vec2(e,0.))-h0)/e,1.,-(hgt(p+vec2(0.,e))-h0)/e));
      vec3 V=normalize(cameraPosition-vW); float NdV=max(dot(N,V),0.);
      float F=clamp(.04+.96*pow(1.-NdV,5.),0.,1.);
      F=clamp(F*1.25+.12,0.,1.);
      vec2 suv=gl_FragCoord.xy/uRes;
      vec4 refl=texture2D(uRefl,suv+vec2(N.x*.06,N.z*.09));
      float dist=length(vW.xz-cameraPosition.xz);
      vec3 sky=mix(uSky*1.08,uSky,smoothstep(0.,20.,dist));
      vec3 rc=mix(sky,refl.rgb,refl.a);
      vec3 body=mix(uCol*1.12,uDeep,.18);
      vec3 col=mix(body,rc,F);
      // luce che passa e scintille
      vec3 H=normalize(uSun+V);
      col+=vec3(1.)*pow(max(dot(N,H),0.),320.)*2.4;
      col+=vec3(1.)*smoothstep(.55,.9,noise(p*9.+uTime*.6))*smoothstep(.986,1.,dot(N,H))*.6;
      float a=mix(.74,.97,F);
      a*=1.-smoothstep(12.,34.,dist);
      col=mix(col,uSky,smoothstep(6.,30.,dist)*.85);
      gl_FragColor=vec4(col,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
surfMat.fragmentShader = GLSL_NOISE + surfMat.fragmentShader;
const surface = new THREE.Mesh(new THREE.PlaneGeometry(80, 40, 1, 1), surfMat);
surface.rotation.x = -Math.PI / 2; surface.position.set(0, W0, Z_FRONT - 20); surface.renderOrder = 2;
scene.add(surface);

// ---------- vetro frontale: sott'acqua a schermo ----------
const frontU = {
  uTime: { value: 0 }, uL1: { value: -0.2 }, uL2: { value: -0.4 }, uUW: { value: uwRT.texture }, uAspect: { value: 1 },
  uCol: { value: new THREE.Color(FLAVORS[0].water) }, uDeep: { value: new THREE.Color(FLAVORS[0].deep) }, uOn: { value: 1 },
};
const frontMat = new THREE.ShaderMaterial({
  uniforms: frontU, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: GLSL_NOISE + /* glsl */`
    varying vec2 vUv; uniform float uTime,uL1,uL2,uAspect,uOn; uniform sampler2D uUW; uniform vec3 uCol,uDeep;
    float bubbles(vec2 p, float sp, float dens){
      p.y-=uTime*sp; vec2 id=floor(p); vec2 f=fract(p)-.5;
      float hs=hash(id); if(hs<dens) return 0.;
      vec2 o=vec2(hash(id+3.1)-.5,hash(id+7.7)-.5)*.6; o.x+=sin(uTime*2.+hs*20.)*.08;
      float r=.05+.12*hash(id+1.3); float d=length(f-o);
      float ring=smoothstep(r,r-.025,d)-smoothstep(r-.03,r-.06,d);
      float hi=smoothstep(r*.45,0.,length(f-o-vec2(-.35,.35)*r));
      return ring*.55+hi*.7; }
    void main(){
      if(uOn<.5) discard;
      vec2 ndc=vUv*2.-1.; float x=ndc.x*uAspect;
      float edge=uL2+.006*sin(x*5.+uTime*1.3)+.004*sin(x*11.-uTime*1.9)+.002*sin(x*23.+uTime*3.);
      float d=ndc.y-edge;
      float men=exp(-abs(d)*140.);
      if(d>0.){ if(men<.02) discard; gl_FragColor=vec4(vec3(1.),men*.6);
        #include <colorspace_fragment>
        return; }
      float depth=clamp(-d/max(1.+edge,.2),0.,1.);
      // rifrazione: il vetro ingrandisce e abbassa la parte sommersa
      float k=.66; float ys=uL1-(-d)*k;
      vec2 wob=vec2(sin(ndc.y*26.+uTime*2.1)*.0035+sin(ndc.y*8.-uTime*.9)*.005+sin(x*3.+uTime)*.002,0.);
      vec4 uw=texture2D(uUW,vec2(vUv.x+wob.x,ys*.5+.5));
      vec3 water=mix(uCol*1.08,uDeep,smoothstep(0.,1.,depth*1.15));
      float rays=pow(max(0.,sin(x*2.6+ndc.y*1.3+sin(uTime*.35)*.7)*sin(x*6.1-ndc.y*.7+uTime*.27)),3.);
      water+=vec3(1.)*rays*.09*(1.-depth);
      float c=noise(vec2(x*4.,ndc.y*9.)+uTime*vec2(.15,.35))*noise(vec2(x*9.-uTime*.3,ndc.y*15.));
      water+=vec3(1.,1.,.94)*smoothstep(.18,.55,c)*.35*(1.-smoothstep(0.,.45,depth));
      vec3 tint=mix(vec3(1.),uCol*1.4,.38);
      vec3 col=mix(water,uw.rgb*tint,clamp(uw.a,0.,1.)*(1.-depth*.55)*.88);
      col+=vec3(1.)*(bubbles(vec2(x*10.,ndc.y*10.),.9,.86)+bubbles(vec2(x*18.+4.,ndc.y*18.),1.6,.8)*.7)*(.5+.5*(1.-depth));
      col=mix(col,vec3(1.),men*.75);
      col=mix(col,col*1.18,exp(d*24.)*.5);   // fascia chiara appena sotto la superficie
      gl_FragColor=vec4(col,.97);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const front = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), frontMat);
front.frustumCulled = false; front.renderOrder = 5; scene.add(front);

// ---------- liquido che sale a schermo intero (cambio gusto) ----------
const wipeU = { uTop: { value: -3 }, uBot: { value: -3 }, uTime: { value: 0 }, uAspect: { value: 1 }, uCol: { value: new THREE.Color(FLAVORS[0].water) }, uDeep: { value: new THREE.Color(FLAVORS[0].deep) } };
const wipeMat = new THREE.ShaderMaterial({
  uniforms: wipeU, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: GLSL_NOISE + /* glsl */`
    varying vec2 vUv; uniform float uTop,uBot,uTime,uAspect; uniform vec3 uCol,uDeep;
    void main(){
      vec2 ndc=vUv*2.-1.; float x=ndc.x*uAspect;
      float wt=uTop+.035*sin(x*3.+uTime*4.)+.02*sin(x*7.3-uTime*5.)+.012*sin(x*15.+uTime*7.);
      float wb=uBot+.035*sin(x*3.4-uTime*4.)+.02*sin(x*8.1+uTime*5.);
      if(ndc.y>wt||ndc.y<wb) discard;
      float dt=wt-ndc.y;
      vec3 col=mix(uCol*1.12,uDeep,smoothstep(0.,1.8,dt));
      float c=noise(vec2(x*4.,ndc.y*8.)+uTime*.6)*noise(vec2(x*8.,ndc.y*14.)-uTime*.4);
      col+=smoothstep(.3,.7,c)*.06;
      col=mix(col,vec3(1.),exp(-dt*70.)*.8);
      col=mix(col,col*.85,exp(-(ndc.y-wb)*40.)*.6);
      vec2 g=vec2(x*12.,ndc.y*12.-uTime*3.); vec2 id=floor(g); vec2 f=fract(g)-.5; float hs=hash(id);
      if(hs>.82){ float r=.06+.1*hash(id+2.); float d=length(f-vec2(hash(id+5.)-.5,0.)*.5); col+=(smoothstep(r,r-.03,d)-smoothstep(r-.03,r-.06,d))*.5; }
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const wipe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), wipeMat);
wipe.frustumCulled = false; wipe.renderOrder = 20; scene.add(wipe);

// ---------- fette e petali ----------
const sliceTex = {};
const sliceGeo = new THREE.PlaneGeometry(0.62, 0.62);
const berryGeo = new THREE.SphereGeometry(0.075, 24, 16);
const berryMat = new THREE.MeshPhysicalMaterial({ color: 0x2b2f78, roughness: 0.42, clearcoat: 0.3, sheen: 1, sheenColor: new THREE.Color(0x9aa6e6), sheenRoughness: 0.6 });
function makePiece(kind, layer = 0) {
  if (kind === 'berry') { const m = new THREE.Mesh(berryGeo, berryMat); m.layers.set(layer); return m; }
  const mat = new THREE.MeshStandardMaterial({ map: sliceTex[kind], transparent: true, alphaTest: 0.35, roughness: 0.35, side: THREE.DoubleSide });
  const m = new THREE.Mesh(sliceGeo, mat); if (kind === 'petal') m.scale.setScalar(0.62); m.layers.set(layer);
  return m;
}
// galleggianti sul pelo dell'acqua e pezzi sommersi
const FLOAT_SLOTS = [[-3.3, -0.8], [-2.2, 1.25], [2.5, 1.0], [3.6, -1.5], [-0.95, 1.95]];
const SINK_SLOTS = [[-1.6, -0.55, 0.6], [1.45, -0.9, 0.2], [2.4, -0.4, -0.6], [-2.6, -1.05, -0.2]];
let floaters = [], sinkers = [], wipeFruit = [];

function buildPieces(fi) {
  for (const p of [...floaters, ...sinkers]) scene.remove(p.mesh);
  const f = FLAVORS[fi];
  floaters = FLOAT_SLOTS.map(([x, z], i) => { const mesh = makePiece(f.slices[i % f.slices.length], 0); scene.add(mesh); return { mesh, x, z, ph: i * 1.9, tilt: (i % 2 ? 0.18 : -0.12) }; });
  sinkers = SINK_SLOTS.map(([x, y, z], i) => { const mesh = makePiece(f.slices[(i + 2) % f.slices.length], 1); scene.add(mesh); return { mesh, x, y, z, ph: i * 2.3 }; });
}
function buildWipeFruit(fi) {
  for (const p of wipeFruit) scene.remove(p.mesh);
  const f = FLAVORS[fi];
  wipeFruit = Array.from({ length: isMobile ? 5 : 8 }, (_, i) => {
    const mesh = makePiece(f.slices[i % f.slices.length], 0);
    mesh.material = mesh.material.clone ? mesh.material.clone() : mesh.material;
    mesh.material.depthTest = false; mesh.renderOrder = 21; mesh.visible = false; scene.add(mesh);
    mesh.scale.multiplyScalar(1.5);
    return { mesh, x: (i / 7 - 0.5) * 6.5 + (Math.random() - 0.5) * 0.6, y0: 3.4 + Math.random() * 1.6, d: Math.random() * 0.35, sx: (Math.random() - 0.5) * 6, sy: (Math.random() - 0.5) * 5, z: 2.2 + Math.random() };
  });
}

// ---------- schizzi ----------
class Burst {
  constructor(n) {
    this.n = n; this.t0 = -99; this.o = new THREE.Vector3(); this.p = 1;
    this.d = Array.from({ length: n }, (_, i) => {
      const ring = i < n * 0.45; // corona attorno alla lattina + getto
      const a = Math.random() * Math.PI * 2;
      const sp = ring ? 1.6 + Math.random() * 2.2 : 2.5 + Math.random() * Math.random() * 6;
      return ring
        ? { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.7, vy: 2.2 + Math.random() * 2.6, ox: Math.cos(a) * 0.48, oz: Math.sin(a) * 0.48, s: 0.5 + Math.random() * 1.1, dl: Math.random() * 0.08 }
        : { vx: (Math.random() - 0.5) * sp * 0.9, vz: (Math.random() - 0.5) * 2, vy: sp, ox: (Math.random() - 0.5) * 0.6, oz: (Math.random() - 0.5) * 0.4, s: 0.35 + Math.random() * Math.random() * 1.6, dl: Math.random() * 0.15 };
    });
    this.pos = new Float32Array(n * 3); this.al = new Float32Array(n); this.sz = new Float32Array(n);
    this.d.forEach((d, i) => { this.sz[i] = d.s; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aA', new THREE.BufferAttribute(this.al, 1));
    g.setAttribute('aS', new THREE.BufferAttribute(this.sz, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uColor: { value: new THREE.Color() }, uScale: { value: 1 } },
      vertexShader: 'attribute float aA; attribute float aS; varying float vA; uniform float uScale; void main(){ vA=aA; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aS*uScale*(60./-mv.z); }',
      fragmentShader: `varying float vA; uniform vec3 uColor; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard;
        float rim=smoothstep(.5,1.,r); float hi=smoothstep(.5,0.,length(p-vec2(-.35,-.4)));
        vec3 c=mix(uColor*1.15,uColor*.7,rim)+hi*.9; gl_FragColor=vec4(c,vA*(1.-smoothstep(.85,1.,r))*.95);
        #include <colorspace_fragment>
      }`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; scene.add(this.pts);
  }
  fire(x, y, z, power, color) { this.t0 = simT; this.o.set(x, y, z); this.p = power; this.mat.uniforms.uColor.value.set(color); }
  update(t) {
    const tt0 = t - this.t0, G = 9.8;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i], tt = tt0 - d.dl;
      if (tt <= 0 || tt > 1.7) { this.al[i] = 0; this.pos[i * 3 + 1] = -99; continue; }
      const P = this.p;
      const y = this.o.y + d.vy * P * tt - 0.5 * G * tt * tt;
      this.pos[i * 3] = this.o.x + d.ox + d.vx * P * tt * 0.6;
      this.pos[i * 3 + 1] = y;
      this.pos[i * 3 + 2] = this.o.z + d.oz + d.vz * P * tt * 0.6;
      this.al[i] = y < W0 - 0.02 ? 0 : Math.min(1, tt * 14) * (1 - smooth(1.1, 1.7, tt));
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.aA.needsUpdate = true;
  }
}
const bursts = [new Burst(isMobile ? 160 : 300), new Burst(isMobile ? 90 : 170)];

// ---------- stato ----------
let simT = 0, fixedDt = 0, frameN = 0;
let ripI = 0;
function ripple(x, z, amp) { surfU.uRip.value[ripI].set(x, z, simT, amp); ripI = (ripI + 1) % 4; }
const state = {
  cur: 0, y: REST, rz: 0, rx: 0, spin: 0, idle: 1, dunk: 0,
  px: 0, py: 0, vx: 0, vy: 0, wf: 0, dragging: false, shake: 0, fizz: FLAVORS[0].fizz,
};
let busy = false, lastUser = -99, lastAuto = 0;
const view = { dist: 7.6, ly: 0.55 };

function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, isMobile ? 1.6 : 2);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if (camera.aspect < 0.9) { view.dist = 7.6 * (1 + (0.9 - camera.aspect) * 1.25); view.ly = 0.35; } else { view.dist = 7.6; view.ly = 0.55; }
  camera.updateProjectionMatrix();
  const bw = Math.floor(w * dpr), bh = Math.floor(h * dpr), s = isMobile ? 0.5 : 0.6;
  reflRT.setSize(Math.max(4, bw * s), Math.max(4, bh * s)); uwRT.setSize(Math.max(4, bw * s), Math.max(4, bh * s));
  surfU.uRes.value.set(bw, bh);
  frontU.uAspect.value = wipeU.uAspect.value = camera.aspect;
  const sc = h * dpr / 900;
  bursts.forEach((b) => { b.mat.uniforms.uScale.value = sc; });
}
addEventListener('resize', resize);

// ---------- interfaccia ----------
const ui = { num: $('#num'), name: $('#name'), amp: $('#amp'), bot: $('#bot'), fizzW: $('#fizzW'), desc: $('#desc'), ghost: $('#ghostw') };
function applyTheme(i) {
  const f = FLAVORS[i], r = document.documentElement.style;
  r.setProperty('--bg', f.bg); r.setProperty('--bg2', f.bg2); r.setProperty('--ink', f.ink); r.setProperty('--ink2', f.ink2); r.setProperty('--accent', f.accent);
  ui.num.textContent = f.num; ui.name.textContent = f.name; ui.amp.textContent = f.amp; ui.bot.textContent = f.bot; ui.fizzW.textContent = f.fizzW; ui.desc.textContent = f.desc; ui.ghost.textContent = f.ghost;
  document.querySelectorAll('.flv').forEach((b, j) => { b.classList.toggle('is-on', j === i); b.setAttribute('aria-pressed', j === i); });
}
function swapFlavor(i) {
  state.cur = i; const f = FLAVORS[i];
  for (const c of cans) c.body.map = labels[i], c.body.needsUpdate = true;
  scene.environment = envs[i];
  surfU.uCol.value.set(f.water); surfU.uDeep.value.set(f.deep); surfU.uSky.value.set(f.bg2);
  frontU.uCol.value.set(f.water); frontU.uDeep.value.set(f.deep);
  buildPieces(i); applyTheme(i);
}

// gauge
const ticksG = $('#ticks');
for (let i = 0; i <= 20; i++) {
  const a = Math.PI - (i / 20) * Math.PI, r1 = i % 5 ? 66 : 60, r2 = 72;
  const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  l.setAttribute('x1', 100 + Math.cos(a) * r1); l.setAttribute('y1', 105 - Math.sin(a) * r1); l.setAttribute('x2', 100 + Math.cos(a) * r2); l.setAttribute('y2', 105 - Math.sin(a) * r2);
  ticksG.append(l);
}
const needle = $('#needle'), gfill = $('#gfill'), fizzN = $('#fizzN');

// ---------- il tuffo (cambio gusto) ----------
let tl = null;
const copySel = ['#name', '#amp', '.kick', '.card', '#desc'];
function dive(i) {
  if (busy || i === state.cur) return;
  busy = true; lastAuto = simT;
  const from = FLAVORS[state.cur], to = FLAVORS[i];
  if (reducedMotion) { swapFlavor(i); busy = false; return; }
  wipeU.uCol.value.set(to.water); wipeU.uDeep.value.set(to.deep);
  buildWipeFruit(i);
  const T_IMP = 0.64;
  tl = gsap.timeline({ onComplete: () => { busy = false; wipeU.uTop.value = wipeU.uBot.value = -3; } });
  tl.to(state, { idle: 0, dunk: 0, duration: 0.25 }, 0)
    .to(state, { spin: Math.PI * 2, duration: 1.0, ease: 'power2.inOut' }, 0)
    .to(state, { y: REST + 1.0, rz: 0.35, rx: -0.1, duration: 0.4, ease: 'power2.out' }, 0)
    .to(state, { y: W0 - 1.6, rz: -0.5, rx: 0.15, duration: 0.42, ease: 'power3.in' }, 0.4)
    .to(copySel, { y: -24, opacity: 0, duration: 0.35, stagger: 0.04, ease: 'power2.in' }, 0.3)
    .to('#ghost span', { y: -30, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.3)
    .call(() => { bursts[0].fire(state.px, W0, 0, 1, from.water); ripple(state.px, 0, 0.09); }, null, T_IMP)
    .fromTo(wipeU.uTop, { value: -1.35 }, { value: 1.4, duration: 0.8, ease: 'power2.inOut' }, 0.68)
    .set(wipeU.uBot, { value: -3 }, 0.68)
    .fromTo(state, { wf: 0 }, { wf: 2.2, duration: 2.2, ease: 'none' }, 0.45)
    .call(() => { swapFlavor(i); state.y = W0 - 1.5; state.rz = 0.5; state.rx = -0.1; state.spin = 0; gsap.set(copySel, { y: 30 }); gsap.set('#ghost span', { y: 40 }); }, null, 1.5)
    .fromTo(wipeU.uBot, { value: -1.35 }, { value: 1.45, duration: 0.85, ease: 'power2.in' }, 1.55)
    .to(state, { y: REST, duration: 1.2, ease: 'back.out(1.7)' }, 1.85)
    .to(state, { rz: 0, rx: 0, duration: 1.5, ease: 'elastic.out(1,.5)' }, 1.85)
    .call(() => { bursts[1].fire(state.px, W0, 0, 0.55, to.water); ripple(state.px, 0, 0.07); }, null, 1.98)
    .to(copySel, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'power3.out' }, 2.0)
    .to('#ghost span', { y: 0, opacity: 1, duration: 1.0, ease: 'power3.out' }, 2.0)
    .to(state, { idle: 1, duration: 0.8 }, 2.9);
}

// immersione spontanea ogni tanto (la lattina "respira" nell'acqua)
function dunk() {
  if (!busy && !state.dragging && !reducedMotion) {
    gsap.timeline()
      .to(state, { dunk: 1, duration: 0.5, ease: 'power2.in' })
      .call(() => ripple(state.px, 0, 0.05))
      .to(state, { dunk: 0, duration: 1.1, ease: 'back.out(2.2)' });
  }
  gsap.delayedCall(5 + Math.random() * 3, dunk);
}

// ---------- afferrare e agitare ----------
const grab = $('#grab'), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndcV = new THREE.Vector2();
let grabOff = { x: 0, y: 0 }, target = { x: 0, y: 0 }, last = { x: 0, y: 0, t: 0 };
function pointerWorld(e) {
  ndcV.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndcV, camera); ray.ray.intersectPlane(plane, hit); return hit;
}
grab.addEventListener('pointerdown', (e) => {
  if (busy || scrollY > 20) return;
  gsap.killTweensOf(state, 'px,py');
  state.dragging = true; lastUser = simT; document.body.classList.add('is-dragging');
  grab.setPointerCapture(e.pointerId);
  const p = pointerWorld(e); grabOff = { x: p.x - state.px, y: p.y - (REST + state.py) };
  target = { x: state.px, y: state.py }; last = { x: state.px, y: state.py, t: simT };
});
grab.addEventListener('pointermove', (e) => {
  if (!state.dragging) return;
  const p = pointerWorld(e);
  target.x = THREE.MathUtils.clamp(p.x - grabOff.x, -3.2, 3.2);
  target.y = THREE.MathUtils.clamp(p.y - grabOff.y - REST, -0.5, 2.4);
});
function release() {
  if (!state.dragging) return;
  state.dragging = false; lastUser = simT; document.body.classList.remove('is-dragging');
  const h = state.py;
  gsap.to(state, { px: 0, duration: 1.6, ease: 'elastic.out(1,.55)' });
  if (h > 0.35) {
    const dur = Math.sqrt(h / 4.9) * 0.9 + 0.1;
    gsap.timeline()
      .to(state, { py: -0.55, duration: dur + 0.1, ease: 'power2.in' })
      .call(() => { bursts[1].fire(state.px, W0, 0, Math.min(1, 0.35 + h * 0.35), FLAVORS[state.cur].water); ripple(state.px, 0, 0.08); }, null, dur * 0.75)
      .to(state, { py: 0, duration: 1.1, ease: 'back.out(2)' });
  } else gsap.to(state, { py: 0, duration: 1.2, ease: 'elastic.out(1,.5)' });
}
grab.addEventListener('pointerup', release); grab.addEventListener('pointercancel', release);
document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if (e.key === 'ArrowRight') { lastUser = simT; dive((state.cur + 1) % 4); }
  if (e.key === 'ArrowLeft') { lastUser = simT; dive((state.cur + 3) % 4); }
});

// ---------- loop ----------
const clock = new THREE.Clock();
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function waveH(x, z, t) { return 0.022 * Math.sin(0.9 * x + 1.1 * t) + 0.016 * Math.sin(1.3 * z - 0.9 * t + 0.4 * x) + 0.009 * Math.sin(2.7 * x + 2.1 * z + 1.7 * t); }
const anatomyEl = $('#anatomy'), caps = [...document.querySelectorAll('.cap')];
const EXP = { top: 0.38, tab: 0.72, bottom: 0.46 };
function setExplode(c, x) {
  c.parts.bottom.position.y = -EXP.bottom * x; c.parts.bottom.rotation.x = -0.75 * x;          // il fondo si inclina verso la camera e mostra la cupola
  c.parts.top.position.y = EXP.top * x; c.parts.top.rotation.x = -0.18 * x;
  c.parts.tab.position.set(0.18 * x, 1.686 + EXP.tab * x, 0); c.parts.tab.rotation.set(-1.05 * x, Math.PI / 2 + 0.5 * x, 0); // la linguetta si gira: rivetto e foro
}
const partEls = [...document.querySelectorAll('.part')];
const PARTS = [ // punto d'aggancio in coordinate della lattina (prima della separazione) e pezzo che lo muove
  { y: 1.70, r: 0.2, move: () => EXP.tab },
  { y: 1.55, r: 0.47, move: () => EXP.top },
  { y: 0.55, r: CAN_R, move: () => 0 },
  { y: 0.06, r: 0.44, move: () => -EXP.bottom },
];
// fasi della sezione (e = 0..1 lungo la sezione fissata)
function anatomyPhase(e) {
  const back = (a, b) => 1 - smooth(a, b, e);
  return {
    turn: smooth(0.02, 0.1, e),                                   // mezzo giro: si vede il retro dell'etichetta
    peel: smooth(0.1, 0.34, e) * back(0.84, 0.96),                // l'etichetta si svolge (e si riavvolge alla fine)
    flat: smooth(0.33, 0.42, e) * back(0.79, 0.85),               // si appiattisce davanti alla camera
    away: smooth(0.47, 0.55, e) * back(0.74, 0.8),               // esce di scena per lasciare spazio ai pezzi
    exp: smooth(0.5, 0.58, e) * back(0.72, 0.8),                  // pezzi separati
    move: smooth(0.42, 0.52, e) * back(0.76, 0.83),                // la lattina si sposta per i pezzi
  };
}

function frame() {
  const realDt = Math.min(clock.getDelta(), 0.05);
  const dt = fixedDt || realDt; simT += dt; frameN++;
  gsap.updateRoot(simT);
  const t = simT;

  // scroll
  const vh = innerHeight, sy = clamp01(scrollY / (vh * 0.95));
  const aTop = anatomyEl.offsetTop, aH = anatomyEl.offsetHeight;
  const e = clamp01((scrollY - aTop) / (aH - vh)), A = anatomyPhase(e), exp = A.exp, wA = smooth(0, 0.03, e), narrow = camera.aspect < 0.9;
  const W = W0 - sy * 6;
  document.documentElement.style.setProperty('--hero', String(1 - clamp01(sy * 2.4)));
  document.documentElement.style.setProperty('--kick', String(smooth(0.02, 0.1, e)));
  document.body.classList.toggle('is-scrolled', sy > 0.12);
  caps.forEach((c) => { const a = +c.dataset.a, b = +c.dataset.b; c.style.opacity = smooth(a, a + 0.06, e) * (1 - smooth(b - 0.06, b, e)); });

  // trascinamento: molla verso il dito, energia di agitazione
  if (state.dragging) {
    const k = 1 - Math.exp(-dt * 16);
    const nx = lerp(state.px, target.x, k), ny = lerp(state.py, target.y, k);
    state.vx = (nx - state.px) / Math.max(dt, 1e-3); state.vy = (ny - state.py) / Math.max(dt, 1e-3);
    state.px = nx; state.py = ny;
    state.shake = Math.min(1.4, state.shake + Math.hypot(state.vx, state.vy) * dt * 0.09);
  } else { state.vx *= 0.9; state.vy *= 0.9; }
  state.shake *= Math.exp(-dt * 0.55);

  // movimento spontaneo: galleggia, oscilla, ruota piano
  const I = state.idle * (state.dragging ? 0 : 1);
  const bob = (0.07 * Math.sin(t * 1.15) + 0.03 * Math.sin(t * 2.3 + 1)) * I - state.dunk * 0.36;
  const rzI = (0.17 * Math.sin(t * 0.72) + 0.05 * Math.sin(t * 1.9 + 0.5)) * I + state.dunk * 0.12;
  const rxI = (0.1 * Math.sin(t * 0.55 + 0.8) + 0.03 * Math.sin(t * 1.7)) * I;
  const yawI = (-0.25 + 0.5 * Math.sin(t * 0.21)) * (0.4 + 0.6 * I);
  const dragTilt = state.dragging ? THREE.MathUtils.clamp(-state.vx * 0.09, -0.7, 0.7) : 0;
  const shakeJit = state.dragging ? Math.sin(t * 40) * Math.min(0.12, state.shake * 0.08) : 0;

  const yRaw = state.y + bob + state.py;
  // impaginazione dell'anatomia: lattina a sinistra mentre l'etichetta si svolge verso destra,
  // poi al centro-destra per i pezzi (desktop); su schermi stretti tutto sta nella parte alta
  const axPeel = narrow ? -0.5 : -0.35, axParts = narrow ? -0.45 : 0.55;
  const ax = lerp(axPeel, axParts, A.move) * wA, ay = (narrow ? 0.35 - 0.55 * A.flat * (1 - A.away) - 0.32 * A.exp : -0.05 - 0.1 * A.exp) * wA;
  const yC = lerp(yRaw, view.ly + (narrow ? 0.25 : 0), sy) + ay;
  const xC = lerp(state.px, 0, sy) + ax;
  const rz = lerp(state.rz + rzI + dragTilt + shakeJit, 0, sy), rx = lerp(state.rx + rxI, 0, sy);
  const yawA = -Math.PI * A.turn + 2 * Math.PI * A.peel + 0.35 * Math.sin(t * 0.4) * A.exp - 0.5 * A.exp;
  const yaw = lerp(yawI + state.spin, yawA, wA);

  canMain.root.position.set(xC, yC, 0); canMain.root.rotation.set(rx, yaw, rz, 'YXZ');
  canUW.root.position.copy(canMain.root.position); canUW.root.rotation.copy(canMain.root.rotation);
  canMir.root.position.set(xC, 2 * W - yC, 0); canMir.root.rotation.set(-rx, yaw, -rz, 'YXZ'); canMir.root.scale.set(1, -1, 1);
  for (const c of cans) setExplode(c, exp);
  clipBelow.constant = W;
  // etichetta e corpo nudo solo dentro la sezione
  const anat = wA > 0 && labelsFlat.length > 0;
  canMain.bodyMesh.visible = !anat; bare.visible = sheet.visible = anat;
  if (anat) {
    const disp = narrow ? { x: 0, y: yC + 1.48, z: 0.2, k: 0.7 } : { x: xC + 2.05, y: yC + 0.1, z: 0.25, k: 0.82 };
    const aw = narrow ? { x: 3.6 * A.away, y: 0.4 * A.away, z: -0.6 * A.away } : { x: 3.2 * A.away, y: 1.6 * A.away, z: -1.2 * A.away };
    updateSheet(A.peel, A.flat, disp, aw);
  }

  // camera: leggera deriva + parallasse
  camera.position.set(Math.sin(t * 0.13) * 0.08, view.ly + 0.07 + Math.sin(t * 0.17) * 0.03, view.dist);
  camera.lookAt(0, view.ly, 0); camera.updateMatrixWorld();
  if (partEls.length) {
    const vis = exp > 0.6 && wA > 0.5;
    PARTS.forEach((q, i) => {
      const el = partEls[i];
      el.style.opacity = String(smooth(0.6, 0.95, exp) * wA);
      if (!vis) return;
      tmp.set(xC + q.r, yC - CM + q.y + q.move() * exp, 0).project(camera);
      el.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px)`;
    });
  }

  // acqua
  surface.position.y = W; surfU.uW.value = W; surfU.uTime.value = t; frontU.uTime.value = t; wipeU.uTime.value = t;
  surfU.uCan.value.set(xC, 0, 0.012 + Math.abs(state.vy) * 0.01 + state.dunk * 0.02, 0);
  tmp.set(xC, W, 0).project(camera); frontU.uL1.value = tmp.y;
  tmp.set(0, W, Z_FRONT).project(camera); frontU.uL2.value = tmp.y;
  frontU.uOn.value = tmp.y > -1.05 ? 1 : 0;

  // galleggianti e pezzi sommersi
  floaters.forEach((p) => {
    p.mesh.position.set(p.x, W + waveH(p.x, p.z, t) + 0.012, p.z);
    p.mesh.rotation.set(-Math.PI / 2 + p.tilt + Math.sin(t * 0.9 + p.ph) * 0.07, 0, t * 0.05 + p.ph, 'XYZ');
  });
  sinkers.forEach((p) => {
    p.mesh.position.set(p.x + Math.sin(t * 0.3 + p.ph) * 0.15, W + p.y + Math.sin(t * 0.5 + p.ph) * 0.06, p.z);
    p.mesh.rotation.set(t * 0.2 + p.ph, t * 0.13, p.ph);
  });
  // frutta che cade nel liquido del cambio gusto
  const wf = state.wf || 0;
  wipeFruit.forEach((p) => {
    const tt = wf - p.d; p.mesh.visible = tt > 0 && wf < 2.15;
    if (!p.mesh.visible) return;
    p.mesh.position.set(p.x, p.y0 - 0.5 * 5.5 * tt * tt + Math.max(0, tt - 0.9) * 2.5, p.z);
    p.mesh.rotation.set(p.sx * tt, p.sy * tt, p.sx * 0.5 * tt);
  });
  bursts.forEach((b) => b.update(t));

  // frizzantezza
  state.fizz = lerp(state.fizz, clamp01(FLAVORS[state.cur].fizz * 0.6 + Math.min(1, state.shake) * 0.5), 1 - Math.exp(-dt * 4));
  needle.style.transform = `rotate(${-90 + state.fizz * 180}deg)`; gfill.style.strokeDashoffset = String(252 * (1 - state.fizz));
  fizzN.textContent = Math.round(state.fizz * 100) + '%';

  // zona di presa sopra la lattina
  if (sy < 0.1 && !busy) {
    tmp.set(xC, yC + CM, 0).project(camera); tmp2.set(xC, yC - CM, 0).project(camera);
    const top = (1 - tmp.y) / 2 * innerHeight, bot = (1 - tmp2.y) / 2 * innerHeight;
    const hgt = Math.max(40, bot - top), wid = hgt * 0.62, cx = (tmp.x + 1) / 2 * innerWidth;
    grab.style.display = 'block'; grab.style.transform = `translate(${cx - wid / 2}px, ${top}px)`; grab.style.width = wid + 'px'; grab.style.height = hgt + 'px';
  } else if (!state.dragging) grab.style.display = 'none';

  // cambio automatico, come uno spot: si ferma se l'utente interagisce
  if (!reducedMotion && !busy && !state.dragging && sy < 0.02 && !document.hidden && t - lastUser > 9 && t - lastAuto > 7.5) dive((state.cur + 1) % 4);

  // passate: riflesso, sott'acqua, scena (sotto le sezioni opache non si disegna nulla)
  if (scrollY < aTop + aH) {
    const waterVis = sy < 0.98;
    if (waterVis) {
      camera.layers.set(2); renderer.setRenderTarget(reflRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
      camera.layers.set(1); renderer.setRenderTarget(uwRT); renderer.clear(); renderer.render(scene, camera);
    }
    surface.visible = front.visible = waterVis;
    camera.layers.set(0); renderer.setRenderTarget(null); renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

// ---------- frigo ----------
const mix = Object.fromEntries(FLAVORS.map((f) => [f.key, 0]));
let thumbs = [];
function buildFridge() {
  const tray = $('#tray'), box = $('#mix');
  const slots = Array.from({ length: 12 }, () => { const d = document.createElement('div'); d.className = 'slot'; tray.append(d); return d; });
  FLAVORS.forEach((f, i) => {
    const row = document.createElement('div'); row.className = 'mix__row';
    row.innerHTML = `<img src="${thumbs[i]}" alt=""><b>${f.name}</b><div class="step"><button data-k="${f.key}" data-d="-1" aria-label="${f.name}: uno in meno">−</button><output id="n-${f.key}">0</output><button data-k="${f.key}" data-d="1" aria-label="${f.name}: uno in più">+</button></div>`;
    box.append(row);
  });
  const total = () => Object.values(mix).reduce((a, b) => a + b, 0);
  const render = () => {
    const order = FLAVORS.flatMap((f, i) => Array(mix[f.key]).fill(i));
    slots.forEach((d, j) => {
      const k = order[j]; const want = k === undefined ? '' : String(k);
      if (d.dataset.k === want) return; d.dataset.k = want;
      d.innerHTML = k === undefined ? '' : `<img src="${thumbs[k]}" alt="">`;
    });
    FLAVORS.forEach((f) => { $('#n-' + f.key).textContent = mix[f.key]; });
    $('#add').disabled = total() !== 12; $('#msg').textContent = total() + ' / 12';
  };
  box.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    const k = b.dataset.k, d = +b.dataset.d;
    if (d > 0 && total() >= 12) return; if (d < 0 && mix[k] <= 0) return;
    mix[k] += d; render();
  });
  $('#rand').addEventListener('click', () => { while (total() < 12) mix[FLAVORS[Math.floor(Math.random() * 4)].key]++; render(); });
  $('#clear').addEventListener('click', () => { for (const k in mix) mix[k] = 0; render(); });
  let packs = 0;
  $('#add').addEventListener('click', () => { packs++; $('#bagN').textContent = packs * 12; $('#msg').textContent = 'Scatola nel frigo. Prototipo: nessun ordine reale.'; for (const k in mix) mix[k] = 0; render(); });
  $('#again').addEventListener('click', () => scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));
  render();
}

// ---------- miniature delle lattine (render 3D una volta) ----------
function renderThumbs() {
  const W = 220, H = 400;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(W, H, false); r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene();
  const env = makeEnv(r, null); s.environment = env;
  const l = new THREE.DirectionalLight(0xffffff, 1.4); l.position.set(-3, 5, 6); s.add(l);
  const c = makeCan(0, false); c.root.rotation.set(0.05, -0.22, -0.06, 'YXZ'); s.add(c.root);
  const cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 50); cam.position.set(0, 0.5, 5.6); cam.lookAt(0, 0.02, 0);
  const out = labels.map((tex) => { c.body.map = tex; c.body.needsUpdate = true; r.render(s, cam); return r.domElement.toDataURL('image/png'); });
  r.dispose(); r.forceContextLoss();
  return out;
}

// ---------- avvio ----------
let labels = [];
(async () => {
  try { await Promise.all([document.fonts.load('800 120px Fraunces'), document.fonts.load('500 30px "IBM Plex Mono"')]); } catch (_) { /* font di riserva */ }
  tick();
  const [labImgs, sliceImgs] = await Promise.all([
    Promise.all(FLAVORS.map((f) => loadImg(`media/label-${f.key}.jpg`))),
    Promise.all(['orange', 'lemon', 'cucumber', 'petal'].map((k) => loadImg(`media/slice-${k}.webp`))),
  ]);
  labels = labImgs.map((img, i) => composeLabel(img, FLAVORS[i]));
  labelsFlat = labels.map((t) => { const c = t.clone(); c.offset.x = 0; c.needsUpdate = true; return c; });
  ['orange', 'lemon', 'cucumber', 'petal'].forEach((k, i) => { const t = new THREE.Texture(sliceImgs[i]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; sliceTex[k] = t; });
  thumbs = renderThumbs();
  const picker = $('#picker');
  FLAVORS.forEach((f, i) => {
    const b = document.createElement('button'); b.className = 'flv'; b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `${f.name} ${f.amp}`);
    b.innerHTML = `<img src="${thumbs[i]}" alt=""><span>${f.ghost}</span>`;
    b.addEventListener('click', () => { lastUser = simT; dive(i); });
    picker.append(b);
  });
  buildFridge();
  gsap.ticker.remove(gsap.updateRoot);
  resize(); swapFlavor(0);
  gsap.delayedCall(4, dunk);
  requestAnimationFrame(frame);
  requestAnimationFrame(() => document.documentElement.classList.add('is-loaded'));
})();

window.__tuffo = { state, FLAVORS, dive, fixed(d) { fixedDt = d; }, get frame() { return frameN; }, get t() { return simT; }, mix };
