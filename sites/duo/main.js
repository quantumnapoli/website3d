// Duo — Video × Codice
// Regia: i due arrivano verso lo schermo (video scrubbato) → l'ultimo fotogramma si strappa in due →
// a sinistra lo studio di Guglielmo, a destra il codice → le particelle 3D passano da obiettivo a </> → esplodono.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  mediaReady, webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

smoothScroll();
customCursor();
autoReveal();

const $ = (s) => document.querySelector(s);
const vWalk = $('#v-walk');
const vStudio = $('#v-studio');
const vCode = $('#v-code');

/* ---------- scrub video: seek solo se la sezione è attiva, uno per frame, mai durante un seek ---------- */
function scrub(video, trigger, { start = 'top top', end = 'bottom bottom', onActive } = {}) {
  const st = { t: 0, active: false };
  const go = () => {
    const d = Math.max(0.1, (video.duration || 5) - 0.05);
    gsap.to(st, {
      t: d, ease: 'none',
      scrollTrigger: {
        trigger, start, end, scrub: 0.4,
        onToggle: (s) => {
          st.active = s.isActive;
          if (s.isActive && video.preload !== 'auto') { video.preload = 'auto'; video.load(); }
          if (onActive) onActive(s.isActive);
        },
      },
    });
  };
  video.pause();
  if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
  gsap.ticker.add(() => {
    if (!st.active || video.seeking || video.readyState < 2) return;
    if (Math.abs(video.currentTime - st.t) > 1 / 48) video.currentTime = st.t;
  });
  return st;
}
// la sezione sticky scorre per (altezza - 1 viewport): lo scrub copre esattamente quel tratto
scrub(vWalk, '#arrive', { start: 'top top', end: 'bottom bottom' });
scrub(vStudio, '#split', { start: 'top bottom', end: 'bottom top' });
scrub(vCode, '#split', { start: 'top bottom', end: 'bottom top' });

