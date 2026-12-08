// Scena 3D: il modello ufficiale di MAYpad32 (maypad.glb, tre livelli) trasformato in una console che si usa davvero.
// - title screen: pulsanti A-B-C-D, dorsali L-R e joystick si premono (click, dito, tastiera) e comandano
//   "Bug blaster" sullo schermo 3D; la console si prende e si gira con inerzia, sul telefono segue il giroscopio;
//   scrollando si gira di fronte e la camera si tuffa nello schermo, che diventa la cutscene.
// - Mondo 1: si assembla livello per livello, con le etichette olografiche agganciate ai componenti veri.
import { THREE, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { createConsoleGame } from './console.js';

const BOARD_W = 0.15;                   // larghezza reale della scheda nel .glb (metri)
const LAYERS = ['Livello 1', 'Livello 2', 'Livello 3'];
const PAL = [0x22e4ff, 0xff2bd6, 0xffd23f, 0x7b2cff, 0x5dff9b, 0xeef0ff];
const SCR_W = 0.0655, SCR_H = 0.0476;   // area attiva dell'ILI9341 nel modello
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;

// centri dei quattro pulsanti (x, z) ricavati dalla geometria del .glb
const BTN_C = [[0.0672, 0.0031], [0.0576, 0.0123], [0.048, 0.0031], [0.0576, -0.0075]];
const JOY_PIVOT = [-0.06, 0.0016, -0.003];

// etichette olografiche del Mondo 1: livello, punto sul modello (metri), testo
const TAGS = [
  { l: 0, p: [0.0007, -0.006, -0.008], b: 'ESP32-C6', s: 'RISC-V 32 bit · Wi-Fi · BLE', at: 0.2 },
  { l: 0, p: [-0.06, 0.03, -0.003], b: 'Joystick', s: 'digitale, già sui GPIO', at: 0.2 },
  { l: 0, p: [0.0576, 0.0146, 0.0024], b: 'A · B · C · D', s: 'pulsanti azione', at: 0.2 },
  { l: 0, p: [0.0577, -0.004, -0.044], b: 'L · R', s: 'tasti dorsali', at: 0.2, desk: true },
  { l: 1, p: [-0.05, -0.0045, -0.009], b: 'Speaker 28 mm', s: 'mono o stereo', at: 0.42 },
  { l: 1, p: [0.05, -0.0046, 0.02], b: 'MAX98357A', s: 'amplificatore I2S', at: 0.42 },
  { l: 2, p: [0.034, 0.016, -0.024], b: 'ILI9341 2,8″', s: 'TFT SPI 320 × 240', at: 0.64 },
];

// ---------- pavimento synthwave ----------
function makeFloor() {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(0xff2bd6) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uT; uniform float uA; uniform vec3 uC;
      void main(){
        vec2 p = vUv * vec2(40.0, 40.0); p.y += uT * 1.6;
        vec2 gd = abs(fract(p) - 0.5) / fwidth(p);
        float line = 1.0 - min(min(gd.x, gd.y), 1.0);
        float fade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        gl_FragColor = vec4(uC, line * fade * uA * 0.6);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60, 1, 1), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -5.5, -12);
  return { mesh, mat: m };
}

// divide le mesh di un gruppo in più gruppi, triangolo per triangolo, secondo il centro più vicino
// (gli attributi restano condivisi: cambia solo l'indice)
function splitBy(node, keyOf, n, filter) {
  const groups = Array.from({ length: n }, () => new THREE.Group());
  groups.forEach((gr) => node.add(gr));
  const meshes = [];
  node.traverse((o) => { if (o.isMesh && filter(o)) meshes.push(o); });
  const v = new THREE.Vector3();
  for (const m of meshes) {
    const geo = m.geometry;
    const pos = geo.attributes.position;
    const idx = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i);
    const out = Array.from({ length: n }, () => []);
    for (let i = 0; i < idx.length; i += 3) {
      v.set(0, 0, 0);
      for (let k = 0; k < 3; k++) { v.x += pos.getX(idx[i + k]); v.y += pos.getY(idx[i + k]); v.z += pos.getZ(idx[i + k]); }
      v.multiplyScalar(1 / 3);
      out[keyOf(v)].push(idx[i], idx[i + 1], idx[i + 2]);
    }
    out.forEach((tri, k) => {
      if (!tri.length) return;
      const g = new THREE.BufferGeometry();
      for (const name in geo.attributes) g.setAttribute(name, geo.attributes[name]);
      g.setIndex(tri);
      const part = new THREE.Mesh(g, m.material);
      part.position.copy(m.position); part.quaternion.copy(m.quaternion); part.scale.copy(m.scale);
      part.frustumCulled = false;
      groups[k].add(part);
    });
    m.parent.remove(m);
  }
  return groups;
}

