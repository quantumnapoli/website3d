// David Guetta — La notte più lunga
// Regia: 1.400 tessere a specchio (InstancedMesh) che cambiano forma a ogni capitolo
// (Monolito → mirror ball → vinile → coriandoli → cuore → griglia laser → onda → "6" → Monolito),
// video MiniMax H3 in scrub dentro capitoli pinnati, wipe a finestra, binario orizzontale della discografia.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, scrubVideo, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, particles, isMobile, reducedMotion,
} from '../_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();
autoReveal();

const root = document.documentElement;
const vh = () => window.innerHeight;

/* ------------------------------------------------------------------ */
/* NAV: anno del capitolo, barra di avanzamento, accento per capitolo  */
/* ------------------------------------------------------------------ */
const navYear = document.querySelector('.nav__year');
const navLine = document.querySelector('.nav__line b');
gsap.to(navLine, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

const accentState = { c: '#C8FF2E' };
function setAccent(hex) {
  gsap.to(accentState, {
    c: hex, duration: 0.8, ease: 'power2.out',
    onUpdate: () => root.style.setProperty('--accent', accentState.c),
  });
}

document.querySelectorAll('main > section').forEach((sec) => {
  const era = sec.dataset.era;
  const acc = sec.dataset.accent || '#C8FF2E';
  ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => {
      if (!self.isActive) return;
      if (era && navYear && navYear.textContent !== era) {
        gsap.fromTo(navYear, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
        navYear.textContent = era;
      }
      setAccent(acc);
    },
  });
});

/* ------------------------------------------------------------------ */
/* HERO: parallax delle righe del titolo                               */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-parallax-speed]').forEach((el) => {
  const s = parseFloat(el.dataset.parallaxSpeed) || 0;
  gsap.to(el, { y: () => s * vh(), ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
});

/* ------------------------------------------------------------------ */
/* CAPITOLI CON VIDEO: wipe a finestra + scrub del video nel pin        */
/* ------------------------------------------------------------------ */
document.querySelectorAll('.chapter, .disco').forEach((sec) => {
  const media = sec.querySelector('.chapter__media');
  const video = media && media.querySelector('video');
  if (!media || !video) return;

  if (!reducedMotion) {
    // la finestra si apre mentre il capitolo sale: da riquadro arrotondato a tutto schermo
    gsap.fromTo(media,
      { clipPath: isMobile ? 'inset(22% 8% 22% 8% round 22px)' : 'inset(24% 26% 24% 26% round 28px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top 95%', end: 'top top', scrub: true } });
    gsap.fromTo(video, { scale: 1.35 }, { scale: 1.08, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    // uscita: il capitolo si abbassa di luce mentre arriva il successivo
    gsap.to(media, { opacity: 0.25, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'bottom 85%', end: 'bottom top', scrub: true } });
  } else {
    media.style.clipPath = 'none';
  }

  // il video viene caricato davvero solo quando il capitolo si avvicina
  ScrollTrigger.create({
    trigger: sec, start: 'top 250%', once: true,
    onEnter: () => { if (video.preload !== 'auto') { video.preload = 'auto'; video.load(); } },
  });
  scrubVideo(video, sec, { start: 'top 60%', end: 'bottom bottom' });
});

/* ------------------------------------------------------------------ */
/* DISCOGRAFIA: binario orizzontale                                    */
/* ------------------------------------------------------------------ */
const track = document.querySelector('.disco__track');
const albums = gsap.utils.toArray('.album');
const disco = { p: 0 };
if (track) {
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth + 40);
  gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '#disco', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true,
      onUpdate: (self) => {
        disco.p = self.progress;
        // anche su touch l'album al centro si accende (variante dell'hover)
        const cx = window.innerWidth * (isMobile ? 0.5 : 0.55);
        albums.forEach((a) => {
          const r = a.getBoundingClientRect();
          a.classList.toggle('is-on', r.left < cx && r.right > cx);
        });
      },
    },
  });
}

/* ------------------------------------------------------------------ */
/* 2009: contatori                                                     */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-count]').forEach((b) => {
  const to = parseInt(b.dataset.count, 10);
  const o = { v: 0 };
  ScrollTrigger.create({
    trigger: b, start: 'top 85%', once: true,
    onEnter: () => gsap.to(o, { v: to, duration: reducedMotion ? 0 : 1.6, ease: 'power3.out', onUpdate: () => { b.textContent = Math.round(o.v); } }),
  });
});

