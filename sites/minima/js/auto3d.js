// MINIMA — microcar in 3D vero, costruite in codice (nessun GLB).
// Resa da oggetto reale: vernice con trasparente (clearcoat), vetri che riflettono, gomma opaca, cromature,
// luce d'ambiente da RoomEnvironment (PMREM), tone mapping e ombra di contatto morbida a terra.
// La scocca è il profilo fotografato "gonfiato": due gusci speculari, ognuno una griglia spostata in profondità
// da una mappa di rilievo ricavata dal profilo (distanza dal bordo, restringimento dell'abitacolo, passaruota).
// I gusci si chiudono a zero sul contorno, quindi di lato la sagoma è identica all'immagine dello slider.
// Ruote, fari e interni (pianale, sedili, volante, motore) sono geometrie vere: le ruote girano, i gusci si aprono.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function webglOK() {
  if (/[?&]nowebgl\b/.test(location.search)) return false;
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}

const loader = new THREE.TextureLoader();
const tex = (url) => new Promise((res, rej) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, rej));
const image = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
const std = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const flat = (color) => std(color, 0.8, 0);
const data = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
let shadowTex = null;
const cache = new Map();

/** Costruisce (una volta sola) il modello di un'auto. car: voce di CARS in main.js. */
export function buildCar(car) {
  if (!cache.has(car.key)) cache.set(car.key, make(car));
  return cache.get(car.key);
}

