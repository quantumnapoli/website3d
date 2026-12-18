// Tortora Chiaia — BURGY TALK (v2)
// Il panino è l'unico protagonista: esplode (video) e si divide (video);
// cinque panini demo volano tra i colori, cinque scatole girano sul piatto (spin.js); alla fine le briciole diventano il logo.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, splitText, autoReveal, boot, mediaReady, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));
const finePointer = window.matchMedia('(pointer: fine)').matches;

const lenis = smoothScroll();
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

/* =========================================================================
   Video scrubbati: un solo gestore, seek solo per il video della scena attiva
   ========================================================================= */
const scrubbers = [];
function scrubber(video, section) {
  const s = { video, section, target: 0, st: null };
  s.st = ScrollTrigger.create({
    trigger: section, start: 'top bottom+=60%', end: 'bottom top',
    onToggle: (self) => {
      if (self.isActive && video.preload !== 'auto') { video.preload = 'auto'; video.load(); }
    },
  });
  video.pause();
  scrubbers.push(s);
  return s;
}
gsap.ticker.add(() => {
  for (const s of scrubbers) {
    const v = s.video;
    if (!s.st.isActive || v.seeking || v.readyState < 2 || !v.duration) continue;
    const t = Math.min(v.duration - 0.04, s.target * v.duration);
    if (Math.abs(v.currentTime - t) > 1 / 48) v.currentTime = t;
  }
});

/* Inquadratura dei video "nel nero" (fondo nero pieno): cover su schermi larghi,
   su schermi verticali il fotogramma si allarga a 1.6× la larghezza e resta centrato
   (il nero del video si fonde con la pagina). Restituisce il rettangolo del fotogramma. */
const FRAME = 16 / 9;
function frameRect(w, h) {
  let fw, fh;
  if (w / h < 1) { fw = w * 1.6; fh = fw / FRAME; } else {
    fh = h * 0.86; fw = fh * FRAME;
    if (fw > w * 1.05) { fw = w * 1.05; fh = fw / FRAME; }
  }
  return { x: (w - fw) / 2, y: (h - fh) / 2 + h * 0.03, w: fw, h: fh };
}
function placeFrame(video, box) {
  const r = frameRect(box.clientWidth, box.clientHeight);
  Object.assign(video.style, { inset: 'auto', left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, objectFit: 'cover' });
  return r;
}

/* =========================================================================
   Stage Three.js: briciole e scintille di piastra → logo ufficiale
   ========================================================================= */
let stage = null;
let crumbs = null;
const glState = { burst: 0, spread: 1, morph: 0, heat: 0, opacity: 1 };

