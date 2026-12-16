// Andrea Cammarota Sartoria da Napoli — "Il filo della misura".
// Lo scroll è il metro da sarto. Protagonista: Andrea, scontornato, nella hero.
// Il 3D resta un accompagnamento leggero: un telo di cotone che si srotola e, nel metodo, il gesso sul tessuto.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, particles, isMobile, reducedMotion, splitText,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();

// ---------------------------------------------------------------- utilità
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k); // smoothstep
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const COL = {
  linen: new THREE.Color('#f2ece1'), ink: new THREE.Color('#121c2a'),
  azzurro: new THREE.Color('#5b8fc7'), seta: new THREE.Color('#7b1e2c'), gesso: new THREE.Color('#e9e4d8'),
};
const touch = !window.matchMedia('(pointer: fine)').matches;

// ---------------------------------------------------------------- tipografia hero
const heroTitle = document.querySelector('.hero__title');
heroTitle.setAttribute('aria-label', 'Andrea Cammarota');
const heroLetters = [];
heroTitle.querySelectorAll('[data-hero]').forEach((line) => {
  const txt = line.textContent;
  line.textContent = '';
  line.setAttribute('aria-hidden', 'true');
  [...txt].forEach((ch) => {
    const w = document.createElement('span');
    w.className = 'w';
    const c = document.createElement('span');
    c.className = 'letter';
    c.textContent = ch;
    w.appendChild(c);
    line.appendChild(w);
    heroLetters.push(c);
  });
});
gsap.set(heroLetters, { yPercent: 115, rotate: 7 });
autoReveal();

// ---------------------------------------------------------------- fondale fisso (sotto il canvas)
const backdrop = document.createElement('div');
backdrop.className = 'backdrop';
backdrop.setAttribute('aria-hidden', 'true');
document.body.prepend(backdrop);

// ---------------------------------------------------------------- avanzamento delle scene
// valori grezzi dallo scroll (raw) e valori smorzati usati dalla regia (P)
const raw = { h: 0, m: 0, c: 0, v: 0, page: 0 };
const P = { ...raw };
const progress = (sel, key, start = 'top top', end = 'bottom bottom') =>
  ScrollTrigger.create({ trigger: sel, start, end, onUpdate: (s) => { raw[key] = s.progress; } });
progress('#hero', 'h');
progress('#metodo', 'm');
progress('#cravatte', 'c');
progress('#visita', 'v', 'top bottom', 'bottom bottom');
progress(document.body, 'page');

// sezioni trasparenti (mostrano il 3D): quali sono a schermo
const vis = { hero: true, metodo: false };
let stage = null;
function onVisibility() {
  const dark = vis.metodo;
  gsap.to(backdrop, { backgroundColor: vis.hero && !dark ? '#f2ece1' : '#121c2a', duration: 0.4, overwrite: true });
  if (stage) {
    const any = vis.hero || vis.metodo;
    stage.setActive(any);
    stage.renderer.domElement.style.visibility = any ? 'visible' : 'hidden';
  }
}
Object.keys(vis).forEach((id) => ScrollTrigger.create({
  trigger: `#${id}`, start: 'top bottom', end: 'bottom top',
  onToggle: (s) => { vis[id] = s.isActive; onVisibility(); },
}));

// nav e metro chiari sulle sezioni scure
['#metodo', '#cravatte', '#visita'].forEach((sel) => ScrollTrigger.create({
  trigger: sel, start: 'top 64px', end: 'bottom 64px',
  onToggle: (s) => document.body.classList.toggle(`dark-${sel.slice(1)}`, s.isActive),
}));
const nav = document.querySelector('.nav');
ScrollTrigger.create({ start: () => window.innerHeight * 0.9, end: 'max', onToggle: (s) => nav.classList.toggle('is-solid', s.isActive) });

// ---------------------------------------------------------------- metro da sarto
const tapeFill = document.querySelector('.tape__fill');
const tapeNum = document.querySelector('.tape__num');
let lastCm = -1;
gsap.ticker.add(() => {
  const cm = Math.round(P.page * 100);
  tapeFill.style.transform = `scaleY(${P.page.toFixed(4)})`;
  if (cm !== lastCm) { tapeNum.textContent = cm; lastCm = cm; }
});

