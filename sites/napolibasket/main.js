// Napoli Basket — "Il basket è Napoli"
// Regia:
// 1. HERO: la squadra si accende al neon davanti al Golfo, poi i giocatori "escono" dal contorno.
// 2. PARTITA: barra della prossima partita e accessi rapidi, come da mockup.
// 3. INTERMEZZO: uno sciame di particelle forma il pallone, che si dissolve e ridisegna il Vesuvio.
// 4. ROSA: card grande al centro, laterali appena visibili; la card si costruisce, il neon disegna
//    la sagoma, il giocatore esce; tra foto 1 e foto 2 passa una linea di scansione luminosa.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, boot, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';
import { PLAYERS } from './players.js';
import { LBA, EURO } from './standings.js';
import { initSound, whoosh, scan, open as sfxOpen } from './sound.js';
import { initFlight } from './flight.js';
import { initFormazione } from './fx-formazione.js';
import { initTiro } from './fx-tiro.js';
import { initStemma } from './fx-stemma.js';
import { initParquet } from './fx-parquet.js';
import { introLoader } from './loader.js';
import { veilOut, veilReset } from './transition.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const finePointer = window.matchMedia('(pointer: fine)').matches;
const CYAN = '#2bbcf0';
// quote (px) dei piani di ogni card: fondo → numero → giocatore → velatura → nome
const DEPTH = { frame: 0, border: 4, water: 10, num: 24, logo: 34, fig: 0, figOut: 56, shade: 72, info: 92, dim: 112 };
const US = 'NAP'; // sigla del Napoli nelle classifiche
const clip = (top, bottom) => `inset(${top}% 0% ${bottom}% 0%)`;


const lenis = smoothScroll();
customCursor();
initSound();

// ------------------------------------------------------------------
// Profilo del Vesuvio misurato sulle due foto del Golfo (coordinate UV dell'immagine)
// ------------------------------------------------------------------
const RIDGE = {
  wide: { aspect: 2400 / 1357, crater: 0.815, base: 0.47, pts: [
    [0.44, 0.47], [0.50, 0.44], [0.55, 0.415], [0.594, 0.397], [0.623, 0.379], [0.652, 0.357], [0.681, 0.334],
    [0.695, 0.33], [0.71, 0.34], [0.739, 0.352], [0.768, 0.343], [0.797, 0.321], [0.815, 0.312], [0.826, 0.316],
    [0.855, 0.334], [0.884, 0.36], [0.913, 0.378], [0.942, 0.393], [0.97, 0.40], [1.0, 0.41]] },
  tall: { aspect: 679 / 1200, crater: 0.59, base: 0.645, pts: [
    [0.0, 0.64], [0.08, 0.625], [0.18, 0.60], [0.28, 0.585], [0.354, 0.58], [0.40, 0.584], [0.45, 0.588],
    [0.52, 0.575], [0.59, 0.568], [0.64, 0.575], [0.72, 0.592], [0.82, 0.61], [0.92, 0.625], [1.0, 0.635]] },
};

const chars = prepChars();
const deck = buildDeck();
buildSquad();
buildStats();
buildStandings();
pageLinks();
const heroReady = prepHero();

const webgl = webglAvailable();
if (!webgl) noWebGLFallback();
const gl = webgl ? runExperience() : null;

// Loader: quando la pagina è pronta si chiude con lampo + lame, e mentre le lame si aprono parte l'hero
const loader = introLoader();
boot([heroReady, document.fonts.ready.catch(() => {})], {
  onReady: () => {
    loader.finish().then(() => {
      heroIntro();
      if (gl) gl.start();
    });
  },
});

scrollScenes();
buildHome();
// se l'altezza della pagina cambia dopo il calcolo (font, immagini, testi generati), si rimisurano le scene:
// altrimenti lo scorrimento orizzontale dell'arena si fermerebbe prima dell'ultimo pannello
{
  let lastH = 0, rt;
  new ResizeObserver(() => {
    const h = document.body.scrollHeight;
    if (Math.abs(h - lastH) < 2) return;
    lastH = h; clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 200);
  }).observe(document.body);
}
magnetic();
tilt();
navSpy();
countdown();

// ==================================================================
// Contorno neon della sagoma (canvas 2D, dal canale alfa del ritaglio)
// ==================================================================
function drawNeon(target, img, w, h, { thick = 4, blur = 16, color = CYAN } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  // 1. sagoma piena bianca
  const [sil, s] = mk();
  s.drawImage(img, 0, 0, w, h);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#fff'; s.fillRect(0, 0, w, h);
  // 2. dilatazione meno sagoma = anello attorno al corpo
  const [ring, r] = mk();
  for (let a = 0; a < 24; a++) {
    const t = (a / 24) * Math.PI * 2;
    r.drawImage(sil, Math.cos(t) * thick, Math.sin(t) * thick);
  }
  r.globalCompositeOperation = 'destination-out';
  r.drawImage(sil, 0, 0);
  // 3. anima bianca + alone colorato
  const [tint, tc] = mk();
  tc.drawImage(ring, 0, 0);
  tc.globalCompositeOperation = 'source-in';
  tc.fillStyle = color; tc.fillRect(0, 0, w, h);
  target.width = w; target.height = h;
  const o = target.getContext('2d');
  o.clearRect(0, 0, w, h);
  o.shadowColor = color;
  o.shadowBlur = blur * 2; o.drawImage(tint, 0, 0);
  o.shadowBlur = blur; o.drawImage(tint, 0, 0);
  o.shadowBlur = 0;
  o.globalCompositeOperation = 'lighter';
  o.globalAlpha = 0.85; o.drawImage(ring, 0, 0);
}

function loadImg(img) {
  if (img.complete && img.naturalWidth) return Promise.resolve(img);
  return new Promise((res) => {
    img.addEventListener('load', () => res(img), { once: true });
    img.addEventListener('error', () => res(null), { once: true });
  });
}

// ==================================================================
// HERO
// ==================================================================
function prepHero() {
  const figs = $$('[data-hp]');
  return Promise.all(figs.map(async (f) => {
    const img = await loadImg($('img', f));
    if (img) drawNeon($('canvas', f), img, 688, 1024, { thick: 6, blur: 18 });
  }));
}