function makeCrumbs(logoPts) {
  const N = logoPts.length / 5;
  const g = new THREE.BufferGeometry();
  const start = new Float32Array(N * 3);
  const logo = new Float32Array(N * 2);
  const col = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    // nuvola a guscio attorno al panino + campo largo: più fitta vicino al centro
    const r = 0.9 + Math.pow(Math.random(), 1.6) * 7.5;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    start[i * 3] = r * Math.sin(ph) * Math.cos(th) * 1.5;
    start[i * 3 + 1] = r * Math.cos(ph) * 0.9;
    start[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) * 0.8;
    logo[i * 2] = logoPts[i * 5];
    logo[i * 2 + 1] = logoPts[i * 5 + 1];
    col[i * 3] = logoPts[i * 5 + 2];
    col[i * 3 + 1] = logoPts[i * 5 + 3];
    col[i * 3 + 2] = logoPts[i * 5 + 4];
    seed[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(start, 3));
  g.setAttribute('aLogo', new THREE.BufferAttribute(logo, 2));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uBurst: { value: 0 }, uSpread: { value: 1 }, uMorph: { value: 0 },
      uHeat: { value: 0 }, uOpacity: { value: 1 }, uVel: { value: 0 },
      uLogoPos: { value: new THREE.Vector2(0, 0) }, uLogoScale: { value: new THREE.Vector2(3, 1.9) },
      uMouse: { value: new THREE.Vector2(99, 99) }, uMouseAmt: { value: 0 }, uMouseVel: { value: 0 },
      uTilt: { value: new THREE.Vector2(0, 0) }, uRad: { value: isMobile ? 0.32 : 0.42 },
      uSize: { value: isMobile ? 34 : 42 }, uPx: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    },
    vertexShader: /* glsl */`
      uniform float uTime, uBurst, uSpread, uMorph, uVel, uSize, uPx, uMouseAmt, uMouseVel, uRad;
      uniform vec2 uLogoPos, uLogoScale, uMouse, uTilt;
      attribute vec2 aLogo; attribute vec3 aCol; attribute float aSeed;
      varying float vA; varying vec3 vCol; varying float vM;
      void main() {
        float b = 1.0 - pow(1.0 - uBurst, 3.0);
        vec3 p = position * (0.12 + 0.88 * b) * uSpread;
        // salgono piano come scintille dalla piastra, oscillano, sentono la velocità dello scroll
        float rise = mod(p.y + uTime * (0.08 + aSeed * 0.18) + 4.5, 9.0) - 4.5;
        p.y = mix(p.y, rise, b);
        p.x += sin(uTime * 0.6 + aSeed * 40.0) * 0.08 + uVel * (aSeed - 0.5) * 0.6;
        p.z += cos(uTime * 0.5 + aSeed * 31.0) * 0.08;
        float m = clamp(uMorph * 1.6 - aSeed * 0.6, 0.0, 1.0);
        m = m * m * (3.0 - 2.0 * m);
        vec3 L = vec3(uLogoPos + aLogo * uLogoScale, 0.0);
        p = mix(p, L, m);
        // logo formato: si inclina in 3D verso il puntatore, come una targa sospesa
        vec2 o = p.xy - uLogoPos;
        float ry = uTilt.x * m, rx = -uTilt.y * m;
        p.z += o.x * sin(ry) - o.y * sin(rx);
        p.x = uLogoPos.x + o.x * cos(ry);
        p.y = uLogoPos.y + o.y * cos(rx);
        // il puntatore scansa le briciole: le spinge via e verso la camera, con un vortice; più forte se ti muovi veloce
        vec2 dm = p.xy - uMouse;
        float dl = length(dm) + 1e-4;
        float rad = uRad * (1.0 + uMouseVel * 0.35);
        float f = exp(-(dl * dl) / (rad * rad)) * uMouseAmt * m;
        vec2 dir = dm / dl;
        p.xy += dir * f * (0.16 + aSeed * 0.2) + vec2(-dir.y, dir.x) * f * 0.1 * (aSeed - 0.3);
        p.z += f * (0.6 + aSeed * 1.4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = mix(0.35 + aSeed * 0.9, 0.8, m) * (1.0 + f * 0.9);
        gl_PointSize = uSize * s * uPx / -mv.z;
        vA = mix(0.35 + aSeed * 0.65, 1.0, m);
        vCol = aCol; vM = m;
      }`,
    fragmentShader: /* glsl */`
      uniform float uHeat, uOpacity;
      varying float vA; varying vec3 vCol; varying float vM;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d);
        vec3 ember = mix(vec3(1.0, 0.62, 0.25), vec3(0.85, 0.16, 0.2), uHeat);
        vec3 col = mix(ember, vCol, vM);
        gl_FragColor = vec4(col * a, a * vA * uOpacity);
      }`,
  });
  return new THREE.Points(g, mat);
}

