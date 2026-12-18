// Two Buttons Lab, 10 Carta: un foglio di carta spessa appoggiato su un tavolo chiaro.
// Il foglio è un piano molto suddiviso: il vertex shader lo avvolge attorno a un cilindro (page curl) la cui linea di
// piega è perpendicolare al trascinamento, così il punto afferrato segue il dito e la parte piegata si ribalta sopra
// il resto mostrando il retro (più chiaro, con la stampa che traspare al contrario). Le normali sono calcolate sulla
// curva, quindi la luce scorre sulla piega; ombre portate e autoombra arrivano dalla shadow map (stessa deformazione
// nel materiale di profondità), più un'occlusione morbida sotto il lembo. Rilasciato, il foglio ricade con un piccolo
// rimbalzo smorzato. Al nuovo testo un foglio nuovo scivola sopra il vecchio.
import { THREE, gsap, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const debug = new URLSearchParams(location.search).has('debug'); // letto prima che il Lab riscriva l'indirizzo
const lab = initLab({ id: '10', hint: 'Afferra il foglio da un angolo o da un bordo e piegalo. Lascialo: ricade.' });
const body = document.body;

const DIST = 10;          // distanza della camera dal tavolo
const TILT = 0.09;        // inclinazione della camera (rad): il tavolo si vede appena di scorcio
const FOV = 26;
const SQRT2 = Math.SQRT2;

/* ------------------------------------------------------------------ */
/* Deformazione del foglio (comune a materiale e ombra)                */
/* ------------------------------------------------------------------ */
const CURL_GLSL = /* glsl */`
  uniform vec2 uDir;    // direzione verso il lato afferrato (unitaria)
  uniform float uO;     // posizione della linea di piega lungo uDir
  uniform float uR;     // raggio della piega
  uniform float uOn;    // 1 se il foglio è piegato
  varying float vS;     // coordinata lungo la piega (per l'occlusione)
  vec3 curlP(vec3 p, out vec3 n) {
    n = vec3(0.0, 0.0, 1.0);
    float s = dot(p.xy, uDir) - uO;
    vS = s;
    if (uOn < 0.5 || s <= 0.0) return p;
    vec2 along = p.xy - uDir * dot(p.xy, uDir); // componente parallela alla linea di piega
    float halfC = 3.14159265 * uR;
    if (s < halfC) {
      float th = s / uR;
      n = vec3(-uDir * sin(th), cos(th));
      return vec3(along + uDir * (uO + uR * sin(th)), p.z + uR * (1.0 - cos(th)));
    }
    n = vec3(0.0, 0.0, -1.0);
    return vec3(along + uDir * (uO - (s - halfC)), p.z + 2.0 * uR);
  }
`;

/* ------------------------------------------------------------------ */
/* Texture procedurali                                                 */
/* ------------------------------------------------------------------ */
function rng(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// carta: bianco caldo con nuvole di fibra appena visibili
function paperCanvas(w, h, seed) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    const x = r() * w, y = r() * h, rad = (0.1 + r() * 0.35) * Math.max(w, h);
    const light = r() < 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, light ? 'rgba(255,255,252,0.25)' : 'rgba(226,218,200,0.10)');
    gr.addColorStop(1, light ? 'rgba(255,255,252,0)' : 'rgba(226,218,200,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const k = Math.max(w, h) / 2048;
  for (let i = 0; i < (w * h) / (900 * k * k); i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI * 2, l = (4 + r() * 16) * k;
    g.strokeStyle = r() < 0.7 ? `rgba(255,255,255,${0.18 + r() * 0.3})` : `rgba(190,180,160,${0.06 + r() * 0.08})`;
    g.lineWidth = (0.6 + r() * 0.9) * k;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}

// rilievo della carta: grana fine ripetibile (rumore a valori, cucito ai bordi)
function grainCanvas(n, seed) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d');
  const img = g.createImageData(n, n);
  const layers = [[8, 0.35], [32, 0.35], [128, 0.3]];
  const grids = layers.map(([s]) => Array.from({ length: s * s }, () => r()));
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let v = 0;
      layers.forEach(([s, w], li) => {
        const fx = x / n * s, fy = y / n * s;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = sm(fx - x0), ty = sm(fy - y0);
        const G = grids[li];
        const at = (i, j) => G[((j % s + s) % s) * s + ((i % s + s) % s)];
        v += w * ((at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty);
      });
      v = v * 0.75 + r() * 0.25;
      const o = (y * n + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v * 255; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// tavolo: laminato chiaro opaco con una grana leggera e la luce della finestra
function tableCanvas(n) {
  const r = rng(11);
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d');
  g.fillStyle = '#cfcdc8'; g.fillRect(0, 0, n, n);
  const img = g.getImageData(0, 0, n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (r() - 0.5) * 9;
    img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v * 0.9;
  }
  g.putImageData(img, 0, 0);
  // macchie larghe di tono, ripetute oltre i bordi: la texture si ripete senza cuciture
  for (let i = 0; i < 26; i++) {
    const x0 = r() * n, y0 = r() * n, rad = (0.1 + r() * 0.3) * n;
    const light = r() < 0.5;
    for (const ox of [-n, 0, n]) {
      for (const oy of [-n, 0, n]) {
        const x = x0 + ox, y = y0 + oy;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, light ? 'rgba(236,233,226,0.14)' : 'rgba(196,190,180,0.1)');
        gr.addColorStop(1, light ? 'rgba(236,233,226,0)' : 'rgba(196,190,180,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }
  }
  return c;
}

// ombra di contatto: un rettangolo molto sfocato sotto il foglio
function contactCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.filter = 'blur(7px)';
  g.fillStyle = 'rgba(0,0,0,1)';
  g.fillRect(18, 18, 220, 220);
  return c;
}

// impaginazione del testo sul foglio: sul foglio verticale le parole vanno a capo, così il testo resta grande
function printText(g, text, W, H, portrait) {
  const f = lab.font;
  const raw = f.upper ? text.toUpperCase() : text;
  const words = raw.split(/\s+/).filter(Boolean);
  let lines = [raw];
  if (words.length > 1 && (portrait || raw.length > 14)) {
    const n = Math.min(words.length, portrait ? (raw.length > 16 ? 3 : 2) : 2);
    const target = raw.length / n;
    lines = [];
    let cur = '';
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (cur && cand.length > target * 1.1 && lines.length < n - 1) { lines.push(cur); cur = w; } else cur = cand;
    }
    lines.push(cur);
  }
  g.font = lab.cssFont(100);
  const m = lines.map((l) => g.measureText(l));
  const widest = Math.max(...m.map((x) => x.width), 1);
  const asc = Math.max(...m.map((x) => x.actualBoundingBoxAscent || 72));
  const desc = Math.max(...m.map((x) => x.actualBoundingBoxDescent || 20));
  const lh = 100 * f.lh;
  const h100 = asc + desc + lh * (lines.length - 1);
  const size = Math.min(W * (portrait ? 0.8 : 0.78) / widest * 100, H * (portrait ? 0.42 : 0.5) / h100 * 100);
  const k = size / 100;
  g.font = lab.cssFont(size);
  g.fillStyle = '#000';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const top = H / 2 - (h100 * k) / 2 - H * 0.01;
  lines.forEach((l, j) => g.fillText(l, W / 2, top + asc * k + j * lh * k));
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
function build() {
  const stage = createStage({ fov: FOV, cameraPosition: [0, -DIST * Math.sin(TILT), DIST * Math.cos(TILT)], toneMapping: THREE.NeutralToneMapping, exposure: 1.0 });
  const { renderer, scene, camera } = stage;
  camera.lookAt(0, 0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xcfcdc8, 1);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // luce: cielo morbido + una finestra in alto a sinistra che proietta le ombre
  scene.add(new THREE.HemisphereLight(0xfbfbf8, 0xcac6bf, 1.3));
  // la luce larga della finestra: cala piano verso l'angolo in basso a destra
  const win = new THREE.SpotLight(0xfffcf7, 70, 40, 0.8, 1, 1.6);
  win.position.set(-5, 6, 9);
  win.target.position.set(1.5, -1.5, 0);
  scene.add(win, win.target);
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.6);
  sun.position.set(-3.2, 4.2, 7.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  scene.add(sun);
  scene.add(sun.target);

  // tavolo
  const tableTex = new THREE.CanvasTexture(tableCanvas(512));
  tableTex.colorSpace = THREE.SRGBColorSpace;
  tableTex.wrapS = tableTex.wrapT = THREE.RepeatWrapping;
  tableTex.repeat.set(6, 6);
  tableTex.anisotropy = maxAniso;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.92, metalness: 0 }));
  table.receiveShadow = true;
  scene.add(table);

  // grana condivisa da tutti i fogli
  const grainTex = new THREE.CanvasTexture(grainCanvas(isMobile ? 256 : 512, 5));
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.anisotropy = maxAniso;
  const contactTex = new THREE.CanvasTexture(contactCanvas());

  /* ---- misure ---- */
  const view = { w: 1, h: 1 };
  const layout = () => {
    view.h = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    view.w = view.h * (window.innerWidth / window.innerHeight);
    const portrait = window.innerWidth < window.innerHeight;
    let sw, sh, cy;
    if (portrait) {
      sw = Math.min(view.w * 0.84, view.h * 0.6 / SQRT2); sh = sw * SQRT2; cy = view.h * 0.07;
    } else {
      sw = Math.min(view.w * 0.7, view.h * 0.72 * SQRT2); sh = sw / SQRT2; cy = view.h * 0.035;
    }
    // ombre: il frustum della luce abbraccia il foglio
    const ext = Math.max(view.w, view.h) * 0.75; // tutto il tavolo visibile: niente bordi dell'ombra in vista
    Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 30 });
    sun.shadow.camera.updateProjectionMatrix();
    return { sw, sh, cy, portrait };
  };
  let L = layout();

  /* ---- un foglio ---- */
  function makeSheet(text) {
    const { sw, sh } = L;
    const portrait = sh > sw;
    // stampa ad alta risoluzione: il testo deve restare nitido anche da vicino
    const pr = Math.min(2, (window.devicePixelRatio || 1));
    const pxW = Math.round(Math.min(4096, (window.innerWidth * (sw / view.w)) * pr * 1.6));
    const pxH = Math.round(pxW * sh / sw);
    const paper = new THREE.CanvasTexture(paperCanvas(Math.round(pxW / 2), Math.round(pxH / 2), 3 + Math.floor(Math.random() * 99)));
    paper.colorSpace = THREE.SRGBColorSpace;
    paper.anisotropy = maxAniso;

    const tcv = document.createElement('canvas'); tcv.width = pxW; tcv.height = pxH;
    printText(tcv.getContext('2d'), text, pxW, pxH, portrait);
    const textTex = new THREE.CanvasTexture(tcv);
    textTex.anisotropy = maxAniso;
    textTex.generateMipmaps = true;
    textTex.minFilter = THREE.LinearMipmapLinearFilter;

    const uniforms = {
      uDir: { value: new THREE.Vector2(1, 0) }, uO: { value: 0 }, uR: { value: 0.2 }, uOn: { value: 0 },
      uCover: { value: 0 }, uPaper: { value: paper }, uText: { value: textTex },
      uInk: { value: new THREE.Color('#141311') },
      uLightObj: { value: sun.position.clone().normalize() },
    };
    const geo = new THREE.PlaneGeometry(sw, sh, isMobile ? 110 : 180, isMobile ? 156 : 128);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.88, metalness: 0, side: THREE.DoubleSide,
      bumpMap: grainTex, bumpScale: 0.55,
    });
    grainTex.repeat.set(sw * 3, sh * 3);
    mat.onBeforeCompile = (sh0) => {
      Object.assign(sh0.uniforms, uniforms);
      sh0.vertexShader = sh0.vertexShader
        .replace('#include <common>', `#include <common>\n${CURL_GLSL}\nvarying vec2 vSUv;`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal; vec3 curled = curlP(position, objectNormal); vSUv = uv;')
        .replace('#include <begin_vertex>', 'vec3 transformed = curled;')
        // l'ombra si cerca spostandosi lungo la normale: sul lembo ribaltato la normale guarda in giù, quindi la
        // si gira verso la luce, altrimenti il lembo finirebbe nell'ombra di sé stesso
        .replace('#include <shadowmap_vertex>', `vec3 shadowTN = normalMatrix * (objectNormal * (dot(objectNormal, uLightObj) < 0.0 ? -1.0 : 1.0));
          ${THREE.ShaderChunk.shadowmap_vertex.replace(/transformedNormal/g, 'shadowTN')}`)
        .replace('#include <common>', '#include <common>\nuniform vec3 uLightObj;');
      sh0.fragmentShader = sh0.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D uPaper; uniform sampler2D uText; uniform vec3 uInk;
          uniform float uOn; uniform float uR; uniform float uCover;
          varying vec2 vSUv; varying float vS;`)
        .replace('#include <map_fragment>', `
          vec3 pap = texture2D(uPaper, vSUv).rgb;
          vec3 sheetCol;
          if (gl_FrontFacing) {
            // fronte: inchiostro da stampa, nero caldo, appena mangiato dalla grana
            float t = texture2D(uText, vSUv).a;
            sheetCol = mix(pap, uInk, t * 0.97);
          } else {
            // retro: carta più chiara, la stampa traspare al contrario, sfocata
            float t = texture2D(uText, vSUv, 3.0).a;
            sheetCol = min(pap * 1.025, vec3(1.0)) * (1.0 - 0.075 * t);
          }
          // occlusione: sotto il lembo ribaltato e dentro la piega la luce arriva meno
          float ao = 1.0;
          if (uOn > 0.5) {
            if (vS < 0.0) ao -= 0.34 * uCover * exp(vS / (uR * 1.4));
            else if (vS < 3.14159 * uR && gl_FrontFacing) ao -= 0.22 * sin(vS / uR * 0.5 + 0.1) * uCover;
          }
          diffuseColor.rgb *= sheetCol * ao;
        `);
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // l'ombra usa la stessa piega
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    depth.onBeforeCompile = (sh0) => {
      Object.assign(sh0.uniforms, uniforms);
      sh0.vertexShader = sh0.vertexShader
        .replace('#include <common>', `#include <common>\n${CURL_GLSL}`)
        .replace('#include <begin_vertex>', 'vec3 dummyN; vec3 transformed = curlP(position, dummyN);');
    };
    mesh.customDepthMaterial = depth;

    const contact = new THREE.Mesh(new THREE.PlaneGeometry(sw * 1.1, sh * 1.1), new THREE.MeshBasicMaterial({
      map: contactTex, transparent: true, opacity: 0.4, depthWrite: false, color: 0x2a2219,
    }));
    contact.position.z = -0.0015;
    contact.renderOrder = -1;

    const group = new THREE.Group();
    group.add(contact, mesh);
    scene.add(group);
    const sheet = {
      group, mesh, uniforms, sw, sh, contact,
      fold: { on: false, amt: 0, p0: new THREE.Vector2(), p1: new THREE.Vector2() },
      dispose() {
        scene.remove(group);
        geo.dispose(); mat.dispose(); depth.dispose(); paper.dispose(); textTex.dispose();
        contact.geometry.dispose(); contact.material.dispose();
      },
    };
    return sheet;
  }

  /* ---- piega: dal punto afferrato p0 al punto in cui si trova adesso p1 (coordinate del foglio) ---- */
  const tmpD = new THREE.Vector2();
  function applyFold(sheet, p0, p1) {
    const u = sheet.uniforms;
    tmpD.subVectors(p0, p1);
    const D = tmpD.length();
    const short = Math.min(sheet.sw, sheet.sh);
    if (D < short * 0.002) { u.uOn.value = 0; u.uCover.value = 0; return; }
    // carta spessa: piega ampia quando si comincia a sollevare, più stretta quando si ribalta
    const R = short * (0.032 + 0.07 * Math.exp(-D / (short * 0.32)));
    u.uR.value = R;
    u.uOn.value = 1;
    const inward = (p1.x - p0.x) * -p0.x + (p1.y - p0.y) * -p0.y >= 0;
    if (inward) {
      const d = tmpD.multiplyScalar(1 / D);
      u.uDir.value.copy(d);
      const a0 = p0.dot(d), a1 = p1.dot(d);
      u.uO.value = (a0 + a1 - Math.PI * R) / 2;
      const s0 = a0 - u.uO.value;
      u.uCover.value = THREE.MathUtils.clamp((s0 - Math.PI * R * 0.4) / (Math.PI * R), 0, 1);
    } else {
      // tirando verso l'esterno il bordo si solleva soltanto
      const d = u.uDir.value.set(p0.x / (sheet.sw / 2), p0.y / (sheet.sh / 2));
      if (d.lengthSq() < 1e-6) d.set(1, 0);
      d.normalize();
      const s0 = Math.min(D * 0.8, Math.PI * R * 0.8);
      u.uO.value = p0.dot(d) - s0;
      u.uCover.value = 0;
    }
  }

  /* ---- stato ---- */
  let sheet = null;
  let incoming = null; // il foglio nuovo mentre scivola sopra
  const ptr = { local: new THREE.Vector2(), world: new THREE.Vector3(), over: false, type: 'mouse' };
  const grab = { on: false, p0: new THREE.Vector2(), target: new THREE.Vector2(), p1: new THREE.Vector2() };
  const release = { amt: 0, from: new THREE.Vector2(), tl: null };
  const hover = { amt: 0, corner: new THREE.Vector2(), inward: new THREE.Vector2() };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ndc = new THREE.Vector2();

  const toLocal = (cx, cy, out) => {
    ndc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, ptr.world)) return false;
    const v = sheet.group.worldToLocal(ptr.world.clone());
    out.set(v.x, v.y);
    return true;
  };
  const inside = (p, m = 0) => Math.abs(p.x) <= sheet.sw / 2 + m && Math.abs(p.y) <= sheet.sh / 2 + m;
  const clampToSheet = (p) => p.set(THREE.MathUtils.clamp(p.x, -sheet.sw / 2, sheet.sw / 2), THREE.MathUtils.clamp(p.y, -sheet.sh / 2, sheet.sh / 2));

  window.addEventListener('pointerdown', (e) => {
    if (!sheet || incoming) return;
    ptr.type = e.pointerType;
    const p = new THREE.Vector2();
    if (!toLocal(e.clientX, e.clientY, p)) return;
    // il dito è impreciso: un margine generoso attorno al foglio
    const margin = Math.min(sheet.sw, sheet.sh) * (e.pointerType === 'mouse' ? 0.02 : 0.07);
    if (!inside(p, margin)) return;
    clampToSheet(p);
    if (release.tl) { release.tl.kill(); release.tl = null; }
    grab.on = true;
    grab.p0.copy(p); grab.target.copy(p); grab.p1.copy(p);
    hover.amt = 0;
    body.classList.add('is-grabbing');
  });
  window.addEventListener('pointermove', (e) => {
    ptr.type = e.pointerType;
    if (!sheet) return;
    const p = new THREE.Vector2();
    if (!toLocal(e.clientX, e.clientY, p)) return;
    ptr.local.copy(p);
    ptr.over = inside(p, 0);
    if (grab.on) grab.target.copy(p);
    body.classList.toggle('on-sheet', ptr.over && !incoming);
  }, { passive: true });
  const letGo = () => {
    if (!grab.on) return;
    grab.on = false;
    body.classList.remove('is-grabbing');
    // ricade: prima cade, poi due piccoli rimbalzi smorzati sull'aria che resta sotto
    release.from.copy(grab.p1);
    release.amt = 1;
    const drop = reducedMotion ? 0.5 : 0.42;
    release.tl = gsap.timeline({ onComplete: () => { release.tl = null; release.amt = 0; } })
      .to(release, { amt: 0, duration: drop, ease: 'power2.in' })
      .to(release, { amt: 0.07, duration: 0.16, ease: 'power2.out' })
      .to(release, { amt: 0, duration: 0.16, ease: 'power2.in' })
      .to(release, { amt: 0.018, duration: 0.09, ease: 'power2.out' })
      .to(release, { amt: 0, duration: 0.09, ease: 'power2.in' });
  };
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  const tmpP = new THREE.Vector2();
  stage.onFrame((t, dt) => {
    if (!sheet) return;
    const u = sheet.uniforms;
    if (grab.on) {
      // un poco di inerzia: la carta spessa segue la mano, non la anticipa
      const k = 1 - Math.exp(-dt * (reducedMotion ? 10 : 18));
      grab.p1.lerp(grab.target, k);
      applyFold(sheet, grab.p0, grab.p1);
    } else if (release.amt > 0.0001 || release.tl) {
      tmpP.copy(grab.p0).lerp(release.from, Math.max(0, release.amt));
      applyFold(sheet, grab.p0, tmpP);
    } else {
      // col mouse vicino a un angolo il foglio si solleva appena: invita a prenderlo
      let want = 0;
      if (ptr.type === 'mouse' && ptr.over && !incoming) {
        const cx = Math.sign(ptr.local.x || 1) * sheet.sw / 2, cy = Math.sign(ptr.local.y || 1) * sheet.sh / 2;
        const dist = Math.hypot(ptr.local.x - cx, ptr.local.y - cy);
        const rad = Math.min(sheet.sw, sheet.sh) * 0.2;
        if (dist < rad) { want = 1 - dist / rad; hover.corner.set(cx, cy); }
      }
      hover.amt += (want - hover.amt) * (1 - Math.exp(-dt * 8));
      if (hover.amt > 0.003 || intro.amt > 0.003) {
        const short = Math.min(sheet.sw, sheet.sh);
        const c = intro.amt > hover.amt ? intro.corner : hover.corner;
        const a = Math.max(hover.amt * 0.05, intro.amt * 0.16) * short;
        tmpP.set(c.x, c.y).addScaledVector(new THREE.Vector2(-Math.sign(c.x) * 0.8, -Math.sign(c.y)).normalize(), a);
        applyFold(sheet, c, tmpP);
      } else u.uOn.value = 0;
    }
    // l'ombra di contatto si alleggerisce dove il foglio si solleva
    sheet.contact.material.opacity = 0.4 - 0.12 * Math.min(1, u.uOn.value * u.uR.value * 4);
  });

  /* ---- arrivo di un foglio (all'avvio e a ogni testo nuovo) ---- */
  const intro = { amt: 0, corner: new THREE.Vector2() };
  let bringTl = null;
  function bringSheet({ first = false } = {}) {
    if (bringTl) bringTl.progress(1); // un testo nuovo mentre il foglio precedente sta ancora arrivando
    const old = sheet;
    const s = makeSheet(lab.text);
    const rot = (Math.random() - 0.5) * 0.035;
    const endZ = old ? 0.004 : 0.002;
    const from = L.portrait
      ? { x: view.w * 0.25, y: view.h * 1.05, r: 0.22 }
      : { x: view.w * 0.95, y: view.h * 0.42, r: -0.2 };
    if (reducedMotion) {
      s.group.position.set(0, L.cy, endZ); s.group.rotation.z = rot;
      if (old) old.dispose();
      sheet = s;
      return;
    }
    incoming = s;
    s.group.position.set(from.x, from.y, 0.35);
    s.group.rotation.z = from.r;
    const dur = first ? 1.35 : 1.15;
    bringTl = gsap.timeline({
      onComplete: () => {
        if (old) old.dispose();
        s.group.position.z = 0.002;
        sheet = s; incoming = null; bringTl = null;
        // il primo foglio mostra come si prende: un angolo si alza e ricade
        if (first) {
          intro.corner.set(s.sw / 2, -s.sh / 2);
          gsap.timeline({ delay: 0.5 })
            .to(intro, { amt: 1, duration: 0.7, ease: 'power2.out' })
            .to(intro, { amt: 0, duration: 0.42, ease: 'power2.in' })
            .to(intro, { amt: 0.1, duration: 0.14, ease: 'power2.out' })
            .to(intro, { amt: 0, duration: 0.14, ease: 'power2.in' });
        }
      },
    })
      .to(s.group.position, { x: 0, y: L.cy, duration: dur, ease: 'power3.out' }, 0)
      .to(s.group.rotation, { z: rot, duration: dur * 1.05, ease: 'power3.out' }, 0)
      // scivola su un velo d'aria e si posa
      .to(s.group.position, { z: endZ, duration: dur * 0.9, ease: 'power2.inOut' }, 0.05);
    if (!old) sheet = s; // il primo foglio è subito quello attivo (per il debug)
  }

  lab.onChange(() => {
    if (grab.on) return;
    if (release.tl) { release.tl.kill(); release.tl = null; release.amt = 0; }
    bringSheet();
  });

  let lastW = window.innerWidth, lastH = window.innerHeight, rto = 0;
  stage.onResize(() => {
    clearTimeout(rto);
    rto = setTimeout(() => {
      const w = window.innerWidth, h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < h * 0.15) return; // barra del browser su telefono
      lastW = w; lastH = h;
      L = layout();
      if (incoming) return;
      const old = sheet;
      const s = makeSheet(lab.text);
      s.group.position.set(0, L.cy, 0.002);
      s.group.rotation.z = old ? old.group.rotation.z : 0;
      if (old) old.dispose();
      sheet = s;
    }, 220);
  });

  return {
    bringSheet,
    get sheet() { return sheet; },
    applyFold, grab, release,
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  const still = document.querySelector('.js-still');
  if (still) still.textContent = lab.text;
  lab.onChange(() => { if (still) still.textContent = lab.text; });
  let exp = null;
  if (webglAvailable()) {
    try { exp = build(); } catch (e) { console.warn(e); exp = null; }
  }
  if (!exp) { noWebGLFallback(); return; }
  await lab.ready();
  exp.bringSheet({ first: true });
  if (debug) window.__exp = exp;
}

start();
