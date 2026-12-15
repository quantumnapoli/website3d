// Two Buttons — Test drive.
// Una Mustang su una strada di notte: un pulsante accende il motore, l'altro (tenuto premuto) accelera.
// Le ruote girano di distanza ÷ raggio, la strada scorre sotto l'auto, il suono del motore è sintetizzato
// (engine-sound.js) e segue giri, carico e velocità. Lo scroll sposta la camera fra quattro inquadrature.
import {
  THREE, gsap, smoothScroll, autoReveal, boot, scrollProgress, webglAvailable, noWebGLFallback,
  customCursor, createStage, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EngineSound } from './engine-sound.js';

smoothScroll();
customCursor();
autoReveal();

// ---------------------------------------------------------------------------------------------
// Costanti del modello (misurate sul GLB: asse X = lunghezza, muso verso +X, Y in alto)
// ---------------------------------------------------------------------------------------------
const WHEEL_R = 0.515;          // raggio della ruota in unità del modello
const GROUND_Y = 0.153 - WHEEL_R; // le ruote hanno il centro a y = 0.153
const CAR_Z = 0.116;            // asse di simmetria dell'auto
const UNIT_M = 4.7 / 6.97;      // metri per unità: l'auto è lunga 6,97 unità, una Mustang circa 4,7 m
const LAMP_GAP = 28;            // distanza fra i lampioni, in unità
const BADGES = ['M_GrillLogo1', 'M_GrillLogo2', 'M_BackLogo1', 'M_GasCapLogo', 'M_IntakeText1', 'M_IntakeText2'];

// ---------------------------------------------------------------------------------------------
// Simulazione: cambio a cinque marce, giri dal rapporto velocità/marcia, spinta che cala con la velocità
// ---------------------------------------------------------------------------------------------
const GEAR_TOP = [0, 58, 98, 142, 192, 250]; // velocità massima di ogni marcia (km/h), indice 0 = folle
const GEAR_PUSH = [0, 30, 21, 14, 9.5, 6];   // accelerazione a gas pieno (km/h al secondo)
const IDLE = 850, REDLINE = 6900;

const sim = {
  on: false, throttle: 0, target: 0, kmh: 0, rpm: 0, gear: 0, shiftT: 0, dist: 0, accel: 0, spin: 0,
};

function stepSim(dt) {
  if (!sim.on) return;
  const wasDown = sim.throttle > 0.6;
  sim.throttle += (sim.target - sim.throttle) * Math.min(1, dt * 9);

  if (sim.gear === 0 && sim.target > 0) sim.gear = 1;
  let a;
  if (sim.shiftT > 0) {
    sim.shiftT -= dt;
    a = -1.5;
  } else if (sim.target > 0 && sim.gear > 0) {
    a = GEAR_PUSH[sim.gear] * sim.throttle * (1 - sim.kmh / 262);
  } else {
    a = -(3.5 + sim.kmh * 0.045); // rilascio: freno motore e attriti
  }
  sim.accel += (a - sim.accel) * Math.min(1, dt * 6);
  sim.kmh = Math.min(255, Math.max(0, sim.kmh + a * dt));

  // giri: dalla velocità nella marcia inserita; da fermo o quasi la frizione slitta e i giri salgono col gas
  let rpm = IDLE;
  if (sim.gear > 0) rpm = (sim.kmh / GEAR_TOP[sim.gear]) * REDLINE;
  const slip = IDLE + sim.throttle * 2600 * Math.max(0, 1 - sim.kmh / 28);
  rpm = Math.max(rpm, slip, IDLE);
  if (sim.shiftT > 0) rpm *= 0.97;

  // cambio automatico: su a 6.500 giri col gas, giù quando i giri scendono troppo
  if (sim.shiftT <= 0) {
    if (sim.target > 0 && rpm > 6500 && sim.gear < 5) { sim.gear++; sim.shiftT = 0.22; sound.shift(); }
    else if (sim.gear > 1 && rpm < (sim.target > 0 ? 2600 : 1500)) { sim.gear--; }
    else if (sim.kmh < 1 && sim.target === 0) sim.gear = 0;
  }
  sim.rpm += (Math.min(rpm, REDLINE + 150) - sim.rpm) * Math.min(1, dt * 14);
  // limitatore: a fondo scala vibra intorno alla linea rossa
  if (sim.rpm > REDLINE && sim.target > 0) sim.rpm -= Math.random() * 260;

  // scoppiettio allo scarico quando si molla il gas ad alti giri
  if (wasDown && sim.target === 0 && sim.rpm > 4300 && Math.random() < 0.75) sound.pop();

  sound.set({ rpm: sim.rpm, load: sim.target > 0 ? sim.throttle : 0, speed: sim.kmh });
}

