// BRINA — bottiglia 3D procedurale e realistica (Three.js r170, solo codice, nessun modello scaricato).
// Vetro: guscio tornito con spessore vero (profilo esterno + interno), diviso dal livello del tè.
//   - sotto il livello: MeshPhysicalMaterial con transmission, ior 1.5, thickness e attenuazione ambra (il tè visto nel vetro);
//   - sopra il livello: vetro sottile trasparente con riflessi e Fresnel, composto sopra la pagina (si vedono i titoli dietro).
// Il livello è un piano di taglio orizzontale nel mondo: si calcola dal volume interno (tabella per inclinazione) e oscilla
// con una molla quando la bottiglia si muove. Bollicine istanziate salgono nel tè; tappo a corona in metallo con 21 pieghe;
// etichetta di carta con spessore, bordi, grana, sole a lamina metallica; condensa con normal map procedurale; brina nel finale.
// Luce: RoomEnvironment + strisce luminose in PMREM, ACES, una direzionale. Ombra morbida sulla pagina e riflesso ambra.
// Lunghezza della bottiglia = 1 unità locale, asse lungo = Y (fondo a -0.5, bocca a +0.4675).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { R, LABEL, BACK, PX, labelSize, drawLabel, drawBack, drawCap, PAPER } from './etichetta.js';

const v2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// profilo esterno (dal centro del fondo alla bocca) e interno (dalla bocca al centro del fondo): un guscio chiuso
export const OUT = [[0, -0.479], [0.045, -0.483], [0.085, -0.493], [0.104, -0.4995], [0.114, -0.4985], [0.1205, -0.493], [0.1235, -0.484],
  [R, -0.47], [R, -0.2], [R, 0.05], [0.1215, 0.088], [0.1115, 0.127], [0.0945, 0.161], [0.0765, 0.193], [0.0625, 0.227], [0.0545, 0.267],
  [0.051, 0.33], [0.0495, 0.376], [0.0502, 0.383], [0.0556, 0.388], [0.0564, 0.396], [0.0508, 0.402], [0.0492, 0.41], [0.0492, 0.428],
  [0.0545, 0.431], [0.0586, 0.437], [0.0591, 0.452], [0.0566, 0.461], [0.0502, 0.4665], [0.043, 0.4675], [0.0372, 0.466]];
const IN = [[0.0345, 0.46], [0.0335, 0.43], [0.035, 0.38], [0.039, 0.3], [0.045, 0.25], [0.056, 0.212], [0.073, 0.18], [0.091, 0.15],
  [0.106, 0.118], [0.1145, 0.085], [0.117, 0.05], [0.117, -0.2], [0.117, -0.462], [0.11, -0.47], [0.08, -0.467], [0.04, -0.462], [0, -0.46]];
const RIN = IN.slice(0, 13).map(([r, y]) => [y, r]).reverse();   // raggio interno per y crescente
function rin(y) {
  if (y <= RIN[0][0]) return RIN[0][1];
  for (let i = 1; i < RIN.length; i++) if (y <= RIN[i][0]) return lerp(RIN[i - 1][1], RIN[i][1], (y - RIN[i - 1][0]) / (RIN[i][0] - RIN[i - 1][0]));
  return RIN[RIN.length - 1][1];
}
const Y0 = -0.46, Y1 = 0.458;

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h, c);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// altezza -> normal map e ruvidità (canale G)
function heightToMaps(hgt, S, strength, roughOf) {
  const nrm = new Uint8Array(S * S * 4), rou = new Uint8Array(S * S * 4);
  const at = (x, y) => hgt[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    nrm[i] = (-dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
    const r = roughOf(at(x, y)); rou[i] = 0; rou[i + 1] = r * 255; rou[i + 2] = 0; rou[i + 3] = 255;
  }
  const mk = (d) => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { normal: mk(nrm), rough: mk(rou) };
}

// condensa: goccioline di misure diverse su un velo opaco
function condensation(S) {
  const h = new Float32Array(S * S);
  const r = rnd(42);
  for (let k = 0; k < S * S / 90; k++) {
    const cx = r() * S, cy = r() * S, big = r() < 0.08;
    const rad = big ? 4 + r() * 7 : 0.8 + r() * 2.6, ry = rad * (big ? 1.25 : 1);
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++) {
      const dx = (x - cx) / rad, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      if (d < 1) { const i = ((y + S) % S) * S + ((x + S) % S); h[i] = Math.max(h[i], Math.sqrt(1 - d) * Math.min(1, rad / 3)); }
    }
  }
  return heightToMaps(h, S, 2.2, (v) => (v > 0.02 ? 0.06 : 0.42));
}

// ghiaccio: superficie fusa e un po' bitorzoluta
function iceBumps(S) {
  const h = new Float32Array(S * S);
  const r = rnd(9);
  for (let k = 0; k < 160; k++) {
    const cx = r() * S, cy = r() * S, rad = 6 + r() * 26, a = (r() - 0.5) * 0.6;
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      const d = ((x - cx) ** 2 + (y - cy) ** 2) / (rad * rad);
      if (d < 1) h[((y + S) % S) * S + ((x + S) % S)] += a * (1 - d) * (1 - d);
    }
  }
  return heightToMaps(h, S, 6, () => 0.5);
}

