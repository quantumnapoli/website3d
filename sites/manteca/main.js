// MANTECA — regia della pagina.
// Una sola tela WebGL fissa: il mese in lettere 3D morbide (contorni veri di Fraunces con SOFT al massimo) che
// cadono a cucchiaiate e si schiacciano sul fondo; quando il mese finisce le lettere si sciolgono verso il basso.
// Davanti, la coppetta fotografica; intorno, una spatola d'acciaio in 3D che gira come in mantecatura e passa
// davvero dietro la coppetta. Gli ingredienti esplodono fuori dalla coppetta e restano sospesi; cadono brinelli.
// Il cambio colore cola dall'alto come gelato che si scioglie.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap, ScrollTrigger, smoothScroll, isMobile, reducedMotion, finePointer, clamp } from './_shared/engine/flat/index.js';
import { HERO, GUSTI } from './gusti.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const N = GUSTI.length;
const TAU = Math.PI * 2;
const FOV = 30, VH = 10;
const D = VH / 2 / Math.tan((FOV / 2) * Math.PI / 180);
const params = new URLSearchParams(location.search);
const state = { cur: -2, heroK: 0, ptr: { x: 0, y: 0, sx: 0, sy: 0 } };
let lenis = null;
let scene = null;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
const useGL = !params.has('nowebgl') && webglOK();
if (!useGL) document.body.setAttribute('data-no-webgl', '');

/* ───────────────────────── HUD ───────────────────────── */
function buildHud() {
  $('#mesi').innerHTML = GUSTI.map((g, i) => `<li><button type="button" data-k="${i}" aria-label="${g.mese}: ${g.nome}"><img src="media/gelato-${g.id}-s.webp" alt="" width="194" height="240" loading="lazy" decoding="async"><span>${g.mese.slice(0, 3)}</span></button></li>`).join('');
  $('#mesi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.k); });
  $('#prev').addEventListener('click', () => goTo((Math.max(0, state.cur) - 1 + N) % N));
  $('#next').addEventListener('click', () => goTo((Math.max(0, state.cur) + 1) % N));
}
const tempObj = { v: -12 };
function fillHud(k, animate) {
  const g = GUSTI[k];
  const apply = () => {
    $('#hMese').textContent = g.mese;
    $('#hN').textContent = String(k + 1).padStart(2, '0');
    $('#hNome').textContent = g.nome;
    $('#hFrase').textContent = g.frase;
    $('#hTesto').textContent = g.testo;
    $('#hBase').textContent = g.base;
    $('#hIngr').innerHTML = g.ingredienti.map((t) => `<li>${t}</li>`).join('');
    document.querySelectorAll('#mesi button').forEach((b, i) => b.setAttribute('aria-current', i === k ? 'true' : 'false'));
  };
  const temp = () => gsap.to(tempObj, { v: g.temp, duration: reducedMotion || !animate ? 0 : 0.9, ease: 'power2.out', onUpdate: () => { $('#hTemp').textContent = String(Math.round(tempObj.v)); } });
  temp();
  if (!animate || reducedMotion) { apply(); return; }
  const els = ['#hNome', '#hFrase'];
  gsap.to(els, { yPercent: 110, duration: 0.3, ease: 'power2.in', stagger: 0.04, onComplete: () => {
    apply();
    gsap.fromTo(els, { yPercent: -110 }, { yPercent: 0, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.07 });
  } });
  gsap.fromTo(['#hTesto', '#hIngr', '#hBase'], { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, onComplete: () => gsap.to(['#hTesto', '#hIngr', '#hBase'], { autoAlpha: 1, duration: 0.5, delay: 0.15 }) });
}

/* ── colata: il bordo inferiore del nuovo colore ha gocce di lunghezza diversa ── */
const drip = { el: null, path: null, W: 1, H: 1, drops: [] };
function dripSize() {
  drip.W = innerWidth; drip.H = innerHeight;
  drip.el.setAttribute('viewBox', `0 0 ${drip.W} ${drip.H}`);
}
function dripD(t) {
  const { W, H, drops } = drip;
  const maxL = H * 0.28;
  const base = -maxL + t * (H + maxL * 1.05);
  let d = `M0 -2 L${W} -2 L${W} ${base}`;
  for (let i = drops.length - 1; i >= 0; i--) {
    const q = drops[i];
    const cx = q.x * W, dw = q.w * W, L = q.l * maxL * Math.min(1, t * 2.5);
    d += ` L${cx + dw / 2} ${base} C${cx + dw / 2} ${base + L * 0.75} ${cx + dw * 0.42} ${base + L} ${cx} ${base + L}`;
    d += ` C${cx - dw * 0.42} ${base + L} ${cx - dw / 2} ${base + L * 0.75} ${cx - dw / 2} ${base}`;
  }
  return d + ` L0 ${base} Z`;
}
function newDrops() {
  const n = isMobile ? 6 : 11;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ x: (i + 0.5) / n + (Math.random() - 0.5) * 0.04, w: (0.5 + Math.random() * 0.5) / n, l: 0.25 + Math.random() * 0.75 });
  return out;
}
function theme(t, instant) {
  const s = root.style;
  s.setProperty('--ink', t.ink);
  s.setProperty('--word', t.word3d);
  $('meta[name="theme-color"]').setAttribute('content', t.bg);
  const bar = $('#ldBar');
  if (bar) bar.style.background = t.word3d;
  if (instant || reducedMotion) { s.setProperty('--bg', t.bg); drip.path.setAttribute('d', ''); return; }
  gsap.killTweensOf(drip);
  drip.drops = newDrops();
  drip.el.style.setProperty('--drip', t.bg);
  drip.t = 0;
  gsap.to(drip, { t: 1, duration: 1.15, ease: 'power2.in',
    onUpdate: () => drip.path.setAttribute('d', dripD(drip.t)),
    onComplete: () => { s.setProperty('--bg', t.bg); drip.path.setAttribute('d', ''); } });
}

