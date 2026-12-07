// 2Buttons — The Loft. Lo studio come plastico 3D navigabile: ogni area è una pagina del sito.
// Click su un'area (o sul suo segnaposto) → la camera vola lì e partono le interazioni dell'area.
// Scroll, frecce e swipe portano all'area successiva o precedente (scroll a blocchi).
import * as THREE from 'three';
import { gsap, ScrollTrigger, createStage, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile } from './_shared/engine/core.js';
import { quality, adaptiveDPR } from './_shared/engine/immersive/perf.js';
import { fontsReady } from './_shared/engine/immersive/typography.js';
import { buildLoft, COLORS } from './loft.js';
import { createHolo } from './holo.js';
import { codeScreen, previewScreen, workScreen, crtScreen } from './screens.js';
import { createPipeline } from './post.js';

/* ---------------- dati ---------------- */
const STOPS = [
  { id: 'intro', label: 'The loft', pos: [4.2, 10.8, 19.5], look: [0.2, 0.9, -0.6], fov: 30, panel: 0 },
  { id: 'mind', label: 'The mind', pos: [-3.3, 2.75, 4.6], look: [-7.0, 1.0, 1.4], fov: 38, panel: 1 },
  { id: 'make', label: 'What we make', pos: [-2.9, 2.35, -0.1], look: [-5.35, 1.8, -4.9], fov: 42, panel: 1 },
  { id: 'strategy', label: 'The strategy', pos: [2.9, 2.15, 1.7], look: [-0.05, 1.5, -4.3], fov: 40, panel: 1 },
  { id: 'method', label: 'The method', pos: [1.0, 3.9, 6.6], look: [0.05, 0.55, 1.6], fov: 40, panel: 1 },
  { id: 'work', label: 'Portfolio', pos: [4.9, 2.35, 2.5], look: [5.75, 1.75, -5.3], fov: 40, panel: 1 },
  { id: 'lab', label: 'Experiments', pos: null, look: null, fov: 44, panel: 1 },
  { id: 'end', label: 'Talk about', pos: [-10.2, 12.6, 14.2], look: [0.6, 0.2, -0.9], fov: 30, panel: 0 },
];
const N = STOPS.length;
const IDX = Object.fromEntries(STOPS.map((s, i) => [s.id, i]));

const CATS = [
  { key: 'product', name: 'Product experiences', text: 'We turn products into the protagonists of experiences to explore, understand and desire.' },
  { key: 'brand', name: 'Brand experiences', text: 'We bring a brand’s identity to life through recognisable, engaging digital worlds.' },
  { key: 'cultural', name: 'Cultural experiences', text: 'New ways to tell the story of places, museums, works of art, cultural heritage and exhibitions.' },
  { key: 'digital', name: 'Digital activations', text: 'Experiences built for campaigns, events, launches and special initiatives, designed to get people talking.' },
];
const STEPS = [['Attract.', 'Capture attention.'], ['Engage.', 'Turn curiosity into engagement.'], ['Remember.', 'Leave a lasting impression.'], ['Act.', 'Prompt an action.']];
const WORK = [
  { name: 'Ecohome Specialist', kind: 'Live site', url: 'https://www.ecohomespecialist.it/', domain: 'ecohomespecialist.it', cover: 'media/work/ecohome.webp' },
  { name: 'Speaqi Guides', kind: 'Live site', url: 'https://guides.speaqi.com/', domain: 'guides.speaqi.com', cover: 'media/work/speaqi.webp' },
  { name: 'Futura Dischi', kind: 'Live site', url: 'https://futuradischi.it/', domain: 'futuradischi.it', cover: 'media/work/futuradischi.webp' },
  { name: 'Studio Crom Animation', kind: 'Live site', url: 'https://www.studiocromanimation.com/', domain: 'studiocromanimation.com', cover: 'media/work/studiocrom.webp' },
  { name: 'Ileven', kind: 'Live site', url: 'https://ileven.it', domain: 'ileven.it', cover: 'media/work/ileven.webp' },
];
const LAB = [
  { name: 'Gravity', kind: 'Zero-G showroom', url: 'https://gravity-zero-g-showroom.netlify.app/', domain: 'gravity-zero-g-showroom.netlify.app', cover: 'media/work/gravity.webp', video: 'media/work/gravity.mp4' },
  { name: 'Wild Hop', kind: 'Craft brewery · Fictional brand', url: 'https://wildhop-3d-concept.netlify.app/', domain: 'wildhop-3d-concept.netlify.app', cover: 'media/work/wildhop.webp', video: 'media/work/wildhop.mp4' },
  { name: 'Stadio Maradona', kind: 'Stadium · Naples', url: 'https://stadio-maradona-3d-concept.netlify.app/', domain: 'stadio-maradona-3d-concept.netlify.app', cover: 'media/work/maradona.webp', video: 'media/work/maradona.mp4' },
  { name: 'Anyma', kind: '3D concept', url: 'https://anyma-3d-concept.netlify.app/', domain: 'anyma-3d-concept.netlify.app', cover: 'media/work/anyma.webp', video: 'media/work/anyma.mp4' },
  { name: 'Emanuele Esposito', kind: 'Concept', url: 'https://emanueleesposito-concept.netlify.app/', domain: 'emanueleesposito-concept.netlify.app', cover: 'media/work/esposito.webp', video: 'media/work/esposito.mp4' },
  { name: 'Testudo Guscio', kind: 'Concept', url: 'https://testudo-guscio.netlify.app/', domain: 'testudo-guscio.netlify.app', cover: 'media/work/testudo.webp' },
  { name: 'Immersive Concepts', kind: 'Immersive concept', url: 'https://immersive-10-concepts.netlify.app/', domain: 'immersive-10-concepts.netlify.app', cover: 'media/work/immersive.webp', video: 'media/work/immersive.mp4' },
];

/* ---------------- utilità ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const pad = (n) => String(n).padStart(2, '0');
const root = document.documentElement;

/* ---------------- testi del pannello (riempiti da JS dai dati sopra) ---------------- */
function fillLists() {
  const mkList = (sel, list) => { const ol = $(sel); if (!ol) return; ol.innerHTML = list.map((w) => `<li><a href="${w.url}" target="_blank" rel="noopener">${w.name}</a> <span>${w.kind}</span></li>`).join(''); };
  mkList('.js-work-list', WORK);
  mkList('.js-lab-list', LAB);
}

/* ======================================================================================= */
// interfaccia di test comune ai siti immersivi (scripts/shots-p.mjs, scripts/check-immersive.mjs)
let readyResolve;
const exp = { ready: new Promise((r) => { readyResolve = r; }), timeline: { beats: STOPS.map((s, i) => ({ id: s.id, start: i / (N - 1), end: i / (N - 1) })) }, seek: () => {} };
window.__exp = exp;

