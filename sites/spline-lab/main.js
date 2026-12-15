// Spline lab: il carosello modellato in Spline, caricato come GLB e vestito nel nostro motore.
// Finché assets/model.json non indica un GLB, la stessa geometria viene ricostruita dai profili
// usati in Spline, così la pagina e i materiali si possono provare subito.
import {
  THREE, gsap, createStage, smoothScroll, autoReveal, boot, splitText,
  webglAvailable, noWebGLFallback, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { loadGLB, findMeshes, studioEnvironment, cylindricalUV, planarUV } from './_shared/engine/gltf.js';
import { canTextures, labelTextures, crownTextures, radialBrushed, terrazzoTextures } from './textures.js';

const MANIFEST_URL = 'assets/model.json'; // { "glb": "carosello.glb" } oppure null finché il file non c'è
const PLATFORM_DIAMETER = 7.6; // unità di scena: tutto il modello viene scalato su questa misura

smoothScroll();
autoReveal();
document.querySelectorAll('[data-split]').forEach((el) => splitText(el, el.dataset.split || 'chars'));

// ------------------------------------------------ profili (gli stessi di Spline)
// [raggio, altezza] in unità Spline: 1 unità = 1 mm circa (lattina 121 mm, bottiglia 222 mm)
const PROFILES = {
  can: [[0, 5], [25, 5], [27, 0], [31, 1], [33, 9], [33, 106], [31, 113], [27, 119], [27, 121], [0, 121]],
  lid: [[0, 0], [27, 0], [27, 3], [24, 3], [23, 1], [0, 1]],
  bottle: [[0, 0], [27, 0], [30, 4], [30, 118], [29, 128], [22, 152], [14, 176], [12, 198], [12, 214], [13, 216], [13, 222], [0, 222]],
  label: [[30.3, 0], [31.6, 0], [31.6, 64], [30.3, 64], [30.3, 0]],
  platform: [[0, 0], [372, 0], [380, 6], [380, 18], [376, 24], [0, 24]],
};

function lathe(profile, segments = 64) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, segments);
  g.computeVertexNormals();
  return g;
}

/** Ricostruzione del file Spline: stessi nomi, stesse posizioni, stessa gerarchia. */
function buildFallback() {
  const root = new THREE.Group();
  const carousel = new THREE.Group(); carousel.name = 'Carosello';
  root.add(carousel);
  const R = 300, Y0 = 24;
  const add = (name, geo, x, y, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
    m.name = name; m.position.set(x, y, z); carousel.add(m); return m;
  };
  add('Prodotto Piattaforma', lathe(PROFILES.platform, 96), 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R, n = i + 1;
    if (i % 2 === 0) {
      add(`Prodotto ${n} Lattina`, lathe(PROFILES.can), x, Y0, z);
      add(`Prodotto ${n} Coperchio`, lathe(PROFILES.lid, 48), x, Y0 + 119.5, z);
    } else {
      add(`Prodotto ${n} Bottiglia`, lathe(PROFILES.bottle), x, Y0, z);
      add(`Prodotto ${n} Etichetta`, lathe(PROFILES.label), x, Y0 + 40, z);
      add(`Prodotto ${n} Tappo`, new THREE.CylinderGeometry(13.6, 13.6, 9, 48), x, Y0 + 220, z);
    }
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(410, 410, 8, 96), new THREE.MeshStandardMaterial());
  base.name = 'Base Fissa'; base.position.y = -4; root.add(base);
  return { scene: root, source: 'fallback' };
}

// --------------------------------------------------------------- materiali
const productIndex = (name) => {
  const m = name.match(/Prodotto[\s_]+(\d+)/); // il loader GLTF cambia gli spazi in "_"
  return m ? Math.floor((parseInt(m[1], 10) - 1) / 2) : 0;
};

