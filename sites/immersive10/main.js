// Immersive 10 — vetrina della collezione "Immersive Web Experiences".
// Regia: una corona di dieci schermi curvi (uno per brand) vista da fuori; lo scroll fa scendere la camera
// dentro il cerchio e poi lo fa ruotare mondo dopo mondo, prendendo palette, luce e video di ogni brand.
import { THREE, gsap, ScrollTrigger, isMobile, smoothScroll, splitText, createStage, particles, dotTexture } from './_shared/engine/core.js';
import { fetchBlob, soundtrack, soundButton, enterGate, exitLoader } from './_shared/engine/experience.js';

const root = document.documentElement;
const GL = root.classList.contains('is-gl');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches && !isMobile;
const INK = '#0E0D0C';
const PAPER = '#EDE8DF';

ScrollTrigger.config({ ignoreMobileResize: true });

const worldEls = [...document.querySelectorAll('.world')];
const W = worldEls.map((el) => ({
  el, slug: el.dataset.slug, name: el.dataset.name,
  bg: el.dataset.bg, fg: el.dataset.fg, ac: el.dataset.ac, at: el.dataset.at || el.dataset.ac,
  url: el.querySelector('a').href,
}));
const N = W.length;
const pad = (n) => String(n).padStart(2, '0');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (s) => {
  if (s[0] === '#') { const n = parseInt(s.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  const m = s.match(/[\d.]+/g) || [0, 0, 0];
  return [m[0] / 255, m[1] / 255, m[2] / 255];
};

/* ---------- comuni a tutte le modalità ---------- */

// link "mondo a caso": href reale, cambia a ogni passaggio
const rnd = document.getElementById('random-world');
const pickRandom = () => {
  const w = W[Math.floor(Math.random() * N)];
  rnd.href = w.url;
  rnd.setAttribute('aria-label', `Un mondo a caso: ${w.name}, si apre in una nuova scheda`);
};
pickRandom();
rnd.addEventListener('pointerenter', pickRandom);
rnd.addEventListener('focus', pickRandom);
rnd.addEventListener('click', () => setTimeout(pickRandom, 300));

// colonna sonora: parte solo dal gesto "Entra con musica"; il pulsante nella nav la spegne e la riaccende
const track = soundtrack('media/music.mp3', { volume: 0.45, key: 'immersive10-sound' });
const navActions = document.querySelector('.nav__actions');
soundButton(track, { mount: navActions, label: 'Musica' });

// dialog concept (nessun form, nessun dato raccolto)
const dlg = document.getElementById('dlg');
let lenis = null;
document.querySelectorAll('[data-dialog-open]').forEach((b) => b.addEventListener('click', () => {
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  root.classList.add('dlg-open');
  track.duck(0.35);
  if (lenis) lenis.stop();
}));
dlg.querySelector('[data-dialog-close]').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { root.classList.remove('dlg-open'); track.unduck(); if (lenis) lenis.start(); });
dlg.addEventListener('click', (e) => {
  if (e.target !== dlg) return;
  const r = dlg.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
});

// anteprime video nelle copertine dell'indice: un solo <video> condiviso, parte al passaggio del mouse
if (!reducedMotion) {
  const cv = document.createElement('video');
  cv.muted = true; cv.loop = true; cv.playsInline = true; cv.preload = 'none';
  cv.setAttribute('muted', ''); cv.setAttribute('playsinline', ''); cv.setAttribute('aria-hidden', 'true');
  cv.onplaying = () => cv.classList.add('is-on');
  document.querySelectorAll('.card').forEach((card) => {
    const media = card.querySelector('.card__media');
    const img = media.querySelector('img');
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (cv.parentNode !== media) {
        cv.classList.remove('is-on');
        media.appendChild(cv);
        cv.src = img.dataset.video;
      }
      const p = cv.play();
      if (p) p.catch(() => {});
    });
    card.addEventListener('pointerleave', () => { cv.pause(); cv.classList.remove('is-on'); });
  });
}

/* ---------- loader v2: lo spettro si riempie coi byte veri ---------- */
// Dieci barre, una per mondo: ognuna sale con i byte scaricati della sua immagine (fetch + stream → URL blob) e
// si completa quando la texture è decodificata. Il contatore non supera mai i byte arrivati. A carico finito le barre
// diventano un equalizzatore e compare la porta: "Entra con musica" / "Entra in silenzio". All'uscita dieci strisce
// nei colori dei brand salgono a coprire lo schermo e si ritirano verso l'alto sulla corona.
const loaderEl = document.querySelector('.loader');
root.classList.add('is-loading');
const ld = createLoader();
let ready = Promise.resolve();

