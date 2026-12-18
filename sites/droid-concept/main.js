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

// vernici del droide: si cambiano dalla nav. "scocca" sono i pannelli esterni, "accento" i dettagli del corpo,
// "telaio" la meccanica (il grosso della geometria). La prima è quella di partenza.
const SCHEMES = [
  { name: 'Crema e arancio', shell: '#f3eee6', accent: '#ff5a1f', frame: '#ff5a1f', metal: '#c9ccd2' },
  { name: 'Blu elettrico', shell: '#f3eee6', accent: '#1c2cf5', frame: '#1c2cf5', metal: '#c9ccd2' },
  { name: 'Rosso e nero', shell: '#e2311d', accent: '#16171b', frame: '#26272c', metal: '#d7d9de' },
  { name: 'Grafite', shell: '#3b3e47', accent: '#15161a', frame: '#4a4d55', metal: '#a4a8b0' },
];

function makeMaterials() {
  const s = SCHEMES[0];
  const glow = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: GLOW[0].clone(), emissiveIntensity: 3.2, roughness: 0.4 });
  return {
    // scocca laccata con trasparente lucido, telaio satinato, metallo cromato
    body: new THREE.MeshPhysicalMaterial({ color: s.shell, metalness: 0.05, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }),
    'body.001': new THREE.MeshPhysicalMaterial({ color: s.accent, metalness: 0.1, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    plastic: new THREE.MeshStandardMaterial({ color: s.frame, metalness: 0.08, roughness: 0.52 }),
    metal: new THREE.MeshStandardMaterial({ color: s.metal, metalness: 1, roughness: 0.22 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0c12, metalness: 0.2, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.82 }),
    glow,
  };
}

// cambio vernice: i colori sfumano, il droide fa un piccolo saltello di gioia
function paintDroid(mats, i) {
  const s = SCHEMES[i];
  const to = { body: s.shell, 'body.001': s.accent, plastic: s.frame, metal: s.metal };
  for (const k in to) {
    const c = new THREE.Color(to[k]);
    gsap.to(mats[k].color, { r: c.r, g: c.g, b: c.b, duration: 0.7, ease: 'power2.out' });
  }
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
  const body = new THREE.Group();     // bacino: molleggio, rollio in curva, beccheggio in frenata
  root.add(lift); lift.add(body);
  // torretta: scocca, armi e pistoni ruotano sopra il bacino per guardare il puntatore
  const TOP_PIVOT = [0, 2.3, 0.35];
  const top = new THREE.Group(); top.position.fromArray(TOP_PIVOT); body.add(top);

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
    } else if (/^(BODY|WEAPON|PISTON)/.test(part.obj)) {
      mesh.position.set(-TOP_PIVOT[0], -TOP_PIVOT[1], -TOP_PIVOT[2]); top.add(mesh);
    } else body.add(mesh);
  }
  return { root, lift, body, top, legs };
}

