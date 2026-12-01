// VERTEX — The Future Is Built. Bootstrap: sceglie la modalità (3D, movimento ridotto, senza WebGL),
// costruisce il mondo, collega timeline, camera, regia, interazioni, testi e qualità adattiva.
import * as THREE from 'three';
import { smoothScroll, boot, gsap, ScrollTrigger } from '../_shared/engine/core.js';
import { getProfile, onViewportChange } from './responsive.js';
import { createTimeline } from './timeline.js';
import { createRenderer } from './renderer.js';
import { createEnvironment, createMaterials } from './shaders/materials.js';
import { buildTerrain } from './generators/terrain.js';
import { buildFoundation } from './generators/foundation.js';
import { buildTower } from './generators/tower.js';
import { buildCity } from './generators/city.js';
import { buildLab } from './generators/lab.js';
import { buildParticles, buildDust, buildFlow, PU } from './particles.js';
import { createCameraRig } from './camera-rig.js';
import { createDirector } from './director.js';
import { createInteraction } from './interaction.js';
import { createOverlays } from './overlays.js';
import { createPerf } from './perf.js';
import { buildFallback } from './fallback.js';

const root = document.documentElement;
const profile = getProfile();

if (root.classList.contains('no-webgl')) startFallback();
else {
  try { start3D(); } catch (err) {
    console.warn('VERTEX: scena 3D non disponibile, versione SVG', err);
    root.classList.add('no-webgl');
    startFallback();
  }
}

function startFallback() {
  buildFallback();
  const timeline = createTimeline({ reduced: true, lengthVh: profile.scrollLength, lenis: null });
  const overlays = createOverlays({ camera: new THREE.PerspectiveCamera(), timeline, tower: { anchors: {} }, lab: { anchors: { steel: new THREE.Vector3(), concrete: new THREE.Vector3(), glass: new THREE.Vector3() } }, mode: 'static' });
  // indicatore e progress anche senza scena: aggiornati a ogni scroll
  const sync = () => { timeline.update(0.016); overlays.update(timeline.state.p); };
  gsap.ticker.add(sync);
  boot([], { onReady: sync });
}

function start3D() {
  const lenis = profile.reduced ? null : smoothScroll();
  const timeline = createTimeline({ reduced: profile.reduced, lengthVh: profile.scrollLength, lenis });
  const { stage, renderer, scene, camera, sky, skyU, lights } = createRenderer(profile);

  // ---------- mondo ----------
  const env = createEnvironment(renderer);
  const mats = createMaterials(env);
  const terrain = buildTerrain(profile);
  const foundation = buildFoundation(mats);
  const tower = buildTower(mats, profile);
  const lab = buildLab(env, profile, lights);
  const rig = createCameraRig(camera, { mobile: profile.mobile });
  const particles = buildParticles(profile, { lab, city: null, finalPose: rig.finalPose() });
  const dust = buildDust(profile);
  scene.add(terrain.group, foundation.group, tower.group, tower.techLines, lab.group, particles.points, particles.latticeLines, dust.points);

  const director = createDirector({ scene, camera, sky, skyU, lights, renderer, terrain, foundation, tower, lab, particles, dust, profile });
  const interaction = createInteraction({ camera, profile, tower });
  const overlays = createOverlays({ camera, timeline, tower, lab, mode: profile.reduced ? 'static' : '3d' });
  const perf = createPerf({ renderer, profile, particles, director });

  // città, flussi e linee energetiche: inizializzazione differita (non servono prima del capitolo 06)
  let city = null;
  const buildLate = () => {
    if (city) return;
    city = buildCity(mats, profile);
    scene.add(city.group);
    particles.setCityTargets(city.boxes);
    const flow = buildFlow(profile);
    scene.add(flow.points);
    director.setCity(city);
    director.setFlow(flow);
    disposables.push(city, flow);
  };
  const disposables = [particles, dust, terrain];

  const resizeScale = () => {
    PU.uScale.value = (window.innerHeight * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    PU.uPR.value = renderer.getPixelRatio();
  };
  stage.onResize(resizeScale);
  onViewportChange(() => {
    const next = getProfile();
    if (next.mobile !== profile.mobile) { profile.mobile = next.mobile; rig.rebuild(next.mobile); }
    particles.setSymbolTarget(rig.finalPose(), window.innerWidth / window.innerHeight);
    ScrollTrigger.refresh();
  });

  // ---------- ciclo ----------
  const params = new URLSearchParams(location.search);
  let time = 0;
  let lastFov = 0;
  stage.onFrame((t, dt) => {
    timeline.update(dt);
    time = profile.freeze ? 3.0 : t;
    const p = timeline.state.p;
    interaction.update(dt, p, t);
    const par = profile.reduced ? { x: 0, y: 0 } : { x: interaction.pointer.sx, y: interaction.pointer.sy };
    rig.update(p, par);
    if (camera.fov !== lastFov) { lastFov = camera.fov; resizeScale(); }
    director.update(p, time, interaction.labPointer);
    overlays.update(p);
    perf.tick(dt);
    if (!city && p > 0.5) buildLate();
  });

  // ---------- avvio: compila gli shader con tutto visibile, poi mostra ----------
  const ready = new Promise((resolve) => {
    requestAnimationFrame(() => {
      buildLate();
      const hidden = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      const done = () => { hidden.forEach((o) => { o.visible = false; }); resolve(); };
      (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(done, done);
    });
  });
  boot([ready], {
    onReady: () => {
      ScrollTrigger.refresh();
      root.classList.add('is-scene-ready');
      window.__vf.ready = true;
    },
  });

  // pulizia: geometrie, materiali, listener
  window.addEventListener('pagehide', () => {
    interaction.dispose();
    disposables.forEach((d) => d && d.dispose && d.dispose());
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
    env.dispose();
    renderer.dispose();
  });

  window.__vf = { state: timeline.state, perf, profile, renderer, scene, ready: false, goTo: timeline.goTo, counts: { tower: tower.count } };
  if (params.has('debug')) console.info('VERTEX', { towerElements: tower.count, particles: profile.particles });
}
