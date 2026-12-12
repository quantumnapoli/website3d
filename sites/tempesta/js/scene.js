// TEMPESTA — il simulatore: un solo mondo, tre passate a tutto schermo più fulmini e particelle.
//
//   1. cielo      (risoluzione ridotta)  nuvole volumetriche + aurora            → sky.target  (rgb luce, a trasmittanza)
//   2. superficie (risoluzione media)    campo d'altezza mare ↔ dune, riflessi   → surf.target (rgb, a copertura),
//      poi antialiasing dei bordi alla stessa risoluzione                           → surfF.target
//   3. composizione (piena risoluzione)  atmosfera + sole + stelle + 1 + 2       → target HDR del post
//   4. geometria additiva sopra: fulmini (nastri HDR) e strisce di pioggia / spruzzi / sabbia
//   5. bloom per soglia + passata finale (esposizione, vignettatura, tone mapping, grana)
//
// Ogni frame: p → parametri W (scroll o console) → palette → uniform. Nuvole e mare restano vivi nel tempo.
import * as THREE from 'three';
import { createPost, passMaterial, renderPass, scaledTarget, quality, clamp01, lerp, smooth, invLerp } from '../_shared/engine/vol3/index.js';
import { createParams, WORLD, SIX } from './params.js';
import { createLook } from './look.js';
import { createNoiseVolume } from './noise.js';
import { createCamera } from './camera.js';
import { createLightning } from './lightning.js';
import { createParticles } from './particles.js';
import { createUI } from './ui.js';
import { skyFrag } from './shaders/sky.glsl.js';
import { surfaceFrag } from './shaders/surface.glsl.js';
import { compositeFrag, skyFilterFrag, surfAAFrag, shade } from './shaders/composite.glsl.js';

