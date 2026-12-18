// DROID — concept. Un droide 3D a quattro zampe (modello del committente, convertito da OBJ in media/droid.bin)
// cammina sopra tre blocchi di colore pieno. Va dove clicchi; scorrendo, salta al blocco successivo mentre il
// confine tra i colori gli passa sotto i piedi. Le zampe non hanno uno scheletro: la camminata è procedurale,
// con un perno all'anca e uno al ginocchio calcolati dalla geometria.
import { THREE, gsap, ScrollTrigger, createStage, webglAvailable, reducedMotion, isMobile } from './_shared/engine/core.js';

const html = document.documentElement;
const DEBUG = new URLSearchParams(location.search).has('debug');
const blocks = [...document.querySelectorAll('.blk')];
// colore della scritta della nav e del bagliore del droide per ogni blocco
const FG = ['#ffe23d', '#0d0d10', '#fff4e2'];
const GLOW = [new THREE.Color('#ffe23d'), new THREE.Color('#1c2cf5'), new THREE.Color('#ffe23d')];

/* ---------- scritte giganti: lettere separate che respirano e si alzano quando passa il droide ---------- */
const giants = [...document.querySelectorAll('[data-giant]')].map((el) => {
  const word = el.textContent.trim();
  el.setAttribute('aria-label', word);
  el.innerHTML = [...word].map((c) => `<span class="ch" aria-hidden="true">${c}</span>`).join('');
  return { el, chars: [...el.querySelectorAll('.ch')].map((node) => ({ node, x: 0, w: 0, lift: 0 })) };
});
function measureGiants() {
  for (const g of giants) for (const c of g.chars) {
    const r = c.node.getBoundingClientRect();
    c.x = r.left + r.width / 2; c.w = r.width;
  }
}

gsap.registerPlugin(ScrollTrigger);

function introText() {
  if (reducedMotion) return;
  gsap.from(giants[0].chars.map((c) => c.node), { yPercent: 110, rotate: () => gsap.utils.random(-8, 8), duration: 1.1, ease: 'expo.out', stagger: 0.06, delay: 0.15 });
  gsap.from('.nav, .blk--1 .side', { autoAlpha: 0, y: 12, duration: 0.8, delay: 0.6, stagger: 0.08 });
  giants.slice(1).forEach((g) => {
    gsap.from(g.chars.map((c) => c.node), {
      yPercent: 100, duration: 0.9, ease: 'expo.out', stagger: 0.05,
      scrollTrigger: { trigger: g.el, start: 'top 85%' },
    });
  });
}

/* ---------- scroll: blocco corrente e progresso continuo s (0..2) ---------- */
let sRaw = 0, sSm = 0;
function readScroll() { sRaw = window.scrollY / window.innerHeight; }
window.addEventListener('scroll', readScroll, { passive: true });
let curBlock = -1;
function setBlock(i) {
  if (i === curBlock) return;
  curBlock = i;
  document.documentElement.style.setProperty('--fg', FG[i]);
  document.querySelector('.js-count').textContent = String(i + 1).padStart(2, '0');
}

/* ---------- modello ---------- */
async function loadDroid() {
  const [meta, buf] = await Promise.all([
    fetch('media/droid.json').then((r) => r.json()),
    fetch('media/droid.bin').then((r) => r.arrayBuffer()),
  ]);
  const P = new Int16Array(buf, 0, meta.vcount * 3);
  const N = new Int8Array(buf, meta.nOff, meta.vcount * 3);
  const I = new Uint16Array(buf, meta.iOff, meta.icount);
  return { meta, P, N, I };
}

function makeMaterials() {
  const glow = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: GLOW[0].clone(), emissiveIntensity: 3.2, roughness: 0.4 });
  return {
    // nel file .blend il droide è quasi nero: qui grafite lucida, che sui fondi pieni si legge come una sagoma netta
    body: new THREE.MeshPhysicalMaterial({ color: 0x3b3e47, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18 }),
    'body.001': new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.4, roughness: 0.45 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x4a4d55, metalness: 0.05, roughness: 0.6 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xa4a8b0, metalness: 1, roughness: 0.28 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0c12, metalness: 0.2, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.82 }),
    glow,
  };
}