function heroIntro() {
  const center = $('.hp--c'), sides = [$('.hp--l'), $('.hp--r')];
  const order = [center, ...sides];
  if (reducedMotion) {
    gsap.set('.hp__neon', { opacity: 0 });
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  gsap.set('.hp__img', { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.hp__neon', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 });
  gsap.set('.hero__slashes i', { clipPath: 'inset(100% 0% 0% 0%)' });
  tl.from('.nav', { y: -30, autoAlpha: 0, duration: 0.9 }, 0)
    .to('.hero__slashes i', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, stagger: 0.12, ease: 'expo.inOut' }, 0.1)
    .from('.layer--gulf picture', { scale: 1.12, duration: 3.2, ease: 'power2.out', transformOrigin: '50% 40%' }, 0);
  // neon: il contorno sale dal basso, sfarfalla e si accende
  order.forEach((f, i) => {
    const neon = $('.hp__neon', f), img = $('.hp__img', f);
    const at = 0.25 + i * 0.28;
    tl.to(neon, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power2.inOut' }, at)
      .to(neon, { keyframes: { opacity: [1, 0.2, 1, 0.35, 1] }, duration: 0.45, ease: 'none' }, at + 0.7)
      // il giocatore esce dal contorno: maschera che sale + lampo di luce
      .fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', filter: `brightness(3) saturate(0)` },
        { clipPath: 'inset(0% 0% 0% 0%)', filter: f === center ? 'brightness(1) saturate(1)' : 'brightness(0.72) saturate(0.85)', duration: 1, ease: 'power3.inOut' }, at + 1.1)
      // il contorno serve solo all'ingresso: poi si spegne e il giocatore resta pulito, senza bordi
      .to(neon, { opacity: 0, duration: 0.8 }, at + 1.8);
  });
  tl.from(chars.hero, { yPercent: 110, duration: 1.1, stagger: 0.03, ease: 'expo.out' }, 0.6)
    .from('[data-intro]', { y: 30, autoAlpha: 0, duration: 1, stagger: 0.12 }, 1.1);

  // parallasse col puntatore (desktop) e con lo scroll
  if (finePointer) {
    const movers = $$('[data-hp]').map((f) => ({ d: parseFloat(f.dataset.depth), x: gsap.quickTo(f, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(f, 'y', { duration: 0.9, ease: 'power3' }) }));
    const sl = gsap.quickTo('.hero__slashes', 'x', { duration: 1.2, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      movers.forEach((m) => { m.x(nx * 34 * m.d); m.y(ny * 14 * m.d); });
      sl(nx * -40);
    });
  }
}

// ==================================================================
// Scene allo scroll (DOM)
// ==================================================================
function scrollScenes() {
  if (reducedMotion) return;
  // HERO in uscita: la squadra sale più lenta, il testo se ne va
  gsap.to('.hero__team', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__copy', { yPercent: -18, autoAlpha: 0, ease: 'power1.in', scrollTrigger: { trigger: '#hero', start: '35% top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__slashes', { yPercent: -25, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });

  // PARTITA
  gsap.from('.fixture', { y: 60, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.fixture', start: 'top 92%' } });
  gsap.from('.team img', { rotateY: (i) => (i ? -540 : 540), scale: 0.3, autoAlpha: 0, duration: 1.6, ease: 'expo.out', stagger: 0.15, scrollTrigger: { trigger: '.fixture', start: 'top 85%' } });
  gsap.from('.fixture__vs', { scale: 0, rotate: -30, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: '.fixture', start: 'top 85%' } });
  gsap.from('.tile', { y: 70, autoAlpha: 0, rotateX: -25, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.tiles', start: 'top 92%' } });

  // ROSA: maschera circolare sul pubblico, titolo
  const crowd = $('.layer--crowd'), gulf = $('.layer--gulf');
  const iris = { p: 0 };
  gsap.to(iris, {
    p: 1, ease: 'power2.in',
    scrollTrigger: { trigger: '#rosa', start: 'top bottom', end: 'top 35%', scrub: true },
    onUpdate: () => {
      crowd.style.clipPath = `circle(${iris.p * 80}% at 50% 55%)`;
      gulf.style.visibility = iris.p >= 1 ? 'hidden' : 'visible';
    },
  });
  gsap.from(chars.roster, { yPercent: 110, duration: 0.8, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: '#rosa', start: 'top 85%' } });
  gsap.from('.roster__intro .kicker, .roster__lead, .roster__all', { y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '#rosa', start: 'top 80%' } });

  // STAGIONE
  gsap.from('.season__row li', { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.season', start: 'top 85%' } });
}

// ==================================================================
// INTERMEZZO WebGL: sciame → pallone → Vesuvio
// ==================================================================
function runExperience() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], exposure: 1.05, dprMax: 1.5 });
  const { scene, camera, renderer } = stage;
  renderer.toneMapping = THREE.NoToneMapping;

  const rig = {
    // il pallone nasce grande in basso, sotto la barra della partita (come nel mockup), dietro i giocatori
    intro: 0, dissolve: 1, m2: 0, swarmAlpha: 0.7, burst: 0,
    ballX: 0, ballY: isMobile ? -3.5 : -3.9, ballScale: isMobile ? 1.15 : 1.8,
    spinBoost: 0, camZ: 10, light: 0,
  };

  // ---------------- pallone olografico: nucleo con lo stemma (immagine Higgsfield) + fulmini 3D ----------------
  // Niente cuoio: la sfera è fatta dai puntini dello sciame; al centro brilla il pallone-ologramma con lo stemma,
  // attraversato da archi elettrici che si rigenerano a ogni scarica.
  const R = 1.35;
  const ball = new THREE.Group();
  ball.rotation.set(0.35, 0, 0.5);
  scene.add(ball);

  const coreTex = new THREE.TextureLoader().load('media/hero/ball-core.webp');
  coreTex.colorSpace = THREE.SRGBColorSpace;
  const coreUniforms = { uMap: { value: coreTex }, uAlpha: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 } };
  const core = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      // somma pura (anche sull'alfa): il nero dell'immagine resta trasparente sulla foto del Golfo sotto il canvas
      uniforms: coreUniforms, transparent: true, depthWrite: false, premultipliedAlpha: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform float uAlpha, uFlash, uTime; varying vec2 vUv;
        void main(){
          vec2 c = vUv - 0.5; float r = length(c);
          // piccolo glitch orizzontale durante la scarica
          float band = step(0.985, fract(sin(floor(vUv.y * 60.0) * 91.7 + floor(uTime * 24.0)) * 4375.85));
          vec2 uv = vUv + vec2(band * uFlash * 0.02, 0.0);
          vec3 col = texture2D(uMap, uv).rgb;
          float mask = smoothstep(0.5, 0.43, r);
          // dissolvenza a macchie con bordo che brucia in ciano (come si sgretola nel Vesuvio)
          vec2 q = vUv * 16.0; vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
          float hh = mix(mix(fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5), f.x),
                         mix(fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5), fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5), f.x), f.y);
          float th = (1.0 - uAlpha) * 1.1 - 0.05;
          if (hh < th) discard;
          float burn = 1.0 - smoothstep(0.0, 0.035, hh - th);
          float scan = 0.9 + 0.1 * sin(vUv.y * 420.0 + uTime * 6.0);
          col *= scan * (0.85 + uFlash * 1.6);
          col += vec3(0.6, 0.9, 1.0) * uFlash * 0.35 * smoothstep(0.45, 0.0, r);
          col = mix(col, vec3(0.45, 0.9, 1.0) * 2.0, burn * step(0.001, th) * smoothstep(0.43, 0.38, r));
          col *= mask;
          gl_FragColor = vec4(col, max(col.r, max(col.g, col.b)));
        }`,
    }),
  );
  core.renderOrder = 1;
  scene.add(core);

  // fulmini: polilinee spezzate tra due punti della superficie, rigenerate a ogni scarica
  const ARCS = 5, SEG = 22;
  const arcGeo = new THREE.BufferGeometry();
  const arcPos = new Float32Array(ARCS * 3 * SEG * 2 * 3); // 3 copie sfalsate per dare spessore
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
  const arcMat = new THREE.LineBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const arcs = new THREE.LineSegments(arcGeo, arcMat);
  arcs.frustumCulled = false;
  ball.add(arcs);
  const rndDir = () => { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, q = Math.sqrt(1 - u * u); return new THREE.Vector3(q * Math.cos(t), u, q * Math.sin(t)); };
  function strikeArcs() {
    let k = 0;
    for (let a = 0; a < ARCS; a++) {
      const A = rndDir(), B = A.clone().add(rndDir().multiplyScalar(1.1)).normalize();
      const pts = [];
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG;
        const d = A.clone().lerp(B, t).normalize();
        const jit = Math.sin(t * Math.PI) * 0.16;
        d.x += (Math.random() - 0.5) * jit; d.y += (Math.random() - 0.5) * jit; d.z += (Math.random() - 0.5) * jit;
        pts.push(d.normalize().multiplyScalar(R * (1.04 + Math.random() * 0.05)));
      }
      for (let c = 0; c < 3; c++) {
        const o = (c - 1) * 0.008;
        for (let i = 0; i < SEG; i++) {
          arcPos.set([pts[i].x + o, pts[i].y + o, pts[i].z], k); k += 3;
          arcPos.set([pts[i + 1].x + o, pts[i + 1].y + o, pts[i + 1].z], k); k += 3;
        }
      }
    }
    arcGeo.attributes.position.needsUpdate = true;
  }
  strikeArcs();
  let flash = 0, nextStrike = 0.8;

  // esplosione: il pallone, arrivato in basso a destra, scoppia in scintille che si allargano e ricadono
  const NB = isMobile ? 600 : 1200;
  const bGeo = new THREE.BufferGeometry();
  const bDir = new Float32Array(NB * 3), bSeed = new Float32Array(NB);
  for (let i = 0; i < NB; i++) {
    const d = rndDir().multiplyScalar(0.35 + Math.pow(Math.random(), 0.6));
    bDir.set([d.x, d.y, d.z], i * 3); bSeed[i] = Math.random();
  }
  bGeo.setAttribute('position', new THREE.BufferAttribute(bDir, 3));
  bGeo.setAttribute('aSeed', new THREE.BufferAttribute(bSeed, 1));
  const burstUniforms = { uC: { value: new THREE.Vector3() }, uB: { value: 0 }, uR: { value: R }, uPR: { value: renderer.getPixelRatio() } };
  const burst = new THREE.Points(bGeo, new THREE.ShaderMaterial({
    uniforms: burstUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSeed; uniform vec3 uC; uniform float uB, uR, uPR; varying float vA; varying vec3 vCol;
      void main(){
        float b = uB;
        vec3 p = uC + position * uR * (1.0 + b * (2.5 + aSeed * 3.0));
        p.y -= b * b * (0.8 + aSeed * 1.4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (90.0 + aSeed * 120.0) * uPR * (1.0 - b * 0.5) / -mv.z;
        vA = b > 0.001 ? pow(1.0 - b, 1.2) * 1.6 : 0.0;
        vCol = mix(vec3(1.0), vec3(0.17, 0.74, 0.94), aSeed);
      }`,
    fragmentShader: /* glsl */`
      varying float vA; varying vec3 vCol;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c, c); if (d > 0.25) discard;
        float f = exp(-d * 12.0); gl_FragColor = vec4(vCol * f, f * vA); }`,
  }));
  burst.frustumCulled = false;
  scene.add(burst);

  // ---------------- sciame di particelle (polvere → pallone → Vesuvio) ----------------
  const N = isMobile ? 3600 : 9000;
  const g = new THREE.BufferGeometry();
  const aChaos = new Float32Array(N * 3), aBall = new Float32Array(N * 3), aVes = new Float32Array(N * 3);
  const aRnd = new Float32Array(N * 3), aInfo = new Float32Array(N * 4); // seed, cucitura, tipo vesuvio, u
  const seamDir = () => {
    const k = Math.random();
    const t = Math.random() * Math.PI * 2;
    if (k < 0.25) return [0, Math.cos(t), Math.sin(t)];
    if (k < 0.5) return [Math.cos(t), 0, Math.sin(t)];
    for (let i = 0; i < 20; i++) {
      const x = (Math.random() * 2 - 1) * 0.8;
      const z = 0.42 + 0.42 * x * x;
      const y2 = 1 - x * x - z * z;
      if (y2 > 0) return [x, (Math.random() < 0.5 ? -1 : 1) * Math.sqrt(y2), (Math.random() < 0.5 ? -1 : 1) * z];
    }
    return [0, 1, 0];
  };
  for (let i = 0; i < N; i++) {
    const seamPt = Math.random() < 0.42;
    let d;
    if (seamPt) d = seamDir();
    else { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); d = [s * Math.cos(t), u, s * Math.sin(t)]; }
    const r = seamPt ? R * 1.012 : R * (1.05 + Math.pow(Math.random(), 2.2) * 0.55);
    aBall.set([d[0] * r, d[1] * r, d[2] * r], i * 3);
    aChaos.set([(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, -14 + Math.random() * 20], i * 3);
    aRnd.set([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], i * 3);
    aInfo.set([Math.random(), seamPt ? 1 : 0, 0, 0], i * 4);
  }
  g.setAttribute('position', new THREE.BufferAttribute(aBall, 3));
  g.setAttribute('aChaos', new THREE.BufferAttribute(aChaos, 3));
  g.setAttribute('aBall', new THREE.BufferAttribute(aBall, 3));
  const vesAttr = new THREE.BufferAttribute(aVes, 3);
  g.setAttribute('aVes', vesAttr);
  g.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 3));
  const infoAttr = new THREE.BufferAttribute(aInfo, 4);
  g.setAttribute('aInfo', infoAttr);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);

  const swarmUniforms = {
    uTime: { value: 0 }, uIntro: { value: 0 }, uM2: { value: 0 }, uAlpha: { value: 1 },
    uBallM: { value: new THREE.Matrix4() },
    uPR: { value: renderer.getPixelRatio() }, uSize: { value: isMobile ? 34 : 38 },
    uCrater: { value: new THREE.Vector3() },
  };
  const swarm = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: swarmUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aChaos; attribute vec3 aBall; attribute vec3 aVes; attribute vec3 aRnd; attribute vec4 aInfo;
      uniform float uTime, uIntro, uM2, uPR, uSize; uniform mat4 uBallM; uniform vec3 uCrater;
      varying vec3 vCol; varying float vA;
      float ease(float x){ return x < 0.5 ? 4.0*x*x*x : 1.0 - pow(-2.0*x + 2.0, 3.0) / 2.0; }
      void main(){
        float s = aInfo.x; float seam = aInfo.y; float vk = aInfo.z; float vu = aInfo.w;
        float k1 = ease(clamp(uIntro * 1.7 - s * 0.7, 0.0, 1.0));
        float k2 = ease(clamp(uM2 * 1.6 - s * 0.6, 0.0, 1.0));
        vec3 bw = (uBallM * vec4(aBall, 1.0)).xyz;
        bw += normalize(bw - (uBallM * vec4(0.0,0.0,0.0,1.0)).xyz) * (1.0 - seam) * sin(uTime * 1.3 + s * 30.0) * 0.06;
        vec3 vw = aVes;
        if (vk > 1.5) { float t = fract(uTime * 0.12 + s * 7.0); vw = uCrater + vec3(aRnd.x * 1.6 * t, t * 2.6, aRnd.z * 0.4); }
        // polvere sospesa che deriva lentamente
        vec3 ch = aChaos + vec3(sin(uTime * 0.15 + s * 40.0) * 0.6, cos(uTime * 0.12 + s * 30.0) * 0.4, 0.0);
        vec3 p = mix(ch, bw, k1);
        p = mix(p, vw, k2);
        float tr = sin(k1 * 3.14159) + sin(k2 * 3.14159) * 1.4;
        p += aRnd * tr * 1.6 + vec3(sin(uTime * 0.9 + s * 50.0), cos(uTime * 0.7 + s * 40.0), 0.0) * tr * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float big = mix(0.55 + seam * 0.6, vk > 0.5 && vk < 1.5 ? 0.45 : 1.0, k2);
        gl_PointSize = uSize * uPR * big * (0.55 + 0.9 * fract(s * 13.7)) / -mv.z;
        float wave = 0.5 + 0.5 * sin(vu * 34.0 - uTime * 2.4);
        vec3 cyan = vec3(0.17, 0.74, 0.94);
        vec3 col = mix(vec3(1.0), cyan, 0.35 + 0.5 * fract(s * 7.3));
        col = mix(col, mix(cyan, vec3(1.0), wave * (vk < 0.5 ? 0.9 : 0.3)), k2);
        vCol = col;
        float a = mix(0.25 + seam * 0.75, vk > 0.5 && vk < 1.5 ? 0.22 : 0.95, k2);
        a *= mix(1.0, 0.75 + 0.25 * wave, k2);
        if (vk > 1.5) a *= (1.0 - fract(uTime * 0.12 + s * 7.0)) * k2;
        vA = a * (0.35 + 0.65 * k1);
      }`,
    fragmentShader: /* glsl */`
      uniform float uAlpha; varying vec3 vCol; varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        if (d > 0.25) discard;
        float f = exp(-d * 14.0);
        gl_FragColor = vec4(vCol * f, f * vA * uAlpha);
      }`,
  }));
  swarm.frustumCulled = false;
  scene.add(swarm);

  // ---------------- profilo del Vesuvio in coordinate mondo (allineato alla foto in "cover") ----------------
  function layoutVesuvius() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const prof = vw <= 760 ? RIDGE.tall : RIDGE.wide;
    const iw = prof.aspect, ih = 1;
    const sc = Math.max(vw / iw, vh / ih);
    const ox = (vw - iw * sc) / 2, oy = (vh - ih * sc) / 2;
    const H = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
    const W = H * (vw / vh);
    const toWorld = (u, v) => [((ox + u * iw * sc) / vw - 0.5) * W, -((oy + v * ih * sc) / vh - 0.5) * H];
    const pts = prof.pts;
    const ridgeAt = (u) => {
      for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) {
        const [u0, v0] = pts[i - 1], [u1, v1] = pts[i];
        return v0 + (v1 - v0) * ((u - u0) / (u1 - u0));
      }
      return pts[pts.length - 1][1];
    };
    const u0 = pts[0][0], u1 = pts[pts.length - 1][0];
    const [cx, cy] = toWorld(prof.crater, ridgeAt(prof.crater));
    swarmUniforms.uCrater.value.set(cx, cy, 0.1);
    for (let i = 0; i < N; i++) {
      const k = Math.random();
      const u = u0 + Math.random() * (u1 - u0);
      const rv = ridgeAt(u);
      let v, kind;
      if (k < 0.58) { v = rv + (Math.random() - 0.5) * 0.004; kind = 0; }
      else if (k < 0.93) { v = rv + Math.pow(Math.random(), 2.4) * (prof.base - rv); kind = 1; }
      else { v = rv; kind = 2; }
      const [x, y] = toWorld(u, v);
      aVes.set([x, y, (Math.random() - 0.5) * (kind === 0 ? 0.12 : 0.5)], i * 3);
      aInfo[i * 4 + 2] = kind;
      aInfo[i * 4 + 3] = u;
    }
    vesAttr.needsUpdate = true;
    infoAttr.needsUpdate = true;
  }
  layoutVesuvius();
  stage.onResize(() => { layoutVesuvius(); swarmUniforms.uPR.value = renderer.getPixelRatio(); });

  // ---------------- regia allo scroll ----------------
  // costruzione: da desktop il pallone si forma subito sotto la barra della partita; da mobile con lo scroll
  if (reducedMotion) {
    gsap.set(rig, { intro: 1, dissolve: 0 });
  } else if (!isMobile) {
    gsap.to(rig, { intro: 1, duration: 2.6, delay: 1.4, ease: 'power2.inOut' });
    gsap.to(rig, { dissolve: 0, duration: 1.2, delay: 2.4, ease: 'power2.out', onStart: () => { flash = 1; strikeArcs(); } });
  } else {
    gsap.timeline({ scrollTrigger: { trigger: '#partita', start: 'top 80%', end: 'bottom 40%', scrub: 0.8 } })
      .to(rig, { intro: 1, duration: 1, ease: 'power2.inOut' }, 0)
      .to(rig, { dissolve: 0, duration: 0.5, ease: 'power2.out' }, 0.5);
  }

  const lines = $$('.chapter__big > span');
  const lineChars = lines.map((l) => $$('.c', l));
  // "squadra" fa da porta verso la rosa: la riga si ingrandisce a partire dalla Q e ci si passa attraverso
  const qOrigin = () => {
    const q = lineChars[1].find((c) => c.textContent.toUpperCase() === 'Q');
    if (!q) return '30% 55%';
    const lr = lines[1].getBoundingClientRect(), qr = q.getBoundingClientRect();
    return `${((qr.left + qr.width / 2 - lr.left) / lr.width) * 100}% ${((qr.top + qr.height * 0.55 - lr.top) / lr.height) * 100}%`;
  };
  const ballTl = gsap.timeline({ scrollTrigger: { trigger: '#pallone', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } });
  ballTl
    // 1. il pallone sale al centro e si accende
    .to(rig, { ballX: 0, ballY: 0, ballScale: isMobile ? 0.8 : 1.35, camZ: 8.4, spinBoost: 5, light: 1, swarmAlpha: 1, duration: 0.22, ease: 'power2.inOut' }, 0.02)
    .call(() => { flash = 1.4; strikeArcs(); }, null, 0.2)
    // 2. i puntini lasciano il pallone e disegnano il Vesuvio; il pallone (intero) scende in basso a destra
    .to(rig, { m2: 1, camZ: 10, duration: 0.2, ease: 'power1.inOut' }, 0.3)
    .to(rig, { ballX: isMobile ? 0.62 : 2.75, ballY: isMobile ? -2.05 : -1.5, ballScale: isMobile ? 0.42 : 0.6, spinBoost: 2, light: 0, duration: 0.2, ease: 'power2.inOut' }, 0.3)
    .fromTo('.ball__chapter', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.4)
    .from(lineChars[0], { yPercent: 110, duration: 0.08, stagger: 0.004, ease: 'power3.out' }, 0.4)
    // 3. lì scoppia: lampo, scintille, e dall'esplosione esce "Una squadra."
    .call(() => { flash = 2.2; strikeArcs(); }, null, 0.53)
    .to(rig, { dissolve: 1, duration: 0.05, ease: 'power2.in' }, 0.53)
    .fromTo(rig, { burst: 0 }, { burst: 1, duration: 0.16, ease: 'power2.out', immediateRender: false }, 0.53)
    .from(lineChars[1], { yPercent: 120, scale: 0.4, autoAlpha: 0, duration: 0.08, stagger: 0.005, ease: 'back.out(2)' }, 0.55)
    // 4. passaggio alla rosa attraverso la Q di "squadra"
    // (la rosa sale sopra la coda di questa sezione: arriva mentre "squadra" si apre, senza tempi morti)
    .to(lines[0], { autoAlpha: 0, y: -50, duration: 0.06, ease: 'power2.in' }, 0.64)
    .set(lines[1], { transformOrigin: qOrigin }, 0.64)
    .to(lines[1], { scale: isMobile ? 26 : 18, duration: 0.2, ease: 'power3.in' }, 0.66)
    .to(rig, { swarmAlpha: 0, duration: 0.14, ease: 'power1.in' }, 0.72)
    .to(lines[1], { autoAlpha: 0, duration: 0.04 }, 0.84)
    .to({}, { duration: 0.01 }, 0.87);

  // il canvas si spegne mentre entra la rosa (niente render inutile sotto)
  ScrollTrigger.create({
    trigger: '#rosa', start: 'top 85%', end: 'top 25%',
    onUpdate: (self) => { renderer.domElement.style.opacity = String(1 - self.progress); },
  });

  // ---------------- loop per frame ----------------
  let spin = 0;
  let lastScroll = window.scrollY, vel = 0;
  stage.onFrame((t, dt, ptr) => {
    const sy = window.scrollY;
    vel += ((sy - lastScroll) - vel) * 0.1;
    lastScroll = sy;

    spin += dt * (0.35 + rig.spinBoost * 0.12) + Math.abs(vel) * 0.0009;
    ball.rotation.y = spin;
    ball.rotation.x = 0.35 + Math.sin(t * 0.4) * 0.08;
    const pw = (1 - rig.m2) * (finePointer ? 1 : 0);
    ball.position.set(rig.ballX + ptr.sx * 0.25 * pw, rig.ballY + Math.sin(t * 1.1) * 0.06 + ptr.sy * 0.15 * pw, 0);
    ball.scale.setScalar(rig.ballScale);
    ball.updateMatrixWorld();

    // scariche: a intervalli irregolari i fulmini cambiano forma e il nucleo lampeggia
    const vis = 1 - rig.dissolve;
    nextStrike -= dt;
    if (nextStrike <= 0) { strikeArcs(); flash = 0.55 + Math.random() * 0.45; nextStrike = 0.35 + Math.random() * 1.4; }
    flash *= Math.exp(-dt * 7);
    const flicker = 0.75 + 0.25 * Math.sin(t * 53.0) * Math.sin(t * 31.0);
    arcMat.opacity = vis * Math.min(1, flash * 1.6) * flicker;
    core.position.copy(ball.position);
    core.quaternion.copy(camera.quaternion);
    core.rotateZ(Math.sin(t * 0.5) * 0.05);
    core.scale.setScalar(rig.ballScale * R * 2 / 0.86);
    coreUniforms.uAlpha.value = vis;
    coreUniforms.uFlash.value = flash + rig.light * 0.15 * (1 - rig.m2);
    coreUniforms.uTime.value = t;
    burstUniforms.uB.value = rig.burst;
    burstUniforms.uC.value.copy(ball.position);
    burstUniforms.uR.value = R * rig.ballScale;
    burst.visible = rig.burst > 0.001 && rig.burst < 0.999;

    const pc = finePointer ? 1 - rig.m2 : 0;
    camera.position.set(ptr.sx * 0.3 * pc, ptr.sy * 0.18 * pc, rig.camZ);
    camera.lookAt(0, 0, 0);

    swarmUniforms.uTime.value = t;
    swarmUniforms.uIntro.value = rig.intro;
    swarmUniforms.uM2.value = rig.m2;
    swarmUniforms.uAlpha.value = rig.swarmAlpha;
    swarmUniforms.uBallM.value.copy(ball.matrixWorld);
  });

  return {
    start() {
      if (reducedMotion) gsap.set('.ball__chapter', { autoAlpha: 1 });
    },
  };
}

// ==================================================================
// ROSA: card in profondità (condivise da mazzo e modal)
// ==================================================================
// Ogni card è un piccolo palco 3D: fondo, numero, giocatore, velatura e nome stanno a quote diverse;
// il giocatore esce dalla cornice in alto e ai lati, e inclinando la card si muove davanti al fondo.

function makeCard(p, i, parent) {
  const el = document.createElement('article');
  el.className = 'pcard';
  el.setAttribute('aria-label', `#${p.n} ${p.first} ${p.last}, ${p.role}, ${p.nat}`);
  el.innerHTML = `
    <div class="pcard__body">
      <div class="pcard__frame"><span class="pcard__water" aria-hidden="true">${p.n}</span></div>
      <svg class="pcard__border" aria-hidden="true"><rect x="1.25" y="1.25" rx="21" ry="21"></rect></svg>
      <span class="pcard__num" aria-hidden="true">${p.n}</span>
      <img class="pcard__logo" src="media/brand/logo.svg" alt="" width="60" height="60">
      <div class="pcard__fig" aria-hidden="true">
        <canvas></canvas><canvas></canvas>
        <img alt="" decoding="async">
        <img alt="" decoding="async">
        <i class="pcard__scan"></i>
      </div>
      <div class="pcard__shade"></div>
      <div class="pcard__info" aria-hidden="true">
        <span class="pcard__first">${p.first}</span>
        <span class="pcard__last">${p.last}</span>
        <span class="pcard__role">${p.role} · ${p.nat}</span>
      </div>
      ${p.page ? `<a class="pcard__more" href="${p.page}" data-page-link data-label="#${p.n} · ${p.first} ${p.last}" aria-label="Scheda completa di ${p.first} ${p.last}">Scheda <i aria-hidden="true">→</i></a>` : ''}
      <div class="pcard__dim"></div>
    </div>`;
  parent.appendChild(el);
  const q = (s) => el.querySelector(s);
  const [n1, n2] = [...el.querySelectorAll('canvas')];
  const [p1, p2] = [...el.querySelectorAll('.pcard__fig img')];
  p1.src = p.photo; p2.src = p.action;
  const c = {
    i, p, el, body: q('.pcard__body'), frame: q('.pcard__frame'), fig: q('.pcard__fig'),
    imgs: [p1, p2], neons: [n1, n2], rect: q('rect'), scan: q('.pcard__scan'), dim: q('.pcard__dim'),
    info: [...el.querySelectorAll('.pcard__info > span')], num: q('.pcard__num'), water: q('.pcard__water'),
    logo: q('.pcard__logo'), shade: q('.pcard__shade'), border: q('.pcard__border'),
    showing: 0, tl: null, swap: null, sway: null, state: '', len: 0,
  };
  c.neonReady = Promise.all([loadImg(p1), loadImg(p2)]).then(([a, b]) => {
    if (a) drawNeon(n1, a, 480, 697, { thick: 4, blur: 12 });
    if (b) drawNeon(n2, b, 480, 697, { thick: 4, blur: 12 });
  });
  gsap.set(c.frame, { z: DEPTH.frame }); gsap.set(c.border, { z: DEPTH.border });
  gsap.set(c.water, { z: DEPTH.water, xPercent: -50, yPercent: -50 });
  gsap.set(c.num, { z: DEPTH.num }); gsap.set(c.logo, { z: DEPTH.logo });
  gsap.set(c.fig, { z: DEPTH.fig, xPercent: -50 });
  gsap.set(c.shade, { z: DEPTH.shade }); gsap.set(c.el.querySelector('.pcard__info'), { z: DEPTH.info });
  gsap.set(c.dim, { z: DEPTH.dim });
  const more = q('.pcard__more');
  if (more) gsap.set(more, { z: DEPTH.info + 6 });
  c.tiltX = gsap.quickTo(c.body, 'rotationX', { duration: 0.7, ease: 'power3' });
  c.tiltY = gsap.quickTo(c.body, 'rotationY', { duration: 0.7, ease: 'power3' });
  return c;
}