/* Campiona il logo ufficiale (SVG) in punti colorati: bianco = linee e lettere, rosso = campitura. */
function sampleLogo(N) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const W = 480, H = Math.round(W * 457 / 716);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      const d = ctx.getImageData(0, 0, W, H).data;
      const white = [], red = [];
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const i = (y * W + x) * 4;
        if (d[i + 3] < 140) continue;
        const px = [x / W - 0.5, 0.5 - y / H];
        if (d[i] > 200 && d[i + 1] > 200) white.push(px); else if ((x + y) % 2 === 0) red.push(px);
      }
      const out = new Float32Array(N * 5);
      for (let i = 0; i < N; i++) {
        const useWhite = Math.random() < 0.62 && white.length;
        const src = useWhite ? white : red;
        const p = src[(Math.random() * src.length) | 0];
        out[i * 5] = p[0] + (Math.random() - 0.5) / W;
        out[i * 5 + 1] = (p[1] + (Math.random() - 0.5) / H) * (H / W);
        if (useWhite) { out[i * 5 + 2] = 0.96; out[i * 5 + 3] = 0.92; out[i * 5 + 4] = 0.86; } else { out[i * 5 + 2] = 0.75; out[i * 5 + 3] = 0.16; out[i * 5 + 4] = 0.22; }
      }
      resolve(out);
    };
    img.onerror = () => resolve(new Float32Array(N * 5));
    img.src = 'media/brand/logo.svg';
  });
}

let logoReady = Promise.resolve();
if (hasGL && !reducedMotion) {
  stage = createStage({ cameraPosition: [0, 0, 10], fov: 35, toneMapping: THREE.NoToneMapping });
  const N = isMobile ? 2600 : 7000;
  logoReady = sampleLogo(N).then((pts) => {
    crumbs = makeCrumbs(pts);
    stage.scene.add(crumbs);
  });
  const canvas = stage.renderer.domElement;
  let vel = 0;
  let mouseSeen = false, lastPx = 0, lastPy = 0, mX = 0, mY = 0, touchOff = 0;
  const track = (e) => {
    mX = (e.clientX / window.innerWidth) * 2 - 1;
    mY = -(e.clientY / window.innerHeight) * 2 + 1;
    mouseSeen = true;
    clearTimeout(touchOff);
    // col dito l'effetto resta un attimo dopo il tocco, poi le briciole tornano al loro posto
    if (e.pointerType !== 'mouse') touchOff = setTimeout(() => { mouseSeen = false; }, 900);
  };
  window.addEventListener('pointermove', track, { passive: true });
  window.addEventListener('pointerdown', track, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouseSeen = false; });
  stage.onFrame((t, dt, ptr) => {
    if (!crumbs) return;
    const u = crumbs.material.uniforms;
    u.uTime.value = t;
    u.uBurst.value = glState.burst;
    u.uSpread.value = glState.spread;
    u.uMorph.value = glState.morph;
    u.uHeat.value = glState.heat;
    u.uOpacity.value = glState.opacity;
    const v = lenis ? lenis.velocity : 0;
    vel += (Math.max(-40, Math.min(40, v)) / 40 - vel) * 0.08;
    u.uVel.value = vel;
    // camera: parallasse col puntatore, spenta quando il logo è formato
    const k = 1 - glState.morph;
    stage.camera.position.x = ptr.sx * 0.45 * k;
    stage.camera.position.y = ptr.sy * 0.3 * k;
    stage.camera.lookAt(0, 0, 0);
    crumbs.rotation.y = Math.sin(t * 0.1) * 0.15 * k;
    // interazione col logo: mouse (o dito) che scansa le briciole e inclina la targa
    const vhW = 2 * stage.camera.position.z * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2));
    const live = glState.morph > 0.4 && mouseSeen;
    const tx = live ? mX * vhW * 0.5 * stage.camera.aspect : 99;
    const ty = live ? mY * vhW * 0.5 : 99;
    const mu = u.uMouse.value;
    if (Math.abs(mu.x) > 50 || !live) mu.set(tx, ty); else { mu.x += (tx - mu.x) * 0.22; mu.y += (ty - mu.y) * 0.22; }
    u.uMouseAmt.value += ((live ? 1 : 0) - u.uMouseAmt.value) * 0.08;
    const sp = Math.hypot(mX - lastPx, mY - lastPy) / Math.max(dt, 0.008);
    lastPx = mX; lastPy = mY;
    u.uMouseVel.value += (Math.min(sp * 0.25, 1.5) - u.uMouseVel.value) * 0.1;
    // inclinazione: segue il puntatore su desktop, oscilla piano da sola sul touch
    const ax = finePointer ? ptr.sx * 0.28 : Math.sin(t * 0.7) * 0.18;
    const ay = finePointer ? ptr.sy * 0.2 : Math.cos(t * 0.55) * 0.1;
    u.uTilt.value.set(ax, ay);
    canvas.style.opacity = String(glState.opacity > 0.01 ? 1 : 0);
  });
}

