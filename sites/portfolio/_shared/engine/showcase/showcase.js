// Showcase — motore "landing di prodotto a campi piatti" (riferimento: Wild Hop).
// Quattro prodotti 3D puliti su fondi di colore pieno, parola gigante dietro il prodotto,
// tagli diagonali tra un colore e l'altro, schieramento finale, giradischi trascinabile, istantanee per le card.
// Il sito fornisce: i costruttori dei prodotti (Three.js procedurale) e il markup con le classi .sc-*.
import * as THREE from 'three';
import { studioEnvironment } from '../immersive/lighting.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

export { THREE, gsap, ScrollTrigger };
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mobile = window.matchMedia('(max-width: 820px)').matches;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/* ---------------------------------------------------------------- scena di studio */
function makeStudio(canvas, { shadowOpacity = 0.2 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer, {
    top: '#ffffff', horizon: '#e9e7e2', bottom: '#8a8780',
    panels: [
      { pos: [-6, 7, 6], size: [7, 4], color: '#ffffff', intensity: 3.2 },
      { pos: [7, 3, 2], size: [2.5, 7], color: '#ffffff', intensity: 1.8 },
      { pos: [0, 4, -8], size: [12, 2], color: '#ffffff', intensity: 1.4 },
    ],
  }).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d4cc, 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-4.5, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  const sc = key.shadow.camera;
  sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
  key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0005;
  scene.add(key); scene.add(key.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: shadowOpacity }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  return { renderer, scene, camera, floor, key, resize };
}

/** Avvolge un oggetto in un pivot centrato e lo scala a un'altezza nota (target). */
function normalize(obj, target = 2.3) {
  obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const s = target / Math.max(size.y, size.x * 0.82, size.z * 0.82);
  const inner = new THREE.Group();
  inner.add(obj);
  obj.position.sub(center);
  inner.scale.setScalar(s);
  const pivot = new THREE.Group();
  pivot.add(inner);
  pivot.userData.h = size.y * s; // altezza reale a scala 1
  pivot.userData.w = Math.max(size.x, size.z) * s;
  return pivot;
}

/** Metà larghezza / altezza visibile sul piano z=0 per la camera data. */
function halfView(camera, dist) {
  const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  return { hw: hh * camera.aspect, hh };
}

/* ---------------------------------------------------------------- avvio */
export function initShowcase({ products, front = [], spinRing = 3.2 } = {}) {
  const ok = webgl();
  if (!ok) document.documentElement.classList.add('no-webgl');
  pageMotion();
  if (!ok) { chaptersDom(null); return; }

  const built = products.map((p, i) => { const pv = normalize(p.build(THREE)); pv.userData.front = front[i] ?? 0; return pv; });
  const chapters = chaptersDom(built);
  const spin = spinSection(built, spinRing);
  if (spin) spin.snapshots(); // istantanee per le card della gamma
  window.__showcase = { chapters, spin };
}

