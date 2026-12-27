// Auto della gara: un modello GLB caricato una volta e clonato per ogni pilota, con vernice propria,
// ruote che girano e sterzano, fari e fanali accesi, fiamme dagli scarichi, logo sulle portiere e sul cofano.
// Il modello è in "unità del modello" (muso verso +X, asse delle ruote lungo Z): qui viene scalato in metri.
// Ogni voce di MODELS dice misure, ruote (nodi da far girare), materiali da sostituire, fari e scarichi.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { createFlames, createLampGlows } from './effects.js';
import { radialTexture } from './track.js';

export const MODELS = {
  mustang: {
    url: 'media/mustang.glb',
    cylinders: 8,
    length: 4.7,             // metri reali
    units: 6.97,             // lunghezza in unità del modello
    center: [-0.4, 0.116],   // centro dell'auto (x, z) nel modello
    wheelY: 0.153, wheelR: 0.515,
    badges: ['M_GrillLogo1', 'M_GrillLogo2', 'M_BackLogo1', 'M_GasCapLogo', 'M_IntakeText1', 'M_IntakeText2'],
    exhaust: { x: -3.95, y: 0.248, z: [1.0, 0.866, -0.634, -0.774] },
    lamps: [
      ...[[2.69, 0.58, 0.85], [2.69, 0.58, -0.61]].map((p) => ({ kind: 'head', p, size: 0.7, color: '#fff1d6' })),
      ...[[2.45, 0.59, 1.18], [2.45, 0.59, -0.94]].map((p) => ({ kind: 'head', p, size: 0.6, color: '#fff1d6' })),
      ...[[-3.9, 0.69, 0.97], [-3.9, 0.69, -0.74]].map((p) => ({ kind: 'tail', p, size: 1.0, color: '#ff1634' })),
      ...[[-3.55, 0.44, 1.4], [-3.55, 0.44, -1.17]].map((p) => ({ kind: 'tail', p, size: 0.35, color: '#ff2a40' })),
    ],
    doorLogo: { x: -0.6, y: 0.56, w: 1.12 },
    hoodLogo: { x: 2.3, w: 0.78 },
    rearLogo: { panel: true, y: 0.985, w: 0.5 },  // sul pannello verticale: il cofano è coperto dallo spoiler
    // ruote: centro = pneumatico; girano tutti i nodi M_Wheel<angolo>* tranne i freni
    wheel: (root, c) => ({
      center: root.getObjectByName(`M_Wheel${c}Tire`).getWorldPosition(new THREE.Vector3()),
      parts: root.children.filter((o) => o.name.startsWith(`M_Wheel${c}`) && !/brake/i.test(o.name)),
    }),
    materials: (m) => ({
      M_Paintjob1: m.paint, M_PaintJob2: m.paint,
      M_ChromeTrim: m.chrome, M_ChromeTrim2: m.chrome, M_Rim2: m.chrome, M_Mirror1: m.chrome,
      M_Glass1: m.glass, M_WindShield: m.glass,
      M_HeadLight1: m.headBulb, M_HeadLight2: m.headGlass,
      M_Tailight1: m.tail, M_Tailight2: m.tailGlass,
      M_dark: m.dark,
    }),
    paintNames: ['M_Paintjob1', 'M_PaintJob2'],
  },
  // Mercedes-Benz 300 SL (1954), modello 3D di Tobias-Pisarovic: convertito da .blend, senza abitacolo
  // di dettaglio, ridotto a circa 186 mila triangoli e compresso Draco. Unità = metri, ruote già separate.
  mercedes: {
    url: 'media/mercedes-300sl.glb',
    cylinders: 6,
    length: 4.52,
    units: 4.763,
    center: [1.022, 0],
    wheelY: 0.372, wheelR: 0.372,
    badges: [],
    exhaust: { x: -1.33, y: 0.275, z: [-0.52] },
    lamps: [
      ...[[3.3, 0.72, 0.75], [3.3, 0.72, -0.75]].map((p) => ({ kind: 'head', p, size: 0.45, color: '#fff1d6' })),
      ...[[-1.12, 0.46, 0.6], [-1.12, 0.46, -0.6]].map((p) => ({ kind: 'tail', p, size: 0.7, color: '#ff1634' })),
    ],
    doorLogo: { x: 0.84, y: 0.8, w: 0.6 },   // sulla portiera ad ali di gabbiano, sopra la piega inferiore
    hoodLogo: { x: 2.55, w: 0.62 },
    rearLogo: { x: -0.72, w: 0.56 },
    wheel: (root, c) => {
      const n = root.getObjectByName(`Wheel_${c}`);
      return { center: n.getWorldPosition(new THREE.Vector3()), parts: [n] };
    },
    materials: (m) => ({
      'Mercedes Benz 300 SL 1954': m.paint,
      metal: m.chrome, 'metal rough': m.chrome, Mirror: m.chrome,
      Glass: m.glass,
      light: m.headBulb, 'light glass': m.headGlass,
      'light.001': m.tail,
      'Tyre.001': m.rubber, 'Tyre.002': m.rubber,
      'metal black': m.dark, black: m.dark, cooler: m.dark,
      'Interior car': m.leather, 'Interior seat': m.leather,
    }),
    paintNames: ['Mercedes Benz 300 SL 1954'],
  },
  // Citroën 2CV "Charleston": FBX con texture base color fornite a parte (carrozzeria, abitacolo, ruote).
  // Convertito in metri, ruote separate con il perno al centro, texture webp e geometria Draco.
  // La carrozzeria resta con la sua livrea rossa e nera: niente tinta del giocatore.
  citroen2cv: {
    url: 'media/citroen-2cv.glb',
    cylinders: 2,
    length: 3.86,
    units: 4.05,
    center: [-0.8125, 0],
    wheelY: -0.0835, wheelR: 0.3265,
    badges: [],
    exhaust: { x: -2.62, y: -0.05, z: [-0.35] },
    lamps: [
      ...[[1.0, 0.47, 0.49], [1.0, 0.47, -0.49]].map((p) => ({ kind: 'head', p, size: 0.4, color: '#fff1d6' })),
      ...[[-2.74, 0.21, 0.37], [-2.74, 0.21, -0.37]].map((p) => ({ kind: 'tail', p, size: 0.45, color: '#ff1634' })),
    ],
    doorLogo: { x: -0.6, y: 0.47, w: 0.62 },
    hoodLogo: { x: 0.45, w: 0.46 },
    rearLogo: { panel: true, y: 0.6, w: 0.42, depth: 0.5 },
    wheel: (root, c) => {
      const n = root.getObjectByName(`Wheel_${c}`);
      return { center: n.getWorldPosition(new THREE.Vector3()), parts: [n] };
    },
    materials: (m) => ({ Windshield: m.glass, glass: m.glass }),
    paintNames: [],
    logoNames: ['Car'],
    // la livrea è una texture: il colore scelto sostituisce solo le zone rosse (le nere restano nere)
    tintNames: ['Car'],
  },
};