/* posizione del logo particellare = posizione dello slot HTML nel finale */
function placeLogo() {
  if (!stage || !crumbs) return;
  const slot = $('.fine__slot');
  const pin = $('.fine__pin');
  const r = slot.getBoundingClientRect();
  const pr = pin.getBoundingClientRect();
  const h = window.innerHeight, w = window.innerWidth;
  const vh = 2 * stage.camera.position.z * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2));
  const upp = vh / h;
  const cx = r.left + r.width / 2 - w / 2;
  const cy = (r.top - pr.top) + r.height / 2 - h / 2;
  const u = crumbs.material.uniforms;
  u.uLogoPos.value.set(cx * upp, -cy * upp);
  u.uLogoScale.value.set(r.width * upp, r.width * upp);
}

/* =========================================================================
   01 · BIG BANG
   ========================================================================= */
const bang = $('.bang');
const bangVideo = $('.bang__video');
const bangMedia = $('.bang__media');
const bangScrub = scrubber(bangVideo, bang);
const bigChars = splitText($('.bang__big'), 'chars');
const layerEls = $$('.layers li');
const BURGER_HALF = 0.15; // mezza larghezza del panino esploso, in frazione della larghezza del fotogramma
let bangFrame = { x: 0, y: 0, w: 1, h: 1 };

function layoutBang() {
  bangFrame = placeFrame(bangVideo, bangMedia);
  const w = bangMedia.clientWidth;
  const off = bangMedia.offsetLeft; // inset negativo del contenitore
  const anchorX = off + bangFrame.x + bangFrame.w * (0.49 + BURGER_HALF);
  const pad = Math.max(18, Math.min(56, window.innerWidth * 0.04));
  const textX = window.innerWidth - pad - (isMobile ? 120 : 260);
  layerEls.forEach((li, i) => {
    const y = bangMedia.offsetTop + bangFrame.y + bangFrame.h * parseFloat(li.dataset.y);
    if (isMobile) {
      // su mobile: etichette alternate ai due lati, senza linea
      const left = i % 2 === 0;
      li.style.left = left ? `${pad}px` : 'auto';
      li.style.right = left ? 'auto' : `${pad}px`;
      li.style.setProperty('--len', '0px');
      li.classList.toggle('is-left', left);
      li.style.top = `${y}px`;
    } else {
      li.style.left = `${anchorX}px`;
      li.style.top = `${y}px`;
      li.style.setProperty('--len', `${Math.max(40, textX - anchorX)}px`);
    }
  });
  void w;
}

/* esplosione dei caratteri: direzioni fisse per carattere (dal centro verso fuori) */
const charDirs = bigChars.map((c, i) => {
  const n = bigChars.length;
  const dx = (i / (n - 1) - 0.5) * 2;
  return { x: dx * (40 + Math.random() * 60), y: -(30 + Math.random() * 120), r: (Math.random() - 0.5) * 70, s: 0.7 + Math.random() * 0.7 };
});

