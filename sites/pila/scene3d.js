// PILA — oggetti 3D reali (Three.js r170): la pila di lastre stampate, la moneta del Metodo, l'orologio di Ora.
// Mondo in pixel CSS: la camera riproduce la prospettiva CSS (distanza P, punto di fuga), così le stesse trasformazioni
// CSS (stringhe) guidano sia le lastre nel canvas sia il foglio HTML vivo sopra di esse: il passaggio canvas → DOM non scatta.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mob = window.matchMedia('(max-width: 760px)').matches;
const DPR = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2);

/** Stringa di trasformazione CSS → Matrix4 di three (asse y capovolto: CSS scende, three sale). */
const _m = new THREE.Matrix4();
function cssToMatrix(str, target = _m) {
  const a = new DOMMatrix(str).toFloat32Array();
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) if ((r === 1) !== (c === 1)) a[c * 4 + r] = -a[c * 4 + r];
  return target.fromArray(a);
}

function makeRenderer(canvas, { shadows = true } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.setClearColor(0x000000, 0);
  if (shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return { r, env };
}

/** Camera che coincide con `perspective: P` e `perspective-origin: ox oy` su un riquadro w×h. */
function cssCamera(cam, P, ox, oy, w, h) {
  const fw = 2 * Math.max(ox, w - ox), fh = 2 * Math.max(oy, h - oy);
  cam.fov = 2 * Math.atan(fh / 2 / P) * 180 / Math.PI;
  cam.aspect = fw / fh;
  cam.near = 10; cam.far = P + 6000;
  cam.position.set(ox, -oy, P);
  cam.lookAt(ox, -oy, 0);
  cam.setViewOffset(fw, fh, fw / 2 - ox, fh / 2 - oy, w, h);
  cam.updateProjectionMatrix();
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  // ridisegna quando i font sono pronti (il primo disegno può usare il font di riserva)
  if (document.fonts) document.fonts.ready.then(() => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; });
  return t;
}

/* =========================================================================================
   LA PILA: dieci lastre di forex stampato (cartoncino espanso spesso), più una bianca
   ========================================================================================= */