// ---------------------------------------------------------------- hero: uscita con parallax leggero
gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } })
  .to('.hero__copy', { y: -80, autoAlpha: 0, ease: 'none' }, 0)
  .to('.hero__sarto', { yPercent: 10, ease: 'none' }, 0)
  .to('.hero__scroll', { autoAlpha: 0, duration: 0.2 }, 0);

// ---------------------------------------------------------------- bottega: parallax a tre piani
document.querySelectorAll('[data-depth]').forEach((el) => {
  const d = parseFloat(el.dataset.depth);
  gsap.fromTo(el, { yPercent: -d }, { yPercent: d, ease: 'none', scrollTrigger: { trigger: '.bottega', start: 'top bottom', end: 'bottom top', scrub: true } });
});
gsap.fromTo('.marquee__row', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
const back = document.querySelector('.bottega__back');
if (!touch) {
  const bx = gsap.quickTo(back, 'x', { duration: 1.2, ease: 'power3' });
  window.addEventListener('pointermove', (e) => bx((e.clientX / window.innerWidth - 0.5) * -60), { passive: true });
}

// ---------------------------------------------------------------- metodo: capitoli
const steps = gsap.utils.toArray('.step');
const stepTl = gsap.timeline({ scrollTrigger: { trigger: '#metodo', start: 'top top', end: 'bottom bottom', scrub: true } });
steps.forEach((st, i) => {
  const kids = st.children;
  if (i > 0) stepTl.fromTo(kids, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.6, ease: 'power3.out' }, i * 2);
  if (i < steps.length - 1) stepTl.to(kids, { autoAlpha: 0, y: -40, stagger: 0.03, duration: 0.5, ease: 'power2.in' }, i * 2 + 1.45);
});
// una foto per capitolo: la successiva sale a tendina dal basso mentre la precedente arretra
const mshots = gsap.utils.toArray('.mshot');
mshots.forEach((sh, i) => {
  const img = sh.querySelector('img');
  if (i > 0) {
    const at = i * 2 - 0.55;
    stepTl.fromTo(sh, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut' }, at)
      .fromTo(img, { scale: 1.3, yPercent: 8 }, { scale: 1.08, yPercent: 0, duration: 0.9, ease: 'power3.out' }, at)
      .to(mshots[i - 1].querySelector('img'), { scale: 0.92, autoAlpha: 0.35, duration: 0.9, ease: 'power2.in' }, at);
  }
  // lenta deriva mentre il capitolo resta a schermo
  stepTl.fromTo(img, { scale: i ? 1.08 : 1.15 }, { scale: 1, duration: 1.4, ease: 'none', immediateRender: false }, i ? i * 2 + 0.35 : 0);
});
stepTl.to({}, { duration: 0.6 }); // respiro finale sull'ultimo capitolo
const nowEl = document.querySelector('.metodo__now');
const barEl = document.querySelector('.metodo__progress i');
let lastStep = -1;
gsap.ticker.add(() => {
  const s = Math.min(3, Math.floor((P.m * stepTl.duration() + 0.3) / 2)); // allineato alla timeline dei capitoli
  if (s !== lastStep) { nowEl.textContent = String(s + 1).padStart(2, '0'); lastStep = s; }
  barEl.style.transform = `scaleX(${P.m.toFixed(4)})`;
});

// ---------------------------------------------------------------- dettagli: galleria orizzontale pinnata (catalogo GSAP 011)
const track = document.querySelector('.dettagli__track');
const shots = gsap.utils.toArray('.dettagli .shot');
const galleryTween = gsap.to(track, {
  x: () => -(track.scrollWidth - window.innerWidth),
  ease: 'none',
  scrollTrigger: {
    trigger: '.dettagli', start: 'top top', end: () => `+=${track.scrollWidth - window.innerWidth}`,
    pin: '.dettagli__pin', scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1,
  },
});
// ogni foto si apre dal basso quando entra nella galleria e la sua immagine scorre dentro la maschera
shots.forEach((fig) => {
  const mask = fig.querySelector('.shot__mask');
  const img = fig.querySelector('img');
  gsap.fromTo(mask, { clipPath: 'inset(100% 0% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out',
    scrollTrigger: { trigger: fig, containerAnimation: galleryTween, start: 'left 95%', end: 'left 55%', scrub: true },
  });
  gsap.fromTo(img, { xPercent: -6, scale: 1.12 }, {
    xPercent: 6, scale: 1, ease: 'none',
    scrollTrigger: { trigger: fig, containerAnimation: galleryTween, start: 'left right', end: 'right left', scrub: true },
  });
  gsap.from(fig.querySelector('figcaption'), {
    y: 20, autoAlpha: 0, duration: 0.6, ease: 'power2.out',
    scrollTrigger: { trigger: fig, containerAnimation: galleryTween, start: 'left 70%' },
  });
});

// ---------------------------------------------------------------- foto singole: maschera + parallax
gsap.utils.toArray('.reveal-img').forEach((fig) => {
  const mask = fig.querySelector('.shot__mask');
  gsap.fromTo(mask, { clipPath: 'inset(12% 12% 12% 12% round 6px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'power2.out',
    scrollTrigger: { trigger: fig, start: 'top 90%', end: 'top 35%', scrub: true },
  });
  gsap.fromTo(fig.querySelector('img'), { yPercent: -8 }, {
    yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true },
  });
});