// ambiente per i riflessi: una stanza semplice con pannelli luminosi, filtrata da PMREM
function makeEnv(renderer) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x3a3c44, side: THREE.BackSide }));
  s.add(room);
  const panel = (w, h, x, y, z, ry, c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; m.lookAt(0, 0, 0); s.add(m);
  };
  panel(8, 4, -6, 4, 5, 0, 0xffffff);
  panel(5, 6, 8, 2, -2, 0, 0xdde4ff);
  panel(10, 2, 0, 5.8, 0, 0, 0xffffff);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return env;
}

function buildDroid({ meta, P, N, I }, mats) {
  const lo = meta.lo, sc = meta.scale;
  const root = new THREE.Group();     // posizione e direzione sul pavimento
  const lift = new THREE.Group();     // altezza del salto e rotazione in aria
  const body = new THREE.Group();     // corpo, molleggio
  root.add(lift); lift.add(body);

  const legs = {};
  for (const k of ['1', '2', '3', '4']) {
    const L = meta.legs[k];
    const hip = new THREE.Group(); hip.position.fromArray(L.hip);
    const knee = new THREE.Group(); knee.position.set(L.knee[0] - L.hip[0], L.knee[1] - L.hip[1], L.knee[2] - L.hip[2]);
    hip.add(knee); body.add(hip);
    hip.rotation.order = 'YXZ'; knee.rotation.order = 'YXZ';
    legs[k] = { hip, knee, side: Math.sign(L.hip[0]), front: L.hip[2] < 0.5, L };
  }

  for (const part of meta.parts) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(part.vn * 3), nor = new Float32Array(part.vn * 3);
    for (let i = 0; i < part.vn * 3; i++) {
      const a = i % 3;
      pos[i] = (P[part.v0 * 3 + i] + 32500) * sc + lo[a];
      nor[i] = N[part.v0 * 3 + i] / 127;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(I.slice(part.i0, part.i0 + part.in), 1));
    const mesh = new THREE.Mesh(g, mats[part.mtl] || mats.plastic);
    mesh.castShadow = true;

    // ogni pezzo di zampa va nel suo perno, spostato in modo che il perno coincida con l'articolazione
    const m = part.obj.match(/^(THIGH|SHIN)\.00(\d)$/);
    if (m) {
      const leg = legs[m[2]];
      if (m[1] === 'THIGH') { mesh.position.set(-leg.L.hip[0], -leg.L.hip[1], -leg.L.hip[2]); leg.hip.add(mesh); }
      else { mesh.position.set(-leg.L.knee[0], -leg.L.knee[1], -leg.L.knee[2]); leg.knee.add(mesh); }
    } else body.add(mesh);
  }
  return { root, lift, body, legs };
}

