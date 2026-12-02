// PUOK — The Orange Happiness · Big Bang arancione e Trilogia Cosmica
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, splitText, loadTexture, mediaReady, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const root = document.documentElement;

// Frazione della larghezza del video occupata dal panino nel primo fotogramma di hero.mp4:
// la camera 3D chiude l'hero con il panino della stessa misura, così l'iride apre il video senza salti.
const VIDEO_SANDWICH_FRAC = 0.34;
const GL = webglAvailable();
// effetti sonori (motore audio condiviso): silenziosi finché l'audio non è acceso
const sfx = (name, ...a) => window.w3dAudio?.sfx(name, ...a);

/* ---------------------------------------------------------------- SVG inline */
async function inlineSvgs() {
  const cache = {};
  await Promise.all($$('[data-svg]').map(async (el) => {
    const url = el.dataset.svg;
    cache[url] = cache[url] || fetch(url).then((r) => r.text()).catch(() => '');
    el.innerHTML = await cache[url];
  }));
  const texts = {};
  for (const k of Object.keys(cache)) texts[k] = await cache[k];
  return texts;
}

// Texture del faccione: lo stesso SVG, con i colori scritti dentro, disegnato su canvas
function faceTexture(svgText) {
  return new Promise((resolve) => {
    if (!svgText) return resolve(null);
    const colored = svgText
      .replace('class="eg-cream"', 'fill="#fff4dc"')
      .replace('class="eg-orange"', 'fill="#ff8122"')
      .replace('class="eg-line"', 'fill="#0047ba"')
      .replace(/class="eg-eye[^"]*"/g, 'fill="#0047ba"');
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 600; c.height = Math.round(600 * 1659 / 1200);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      resolve(t);
    };
    img.onerror = () => resolve(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(colored);
  });
}