function dressModel(root, { lite }) {
  const crown = crownTextures();
  const brushed = radialBrushed();
  const terrazzo = terrazzoTextures();

  // Spline esporta anche luci e camere: qui le decide il motore
  const extra = [];
  root.traverse((o) => { if (o.isLight || o.isCamera) extra.push(o); });
  extra.forEach((o) => o.removeFromParent());

  root.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name || '';
    o.castShadow = true; o.receiveShadow = true;

    if (/Fondale/i.test(name)) { o.visible = false; return; } // lo sfondo lo fa la pagina

    if (/Lattina/i.test(name)) {
      cylindricalUV(o.geometry);
      const t = canTextures(productIndex(name));
      o.material = new THREE.MeshPhysicalMaterial({
        map: t.map, roughnessMap: t.orm, metalnessMap: t.orm,
        roughness: 1, metalness: 1, clearcoat: 0.9, clearcoatRoughness: 0.12,
      });
    } else if (/Coperchio/i.test(name)) {
      planarUV(o.geometry);
      o.material = new THREE.MeshStandardMaterial({ color: 0xd4d7dc, roughnessMap: brushed.orm, roughness: 1, metalness: 1 });
    } else if (/Bottiglia/i.test(name)) {
      const amber = productIndex(name) % 2 === 0;
      o.material = glassMaterial(amber, lite);
      o.castShadow = false;
      addLiquid(o, amber);
    } else if (/Etichetta/i.test(name)) {
      cylindricalUV(o.geometry);
      const t = labelTextures(productIndex(name));
      o.material = new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 0.6, roughness: 0.78, metalness: 0 });
    } else if (/Tappo/i.test(name)) {
      cylindricalUV(o.geometry);
      o.material = new THREE.MeshStandardMaterial({ color: 0xc9a03a, bumpMap: crown.bump, bumpScale: 2, roughness: 0.32, metalness: 1 });
    } else if (/Piattaforma/i.test(name)) {
      planarUV(o.geometry);
      o.material = new THREE.MeshPhysicalMaterial({
        map: terrazzo.map, roughnessMap: terrazzo.orm, roughness: 1, metalness: 0,
        clearcoat: 0.7, clearcoatRoughness: 0.18,
      });
    } else if (/Base/i.test(name)) {
      o.material = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.45, metalness: 0.8 });
    }
  });
}

function glassMaterial(amber, lite) {
  const tint = amber ? 0x8a4b12 : 0x2b6b3a;
  if (lite) {
    // mobile: niente pass di trasmissione, vetro semitrasparente leggero
    return new THREE.MeshPhysicalMaterial({
      color: tint, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62,
      clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.04, metalness: 0, transmission: 1, ior: 1.5, thickness: 6,
    attenuationColor: tint, attenuationDistance: amber ? 0.32 : 0.45,
    clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1,
  });
}

/** Liquido dentro la bottiglia: profilo ristretto fino al collo, nelle unità della mesh. */
function addLiquid(bottle, amber) {
  bottle.geometry.computeBoundingBox();
  const bb = bottle.geometry.boundingBox;
  const k = (bb.max.y - bb.min.y) / 222;
  const fill = 168;
  const prof = PROFILES.bottle.filter(([, y]) => y <= fill).map(([r, y]) => [Math.max(0, r - 2.2), Math.max(y, 3)]);
  prof.push([prof[prof.length - 1][0], fill], [0, fill]);
  const geo = lathe(prof.map(([r, y]) => [r * k, y * k]), 48);
  const liquid = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: amber ? 0x4a1c03 : 0x8a6410, roughness: 0.12, metalness: 0,
    sheen: 0.3,
  }));
  liquid.name = bottle.name.replace(/Bottiglia/i, 'Liquido');
  liquid.position.set((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2);
  liquid.castShadow = true;
  bottle.add(liquid);
}

/** Sfondo come texture di scena (stesso gradiente della pagina): il vetro lo rifrange. */
function backdropTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(512, 400, 40, 512, 460, 760);
  g.addColorStop(0, '#f1ece3'); g.addColorStop(0.45, '#d9d4cb'); g.addColorStop(1, '#a9a298');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Scala e centra il modello: piattaforma di diametro fisso, base a y = 0. */