/* ---------- timecode REC nella nav ---------- */
const tc = $('.nav__tc');
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (s) => {
    const f = Math.floor(s.progress * 24 * 40); // 40 s di "girato"
    const ss = Math.floor(f / 24), ff = f % 24;
    tc.textContent = `00:00:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
  },
});

/* ---------- 1. ARRIVO ---------- */
gsap.from('[data-l]', { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.12, delay: 0.5 });
const arrive = gsap.timeline({ scrollTrigger: { trigger: '#arrive', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
arrive
  .to('.arrive__title .line:nth-child(1) .ln', { xPercent: -18, autoAlpha: 0, ease: 'power2.in', duration: 0.3 }, 0.05)
  .to('.arrive__title .line:nth-child(2) .ln', { xPercent: 18, autoAlpha: 0, ease: 'power2.in', duration: 0.3 }, 0.08)
  .to('.arrive__copy .kicker, .arrive__hint', { autoAlpha: 0, duration: 0.15 }, 0.05)
  .fromTo('.arrive__media', { scale: 1.08 }, { scale: 1, ease: 'none', duration: 1 }, 0)
  .to('.names', { autoAlpha: 1, duration: 0.12 }, 0.62)
  .from('.names__l', { x: -40, duration: 0.2 }, 0.62)
  .from('.names__r', { x: 40, duration: 0.2 }, 0.62)
  .to('.names', { autoAlpha: 0, duration: 0.08 }, 0.92);

/* ---------- 2. SPLIT ---------- */
// le due metà del fotogramma finale combaciano con il video (stessa geometria di object-fit: cover)
function fitTear() {
  const r = vWalk.getBoundingClientRect();
  const vw = vWalk.videoWidth || 1280, vh = vWalk.videoHeight || 720;
  const s = Math.max(r.width / vw, r.height / vh);
  const w = vw * s, h = vh * s;
  const x = r.left + (r.width - w) / 2, y = r.top + (r.height - h) / 2;
  const half = window.innerWidth / 2;
  const L = $('.tear--l'), R = $('.tear--r');
  L.style.backgroundSize = R.style.backgroundSize = `${w}px ${h}px`;
  L.style.backgroundPosition = `${x}px ${y}px`;
  R.style.backgroundPosition = `${x - half}px ${y}px`;
}
vWalk.addEventListener('loadedmetadata', fitTear);
window.addEventListener('resize', fitTear);
fitTear();

const mob = isMobile;
const clipOpenL = mob ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 0% 0%)';
const split = gsap.timeline({ scrollTrigger: { trigger: '#split', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
split
  .set('.tear', { visibility: 'visible' }, 0)
  .to('.seam', mob ? { scaleX: 1, duration: 0.06 } : { scaleY: 1, duration: 0.06 }, 0)
  .to('.tear--l', { xPercent: -105, rotate: mob ? 0 : -2, ease: 'power2.inOut', duration: 0.22 }, 0.04)
  .to('.tear--r', { xPercent: 105, rotate: mob ? 0 : 2, ease: 'power2.inOut', duration: 0.22 }, 0.04)
  .to('.half--l', { clipPath: clipOpenL, ease: 'power2.inOut', duration: 0.22 }, 0.05)
  .to('.half--r', { clipPath: clipOpenL, ease: 'power2.inOut', duration: 0.22 }, 0.05)
  .fromTo('.half video', { scale: 1.25 }, { scale: 1.02, ease: 'none', duration: 0.8 }, 0.05)
  .from('.half__copy > *', { y: 50, autoAlpha: 0, stagger: 0.03, duration: 0.12 }, 0.24)
  // chiusura: colori pieni che coprono le metà e poi collassano sulla linea di mezzo
  .to('.half__copy', { autoAlpha: 0, duration: 0.06 }, 0.7)
  .to('.split__wipe', mob ? { scaleY: 1, duration: 0.1, ease: 'power2.in' } : { scaleX: 1, duration: 0.1, ease: 'power2.in' }, 0.74)
  .set('.half', { autoAlpha: 0 }, 0.84)
  .set('.split__wipe--l', { transformOrigin: mob ? 'bottom' : 'right' }, 0.84)
  .set('.split__wipe--r', { transformOrigin: mob ? 'top' : 'left' }, 0.84)
  .to('.split__wipe', mob ? { scaleY: 0, duration: 0.1, ease: 'power2.inOut' } : { scaleX: 0, duration: 0.1, ease: 'power2.inOut' }, 0.86)
  .to('.seam', mob ? { scaleX: 0, duration: 0.06 } : { scaleY: 0, duration: 0.06 }, 0.94);
gsap.set('.split__wipe', mob ? { scaleY: 0, scaleX: 1 } : { scaleX: 0 });
gsap.set('.split__wipe--l', { transformOrigin: mob ? 'top' : 'left' });
gsap.set('.split__wipe--r', { transformOrigin: mob ? 'bottom' : 'right' });

// parallax col puntatore sulle due metà (piano 2) e sui testi (piano 3)
if (!mob) {
  const qs = [
    [gsap.quickTo('.half video', 'x', { duration: 0.8 }), 10],
    [gsap.quickTo('.half__copy', 'x', { duration: 0.8 }), -18],
  ];
  window.addEventListener('pointermove', (e) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    qs.forEach(([q, a]) => q(nx * a));
  }, { passive: true });
}

/* ---------- 3. FUSIONE ---------- */
gsap.from('[data-f]', { yPercent: 110, stagger: 0.1, ease: 'expo.out', duration: 1.2, scrollTrigger: { trigger: '#fuse', start: 'top 40%' } });
gsap.fromTo('.marquee__track', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '#fuse', start: 'top bottom', end: 'bottom top', scrub: true } });

/* ---------- 3D: particelle che diventano obiettivo e poi codice ---------- */
function sampleText(text, n, font) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font; ctx.fillText(text, 512, 270);
  const d = ctx.getImageData(0, 0, 1024, 512).data;
  const pts = [];
  for (let y = 0; y < 512; y += 3) for (let x = 0; x < 1024; x += 3) if (d[(y * 1024 + x) * 4 + 3] > 128) pts.push([x, y]);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = pts[(Math.random() * pts.length) | 0] || [512, 256];
    out[i * 3] = (p[0] - 512) / 140 + (Math.random() - 0.5) * 0.02;
    out[i * 3 + 1] = -(p[1] - 256) / 140;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
  }
  return out;
}

function lensPoints(n) {
  // obiettivo: due anelli + diaframma a 6 lamelle
  const out = new Float32Array(n * 3);
  const R1 = 1.7, R2 = 1.32, Ri = 0.62;
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    let x, y;
    if (k < 0.34) { const a = Math.random() * Math.PI * 2; const r = R1 + (Math.random() - 0.5) * 0.07; x = Math.cos(a) * r; y = Math.sin(a) * r; }
    else if (k < 0.52) { const a = Math.random() * Math.PI * 2; const r = R2 + (Math.random() - 0.5) * 0.03; x = Math.cos(a) * r; y = Math.sin(a) * r; }
    else {
      // lamella: segmento che parte da un vertice dell'esagono interno ed è tangente, fino all'anello
      const b = (Math.random() * 6) | 0;
      const a0 = b * Math.PI / 3 + 0.3;
      const px = Math.cos(a0) * Ri, py = Math.sin(a0) * Ri;
      const dx = -Math.sin(a0), dy = Math.cos(a0);
      const L = Math.sqrt(R2 * R2 - Ri * Ri);
      const t = Math.random() * L * 1.02;
      x = px + dx * t; y = py + dy * t;
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
  }
  return out;
}

function buildScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 8] });
  const { scene, camera, renderer } = stage;
  const N = mob ? 2600 : 7000;

  const dust = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    dust[i * 3] = (Math.random() - 0.5) * 16;
    dust[i * 3 + 1] = (Math.random() - 0.5) * 9;
    dust[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
    seed[i] = Math.random();
  }
  const lens = lensPoints(N);
  const code = sampleText('</>', N, '700 300px "JetBrains Mono", monospace');

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(dust.slice(), 3));
  g.setAttribute('aDust', new THREE.BufferAttribute(dust, 3));
  g.setAttribute('aLens', new THREE.BufferAttribute(lens, 3));
  g.setAttribute('aCode', new THREE.BufferAttribute(code, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

  const u = {
    uTime: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uC: { value: 0 },
    uSize: { value: mob ? 26 : 30 }, uPR: { value: renderer.getPixelRatio() }, uScale: { value: 1 },
    uAlpha: { value: 0.55 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aDust; attribute vec3 aLens; attribute vec3 aCode; attribute float aSeed;
      uniform float uTime, uA, uB, uC, uSize, uPR, uScale;
      varying float vX; varying float vSeed; varying float vShape;
      void main() {
        // ogni particella parte con un piccolo ritardo: la forma si "monta" a ondate
        float d = aSeed * 0.35;
        float a = smoothstep(d, d + 0.65, uA);
        float b = smoothstep(d, d + 0.65, uB);
        vec3 drift = aDust + vec3(sin(uTime * 0.2 + aSeed * 40.0) * 0.4, mod(uTime * 0.15 + aSeed * 9.0, 9.0) - 4.5 - aDust.y, 0.0);
        vec3 p = mix(drift, aLens * uScale, a);
        // il diaframma ruota mentre è formato
        float r = uTime * 0.25 * a * (1.0 - b);
        p.xy = mat2(cos(r), -sin(r), sin(r), cos(r)) * p.xy;
        p = mix(p, aCode * uScale + vec3(0.0, 0.55 * uScale, 0.0), b);
        // esplosione finale verso la camera
        vec3 dir = normalize(aCode + vec3(sin(aSeed * 91.0), cos(aSeed * 47.0), 1.2));
        p += dir * uC * (3.0 + aSeed * 6.0);
        p += vec3(sin(uTime * 1.3 + aSeed * 30.0), cos(uTime * 1.1 + aSeed * 20.0), 0.0) * 0.015 * (a + b);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = mix(0.6 + aSeed, 0.7 + aSeed * 0.5, max(a, b));
        gl_PointSize = uSize * s * uPR / -mv.z;
        vX = p.x / max(uScale, 0.01); vSeed = aSeed; vShape = max(a, b);
      }`,
    fragmentShader: /* glsl */`
      uniform float uAlpha; uniform float uC;
      varying float vX; varying float vSeed; varying float vShape;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float m = smoothstep(0.5, 0.0, length(c));
        vec3 blue = vec3(0.25, 0.66, 1.0), amber = vec3(1.0, 0.64, 0.23);
        vec3 col = mix(blue, amber, smoothstep(-1.2, 1.2, vX));
        col = mix(col, vec3(1.0), smoothstep(0.25, 0.0, abs(vX)) * 0.6 * vShape);
        gl_FragColor = vec4(col, m * uAlpha * (0.5 + vSeed * 0.5) * (1.0 - uC * 0.85));
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  scene.add(pts);

  // scala delle forme in base allo spazio visibile (su mobile stretto rimpicciolisce)
  const fit = () => {
    const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const w = h * camera.aspect;
    u.uScale.value = Math.min(1, (w * 0.82) / 3.6, (h * 0.75) / 3.6);
    u.uPR.value = renderer.getPixelRatio();
  };
  fit();
  stage.onResize ? stage.onResize(fit) : window.addEventListener('resize', fit);

  // regia 3D legata allo scroll: obiettivo durante lo split, </> nella fusione, poi esplode
  gsap.timeline({ scrollTrigger: { trigger: '#split', start: 'top top', end: 'bottom bottom', scrub: 1 } })
    .to(u.uA, { value: 1, ease: 'none', duration: 0.3 }, 0.08)          // polvere → obiettivo (sul taglio)
    .to(u.uAlpha, { value: 0.9, duration: 0.2 }, 0.1)
    .to(camera.position, { z: 6.6, ease: 'sine.inOut', duration: 0.6 }, 0.1); // dolly-in
  gsap.timeline({ scrollTrigger: { trigger: '#fuse', start: 'top 70%', end: 'bottom bottom', scrub: 1 } })
    .to(u.uB, { value: 1, ease: 'none', duration: 0.35 }, 0)            // obiettivo → </>
    .to(camera.position, { z: 8, ease: 'sine.inOut', duration: 0.4 }, 0)
    .to(u.uC, { value: 1, ease: 'power2.in', duration: 0.2 }, 0.8);     // esplode verso lo spettatore
  // durante la camminata: polvere che sale nella foschia, poi si spegne prima della fine
  gsap.to(u.uAlpha, { value: 0.35, scrollTrigger: { trigger: '#arrive', start: 'top top', end: 'bottom bottom', scrub: true } });

  // spegni il render quando la scena non serve più (sezione finale opaca)
  ScrollTrigger.create({ trigger: '#end', start: 'top top', onToggle: (s) => stage.setActive && stage.setActive(!s.isActive) });

  let rx = 0, ry = 0;
  stage.onFrame((t, dt, p) => {
    u.uTime.value = t;
    rx += ((p.sy || 0) * 0.15 - rx) * 0.05;
    ry += ((p.sx || 0) * 0.25 - ry) * 0.05;
    pts.rotation.x = -rx; pts.rotation.y = ry;
    camera.position.x = (p.sx || 0) * 0.3;
    camera.position.y = (p.sy || 0) * 0.2;
    camera.lookAt(0, 0, 0);
  });
}

if (webglAvailable() && !reducedMotion) buildScene(); else noWebGLFallback();
boot([mediaReady(vWalk)], { onReady: fitTear });