export async function buildScene(ctx) {
  const { stage, timeline, load, gsap, lenis } = ctx;
  const { renderer, camera, scene } = stage;
  const url = new URLSearchParams(location.search);
  const locked = url.has('scale') || url.has('fixed');     // in collaudo la qualità non cambia da sola

  const params = createParams(timeline);
  const W = params.W;
  const look = createLook();
  const L = look.L;
  const cam = createCamera(camera, timeline);
  const noise = createNoiseVolume(renderer, 64);

  const sky = scaledTarget(stage, quality.pick(0.5, 0.42, 0.35));
  const skyF = scaledTarget(stage, sky.scale);          // lo stesso cielo dopo il filtro 3×3
  const surf = scaledTarget(stage, quality.pick(0.8, 0.6, 0.5));
  const surfF = scaledTarget(stage, surf.scale);        // la stessa superficie dopo l'antialiasing dei bordi
  const STEPS = Math.round(48 * quality.steps);

  // uniform condivisi dalle passate: gli stessi oggetti { value }, aggiornati una volta per frame
  const shared = {
    uProjInv: { value: camera.projectionMatrixInverse }, uViewInv: { value: camera.matrixWorld },
    uSunDir: { value: L.sunDir }, uSunCol: { value: L.sunCol }, uDiscDir: { value: L.discDir },
    uZenith: { value: L.zenith }, uHorizon: { value: L.horizon }, uGlow: { value: L.glow }, uFogK: { value: 4e-5 }, uAir: { value: L.air },
    uNoise: { value: noise.texture },
    uSlab: { value: new THREE.Vector4(600, 3800, 0.4, 0.01) }, uShape: { value: new THREE.Vector4(0.3, 0.4, 0.3, 0) },
    uWindOff: { value: new THREE.Vector3() }, uStorm: { value: new THREE.Vector4(WORLD.storm.x, WORLD.storm.z, WORLD.storm.r, 0) },
    uVortex: { value: new THREE.Vector4(WORLD.vortex.x, WORLD.vortex.z, 1600, 0) }, uVortSpin: { value: 0 },
    uAmbTop: { value: L.ambTop }, uAmbBot: { value: L.ambBot },
    uFlashA: { value: new THREE.Vector4(0, -1e5, 0, 0) }, uFlashB: { value: new THREE.Vector4(0, -1e5, 0, 0) },
    uFlashCol: { value: new THREE.Vector3(0.72, 0.84, 1) }, uFlashAmb: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
  };

  // nubi: nodi lungo il raggio + campioni fini solo dentro la nube (vedi marchClouds); sul telefono il passo fine è più lungo
  const skyMat = passMaterial(skyFrag({
    steps: STEPS, light: quality.pick(4, 3, 3), aurora: quality.pick(22, 18, 12),
    sub: quality.pick(4, 4, 3), fine: quality.pick(40, 32, 18), fineStep: quality.pick([70, 0.008], [70, 0.008], [110, 0.014]),
  }), {
    ...shared, uSunCol: { value: L.sunCloud }, uFar: { value: 42000 }, uSteps: { value: STEPS }, uTint: { value: L.tint }, uAurora: { value: 0 }, uAurT: { value: 0 }, uRain: { value: new THREE.Vector4() },
  });
  const surfMat = passMaterial(surfaceFrag({ steps: Math.round(34 * quality.steps), octaves: quality.pick(12, 11, 9), sub: quality.pick(3, 2, 2), subSteps: quality.pick(12, 10, 8) }), {
    ...shared, tSky: { value: skyF.target.texture }, uViewProj: { value: new THREE.Matrix4() },
    uSea: { value: new THREE.Vector4(1, 0.4, 0, 0) }, uWind: { value: new THREE.Vector4(0, 1, 0.3, 0) },
    uSeaCol: { value: L.seaCol }, uSssCol: { value: L.sssCol }, uSandCol: { value: L.sandCol },
    uFarS: { value: 36000 }, uPix: { value: 0.001 }, uFoam: { value: 0 },
  });
  const compMat = passMaterial(compositeFrag, {
    ...shared, tSky: { value: skyF.target.texture }, tSurf: { value: surfF.target.texture },
    uDiscCol: { value: L.discCol }, uVeil: { value: new THREE.Vector4() }, uNight: { value: 0 },
  });
  const post = createPost(stage, {
    msaa: 0,
    bloom: { strength: quality.pick(0.6, 0.6, 0.5), threshold: 1.15, knee: 0.75, radius: 1, spread: 0.9 },
    shade,
    uniforms: { uExposure: { value: 1 }, uGrain: { value: 0.045 }, uGrainT: { value: 0 }, uVignette: { value: 0.32 }, uGrade: { value: L.grade } },
  });

  const lightning = createLightning({ scene, shared, stage });
  const particles = createParticles({ scene, shared, quality });

  const filtMat = passMaterial(skyFilterFrag, { tMap: { value: sky.target.texture }, uTexel: { value: new THREE.Vector2() } });
  const aaMat = passMaterial(surfAAFrag, { tMap: { value: surf.target.texture }, uTexel: { value: new THREE.Vector2() } });
  const syncTexel = () => {
    const s = stage.size;
    filtMat.uniforms.uTexel.value.set(1 / Math.max(2, Math.round(s.pw * sky.scale)), 1 / Math.max(2, Math.round(s.ph * sky.scale)));
    aaMat.uniforms.uTexel.value.set(1 / Math.max(2, Math.round(s.pw * surf.scale)), 1 / Math.max(2, Math.round(s.ph * surf.scale)));
  };
  stage.onResize((s) => { shared.uRes.value.set(s.pw, s.ph); syncTexel(); });

  const ui = createUI({ timeline, lenis, params, gsap, seek: (p) => timeline.seek(p) });

  // ---------- stato che vive nel tempo ----------
  const windOff = shared.uWindOff.value;
  const viewProj = surfMat.uniforms.uViewProj.value;
  let waveT = 0, evo = 0, spin = 0, flash = 0, shake = 0;
  const dir = new THREE.Vector3();
  const info = { alt: 0, wind: 0, cover: 0 };

  // ---------- caricamento: tappe reali ----------
  const N = noise.size;
  const compile = async (mat, target) => {
    // compila il programma disegnando la passata una volta nel suo target (stesso spazio colore del render vero)
    renderPass(renderer, mat, target);
    renderer.setRenderTarget(null);
  };
  await load([
    { label: 'Rumore volumetrico', weight: 2, run: () => noise.slices(0, N / 4) },
    { label: 'Rumore volumetrico', weight: 2, run: () => noise.slices(N / 4, N / 2) },
    { label: 'Rumore volumetrico', weight: 2, run: () => noise.slices(N / 2, (3 * N) / 4) },
    { label: 'Rumore volumetrico', weight: 2, run: () => noise.slices((3 * N) / 4, N) },
    { label: 'Cielo e nuvole', weight: 4, run: async () => { prime(); await compile(skyMat, sky.target); return compile(filtMat, skyF.target); } },
    { label: 'Mare e dune', weight: 4, run: async () => { await compile(surfMat, surf.target); return compile(aaMat, surfF.target); } },
    { label: 'Luce e fulmini', weight: 2, run: () => { renderer.setRenderTarget(post.target); renderer.compile(scene, camera); renderer.setRenderTarget(null); return compile(compMat, post.target); } },
  ]);

  /** Prima dei primi render: porta parametri, palette e camera allo stato di p. */
  function prime() { update(timeline.p, stage.time, 0.016, stage.pointer); }

  function update(p, t, dt, pointer) {
    params.update(p, dt);
    look.update(W);

    // camera: funzione pura di p; il puntatore sposta appena lo sguardo, il tuono lo scuote appena
    const rig = cam.rig;
    const look2 = stage.motion < 1 || quality.coarse ? 0 : 1;
    const P = rig.posAt(p), T = rig.targetAt(p);
    const D = Math.hypot(T[0] - P[0], T[1] - P[1], T[2] - P[2]);
    rig.targetOffset.set(pointer.sx * D * 0.03 * look2, pointer.sy * D * 0.018 * look2, 0);
    shake = Math.max(0, shake - dt * 1.8);
    rig.extraRoll = stage.motion < 1 ? 0 : Math.sin(t * 37) * 0.0022 * shake;
    rig.update(p, dt, pointer);
    camera.updateMatrixWorld(true);
    viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

    // vento: sposta le nubi (a passo accelerato, come in una ripresa a intervalli) e orienta il mare
    const wx = Math.sin(W.windDir), wz = Math.cos(W.windDir);
    const drift = (12 + 150 * W.wind) * dt * stage.motion;
    windOff.x -= wx * drift; windOff.z -= wz * drift;
    evo += dt * stage.motion * 0.0028 * (0.5 + W.turb);
    spin += dt * stage.motion * 0.16 * W.vort;
    waveT += dt * stage.motion * (0.85 + 0.5 * W.wind);

    const sigma = (0.0042 + 0.0098 * W.cloud) * W.thick;
    shared.uSlab.value.set(W.base, W.top, W.cloud, sigma);
    shared.uShape.value.set(W.turb, W.tall, lerp(0.22, 0.52, W.turb), evo);
    shared.uStorm.value.w = W.storm;
    shared.uVortex.value.z = W.eye;
    shared.uVortex.value.w = W.vort;
    shared.uVortSpin.value = spin;
    shared.uFogK.value = L.fogK;

    skyMat.uniforms.uAurora.value = W.aurora * L.night;
    skyMat.uniforms.uAurT.value = t;
    skyMat.uniforms.uRain.value.set(L.rain, wx * W.wind * 0.55, wz * W.wind * 0.55, evo * 3);

    const seaH = 0.22 + 5.3 * Math.pow(W.sea, 1.5);
    surfMat.uniforms.uSea.value.set(seaH, clamp01(0.22 + 0.5 * W.turb + 0.3 * W.sea), waveT, W.surface);
    surfMat.uniforms.uWind.value.set(wx, wz, W.wind, L.rain);
    surfMat.uniforms.uFoam.value = clamp01(W.wind * 1.2 - 0.18 + W.sea * 0.25);
    surfMat.uniforms.uPix.value = THREE.MathUtils.degToRad(camera.fov) / Math.max(2, stage.size.ph * surf.scale);

    // velo: polvere fitta davanti alla camera (sabbia) e pioggia battente
    const veil = clamp01(W.veil + L.rain * 0.1 * (1 - W.veil));
    compMat.uniforms.uVeil.value.set(L.veilCol.x, L.veilCol.y, L.veilCol.z, veil);
    compMat.uniforms.uNight.value = L.night * (1 - W.veil);

    const before = lightning.count;
    flash = lightning.update(dt, W, camera);
    if (lightning.count !== before && lightning.lastDist < 5000) shake = Math.min(1, shake + 1 - lightning.lastDist / 5000);
    particles.update(t, dt, W, L, camera, flash);

    // diaframma: col sole in quadro si chiude, come farebbe un operatore (dipende solo da camera e luce, quindi da p)
    camera.getWorldDirection(dir);
    const facing = smooth(invLerp(0.72, 0.97, dir.dot(L.discDir))) * (1 - L.night) * smooth(invLerp(-4, 2, L.elev));
    post.uniforms.uExposure.value = L.exposure * (1 - 0.4 * facing);
    post.uniforms.uGrainT.value = stage.motion < 1 ? 0 : (t * 24 | 0) / 24;

    // strumenti: quota della camera, vento, copertura sopra la camera
    camera.getWorldPosition(dir);
    const ds = Math.hypot(dir.x - WORLD.storm.x, dir.z - WORLD.storm.z) / WORLD.storm.r;
    const local = Math.max(W.cloud, (1 - smooth(invLerp(0.38, 1, ds))) * W.storm, W.vort * 0.9, W.dust);
    info.alt = dir.y; info.wind = W.wind; info.cover = local;
    ui.frame(dt, p, info);
  }

  stage.render = () => {
    renderPass(renderer, skyMat, sky.target);
    renderPass(renderer, filtMat, skyF.target);
    renderPass(renderer, surfMat, surf.target);
    renderPass(renderer, aaMat, surfF.target);
    post.render(scene, camera, (target) => {
      renderPass(renderer, compMat, target);
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
    });
  };

  // ---------- qualità adattiva: oltre alla risoluzione dello stage, il cielo ha due leve proprie ----------
  // Quando lo stage è già alla scala minima e il frame resta lungo, si riducono prima la risoluzione del cielo,
  // poi i passi del raymarching (senza ricompilare: uSteps). Se il margine torna, si risale.
  const skyBase = sky.scale;
  let level = 0, acc = 0, n = 0, cool = 4;
  const applyLevel = () => {
    sky.setScale(skyBase * [1, 0.82, 0.68, 0.56][level]);
    skyF.setScale(sky.scale);
    skyMat.uniforms.uSteps.value = Math.round(STEPS * [1, 1, 0.8, 0.66][level]);
    syncTexel();
  };
  if (!locked) {
    stage.onFrame(() => {
      acc += stage.frameMs; n++;
      if (n < 50) return;
      const avg = acc / n; acc = 0; n = 0;
      if (cool > 0) { cool--; return; }
      const target = quality.pick(16.7, 20, 31);
      if (avg > target * 1.6 && stage.size.scale <= quality.pick(0.6, 0.55, 0.5) + 0.01 && level < 3) { level++; applyLevel(); cool = 3; }
      else if (avg < target * 1.05 && level > 0) { level--; applyLevel(); cool = 5; }
    });
  }

  // ---------- API di prova ----------
  const six = (src) => Object.fromEntries(SIX.map((k) => [k, +src[k].toFixed(4)]));
  window.__exp.debug = {
    get params() { return six(W); },
    get scroll() { return six(params.scroll); },
    get all() { return { ...W }; },
    get console() { return { active: params.state.active, mix: +params.state.mix.toFixed(4), open: ui.open }; },
    get lightning() { return { count: lightning.count, last: lightning.last }; },
    get quality() { return { tier: quality.tier, sky: sky.scale, steps: skyMat.uniforms.uSteps.value, level }; },
    get look() { return { elev: L.elev, night: L.night, fogK: L.fogK, rain: L.rain }; },
    /** Fa cadere un fulmine adesso; con hold = true lo tiene fermo al picco (fermi immagine). */
    strike: (near = true, hold = false) => { lightning.frozen = hold; lightning.strike(W, camera, { near }); },
    release: () => { lightning.frozen = false; },
    /** Tempo di ogni passata in ms: serve a capire dove va il frame. */
    profile: (n = 4) => {
      const gl = renderer.getContext();
      // leggere un pixel obbliga il processo GPU a finire il lavoro: gl.finish() in Chrome non aspetta
      const px = new Uint8Array(4);
      const sync = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      const time = (fn) => { sync(); const t0 = performance.now(); for (let i = 0; i < n; i++) fn(); sync(); return +((performance.now() - t0) / n).toFixed(1); };
      const out = {
        cielo: time(() => { renderPass(renderer, skyMat, sky.target); renderPass(renderer, filtMat, skyF.target); }),
        superficie: time(() => { renderPass(renderer, surfMat, surf.target); renderPass(renderer, aaMat, surfF.target); }),
        composizione: time(() => renderPass(renderer, compMat, post.target)),
        finale: time(() => post.finish()),
      };
      renderer.setRenderTarget(null);
      return out;
    },
    /** Quota della camera lungo lo scroll (per verificare che la spline non scenda mai sotto la superficie). */
    altitude: (p) => cam.rig.posAt(p)[1],
  };

  return {
    update,
    /** Contesto ripristinato: il volume di rumore viveva solo sulla GPU e va rigenerato. */
    restore() { noise.all(); },
    /** Il loader è uscito: nell'hero il primo lampo arriva subito. */
    reveal() { if (timeline.p < timeline.range('hero')[1]) lightning.force(0.9); },
  };
}