function sizeBorder(c) {
  const w = c.el.offsetWidth, h = c.el.offsetHeight;
  if (!w) return;
  c.rect.setAttribute('width', Math.max(0, w - 2.5));
  c.rect.setAttribute('height', Math.max(0, h - 2.5));
  c.len = 2 * (w + h);
  c.rect.style.strokeDasharray = c.len;
}

// stato "laterale": foto, numero e nome visibili, neon tenue, card un po' più scura e giocatore meno in avanti
function setSide(c, instant, dimLevel = 0.2) {
  const dur = instant ? 0 : 0.5;
  if (c.state === 'side') { gsap.to(c.dim, { opacity: dimLevel, duration: dur, overwrite: true }); return; }
  c.state = 'side';
  c.tl && c.tl.kill(); c.swap && c.swap.kill(); c.sway && c.sway.kill();
  const img = c.imgs[c.showing], neon = c.neons[c.showing];
  gsap.set([c.imgs[1 - c.showing], c.neons[1 - c.showing]], { opacity: 0, clipPath: clip(0, 0) });
  gsap.to(img, { opacity: 1, clipPath: clip(0, 0), filter: 'brightness(1) saturate(1)', duration: dur, overwrite: true });
  gsap.to(neon, { opacity: 0, clipPath: clip(0, 0), duration: dur, overwrite: true });
  gsap.to([...c.info, c.num], { autoAlpha: 1, y: 0, duration: dur, overwrite: true });
  gsap.to([c.frame, c.water, c.logo], { opacity: 1, duration: dur, overwrite: true });
  gsap.to(c.dim, { opacity: dimLevel, duration: dur, overwrite: true });
  gsap.to(c.scan, { opacity: 0, duration: 0.2, overwrite: true });
  gsap.to(c.rect, { strokeDashoffset: 0, opacity: 0.5, duration: dur, overwrite: true });
  gsap.to(c.fig, { z: DEPTH.figOut * 0.4, duration: dur, overwrite: 'auto' });
  gsap.to(c.body, { rotationX: 0, rotationY: 0, duration: dur, overwrite: true });
}

