// PALA — regia della pagina.
// Una sola tela WebGL fissa: il nome in lettere 3D estruse dai contorni veri del font (salgono e lievitano come
// l'impasto), la pizza fotografica che gira sulla pala di legno, gli ingredienti ritagliati che galleggiano su
// piani a profondità diverse e le braci che salgono. Il cambio pizza è un cerchio di colore che si allarga dal
// centro della pizza: la vecchia esce girando, la nuova entra dall'altro lato, le lettere si sgonfiano e rilievitano.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap, ScrollTrigger, smoothScroll, isMobile, reducedMotion, finePointer, clamp } from './_shared/engine/flat/index.js';
import { HERO, PIZZE } from './pizze.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const N = PIZZE.length;
const TAU = Math.PI * 2;
const FOV = 30, VH = 10;
const D = VH / 2 / Math.tan((FOV / 2) * Math.PI / 180);
const TILT = -0.52;                                   // la pala è inclinata verso chi guarda
const params = new URLSearchParams(location.search);

const state = { cur: -2, busy: false, queued: null, heroK: 0, ready: false, ptr: { x: 0, y: 0, sx: 0, sy: 0 } };
let lenis = null;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
const useGL = !params.has('nowebgl') && webglOK();
if (!useGL) document.body.setAttribute('data-no-webgl', '');

/* ───────────────────────── HUD ───────────────────────── */
function buildHud() {
  $('#thumbs').innerHTML = PIZZE.map((p, i) => `<li><button type="button" data-k="${i}" aria-label="${p.nome}"><img src="media/pizza-${p.id}-s.webp" alt="" width="360" height="360" loading="lazy" decoding="async"></button></li>`).join('');
  $('#thumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.k); });
  $('#prev').addEventListener('click', () => goTo((Math.max(0, state.cur) - 1 + N) % N));
  $('#next').addEventListener('click', () => goTo((Math.max(0, state.cur) + 1) % N));
}
function fillHud(k, animate) {
  const p = PIZZE[k];
  const apply = () => {
    $('#hN').textContent = String(k + 1).padStart(2, '0');
    $('#hNome').textContent = p.nome;
    $('#hFrase').textContent = p.frase;
    $('#hTesto').textContent = p.testo;
    $('#hStile').textContent = p.stile;
    $('#hIngr').innerHTML = p.ingredienti.map((t) => `<li>${t}</li>`).join('');
    document.querySelectorAll('#thumbs button').forEach((b, i) => b.setAttribute('aria-current', i === k ? 'true' : 'false'));
  };
  if (!animate || reducedMotion) { apply(); return; }
  const els = ['#hNome', '#hFrase'];
  gsap.to(els, { yPercent: -110, duration: 0.28, ease: 'power2.in', stagger: 0.04, onComplete: () => {
    apply();
    gsap.fromTo(els, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06 });
  } });
  gsap.fromTo(['#hTesto', '#hIngr', '#hStile'], { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, onComplete: () => gsap.to(['#hTesto', '#hIngr', '#hStile'], { autoAlpha: 1, duration: 0.5, delay: 0.1 }) });
}
function theme(t, instant) {
  const s = root.style;
  s.setProperty('--ink', t.ink);
  s.setProperty('--word', t.word3d);
  $('meta[name="theme-color"]').setAttribute('content', t.bg);
  const wipe = $('#wipe');
  if (instant || reducedMotion) { s.setProperty('--bg', t.bg); wipe.style.clipPath = 'circle(0 at 50% 60%)'; return; }
  const c = scene ? scene.pizzaScreen() : { x: 50, y: 60 };
  wipe.style.setProperty('--wipe', t.bg);
  gsap.killTweensOf(wipe);
  const o = { r: 0 };
  gsap.to(o, { r: 150, duration: 1.05, ease: 'power2.inOut',
    onUpdate: () => { wipe.style.clipPath = `circle(${o.r}vmax at ${c.x}% ${c.y}%)`; },
    onComplete: () => { s.setProperty('--bg', t.bg); wipe.style.clipPath = `circle(0 at ${c.x}% ${c.y}%)`; } });
}