// Auto classiche convertite con lo stesso procedimento (scratchpad/cars/convert.py): FBX → metri, muso verso +X,
// a terra, ruote separate nei nodi Wheel_FL/FR/BL/BR con il perno al centro, materiali con nomi standard.
const CANON = (m) => ({
  PAINT: m.paint, CHROME: m.chrome, Chrome: m.chrome, GLASS: m.glass, HEAD: m.headBulb, HEADGLASS: m.headGlass,
  TAIL: m.tail, TAILGLASS: m.tailGlass, RUBBER: m.rubber, DARK: m.dark, INTERIOR: m.leather,
});
function classic(o) {
  const lamp = (kind, [x, y, z], size, color) => [[x, y, z], [x, y, -z]].map((p) => ({ kind, p, size, color }));
  return {
    url: `media/${o.file}.glb`,
    cylinders: o.cyl,
    length: o.len, units: o.len, center: [0, 0],
    wheelY: o.wheelY, wheelR: o.wheelR,
    badges: [],
    cut: o.cut || [],
    exhaust: o.exhaust,
    lamps: [...lamp('head', o.head, o.headSize || 0.45, '#fff1d6'), ...lamp('tail', o.tail, o.tailSize || 0.45, '#ff1634')],
    doorLogo: o.door, hoodLogo: o.hood, rearLogo: o.rear,
    wheel: (root, c) => {
      const n = root.getObjectByName(`Wheel_${c}`);
      return { center: n.getWorldPosition(new THREE.Vector3()), parts: [n] };
    },
    materials: CANON,
    paintNames: ['PAINT'],
    name: o.name, year: o.year,
  };
}
Object.assign(MODELS, {
  beetle: classic({
    file: 'beetle', name: 'Beetle', year: '', cyl: 4, len: 4.08, wheelY: 0.427, wheelR: 0.308,
    head: [1.78, 0.74, 0.49], tail: [-1.49, 0.68, 0.5],
    exhaust: { x: -1.98, y: 0.28, z: [0.42, -0.42] },
    door: { x: 0.29, y: 0.68, w: 0.6 }, hood: { x: 1.35, w: 0.5 }, rear: { panel: true, y: 0.98, w: 0.36, depth: 0.3 },
  }),
  jaguar: classic({
    file: 'jaguar-mk2', name: 'Jaguar Mk 2', year: '1962', cyl: 6, len: 4.59, wheelY: 0.326, wheelR: 0.319,
    head: [2.06, 0.64, 0.65], tail: [-2.13, 0.54, 0.55],
    exhaust: { x: -2.3, y: 0.25, z: [-0.42] },
    door: { x: 0.05, y: 0.72, w: 0.8 }, hood: { x: 1.65, w: 0.6 }, rear: { panel: true, y: 0.91, w: 0.36, depth: 0.3 },
  }),
  fiat500: classic({
    file: 'fiat-500', name: 'Fiat 500', year: '', cyl: 2, len: 2.97, wheelY: 0.261, wheelR: 0.249,
    head: [1.29, 0.58, 0.41], tail: [-1.34, 0.47, 0.46], headSize: 0.38, tailSize: 0.35,
    exhaust: { x: -1.45, y: 0.2, z: [0.25] },
    door: { x: 0.19, y: 0.55, w: 0.5 }, hood: { x: 1.05, w: 0.42 }, rear: { panel: true, y: 0.77, w: 0.38, depth: 0.25 },
    // stemmino cromato al centro del cofano motore: starebbe sopra il logo
    cut: [{ mesh: 'Plane004_5', min: [-1.3, 0.765, -0.022], max: [-1.18, 0.81, 0.022] }],
  }),
  fiat131: classic({
    file: 'fiat-131-abarth', name: 'Fiat 131 Abarth', year: '1977', cyl: 4, len: 4.19, wheelY: 0.298, wheelR: 0.294,
    head: [2.01, 0.52, 0.44], tail: [-2.01, 0.62, 0.49],
    exhaust: { x: -2.1, y: 0.22, z: [-0.45] },
    door: { x: 0.34, y: 0.62, w: 0.68 }, hood: { x: 1.55, w: 0.6 }, rear: { x: -1.8, w: 0.5 },
  }),
  figaro: classic({
    file: 'nissan-figaro', name: 'Nissan Figaro', year: '1991', cyl: 4, len: 3.74, wheelY: 0.254, wheelR: 0.25,
    head: [1.78, 0.62, 0.5], tail: [-1.82, 0.62, 0.55],
    exhaust: { x: -1.88, y: 0.2, z: [-0.4] },
    door: { x: -0.05, y: 0.58, w: 0.6 }, hood: { x: 1.3, w: 0.5 }, rear: { x: -1.6, w: 0.42 },
  }),
});