// stato iniziale nascosto (card del modal prima di entrare in vista)
function setHidden(c) {
  c.state = 'hidden';
  gsap.set([...c.imgs, ...c.neons], { opacity: 0, clipPath: clip(0, 0) });
  gsap.set([...c.info, c.num], { autoAlpha: 0 });
  gsap.set(c.frame, { opacity: 0 });
  gsap.set([c.water, c.dim, c.logo], { opacity: 0 });
  gsap.set(c.rect, { opacity: 0 });
}

// la card si costruisce: bordo che si disegna → neon sulla sagoma → il giocatore esce verso chi guarda
function activate(c, { fromScratch = false, onDone } = {}) {
  c.state = 'active';
  c.tl && c.tl.kill(); c.swap && c.swap.kill();
  const img = c.imgs[c.showing], neon = c.neons[c.showing];
  gsap.set([c.imgs[1 - c.showing], c.neons[1 - c.showing]], { opacity: 0 });
  if (reducedMotion) {
    gsap.set(img, { opacity: 1, clipPath: clip(0, 0) });
    gsap.set(neon, { opacity: 0, clipPath: clip(0, 0) });
    gsap.set([...c.info, c.num], { autoAlpha: 1, y: 0 });
    gsap.set([c.frame, c.water, c.logo], { opacity: 1 });
    gsap.set(c.dim, { opacity: 0 });
    gsap.set(c.rect, { strokeDashoffset: 0, opacity: 1 });
    gsap.set(c.fig, { z: DEPTH.figOut });
    onDone && onDone();
    return;
  }
  const scanY = { v: 100 };
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => onDone && onDone() });
  if (fromScratch) tl.timeScale(1.7);
  c.tl = tl;
  if (!fromScratch) {
    // la card arriva al centro già con la foto: il bordo si ridisegna, il neon risale la sagoma,
    // una linea di luce passa sul giocatore e lui viene avanti fuori dalla cornice
    gsap.set(img, { opacity: 1, clipPath: clip(0, 0) });
    tl.to(c.dim, { opacity: 0, duration: 0.5 }, 0)
      .fromTo(c.rect, { strokeDashoffset: c.len, opacity: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 0)
      .fromTo(neon, { clipPath: clip(100, 0), opacity: 1 }, { clipPath: clip(0, 0), duration: 0.6, ease: 'power2.inOut' }, 0.15)
      .to(neon, { keyframes: { opacity: [1, 0.3, 1, 0.5, 0] }, duration: 0.9, ease: 'none' }, 0.65)
      .set(c.scan, { opacity: 1, top: '100%' }, 0.3)
      .fromTo(img, { filter: 'brightness(1) saturate(1)' }, { keyframes: { filter: ['brightness(1.9) saturate(.5)', 'brightness(1) saturate(1)'] }, duration: 0.9, ease: 'power1.inOut' }, 0.3)
      .to(scanY, { v: 0, duration: 0.8, ease: 'power2.inOut', onUpdate: () => { c.scan.style.top = `${scanY.v}%`; } }, 0.3)
      .to(c.scan, { opacity: 0, duration: 0.3 }, 1.0)
      .to(c.fig, { z: DEPTH.figOut, duration: 1.0, ease: 'back.out(1.8)' }, 0.35)
      .fromTo(c.body, { rotationX: 7 }, { rotationX: 0, duration: 1.1, ease: 'elastic.out(1, 0.6)' }, 0.35)
      .fromTo(c.info, { y: 14 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06 }, 0.4);
    return;
  }
  tl.to(c.dim, { opacity: 0, duration: 0.45 }, 0)
    .fromTo(c.rect, { strokeDashoffset: c.len, opacity: 1 }, { strokeDashoffset: 0, duration: fromScratch ? 0.9 : 0.7, ease: 'power2.inOut' }, 0)
    .to([c.water, c.logo], { opacity: 1, duration: 0.6 }, 0.1)
    .set(c.fig, { z: DEPTH.fig }, 0);
  if (fromScratch) tl.fromTo(c.frame, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.7 }, 0);
  tl.set(img, { opacity: 0 }, 0)
    .fromTo(neon, { clipPath: clip(100, 0), opacity: 1 }, { clipPath: clip(0, 0), duration: 0.6, ease: 'power2.inOut' }, 0.25)
    .to(neon, { keyframes: { opacity: [1, 0.25, 1, 0.45, 1] }, duration: 0.4, ease: 'none' }, 0.75)
    .set(img, { opacity: 1, clipPath: clip(100, 0), filter: 'brightness(2.4) saturate(.3)' }, 1.05)
    .set(c.scan, { opacity: 1, top: '100%' }, 1.05)
    .to(scanY, {
      v: 0, duration: 0.8, ease: 'power2.inOut',
      onUpdate: () => { img.style.clipPath = clip(scanY.v, 0); c.scan.style.top = `${scanY.v}%`; },
    }, 1.05)
    // il giocatore si stacca dal fondo e viene avanti, con un piccolo colpo della card
    .to(c.fig, { z: DEPTH.figOut, duration: 1.1, ease: 'back.out(1.8)' }, 1.55)
    .fromTo(c.body, { rotationX: 9 }, { rotationX: 0, duration: 1.2, ease: 'elastic.out(1, 0.6)' }, 1.55)
    .to(img, { filter: 'brightness(1) saturate(1)', duration: 0.8, ease: 'power2.out' }, 1.5)
    .to(c.scan, { opacity: 0, duration: 0.3 }, 1.8)
    .to(neon, { opacity: 0, duration: 0.6 }, 1.7)
    .fromTo(c.num, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7 }, 1.3)
    .fromTo(c.info, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 }, 1.4);
}