// ---------------------------------------------------------------------------------------------
// Suono e comandi
// ---------------------------------------------------------------------------------------------
const sound = new EngineSound();
const $ = (s) => document.querySelector(s);
const ignition = $('.ignition'), throttleBtn = $('.throttle'), hud = $('.hud'), hint = $('.hint');
const kmhEl = $('.js-kmh'), rpmEl = $('.js-rpm'), gearEl = $('.js-gear'), ring = $('.throttle__ring');
const soundBtn = $('.sound');

ignition.addEventListener('click', async () => {
  ignition.disabled = true;
  await sound.start();
  sim.on = true; sim.rpm = IDLE;
  gsap.to(ignition, { autoAlpha: 0, scale: 0.9, duration: 0.4, onComplete: () => ignition.remove() });
  setTimeout(() => {
    hud.hidden = false; throttleBtn.hidden = false; hint.hidden = false;
    gsap.from([hud, throttleBtn, hint], { autoAlpha: 0, y: 16, stagger: 0.08, duration: 0.6, ease: 'power3.out' });
  }, 700);
});

const press = (v) => {
  if (!sim.on) return;
  sim.target = v ? 1 : 0;
  throttleBtn.classList.toggle('is-down', v);
  if (v) hint.hidden = true;
};
throttleBtn.addEventListener('pointerdown', (e) => { throttleBtn.setPointerCapture(e.pointerId); press(true); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => throttleBtn.addEventListener(ev, () => press(false)));
throttleBtn.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (!sim.on || e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); press(true); }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') press(false); });
window.addEventListener('blur', () => press(false));
document.addEventListener('visibilitychange', () => { press(false); sound.suspend(document.hidden); });

soundBtn.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('.sound__label').textContent = on ? 'Sound on' : 'Sound off';
  sound.setMuted(!on);
});

let hudT = 0;
function updateHud(dt) {
  hudT += dt;
  if (!sim.on || hudT < 1 / 20) return;
  hudT = 0;
  kmhEl.textContent = Math.round(sim.kmh);
  gearEl.textContent = sim.gear === 0 ? 'N' : sim.gear;
  const r = Math.min(1, sim.rpm / 7200);
  rpmEl.style.transform = `scaleX(${r.toFixed(3)})`;
  ring.style.strokeDashoffset = (339.3 * (1 - r)).toFixed(1);
}