export function createDeck3D({ host, sheets, urls, onTexture }) {
  const canvas = document.createElement('canvas');
  canvas.id = 'gl'; canvas.className = 'deck__gl'; canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const { r, env } = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.5;
  const cam = new THREE.PerspectiveCamera();
  const sun = new THREE.DirectionalLight(0xffffff, 1.25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.2;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8e4da, 0.12));

  // bordo: anima di schiuma bianca leggermente calda, opaca
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: 0xf3f0e8, roughness: 0.82, sheen: 0.4, sheenRoughness: 0.8, sheenColor: 0xffffff });
  const loader = new THREE.TextureLoader();
  const items = sheets.map((s, i) => {
    const face = s.blank
      // il foglio bianco diventa la pagina dopo: mentre cresce la sua faccia si accende fino al bianco pieno della pagina
      ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, clearcoat: 0.3, emissive: 0xffffff, emissiveIntensity: 0, toneMapped: false })
      : new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.46, clearcoat: 0.55, clearcoatRoughness: 0.32 });
    const back = new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35, color: 0xffffff });
    back.map = canvasTex(1024, 640, (g, w, h) => {
      g.fillStyle = s.fg || '#0b0b0b'; g.fillRect(0, 0, w, h);
      g.fillStyle = s.bg || '#ffffff';
      if (s.blank) return;
      g.font = '500 26px "DM Mono", monospace'; g.textBaseline = 'top';
      g.fillText(`PILA · FOGLIO ${String(i + 1).padStart(2, '0')} DI 10`, 52, 48);
      g.fillText((s.cat || '').toUpperCase(), 52, h - 74);
      g.font = '700 150px Archivo, sans-serif'; g.textBaseline = 'alphabetic';
      try { g.fontStretch = 'condensed'; } catch (e) { /* non supportato */ }
      const words = (s.name || '').split(' ');
      words.forEach((wd, k) => g.fillText(wd, 46, h - 120 - (words.length - 1 - k) * 128));
    });
    const mesh = new THREE.Mesh(undefined, [edgeMat, edgeMat, edgeMat, edgeMat, face, back]);
    mesh.matrixAutoUpdate = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false;
    mesh.userData.i = i;
    scene.add(mesh);
    const it = { mesh, face, ready: !!s.blank, key: '' };
    if (s.blank) face.color.set(0xffffff);
    else if (urls[i]) {
      loader.load(urls[i], (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        face.map = t; face.color.set(0xffffff); face.needsUpdate = true;
        r.initTexture(t);
        it.ready = true; dirty = true;
        onTexture && onTexture(i);
      }, undefined, () => { it.ready = true; onTexture && onTexture(i); });
    }
    return it;
  });

  // tavolo dell'apertura: riceve solo l'ombra (la pagina bianca resta il tavolo)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.22, transparent: true }));
  floor.matrixAutoUpdate = false; floor.receiveShadow = true; floor.visible = false;
  scene.add(floor);

  let dirty = true, V = null, rigKey = '', floorKey = '';
  const rig = new THREE.Matrix4(), tmp = new THREE.Matrix4();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  function setView({ vw, vh, P, ox, oy, W, H, T }) {
    V = { vw, vh, P, ox, oy, W, H, T };
    r.setSize(vw, vh, false);
    cssCamera(cam, P, ox, oy, vw, vh);
    cam.updateMatrixWorld();
    const g = new RoundedBoxGeometry(W, H, T, 3, Math.min(T * 0.42, 6));
    g.translate(W / 2, -H / 2, -T / 2);     // origine come in CSS: spigolo alto-sinistro della faccia, faccia a z = 0
    items.forEach((it) => { if (it.mesh.geometry) it.mesh.geometry.dispose(); it.mesh.geometry = g; });
    floor.geometry.dispose();
    floor.geometry = new THREE.PlaneGeometry(W * 3.2, H * 4).translate(W / 2, -H * 0.9, -T - 0.5);
    // luce dall'alto a sinistra, davanti: l'ombra cade in basso a destra, dietro ai fogli
    sun.position.set(vw * 0.5 - 900, -vh * 0.5 + 1300, 1800);
    sun.target.position.set(vw * 0.5, -vh * 0.5, -300);
    const S = Math.max(vw, vh) * 1.05;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 100, far: 6000 });
    sun.shadow.camera.updateProjectionMatrix();
    rigKey = ''; items.forEach((it) => { it.key = ''; });
    dirty = true;
  }

  /** frame: rig = stringa CSS del contenitore (origine al centro), list[i] = stringa CSS del foglio o null. */
  function frame(rigTf, list, floorTf, floorOp, blankK = 0) {
    if (!V) return;
    const bf = items[items.length - 1].face;
    if (Math.abs(bf.emissiveIntensity - blankK) > 0.001) { bf.emissiveIntensity = blankK; dirty = true; }
    const { vw, vh, W, H } = V;
    if (rigTf !== rigKey) {
      rigKey = rigTf;
      cssToMatrix(`translate(${vw / 2}px, ${vh / 2}px) ${rigTf} translate(${-vw / 2}px, ${-vh / 2}px)`, rig);
      items.forEach((it) => { it.key = ''; }); floorKey = ''; dirty = true;
    }
    const bx = vw / 2 - W / 2;
    list.forEach((tf, i) => {
      const it = items[i];
      const vis = !!tf && it.ready;
      if (it.mesh.visible !== vis) { it.mesh.visible = vis; dirty = true; }
      if (!vis || tf === it.key) return;
      it.key = tf;
      cssToMatrix(`translate(${bx + W / 2}px, ${H}px) ${tf} translate(${-W / 2}px, ${-H}px)`, tmp);
      // in CSS la scatola parte da (bx, 0): la traslazione sopra porta l'origine al centro del bordo inferiore
      it.mesh.matrix.multiplyMatrices(rig, tmp);
      it.mesh.matrixWorldNeedsUpdate = true;
      dirty = true;
    });
    const fv = floorOp > 0.002;
    if (floor.visible !== fv) { floor.visible = fv; dirty = true; }
    if (fv) {
      const k = floorTf + floorOp.toFixed(3);
      if (k !== floorKey) {
        floorKey = k; floor.material.opacity = floorOp;
        cssToMatrix(`translate(${bx + W / 2}px, ${H}px) ${floorTf} translate(${-W / 2}px, ${-H}px)`, tmp);
        floor.matrix.multiplyMatrices(rig, tmp); floor.matrixWorldNeedsUpdate = true; dirty = true;
      }
    }
    if (dirty) { dirty = false; r.render(scene, cam); }
  }

  function pick(cx, cy) {
    const b = canvas.getBoundingClientRect();
    ndc.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(items.map((it) => it.mesh).filter((m) => m.visible), false)[0];
    return hit ? hit.object.userData.i : -1;
  }
  /** riquadro a schermo della faccia del foglio i (per far nascere l'interfaccia dai suoi bordi) */
  function rect(i) {
    const it = items[i];
    if (!V || !it || !it.mesh.visible) return null;
    const b = canvas.getBoundingClientRect();
    const xs = [], ys = [];
    [[0, 0], [V.W, 0], [0, -V.H], [V.W, -V.H]].forEach(([x, y]) => {
      const q = new THREE.Vector3(x, y, 0).applyMatrix4(it.mesh.matrix).project(cam);
      xs.push(b.left + (q.x + 1) / 2 * b.width); ys.push(b.top + (1 - q.y) / 2 * b.height);
    });
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    return { left, right, top, bottom, width: right - left, height: bottom - top };
  }
  return { canvas, items, cam, scene, r, setView, frame, pick, rect, invalidate: () => { dirty = true; } };
}

