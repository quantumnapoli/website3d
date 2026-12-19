// LUME — scena WebGL (Three.js): campo di carte vere (InstancedMesh) e carta protagonista a strati.
// Le carte sono oggetti fisici: PVC opaco soft-touch (MeshPhysicalMaterial con sheen e clearcoat basso), spessore 0,76 mm,
// bordo smussato con il filo chiaro come materiale a parte, chip in metallo con contatti incisi, incisioni scavate (normal map
// da canvas). Luce: RoomEnvironment + PMREM, tone mapping ACES, una luce chiave che fa ombra (PCF soft) sulla protagonista,
// un riflesso che segue il puntatore, ombra di contatto morbida sotto la carta. Le pagine restano piatte: è la carta che è vera.
// La carta protagonista vive nello spazio della camera: ogni scena le chiede una posa in pixel (centro, larghezza,
// rotazione) e le pose si fondono ai confini tra una sezione e l'altra, così è sempre lo stesso oggetto che viaggia.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3, Quat = THREE.Quaternion, M4 = THREE.Matrix4;
const DEG = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const lin = (hex) => new THREE.Color(hex);          // colore sRGB → spazio di lavoro lineare

// misure in mm di una carta vera (ISO/IEC 7810 ID-1): 85,6 × 54 × 0,76, arrotondate a 86 × 54
const CW = 54, CH = 86, T = 0.76, CR = 3.4;   // carta in piedi nel campo (larghezza, altezza), spessore, raggio d'angolo
const BV = 0.3, BT = 0.24;                     // smusso del bordo: quanto rientra e quanto è alto
const RIM = 1.3;                               // larghezza dello strato "bordo" nell'esploso
const ZF = 120;                                // profondità (spazio camera) a cui vive la carta quando è libera
const NERO = '#0a0a09', BIANCO = '#f3efe6';
const CHIP = [-31.6, 2], CHIP_W = 11.6, CHIP_H = 8.6, CHIP_T = 0.3;

function roundRect(w, h, r, path = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r); path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h); path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r); path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}
/**
 * Lastra con bordo smussato. Gruppi: 0 = faccia davanti, 1 = faccia dietro, 2 = bordo (fianchi + smusso, normali lisce).
 * UV delle facce = posizione sulla carta intera (uvW × uvH), così fronte, strati e campo leggono le stesse texture.
 */
function cardGeo(w, h, r, { t = T, b = BV, bt = BT, hole = null, seg = 6, bseg = 3, uvW = 86, uvH = 54 } = {}) {
  const shape = roundRect(w - 2 * b, h - 2 * b, Math.max(0.15, r - b));
  if (hole) shape.holes.push(roundRect(hole[0] + 2 * b, hole[1] + 2 * b, hole[2] + b, new THREE.Path()));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: b, bevelSegments: bseg, curveSegments: seg });
  g.translate(0, 0, -(t - 2 * bt) / 2);
  const p = g.attributes.position.array, caps = g.groups[0].count, total = g.attributes.position.count;
  const F = [], B = [], S = [];
  for (let i = 0; i < caps; i += 3) (p[i * 3 + 2] > 0 ? F : B).push(i);
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.BufferAttribute(p.slice(caps * 3, total * 3), 3));
  const sn = toCreasedNormals(side, 70 * DEG).attributes.normal.array;
  const n = total, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let k = 0;
  const put = (src, nx, ny, nz) => {
    pos[k * 3] = p[src * 3]; pos[k * 3 + 1] = p[src * 3 + 1]; pos[k * 3 + 2] = p[src * 3 + 2];
    nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
    uv[k * 2] = p[src * 3] / uvW + 0.5; uv[k * 2 + 1] = p[src * 3 + 1] / uvH + 0.5;
    k++;
  };
  for (const i of F) for (let j = 0; j < 3; j++) put(i + j, 0, 0, 1);
  for (const i of B) for (let j = 0; j < 3; j++) put(i + j, 0, 0, -1);
  for (let i = caps; i < total; i++) { const s = (i - caps) * 3; put(i, sn[s], sn[s + 1], sn[s + 2]); }
  g.dispose(); side.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.addGroup(0, F.length * 3, 0); out.addGroup(F.length * 3, B.length * 3, 1); out.addGroup(caps, total - caps, 2);
  return out;
}
/** Interpolazione a tratti con arrivo morbido su ogni chiave: keys = [[t, [valori]], ...] */
function track(keys, t, out) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const u = ease(span(t, a[0], b[0]));
  for (let k = 0; k < a[1].length; k++) out[k] = lerp(a[1][k], b[1][k], u);
  return out;
}