/* ───────────────────────── scena ───────────────────────── */
let scene = null;
let FONT = null;
const glyphCache = {};
function glyphGeo(ch) {
  if (glyphCache[ch]) return glyphCache[ch];
  const gl = FONT.g[ch];
  const path = new THREE.ShapePath();
  for (const c of gl.p) {
    if (c[0] === 'm') path.moveTo(c[1], c[2]);
    else if (c[0] === 'l') path.lineTo(c[1], c[2]);
    else if (c[0] === 'q') path.quadraticCurveTo(c[1], c[2], c[3], c[4]);
    else if (c[0] === 'c') path.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  const u = 1 / FONT.cap;
  const depth = 0.34;
  const geo = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: depth / u, curveSegments: isMobile ? 5 : 8, bevelEnabled: true, bevelThickness: 14, bevelSize: 6, bevelSegments: 3 });
  geo.scale(u, u, u);
  geo.translate(-(gl.a * u) / 2, 0, -depth / 2);
  geo.computeVertexNormals();
  return (glyphCache[ch] = { geo, adv: gl.a * u });
}

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#b98352'; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 512, w = 1 + Math.random() * 4;
    g.strokeStyle = `rgba(${90 + Math.random() * 40},${50 + Math.random() * 25},${20 + Math.random() * 15},${0.12 + Math.random() * 0.25})`;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 0; y <= 1024; y += 64) g.lineTo(x + Math.sin(y * 0.006 + i) * 9, y);
    g.stroke();
  }
  // bruciature del forno sul bordo della pala
  const r = g.createRadialGradient(256, 300, 140, 256, 300, 300);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(40,18,6,0.55)');
  g.fillStyle = r; g.fillRect(0, 0, 512, 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// posti degli ingredienti: coordinate schermo normalizzate (-1..1), profondità (verso la camera positiva), scala
const SLOTS = [
  [-0.80, 0.70, 1.2, 1.0], [0.78, 0.66, -0.8, 0.95], [-0.34, -0.50, 3.2, 1.2], [0.46, -0.40, 2.4, 1.1],
  [-0.22, 0.88, -2.2, 0.75], [0.30, 0.90, 1.6, 0.8], [-0.80, -0.70, 2.6, 1.1], [0.82, -0.72, 3.4, 1.15],
];

async function buildScene(onProgress) {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 1.6);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  cam.position.set(0, 0, D);
  sc.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1408, 0.9));
  const key = new THREE.DirectionalLight(0xfff0dd, 2.2);
  key.position.set(-4, 6, 9);
  sc.add(key);
  const fire = new THREE.PointLight(0xff7a2a, 30, 22, 1.6);      // il riflesso del fuoco dal basso
  fire.position.set(0, -6, 4);
  sc.add(fire);

  // caricamento: font + pizze + ingredienti, con il progresso reale
  const ingrNames = [...new Set([...HERO.ingr, ...PIZZE.flatMap((p) => p.ingr)])];
  const urls = [...PIZZE.map((p) => `media/pizza-${p.id}.webp`), ...ingrNames.map((n) => `media/i-${n}.webp`)];
  let done = 0;
  const total = urls.length + 1;
  const tick = () => onProgress(++done / total);
  const loader = new THREE.TextureLoader();
  const tex = {};
  const fontP = fetch('fonts/glifi.json').then((r) => r.json()).then((j) => { FONT = j; tick(); });
  await Promise.all([fontP, ...urls.map((u) => loader.loadAsync(u).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    tex[u] = t; tick();
  }).catch(() => tick()))]);

  /* pala: piatto tondo + collo + manico, estrusa sottile */
  const pala = new THREE.Group();
  pala.rotation.x = TILT;
  sc.add(pala);
  const sh = new THREE.Shape();
  const RB = 1.08;
  sh.absarc(0, 0, RB, -Math.PI / 2 + 0.36, Math.PI * 1.5 - 0.36, false);
  sh.lineTo(-0.16, -RB - 0.22);
  sh.lineTo(-0.075, -RB - 0.4);
  sh.lineTo(-0.075, -RB - 3.2);
  sh.lineTo(0.075, -RB - 3.2);
  sh.lineTo(0.075, -RB - 0.4);
  sh.lineTo(0.16, -RB - 0.22);
  const palaGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 64 });
  palaGeo.translate(0, 0, -0.06);
  const wood = woodTexture();
  wood.repeat.set(0.5, 0.25);
  const palaMesh = new THREE.Mesh(palaGeo, new THREE.MeshStandardMaterial({ map: wood, roughness: 0.75, metalness: 0 }));
  pala.add(palaMesh);
  // ombra morbida della pizza sul legno
  const dot = softDot();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.MeshBasicMaterial({ map: dot, color: 0x2a1205, transparent: true, opacity: 0.55, depthWrite: false }));
  shadow.position.set(0.04, -0.05, -0.015);
  pala.add(shadow);

  /* pizze: un disco per pizza, solo quella in scena è visibile */
  const pizzaGeo = new THREE.CircleGeometry(1, 128);
  const pizzas = PIZZE.map((p) => {
    const m = new THREE.Mesh(pizzaGeo, new THREE.MeshBasicMaterial({ map: tex[`media/pizza-${p.id}.webp`], transparent: true, toneMapped: false }));
    m.visible = false;
    const g = new THREE.Group();
    g.add(m);
    pala.add(g);
    return { g, m, spin: Math.random() * TAU };
  });

  /* parola 3D */
  const wordGroup = new THREE.Group();
  wordGroup.position.z = -1.4;
  sc.add(wordGroup);
  let word = null;
  function makeWord(t) {
    const front = new THREE.MeshStandardMaterial({ color: t.word3d, roughness: 0.48, metalness: 0 });
    const side = new THREE.MeshStandardMaterial({ color: t.side, roughness: 0.6, metalness: 0 });
    const g = new THREE.Group();
    const letters = [];
    const track = -0.02;
    let w = 0;
    const gs = [...t.word].map((ch) => { const q = glyphGeo(ch); w += q.adv + track; return q; });
    w -= track;
    let x = -w / 2;
    gs.forEach((q) => {
      const m = new THREE.Mesh(q.geo, [front, side]);
      const h = new THREE.Group();
      h.add(m);
      h.position.x = x + q.adv / 2;
      h.userData.rise = 0;
      letters.push(h);
      g.add(h);
      x += q.adv + track;
    });
    wordGroup.add(g);
    return { g, letters, width: w, mats: [front, side] };
  }
  function setRise(h, v) {
    h.userData.rise = v;
    const k = Math.max(0, v);
    h.scale.set(1 + (1 - Math.min(1, k)) * 0.22, Math.max(0.001, k), 1 + (1 - Math.min(1, k)) * 0.3);
    h.rotation.x = (1 - Math.min(1, k)) * 0.7;
    h.visible = k > 0.002;
  }

  /* ingredienti */
  const ingrGroup = new THREE.Group();
  sc.add(ingrGroup);
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  let sprites = [];
  function makeSprites(list) {
    return list.map((n, i) => {
      const t = tex[`media/i-${n}.webp`];
      if (!t) return null;
      const img = t.image;
      const asp = img ? img.width / img.height : 1;
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, blending: n === 'brace' ? THREE.AdditiveBlending : THREE.NormalBlending });
      const m = new THREE.Mesh(planeGeo, mat);
      const s = SLOTS[i % SLOTS.length];
      m.userData = { slot: s, asp, base: Math.random() * TAU, spin: (Math.random() - 0.5) * 0.5, ph: Math.random() * TAU, k: 0, out: 1 };
      m.renderOrder = 10 + Math.round(s[2] * 10);
      ingrGroup.add(m);
      return m;
    }).filter(Boolean);
  }

  /* braci che salgono dalla bocca del forno */
  const EN = isMobile ? 70 : 140;
  const eGeo = new THREE.BufferGeometry();
  const ePos = new Float32Array(EN * 3), eSeed = new Float32Array(EN);
  for (let i = 0; i < EN; i++) { eSeed[i] = Math.random(); }
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  const eMat = new THREE.PointsMaterial({ map: dot, color: 0xff7b2e, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const embers = new THREE.Points(eGeo, eMat);
  sc.add(embers);

  /* layout */
  const L = { VW: 16, R: 3.6, wordY: 2.5, wordS: 2, pizzaY: -3 };
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    L.VW = VH * cam.aspect;
    L.mob = cam.aspect < 1 || w <= 760;
    layout();
  }
  function wordFit(wd) {
    const mob = L.mob;
    const s = Math.min((L.VW * (mob ? 0.9 : 0.86)) / wd.width, VH * (mob ? 0.2 : 0.27));
    wd.g.scale.setScalar(s);
    const top = VH / 2 - VH * (mob ? 0.17 : 0.13);
    wd.g.position.y = top - s;
  }
  function layout() {
    const mob = L.mob;
    const k = state.heroK;
    if (word) wordFit(word);
    const Rh = mob ? Math.min(L.VW * 0.56, VH * 0.4) : Math.min(VH * 0.46, L.VW * 0.31);
    let Rs = mob ? Math.min(L.VW * 0.44, VH * 0.29) : Math.min(VH * 0.38, L.VW * 0.22);
    const yh = -VH / 2 + Rh * (mob ? 0.42 : 0.3);
    let ys = -VH / 2 + Rs * 0.82;
    if (mob) {
      // in verticale la pizza sta tra il fondo della parola e la scheda in basso
      const ws = word ? word.g.scale.x : VH * 0.1;
      const wb = VH / 2 - VH * 0.17 - ws;
      const hb = -VH / 2 + VH * 0.27;
      Rs = Math.min(Rs, (wb - hb) * 0.56);
      ys = (wb + hb) / 2 - Rs * 0.06;
    }
    L.R = Rh + (Rs - Rh) * k;
    L.pizzaY = yh + (ys - yh) * k;
    pala.scale.setScalar(L.R);
    pala.position.set(0, L.pizzaY, 0);
  }

  /* cambio di scena */
  let shown = -2;
  function show(idx, dir, instant) {
    const t = idx < 0 ? HERO : PIZZE[idx];
    const D0 = instant || reducedMotion ? 0 : 1;
    // parola: le lettere vecchie si sgonfiano, le nuove lievitano
    const old = word;
    if (old) {
      old.letters.forEach((h, i) => gsap.to(h.userData, { rise: 0, duration: 0.32 * D0, delay: i * 0.025 * D0, ease: 'power2.in', onUpdate: () => setRise(h, h.userData.rise), onComplete: i === old.letters.length - 1 ? () => { wordGroup.remove(old.g); old.mats.forEach((m) => m.dispose()); } : null }));
    }
    word = makeWord(t);
    layout();
    word.letters.forEach((h, i) => {
      setRise(h, 0);
      gsap.to(h.userData, { rise: 1, duration: 1.1 * D0, delay: (0.28 + i * 0.06) * D0, ease: 'elastic.out(1, 0.55)', onUpdate: () => setRise(h, h.userData.rise) });
    });
    // pizza: la vecchia esce girando, la nuova entra dall'altro lato; nell'apertura la pizza resta la Margherita
    const pi = idx < 0 ? 0 : idx;
    const prev = shown < 0 ? 0 : shown;
    if (pi !== prev || shown === -2) {
      const po = pizzas[prev], pn = pizzas[pi];
      if (shown !== -2 && po !== pn) {
        gsap.to(po.g.position, { x: -dir * 3.2, duration: 0.8 * D0, ease: 'power3.in', onComplete: () => { po.m.visible = false; } });
        gsap.to(po, { spin: po.spin - dir * 2.2, duration: 0.8 * D0, ease: 'power2.in' });
      }
      pn.m.visible = true;
      gsap.fromTo(pn.g.position, { x: shown === -2 ? 0 : dir * 3.2, y: shown === -2 ? -2.4 : 0 }, { x: 0, y: 0, duration: 1.1 * D0, delay: 0.25 * D0, ease: 'power3.out' });
      gsap.fromTo(pn, { spin: pn.spin + dir * 2.6 }, { spin: pn.spin, duration: 1.3 * D0, delay: 0.25 * D0, ease: 'power3.out' });
    }
    // ingredienti: i vecchi volano via verso il bordo, i nuovi arrivano dal fuori campo
    const olds = sprites;
    olds.forEach((m) => gsap.to(m.userData, { out: 1, duration: 0.6 * D0, ease: 'power2.in', onComplete: () => { ingrGroup.remove(m); m.material.dispose(); } }));
    sprites = makeSprites(t.ingr);
    sprites.forEach((m, i) => { m.userData.out = 1; gsap.to(m.userData, { out: 0, duration: 1.2 * D0, delay: (0.3 + i * 0.05) * D0, ease: 'power3.out' }); });
    eMat.opacity = t === HERO || ['diavola', 'marinara'].includes(t.id) ? 0.95 : 0.45;
    if (t.id === 'marinara') eMat.opacity = 0.55;
    shown = idx;
  }

  /* screen position of the pizza centre (per il cerchio di colore) */
  const v = new THREE.Vector3();
  function pizzaScreen() {
    v.set(0, 0, 0).applyMatrix4(pala.matrixWorld).project(cam);
    return { x: ((v.x + 1) / 2) * 100, y: ((1 - v.y) / 2) * 100 };
  }

  /* loop */
  const clock = new THREE.Clock();
  let tAcc = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    tAcc += dt;
    const P = state.ptr;
    P.sx += (P.x - P.sx) * 0.05; P.sy += (P.y - P.sy) * 0.05;
    cam.position.set(P.sx * 0.45, -P.sy * 0.3, D);
    cam.lookAt(0, 0, 0);
    const spinRate = reducedMotion ? 0 : 0.22;
    pizzas.forEach((p) => { if (p.m.visible) { p.spin -= dt * spinRate; p.m.rotation.z = p.spin; } });
    if (word && !reducedMotion) word.g.rotation.y = Math.sin(tAcc * 0.4) * 0.05 + P.sx * 0.08;
    // ingredienti a profondità diverse: posizione dello schermo corretta per la prospettiva
    const half = L.VW / 2;
    sprites.forEach((m) => {
      const u = m.userData, s = u.slot;
      const z = s[2];
      const persp = (D - z) / D;
      const o = u.out;
      const sy0 = L.mob && s[1] < 0 ? -0.12 - s[1] * 0.1 : s[1];   // in verticale niente ingredienti sopra la scheda
      const sx = s[0] * (1 + o * 0.9), sy = sy0 * (1 + o * 0.7);
      const bob = reducedMotion ? 0 : Math.sin(tAcc * 0.9 + u.ph) * 0.12;
      m.position.set(sx * half * persp, (sy * VH / 2 + bob) * persp, z);
      const size = (L.mob ? 0.9 : 1.15) * s[3] * persp * (1 - o * 0.3);
      m.scale.set(size * Math.min(1, u.asp), size / Math.max(1, u.asp), 1);
      m.rotation.z = u.base + (reducedMotion ? 0 : tAcc * u.spin);
      m.material.opacity = 1 - o;
    });
    // braci: salgono dalla pizza, ondeggiano, si spengono
    if (!reducedMotion) {
      for (let i = 0; i < EN; i++) {
        const sd = eSeed[i];
        const life = (tAcc * (0.08 + sd * 0.1) + sd * 7) % 1;
        const x = (Math.sin(sd * 91.7) * 0.9) * L.R * 1.3 + Math.sin(tAcc * 1.3 + sd * 20) * 0.25;
        ePos[i * 3] = x;
        ePos[i * 3 + 1] = L.pizzaY + life * VH * 0.95 - L.R * 0.2;
        ePos[i * 3 + 2] = 1 + Math.cos(sd * 51.3) * 2.2;
      }
      eGeo.attributes.position.needsUpdate = true;
    }
    renderer.render(sc, cam);
  }

  window.addEventListener('resize', resize);
  resize();
  return { show, frame, layout, pizzaScreen };
}