// ---------------------------------------------------------------- bottega: il testo si accende parola per parola (catalogo GSAP 006)
gsap.utils.toArray('[data-highlight]').forEach((p) => {
  const words = splitText(p, 'words');
  gsap.fromTo(words, { opacity: 0.16 }, {
    opacity: 1, ease: 'none', stagger: 0.1,
    scrollTrigger: { trigger: p, start: 'top 85%', end: 'bottom 45%', scrub: true },
  });
});

// ---------------------------------------------------------------- tiktok: le card si aprono a ventaglio (catalogo GSAP 043)
const ttCards = gsap.utils.toArray('.tiktok__feed .tt');
gsap.from(ttCards, {
  y: 90, rotation: (i) => (i % 2 ? 4 : -4), autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07,
  scrollTrigger: { trigger: '.tiktok__feed', start: 'top 80%' },
});

// player ufficiale TikTok: si carica solo vicino alla sezione, il riquadro resta cliccabile se TikTok non risponde
const ttSection = document.querySelector('#tiktok');
function loadTikTok() {
  ttSection.querySelectorAll('[data-tt]').forEach((fig) => {
    const f = document.createElement('iframe');
    f.src = `https://www.tiktok.com/player/v1/${fig.dataset.tt}?music_info=0&description=0&rel=0&closed_caption=0`;
    f.title = fig.querySelector('.tiktok__cap')?.textContent || 'Video TikTok';
    f.loading = 'lazy';
    f.allow = 'encrypted-media; fullscreen; picture-in-picture';
    f.addEventListener('load', () => fig.classList.add('is-live'), { once: true });
    fig.prepend(f);
  });
}
new IntersectionObserver((entries, io) => {
  if (entries.some((e) => e.isIntersecting)) { loadTikTok(); io.disconnect(); }
}, { rootMargin: '900px 0px' }).observe(ttSection);

// tilt delle card col puntatore (solo desktop: su touch restano ferme)
if (!touch) {
  ttCards.forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}
// bottoni magnetici
document.querySelectorAll('.magnetic').forEach((el) => {
  if (touch) return;
  const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
  const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    mx((e.clientX - r.left - r.width / 2) * 0.3);
    my((e.clientY - r.top - r.height / 2) * 0.35);
  });
  el.addEventListener('pointerleave', () => { mx(0); my(0); });
});

// ================================================================= SCENA 3D
function fabricTexture() {
  // cotone bianco con righina azzurra napoletana + trama
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f4ee';
  g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    g.fillStyle = 'rgba(70,120,186,.78)'; g.fillRect(x + 4, 0, 5, 512);
    g.fillStyle = 'rgba(70,120,186,.28)'; g.fillRect(x + 12, 0, 2, 512);
  }
  // trama: fili orizzontali e verticali appena visibili
  for (let y = 0; y < 512; y += 2) { g.fillStyle = `rgba(20,30,50,${0.025 + Math.random() * 0.03})`; g.fillRect(0, y, 512, 1); }
  for (let x = 0; x < 512; x += 2) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(x, 0, 1, 512); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2.6);
  t.anisotropy = 8;
  return t;
}
// segni di gesso del cartamodello, in coordinate del telo (solo linee: niente taglio né ricomposizione)
const W = 5.2, H = 3.4;
const CHALK = [
  [[-2.45, -1.55], [-1.0, -1.55], [-1.0, 1.05], [-1.35, 1.4], [-2.1, 1.4], [-2.45, 1.05]],
  [[-0.85, -1.55], [-0.05, -1.55], [-0.05, 0.95], [-0.3, 1.3], [-0.85, 1.4]],
  [[0.1, -1.55], [0.9, -1.55], [0.9, 1.4], [0.35, 1.3], [0.1, 0.95]],
  [[1.15, -1.55], [1.75, -1.55], [1.98, 0.7], [1.55, 0.98], [1.02, 0.7]],
  [[1.1, 1.12], [2.45, 1.12], [2.45, 1.45], [1.1, 1.45]],
  [[2.1, -1.55], [2.5, -1.55], [2.5, -0.6], [2.1, -0.6]],
];