if (!reducedMotion) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: bang, start: 'top top', end: 'bottom bottom', scrub: true } });
  const st = { p: 0 };
  tl.to(st, {
    p: 1, duration: 1,
    onUpdate: () => {
      const p = st.p;
      bangScrub.target = range(p, 0.04, 0.82);
      const e = range(p, 0.04, 0.5);
      const ee = e * e * (3 - 2 * e);
      bigChars.forEach((c, i) => {
        const d = charDirs[i];
        gsap.set(c, { xPercent: d.x * ee * 3, yPercent: d.y * ee * 2.2, rotate: d.r * ee, scale: 1 + (d.s - 1) * ee, opacity: 1 - range(p, 0.3, 0.52) });
      });
      gsap.set('.bang__small', { opacity: 1 - range(p, 0.02, 0.2), y: -40 * range(p, 0.02, 0.2) });
      gsap.set('.bang__head', { opacity: 1 - range(p, 0.05, 0.22), y: -60 * range(p, 0.05, 0.22) });
      gsap.set('.bang__hint', { opacity: 1 - range(p, 0, 0.06) });
      const lab = range(p, 0.6, 0.86);
      layerEls.forEach((li, i) => {
        const k = range(lab, i / layerEls.length * 0.6, i / layerEls.length * 0.6 + 0.4);
        const out = range(p, 0.93, 1);
        li.style.opacity = String(Math.min(k * 1.6, 1) * (1 - out));
        li.style.setProperty('--draw', k.toFixed(3));
        li.style.transform = `translate(${(1 - k) * 18}px, -50%)`;
      });
      gsap.set('.bang__name', { opacity: range(p, 0.62, 0.75) * (1 - range(p, 0.93, 1)) });
      gsap.set([bangMedia, '.bang__anatomy'], { scale: 1 + 0.06 * range(p, 0, 1) });
      // particelle: si allargano con l'esplosione e si scaldano
      glState.spread = 1 + 0.7 * range(p, 0.04, 0.7);
      glState.heat = range(p, 0.2, 0.9);
    },
  });
  // parallasse col puntatore (3 piani: video, particelle, testo)
  if (finePointer) {
    const mx = gsap.quickTo(bangMedia, 'x', { duration: 1.2, ease: 'power3' });
    const my = gsap.quickTo(bangMedia, 'y', { duration: 1.2, ease: 'power3' });
    const tx = gsap.quickTo('.bang__title', 'x', { duration: 1, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      mx(-nx * 18); my(-ny * 12); tx(nx * 26);
    }, { passive: true });
  }
}

/* le particelle si vedono nell'hero e nel finale */
if (stage) {
  ScrollTrigger.create({
    trigger: bang, start: 'top top', end: 'bottom top',
    onUpdate: (self) => { if (glState.morph === 0) glState.opacity = 1 - range(self.progress, 0.82, 0.98); },
    onLeave: () => { glState.opacity = 0; },
    onEnterBack: () => { glState.opacity = 1; glState.morph = 0; },
  });
}

/* =========================================================================
   02 · SPLIT
   ========================================================================= */
const split = $('.split');
const splitVideo = $('.split__video');
const splitMedia = $('.split__media');
const splitScrub = scrubber(splitVideo, split);
if (!reducedMotion) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: split, start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.to('.split__curtain--l', { xPercent: -101, duration: 0.14, ease: 'power3.inOut' }, 0)
    .to('.split__curtain--r', { xPercent: 101, duration: 0.14, ease: 'power3.inOut' }, 0)
    .fromTo(splitScrub, { target: 0 }, { target: 1, duration: 0.7 }, 0.08)
    .fromTo('.split__line--1', { clipPath: 'inset(0% 50% 0% 50%)', scale: 0.8 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.3, ease: 'power2.out' }, 0.4)
    .fromTo('.split__line--2', { clipPath: 'inset(0% 50% 0% 50%)', scale: 0.8 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.3, ease: 'power2.out' }, 0.46)
    .to('.split__sub', { opacity: 1, duration: 0.08 }, 0.7)
    .to(splitMedia, { scale: 1.08, duration: 0.84 }, 0)
    .to('.split__door--l', { xPercent: 0, duration: 0.12, ease: 'power3.in' }, 0.88)
    .to('.split__door--r', { xPercent: 0, duration: 0.12, ease: 'power3.in' }, 0.88);
}

/* =========================================================================
   03 · I PANINI DEMO (stile Wild Hop): colore pieno che entra in diagonale,
   nome gigante dietro, foto scontornata che vola dentro e fuori
   ========================================================================= */