/* =========================================================================================
   LA MONETA del Metodo: un quadrato nero spesso fatto di cinque strati pastello, con due facce stampate
   ========================================================================================= */
export function createCoin3D({ host }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'metodo__gl'; canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const { r, env } = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.9;
  const cam = new THREE.PerspectiveCamera();
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 1;
  scene.add(sun, sun.target);
  const coin = new THREE.Group(); coin.matrixAutoUpdate = false; scene.add(coin);
  const pastel = [0xc9b8ff, 0xa8f0c6, 0xff9fd6, 0x8fd3ff, 0xff8a3d];
  const faceCv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = 1024; return c; });
  const faceTex = faceCv.map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const faceMat = faceTex.map((t) => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 }));
  const blankMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.5, emissive: 0xffffff, emissiveIntensity: 0, toneMapped: false });
  const plateEdge = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0b, roughness: 0.35, clearcoat: 0.6 });
  let parts = [], corners = [], plates = [], floor, CS = 0;
  function drawFace(k, num, name, blank) {
    const c = faceCv[k], g = c.getContext('2d'), w = c.width;
    g.fillStyle = blank ? '#ffffff' : '#0b0b0b'; g.fillRect(0, 0, w, w);
    if (!blank) {
      g.fillStyle = '#ffffff'; g.font = '400 44px "DM Mono", monospace'; g.textBaseline = 'top';
      g.fillText(num, 80, 80);
      g.font = '600 172px Archivo, sans-serif'; g.textBaseline = 'alphabetic';
      try { g.fontStretch = 'condensed'; } catch (e) { /* */ }
      g.fillText(name, 72, w - 84);
    }
    faceTex[k].needsUpdate = true;
  }
  function build(cs) {
    CS = cs;
    [...parts, ...corners, ...plates].forEach((m) => { coin.remove(m); m.geometry.dispose(); });
    parts = []; corners = []; plates = [];
    const t = cs * 0.022;     // spessore di uno strato
    pastel.forEach((col, i) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(cs * 0.985, cs * 0.985, t, 2, t * 0.4), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.55, sheen: 0.5, sheenColor: 0xffffff }));
      m.position.z = (i - 2) * t; m.castShadow = true; m.receiveShadow = true; coin.add(m); parts.push(m);
    });
    // piastre nere davanti e dietro, con la faccia stampata
    [1, -1].forEach((s, k) => {
      const g = new RoundedBoxGeometry(cs, cs, t * 0.9, 3, t * 0.4);
      const mats = [plateEdge, plateEdge, plateEdge, plateEdge, k === 0 ? faceMat[0] : plateEdge, k === 0 ? plateEdge : faceMat[1]];
      const m = new THREE.Mesh(g, mats);
      m.position.z = s * (2.5 * t + t * 0.45); m.castShadow = true; m.receiveShadow = true; coin.add(m); plates.push(m);
    });
    const cc = [[-1, 1, 0x8fd3ff, 1], [1, 1, 0xff9fd6, 1], [-1, -1, 0xc9b8ff, -1], [1, -1, 0xff8a3d, -1]];
    cc.forEach(([x, y, col, z]) => {
      const s = cs * 0.13;
      const m = new THREE.Mesh(new RoundedBoxGeometry(s, s, s * 0.5, 2, s * 0.12), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.5, clearcoat: 0.3 }));
      m.userData.p = new THREE.Vector3(x * (cs / 2), y * (cs / 2), z * 54);
      m.castShadow = true; coin.add(m); corners.push(m);
    });
    if (floor) { scene.remove(floor); floor.geometry.dispose(); }
    floor = new THREE.Mesh(new THREE.PlaneGeometry(cs * 4, cs * 2.4), new THREE.ShadowMaterial({ opacity: 0.2, transparent: true }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -cs * 0.68, 0); floor.receiveShadow = true; scene.add(floor);
    sun.position.set(-cs * 0.6, cs * 2.4, cs * 1.4); sun.target.position.set(0, 0, 0);
    const S = cs * 1.6;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: cs * 8 });
    sun.shadow.camera.updateProjectionMatrix();
  }
  let view = null;
  function setView({ w, h, cx, cy, cs, P = 1100 }) {
    view = { w, h, cx, cy };
    r.setSize(w, h, false);
    cssCamera(cam, P, cx, cy, w, h);
    cam.position.set(0, 0, P); cam.lookAt(0, 0, 0);
    const fw = 2 * Math.max(cx, w - cx), fh = 2 * Math.max(cy, h - cy);
    cam.setViewOffset(fw, fh, fw / 2 - cx, fh / 2 - cy, w, h); cam.updateProjectionMatrix();
    if (Math.abs(cs - CS) > 1) build(cs);
  }
  let key = '';
  function frame(tf, cornerK, floorK, blankK) {
    const kk = tf + cornerK.toFixed(3) + floorK.toFixed(3) + blankK.toFixed(3) + faceV;
    if (kk === key) return;
    key = kk;
    cssToMatrix(tf, coin.matrix); coin.matrixWorldNeedsUpdate = true;
    corners.forEach((m) => { m.position.copy(m.userData.p); m.scale.setScalar(Math.max(0.001, cornerK)); m.visible = cornerK > 0.01; });
    if (floor) floor.material.opacity = 0.2 * floorK;
    blankMat.emissiveIntensity = blankK;
    r.render(scene, cam);
  }
  let faceV = 0;
  function setFace(k, num, name, blank) {
    faceV++;
    drawFace(k, num, name, blank);
    if (plates[k]) { const mats = plates[k].material; mats[k === 0 ? 4 : 5] = blank ? blankMat : faceMat[k]; }
  }
  return { canvas, setView, frame, setFace };
}