// Scena 3D volutamente leggera (richiesta del committente): un telo di cotone che si srotola e ondeggia
// dietro la foto di Andrea; nel metodo si posa sul banco e il gesso segna il cartamodello.
function buildScene() {
  stage = createStage({ fov: 32, cameraPosition: [0, 0, 8], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  renderer.domElement.style.visibility = 'visible';

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.05);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
  key.position.set(3, 4, 6);
  const lamp = new THREE.PointLight(0xffc98a, 0, 10, 1.8);
  lamp.position.set(1.5, 2.4, 2.4);
  scene.add(hemi, key, lamp);
  const KEY_MORNING = new THREE.Color(0xfff4e6), KEY_LAMP = new THREE.Color(0xffd7a3);

  const fabricMat = new THREE.MeshPhysicalMaterial({
    map: fabricTexture(), roughness: 0.82, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xdfe8f5), side: THREE.DoubleSide,
  });
  const rig = new THREE.Group();
  scene.add(rig);

  // telo: rotolo che si srotola (morph della geometria) + onde
  const clothGeo = new THREE.PlaneGeometry(W, H, isMobile ? 56 : 96, isMobile ? 36 : 60);
  const clothBase = clothGeo.attributes.position.array.slice();
  rig.add(new THREE.Mesh(clothGeo, fabricMat));
  const C = { edge: -W / 2 - 0.01, amp: 1, R: 0.2 };
  function updateCloth(t) {
    const pos = clothGeo.attributes.position;
    const a = pos.array;
    for (let i = 0; i < pos.count; i++) {
      const x = clothBase[i * 3], y = clothBase[i * 3 + 1];
      const wave = (0.13 * Math.sin(x * 1.25 + t * 1.05) + 0.08 * Math.sin(y * 2.1 + t * 1.6 + x * 0.5) + 0.045 * Math.sin((x + y) * 3.1 - t * 2.0)) * C.amp;
      let X = x, Z = wave;
      if (x > C.edge) {
        const th = (x - C.edge) / C.R;
        const r = Math.max(0.05, C.R - 0.0045 * th);
        X = C.edge + r * Math.sin(th);
        Z = r * (1 - Math.cos(th)) + wave * 0.2;
      }
      a[i * 3] = X; a[i * 3 + 2] = Z;
    }
    pos.needsUpdate = true;
    clothGeo.computeVertexNormals();
  }

  const chalkMat = new THREE.LineBasicMaterial({ color: 0xe9e4d8, transparent: true, opacity: 0.95 });
  const chalkLines = CHALK.map((pts) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...pts, pts[0]].map(([x, y]) => new THREE.Vector3(x, y, 0.012))), chalkMat);
    l.userData.count = pts.length + 1;
    l.geometry.setDrawRange(0, 0);
    rig.add(l);
    return l;
  });

  // qualche filo sciolto e il pulviscolo della bottega
  const loose = new THREE.Group();
  const looseCols = [0x2f5f93, 0x7b1e2c, 0x5b8fc7];
  for (let i = 0; i < (isMobile ? 2 : 4); i++) {
    const pts = [];
    let p = new THREE.Vector3(1 + Math.random() * 3, 0.6 + Math.random() * 1.6, (Math.random() - 0.2) * 2); // in alto a destra, lontano dal titolo
    for (let k = 0; k < 7; k++) { pts.push(p.clone()); p = p.add(new THREE.Vector3((Math.random() - 0.3) * 0.8, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.6)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.006, 5, false),
      new THREE.MeshStandardMaterial({ color: looseCols[i % looseCols.length], roughness: 0.7 }));
    tube.userData.spin = (Math.random() - 0.5) * 0.12;
    loose.add(tube);
  }
  scene.add(loose);
  const dust = particles({ count: isMobile ? 200 : 500, spread: [16, 10, 10], size: 0.026, color: 0x2a3647, opacity: 0.3 });
  scene.add(dust);

  const M = isMobile;
  const HERO = { p: M ? [0, 1.0, -1] : [0.2, 0.25, -1.2], r: [-0.38, -0.32, -0.14], s: M ? 0.62 : 1.05 };
  const TABLE = { p: M ? [0, 0.75, 0] : [1.45, 0.75, 0], r: [-0.98, -0.12, -0.05], s: M ? 0.6 : 0.82 };

  const intro = { k: reducedMotion ? 1 : 0 };
  window.__introCloth = () => gsap.to(intro, { k: 1, duration: 2.4, ease: 'power2.inOut' });

  stage.onFrame((t, dt, ptr) => {
    const k = reducedMotion ? 1 : 1 - Math.pow(0.0001, dt);
    for (const key2 of Object.keys(P)) P[key2] = lerp(P[key2], raw[key2], k);
    const { h, m } = P;
    const inMetodo = vis.metodo || (!vis.hero && m > 0);

    let camZ = 8, camX = 0, camY = 0, chalk = 0, warm = 0;
    if (!inMetodo) {
      C.edge = lerp(-W / 2 - 0.01, W / 2 + 0.05, easeInOut(intro.k));
      C.amp = 1;
      rig.position.set(...HERO.p); rig.rotation.set(...HERO.r); rig.scale.setScalar(HERO.s);
      camY = -h * 0.6; // la camera sale appena, senza tuffarsi nel tessuto
    } else {
      C.edge = W / 2 + 0.05;
      const k1 = ease(seg(m, 0, 0.25));
      rig.position.set(...HERO.p.map((v, i) => lerp(v, TABLE.p[i], k1)));
      rig.rotation.set(...HERO.r.map((v, i) => lerp(v, TABLE.r[i], k1)));
      rig.scale.setScalar(lerp(HERO.s, TABLE.s, k1));
      C.amp = lerp(1, 0.08, ease(seg(m, 0.05, 0.3)));
      chalk = seg(m, 0.3, 0.75);
      warm = seg(m, 0.5, 1);
      camZ = lerp(8.4, 7.4, ease(m)); camY = lerp(1.1, 0.2, ease(m)); camX = lerp(-0.2, 0.25, m);
    }
    rig.visible = !inMetodo; // nel metodo parlano le foto dei capitoli
    rig.rotation.y += Math.sin(t * 0.35) * 0.03;
    updateCloth(t);
    chalkLines.forEach((l, i) => l.geometry.setDrawRange(0, Math.floor(l.userData.count * clamp01(chalk * 1.4 - i * 0.07))));
    key.color.copy(KEY_MORNING).lerp(KEY_LAMP, warm);
    lamp.intensity = warm * 3;

    loose.visible = !inMetodo;
    loose.children.forEach((l) => { l.rotation.z += l.userData.spin * dt; });
    loose.position.y = -h * 2;
    dust.material.color.copy(inMetodo ? COL.linen : COL.ink);
    dust.rotation.y = t * 0.015;
    dust.position.y = -P.page * 4;

    const px = touch ? 0 : ptr.sx, py = touch ? 0 : ptr.sy;
    camera.position.set(camX + px * 0.3, camY + py * 0.2, camZ);
    camera.lookAt(camX * (inMetodo ? 0.4 : 1), camY * (inMetodo ? 0.3 : 1), 0);
  });
}

// senza 3D i progressi si smorzano qui
gsap.ticker.add(() => { if (!stage) for (const k of Object.keys(P)) P[k] = raw[k]; });
// ---------------------------------------------------------------- avvio
function intro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(heroLetters, { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.04 }, 0.15)
    .to('.hero__lead', { autoAlpha: 1, y: 0, duration: 1.2 }, 0.9)
    .to('.hero__scroll', { autoAlpha: 1, duration: 1 }, 1.3);
  if (window.__introCloth) window.__introCloth();
}

if (webglAvailable()) buildScene(); else noWebGLFallback();
ScrollTrigger.sort(); // la galleria pinnata sta in alto: i trigger sotto di lei si calcolano dopo il suo spazio
if (lenis) lenis.stop();
boot([], {
  onReady: () => {
    if (lenis) lenis.start();
    intro();
    onVisibility();
  },
});