function glowTexture(inner = 'rgba(255,140,40,1)', outer = 'rgba(255,107,0,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, inner); gr.addColorStop(0.35, 'rgba(255,107,0,.45)'); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ---------------------------------------------------------------- SCENA 3D */
function buildScene(stage, tex) {
  const { scene, camera } = stage;
  const pix = stage.renderer.getPixelRatio();
  const U = { uTime: { value: 0 }, uPix: { value: pix }, uWarp: { value: 0 }, uTravel: { value: 0 }, uOpacity: { value: 0 } };

  // Campo stellare: punti che brillano + scie per il warp (stesse posizioni, stessa traslazione)
  const N = isMobile ? 1300 : 2600;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 90;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 60;
    pos[i * 3 + 2] = -Math.random() * 130 + 10;
    seed[i] = Math.random();
  }
  const starVS = `
    attribute float aSeed; attribute float aEnd;
    uniform float uTime, uPix, uWarp, uTravel, uOpacity;
    varying float vA; varying float vS;
    void main(){
      vec3 p = position;
      p.z = mod(p.z + uTravel + 120.0, 130.0) - 120.0;
      p.z += aEnd * uWarp * (6.0 + aSeed * 14.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float tw = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 2.6) + aSeed * 40.0);
      gl_PointSize = min((0.9 + aSeed * 2.4) * uPix * (22.0 / max(1.0, -mv.z)), 7.0 * uPix);
      float fade = smoothstep(-120.0, -80.0, p.z);
      vA = tw * uOpacity * fade; vS = aSeed;
    }`;
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  sg.setAttribute('aEnd', new THREE.BufferAttribute(new Float32Array(N), 1));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    uniforms: U, vertexShader: starVS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `varying float vA; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
        vec3 c = mix(vec3(1.0, 0.95, 0.86), vec3(1.0, 0.55, 0.15), step(0.82, fract(vS * 7.0)));
        gl_FragColor = vec4(c, a * vA); }`,
  }));
  scene.add(stars);

  // scie del warp: 2 vertici per stella, il secondo si allunga verso la camera con uWarp
  const W = Math.floor(N * 0.45);
  const lp = new Float32Array(W * 6), ls = new Float32Array(W * 2), le = new Float32Array(W * 2);
  for (let i = 0; i < W; i++) {
    for (let k = 0; k < 2; k++) {
      lp[(i * 2 + k) * 3] = pos[i * 3]; lp[(i * 2 + k) * 3 + 1] = pos[i * 3 + 1]; lp[(i * 2 + k) * 3 + 2] = pos[i * 3 + 2];
      ls[i * 2 + k] = seed[i]; le[i * 2 + k] = k;
    }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  lg.setAttribute('aSeed', new THREE.BufferAttribute(ls, 1));
  lg.setAttribute('aEnd', new THREE.BufferAttribute(le, 1));
  const streaks = new THREE.LineSegments(lg, new THREE.ShaderMaterial({
    uniforms: U, vertexShader: starVS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `uniform float uWarp; varying float vA; varying float vS;
      void main(){ vec3 c = mix(vec3(1.0, 0.93, 0.8), vec3(1.0, 0.5, 0.1), step(0.6, vS));
        gl_FragColor = vec4(c, vA * uWarp * 0.9); }`,
  }));
  scene.add(streaks);

  // Big Bang: particelle che esplodono dal centro
  const B = isMobile ? 700 : 1400;
  const bd = new Float32Array(B * 3), bs = new Float32Array(B);
  for (let i = 0; i < B; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(0.35 + Math.random() * 0.65);
    v.z *= 0.35;
    bd.set([v.x, v.y, v.z], i * 3); bs[i] = Math.random();
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B * 3), 3));
  bg.setAttribute('aDir', new THREE.BufferAttribute(bd, 3));
  bg.setAttribute('aSeed', new THREE.BufferAttribute(bs, 1));
  const UB = { uBurst: { value: 0 }, uPix: U.uPix };
  const burst = new THREE.Points(bg, new THREE.ShaderMaterial({
    uniforms: UB, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aDir; attribute float aSeed; uniform float uBurst, uPix; varying float vA; varying float vS;
      void main(){ vec3 p = aDir * uBurst * (10.0 + aSeed * 14.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = min((2.0 + aSeed * 5.0) * uPix * (1.0 - uBurst * 0.6) * (14.0 / max(1.0, -mv.z)), 28.0 * uPix);
        vA = (1.0 - smoothstep(0.35, 1.0, uBurst)) * step(0.001, uBurst); vS = aSeed; }`,
    fragmentShader: `varying float vA; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d);
        vec3 c = mix(vec3(1.0, 0.42, 0.0), vec3(1.0, 0.92, 0.8), step(0.7, vS));
        gl_FragColor = vec4(c, a * vA); }`,
  }));
  scene.add(burst);

  // Sistema solare PUOK: sole arancione col faccione + i tre panini della trilogia in orbita
  const system = new THREE.Group();
  system.visible = false;
  scene.add(system);
  const sun = new THREE.Group();
  system.add(sun);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
  glow.scale.set(9, 9, 1); glow.renderOrder = 1; sun.add(glow);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.55, 64), new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true }));
  disc.renderOrder = 2; sun.add(disc);
  if (tex.face) {
    const fh = 2.25, fw = fh * 1200 / 1659;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: tex.face, transparent: true }));
    face.position.set(0, -0.05, 0.02); face.renderOrder = 4; sun.add(face);
    sun.userData.face = face;
  }
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff8a2e, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.8, 96), ringMat);
  ring.renderOrder = 3; sun.add(ring);

  // polvere arancione su un anello inclinato
  const D = isMobile ? 500 : 1000;
  const dp = new Float32Array(D * 3);
  for (let i = 0; i < D; i++) {
    const a = Math.random() * Math.PI * 2, r = 3.6 + Math.random() * 3.6;
    dp.set([Math.cos(a) * r, (Math.random() - 0.5) * 0.35, Math.sin(a) * r * 0.62], i * 3);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xff7a1a, size: 0.05, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTexture('rgba(255,200,150,1)') }));
  const dustTilt = new THREE.Group(); dustTilt.rotation.x = 0.22; dustTilt.rotation.z = -0.08; dustTilt.add(dust); system.add(dustTilt);

  const planets = tex.planets.map((t, i) => {
    const asp = t ? t.image.width / t.image.height : 1.08;
    const h = 1.95, w = h * asp;
    const g = new THREE.Group();
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,150,60,.8)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }));
    halo.scale.set(w * 1.7, w * 1.7, 1); g.add(halo);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    halo.renderOrder = 5; m.renderOrder = 6; g.add(m);
    g.userData = { w, phase: (i * Math.PI * 2) / 3, mesh: m, halo };
    system.add(g);
    return g;
  });

  return { U, UB, stars, streaks, burst, system, sun, glow, ring, dust, planets };
}

/* ---------------------------------------------------------------- INTRO */
function introTimeline(S, stage, lenis) {
  const intro = $('#intro');
  const flood = $('.intro__flood', intro), core = $('.intro__core', intro);
  const rings = $$('.intro__ring', intro), stageEl = $('.intro__stage', intro);
  const line = $('.intro__face .eg-line', intro), cream = $('.intro__face .eg-cream', intro), orange = $('.intro__face .eg-orange', intro);
  const eyes = $$('.intro__face .eg-eye', intro), letters = $$('.intro__logo .puok-l', intro), payoff = $$('.intro__payoff span', intro);
  const heroLines = $$('.hero__line, .hero__kicker, .hero__sub, .hero__hint');

  gsap.set([cream, orange], { opacity: 0, scale: 0.9, transformOrigin: '50% 50%', transformBox: 'fill-box' });
  gsap.set(eyes, { scale: 0 });
  gsap.set(letters, { yPercent: -160, opacity: 0, rotate: (i) => [-14, 9, -7, 12][i] || 0, transformOrigin: '50% 100%', transformBox: 'fill-box' });
  gsap.set(payoff, { y: 20, opacity: 0 });
  gsap.set('.nav', { autoAlpha: 0, y: -20 });
  gsap.set(heroLines, { yPercent: 60, opacity: 0 });
  let len = 6000;
  if (line) {
    try { len = Math.ceil(line.getTotalLength()); } catch (e) { /* path non misurabile */ }
    gsap.set(line, { attr: { stroke: '#0047ba', 'stroke-width': 9, 'stroke-linejoin': 'round' }, fillOpacity: 0, strokeDasharray: len, strokeDashoffset: len });
  }

  const shake = { v: 0 };
  // se l'intro viene saltata, i suoni non partono tutti insieme
  let jumping = false;
  const introSfx = (...a) => { if (!jumping) sfx(...a); };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  if (S) tl.to(S.U.uOpacity, { value: 1, duration: 1.2, ease: 'power1.out' }, 0);
  tl.fromTo(core, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, 0.15)
    .to(core, { scale: 1.7, duration: 0.32, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0.65)
    .to(core, { scale: 0.22, duration: 0.22, ease: 'power3.in' }, 1.95)
    .addLabel('boom', 2.17)
    .add(() => introSfx('rise', 1.45, 0.11), 0.7)
    .add(() => introSfx('boom', 0.75), 'boom')
    .add(() => introSfx('pop', 0.14, 380), 'boom+=1.55')
    .add(() => introSfx('pop', 0.1, 560), 'boom+=2.25')
    .to(core, { scale: 5, opacity: 0, duration: 0.5, ease: 'expo.out' }, 'boom')
    .fromTo(rings[0], { scale: 0, opacity: 1 }, { scale: 14, opacity: 0, duration: 1.3, ease: 'expo.out' }, 'boom')
    .fromTo(rings[1], { scale: 0, opacity: 0.9 }, { scale: 10, opacity: 0, duration: 1.5, ease: 'expo.out' }, 'boom+=0.06')
    .to(shake, { v: 1, duration: 0.05 }, 'boom').to(shake, { v: 0, duration: 0.9, ease: 'power2.out' }, 'boom+=0.05')
    .fromTo(flood, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(80% at 50% 50%)', duration: 1.05, ease: 'expo.inOut' }, 'boom+=0.2');
  if (S) tl.fromTo(S.UB.uBurst, { value: 0 }, { value: 1, duration: 1.9, ease: 'expo.out' }, 'boom');
  if (line) {
    tl.to(line, { strokeDashoffset: 0, duration: 1.05, ease: 'power2.inOut' }, 'boom+=0.75')
      .to(line, { fillOpacity: 1, duration: 0.35, ease: 'power1.out' }, 'boom+=1.55');
  }
  tl.to([cream, orange], { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.08 }, 'boom+=1.3')
    .to(eyes, { scale: 1, duration: 0.45, ease: 'back.out(4)', stagger: 0.06 }, 'boom+=1.55')
    .to(eyes[1] || {}, { scaleY: 0.08, duration: 0.09, ease: 'power2.in', yoyo: true, repeat: 1 }, 'boom+=2.1')
    .fromTo('.intro__face', { rotate: 0 }, { rotate: -5, duration: 0.18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 'boom+=2.08')
    .to(letters, { yPercent: 0, opacity: 1, rotate: 0, duration: 0.8, ease: 'back.out(2.4)', stagger: 0.075 }, 'boom+=2.25')
    .to(payoff, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 }, 'boom+=2.7')
    .addLabel('exit', 'boom+=3.55')
    .add(() => introSfx('whoosh', 1.5, 0.2), 'exit+=0.2')
    .to(stageEl, { scale: 0.08, opacity: 0, duration: 0.75, ease: 'expo.in' }, 'exit')
    .to(flood, { clipPath: 'circle(0% at 50% 50%)', duration: 0.85, ease: 'expo.inOut' }, 'exit+=0.05');
  if (S) {
    tl.to(S.U.uWarp, { value: 1, duration: 0.55, ease: 'power2.in' }, 'exit+=0.2')
      .to(S.U.uTravel, { value: '+=160', duration: 1.6, ease: 'power2.inOut' }, 'exit+=0.2')
      .to(S.U.uWarp, { value: 0, duration: 0.9, ease: 'power3.out' }, 'exit+=0.95')
      .set(S.system, { visible: true }, 'exit+=0.85')
      .fromTo(S.system.position, { z: -70 }, { z: 0, duration: 1.7, ease: 'expo.out' }, 'exit+=0.85')
      .fromTo(S.system.scale, { x: 0.3, y: 0.3, z: 0.3 }, { x: 1, y: 1, z: 1, duration: 1.7, ease: 'expo.out' }, 'exit+=0.85');
  }
  tl.to(heroLines, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.07 }, 'exit+=1.2')
    .to('.nav', { autoAlpha: 1, y: 0, duration: 0.8 }, 'exit+=1.4')
    .add(() => finishIntro(), 'exit+=1.5');

  let finished = false;
  function finishIntro() {
    if (finished) return; finished = true;
    root.classList.add('intro-done');
    root.classList.remove('is-locked');
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  }
  const jumpToEnd = () => { jumping = true; tl.progress(1); jumping = false; };
  $('.intro__skip').addEventListener('click', () => { jumpToEnd(); finishIntro(); });
  return { tl, shake, finish: finishIntro, jumpToEnd };
}

/* ---------------------------------------------------------------- INGRESSO */
// "Tocca per entrare": il gesto sblocca l'audio, così il Big Bang si sente. Niente schermata con reduced-motion
// (l'intro non si anima) né nei browser automatizzati dei test (?gate la forza).
function entryGate() {
  const g = $('#gate');
  const force = new URLSearchParams(location.search).has('gate');
  if (!g || reducedMotion || (navigator.webdriver && !force)) { if (g) g.remove(); return Promise.resolve(); }
  if (window.matchMedia('(pointer: fine)').matches) $('.gate__label', g).textContent = 'Clicca per entrare';
  root.classList.add('is-gated');
  g.hidden = false;
  gsap.fromTo(g.children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.1 });
  $('.gate__go', g).focus({ preventScroll: true });
  return new Promise((resolve) => {
    let done = false;
    g.addEventListener('click', (e) => {
      if (done) return; done = true;
      window.w3dAudio?.set(!e.target.closest('[data-w3d-mute]'));
      root.classList.remove('is-gated');
      gsap.to(g, { autoAlpha: 0, duration: 0.3, ease: 'power2.out', onComplete: () => g.remove() });
      resolve();
    });
  });
}

/* ---------------------------------------------------------------- AVVIO */
async function main() {
  // video: versione 720 px all-intra su mobile (seek più rapidi, metà del peso)
  $$('video[data-src]').forEach((v) => { v.src = (isMobile && v.dataset.srcMobile) || v.dataset.src; });
  root.classList.add('is-locked');
  const lenis = smoothScroll();
  if (lenis) lenis.stop();

  // il nucleo arancione respira mentre carichiamo
  const breathe = gsap.fromTo('.intro__core', { scale: 0.35 }, { scale: 0.7, duration: 0.7, yoyo: true, repeat: -1, ease: 'sine.inOut' });

  const svgCache = await inlineSvgs();
  let stage = null, S = null;
  if (GL) {
    stage = createStage({ fov: 45, cameraPosition: [0, 0.6, 14], clearAlpha: 0, toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
    const names = ['genovese-astrospaziale', 'braciola-supernova', 'cacciatora-interstellare'];
    const [face, ...planets] = await Promise.race([
      Promise.all([faceTexture(svgCache['media/brand/egidio.svg']), ...names.map((n) => loadTexture(`media/panini/${n}.webp`))]),
      new Promise((r) => setTimeout(() => r([null, null, null, null]), 5000)),
    ]);
    S = buildScene(stage, { face, planets });
  } else {
    noWebGLFallback();
    const fb = document.createElement('div');
    fb.className = 'hero__fallback';
    fb.innerHTML = ['genovese-astrospaziale', 'braciola-supernova', 'cacciatora-interstellare'].map((n) => `<img src="media/panini/${n}.webp" alt="">`).join('');
    $('.hero__sticky').prepend(fb);
  }
  await Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 2500))]);
  // la timeline dell'intro va creata prima dell'ingresso: imposta gli stati iniziali (logo, faccia, testi nascosti)
  const intro = introTimeline(S, stage, lenis);
  await entryGate(); // il nucleo continua a pulsare finché non si entra
  breathe.kill();
  gsap.set('.intro__core', { scale: 0 });
  if (reducedMotion) { intro.jumpToEnd(); intro.finish(); } else intro.tl.play();

  if (S) heroScene(S, stage, intro.shake);
  heroVideo();
  sections();
  customCursor();
}

/* ---------------------------------------------------------------- HERO: orbite → dolly → iride → video */
function heroScene(S, stage, shake) {
  const { camera } = stage;
  const hero = $('#hero');
  const P = { p: 0 };
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: (st) => { P.p = st.progress; } });
  const labels = $$('.hero__planets li');
  const canvas = stage.renderer.domElement;
  const v = new THREE.Vector3(), look = new THREE.Vector3(), down = new THREE.Vector3(0, -1.25, 0);
  let sp = 0; // progresso smussato (lo scroll Lenis è già morbido: qui solo un filo di inerzia)

  // Panino frontale alla fine del dolly: Genovese (indice 0) davanti alla camera
  const RX = isMobile ? 3.4 : 4.7, RZ = isMobile ? 2.4 : 3.0;
  function endDistance() {
    const w = window.innerWidth, h = window.innerHeight, asp = w / h;
    const shown = Math.max(1, (h * 16 / 9) / w) * 1.08; // il video copre lo schermo (object-fit: cover, scale 1.08)
    const f = Math.min(0.95, VIDEO_SANDWICH_FRAC * shown);
    return S.planets[0].userData.w / (f * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * asp);
  }

  stage.onFrame((t, dt, ptr) => {
    S.U.uTime.value = t;
    sp += (P.p - sp) * Math.min(1, dt * 10);
    const p = sp;
    // fase orbite (0 → 0.42 della sezione), poi il video copre tutto
    const a = smooth(0.0, 0.34, p);          // dolly verso il panino
    const align = smooth(0.08, 0.3, p);       // le orbite si fermano con Genovese davanti
    const free = t * 0.16 + p * 3.0;
    const target = Math.PI / 2 + Math.round((free - Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2;
    const base = lerp(free, target, align);

    S.planets.forEach((g, i) => {
      const ang = base + g.userData.phase;
      g.position.set(Math.cos(ang) * RX, Math.sin(ang * 2 + i) * 0.25 + Math.sin(ang) * 0.55, Math.sin(ang) * RZ);
      g.quaternion.copy(camera.quaternion);
      const bob = Math.sin(t * 1.3 + i * 2) * 0.06;
      g.userData.mesh.position.y = bob;
      g.userData.mesh.rotation.z = Math.sin(t * 0.7 + i) * 0.05;
      // i due gemelli si allontanano mentre la camera punta Genovese
      if (i > 0) g.userData.mesh.material.opacity = 1 - smooth(0.22, 0.34, p);
      g.userData.halo.material.opacity = 0.3 * (1 - smooth(0.25, 0.36, p));
    });
    S.sun.quaternion.copy(camera.quaternion);
    S.ring.rotation.z = t * 0.2;
    const pulse = 1 + Math.sin(t * 2.2) * 0.035;
    S.glow.scale.setScalar(9 * pulse);
    S.dust.rotation.y = t * 0.05 + p * 1.2;
    S.sun.visible = p < 0.4;
    // il sole si spegne mentre la camera entra nel panino
    const sunFade = 1 - smooth(0.16, 0.3, p);
    S.sun.children.forEach((c) => { if (c.material) c.material.opacity = (c === S.glow ? 0.9 : c === S.ring ? 0.55 : 1) * sunFade; });
    S.sun.children.forEach((c) => { if (c.material) c.material.transparent = true; });

    // camera: posizione libera con parallasse del puntatore → davanti a Genovese
    const gp = S.planets[0].position;
    const dEnd = endDistance();
    const cx = lerp(ptr.sx * 0.8, gp.x, a), cy = lerp(0.6 + ptr.sy * 0.5, gp.y + S.planets[0].userData.mesh.position.y, a);
    const cz = lerp(14, gp.z + dEnd, a);
    // offset della proiezione: il sistema sta a destra (in alto su mobile), il titolo a sinistra; al dolly torna al centro
    const W = window.innerWidth, H = window.innerHeight;
    const ox = (isMobile ? 0 : -0.17 * W) * (1 - a), oy = (isMobile ? 0.13 : 0.09) * H * (1 - a);
    camera.setViewOffset(W, H, ox, oy, W, H);
    const sh = shake.v * 0.35;
    camera.position.set(cx + (Math.random() - 0.5) * sh, cy + (Math.random() - 0.5) * sh, cz);
    look.set(lerp(0, gp.x, a), lerp(0, cy, a), lerp(0, gp.z, a));
    camera.lookAt(look);

    // il campo stellare scorre piano con lo scroll (sensazione di viaggio)
    S.U.uTravel.value += dt * (0.6 + a * 6);

    // etichette HTML agganciate ai panini
    labels.forEach((el, i) => {
      const g = S.planets[i];
      v.copy(g.position).add(down).project(camera);
      const x = (v.x * 0.5 + 0.5) * window.innerWidth, y = (-v.y * 0.5 + 0.5) * window.innerHeight;
      const vis = root.classList.contains('intro-done') ? (1 - smooth(0.06, 0.16, p)) * (v.z < 1 ? 1 : 0) : 0;
      el.style.opacity = vis.toFixed(3);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`;
    });

    // canvas acceso solo dove serve (hero, trilogia, store): altrove il render si salta
    canvas.style.opacity = String(canvasVis.value);
  });

  // visibilità del canvas per sezione: l'hero lo spegne quando il video copre tutto
  const canvasVis = { value: 1 };
  const setVis = (val) => gsap.to(canvasVis, { value: val, duration: 0.6, overwrite: true });
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: () => `top+=${(hero.offsetHeight - innerHeight) * 0.47} top`, onLeave: () => setVis(0), onEnterBack: () => { S.system.visible = true; setVis(1); } });
  ['.tri__track-wrap', '.store'].forEach((sel) => {
    ScrollTrigger.create({
      trigger: sel, start: 'top bottom', end: 'bottom top',
      onToggle: (st) => { if (st.isActive) { S.system.visible = false; setVis(1); } else setVis(0); },
    });
  });
}