/* ------------------------------------------------------------------ */
/* BLU: il colore invade la pagina                                     */
/* ------------------------------------------------------------------ */
if (!reducedMotion) {
  gsap.fromTo('.blue__flood', { clipPath: 'circle(0% at 50% 60%)' }, {
    clipPath: 'circle(75% at 50% 50%)', ease: 'none',
    scrollTrigger: { trigger: '#blue', start: 'top 85%', end: 'top top', scrub: true },
  });
  gsap.to('.blue__flood', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#blue', start: 'bottom 70%', end: 'bottom top', scrub: true } });
}
gsap.to('.blue__marquee-track', { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '#blue', start: 'top bottom', end: 'bottom top', scrub: true } });

/* ------------------------------------------------------------------ */
/* SEI: gli anni si accendono uno a uno                                */
/* ------------------------------------------------------------------ */
const years = gsap.utils.toArray('.six__years li');
const sixWord = document.querySelector('.six__word');
const six = { p: 0 };
ScrollTrigger.create({
  trigger: '#six', start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: (self) => {
    six.p = self.progress;
    const on = Math.min(years.length, Math.floor(self.progress * (years.length + 1.2)));
    years.forEach((li, i) => li.classList.toggle('is-on', i < on));
  },
});
if (sixWord && !reducedMotion) {
  gsap.fromTo(sixWord, { scale: 0.6, transformOrigin: 'left bottom', opacity: 0.15 },
    { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#six', start: 'top 70%', end: 'top top', scrub: true } });
}

/* ------------------------------------------------------------------ */
/* BOTTONE MAGNETICO                                                   */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-magnetic]').forEach((el) => {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * 0.35);
    yTo((e.clientY - r.top - r.height / 2) * 0.45);
  });
  el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
});

/* ------------------------------------------------------------------ */
/* 3D: le tessere a specchio                                           */
/* ------------------------------------------------------------------ */
const N = isMobile ? 760 : 1400;

// sceglie N punti (con normale) da un insieme di candidati, distribuiti in modo uniforme
function fit(cands) {
  const p = new Float32Array(N * 3), n = new Float32Array(N * 3);
  const L = cands.length;
  for (let i = 0; i < N; i++) {
    const c = cands[L >= N ? Math.floor((i * L) / N) : i % L];
    p.set(c.p, i * 3); n.set(c.n, i * 3);
    if (L < N && i >= L) { p[i * 3 + 2] -= 0.02 * Math.floor(i / L); }
  }
  return { p, n };
}

// Monolito: lastra alta, tessere su tutte le facce
function shapeMonolith() {
  const W = 1.5, H = 4.0, D = 0.42, s = isMobile ? 0.15 : 0.11;
  const c = [];
  for (let y = -H / 2 + s / 2; y < H / 2; y += s) {
    for (let x = -W / 2 + s / 2; x < W / 2; x += s) {
      c.push({ p: [x, y, D / 2], n: [0, 0, 1] });
      c.push({ p: [x, y, -D / 2], n: [0, 0, -1] });
    }
    for (let z = -D / 2 + s / 2; z < D / 2; z += s) {
      c.push({ p: [W / 2, y, z], n: [1, 0, 0] });
      c.push({ p: [-W / 2, y, z], n: [-1, 0, 0] });
    }
  }
  // ordine per altezza: nel fit il campionamento resta uniforme
  c.sort((a, b) => a.p[1] - b.p[1]);
  return fit(c);
}

// Mirror ball: anelli di latitudine come una vera sfera a specchi
function shapeBall() {
  const R = 1.65, c = [];
  const rings = Math.round(Math.sqrt(N * 0.8));
  for (let r = 0; r < rings; r++) {
    const phi = ((r + 0.5) / rings) * Math.PI;
    const ring = Math.max(4, Math.round(Math.sin(phi) * rings * 2));
    for (let k = 0; k < ring; k++) {
      const th = (k / ring) * Math.PI * 2 + r * 0.3;
      const n = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
      c.push({ p: n.map((v) => v * R), n });
    }
  }
  return fit(c);
}

// Vinile: anelli concentrici con il foro dell'etichetta
function shapeVinyl() {
  const c = [];
  for (let r = 0.62; r < 2.35; r += 0.085) {
    const ring = Math.round((Math.PI * 2 * r) / 0.085);
    for (let k = 0; k < ring; k++) {
      const th = (k / ring) * Math.PI * 2;
      c.push({ p: [Math.cos(th) * r, Math.sin(th) * r, 0], n: [0, 0, 1] });
    }
  }
  return fit(c);
}