// ---------------------------------------------------------------------------------------------
// Scena
// ---------------------------------------------------------------------------------------------
function buildScene() {
  const stage = createStage({ fov: 30, near: 0.1, far: 400, cameraPosition: [-1.6, 1.5, 12.5], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const FOG = new THREE.Color('#07080c');
  scene.background = FOG;
  scene.fog = new THREE.Fog(FOG, 40, 170);

  // riflessi: una stanza neutra a bassa intensità, così cromature e vernice hanno qualcosa da riflettere
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const moon = new THREE.DirectionalLight('#9fb0ff', 0.9);
  moon.position.set(-6, 10, 8); scene.add(moon);
  const rim = new THREE.DirectionalLight('#ff6a7e', 0.6);
  rim.position.set(-10, 3, -6); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#2b3150', '#050506', 0.5));

  // due luci che seguono i lampioni più vicini: la luce passa sulla carrozzeria a ogni lampione
  const lampLights = [0, 1].map(() => {
    const l = new THREE.PointLight('#ffd9a8', 0, 34, 1.4);
    scene.add(l); return l;
  });

  const road = buildRoad(); scene.add(road.mesh);
  const lamps = buildLamps(); scene.add(lamps.group);
  const streaks = buildStreaks(isMobile ? 90 : 180); scene.add(streaks.mesh);
  const bokeh = buildBokeh(isMobile ? 120 : 240); scene.add(bokeh.points);

  const car = { ready: false };
  const loaded = loadCar(scene, car);

  // inquadrature: posizione camera, punto guardato, campo visivo
  const SHOTS = isMobile ? [
    { pos: [-0.5, 2.6, 25], look: [-0.5, -0.9, 0.1], fov: 34 },
    { pos: [12.5, 1.6, 9.5], look: [0.3, -0.3, 0.2], fov: 34 },
    { pos: [3.6, 0.45, 4.8], look: [1.585, 0.15, 1.2], fov: 34 },
    { pos: [-15, 3.4, 4.2], look: [0, 0.1, 0.1], fov: 34 },
  ] : [
    { pos: [-1.6, 1.5, 12.5], look: [-2.4, 0.55, 0.1], fov: 30 },
    { pos: [7.8, 0.65, 5.4], look: [0.4, 0.4, 0.2], fov: 30 },
    { pos: [2.95, 0.36, 3.7], look: [1.585, 0.15, 1.2], fov: 28 },
    { pos: [-11.5, 2.6, 3.3], look: [0, 0.6, 0.1], fov: 30 },
  ];
  const scroll = scrollProgress(document.querySelector('main'), { start: 'top top', end: 'bottom bottom', scrub: 1.2 });
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const smooth = (x) => x * x * (3 - 2 * x);

  stage.onFrame((t, dt, ptr) => {
    stepSim(dt);
    updateHud(dt);
    const v = (sim.kmh / 3.6) / UNIT_M; // unità al secondo
    sim.dist += v * dt;
    const speedN = Math.min(1, sim.kmh / 240);

    // camera: fra due inquadrature con ease, più ampia con la velocità, tremolio ad alta velocità
    const seg = Math.min(SHOTS.length - 1.0001, scroll.p * (SHOTS.length - 1));
    const i = Math.floor(seg), f = smooth(seg - i);
    const A = SHOTS[i], B = SHOTS[i + 1];
    camPos.lerpVectors(tmpA.fromArray(A.pos), tmpB.fromArray(B.pos), f);
    camLook.lerpVectors(tmpA.fromArray(A.look), tmpB.fromArray(B.look), f);
    camPos.x += ptr.sx * 0.35; camPos.y += ptr.sy * 0.18;
    if (!reducedMotion) {
      const k = speedN * speedN * 0.035 + (sim.on ? 0.0015 : 0);
      camPos.x += Math.sin(t * 37.1) * k; camPos.y += Math.sin(t * 43.7 + 1.3) * k;
      // la camera resta un poco indietro quando l'auto accelera
      camPos.x -= sim.accel * 0.012;
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    const fov = A.fov + (B.fov - A.fov) * f + speedN * 9;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    road.update(sim.dist, camera, sim.on);
    lamps.update(sim.dist, lampLights);
    streaks.update(dt, v, speedN);
    bokeh.update(sim.dist);
    if (car.ready) updateCar(car, t, dt, v, speedN);
  });

  return loaded;
}

// ---------------------------------------------------------------------------------------------
// Auto: caricamento, materiali, ruote, logo sulle portiere
// ---------------------------------------------------------------------------------------------
function loadCar(scene, car) {
  const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
  const loader = new GLTFLoader().setDRACOLoader(draco);
  return new Promise((resolve) => {
    loader.load('media/mustang.glb', (gltf) => {
      const root = gltf.scene;
      scene.add(root);
      setupMaterials(root, car);
      root.updateMatrixWorld(true);

      // il logo va proiettato prima di spostare i pezzi nei gruppi, quando tutto è ancora fermo
      const decals = buildDoorLogos(root, car);

      // gruppo carrozzeria (beccheggio in accelerazione) e quattro ruote con il perno nel centro
      const body = new THREE.Group();
      body.position.set(-0.4, 0.153, CAR_Z);
      root.add(body);
      const corners = { FL: null, FR: null, BL: null, BR: null };
      for (const c of Object.keys(corners)) {
        const tire = root.getObjectByName(`M_Wheel${c}Tire`);
        const center = tire.getWorldPosition(new THREE.Vector3());
        const steer = new THREE.Group(); steer.position.copy(center); root.add(steer);
        const spin = new THREE.Group(); steer.add(spin);
        root.children.slice().forEach((o) => {
          if (o.name.startsWith(`M_Wheel${c}`) && !/brake/i.test(o.name)) spin.attach(o);
        });
        corners[c] = { steer, spin };
      }
      root.children.slice().forEach((o) => {
        if (o === body || Object.values(corners).some((w) => w.steer === o)) return;
        body.attach(o);
      });
      decals.forEach((d) => body.attach(d));

      Object.assign(car, { root, body, corners, ready: true });
      resolve();
    }, undefined, (err) => { console.warn('Modello non caricato', err); resolve(); });
  });
}

function setupMaterials(root, car) {
  const paint = new THREE.MeshPhysicalMaterial({
    color: '#0d0f16', metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ea', metalness: 1, roughness: 0.14 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#0b0d14', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.62, envMapIntensity: 2,
  });
  const headBulb = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#fff1d6', emissiveIntensity: 0.4 });
  const headGlass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.35 });
  const tail = new THREE.MeshStandardMaterial({ color: '#2a0006', emissive: '#ff1030', emissiveIntensity: 0.6 });
  const tailGlass = new THREE.MeshPhysicalMaterial({ color: '#ff3048', roughness: 0.1, transparent: true, opacity: 0.45, emissive: '#ff1030', emissiveIntensity: 0.25 });
  const map = {
    M_Paintjob1: paint, M_PaintJob2: paint,
    M_ChromeTrim: chrome, M_ChromeTrim2: chrome, M_Rim2: chrome, M_Mirror1: chrome,
    M_Glass1: glass, M_WindShield: glass,
    M_HeadLight1: headBulb, M_HeadLight2: headGlass,
    M_Tailight1: tail, M_Tailight2: tailGlass,
    M_dark: new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 }),
  };
  root.traverse((o) => {
    if (BADGES.includes(o.name)) o.visible = false; // stemmi del costruttore nascosti
    if (!o.isMesh) return;
    const name = o.material && o.material.name;
    if (map[name]) o.material = map[name];
    if (name === 'M_Paintjob1' && o.parent && o.parent.name === 'M_Body') car.paintMesh = o;
    if (name === 'M_Paintjob1' && o.name === 'M_Body') car.paintMesh = o;
  });
  Object.assign(car, { headBulb, tail, tailGlass, paint });
}