function heroVideo() {
  const hero = $('#hero');
  const media = $('.viaggio__media', hero), video = $('video', media), vign = $('.viaggio__vignette', hero);
  const caps = $$('.viaggio__cap', hero).map((el) => ({ el, at: el.dataset.at.split(',').map(Number), on: false }));
  const copy = $('.hero__copy', hero), hint = $('.hero__hint', hero);
  const IRIS = [0.3, 0.42], VID = [0.4, 1];
  const st = { t: 0 };
  // l'iride che si apre sul viaggio: tensione, poi il soffio
  const irisFx = [{ p: IRIS[0] - 0.06, armed: true, fx: () => sfx('rise', 1.1, 0.09) }, { p: IRIS[1], armed: true, fx: () => sfx('whoosh', 1.3, 0.18) }];
  let dur = 0;
  video.pause();
  const meta = () => { dur = video.duration || 8; };
  if (video.readyState >= 1) meta(); else video.addEventListener('loadedmetadata', meta, { once: true });

  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => {
      const p = s.progress;
      irisFx.forEach((f) => {
        if (f.armed && p >= f.p && s.direction > 0) { f.armed = false; f.fx(); }
        if (p < f.p - 0.03) f.armed = true;
      });
      const iris = smooth(IRIS[0], IRIS[1], p);
      media.style.clipPath = `circle(${(iris * 78).toFixed(2)}% at 50% 50%)`;
      vign.style.opacity = iris.toFixed(3);
      const k = clamp01((p - VID[0]) / (VID[1] - VID[0]));
      if (dur) st.t = k * (dur - 0.05);
      const cp = 1 - smooth(0.04, 0.14, p);
      copy.style.opacity = cp.toFixed(3); copy.style.transform = `translateY(${((1 - cp) * -40).toFixed(1)}px)`;
      if (hint) hint.style.opacity = (cp * 0.75).toFixed(3);
      caps.forEach((c) => {
        const kk = (p - VID[0]) / (VID[1] - VID[0]);
        const on = kk >= c.at[0] && kk < c.at[1];
        if (on !== c.on) {
          c.on = on;
          gsap.to(c.el, on
            ? { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out', overwrite: true }
            : { autoAlpha: 0, y: kk < c.at[0] ? 40 : -40, duration: 0.45, ease: 'power2.in', overwrite: true });
        }
      });
    },
  });
  // un solo seek per frame, mai in coda (vedi scrubVideo del motore)
  gsap.ticker.add(() => {
    if (!dur || video.seeking || video.readyState < 2) return;
    if (Math.abs(video.currentTime - st.t) > 1 / 30) video.currentTime = st.t;
  });
}