// Coriandoli: nuvola ampia, orientamenti casuali (l'animazione li fa cadere)
function shapeConfetti() {
  const c = [];
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection();
    c.push({ p: [(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 5 - 0.5], n: [v.x, v.y, v.z] });
  }
  return fit(c);
}

// Cuore: area piena con un leggero rigonfiamento
function shapeHeart() {
  const c = [];
  const inside = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; };
  const st = isMobile ? 0.085 : 0.062;
  for (let y = -1.2; y < 1.4; y += st) {
    for (let x = -1.3; x < 1.3; x += st) {
      if (!inside(x, y)) continue;
      const bulge = Math.max(0, 1 - (x * x + (y - 0.1) * (y - 0.1)) * 0.6);
      const z = bulge * 0.5;
      const n = new THREE.Vector3(-x * 0.45, -(y - 0.1) * 0.45, 1).normalize();
      c.push({ p: [x * 1.55, y * 1.55, z], n: [n.x, n.y, n.z] });
    }
  }
  return fit(c);
}

// Griglia laser: pavimento a specchio che scorre verso la camera
function shapeGrid() {
  const c = [], cols = isMobile ? 26 : 44;
  const rows = Math.ceil(N / cols);
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      c.push({ p: [(k - (cols - 1) / 2) * 0.34, -1.9, 2.5 - r * 0.42], n: [0, 1, 0] });
    }
  }
  return fit(c);
}

// Onda blu: superficie che ondeggia (l'altezza è calcolata a ogni frame)
function shapeWave() {
  const c = [], cols = isMobile ? 26 : 50;
  const rows = Math.ceil(N / cols);
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      c.push({ p: [(k - (cols - 1) / 2) * 0.24, -1.2, 1.5 - r * 0.3], n: [0, 1, 0] });
    }
  }
  return fit(c);
}

// "6": campionato dai pixel del glifo disegnato in Archivo
function shapeSix() {
  const cw = 220, ch = 300;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 300px Archivo, Arial Black, sans-serif';
  ctx.fillText('6', cw / 2, ch / 2 + 12);
  const data = ctx.getImageData(0, 0, cw, ch).data;
  const c = [], st = isMobile ? 6 : 5;
  for (let y = 0; y < ch; y += st) {
    for (let x = 0; x < cw; x += st) {
      if (data[(y * cw + x) * 4 + 3] > 140) c.push({ p: [(x - cw / 2) / 70, -(y - ch / 2) / 70, 0], n: [0, 0, 1] });
    }
  }
  if (!c.length) return shapeMonolith();
  return fit(c);
}

function buildScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;

  // ambiente per i riflessi: stanza buia con strisce di luce (generata, nessuna texture esterna)
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x141418); // nero sollevato: le facce in ombra restano leggibili
  const strip = (w, h, x, y, z, ry, color, intensity = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; m.lookAt(0, 0, 0); envScene.add(m);
  };
  strip(10, 0.5, 0, 5, -6, 0, 0xffffff, 3);
  strip(0.5, 10, -7, 0, 2, 0, 0xffffff, 2.2);
  strip(0.4, 8, 7, 1, -2, 0, 0xffffff, 1.6);
  strip(12, 0.3, 0, -4, 6, 0, 0xffffff, 1.2);
  strip(3, 3, 5, 4, 5, 0, 0xe0218a, 1.4);
  strip(3, 3, -5, -3, -5, 0, 0x7b5cff, 1.2);
  // luci frontali (alle spalle della camera): le facce rivolte allo spettatore non restano nere
  strip(5, 0.35, 0, 3, 9, 0, 0xffffff, 1.8);
  strip(0.35, 5, -3.5, 0, 9, 0, 0xffffff, 1.2);
  strip(2.5, 2.5, 3.5, -2.5, 8, 0, 0xc8ff2e, 0.6);
  strip(8, 8, 0, 0, 12, 0, 0x2a2a30, 1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;

  // luci: due spot colorati che girano attorno alla forma e accendono i riflessi
  const lightA = new THREE.PointLight(0xc8ff2e, 30, 30, 1.6);
  const lightB = new THREE.PointLight(0xffffff, 18, 30, 1.6);
  scene.add(lightA, lightB, new THREE.AmbientLight(0xffffff, 0.15));

  const geo = new THREE.BoxGeometry(0.1, 0.1, 0.014);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.24, envMapIntensity: 1.35 });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  // tinta per tessera: bianco con alcune tessere che prendono l'accento del capitolo
  const seeds = new Float32Array(N), dirs = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    seeds[i] = Math.random();
    const d = new THREE.Vector3().randomDirection().multiplyScalar(1.5 + Math.random() * 3.5);
    dirs.set([d.x, d.y, d.z], i * 3);
  }
  const white = new THREE.Color(0xf3f1ec), tint = new THREE.Color();
  const accentColor = new THREE.Color(0xc8ff2e);
  // le tessere bianche si colorano una volta sola; al cambio di capitolo si ridipingono solo quelle accese
  const accented = [];
  for (let i = 0; i < N; i++) {
    if (seeds[i] < 0.22) accented.push(i); else mesh.setColorAt(i, white);
  }
  function paint() {
    tint.copy(white).lerp(accentColor, 0.85);
    for (const i of accented) mesh.setColorAt(i, tint);
    mesh.instanceColor.needsUpdate = true;
  }
  paint();

  // polvere nel fascio di luce
  const dust = particles({ count: isMobile ? 260 : 700, spread: [16, 10, 8], size: 0.03, color: 0xffffff, opacity: 0.5 });
  scene.add(dust);

  const mono = shapeMonolith();
  const shapes = [mono, shapeBall(), shapeVinyl(), shapeConfetti(), shapeHeart(), shapeGrid(), shapeWave(), shapeSix(), mono, mono];
  const M = isMobile;
  // posizione/scala/rotazione del gruppo per ogni forma (desktop / mobile)
  const layout = [
    { x: 0, y: M ? 0.9 : 0.35, s: M ? 0.95 : 1.3, rx: 0, ry: 0.5 },     // 0 Monolito (hero)
    { x: M ? 0 : 2.3, y: M ? 1.3 : 0.3, s: M ? 0.62 : 1, rx: 0, ry: 0 },  // 1 mirror ball
    { x: M ? 0.4 : 2.6, y: M ? 1.1 : 0.9, s: M ? 0.55 : 0.85, rx: -1.0, ry: -0.35 }, // 2 vinile
    { x: M ? 0 : -2.4, y: 0, s: 1, rx: 0, ry: 0 },                         // 3 coriandoli (lontano dal testo)
    { x: M ? 0.9 : 3.4, y: M ? 1.9 : 1.0, s: M ? 0.45 : 0.72, rx: 0, ry: 0 }, // 4 cuore
    { x: 0, y: 0, s: 1, rx: 0.08, ry: 0 },                                  // 5 griglia
    { x: 0, y: M ? -0.4 : -0.5, s: 1, rx: 0.15, ry: 0 },                   // 6 onda
    { x: M ? 0.4 : 2.8, y: M ? -0.1 : 0.1, s: M ? 0.55 : 1, rx: 0, ry: 0 }, // 7 "6"
    { x: M ? 0 : -2.5, y: M ? 1.0 : 0.2, s: M ? 0.62 : 0.9, rx: 0, ry: -0.4 }, // 8 Monolito (capitolo)
    { x: 0, y: M ? 0.4 : 0.2, s: M ? 0.85 : 1.15, rx: 0, ry: 0.2 },        // 9 Monolito finale, dietro il titolo
  ];

  // sezione → forma; le tessere tengono la forma per quasi tutto il capitolo e cambiano nel passaggio
  const plan = [
    ['#hero', 0], ['#paris', 1], ['#disco', 2], ['#ibiza', 3], ['#love', 4],
    ['#titanium', 4], ['#rave', 5], ['#blue', 6], ['#six', 7], ['#monolith', 8], ['#outro', 9],
  ].map(([sel, k]) => ({ el: document.querySelector(sel), k }));
  let marks = [];
  function measure() {
    const y0 = window.scrollY;
    marks = plan.map(({ el, k }) => {
      const r = el.getBoundingClientRect();
      const top = r.top + y0, bottom = r.bottom + y0;
      let a = top - vh() * 0.25, b = bottom - vh() * 0.9;
      if (b < a) { a = b = (top + bottom) / 2 - vh() * 0.5; }
      return { a, b, k };
    });
  }
  measure();
  ScrollTrigger.addEventListener('refresh', measure);

  // stato corrente: forma A, forma B, miscela f
  function stateAt(y) {
    if (y <= marks[0].b) return [marks[0].k, marks[0].k, 0];
    for (let i = 0; i < marks.length - 1; i++) {
      const m = marks[i], n = marks[i + 1];
      if (y >= m.a && y <= m.b) return [m.k, m.k, 0];
      if (y > m.b && y < n.a) {
        const f = (y - m.b) / Math.max(1, n.a - m.b);
        return [m.k, n.k, f * f * (3 - 2 * f)];
      }
    }
    const l = marks[marks.length - 1];
    return [l.k, l.k, 0];
  }

  // il Titanium ha già la sua sfera nel video: lì il 3D si spegne
  const canvasFade = { o: 1 };
  ScrollTrigger.create({
    trigger: '#titanium', start: 'top 40%', end: 'bottom 60%',
    onToggle: (self) => gsap.to(canvasFade, { o: self.isActive ? 0 : 1, duration: 0.6, ease: 'power2.out' }),
  });

  // ingresso: le tessere arrivano da una nuvola e si compongono nel Monolito
  const intro = { v: reducedMotion ? 0 : 1 };
  const heroIn = () => {
    if (reducedMotion) return;
    gsap.to(intro, { v: 0, duration: 2.6, ease: 'expo.out', delay: 0.15 });
  };

  const P = new THREE.Vector3(), Nrm = new THREE.Vector3(), Q = new THREE.Quaternion(), Qt = new THREE.Quaternion();
  const S = new THREE.Vector3(1, 1, 1), Mtx = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), E = new THREE.Euler();
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), na = new THREE.Vector3(), nb = new THREE.Vector3();
  const gPos = new THREE.Vector3();
  let lastAccent = '';

  // posizione e normale animate della forma k per la tessera i
  function sample(k, i, t, outP, outN) {
    const s = shapes[k];
    outP.set(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]);
    outN.set(s.n[i * 3], s.n[i * 3 + 1], s.n[i * 3 + 2]);
    switch (k) {
      case 0: case 8: case 9: { // Monolito che ruota lento
        const a = t * 0.18; const c = Math.cos(a), si = Math.sin(a);
        outP.set(outP.x * c + outP.z * si, outP.y, -outP.x * si + outP.z * c);
        outN.set(outN.x * c + outN.z * si, outN.y, -outN.x * si + outN.z * c);
        break;
      }
      case 1: { // la mirror ball gira
        const a = t * 0.35; const c = Math.cos(a), si = Math.sin(a);
        outP.set(outP.x * c + outP.z * si, outP.y, -outP.x * si + outP.z * c);
        outN.set(outN.x * c + outN.z * si, outN.y, -outN.x * si + outN.z * c);
        break;
      }
      case 2: { // il vinile gira con lo scroll del binario
        const a = -(t * 0.4 + disco.p * Math.PI * 6); const c = Math.cos(a), si = Math.sin(a);
        outP.set(outP.x * c - outP.y * si, outP.x * si + outP.y * c, outP.z);
        break;
      }
      case 3: { // coriandoli che cadono e girano
        const sd = seeds[i];
        outP.y = ((outP.y + 4 - t * (0.25 + sd * 0.35)) % 8 + 8) % 8 - 4;
        outP.x += Math.sin(t * 0.7 + sd * 20) * 0.25;
        E.set(t * (0.6 + sd), t * (0.9 - sd * 0.5), 0); outN.applyEuler(E);
        break;
      }
      case 4: { // battito del cuore
        const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 3.2)), 8) * 0.07;
        outP.multiplyScalar(beat);
        break;
      }
      case 5: { // il pavimento scorre verso la camera
        // avanza di una riga e riparte: la griglia è uniforme, il salto non si vede
        outP.z += (t * 0.9) % 0.42;
        break;
      }
      case 6: { // onda
        const x = outP.x, z = outP.z;
        const h = Math.sin(x * 0.9 + t * 1.6) * 0.32 + Math.sin(z * 1.1 + t * 1.1) * 0.22;
        outP.y += h;
        const dx = Math.cos(x * 0.9 + t * 1.6) * 0.29, dz = Math.cos(z * 1.1 + t * 1.1) * 0.24;
        outN.set(-dx, 1, -dz).normalize();
        break;
      }
      case 7: { // il 6 respira appena
        outP.z += Math.sin(t * 1.5 + outP.y * 1.2) * 0.06;
        break;
      }
      default: break;
    }
  }

  stage.onFrame((t, dt, ptr) => {
    canvas.style.opacity = canvasFade.o.toFixed(3);
    stage.setActive(canvasFade.o > 0.01);
    if (canvasFade.o <= 0.01) return; // 3D spento (Titanium): niente calcoli sulle tessere
    const y = lenis ? lenis.scroll : window.scrollY;
    const [ka, kb, f] = stateAt(y);
    // scatter: a metà passaggio le tessere esplodono e si ricompongono
    const burst = Math.sin(Math.PI * f) * 1.0 + intro.v * 2.2;

    for (let i = 0; i < N; i++) {
      sample(ka, i, t, pa, na);
      if (f > 0) { sample(kb, i, t, pb, nb); pa.lerp(pb, f); na.lerp(nb, f); }
      if (burst > 0.001) {
        // ogni tessera parte con un piccolo ritardo: l'esplosione ha un'onda, non un blocco
        const b = burst * (0.6 + seeds[i] * 0.8);
        pa.x += dirs[i * 3] * b; pa.y += dirs[i * 3 + 1] * b; pa.z += dirs[i * 3 + 2] * b;
      }
      if (na.lengthSq() < 1e-4) na.set(0, 0, 1);
      na.normalize();
      Q.setFromUnitVectors(Z, na);
      // tremolio per i riflessi: le tessere "brillano" a turno
      const tw = Math.sin(t * 2.2 + seeds[i] * 40) * 0.12 + burst * seeds[i] * 3;
      Qt.setFromAxisAngle(P.set(1, 0.4, 0).normalize(), tw);
      Q.multiply(Qt);
      const sc = 1 + (ka === 2 && kb === 2 ? -0.15 : 0);
      S.set(sc, sc, 1);
      Mtx.compose(pa, Q, S);
      mesh.setMatrixAt(i, Mtx);
    }
    mesh.instanceMatrix.needsUpdate = true;

    // gruppo: layout interpolato + parallasse del puntatore
    const la = layout[ka], lb = layout[kb];
    const lx = la.x + (lb.x - la.x) * f, ly = la.y + (lb.y - la.y) * f, ls = la.s + (lb.s - la.s) * f;
    gPos.set(lx, ly, 0);
    group.position.lerp(gPos, 0.12);
    group.scale.setScalar(group.scale.x + (ls - group.scale.x) * 0.12);
    group.rotation.x += ((la.rx + (lb.rx - la.rx) * f) - ptr.sy * 0.18 - group.rotation.x) * 0.08;
    group.rotation.y += ((la.ry + (lb.ry - la.ry) * f) + ptr.sx * 0.3 - group.rotation.y) * 0.08;

    // luci in orbita
    lightA.position.set(Math.cos(t * 0.6) * 5, 2 + Math.sin(t * 0.4) * 1.5, 4 + Math.sin(t * 0.6) * 2);
    lightB.position.set(Math.cos(t * 0.45 + 2) * -5, -1.5, 5);

    // accento del capitolo sulle tessere
    if (accentState.c !== lastAccent) {
      lastAccent = accentState.c;
      accentColor.set(lastAccent);
      lightA.color.copy(accentColor);
      paint();
    }

    dust.rotation.y = t * 0.02;
    dust.position.y = Math.sin(t * 0.2) * 0.2;

  });

  return { heroIn };
}