export function createWorld({ canvas, isMobile, reduced, COLORS, chosen }) {
  const gsap = window.gsap;
  const byId = Object.fromEntries(COLORS.map((c) => [c.id, c]));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const FOV = isMobile ? 42 : 32;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 4, 5000);
  camera.matrixAutoUpdate = true;
  scene.add(camera);                               // le luci di studio della carta sono figlie della camera
  let vw = 1, vh = 1, focal = 1;
  function resize() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    focal = vh / 2 / Math.tan((FOV * DEG) / 2);
  }
  resize();

  // ambiente: una stanza neutra prefiltrata (riflessi morbidi su PVC e metallo)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();

  /* ---------------------------------------------------------------------------------------
     TEXTURE: incisioni come rilievo (normal map calcolata dall'altezza), più una mappa di segni
     R = solco inciso, G = banda magnetica, B = chip (fronte) / scritte stampate (retro)
     --------------------------------------------------------------------------------------- */
  const TW = 1024, TH = 643;
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cH = mkCanvas(TW, TH), cA = mkCanvas(TW, TH), cB = mkCanvas(TW, TH);
  const dataTex = (w, h, srgb) => {
    const t = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h, THREE.RGBAFormat);
    t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // DataTexture non ha flipY: scriviamo le righe già capovolte
  const mFront = dataTex(TW, TH), nFront = dataTex(TW, TH), mBack = dataTex(TW, TH), nBack = dataTex(TW, TH);
  [mFront, nFront, mBack, nBack].forEach((t) => { t.flipY = false; });
  function drawMark(g, x, y, s, color) {     // segno Lume in un riquadro s×s
    const k = s / 32;
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 2.4 * k;
    g.beginPath(); g.arc(x + 14 * k, y + 18 * k, 9.5 * k, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(x + 21.5 * k, y + 10.5 * k, 5 * k, 0, Math.PI * 2); g.fill();
  }
  const ctx = (c, mirror) => {
    const g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH);
    if (mirror) g.setTransform(-1, 0, 0, 1, TW, 0);      // il retro si guarda da dietro: si disegna specchiato
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    return g;
  };
  const spacing = (g, v) => { try { g.letterSpacing = v; } catch (e) { /* non supportato: spaziatura normale */ } };
  /** Altezza (solchi) → maschera sfocata + normal map; le righe vengono capovolte per la convenzione UV di WebGL */
  function bake(hc, ac, bc, mTex, nTex, chip) {
    const hd = hc.getContext('2d').getImageData(0, 0, TW, TH).data;
    const ad = ac ? ac.getContext('2d').getImageData(0, 0, TW, TH).data : null;
    const bd = bc ? bc.getContext('2d').getImageData(0, 0, TW, TH).data : null;
    let h = new Float32Array(TW * TH), tmp = new Float32Array(TW * TH);
    for (let i = 0; i < TW * TH; i++) h[i] = hd[i * 4] / 255;
    for (let pass = 0; pass < 2; pass++) {      // due sfocature 3×3: pareti del solco arrotondate
      for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
        const x0 = Math.max(0, x - 1), x1 = Math.min(TW - 1, x + 1), r = y * TW;
        tmp[r + x] = (h[r + x0] + h[r + x] + h[r + x1]) / 3;
      }
      for (let y = 0; y < TH; y++) {
        const y0 = Math.max(0, y - 1) * TW, y1 = Math.min(TH - 1, y + 1) * TW, r = y * TW;
        for (let x = 0; x < TW; x++) h[r + x] = (tmp[y0 + x] + tmp[r + x] + tmp[y1 + x]) / 3;
      }
    }
    const md = mTex.image.data, nd = nTex.image.data, K = 3.2;
    for (let y = 0; y < TH; y++) {
      const ry = (TH - 1 - y) * TW, yu = Math.max(0, y - 1) * TW, yd = Math.min(TH - 1, y + 1) * TW;
      for (let x = 0; x < TW; x++) {
        const i = y * TW + x, o = (ry + x) * 4;
        const gx = (h[y * TW + Math.min(TW - 1, x + 1)] - h[y * TW + Math.max(0, x - 1)]) * 0.5 * K;
        const gy = (h[yd + x] - h[yu + x]) * 0.5 * K;
        // solco = altezza negativa: n = (−dH/du, −dH/dv, 1), con v verso l'alto
        let nx = gx, ny = -gy, nz = 1;
        const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        nd[o] = (nx * 0.5 + 0.5) * 255; nd[o + 1] = (ny * 0.5 + 0.5) * 255; nd[o + 2] = (nz * 0.5 + 0.5) * 255; nd[o + 3] = 255;
        md[o] = h[i] * 255; md[o + 1] = ad ? ad[i * 4] : 0; md[o + 2] = bd ? bd[i * 4] : (chip ? chip(x, y) : 0); md[o + 3] = 255;
      }
    }
    mTex.needsUpdate = nTex.needsUpdate = true;
  }
  // chip disegnato (solo per le carte del campo): rettangolo arrotondato nella posizione del chip vero
  const chipPx = { x0: (CHIP[0] - CHIP_W / 2) / 86 * TW + TW / 2, x1: (CHIP[0] + CHIP_W / 2) / 86 * TW + TW / 2, y0: TH / 2 - (CHIP[1] + CHIP_H / 2) / 54 * TH, y1: TH / 2 - (CHIP[1] - CHIP_H / 2) / 54 * TH };
  const chipFn = (x, y) => (x > chipPx.x0 && x < chipPx.x1 && y > chipPx.y0 && y < chipPx.y1 ? 255 : 0);
  function drawTextures() {
    // fronte: segno, nome del brand, nome del titolare — tutto scavato
    let g = ctx(cH);
    drawMark(g, 66, 56, 66, '#fff');
    g.font = '400 66px "Instrument Serif", serif'; g.fillText('Lume', 148, 110);
    g.font = '500 31px "Geist Mono", monospace'; spacing(g, '4.4px'); g.fillText('NOME COGNOME', 66, 590); spacing(g, '0px');
    bake(cH, null, null, mFront, nFront, chipFn);
    // retro: numero, scadenza, codice e segno scavati; banda magnetica; avvertenza stampata
    g = ctx(cH, true);
    g.font = '500 50px "Geist Mono", monospace'; g.fillText('0000 0000 0000 0000', 66, 318);
    g.font = '500 28px "Geist Mono", monospace'; g.fillText('SCAD. 00/00', 66, 406); g.fillText('COD. 000', 330, 406);
    drawMark(g, 892, 520, 73, '#fff');
    const ga = ctx(cA, true); ga.fillRect(0, 76, TW, 115);
    const gb = ctx(cB, true); gb.font = '400 23px "Geist", sans-serif'; gb.fillText('Carta dimostrativa, non valida per i pagamenti.', 66, 588);
    bake(cH, cA, cB, mBack, nBack, null);
  }
  drawTextures();

  // chip: contatti in rilievo separati da solchi, metallo dorato spazzolato
  const chipC = mkCanvas(256, 190), chipN = mkCanvas(256, 190);
  {
    const g = chipC.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 190);
    g.strokeStyle = '#6b6b6b'; g.lineWidth = 5;
    const X = (v) => (v / 46) * 256, Y = (v) => (v / 34) * 190;
    g.beginPath();
    [[1, 12, 15, 12], [1, 22, 15, 22], [31, 12, 45, 12], [31, 22, 45, 22], [15, 1, 15, 33], [31, 1, 31, 33]].forEach(([a, b, c, d]) => { g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); });
    g.stroke();
    const src = g.getImageData(0, 0, 256, 190).data, gn = chipN.getContext('2d'), out = gn.createImageData(256, 190);
    const hh = (x, y) => src[(Math.min(189, Math.max(0, y)) * 256 + Math.min(255, Math.max(0, x))) * 4] / 255;
    for (let y = 0; y < 190; y++) for (let x = 0; x < 256; x++) {
      let nx = (hh(x - 1, y) - hh(x + 1, y)) * 2.2, ny = (hh(x, y + 1) - hh(x, y - 1)) * 2.2, nz = 1;
      const l = Math.hypot(nx, ny, nz), o = (y * 256 + x) * 4;
      out.data[o] = (nx / l * 0.5 + 0.5) * 255; out.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; out.data[o + 2] = (nz / l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
    }
    gn.putImageData(out, 0, 0);
  }
  const chipMap = new THREE.CanvasTexture(chipC); chipMap.colorSpace = THREE.SRGBColorSpace; chipMap.anisotropy = 8;
  const chipNor = new THREE.CanvasTexture(chipN); chipNor.anisotropy = 8;

  /* ---------------------------------------------------------------------------------------
     MATERIALI: un solo MeshPhysicalMaterial "carta", con un innesto di shader per colore, incisioni, banda, chip,
     riempimento del caricamento, passata di colore, occlusione vicino al pavimento e buio in lontananza
     --------------------------------------------------------------------------------------- */
  const U = {   // carta protagonista
    uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() }, uEdgeA: { value: new THREE.Color() }, uEdgeB: { value: new THREE.Color() },
    uInkA: { value: new THREE.Color() }, uInkB: { value: new THREE.Color() }, uWipe: { value: 0 }, uDim: { value: 1 },
    uFill: { value: 1.02 }, uGroove: { value: 0 }, uSheet: { value: 0 }, uInField: { value: 1 }, uNero: { value: lin(NERO) },
  };
  const FU = { uDimF: { value: 1 }, uFogN: { value: 300 }, uFogF: { value: 1500 } };   // campo
  const GOLD = lin('#c9a35a');
  function cardMat(face, { inst = false, marks = null, normal = null, chipPaint = false, sheet = false, baseSide = false } = {}) {
    const common = {
      color: 0xffffff, roughness: face === 2 ? 0.42 : 0.56, metalness: 0, envMapIntensity: 1,
      normalMap: normal, normalScale: new THREE.Vector2(1, 1), transparent: sheet, depthWrite: !sheet, side: THREE.FrontSide,
    };
    // il campo usa MeshStandardMaterial (stessa ruvidezza, stessa luce) e un po' meno ambiente al posto del riflesso
    // speculare ridotto: costa molto meno per pixel ed è centinaia di carte; la protagonista ha il fisico completo
    const m = inst ? new THREE.MeshStandardMaterial({ ...common, envMapIntensity: 0.8 }) : new THREE.MeshPhysicalMaterial({
      ...common,
      sheen: face === 2 ? 0.12 : 0.22, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.6, 0.6, 0.58), specularIntensity: 0.5,
      clearcoat: 0.14, clearcoatRoughness: 0.42,
    });
    m.defines = { FACE: sheet ? 3 : face };
    if (inst) m.defines.INST = '';
    if (chipPaint) m.defines.CHIPPAINT = '';
    if (baseSide) m.defines.BASESIDE = '';
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, FU, { uMarks: { value: marks || mFront } });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          varying vec2 vCardUv; varying vec3 vLoc;
          #ifdef INST
            attribute vec3 aCol; attribute vec3 aEdge; varying vec3 vCol; varying vec3 vEdge; varying float vDepth;
          #endif`)
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          vCardUv = uv; vLoc = position;
          #ifdef INST
            vCol = aCol; vEdge = aEdge;
          #endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef INST
            vDepth = -mvPosition.z;
          #endif`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform vec3 uColA, uColB, uEdgeA, uEdgeB, uInkA, uInkB, uNero; uniform float uWipe, uDim, uFill, uGroove, uSheet, uInField;
          uniform float uDimF, uFogN, uFogF; uniform sampler2D uMarks;
          varying vec2 vCardUv; varying vec3 vLoc;
          #ifdef INST
            varying vec3 vCol; varying vec3 vEdge; varying float vDepth;
          #endif`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 base, edge, ink; float gr = 0.; vec3 mk = vec3(0.);
          #ifdef INST
            base = vCol; edge = vEdge; ink = vec3(.9);
            float grv = 1.;
          #else
            float w = smoothstep(-.015, .015, uWipe * 1.03 - .015 - (vCardUv.x * .78 + vCardUv.y * .22));
            base = mix(uColA, uColB, w); edge = mix(uEdgeA, uEdgeB, w); ink = mix(uInkA, uInkB, w);
            float grv = uGroove * (1. - uSheet);
          #endif
          #if FACE == 2
            #ifdef BASESIDE
              diffuseColor.rgb = base;
            #else
              diffuseColor.rgb = edge;
            #endif
          #else
            mk = texture2D(uMarks, vCardUv).rgb;
            #if FACE == 3
              gr = mk.r;
              diffuseColor.rgb = mix(base, ink, .55 * gr);
              diffuseColor.a = uSheet * (.2 + gr * .75);
            #else
              gr = mk.r * grv;
              diffuseColor.rgb = mix(base, mix(base * .42, ink, .16), gr);
              #if FACE == 1
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014), mk.g);
                diffuseColor.rgb = mix(diffuseColor.rgb, ink, mk.b * grv * .85);
              #elif defined(CHIPPAINT)
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${GOLD.r.toFixed(3)}, ${GOLD.g.toFixed(3)}, ${GOLD.b.toFixed(3)}), mk.b);
              #else
                diffuseColor.rgb *= 1. - mk.b * .3;
              #endif
              #ifndef INST
                diffuseColor.rgb = mix(diffuseColor.rgb, uNero, smoothstep(uFill - .004, uFill + .004, vCardUv.x));
              #endif
            #endif
          #endif
          #ifdef INST
            float ao = mix(.38, 1., smoothstep(-43., -26., vLoc.y));
          #else
            float ao = mix(1., mix(.38, 1., smoothstep(-43., -26., vLoc.x)), uInField);
          #endif
          diffuseColor.rgb *= ao;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          #if FACE != 2
            roughnessFactor = mix(roughnessFactor, .8, gr);
            #if FACE == 1
              roughnessFactor = mix(roughnessFactor, .3, mk.g);
            #elif defined(CHIPPAINT)
              roughnessFactor = mix(roughnessFactor, .3, mk.b);
            #endif
          #endif`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          #if defined(CHIPPAINT) && FACE == 0
            metalnessFactor = mix(metalnessFactor, 1., mk.b);
          #endif`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          #ifdef INST
            gl_FragColor.rgb *= uDimF * (1. - smoothstep(uFogN, uFogF, vDepth));
          #else
            gl_FragColor.rgb *= uDim;
          #endif`);
    };
    return m;
  }

  /* ---------------------------------------------------------------------------------------
     CAMPO DI CARTE
     --------------------------------------------------------------------------------------- */
  const ROWS = isMobile ? 5 : 7, PER = isMobile ? 44 : 60, N = ROWS * PER;
  const GAP = 17, ROWX = 110;
  const PICK_ROW = isMobile ? 2 : 3, PICK_K = Math.round(PER * 0.36), PICK = PICK_ROW * PER + PICK_K;
  const sx = new Float32Array(N), sz = new Float32Array(N);
  const aCol = new Float32Array(N * 3), aEdge = new Float32Array(N * 3);
  // sequenza deterministica di colori a gruppi (come dorsi di libri dello stesso editore)
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let r = 0; r < ROWS; r++) {
    let k = 0, last = -1;
    while (k < PER) {
      let c = Math.floor(rnd() * COLORS.length);
      if (c === last) c = (c + 1) % COLORS.length;
      last = c;
      const len = 2 + Math.floor(rnd() * 5);
      for (let j = 0; j < len && k < PER; j++, k++) {
        const n = r * PER + k, col = COLORS[c];
        sx[n] = (r - PICK_ROW) * ROWX;
        sz[n] = (k - (PER - 1) / 2) * GAP + (r % 2 ? GAP * 0.5 : 0);
        lin(col.hex).toArray(aCol, (N - 1 - n) * 3); lin(col.edge).toArray(aEdge, (N - 1 - n) * 3);
      }
    }
  }
  const ZP = sz[PICK];

  const RZ90 = new M4().makeRotationZ(Math.PI / 2);
  const fieldGeo = cardGeo(86, 54, CR, { seg: 3, bseg: 2 }).applyMatrix4(RZ90);   // stessa carta, in piedi
  fieldGeo.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));
  fieldGeo.setAttribute('aEdge', new THREE.InstancedBufferAttribute(aEdge, 3));
  const fieldMats = [
    cardMat(0, { inst: true, marks: mFront, normal: nFront, chipPaint: true }),
    cardMat(1, { inst: true, marks: mBack, normal: nBack }),
    cardMat(2, { inst: true }),
  ];
  const field = new THREE.InstancedMesh(fieldGeo, fieldMats, N);
  field.frustumCulled = false;
  field.layers.set(1);
  scene.add(field);
  const fm = field.instanceMatrix.array;

  // stato fisico: angolo di caduta (intorno alla base), velocità, verso della caduta in corso, scala
  const ang = new Float32Array(N), vel = new Float32Array(N), dir = new Int8Array(N);
  const until = new Float32Array(N), cool = new Float32Array(N), sc = new Float32Array(N), scT = new Float32Array(N);
  const out = new Float32Array(N), outV = new Float32Array(N);   // anello: quanto la carta è sfilata
  const MAXA = 1.22, GH = GAP / CH, HOLD = 0.6;
  let now = 0;
  function latch(n, d) {
    if (n < 0 || n >= N || cool[n] > now || sc[n] < 0.5) return;
    dir[n] = d; until[n] = now + HOLD; cool[n] = now + HOLD + 1.1;
  }
  function stepRows(dt) {
    let moving = false;
    for (let n = 0; n < N; n++) {
      let a = ang[n], v = vel[n];
      if (dir[n] && now > until[n]) dir[n] = 0;
      if (dir[n]) v += dir[n] * (7 + 46 * Math.abs(Math.sin(a))) * dt;      // cade: la spinta cresce con l'inclinazione
      else v += (-74 * a - 8.2 * v) * dt;                                   // si rialza: molla smorzata
      v = clamp(v, -9, 9);
      a += v * dt;
      if (a > MAXA) { a = MAXA; v = 0; } else if (a < -MAXA) { a = -MAXA; v = 0; }
      ang[n] = a; vel[n] = v;
      const s = sc[n] + (scT[n] - sc[n]) * Math.min(1, dt * 14);
      if (Math.abs(a) > 0.0008 || Math.abs(v) > 0.004 || Math.abs(s - sc[n]) > 0.0005) moving = true;
      sc[n] = s;
    }
    // contatto: una carta inclinata non può attraversare la successiva, quindi la spinge (e se sta cadendo la fa cadere)
    for (let r = 0; r < ROWS; r++) {
      const o = r * PER;
      for (let k = 0; k < PER - 1; k++) {
        const n = o + k, a = ang[n];
        if (a > 0.02) {
          const need = Math.atan(Math.tan(a) - GH);
          if (ang[n + 1] < need) { ang[n + 1] = need; if (vel[n + 1] < vel[n]) vel[n + 1] = vel[n]; if (dir[n] > 0) latch(n + 1, 1); }
        }
      }
      for (let k = PER - 1; k > 0; k--) {
        const n = o + k, a = ang[n];
        if (a < -0.02) {
          const need = -Math.atan(Math.tan(-a) - GH);
          if (ang[n - 1] > need) { ang[n - 1] = need; if (vel[n - 1] > vel[n]) vel[n - 1] = vel[n]; if (dir[n] < 0) latch(n - 1, -1); }
        }
      }
    }
    return moving;
  }
  function writeRows() {
    for (let n = 0; n < N; n++) {
      const o = (N - 1 - n) * 16, s = n === PICK ? 0 : sc[n], c = Math.cos(ang[n]) * s, si = Math.sin(ang[n]) * s;
      fm[o] = s; fm[o + 5] = c; fm[o + 6] = si; fm[o + 9] = -si; fm[o + 10] = c;
      fm[o + 12] = sx[n]; fm[o + 13] = c * CH / 2; fm[o + 14] = sz[n] + si * CH / 2; fm[o + 15] = 1;
    }
    field.instanceMatrix.needsUpdate = true;
  }

  // anello finale: le stesse carte disposte a elica intorno al titolo
  const RING = isMobile ? { R: 330, turns: 2, h: 150 } : { R: 400, turns: 2, h: 110 };
  const rp = [], rq = [], rr = [];
  for (let n = 0; n < N; n++) {
    const th = (n / N) * Math.PI * 2 * RING.turns;
    rp.push(new V3(Math.sin(th) * RING.R, (0.5 - n / N) * RING.h, Math.cos(th) * RING.R));
    rr.push(new V3(Math.sin(th), 0, Math.cos(th)));
    rq.push(new Quat().setFromAxisAngle(new V3(0, 1, 0), th + Math.PI / 2));
  }
  const ringBase = isMobile
    ? new Quat().setFromEuler(new THREE.Euler(0, 52 * DEG, 90 * DEG, 'YXZ'))
    : new Quat().setFromEuler(new THREE.Euler(-10 * DEG, 0, 6 * DEG));
  const ringQ = new Quat(), tq = new Quat(), tp = new V3(), ts = new V3(), tm = new M4(), yAxis = new V3(0, 1, 0);
  const proj = new V3();
  function ringMatrix(n, extra, s, m) {
    tp.copy(rp[n]).addScaledVector(rr[n], extra * 46); tp.y += extra * 10;
    tp.applyQuaternion(ringQ);
    tq.copy(ringQ).multiply(rq[n]);
    return m.compose(tp, tq, ts.set(s, s, s));
  }
  function stepRing(dt, S) {
    let moving = false;
    const built = clamp(S.fine * 1.25) * (N + 6);
    const px = S.ptr.x, py = S.ptr.y, hot = S.ptr.on && S.ptrAge < 1.4;
    for (let n = 0; n < N; n++) {
      const on = n < built ? 1 : 0;
      let target = on ? 0 : 1.6;
      if (on && hot && sc[n] > 0.5) {
        proj.copy(rp[n]).applyQuaternion(ringQ).project(camera);
        const dx = (proj.x * 0.5 + 0.5) * vw - px, dy = (-proj.y * 0.5 + 0.5) * vh - py;
        target = Math.exp(-(dx * dx + dy * dy) / (isMobile ? 3600 : 6400)) * (proj.z < 0.985 ? 1 : 0.5);
      }
      if (reduced) { out[n] = target; outV[n] = 0; sc[n] = on; continue; }
      outV[n] += ((target - out[n]) * 90 - outV[n] * 12) * dt;
      out[n] += outV[n] * dt;
      const s = sc[n] + (on - sc[n]) * Math.min(1, dt * 10);
      if (Math.abs(outV[n]) > 0.002 || Math.abs(s - sc[n]) > 0.0005) moving = true;
      sc[n] = s;
    }
    return moving;
  }
  function writeRing() {
    for (let n = 0; n < N; n++) ringMatrix(n, out[n], n === PICK ? 0 : sc[n], tm).toArray(fm, (N - 1 - n) * 16);
    field.instanceMatrix.needsUpdate = true;
  }

  /* ---------------------------------------------------------------------------------------
     CARTA PROTAGONISTA
     Intera: un guscio smussato (fronte, retro, filo del bordo) + chip in metallo.
     Esplosa: corpo, bordo (anello), foglio delle incisioni, chip: quattro strati veri lungo la normale.
     --------------------------------------------------------------------------------------- */
  const cFront = cardMat(0, { marks: mFront, normal: nFront });
  const cBack = cardMat(1, { marks: mBack, normal: nBack });
  const cEdge = cardMat(2);
  const cSide = cardMat(2, { baseSide: true });
  const cSheet = cardMat(0, { marks: mFront, normal: nFront, sheet: true });
  const chipMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: chipMap, metalness: 1, roughness: 0.3, normalMap: chipNor, normalScale: new THREE.Vector2(0.8, 0.8),
    anisotropy: 0.55, anisotropyRotation: 0, envMapIntensity: 1.25,
  });
  chipMat.color.copy(lin('#d6b26b'));
  chipMat.onBeforeCompile = (sh) => {
    sh.uniforms.uDim = U.uDim;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDim;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= uDim;');
  };
  const card = new THREE.Group();
  card.matrixAutoUpdate = false;
  const mesh = (geo, mats, cast = true) => {
    const m = new THREE.Mesh(geo, mats);
    m.layers.set(2); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true;
    return m;
  };
  const shell = mesh(cardGeo(86, 54, CR), [cFront, cBack, cEdge]);
  const body = mesh(cardGeo(86 - RIM * 2 - 0.1, 54 - RIM * 2 - 0.1, CR - RIM, { b: 0.12, bt: 0.12, t: T - 0.02 }), [cFront, cBack, cSide]);
  const rim = mesh(cardGeo(86, 54, CR, { hole: [86 - RIM * 2, 54 - RIM * 2, CR - RIM] }), [cFront, cBack, cEdge]);
  const sheetM = mesh(new THREE.ShapeGeometry(roundRect(86 - RIM * 2, 54 - RIM * 2, CR - RIM), 8), cSheet, false);
  {   // UV del foglio = posizione sulla carta intera
    const p = sheetM.geometry.attributes.position, uv = sheetM.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 86 + 0.5, p.getY(i) / 54 + 0.5);
  }
  sheetM.receiveShadow = false; sheetM.renderOrder = 2;
  const chipGeo = cardGeo(CHIP_W, CHIP_H, 1.5, { t: CHIP_T, b: 0.18, bt: 0.1, seg: 5, bseg: 2, uvW: CHIP_W, uvH: CHIP_H });
  const chip = mesh(chipGeo, [chipMat, chipMat, chipMat]);
  const CHIP_Z = T / 2 - CHIP_T / 2 + 0.03;
  chip.position.set(CHIP[0], CHIP[1], CHIP_Z);
  card.add(shell, body, rim, sheetM, chip);
  scene.add(card);

  // ombra di contatto morbida: la sagoma della carta, sfocata, su un piano dietro di lei
  const SM = 18;   // margine (mm) per la sfocatura
  const shC = mkCanvas(512, Math.round(512 * (54 + SM * 2) / (86 + SM * 2)));
  {
    const g = shC.getContext('2d'), k = shC.width / (86 + SM * 2), W = shC.width, H = shC.height;
    const shape = (a, blur) => {
      g.save(); g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = blur; g.shadowOffsetX = W * 2;
      g.beginPath(); g.roundRect(SM * k - W * 2, SM * k, 86 * k, 54 * k, CR * k); g.fill(); g.restore();
    };
    shape(0.55, 26 * (W / 512)); shape(0.55, 26 * (W / 512)); shape(0.5, 7 * (W / 512));
  }
  const shTex = new THREE.CanvasTexture(shC);
  const shadowU = { uA: { value: 0 }, uMap: { value: shTex } };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(86 + SM * 2, 54 + SM * 2), new THREE.ShaderMaterial({
    uniforms: shadowU, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uA; uniform sampler2D uMap; varying vec2 vUv; void main() { gl_FragColor = vec4(.06, .05, .04, texture2D(uMap, vUv).a * uA); }',
  }));
  shadow.matrixAutoUpdate = false; shadow.frustumCulled = false; shadow.layers.set(2); shadow.renderOrder = -1;
  scene.add(shadow);

  /* ---------------------------------------------------------------------------------------
     LUCI
     --------------------------------------------------------------------------------------- */
  // campo (spazio mondo): chiave alta e un po' davanti, così una carta che cade si accende mentre si sdraia
  const FKEY_DIR = new V3(-0.38, 1, 0.5).normalize();
  const fKey = new THREE.DirectionalLight(0xfff1e0, 2.3);
  fKey.position.copy(FKEY_DIR).multiplyScalar(600); fKey.layers.set(1);
  const fFill = new THREE.DirectionalLight(0xdfe6ff, 0.5);
  fFill.position.set(0.6, 0.35, -0.7).multiplyScalar(600); fFill.layers.set(1);
  const fPtr = new THREE.PointLight(0xfff6ea, 0, 460, 0); fPtr.layers.set(1);   // la luce del puntatore sopra le file
  // gemelle per la protagonista quando sta in fila con le altre (stessa luce delle vicine)
  const fKey2 = fKey.clone(); fKey2.layers.set(2);
  const fFill2 = fFill.clone(); fFill2.layers.set(2);
  scene.add(fKey, fFill, fPtr, fKey2, fFill2, fKey.target);
  fKey2.target = fKey.target; fFill2.target = fKey.target; fFill.target = fKey.target;
  // studio (spazio camera): chiave che fa ombra, controluce sul bordo, riflesso che segue il puntatore
  const KEY_DIR = new V3(-0.5, 0.72, 0.6).normalize();
  const cKey = new THREE.DirectionalLight(0xfff4e8, 2.4);
  cKey.layers.set(2); cKey.castShadow = true;
  cKey.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  const cRim = new THREE.DirectionalLight(0xe4ebff, 1.1); cRim.layers.set(2);
  const cPtr = new THREE.PointLight(0xffffff, 0, 0, 0); cPtr.layers.set(2);
  camera.add(cKey, cKey.target, cRim, cRim.target, cPtr);
  const ptrL = { x: 0.3, y: 0.3, a: 0, fx: 0, fz: 0, fa: 0 };

  // colore sul materiale: il nuovo colore attraversa la carta
  let colNow = byId[chosen] || COLORS[2], wipeTween = null;
  const putCol = (c, s) => { U['uCol' + s].value.set(c.hex); U['uEdge' + s].value.set(c.edge); U['uInk' + s].value.set(c.ink); };
  putCol(colNow, 'A'); putCol(colNow, 'B');
  function setColor(id, instant) {
    const c = byId[id];
    if (!c || c === colNow) return;
    if (wipeTween) { wipeTween.kill(); wipeTween = null; }
    putCol(colNow, 'A'); U.uWipe.value = 0;
    colNow = c;
    putCol(c, 'B');
    if (instant || reduced) { putCol(c, 'A'); kick(0.2); return; }
    wipeTween = gsap.to(U.uWipe, { value: 1, duration: 0.65, ease: 'power2.inOut', onComplete: () => { putCol(c, 'A'); U.uWipe.value = 0; wipeTween = null; } });
  }

  /* ---------------------------------------------------------------------------------------
     CAMERE
     --------------------------------------------------------------------------------------- */
  const orbit = (tx, ty, tz, yaw, pitch, D, fn, ff) => [
    tx + D * Math.sin(yaw * DEG) * Math.cos(pitch * DEG), ty + D * Math.sin(pitch * DEG), tz + D * Math.cos(yaw * DEG) * Math.cos(pitch * DEG),
    tx, ty, tz, fn, ff];
  const LOAD_D = CH / (2 * Math.tan((FOV * DEG) / 2) * 0.34);     // la carta dell'apertura è alta il 34% dello schermo
  // il fronte della carta sta T/2 davanti al suo centro: la camera arretra di tanto, così il fronte misura esattamente il 34%
  const CAM = isMobile ? {
    load: [0, CH / 2, ZP + LOAD_D + T / 2, 0, CH / 2, ZP, 600, 2400],
    hero: orbit(-10, 265, 70, 36, 29, 620, 430, 1450),
    dive: [55, 230, 640, 30, 20, 300, 220, 1200],
    fly: [55, 165, ZP + 290, 6, 36, ZP, 170, 1000],
    back: [60, 620, ZP + 420, 0, 0, ZP - 60, 900, 3000],
    ring: [0, 60, 1180, 0, 0, 0, 900, 1900],
  } : {
    load: [0, CH / 2, ZP + LOAD_D + T / 2, 0, CH / 2, ZP, 600, 2400],
    hero: orbit(60, 320, 30, 39, 26, 900, 650, 2100),
    dive: [55, 215, 700, 30, 20, 340, 220, 1250],
    fly: [55, 150, ZP + 270, 4, 36, ZP, 160, 1000],
    back: [190, 560, ZP + 480, -40, 0, ZP - 120, 900, 3000],
    ring: [0, 770, 840, 0, -40, 0, 880, 1800],
  };
  const pathKeys = [[0, CAM.hero], [0.28, CAM.dive], [1, CAM.fly]];
  const cs = new Float32Array(8), cb = new Float32Array(8), look = new V3();
  const I = { on: true, cam: 0, fall: 0, lock: true, wave: -1 };   // apertura

  /* ---------------------------------------------------------------------------------------
     POSE DELLA CARTA PROTAGONISTA
     --------------------------------------------------------------------------------------- */
  const mkPose = () => ({ p: new V3(), q: new Quat(), s: 1, e1: 0, e2: 0, e3: 0, sh: 0, shx: 0, shy: 0, dim: 1, inF: 0 });
  const P = mkPose(), PA = mkPose(), PB = mkPose(), slotPose = mkPose();
  const eu = new THREE.Euler(), q1 = new Quat(), m1 = new M4(), m2 = new M4(), v1 = new V3(), v2 = new V3();
  /** Posa libera: centro in pixel dal centro dello schermo (y verso il basso), larghezza in pixel, rotazione Eulero YXZ in gradi */
  function free(o, x, y, w, ry, rx, rz, fx = 0, fy = 0) {
    o.q.setFromEuler(eu.set(rx * DEG, ry * DEG, rz * DEG, 'YXZ'));
    const k = ZF / focal, s = (w * k) / 86;
    v1.set(fx, fy, 0).applyQuaternion(o.q);          // punto della carta che deve stare al centro (per i primi piani)
    o.p.set(x * k - v1.x * s, -y * k - v1.y * s, -ZF);
    o.s = s; o.e1 = o.e2 = o.e3 = 0; o.sh = 0; o.shx = 0; o.shy = 0; o.dim = 1; o.inF = 0;
    return o;
  }
  /** Posa nel campo: la matrice del posto in fila (o nell'anello) portata nello spazio della camera */
  function fromWorld(o, m) {
    m1.multiplyMatrices(camera.matrixWorldInverse, m).multiply(RZ90);
    m1.decompose(o.p, o.q, v2);
    o.s = v2.x; o.e1 = o.e2 = o.e3 = 0; o.sh = 0; o.inF = 1;
    const d = -o.p.z;
    o.dim = (1 - ease(span(d, FU.uFogN.value, FU.uFogF.value))) * FU.uDimF.value;
    return o;
  }
  function mixPose(a, b, t) {
    if (t <= 0) return a;
    a.p.lerp(b.p, t); a.q.slerp(b.q, t); a.s = lerp(a.s, b.s, t);
    a.e1 = lerp(a.e1, b.e1, t); a.e2 = lerp(a.e2, b.e2, t); a.e3 = lerp(a.e3, b.e3, t);
    a.sh = lerp(a.sh, b.sh, t); a.shx = lerp(a.shx, b.shx, t); a.shy = lerp(a.shy, b.shy, t); a.dim = lerp(a.dim, b.dim, t);
    a.inF = lerp(a.inF, b.inF, t);
    return a;
  }
  // scena "scelta": chiavi [ry, rx, rz, ingrandimento, fuocoX, fuocoY] lungo lo scroll della sezione
  const KA = [
    [0.40, [-26, 6, -4, 1, 0, 0]],
    [0.50, [16, 4, -3, 1, 0, 0]],
    [0.58, [26, -8, 0, 2.6, CHIP[0], CHIP[1]]],        // primo piano: chip
    [0.66, [-18, 10, 0, 2.3, -22, -19]],               // primo piano: incisione
    [0.75, [74, 6, 0, 2.2, 43, 0]],                    // primo piano: bordo, quasi di taglio
    [0.80, [100, 4, 0, 2.2, 43, 0]],
    [0.89, [194, 2, 3, 1, 0, 0]],                      // retro
    [1.00, [168, 2, 2, 1, 0, 0]],
  ];
  const ka = new Float32Array(6);

  /* ---------------------------------------------------------------------------------------
     FOTOGRAMMA
     --------------------------------------------------------------------------------------- */
  let awake = 0, lastMode = '', lastFlyK = null, idleAt = 3, lastHitK = -1, lastHitZ = 0;
  const kick = (sec = 0.5) => { awake = Math.max(awake, now + sec); };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const stats = { frames: 0, ms: 0 };

  function hitRows(S) {
    ndc.set((S.ptr.x / vw) * 2 - 1, -(S.ptr.y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.y > -0.02) return;
    const t = (56 - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    const r = Math.round(x / ROWX + PICK_ROW);
    if (r < 0 || r >= ROWS || Math.abs(x - (r - PICK_ROW) * ROWX) > 34) return;
    const k = Math.round((z - (r % 2 ? GAP * 0.5 : 0)) / GAP + (PER - 1) / 2);
    if (k < 0 || k >= PER) return;
    const n = r * PER + k;
    if (n === lastHitK) return;
    latch(n, lastHitK >= 0 && z > lastHitZ + 2 ? 1 : -1);     // cade nel verso in cui passa il puntatore
    lastHitK = n; lastHitZ = z;
  }
  /** Luce del puntatore sulle file: segue il punto del pavimento sotto il cursore (o il dito) */
  function aimFieldLight(S, dt) {
    let target = 0;
    if (S.ptr.on && S.ptrAge < 2.5) {
      ndc.set((S.ptr.x / vw) * 2 - 1, -(S.ptr.y / vh) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const o = ray.ray.origin, d = ray.ray.direction;
      if (d.y < -0.02) {
        const t = (40 - o.y) / d.y;
        ptrL.fx = lerp(ptrL.fx, o.x + d.x * t, ptrL.fa > 0.02 ? Math.min(1, dt * 9) : 1);
        ptrL.fz = lerp(ptrL.fz, o.z + d.z * t, ptrL.fa > 0.02 ? Math.min(1, dt * 9) : 1);
        target = 1;
      }
    }
    const a = ptrL.fa + (target - ptrL.fa) * Math.min(1, dt * 4);
    const moving = Math.abs(a - ptrL.fa) > 0.003;
    ptrL.fa = a;
    fPtr.position.set(ptrL.fx, 150, ptrL.fz);
    fPtr.intensity = a * 5;
    return moving;
  }

  function frame(S, dt) {
    now += dt;
    const top = S.top;
    const mode = top.chiaro > 0 ? 'rows' : top.fine < vh ? 'ring' : 'off';
    if (mode !== lastMode) {
      if (mode === 'ring') { for (let n = 0; n < N; n++) { sc[n] = 0; out[n] = 1.6; outV[n] = 0; } }
      if (mode === 'rows' && !I.on) { for (let n = 0; n < N; n++) { sc[n] = scT[n] = 1; ang[n] = vel[n] = 0; dir[n] = 0; } }
      lastMode = mode; kick(1);
    }
    if (S.moved) kick(0.6);

    // ---- stato della scena "scelta"
    const sp = S.sp;
    const rise = mode === 'rows' ? ease(span(sp, 0.30, 0.40)) : 0;
    const q = mode === 'rows' ? ease(span(sp, 0.36, 0.5)) : 1;

    // ---- camera
    if (mode === 'ring') {
      cs.set(CAM.ring);
      ringQ.copy(ringBase).multiply(q1.setFromAxisAngle(yAxis, S.ring));
    } else {
      track(pathKeys, clamp(S.hero * 0.28 + span(sp, 0, 0.3) * 0.72), cs);
      if (q > 0) for (let i = 0; i < 8; i++) cs[i] = lerp(cs[i], CAM.back[i], q);
      if (I.cam < 1) { cb.set(CAM.load); for (let i = 0; i < 8; i++) cs[i] = lerp(cb[i], cs[i], I.cam); }
    }
    const calm = (1 - q * 0.6) * (I.on ? I.cam : 1);
    camera.position.set(cs[0] + S.ptr.sx * 16 * calm, cs[1] - S.ptr.sy * 9 * calm, cs[2]);
    camera.lookAt(look.set(cs[3], cs[4], cs[5]));
    camera.updateMatrixWorld();
    FU.uFogN.value = cs[6]; FU.uFogF.value = cs[7];
    FU.uDimF.value = mode === 'rows' ? lerp(1, 0.2, q) : 1;

    // ---- fisica del campo
    let moving = false;
    if (mode === 'rows') {
      if (!I.on && !reduced) {
        if (S.ptr.on && S.moved && S.ptrAge < 0.2 && q < 0.5) { hitRows(S); idleAt = now + 2.6; }
        // al volo tra le file le carte cadono davanti alla camera, come spostate dall'aria
        if (sp > 0.02 && sp < 0.3) {
          const k = Math.round((camera.position.z - 120) / GAP + (PER - 1) / 2);
          if (lastFlyK !== null && k < lastFlyK) for (let j = lastFlyK - 1; j >= k; j--) { latch(PICK_ROW * PER + j, -1); latch((PICK_ROW + 1) * PER + j, -1); }
          lastFlyK = k; idleAt = now + 2.6;
        } else lastFlyK = null;
        // a riposo, un domino parte da solo ogni tanto
        if (now > idleAt && S.hero < 0.6 && sp < 0.02) {
          const r = Math.floor(Math.random() * ROWS);
          latch(r * PER + PER - 2 - Math.floor(Math.random() * 6), -1);
          idleAt = now + 2.2 + Math.random() * 1.6; kick(3);
        }
      }
      if (I.wave >= 0) {       // apertura: l'onda parte dalla carta caduta e mette in piedi le file
        for (let n = 0; n < N; n++) {
          if (scT[n]) continue;
          const dk = (n % PER) - PICK_K, dr = Math.floor(n / PER) - PICK_ROW;
          if (Math.hypot(dk, dr * 7) < I.wave) { scT[n] = 1; ang[n] = dk < 0 || (dk === 0 && dr < 0) ? -1.05 : 1.05; vel[n] = 0; dir[n] = 0; cool[n] = now + 1.2; }
        }
      }
      if (I.lock) { ang[PICK] = I.fall; vel[PICK] = 0; dir[PICK] = 0; }
      moving = stepRows(dt);
      if (I.lock) ang[PICK] = I.fall;
      if (now < awake || moving) writeRows();
      if (!I.on && aimFieldLight(S, dt)) moving = true;
    } else if (mode === 'ring') {
      moving = stepRing(dt, S) || !reduced;
      writeRing();
      fPtr.intensity = 0; ptrL.fa = 0;
    } else { fPtr.intensity = 0; ptrL.fa = 0; }
    // riflesso del puntatore sulla carta: insegue il puntatore con un po' di ritardo
    const pa = S.ptr.on ? 1 : 0.35;
    const lx = (S.ptr.on ? S.ptr.x / vw : 0.3) - 0.5, ly = (S.ptr.on ? S.ptr.y / vh : 0.25) - 0.5;
    const kk = Math.min(1, dt * 10);
    const dl = Math.abs(lx - ptrL.x) + Math.abs(ly - ptrL.y) + Math.abs(pa - ptrL.a);
    ptrL.x += (lx - ptrL.x) * kk; ptrL.y += (ly - ptrL.y) * kk; ptrL.a += (pa - ptrL.a) * kk;
    if (dl > 0.002) moving = true;
    if (!(now < awake || moving || wipeTween || I.on)) return false;
    const t0 = performance.now();

    // ---- pose: ogni scena dice dove vuole la carta, i confini tra le sezioni le fondono
    const mob = isMobile, ptx = S.ptr.sx, pty = S.ptr.sy, drag = S.drag / DEG;
    if (mode === 'ring') {
      fromWorld(P, ringMatrix(PICK, 0.55 + out[PICK] * 0.4, 1, m2));
    } else {
      // A. in fila, poi fuori, poi tra le dita
      const a = ang[PICK], c = Math.cos(a), s = Math.sin(a), h = CH / 2 + rise * CH * 0.95;
      m2.set(1, 0, 0, sx[PICK], 0, c, -s, c * h, 0, s, c, ZP + s * h, 0, 0, 0, 1);
      fromWorld(P, m2);
      P.inF = 1 - rise;
      if (q > 0) {
        track(KA, sp, ka);
        const bw = mob ? vw * 0.84 : Math.min(vw * 0.4, vh * 0.66 * 1.586), near = clamp((ka[3] - 1) / 1.2);
        const settle = span(q, 0.7, 1);
        free(PA, lerp(mob ? 0 : vw * 0.2, 0, near), lerp(mob ? vh * 0.17 : vh * 0.02, 0, near) - Math.sin(q * Math.PI) * vh * 0.06, bw * ka[3],
          ka[0] + (drag + ptx * 10) * settle, ka[1] - pty * 7 * settle, ka[2], ka[4], ka[5]);
        mixPose(P, PA, q);
      }
    }
    // B. chiaro: arriva girando, passa dietro al telefono, tocca
    const bB = ease(clamp(1 - top.chiaro / vh));
    if (bB > 0 && top.manifesto > 0) {
      const ph = S.phone, t = ease(span(S.chiaro, 0.12, 0.5)), bump = Math.sin(span(S.chiaro, 0.5, 0.62) * Math.PI);
      const k = 0.06 * bump;
      free(PB, ph.x + lerp(mob ? -1.5 : -1.7, mob ? -0.66 : -0.6, t) * ph.w + k * ph.w, ph.y + lerp(-0.6, mob ? 0.16 : 0.5, t) * ph.w - k * ph.w * 0.5, ph.w * (mob ? 0.86 : 0.92),
        lerp(170, 360, t) + ptx * 8, lerp(28, 0, t) - pty * 5, lerp(24, -14, t) + bump * 4);
      PB.sh = 0.16; PB.shx = 0.07; PB.shy = 0.1;
      mixPose(P, PB, bB);
    }
    // C. manifesto: attraversa la sezione facendo un giro intero su se stessa
    const bC = ease(clamp(1 - top.manifesto / vh));
    if (bC > 0 && top.colori > 0) {
      const p = S.manifesto, w = mob ? 250 : clamp(vw * 0.36, 240, 560);
      free(PB, lerp(-0.05, 0.05, p) * vw, top.manifesto + S.manH / 2 - vh / 2 + lerp(-0.3, 0.3, p) * vh, w,
        lerp(250, 392, p) + ptx * 8 + drag, 14, lerp(-30, 18, p));
      PB.sh = 0.18; PB.shx = 0.06; PB.shy = 0.085;
      mixPose(P, PB, bC);
    }
    // D. colori: in piedi, un giro per colore
    const bD = ease(clamp(1 - top.colori / vh));
    if (bD > 0 && top.strati > 0) {
      const u = S.colU, j = Math.floor(u), spin = 360 * (j + ease(ease(u - j)));
      const hgt = mob ? Math.min(vh * 0.4, vw * 0.74 * 1.586) : vh * 0.52;
      free(PB, 0, mob ? -vh * 0.035 : vh * 0.035, hgt, spin + drag + ptx * 14, -6 - pty * 8, 90);
      PB.q.setFromEuler(eu.set((-6 - pty * 8) * DEG, (spin + drag + ptx * 14 + 8) * DEG, 0, 'YXZ')).multiply(q1.setFromAxisAngle(v1.set(0, 0, 1), Math.PI / 2));
      mixPose(P, PB, bD);
    }
    // E. strati: sdraiata, si apre in quattro
    const bE = ease(clamp(1 - top.strati / vh));
    if (bE > 0 && top.fine > 0) {
      const p = S.strati, st = S.stage, w = mob ? Math.min(st.w * 0.62, 230) : clamp(vw * 0.34, 250, 540);
      const backT = 1 - ease(span(p, 0.88, 1));
      free(PB, st.x, st.y + (mob ? 10 : 30), w, 0, 0, 0);
      PB.q.setFromEuler(eu.set((-57 + pty * 5) * DEG, 0, 0)).multiply(q1.setFromAxisAngle(v1.set(0, 0, 1), (-28 - p * 150 + ptx * 7 + drag) * DEG));
      PB.e1 = ease(span(p, 0.10, 0.36)) * backT; PB.e2 = ease(span(p, 0.26, 0.52)) * backT; PB.e3 = ease(span(p, 0.42, 0.68)) * backT;
      const lift = ease(span(p, 0, 0.16)) * backT;
      PB.sh = 0.13; PB.shx = 0.03 + lift * 0.06; PB.shy = 0.05 + lift * 0.1;
      mixPose(P, PB, bE);
    }
    // F. fine: dalla posa degli strati torna al suo posto nell'anello (un po' sfilata)
    if (mode === 'ring') {
      const bF = ease(clamp(1 - top.fine / vh));
      if (bF > 0 && bF < 1) mixPose(P, fromWorld(slotPose, ringMatrix(PICK, 0.55 + out[PICK] * 0.4, 1, m2)), bF);
    }

    // ---- applica la posa
    m1.compose(P.p, P.q, v1.set(P.s, P.s, P.s));
    card.matrix.multiplyMatrices(camera.matrixWorld, m1);
    const G = 13, ex = P.e1 + P.e2 + P.e3 > 0.002;
    shell.visible = !ex; body.visible = rim.visible = ex; sheetM.visible = ex && P.e2 > 0.002;
    rim.position.z = P.e1 * G;
    sheetM.position.z = T / 2 + 0.02 + P.e2 * G * 2;
    chip.position.z = CHIP_Z + P.e3 * G * 3;
    U.uSheet.value = clamp(P.e2 * 3);
    U.uDim.value = P.dim;
    U.uInField.value = P.inF;
    U.uFill.value = I.on ? clamp(S.load == null ? 1 : S.load) * 1.004 + (S.load >= 1 ? 0.02 : 0) : 1.02;
    const gv = U.uGroove.value * (1 - clamp(P.e2 * 3));
    cFront.normalScale.set(gv, gv); cBack.normalScale.set(U.uGroove.value, U.uGroove.value);
    card.updateMatrixWorld(true);

    // luci: in fila la carta prende la luce delle vicine, in mano quella di studio
    const inF = P.inF;
    fKey2.intensity = fKey.intensity * inF; fFill2.intensity = fFill.intensity * inF;
    cKey.intensity = 1.35 * (1 - inF); cRim.intensity = 0.7 * (1 - inF);
    v1.copy(KEY_DIR).multiplyScalar(260 * P.s).add(P.p);
    cKey.position.copy(v1); cKey.target.position.copy(P.p);
    cRim.position.set(P.p.x + 140 * P.s, P.p.y + 30 * P.s, P.p.z - 160 * P.s); cRim.target.position.copy(P.p);
    const sc_ = cKey.shadow.camera, R = 62 * P.s;
    sc_.left = -R; sc_.right = R; sc_.top = R; sc_.bottom = -R; sc_.near = 140 * P.s; sc_.far = 400 * P.s;
    sc_.updateProjectionMatrix();
    cKey.shadow.bias = -0.0025; cKey.shadow.normalBias = 0.12 * P.s;
    // riflesso: luce davanti alla carta, messa in modo che il punto lucido cada sotto il puntatore
    const k = ZF / focal, d = 70 * Math.max(0.6, P.s);
    cPtr.position.set(ptrL.x * vw * k * (ZF + d) / ZF, -ptrL.y * vh * k * (ZF + d) / ZF, -ZF + d);
    cPtr.intensity = 0.7 * ptrL.a;

    shadowU.uA.value = Math.min(0.62, P.sh * 3.2);
    shadow.visible = P.sh > 0.004;
    if (shadow.visible) {
      // sagoma schiacciata su un piano dietro la carta e riportata alla stessa grandezza apparente
      const zc = P.p.z, zb = zc - 70 * P.s, kz = zb / zc, w = 86 * P.s;
      m2.makeScale(1, 1, 0).multiply(m1);
      m2.elements[12] = (m2.elements[12] + P.shx * w) * kz; m2.elements[13] = (m2.elements[13] - P.shy * w) * kz; m2.elements[14] = zb;
      for (const i of [0, 1, 4, 5, 8, 9]) m2.elements[i] *= kz;
      shadow.matrix.multiplyMatrices(camera.matrixWorld, m2);
      shadow.matrixWorld.copy(shadow.matrix);
    }

    // ---- disegna: il campo solo nella parte di schermo dove la pagina è nera, la carta dappertutto
    renderer.setScissorTest(false);
    renderer.clear();
    if (mode !== 'off') {
      const y0 = mode === 'rows' ? 0 : Math.max(0, top.fine), y1 = mode === 'rows' ? Math.min(vh, top.chiaro) : vh;
      if (y1 > y0) {
        renderer.setScissorTest(true);
        renderer.setScissor(0, vh - y1, vw, y1 - y0);
        camera.layers.set(1);
        renderer.render(scene, camera);
        renderer.setScissorTest(false);
      }
    }
    camera.layers.set(2);
    renderer.shadowMap.needsUpdate = inF < 0.999;
    renderer.render(scene, camera);
    stats.frames++; stats.ms += performance.now() - t0;
    return true;
  }

  /* ---------------------------------------------------------------------------------------
     APERTURA
     --------------------------------------------------------------------------------------- */
  // prima dell'apertura: in scena c'è solo la carta protagonista, in piedi, vista di fronte
  for (let n = 0; n < N; n++) { sc[n] = scT[n] = 0; }
  sc[PICK] = scT[PICK] = 1;
  function showAll() {
    for (let n = 0; n < N; n++) { sc[n] = scT[n] = 1; ang[n] = vel[n] = 0; dir[n] = 0; }
    I.on = false; I.cam = 1; I.lock = false; I.wave = -1; I.fall = 0;
    U.uGroove.value = 1;
    kick(1);
  }
  /** Sequenza dopo il 100%: anticipo, caduta, onda che disegna le file, camera che sale. Restituisce la timeline. */
  function intro() {
    const tl = gsap.timeline({ onComplete: () => { I.on = false; kick(2); } });
    tl.to(I, { fall: 0.16, duration: 0.42, ease: 'power2.out' }, 0)                 // anticipo: si tira indietro
      .to(I, { fall: -1.2, duration: 0.5, ease: 'power3.in' }, 0.42)                // colpo: cade in avanti
      .set(I, { wave: 0 }, 0.9)
      .to(I, { wave: isMobile ? 46 : 52, duration: 1.5, ease: 'power1.out' }, 0.9)  // l'onda mette in piedi le file
      .to(I, { cam: 1, duration: 2.5, ease: 'power3.inOut' }, 0.5)                  // la camera sale alla vista delle file
      .call(() => { I.lock = false; vel[PICK] = 0; }, null, 1.25)                   // la carta si rialza con le altre
      .to(U.uGroove, { value: 1, duration: 0.9, ease: 'power2.out' }, 0.2);         // le incisioni affiorano mentre cade
    return tl;
  }

  // shader compilati durante il caricamento (contano nel contatore), non al primo fotogramma dell'apertura
  const ready = (async () => {
    try {
      await new Promise((r) => setTimeout(r, 0));
      camera.layers.set(1); renderer.compile(scene, camera);
      await new Promise((r) => setTimeout(r, 0));
      camera.layers.set(2); renderer.compile(scene, camera);
    } catch (e) { /* compilazione al volo al primo fotogramma */ }
  })();

  return { frame, resize, setColor, intro, showAll, redraw: () => { drawTextures(); kick(0.3); }, kick, renderer, ready, stats };
}