// foto 1 ↔ foto 2: linea di scansione dall'alto in basso, il giocatore resta fuori dalla card
function swapPhoto(c, onDone) {
  if (c.state !== 'active' || (c.tl && c.tl.isActive()) || (c.swap && c.swap.isActive())) return;
  const from = c.showing, to = 1 - from;
  const iFrom = c.imgs[from], iTo = c.imgs[to], nFrom = c.neons[from], nTo = c.neons[to];
  c.showing = to;
  scan();
  const y = { v: 0 };
  gsap.set(iTo, { opacity: 1, clipPath: clip(0, 100), filter: 'brightness(1.8) saturate(.6)' });
  gsap.set(nTo, { opacity: 0.85, clipPath: clip(0, 100) });
  gsap.set(c.scan, { opacity: 1, top: '0%' });
  c.swap = gsap.timeline({ onComplete: () => { gsap.set([iFrom, nFrom], { opacity: 0, clipPath: clip(0, 0) }); onDone && onDone(); } })
    .to(y, {
      v: 100, duration: reducedMotion ? 0.01 : 0.95, ease: 'power2.inOut',
      onUpdate: () => {
        const v = y.v;
        iTo.style.clipPath = clip(0, 100 - v); nTo.style.clipPath = clip(0, 100 - v);
        iFrom.style.clipPath = clip(v, 0); nFrom.style.clipPath = clip(v, 0);
        c.scan.style.top = `${v}%`;
      },
    })
    .to(iTo, { filter: 'brightness(1) saturate(1)', duration: 0.6 }, 0.5)
    .to(nTo, { opacity: 0, duration: 0.6 }, 0.6)
    .to(c.scan, { opacity: 0, duration: 0.25 }, 0.85)
    // durante la scansione il giocatore "respira" in avanti
    .to(c.fig, { z: DEPTH.figOut + 10, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: 1 }, 0);
  gsap.fromTo(c.rect, { opacity: 1 }, { opacity: 0.7, duration: 0.9, yoyo: true, repeat: 1 });
}