// brina: puntini e rametti di cristalli (bianco su nero), si ripete
function frostPattern(S) {
  return canvasTex(S, S, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const r = rnd(5);
    // chiazze morbide: la brina prende a macchie, non uniforme
    for (let i = 0; i < 70; i++) {
      const x = r() * S, y = r() * S, rad = 30 + r() * 120, a = 0.25 + r() * 0.35;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
    for (let i = 0; i < S * 6; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineCap = 'round';
    const branch = (x, y, a, len, w, d) => {
      if (d > 4 || len < 3) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.lineWidth = w; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x2 + ox, y2 + oy); g.stroke(); }
      const n = 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) branch(lerp(x, x2, 0.3 + r() * 0.7), lerp(y, y2, 0.3 + r() * 0.7), a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.55, w * 0.7, d + 1);
    };
    for (let i = 0; i < 26; i++) branch(r() * S, r() * S, r() * 6.28, 20 + r() * 50, 2, 0);
  }, { srgb: false, repeat: true });
}

// guscio di carta con spessore: faccia esterna (con texture), poi interna e i quattro bordi
function paperBand({ r0, r1, y0, y1, th0, th1, nx = 72, ny = 2 }) {
  const outer = [], inner = [], uvO = [], idxO = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const th = lerp(th0, th1, i / nx), y = lerp(y0, y1, j / ny);
    outer.push(r1 * Math.sin(th), y, r1 * Math.cos(th));
    inner.push(r0 * Math.sin(th), y, r0 * Math.cos(th));
    uvO.push(j / ny, 1 - i / nx);     // u lungo l'asse (verso il collo), v attorno: in cima al disegno c'è th0
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idxO.push(a, b, c, b, d, c);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(outer, 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute(uvO, 2));
  o.setIndex(idxO); o.computeVertexNormals();
  const p = [], ix = [];
  const push = (x, y, z) => (p.push(x, y, z), p.length / 3 - 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = (ii, jj) => { const k = (jj * (nx + 1) + ii) * 3; return push(inner[k], inner[k + 1], inner[k + 2]); };
    const a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1);
    ix.push(a, c, b, b, c, d);
  }
  const quad = (A, B, C, Dd) => { const a = push(...A), b = push(...B), c = push(...C), d = push(...Dd); ix.push(a, b, c, b, d, c); };
  const P = (r, th, y) => [r * Math.sin(th), y, r * Math.cos(th)];
  for (let i = 0; i < nx; i++) {
    const t0 = lerp(th0, th1, i / nx), t1 = lerp(th0, th1, (i + 1) / nx);
    quad(P(r0, t0, y0), P(r0, t1, y0), P(r1, t0, y0), P(r1, t1, y0));
    quad(P(r1, t0, y1), P(r1, t1, y1), P(r0, t0, y1), P(r0, t1, y1));
  }
  quad(P(r0, th0, y1), P(r0, th0, y0), P(r1, th0, y1), P(r1, th0, y0));
  quad(P(r1, th1, y1), P(r1, th1, y0), P(r0, th1, y1), P(r0, th1, y0));
  const e = new THREE.BufferGeometry();
  e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  e.setIndex(ix); e.computeVertexNormals();
  return { outer: o, rest: e };
}

function shellGeometry(segs) {
  const g = new THREE.LatheGeometry(v2([...OUT, ...IN]), segs);
  // v = posizione lungo l'asse (la lathe usa l'indice del punto): condensa e brina non si stirano sul corpo
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) + 0.5);
  return g;
}

function capGeometry() {
  const prof = [[0, 0.0125], [0.03, 0.012], [0.05, 0.0103], [0.0585, 0.008], [0.0622, 0.0048], [0.0636, 0.0005], [0.0645, -0.008],
    [0.0668, -0.0155], [0.0698, -0.0205], [0.0712, -0.0232], [0.0702, -0.0252], [0.0672, -0.0246], [0.0628, -0.0185], [0.0603, -0.006],
    [0.0596, 0.006], [0.03, 0.0085], [0, 0.009]];
  const g = new THREE.LatheGeometry(v2(prof), 168);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0.002) {
      // 21 pieghe della corona, più marcate verso il bordo
      const a = Math.atan2(x, z), k = clamp((0.002 - y) / 0.024);
      const f = 1 + 0.075 * k * Math.pow(0.5 + 0.5 * Math.cos(a * 21), 1.6) - 0.02 * k;
      p.setX(i, x * f); p.setZ(i, z * f);
    }
    uv.setXY(i, p.getX(i) / 0.15 + 0.5, p.getZ(i) / 0.15 + 0.5);
  }
  g.computeVertexNormals();
  return g;
}

