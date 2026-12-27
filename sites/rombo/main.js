// ROMBO — regia della ripresa unica. Un solo canvas, una sola scena: la moto arriva in pezzi (il caricamento vero),
// si monta allo scroll, si vernicia col puntatore o col dito, corre su strada e in galleria, poi sulla pedana
// diventa scooter, café racer o scrambler. La camera non taglia mai: ogni sezione è una posa, fra due pose si fonde.
import { gsap, ScrollTrigger, smoothScroll, isMobile, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { THREE, V, QUALITY, TAU, loadGlyphs, paintMaterial } from './geo.js';

const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ───────── senza WebGL: pagina piatta completa ───────── */
function hasWebGL() {
  if (/[?&]nowebgl\b/.test(location.search)) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
if (!hasWebGL()) {
  document.body.classList.add('no-webgl');
  document.body.dataset.noWebgl = '';
  $('#gl')?.remove();
  root.classList.remove('is-loading');
  root.classList.add('is-ready');
  $('#gaugeVal').textContent = '07';
  $('#gaugeLab').textContent = 'pezzi, solo su disegno';
  smoothScroll();
  ScrollTrigger.create({ trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { $('#progress').style.transform = `scaleX(${s.progress})`; } });
} else {
  start();
}

async function start() {
  QUALITY.lite = isMobile;
  const [{ Vehicle, STEPS, stepAnchors }, { createStage, createRoad, createTunnel, createTurntable, createNumerals, createPaintVolume }] =
    await Promise.all([import('./moto.js'), import('./scene.js')]);

  const lenis = smoothScroll();
  lenis?.stop();
  // trigger della pagina: subito, anche durante il caricamento
  const navA = $$('.nav__links a'), progEl = $('#progress');
  ScrollTrigger.create({ trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { progEl.style.transform = `scaleX(${s.progress.toFixed(4)})`; } });
  ['montaggio', 'cabina', 'strada', 'gamma'].forEach((id, i) => ScrollTrigger.create({ trigger: '#' + id, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => navA[i].classList.toggle('is-on', s.isActive) }));
  scrollTo(0, 0);

  const canvas = $('#gl');
  const st = createStage(canvas, { mobile: isMobile });
  const { scene, camera } = st;
  st.key.position.set(2.2, 5, 3.2); st.key.target.position.set(0, 0.5, 0);
  st.rim.position.set(-3, 2.2, -3);
  st.contact.scale.set(2.1, 0.7, 1);

  /* ───────── mezzo principale: Strale, café racer in fondo grigio ───────── */
  const glyphs = loadGlyphs('fonts/glifi.json');
  const paint = paintMaterial(0xb0231a);
  const PU = paint.userData.U;
  const empty = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); empty.needsUpdate = true;
  PU.uVol.value = empty; PU.uUseVol.value = 1;
  const bike = new Vehicle('strale', paint);
  bike.morph = 1;
  st.contact.visible = false;
  scene.add(bike.root);

  /* ───────── luce del fanale e scie ───────── */
  const spot = new THREE.SpotLight(0xfff0d4, 0, 26, 0.42, 0.6, 1.3);
  const spotT = new THREE.Object3D();
  bike.body.add(spot, spotT);
  spot.target = spotT;

  /* ───────── strada, galleria, pedana ───────── */
  const road = createRoad();
  road.mesh.position.y = -0.002;
  road.group.visible = false;
  scene.add(road.group);
  const tun = createTunnel();
  tun.group.visible = false;
  scene.add(tun.group);
  bike.body.add(tun.trail, tun.head);
  tun.trail.visible = tun.head.visible = false;
  const tt = createTurntable();
  tt.group.visible = false;
  scene.add(tt.group);

  /* ───────── etichette a filo dell'esploso ───────── */
  const NAMES = ['Telaio', 'Motore', 'Forcella', 'Ruote', 'Serbatoio', 'Sella', 'Fanale'];
  const tagsEl = $('#tags'), wires = $('#wires');
  const tags = NAMES.map((n, i) => {
    const el = document.createElement('span');
    el.className = 'tag';
    el.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b>${n}`;
    el.style.opacity = 0;
    tagsEl.appendChild(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', 3);
    wires.append(line, dot);
    return { el, line, dot, w: 0, h: 0, born: 0 };
  });

  /* ───────── contatore ───────── */
  const gVal = $('#gaugeVal'), gLab = $('#gaugeLab');
  let gv = '', gl = '';
  const gauge = (v, l) => { if (v !== gv) { gVal.innerHTML = v; gv = v; } if (l !== gl) { gLab.textContent = l; gl = l; } };

  /* ───────── caricamento: i pezzi arrivano dal vuoto mentre si costruiscono ───────── */
  const camHero = poseHero();
  applyCam(camHero);
  let loading = true, arrived = 0, totalGuess = 30;
  gauge('00', 'pezzi in arrivo');
  const loadTick = () => renderLoading();
  gsap.ticker.add(loadTick);
  await glyphs;
  await bike.buildAsync((mt) => {
    mt.arrive = 0;
    arrived++;
    gsap.to(mt, { arrive: 1, duration: reducedMotion ? 0.01 : 1.25, ease: 'none', onComplete: () => { gsap.to(tags[mt.step], { born: 1, duration: 0.6 }); } });
    gauge(String(arrived).padStart(2, '0'), 'pezzi in arrivo');
    bike.setMount(mt, 0, { bob: 0 });
  });
  totalGuess = bike.mounts.length;
  // volume della vernice e campioni di copertura: si calcolano a mezzo montato, poi si torna all'esploso
  const saved = bike.mounts.map((m) => m.arrive);
  bike.mounts.forEach((m) => { m.arrive = 1; });
  bike.setAll(1);
  bike.root.updateMatrixWorld(true);
  const vol = createPaintVolume(bike, { mobile: isMobile });
  const samples = coverageSamples();
  bike.mounts.forEach((m, i) => { m.arrive = saved[i]; });
  bike.setAll(0);
  const anchors = STEPS.map((_, i) => { const m = bike.mounts.find((o) => o.step === i); return m ? m.center.clone().add(m.off) : V(); });

  // numeri 3D degli stalli
  const numMat = new THREE.MeshPhysicalMaterial({ color: 0xc92f12, roughness: 0.38, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.45 });
  const nums = createNumerals(numMat);
  nums.items.forEach((h) => { h.children[0].position.z = -0.18; });
  scene.add(nums.group);

  // compila tutto prima di mostrare la pagina
  const S = bike.spec;
  spot.position.copy(S.light);
  spotT.position.copy(S.light).add(V(6, -0.7, 0));
  try { await st.renderer.compileAsync(scene, camera); } catch { /* compilazione al primo render */ }
  await new Promise((r) => setTimeout(r, reducedMotion ? 0 : 900));
  loading = false;
  st.contact.visible = true;
  gsap.ticker.remove(loadTick);
  root.classList.remove('is-loading');
  root.classList.add('is-ready');
  lenis?.start();
  $$('.hero__title .ln').forEach((el) => { el.innerHTML = `<span>${el.textContent}</span>`; });
  if (!reducedMotion) {
    gsap.from('.hero__title .ln > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.09 });
    gsap.from('.hero__copy .kicker, .hero__lead, .hero__cue', { autoAlpha: 0, y: 18, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.25 });
  }

  /* ───────── altri due mezzi: si costruiscono a pezzi dopo il caricamento ───────── */
  const fleet = { strale: bike };
  const extra = [['brezza', 0x8ec5d6], ['sterro', 0x4d5a2c]];
  (async () => {
    for (const [type, col] of extra) {
      await new Promise((r) => setTimeout(r, 400));
      const v = new Vehicle(type, paintMaterial(col));
      v.paint.userData.U.uFlake.value = type === 'sterro' ? 0.15 : 0.3;
      v.morph = 0;
      v.root.visible = false;
      await v.buildAsync();
      v.setAll(0, { scatter: 1.8, scale: true });
      scene.add(v.root);
      fleet[type] = v;
    }
  })();

  /* ───────── sezioni: misure ───────── */
  const secs = {};
  const measure = () => {
    st.resize();
    for (const id of ['hero', 'montaggio', 'cabina', 'strada', 'gamma', 'fine']) {
      const el = document.getElementById(id);
      const r = el.getBoundingClientRect();
      secs[id] = { top: r.top + scrollY, h: el.offsetHeight };
    }
    need = true;
  };
  const VH = () => innerHeight;
  const enter = (s, y) => span(y, s.top - VH(), s.top);
  const prog = (s, y) => span(y, s.top, s.top + s.h - VH());
  let need = true;
  addEventListener('resize', () => { measure(); ScrollTrigger.refresh(); });
  addEventListener('scroll', () => { need = true; }, { passive: true });
  measure();

  /* ───────── pose della camera ───────── */
  function poseHero() { return { tx: 0, ty: 0.62, tz: 0, az: 0.62, el: 0.2, dist: 7.4, fov: 28, sx: 0.2, sy: 0.0, roll: 0, msy: -0.25, mdk: 1.3 }; }
  const poseMont = (p) => ({ tx: 0, ty: 0.56, tz: 0, az: lerp(0.8, 0.28, p), el: lerp(0.24, 0.12, p), dist: lerp(6.6, 4.7, ease(Math.min(1, p * 1.6))), fov: 28, sx: 0.17, sy: 0.03, roll: 0, msy: -0.2, mdk: 1.12 });
  const poseCab = (p) => ({ tx: 0.02, ty: 0.68, tz: 0, az: lerp(0.5, -0.5, p), el: lerp(0.34, 0.22, p), dist: 3.9, fov: 28, sx: 0.15, sy: 0.02, roll: 0, msy: -0.28, mdk: 1.3 });
  const poseRoad = (p, lean) => {
    // di lato in rettilineo e in curva, poi la camera gira dietro al mezzo e lo segue dentro la galleria
    const side = { tx: 0.1, ty: 0.5, tz: 0, az: lerp(0.2, 0.04, span(p, 0, 0.5)), el: 0.07, dist: 5.8, fov: 30, sx: 0.2, sy: 0.08, roll: -lean * 0.12, msy: -0.15, mdk: 1 };
    const chase = { tx: 0.9, ty: 0.72, tz: 0, az: lerp(-0.95, -1.12, span(p, 0.6, 1)), el: 0.13, dist: 4.6, fov: 34, sx: 0.2, sy: 0.12, roll: 0, msy: -0.12, mdk: 0.9 };
    return mix(side, chase, ease(span(p, 0.48, 0.6)));
  };
  const poseGam = (p) => ({ tx: 0, ty: 0.52, tz: 0, az: lerp(0.5, 0.3, p), el: lerp(0.26, 0.16, p), dist: 5.3, fov: 28, sx: 0.17, sy: 0.04, roll: 0, msy: -0.2, mdk: 1.05 });
  const poseEnd = (p) => ({ tx: 0, ty: 0.3, tz: 0, az: lerp(0.3, 0.9, p), el: lerp(0.3, 0.95, p), dist: lerp(6.4, 8.2, p), fov: 28, sx: -0.24, sy: -0.02, roll: 0, msy: -0.29, mdk: 1.3 });
  const KEYS = ['tx', 'ty', 'tz', 'az', 'el', 'dist', 'fov', 'sx', 'sy', 'roll', 'msy', 'mdk'];
  const mix = (a, b, t) => { if (t <= 0) return a; const o = {}; for (const k of KEYS) o[k] = lerp(a[k], b[k], t); return o; };
  function applyCam(p) {
    if (isMobile || st.W / st.H < 0.86) {
      const asp = st.W / st.H;
      p = { ...p, sx: 0, sy: p.msy, fov: 32, dist: p.dist * p.mdk * (0.78 / Math.max(0.4, asp)) * 0.9 };
    }
    st.cam(p);
  }

  /* ───────── colori della pagina per sezione ───────── */
  const C = (h) => new THREE.Color(h);
  const BG = { paper: C('#ece6da'), cream: C('#f1ece2'), booth: C('#c9d2cb'), day: C('#e9b44c'), night: C('#0e1015'), garage: C('#1d2b5c') };
  const bg = new THREE.Color(), tmpC = new THREE.Color();
  let lastBg = '';

  /* ───────── vernice: aerografo ───────── */
  let tint = '#b0231a';
  const pad = $('#pad'), modeBtn = $('#paintMode');
  const ptr = { x: 0, y: 0, px: 0, py: 0, on: false, moved: false };
  const invBody = new THREE.Matrix4();
  const ray = new THREE.Raycaster();
  let coverage = 0, covTick = 0, waved = false, cabActive = false;
  const onMove = (e) => {
    if (!cabActive) return;
    if (e.pointerType !== 'mouse' && !pad.classList.contains('is-on')) return;
    if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('.cab__panel, .nav')) { ptr.on = false; return; }
    if (!ptr.on) { ptr.px = e.clientX; ptr.py = e.clientY; }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; ptr.moved = true; need = true;
  };
  addEventListener('pointermove', onMove, { passive: true });
  pad.addEventListener('pointerdown', (e) => { onMove(e); pad.setPointerCapture?.(e.pointerId); });
  pad.addEventListener('pointerup', () => { ptr.on = false; });
  pad.addEventListener('pointercancel', () => { ptr.on = false; });
  document.addEventListener('mouseleave', () => { ptr.on = false; });
  modeBtn.addEventListener('click', () => {
    const on = !pad.classList.contains('is-on');
    pad.classList.toggle('is-on', on);
    modeBtn.setAttribute('aria-pressed', on);
    modeBtn.textContent = on ? 'Fine, scorri' : 'Dipingi';
  });
  $$('.sw').forEach((b) => b.addEventListener('click', () => {
    $$('.sw').forEach((o) => o.setAttribute('aria-checked', o === b));
    tint = b.dataset.col;
    mistMat.uniforms.uCol.value.set(tint);
  }));
  // tastiera nel gruppo di tinte e di modelli: frecce
  for (const sel of ['.swatches', '.models']) {
    $(sel).addEventListener('keydown', (e) => {
      if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return;
      const items = [...e.currentTarget.querySelectorAll('[role=radio]')];
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      const n = items[(i + (/Right|Down/.test(e.key) ? 1 : items.length - 1)) % items.length];
      n.focus(); n.click(); e.preventDefault();
    });
  }
  function paintWave(color, dur = 1.6) {
    PU.uWaveCol.value.set(color);
    gsap.killTweensOf(PU.uWave);
    gsap.fromTo(PU.uWave, { value: -0.08 }, {
      value: 1.12, duration: reducedMotion ? 0.01 : dur, ease: 'power2.inOut', onUpdate: () => { need = true; },
      onComplete: () => { vol.fill(color); PU.uWave.value = -1; coverage = 1; need = true; },
    });
  }
  $('#paintAll').addEventListener('click', () => { waved = true; paintWave(tint); });
  $('#paintClear').addEventListener('click', () => { gsap.killTweensOf(PU.uWave); PU.uWave.value = -1; vol.clear(); coverage = 0; need = true; });

  // nebulizzato: puntini additivi attorno all'ugello
  const MN = 160;
  const mistGeo = new THREE.BufferGeometry();
  const mPos = new Float32Array(MN * 3), mLife = new Float32Array(MN), mVel = new Float32Array(MN * 3);
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  mistGeo.setAttribute('aLife', new THREE.BufferAttribute(mLife, 1));
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCol: { value: new THREE.Color(tint) }, uPx: { value: st.renderer.getPixelRatio() } },
    vertexShader: 'attribute float aLife; varying float vL; uniform float uPx; void main(){ vL = aLife; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = (2.0 + 5.0 * (1.0 - aLife)) * uPx * (3.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uCol; varying float vL; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)) * vL * 0.55; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }',
  });
  const mist = new THREE.Points(mistGeo, mistMat);
  mist.frustumCulled = false;
  scene.add(mist);
  let mHead = 0, mistAlive = 0;
  const emitMist = (p, n, cnt) => {
    for (let k = 0; k < cnt; k++) {
      const i = mHead; mHead = (mHead + 1) % MN;
      mPos[i * 3] = p.x + (Math.random() - 0.5) * 0.03; mPos[i * 3 + 1] = p.y + (Math.random() - 0.5) * 0.03; mPos[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.03;
      mVel[i * 3] = n.x * 0.3 + (Math.random() - 0.5) * 0.25; mVel[i * 3 + 1] = n.y * 0.3 + (Math.random() - 0.5) * 0.25; mVel[i * 3 + 2] = n.z * 0.3 + (Math.random() - 0.5) * 0.25;
      mLife[i] = 1;
    }
    mistAlive = 1;
  };
  const stepMist = (dt) => {
    let any = false;
    for (let i = 0; i < MN; i++) {
      if (mLife[i] <= 0) continue;
      mLife[i] = Math.max(0, mLife[i] - dt * 2.2);
      mPos[i * 3] += mVel[i * 3] * dt; mPos[i * 3 + 1] += mVel[i * 3 + 1] * dt; mPos[i * 3 + 2] += mVel[i * 3 + 2] * dt;
      any = true;
    }
    mistGeo.attributes.position.needsUpdate = true; mistGeo.attributes.aLife.needsUpdate = true;
    mistAlive = any ? 1 : 0;
    return any;
  };

  // colature: scendono lungo la superficie finché trovano carrozzeria
  const drips = [];
  const down = V(0, -1, 0), _o = V(), _d = V(), _lp = V();
  const stepDrips = () => {
    for (let k = drips.length - 1; k >= 0; k--) {
      const d = drips[k];
      _o.copy(d.p).addScaledVector(down, 0.007).addScaledVector(d.n, 0.03);
      _d.copy(d.n).negate();
      ray.set(_o, _d); ray.far = 0.07;
      const h = ray.intersectObjects(bike.paintMeshes, false)[0];
      d.life--;
      if (!h || d.life <= 0) { drips.splice(k, 1); continue; }
      d.p.copy(h.point);
      d.n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
      _lp.copy(d.p).applyMatrix4(invBody);
      vol.spray(_lp, 0.006, 0.9, d.col);
    }
  };

  function sprayAt(x, y, strength) {
    const h = st.pick(x, y, bike.paintMeshes);
    if (!h) return;
    _lp.copy(h.point).applyMatrix4(invBody);
    const full = vol.spray(_lp, isMobile ? 0.05 : 0.042, strength, tint);
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    emitMist(h.point.clone().addScaledVector(n, 0.02), n, 3);
    if (full && drips.length < 14 && Math.random() < 0.12 && n.y < 0.5) drips.push({ p: h.point.clone(), n, life: 8 + Math.floor(Math.random() * 14), col: tint });
  }
  function coverageSamples() {
    const out = [];
    const inv = bike.body.matrixWorld.clone().invert();
    const tot = bike.paintMeshes.reduce((a, m) => a + m.geometry.attributes.position.count, 0);
    for (const m of bike.paintMeshes) {
      const pos = m.geometry.attributes.position, n = Math.max(4, Math.round((pos.count / tot) * 700));
      for (let i = 0; i < n; i++) {
        const v = V().fromBufferAttribute(pos, Math.floor(Math.random() * pos.count)).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
        out.push(v);
      }
    }
    return out;
  }
  function measureCoverage() {
    const { data, NX, NY, NZ, min, size } = vol;
    let c = 0;
    for (const p of samples) {
      const x = clamp(Math.floor(((p.x - min.x) / size.x) * NX), 0, NX - 1), y = clamp(Math.floor(((p.y - min.y) / size.y) * NY), 0, NY - 1), z = clamp(Math.floor(((p.z - min.z) / size.z) * NZ), 0, NZ - 1);
      if (data[((z * NY + y) * NX + x) * 4 + 3] > 120) c++;
    }
    return c / samples.length;
  }

  /* ───────── gamma: pedana, trascinamento, trasformazione ───────── */
  const drag = $('#drag');
  let dragA = 0, dragV = 0, dragging = false, lastX = 0, lastT = 0, current = 'strale', morphing = false;
  drag.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastT = performance.now(); dragV = 0; if (e.pointerType === 'mouse') drag.setPointerCapture(e.pointerId); });
  drag.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    dragA += dx * 0.008; dragV = (dx * 0.008) / Math.max(8, now - lastT) * 16;
    lastX = e.clientX; lastT = now; need = true;
  });
  const endDrag = () => { dragging = false; };
  drag.addEventListener('pointerup', endDrag); drag.addEventListener('pointercancel', endDrag);
  const modelBtns = $$('.model');
  function choose(type) {
    if (type === current || morphing || !fleet[type]) return false;
    const from = fleet[current], to = fleet[type];
    morphing = true;
    modelBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.model === type));
    const tl = gsap.timeline({ onUpdate: () => { need = true; }, onComplete: () => { morphing = false; from.root.visible = false; } });
    to.root.visible = true;
    to.morph = 0;
    tl.to(from, { morph: 0, duration: reducedMotion ? 0.01 : 0.75, ease: 'power2.in' });
    tl.to(to, { morph: 1, duration: reducedMotion ? 0.01 : 1.1, ease: 'none' }, reducedMotion ? 0 : 0.45);
    current = type;
    return true;
  }
  modelBtns.forEach((b) => b.addEventListener('click', () => { if (!fleet[b.dataset.model]) return; choose(b.dataset.model); }));

  /* ───────── testi a scorrimento ───────── */
  const stepsEl = $$('#steps .step'), railEl = $$('#rail li'), capsEl = $$('#caps li');
  const fadeEl = (el, o) => { const v = o.toFixed(3); if (el._o !== v) { el._o = v; el.style.opacity = v; el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; el.style.transform = `translateY(${((1 - o) * 14).toFixed(1)}px)`; } };

  /* ───────── ciclo ───────── */
  const camP = {};
  const tagPt = {}, ctrPt = {};
  let tPrev = performance.now(), offPrev = 0, speed = 0, leanS = 0, nightS = 0;
  const worldTmp = V();

  gsap.ticker.add(tick);
  ScrollTrigger.create({ trigger: '#montaggio', start: 'top bottom', end: 'bottom top', onToggle: () => { need = true; } });

  function renderLoading() {
    const t = performance.now() / 1000;
    for (const mt of bike.mounts) bike.setMount(mt, 0, { bob: reducedMotion ? 0 : t * 1.4 });
    applyCam(camHero);
    st.render();
  }

  function tick() {
    const now = performance.now(), dt = Math.min(0.05, (now - tPrev) / 1000);
    tPrev = now;
    if (document.hidden) return;
    const t = now / 1000;
    if (loading) return;

    const y = scrollY;
    const eM = ease(enter(secs.montaggio, y)), pM = prog(secs.montaggio, y);
    const eC = ease(enter(secs.cabina, y)), pC = prog(secs.cabina, y);
    const eR = ease(enter(secs.strada, y)), pR = prog(secs.strada, y);
    const eG = ease(enter(secs.gamma, y)), pG = prog(secs.gamma, y);
    const eE = ease(enter(secs.fine, y)), pE = span(y, secs.fine.top - VH(), secs.fine.top + secs.fine.h - VH());

    // ── strada: percorso, curve, notte
    const off = pR * 230;
    const bendAt = (p) => -0.016 * Math.sin(Math.PI * span(p, 0.1, 0.32)) + 0.016 * Math.sin(Math.PI * span(p, 0.34, 0.56));
    const roadK = eR * (1 - eG);
    const bend = bendAt(pR) * roadK;
    const leanT = bend * 34;
    leanS += (leanT - leanS) * Math.min(1, dt * 7);
    const dOff = Math.abs(off - offPrev); offPrev = off;
    speed += (clamp(dOff / Math.max(dt, 0.008) / 30) - speed) * Math.min(1, dt * 4);
    const nightT = span(pR, 0.585, 0.65) * (1 - eG);
    nightS = nightT;

    // ── camera: si parte dall'esploso e si fonde sezione per sezione
    let pose = camHero;
    pose = mix(pose, poseMont(pM), eM);
    pose = mix(pose, poseCab(pC), eC);
    pose = mix(pose, poseRoad(pR, leanS), eR);
    pose = mix(pose, poseGam(pG), eG);
    pose = mix(pose, poseEnd(pE), eE);
    Object.assign(camP, pose);

    // ── montaggio del mezzo principale
    const bob = reducedMotion ? 0 : t * 1.4;
    let mounted = 0;
    if (bike.morph >= 1) {
      for (const mt of bike.mounts) {
        const a = mt.step / 7 + 0.012 + mt.delay * 0.05, b = (mt.step + 1) / 7 - 0.03;
        const q = span(pM, a, b);
        bike.setMount(mt, q, { bob: q < 1 ? bob : 0 });
      }
      mounted = clamp(Math.floor(pM * 7 + 0.15), 0, 7);
    } else {
      bike.setAll(bike.morph, { scatter: 1.8, scale: true });
      bike.root.visible = bike.morph > 0.002;
    }
    for (const k of ['brezza', 'sterro']) {
      const v = fleet[k];
      if (v && v.root.visible) v.setAll(v.morph, { scatter: 1.8, scale: true });
    }
    // tornando su dalla gamma la moto che corre è sempre Strale
    if (eG < 0.35 && current !== 'strale' && !morphing) choose('strale');

    // ── strada: inclinazione attorno al contatto, ruote, sospensioni
    const rollAng = off / S.RR;
    bike.setRoll(rollAng);
    bike.root.rotation.x = leanS;
    bike.body.position.y = roadK * (0.005 * Math.sin(off * 2.7) + 0.003 * Math.sin(off * 6.1 + 1.3));
    road.group.visible = roadK > 0.004;
    if (road.group.visible) road.update(off, bend, roadK, 1 - nightS);
    st.ground.visible = roadK < 0.5;
    const tunX = 142.6 - off;
    tun.group.visible = roadK > 0.004 && tunX < 60;
    if (tun.group.visible) tun.update(tunX, off, speed, 0);
    road.U.uLamp.value = nightS;
    // luce: giorno → galleria
    scene.environmentIntensity = lerp(0.85, 0.14, nightS) * lerp(1, 0.75, eG);
    st.key.intensity = lerp(2.6, 0.22, nightS) * lerp(1, 0.8, eG);
    st.hemi.intensity = lerp(0.35, 0.04, nightS);
    spot.intensity = nightS * 140;
    bike.mats.bulb.emissiveIntensity = 0.25 + nightS * 9;
    bike.mats.lensRed.emissiveIntensity = 0.4 + nightS * 5;
    const trailOn = nightS > 0.05 && current === 'strale';
    tun.trail.visible = tun.head.visible = trailOn;
    if (trailOn) {
      const tl = (0.6 + speed * 4) * nightS, hl = (1.2 + speed * 3) * nightS;
      tun.trail.scale.x = tl; tun.trail.position.set(S.tail.x - tl / 2, S.tail.y, S.tail.z);
      tun.head.scale.x = hl; tun.head.rotation.y = Math.PI; tun.head.position.set(S.light.x + hl / 2, S.light.y, 0);
      tun.trail.material.opacity = nightS;
    }

    // ── gamma: pedana
    tt.group.visible = eG > 0.002;
    if (tt.group.visible) {
      const s = 0.25 + 0.75 * eG;
      tt.group.scale.setScalar(s);
      tt.coneM.uniforms.uK.value = eG * (1 - eE);
      tt.pitM.opacity = 0.55 * (1 - eE * 0.8);
      if (!dragging) { dragA += dragV; dragV *= Math.pow(0.04, dt); if (Math.abs(dragV) < 1e-4) dragV = 0; }
    }
    const turn = (pG * Math.PI * 1.25 + dragA) * eG;
    tt.spin.rotation.y = turn;
    for (const k in fleet) fleet[k].root.rotation.y = turn;

    // ── colore della pagina
    bg.copy(BG.paper);
    bg.lerp(BG.cream, eM * 0.6);
    bg.lerp(BG.booth, eC);
    bg.lerp(BG.day, eR);
    bg.lerp(BG.night, nightS * eR);
    bg.lerp(BG.garage, eG);
    bg.lerp(BG.paper, eE);
    const hex = '#' + bg.getHexString();
    if (hex !== lastBg) {
      lastBg = hex;
      document.body.style.background = hex;
      root.style.background = hex;
      const lum = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b;
      root.style.setProperty('--fg', lum < 0.25 ? '#f3ede1' : '#16130f');
      root.style.setProperty('--bgc', hex);
    }
    st.ground.material.opacity = lerp(0.26, 0.4, eG);

    // ── numeri 3D a terra
    const numOn = eM > 0.5 && eC < 0.4;
    nums.items.forEach((h, i) => {
      const loc = pM * 7 - i;
      let k = numOn ? ease(span(loc, 0.0, 0.16)) * (1 - ease(span(loc, 0.86, 1))) : 0;
      if (i === 6 && loc >= 1) k = numOn ? 1 - eC * 2.5 : 0;
      k = clamp(k);
      h.visible = k > 0.002;
      h.position.set(-1.55, 0, 0.8);
      h.rotation.set(k * Math.PI / 2, 0.5, 0, 'YXZ');
      h.scale.setScalar(0.4 + 0.6 * k);
    });

    // ── vernice: matrice del corpo, spruzzi, nebulizzato, colature
    scene.updateMatrixWorld();
    for (const k in fleet) { const v = fleet[k]; v.paint.userData.U.uInvRoot.value.copy(v.body.matrixWorld).invert(); }
    invBody.copy(bike.body.matrixWorld).invert();
    applyCam(camP);
    cabActive = eC > 0.92 && eR < 0.15 && current === 'strale';
    if (!cabActive && pad.classList.contains('is-on')) modeBtn.click();
    let busy = false;
    if (cabActive && ptr.on && ptr.moved) {
      const dx = ptr.x - ptr.px, dy = ptr.y - ptr.py, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7));
      for (let i = 1; i <= n; i++) sprayAt(ptr.px + (dx * i) / n, ptr.py + (dy * i) / n, 0.32);
      ptr.px = ptr.x; ptr.py = ptr.y; ptr.moved = false;
      busy = true;
      if (++covTick % 6 === 0) coverage = measureCoverage();
    }
    if (drips.length) { stepDrips(); busy = true; }
    if (mistAlive) busy = stepMist(dt) || busy;
    vol.flush();
    if (!waved && eR > 0.25 && coverage < 0.3) { waved = true; paintWave(tint, 1.4); }

    // ── etichette dell'esploso
    const hero = 1 - eM;
    const ctr = st.project(worldTmp.set(0, 0.55, 0), ctrPt);
    tags.forEach((g, i) => {
      const qs = bike.mounts.filter((m) => m.step === i);
      const q = qs.length ? qs.reduce((a, m) => a + m.q, 0) / qs.length : 1;
      const cur = Math.floor(pM * 7 + 0.0001) === i;
      let o = g.born * (hero * (1 - q) + eM * (1 - eC) * (cur ? 1 - q : 0.0));
      if (bike.morph < 1) o = 0;
      o = clamp(o);
      if (o < 0.01) { if (g.vis !== false) { g.el.style.opacity = 0; g.line.setAttribute('opacity', 0); g.dot.setAttribute('opacity', 0); g.vis = false; } return; }
      g.vis = true;
      const a = st.project(bike.root.localToWorld(worldTmp.copy(anchors[i])), tagPt);
      let dx = a.x - ctr.x, dy = a.y - ctr.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      if (!g.w) { g.w = g.el.offsetWidth; g.h = g.el.offsetHeight; }
      const L = isMobile ? 34 : 62;
      let tx = a.x + dx * L, ty = a.y + dy * L * 0.8;
      tx = dx < 0 ? tx - g.w : tx;
      tx = clamp(tx, 8, st.W - g.w - 8); ty = clamp(ty - g.h / 2, isMobile ? 84 : 64, (isMobile || st.W / st.H < 0.86 ? st.H * 0.4 : st.H) - g.h - 8);
      g.el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      g.el.style.opacity = o.toFixed(3);
      const ex = dx < 0 ? tx + g.w : tx, ey = ty + g.h / 2;
      g.line.setAttribute('x1', a.x.toFixed(1)); g.line.setAttribute('y1', a.y.toFixed(1));
      g.line.setAttribute('x2', ex.toFixed(1)); g.line.setAttribute('y2', ey.toFixed(1));
      g.line.setAttribute('opacity', o.toFixed(3));
      g.dot.setAttribute('cx', a.x.toFixed(1)); g.dot.setAttribute('cy', a.y.toFixed(1)); g.dot.setAttribute('opacity', o.toFixed(3));
    });

    // ── testi
    stepsEl.forEach((el, i) => {
      const loc = pM * 7 - i;
      let o = i === 0 ? 1 : span(loc, -0.06, 0.1);
      if (i < 6) o *= 1 - span(loc, 0.86, 1);
      fadeEl(el, o);
    });
    railEl.forEach((el, i) => el.style.setProperty('--k', clamp(pM * 7 - i).toFixed(3)));
    const capR = [[0, 0.1], [0.1, 0.33], [0.33, 0.57], [0.57, 1.01]];
    capsEl.forEach((el, i) => {
      const [a, b] = capR[i];
      let o = i === 0 ? 1 - span(pR, b - 0.03, b) : span(pR, a, a + 0.03) * (i === 3 ? 1 : 1 - span(pR, b - 0.03, b));
      fadeEl(el, o);
    });

    // ── contatore
    if (eG > 0.5) {
      const order = ['brezza', 'strale', 'sterro'];
      gauge(`0${order.indexOf(current) + 1}<small>/03</small>`, { brezza: 'Brezza · scooter', strale: 'Strale · café racer', sterro: 'Sterro · scrambler' }[current]);
    } else if (eR > 0.5) {
      gauge(`${String(Math.round(Math.abs(leanS) * 57.3)).padStart(2, '0')}<small>°</small>`, nightS > 0.5 ? 'piega · in galleria' : 'piega');
    } else if (eC > 0.5) {
      gauge(`${String(Math.round(coverage * 100)).padStart(2, '0')}<small>%</small>`, 'carrozzeria verniciata');
    } else if (eM > 0.5) {
      gauge(`0${mounted}<small>/07</small>`, 'gruppi montati');
    } else {
      gauge(`${String(totalGuess).padStart(2, '0')}`, 'pezzi sospesi');
    }

    // ── render solo se serve
    const exploded = bike.morph >= 1 && pM < 1 && !reducedMotion && eC < 1;
    const settling = Math.abs(leanT - leanS) > 1e-4 || speed > 1e-3 || Math.abs(dragV) > 1e-4;
    if (need || busy || exploded || settling || morphing || dragging) {
      need = false;
      st.render();
    }
  }

  // per le verifiche automatiche
  window.__rombo = { st, bike, fleet, vol, choose, get coverage() { return coverage; } };
}