// inclinazione col puntatore sopra un elemento
function pointerTilt(area, getCard, { x = 16, y = 11 } = {}) {
  if (!finePointer || reducedMotion) return;
  area.addEventListener('pointermove', (e) => {
    const c = getCard(e); if (!c || c.state !== 'active') return;
    const r = c.el.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    c.tiltY(nx * x); c.tiltX(-ny * y);
  });
  area.addEventListener('pointerleave', () => { const c = getCard(); if (c) { c.tiltX(0); c.tiltY(0); } });
}

// da touch: oscillazione lenta, così la profondità si vede anche senza mouse
function idleSway(c) {
  if (finePointer || reducedMotion) return;
  c.sway && c.sway.kill();
  c.sway = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } })
    .fromTo(c.body, { rotationY: -10, rotationX: 4 }, { rotationY: 10, rotationX: -3, duration: 2.6 });
}

// ------------------------------------------------------------------
// Mazzo della sezione "La rosa"
// ------------------------------------------------------------------
function buildDeck() {
  const root = $('[data-deck]');
  const wrap = $('[data-cards]', root);
  const NP = PLAYERS.length;
  $('[data-tot]', root).textContent = String(NP).padStart(2, '0');
  const curEl = $('[data-cur]', root);
  const cards = PLAYERS.map((p, i) => makeCard(p, i, wrap));
  // misura: su desktop entrano 7 card (centrale + 3 per lato), da mobile la centrale + due spicchi
  const measure = () => {
    const W = root.clientWidth;
    const cw = isMobile ? Math.min(window.innerWidth * 0.68, 300) : Math.min(W / 3.3, window.innerHeight * 0.58 * 0.714, 430);
    root.style.setProperty('--cw', `${Math.round(cw)}px`);
    root.style.setProperty('--ch', `${Math.round(cw / 0.714)}px`);
  };
  measure();
  const sizeAll = () => { measure(); cards.forEach(sizeBorder); };
  sizeAll();

  let cur = 0, entered = false, inView = false, lock = 0, autoCall = null;
  const wrapD = (i) => { let d = i - cur; d = ((d % NP) + NP) % NP; if (d > NP / 2) d -= NP; return d; };

  function pose(d) {
    const ad = Math.abs(d), sg = Math.sign(d);
    const cw = cards[0].el.offsetWidth;
    const T = isMobile
      ? [{ x: 0, s: 1, r: 0, o: 1, dim: 0 }, { x: 0.7, s: 0.74, r: 10, o: 1, dim: 0.35 }, { x: 1.15, s: 0.6, r: 14, o: 0, dim: 0.5 }]
      : [{ x: 0, s: 1, r: 0, o: 1, dim: 0 }, { x: 0.62, s: 0.74, r: 8, o: 1, dim: 0.14 }, { x: 1.06, s: 0.6, r: 12, o: 1, dim: 0.3 },
        { x: 1.42, s: 0.5, r: 16, o: 1, dim: 0.45 }, { x: 1.7, s: 0.42, r: 18, o: 0, dim: 0.6 }];
    const t = T[Math.min(ad, T.length - 1)];
    return { x: sg * t.x * cw, scale: t.s, rotationY: -sg * t.r, z: 20 - ad * 3, o: t.o, dim: t.dim };
  }
  function layout(duration) {
    cards.forEach((c) => {
      const P = pose(wrapD(c.i));
      c.el.style.zIndex = P.z;
      c.el.style.pointerEvents = P.o > 0 ? 'auto' : 'none';
      c.el.classList.toggle('is-active', c.i === cur);
      gsap.to(c.el, { x: P.x, scale: P.scale, rotationY: P.rotationY, autoAlpha: entered ? P.o : 0, duration, ease: 'power3.inOut', overwrite: 'auto' });
      if (entered && c.i !== cur) setSide(c, duration === 0, P.dim);
    });
  }
  gsap.set(cards.map((c) => c.el), { autoAlpha: 0 });
  layout(0);

  const onBuilt = () => { idleSway(cards[cur]); scheduleSwap(); };
  function scheduleSwap() {
    autoCall && autoCall.kill();
    if (!inView || reducedMotion) return;
    autoCall = gsap.delayedCall(3.2, () => swapPhoto(cards[cur], scheduleSwap));
  }

  function go(to, dir) {
    const now = performance.now();
    if (now - lock < 380) return;
    lock = now;
    cur = ((to % NP) + NP) % NP;
    autoCall && autoCall.kill();
    whoosh(dir || 1);
    layout(reducedMotion ? 0 : 0.85);
    const c = cards[cur];
    c.neonReady.then(() => { if (c === cards[cur]) activate(c, { onDone: onBuilt }); });
    curEl.textContent = String(cur + 1).padStart(2, '0');
    gsap.fromTo('.deck__glow', { scaleX: 0.86, opacity: 0.4 }, { scaleX: 1, opacity: 1, duration: 0.9, ease: 'expo.out' });
    if (!reducedMotion) gsap.fromTo(curEl, { y: dir > 0 ? 14 : -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out' });
  }

  function enter() {
    if (entered) return;
    entered = true;
    sizeAll();
    layout(0);
    const visible = cards.filter((c) => pose(wrapD(c.i)).o > 0);
    gsap.fromTo(visible.map((c) => c.el), { y: 80, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.7, ease: 'power3.out', stagger: { each: 0.05, from: 'center' },
    });
    gsap.from('.deck__glow', { scaleX: 0, opacity: 0, duration: 1.2, ease: 'expo.out' });
    cards[cur].neonReady.then(() => activate(cards[cur], { fromScratch: true, onDone: onBuilt }));
  }

  ScrollTrigger.create({ trigger: root, start: 'top 95%', onEnter: enter });
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { inView = s.isActive; if (inView && entered && !(cards[cur].tl && cards[cur].tl.isActive())) scheduleSwap(); else if (!inView) autoCall && autoCall.kill(); },
  });

  $('[data-prev]', root).addEventListener('click', () => go(cur - 1, -1));
  $('[data-next]', root).addEventListener('click', () => go(cur + 1, 1));
  window.addEventListener('keydown', (e) => {
    if (!inView || !entered || document.querySelector('.squad[open]')) return;
    if (e.key === 'ArrowRight') go(cur + 1, 1);
    if (e.key === 'ArrowLeft') go(cur - 1, -1);
  });
  pointerTilt(root, () => cards[cur]);
  let sx = 0, sy = 0, down = false;
  wrap.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; });
  window.addEventListener('pointerup', (e) => {
    if (!down) return;
    down = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      if (e.target.closest && e.target.closest('a')) return;
      const hit = e.target.closest && e.target.closest('.pcard');
      const c = hit && cards.find((k) => k.el === hit);
      if (!c) return;
      if (c.i === cur && hitMore(c, e)) { veilOut(c.el.querySelector('.pcard__more').href, `#${c.p.n} · ${c.p.first} ${c.p.last}`); return; }
      if (c.i === cur) { autoCall && autoCall.kill(); swapPhoto(c, scheduleSwap); } else go(c.i, wrapD(c.i));
    }
  });
  window.addEventListener('pointercancel', () => { down = false; });

  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { sizeAll(); layout(0); }, 150); });
  return { cards, go, pause: () => { autoCall && autoCall.kill(); }, resume: () => scheduleSwap() };
}

// ------------------------------------------------------------------
// Modal "Vedi tutta la rosa": tutte le card, ognuna si costruisce quando entra in vista
// ------------------------------------------------------------------
function buildSquad() {
  const dlg = $('[data-squad]');
  const grid = $('[data-squad-grid]', dlg);
  const scroller = $('.squad__scroll', dlg);
  let cards = null, io = null, queue = 0;

  function build() {
    cards = PLAYERS.map((p, i) => {
      const li = document.createElement('li');
      li.className = 'squad__cell';
      grid.appendChild(li);
      const c = makeCard(p, i, li);
      setHidden(c);
      return c;
    });
    // entrata scaglionata: chi entra insieme parte a 0,12 s di distanza
    io = new IntersectionObserver((entries) => {
      entries.filter((en) => en.isIntersecting).forEach((en) => {
        const c = cards.find((k) => k.el === en.target);
        if (!c || c.state !== 'hidden') return;
        io.unobserve(en.target);
        c.state = 'queued';
        const delay = queue++ * 0.12;
        gsap.delayedCall(delay, () => { queue = Math.max(0, queue - 1); sizeBorder(c); c.neonReady.then(() => activate(c, { fromScratch: true, onDone: () => idleSway(c) })); });
      });
    }, { root: scroller, threshold: 0.25 });
    cards.forEach((c) => io.observe(c.el));
    // passaggio del mouse = cambio foto con scanner; tocco = cambio foto
    cards.forEach((c) => {
      c.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') swapPhoto(c); });
      c.el.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        if (hitMore(c, e)) { veilOut(c.el.querySelector('.pcard__more').href, `#${c.p.n} · ${c.p.first} ${c.p.last}`); return; }
        if (!finePointer) swapPhoto(c);
      });
    });
    pointerTilt(grid, (e) => {
      const hit = e && e.target.closest && e.target.closest('.pcard');
      const c = hit ? cards.find((k) => k.el === hit) : null;
      cards.forEach((k) => { if (k !== c && k.state === 'active') { k.tiltX(0); k.tiltY(0); } });
      return c;
    }, { x: 18, y: 12 });
  }

  function open() {
    if (!cards) build();
    deck.pause();
    if (lenis) lenis.stop();
    document.documentElement.classList.add('squad-open');
    sfxOpen();
    dlg.showModal();
    scroller.scrollTop = 0;
    if (!reducedMotion) {
      gsap.fromTo(dlg, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: 'power2.out' });
      gsap.fromTo('.squad__head > *', { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
      gsap.fromTo('.squad__cell', { y: 60 }, { y: 0, duration: 0.9, stagger: 0.04, ease: 'power3.out' });
    }
    $('[data-close-squad]', dlg).focus({ preventScroll: true });
  }
  function close() {
    if (!dlg.open) return;
    const done = () => {
      dlg.close();
      document.documentElement.classList.remove('squad-open');
      if (lenis) lenis.start();
      deck.resume();
    };
    if (reducedMotion) done();
    else gsap.to(dlg, { autoAlpha: 0, duration: 0.3, ease: 'power2.in', onComplete: done });
  }
  $$('[data-open-squad]').forEach((b) => b.addEventListener('click', open));
  $('[data-close-squad]', dlg).addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  scroller.addEventListener('click', (e) => { if (e.target === scroller || e.target === grid) close(); });
}