/* ---------- negozio: slider 3D ad anello con i robottini ---------- */
// l'anello ruota attorno all'asse verticale; si trascina (mouse e dito), si usano le frecce o la tastiera,
// e da solo avanza piano quando nessuno lo tocca. Il robottino davanti è quello mostrato a sinistra.
function shop() {
  const wrapEl = document.querySelector('.shop');
  if (!wrapEl) return;
  const ring = wrapEl.querySelector('.shop__ring');
  const cards = [...ring.querySelectorAll('.bot')];
  const n = cards.length, step = 360 / n;
  const nameEl = document.querySelector('.js-bot-name'), tagEl = document.querySelector('.js-bot-tag'), numEl = document.querySelector('.js-bot-n');
  const st = { rot: 0 };
  let R = 300, front = -1, lastTouch = -10, dragging = false;

  function layout() {
    const cw = cards[0].offsetWidth;
    R = (cw / 2) / Math.tan(Math.PI / n) * 1.22;
    cards.forEach((c, i) => { c.dataset.a = i * step; });
  }
  function render() {
    ring.style.transform = `translateZ(${-R}px) rotateX(-9deg) rotateY(${st.rot}deg)`;
    cards.forEach((c, i) => {
      // angolo della carta rispetto allo spettatore: 0 davanti, 180 dietro
      const a = ((i * step + st.rot) % 360 + 540) % 360 - 180;
      const k = Math.cos(a * Math.PI / 180);                 // 1 davanti, -1 dietro
      const bob = Math.sin(performance.now() / 700 + i * 1.3) * 6;
      c.style.transform = `rotateY(${i * step}deg) translateZ(${R}px) translateY(${bob.toFixed(1)}px) rotateY(${(-a * 0.25).toFixed(1)}deg)`;
      c.style.opacity = (0.35 + 0.65 * Math.max(0, (k + 0.3) / 1.3)).toFixed(3);
      c.style.zIndex = Math.round(k * 100) + 100;
    });
    const f = ((Math.round(-st.rot / step) % n) + n) % n;
    if (f !== front) setFront(f);
  }
  function setFront(f) {
    front = f;
    cards.forEach((c, i) => c.classList.toggle('is-front', i === f));
    const c = cards[f];
    numEl.textContent = String(f + 1).padStart(2, '0');
    tagEl.textContent = c.dataset.tag;
    nameEl.innerHTML = [...c.dataset.name].map((ch) => `<span class="c">${ch}</span>`).join('');
    if (!reducedMotion) {
      gsap.fromTo(nameEl.querySelectorAll('.c'), { yPercent: 105 }, { yPercent: 0, duration: 0.55, ease: 'expo.out', stagger: 0.035, overwrite: true });
      gsap.fromTo(tagEl, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out', overwrite: true });
    }
  }
  function goTo(idx, dur = 0.9) {
    const target = -idx * step;
    gsap.to(st, { rot: target, duration: reducedMotion ? 0 : dur, ease: 'expo.out', overwrite: true });
  }
  const nearestIdx = () => Math.round(-st.rot / step);
  const go = (d) => { lastTouch = performance.now(); goTo(nearestIdx() + d); };

  document.querySelectorAll('.shop__btn').forEach((b) => b.addEventListener('click', () => go(+b.dataset.d)));
  wrapEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });

  // trascinamento con inerzia: alla fine si ferma sul robottino più vicino nella direzione del lancio
  let x0 = 0, r0 = 0, lastX = 0, lastT = 0, vel = 0, moved = 0;
  wrapEl.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; x0 = lastX = e.clientX; r0 = st.rot; lastT = performance.now(); vel = 0;
    gsap.killTweensOf(st); wrapEl.classList.add('is-drag');
    wrapEl.setPointerCapture(e.pointerId);
  });
  wrapEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    st.rot = r0 + (e.clientX - x0) * 0.32;
    vel = (e.clientX - lastX) / Math.max(1, now - lastT);
    moved = Math.max(moved, Math.abs(e.clientX - x0));
    lastX = e.clientX; lastT = now;
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false; wrapEl.classList.remove('is-drag'); lastTouch = performance.now();
    if (moved < 6) {
      // tocco senza trascinare: porta davanti la carta toccata
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.bot');
      if (hit) {
        const i = +hit.dataset.i;
        let d = ((i - ((nearestIdx() % n) + n) % n) % n + n) % n; if (d > n / 2) d -= n;
        goTo(nearestIdx() + d);
      }
      return;
    }
    const proj = st.rot + vel * 280;
    goTo(Math.round(-proj / step), 1.1);
  };
  wrapEl.addEventListener('pointerup', end);
  wrapEl.addEventListener('pointercancel', end);

  // avanza da solo quando è a schermo e nessuno lo tocca da un po'
  let visible = false;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.4 }).observe(wrapEl);
  if (!reducedMotion) setInterval(() => {
    if (visible && !dragging && performance.now() - lastTouch > 5000 && !document.hidden) goTo(nearestIdx() + 1, 1.3);
  }, 3200);

  layout();
  window.addEventListener('resize', () => { layout(); render(); });
  gsap.ticker.add(render);
  render();
}