async function make(car) {
  const [map, tinta, vetri, relief, cap1, cap2] = await Promise.all([
    tex(`media/${car.key}-scocca.webp`), tex(`media/${car.key}-tinta.webp`), data(`media/${car.key}-vetri.png`), image(`media/${car.key}-rilievo.png`),
    tex(`media/${car.key}-ruota1.webp`), tex(`media/${car.key}-ruota2.webp`),
  ]);
  const L = car.len / 1000, H = L * car.h / car.w, halfW = car.wid / 2000;
  const mob = window.matchMedia('(max-width: 760px)').matches;
  const NX = mob ? 156 : 196, NY = Math.round(NX * car.h / car.w);
  // rilievo → griglia di float, con due passate di media per togliere i gradini degli 8 bit
  const cv = document.createElement('canvas'); cv.width = NX + 1; cv.height = NY + 1;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(relief, 0, 0, NX + 1, NY + 1);
  const px = cx.getImageData(0, 0, NX + 1, NY + 1).data, W = NX + 1, Hh = NY + 1;
  let h = new Float32Array(W * Hh);
  for (let i = 0; i < h.length; i++) h[i] = px[i * 4] / 255;
  for (let pass = 0; pass < 2; pass++) {
    const o = new Float32Array(h.length);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (h[i] === 0) continue; // il contorno resta chiuso a zero
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= Hh) continue;
        s += h[Y * W + X]; n++;
      }
      o[i] = s / n;
    }
    h = o;
  }
  const geo = new THREE.PlaneGeometry(L, H, NX, NY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, h[i] * halfW);
  geo.translate(0, H / 2, 0);
  geo.computeVertexNormals();
  // vernice: colore dalla foto, sopra uno strato di trasparente lucido che prende i riflessi della stanza
  const skin = new THREE.MeshPhysicalMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.14 });
  // sulle superfici di taglio (tetto, muso, coda) la foto proiettata si stirerebbe: lì si passa alla tinta a campiture
  // di fianco resta la flangia sottile che chiude la sagoma (identica all'immagine); appena l'auto gira si scarta, altrimenti fa da cresta
  const fin = { value: 1 }, turnU = { value: 0 };
  skin.onBeforeCompile = (sh) => {
    sh.uniforms.tinta = { value: tinta }; sh.uniforms.fin = fin; sh.uniforms.turnU = turnU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSl;\nvarying float vHt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSl = normal.z; vHt = position.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tinta;\nuniform float fin;\nuniform float turnU;\nvarying float vSl;\nvarying float vHt;')
      .replace('#include <map_fragment>', `if ( fin < 0.5 && vHt < 0.003 ) discard;
        vec4 sampledDiffuseColor = texture2D( map, vMapUv );
        sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, texture2D( tinta, vMapUv ).rgb, max( smoothstep( 0.72, 0.38, abs( vSl ) ) * turnU, smoothstep( 0.07, 0.01, vHt ) * ( 1.0 - fin ) ) );
        if ( fin > 0.5 && ! gl_FrontFacing ) discard; // di fianco i finestrini lasciano vedere la pagina, come nell'immagine
        if ( ! gl_FrontFacing ) sampledDiffuseColor.rgb = texture2D( tinta, vMapUv ).rgb * mix( 0.95, 0.62, smoothstep( 0.02, 0.12, vHt ) ); // l'interno della lamiera, visto dai finestrini
        diffuseColor *= sampledDiffuseColor;`);
  };
  const gL = new THREE.Group(), gR = new THREE.Group();
  // chiglia: la sagoma piatta in mezzeria, a campiture, chiude la fessura tra i due gusci (sparisce quando si aprono)
  const keelM = new THREE.MeshStandardMaterial({ roughness: 0.6, map, alphaTest: 0.92, side: THREE.DoubleSide });
  keelM.onBeforeCompile = (sh) => {
    sh.uniforms.tinta = { value: tinta };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tinta;')
      .replace('#include <map_fragment>', `vec4 sampledDiffuseColor = texture2D( map, vMapUv );
        sampledDiffuseColor.rgb = texture2D( tinta, vMapUv ).rgb;
        diffuseColor *= sampledDiffuseColor;`);
  };
  const keelG = new THREE.PlaneGeometry(L, H); keelG.translate(0, H / 2, 0);
  const keel = new THREE.Mesh(keelG, keelM);
  gL.add(new THREE.Mesh(geo, skin));
  const mr = new THREE.Mesh(geo, skin); mr.scale.z = -1; gR.add(mr);
  // vetri: lastre appena dentro la lamiera, solo dove il profilo ha i finestrini; quasi trasparenti ma riflettono
  const glass = new THREE.MeshPhysicalMaterial({ color: '#e6f0f0', roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.3, alphaMap: vetri, depthWrite: false, envMapIntensity: 1.7 });
  const g1 = new THREE.Mesh(geo, glass); g1.scale.z = 0.985; g1.renderOrder = 2; gL.add(g1);
  const g2 = new THREE.Mesh(geo, glass); g2.scale.z = -0.985; g2.renderOrder = 2; gR.add(g2);

  // fari: appoggiati sulla scocca, alla quota letta dal profilo
  const zl = halfW * 0.5, row = Math.round(car.lampV * NY);
  let ix = 0; while (ix < NX && h[row * W + ix] * halfW < zl) ix++;
  const lx = (ix / NX - 0.5) * L + 0.012, ly = (1 - car.lampV) * H;
  const lensG = new THREE.SphereGeometry(0.072, 24, 16), ringG = new THREE.TorusGeometry(0.076, 0.013, 10, 28);
  const lensM = new THREE.MeshPhysicalMaterial({ color: '#fff8e6', emissive: '#ffefc4', emissiveIntensity: 0.45, roughness: 0.08, clearcoat: 1 }), ringM = std('#e2e4e2', 0.16, 1);
  for (const [g, s] of [[gL, 1], [gR, -1]]) {
    const lens = new THREE.Mesh(lensG, lensM); lens.scale.set(0.42, 1, 1); lens.position.set(lx, ly, zl * s);
    const ring = new THREE.Mesh(ringG, ringM); ring.rotation.y = Math.PI / 2; ring.position.set(lx + 0.004, ly, zl * s);
    g.add(lens, ring);
  }

  // ruote: pneumatico tornito + disco con la ruota fotografata
  const rt = car.rt * L, tw = 0.125;
  const prof = [[0, -tw / 2], [rt * 0.86, -tw / 2], [rt * 0.97, -tw / 2 + 0.012], [rt, -tw / 2 + 0.035], [rt, tw / 2 - 0.035], [rt * 0.97, tw / 2 - 0.012], [rt * 0.86, tw / 2], [0, tw / 2]].map(([x, y]) => new THREE.Vector2(x, y));
  const tyreG = new THREE.LatheGeometry(prof, 44); tyreG.rotateX(Math.PI / 2);
  const tyreM = std('#1b1a18', 0.92, 0);
  const wheels = [];
  car.wheels.forEach((wh, i) => {
    const capG = new THREE.CircleGeometry(wh.d / 2 * L * 1.02, 44);
    const capM = new THREE.MeshStandardMaterial({ map: i ? cap2 : cap1, alphaTest: 0.5, roughness: 0.42, metalness: 0.2 });
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(tyreG, tyreM));
      const cap = new THREE.Mesh(capG, capM); cap.position.z = (tw / 2 + 0.003) * s; if (s < 0) cap.rotation.y = Math.PI;
      g.add(cap);
      g.userData = { z0: (halfW * 0.985 - tw / 2) * s, side: s };
      g.position.set((wh.x - 0.5) * L, (1 - wh.y) * H, g.userData.z0);
      wheels.push(g);
    }
  });

  // interni: si intravedono dai finestrini e si scoprono quando i gusci si aprono
  const inner = new THREE.Group(); // dai finestrini (trasparenti) si intravede sempre
  const x0 = (car.wheels[0].x - 0.5) * L, x1 = (car.wheels[1].x - 0.5) * L, wy = (1 - car.wheels[0].y) * H;
  const box = (w, hh, d, color, x, y, z = 0) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, hh, d, 3, Math.min(w, hh, d) * 0.28), std(color, 0.78, 0)); m.position.set(x, y, z); inner.add(m); return m; };
  box(x1 - x0 + rt * 1.2, 0.06, halfW * 1.25, '#3a362f', (x0 + x1) / 2, wy + 0.02);
  const axG = new THREE.CylinderGeometry(0.028, 0.028, halfW * 2, 10); axG.rotateX(Math.PI / 2);
  const axles = [x0, x1].map((x) => { const a = new THREE.Mesh(axG, std('#a9ada8', 0.3, 1)); a.position.set(x, wy, 0); a.scale.z = 0.85; inner.add(a); return a; });
  const sx = lerpN(x0, x1, 0.52), seatW = halfW * 0.5;
  for (const s of (car.key === 'knop' ? [0] : [1, -1])) {
    const zz = car.key === 'knop' ? 0 : s * halfW * 0.34, ww = car.key === 'knop' ? halfW * 1.1 : seatW;
    box(0.42, 0.12, ww, car.seat, sx, wy + 0.2, zz);
    box(0.1, 0.44, ww, car.seat, sx + 0.24, wy + 0.42, zz).rotation.z = -0.16;
  }
  const st = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 28), flat('#211f1c')); st.rotation.y = Math.PI / 2; st.rotation.z = 0.35;
  st.position.set(sx - 0.42, wy + 0.5, halfW * 0.34); inner.add(st);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 8), flat('#211f1c')); col.rotation.z = 1.05; col.position.set(sx - 0.58, wy + 0.4, halfW * 0.34); inner.add(col);
  const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, halfW * 0.9, 20), std('#b4bab4', 0.35, 0.9)); eng.rotation.x = Math.PI / 2; eng.position.set(x1 - 0.02, wy + 0.2, 0); inner.add(eng);
  box(0.3, 0.2, halfW * 0.55, '#b9bdb7', x1 - 0.02, wy + 0.36, 0);

  // ombra di contatto: un piano a terra con sfumatura radiale, gira e si schiaccia con l'auto
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(20,16,12,.62)'); gr.addColorStop(0.55, 'rgba(20,16,12,.3)'); gr.addColorStop(1, 'rgba(20,16,12,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); shadowTex = new THREE.CanvasTexture(c);
  }
  const shadowM = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.3, halfW * 3.6), shadowM);
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.004; ground.renderOrder = -1;
  const root = new THREE.Group();
  root.add(ground, gL, gR, keel, inner, ...wheels);
  const api = {
    root, L, H, halfW, wheels, fin, glass, shadowM, skin, turnU, inner,
    wheelPoint: new THREE.Vector3(x0, wy, halfW), lampPoint: new THREE.Vector3(lx, ly, 0), centre: new THREE.Vector3(0, H * 0.5, 0),
    explode(e) {
      gL.position.z = e * halfW * 1.05; gR.position.z = -e * halfW * 1.05;
      gL.position.y = gR.position.y = e * 0.05;
      for (const w of wheels) w.position.z = w.userData.z0 + w.userData.side * e * halfW * 2.1;
      keel.visible = e < 0.004 && fin.value < 0.5;
      for (const a of axles) a.scale.z = 0.85 + e * 2.1;
    },
    spin(a) { for (const w of wheels) w.rotation.z = a; },
  };
  return api;
}
const lerpN = (a, b, t) => a + (b - a) * t;