/* ---------- scena ---------- */
async function start() {
  introText();
  measureGiants();
  readScroll(); sSm = sRaw;
  setBlock(Math.round(sRaw));

  if (!webglAvailable()) { html.classList.add('no-webgl'); return; }

  const stage = createStage({ fov: isMobile ? 40 : 30, cameraPosition: [0, 8.5, 21], exposure: 1.25 });
  const { renderer, scene, camera } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.environment = makeEnv(renderer);
  camera.lookAt(0, 2.2, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x444455, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-6, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  key.shadow.radius = 6; key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(7, 6, -8); scene.add(rim);

  // pavimento invisibile che riceve solo l'ombra: il colore è quello del blocco sotto
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.38 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // ombra di contatto morbida, che resta anche quando la mappa d'ombra è sfocata
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.01; scene.add(blob);

  const mats = makeMaterials();
  let droid;
  try { droid = buildDroid(await loadDroid(), mats); } catch (e) { console.error(e); html.classList.add('no-webgl'); return; }
  const S = isMobile ? 0.62 : 0.78;
  droid.root.scale.setScalar(S);
  scene.add(droid.root);

  /* limiti del pavimento visibile, ricalcolati al resize */
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
  function groundAt(nx, ny) {
    ray.setFromCamera({ x: nx, y: ny }, camera);
    return ray.ray.intersectPlane(ground, tmp) ? tmp.clone() : null;
  }
  const bounds = { x: 6, zMin: -3, zMax: 3 };
  function computeBounds() {
    const near = groundAt(0, -0.72), far = groundAt(0, 0.05);
    const side = groundAt(0.78, -0.3);
    bounds.zMax = near ? near.z : 4; bounds.zMin = far ? Math.max(far.z, -6) : -4;
    bounds.x = side ? Math.abs(side.x) - 2.2 * S : 5;
  }
  computeBounds();
  stage.onResize(() => { computeBounds(); measureGiants(); });

  /* stato del movimento */
  const st = {
    x: -bounds.x - 9, z: 0.6, yaw: -Math.PI / 2,      // entra da sinistra
    tx: 0, tz: 0.6, speed: 0, phase: 0, idle: 0,
    user: false, crouch: 0,
  };
  let nextWander = 3.2;
  function pickWander() {
    st.tx = gsap.utils.random(-bounds.x, bounds.x);
    st.tz = gsap.utils.random(bounds.zMin * 0.6, bounds.zMax * 0.75);
    st.user = false;
  }

  // clic o tocco sul pavimento: il droide ci va
  const mark = document.createElement('div'); mark.className = 'mark'; mark.style.opacity = 0; document.body.appendChild(mark);
  document.body.classList.add('can-walk');
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const p = groundAt((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (!p) return;
    st.tx = gsap.utils.clamp(-bounds.x - 1, bounds.x + 1, p.x);
    st.tz = gsap.utils.clamp(bounds.zMin, bounds.zMax, p.z);
    st.user = true; nextWander = 6;
    gsap.fromTo(mark, { x: e.clientX, y: e.clientY, scale: 0.4, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 0.9, ease: 'power2.out' });
  });

  html.classList.add('is-on');
  const glowNow = new THREE.Color();
  const v3 = new THREE.Vector3();
  const clamp01 = gsap.utils.clamp(0, 1);
  let t0 = null;

  stage.onFrame((t, dt) => {
    if (t0 === null) t0 = t;
    const time = t - t0;

    /* scroll: progresso morbido, blocco più vicino, salto */
    sSm += (sRaw - sSm) * Math.min(1, dt * 14);
    const nB = blocks.length - 1;
    const sc = gsap.utils.clamp(0, nB, sSm);
    setBlock(Math.round(sc));
    // il salto è centrato sul momento in cui il confine tra due blocchi passa sotto i piedi del droide
    v3.set(st.x, 0, st.z); v3.project(camera);
    const footY = clamp01((1 - v3.y) / 2);              // 0 in alto, 1 in basso
    const i = Math.min(nB - 1, Math.floor(sc));
    const peak = i + 1 - footY, half = Math.min(0.42, footY - 0.03, 1 - footY);
    let jt = clamp01((sc - (peak - half)) / (2 * half));
    if (sc >= nB) jt = 1;
    if (reducedMotion) jt = 0;
    const inJump = jt > 0 && jt < 1;
    // fasi: rannicchiato, in volo, atterraggio
    const air = jt < 0.14 || jt > 0.86 ? 0 : Math.sin(Math.PI * (jt - 0.14) / 0.72);
    const crouch = jt > 0 && jt < 0.14 ? Math.sin(Math.PI * jt / 0.14) : jt > 0.86 && jt < 1 ? Math.sin(Math.PI * (jt - 0.86) / 0.14) : 0;
    const jumpH = air * 3.8;
    const spin = jt * Math.PI * 2 * (i % 2 ? -1 : 1);

    /* camminata: verso il bersaglio, sterzando con calma */
    if (!reducedMotion) {
      if (!inJump) {
        const dx = st.tx - st.x, dz = st.tz - st.z, d = Math.hypot(dx, dz);
        const want = d > 0.25 ? Math.min(st.user ? 3.6 : 2.4, d * 1.4) : 0;
        st.speed += (want - st.speed) * Math.min(1, dt * 3);
        if (d > 0.25) {
          const target = Math.atan2(-dx, -dz);                 // il davanti del modello guarda verso -z
          let da = target - st.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
          st.yaw += da * Math.min(1, dt * (st.user ? 4 : 2.4));
          const fw = Math.max(0, Math.cos(da));                 // gira sul posto prima di partire
          st.x += -Math.sin(st.yaw) * st.speed * fw * dt;
          st.z += -Math.cos(st.yaw) * st.speed * fw * dt;
        } else {
          nextWander -= dt;
          if (nextWander <= 0) { pickWander(); nextWander = gsap.utils.random(2.5, 5); }
        }
      } else st.speed *= 0.9;
      st.phase += dt * (1.2 + st.speed * 2.6);
    } else {
      st.x = bounds.x * 0.35; st.z = 0.4; st.yaw = -0.5;
    }

    /* zampe: coppie diagonali in controfase; in volo si raccolgono */
    const gait = Math.min(1, st.speed / 1.2);
    for (const k in droid.legs) {
      const leg = droid.legs[k];
      const ph = st.phase * 2.2 + (k === '1' || k === '3' ? 0 : Math.PI);
      const swing = Math.sin(ph) * 0.32 * gait;
      const up = Math.max(0, Math.cos(ph)) * 0.32 * gait + air * 0.55 - crouch * 0.18;
      leg.hip.rotation.y = leg.side * (leg.front ? swing : -swing) * 0.9;
      leg.hip.rotation.z = leg.side * up;
      leg.knee.rotation.z = -leg.side * (up * 0.9 + air * 0.5);
    }

    /* corpo: molleggio del passo, respiro da fermo, rannicchiata prima e dopo il salto */
    droid.body.position.y = Math.abs(Math.sin(st.phase * 2.2)) * 0.12 * gait + Math.sin(time * 1.6) * 0.05 - crouch * 0.55;
    droid.body.rotation.z = Math.sin(st.phase * 2.2) * 0.03 * gait;
    droid.body.rotation.x = -st.speed * 0.025 + crouch * 0.12;
    droid.lift.position.y = jumpH;
    droid.lift.rotation.y = spin;
    droid.root.position.set(st.x, 0, st.z);
    droid.root.rotation.y = st.yaw;

    blob.position.set(st.x, 0.01, st.z + 0.3);
    blob.scale.setScalar(S * (1 - air * 0.45));
    blob.material.opacity = 1 - air * 0.7;

    /* bagliore: segue il colore del blocco */
    const gi = Math.min(nB - 1, Math.floor(sc)), gf = sc - gi;
    glowNow.copy(GLOW[gi]).lerp(GLOW[Math.min(nB, gi + 1)], gf);
    mats.glow.emissive.copy(glowNow);

    /* lettere: respirano piano e si alzano quando il droide ci passa davanti */
    v3.set(st.x, (2.6 + jumpH) * S, st.z).project(camera);
    const dsx = (v3.x + 1) / 2 * innerWidth;
    const bi = Math.round(sc);
    giants.forEach((g, gIdx) => {
      if (Math.abs(gIdx - sc) > 1) return;
      g.chars.forEach((c, ci) => {
        const near = gIdx === bi && !inJump ? Math.exp(-Math.pow((c.x - dsx) / (c.w * 0.9 + 1), 2)) : 0;
        c.lift += (near - c.lift) * Math.min(1, dt * 5);
        const wob = reducedMotion ? 0 : Math.sin(time * 1.3 + ci * 0.9 + gIdx) * 1.4;
        c.node.style.transform = `translate3d(0, ${(wob - c.lift * 9).toFixed(2)}%, 0) rotate(${(c.lift * (ci % 2 ? 3 : -3)).toFixed(2)}deg)`;
      });
    });
  });

  // la prima camminata parte dall'esterno verso il centro
  st.tx = isMobile ? 0 : -bounds.x * 0.25; st.tz = 0.8; st.user = true;

  if (DEBUG) window.__droid = { st, droid, camera, bounds, get s() { return sSm; } };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