/* ───────────────────────── scroll ───────────────────────── */
function sectionY(k) {
  const s = $('.infornate');
  const top = s.getBoundingClientRect().top + window.scrollY;
  const range = s.offsetHeight - window.innerHeight;
  return top + range * ((k + 0.5) / N);
}
function goTo(k) {
  const y = sectionY(k);
  if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
function setIdx(idx) {
  if (idx === state.cur) return;
  const dir = idx > state.cur ? 1 : -1;
  const first = state.cur === -2;
  state.cur = idx;
  theme(idx < 0 ? HERO : PIZZE[idx], first);
  if (idx >= 0) fillHud(idx, !first);
  if (scene) scene.show(idx, dir, first);
  else {
    const t = idx < 0 ? HERO : PIZZE[idx];
    $('#fbWord').textContent = t.word;
    $('#fbImg').src = `media/pizza-${idx < 0 ? 'margherita' : t.id}.webp`;
  }
}
function setupScroll() {
  ScrollTrigger.create({ trigger: '.forno', start: 'top top', end: 'bottom top', onUpdate: (s) => { state.heroK = s.progress; if (scene) scene.layout(); } });
  ScrollTrigger.create({
    trigger: '.infornate', start: 'top 55%', end: 'bottom bottom',
    onToggle: (s) => { $('#hud').classList.toggle('is-on', s.isActive); },
    onUpdate: (s) => {
      const el = $('.infornate');
      const range = el.offsetHeight - window.innerHeight;
      const y = window.scrollY - (el.getBoundingClientRect().top + window.scrollY);
      const p = clamp(y / range, 0, 0.9999);
      setIdx(s.isActive ? Math.min(N - 1, Math.floor(p * N)) : (s.progress <= 0 ? -1 : N - 1));
    },
    onLeaveBack: () => setIdx(-1),
  });
}

/* ───────────────────────── avvio ───────────────────────── */
async function start() {
  buildHud();
  const pct = $('#pct'), arch = $('#arch');
  const prog = (p) => { pct.textContent = Math.round(p * 100); arch.style.strokeDashoffset = String(100 - p * 100); };
  if (useGL) {
    try { scene = await buildScene(prog); } catch (e) { console.warn('3D non disponibile', e); document.body.setAttribute('data-no-webgl', ''); scene = null; }
  }
  prog(1);
  await (document.fonts ? document.fonts.ready : Promise.resolve());
  lenis = smoothScroll();
  if (finePointer) window.addEventListener('pointermove', (e) => { state.ptr.x = (e.clientX / innerWidth) * 2 - 1; state.ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  setIdx(-1);
  setupScroll();
  if (scene) gsap.ticker.add(scene.frame);
  // il forno si apre: il loader sale e scopre la scena
  const ld = $('#loader');
  gsap.to(ld, { yPercent: -100, duration: reducedMotion ? 0.01 : 0.9, delay: 0.25, ease: 'power3.inOut', onComplete: () => ld.remove() });
  gsap.from(['.forno__kicker', '.forno__claim', '.forno__foot', '.nav'], { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, delay: reducedMotion ? 0 : 0.8, ease: 'power3.out' });
  requestAnimationFrame(() => ScrollTrigger.refresh());
  state.ready = true;
}
start();