const BURGERS = [
  { name: 'Vesuvio', bg: '#BF2D3E', fg: '#F4EBDD', ink: '#F4EBDD', stage: '#BF2D3E', cut: 'media/demo/demo-1-cut.webp' },
  { name: 'Friariello Bomb', bg: '#F4EBDD', fg: '#0E0B0A', ink: '#BF2D3E', stage: '#EDE1CF', cut: 'media/demo/demo-2-cut.webp' },
  { name: 'Chiaia Night', bg: '#1A1412', fg: '#F4EBDD', ink: '#FFC144', stage: '#2A211D', cut: 'media/demo/demo-3-cut.webp' },
  { name: 'Pistacchio Club', bg: '#62BDAA', fg: '#0E0B0A', ink: '#0E0B0A', stage: '#62BDAA', cut: 'media/demo/demo-4-cut.webp' },
  { name: 'Lava Cheese', bg: '#FFC144', fg: '#0E0B0A', ink: '#BF2D3E', stage: '#FFC144', cut: 'media/demo/demo-5-cut.webp' },
];
const demo = $('.demo');
const dms = $$('.dm');
const dmNames = dms.map((d) => $('.dm__name', d));

/* il nome gigante occupa al massimo il 94% della larghezza */
function fitName(el, max = 0.94, cap = 0.24) {
  el.style.setProperty('--fs', '100px');
  const r = document.createRange();
  r.selectNodeContents(el);
  const w = r.getBoundingClientRect().width || 1;
  const vw = window.innerWidth;
  el.style.setProperty('--fs', `${Math.min(vw * cap, (vw * max * 100) / w)}px`);
}
const refitNames = () => { dmNames.forEach((el) => fitName(el)); };
if (document.fonts) document.fonts.ready.then(() => { refitNames(); ScrollTrigger.refresh(); });
window.addEventListener('resize', refitNames);
const dmChars = dmNames.map((el) => { fitName(el); return splitText(el, 'chars'); });

if (!reducedMotion) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: demo, start: 'top top', end: 'bottom bottom', scrub: true } });
  const n = dms.length;
  dms.forEach((dm, i) => {
    const bg = $('.dm__bg', dm), img = $('.dm__img', dm), shadow = $('.dm__shadow', dm);
    const info = [$('.dm__info', dm), $('.dm__ing', dm)];
    const t0 = i;
    const side = i % 2 ? 1 : -1;
    if (i > 0) {
      // colore pieno che entra con un taglio diagonale da destra
      const w = { x: 115 };
      const paint = () => {
        const top = Math.min(100, Math.max(0, w.x + 16)), bot = Math.min(100, Math.max(0, w.x - 16));
        bg.style.clipPath = `polygon(${top}% 0%, 100% 0%, 100% 100%, ${bot}% 100%)`;
      };
      paint();
      tl.to(w, { x: -17, duration: 0.42, ease: 'power2.inOut', onUpdate: paint }, t0 - 0.38);
    }
    const tIn = Math.max(0, t0 - 0.12);
    tl.fromTo(dmChars[i], { yPercent: 105 }, { yPercent: 0, duration: 0.3, stagger: 0.025, ease: 'power3.out' }, tIn)
      .fromTo(img, { yPercent: 70, rotate: 14 * side, scale: 0.78, opacity: 0 }, { yPercent: 0, rotate: 0, scale: 1, opacity: 1, duration: 0.42, ease: 'power3.out' }, tIn)
      .fromTo(shadow, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.42, ease: 'power3.out' }, tIn)
      .fromTo(info, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, stagger: 0.05, ease: 'power3.out' }, tIn + 0.18);
    if (i < n - 1) {
      // uscita: la foto vola via in alto ruotando, il nome sale e sparisce
      tl.to(img, { yPercent: -95, xPercent: -side * 30, rotate: -18 * side, scale: 0.85, duration: 0.36, ease: 'power2.in' }, t0 + 0.6)
        .to(shadow, { scale: 0.2, opacity: 0, duration: 0.25 }, t0 + 0.6)
        .to(dmChars[i], { yPercent: -105, duration: 0.25, stagger: 0.015, ease: 'power2.in' }, t0 + 0.66)
        .to(info, { y: -30, opacity: 0, duration: 0.15 }, t0 + 0.6);
    }
  });
  tl.to({}, { duration: 0.45 }, n - 0.5);
  tl.fromTo('.demo__bar i', { scaleX: 0 }, { scaleX: 1, duration: tl.duration(), ease: 'none' }, 0);
  tl.fromTo('.demo__stamp', { rotate: -20 }, { rotate: 200, duration: tl.duration(), ease: 'none' }, 0);
  // tilt della foto col puntatore
  if (finePointer) {
    const shots = $$('.dm__shot');
    gsap.set(shots, { transformPerspective: 1000 });
    const ry = shots.map((el) => gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3' }));
    const rx = shots.map((el) => gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3' }));
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      ry.forEach((f) => f(nx * 14)); rx.forEach((f) => f(-ny * 10));
    }, { passive: true });
  }
}