function createLoader() {
  const el = loaderEl;
  el.classList.add('is-live');
  const fills = [...el.querySelectorAll('.loader__bars b')];
  const pctEl = el.querySelector('.loader__pct');
  const numEl = el.querySelector('.loader__num');
  const nameEl = el.querySelector('.loader__name');
  const n = fills.length;
  const want = fills.map(() => (isMobile ? 280000 : 480000)); // stima iniziale, poi il content-length vero
  const got = fills.map(() => 0);
  const dec = fills.map(() => 0);
  const shownBar = fills.map(() => 0);
  const parts = { fonts: 0 };
  const shown = { v: 0 };
  let gate = 0; // 0 → 1 quando compare la porta: le barre diventano un equalizzatore
  const total = () => {
    const bytes = got.reduce((a, b) => a + b, 0) / Math.max(1, want.reduce((a, b) => a + b, 0));
    return Math.min(1, bytes * 0.86 + parts.fonts * 0.04 + (dec.reduce((a, b) => a + b, 0) / n) * 0.1);
  };
  const mb = (v) => (v / 1048576).toFixed(1).replace('.', ',');
  let label = '';
  const setName = (txt) => {
    if (txt === label) return;
    label = txt;
    nameEl.textContent = txt;
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { parts.fonts = 1; });

  if (!reducedMotion) {
    gsap.from('.loader__kicker > *', { yPercent: 120, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 });
    gsap.from('.loader__bars i', { scaleY: 0, transformOrigin: '50% 100%', duration: 1, ease: 'expo.out', stagger: { each: 0.04, from: 'center' } });
    gsap.from('.loader__count', { y: 16, autoAlpha: 0, duration: 0.8, ease: 'power3.out', delay: 0.25 });
  }

  let raf = 0;
  const t0 = performance.now();
  const render = () => {
    const t = (performance.now() - t0) / 1000;
    const target = total();
    shown.v = Math.min(target, shown.v + Math.max((target - shown.v) * 0.1, 0.0025));
    pctEl.textContent = String(Math.round(shown.v * 100));
    fills.forEach((f, i) => {
      const tb = Math.min(1, (got[i] / want[i]) * 0.9 + dec[i] * 0.1);
      shownBar[i] += (tb - shownBar[i]) * 0.14;
      // a barra piena un respiro appena visibile; alla porta un equalizzatore vero e proprio
      const wob = reducedMotion ? 0 : (0.5 + 0.5 * Math.sin(t * (2.2 + i * 0.37) + i * 1.7)) * (0.05 + gate * 0.55) * shownBar[i];
      f.style.transform = `scaleY(${(0.03 + 0.97 * shownBar[i] - wob).toFixed(3)})`;
    });
    // nome del mondo in arrivo (il primo non ancora completo)
    const k = dec.findIndex((d) => !d);
    if (gate) setName('In ascolto');
    else if (k < 0) setName('Tutti accesi');
    else setName(W[k] ? `${W[k].name} ${mb(got[k])}/${mb(want[k])}` : `${k + 1} · ${mb(got[k])} MB`);
    raf = requestAnimationFrame(render);
  };
  render();

  return {
    bytes(i, g, t) { if (t) want[i] = t; got[i] = g; },
    decoded(i) {
      got[i] = want[i]; dec[i] = 1;
      numEl.textContent = pad(dec.reduce((a, b) => a + b, 0));
    },
    /** tutto carico (o timeout): il contatore arriva a 100, poi la porta */
    async finish({ timeout = false } = {}) {
      if (timeout) { got.forEach((_, i) => { got[i] = want[i]; dec[i] = 1; }); parts.fonts = 1; numEl.textContent = pad(n); }
      await new Promise((r) => { const w = () => (shown.v >= 0.999 ? r() : requestAnimationFrame(w)); w(); });
      gsap.to({ v: 0 }, { v: 1, duration: reducedMotion ? 0 : 1.2, ease: 'power2.inOut', onUpdate() { gate = this.targets()[0].v; } });
    },
    stop() { cancelAnimationFrame(raf); },
  };
}

/** Uscita: la porta sparisce, le barre si riempiono, dieci strisce salgono a sipario e si ritirano verso l'alto. */
function loaderExit(intro) {
  const tl = gsap.timeline({ paused: true });
  if (reducedMotion) {
    tl.to(loaderEl, { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }).add(() => intro && intro(), 0);
    return tl;
  }
  const strips = loaderEl.querySelectorAll('.loader__curtain i');
  tl.to('.loader__enter > *', { autoAlpha: 0, y: -14, duration: 0.3, stagger: 0.04, ease: 'power2.in' }, 0)
    .to('.loader__kicker, .loader__count', { autoAlpha: 0, y: -10, duration: 0.3, ease: 'power2.in' }, 0.05)
    .to('.loader__bars', { scaleY: 1.6, autoAlpha: 0, transformOrigin: '50% 100%', duration: 0.55, ease: 'power3.in' }, 0.1)
    .to(strips, { scaleY: 1, duration: 0.75, ease: 'expo.inOut', stagger: { each: 0.035, from: 'center' } }, 0.2)
    .addLabel('open', 1.15)
    .set(loaderEl, { backgroundColor: 'transparent' }, 'open')
    .set(strips, { transformOrigin: '50% 0%' }, 'open')
    .to(strips, { scaleY: 0, duration: 0.95, ease: 'expo.inOut', stagger: { each: 0.04, from: 'edges' } }, 'open')
    .add(() => intro && intro(), 'open+=0.1');
  return tl;
}

/** Sequenza comune: caricamento (tetto 12 s) → porta → uscita → intro. */
function enter(job, intro) {
  ready = (async () => {
    const late = new Promise((r) => setTimeout(() => r('late'), 12000));
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    const first = await Promise.race([Promise.all([job, fonts]), late]);
    await ld.finish({ timeout: first === 'late' });
    ScrollTrigger.refresh();
    await enterGate({ loader: loaderEl, track });
    root.classList.remove('is-loading');
    if (lenis) lenis.start();
    await exitLoader(loaderEl, { timeline: loaderExit(intro) });
    ld.stop();
  })();
  return ready;
}