/* ───────────────────────── scena ───────────────────────── */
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
  const depth = 0.3;
  // bisello largo: le lettere sembrano palline di gelato, non metallo tagliato
  const geo = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: depth / u, curveSegments: isMobile ? 6 : 10, bevelEnabled: true, bevelThickness: 60, bevelSize: 26, bevelSegments: isMobile ? 3 : 5 });
  geo.scale(u, u, u);
  geo.translate(-(gl.a * u) / 2, 0, -depth / 2);
  geo.computeVertexNormals();
  return (glyphCache[ch] = { geo, adv: gl.a * u });
}
function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// spatola da gelatiere: lama arrotondata in acciaio, collo, manico nero
function makeSpatola() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0);
  s.lineTo(0.34, 0);
  s.quadraticCurveTo(0.38, 0, 0.37, 0.08);
  s.lineTo(0.3, 0.78);
  s.quadraticCurveTo(0.26, 0.98, 0.1, 1.02);
  s.lineTo(0.06, 1.3);
  s.lineTo(-0.06, 1.3);
  s.lineTo(-0.1, 1.02);
  s.quadraticCurveTo(-0.26, 0.98, -0.3, 0.78);
  s.lineTo(-0.37, 0.08);
  s.quadraticCurveTo(-0.38, 0, -0.34, 0);
  const blade = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 18 });
  blade.translate(0, 0, -0.009);
  const steel = new THREE.MeshStandardMaterial({ color: 0xeef1f4, metalness: 1, roughness: 0.14, envMapIntensity: 1.8 });
  const b = new THREE.Mesh(blade, steel);
  g.add(b);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.9, 6, 16), new THREE.MeshStandardMaterial({ color: 0x1c1a1a, roughness: 0.45 }));
  handle.position.y = 1.3 + 0.52;
  g.add(handle);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 20), steel);
  ring.position.y = 1.33;
  g.add(ring);
  return g;
}

const SLOTS = [
  [-0.74, 0.70, 1.0, 1.0], [0.76, 0.62, -0.6, 0.95], [-0.36, -0.64, 3.0, 1.05], [0.38, -0.60, 2.4, 1.0],
  [-0.30, 0.90, -1.8, 0.75], [0.26, 0.92, 1.4, 0.8], [-0.6, 0.12, 2.2, 0.95], [0.64, 0.08, 3.2, 1.05],
];