export async function buildPad(stage, buffer, { onGame, onPress } = {}) {
  const { scene, camera } = stage;
  const gltf = await new GLTFLoader().parseAsync(buffer, './media/');
  const model = gltf.scene;

  // ---- luci ----
  scene.add(new THREE.HemisphereLight(0xe8ecff, 0x1a0a40, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-6, 10, 14); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2bd6, 3.2); rim.position.set(9, 5, -8); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x22e4ff, 1.4); fill.position.set(10, -6, 8); scene.add(fill);
  const glow = new THREE.PointLight(0x9b5bff, 0, 14, 2); scene.add(glow);
  const zap = new THREE.PointLight(0xffd23f, 0, 6, 2); scene.add(zap);   // lampo quando premi un tasto

  // ---- gerarchia: holder (posizione/scala) → grab (rotazione a mano) → spin (posa di regia) → unit → modello ----
  const holder = new THREE.Group();
  const grab = new THREE.Group();
  const spin = new THREE.Group();
  const unit = new THREE.Group();
  holder.add(grab); grab.add(spin); spin.add(unit); unit.add(model); scene.add(holder);
  const S = 1 / BOARD_W;
  unit.scale.setScalar(S);
  const box = new THREE.Box3().setFromObject(model);
  const ctr = box.getCenter(new THREE.Vector3());
  model.position.set(-ctr.x, -ctr.y, -ctr.z);

  const norm = (s) => (s || '').replace(/_/g, ' ');
  const byName = (n) => { let f = null; model.traverse((o) => { if (!f && norm(o.name).startsWith(n)) f = o; }); return f; };
  const layers = LAYERS.map(byName);
  layers.forEach((l) => { if (l) l.userData.base = l.position.clone(); });
  model.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      const m = o.material;
      if (m && m.name === 'glass') { m.color.set(0x05050f); m.roughness = 0.08; m.metalness = 0.2; }
    }
  });

  // ---- parti mobili: quattro pulsanti, due dorsali, joystick su perno ----
  const btnNode = byName('Pulsanti');
  const caps = (o) => ['black', 'grey'].includes(o.material?.name);
  const btns = btnNode ? splitBy(btnNode, (v) => {
    let best = 0, bd = 1e9;
    BTN_C.forEach(([x, z], i) => { const d = (v.x - x) ** 2 + (v.z - z) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  }, 4, caps) : [];
  const lrNode = byName('Tasti dorsali');
  const lr = lrNode ? splitBy(lrNode, (v) => (v.x < 0 ? 0 : 1), 2, () => true) : [];
  const joyNode = byName('Joystick');
  const joy = new THREE.Group();
  if (joyNode) {
    joy.position.set(...JOY_PIVOT);
    joyNode.parent.add(joy);
    joy.add(joyNode);
    joyNode.position.set(-JOY_PIVOT[0], -JOY_PIVOT[1], -JOY_PIVOT[2]);
  }
  const press = { btn: [0, 0, 0, 0], lr: [0, 0], joy: 0, joyT: 0 };

  // ---- schermo: il gioco vero, agganciato al livello 3 ----
  const game = createConsoleGame({ onEvent: (type, pts) => onGame?.(type, pts) });
  const scrTex = new THREE.CanvasTexture(game.canvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  scrTex.magFilter = THREE.NearestFilter;
  scrTex.minFilter = THREE.LinearFilter;
  scrTex.generateMipmaps = false;
  const scrMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(SCR_W, SCR_H),
    new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false, transparent: true }),
  );
  scrMesh.rotation.x = -Math.PI / 2;
  scrMesh.position.set(-0.002, 0.0163, -0.0035);
  (layers[2] || model).add(scrMesh);

  // primo fotogramma della cutscene: compare sullo schermo durante il tuffo
  const posterMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(SCR_W, SCR_H), posterMat);
  poster.position.z = 0.00005;
  poster.visible = false;
  scrMesh.add(poster);
  new THREE.TextureLoader().load('media/cutscene-poster.jpg', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    const a = t.image.width / t.image.height, sa = SCR_W / SCR_H;
    if (a > sa) { t.repeat.set(sa / a, 1); t.offset.set((1 - sa / a) / 2, 0); } else { t.repeat.set(1, a / sa); t.offset.set(0, (1 - a / sa) / 2); }
    posterMat.map = t; posterMat.needsUpdate = true;
  });

  // ---- pixel: in volo nell'hero, si radunano sulla scheda nel Mondo 1 (morph) ----
  const N = isMobile ? 220 : 640;
  const from = new Float32Array(N * 3), to = new Float32Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    from[i * 3] = (Math.random() - 0.5) * 7; from[i * 3 + 1] = (Math.random() - 0.5) * 4.2; from[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.6;
    to[i * 3] = (Math.random() - 0.5) * 0.98; to[i * 3 + 1] = (Math.random() - 0.5) * 0.44; to[i * 3 + 2] = 0.06;
    c.setHex(PAL[i % PAL.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  pos.set(from);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pm = new THREE.PointsMaterial({ size: isMobile ? 0.3 : 0.22, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const pixels = new THREE.Points(pg, pm);
  holder.add(pixels);

  const floor = makeFloor();
  scene.add(floor.mesh);

  // ---- etichette olografiche (DOM proiettato) ----
  const tagsEl = document.querySelector('.tags');
  const tags = TAGS.filter((t) => !(isMobile && t.desk)).map((t) => {
    const anchor = new THREE.Object3D();
    anchor.position.set(...t.p);
    (layers[t.l] || model).add(anchor);
    const el = document.createElement('div');
    el.className = 'tag';
    el.innerHTML = `<i class="tag-dot"></i><i class="tag-line"></i><span class="tag-box"><b>${t.b}</b><small>${t.s}</small></span>`;
    tagsEl?.appendChild(el);
    return { ...t, anchor, el, line: el.querySelector('.tag-line'), box: el.querySelector('.tag-box'), on: false };
  });

  // ---- impaginazione: px → mondo sul piano z = 0 ----
  const CAM_Z = camera.position.z;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const wpp = () => (2 * CAM_Z * tanH) / window.innerHeight;
  function rectParams(rect, k = 1) {
    const f = wpp();
    return {
      x: (rect.left + rect.width / 2 - window.innerWidth / 2) * f,
      y: -(rect.top + rect.height / 2 - window.innerHeight / 2) * f,
      s: rect.width * f * k,
    };
  }

  const st = {
    hero: 1, pop: 1, lvl: 0, lvlOn: false, god: false, active: true,
    float: 0, dive: 0,            // 0..1: la console si stacca dal titolo, poi si tuffa nello schermo
    game,
  };
  let lastMorph = -1;
  const tmpC = new THREE.Color();
  const RIMS = [0xff2bd6, 0x22e4ff, 0xffd23f, 0x7b2cff, 0x5dff9b].map((h) => new THREE.Color(h));
  const v3 = new THREE.Vector3();

  // ---- presa a mano: rotazione con inerzia e ritorno a molla, giroscopio ----
  const hand = { rx: 0, ry: 0, vx: 0, vy: 0, down: false, gx: 0, gy: 0 };
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    hand.gx = Math.max(-1, Math.min(1, e.gamma / 35)) * 0.45;
    hand.gy = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 35)) * 0.3;
  });
  let gyroAsked = false;
  function askGyro() {
    if (gyroAsked) return;
    gyroAsked = true;
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {});
  }

  // ---- picking ----
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickables = [];
  btns.forEach((g, i) => g.traverse((o) => { if (o.isMesh) pickables.push({ o, kind: 'btn', i }); }));
  lr.forEach((g, i) => g.traverse((o) => { if (o.isMesh) pickables.push({ o, kind: 'lr', i }); }));
  joy.traverse((o) => { if (o.isMesh) pickables.push({ o, kind: 'joy', i: 0 }); });
  pickables.push({ o: scrMesh, kind: 'screen', i: 0 });
  const pickObjs = pickables.map((p) => p.o);
  // punti di aggancio per la tolleranza al tocco: i tasti 3D sono piccoli sotto il dito
  const near = [];
  const addNear = (parent, xyz, kind, i) => { if (!parent) return; const o = new THREE.Object3D(); o.position.set(...xyz); parent.add(o); near.push({ o, kind, i }); };
  BTN_C.forEach(([x, z], i) => addNear(btnNode, [x, 0.0146, z], 'btn', i));
  addNear(lrNode, [-0.0577, -0.004, -0.044], 'lr', 0);
  addNear(lrNode, [0.0577, -0.004, -0.044], 'lr', 1);
  addNear(joy, [0, 0.03, 0], 'joy', 0);
  function pick(e) {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickObjs, false)[0];
    if (hit) return pickables.find((p) => p.o === hit.object);
    const tol = e.pointerType === 'mouse' ? 0 : 28;
    if (!tol) return null;
    let best = null, bd = tol;
    for (const n of near) {
      n.o.getWorldPosition(v3).project(camera);
      const d = Math.hypot((v3.x + 1) / 2 * innerWidth - e.clientX, (1 - v3.y) / 2 * innerHeight - e.clientY);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  // azioni sulla console (le chiamano anche tastiera e pulsanti touch)
  const api = {
    btn(i) {
      press.btn[i] = 1; zap.intensity = 3;
      game.fire();
      onPress?.('btn', i);
    },
    lr(i) {
      press.lr[i] = 1; zap.intensity = 2;
      game.dash(i ? 1 : -1);
      onPress?.('lr', i);
    },
    joy(d) {
      press.joyT = d;
      game.setDir(d);
      if (d) onPress?.('joy', d);
    },
  };
  Object.assign(st, api);

  function attachGrab(el, { picking }) {
    if (!el) return;
    let px = 0, py = 0, joyHeld = false, moved = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      askGyro();
      if (picking && !st.lvlOn && st.dive < 0.05) {
        const p = pick(e);
        if (p) {
          e.preventDefault();
          if (p.kind === 'btn') api.btn(p.i);
          else if (p.kind === 'lr') api.lr(p.i);
          else if (p.kind === 'screen') api.btn(0);
          else if (p.kind === 'joy') {
            joy.getWorldPosition(v3).project(camera);
            const jx = (v3.x + 1) / 2 * innerWidth;
            api.joy(e.clientX < jx ? -1 : 1);
            joyHeld = true;
            el.setPointerCapture(e.pointerId);
          }
          return;
        }
      }
      hand.down = true; moved = 0;
      px = e.clientX; py = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-grab');
    });
    el.addEventListener('pointermove', (e) => {
      if (joyHeld) {
        joy.getWorldPosition(v3).project(camera);
        const jx = (v3.x + 1) / 2 * innerWidth;
        api.joy(e.clientX < jx ? -1 : 1);
        return;
      }
      if (!hand.down) {
        if (picking && e.pointerType === 'mouse' && !st.lvlOn) el.classList.toggle('is-hot', !!pick(e));
        return;
      }
      const dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX; py = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      hand.vy = dx * 0.012; hand.vx = dy * 0.008;
      hand.ry += hand.vy; hand.rx = Math.max(-1.1, Math.min(1.1, hand.rx + hand.vx));
    });
    const up = () => {
      if (joyHeld) { joyHeld = false; api.joy(0); }
      if (hand.down && moved > 60) onPress?.('spin', 0);
      hand.down = false;
      el.classList.remove('is-grab');
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }
  attachGrab(document.querySelector('.title-pad'), { picking: true });
  attachGrab(document.querySelector('.lvl-stage-anchor'), { picking: false });

  function updateHand(k) {
    if (!hand.down) {
      hand.ry += hand.vy; hand.rx += hand.vx;
      hand.vy *= 0.94; hand.vx *= 0.9;
      if (Math.abs(hand.vy) < 0.004) {
        const target = Math.round(hand.ry / TAU) * TAU;
        hand.ry += (target - hand.ry) * 0.05;
      }
      if (Math.abs(hand.vx) < 0.004) hand.rx += (0 - hand.rx) * 0.06;
    }
    grab.rotation.set((hand.rx + hand.gy) * k, (hand.ry + hand.gx) * k, 0);
  }

  function updateParts(dt) {
    btns.forEach((g, i) => { press.btn[i] = Math.max(0, press.btn[i] - dt * 7); g.position.y = -0.0013 * Math.min(1, press.btn[i] * 2); });
    lr.forEach((g, i) => { press.lr[i] = Math.max(0, press.lr[i] - dt * 6); g.position.z = 0.0016 * Math.min(1, press.lr[i] * 2); });
    press.joy += (press.joyT - press.joy) * Math.min(1, dt * 18);
    joy.rotation.z = -press.joy * 0.32;
    zap.intensity = Math.max(0, zap.intensity - dt * 10);
  }

  // posizione del segnaposto del titolo a scroll 0 (resta fermo nello schermo mentre il testo scorre via)
  const heroEl = document.querySelector('.title-pad');
  const lvlEl = document.querySelector('.lvl-stage-anchor');
  const scrWorld = new THREE.Vector3();

  stage.onFrame((t, dt, ptr) => {
    if (!st.active) { tags.forEach((g) => { if (g.on) { g.on = false; g.el.classList.remove('on'); } }); return; }
    floor.mat.uniforms.uT.value = t;
    if (game.draw(t, dt)) scrTex.needsUpdate = true;
    updateParts(dt);

    if (!st.lvlOn) {
      // ---- title screen → stacco → tuffo nello schermo ----
      tags.forEach((g) => { if (g.on) { g.on = false; g.el.classList.remove('on'); } });
      const r = heroEl.getBoundingClientRect();
      const fl = reducedMotion ? 0 : st.float, dv = reducedMotion ? 0 : st.dive;
      const fixed = fl > 0 || dv > 0 ? { left: r.left, top: r.top + window.scrollY, width: r.width, height: r.height } : r;
      const a = rectParams(fixed, isMobile ? 0.9 : 0.86);
      const fe = smooth(0, 1, fl);
      // durante lo stacco la console va verso il centro e cresce un po'
      let hx = lerp(a.x, 0, fe), hy = lerp(a.y, 0, fe), hs = a.s * lerp(1, isMobile ? 1.15 : 1.2, fe) * st.pop;   // pop: la console che esce dal lampo del boot
      const bob = Math.sin(t * 1.3) * 0.03 * (1 - fe);
      const front = Math.max(fe * 0.55, smooth(0, 0.55, dv));
      spin.rotation.set(
        lerp(Math.PI / 2 - 0.42 + ptr.sy * 0.18 + bob, Math.PI / 2, front),
        lerp(-0.38 + ptr.sx * 0.35, 0, front),
        lerp(0.08 + Math.sin(t * 0.7) * 0.03, 0, front),
      );
      updateHand(1 - smooth(0, 0.5, dv));
      layers.forEach((l, i) => { if (l) { l.visible = true; l.position.copy(l.userData.base); l.position.y += [0, -0.004, 0.006][i] * (0.5 + 0.5 * Math.sin(t * 1.6)) * (1 - front); } });
      if (dv > 0) {
        // il tuffo: lo schermo deve coprire tutto il viewport, calcolato in prospettiva
        holder.position.set(hx, hy, 0); holder.scale.setScalar(hs);
        let sFill = hs;
        for (let it = 0; it < 3; it++) {
          holder.scale.setScalar(sFill);
          holder.updateMatrixWorld(true);
          scrMesh.getWorldPosition(scrWorld);
          const hz = 2 * (CAM_Z - scrWorld.z) * tanH;
          const need = Math.max(hz * camera.aspect, hz * (SCR_W / SCR_H)) * 1.04;
          sFill = need / (SCR_W * S);
        }
        const e = Math.pow(smooth(0, 1, dv), 1.6);
        hs = hs * Math.pow(sFill / hs, e);
        holder.scale.setScalar(hs);
        holder.position.set(hx, hy, 0);
        holder.updateMatrixWorld(true);
        scrMesh.getWorldPosition(scrWorld);
        // centra lo schermo (non la scheda) nel viewport
        const ce = smooth(0, 0.6, dv);
        hx -= scrWorld.x * ce; hy -= scrWorld.y * ce;
      }
      holder.position.set(hx, hy, 0);
      holder.scale.setScalar(hs);
      poster.visible = dv > 0.3;
      posterMat.opacity = smooth(0.35, 0.8, dv);
      game.setPower(1);
      glow.intensity = 3 + dv * 6; glow.position.set(holder.position.x, holder.position.y, 2);
      const fa = st.hero * (1 - fe);
      floor.mat.uniforms.uA.value = fa;
      floor.mesh.visible = fa > 0.01;
      pixels.visible = dv < 0.2;
      pm.opacity = 0.9 * (1 - smooth(0, 0.2, dv));
      setMorph(0);
      rim.color.copy(st.god ? tmpC.setHSL((t * 0.2) % 1, 1, 0.6) : RIMS[0]);
      zap.position.set(holder.position.x + hs * 0.4, holder.position.y, 3);
      return;
    }
    // ---- Mondo 1: assemblaggio scrubbato ----
    poster.visible = false;
    pixels.visible = true; pm.opacity = 0.9;
    floor.mesh.visible = false;
    const p = st.lvl;
    const r = lvlEl.getBoundingClientRect();
    const a = rectParams(r, isMobile ? 1.0 : 0.82);
    holder.position.set(a.x, a.y, 0); holder.scale.setScalar(a.s);
    const k1 = smooth(0.04, 0.24, p), k2 = smooth(0.26, 0.46, p), k3 = smooth(0.48, 0.68, p);
    const close = smooth(0.7, 0.8, p);
    const gap = 0.022 * (1 - close);    // esploso → compatto
    const far = 0.2;
    const L = layers;
    if (L[0]) { L[0].visible = k1 > 0.001; L[0].position.copy(L[0].userData.base); L[0].position.y += lerp(-far, 0, k1); L[0].position.x += lerp(-0.12, 0, k1); }
    if (L[1]) { L[1].visible = k2 > 0.001; L[1].position.copy(L[1].userData.base); L[1].position.y += lerp(-far * 1.3, -gap, k2); }
    if (L[2]) { L[2].visible = k3 > 0.001; L[2].position.copy(L[2].userData.base); L[2].position.y += lerp(far * 1.2, gap, k3); }
    const orbit = smooth(0, 0.86, p);
    spin.rotation.set(
      lerp(Math.PI / 2 - 1.05, Math.PI / 2 - 0.18, orbit) + Math.sin(p * Math.PI * 2) * 0.12 + ptr.sy * 0.08,
      lerp(-0.9, 0.12, orbit) + Math.sin(p * Math.PI) * 0.5 + ptr.sx * 0.12,
      lerp(0.2, 0, orbit),
    );
    updateHand(1);
    const power = smooth(0.74, 0.84, p);
    game.setPower(power);
    glow.intensity = power * 5;
    glow.position.set(holder.position.x, holder.position.y, 2);
    const seg = Math.min(4, Math.floor(p * 5));
    rim.color.copy(RIMS[seg]).lerp(RIMS[Math.min(4, seg + 1)], (p * 5) % 1);
    setMorph(smooth(0.72, 0.9, p) * (1 - smooth(0.95, 1, p)));
    updateTags(p, a);
  });

  // etichette: punto sul pezzo, linea, riquadro verso l'esterno
  function updateTags(p, a) {
    holder.updateMatrixWorld(true);
    const cx = (a.x / wpp()) + innerWidth / 2;
    const placed = [];   // riquadri già messi in questo frame: due etichette non si coprono mai
    tags.forEach((g, i) => {
      const vis = p > g.at && layers[g.l]?.visible;   // restano fino all'uscita della sezione
      if (vis !== g.on) { g.on = vis; g.el.classList.toggle('on', vis); }
      if (!vis) return;
      g.anchor.getWorldPosition(v3).project(camera);
      const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight;
      let side = x < cx ? -1 : 1;
      const dx0 = isMobile ? 34 : 70;
      let dy = (i % 2 ? 1 : -1) * (isMobile ? 26 : 44);
      // il riquadro resta dentro lo schermo: se esce da un lato si gira dall'altro
      g.w = g.w || g.box.offsetWidth || 160;
      if (side < 0 && x - dx0 - g.w < 8) side = 1;
      else if (side > 0 && x + dx0 + g.w > innerWidth - 8) side = -1;
      const dx = side * dx0;
      g.h = g.h || g.box.offsetHeight || 44;
      const left = side < 0 ? x + dx - g.w : x + dx;
      let top = y + dy - g.h / 2;
      for (let k = 0; k < 4; k++) {
        const hit = placed.find((q) => left < q.r + 6 && left + g.w > q.l - 6 && top < q.b + 6 && top + g.h > q.t - 6);
        if (!hit) break;
        top = dy > 0 ? hit.b + 6 : hit.t - g.h - 6;
      }
      placed.push({ l: left, r: left + g.w, t: top, b: top + g.h });
      dy = top + g.h / 2 - y;
      g.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      g.line.style.width = `${len.toFixed(1)}px`;
      g.line.style.transform = `rotate(${ang.toFixed(3)}rad)`;
      g.box.style.transform = `translate(${dx}px, ${dy}px) translate(${side < 0 ? '-100%' : '0'}, -50%)`;
    });
  }

  function setMorph(m) {
    if (Math.abs(m - lastMorph) < 0.002) return;   // aggiorna gli attributi solo quando cambiano
    lastMorph = m;
    for (let i = 0; i < N * 3; i++) pos[i] = from[i] + (to[i] - from[i]) * m;
    pg.attributes.position.needsUpdate = true;
    pm.size = (isMobile ? 0.3 : 0.22) * (1 - m * 0.45);
  }

  return st;
}