/**
 * Visore: un solo renderer con canvas trasparente, che si sposta tra gli "host" (palco, giro, scheda).
 * Camera ortografica in pixel: 1 unità = 1 px del canvas, così l'auto 3D combacia con l'immagine di profilo.
 * Stato in `v.s`: yaw, elev (rad), ppm (px per metro), gx/gy (punto dello schermo in cui cade `focus`), pitch, explode, spin.
 */
export function createViewer() {
  const canvas = document.createElement('canvas');
  canvas.className = 'gl3d'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const mob = window.matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -6000, 6000);
  // luce d'ambiente vera (stanza con pannelli luminosi, prefiltrata) + una luce chiave; tone mapping neutro per non spostare le tinte
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.15); sun.position.set(-0.6, 1.3, 1.5); scene.add(sun);
  const rig = new THREE.Group(), yawG = new THREE.Group(), pitchG = new THREE.Group();
  rig.add(yawG); yawG.add(pitchG); scene.add(rig);
  const v = {
    canvas, model: null, host: null, w: 1, h: 1, dirty: true, lost: false,
    s: { yaw: 0, elev: 0, ppm: 200, gx: 0, gy: 0, pitch: 0, explode: 0, spin: 0, shadow: 0, focus: new THREE.Vector3() },
  };
  const tmp = new THREE.Vector3();
  v.attach = (host) => { if (v.host !== host) { host.appendChild(canvas); v.host = host; } v.size(); };
  v.detach = () => { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); v.host = null; };
  v.size = () => {
    if (!v.host) return;
    const w = Math.max(2, v.host.clientWidth), h = Math.max(2, v.host.clientHeight);
    if (w === v.w && h === v.h) return;
    v.w = w; v.h = h; renderer.setSize(w, h, false);
    camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2; camera.updateProjectionMatrix();
    v.dirty = true;
  };
  v.setModel = (m) => { if (v.model === m) return; if (v.model) pitchG.remove(v.model.root); v.model = m; if (m) pitchG.add(m.root); v.dirty = true; };
  v.render = () => {
    if (!v.model || !v.host || v.lost) return;
    const s = v.s;
    rig.rotation.x = s.elev; yawG.rotation.y = s.yaw; pitchG.rotation.z = s.pitch;
    rig.scale.setScalar(s.ppm);
    const turn = Math.min(1, (Math.abs(Math.sin(s.yaw)) + Math.abs(s.elev)) * 4);
    v.model.glass.opacity = 0.34 * turn; v.model.turnU.value = turn;
    // di fianco la vernice è quasi opaca come nell'immagine; appena gira prende il lucido e i riflessi
    v.model.skin.clearcoat = 0.12 + 0.88 * turn; v.model.skin.envMapIntensity = 0.55 + 0.45 * turn;
    v.model.inner.visible = s.explode > 0.004 || turn > 0.12; v.model.shadowM.opacity = s.shadow * (1 - 0.6 * s.explode);
    v.model.fin.value = Math.abs(Math.sin(s.yaw)) < 0.05 && Math.abs(s.elev) < 0.05 && s.explode < 0.01 ? 1 : 0;
    v.model.explode(s.explode); v.model.spin(s.spin);
    rig.position.set(0, 0, 0); rig.updateMatrixWorld(true);
    tmp.copy(s.focus); pitchG.localToWorld(tmp);
    rig.position.set(s.gx - v.w / 2 - tmp.x, v.h / 2 - s.gy - tmp.y, 0);
    renderer.render(scene, camera);
    v.dirty = false;
  };
  v.warm = () => { try { renderer.compile(scene, camera); renderer.render(scene, camera); } catch (e) { /* si compilerà al primo uso */ } };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); v.lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { v.lost = false; v.dirty = true; });
  return v;
}