const cache = {};
export function loadModel(key) {
  if (cache[key]) return cache[key];
  const def = MODELS[key];
  const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
  const loader = new GLTFLoader().setDRACOLoader(draco);
  cache[key] = new Promise((resolve, reject) => loader.load(def.url, (g) => resolve(g.scene), undefined, reject));
  return cache[key];
}

// ---------------------------------------------------------------------------------------------
// Logo (testo, "o" rossa, "o" blu) disegnato una volta su due canvas: portiere e cofano
// ---------------------------------------------------------------------------------------------
let logoTex = null;
function logoTextures() {
  if (logoTex) return logoTex;
  const LW = 1024, LH = 452;
  const make = (W, H) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { c, t, W, H };
  };
  // due versioni: scritta bianca per le vernici scure, scritta scura per quelle chiare (bianco perla, giallo)
  const door = make(LW, LH), hood = make(560, 236), doorDark = make(LW, LH), hoodDark = make(560, 236);
  const layers = ['text', 'red', 'blue'].map((k) => { const im = new Image(); im.src = `media/layer-${k}.svg`; return im; });
  Promise.all(layers.map((im) => im.decode().catch(() => {}))).then(() => {
    // la scritta ricolorata: si disegna il livello bianco e lo si riempie di scuro dove è pieno
    const ink = make(LW, LH), gi = ink.c.getContext('2d');
    gi.drawImage(layers[0], 0, 0, LW, LH);
    gi.globalCompositeOperation = 'source-in'; gi.fillStyle = '#121419'; gi.fillRect(0, 0, LW, LH);
    for (const [d, dark] of [[door, false], [hood, false], [doorDark, true], [hoodDark, true]]) {
      const g = d.c.getContext('2d');
      g.clearRect(0, 0, d.W, d.H);
      g.drawImage(dark ? ink.c : layers[0], 0, 0, LW, LH);
      layers.slice(1).forEach((im) => g.drawImage(im, 0, 0, LW, LH));
      d.t.needsUpdate = true;
    }
  });
  const mat = (t) => new THREE.MeshPhysicalMaterial({
    map: t, transparent: true, depthWrite: false, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    side: THREE.DoubleSide,   // decalcomanie copiate da facce con le normali girate restano visibili
  });
  logoTex = {
    door: mat(door.t), hood: mat(hood.t), doorDark: mat(doorDark.t), hoodDark: mat(hoodDark.t), ratioDoor: LH / LW, ratioHood: 236 / 560 };
  return logoTex;
}

/**
 * Crea un'auto. template: scena del GLB già caricata. paint: colore. Restituisce l'oggetto visivo con update().
 */