/* ------------------------------------------------------------------ */
/* AVVIO                                                               */
/* ------------------------------------------------------------------ */
const heroWords = document.querySelectorAll('.hero__word');
const heroIns = document.querySelectorAll('[data-hero-in]');
if (!reducedMotion) {
  gsap.set(heroWords, { yPercent: 105 });
  gsap.set(heroIns, { opacity: 0, y: 24 });
}

function heroEntrance() {
  if (reducedMotion) return;
  gsap.to(heroWords, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.25 });
  gsap.to(heroIns, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.7 });
}

const firstVideo = document.querySelector('#paris video');
const fontsReady = document.fonts ? document.fonts.load('900 300px Archivo') : Promise.resolve();
let scene3d = null;

if (webglAvailable()) {
  // il "6" è campionato dal font: la scena nasce quando il font è pronto
  fontsReady.catch(() => {}).finally(() => {
    try { scene3d = buildScene(); } catch (e) { console.warn('WebGL non disponibile', e); noWebGLFallback(); }
    if (root.classList.contains('is-ready') && scene3d) scene3d.heroIn();
  });
} else {
  noWebGLFallback();
}

boot([fontsReady, mediaReady(firstVideo)], {
  onReady: () => {
    heroEntrance();
    if (scene3d) scene3d.heroIn();
  },
});