// Logo Two Buttons sulle due portiere: tre livelli (testo, "o" rossa, "o" blu) disegnati su un canvas,
// proiettati sulla carrozzeria con una decalcomania. Quando l'auto accelera le due "o" si separano.
function buildDoorLogos(root, car) {
  const target = car.paintMesh || root.getObjectByName('M_Body');
  const W = 1024, H = 452;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const layers = ['text', 'red', 'blue'].map((k) => { const im = new Image(); im.src = `media/layer-${k}.svg`; return im; });
  let last = -1;
  const draw = (sep) => {
    if (!layers.every((im) => im.complete && im.naturalWidth)) return;
    if (Math.abs(sep - last) < 0.5) return;
    last = sep;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(layers[0], 0, 0, W, H);
    ctx.drawImage(layers[1], sep, -sep * 0.15, W, H);
    ctx.drawImage(layers[2], -sep * 0.35, 0, W, H);
    tex.needsUpdate = true;
  };
  Promise.all(layers.map((im) => im.decode().catch(() => {}))).then(() => { last = -1; draw(0); });
  car.drawLogo = draw;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex, transparent: true, depthWrite: false, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06,
    polygonOffset: true, polygonOffsetFactor: -4,
  });
  const ray = new THREE.Raycaster();
  const size = new THREE.Vector3(1.32, 1.32 * H / W, 0.7);
  const out = [];
  for (const side of [1, -1]) {
    ray.set(new THREE.Vector3(-0.25, 0.42, CAR_Z + side * 6), new THREE.Vector3(0, 0, -side));
    const hit = ray.intersectObject(target, true)[0];
    if (!hit) continue;
    const orient = new THREE.Euler(0, side > 0 ? 0 : Math.PI, 0);
    const mesh = new THREE.Mesh(new DecalGeometry(hit.object, hit.point, orient, size), mat);
    mesh.renderOrder = 2;
    root.add(mesh);
    out.push(mesh);
  }
  return out;
}