/* ---------------------------------------------------------------- SEZIONI */
function sections() {
  // MANIFESTO: claim che entra da lati opposti, paragrafo che si accende (catalogo 006), panini in parallasse (3 piani)
  $$('.manifesto__claim span').forEach((el, i) => {
    gsap.fromTo(el, { xPercent: i % 2 ? 14 : -14, opacity: 0.15 }, {
      xPercent: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 55%', scrub: true },
    });
  });
  const hl = $('[data-highlight]');
  if (hl) {
    const words = hl.textContent.trim().split(/\s+/);
    hl.setAttribute('aria-label', hl.textContent.trim());
    hl.innerHTML = words.map((w) => `<span class="hw" aria-hidden="true">${w}</span>`).join(' ');
    const ws = $$('.hw', hl);
    ScrollTrigger.create({
      trigger: hl, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: (s) => { const n = Math.round(s.progress * ws.length); ws.forEach((w, i) => { w.style.color = i < n ? 'var(--blue)' : ''; }); },
    });
  }
  $$('.mf').forEach((el) => {
    const d = parseFloat(el.dataset.depth) || 1;
    gsap.fromTo(el, { yPercent: 60 * d, rotate: -10 * d }, {
      yPercent: -80 * d, rotate: 14 * d, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // TRILOGIA: iride sul video mentre la sezione sale (seam), poi scrub del video in esplosione
  const triMedia = $('.tri__media'), triVideo = $('.tri__media video');
  gsap.fromTo(triMedia, { clipPath: 'circle(8% at 50% 60%)' }, {
    clipPath: 'circle(85% at 50% 50%)', ease: 'none',
    scrollTrigger: { trigger: '.tri__intro', start: 'top bottom', end: 'top top', scrub: true },
  });
  scrubWhenReady(triVideo, '.tri__intro', 'top top', 'bottom bottom');
  gsap.from('.tri__title span', { yPercent: 100, opacity: 0, stagger: 0.1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.tri__head', start: 'top 75%' } });
  gsap.from('.tri__lead', { y: 30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.tri__head', start: 'top 70%' } });

  // TRILOGIA: scorrimento orizzontale pinnato (catalogo 011)
  const track = $('.tri__track'), wrap = $('.tri__track-wrap');
  const dist = () => track.scrollWidth - window.innerWidth;
  const triTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${dist() * 1.1}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
  });
  gsap.to('.tri__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${dist() * 1.1}`, scrub: true } });
  $$('[data-cosmo]').forEach((panel) => {
    const img = $('.cosmo__img', panel), orbit = $('.cosmo__orbit', panel), copy = $('.cosmo__copy', panel);
    gsap.fromTo(img, { rotate: -16, scale: 0.7, yPercent: 10 }, { rotate: 8, scale: 1, yPercent: -6, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: triTween, start: 'left right', end: 'right left', scrub: true } });
    gsap.fromTo(orbit, { rotate: -40 }, { rotate: 60, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: triTween, start: 'left right', end: 'right left', scrub: true } });
    gsap.from(copy.children, { y: 50, opacity: 0, stagger: 0.07, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: panel, containerAnimation: triTween, start: 'left 65%', onEnter: () => sfx('whoosh', 0.8, 0.13) } });
  });

  // MENU: marquee contrapposti legati allo scroll (catalogo 024), filtri, card con tilt 3D (039)
  marquees();
  menuFilters();
  tiltCards();
  ScrollTrigger.batch('.dish', {
    start: 'top 92%',
    onEnter: (els) => gsap.fromTo(els, { y: 80, opacity: 0, rotateX: -18 }, { y: 0, opacity: 1, rotateX: 0, duration: 1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  });
  gsap.set('.dish', { opacity: 0 });
  splitReveal('.menu__title, .store__title, .truck__title');

  // STORIA: timeline orizzontale pinnata (catalogo 011)
  const tl = $('.tl__track'), pin = $('.storia__pin'), tlBox = $('.tl');
  const tdist = () => tl.scrollWidth - tlBox.clientWidth;
  const storiaTween = gsap.to(tl, {
    x: () => -tdist(), ease: 'none',
    scrollTrigger: { trigger: pin, start: 'top top', end: () => `+=${tdist() * 1.15}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
  });
  gsap.to('.storia__bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => `+=${tdist() * 1.15}`, scrub: true } });
  $$('.tl__card').forEach((card) => {
    const img = $('.tl__img img', card);
    if (img) gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: storiaTween, start: 'left right', end: 'right left', scrub: true } });
    gsap.from(card, { y: 40, rotate: 2, opacity: 0.3, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: card, containerAnimation: storiaTween, start: 'left 92%' } });
  });
  gsap.from('.storia__title, .storia__egidio', { y: 60, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.storia', start: 'top 70%' } });

  // TRUCK: parallasse foto, contatori, timbro
  $$('.truck__ph').forEach((el) => {
    const s = parseFloat(el.dataset.speed) || 8;
    gsap.fromTo(el, { yPercent: -s * 3 }, { yPercent: s * 3, ease: 'none', scrollTrigger: { trigger: '.truck', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count), suf = el.dataset.suffix || '';
    const o = { v: 0 };
    const fmt = (n) => Math.round(n).toLocaleString('it-IT') + suf;
    el.textContent = fmt(reducedMotion ? end : 0);
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 1.8, ease: 'expo.out', onUpdate: () => { el.textContent = fmt(o.v); } }) });
  });
  gsap.from('.award', { scale: 0.4, rotate: -90, opacity: 0, duration: 1.2, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.award', start: 'top 85%', onEnter: () => gsap.delayedCall(0.3, () => sfx('knock', 0.38, 85)) } });

  // STORE: i portali si aprono a iride
  $$('[data-portal]').forEach((el, i) => {
    const img = $('.portal__img', el), pic = $('.portal__img img', el);
    gsap.fromTo(img, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(50% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 35%', scrub: true } });
    gsap.fromTo(pic, { scale: 1.45, rotate: i % 2 ? 6 : -6 }, { scale: 1.05, rotate: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'bottom 30%', scrub: true } });
    gsap.from($$('.portal__name, .portal__addr, .portal__hours, .portal__cta', el), { y: 30, opacity: 0, stagger: 0.06, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 60%' } });
  });

  // FINALE: il faccione segue il puntatore e strizza l'occhio
  finale();
}

function scrubWhenReady(video, trigger, start, end) {
  if (!video) return;
  const st = { t: 0 };
  let dur = 0;
  video.pause();
  const go = () => {
    dur = video.duration || 8;
    gsap.to(st, { t: dur - 0.05, ease: 'none', scrollTrigger: { trigger, start, end, scrub: 0.5 } });
  };
  if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
  gsap.ticker.add(() => {
    if (!dur || video.seeking || video.readyState < 2) return;
    if (Math.abs(video.currentTime - st.t) > 1 / 30) video.currentTime = st.t;
  });
}

function splitReveal(sel) {
  $$(sel).forEach((el) => {
    const pieces = splitText(el, 'words');
    gsap.from(pieces, { yPercent: 110, rotate: 4, duration: 1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
}

function marquees() {
  $$('.marquee__row').forEach((row) => {
    const inner = $('.marquee__inner', row), dir = parseFloat(row.dataset.dir) || -1;
    const loop = gsap.fromTo(inner, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 38, ease: 'none', repeat: -1 });
    if (reducedMotion) { loop.pause(); return; }
    // la velocità dello scroll accelera il marquee (e lo rallenta quando ti fermi)
    ScrollTrigger.create({
      trigger: row, start: 'top bottom', end: 'bottom top',
      onUpdate: (s) => { const v = Math.min(6, 1 + Math.abs(s.getVelocity()) / 400); gsap.to(loop, { timeScale: v, duration: 0.2, overwrite: true }); gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.2 }); },
    });
  });
}

function menuFilters() {
  const chips = $$('.chip'), dishes = $$('.dish');
  chips.forEach((c) => c.addEventListener('click', () => {
    sfx('pop', 0.09, 620);
    const f = c.dataset.filter;
    chips.forEach((x) => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    const show = dishes.filter((d) => f === 'all' || d.dataset.cat === f);
    gsap.to(dishes, {
      opacity: 0, y: 20, duration: 0.2, ease: 'power1.in', overwrite: true,
      onComplete: () => {
        dishes.forEach((d) => d.classList.toggle('is-hidden', !show.includes(d)));
        ScrollTrigger.refresh();
        gsap.fromTo(show, { opacity: 0, y: 40, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
      },
    });
  }));
  chips.forEach((x) => x.setAttribute('aria-pressed', String(x.classList.contains('is-on'))));
}

function tiltCards() {
  const fine = window.matchMedia('(pointer: fine)').matches;
  $$('[data-tilt]').forEach((card) => {
    if (fine && !reducedMotion) {
      const rx = gsap.quickTo(card, 'rotateX', { duration: 0.5, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotateY', { duration: 0.5, ease: 'power3' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 14);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 12);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    } else if (!reducedMotion) {
      // touch: la card si inclina mentre attraversa lo schermo
      gsap.fromTo($('.dish__media img', card), { rotate: -6, yPercent: 6 }, { rotate: 4, yPercent: -6, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
  });
}

function finale() {
  const face = $('.finale__face');
  if (!face) return;
  const eyes = $$('.eg-eye', face);
  gsap.from(face, { scale: 0.3, rotate: -20, opacity: 0, duration: 1.3, ease: 'elastic.out(1, 0.55)', scrollTrigger: { trigger: '.finale', start: 'top 70%', onEnter: () => sfx('pop', 0.16, 340) } });
  gsap.from('.finale__title span', { yPercent: 80, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.finale__title', start: 'top 85%' } });
  if (!eyes.length) return;
  const qx = eyes.map((e) => gsap.quickTo(e, 'x', { duration: 0.4, ease: 'power3' }));
  const qy = eyes.map((e) => gsap.quickTo(e, 'y', { duration: 0.4, ease: 'power3' }));
  window.addEventListener('pointermove', (e) => {
    const r = face.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth, dy = (e.clientY - (r.top + r.height * 0.5)) / window.innerHeight;
    qx.forEach((f) => f(Math.max(-1, Math.min(1, dx * 2)) * 26));
    qy.forEach((f) => f(Math.max(-1, Math.min(1, dy * 2)) * 20));
  }, { passive: true });
  const wink = () => { sfx('pop', 0.06, 1100); gsap.fromTo(eyes[1], { scaleY: 1 }, { scaleY: 0.08, duration: 0.1, yoyo: true, repeat: 1, ease: 'power2.in' }); };
  face.addEventListener('pointerenter', wink);
  face.addEventListener('click', wink);
  ScrollTrigger.create({ trigger: face, start: 'top 60%', onEnter: () => gsap.delayedCall(1.1, wink) });
}

main();
