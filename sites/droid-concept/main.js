// DROID — concept. Un droide 3D a quattro zampe (modello del committente, convertito da OBJ in media/droid.bin)
// cammina sopra quattro blocchi di colore pieno, con due compagni umanoidi (TROOPER e KORAH, actors.js). Va dove clicchi; scorrendo, salta al blocco successivo mentre il
// confine tra i colori gli passa sotto i piedi. Le zampe non hanno uno scheletro: la camminata è procedurale,
// con un perno all'anca e uno al ginocchio calcolati dalla geometria.
import { THREE, gsap, ScrollTrigger, createStage, webglAvailable, reducedMotion, isMobile } from './_shared/engine/core.js';
import { loadActors } from './actors.js';
import * as snd from './sound.js';

const html = document.documentElement;
const DEBUG = new URLSearchParams(location.search).has('debug');
const blocks = [...document.querySelectorAll('.blk')];
// colore della scritta della nav e del bagliore del droide per ogni blocco
const FG = ['#ffe23d', '#0d0d10', '#fff4e2', '#0d0d10'];
const BG = ['#1c2cf5', '#ffe23d', '#d41f12', '#fff4e2'];
const GLOW = [new THREE.Color('#ffe23d'), new THREE.Color('#1c2cf5'), new THREE.Color('#ffe23d'), new THREE.Color('#1c2cf5')];