// ------------------------------------------------------------------
// La rosa in numeri: contatori e campo con i giocatori per ruolo
// ------------------------------------------------------------------
function buildStats() {
  const roleOf = (p) => p.role.split(' ')[0];
  const ROLES = [
    { key: 'Playmaker', label: 'Playmaker', spots: [[40, 66], [60, 66]] },
    { key: 'Guardia', label: 'Guardie', spots: [[24, 56], [76, 56]] },
    { key: 'Ala', label: 'Ali', spots: [[11, 13], [89, 13], [13, 38], [87, 38], [50, 86]] },
    { key: 'Centro', label: 'Centri', spots: [[38, 17], [62, 17], [40, 37], [60, 37]] },
  ];
  const ita = PLAYERS.filter((p) => p.nat === 'Italia').length;
  const nations = new Set(PLAYERS.map((p) => p.nat)).size;
  const facts = [
    [PLAYERS.length, 'giocatori in rosa'], [ita, 'italiani'], [PLAYERS.length - ita, 'stranieri'], [nations, 'nazionalità'],
  ];
  const list = $('[data-stats]');
  list.innerHTML = facts.map(([n, l]) => `<li><strong data-count="${n}">${n}</strong><span>${l}</span></li>`).join('');
  const btns = document.createElement('div');
  btns.className = 'role-btns';
  btns.setAttribute('role', 'group');
  btns.setAttribute('aria-label', 'Filtra per ruolo');
  btns.innerHTML = ROLES.map((r) => `<button type="button" class="role-btn" data-role="${r.key}" aria-pressed="false">${r.label}<b>${PLAYERS.filter((p) => roleOf(p) === r.key).length}</b></button>`).join('');
  list.after(btns);

  const court = $('[data-court]'), dotsWrap = $('[data-dots]'), label = $('[data-court-label]');
  const dots = [];
  ROLES.forEach((r) => {
    PLAYERS.filter((p) => roleOf(p) === r.key).forEach((p, k) => {
      const [x, y] = r.spots[k % r.spots.length];
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'cdot';
      d.style.left = `${x}%`; d.style.top = `${y}%`;
      d.dataset.role = r.key;
      d.setAttribute('aria-label', `#${p.n} ${p.first} ${p.last}, ${p.role}`);
      d.innerHTML = `<i class="cdot__in"><img src="${p.photo}" alt="" loading="lazy" decoding="async"></i><span>${p.n}</span>`;
      d.addEventListener('click', () => { label.textContent = `#${p.n} ${p.first} ${p.last} · ${p.role}`; });
      dotsWrap.appendChild(d);
      dots.push(d);
    });
  });
  let pick = '';
  $$('.role-btn', btns).forEach((b) => b.addEventListener('click', () => {
    pick = pick === b.dataset.role ? '' : b.dataset.role;
    $$('.role-btn', btns).forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.role === pick)));
    court.classList.toggle('has-pick', !!pick);
    dots.forEach((d) => d.classList.toggle('is-on', d.dataset.role === pick));
    const r = ROLES.find((k) => k.key === pick);
    label.textContent = r ? `${r.label}: ${PLAYERS.filter((p) => roleOf(p) === pick).map((p) => p.last).join(', ')}` : '';
  }));

  if (reducedMotion) return;
  // le linee del campo si disegnano con lo scroll, poi i giocatori "atterrano" per reparto
  const lines = $$('.court__lines > *');
  lines.forEach((l) => { const L = l.getTotalLength ? l.getTotalLength() : 1000; l.style.strokeDasharray = L; l.style.strokeDashoffset = L; });
  gsap.to(lines, { strokeDashoffset: 0, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: court, start: 'top 85%', end: 'center 55%', scrub: true } });
  gsap.from(dots.map((d) => d.firstElementChild), { scale: 0, autoAlpha: 0, y: -40, duration: 0.8, ease: 'back.out(2.2)', stagger: 0.06, scrollTrigger: { trigger: court, start: 'top 75%' } });
  gsap.from(dots.map((d) => d.lastElementChild), { scale: 0, autoAlpha: 0, duration: 0.5, ease: 'back.out(3)', stagger: 0.06, delay: 0.3, scrollTrigger: { trigger: court, start: 'top 75%' } });
  $$('[data-count]', list).forEach((el) => {
    const n = +el.dataset.count, o = { v: 0 };
    if (!reducedMotion) el.textContent = '0';
    gsap.to(o, { v: n, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: list, start: 'top 85%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
  });
  gsap.from('.stats__list li', { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: list, start: 'top 85%' } });
  gsap.from(chars.stats, { yPercent: 110, duration: 1, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: '.stats__title', start: 'top 85%' } });
}

// ------------------------------------------------------------------
// La casa: scorrimento orizzontale guidato dallo scroll verticale
// ------------------------------------------------------------------
function buildHome() {
  const track = $('[data-track]');
  const last = track.lastElementChild;
  const dist = () => Math.max(0, last.offsetLeft + last.offsetWidth - window.innerWidth);
  const move = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '#casa', start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 0.6, invalidateOnRefresh: true },
  });
  gsap.fromTo('.home__ghost', { x: () => window.innerWidth * 0.2 }, {
    x: () => -($('.home__ghost').offsetWidth - window.innerWidth * 0.6), ease: 'none',
    scrollTrigger: { trigger: '#casa', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
  });
  gsap.to('.home__bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#casa', start: 'top top', end: 'bottom bottom', scrub: true } });
  if (reducedMotion) return;
  homePhotos(move);
  $$('.home__panel').forEach((panel) => {
    const parts = $$('.home__step, .kicker, .home__big, .home__text, .home__ctas, .home__facts li', panel);
    gsap.from(parts, {
      x: 140, skewX: -10, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left 85%', toggleActions: 'play none none none' },
    });
  });
}