function normalize(root) {
  const plat = findMeshes(root, 'Piattaforma')[0] || root;
  const box = new THREE.Box3().setFromObject(plat);
  const size = box.getSize(new THREE.Vector3());
  const s = PLATFORM_DIAMETER / Math.max(size.x, size.z);
  root.scale.multiplyScalar(s);
  root.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(plat);
  const c = all.getCenter(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= all.min.y;
}

// ------------------------------------------------------------------- scena
async function buildScene() {
  const lite = isMobile;
  const stage = createStage({ fov: 30, cameraPosition: [0, 3, 12], exposure: 1.05, far: 120 });
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  studioEnvironment(renderer, scene, { intensity: 0.9 });
  scene.background = backdropTexture();

  const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
  key.position.set(3, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  key.shadow.radius = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.SpotLight(0xffd7a8, 60, 30, 0.6, 0.6, 1.4);
  rim.position.set(-6, 5, -5);
  scene.add(rim);

  // pavimento che riceve solo le ombre: lo sfondo è il gradiente CSS della pagina
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.09; floor.receiveShadow = true;
  scene.add(floor);

  const manifest = await fetch(MANIFEST_URL).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const gltf = (manifest.glb && (await loadGLB(`assets/${manifest.glb}`))) || buildFallback();
  const root = gltf.scene;
  dressModel(root, { lite });
  normalize(root);
  scene.add(root);
  document.querySelectorAll('[data-source]').forEach((el) => {
    el.textContent = gltf.source === 'glb'
      ? 'Sorgente: GLB esportato da Spline'
      : 'Sorgente: geometria ricostruita (GLB non ancora esportato)';
  });

  const carousel = root.getObjectByName('Carosello') || root;
  const target = new THREE.Vector3(0, 1.25, 0);

  // regia guidata dallo scroll: camera in coordinate sferiche + giri del carosello
  // ox: spostamento orizzontale del quadro (frazione di larghezza), il 3D lascia spazio al testo
  const side = lite ? 0 : 0.2;
  const cam = { az: -0.32, el: 0.24, dist: 13.5, ty: 1.25, ox: -side, spin: 0 };
  const shots = [
    { az: 0.02, el: 0.07, dist: 8, ty: 1.35, ox: -side },
    { az: 0.55, el: 0.5, dist: 11.5, ty: 1.0, ox: side },
    { az: -0.1, el: 1.05, dist: 12.5, ty: 0.4, ox: -side },
    { az: -0.32, el: 0.2, dist: 12.8, ty: 1.25, ox: side },
  ];
  // finale: carosello di nuovo al centro, dietro la scritta di chiusura
  gsap.to(cam, { ox: 0, ease: 'none', scrollTrigger: { trigger: '.outro', start: 'top bottom', end: 'top 30%', scrub: 1 } });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.story', start: 'top top', end: 'bottom bottom', scrub: 1.2 } });
  shots.forEach((s, i) => tl.to(cam, { ...s, duration: 1, ease: 'sine.inOut' }, i));
  // un giro completo su quattro capitoli: ogni capitolo porta avanti due prodotti
  tl.to(cam, { spin: Math.PI * 2 * (shots.length / 8) * 2, duration: shots.length, ease: 'none' }, 0);

  let idle = 0;
  stage.onFrame((t, dt, p) => {
    if (!reducedMotion) idle += dt * 0.08;
    carousel.rotation.y = cam.spin + idle;
    const az = cam.az + p.sx * 0.06, el = cam.el + p.sy * 0.03;
    target.y = cam.ty;
    // schermi stretti (telefono in verticale): la camera arretra finché la piattaforma entra in larghezza
    const dist = cam.dist * Math.pow(Math.max(1, 1.45 / camera.aspect), 0.85);
    camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      target.y + Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
    camera.lookAt(target);
    const w = window.innerWidth, h = window.innerHeight;
    camera.setViewOffset(w, h, cam.ox * w, 0, w, h);
  });
  return gltf;
}

if (webglAvailable()) boot([buildScene()]); else { noWebGLFallback(); boot([]); }