/* ---------- scena ---------- */
async function start() {
  introText();
  shop();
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
  // più grande della prima versione: il droide è il protagonista
  const S = isMobile ? 0.78 : 0.95;
  droid.root.scale.setScalar(S);
  scene.add(droid.root);

  /* limiti del pavimento visibile, ricalcolati al resize */
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
  function groundAt(nx, ny) {
    ray.setFromCamera({ x: nx, y: ny }, camera);
    return ray.ray.intersectPlane(ground, tmp) ? tmp.clone() : null;
  }
  // zShop: nel blocco del negozio il droide resta nella fascia bassa, sotto lo slider dei robottini
  const bounds = { x: 6, zMin: -3, zMax: 3, zShop: 1 };
  function computeBounds() {
    const near = groundAt(0, isMobile ? -0.6 : -0.74), far = groundAt(0, 0.05);
    const side = groundAt(0.8, -0.3), shop = groundAt(0, isMobile ? -0.36 : -0.42);
    bounds.zMax = near ? near.z : 4; bounds.zMin = far ? Math.max(far.z, -6) : -4;
    bounds.x = side ? Math.abs(side.x) - 2.6 * S : 5;
    bounds.zShop = shop ? Math.min(shop.z, bounds.zMax - 0.4) : bounds.zMax - 1;
  }
  computeBounds();
  stage.onResize(() => { computeBounds(); measureGiants(); });

  /* stato del movimento */
  const st = {
    x: -bounds.x - 5, z: 0.6, yaw: -Math.PI / 2,     // entra da sinistra
    tx: 0, tz: 0.6, speed: 0, phase: 0, user: false,
    yawRate: 0, accel: 0, look: 0, nod: 0, still: 0,
  };
  // gesti da fermo: rannicchiata, saltello, scrollata (animati da GSAP, letti nel ciclo di disegno)
  const ex = { cr: 0, h: 0, wig: 0 };
  let acting = null;
  function gesture(kind) {
    if (acting || reducedMotion) return;
    acting = gsap.timeline({ onComplete: () => { acting = null; } });
    if (kind === 'hop') {
      acting.to(ex, { cr: 1, duration: 0.22, ease: 'power2.in' })
        .to(ex, { cr: 0, h: 1, duration: 0.3, ease: 'power2.out' })
        .to(ex, { h: 0, duration: 0.32, ease: 'power2.in' })
        .to(ex, { cr: 0.6, duration: 0.1, ease: 'power1.out' })
        .to(ex, { cr: 0, duration: 0.35, ease: 'back.out(3)' });
    } else {
      acting.to(ex, { wig: 1, duration: 0.9, ease: 'sine.inOut' }).to(ex, { wig: 0, duration: 0.3 });
    }
  }

  const shopW = () => Math.max(0, 1 - Math.abs(sSm - 1) * 1.6);   // 1 quando il blocco del negozio è a schermo
  const zLow = () => bounds.zMin + (bounds.zShop - bounds.zMin) * shopW();
  let nextWander = 3.2;
  function pickWander() {
    const zl = zLow();
    st.tx = gsap.utils.random(-bounds.x, bounds.x);
    st.tz = gsap.utils.random(zl + (bounds.zMax - zl) * 0.15, zl + (bounds.zMax - zl) * 0.8);
    st.user = false;
  }

  // clic o tocco sul pavimento: il droide ci va. Lo slider, i link e i bottoni hanno i loro gesti
  const mark = document.createElement('div'); mark.className = 'mark'; mark.style.opacity = 0; document.body.appendChild(mark);
  document.body.classList.add('can-walk');
  const pointer = { x: 0, z: 0, at: -99 };
  let nowT = 0;
  window.addEventListener('pointermove', (e) => {
    const p = groundAt((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (p) { pointer.x = p.x; pointer.z = p.z; pointer.at = nowT; }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, .shop, .paint')) return;
    const p = groundAt((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (!p) return;
    st.tx = gsap.utils.clamp(-bounds.x - 1, bounds.x + 1, p.x);
    st.tz = gsap.utils.clamp(zLow(), bounds.zMax, p.z);
    st.user = true; nextWander = 6;
    pointer.x = p.x; pointer.z = p.z; pointer.at = nowT;
    gsap.fromTo(mark, { x: e.clientX, y: e.clientY, scale: 0.4, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 0.9, ease: 'power2.out' });
  });

  // vernice dalla nav
  const paintBtns = [...document.querySelectorAll('.paint button')];
  paintBtns.forEach((b, i) => b.addEventListener('click', () => {
    paintBtns.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    paintDroid(mats, i);
    gesture('hop');
  }));

  html.classList.add('is-on');
  const glowNow = new THREE.Color();
  const v3 = new THREE.Vector3();
  const clamp01 = gsap.utils.clamp(0, 1);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let t0 = null;

  stage.onFrame((t, dt) => {
    if (t0 === null) t0 = t;
    const time = t - t0;
    nowT = time;
    dt = Math.min(dt, 0.05);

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

    /* camminata: accelera e frena morbido, sterza con un limite di velocità angolare, cammina anche girando sul posto */
    let yawRate = 0, acc = 0;
    if (!reducedMotion) {
      // nel negozio resta nella fascia bassa
      const zl = zLow();
      if (st.tz < zl) st.tz = zl + 0.3;
      if (!inJump) {
        const dx = st.tx - st.x, dz = st.tz - st.z, d = Math.hypot(dx, dz);
        const want = d > 0.3 ? Math.min(st.user ? 3.8 : 2.4, d * 1.15) : 0;
        acc = (want - st.speed) * Math.min(1, dt * (want > st.speed ? 2.2 : 3.6));
        st.speed += acc;
        if (d > 0.3) {
          const da = wrap(Math.atan2(-dx, -dz) - st.yaw);          // il davanti del modello guarda verso -z
          yawRate = gsap.utils.clamp(-2.4, 2.4, da * (st.user ? 4 : 2.6));
          st.yaw += yawRate * dt;
          const fw = Math.pow(Math.max(0, Math.cos(da)), 2);
          st.x += -Math.sin(st.yaw) * st.speed * fw * dt;
          st.z += -Math.cos(st.yaw) * st.speed * fw * dt;
          st.still = 0;
        } else {
          st.still += dt;
          nextWander -= dt;
          if (nextWander <= 0) { pickWander(); nextWander = gsap.utils.random(3, 6); }
          // ogni tanto, da fermo, un gesto
          if (st.still > 1.6 && !acting && Math.random() < dt * 0.25) gesture(Math.random() < 0.6 ? 'hop' : 'wig');
        }
      } else st.speed *= 0.9;
      st.yawRate += (yawRate - st.yawRate) * Math.min(1, dt * 6);
      st.accel += (acc / Math.max(dt, 1e-3) - st.accel) * Math.min(1, dt * 4);
    } else {
      st.x = bounds.x * 0.35; st.z = 0.4; st.yaw = -0.5;
    }
    const turnAbs = Math.abs(st.yawRate);
    st.phase += dt * (1.4 + st.speed * 2.3 + turnAbs * 1.4);

    /* zampe: coppie diagonali in controfase; girando sul posto tutte le zampe spazzano nello stesso verso */
    const gait = Math.min(1, Math.max(st.speed / 1.3, turnAbs * 0.5));
    const fwdMix = st.speed / (st.speed + turnAbs * 1.2 + 1e-3);
    const turnSign = Math.sign(st.yawRate) || 1;
    const tuck = air + ex.h * 0.7;
    for (const k in droid.legs) {
      const leg = droid.legs[k];
      const ph = st.phase * 2.2 + (k === '1' || k === '3' ? 0 : Math.PI);
      const swing = Math.sin(ph) * 0.34 * gait;
      const up = Math.max(0, Math.cos(ph)) * 0.34 * gait + tuck * 0.55 - (crouch + ex.cr) * 0.18;
      const dir = fwdMix * leg.side * (leg.front ? 1 : -1) + (1 - fwdMix) * turnSign;
      leg.hip.rotation.y = swing * dir * 0.9;
      leg.hip.rotation.z = leg.side * up;
      leg.knee.rotation.z = -leg.side * (up * 0.9 + tuck * 0.5);
    }

    /* corpo: molleggio, rollio verso l'interno della curva, beccheggio con accelerazione e frenata */
    const step = Math.sin(st.phase * 2.2);
    droid.body.position.y = Math.abs(step) * 0.12 * gait + Math.sin(time * 1.6) * 0.05 - (crouch * 0.55 + ex.cr * 0.45);
    const roll = gsap.utils.clamp(-0.14, 0.14, st.yawRate * (0.04 + st.speed * 0.03));
    droid.body.rotation.z = step * 0.035 * gait + roll + Math.sin(time * 18) * 0.05 * ex.wig;
    droid.body.rotation.x = gsap.utils.clamp(-0.16, 0.16, -st.speed * 0.025 - st.accel * 0.05) + crouch * 0.12 + ex.cr * 0.08;
    droid.lift.position.y = jumpH + ex.h * 1.1;
    droid.lift.rotation.y = spin;
    droid.root.position.set(st.x, 0, st.z);
    droid.root.rotation.y = st.yaw;

    /* torretta: guarda il puntatore se si è mosso da poco, altrimenti anticipa la curva o si guarda intorno */
    let lookT;
    if (time - pointer.at < 2.5 && !inJump) lookT = wrap(Math.atan2(-(pointer.x - st.x), -(pointer.z - st.z)) - st.yaw);
    else if (st.speed > 0.2) lookT = st.yawRate * 0.25;
    else lookT = Math.sin(time * 0.45) * 0.45 + Math.sin(time * 1.13) * 0.12;
    lookT = gsap.utils.clamp(-0.7, 0.7, lookT);
    st.look += (lookT - st.look) * Math.min(1, dt * 3.5);
    droid.top.rotation.y = st.look + Math.sin(time * 22) * 0.06 * ex.wig;
    droid.top.rotation.z = -st.look * 0.06;
    droid.top.rotation.x = Math.sin(time * 0.9) * 0.025 - ex.cr * 0.06;

    blob.position.set(st.x, 0.01, st.z + 0.3);
    const lifted = Math.min(1, air + ex.h * 0.3);
    blob.scale.setScalar(S * (1 - lifted * 0.45));
    blob.material.opacity = 1 - lifted * 0.7;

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

  if (DEBUG) window.__droid = { st, droid, camera, bounds, mats, gesture, get s() { return sSm; } };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