/* =========================================================================
   04 · SMASH
   ========================================================================= */
const smash = $('.smash');
const smashScrub = scrubber($('.smash__video'), smash);
const smashWord = $('.smash__word span');
if (!reducedMotion) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: smash, start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.fromTo('.smash__media', { clipPath: 'circle(0% at 50% 42%)' }, { clipPath: 'circle(80% at 50% 42%)', duration: 0.22, ease: 'power2.inOut' }, 0)
    .fromTo(smashScrub, { target: 0 }, { target: 1, duration: 0.85 }, 0.05)
    .fromTo(smashWord, { yPercent: -320, scaleY: 1.15, scaleX: 0.92, autoAlpha: 0 }, { yPercent: 0, scaleY: 1, scaleX: 1, duration: 0.16, ease: 'power3.in' }, 0.18)
    .set(smashWord, { autoAlpha: 1 }, 0.18)
    .to(smashWord, { scaleY: 0.38, scaleX: 1.3, duration: 0.05, ease: 'expo.out' }, 0.34)
    .to(smashWord, { scaleY: 0.5, scaleX: 1.22, duration: 0.1, ease: 'power2.out' }, 0.39)
    .to(smashWord, { opacity: 0, yPercent: 30, duration: 0.12 }, 0.86);
}

/* marquee che seguono la velocità dello scroll (e cambiano verso) */
$$('.marquee__row').forEach((row, k) => {
  const span = row.firstElementChild;
  row.appendChild(span.cloneNode(true)).setAttribute('aria-hidden', 'true');
  let x = 0; let dir = k % 2 ? 1 : -1;
  gsap.ticker.add((t, dt) => {
    const v = lenis ? lenis.velocity : 0;
    if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
    const speed = (40 + Math.min(600, Math.abs(v) * 22)) * (reducedMotion ? 0 : 1);
    x += dir * speed * (dt / 1000);
    const w = span.offsetWidth || 1;
    if (x <= -w) x += w; if (x > 0) x -= w;
    row.style.transform = `translate3d(${x}px,0,0)`;
  });
});

/* =========================================================================
   05 · GIRA: scatole Tortora su un piatto girevole (spin.js)
   ========================================================================= */
const spinSec = $('.spin');
const spinName = $('.spin__name');
const spinNow = $('.spin__now');
function spinPaint(i) {
  const b = BURGERS[i];
  spinSec.style.setProperty('--spin-bg', b.stage);
  spinSec.style.setProperty('--spin-fg', b.fg);
  spinName.textContent = b.name;
  fitName(spinName, 0.96, 0.22);
  $('b', spinNow).textContent = `0${i + 1}`;
  $('span', spinNow).textContent = b.name;
  if (!reducedMotion) gsap.fromTo(spinName, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
}
spinPaint(0);
if (hasGL) {
  import('./spin.js')
    .then(({ initSpin }) => initSpin(spinSec, BURGERS, { gsap, isMobile, reducedMotion, onChange: spinPaint }))
    .catch((err) => { console.warn(err); document.documentElement.classList.add('no-webgl-logo'); });
}

/* =========================================================================
   06 · SEDI
   ========================================================================= */
const sedi = $('.sedi');
const sediScrub = scrubber($('.sedi__video'), sedi);
if (!reducedMotion) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sedi, start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.fromTo(sediScrub, { target: 0 }, { target: 1, duration: 1 }, 0)
    .from('.sedi__title span', { yPercent: 100, opacity: 0, duration: 0.12, ease: 'power3.out' }, 0.02)
    .from('.sedi__title small', { opacity: 0, duration: 0.08 }, 0.1)
    .from('.sede--a', { x: -80, opacity: 0, duration: 0.16, ease: 'power3.out' }, 0.14)
    .from('.sede--b', { x: 80, opacity: 0, duration: 0.16, ease: 'power3.out' }, isMobile ? 0.5 : 0.32)
    .to('.sede--a', { x: isMobile ? -60 : 0, opacity: isMobile ? 0 : 1, duration: 0.12 }, isMobile ? 0.42 : 0.9)
    .fromTo('.sedi__media', { scale: 1.15 }, { scale: 1, duration: 1 }, 0);
}