if (!GL) staticMode(); else glMode();

/* =====================================================================
   Versione statica: reduced motion o niente WebGL. Tutto leggibile, niente pin.
   ===================================================================== */
function staticMode() {
  const mv = document.querySelector('.monitor__video');
  mv.controls = true; mv.preload = 'metadata';
  if (!reducedMotion && window.gsap) ScrollTrigger.create({ trigger: 'main', start: 'top top' }); // registro minimo
  // le dieci copertine dell'apertura arrivano col loader: avanzamento in byte reali
  const imgs = [...document.querySelectorAll('.hero__still img')];
  const jobs = imgs.map((img, i) => fetchBlob(img.getAttribute('src'), (g, t) => ld.bytes(i, g, t)).then((u) => {
    img.loading = 'eager';
    return new Promise((res) => {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
      img.src = u;
    }).then(() => ld.decoded(i));
  }));
  enter(Promise.all(jobs), null);
}

/* =====================================================================
   Versione completa
   ===================================================================== */
function glMode() {
  lenis = smoothScroll();
  if (lenis) lenis.stop();

  /* ---------- stage Three.js ---------- */
  const stage = createStage({ fov: 35, cameraPosition: [0, 5.6, 17.5], clearAlpha: 0, far: 120, toneMapping: THREE.NoToneMapping, dprMax: 1.25 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  const shade = document.querySelector('.shade');
  const dim = document.querySelector('.shade__dim');

  const R = 6;
  const STEP = (Math.PI * 2) / N;
  const ARC = STEP * 0.9;
  let portrait = window.innerWidth / window.innerHeight < 1;

  const vert = /* glsl */`
    varying vec2 vUv; varying float vDepth;
    void main() {
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vDepth = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const frag = /* glsl */`
    uniform sampler2D uMap; uniform sampler2D uVid;
    uniform float uMapA, uVidA, uPanA, uVidMix, uActive, uLit, uReveal, uVel, uFogNear, uFogFar, uHasMap;
    uniform vec3 uAccent, uFog;
    varying vec2 vUv; varying float vDepth;
    vec2 cover(vec2 uv, float ta, float pa) {
      vec2 s = pa > ta ? vec2(1.0, ta / pa) : vec2(pa / ta, 1.0);
      return (uv - 0.5) * s + 0.5;
    }
    void main() {
      vec2 uv = vUv;
      if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
      // apertura: la tendina sale dal basso con un filo di luce nel colore del brand
      float cut = uReveal * 1.2 - 0.1;
      if (uv.y > cut) discard;
      float glow = (1.0 - smoothstep(0.0, 0.12, cut - uv.y)) * (1.0 - step(0.999, uReveal));
      vec2 q = (uv - 0.5) * (1.0 - 0.05 * uActive) + 0.5;
      vec2 cm = cover(q, uMapA, uPanA);
      // campioni solo dove servono: separazione RGB solo mentre il cerchio ruota, video solo sullo schermo attivo
      vec3 col = vec3(0.06);
      if (uVidMix < 0.999) {
        float sh = clamp(uVel, -1.0, 1.0) * 0.014;
        vec3 img = texture2D(uMap, cm).rgb;
        if (abs(sh) > 0.0004) { img.r = texture2D(uMap, cm + vec2(sh, 0.0)).r; img.b = texture2D(uMap, cm - vec2(sh, 0.0)).b; }
        col = mix(col, img, uHasMap);
      }
      if (uVidMix > 0.001) col = mix(col, texture2D(uVid, cover(q, uVidA, uPanA)).rgb, uVidMix);
      col *= mix(uLit, 1.0, uActive);
      if (!gl_FrontFacing) col *= 0.55;
      vec2 d = uv - 0.5;
      col *= 1.0 - dot(d, d) * 0.5;
      float e = min(min(uv.x, 1.0 - uv.x) * uPanA, min(uv.y, 1.0 - uv.y));
      col = mix(col, uAccent, (1.0 - smoothstep(0.0, 0.007, e)) * uActive);
      col += uAccent * glow * 0.85;
      col = mix(col, uFog, smoothstep(uFogNear, uFogFar, vDepth));
      gl_FragColor = vec4(col, 1.0);
    }`;

  function panelGeometry() {
    const w = R * ARC;
    const h = portrait ? w / 0.8 : (w * 9) / 16;
    const g = new THREE.PlaneGeometry(w, h, 40, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const phi = p.getX(i) / R;
      p.setXYZ(i, R * Math.sin(phi), p.getY(i), -R * Math.cos(phi));
    }
    p.needsUpdate = true;
    g.computeBoundingSphere();
    return { g, w, h };
  }

  const blank = new THREE.DataTexture(new Uint8Array([14, 13, 12, 255]), 1, 1);
  blank.needsUpdate = true;
  const ring = new THREE.Group();
  scene.add(ring);
  let geo = panelGeometry();

  const panels = W.map((w, i) => {
    const u = {
      uMap: { value: blank }, uVid: { value: blank },
      uMapA: { value: 16 / 9 }, uVidA: { value: 720 / 406 }, uPanA: { value: geo.w / geo.h },
      uVidMix: { value: 0 }, uActive: { value: 0 }, uLit: { value: 1 }, uReveal: { value: 0 }, uVel: { value: 0 },
      uFogNear: { value: 16 }, uFogFar: { value: 30 }, uHasMap: { value: 0 },
      uAccent: { value: new THREE.Vector3(...rgb(w.ac)) }, uFog: { value: new THREE.Vector3(...rgb(INK)) },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo.g, mat);
    mesh.rotation.y = -i * STEP;
    ring.add(mesh);
    return { mesh, u, intro: 0 };
  });

  // anelli di luce sopra e sotto gli schermi + pozza di luce sul pavimento
  const lineMat = new THREE.LineBasicMaterial({ color: PAPER, transparent: true, opacity: 0.38 });
  let lines = [];
  function buildLines() {
    lines.forEach((l) => { ring.remove(l); l.geometry.dispose(); });
    lines = [1, -1].map((s) => {
      const pts = [];
      for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(a) * R, s * (geo.h / 2 + 0.24), Math.cos(a) * R)); }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
      ring.add(l);
      return l;
    });
  }
  buildLines();
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(R * 3.2, R * 3.2),
    new THREE.MeshBasicMaterial({ map: dotTexture(), color: PAPER, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  pool.rotation.x = -Math.PI / 2;
  scene.add(pool);
  const dust = particles({ count: isMobile ? 240 : 760, spread: [R * 1.7, 9, R * 1.7], size: isMobile ? 0.05 : 0.04, color: PAPER, opacity: 0.5 });
  scene.add(dust);
  function placeFloor() { pool.position.y = -geo.h / 2 - 0.9; }
  placeFloor();

  // texture: fotogramma finale 16:9 su schermi orizzontali, copertina 4:5 su schermi verticali
  // v2: texture HD (2560 px desktop, 1216×1520 mobile) scaricate col loader in byte reali → URL blob → GPU
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  function loadSet(onEach, fetcher) {
    return Promise.all(W.map(async (w, i) => {
      const url = portrait ? `media/${w.slug}-thumb.webp` : `media/${w.slug}-frame.webp`;
      const src = fetcher ? await fetcher(url, i) : url;
      await new Promise((res) => {
        loader.load(src, (t) => {
          t.colorSpace = THREE.NoColorSpace; // valori sRGB grezzi: lo shader li restituisce così come sono
          t.anisotropy = maxAniso;
          const P = panels[i];
          const old = P.u.uMap.value;
          P.u.uMap.value = t; P.u.uMapA.value = t.image.width / t.image.height; P.u.uHasMap.value = 1;
          if (old !== blank) old.dispose();
          if (src !== url) URL.revokeObjectURL(src);
          if (onEach) onEach(i);
          res();
        }, undefined, () => { if (onEach) onEach(i); res(); });
      });
    }));
  }

  /* ---------- camera: corona vista da fuori → gru dentro il cerchio ---------- */
  let path;
  function buildPath() {
    const V = THREE.Vector3;
    const lookY = portrait ? -0.42 : -0.15;
    path = {
      pos: new THREE.CatmullRomCurve3(portrait
        ? [new V(0, 7.6, 19.5), new V(0, 8.2, 8), new V(0, 3.6, 1.6), new V(0, 0, 0.001)]
        : [new V(0, 5.6, 17.5), new V(0, 6.6, 7.5), new V(0, 3.2, 1.6), new V(0, 0, 0.001)]),
      look: new THREE.CatmullRomCurve3([new V(0, portrait ? -1.6 : 0.2, 0), new V(0, -1.2, -1.5), new V(0, -0.6, -4), new V(0, lookY, -R)]),
    };
  }
  buildPath();
  function fitFov() {
    const a = window.innerWidth / window.innerHeight;
    if (a >= 1) return 35;
    const hf = THREE.MathUtils.degToRad(37);
    return Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / a)));
  }
  camera.fov = fitFov();
  camera.updateProjectionMatrix();

  stage.onResize(() => {
    camera.fov = fitFov();
    camera.updateProjectionMatrix();
    const p = window.innerWidth / window.innerHeight < 1;
    if (p !== portrait) {
      portrait = p;
      const old = geo.g;
      geo = panelGeometry();
      panels.forEach((P) => { P.mesh.geometry = geo.g; P.u.uPanA.value = geo.w / geo.h; });
      old.dispose();
      buildLines(); placeFloor(); buildPath(); loadSet();
    }
  });

  /* ---------- stato di scroll ---------- */
  const intro = { p: 0 };
  const reel = { p: 0, f: 0, fs: 0 };
  const HOLD = 0.5;
  const U = N - 1 + HOLD;
  const fOf = (p) => {
    const u = p * U;
    const i = Math.min(N - 1, Math.floor(u));
    const t = u - i;
    if (i >= N - 1 || t <= HOLD) return i;
    const k = (t - HOLD) / (1 - HOLD);
    return i + k * k * (3 - 2 * k);
  };

  /* ---------- apertura: testo ---------- */
  const heroChars = splitText(document.querySelector('.hero__word'), 'chars');
  gsap.set(heroChars, { yPercent: 105 });
  gsap.set('.hero__num span', { scaleY: 0, transformOrigin: '50% 100%' });
  gsap.set('.hero__kicker, .hero__lead', { autoAlpha: 0, y: 24 });
  gsap.to('.hero__title', { yPercent: -38, ease: 'none', scrollTrigger: { trigger: '#apertura', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__ui', { y: -140, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#apertura', start: 'top top', end: '55% top', scrub: true } });

  /* ---------- manifesto: parole che si accendono (pinned) ---------- */
  const words = splitText(document.querySelector('.manifesto__text'), 'words');
  gsap.timeline({
    scrollTrigger: { trigger: '#manifesto', start: 'top top', end: () => '+=' + window.innerHeight * 1.4, pin: true, scrub: true },
  }).to(words, { opacity: 1, stagger: 0.12, duration: 0.5, ease: 'none' })
    .from('.manifesto__label', { opacity: 0, duration: 0.3 }, 0);

  ScrollTrigger.create({
    trigger: '#apertura', start: 'top top', endTrigger: '#mondi', end: 'top top',
    onUpdate: (s) => { intro.p = s.progress; },
  });

  /* ---------- mondi: pin lungo, un mondo ogni ~85% di viewport ---------- */
  const reelST = ScrollTrigger.create({
    trigger: '#mondi', start: 'top top', end: () => '+=' + window.innerHeight * (portrait ? 0.75 : 0.85) * N,
    pin: true, onUpdate: (s) => { reel.p = s.progress; reel.f = fOf(s.progress); },
  });

  /* uscita dai mondi: quando il pin si sblocca la scena sale sotto l'indice, ma i testi non devono mai passare
     sotto la nav. Titolo/contatore e binario (in alto) si spengono nell'ultimo tratto del pin; il testo del mondo
     (in basso) si spegne mentre l'indice entra, e finisce ben prima di raggiungere la nav. */
  gsap.to(['.reel__top', '.rail'], {
    autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '#mondi', start: () => reelST.end - window.innerHeight * 0.18, end: () => reelST.end, scrub: true, invalidateOnRefresh: true },
  });
  gsap.to('.worlds', {
    autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '#indice', start: 'top bottom', end: 'top 62%', scrub: true },
  });

  const railBtns = [...document.querySelectorAll('.rail__dot')];
  railBtns.forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.go;
    const y = reelST.start + ((i + HOLD * 0.5) / U) * (reelST.end - reelST.start);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  }));

  const idxEl = document.querySelector('.reel__idx');
  const hint = document.querySelector('.reel__hint');
  const nameChars = W.map((w) => splitText(w.el.querySelector('.world__name'), 'chars'));

  /* tinta: palette del brand su pagina, nebbia, luci e particelle */
  const tint = { bg: INK, fg: PAPER, ac: PAPER };
  let navMode = 'paper';
  const lineColor = new THREE.Color(PAPER);
  function applyTint() {
    root.style.setProperty('--bg', tint.bg);
    root.style.setProperty('--fg', tint.fg);
    root.style.setProperty('--ac', tint.ac);
    if (navMode === 'fg') root.style.setProperty('--navc', tint.fg);
    const fog = rgb(tint.bg);
    panels.forEach((P) => P.u.uFog.value.set(fog[0], fog[1], fog[2]));
    lineColor.setStyle(tint.ac);
    lineMat.color.copy(lineColor);
    pool.material.color.copy(lineColor);
    dust.material.color.copy(lineColor);
  }
  let themed = null;
  function theme(key, bg, fg, ac) {
    if (themed === key) return;
    themed = key;
    gsap.to(tint, { bg, fg, ac, duration: 0.9, ease: 'power2.inOut', overwrite: true, onUpdate: applyTint });
  }
  function setNav(mode, solid) {
    navMode = mode;
    root.style.setProperty('--navc', mode === 'fg' ? tint.fg : mode === 'ink' ? INK : PAPER);
    root.dataset.nav = solid ? (mode === 'ink' ? 'paper' : 'ink') : '';
  }

  /* video del mondo attivo: un solo <video>, caricato quando il cerchio si ferma */
  const vid = document.createElement('video');
  vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto'; vid.crossOrigin = 'anonymous';
  vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
  const vtex = new THREE.VideoTexture(vid);
  vtex.colorSpace = THREE.NoColorSpace;
  vtex.minFilter = THREE.LinearFilter; vtex.magFilter = THREE.LinearFilter; vtex.generateMipmaps = false;
  let vidFor = -1;
  let vidTimer = 0;
  let reelVisible = false;
  vid.addEventListener('loadedmetadata', () => {
    if (vidFor >= 0 && vid.videoWidth) panels[vidFor].u.uVidA.value = vid.videoWidth / vid.videoHeight;
  });
  vid.addEventListener('playing', () => {
    // la texture video si aggancia allo schermo solo quando ci sono fotogrammi decodificati
    if (vidFor >= 0) panels[vidFor].u.uVid.value = vtex;
    if (vidFor >= 0 && vidFor === active && reelVisible) gsap.to(panels[vidFor].u.uVidMix, { value: 1, duration: 0.9, ease: 'power2.out', overwrite: true });
  });
  function fadeVideoOut() {
    if (vidFor >= 0) gsap.to(panels[vidFor].u.uVidMix, { value: 0, duration: 0.3, overwrite: true });
  }
  function scheduleVideo() {
    clearTimeout(vidTimer);
    if (vidFor !== active) fadeVideoOut();
    vidTimer = setTimeout(() => {
      if (!reelVisible || active < 0) return;
      if (vidFor !== active) {
        vid.pause();
        if (vidFor >= 0) panels[vidFor].u.uVid.value = blank;
        vidFor = active;
        vid.src = `media/${W[active].slug}.mp4`;
      }
      const p = vid.play();
      if (p) p.catch(() => {});
    }, 420);
  }
  function stopVideo() {
    clearTimeout(vidTimer);
    fadeVideoOut();
    vid.pause();
  }

  let active = -1;
  function setActive(i) {
    if (i === active) return;
    active = i;
    W.forEach((w, k) => w.el.classList.toggle('is-active', k === i));
    railBtns.forEach((b, k) => b.classList.toggle('is-on', k === i));
    idxEl.textContent = pad(i + 1);
    gsap.fromTo(nameChars[i], { yPercent: 108 }, { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.028, overwrite: true });
    gsap.fromTo(W[i].el.querySelectorAll('.world__meta, .world__concept, .world__go'), { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.07, delay: 0.12, overwrite: true });
    if (i > 0 && hint) gsap.to(hint, { autoAlpha: 0, duration: 0.4 });
    theme('w' + i, W[i].bg, W[i].fg, W[i].ac);
    root.style.setProperty('--at', W[i].at);
    scheduleVideo();
  }

  /* ---------- dopo i mondi: il canvas si spegne (§12.1) ---------- */
  ScrollTrigger.create({
    trigger: '#indice', start: 'top top', end: 'max',
    onToggle: (s) => {
      const off = s.isActive;
      canvas.style.visibility = off ? 'hidden' : 'visible';
      shade.style.visibility = off ? 'hidden' : 'visible';
      stage.setActive(!off);
      if (off) stopVideo();
    },
  });
  // colore della nav per sezione
  [['#apertura', 'paper'], ['#manifesto', 'paper'], ['#mondi', 'fg'], ['#indice', 'ink', 1], ['#metodo', 'paper', 1], ['#finale', 'paper', 1]]
    .forEach(([sel, mode, solid]) => ScrollTrigger.create({
      trigger: sel, start: 'top 36px', end: 'bottom 36px',
      onToggle: (s) => { if (s.isActive) setNav(mode, solid); },
    }));

  /* ---------- risoluzione adattiva: se i frame durano troppo si scende di densità, poi si risale ---------- */
  const dprTop = renderer.getPixelRatio();
  let dprNow = dprTop;
  let frameAcc = 0, frameN = 0, slowRuns = 0, fastRuns = 0;
  stage.onFrame((t, dt) => {
    if (canvas.style.visibility === 'hidden' || dt <= 0) return;
    frameAcc += dt; frameN++;
    if (frameN < 40) return;
    const avg = frameAcc / frameN;
    frameAcc = 0; frameN = 0;
    if (avg > 1 / 42) { slowRuns++; fastRuns = 0; } else if (avg < 1 / 56) { fastRuns++; slowRuns = 0; } else { slowRuns = 0; fastRuns = 0; }
    let next = dprNow;
    if (slowRuns >= 2 && dprNow > 0.75) { next = Math.max(0.75, dprNow - 0.25); slowRuns = 0; }
    if (fastRuns >= 4 && dprNow < dprTop) { next = Math.min(dprTop, dprNow + 0.25); fastRuns = 0; }
    if (next !== dprNow) { dprNow = next; renderer.setPixelRatio(next); renderer.setSize(window.innerWidth, window.innerHeight, false); }
  });

  /* ---------- loop per frame ---------- */
  let spin = 0;
  const spinner = { v: 2.4 };
  let introPlayed = false;
  let prevRot = 0;
  let velS = 0;
  let lastDim = '';
  const look = new THREE.Vector3();
  stage.onFrame((t, dt, pointer) => {
    const ip = intro.p;
    const k = smooth(0.55, 1, ip);
    // rotazione automatica della corona (si ferma appena si inizia a scorrere)
    spin += spinner.v * dt * (1 - smooth(0, 0.12, ip));
    const base = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
    reel.fs += (reel.f - reel.fs) * Math.min(1, dt * 7);
    const rot = spin + (base + reel.fs * STEP - spin) * k;
    ring.rotation.y = rot;
    ring.rotation.x = pointer.sy * 0.05 * (1 - k);
    const vel = dt > 0 ? (rot - prevRot) / dt : 0;
    prevRot = rot;
    velS += (Math.max(-1, Math.min(1, vel * 0.35)) - velS) * 0.15;

    // camera lungo la gru
    const e = ip < 0.5 ? 4 * ip * ip * ip : 1 - Math.pow(-2 * ip + 2, 3) / 2;
    path.pos.getPointAt(e, camera.position);
    path.look.getPointAt(e, look);
    camera.position.x += pointer.sx * 1.1 * (1 - k);
    camera.position.y += pointer.sy * 0.5 * (1 - k);
    look.x += pointer.sx * 0.9 * k;
    look.y += pointer.sy * 0.35 * k;
    camera.lookAt(look);

    // schermi
    const lit = 1 - 0.68 * k;
    panels.forEach((P, i) => {
      let d = Math.abs(reel.fs - i);
      d = Math.min(d, N - d);
      P.u.uActive.value = Math.max(0, 1 - d) * k;
      P.u.uLit.value = lit;
      P.u.uVel.value = velS;
      const r = P.intro;
      P.u.uReveal.value = clamp01(r * 1.18);
      P.mesh.scale.setScalar(1 + (1 - r) * 0.75);
      P.mesh.position.y = (1 - r) * -2.6;
    });
    dust.rotation.y += dt * 0.02;
    dust.position.y = Math.sin(t * 0.25) * 0.25;
    const dimV = (smooth(0.1, 0.28, ip) * (1 - smooth(0.84, 0.97, ip)) * (portrait ? 0.82 : 0.72)).toFixed(2);
    if (dimV !== lastDim) { dim.style.opacity = dimV; lastDim = dimV; }

    // ingresso e uscita dalla sezione mondi
    const inReel = ip > 0.86 && !(canvas.style.visibility === 'hidden');
    if (inReel !== reelVisible) {
      reelVisible = inReel;
      if (!inReel) { stopVideo(); theme('ink', INK, PAPER, PAPER); }
      else { const i = Math.round(reel.fs) % N; active = -1; setActive(i); }
    }
    if (reelVisible && introPlayed) {
      const i = Math.round(reel.f) % N;
      if (i !== active) setActive(i);
    }
  });

  /* ---------- avvio: loader → porta d'ingresso → uscita coreografata → intro della hero ---------- */
  const texReady = loadSet((i) => ld.decoded(i), (url, i) => fetchBlob(url, (g, t) => ld.bytes(i, g, t)));
  gsap.set('.nav > *', { autoAlpha: 0, y: -16 });
  enter(texReady, () => {
    const tl = gsap.timeline({ onComplete: () => { introPlayed = true; } });
    tl.to('.nav > *', { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.6);
    tl.to(spinner, { v: 0.07, duration: 2.8, ease: 'power3.out' }, 0);
    panels.forEach((P, i) => tl.to(P, { intro: 1, duration: 1.5, ease: 'expo.out' }, 0.05 + i * 0.065));
    tl.to(heroChars, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, 0.25);
    tl.to('.hero__num span', { scaleY: 1, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.55);
    tl.to('.hero__kicker, .hero__lead', { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, 0.7);
  });
  // il master del metodo in memoria (URL blob, all-intra 1080×1440): lo scrub non aspetta la rete
  ready.then(() => gsap.delayedCall(2.5, methodInMemory));

  /* ---------- reveal dei titoli (parole) ---------- */
  document.querySelectorAll('.index__title, .method__title, .finale__title').forEach((el) => {
    const ws = splitWordsKeep(el);
    gsap.from(ws, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  gsap.from('.card', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: { each: 0.06 }, scrollTrigger: { trigger: '.cards', start: 'top 85%' } });
  // parallasse leggero sulle copertine (terzo piano di profondità)
  if (!isMobile) {
    document.querySelectorAll('.card__media img').forEach((img, i) => {
      gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      void i;
    });
  }

  // etichette mono: decodifica a caratteri quando entrano (effetto "scramble" del catalogo, nessun hover)
  document.querySelectorAll('.manifesto__label, .index__label, .extra__label, .method__label, .finale__label').forEach((el) => {
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => scramble(el) });
  });
  gsap.from('.finale__list li', { yPercent: 70, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.045, scrollTrigger: { trigger: '.finale__list', start: 'top 88%' } });
  gsap.fromTo('.extra__media', { clipPath: 'inset(0 0 100% 0 round 8px)' }, { clipPath: 'inset(0 0 0% 0 round 8px)', duration: 1.3, ease: 'expo.inOut', scrollTrigger: { trigger: '.extra', start: 'top 80%' } });
  gsap.from('.extra__body > *', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.extra', start: 'top 70%' } });

  methodSection();
  finaleSection();
  microInteractions();
  ScrollTrigger.sort();
}

/** Scarica il master del metodo per intero e lo sostituisce senza salti (data-hd="1" a sostituzione avvenuta). */
async function methodInMemory() {
  const mv = document.querySelector('.monitor__video');
  const url = mv.getAttribute('src');
  const blob = await fetchBlob(url);
  if (blob === url) return;
  const t = mv.currentTime;
  mv.addEventListener('loadeddata', () => {
    if (t) mv.currentTime = t;
    mv.dataset.hd = '1';
    mv.dispatchEvent(new CustomEvent('hd-ready'));
  }, { once: true });
  mv.preload = 'auto';
  mv.src = blob;
  mv.load();
}

/** Decodifica a caratteri: il testo passa da segni casuali a quello vero, da sinistra a destra. */
function scramble(el, { duration = 0.9 } = {}) {
  const txt = el.dataset.txt || (el.dataset.txt = el.textContent);
  const set = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·';
  const o = { p: 0 };
  return gsap.to(o, {
    p: 1, duration, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(o.p * txt.length);
      let out = txt.slice(0, n);
      for (let k = n; k < txt.length; k++) out += txt[k] === ' ' ? ' ' : set[(Math.random() * set.length) | 0];
      el.textContent = out;
    },
    onComplete: () => { el.textContent = txt; },
  });
}

/* ---------- metodo: il master video di VERTEX comandato dallo scroll ---------- */
function methodSection() {
  const mv = document.querySelector('.monitor__video');
  const monitor = document.querySelector('.monitor');
  const tc = document.querySelector('.monitor__tc');
  const dirTxt = document.querySelector('.monitor__dirtxt');
  const bar = document.querySelector('.monitor__bar i');
  const steps = [...document.querySelectorAll('.step')];
  const ticks = document.createElement('div');
  ticks.className = 'method__ticks';
  ticks.setAttribute('aria-hidden', 'true');
  steps.forEach(() => ticks.appendChild(document.createElement('i')));
  document.querySelector('.steps').before(ticks);
  const tickEls = [...ticks.children];
  const m = { p: 0, ps: 0, on: false };
  let step = -1;
  const setStep = (i) => {
    if (i === step) return;
    step = i;
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    tickEls.forEach((s, k) => s.classList.toggle('is-on', k <= i));
  };
  setStep(0);
  ScrollTrigger.create({
    trigger: '#metodo', start: () => `top ${window.innerHeight * 2}px`, once: true,
    onEnter: () => { mv.preload = 'auto'; mv.load(); },
  });
  ScrollTrigger.create({
    trigger: '#metodo', start: 'top top', end: () => '+=' + window.innerHeight * (isMobile ? 3 : 2.6), pin: true,
    onUpdate: (s) => {
      m.p = s.progress;
      setStep(Math.min(steps.length - 1, Math.floor(s.progress * steps.length * 0.9999)));
      const back = s.direction < 0;
      if (monitor.classList.contains('is-back') !== back) {
        monitor.classList.toggle('is-back', back);
        dirTxt.textContent = back ? 'indietro' : 'avanti';
      }
    },
    onToggle: (s) => { m.on = s.isActive; },
  });
  const fmt = (v) => `00:${v < 10 ? '0' : ''}${v.toFixed(1)}`;
  let lastTc = '';
  gsap.ticker.add(() => {
    if (!m.on && Math.abs(m.p - m.ps) < 0.001) return;
    m.ps += (m.p - m.ps) * 0.18;
    const sx = `scaleX(${m.ps.toFixed(3)})`;
    if (bar.style.transform !== sx) bar.style.transform = sx;
    const d = mv.duration || 12.25;
    const target = m.ps * (d - 0.05);
    if (mv.readyState >= 2 && !mv.seeking && Math.abs(mv.currentTime - target) > 1 / 30) mv.currentTime = target;
    const s = fmt(mv.readyState >= 1 ? mv.currentTime : target) + ' / 00:12.2';
    if (s !== lastTc) { tc.textContent = s; lastTc = s; }
  });
}

/* ---------- finale: spettro dei dieci colori + anteprima che segue il cursore ---------- */
function finaleSection() {
  gsap.fromTo('.finale__spectrum i', { scaleY: 0.04 }, {
    scaleY: 1, ease: 'none', stagger: 0.06,
    scrollTrigger: { trigger: '.finale__spectrum', start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
  if (!finePointer) return;
  const fl = document.querySelector('.finale__float');
  const xTo = gsap.quickTo(fl, 'x', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(fl, 'y', { duration: 0.5, ease: 'power3' });
  document.querySelectorAll('.finale__list a').forEach((a) => {
    a.addEventListener('pointerenter', (e) => {
      if (fl.getAttribute('src') !== a.dataset.thumb) fl.src = a.dataset.thumb;
      gsap.set(fl, { x: e.clientX + 28, y: e.clientY - 150 });
      gsap.to(fl, { autoAlpha: 1, scale: 1, rotate: -3, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
    });
    a.addEventListener('pointermove', (e) => { xTo(e.clientX + 28); yTo(e.clientY - 150); });
    a.addEventListener('pointerleave', () => gsap.to(fl, { autoAlpha: 0, scale: 0.92, rotate: 0, duration: 0.3, overwrite: 'auto' }));
  });
}

/* ---------- cursore, bottoni magnetici, inclinazione delle copertine ---------- */
function microInteractions() {
  if (!finePointer) return;
  root.classList.add('has-cursor');
  const cur = document.querySelector('.cursor');
  const label = cur.querySelector('.cursor__label');
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.22, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.22, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest('[data-cursor], a, button');
    const txt = t && t.dataset.cursor;
    cur.classList.toggle('has-label', !!txt);
    cur.classList.toggle('is-hover', !!t && !txt);
    if (txt) label.textContent = txt;
  });

  document.querySelectorAll('[data-magnet]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - (r.left + r.width / 2)) * 0.22);
      my((e.clientY - (r.top + r.height / 2)) * 0.32);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });

  document.querySelectorAll('.card__link').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 9);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/** Split in parole che conserva i tag interni (es. <em>), per i reveal dei titoli. */
function splitWordsKeep(el) {
  const out = [];
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((tk) => {
          if (!tk) return;
          if (/^\s+$/.test(tk)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const c = document.createElement('span'); c.className = 'c'; c.textContent = tk;
          w.appendChild(c); frag.appendChild(w); out.push(c);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  return out;
}