async function start() {
  fillLists();
  const loader = $('.loader');
  const bar = $('.loader__bar i');
  const pct = $('[data-loader-pct]');
  const progress = (v) => { if (bar) bar.style.transform = `scaleX(${v})`; if (pct) pct.textContent = pad(Math.round(v * 100)); };
  const reveal = () => {
    root.classList.add('is-ready');
    if (loader) gsap.to(loader, { autoAlpha: 0, duration: reducedMotion ? 0.01 : 0.8, ease: 'power2.inOut', delay: 0.15, onComplete: () => loader.remove() });
  };

  // la pagina scorre su una traccia lunga N schermate: lo scroll è la macchina da presa
  const track = $('.track');
  track.style.height = `${N * 100}svh`;
  const lenis = smoothScroll();

  if (!webglAvailable()) {
    noWebGLFallback();
    ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });
    await fontsReady(['400 16px Gatega', '700 16px Gatega']);
    progress(1); reveal();
    readyResolve();
    return;
  }

  await fontsReady(['300 120px Gatega', '400 40px Gatega', '700 220px Gatega']);
  progress(0.1);
  const stage = createStage({ fov: 30, near: 0.1, far: 120, clearColor: 0xdcdbe4, clearAlpha: 1, exposure: 1.0, toneMapping: THREE.NeutralToneMapping, dprMax: 1.5 });
  stage.setActive(false); // il render lo fa la catena di post-processing
  const { renderer, scene, camera } = stage;
  // senza GPU (rendering software) si parte leggeri; ?q=high|mid|low forza un livello
  {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    const forced = new URLSearchParams(location.search).get('q');
    if (['high', 'mid', 'low'].includes(forced)) quality.tier = forced;
    else if (/swiftshader|llvmpipe|software|basic render/i.test(name)) quality.tier = 'low';
    else if (quality.tier === 'low') quality.tier = 'mid'; // telefoni: la qualità adattiva scala da sola se serve
    quality.shadows = quality.tier !== 'low';
  }
  renderer.shadowMap.enabled = quality.shadows !== false;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const dpr = adaptiveDPR(stage, { min: 0.5 });
  void dpr;
  progress(0.2);

  const loft = await buildLoft({ stage, quality, isMobile, progress: (v) => progress(0.2 + v * 0.65) });
  const Z = loft.zones;
  const lens = createPipeline(renderer, scene, camera, { tier: quality.tier });
  window.__loftStats = loft.stats;

  // ologramma sopra il plinto
  const holo = createHolo({ count: Math.round(4200 * quality.particles) + 600 });
  holo.group.position.copy(Z.make.holoAt);
  loft.root.add(holo.group);

  // schermi
  const code = await codeScreen();
  const preview = previewScreen();
  const scrMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  Z.mind.monitors[0].material = scrMat(code.texture);
  Z.mind.monitors[1].material = scrMat(preview.texture);
  const ws = workScreen(renderer);
  Z.work.screen.material = ws.material;
  const crt = crtScreen();
  Z.lab.crt.material = crt.material;
  progress(0.9);

  // posa della camera per il cabinato, ricavata dalla sua posizione (il flipper resta a destra)
  {
    const a = Z.lab.arcade.position, f = Z.lab.fwd;
    STOPS[IDX.lab].pos = [a.x + f.x * 3.7, 2.15, a.z + 1.45];
    STOPS[IDX.lab].look = [a.x + f.x * 0.15, 1.45, a.z + 0.5];
  }

  /* ---------------- pose della camera, adattate allo schermo ---------------- */
  const poses = STOPS.map(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30 }));
  const fitPts = [[-8.3, 0, -5.8], [8.3, 0, -5.8], [-8.3, 4.2, -5.8], [8.3, 4.2, -5.8], [-8.3, -0.6, 3.5], [8.3, -0.6, 3.5], [-6, -0.6, 5.6], [6, -0.6, 5.6], [-8.3, 4.2, 3.5], [8.3, 4.2, 3.5]].map((p) => new THREE.Vector3(...p));
  const probe = new THREE.PerspectiveCamera();
  function computePoses() {
    const W = innerWidth, H = innerHeight, aspect = W / H;
    STOPS.forEach((s, i) => {
      const P = poses[i];
      P.pos.set(...s.pos); P.look.set(...s.look); P.fov = s.fov;
      if (!s.panel) {
        // vista d'insieme: si allontana finché il plastico entra tutto nell'inquadratura
        const dir = P.pos.clone().sub(P.look);
        const base = dir.length();
        dir.normalize();
        let k = 1;
        probe.aspect = aspect; probe.fov = P.fov; probe.updateProjectionMatrix();
        for (let it = 0; it < 40; it++) {
          probe.position.copy(P.look).addScaledVector(dir, base * k); probe.lookAt(P.look); probe.updateMatrixWorld();
          const ok = fitPts.every((p) => { const v = p.clone().project(probe); return Math.abs(v.x) < (aspect < 1 ? 0.84 : 0.8) && Math.abs(v.y) < (aspect < 1 ? 0.62 : 0.74); });
          if (ok) break;
          k *= 1.06;
        }
        if (aspect > 1.9) k *= 0.96;
        P.pos.copy(P.look).addScaledVector(dir, base * k);
      } else if (aspect < 1) {
        // telefono in verticale: un passo indietro e obiettivo più ampio, il pannello occupa il basso
        const dir = P.pos.clone().sub(P.look);
        P.pos.copy(P.look).addScaledVector(dir, 1.42);
        P.fov = s.fov + 12;
      }
    });
  }
  computePoses();

  const tmpA = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30 };
  const cur = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30, travel: 0, panel: 0 };
  function blend(A, B, e, out, liftK = 0.16) {
    const d = A.pos.distanceTo(B.pos);
    out.pos.lerpVectors(A.pos, B.pos, e);
    out.pos.y += Math.sin(Math.PI * e) * Math.min(3.2, d * liftK);
    out.look.lerpVectors(A.look, B.look, e);
    out.fov = A.fov + (B.fov - A.fov) * e + Math.sin(Math.PI * e) * 5;
    out.travel = Math.sin(Math.PI * e);
    return out;
  }

  /* ---------------- stato della navigazione ---------------- */
  const nav = { s: 0, sTarget: 0, active: -1, flight: null, auto: false, dir: 1, lastS: 0, touching: false };
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const yOf = (i) => (i / (N - 1)) * maxScroll();

  ScrollTrigger.create({
    trigger: track, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      nav.sTarget = self.progress * (N - 1);
      if (nav.auto || nav.flight) return;
      if (Math.abs(nav.sTarget - nav.lastS) > 1e-4) nav.dir = Math.sign(nav.sTarget - nav.lastS);
      nav.lastS = nav.sTarget;
      clearTimeout(nav.timer);
      nav.timer = setTimeout(settle, 150);
    },
  });
  window.addEventListener('touchstart', () => { nav.touching = true; }, { passive: true });
  window.addEventListener('touchend', () => { nav.touching = false; }, { passive: true });

  function settle() {
    if (nav.flight || nav.auto) return;
    if (nav.touching) { nav.timer = setTimeout(settle, 120); return; }
    const s = nav.sTarget, near = Math.round(s);
    if (Math.abs(s - near) < 0.004) return;
    const target = clamp(nav.dir > 0 ? Math.ceil(s - 0.05) : Math.floor(s + 0.05), 0, N - 1);
    glide(target);
  }

  function glide(i) {
    i = clamp(i, 0, N - 1);
    if (!lenis) { window.scrollTo(0, yOf(i)); nav.sTarget = i; return; }
    nav.auto = true;
    const dist = Math.abs(i - nav.sTarget);
    lenis.scrollTo(yOf(i), {
      duration: 1.15 + dist * 0.35, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), lock: true, force: true,
      onComplete: () => {
        nav.auto = false; nav.lastS = nav.sTarget;
        // l'inerzia del trackpad non deve far saltare all'area dopo
        lenis.stop(); setTimeout(() => lenis.start(), 420);
      },
    });
  }

  function fly(i) {
    i = clamp(i, 0, N - 1);
    if (nav.flight) nav.flight.tween.kill();
    const from = { pos: cur.pos.clone(), look: cur.look.clone(), fov: cur.fov };
    const done = () => {
      nav.flight = null; nav.s = i; nav.sTarget = i;
      if (lenis) { lenis.scrollTo(yOf(i), { immediate: true, force: true }); lenis.start(); } else window.scrollTo(0, yOf(i));
      nav.lastS = i;
    };
    if (reducedMotion) {
      gsap.to(lens.uniforms.uFade, { value: 1, duration: 0.18, onComplete: () => { done(); gsap.to(lens.uniforms.uFade, { value: 0, duration: 0.25 }); } });
      return;
    }
    if (lenis) lenis.stop();
    const st = { e: 0 };
    const d = from.pos.distanceTo(poses[i].pos);
    nav.flight = { from, to: i, st, tween: gsap.to(st, { e: 1, duration: clamp(1.1 + d * 0.06, 1.3, 2.3), ease: 'power3.inOut', onComplete: done }) };
  }

  function go(i) {
    i = clamp(i, 0, N - 1);
    const at = nav.flight ? -1 : nav.s;
    if (at >= 0 && Math.abs(i - at) <= 1.01 && !reducedMotion) glide(i); else fly(i);
  }

  /* ---------------- UI: pannelli, menu, pin ---------------- */
  const panels = STOPS.map((s) => $(`.stop[data-stop="${s.id}"]`));
  const label = $('.js-label');
  const live = $('.js-live');
  const dots = $$('.js-dot');
  panels.forEach((p) => { if (p) { p.inert = true; p.setAttribute('aria-hidden', 'true'); } });

  function setActive(i) {
    if (i === nav.active) return;
    const prev = nav.active;
    nav.active = i;
    if (prev >= 0 && panels[prev]) hidePanel(panels[prev]);
    if (prev >= 0) exitZone(STOPS[prev].id);
    if (i >= 0) {
      if (panels[i]) showPanel(panels[i]);
      enterZone(STOPS[i].id);
      const s = STOPS[i];
      label.textContent = i === 0 ? '2Buttons · The loft' : `${pad(i)} / ${pad(N - 2)} · ${s.label}`;
      if (i === N - 1) label.textContent = s.label;
      live.textContent = s.label;
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      root.dataset.stop = s.id;
      const hash = i === 0 ? location.pathname + location.search : `#${s.id}`;
      history.replaceState(null, '', hash);
      updateTargets();
    } else {
      root.dataset.stop = '';
      updateTargets();
    }
  }

  function showPanel(p) {
    p.inert = false; p.removeAttribute('aria-hidden');
    p.classList.add('is-on');
    const items = $$('[data-in]', p);
    gsap.killTweensOf([p, ...items]);
    gsap.set(p, { autoAlpha: 1 });
    if (reducedMotion) { gsap.set(items, { autoAlpha: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }); return; }
    gsap.fromTo(items, { autoAlpha: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }, { autoAlpha: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.05 });
  }
  function hidePanel(p) {
    p.inert = true; p.setAttribute('aria-hidden', 'true');
    p.classList.remove('is-on');
    gsap.killTweensOf(p);
    gsap.to(p, { autoAlpha: 0, duration: reducedMotion ? 0.01 : 0.25, ease: 'power1.out' });
  }

  // menu delle aree
  const menu = $('.menu');
  const menuBtn = $('.js-menu');
  const openMenu = (v) => {
    menu.hidden = !v; menuBtn.setAttribute('aria-expanded', String(v));
    if (v) { gsap.fromTo($$('.menu li', menu), { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, stagger: 0.035, duration: 0.5, ease: 'expo.out' }); $('.menu button', menu)?.focus(); }
  };
  menuBtn.addEventListener('click', () => openMenu(menu.hidden));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { const i = IDX[b.dataset.go]; if (i === undefined) return; openMenu(false); go(i); }));
  $$('.js-prev').forEach((b) => b.addEventListener('click', () => go((nav.active >= 0 ? nav.active : Math.round(nav.s)) - 1)));
  $$('.js-next').forEach((b) => b.addEventListener('click', () => go((nav.active >= 0 ? nav.active : Math.round(nav.s)) + 1)));

  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (state.playing || dive.on) { if (e.key === 'Escape') closePlay(); return; }
    const at = nav.active >= 0 ? nav.active : Math.round(nav.s);
    if (e.key === 'Enter' && at === IDX.lab && !(e.target.closest && e.target.closest('button, a'))) { e.preventDefault(); openPlay(state.lab); return; }
    if (e.key === 'Escape') { if (!menu.hidden) { openMenu(false); menuBtn.focus(); } else if (at !== 0) go(0); return; }
    const isBtn = e.target.closest && e.target.closest('button, a');
    if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !isBtn)) { e.preventDefault(); go(at + 1); }
    else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(at - 1); }
    else if (e.key === 'ArrowRight' && !isBtn) { e.preventDefault(); go(at + 1); }
    else if (e.key === 'ArrowLeft' && !isBtn) { e.preventDefault(); go(at - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(N - 1); }
  });

  // pin delle aree, agganciati alle ancore 3D (con la stessa distorsione della lente)
  const pins = $$('.pin').map((el) => ({ el, id: el.dataset.go, anchor: Z[el.dataset.go].anchor }));
  const pinsWrap = $('.pins');

  /* ---------------- lente: stessa distorsione in JS per pin e picking ---------------- */
  const lensK = () => lens.uniforms.uK.value;
  function lensUV(u, v, k, aspect) {
    const px = (u - 0.5) * aspect, py = v - 0.5;
    const r2 = (px * px + py * py) / (0.25 * (aspect * aspect + 1));
    const f = 1 - k + k * r2;
    return [(px * f) / aspect + 0.5, py * f + 0.5];
  }
  function sceneToScreen(u, v) { // inversa per iterazione: dove appare sullo schermo un punto della scena
    const k = lensK(), a = innerWidth / innerHeight;
    let x = u, y = v;
    for (let i = 0; i < 6; i++) { const [lx, ly] = lensUV(x, y, k, a); x += u - lx; y += v - ly; }
    return [x, y];
  }

  /* ---------------- picking ---------------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let targets = [];
  let hovered = null;
  const proxyOf = new Map(Object.entries(Z).map(([k, z]) => [z.proxy, k]));
  function updateTargets() {
    const id = nav.active >= 0 ? STOPS[nav.active].id : null;
    if (id === 'intro' || id === 'end') targets = Object.values(Z).map((z) => z.proxy);
    else if (id && Z[id]) targets = Z[id].picks;
    else targets = [];
    setHover(null);
  }
  function hit(cx, cy) {
    if (!targets.length) return null;
    const [u, v] = lensUV(cx / innerWidth, 1 - cy / innerHeight, lensK(), innerWidth / innerHeight);
    ndc.set(u * 2 - 1, v * 2 - 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(targets, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !targets.includes(o)) o = o.parent;
    return o;
  }
  const isUI = (el) => !!(el && el.closest && el.closest('a, button, input, [data-ui], .stop.is-on .panel__card'));
  function setHover(o) {
    if (o === hovered) return;
    hovered = o;
    root.classList.toggle('is-picking', !!o);
    const zid = o && proxyOf.get(o);
    pins.forEach((p) => p.el.classList.toggle('is-hover', p.id === zid));
  }
  let lastMove = null;
  window.addEventListener('pointermove', (e) => { lastMove = e; }, { passive: true });
  let down = null;
  window.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
  window.addEventListener('pointerup', (e) => {
    if (!down || isUI(e.target) || nav.flight || !menu.hidden) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 500;
    down = null;
    if (moved > 10 || !quick) return;
    const o = hit(e.clientX, e.clientY);
    if (o) pick(o);
  });

  /* ---------------- interazioni delle aree ---------------- */
  const state = { cat: 0, catAuto: 0, work: 0, lab: 0, lampOn: true, mood: 'red', potted: [false, false, false, false], playing: false };

  function pick(o) {
    const zid = proxyOf.get(o);
    if (zid) { go(IDX[zid]); return; }
    const id = STOPS[nav.active]?.id;
    if (id === 'mind') runCode();
    else if (id === 'make') { const i = Z.make.items.indexOf(o.userData.item); if (i >= 0) selectCat(i); }
    else if (id === 'strategy') {
      if (o === Z.strategy.lamp.userData.bulb) toggleLamp();
      else if (o.userData.mood) setMood(o.userData.mood, o);
    } else if (id === 'method') {
      if (o === Z.method.cueBall) playAll();
      else if (o.userData.ball) pot(o.userData.ball.userData.step);
    } else if (id === 'lab') {
      if (o === Z.lab.buttons[0]) { arcadeBtn(0); showLab(state.lab - 1); }
      else if (o === Z.lab.buttons[1]) { arcadeBtn(1); showLab(state.lab + 1); }
      else if (o === Z.lab.pinPick) pinballPlay();
      else openPlay(state.lab);
    }
  }
  function press(obj, depth = 0.025, axis = 'y') {
    if (reducedMotion) return;
    const base = obj.userData.base ?? (obj.userData.base = obj.position[axis]);
    gsap.killTweensOf(obj.position);
    gsap.fromTo(obj.position, { [axis]: base - depth }, { [axis]: base, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
  }

  // 01 la mente
  function runCode() {
    code.run(); preview.run();
    $('.js-run')?.classList.add('is-run');
    setTimeout(() => $('.js-run')?.classList.remove('is-run'), 700);
  }
  $('.js-run')?.addEventListener('click', runCode);

  // 02 cosa facciamo
  const catTabs = $$('.js-cat');
  function selectCat(i, { fromAuto = false } = {}) {
    i = (i + 4) % 4;
    state.cat = i;
    holo.morph(i, gsap, { instant: reducedMotion });
    if (fromAuto) return;
    catTabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    const c = CATS[i];
    const name = $('.js-cat-name'), text = $('.js-cat-text'), num = $('.js-cat-num');
    num.textContent = `${pad(i + 1)} / 04`;
    if (reducedMotion) { name.textContent = c.name; text.textContent = c.text; }
    else {
      gsap.to([name, text], { autoAlpha: 0, y: -10, duration: 0.18, onComplete: () => { name.textContent = c.name; text.textContent = c.text; gsap.fromTo([name, text], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.05 }); } });
    }
    Z.make.items.forEach((it, k) => {
      const on = k === i;
      gsap.to(it.position, { y: it.userData.home.y + (on ? 0.12 : 0), duration: 0.8, ease: 'expo.out' });
      gsap.to(it.rotation, { y: on ? Math.PI * 2 : 0, duration: on && !reducedMotion ? 1.4 : 0.01, ease: 'expo.out' });
    });
  }
  catTabs.forEach((b, k) => {
    b.addEventListener('click', () => selectCat(k));
    b.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); const n = (k + (e.key === 'ArrowRight' ? 1 : -1) + 4) % 4; selectCat(n); catTabs[n].focus(); } });
  });

  // 03 la strategia: i due bottoni e la lampada
  function setMood(m, obj) {
    state.mood = m;
    root.dataset.mood = m;
    loft.setMood(m);
    $$('.js-mood').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mood === m)));
    const btn = obj || Z.strategy.buttons[m === 'red' ? 0 : 1];
    press(btn, 0.05, 'z');
    Z.strategy.buttons.forEach((b) => gsap.to(b.userData.mat, { emissiveIntensity: b.userData.mood === m ? 0.9 : 0.15, duration: 0.6 }));
  }
  $$('.js-mood').forEach((b) => b.addEventListener('click', () => setMood(b.dataset.mood)));
  function toggleLamp() {
    state.lampOn = !state.lampOn;
    gsap.to(loft.lights.globeLight, { intensity: state.lampOn ? 1.4 : 0, duration: 0.4 });
    Z.strategy.lamp.userData.bulb.material = state.lampOn ? loft.M.bulb : loft.M.bulbOff;
  }

  // 04 il metodo: quattro palle, quattro passi. Ogni passo è un tiro in buca
  const stepEls = $$('.js-step');
  const M4 = Z.method;
  const BR = M4.cueBall.geometry.boundingSphere?.radius || 0.038;
  const v3 = () => new THREE.Vector3();
  let shotQueue = Promise.resolve();
  const rollTo = (ball, to, dur, ease = 'power2.out') => {
    const from = ball.position.clone();
    const d = to.clone().sub(from); d.y = 0;
    const len = d.length();
    const axis = new THREE.Vector3(d.z, 0, -d.x).normalize();
    const q0 = ball.quaternion.clone(), st = { k: 0 };
    return gsap.to(st, { k: 1, duration: dur, ease, onUpdate: () => {
      ball.position.lerpVectors(from, to, st.k);
      if (len > 1e-4) ball.quaternion.copy(q0).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, (len * st.k) / BR));
    } });
  };
  function markStep(i, v) {
    stepEls[i]?.classList.toggle('is-on', v);
    stepEls[i]?.setAttribute('aria-pressed', String(v));
  }
  function shoot(i) {
    return new Promise((res) => {
      const ball = M4.balls[i], cb = M4.cueBall, stick = M4.cue;
      // buca più vicina e punto di contatto
      const pk = M4.pockets.reduce((a, p) => (p.distanceTo(ball.position) < a.distanceTo(ball.position) ? p : a));
      const dir = v3().subVectors(pk, ball.position).setY(0).normalize();
      const ghost = ball.position.clone().addScaledVector(dir, -BR * 2);
      const aim = v3().subVectors(ghost, cb.position).setY(0);
      const aimN = aim.clone().normalize();
      const sink = pk.clone(); sink.y = ball.position.y;
      markStep(i, true);
      state.potted[i] = true;
      if (reducedMotion) {
        ball.visible = false; cb.position.copy(ghost); res(); return;
      }
      // la stecca si allinea dietro la bianca, carica e colpisce
      const theta = Math.atan2(aimN.z, -aimN.x);
      const at = (gap) => cb.position.clone().addScaledVector(aimN, -gap).setY(cb.position.y + 0.012);
      const tl = gsap.timeline({ onComplete: res });
      tl.to(stick.position, { x: at(0.2).x, y: at(0.2).y, z: at(0.2).z, duration: 0.55, ease: 'power2.inOut' }, 0)
        .to(stick.rotation, { x: 0, y: theta, z: 0.09, duration: 0.55, ease: 'power2.inOut' }, 0)
        .to(stick.position, { x: at(0.32).x, z: at(0.32).z, duration: 0.35, ease: 'sine.inOut' })
        .to(stick.position, { x: at(0.012).x, z: at(0.012).z, duration: 0.09, ease: 'power3.in' })
        .add(() => {
          const t1 = Math.max(0.18, aim.length() * 0.55);
          rollTo(cb, ghost, t1, 'power1.out');
          setTimeout(() => {
            // la bianca si ferma poco oltre, la colorata va in buca
            const after = ghost.clone().addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), BR * (Math.random() < 0.5 ? 1.5 : -1.5));
            rollTo(cb, after, 0.5, 'power3.out');
            const tr = rollTo(ball, sink, Math.max(0.25, ball.position.distanceTo(sink) * 0.7), 'power1.in');
            tr.eventCallback('onComplete', () => {
              gsap.to(ball.position, { y: ball.position.y - 0.09, duration: 0.25, ease: 'power2.in', onComplete: () => { ball.visible = false; } });
            });
          }, t1 * 1000);
        })
        .to(stick.position, { x: at(0.5).x, z: at(0.5).z, y: at(0.5).y + 0.05, duration: 0.6, ease: 'power2.out' }, '+=0.15')
        .to({}, { duration: 0.6 });
    });
  }
  function pot(i) {
    if (state.potted[i]) { respot(i); return; }
    shotQueue = shotQueue.then(() => (state.potted[i] ? null : shoot(i)));
  }
  function respot(i) {
    const b = M4.balls[i];
    state.potted[i] = false; markStep(i, false);
    gsap.killTweensOf(b.position);
    b.visible = true;
    b.position.copy(b.userData.home).setY(b.userData.home.y + (reducedMotion ? 0 : 0.25));
    b.quaternion.copy(b.userData.homeQ);
    if (!reducedMotion) gsap.to(b.position, { y: b.userData.home.y, duration: 0.7, ease: 'bounce.out' });
  }
  function playAll() {
    for (let i = 0; i < 4; i++) if (!state.potted[i]) pot(i);
  }
  function rerack() {
    shotQueue = Promise.resolve();
    M4.balls.forEach((b, i) => { if (state.potted[i] || !b.position.equals(b.userData.home)) respot(i); });
    const cb = M4.cueBall, h = M4.cue.userData.home;
    gsap.killTweensOf(cb.position);
    if (reducedMotion) cb.position.copy(cb.userData.home); else rollTo(cb, cb.userData.home, 0.8, 'power2.inOut');
    gsap.to(M4.cue.position, { x: h.pos.x, y: h.pos.y, z: h.pos.z, duration: reducedMotion ? 0.01 : 0.8, ease: 'power2.inOut' });
    gsap.to(M4.cue.rotation, { x: h.rot.x, y: h.rot.y, z: h.rot.z, duration: reducedMotion ? 0.01 : 0.8, ease: 'power2.inOut' });
  }
  stepEls.forEach((b, i) => {
    b.addEventListener('click', () => pot(i));
  });
  $('.js-play-all')?.addEventListener('click', playAll);
  $('.js-rerack')?.addEventListener('click', rerack);

  // 05 portfolio e 06 esperimenti
  function fillItem(prefix, list, i) {
    const w = list[i];
    $(`.js-${prefix}-num`).textContent = `${pad(i + 1)} / ${pad(list.length)}`;
    const name = $(`.js-${prefix}-name`), kind = $(`.js-${prefix}-kind`), link = $(`.js-${prefix}-link`);
    const set = () => { name.textContent = w.name; kind.textContent = w.kind; link.href = w.url; link.querySelector('span').textContent = w.domain; link.setAttribute('aria-label', `${w.name}: open ${w.domain} in a new tab`); };
    if (reducedMotion) set();
    else gsap.to([name, kind], { autoAlpha: 0, y: -8, duration: 0.15, onComplete: () => { set(); gsap.fromTo([name, kind], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.05 }); } });
  }
  function showWork(i) {
    state.work = (i + WORK.length) % WORK.length;
    fillItem('work', WORK, state.work);
    ws.show(WORK[state.work].cover, gsap);
  }
  function showLab(i) {
    state.lab = (i + LAB.length) % LAB.length;
    fillItem('lab', LAB, state.lab);
    crt.show(LAB[state.lab], gsap);
  }
  $('.js-work-prev')?.addEventListener('click', () => showWork(state.work - 1));
  $('.js-work-next')?.addEventListener('click', () => showWork(state.work + 1));
  function arcadeBtn(k) {
    press(Z.lab.caps[k], 0.012);
    if (reducedMotion) return;
    gsap.killTweensOf(Z.lab.stick.rotation);
    gsap.fromTo(Z.lab.stick.rotation, { z: k ? -0.38 : 0.38 }, { z: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' });
  }
  $('.js-lab-prev')?.addEventListener('click', () => { arcadeBtn(0); showLab(state.lab - 1); });
  $('.js-lab-next')?.addEventListener('click', () => { arcadeBtn(1); showLab(state.lab + 1); });

  // il flipper: le alette scattano, la pallina sale e i bumper si accendono
  const PB = Z.lab.pinball.userData;
  const bumperMat = PB.bumpers[0]?.children[1]?.material;
  const backMat = PB.backbox.material;
  let pinBusy = false;
  function pinballPlay() {
    if (pinBusy) return;
    pinBusy = true;
    const ball = PB.ball, h = ball.userData.home || (ball.userData.home = ball.position.clone());
    const L = PB.L;
    const tl = gsap.timeline({ onComplete: () => { pinBusy = false; } });
    if (reducedMotion) { gsap.fromTo(backMat, { emissiveIntensity: 3 }, { emissiveIntensity: 1.3, duration: 0.6 }); pinBusy = false; return; }
    tl.to(PB.plunger.position, { z: PB.plunger.position.z + 0.05, duration: 0.35, ease: 'power1.in' })
      .to(PB.plunger.position, { z: PB.plunger.position.z, duration: 0.12, ease: 'back.out(3)' })
      .to(ball.position, { z: -L / 2 + 0.12, duration: 0.45, ease: 'power2.out' }, '<')
      .to(ball.position, { x: -0.12, z: -L / 2 + 0.32, duration: 0.35, ease: 'sine.inOut' })
      .to(ball.position, { x: 0.09, z: -L / 2 + 0.42, duration: 0.25, ease: 'sine.inOut' })
      .to(ball.position, { x: -0.02, z: L / 2 - 0.24, duration: 0.7, ease: 'power2.in' })
      .to(ball.position, { x: 0.25 * 0 + h.x, z: h.z, duration: 0.01 }, '+=0.35');
    // bumper e alzata lampeggiano
    if (bumperMat) tl.to(bumperMat, { emissiveIntensity: 7, duration: 0.06, repeat: 5, yoyo: true }, 0.6);
    tl.to(backMat, { emissiveIntensity: 3.2, duration: 0.08, repeat: 7, yoyo: true }, 0.6);
    PB.flippers.forEach((f) => {
      const r = f.userData.rest;
      tl.to(f.rotation, { y: -r * 0.7, duration: 0.07, ease: 'power3.out' }, 2.0)
        .to(f.rotation, { y: r, duration: 0.22, ease: 'power2.in' }, 2.12);
    });
  }

  // tuffo nello schermo del cabinato e avvio dell'esperimento
  const playEl = $('#play');
  const playFrame = $('.js-play-frame'), playVideo = $('.js-play-video'), playFlash = $('.js-play-flash');
  const dive = { on: false, st: { e: 0 }, from: null, to: null, tween: null };
  let rendering = true;
  function crtPose() {
    const bz = Z.lab.bezel;
    bz.updateWorldMatrix(true, false);
    const c = new THREE.Vector3().setFromMatrixPosition(bz.matrixWorld);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(bz.matrixWorld);
    return { c, n };
  }
  function fillPlay(i) {
    const it = LAB[i];
    $('.js-play-num').textContent = `${pad(i + 1)} / ${pad(LAB.length)}`;
    $('.js-play-name').textContent = it.name;
    const open = $('.js-play-open');
    open.href = it.url; open.setAttribute('aria-label', `Open ${it.name} in a new tab`);
    playEl.classList.remove('is-live');
    $('.js-play-boot-t').textContent = `Loading ${it.name}`;
    if (it.video) { playVideo.src = it.video; playVideo.play().catch(() => {}); } else { playVideo.removeAttribute('src'); playVideo.poster = it.cover; }
    playFrame.onload = () => { if (playFrame.src.startsWith(it.url)) setTimeout(() => playEl.classList.add('is-live'), 350); };
    playFrame.src = it.url;
  }
  function showOverlay(i) {
    playEl.hidden = false;
    state.playing = true;
    root.classList.add('is-playing');
    fillPlay(i);
    rendering = false;
    if (lenis) lenis.stop();
    if (!reducedMotion) {
      gsap.fromTo('.play__screen', { scale: 1.08, filter: 'brightness(2.2) contrast(1.3)' }, { scale: 1, filter: 'brightness(1) contrast(1)', duration: 0.9, ease: 'expo.out', clearProps: 'filter,transform' });
      gsap.fromTo(playFlash, { opacity: 1 }, { opacity: 0, duration: 0.7, ease: 'power2.out' });
    }
    $('.js-play-exit').focus();
  }
  function openPlay(i = state.lab) {
    if (state.playing || dive.on) return;
    stopTour();
    state.lab = (i + LAB.length) % LAB.length;
    if (nav.active !== IDX.lab) {
      // prima la camera arriva al cabinato, poi si tuffa
      go(IDX.lab);
      const wait = () => { if (nav.active === IDX.lab && !nav.flight && !nav.auto) openPlay(state.lab); else setTimeout(wait, 120); };
      setTimeout(wait, 300);
      return;
    }
    if (!labLoaded) { labLoaded = true; showLab(state.lab); }
    const U = lens.uniforms;
    if (reducedMotion) {
      U.uFadeColor.value.set('#000'); gsap.to(U.uFade, { value: 1, duration: 0.25, onComplete: () => { showOverlay(state.lab); U.uFade.value = 0; } });
      return;
    }
    const { c, n } = crtPose();
    dive.on = true;
    dive.from = { pos: camera.position.clone(), look: cur.look.clone(), fov: cur.fov };
    dive.mid = { pos: c.clone().addScaledVector(n, 0.75), look: c.clone(), fov: 34 };
    dive.to = { pos: c.clone().addScaledVector(n, 0.02), look: c.clone().addScaledVector(n, -1), fov: 22 };
    dive.st.e = 0;
    if (lenis) lenis.stop();
    U.uFadeColor.value.set('#ffffff');
    dive.tween = gsap.timeline({ onComplete: () => { showOverlay(state.lab); } })
      .to(dive.st, { e: 1, duration: 1.7, ease: 'power3.inOut' })
      .to(U.uWarp, { value: 1, duration: 0.6, ease: 'power2.in' }, 1.1)
      .to(U.uFade, { value: 1, duration: 0.22, ease: 'power2.in' }, 1.5);
  }
  function closePlay() {
    if (!state.playing) return;
    state.playing = false;
    root.classList.remove('is-playing');
    playFrame.onload = null;
    playFrame.src = 'about:blank';
    playVideo.pause();
    playEl.hidden = true;
    rendering = true;
    const U = lens.uniforms;
    const back = () => { dive.on = false; nav.s = nav.sTarget = IDX.lab; if (lenis) { lenis.scrollTo(yOf(IDX.lab), { immediate: true, force: true }); lenis.start(); } $('.js-play')?.focus(); };
    if (reducedMotion || !dive.from) { U.uFade.value = 0; U.uWarp.value = 0; back(); return; }
    U.uFadeColor.value.set('#000000');
    gsap.timeline({ onComplete: back })
      .fromTo(U.uFade, { value: 1 }, { value: 0, duration: 0.5, ease: 'power2.out' }, 0)
      .fromTo(U.uWarp, { value: 1 }, { value: 0, duration: 0.9, ease: 'power2.out' }, 0)
      .to(dive.st, { e: 0, duration: 1.3, ease: 'power3.inOut' }, 0);
  }
  function playStep(d) {
    state.lab = (state.lab + d + LAB.length) % LAB.length;
    fillItem('lab', LAB, state.lab);
    crt.show(LAB[state.lab], gsap);
    if (!reducedMotion) gsap.fromTo(playFlash, { opacity: 0.85 }, { opacity: 0, duration: 0.45 });
    fillPlay(state.lab);
  }
  $('.js-play')?.addEventListener('click', () => openPlay(state.lab));
  $('.js-play-exit')?.addEventListener('click', closePlay);
  $('.js-play-prev')?.addEventListener('click', () => playStep(-1));
  $('.js-play-next')?.addEventListener('click', () => playStep(1));
  playEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePlay(); return; }
    if (e.key === 'Tab') { // il fuoco resta nella barra del gioco
      const f = $$('.play__hud button, .play__hud a', playEl), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  let workLoaded = false, labLoaded = false;
  function enterZone(id) {
    if (id === 'work' && !workLoaded) { workLoaded = true; showWork(0); ws.preload(WORK.slice(1).map((w) => w.cover)); }
    if (id === 'lab') { if (!labLoaded) { labLoaded = true; showLab(0); } else crt.resume(); }
    if (id === 'make') selectCat(state.cat);
  }
  function exitZone(id) {
    if (id === 'lab') crt.pause();
  }

  /* ---------------- tour automatico: visita tutte le aree, si ferma al primo gesto ---------------- */
  const demoBtn = $('[data-demo]');
  const demo = { playing: false, timer: null };
  function tourStep() {
    if (!demo.playing) return;
    const at = nav.active >= 0 ? nav.active : Math.round(nav.s);
    if (at >= N - 1) { stopTour(); return; }
    go(at + 1);
    demo.timer = setTimeout(tourStep, reducedMotion ? 4200 : 5600);
  }
  function startTour() {
    demo.playing = true;
    root.classList.add('is-touring');
    demoBtn.setAttribute('aria-pressed', 'true');
    demoBtn.querySelector('span').textContent = 'Stop';
    const at = nav.active >= 0 ? nav.active : Math.round(nav.s);
    if (at >= N - 1) { go(0); demo.timer = setTimeout(tourStep, 2600); } else tourStep();
  }
  function stopTour() {
    if (!demo.playing) return;
    demo.playing = false;
    clearTimeout(demo.timer);
    root.classList.remove('is-touring');
    demoBtn.setAttribute('aria-pressed', 'false');
    demoBtn.querySelector('span').textContent = 'Tour';
  }
  demoBtn.addEventListener('click', () => (demo.playing ? stopTour() : startTour()));
  const userStop = (e) => { if (e.target && e.target.closest && e.target.closest('[data-demo]')) return; stopTour(); };
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, userStop, { passive: true, capture: true }));

  /* ---------------- ridimensionamento ---------------- */
  stage.onResize(() => { computePoses(); });

  /* ---------------- ciclo per frame ---------------- */
  const tmpV = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  let screensAcc = 0, catTimer = 0;
  // qualità adattiva: se i frame restano lenti si spengono, uno alla volta, gli effetti più costosi
  const fx = { level: 0, ema: 16, last: performance.now(), since: performance.now() + 2500 };
  const shadowsOn = renderer.shadowMap.enabled;
  if (shadowsOn) renderer.shadowMap.autoUpdate = false;
  let shadowTick = 0;
  const DEGRADE = [
    () => { if (lens.gtao) lens.gtao.enabled = false; },
    () => { if (loft.reflector) loft.reflector.uniforms.uReflStrength.value = 0; },
    () => { lens.bloom.enabled = false; },
    () => { for (const r of [lens.composer.renderTarget1, lens.composer.renderTarget2]) { r.samples = 0; r.dispose(); } },
    () => { fx.frozenShadows = true; }, // le ombre restano quelle già calcolate
  ];
  function adapt() {
    const now = performance.now(), ms = now - fx.last;
    fx.last = now;
    if (!document.hidden && ms < 5000) fx.ema += (ms - fx.ema) * 0.2;
    if (now > fx.since && fx.ema > 48 && fx.level < DEGRADE.length) {
      DEGRADE[fx.level++]();
      fx.since = now + 1200; fx.ema = 30;
      document.documentElement.dataset.fx = String(fx.level);
    }
  }
  exp.fx = fx;

  stage.onFrame((t, dt, pointer) => {
    if (!rendering) return; // dentro l'esperimento il loft non si disegna
    adapt();
    // posizione lungo il percorso
    if (dive.on) {
      // tuffo: prima davanti allo schermo, poi dentro
      const e = dive.st.e, k1 = smooth(clamp(e / 0.55, 0, 1)), k2 = smooth(clamp((e - 0.55) / 0.45, 0, 1));
      cur.pos.lerpVectors(dive.from.pos, dive.mid.pos, k1).lerp(dive.to.pos, k2);
      cur.look.lerpVectors(dive.from.look, dive.mid.look, k1).lerp(dive.to.look, k2);
      cur.fov = dive.from.fov + (dive.mid.fov - dive.from.fov) * k1 + (dive.to.fov - dive.mid.fov) * k2;
      cur.travel = Math.sin(e * Math.PI) * 0.6;
      if (nav.active !== -1) setActive(-1); // il pannello si chiude mentre si entra nello schermo
    } else if (!nav.flight) {
      const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
      nav.s += (nav.sTarget - nav.s) * k;
      if (Math.abs(nav.sTarget - nav.s) < 1e-4) nav.s = nav.sTarget;
      const i = Math.min(N - 2, Math.floor(nav.s)), f = nav.s - i;
      blend(poses[i], poses[i + 1], smooth(clamp(f, 0, 1)), cur);
      cur.panel = STOPS[i].panel + (STOPS[i + 1].panel - STOPS[i].panel) * smooth(clamp(f, 0, 1));
      const near = Math.round(nav.s);
      setActive(Math.abs(nav.s - near) < 0.1 && !nav.auto ? near : (nav.auto && Math.abs(nav.s - near) < 0.03 ? near : -1));
    } else {
      const F = nav.flight;
      blend(F.from, poses[F.to], F.st.e, cur, 0.28);
      const fromPanel = cur.panel;
      cur.panel = fromPanel + (STOPS[F.to].panel - fromPanel) * Math.min(1, F.st.e * 1.5);
      if (nav.active !== -1) setActive(-1);
    }

    // parallasse del puntatore (più ampia nella vista d'insieme)
    const ov = 1 - cur.panel;
    camera.position.copy(cur.pos);
    camera.lookAt(cur.look);
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const amp = (0.18 + ov * 0.9) * (isMobile ? 0.4 : 1) * (dive.on ? 1 - dive.st.e : 1);
    camera.position.addScaledVector(right, pointer.sx * amp).addScaledVector(up, pointer.sy * amp * 0.5);
    camera.lookAt(cur.look);
    camera.fov = cur.fov;
    // spazio per il pannello: a destra su desktop, in basso su telefono
    const W = innerWidth, H = innerHeight;
    const po = cur.panel * (dive.on ? 1 - smooth(dive.st.e) : 1);
    if (W >= 900) camera.setViewOffset(W, H, po * Math.min(260, W * 0.17), 0, W, H);
    else camera.setViewOffset(W, H, 0, po * H * (W > H ? 0.08 : 0.2), W, H);
    camera.updateProjectionMatrix();

    // lente: più forte durante i voli
    lens.uniforms.uK.value = 0.05 + ov * 0.04 + cur.travel * (reducedMotion ? 0 : 0.2);
    lens.uniforms.uCA.value = 0.0018 + cur.travel * 0.006;
    lens.uniforms.uTime.value = t;

    // scena
    loft.update(t, dt);
    const atMake = 1 - clamp(Math.abs(nav.s - IDX.make), 0, 1);
    holo.update(t, renderer.getPixelRatio(), loft.moodColor, atMake * 0.6);
    // nella vista d'insieme l'ologramma cambia forma da solo
    catTimer += dt;
    if (nav.active !== IDX.make && catTimer > 3.8) { catTimer = 0; state.catAuto = (state.catAuto + 1) % 4; selectCat(state.catAuto, { fromAuto: true }); }
    if (nav.active === IDX.make) catTimer = 0;

    // schermi (al massimo 20 aggiornamenti al secondo, solo se visibili)
    screensAcc += dt;
    const mindNear = Math.abs(nav.s - IDX.mind) < 1.2 || nav.s < 0.4 || nav.s > N - 1.4;
    if (screensAcc > 0.05) {
      if (mindNear) { code.update(screensAcc, nav.active === IDX.mind ? 90 : 45); preview.update(t, screensAcc); }
      screensAcc = 0;
    }
    ws.update(t, workLoaded ? 1 : 0);
    crt.update(t, labLoaded ? 1 : 0);

    // marcatori a terra e pin: solo nella vista d'insieme
    const ovS = nav.flight ? 0 : clamp(1 - nav.s * 2.2, 0, 1);
    const ovM = nav.flight ? 0 : clamp(Math.max(1 - nav.s * 2.2, 1 - (N - 1 - nav.s) * 2.2), 0, 1);
    pinsWrap.style.opacity = String(ovS);
    pinsWrap.classList.toggle('is-off', ovS < 0.05);
    const hoverId = hovered && proxyOf.get(hovered);
    for (const [k, m] of Object.entries(loft.markers)) {
      const target = ovM * (k === hoverId ? 0.9 : 0.28 + 0.12 * Math.sin(t * 2 + k.length));
      m.material.opacity += (target - m.material.opacity) * 0.15;
      m.material.color.copy(k === hoverId ? loft.moodColor : new THREE.Color(COLORS.paper));
    }
    if (ovS > 0.01) {
      camera.updateMatrixWorld();
      for (const p of pins) {
        tmpV.copy(p.anchor).project(camera);
        const [x, y] = sceneToScreen((tmpV.x + 1) / 2, (tmpV.y + 1) / 2);
        // se l'etichetta uscirebbe dal bordo destro, il pin si apre verso sinistra
        if (p.wW !== W) { p.el.classList.remove('is-flip'); p.w = p.el.offsetWidth; p.wW = W; }
        const flip = x * W + p.w > W - 8;
        p.el.classList.toggle('is-flip', flip);
        p.el.style.transform = `translate3d(${(x * W).toFixed(1)}px, ${((1 - y) * H).toFixed(1)}px, 0)${flip ? ' translateX(-100%)' : ''}`;
      }
    }

    // hover sugli oggetti 3D (solo mouse)
    if (lastMove) {
      const e = lastMove; lastMove = null;
      if (e.pointerType === 'mouse' && !isUI(e.target) && !nav.flight && menu.hidden) setHover(hit(e.clientX, e.clientY)); else setHover(null);
    }

    // ombre: la stanza è quasi ferma, si ricalcolano un frame su tre (su uno di dieci se la qualità è scesa)
    if (shadowsOn && !fx.frozenShadows && ++shadowTick >= (fx.level >= 2 ? 10 : 3)) { shadowTick = 0; renderer.shadowMap.needsUpdate = true; }
    if (loft.reflector && fx.level < 2) loft.reflector.update(scene, camera, [loft.floor]);
    lens.render(dt);
  });

  /* ---------------- partenza ---------------- */
  setMood('red');
  root.dataset.mood = 'red';
  holo.morph(0, null, { instant: true });
  const startId = location.hash.slice(1);
  const startI = IDX[startId] ?? 0;
  if (startI) {
    nav.s = nav.sTarget = startI;
    requestAnimationFrame(() => { if (lenis) lenis.scrollTo(yOf(startI), { immediate: true, force: true }); else window.scrollTo(0, yOf(startI)); });
  } else if (window.scrollY > 0) {
    window.scrollTo(0, 0);
  }
  progress(1);
  renderer.compile(scene, camera);
  reveal();
  // l'intro: dall'alto la camera scende sul plastico
  if (!startI && !reducedMotion) {
    const from = { pos: poses[0].pos.clone().add(new THREE.Vector3(-4, 7, 6)), look: poses[0].look.clone(), fov: 26 };
    const st = { e: 0 };
    nav.flight = { from, to: 0, st, tween: gsap.to(st, { e: 1, duration: 2.6, ease: 'expo.inOut', delay: 0.2, onComplete: () => { nav.flight = null; } }) };
  }
  // salto istantaneo a un'area (per i test e per i link diretti)
  function jump(i) {
    i = clamp(i, 0, N - 1);
    if (nav.flight) { nav.flight.tween.kill(); nav.flight = null; }
    nav.s = nav.sTarget = nav.lastS = i;
    if (lenis) { lenis.scrollTo(yOf(i), { immediate: true, force: true }); lenis.start(); } else window.scrollTo(0, yOf(i));
  }
  exp.seek = (p) => { stopTour(); jump(Math.round(p * (N - 1))); };
  exp.go = go;
  exp.stage = stage;
  Object.defineProperty(exp.timeline, 'p', { get: () => nav.s / (N - 1) });
  exp.demo = demo;
  const screenOf = (obj, dy = 0) => {
    const v = obj.getWorldPosition(new THREE.Vector3()); v.y += dy; v.project(camera);
    const [x, y] = sceneToScreen((v.x + 1) / 2, (v.y + 1) / 2);
    return [x * innerWidth, (1 - y) * innerHeight];
  };
  window.__loft = { go, jump, nav, STOPS, state, selectCat, pot, playAll, rerack, openPlay, closePlay, pinballPlay, setMood, showWork, showLab, runCode, zones: Z, screenOf, dive, loft, lens };
  readyResolve();
}

start().catch((e) => { console.error(e); noWebGLFallback(); root.classList.add('is-ready'); $('.loader')?.remove(); readyResolve(); });