/** Iniezioni nei materiali fisici: brina (uFrost + maschera pulita a mano), menisco, vetro sottile sopra la pagina. */
function patchGlass(mat, U, { thin = false, tea = false } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFrUv;\nvarying vec3 vWPos;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFrUv = uv;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    let fs = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vFrUv; varying vec3 vWPos;
        uniform float uFrost; uniform sampler2D tFrost; uniform sampler2D tWipe; uniform vec4 uLevel; uniform float uMen; uniform float uThick;`);
    const frost = `
        float fr0 = texture2D(tFrost, vFrUv * vec2(3.0, 4.0)).r;
        float wipe = texture2D(tWipe, vFrUv).r;
        float frN = texture2D(tFrost, vFrUv * vec2(0.9, 1.3) + 0.37).r;
        float frA = uFrost * smoothstep(0.3, 0.95, fr0 * 0.8 + frN * 0.7 + uFrost * 0.15) * (1.0 - wipe) * 0.62;
        float nv = abs(dot(normal, normalize(vViewPosition)));
        vec3 frCol = vec3(0.74, 0.78, 0.82) * (0.5 + 0.5 * clamp(normal.y * 0.6 + 0.6, 0.0, 1.0));`;
    if (tea) {
      // spessore attraversato: pieno al centro del cilindro, sottile sui bordi
      fs = fs.replace('#include <transmission_fragment>',
        THREE.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;',
          'material.thickness = thickness * (0.18 + 0.82 * abs(dot(normal, normalize(vViewPosition))));'));
      fs = fs.replace('#include <opaque_fragment>', `${frost}
        float dl = dot(uLevel.xyz, vWPos) + uLevel.w;
        outgoingLight += vec3(1.0, 0.86, 0.6) * uMen * smoothstep(uThick, 0.0, abs(dl));
        outgoingLight = mix(outgoingLight, frCol, frA * 0.6);
        #include <opaque_fragment>`);
    }
    if (thin) {
      fs = fs.replace('#include <premultiplied_alpha_fragment>', '')
        .replace('#include <opaque_fragment>', `${frost}
        float fres = pow(1.0 - nv, 3.0);
        float a = clamp(0.07 + fres * 0.55 + frA * 0.78, 0.0, 1.0);
        vec3 col = outgoingLight + vec3(0.012, 0.02, 0.016) * (1.0 - nv) + frCol * frA * 0.78;
        gl_FragColor = vec4(col, a);`);
    }
    sh.fragmentShader = fs;
  };
}