async function buildScene(onProgress) {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 1.6));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.environmentIntensity = 0.7;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  cam.position.set(0, 0, D);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a70, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(-5, 7, 8);
  sc.add(key);

  // caricamento con progresso reale
  const ingrNames = [...new Set([...HERO.ingr, ...GUSTI.flatMap((g) => g.ingr)])];
  const urls = [...GUSTI.map((g) => `media/gelato-${g.id}.webp`), ...ingrNames.map((n) => `media/i-${n}.webp`)];
  let done = 0;
  const total = urls.length + 1;
  const tick = () => onProgress(++done / total);
  const loader = new THREE.TextureLoader();
  const tex = {};
  const fontP = fetch('fonts/glifi.json').then((r) => r.json()).then((j) => { FONT = j; tick(); });
  await Promise.all([fontP, ...urls.map((u) => loader.loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[u] = t; tick(); }).catch(() => tick()))]);

  /* coppette: piani che scrivono profondità, così la spatola sparisce davvero dietro */
  const cupRig = new THREE.Group();
  sc.add(cupRig);
  const cups = GUSTI.map((g) => {
    const t = tex[`media/gelato-${g.id}.webp`];
    const asp = t && t.image ? t.image.width / t.image.height : 0.81;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(asp, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.45, toneMapped: false }));
    m.visible = false;
    const h = new THREE.Group();
    h.add(m);
    cupRig.add(h);
    return { h, m, asp };
  });
  // ombra morbida sotto la coppetta
  const dot = softDot();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.2), new THREE.MeshBasicMaterial({ map: dot, color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
  shadow.position.set(0, -0.5, -0.05);
  cupRig.add(shadow);

  /* spatola in orbita intorno alla coppetta */
  const orbit = new THREE.Group();
  cupRig.add(orbit);
  const spat = makeSpatola();
  orbit.add(spat);
  const sp = { a: -0.7, extra: 0 };

  /* parola 3D */
  const wordGroup = new THREE.Group();
  wordGroup.position.z = -2.2;
  sc.add(wordGroup);
  let word = null;
  function makeWord(t) {
    const front = new THREE.MeshPhysicalMaterial({ color: t.word3d, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const side = new THREE.MeshPhysicalMaterial({ color: t.side, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffffff) });
    const g = new THREE.Group();
    const letters = [];
    const track = -0.03;
    let w = 0;
    const gs = [...t.word].map((ch) => { const q = glyphGeo(ch); w += q.adv + track; return q; });
    w -= track;
    let x = -w / 2;
    gs.forEach((q) => {
      const h = new THREE.Group();
      h.add(new THREE.Mesh(q.geo, [front, side]));
      h.position.x = x + q.adv / 2;
      h.userData = { drop: 1, sq: 0, melt: 0, ph: Math.random() * TAU };
      letters.push(h);
      g.add(h);
      x += q.adv + track;
    });
    wordGroup.add(g);
    return { g, letters, width: w, mats: [front, side] };
  }
  function poseLetter(h) {
    const u = h.userData;
    const m = u.melt, q = u.sq;
    h.position.y = u.drop * 4.5;
    h.scale.set(1 + q * 0.22 + m * 0.55, Math.max(0.001, (1 - q * 0.3) * (1 - m)), 1 + q * 0.15 + m * 0.7);
    h.rotation.z = u.drop * (u.ph - Math.PI) * 0.12;
    h.visible = m < 0.995;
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
      const asp = t.image ? t.image.width / t.image.height : 1;
      const m = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
      const s = SLOTS[i % SLOTS.length];
      m.userData = { slot: s, asp, base: Math.random() * TAU, spin: (Math.random() - 0.5) * 0.7, ph: Math.random() * TAU, inK: 0, outK: 0 };
      m.renderOrder = 10 + Math.round(s[2] * 10);
      ingrGroup.add(m);
      return m;
    }).filter(Boolean);
  }

  /* brina che cade */
  const FN = isMobile ? 60 : 120;
  const fGeo = new THREE.BufferGeometry();
  const fPos = new Float32Array(FN * 3), fSeed = new Float32Array(FN);
  for (let i = 0; i < FN; i++) fSeed[i] = Math.random();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({ map: dot, color: 0xffffff, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true });
  sc.add(new THREE.Points(fGeo, fMat));

  /* layout */
  const L = { VW: 16, mob: false, cupH: 5, cupY: -1 };
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    L.VW = VH * cam.aspect;
    L.mob = cam.aspect < 1 || w <= 760;
    layout();
  }
  function wordFit(wd) {
    const s = Math.min((L.VW * (L.mob ? 0.92 : 0.9)) / wd.width, VH * (L.mob ? 0.17 : 0.3));
    wd.g.scale.setScalar(s);
    // la parola è più lontana della coppetta: si compensa la prospettiva per tenerla nella larghezza dello schermo
    const k = (D - wordGroup.position.z) / D;
    wd.g.scale.multiplyScalar(k);
    const top = (VH / 2 - VH * (L.mob ? 0.17 : 0.15)) * k;
    wd.g.position.y = top - s * k;
  }
  function layout() {
    const mob = L.mob, k = state.heroK;
    if (word) wordFit(word);
    const hh = mob ? Math.min(VH * 0.36, L.VW * 0.7) : VH * 0.5;
    const yh = mob ? -VH * 0.18 : -VH * 0.17;
    let hs = mob ? VH * 0.4 : VH * 0.6, ys = -VH * 0.07;
    if (mob) {
      const k2 = (D - wordGroup.position.z) / D;
      const wb = word ? word.g.position.y / k2 : VH * 0.2;
      const hb = -VH / 2 + VH * 0.27;
      hs = Math.min(hs, (wb - hb) * 0.98, L.VW * 0.95);
      ys = (wb + hb) / 2;
    }
    L.cupH = hh + (hs - hh) * k;
    L.cupY = yh + (ys - yh) * k;
    cupRig.scale.setScalar(L.cupH);
    cupRig.position.set(0, L.cupY, 0);
  }

  /* cambio di gusto */
  let shown = -2;
  function show(idx, dir, instant) {
    const t = idx < 0 ? HERO : GUSTI[idx];
    const F = instant || reducedMotion ? 0 : 1;
    // il mese vecchio si scioglie, il nuovo cade a cucchiaiate
    const old = word;
    if (old) {
      old.letters.forEach((h, i) => gsap.to(h.userData, { melt: 1, duration: 0.55 * F, delay: (Math.random() * 0.2) * F, ease: 'power2.in', onUpdate: () => poseLetter(h),
        onComplete: i === old.letters.length - 1 ? () => { wordGroup.remove(old.g); old.mats.forEach((m) => m.dispose()); } : null }));
    }
    word = makeWord(t);
    layout();
    word.letters.forEach((h, i) => {
      const u = h.userData;
      poseLetter(h);
      const d0 = (0.35 + i * 0.07) * F;
      gsap.timeline({ delay: d0 + (shown === -2 ? 0.7 * F : 0), onUpdate: () => poseLetter(h) })
        .to(u, { drop: 0, duration: 0.5 * F, ease: 'power2.in' })
        .to(u, { sq: 1, duration: 0.07 * F, ease: 'power1.out' })
        .to(u, { sq: 0, duration: 0.9 * F, ease: 'elastic.out(1, 0.35)' });
    });
    // coppetta: la vecchia scende, la nuova sale da sotto il bancone
    const ci = idx < 0 ? 0 : idx;
    const prev = shown < 0 ? 0 : shown;
    if (ci !== prev || shown === -2) {
      const co = cups[prev], cn = cups[ci];
      if (shown !== -2 && co !== cn) {
        gsap.to(co.h.position, { y: -1.4, duration: 0.55 * F, ease: 'power3.in', onComplete: () => { co.m.visible = false; } });
        gsap.to(co.h.rotation, { z: -dir * 0.25, duration: 0.55 * F, ease: 'power2.in' });
      }
      cn.m.visible = true;
      gsap.fromTo(cn.h.position, { y: shown === -2 ? -1.2 : -1.4 }, { y: 0, duration: 1 * F, delay: 0.3 * F, ease: 'back.out(1.4)' });
      gsap.fromTo(cn.h.rotation, { z: dir * 0.25 }, { z: 0, duration: 1.1 * F, delay: 0.3 * F, ease: 'elastic.out(1, 0.5)' });
      shadow.scale.x = cn.asp * 0.9;
    }
    // la spatola fa un giro di mantecatura
    gsap.to(sp, { extra: sp.extra + TAU * dir, duration: 1.3 * F, ease: 'power2.inOut' });
    // ingredienti: escono di scena, i nuovi esplodono fuori dalla coppetta
    sprites.forEach((m) => gsap.to(m.userData, { outK: 1, duration: 0.6 * F, ease: 'power2.in', onComplete: () => { ingrGroup.remove(m); m.material.dispose(); } }));
    sprites = makeSprites(t.ingr);
    sprites.forEach((m, i) => gsap.to(m.userData, { inK: 1, duration: 1.1 * F, delay: (0.45 + i * 0.04) * F, ease: 'expo.out' }));
    fMat.color.set(idx === 3 ? 0xffd7ea : 0xffffff);
    fMat.opacity = idx === 3 ? 0.7 : 0.85;
    shown = idx;
  }

  const v = new THREE.Vector3();
  const clock = new THREE.Clock();
  let tAcc = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    tAcc += dt;
    const P = state.ptr;
    P.sx += (P.x - P.sx) * 0.05; P.sy += (P.y - P.sy) * 0.05;
    cam.position.set(P.sx * 0.5, -P.sy * 0.32, D);
    cam.lookAt(0, 0, 0);
    if (!reducedMotion) {
      cupRig.rotation.y = P.sx * 0.12;
      cupRig.rotation.z = Math.sin(tAcc * 0.8) * 0.015;
      sp.a += dt * 0.35;
    }
    // spatola: orbita ellittica sopra il bordo della coppetta, la lama guarda il gelato
    const a = sp.a + sp.extra;
    orbit.position.set(0, 0.18, 0);
    spat.position.set(Math.cos(a) * 0.62, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.42);
    spat.rotation.set(0, -a + Math.PI / 2, 0);
    spat.rotateZ(0.9);
    spat.rotateX(-0.35);
    spat.scale.setScalar(0.3);
    if (word && !reducedMotion) word.g.rotation.y = Math.sin(tAcc * 0.35) * 0.04 + P.sx * 0.06;
    // ingredienti
    const half = L.VW / 2;
    v.set(0, 0.25, 0).applyMatrix4(cupRig.matrixWorld);
    sprites.forEach((m) => {
      const u = m.userData, s = u.slot;
      const z = s[2];
      const persp = (D - z) / D;
      const sy0 = L.mob && s[1] < 0 ? -0.1 - s[1] * 0.1 : s[1];
      const bob = reducedMotion ? 0 : Math.sin(tAcc * 0.9 + u.ph) * 0.1;
      const tx = s[0] * half * persp, ty = (sy0 * VH / 2 + bob) * persp;
      const spread = u.inK * (1 + u.outK * 1.3);
      m.position.set(v.x + (tx - v.x) * spread, v.y + (ty - v.y) * spread, z * Math.min(1, u.inK * 1.5));
      const size = (L.mob ? 0.85 : 1.1) * s[3] * persp * (0.3 + 0.7 * u.inK);
      m.scale.set(size * Math.min(1, u.asp), size / Math.max(1, u.asp), 1);
      m.rotation.z = u.base + (1 - u.inK) * 3 + (reducedMotion ? 0 : tAcc * u.spin);
      m.material.opacity = Math.min(1, u.inK * 4) * (1 - u.outK);
    });
    // brina
    if (!reducedMotion) {
      for (let i = 0; i < FN; i++) {
        const sd = fSeed[i];
        const life = (tAcc * (0.025 + sd * 0.04) + sd * 13) % 1;
        fPos[i * 3] = (Math.sin(sd * 77.1) * 0.5) * L.VW * 1.1 + Math.sin(tAcc * 0.7 + sd * 30) * 0.3;
        fPos[i * 3 + 1] = VH * 0.6 - life * VH * 1.2;
        fPos[i * 3 + 2] = -1 + Math.cos(sd * 41.3) * 3;
      }
      fGeo.attributes.position.needsUpdate = true;
    }
    renderer.render(sc, cam);
  }

  addEventListener('resize', resize);
  resize();
  return { show, frame, layout };
}