function updateCar(car, t, dt, v, speedN) {
  // ruote: angolo = distanza / raggio (rotazione attorno a Z, negativa per avanzare verso +X)
  sim.spin -= (v / WHEEL_R) * dt;
  const steer = isMobile ? 0 : -0.05 * Math.sin(t * 0.6) * (0.3 + speedN);
  for (const [c, w] of Object.entries(car.corners)) {
    w.spin.rotation.z = sim.spin;
    if (c[0] === 'F') w.steer.rotation.y = steer;
  }
  // carrozzeria: si siede dietro in accelerazione, vibra al minimo
  const pitch = THREE.MathUtils.clamp(sim.accel * 0.0011, -0.012, 0.026);
  car.body.rotation.z += (pitch - car.body.rotation.z) * Math.min(1, dt * 5);
  const idleShake = sim.on ? Math.sin(t * (sim.rpm / 60) * 2 * Math.PI * 0.5) * 0.0025 * (1 - speedN) : 0;
  car.body.position.y = 0.153 + idleShake;
  car.body.rotation.x = sim.on ? Math.sin(t * 1.7) * 0.0015 * (1 + speedN * 2) : 0;

  // luci: fari accesi col motore, posteriori più forti quando si molla il gas
  car.headBulb.emissiveIntensity = sim.on ? 6 : 0.4;
  const lift = sim.on && sim.target === 0 && sim.kmh > 4;
  car.tail.emissiveIntensity += ((sim.on ? (lift ? 5 : 1.6) : 0.6) - car.tail.emissiveIntensity) * Math.min(1, dt * 10);
  car.tailGlass.emissiveIntensity = car.tail.emissiveIntensity * 0.4;

  // logo: le due "o" si separano con la spinta
  if (car.drawLogo) car.drawLogo(Math.max(0, Math.min(34, sim.accel * 1.2)) * (sim.target > 0 ? 1 : 0.5));
}

// ---------------------------------------------------------------------------------------------
// Strada: shader con asfalto, segnaletica che scorre, pozze di luce dei lampioni, fascio dei fari
// ---------------------------------------------------------------------------------------------
function buildRoad() {
  const geo = new THREE.PlaneGeometry(420, 90, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uDist: { value: 0 }, uHead: { value: 0 }, uGap: { value: LAMP_GAP }, uCam: { value: new THREE.Vector3() },
      uFog: { value: new THREE.Color('#07080c') }, uCarZ: { value: CAR_Z },
    },
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float uDist, uHead, uGap, uCarZ; uniform vec3 uCam, uFog; varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float band(float x, float c, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.02, abs(x - c)); }
      void main() {
        float x = vW.x + uDist, z = vW.z - uCarZ;
        // asfalto: grana fine e chiazze larghe
        float g = hash(floor(vec2(x, z) * 38.0)) * 0.035 + hash(floor(vec2(x, z) * 2.0)) * 0.02;
        vec3 col = vec3(0.022, 0.023, 0.028) + g * 0.7;
        float onRoad = step(-6.3, z) * step(z, 2.4);
        col = mix(vec3(0.02, 0.021, 0.024) + g * 0.5, col, onRoad);
        // segnaletica: linea tratteggiata fra le corsie, linee continue ai bordi
        float dash = band(z, -2.05, 0.14) * step(fract(x / 7.0), 0.5);
        float edge = band(z, 2.2, 0.16) + band(z, -6.1, 0.16);
        col = mix(col, vec3(0.78, 0.78, 0.74), clamp(dash + edge, 0.0, 1.0) * 0.9);
        // pozze di luce dei lampioni (sul lato sinistro, ogni uGap unità)
        float lx = mod(x, uGap) - uGap * 0.5;
        float pool = exp(-(lx * lx) / 48.0 - pow(z + 4.6, 2.0) / 30.0);
        col += vec3(1.0, 0.82, 0.6) * pool * 0.42;
        // fascio dei fari davanti all'auto
        float ahead = vW.x - 2.9;
        float cone = step(0.0, ahead) * exp(-ahead / 22.0) * smoothstep(1.6 + ahead * 0.28, 0.4 + ahead * 0.12, abs(z));
        col += vec3(1.0, 0.93, 0.8) * cone * 0.34 * uHead;
        // ombra di contatto sotto l'auto
        float sh = smoothstep(4.4, 2.6, abs(vW.x + 0.4)) * smoothstep(1.9, 1.1, abs(z));
        col *= 1.0 - sh * 0.75;
        float d = distance(vW, uCam);
        col = mix(col, uFog, smoothstep(40.0, 170.0, d));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(40, GROUND_Y, CAR_Z - 10);
  let head = 0;
  return {
    mesh,
    update(dist, camera, on) {
      mat.uniforms.uDist.value = dist;
      mat.uniforms.uCam.value.copy(camera.position);
      head += ((on ? 1 : 0) - head) * 0.08;
      mat.uniforms.uHead.value = head;
    },
  };
}