export function createCar(scene, template, key, { paint = '#1f35c9', metal = 0.55 } = {}) {
  const def = MODELS[key];
  const S = def.length / def.units;           // metri per unità
  const [cx, cz] = def.center;
  const groundY = def.wheelY - def.wheelR;
  const root = template.clone(true);
  // tutto il lavoro sul modello (materiali, decalcomanie, ruote) si fa con la radice ferma nell'origine
  root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const mats = setupMaterials(root, def, paint, metal);
  const tint = tintMaterials(root, def);
  const decals = buildLogos(root, def, mats.logoMeshes, cz);
  logoInk(decals, paint);

  const body = new THREE.Group();
  body.position.set(cx, def.wheelY, cz);
  root.add(body);
  const corners = {};
  for (const c of ['FL', 'FR', 'BL', 'BR']) {
    const { center, parts } = def.wheel(root, c);
    const steer = new THREE.Group(); steer.position.copy(center); root.add(steer);
    const spin = new THREE.Group(); steer.add(spin);
    parts.forEach((o) => spin.attach(o));
    corners[c] = { steer, spin, center };
  }
  root.children.slice().forEach((o) => {
    if (o === body || Object.values(corners).some((w) => w.steer === o)) return;
    body.attach(o);
  });
  decals.forEach((d) => body.attach(d));
  root.updateMatrixWorld(true);
  const lp = (x, y, z) => body.worldToLocal(new THREE.Vector3(x, y, z));
  const tips = def.exhaust.z.map((z) => lp(def.exhaust.x, def.exhaust.y, z));
  const flames = createFlames(body, tips);
  const glows = createLampGlows(body, def.lamps.map((l) => ({ kind: l.kind, pos: lp(...l.p), size: l.size, color: l.color })));

  // gerarchia nel mondo: group (posizione e direzione in metri) → scaled → root (centro auto nell'origine)
  const group = new THREE.Group();
  const scaled = new THREE.Group();
  scaled.scale.setScalar(S);
  root.position.set(-cx, -groundY, -cz);
  scaled.add(root);
  group.add(scaled);
  // ombra morbida sotto l'auto
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(def.length * 1.25, 2.6), new THREE.MeshBasicMaterial({
    map: shadowTexture(), transparent: true, depthWrite: false, color: '#000000', opacity: 0.85,
  }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05; shadow.renderOrder = 1;
  group.add(shadow);
  scene.add(group);
  group.add(shadowCaster(key, group, def));
  // pezzi piccoli (maniglie, griglie, interni…): fuori dai riflessi, e spariscono quando l'auto è lontana
  const detail = [];
  { group.updateMatrixWorld(true); const bs = new THREE.Sphere();
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.userData.caster || o === shadow) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      bs.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (bs.radius < 0.7) { o.layers.set(2); if (bs.radius < 0.45 && !/wheel|tire|tyre/i.test(o.name)) detail.push(o); }
    }); }
  let isFar = false;

  const wheelR = def.wheelR * S;
  const tmp = new THREE.Vector3();
  let spinF = 0, spinR = 0, roll = 0, pitch = 0, steerVis = 0, airPitch = 0;
  const dents = createDents(root, body, def, S);
  // ruote che volano via: una dopo un urto forte, tutte e quattro quando l'auto viene distrutta
  const loose = [];
  const debris = [];
  const paintBase = new THREE.Color(paint), charCol = new THREE.Color('#141110');
  let burnt = 0, wrecked = false;
  let tiltX = 0, tiltZ = 0;
  const fling = (c, v, power = 1) => {
    if (loose.some((l) => l.c === c)) return;
    const w = corners[c];
    if (!w) return;
    const obj = w.spin;
    const home = { parent: w.steer, pos: obj.position.clone(), quat: obj.quaternion.clone() };
    scene.attach(obj);
    const side = c[1] === 'L' ? -1 : 1;
    const r = new THREE.Vector3(0, 0, side).applyQuaternion(group.quaternion);
    const f = new THREE.Vector3(1, 0, 0).applyQuaternion(group.quaternion);
    const vel = f.multiplyScalar(v * 0.9).addScaledVector(r, (4 + Math.random() * 3) * power).setY((5 + Math.random() * 3) * power);
    loose.push({ c, obj, home, vel, rot: new THREE.Vector3(Math.random() * 8, Math.random() * 4, 10 + Math.random() * 10) });
  };
  const unfling = (c) => {
    const i = loose.findIndex((l) => l.c === c);
    if (i < 0) return;
    const { obj, home } = loose[i];
    home.parent.add(obj);
    obj.position.copy(home.pos); obj.quaternion.copy(home.quat);
    gsapPop(obj);
    loose.splice(i, 1);
  };
  const car = {
    group, body, flames, glows, paint: mats.paint, length: def.length,
    get wrecked() { return wrecked; },
    /** punti a terra delle ruote posteriori, nel mondo (per il fumo) */
    rearContactWorld() {
      return ['BL', 'BR'].map((c) => {
        const w = corners[c].steer.getWorldPosition(new THREE.Vector3());
        w.y = 0.2; return w;
      });
    },
    exhaustWorld() { return tips.map((p) => body.localToWorld(tmp.copy(p)).clone()); },
    /** vernice; color null = livrea originale (solo per le auto con la livrea in texture) */
    setPaint(color, m = metal) {
      logoInk(decals, color);
      if (tint) { tint.on.value = color ? 1 : 0; if (color) tint.color.value.set(color); return; }
      if (!color) return;
      mats.paint.color.set(color); mats.paint.metalness = m; paintBase.set(color);
    },
    /** ammaccatura nel punto d'urto (coordinate dell'auto in metri: x avanti, y su, z destra) */
    dent(imp) { dents.hit(imp); },
    /** riparazione ai box: t da 0 (com'era) a 1 (nuova) */
    repair(t) { dents.repair(t); },
    setFar(v) { if (v === isFar) return; isFar = v; detail.forEach((o) => { o.visible = !v; }); },
    detachWheel(c, v) { fling(c, v); },
    attachWheel() { [...loose].forEach((l) => unfling(l.c)); },
    /** auto distrutta: le ruote volano via, pezzi di carrozzeria, vernice bruciata */
    explode(v = 10) {
      if (wrecked) return;
      wrecked = true;
      ['FL', 'FR', 'BL', 'BR'].forEach((c) => fling(c, v * 0.4, 1.5));
      const n = 14;
      for (let k = 0; k < n; k++) {
        const big = k < 4;
        const g = new THREE.BoxGeometry(big ? 0.9 : 0.35 + Math.random() * 0.3, 0.05, big ? 0.6 : 0.25 + Math.random() * 0.25);
        const m = new THREE.Mesh(g, k % 3 ? mats.paint : mats.chrome);
        m.position.copy(group.position).add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.9 + Math.random() * 0.6, (Math.random() - 0.5) * 1.6));
        scene.add(m);
        const a = Math.random() * Math.PI * 2;
        debris.push({ m, vel: new THREE.Vector3(Math.cos(a) * (4 + Math.random() * 7), 6 + Math.random() * 7, Math.sin(a) * (4 + Math.random() * 7)), rot: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14), life: 7 + Math.random() * 2 });
      }
      paintBase.copy(mats.paint.color);
      dents.hit({ x: 1.6, y: 0.8, z: 0.4, str: 1 }); dents.hit({ x: -1.5, y: 0.9, z: -0.4, str: 1 }); dents.hit({ x: 0, y: 1.2, z: 0, str: 1 });
    },
    /** dopo il relitto: auto nuova */
    restore() {
      if (!wrecked) return;
      wrecked = false; burnt = 0;
      mats.paint.color.copy(paintBase); mats.paint.roughness = 0.3; mats.paint.clearcoat = 1;
      [...loose].forEach((l) => unfling(l.c));
      dents.repair(1);
      gsapPop(group);
    },
    /** sim: stato fisico (car-sim.js) */
    update(sim, dt, t) {
      group.position.set(sim.x, sim.y || 0, sim.z);
      group.rotation.y = sim.h + sim.drift;
      // ruote: angolo = distanza / raggio; in partenza bruciando le gomme le posteriori girano più veloci
      spinF -= (sim.v / wheelR) * dt;
      spinR -= (sim.v / wheelR + sim.burn * 40) * dt;
      steerVis += (sim.steer * 0.45 - steerVis) * Math.min(1, dt * 12);
      for (const [c, w] of Object.entries(corners)) {
        w.spin.rotation.z = c[0] === 'F' ? spinF : spinR;
        if (c[0] === 'F') w.steer.rotation.y = steerVis;
      }
      // carrozzeria: si siede dietro in accelerazione, si inclina verso l'esterno in curva
      const p = THREE.MathUtils.clamp(sim.accel * 0.0035, -0.03, 0.035);
      pitch += (p - pitch) * Math.min(1, dt * 6);
      const r = THREE.MathUtils.clamp(-sim.latAcc * 0.0028, -0.045, 0.045);
      roll += (r - roll) * Math.min(1, dt * 6);
      body.rotation.z = pitch;
      // in aria il muso segue la traiettoria; ribaltamento intorno all'asse lungo; ruota persa: l'auto si appoggia
      const apT = sim.air ? THREE.MathUtils.clamp(Math.atan2(sim.vy, Math.max(6, Math.abs(sim.v))) * 0.85, -0.45, 0.4) : 0;
      airPitch += (apT - airPitch) * Math.min(1, dt * (sim.air ? 5 : 12));
      const wo = sim.wheelOff || '';
      tiltZ += ((wo ? (wo[0] === 'F' ? -0.07 : 0.06) : 0) - tiltZ) * Math.min(1, dt * 8);
      tiltX += ((wo ? (wo[1] === 'L' ? 0.09 : -0.09) : 0) - tiltX) * Math.min(1, dt * 8);
      scaled.rotation.set((sim.rollA || 0) + tiltX, 0, airPitch + tiltZ);
      // sul fianco si alza di mezza larghezza, sul tetto dell'altezza dell'auto
      const ra = sim.rollA || 0, cr = Math.cos(ra);
      scaled.position.y = Math.abs(Math.sin(ra)) * 0.95 + (cr < 0 ? -cr * 1.32 : 0) + (wo ? 0.04 : 0);
      // l'ombra resta a terra e si allarga con l'altezza
      const hgt = (sim.y || 0) - Math.max(-2, sim.ground || 0);
      shadow.position.y = 0.05 - hgt;
      shadow.material.opacity = 0.85 * Math.max(0.15, 1 - hgt / 6);
      if (!wrecked) {
        if (wo && !loose.some((l) => l.c === wo)) fling(wo, sim.v);
        if (!wo && loose.length) car.attachWheel();
      }
      for (const l of loose) {
        const o = l.obj;
        l.vel.y -= 13 * dt;
        o.position.addScaledVector(l.vel, dt);
        o.rotation.x += l.rot.x * dt; o.rotation.y += l.rot.y * dt; o.rotation.z += l.rot.z * dt;
        if (o.position.y < wheelR) {
          o.position.y = wheelR;
          l.vel.y = Math.abs(l.vel.y) * 0.45;
          l.vel.x *= 0.8; l.vel.z *= 0.8; l.rot.multiplyScalar(0.85);
        }
      }
      for (let k = debris.length - 1; k >= 0; k--) {
        const d = debris[k];
        d.life -= dt;
        d.vel.y -= 13 * dt;
        d.m.position.addScaledVector(d.vel, dt);
        if (d.m.position.y < 0.05) { d.m.position.y = 0.05; d.vel.multiplyScalar(0.5); d.vel.y = Math.abs(d.vel.y) * 0.3; d.rot.multiplyScalar(0.6); }
        d.m.rotation.x += d.rot.x * dt; d.m.rotation.y += d.rot.y * dt; d.m.rotation.z += d.rot.z * dt;
        if (d.life < 1) d.m.scale.setScalar(Math.max(0.01, d.life));
        if (d.life <= 0) { scene.remove(d.m); d.m.geometry.dispose(); debris.splice(k, 1); }
      }
      // vernice che brucia: diventa scura e opaca
      if (wrecked && burnt < 1) {
        burnt = Math.min(1, burnt + dt * 0.9);
        mats.paint.color.copy(paintBase).lerp(charCol, burnt * 0.92);
        mats.paint.roughness = 0.3 + burnt * 0.6; mats.paint.clearcoat = 1 - burnt;
      }
      body.rotation.x = roll + Math.sin(t * 1.7 + sim.seed) * 0.0015;
      body.position.y = def.wheelY + (sim.v < 1 ? Math.sin(t * (sim.rpm / 60) * Math.PI) * 0.003 : 0);
      // fanali posteriori più forti in frenata
      const brake = sim.brakeLight;
      mats.tail.emissiveIntensity += ((2.6 + brake * 6) - mats.tail.emissiveIntensity) * Math.min(1, dt * 12);
      mats.tailGlass.emissiveIntensity = mats.tail.emissiveIntensity * 0.4;
      glows.update(1, Math.min(1, 0.35 + brake * 0.8));
      flames.update(dt, t);
    },
  };
  return car;
}