/* ───────────────────────── scroll ───────────────────────── */
function sectionY(k) {
  const s = $('.gusti');
  const top = s.getBoundingClientRect().top + scrollY;
  return top + (s.offsetHeight - innerHeight) * ((k + 0.5) / N);
}
function goTo(k) {
  const y = sectionY(k);
  if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
function setIdx(idx) {
  if (idx === state.cur) return;
  const dir = idx > state.cur ? 1 : -1;
  const first = state.cur === -2;
  state.cur = idx;
  const t = idx < 0 ? HERO : GUSTI[idx];
  theme(t, first);
  if (idx >= 0) fillHud(idx, !first);
  if (scene) scene.show(idx, dir, false);
  else {
    $('#fbWord').textContent = t.word;
    $('#fbImg').src = `media/gelato-${idx < 0 ? 'fragola' : t.id}.webp`;
  }
}
function setupScroll() {
  ScrollTrigger.create({ trigger: '.banco', start: 'top top', end: 'bottom top', onUpdate: (s) => { state.heroK = s.progress; if (scene) scene.layout(); } });
  ScrollTrigger.create({
    trigger: '.gusti', start: 'top 55%', end: 'bottom bottom',
    onToggle: (s) => { $('#hud').classList.toggle('is-on', s.isActive); },
    onUpdate: (s) => {
      const el = $('.gusti');
      const range = el.offsetHeight - innerHeight;
      const y = scrollY - (el.getBoundingClientRect().top + scrollY);
      const p = clamp(y / range, 0, 0.9999);
      setIdx(s.isActive ? Math.min(N - 1, Math.floor(p * N)) : (s.progress <= 0 ? -1 : N - 1));
    },
    onLeaveBack: () => setIdx(-1),
  });
}

/* ───────────────────────── avvio ───────────────────────── */
async function start() {
  drip.el = $('#drip'); drip.path = $('#dripPath');
  dripSize();
  addEventListener('resize', dripSize);
  buildHud();
  const ldT = $('#ldT'), bar = $('#ldBar');
  const prog = (p) => { ldT.textContent = String(Math.round(20 - p * 32)).replace(/^(\d)/, '+$1'); bar.style.transform = `scaleX(${p})`; };
  if (useGL) {
    try { scene = await buildScene(prog); } catch (e) { console.warn('3D non disponibile', e); document.body.setAttribute('data-no-webgl', ''); scene = null; }
  }
  prog(1);
  await (document.fonts ? document.fonts.ready : Promise.resolve());
  lenis = smoothScroll();
  if (finePointer) addEventListener('pointermove', (e) => { state.ptr.x = (e.clientX / innerWidth) * 2 - 1; state.ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  setIdx(-1);   // le lettere cadono mentre il loader si ritira
  setupScroll();
  if (scene) gsap.ticker.add(scene.frame);
  // la vetrina è a temperatura: il loader si ritira verso l'alto e scopre il banco
  const ld = $('#loader');
  gsap.to(ld, { clipPath: 'inset(0 0 100% 0)', duration: reducedMotion ? 0.01 : 0.9, delay: 0.3, ease: 'power3.inOut', onComplete: () => ld.remove() });
  gsap.from(['.banco__kicker', '.banco__claim', '.banco__foot', '.nav'], { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, delay: reducedMotion ? 0 : 0.9, ease: 'power3.out' });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
start();