/* =========================================================================================
   L'OROLOGIO di Ora: disco nero spesso con smusso, tacche in rilievo, anello lilla, lancette a tre altezze
   ========================================================================================= */
export function createClock3D({ host }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'disc__gl'; canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const { r, env } = makeRenderer(canvas);
  r.setPixelRatio(Math.min(DPR, 1.5));     // il canvas è grande il doppio del disco: basta una densità più bassa
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.45;
  const cam = new THREE.PerspectiveCamera(24, 1, 1, 100);
  cam.position.set(0, 0, 9.6); cam.lookAt(0, 0, 0);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-3.2, 4.2, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 20 });
  scene.add(sun);
  const clock = new THREE.Group(); scene.add(clock);
  // disco: profilo tornito con smusso arrotondato sul bordo
  const R = 1, Hd = 0.16, b = 0.05;
  const prof = [new THREE.Vector2(0, -Hd / 2), new THREE.Vector2(R - b, -Hd / 2)];
  for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; prof.push(new THREE.Vector2(R - b + Math.cos(a) * b, Math.sin(a) * (Hd / 2))); }
  prof.push(new THREE.Vector2(0, Hd / 2));
  const discG = new THREE.LatheGeometry(prof, 96); discG.rotateX(Math.PI / 2);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0b, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const disc = new THREE.Mesh(discG, black); disc.castShadow = true; disc.receiveShadow = true; clock.add(disc);
  // tacche: 60, in rilievo sul piano del disco (le quarte arancio)
  const ticks = new THREE.Group(); clock.add(ticks);
  const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4 });
  const orange = new THREE.MeshPhysicalMaterial({ color: 0xff8a3d, roughness: 0.45, clearcoat: 0.3 });
  // due InstancedMesh (48 tacche bianche, 12 arancio): due chiamate di disegno invece di sessanta
  const tW = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.09, 0.02), white, 48);
  const tQ = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.09, 0.03), orange, 12);
  const o3 = new THREE.Object3D();
  for (let i = 0, w = 0, q = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    o3.position.set(Math.sin(a) * 0.87, Math.cos(a) * 0.87, Hd / 2 + 0.01); o3.rotation.set(0, 0, -a); o3.updateMatrix();
    if (i % 5 === 0) tQ.setMatrixAt(q++, o3.matrix); else tW.setMatrixAt(w++, o3.matrix);
  }
  ticks.add(tW, tQ);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 72).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xc9b8ff, roughness: 0.55 }));
  ring.position.z = Hd / 2 + 0.03; ring.castShadow = true; ring.receiveShadow = true; clock.add(ring);
  const hand = (w, l, z, mat) => {
    const piv = new THREE.Group(); piv.position.z = z;
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, l, 0.025, 2, Math.min(w, 0.025) * 0.45), mat);
    m.position.y = l / 2 - w * 0.4; m.castShadow = true; piv.add(m); clock.add(piv); return piv;
  };
  const hH = hand(0.08, 0.36, Hd / 2 + 0.09, new THREE.MeshPhysicalMaterial({ color: 0x0b0b0b, roughness: 0.4, clearcoat: 0.5 }));
  const hM = hand(0.05, 0.6, Hd / 2 + 0.13, white);
  const hS = hand(0.018, 0.76, Hd / 2 + 0.17, orange);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 40).rotateX(Math.PI / 2), white);
  cap.position.z = Hd / 2 + 0.2; cap.castShadow = true; clock.add(cap);
  // la pagina dietro: riceve l'ombra del disco
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.16, transparent: true }));
  wall.position.z = -0.42; wall.receiveShadow = true; scene.add(wall);
  const T = { h: 0, m: 0, s: 0 };
  function setSize(px) { r.setSize(px, px, false); }
  function setTime(h, m, s) { T.h = h; T.m = m; T.s = s; }
  /** rx, ry in gradi (inclinazione), tick = rotazione corona, wind = giri extra delle lancette, k = presenza dei dettagli */
  let key = '';
  function frame({ rx, ry, tick, wind, k }) {
    const kk = [rx, ry, tick, wind, k].map((v) => v.toFixed(2)).join() + T.s + T.m;
    if (kk === key) return;            // si ridisegna solo se qualcosa è cambiato
    key = kk;
    clock.rotation.set(rx * Math.PI / 180, ry * Math.PI / 180, 0);
    ticks.rotation.z = -tick * Math.PI / 180;
    const w = wind * Math.PI / 180;
    hH.rotation.z = -(((T.h % 12) * 30 + T.m * 0.5) * Math.PI / 180) - w;
    hM.rotation.z = -((T.m * 6 + T.s * 0.1) * Math.PI / 180) - w;
    hS.rotation.z = -((T.s * 6) * Math.PI / 180) - w;
    const v = k > 0.01;
    [ticks, ring, hH, hM, hS, cap].forEach((o) => { o.visible = v; o.scale.setScalar(Math.max(0.001, k)); });
    wall.material.opacity = 0.16 * k;
    r.render(scene, cam);
  }
  return { canvas, setSize, setTime, frame };
}