export function createBottle(canvas, { mobile = false, reduced = false, ice = 8 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  // la transmission rende la scena una seconda volta in un target grande quanto la tela: su mobile si abbassa la densità
  const DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.35 : 2);
  let q = 1;
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  const FOV = 24, D = 10;
  const H = 2 * D * Math.tan((FOV * Math.PI) / 360);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

  // luce d'ambiente vera: stanza + tre strisce da studio (riflessi lunghi sul vetro)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const strip = (w, h, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.97, k * 0.92), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  strip(16, 1.4, -2, 7, 6, 9);
  strip(1.2, 12, -8, 2, 3, 5);
  strip(1.2, 12, 8, 1, -2, 3.5);
  const envTex = pmrem.fromScene(room, 0.025).texture;
  scene.environment = envTex;
  const key = new THREE.DirectionalLight(0xfff4e6, 1.3);
  key.position.set(-2, 4, 5);
  scene.add(key);

  /* ---------- texture ---------- */
  const { W: LW, H: LH } = labelSize();
  const labelCan = document.createElement('canvas'); labelCan.width = LW; labelCan.height = LH;
  const labelMap = new THREE.CanvasTexture(labelCan); labelMap.colorSpace = THREE.SRGBColorSpace; labelMap.anisotropy = 8;
  let vw = 1, vh = 1, last = '', lastT = 0;
  let sunNow = -1;
  function setSun(k) {
    k = Math.round(clamp(k) * 20) / 20;                 // a passi: ridisegnare la carta costa
    if (k === sunNow) return;
    sunNow = k; drawLabel(labelCan.getContext('2d'), LW, LH, { sunK: k }); labelMap.needsUpdate = true; last = '';
  }
  setSun(1);
  const labelRough = canvasTex(Math.round(LW / 2), Math.round(LH / 2), (g) => { g.scale(0.5, 0.5); drawLabel(g, LW, LH, { mode: 'rough' }); }, { srgb: false });
  const BW = Math.round(BACK.h * PX * 0.7), BH = Math.round(((BACK.arc * Math.PI) / 180) * LABEL.r * PX * 0.7);
  const backMap = canvasTex(BW, BH, (g, w, h) => drawBack(g, w, h));
  const capMap = canvasTex(512, 512, (g, s) => drawCap(g, s));
  const cond = condensation(mobile ? 384 : 512);
  const iceMaps = iceBumps(256);
  const frostTex = frostPattern(512);
  const wipeCanvas = document.createElement('canvas'); wipeCanvas.width = 256; wipeCanvas.height = 256;
  const wipeCtx = wipeCanvas.getContext('2d'); wipeCtx.fillStyle = '#000'; wipeCtx.fillRect(0, 0, 256, 256);
  const wipeTex = new THREE.CanvasTexture(wipeCanvas);

  /* ---------- materiali ---------- */
  const U = {
    uFrost: { value: 0 }, tFrost: { value: frostTex }, tWipe: { value: wipeTex },
    uLevel: { value: new THREE.Vector4(0, 1, 0, 0) }, uMen: { value: 0.9 }, uThick: { value: 0.004 },
  };
  const planes = { tea: new THREE.Plane(), air: new THREE.Plane(), a: new THREE.Plane(), b: new THREE.Plane() };
  const far = (pl) => pl.set(new THREE.Vector3(0, 1, 0), 1e4);
  far(planes.a); far(planes.b);

  const teaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.12, metalness: 0, transmission: 1, ior: 1.5, thickness: 0.2,
    attenuationColor: new THREE.Color(0.9, 0.5, 0.16), attenuationDistance: 0.1,
    specularIntensity: 1, envMapIntensity: 1.25, normalMap: cond.normal, roughnessMap: cond.rough,
    clippingPlanes: [planes.tea, planes.a, planes.b],
  });
  cond.normal.repeat.set(3, 4); cond.rough.repeat.set(3, 4);
  patchGlass(teaMat, U, { tea: true });
  const airMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000, roughness: 0.12, metalness: 0, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.6,
    transparent: true, premultipliedAlpha: true, depthWrite: false, normalMap: cond.normal, roughnessMap: cond.rough,
    clippingPlanes: [planes.air, planes.a, planes.b],
  });
  patchGlass(airMat, U, { thin: true });

  const paper = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.85, metalness: 0, sheen: 0.18, sheenRoughness: 0.8, sheenColor: new THREE.Color(1, 0.96, 0.88), ...o });
  const labelMat = paper({ map: labelMap, roughnessMap: labelRough, metalnessMap: labelRough, roughness: 1, metalness: 1, envMapIntensity: 0.55, specularIntensity: 0.45 });
  const labelBackMat = paper({ color: 0xd9ccb6, roughness: 0.95, clippingPlanes: [planes.a, planes.b] });
  const backMat = paper({ map: backMap, clippingPlanes: [planes.a, planes.b] });
  const collarMat = paper({ color: 0xf08a12, roughness: 0.6, clippingPlanes: [planes.a, planes.b] });
  const capMat = new THREE.MeshPhysicalMaterial({ map: capMap, metalness: 1, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 1.4, clippingPlanes: [planes.a, planes.b] });
  const bubbleMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffc070, emissiveIntensity: 0.9, roughness: 0.08, metalness: 0, envMapIntensity: 2, clippingPlanes: [planes.a, planes.b] });
  const sprayMat = new THREE.MeshPhysicalMaterial({ color: 0xffe9c4, roughness: 0.12, metalness: 0, clearcoat: 1, envMapIntensity: 1.6, emissive: 0x6a3008, emissiveIntensity: 0.5 });

  /* ---------- geometria ---------- */
  const shell = shellGeometry(mobile ? 72 : 112);
  const arc = (LABEL.arc * Math.PI) / 180;
  const lab = paperBand({ r0: R + 0.0006, r1: LABEL.r, y0: LABEL.y - LABEL.h / 2, y1: LABEL.y + LABEL.h / 2, th0: -arc / 2, th1: arc / 2, nx: 96 });
  const barc = (BACK.arc * Math.PI) / 180;
  const bl = paperBand({ r0: R + 0.0006, r1: LABEL.r - 0.0002, y0: BACK.y - BACK.h / 2, y1: BACK.y + BACK.h / 2, th0: Math.PI - barc / 2, th1: Math.PI + barc / 2, nx: 40 });
  const collar = new THREE.LatheGeometry(v2([[0.0545, 0.2545], [0.0574, 0.2555], [0.0552, 0.3135], [0.0521, 0.3145], [0.0545, 0.2545]]), 72);
  const capGeo = capGeometry();

  /* ---------- gerarchia: root > yaw > lift > spin > (vetro, etichette, tappo) ---------- */
  const root = new THREE.Group(), yaw = new THREE.Group(), lift = new THREE.Group(), spin = new THREE.Group(), cap = new THREE.Group();
  root.add(yaw); yaw.add(lift); lift.add(spin);
  const teaMesh = new THREE.Mesh(shell, teaMat);
  const airMesh = new THREE.Mesh(shell, airMat);
  airMesh.renderOrder = 2;
  spin.add(teaMesh, airMesh);
  spin.add(new THREE.Mesh(lab.outer, labelMat), new THREE.Mesh(lab.rest, labelBackMat));
  spin.add(new THREE.Mesh(bl.outer, backMat), new THREE.Mesh(bl.rest, labelBackMat));
  spin.add(new THREE.Mesh(collar, collarMat));
  cap.add(new THREE.Mesh(capGeo, capMat));
  spin.add(cap);
  scene.add(root);

  // bollicine nel tè: opache, finiscono nel passaggio di trasmissione e si vedono attraverso il tè, ambrate
  const NB = reduced ? 0 : mobile ? 70 : 150;
  const bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), bubbleMat, Math.max(1, NB));
  bubbles.frustumCulled = false;
  bubbles.visible = NB > 0;
  lift.add(bubbles);
  const NS = 90;
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), sprayMat, NS);
  spray.frustumCulled = false; spray.visible = false;
  lift.add(spray);

  // volume interno per il livello: campione di punti, tabella dei quantili per ogni inclinazione
  const NP = 7000, TA = 48;
  const pts = new Float32Array(NP * 3);
  {
    const r = rnd(3); let n = 0;
    while (n < NP) {
      const y = lerp(Y0, Y1, r()), x = (r() * 2 - 1) * 0.117, z = (r() * 2 - 1) * 0.117;
      if (x * x + z * z <= rin(y) ** 2) { pts[n * 3] = x; pts[n * 3 + 1] = y; pts[n * 3 + 2] = z; n++; }
    }
  }
  const LUT = [];
  for (let k = 0; k <= TA; k++) {
    const a = (Math.PI * k) / TA, sa = Math.sin(a), ca = Math.cos(a);
    const d = new Float32Array(NP);
    for (let i = 0; i < NP; i++) d[i] = pts[i * 3] * sa + pts[i * 3 + 1] * ca;
    d.sort(); LUT.push(d);
  }
  const levelAt = (a, f) => {
    const t = clamp(a / Math.PI) * TA, k = Math.min(TA - 1, Math.floor(t)), i = Math.min(NP - 1, Math.floor(f * NP));
    return lerp(LUT[k][i], LUT[k + 1][i], t - k);
  };

  const B = [];
  {
    const r = rnd(77);
    for (let i = 0; i < NB; i++) B.push({ p: new THREE.Vector3(), s: 0.0018 + r() * r() * 0.0045, v: 0.05 + r() * 0.09, w: r() * 6.28, life: 0, seed: rnd(1000 + i) });
  }
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), qI = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpV = new THREE.Vector3();
  function spawn(b, uLv, h) {
    for (let t = 0; t < 12; t++) {
      const i = Math.floor(b.seed() * NP);
      b.p.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
      // le bollicine nascono soprattutto sul vetro
      const rr = Math.hypot(b.p.x, b.p.z), lim = rin(b.p.y) - b.s - 0.003;
      if (rr > 0.001 && b.seed() < 0.6) { const k = lim / rr; b.p.x *= k; b.p.z *= k; }
      if (b.p.dot(uLv) < h - 0.03) return true;
    }
    return false;
  }

  /* ---------- ombra morbida sulla pagina e riflesso ambra (luce passata nel tè) ---------- */
  const shadowTex = canvasTex(512, 160, (g, w, h) => {
    const path = () => {
      g.beginPath();
      const X = (y) => (y + 0.5) * w * 0.84 + w * 0.08;
      OUT.forEach(([r, y], i) => (i ? g.lineTo(X(y), h / 2 - r * h * 1.7) : g.moveTo(X(y), h / 2 - r * h * 1.7)));
      [...OUT].reverse().forEach(([r, y]) => g.lineTo(X(y), h / 2 + r * h * 1.7));
      g.closePath();
    };
    g.save(); g.translate(-w * 2, 0); g.shadowColor = '#000'; g.shadowBlur = 22; g.shadowOffsetX = w * 2; g.fillStyle = '#000'; path(); g.fill(); g.restore();
  }, { srgb: false });
  const glowTex = canvasTex(256, 128, (g, w, h) => {
    const rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    rg.addColorStop(0, 'rgba(255,170,60,1)'); rg.addColorStop(0.35, 'rgba(240,120,20,.55)'); rg.addColorStop(1, 'rgba(240,120,20,0)');
    g.fillStyle = rg; g.save(); g.scale(1, h / w); g.fillRect(0, 0, w, w); g.restore();
  });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, alphaMap: shadowTex });
  // il canvas dell'ombra è trasparente fuori dalla sagoma sfocata: si usa il suo alfa
  shadowMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).a;'); };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.375), shadowMat);
  shadow.renderOrder = -2;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({
    map: glowTex, transparent: true, depthWrite: false, opacity: 0.6,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  glow.renderOrder = -1;
  scene.add(shadow, glow);

  // fondo visto attraverso il tè: esiste solo nel passaggio di trasmissione (nella tela resta trasparente)
  const backdropMat = new THREE.ShaderMaterial({
    uniforms: { uA: { value: new THREE.Color(0x14110f) }, uB: { value: new THREE.Color(PAPER) }, uPaper: { value: 0 }, uC: { value: new THREE.Vector2() }, uRad: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform float uPaper; uniform vec2 uC; uniform float uRad; varying vec3 vW;
      void main(){ float d = length((vW.xy - uC) / vec2(uRad, uRad * 0.55));
        vec3 base = mix(uA, uB, uPaper);
        vec3 lit = mix(vec3(1.0, 0.9, 0.75) * 0.42, uB * 1.05, uPaper);
        gl_FragColor = vec4(mix(lit, base, smoothstep(0.0, 1.0, d)), 1.0); }`,
    depthWrite: false,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), backdropMat);
  backdrop.position.z = -6; backdrop.renderOrder = -10; backdrop.frustumCulled = false;
  backdrop.onBeforeRender = (r) => { backdropMat.colorWrite = r.getRenderTarget() !== null; };
  scene.add(backdrop);

  /* ---------- ghiaccio: cubi smussati e irregolari, guscio smerigliato sopra la pagina e cuore lattiginoso ---------- */
  const iceGeo = new RoundedBoxGeometry(1, 1, 1, 4, 0.16);
  {
    const p = iceGeo.attributes.position, r = rnd(13);
    const off = [r(), r(), r()].map((v) => v * 6.28);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.035 * Math.sin(x * 5 + off[0]) * Math.cos(y * 4 + off[1]) + 0.025 * Math.sin(z * 6 + off[2]);
      p.setXYZ(i, x * k, y * k * 0.94, z * k);
    }
    iceGeo.computeVertexNormals();
  }
  const coreGeo = new THREE.IcosahedronGeometry(0.22, 3);
  {
    const p = coreGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      tmpV.fromBufferAttribute(p, i);
      const k = 1 + 0.25 * Math.sin(tmpV.x * 13) * Math.sin(tmpV.y * 11 + 1) + 0.15 * Math.cos(tmpV.z * 17);
      p.setXYZ(i, tmpV.x * k * 1.25, tmpV.y * k * 0.8, tmpV.z * k);
    }
    coreGeo.computeVertexNormals();
  }
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1014, roughness: 0.1, metalness: 0, ior: 1.31, specularIntensity: 1, envMapIntensity: 1.1, normalScale: new THREE.Vector2(0.3, 0.3),
    transparent: true, premultipliedAlpha: true, depthWrite: false, normalMap: iceMaps.normal,
  });
  const iceU = { uIcePaper: { value: 0 } };
  iceMat.onBeforeCompile = (sh) => {
    sh.uniforms.uIcePaper = iceU.uIcePaper;
    sh.fragmentShader = 'uniform float uIcePaper;\n' + sh.fragmentShader.replace('#include <premultiplied_alpha_fragment>', '')
      .replace('#include <opaque_fragment>', `
        float nv = abs(dot(normal, normalize(vViewPosition)));
        float fres = pow(1.0 - nv, 2.5);
        // ghiaccio: quasi trasparente, bordi che si accendono, riflessi pieni
        // sulla carta chiara il riflesso pieno sembrerebbe un foglio bianco: si spegne e il bordo scurisce, come il vetro su fondo chiaro
        vec3 col = (outgoingLight + vec3(0.03, 0.045, 0.055) * (0.4 + fres)) * (1.0 - 0.75 * uIcePaper);
        gl_FragColor = vec4(col, clamp(0.04 + fres * (0.42 + 0.25 * uIcePaper), 0.0, 1.0));`);
  };
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false });
  const ices = [];
  for (let i = 0; i < ice; i++) {
    const g = new THREE.Group();
    const c = new THREE.Mesh(coreGeo, coreMat); c.renderOrder = 3;
    const s = new THREE.Mesh(iceGeo, iceMat); s.renderOrder = 4;
    g.add(c, s); g.visible = false; scene.add(g); ices.push(g);
  }

  /* ---------- dimensioni ---------- */
  function resize() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    last = '';
  }
  resize();

  // onda del livello: molla smorzata su due assi (x dello schermo, z verso chi guarda)
  const wob = { x: 0, z: 0, vx: 0, vz: 0, px: null, uPrev: new THREE.Vector3(0, 1, 0), spin: null, kick: 0 };
  const upW = new THREE.Vector3(0, 1, 0), uL = new THREE.Vector3(), Pw = new THREE.Vector3(), nW = new THREE.Vector3(), nTmp = new THREE.Vector3();
  let fizzBoost = 0;

  function setPose(p) {
    const u = H / vh, s = p.len * u;
    root.position.set(p.x * u, -p.y * u, 0);
    root.scale.setScalar(s);
    yaw.rotation.set(p.tumble, p.yaw, 0);
    lift.rotation.z = -Math.PI / 2 * (1 - p.up) + p.roll;
    spin.rotation.y = (p.spin * Math.PI) / 180;
    const k = p.capK;
    // il tappo salta girando su sé stesso ed esce di campo
    cap.position.set(k * k * 0.5, 0.4675 + k * 1.25 - k * k * 0.35, k * 0.32);
    cap.rotation.set(k * 7.5, k * 2, -k * 9);
    return { u, s };
  }

  /** p: posa (px e gradi) più fill, cold, frost, fizz, spray, reveal, paper, envRot, ice[], iceSig, t (secondi). */
  function render(p) {
    const now = p.t;
    const dt = Math.min(0.05, Math.max(0.001, now - (lastT || now - 0.016)));
    const sig = [p.x, p.y, p.len, p.up, p.yaw, p.roll, p.tumble, p.spin, p.capK, p.spray, p.shx, p.shy, p.zoom, p.tx, p.fill, p.cold, p.frost, p.reveal, p.paper, p.envRot, p.iceSig]
      .map((v) => (+v || 0).toFixed(3)).join('|');
    const moving = sig !== last;
    const sloshing = Math.abs(wob.vx) + Math.abs(wob.vz) + Math.abs(wob.x) + Math.abs(wob.z) > 0.003 || wob.kick !== 0;
    // ferma: le bollicine salgono lo stesso, ma a 30 fotogrammi al secondo
    if (!moving && !sloshing && (NB === 0 || now - lastT < 1 / 30)) return false;
    last = sig; lastT = now;

    const { u, s } = setPose(p);
    camera.position.set(p.tx * u, 0, D / p.zoom);
    scene.environmentRotation.y = p.envRot || 0;
    U.uFrost.value = p.frost || 0;
    const cold = p.cold ?? 0.5;
    teaMat.attenuationDistance = 0.1 * s * (1 - 0.45 * (p.paper || 0));
    teaMat.roughness = airMat.roughness = lerp(0.1, 0.62, cold);
    teaMat.normalScale.setScalar(lerp(0.25, 1, cold)); airMat.normalScale.setScalar(lerp(0.25, 1, cold));
    scene.updateMatrixWorld();

    // apertura: il vetro si costruisce a partire dall'etichetta, verso il fondo e verso il collo
    const rv = p.reveal ?? 1;
    if (rv >= 1) { far(planes.a); far(planes.b); } else {
      const e = rv * rv * (3 - 2 * rv);
      const half = lerp(LABEL.h / 2 - 0.003, 0.62, e);
      planes.a.set(nTmp.set(0, 1, 0), -(LABEL.y - half)).applyMatrix4(spin.matrixWorld);
      planes.b.set(nTmp.set(0, -1, 0), LABEL.y + half).applyMatrix4(spin.matrixWorld);
    }

    // livello del tè
    lift.getWorldQuaternion(tmpQ);
    uL.copy(upW).applyQuaternion(tmpQ.invert());
    const ang = Math.acos(clamp(uL.y, -1, 1));
    const h = levelAt(ang, clamp(p.fill ?? 0.93, 0.05, 0.995));
    const dU = tmpV.copy(uL).sub(wob.uPrev); wob.uPrev.copy(uL);
    const rx = root.position.x;
    const dx = wob.px === null ? 0 : (rx - wob.px) / Math.max(s, 1e-3); wob.px = rx;
    const dSpin = wob.spin === null ? 0 : p.spin - wob.spin; wob.spin = p.spin;
    wob.vx += -dx * 22 + dU.x * 16 + clamp(dSpin, -30, 30) * 0.004 * (1 - p.up) + wob.kick;
    wob.vz += dU.z * 16 + wob.kick * 0.5;
    wob.kick = 0;
    const K = 70, C = 3.2;
    wob.vx += (-K * wob.x - C * wob.vx) * dt; wob.vz += (-K * wob.z - C * wob.vz) * dt;
    wob.x = clamp(wob.x + wob.vx * dt, -0.4, 0.4); wob.z = clamp(wob.z + wob.vz * dt, -0.4, 0.4);
    nW.set(wob.x, 1, wob.z).normalize();
    Pw.copy(uL).multiplyScalar(h); lift.localToWorld(Pw);
    planes.tea.setFromNormalAndCoplanarPoint(nTmp.copy(nW).negate(), Pw);
    planes.air.setFromNormalAndCoplanarPoint(nW, Pw);
    U.uLevel.value.set(nW.x, nW.y, nW.z, planes.air.constant);
    U.uThick.value = 0.0035 * s;

    // bollicine: salgono verso l'alto del mondo, rinascono sul vetro sotto il livello
    if (NB) {
      fizzBoost = lerp(fizzBoost, p.fizz || 0, 0.08);
      const active = Math.round(NB * (0.35 + 0.65 * clamp(fizzBoost)));
      const zero = () => tmpM.makeScale(0, 0, 0);
      for (let i = 0; i < NB; i++) {
        const b = B[i];
        if (i >= active) { bubbles.setMatrixAt(i, zero()); b.life = 0; continue; }
        if (b.life <= 0) { if (!spawn(b, uL, h)) { bubbles.setMatrixAt(i, zero()); continue; } b.life = 1; }
        b.p.addScaledVector(uL, b.v * (1 + fizzBoost * 1.6) * dt);
        const rr = Math.hypot(b.p.x, b.p.z), lim = rin(clamp(b.p.y, Y0, Y1)) - b.s;
        if (rr > lim) { const k = lim / rr; b.p.x *= k; b.p.z *= k; }
        if (b.p.dot(uL) > h - b.s * 0.5 || b.p.y > Y1 || b.p.y < Y0) { b.life = 0; bubbles.setMatrixAt(i, zero()); continue; }
        const sc = b.s * (0.85 + 0.3 * Math.sin(now * 9 + b.w));
        tmpM.compose(b.p, qI, tmpS.set(sc, sc, sc)); bubbles.setMatrixAt(i, tmpM);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    }

    // spruzzo: schiuma che monta dal collo e gocce lanciate (deterministico rispetto allo scroll)
    const st = p.spray || 0;
    spray.visible = st > 0.001 && st < 0.999;
    if (spray.visible) {
      const r = rnd(101);
      for (let i = 0; i < NS; i++) {
        const foam = i < NS * 0.45;
        const a = r() * 6.28, cone = foam ? 0.5 : 0.08 + r() * 0.42, v0 = foam ? 0.18 + r() * 0.2 : 0.9 + r() * 1.1, d0 = r() * 0.25, j = r(), sr = r();
        const t = clamp((st - d0) / (1 - d0)) * (foam ? 0.9 : 1.15);
        if (t <= 0) { spray.setMatrixAt(i, tmpM.makeScale(0, 0, 0)); continue; }
        const vx = Math.sin(cone) * Math.cos(a) * v0, vz = Math.sin(cone) * Math.sin(a) * v0, vy = Math.cos(cone) * v0;
        if (foam) tmpV.set(vx * t * 0.25, 0.47 + Math.min(0.06, vy * t * 0.4) + j * 0.012, vz * t * 0.25);
        else tmpV.set(vx * t, 0.47 + vy * t - 1.6 * t * t, vz * t);
        const life = foam ? Math.sin(Math.PI * clamp(t / 0.9)) : 1 - t / 1.15;
        const sz = (foam ? 0.008 + sr * 0.01 : 0.006 + sr * 0.012) * Math.max(0, life);
        tmpM.compose(tmpV, qI, tmpS.set(sz, sz, sz)); spray.setMatrixAt(i, tmpM);
      }
      spray.instanceMatrix.needsUpdate = true;
    }

    // ombra e riflesso ambra sulla pagina, dietro la bottiglia; seguono l'angolo e lo scorcio
    const showSh = Math.abs(p.shx) + Math.abs(p.shy) > 0.5;
    shadow.visible = glow.visible = showSh;
    if (showSh) {
      const angZ = lift.rotation.z + Math.PI / 2;
      const fore = Math.max(0.35, Math.abs(Math.cos(p.yaw)));
      shadow.rotation.set(0, 0, angZ); glow.rotation.set(0, 0, angZ);
      shadow.position.set((p.x + p.shx) * u, -(p.y + p.shy) * u, -R * s * 2.2);
      shadow.scale.set(s * fore, s, 1);
      const ox = Math.cos(angZ) * 0.06 * s, oy = Math.sin(angZ) * 0.06 * s;
      glow.position.set((p.x + p.shx * 1.5) * u - ox, -(p.y + p.shy * 1.5) * u - oy, -R * s * 2.1);
      glow.scale.set(s * fore, s, 1);
      shadowMat.opacity = lerp(0.5, 0.32, p.paper || 0);
      glow.material.opacity = lerp(0.35, 0.7, p.paper || 0) * Math.min(1, (Math.abs(p.shx) + Math.abs(p.shy)) / 20);
    }
    backdropMat.uniforms.uPaper.value = p.paper || 0;
    backdropMat.uniforms.uC.value.set(root.position.x, root.position.y);
    backdropMat.uniforms.uRad.value = s * 0.9;

    // ghiaccio
    const L = p.ice || [];
    iceU.uIcePaper.value = p.paper || 0;
    coreMat.opacity = 0.16 * (1 - 0.6 * (p.paper || 0));
    for (let i = 0; i < ices.length; i++) {
      const g = ices[i], c = L[i];
      if (!c || c.size < 0.5) { g.visible = false; continue; }
      g.visible = true;
      const k = (D / p.zoom - c.z) / (D / p.zoom);          // stessa dimensione apparente a ogni profondità
      g.position.set(c.x * u * k + p.tx * u * (1 - k), -c.y * u * k, c.z);
      g.scale.setScalar(c.size * u * k);
      g.rotation.set(c.rx, c.ry, c.rz);
    }

    renderer.render(scene, camera);
    return true;
  }

  // pulizia della brina col puntatore: raggio sul vetro, cerchio bianco nella maschera
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(cx, cy) {
    ndc.set((cx / vw) * 2 - 1, -(cy / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const r = ray.intersectObject(teaMesh, false)[0];
    return r ? r.uv : null;
  }
  function wipe(cx, cy, rad = 0.085) {
    const uv = hit(cx, cy);
    if (!uv) return false;
    const x = uv.x * 256, y = (1 - uv.y) * 256, rr = rad * 256;
    for (const ox of [-256, 0, 256]) {
      const gr = wipeCtx.createRadialGradient(x + ox, y, 0, x + ox, y, rr);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      wipeCtx.fillStyle = gr; wipeCtx.beginPath(); wipeCtx.arc(x + ox, y, rr, 0, 7); wipeCtx.fill();
    }
    wipeTex.needsUpdate = true; last = '';
    return true;
  }
  // la brina ricresce piano
  function refreeze(k = 0.01) {
    wipeCtx.fillStyle = `rgba(0,0,0,${k})`; wipeCtx.fillRect(0, 0, 256, 256);
    wipeTex.needsUpdate = true; last = '';
  }
  function slosh(v = 1) { wob.kick += v; }
  // qualità adattiva: se i fotogrammi durano troppo si abbassa la densità della tela (fino a 0,5 della base)
  const ft = [];
  function adapt(ms) {
    ft.push(ms); if (ft.length < 24) return;
    const avg = ft.reduce((a, b) => a + b, 0) / ft.length; ft.length = 0;
    const nq = avg > 40 ? Math.max(0.5, q - 0.25) : avg < 20 ? Math.min(1, q + 0.25) : q;
    if (nq !== q) { q = nq; renderer.setPixelRatio(DPR * q); resize(); }
  }

  return { render, resize, hit, wipe, refreeze, slosh, setSun, adapt, quality: () => q * DPR, LABEL, R, camDist: D, fov: FOV, visH: H };
}