/* ================================================================ CAPITOLI (pin) */
function chaptersDom(built) {
  const root = $('.sc-chapters');
  if (!root) return null;
  const pin = $('.sc-pin', root);
  const panels = $$('.sc-panel', root);           // 4 prodotti + schieramento
  const infos = $$('.sc-info', root);             // 4 prodotti
  const hero = $('.sc-hero', root);
  const cols = $$('.sc-col', root);
  const lineFront = $('.sc-linefront', root);
  const bar = $('.sc-bar i', root);
  const canvas = $('.sc-gl', root);
  const N = 4;

  // tempi in "unità" (1 unità ≈ un'altezza di schermo di scroll)
  const T0a = 0.45, T0b = 1.35, HOLD = 0.62, TR = 0.62;
  const chStart = (i) => T0b + i * (HOLD + TR);
  const T3a = chStart(3) + HOLD, T3b = T3a + 0.9, U = T3b + 0.7;

  const state = { u: 0 };
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: () => '+=' + Math.round(innerHeight * U * (mobile ? 0.8 : 0.9)),
    pin: pin, scrub: false, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: (self) => { state.target = self.progress * U; },
  });
  state.target = 0;

  const st = built ? makeStudio(canvas) : null;
  if (st) built.forEach((p) => st.scene.add(p));

  const clips = new Map();
  const setClip = (el, v) => {
    if (!el || clips.get(el) === v) return;
    clips.set(el, v);
    if (v === 'hide') { el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible';
    el.style.clipPath = v === 'show' ? 'none' : v;
  };
  const W = () => pin.clientWidth, H = () => pin.clientHeight;
  const cutPoly = (c, side) => { // taglio diagonale: c = posizione 0..1 del taglio, side 'right' = parte entrante
    const w = W(), h = H(), k = 0.14 * w;
    const xt = c * w - k, xb = c * w + k;
    return side === 'right'
      ? `polygon(${xt}px 0px, ${w + 2}px 0px, ${w + 2}px ${h}px, ${xb}px ${h}px)`
      : `polygon(-2px 0px, ${xt}px 0px, ${xb}px ${h}px, -2px ${h}px)`;
  };

  // pose
  const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const camHero = { pos: new THREE.Vector3(0, 9.2, 6.4), look: new THREE.Vector3(0, -0.6, 0.2) };
  const camCh = { pos: new THREE.Vector3(0, 0.9, 12.5), look: new THREE.Vector3(0, 0.15, 0) };
  const v3 = new THREE.Vector3();
  const frontS = (p) => {
    if (!st) return 1;
    const { hw, hh } = halfView(st.camera, camCh.pos.length());
    const byH = (hh * 2 * (mobile ? 0.5 : 0.6)) / p.userData.h;
    const byW = (hw * 2 * (mobile ? 0.6 : 0.3)) / p.userData.w;
    return Math.min(byH, byW);
  };
  const pose = (x, y, z, rx, ry, rz, s) => ({ x, y, z, rx, ry, rz, s });
  const mix = (a, b, t) => pose(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t), lerp(a.rx, b.rx, t), lerp(a.ry, b.ry, t), lerp(a.rz, b.rz, t), lerp(a.s, b.s, t));
  const heroFloor = -0.9;
  const heroPose = (i) => {
    const p = built[i];
    const sp = mobile ? 0.95 : 1.75;
    const s = (mobile ? 0.34 : 0.6) * (2.3 / Math.max(p.userData.h, p.userData.w * 1.1));
    const x = mobile ? ((i % 2) - 0.5) * 1.0 + (Math.floor(i / 2) ? 0.12 : -0.12) : (i - 1.5) * sp;
    const z = mobile ? 0.7 + Math.floor(i / 2) * 1.15 : 1.15 + (i % 2) * 0.35;
    return pose(x, heroFloor + (p.userData.h * s) / 2, z, 0, p.userData.front + 0.35 - i * 0.18, 0, s);
  };
  const centerPose = (i, extraRy = 0) => {
    const p = built[i], s = frontS(p);
    return pose(0, mobile ? -0.15 : -0.2, 0, 0.04, p.userData.front + extraRy, 0, s);
  };
  const linePose = (i) => {
    const p = built[i];
    const { hw } = halfView(st.camera, camCh.pos.length());
    const sp = Math.min(1.9, hw * 2 * 0.235);
    const s = Math.min((sp * 0.8) / p.userData.w, 1.35 / p.userData.h * (mobile ? 0.9 : 1.2));
    const floorY = mobile ? -1.0 : -1.15;
    return pose((i - 1.5) * sp, floorY + (p.userData.h * s) / 2, 0, 0, p.userData.front + 0.25, 0, s);
  };
  const off = (i, dir, ry = 0) => {
    const c = centerPose(i);
    const { hw } = halfView(st.camera, camCh.pos.length());
    return pose(dir * (hw + 2.2), c.y, 0, 0, c.ry + ry, dir * -0.1, c.s);
  };
  const below = (i) => { const l = linePose(i); return pose(l.x, l.y - 7, 0, 0.3, l.ry - 1.2, 0, l.s); };

  function applyPose(p, q) {
    p.position.set(q.x, q.y, q.z);
    p.rotation.set(q.rx, q.ry, q.rz);
    p.scale.setScalar(q.s);
    p.visible = q.s > 0.001 && Math.abs(q.y) < 9;
  }

  let time = 0;
  function frame(dt) {
    state.u += (state.target - state.u) * (reduced ? 1 : 1 - Math.exp(-dt * 9));
    const u = state.u;
    if (bar) bar.style.transform = `scaleX(${(u / U).toFixed(4)})`;
    const idle = reduced ? 0 : Math.sin(time * 0.6) * 0.06;

    let floorY = heroFloor, camT = 1, dom = -1;
    const poses = [];
    // ---- hero → capitolo 1
    if (u < T0b) {
      const t = smooth(seg(u, T0a, T0b));
      camT = t;
      if (hero) { hero.style.opacity = String(1 - seg(u, T0a, T0a + 0.4)); hero.style.transform = `translateY(${-60 * t}px)`; hero.style.visibility = t > 0.99 ? 'hidden' : 'visible'; }
      if (built) {
        for (let i = 0; i < N; i++) {
          if (i === 0) poses.push(mix(heroPose(0), centerPose(0, (1 - t) * -0.8), t));
          else {
            const ti = easeIn(seg(u, T0a + i * 0.05, T0b - 0.15 + i * 0.05));
            const hp = heroPose(i);
            poses.push(mix(hp, pose(hp.x * 2.4, hp.y - 7.5, hp.z, 1.2, hp.ry + 2, i % 2 ? 0.6 : -0.6, hp.s), ti));
          }
        }
        const c = centerPose(0);
        floorY = lerp(heroFloor, c.y - (built[0].userData.h * c.s) / 2, t);
      }
      // cerchio che si apre dal prodotto 1
      let cx = W() * 0.4, cy = H() * 0.6;
      if (st && built) { v3.copy(built[0].position).project(st.camera); cx = (v3.x * 0.5 + 0.5) * W(); cy = (-v3.y * 0.5 + 0.5) * H(); }
      if (t > 0.6) dom = 0;
      const r = smooth(seg(u, T0a + 0.1, T0b - 0.05)) * Math.hypot(W(), H()) * 1.05;
      const circ = r < 1 ? 'hide' : `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
      panels.forEach((p, i) => setClip(p, i === 0 ? circ : 'hide'));
      infos.forEach((p, i) => setClip(p, i === 0 ? circ : 'hide'));
      cols.forEach((c) => (c.style.clipPath = 'inset(100% 0 0 0)'));
      if (lineFront) lineFront.style.opacity = '0';
    } else if (u < T3a) {
      // ---- capitoli e tagli diagonali
      if (hero) hero.style.visibility = 'hidden';
      let k = Math.min(N - 1, Math.floor((u - T0b) / (HOLD + TR)));
      const local = u - chStart(k);
      const inTr = k < N - 1 && local > HOLD;
      const t = inTr ? smooth(seg(local, HOLD, HOLD + TR)) : 0;
      const holdP = seg(local, 0, HOLD);
      if (built) {
        for (let i = 0; i < N; i++) {
          if (i === k) poses.push(inTr ? mix(centerPose(k, 0.5 + idle), off(k, -1, 1.4), easeIn(t)) : centerPose(k, (holdP - 0.5) * 0.9 + idle));
          else if (i === k + 1 && inTr) poses.push(mix(off(i, 1, -1.4), centerPose(i, -0.45), easeOut(t)));
          else poses.push(pose(0, -20, 0, 0, 0, 0, 0));
        }
        const cur = centerPose(k);
        floorY = cur.y - (built[k].userData.h * cur.s) / 2;
        if (inTr) { const nx = centerPose(k + 1); floorY = lerp(floorY, nx.y - (built[k + 1].userData.h * nx.s) / 2, t); }
      }
      dom = t > 0.5 ? k + 1 : k;
      const c = lerp(1.2, -0.2, t);
      panels.forEach((p, i) => setClip(p, i === k ? 'show' : i === k + 1 && inTr ? cutPoly(c, 'right') : 'hide'));
      infos.forEach((p, i) => setClip(p, i === k ? (inTr ? cutPoly(c, 'left') : 'show') : i === k + 1 && inTr ? cutPoly(c, 'right') : 'hide'));
      cols.forEach((cl) => (cl.style.clipPath = 'inset(100% 0 0 0)'));
      if (lineFront) lineFront.style.opacity = '0';
    } else {
      // ---- capitolo 4 → schieramento
      if (hero) hero.style.visibility = 'hidden';
      const t = smooth(seg(u, T3a, T3b));
      dom = t > 0.5 ? N : N - 1;
      if (built) {
        for (let i = 0; i < N; i++) {
          if (i === N - 1) poses.push(mix(centerPose(i, 0.45 + idle), linePose(i), t));
          else poses.push(mix(below(i), linePose(i), easeOut(seg(u, T3a + 0.15 + i * 0.08, T3b - 0.1 + i * 0.06))));
        }
        const lp = linePose(0);
        const cur = centerPose(N - 1);
        floorY = lerp(cur.y - (built[N - 1].userData.h * cur.s) / 2, lp.y - (built[0].userData.h * lp.s) / 2, t);
      }
      panels.forEach((p, i) => setClip(p, i === N - 1 || i === N ? 'show' : 'hide'));
      infos.forEach((p, i) => { setClip(p, i === N - 1 ? 'show' : 'hide'); if (i === N - 1) p.style.opacity = String(1 - seg(u, T3a, T3a + 0.35)); });
      cols.forEach((cl, i) => { const ci = easeOut(seg(u, T3a + i * 0.09, T3a + 0.55 + i * 0.09)); cl.style.clipPath = `inset(${((1 - ci) * 100).toFixed(2)}% 0 0 0)`; });
      if (lineFront) lineFront.style.opacity = String(seg(u, T3b - 0.25, T3b + 0.1));
    }
    if (u < T3a) infos.forEach((p) => (p.style.opacity = '1'));
    const dark = dom >= 0 && panels[dom] && panels[dom].hasAttribute('data-dark-panel');
    if (dark !== state.dark) { state.dark = dark; document.body.classList.toggle('nav-dark-pin', dark); }

    if (!st) return;
    poses.forEach((q, i) => applyPose(built[i], q));
    cam.pos.copy(camHero.pos).lerp(camCh.pos, camT);
    cam.look.copy(camHero.look).lerp(camCh.look, camT);
    st.camera.position.copy(cam.pos);
    st.camera.lookAt(cam.look);
    st.floor.position.y = floorY;
  }

  let visible = true;
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (s) => { visible = s.isActive; } });
  gsap.ticker.add((t, dms) => {
    const dt = Math.min(0.05, (dms || 16) / 1000);
    time += dt;
    if (!visible) return;
    frame(dt);
    if (st) st.renderer.render(st.scene, st.camera);
  });
  addEventListener('resize', () => { if (st) st.resize(); clips.clear(); });
  frame(0.016);
  return { state, U };
}

/* ================================================================ GIRADISCHI */
function spinSection(built, R) {
  const root = $('.sc-spin');
  if (!root) return null;
  const canvas = $('.sc-spin-gl', root);
  const st = makeStudio(canvas, { shadowOpacity: 0.22 });
  const N = built.length;
  const items = built.map((p) => { const c = p.clone(true); c.userData = { ...p.userData }; st.scene.add(c); return c; });
  const words = $$('.sc-spin-word', root);
  const infos = $$('.sc-spin-info', root);
  const colors = infos.map((el) => el.dataset.c);
  const step = (Math.PI * 2) / N;
  const s = { a: 0, v: 0, target: 0, drag: false };
  let frontIdx = -1, visible = false, underNav = false, time = 0;

  st.camera.fov = 24; st.camera.updateProjectionMatrix();
  const camPos = new THREE.Vector3(0, 3.2, 11.5), look = new THREE.Vector3(0, 0.1, 0);

  function setFront(i) {
    if (i === frontIdx) return;
    const prev = frontIdx; frontIdx = i;
    root.style.setProperty('--c', colors[i]);
    root.dataset.front = String(i);
    const dark = infos[i].hasAttribute('data-dark-panel');
    root.classList.toggle('is-dark', dark);
    if (underNav) document.body.classList.toggle('nav-dark-pin', dark);
    words.forEach((w, j) => w.classList.toggle('is-on', j === i));
    infos.forEach((w, j) => w.classList.toggle('is-on', j === i));
    if (prev >= 0 && !reduced) {
      gsap.fromTo(words[i], { yPercent: 24, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });
      gsap.fromTo(infos[i], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
    }
  }
  const go = (d) => { s.target = Math.round(s.target / step) * step - d * step; };
  $('[data-spin-prev]', root)?.addEventListener('click', () => go(-1));
  $('[data-spin-next]', root)?.addEventListener('click', () => go(1));
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });

  // trascinamento orizzontale (mouse e touch)
  let lx = 0, moved = 0;
  canvas.addEventListener('pointerdown', (e) => { s.drag = true; lx = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!s.drag) return;
    const dx = e.clientX - lx; lx = e.clientX; moved += Math.abs(dx);
    s.target += dx * 0.006;
  });
  const end = () => { if (!s.drag) return; s.drag = false; s.target = Math.round(s.target / step) * step; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('click', () => { if (moved < 4) go(1); });

  function layout(t) {
    const { hw, hh } = halfView(st.camera, camPos.length());
    const r = Math.min(R, hw * (mobile ? 0.62 : 0.56));
    items.forEach((p, i) => {
      const a = s.a + i * step;
      const sc = Math.min((hh * 2 * (mobile ? 0.36 : 0.44)) / p.userData.h, (hw * 2 * (mobile ? 0.34 : 0.17)) / p.userData.w);
      const x = Math.sin(a) * r, z = Math.cos(a) * r * 0.9 - r * 0.35;
      const floorY = -hh * (mobile ? 0.3 : 0.5);
      p.position.set(x, floorY + (p.userData.h * sc) / 2 + (reduced ? 0 : Math.sin(t * 1.1 + i) * 0.02), z);
      p.rotation.set(0, p.userData.front - a * 0.35 + Math.sin(t * 0.5 + i) * (reduced ? 0 : 0.05), 0);
      p.scale.setScalar(sc);
      st.floor.position.y = floorY;
    });
    // indice frontale = elemento con z massima
    let best = 0, bz = -1e9;
    items.forEach((p, i) => { if (p.position.z > bz) { bz = p.position.z; best = i; } });
    setFront(best);
  }

  time = 0;
  ScrollTrigger.create({ trigger: root, start: 'top 40px', end: 'bottom 40px', onToggle: (x) => {
    underNav = x.isActive;
    document.body.classList.toggle('nav-dark-pin', x.isActive && root.classList.contains('is-dark'));
  } });
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (x) => { visible = x.isActive; } });
  gsap.ticker.add((t, dms) => {
    const dt = Math.min(0.05, (dms || 16) / 1000);
    time += dt;
    if (!visible) return;
    s.a += (s.target - s.a) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
    st.camera.position.copy(camPos); st.camera.lookAt(look);
    layout(time);
    st.renderer.render(st.scene, st.camera);
  });
  addEventListener('resize', () => st.resize());
  layout(0);

  return {
    go,
    /** Istantanee PNG di ogni prodotto, da sole, per le immagini <img data-snap="i">. */
    snapshots() {
      const imgs = $$('img[data-snap]');
      if (!imgs.length) return;
      const w = 520, h = 680;
      const prevSize = new THREE.Vector2(); st.renderer.getSize(prevSize);
      const prevAspect = st.camera.aspect;
      st.renderer.setSize(w, h, false);
      st.camera.aspect = w / h; st.camera.updateProjectionMatrix();
      const cam = st.camera;
      cam.position.set(0, 1.4, 11); cam.lookAt(0, 0.1, 0);
      const { hh } = halfView(cam, 11);
      items.forEach((p) => (p.visible = false));
      imgs.forEach((img) => {
        const i = +img.dataset.snap;
        const p = items[i]; if (!p) return;
        p.visible = true;
        const sc = (hh * 2 * 0.8) / Math.max(p.userData.h, p.userData.w * 1.25);
        p.scale.setScalar(sc);
        const floorY = -(p.userData.h * sc) / 2 - 0.05;
        p.position.set(0, floorY + (p.userData.h * sc) / 2, 0);
        p.rotation.set(0, p.userData.front + 0.35, 0);
        st.floor.position.y = floorY;
        st.renderer.render(st.scene, cam);
        img.src = st.renderer.domElement.toDataURL('image/png');
        img.classList.add('is-ready');
        p.visible = false;
      });
      items.forEach((p) => (p.visible = true));
      st.renderer.setSize(prevSize.x, prevSize.y, false);
      st.camera.aspect = prevAspect; st.camera.updateProjectionMatrix();
      st.resize();
      layout(0);
    },
  };
}

/* ================================================================ MOVIMENTO DELLA PAGINA (DOM) */
function pageMotion() {
  // parole giganti: il numero di lettere serve al CSS per farle stare nella larghezza
  $$('.sc-word, .sc-spin-word').forEach((el) => el.style.setProperty('--n', String(el.textContent.trim().length)));

  // scroll fluido
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = $(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { duration: 1.4 }); else t.scrollIntoView();
  }));

  // nav: inverte i colori sopra le sezioni scure
  $$('[data-dark]').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 40px', end: 'bottom 40px', toggleClass: { targets: document.body, className: 'nav-dark' } }));

  // modulo dimostrativo
  $$('[data-demo-form]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); const ok = $('.sc-form__ok', f); if (ok) ok.hidden = false; }));

  // titoli: righe che salgono
  $$('[data-lines]').forEach((el) => {
    const lines = $$('.ln > span', el);
    if (reduced || !lines.length) return;
    gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // dichiarazione: le parole passano da grigio a inchiostro con lo scroll
  $$('[data-fill]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.textContent = '';
    const spans = words.map((w) => { const s = document.createElement('span'); s.className = 'fw'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; el.append(s, ' '); return s; });
    if (reduced) { spans.forEach((s) => s.classList.add('on')); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 75%', end: 'bottom 45%', onUpdate: (self) => {
      const n = Math.round(self.progress * spans.length);
      spans.forEach((s, i) => s.classList.toggle('on', i < n));
    } });
  });

  // numeri che contano
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    if (reduced) return;
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { el.textContent = String(Math.round(o.v)).padStart(el.dataset.pad ? +el.dataset.pad : 1, '0'); } });
  });

  // gamma: fisarmonica
  $$('.sc-range__list').forEach((list) => {
    const items = $$('.sc-card', list);
    const open = (it) => items.forEach((x) => { const on = x === it; x.classList.toggle('is-open', on); $('.sc-card__btn', x)?.setAttribute('aria-expanded', String(on)); });
    items.forEach((it) => {
      $('.sc-card__btn', it)?.addEventListener('click', () => open(it));
      if (!mobile) it.addEventListener('mouseenter', () => open(it));
    });
  });

  // processo: barre che entrano con il taglio diagonale
  $$('.sc-step').forEach((el) => {
    if (reduced) return;
    gsap.fromTo(el, { clipPath: 'polygon(0 0, 0% 0, -12% 100%, 0 100%)' }, { clipPath: 'polygon(0 0, 112% 0, 100% 100%, 0 100%)', duration: 1.1, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // strisce in marquee che reagiscono alla velocità dello scroll
  const rows = $$('.sc-marquee__row');
  if (rows.length && !reduced) {
    const tws = rows.map((r, i) => gsap.fromTo(r, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, ease: 'none', duration: 22, repeat: -1 }));
    ScrollTrigger.create({ trigger: '.sc-marquee', start: 'top bottom', end: 'bottom top', onUpdate: (self) => {
      const v = Math.min(5, Math.abs(self.getVelocity()) / 400);
      tws.forEach((t) => gsap.to(t, { timeScale: (1 + v) * (self.direction < 0 ? -1 : 1), duration: 0.3, overwrite: true }));
    } });
  }

  // parola gigante del footer
  $$('.sc-foot__mark').forEach((el) => {
    if (reduced) return;
    gsap.fromTo(el, { yPercent: 40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });
}