/* =========================================================================
   08 · FINALE: le briciole diventano il logo
   ========================================================================= */
const fine = $('.fine');
if (!reducedMotion) {
  const copyEls = ['.fine__pick', '.fine__co', '.fine__cta', '.fine__addr'];
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: fine, start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.from(copyEls[0], { opacity: 0, y: 30, duration: 0.1 }, 0.02)
    .from(copyEls[1], { opacity: 0, yPercent: 60, duration: 0.14, ease: 'power3.out' }, 0.05)
    .from([copyEls[2], copyEls[3]], { opacity: 0, y: 30, duration: 0.12, stagger: 0.05 }, 0.55);
  if (stage) {
    ScrollTrigger.create({
      trigger: fine, start: 'top bottom', end: 'bottom bottom',
      onUpdate: (self) => {
        placeLogo();
        const p = self.progress;
        glState.opacity = range(p, 0.05, 0.25);
        glState.burst = 1;
        glState.spread = 1.5 - 0.5 * range(p, 0.2, 0.6);
        glState.heat = 0.6;
        glState.morph = range(p, 0.3, 0.78);
      },
      onLeaveBack: () => { glState.opacity = 0; glState.morph = 0; },
    });
  }
}
if (!stage) document.documentElement.classList.add('no-webgl-logo');

/* =========================================================================
   Comuni: reveal, nav, magneti, cursore, layout
   ========================================================================= */
autoReveal();
gsap.to('.nav__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

if (finePointer && !reducedMotion) {
  $$('.magnet').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  customCursor();
}

function layout() {
  layoutBang();
  placeFrame(splitVideo, splitMedia);
  placeLogo();
}
layout();
window.addEventListener('resize', () => { layout(); ScrollTrigger.refresh(); });

if (reducedMotion) {
  layerEls.forEach((li) => { li.style.opacity = '1'; li.style.setProperty('--draw', '1'); });
  $$('.split__line').forEach((l) => { l.style.clipPath = 'none'; });
  $('.split__sub').style.opacity = '1';
}

/* =========================================================================
   Avvio: loader, poi il wow d'ingresso (< 2 s)
   ========================================================================= */
boot([mediaReady(bangVideo), logoReady], {
  onReady: () => {
    layout();
    ScrollTrigger.refresh();
    if (reducedMotion) { glState.burst = 1; return; }
    const intro = gsap.timeline({ delay: 0.15 });
    intro.from('.bang__logo img', { scale: 0.6, opacity: 0, duration: 1.1, ease: 'expo.out' }, 0)
      .from('.bang__lead', { opacity: 0, y: 12, duration: 0.8, ease: 'power3.out' }, 0.25)
      .from(bigChars, { y: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.035 }, 0.1)
      .from('.bang__small', { opacity: 0, y: 14, duration: 0.8, ease: 'power3.out' }, 0.3)
      .from(bangMedia, { scale: 1.18, opacity: 0, duration: 1.6, ease: 'expo.out' }, 0)
      .to(glState, { burst: 1, duration: 2.2, ease: 'expo.out' }, 0.05)
      .from('.nav', { opacity: 0, y: -20, duration: 0.8, ease: 'power3.out' }, 0.6);
  },
});