// Lampioni: pali instanziati che scorrono e si riciclano; due luci puntiformi seguono i più vicini all'auto
function buildLamps() {
  const N = 14;
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1a1c22', metalness: 0.6, roughness: 0.5 });
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 7.2, 8), poleMat, N);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1.9), poleMat, N);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.1, 0.32),
    new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffd9a8', emissiveIntensity: 3 }), N);
  group.add(pole, arm, head);
  const m = new THREE.Matrix4();
  const Z = CAR_Z - 7.4;
  return {
    group,
    update(dist, lights) {
      const base = LAMP_GAP * 0.5 - (dist % LAMP_GAP);
      const near = [];
      for (let k = 0; k < N; k++) {
        const x = base + (k - 5) * LAMP_GAP;
        m.makeTranslation(x, GROUND_Y + 3.6, Z); pole.setMatrixAt(k, m);
        m.makeTranslation(x, GROUND_Y + 7.1, Z + 0.95); arm.setMatrixAt(k, m);
        m.makeTranslation(x, GROUND_Y + 7.0, Z + 1.8); head.setMatrixAt(k, m);
        near.push(x);
      }
      pole.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
      near.sort((a, b) => Math.abs(a + 0.4) - Math.abs(b + 0.4));
      lights.forEach((l, i) => {
        const x = near[i];
        l.position.set(x, GROUND_Y + 6.6, Z + 1.8);
        const w = Math.exp(-((x + 0.4) ** 2) / 260);
        l.intensity = 70 * w;
      });
    },
  };
}

// Scie di velocità: segmenti che sfrecciano accanto all'auto, più lunghi e visibili quanto più si va forte
function buildStreaks(n) {
  const pos = new Float32Array(n * 6);
  const seed = [];
  for (let i = 0; i < n; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    seed.push({
      x: (Math.random() - 0.5) * 120,
      y: GROUND_Y + 0.1 + Math.random() * 5,
      z: CAR_Z + side * (2.4 + Math.random() * 10),
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#9fb0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    update(dt, v, speedN) {
      mat.opacity = reducedMotion ? 0 : Math.max(0, speedN - 0.25) * 0.7;
      if (mat.opacity <= 0) return;
      const len = 0.5 + v * 0.07;
      for (let i = 0; i < n; i++) {
        const s = seed[i];
        s.x -= v * dt * 1.15;
        if (s.x < -70) s.x += 140;
        pos.set([s.x, s.y, s.z, s.x + len, s.y, s.z], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// Luci lontane della città, nei due colori del logo: il piano più lontano, scorre piano (parallasse)
function buildBokeh(n) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const palette = [new THREE.Color('#2438d9'), new THREE.Color('#ff304f'), new THREE.Color('#ffd9a8'), new THREE.Color('#9fb0ff')];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 400;
    pos[i * 3 + 1] = GROUND_Y + 1 + Math.random() * 26;
    pos[i * 3 + 2] = CAR_Z - 70 - Math.random() * 90;
    palette[i % palette.length].toArray(col, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const mat = new THREE.PointsMaterial({
    size: 2.6, vertexColors: true, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.7,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const x0 = Float32Array.from({ length: n }, (_, i) => pos[i * 3]);
  return {
    points,
    update(dist) {
      // ogni luce rientra dall'altro lato da sola: nessuno scatto quando il campo si ricicla
      const off = dist * 0.06;
      for (let i = 0; i < n; i++) pos[i * 3] = ((((x0[i] - off + 200) % 400) + 400) % 400) - 200;
      geo.attributes.position.needsUpdate = true;
    },
  };
}

if (webglAvailable()) {
  const loaded = buildScene();
  boot([loaded]);
} else {
  noWebGLFallback();
  boot([]);
}