/* ---------- scritte giganti: lettere separate che respirano e si alzano quando passa il droide ---------- */
const giants = [...document.querySelectorAll('[data-giant]')].map((el) => {
  const word = el.textContent.trim();
  el.setAttribute('aria-label', word);
  el.innerHTML = [...word].map((c) => `<span class="ch" aria-hidden="true">${c}</span>`).join('');
  return { el, b: blocks.indexOf(el.closest('.blk')), chars: [...el.querySelectorAll('.ch')].map((node) => ({ node, x: 0, w: 0, lift: 0, ky: 0, kv: 0 })) };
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

/* ---------- scroll: blocco corrente e progresso continuo s (0..2) ----------
   Il blocco del negozio è più alto dello schermo (resta fermo mentre sfogli i robottini): s vale 1 per tutta la sua
   durata e passa da i a i+1 solo nell'ultimo schermo prima del blocco successivo, così il salto del droide resta
   legato al confine tra i colori. */
let sRaw = 0, sSm = 0, tops = [];
function measureTops() { tops = blocks.map((b) => b.offsetTop); }
function virtualS(y) {
  const H = window.innerHeight;
  for (let i = 0; i < tops.length - 1; i++) {
    if (y < tops[i + 1]) return i + Math.min(1, Math.max(0, (y - (tops[i + 1] - H)) / H));
  }
  return tops.length - 1;
}
function readScroll() { sRaw = virtualS(window.scrollY); }
window.addEventListener('scroll', readScroll, { passive: true });
window.addEventListener('resize', () => { measureTops(); readScroll(); });
let curBlock = -1;
function setBlock(i) {
  if (i === curBlock) return;
  curBlock = i;
  document.documentElement.style.setProperty('--fg', FG[i]);
  document.documentElement.style.setProperty('--bgc', BG[i]);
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
  // ruota in aria: il perno è al centro del corpo, non ai piedi
  const flip = new THREE.Group(); flip.position.y = 2.0;
  const off = new THREE.Group(); off.position.y = -2.0;
  root.add(lift); lift.add(flip); flip.add(off); off.add(body);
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
  return { root, lift, flip, body, top, legs };
}

/* ---------- scena ---------- */
/* ---------- caricamento: byte reali di modelli e audio, poi il pulsante che accende DROID ---------- */
const ld = document.getElementById('ld');
const ldN = document.getElementById('ldN'), ldBar = document.getElementById('ldBar'), ldW = document.getElementById('ldW');
const prog = { model: 0, audio: 0 };
function paintProgress() {
  const p = prog.model * 0.6 + prog.audio * 0.4;
  ldN.textContent = String(Math.round(p * 100)).padStart(3, '0');
  ldBar.style.transform = `scaleX(${p.toFixed(3)})`;
  ldW.textContent = p < 0.6 ? 'carico il droide' : p < 1 ? 'accordo i motori' : 'pronto';
}
// scarica i modelli (poi li rilegge dalla cache del browser) misurando i byte; l'audio lo tiene sound.js
async function fetchAll(urls, onP) {
  const got = new Array(urls.length).fill(0), tot = new Array(urls.length).fill(1);
  const tick = () => onP(got.reduce((a, b) => a + b, 0) / tot.reduce((a, b) => a + b, 0));
  await Promise.all(urls.map(async (u, i) => {
    try {
      const r = await fetch(u);
      tot[i] = +r.headers.get('content-length') || 1;
      const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; got[i] += value.length; tick(); }
    } catch { /* il caricamento vero lo rifà il modello */ }
    got[i] = tot[i]; tick();
  }));
}
function loadAll() {
  paintProgress();
  return Promise.all([
    fetchAll(['media/droid.bin', 'media/trooper.glb', 'media/korah.glb'], (p) => { prog.model = p; paintProgress(); }),
    snd.preload((p) => { prog.audio = p; paintProgress(); }),
  ]);
}
// pulsante: sblocca l'audio (serve un gesto), suono d'accensione, il caricamento si alza e si parte
function enterGate() {
  prog.model = prog.audio = 1; paintProgress();
  const go = document.getElementById('ldGo'), btn = document.getElementById('ldBtn'), mute = document.getElementById('ldMute');
  go.hidden = false;
  if (!reducedMotion) gsap.from(go, { autoAlpha: 0, y: 14, duration: 0.5, ease: 'power3.out' });
  btn.focus({ preventScroll: true });
  return new Promise((resolve) => {
    const enter = async (withAudio) => {
      btn.disabled = mute.disabled = true;
      snd.setOn(withAudio);
      const unlocking = snd.unlock();
      snd.mountButton();
      await unlocking;
      snd.sfx('boot', { vol: 0.75 });
      const done = () => { ld.remove(); html.classList.remove('is-loading'); resolve(); };
      if (reducedMotion) { done(); return; }
      gsap.timeline({ onComplete: done })
        .to('.ld__k, .ld__bar, .ld__n, .ld__go', { autoAlpha: 0, y: -10, duration: 0.3, stagger: 0.03 })
        .to('.ld__t', { scale: 1.12, duration: 0.5, ease: 'power2.in' }, 0)
        .to(ld, { yPercent: -100, duration: 0.75, ease: 'expo.inOut' }, 0.35);
    };
    btn.addEventListener('click', () => enter(true), { once: true });
    mute.addEventListener('click', () => enter(false), { once: true });
  });
}

async function start() {
  measureTops();
  measureGiants();
  readScroll(); sSm = sRaw;
  setBlock(Math.round(sRaw));

  const assets = loadAll();
  if (!webglAvailable()) { html.classList.add('no-webgl'); await assets; await enterGate(); introText(); return; }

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
  try { droid = buildDroid(await loadDroid(), mats); } catch (e) { console.error(e); html.classList.add('no-webgl'); await enterGate(); introText(); return; }
  // più grande della prima versione: il droide è il protagonista
  const S = isMobile ? 0.66 : 0.95;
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
    x: 0, z: 0.8, yaw: -0.4,
    tx: 0, tz: 0.6, speed: 0, phase: 0, user: false,
    yawRate: 0, accel: 0, look: 0, nod: 0, still: 0, kx: 0, kz: 0, px: 0, pz: 0,
  };
  // gesti da fermo: rannicchiata, saltello, scrollata (animati da GSAP, letti nel ciclo di disegno)
  const ex = { cr: 0, h: 0, wig: 0, spin: 0 };
  let acting = null;
  function gesture(kind) {
    if (acting || reducedMotion) return;
    acting = gsap.timeline({ onComplete: () => { acting = null; } });
    if (kind === 'hop') {
      acting.add(() => snd.sfx('joy', { vol: 0.5, rate: 0.9 }), 0.2).add(() => snd.sfx('step', { vol: 0.6, rate: 0.85 }), 0.86);
      acting.to(ex, { cr: 1, duration: 0.22, ease: 'power2.in' }, 0)
        .to(ex, { cr: 0, h: 1, duration: 0.3, ease: 'power2.out' })
        .to(ex, { h: 0, duration: 0.32, ease: 'power2.in' })
        .to(ex, { cr: 0.6, duration: 0.1, ease: 'power1.out' })
        .to(ex, { cr: 0, duration: 0.35, ease: 'back.out(3)' });
    } else if (kind === 'flip') {
      // salto alto con avvitamento: si rannicchia, sale girando su se stesso, atterra molleggiando
      acting.add(() => snd.sfx('jump', { vol: 0.7, offset: 0.3 }), 0).add(() => snd.sfx('land', { vol: 0.7 }), 1.15);
      acting.to(ex, { cr: 1, duration: 0.25, ease: 'power2.in' }, 0)
        .to(ex, { cr: 0, h: 2.2, duration: 0.45, ease: 'power2.out' })
        .to(ex, { spin: Math.PI * 2, duration: 0.9, ease: 'power2.inOut' }, '<')
        .to(ex, { h: 0, duration: 0.45, ease: 'power2.in' }, '-=0.45')
        .to(ex, { cr: 0.9, duration: 0.1, ease: 'power1.out' })
        .to(ex, { cr: 0, duration: 0.5, ease: 'back.out(3)' })
        .set(ex, { spin: 0 });
    } else {
      acting.to(ex, { wig: 1, duration: 0.9, ease: 'sine.inOut' }).to(ex, { wig: 0, duration: 0.3 });
    }
  }

  /* il posto del droide in ogni blocco: lontano da dove stanno Trooper e Korah, così da solo non li urta mai */
  function spot(b) {
    if (isMobile) return b === 1 || b === 2 ? { x: -0.8, z: 1.9 } : { x: 0, z: b === 3 ? 1.2 : 1.0 };
    return [{ x: bounds.x * 0.12, z: 0.8 }, { x: -bounds.x * 0.55, z: 0.9 }, { x: -bounds.x * 0.55, z: 0.9 }, { x: 0, z: 1.5 }][b];
  }
  let nextWander = 4;
  function pickWander() {
    const p = spot(hb);
    // nei blocchi con un compagno si sposta solo verso il lato libero
    st.tx = p.x + gsap.utils.random(-1.2, hb === 1 || hb === 2 ? 0.4 : 1.2);
    st.tz = p.z + gsap.utils.random(-0.5, 0.4);
    st.user = false;
  }

  /* passaggio tra blocchi, legato al verso dello scroll e non alla posizione:
     scendendo il droide salta con una ruota e atterra nel blocco nuovo; risalendo viene trascinato giù con il
     blocco che se ne va e ricade dall'alto in quello di prima. Ogni atterraggio è un urto: onda, schegge, lettere. */
  let hb = Math.round(sRaw);
  const J = { on: false, h: 0, rot: 0, cr: 0, tuck: 0, mix: 0, dir: 1 };
  const jFrom = { x: 0, z: 0 }, jTo = { x: 0, z: 0 };
  let jTl = null;
  function fallInto(tl, from, power) {
    tl.add(() => { J.mix = 1; J.h = from; J.rot = J.dir * 1.1; J.tuck = 0.7; snd.sfx('slash', { vol: 0.32, rate: 0.62 }); })
      .to(J, { h: 0, duration: 0.6, ease: 'power2.in' })
      .to(J, { rot: 0, duration: 0.6, ease: 'power2.out' }, '<')
      .to(J, { tuck: 0, duration: 0.25, ease: 'power1.in' }, '-=0.25')
      .add(() => impact(st.x, st.z, power, 'droid'))
      .to(J, { cr: 1.25, duration: 0.07, ease: 'power1.out' })
      .to(J, { cr: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)' });
  }
  function transit(to, intro) {
    const down = to > hb;
    hb = to;
    const p = spot(to);
    if (reducedMotion) { st.x = st.tx = p.x; st.z = st.tz = p.z; return; }
    if (jTl) jTl.kill();
    Object.assign(J, { on: true, cr: 0, mix: 0, tuck: 0, rot: 0 });
    jFrom.x = st.x; jFrom.z = st.z; jTo.x = p.x; jTo.z = p.z;
    J.dir = Math.sign(jTo.x - jFrom.x) || (Math.random() < 0.5 ? -1 : 1);
    st.tx = p.x; st.tz = p.z; st.user = false; st.speed = 0; st.kx = st.kz = 0;
    nextWander = gsap.utils.random(4, 6);
    const tl = gsap.timeline({ onComplete: () => { J.on = false; J.rot = 0; jTl = null; } });
    if (intro) fallInto(tl.to({}, { duration: 0.35 }), 17, 1.2);
    else if (down) {
      // carica, stacco, ruota completa vista di fronte, atterraggio sul posto nuovo
      snd.sfx('jump', { vol: 0.8, offset: 0.28 });
      tl.to(J, { cr: 1, duration: 0.17, ease: 'power2.in' })
        .add(() => snd.sfx('slash', { vol: 0.38, rate: 0.85 }), '+=0.18')
        .to(J, { cr: 0, tuck: 1, h: 6.4, duration: 0.5, ease: 'power2.out' }, '-=0.18')
        .to(J, { mix: 1, duration: 0.98, ease: 'sine.inOut' }, '<')
        .to(J, { rot: -Math.PI * 2 * J.dir, duration: 0.86, ease: 'power2.inOut' }, '<')
        .to(J, { h: 0, duration: 0.48, ease: 'power2.in' }, '-=0.48')
        .to(J, { tuck: 0, duration: 0.22, ease: 'power1.in' }, '-=0.22')
        .add(() => { J.rot = 0; impact(st.x, st.z, 1, 'droid'); })
        .to(J, { cr: 1.15, duration: 0.07, ease: 'power1.out' })
        .to(J, { cr: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)' });
    } else {
      // il blocco scende e se lo porta via, poi il droide ricade dall'alto
      snd.sfx('slash', { vol: 0.3, rate: 0.6 });
      tl.to(J, { cr: 0.6, duration: 0.1, ease: 'power1.out' })
        .to(J, { h: -13, tuck: 0.8, duration: 0.36, ease: 'power2.in' });
      fallInto(tl, 17, 1.25);
    }
    jTl = tl;
  }

  // clic o tocco sul pavimento: il droide ci va. Lo slider, i link e i bottoni hanno i loro gesti
  const mark = document.createElement('div'); mark.className = 'mark'; mark.style.opacity = 0; document.body.appendChild(mark);
  // lampo d'impatto degli scontri
  const bang = document.createElement('div'); bang.className = 'bang'; bang.setAttribute('aria-hidden', 'true');
  bang.innerHTML = '<svg viewBox="-50 -50 100 100"><polygon points="0,-46 9,-16 38,-30 18,-4 46,8 15,12 24,40 0,20 -22,42 -15,12 -46,6 -18,-6 -36,-32 -9,-16"/></svg>';
  document.body.appendChild(bang);
  gsap.set(bang, { autoAlpha: 0 });
  function bangAt(x, y, z) {
    v3.set(x, y, z).project(camera);
    gsap.fromTo(bang, { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, scale: 0.2, rotate: gsap.utils.random(-30, 30), autoAlpha: 1 },
      { scale: 1.25, duration: 0.35, ease: 'back.out(3)', onComplete: () => gsap.to(bang, { autoAlpha: 0, scale: 0.8, duration: 0.25 }) });
  }
  const bumpCool = new Map();

  /* atterraggi: onda d'urto sul pavimento, schegge, scossa della camera, lettere che saltano, chi è vicino barcolla */
  const rings = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 80), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.visible = false; scene.add(m); return m;
  });
  let ringI = 0;
  function ring(x, z, col, size, delay, dur) {
    const m = rings[ringI++ % rings.length];
    m.material.color.set(col); m.position.x = x; m.position.z = z;
    gsap.killTweensOf([m.scale, m.material]);
    gsap.set(m, { visible: true });
    gsap.fromTo(m.scale, { x: 0.4, y: 0.4, z: 0.4 }, { x: size, y: size, z: size, duration: dur, delay, ease: 'expo.out' });
    gsap.fromTo(m.material, { opacity: 0.95 }, { opacity: 0, duration: dur, delay, ease: 'power2.in', onComplete: () => { m.visible = false; } });
  }
  const chipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const chips = Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), chipMat);
    m.castShadow = true; m.visible = false; scene.add(m);
    return { m, vx: 0, vy: 0, vz: 0, life: 0 };
  });
  let shake = 0;
  const camBase = camera.position.clone(), camLook = new THREE.Vector3(0, 2.2, 0);
  function impact(x, z, power, src) {
    const col = FG[hb];
    // il colpo dell'atterraggio, a tempo con l'onda d'urto: il droide fa un tonfo metallico, Korah un impatto pesante
    const pan = gsap.utils.clamp(-0.7, 0.7, x / Math.max(1, bounds.x) * 0.6);
    if (src === 'droid') {
      snd.sfx('land', { vol: Math.min(1, 0.55 + 0.35 * power), rate: 0.92 + Math.random() * 0.1, pan, gap: 0.2 });
      if (power > 1.1) snd.sfx('slam', { vol: 0.55, pan });
    } else snd.sfx('slam', { vol: 0.85, pan, gap: 0.3 });
    ring(x, z, col, 7 * power, 0, 0.8);
    ring(x, z, col, 4.2 * power, 0.09, 0.65);
    chipMat.color.set(col);
    chips.forEach((c, i) => {
      const a = (i / chips.length) * Math.PI * 2 + Math.random() * 0.4, v = (4 + Math.random() * 5) * power;
      c.m.position.set(x + Math.cos(a) * 0.8, 0.3, z + Math.sin(a) * 0.5);
      c.vx = Math.cos(a) * v; c.vz = Math.sin(a) * v * 0.6; c.vy = (5 + Math.random() * 6) * power;
      c.life = 0.9 + Math.random() * 0.5; c.m.visible = true; c.m.scale.setScalar(0.6 + Math.random() * 0.8);
    });
    shake = Math.max(shake, 0.28 * power);
    // le lettere del blocco saltano, di più quelle vicine al punto d'urto
    v3.set(x, 0, z).project(camera);
    const sx = (v3.x + 1) / 2 * innerWidth;
    for (const g of giants) if (g.b === hb) for (const c of g.chars) c.kv -= (70 + 300 * Math.exp(-Math.pow((c.x - sx) / (c.w * 1.6 + 1), 2))) * power;
    // chi è vicino viene spinto via dall'onda
    if (cast) for (const a of cast.list) {
      if (a === src || Math.abs(a.x) > bounds.x + 3) continue;
      const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz);
      if (d < 6.5 * power) a.knock(dx / (d || 1), dz / (d || 1), 4.5 * power * (1 - d / (6.5 * power)) + 1.5);
    }
    if (src !== 'droid' && !J.on) {
      const dx = st.x - x, dz = st.z - z, d = Math.hypot(dx, dz);
      if (d < 9) { st.kx += dx / (d || 1) * 7 * (1 - d / 9) + dx / (d || 1) * 2; st.kz += dz / (d || 1) * 3; st.speed = 0; gesture('wig'); }
    }
  }
  function fx(dt) {
    for (const c of chips) {
      if (!c.m.visible) continue;
      c.life -= dt;
      c.vy -= 30 * dt;
      c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt;
      if (c.m.position.y < 0.13) { c.m.position.y = 0.13; c.vy *= -0.35; c.vx *= 0.6; c.vz *= 0.6; }
      c.m.rotation.x += c.vx * dt * 0.8; c.m.rotation.z += c.vz * dt * 0.8;
      if (c.life < 0.3) c.m.scale.multiplyScalar(Math.max(0, 1 - dt * 6));
      if (c.life <= 0) c.m.visible = false;
    }
    if (shake > 0.002) {
      shake *= Math.exp(-dt * 8);
      camera.position.set(camBase.x + (Math.random() - 0.5) * shake, camBase.y + (Math.random() - 0.5) * shake, camBase.z);
      camera.lookAt(camLook);
    } else if (shake > 0) { shake = 0; camera.position.copy(camBase); camera.lookAt(camLook); }
  }
  document.body.classList.add('can-walk');
  const pointer = { x: 0, z: 0, at: -99 };
  let nowT = 0;
  window.addEventListener('pointermove', (e) => {
    const p = groundAt((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (p) { pointer.x = p.x; pointer.z = p.z; pointer.at = nowT; }
  }, { passive: true });
  const hitRay = new THREE.Raycaster();
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, .paint')) return;
    // clic sul droide: salto con avvitamento
    hitRay.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 }, camera);
    if (hitRay.intersectObject(droid.root, true).length) { if (!J.on) gesture('flip'); return; }
    if (cast) for (const a of cast.list) if (a.home && hitRay.intersectObject(a.root, true).length) { kick(a); return; }
    const p = groundAt((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (!p) return;
    st.tx = gsap.utils.clamp(-bounds.x - 1, bounds.x + 1, p.x);
    st.tz = gsap.utils.clamp(bounds.zMin, bounds.zMax, p.z);
    st.user = true; st.userAt = nowT; nextWander = 7;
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

  /* compagni: Trooper (blocco 2) e Korah (blocco 3) entrano a piedi quando il loro blocco è a schermo; nel blocco 4
     ballano tutti e tre. Korah tira un fendente quando il droide gli si avvicina, e il droide lo salta. */
  const focus = { x: 0, z: 0, until: -1 };
  let korahWait = 0;
  let cast = null;
  loadActors(scene).then((a) => {
    cast = a;
    if (isMobile) for (const c of a.list) c.root.scale.setScalar(0.8);
    const { trooper, korah } = a;
    for (const c of a.list) {
      const pan = () => gsap.utils.clamp(-0.7, 0.7, c.x / Math.max(1, bounds.x) * 0.5);
      c.onStep = (who, w) => { if (Math.abs(who.x) < bounds.x + 3) snd.sfx('step', { vol: 0.1 + 0.18 * w, rate: c.kind === 'korah' ? 0.72 : 1.18, gap: 0.1, pan: pan() }); };
      const play = c.play.bind(c);
      c.play = (kind) => {
        const ok = play(kind);
        if (!ok) return ok;
        if (kind === 'jump') { snd.sfx('joy', { vol: 0.6, rate: 1.1, pan: pan() }); gsap.delayedCall(0.85, () => snd.sfx('land', { vol: 0.4, rate: 1.25, pan: pan() })); }
        else if (kind === 'wave') snd.sfx('joy', { vol: 0.32, rate: 1.45, pan: pan() });
        else if (kind === 'bump') snd.sfx('land', { vol: 0.45, rate: 0.8, pan: pan() });
        else if (kind === 'slash') gsap.delayedCall(0.3, () => snd.sfx('slash', { vol: 0.75, pan: pan() }));
        else if (kind === 'spin') gsap.delayedCall(0.5, () => snd.sfx('slash', { vol: 0.85, rate: 0.9, pan: pan() }));
        return ok;
      };
    }
    trooper.x = trooper.offX = bounds.x + 4.5; korah.x = korah.offX = -bounds.x - 5;
    // Trooper arriva di corsa, frena e saluta; il droide risponde con un saltello
    trooper.onArrive = () => { if (hb !== 1) return; trooper.play('wave'); trooper.cool = 4; gsap.delayedCall(0.5, () => gesture('hop')); };
    korah.onArrive = () => { korah.cool = 1.5; };
    if (DEBUG) window.__cast = a;
  }).catch((e) => console.error(e));
  const kick = (who) => {
    if (who.kind === 'trooper') who.play(Math.random() < 0.5 ? 'jump' : 'wave');
    else if (who.play('spin')) gsap.delayedCall(0.55, () => gesture('hop'));
  };

  html.classList.add('is-on');
  const glowNow = new THREE.Color();
  const v3 = new THREE.Vector3(), axZ = new THREE.Vector3();
  const clamp01 = gsap.utils.clamp(0, 1);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let t0 = null;

  stage.onFrame((t, dt) => {
    if (t0 === null) t0 = t;
    const time = t - t0;
    nowT = time;
    dt = Math.min(dt, 0.05);

    st.px = st.x; st.pz = st.z;
    /* scroll: progresso morbido, blocco più vicino, salto */
    sSm += (sRaw - sSm) * Math.min(1, dt * 14);
    const nB = blocks.length - 1;
    const sc = gsap.utils.clamp(0, nB, sSm);
    setBlock(Math.round(sc));
    // cambio di blocco: decide il verso dello scroll, con un margine perché lo snap che torna indietro non conti
    const th = 0.3;
    if (sRaw > hb + th) transit(Math.min(nB, Math.ceil(sRaw - th)));
    else if (sRaw < hb - th) transit(Math.max(0, Math.floor(sRaw + th)));
    const inJump = J.on;
    const crouch = J.cr;
    const jumpH = J.h;
    const air = gsap.utils.clamp(0, 1, J.h / 3);

    /* camminata: accelera e frena morbido, sterza con un limite di velocità angolare, cammina anche girando sul posto */
    let yawRate = 0, acc = 0;
    if (!reducedMotion) {
      if (!inJump) {
        // dopo un comando, se resta fermo un po' torna verso il suo posto
        if (st.user && st.still > 5) { st.user = false; nextWander = 0; }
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
          if (st.still > 2.5 && !acting && Math.random() < dt * 0.1) gesture(Math.random() < 0.5 ? 'hop' : 'wig');
        }
      } else {
        // in volo segue l'arco verso il posto nuovo e si gira nel verso del salto
        st.speed = 0;
        st.x = jFrom.x + (jTo.x - jFrom.x) * J.mix; st.z = jFrom.z + (jTo.z - jFrom.z) * J.mix;
        const da = wrap(-J.dir * Math.PI / 2 - st.yaw);
        yawRate = gsap.utils.clamp(-3, 3, da * 5); st.yaw += yawRate * dt;
      }
      // spinta degli urti
      st.x += st.kx * dt; st.z += st.kz * dt;
      const kd = Math.exp(-dt * 4.5); st.kx *= kd; st.kz *= kd;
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
    const tuck = J.tuck + ex.h * 0.7;
    const stepK = Math.floor(st.phase * 2.2 / Math.PI);
    if (stepK !== st.stepK) {
      st.stepK = stepK;
      if (gait > 0.18 && !J.on && !ex.h) snd.sfx('step', { vol: 0.16 + 0.3 * gait, rate: 0.9 + Math.random() * 0.22, gap: 0.12, pan: gsap.utils.clamp(-0.6, 0.6, st.x / Math.max(1, bounds.x) * 0.5) });
    }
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
    droid.lift.rotation.y = ex.spin;
    // la ruota gira attorno all'asse che punta verso la camera, così si vede sempre per intero
    axZ.set(Math.sin(-st.yaw), 0, Math.cos(-st.yaw));
    droid.flip.quaternion.setFromAxisAngle(axZ, J.rot);
    droid.root.position.set(st.x, 0, st.z);
    droid.root.rotation.y = st.yaw;

    /* torretta: guarda il puntatore se si è mosso da poco, altrimenti anticipa la curva o si guarda intorno */
    let lookT;
    if (time < focus.until && !inJump) lookT = wrap(Math.atan2(-(focus.x - st.x), -(focus.z - st.z)) - st.yaw);
    else if (time - pointer.at < 2.5 && !inJump) lookT = wrap(Math.atan2(-(pointer.x - st.x), -(pointer.z - st.z)) - st.yaw);
    else if (st.speed > 0.2) lookT = st.yawRate * 0.25;
    else lookT = Math.sin(time * 0.45) * 0.45 + Math.sin(time * 1.13) * 0.12;
    lookT = gsap.utils.clamp(-0.7, 0.7, lookT);
    st.look += (lookT - st.look) * Math.min(1, dt * 3.5);
    droid.top.rotation.y = st.look + Math.sin(time * 22) * 0.06 * ex.wig;
    droid.top.rotation.z = -st.look * 0.06;
    droid.top.rotation.x = Math.sin(time * 0.9) * 0.025 - ex.cr * 0.06;

    /* compagni */
    const bNow = Math.round(sc), beat = time * Math.PI * 2 * 1.05;
    if (cast) {
      const { trooper, korah } = cast;
      const dancing = hb === 3 && !J.on;
      // su telefono i compagni stanno più indietro e ai lati, così non si coprono con il droide
      const hx = isMobile ? Math.max(1.5, bounds.x * 1.2) : bounds.x * 0.86, hz = isMobile ? -2.8 : 0.3;
      const dxs = isMobile ? Math.max(2.1, bounds.x * 0.95) : bounds.x * 0.98, dzs = isMobile ? -2 : -0.6;
      // si basano sul blocco dove sta il droide (hb): entrano quando è atterrato, non a metà scroll
      const here = J.on ? -1 : hb;
      trooper.home = hb === 1 || hb === 3 ? (hb === 1 ? { x: hx, z: hz } : { x: dxs, z: dzs }) : null;
      korah.home = here === 2 ? { x: hx, z: hz } : hb === 3 ? { x: -dxs, z: dzs } : null;
      // Korah non arriva a piedi: piomba dal cielo quando il droide è a terra nel suo blocco
      const kIn = Math.abs(korah.x) < bounds.x + 2.5 || korah.act === 'land';
      if (korah.home && !kIn) {
        korahWait += dt;
        if (korahWait > 0.3) { korah.drop(korah.home.x, korah.home.z, () => impact(korah.x, korah.z, 1.15, korah)); korahWait = 0; }
      } else korahWait = 0;
      // con il puntatore fermo guardano il droide; dr: raggio del droide, per girargli intorno
      const ctx = { dx: st.x, dz: st.z, lx: st.x, lz: st.z, dance: dancing, beat, dr: inJump ? 0 : 2.15 * S };
      for (const a of cast.list) a.update(dt, time, ctx);
      // chi aspetta fuori scena non deve proiettare l'ombra nell'inquadratura
      for (const a of cast.list) a.root.visible = !!a.home || Math.abs(a.x) < bounds.x + 3.5;

      /* scontri: droide, Trooper e Korah sono corpi solidi (cerchi sul pavimento). Se si sovrappongono si separano;
         se si vengono addosso abbastanza forte è uno scontro: si spingono via, barcollano, lampo d'impatto. */
      if (!reducedMotion) {
        const droidUp = inJump || ex.h > 0.25;
        const bodies = [];
        if (!droidUp) bodies.push({ who: 'droid', x: st.x, z: st.z, vx: (st.x - st.px) / dt, vz: (st.z - st.pz) / dt, r: 2.15 * S, m: 2.2 });
        for (const a of cast.list) {
          if (Math.abs(a.x) > bounds.x + 5 || (a.act === 'jump' && a.actT > 0.2 && a.actT < 1)) continue;
          bodies.push({ who: a, x: a.x, z: a.z, vx: (a.x - a.px) / dt, vz: (a.z - a.pz) / dt, r: a.r * (isMobile ? 0.8 : 1), m: 1 });
        }
        for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
          const A = bodies[i], Bd = bodies[j];
          let nx = Bd.x - A.x, nz = Bd.z - A.z; const dd = Math.hypot(nx, nz) || 1e-3, min = A.r + Bd.r;
          if (dd >= min) continue;
          nx /= dd; nz /= dd;
          // separazione, divisa secondo la massa (il droide pesa di più)
          const pen = min - dd, wa = Bd.m / (A.m + Bd.m), wb = A.m / (A.m + Bd.m);
          const move = (b, k) => { if (b.who === 'droid') { st.x += nx * k; st.z += nz * k; } else { b.who.x += nx * k; b.who.z += nz * k; } };
          move(A, -pen * wa); move(Bd, pen * wb);
          // velocità con cui si vengono incontro lungo la linea che li unisce
          const closing = (A.vx - Bd.vx) * nx + (A.vz - Bd.vz) * nz;
          const key = (A.who.kind || 'droid') + (Bd.who.kind || 'droid');
          const withDroid = A.who === 'droid' || Bd.who === 'droid';
          // lo scontro c'è solo se il droide l'hai mandato tu addosso a qualcuno; tra Trooper e Korah solo separazione
          const meant = withDroid && st.user && time - st.userAt < 6 && closing > 1.2;
          if (meant && !(bumpCool.get(key) > time)) {
            bumpCool.set(key, time + 1.2);
            const pow = Math.min(7, 2 + closing * 1.4);
            const hit = (b, sgn) => {
              if (b.who === 'droid') { st.kx += nx * sgn * pow * 0.7; st.kz += nz * sgn * pow * 0.7; st.speed *= 0.2; gesture('wig'); }
              else b.who.knock(nx * sgn, nz * sgn, pow * (A.who === 'droid' || Bd.who === 'droid' ? 1.3 : 1));
            };
            hit(A, -1); hit(Bd, 1);
            bangAt(A.x + nx * A.r, 2.4, A.z + nz * A.r);
          }
        }
      }
      if (!reducedMotion && !inJump) {
        const dT = Math.hypot(st.x - trooper.x, st.z - trooper.z), dK = Math.hypot(st.x - korah.x, st.z - korah.z);
        if (hb === 1 && trooper.arrived && dT < 4.2 && !trooper.cool) { trooper.play('wave'); trooper.cool = 6; }
        if (hb === 2 && korah.arrived && dK < 4.8 && !korah.cool && korah.play('slash')) { korah.cool = 3.2; gsap.delayedCall(0.42, () => gesture('hop')); }
        if (trooper.home && hb === 1 && Math.abs(trooper.x) < bounds.x + 1) { focus.x = trooper.x; focus.z = trooper.z; focus.until = time + 0.2; }
        if (korah.home && hb === 2 && Math.abs(korah.x) < bounds.x + 1) { focus.x = korah.x; focus.z = korah.z; focus.until = time + 0.2; }
      }
    }
    // nel blocco 4 il droide va al centro e balla a tempo
    if (hb === 3 && !J.on && !reducedMotion) {
      nextWander = 2;
      if (st.still > 0.4) { droid.body.position.y += Math.abs(Math.sin(beat / 2)) * 0.35; droid.top.rotation.y += Math.sin(beat / 2) * 0.35; droid.body.rotation.z += Math.sin(beat / 2) * 0.06; }
    }

    fx(dt);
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
    giants.forEach((g) => {
      const gIdx = g.b;
      if (Math.abs(gIdx - sc) > 1 && !g.chars.some((c) => Math.abs(c.ky) > 0.05)) return;
      g.chars.forEach((c, ci) => {
        const near = gIdx === bi && !inJump ? Math.exp(-Math.pow((c.x - dsx) / (c.w * 0.9 + 1), 2)) : 0;
        c.lift += (near - c.lift) * Math.min(1, dt * 5);
        const wob = reducedMotion ? 0 : Math.sin(time * 1.3 + ci * 0.9 + gIdx) * 1.4;
        c.kv += (-c.ky * 190 - c.kv * 10) * dt; c.ky += c.kv * dt;
        c.node.style.transform = `translate3d(0, ${(wob - c.lift * 9 + c.ky).toFixed(2)}%, 0) rotate(${(c.lift * (ci % 2 ? 3 : -3) + c.ky * 0.12 * (ci % 2 ? 1 : -1)).toFixed(2)}deg)`;
      });
    });
  });

  // ingresso: il droide piomba dal cielo nel primo blocco (o in quello dove si è ricaricata la pagina)
  droid.root.visible = false;
  await assets;
  await enterGate();
  introText();
  { const p = spot(hb); st.x = p.x; st.z = p.z; droid.root.visible = true; transit(hb, true); }

  if (DEBUG) window.__droid = { st, droid, camera, bounds, mats, gesture, get s() { return sSm; } };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