// ------------------------------------------------------------------
// Classifica: blocco top 5 con il Napoli in rilievo + classifica completa a schermo intero
// ------------------------------------------------------------------
function badge(sigla) {
  return sigla === US ? '<span class="trow__badge"><img src="media/brand/logo.svg" alt="" width="40" height="40"></span>'
    : `<span class="trow__badge" aria-hidden="true">${sigla}</span>`;
}
function formDots(f) {
  const label = [...f].map((x) => (x === 'V' ? 'vinta' : 'persa')).join(', ');
  return `<span class="form" role="img" aria-label="Ultime cinque: ${label}">${[...f].map((x) => `<i class="${x === 'V' ? 'v' : 'p'}">${x}</i>`).join('')}</span>`;
}
function buildStandings() {
  const top = $('[data-top5]');
  const us = LBA.rows.find((r) => r[1] === US);
  const euroUs = EURO.rows.find((r) => r[1] === US);
  $('[data-standings-round]').textContent = `LBA Serie A · ${LBA.note.split('· ')[1] || ''}`;
  $('[data-standings-lead]').textContent = `Napoli ${us[0]}° con ${us[3]} punti: ${us[5]} vinte e ${us[6]} persa, ${us[9]} di differenza canestri. In EuroCup è ${euroUs[0]}° nel Gruppo C.`;
  top.innerHTML = LBA.rows.slice(0, 5).map((r) => `
    <li class="trow${r[1] === US ? ' is-us' : ''}">
      <span class="trow__pos">${r[0]}</span>${badge(r[1])}
      <span class="trow__name">${r[2]}${r[1] === US ? '<span class="trow__tag">Siamo noi</span>' : ''}</span>
      <span class="trow__num" data-n="${r[3]}">${r[3]}<small>punti</small></span>
      <span class="trow__num">${r[5]}–${r[6]}<small>V–P</small></span>
      <span class="trow__num">${r[9]}<small>diff.</small></span>
      ${formDots(r[12])}
    </li>`).join('');

  if (!reducedMotion) {
    gsap.from('.table__copy > *', { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '#classifica', start: 'top 70%' } });
    const rows = $$('.trow', top);
    const usRow = $('.trow.is-us', top);
    const tl = gsap.timeline({ scrollTrigger: { trigger: top, start: 'top 75%' } });
    tl.from(rows, { x: 120, rotationY: -35, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' })
      .to(usRow, { scale: 1.05, z: 40, duration: 0.9, ease: 'elastic.out(1, .6)' }, '-=0.3')
      .fromTo(usRow, { boxShadow: '0 0 0 0 rgba(43,188,240,.7), 0 24px 60px -20px rgba(0,0,0,.7)' },
        { boxShadow: '0 0 0 18px rgba(43,188,240,0), 0 30px 70px -20px rgba(0,0,0,.8)', duration: 1.2, ease: 'power2.out' }, '<');
    $$('[data-n]', top).forEach((el) => {
      const o = { v: 0 }, n = +el.dataset.n, small = el.querySelector('small').outerHTML;
      el.innerHTML = '0' + small;
      tl.to(o, { v: n, duration: 1, ease: 'power2.out', onUpdate: () => { el.innerHTML = Math.round(o.v) + small; } }, 0.3);
    });
  }

  // ---- modal ----
  const dlg = $('[data-board]');
  const box = $('[data-board-table]', dlg);
  const tabs = $$('[data-tab]', dlg);
  const lbaHead = ['#', 'Squadra', 'Pt', 'G', 'V', 'P', 'Fatti', 'Subiti', 'Diff.', 'Media F', 'Media S', 'Forma'];
  const euroHead = ['#', 'Squadra', 'G', 'V', 'P', '% V', 'Forma'];
  function render(key) {
    const lba = key === 'lba';
    const data = lba ? LBA : EURO;
    $('[data-board-note]', dlg).textContent = data.note;
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === key)));
    const head = lba ? lbaHead : euroHead;
    const n = data.rows.length;
    const body = data.rows.map((r) => {
      const zone = lba ? (r[0] <= 8 ? 'zone-po' : r[0] === n ? 'zone-rel' : '') : '';
      const team = `<span class="team-cell">${badge(r[1])}${r[2]}</span>`;
      const cells = lba
        ? [r[0], team, r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], formDots(r[12])]
        : [r[0], team, r[3], r[4], r[5], r[6], formDots(r[7])];
      return `<tr class="${zone}${r[1] === US ? ' is-us' : ''}">${cells.map((c, i) => `<td${lba && i === 2 ? ' class="pts"' : ''}>${c}</td>`).join('')}</tr>`;
    }).join('');
    box.innerHTML = `<table class="btab"><caption class="sr-only">${data.title}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
    const legend = lba ? `<span class="board__legend">${data.legend.map(([k, l]) => `<span class="${k}">${l}</span>`).join('')}</span>` : '';
    $('[data-board-foot]', dlg).innerHTML = `${legend}${lba ? data.foot + ' ' : ''}Fonte: <a href="https://www.napolibasketball.com/classifica" target="_blank" rel="noopener">classifica sul sito ufficiale ↗</a>`;
    if (!reducedMotion) gsap.from($$('tbody tr', box), { x: 60, autoAlpha: 0, duration: 0.6, stagger: 0.035, ease: 'power3.out', clearProps: 'transform' });
  }
  function open(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    deck.pause();
    if (lenis) lenis.stop();
    document.documentElement.classList.add('squad-open');
    sfxOpen();
    dlg.showModal();
    $('.board__scroll', dlg).scrollTop = 0;
    render('lba');
    if (!reducedMotion) {
      gsap.fromTo(dlg, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
      gsap.fromTo('.board__head > *, .board__tabs', { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
    }
    $('[data-close-board]', dlg).focus({ preventScroll: true });
  }
  function close() {
    if (!dlg.open) return;
    const done = () => { dlg.close(); document.documentElement.classList.remove('squad-open'); if (lenis) lenis.start(); deck.resume(); };
    if (reducedMotion) done(); else gsap.to(dlg, { autoAlpha: 0, duration: 0.3, onComplete: done });
  }
  tabs.forEach((t) => t.addEventListener('click', () => render(t.dataset.tab)));
  dlg.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    const nx = tabs[(i + 1) % tabs.length];
    nx.focus(); render(nx.dataset.tab);
  });
  // in cattura: precede lo scroll ad ancora di Lenis sul link "Classifica" della barra stagione
  $$('[data-open-standings]').forEach((b) => b.addEventListener('click', open, true));
  $('[data-close-board]', dlg).addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
}

// ------------------------------------------------------------------
// Link alla scheda giocatore: il velo a strisce copre la pagina, poi si naviga
// ------------------------------------------------------------------
function pageLinks() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-page-link]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    veilOut(a.href, a.dataset.label || '');
  });
  veilReset();
}

// le card sono in 3D: il browser attribuisce il clic alla cornice, non al pulsante "Scheda" che le sta davanti.
// Si controlla quindi la posizione del tocco rispetto al pulsante.
function hitMore(c, e) {
  const m = c.el.querySelector('.pcard__more');
  if (!m || !c.p.page) return false;
  const r = m.getBoundingClientRect();
  return e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6;
}

// ------------------------------------------------------------------
// Alcott Arena: foto che si aprono e scorrono in parallasse dentro la traccia orizzontale
// ------------------------------------------------------------------
function homePhotos(move) {
  $$('[data-photo]').forEach((fig) => {
    const img = fig.querySelector('img');
    gsap.fromTo(fig, { clipPath: 'inset(12% 40% 12% 0% round 18px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'power2.out',
      scrollTrigger: { trigger: fig, containerAnimation: move, start: 'left 95%', end: 'left 35%', scrub: true },
    });
    gsap.fromTo(img, { xPercent: -13 }, {
      xPercent: 0, ease: 'none',
      scrollTrigger: { trigger: fig, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
    });
  });
  $$('[data-count]').forEach((el) => {
    const n = +el.dataset.count, o = { v: 0 };
    el.textContent = '0';
    const fmt = { format: (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') };
    gsap.to(o, {
      v: n, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = fmt.format(Math.round(o.v)); },
      scrollTrigger: { trigger: el, containerAnimation: move, start: 'left 85%' },
    });
  });
}

// ==================================================================
// Utilità DOM
// ==================================================================
function countdown() {
  const el = $('[data-countdown]');
  if (!el) return;
  const target = new Date(el.dataset.countdown).getTime();
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    let d = Math.max(0, target - Date.now()) / 1000;
    const g = Math.floor(d / 86400); d -= g * 86400;
    const h = Math.floor(d / 3600); d -= h * 3600;
    const m = Math.floor(d / 60); const s = Math.floor(d - m * 60);
    el.textContent = target > Date.now() ? `${g}g ${pad(h)}h ${pad(m)}m ${pad(s)}s` : 'Si gioca';
  };
  tick();
  setInterval(tick, 1000);
}

function prepChars() {
  const split = (el) => {
    const out = [];
    const walk = (node) => {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            const ws = document.createElement('span'); ws.className = 'w'; ws.setAttribute('aria-hidden', 'true');
            [...w].forEach((c) => { const s = document.createElement('span'); s.className = 'c'; s.textContent = c; ws.appendChild(s); out.push(s); });
            frag.appendChild(ws);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(el);
    return out;
  };
  const h1 = $('.hero__title');
  h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  const hero = $$('.hero__title [data-chars]').flatMap(split);
  const chapter = $$('.chapter__big > span').flatMap(split);
  const rt = $('.roster__title');
  rt.setAttribute('aria-label', rt.textContent.trim());
  const roster = split(rt);
  const st = $('.stats__title');
  st.setAttribute('aria-label', st.textContent.trim());
  const stats = split(st);
  return { hero, chapter, roster, stats };
}

function magnetic() {
  if (!finePointer || reducedMotion) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function tilt() {
  if (!finePointer || reducedMotion) return;
  $$('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 14);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 14);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

function navSpy() {
  const nav = $('.nav');
  ScrollTrigger.create({ start: 80, end: 'max', onToggle: (s) => nav.classList.toggle('is-scrolled', s.isActive) });
  const links = $$('.nav__links a[href^="#"]');
  const map = { top: '#hero', partita: '#partita', rosa: '#rosa' };
  Object.entries(map).forEach(([id, sel]) => {
    ScrollTrigger.create({
      trigger: sel, start: 'top 50%', end: 'bottom 50%',
      onToggle: (s) => { if (s.isActive) links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`)); },
    });
  });
}

if (lenis) $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  lenis.scrollTo(a.getAttribute('href') === '#top' ? 0 : t, { duration: 1.4 });
}));

// Dal Golfo al parquet: la ripresa da drone guidata dallo scroll
initFlight();

// Effetti extra (ognuno nel suo modulo, attivo solo quando la sua sezione è a schermo)
// Le scene 3D extra nascono solo quando la loro sezione è a tre schermate di distanza:
// all'apertura gira solo il pallone dell'hero (meno contesti WebGL insieme, avvio più leggero)
const lazyFx = (sel, init) => ScrollTrigger.create({
  trigger: sel, start: 'top 300%', once: true,
  onEnter: () => { init(); ScrollTrigger.refresh(); },
});
lazyFx('#formazione', initFormazione);
lazyFx('#tiro', initTiro);
lazyFx('#stemma', initStemma);
initParquet();