// Tinta su una livrea disegnata in texture: dove il colore è rosso (rosso molto più forte di verde e blu)
// lo sostituisce con il colore scelto, mantenendo luci e ombre della texture.
function tintMaterials(root, def) {
  if (!def.tintNames) return null;
  const u = { color: { value: new THREE.Color('#c4122e') }, on: { value: 0 } };
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.material || !def.tintNames.includes(o.material.name)) return;
    let m = done.get(o.material);
    if (!m) {
      m = o.material.clone();
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uTint = u.color; sh.uniforms.uTintOn = u.on;
        sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uTintOn;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          vec3 cc = diffuseColor.rgb;
          float red = smoothstep(0.04, 0.16, cc.r - max(cc.g, cc.b) * 1.4);
          float shade = clamp(cc.r / 0.42, 0.25, 1.5);
          diffuseColor.rgb = mix(cc, uTint * shade, red * uTintOn);`);
      };
      m.customProgramCacheKey = () => 'tint2cv';
      done.set(o.material, m);
    }
    o.material = m;
  });
  return u;
}

// toglie da una mesh i triangoli con il baricentro dentro una scatola (coordinate del modello): per i fregi che fanno
// parte di una mesh più grande. La geometria è condivisa fra i cloni, quindi si taglia una volta sola.
function cutTriangles(mesh, min, max) {
  const g = mesh && mesh.geometry;
  if (!g || !g.index || g.userData.cut) return;
  g.userData.cut = true;
  const p = g.attributes.position, idx = g.index.array, keep = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(p, idx[i]); b.fromBufferAttribute(p, idx[i + 1]); c.fromBufferAttribute(p, idx[i + 2]);
    a.add(b).add(c).divideScalar(3).applyMatrix4(mesh.matrixWorld);
    const inside = a.x > min[0] && a.x < max[0] && a.y > min[1] && a.y < max[1] && a.z > min[2] && a.z < max[2];
    if (!inside) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
}

function setupMaterials(root, def, color, metal) {
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ea', metalness: 1, roughness: 0.14 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b0d14', roughness: 0.04, transparent: true, opacity: 0.62, envMapIntensity: 2 });
  const headBulb = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#fff1d6', emissiveIntensity: 9 });
  const headGlass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.35 });
  const tail = new THREE.MeshStandardMaterial({ color: '#2a0006', emissive: '#ff1030', emissiveIntensity: 2.6 });
  const tailGlass = new THREE.MeshPhysicalMaterial({ color: '#ff3048', roughness: 0.1, transparent: true, opacity: 0.45, emissive: '#ff1030', emissiveIntensity: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#111113', roughness: 0.92 });
  const leather = new THREE.MeshStandardMaterial({ color: '#2b1915', roughness: 0.75 });
  const map = def.materials({ paint, chrome, glass, headBulb, headGlass, tail, tailGlass, dark, rubber, leather });
  const paintMeshes = [], logoMeshes = [];
  const logoNames = def.logoNames || def.paintNames;   // superfici su cui proiettare i loghi
  // i materiali originali condivisi fra i cloni vengono sostituiti solo dove serve: gli altri restano condivisi
  for (const c of def.cut || []) cutTriangles(root.getObjectByName(c.mesh), c.min, c.max);
  root.traverse((o) => {
    if (def.badges.includes(o.name)) o.visible = false;
    if (!o.isMesh) return;
    const name = o.material && o.material.name;
    if (map[name]) o.material = map[name];
    if (def.paintNames.includes(name)) paintMeshes.push(o);
    if (logoNames.includes(name)) logoMeshes.push(o);
  });
  return { paint, tail, tailGlass, paintMeshes, logoMeshes };
}

function buildLogos(root, def, targets, cz) {
  const L = logoTextures();
  const ray = new THREE.Raycaster();
  const nrm = new THREE.Vector3();
  const hitFrom = (origin, dir) => {
    ray.set(origin, dir);
    const hits = ray.intersectObjects(targets, false).filter((h) => h.face);
    // di norma la prima faccia rivolta verso il raggio; alcuni modelli (Maggiolino) hanno pannelli con le normali
    // girate: allora vale la prima faccia colpita, che dall'esterno è comunque la carrozzeria
    return hits.find((h) => {
      nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld);
      return nrm.dot(dir) < 0;
    }) || hits[0];
  };
  const out = [];
  const add = (hit, euler, size, mat) => {
    if (!hit) return;
    const mesh = new THREE.Mesh(new DecalGeometry(hit.object, hit.point, euler, size), mat);
    mesh.userData.logo = mat === L.hood ? 'hood' : 'door';
    mesh.renderOrder = 2;
    root.add(mesh);
    out.push(mesh);
  };
  const d = def.doorLogo;
  const doorSize = new THREE.Vector3(d.w, d.w * L.ratioDoor, 0.7);
  for (const side of [1, -1]) {
    add(hitFrom(new THREE.Vector3(d.x, d.y, cz + side * 6), new THREE.Vector3(0, 0, -side)), new THREE.Euler(0, side > 0 ? 0 : Math.PI, 0), doorSize, L.door);
  }
  const h = def.hoodLogo;
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));
  add(hitFrom(new THREE.Vector3(h.x, 5, cz), new THREE.Vector3(0, -1, 0)), new THREE.Euler().setFromRotationMatrix(basis), new THREE.Vector3(h.w, h.w * L.ratioHood, 0.6), L.hood);
  // logo intero sul cofano posteriore, leggibile da dietro (dalla telecamera di gara)
  const r = def.rearLogo;
  if (r) {
    const size = new THREE.Vector3(r.w, r.w * L.ratioDoor, 0.6);
    if (r.panel) {
      // pannello verticale posteriore: proiezione da dietro, testo dritto per chi segue
      const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
      size.z = r.depth || 0.12; // profondità minima: niente copie sul ripiano sopra la piega
      add(hitFrom(new THREE.Vector3(-12, r.y, cz), new THREE.Vector3(1, 0, 0)), new THREE.Euler().setFromRotationMatrix(m), size, L.door);
    } else {
      const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
      add(hitFrom(new THREE.Vector3(r.x, 5, cz), new THREE.Vector3(0, -1, 0)), new THREE.Euler().setFromRotationMatrix(m), size, L.door);
    }
  }
  return out;
}

// logo scuro sulle vernici chiare: luminanza relativa della vernice sopra 0,4 (bianco perla, giallo)
function logoInk(decals, color) {
  const c = new THREE.Color(color || '#000');   // livrea originale: resta il logo bianco
  const light = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.4;
  const L = logoTextures();
  decals.forEach((d) => { d.material = L[d.userData.logo + (light ? 'Dark' : '')]; });
}

// Chi proietta l'ombra del sole: non l'auto intera (130 mila triangoli), ma un guscio di poche centinaia ricavato
// dalla sua sagoma vista dall'alto, uguale per tutte le copie dello stesso modello.
const casters = new Map();
const casterMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false });
function shadowCaster(key, group, def) {
  if (!casters.has(key)) {
    group.updateMatrixWorld(true);
    const NX = 30, NZ = 12, W = 2.1, Lx = def.length * 1.02, hi = new Float32Array(NX * NZ), v = new THREE.Vector3();
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.position || (o.material && o.material.transparent && o.material.opacity < 0.2)) return;
      const p = o.geometry.attributes.position;
      if (p.count < 60) return;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const a = Math.floor((v.x / Lx + 0.5) * NX), b = Math.floor((v.z / W + 0.5) * NZ);
        if (a < 0 || b < 0 || a >= NX || b >= NZ || v.y > 2.2) continue;
        hi[a * NZ + b] = Math.max(hi[a * NZ + b], v.y);
      }
    });
    // celle vuote: prende la media delle vicine piene
    for (let r = 0; r < 3; r++) { const c = hi.slice(); for (let a = 0; a < NX; a++) for (let b = 0; b < NZ; b++) { if (c[a * NZ + b] > 0.3) continue; let s = 0, n = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = a + i, y = b + j; if (x >= 0 && y >= 0 && x < NX && y < NZ && c[x * NZ + y] > 0.3) { s += c[x * NZ + y]; n++; } } if (n > 1) hi[a * NZ + b] = s / n; } }
    const pos = [], idx = [], X = (a) => ((a + 0.5) / NX - 0.5) * Lx, Z = (b) => ((b + 0.5) / NZ - 0.5) * W;
    for (const top of [1, 0]) for (let a = 0; a < NX; a++) for (let b = 0; b < NZ; b++) pos.push(X(a), top ? Math.max(0.2, hi[a * NZ + b]) : 0.16, Z(b));
    const o = NX * NZ, q = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    for (let a = 0; a < NX - 1; a++) for (let b = 0; b < NZ - 1; b++) { const i = a * NZ + b; if (hi[i] > 0.3 || hi[i + 1] > 0.3) { q(i, i + 1, i + NZ + 1, i + NZ); q(o + i, o + i + NZ, o + i + NZ + 1, o + i + 1); } }
    for (let a = 0; a < NX - 1; a++) for (const b of [0, NZ - 1]) { const i = a * NZ + b; q(i, i + NZ, o + i + NZ, o + i); }
    for (let b = 0; b < NZ - 1; b++) for (const a of [0, NX - 1]) { const i = a * NZ + b; q(i, i + 1, o + i + 1, o + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    casters.set(key, g);
  }
  casterMat.side = casterMat.shadowSide = THREE.DoubleSide;
  const m = new THREE.Mesh(casters.get(key), casterMat);
  m.castShadow = true; m.userData.caster = true;
  return m;
}

let _shadow;
function shadowTexture() {
  if (_shadow) return _shadow;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  // ellisse: un gradiente radiale schiacciato in altezza
  g.save(); g.translate(64, 32); g.scale(1, 0.5);
  const r = g.createRadialGradient(0, 0, 4, 0, 0, 62);
  r.addColorStop(0, 'rgba(255,255,255,0.95)'); r.addColorStop(0.55, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.fill(); g.restore();
  _shadow = new THREE.CanvasTexture(c);
  return _shadow;
}

export { radialTexture };

// piccolo rimbalzo di scala quando la ruota torna al suo posto
function gsapPop(o) {
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / 380);
    o.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.25);
    if (k < 1) requestAnimationFrame(step); else o.scale.setScalar(1);
  };
  step();
}

// ---------------------------------------------------------------------------------------------
// Ammaccature: i vertici della carrozzeria vicini al punto d'urto rientrano verso l'interno.
// La geometria è condivisa fra i cloni: si duplica solo la prima volta che quella parte viene colpita.
// ---------------------------------------------------------------------------------------------
function createDents(root, body, def, S) {
  const meshes = [];
  body.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && !o.isSprite) meshes.push(o); });
  const own = new Map();   // mesh → { orig: Float32Array }
  const inv = new THREE.Matrix4(), m2r = new THREE.Matrix4();
  const P = new THREE.Vector3(), D = new THREE.Vector3(), v = new THREE.Vector3(), o = new THREE.Vector3();
  const [cx, cz] = def.center;
  const groundY = def.wheelY - def.wheelR;
  let lastHit = 0;
  return {
    hit(imp) {
      const now = performance.now();
      if (!imp || now - lastHit < 180) return;
      lastHit = now;
      const str = Math.max(0.15, Math.min(1, imp.str || 0.5));
      // punto e direzione nello spazio della radice (unità del modello)
      const pr = new THREE.Vector3(cx + imp.x / S, groundY + imp.y / S, cz + imp.z / S);
      const dir = new THREE.Vector3(-imp.x * 0.35, imp.y >= 1 ? -1 : -0.15, -imp.z).normalize();
      const radius = (0.5 + 0.6 * str) / S, depth = (0.1 + 0.24 * str) / S, cap = 0.36 / S;
      root.updateMatrixWorld(true);
      inv.copy(root.matrixWorld).invert();
      for (const mesh of meshes) {
        m2r.multiplyMatrices(inv, mesh.matrixWorld);          // mesh → radice
        const sc = m2r.getMaxScaleOnAxis();
        const g = mesh.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        o.copy(g.boundingSphere.center).applyMatrix4(m2r);
        if (o.distanceTo(pr) > g.boundingSphere.radius * sc + radius) continue;
        // punto e direzione nello spazio della mesh
        const r2m = m2r.clone().invert();
        P.copy(pr).applyMatrix4(r2m);
        D.copy(dir).transformDirection(r2m);
        const rad = radius / sc, dep = depth / sc, cp = cap / sc;
        let st = own.get(mesh);
        if (!st) {
          mesh.geometry = new THREE.BufferGeometry().copy(g);   // copy: DecalGeometry.clone() non funziona
          st = { orig: Float32Array.from(g.attributes.position.array) };
          own.set(mesh, st);
        }
        const pos0 = mesh.geometry.attributes.position;
        let touched = false;
        const arr = pos0.array;
        for (let i = 0; i < arr.length; i += 3) {
          const dx = arr[i] - P.x, dy = arr[i + 1] - P.y, dz = arr[i + 2] - P.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > rad * rad) continue;
          const f = 1 - Math.sqrt(d2) / rad;
          const k = dep * f * f * (0.75 + Math.random() * 0.5);
          let nx = arr[i] + D.x * k, ny = arr[i + 1] + D.y * k, nz = arr[i + 2] + D.z * k;
          // non oltre il limite: niente carrozzerie accartocciate dentro l'abitacolo
          const ox = nx - st.orig[i], oy = ny - st.orig[i + 1], oz = nz - st.orig[i + 2];
          const ol = Math.hypot(ox, oy, oz);
          if (ol > cp) { const q = cp / ol; nx = st.orig[i] + ox * q; ny = st.orig[i + 1] + oy * q; nz = st.orig[i + 2] + oz * q; }
          arr[i] = nx; arr[i + 1] = ny; arr[i + 2] = nz;
          touched = true;
        }
        if (touched) { pos0.needsUpdate = true; mesh.geometry.computeVertexNormals(); }
      }
    },
    repair(t) {
      for (const [mesh, st] of own) {
        const pos = mesh.geometry.attributes.position;
        const a = pos.array;
        if (t >= 1) a.set(st.orig);
        else for (let i = 0; i < a.length; i++) a[i] += (st.orig[i] - a[i]) * t;
        pos.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
      }
    },
  };
}
