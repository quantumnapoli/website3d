// Regia: traduce il progress globale in stato della scena (uniform, luci, atmosfera, visibilità).
// Funzione pura di p (più il tempo per le sole microanimazioni ambientali): nessuno stato accumulato.
import * as THREE from 'three';
import { seg, smooth, bell, keys, keysColor, clamp, easeInOutCubic } from './util.js';
import { BU } from './shaders/build.js';
import { TU } from './generators/terrain.js';
import { PU } from './particles.js';

const C = (h) => new THREE.Color(h);
// atmosfera per capitolo: [p, colore]
const SKY_TOP = [
  [0, C('#080A0D')], [0.2, C('#080A0D')], [0.27, C('#0d1117')], [0.4, C('#121820')], [0.47, C('#0c1015')],
  [0.54, C('#07090c')], [0.64, C('#07090c')], [0.69, C('#253140')], [0.775, C('#2b3848')], [0.83, C('#10151d')], [0.88, C('#080b10')], [0.93, C('#060709')],
];
const SKY_HOR = [
  [0, C('#0A0C10')], [0.2, C('#0d1014')], [0.27, C('#25282c')], [0.4, C('#3a3a3a')], [0.47, C('#1c2024')],
  [0.54, C('#07090c')], [0.64, C('#07090c')], [0.69, C('#6f767e')], [0.775, C('#7a8087')], [0.83, C('#3a3330')], [0.88, C('#141820')], [0.93, C('#060709')],
];
const FOG = [
  [0, 0.006], [0.12, 0.0055], [0.25, 0.0042], [0.4, 0.0034], [0.5, 0.004], [0.548, 0.006], [0.566, 0.05], [0.636, 0.05],
  [0.66, 0.0045], [0.7, 0.0017], [0.78, 0.0016], [0.88, 0.0019], [0.95, 0.0016],
];

export function createDirector(ctx) {
  const { scene, camera, sky, skyU, lights, renderer, terrain, foundation, tower, lab, particles, dust, profile } = ctx;
  let flow = null;
  const tmpC = new THREE.Color();
  const sunDir = new THREE.Vector3();
  let city = null, energy = null;
  let shadowsOn = profile.shadows;
  let lastP = -1, shadowP = -1, shadowDirty = false;

  function setCity(c) { city = c; energy = c.energy; }
  function setShadows(v) { shadowsOn = v && profile.shadows; lights.sun.castShadow = shadowsOn; }

  function update(p, time, pointer) {
    const changed = p !== lastP;
    lastP = p;
    BU.uP.value = p;
    BU.uTime.value = time;
    PU.uTime.value = time;

    // ---------- atmosfera ----------
    keysColor(p, SKY_TOP, skyU.uTop.value);
    keysColor(p, SKY_HOR, skyU.uHorizon.value);
    skyU.uGlow.value = bell(p, 0.365, 0.44, 0.02) * 0.16 + bell(p, 0.79, 0.88, 0.03) * 0.12;
    sky.position.copy(camera.position);
    const fogD = keys(p, FOG);
    scene.fog.density = fogD;
    scene.fog.color.copy(skyU.uHorizon.value);
    TU.uFogDensity.value = fogD;
    TU.uFogColor.value.copy(skyU.uHorizon.value);
    PU.uFogDensity.value = fogD * 0.8;

    // ---------- luci ----------
    const night = smooth(seg(p, 0.785, 0.85));
    const day = bell(p, 0.655, 0.8, 0.04);
    lights.hemi.intensity = keys(p, [[0.1, 0], [0.14, 0.5], [0.3, 1.0], [0.42, 1.05], [0.455, 0.9], [0.47, 0.35], [0.488, 0.4], [0.5, 0.9], [0.55, 0.08], [0.64, 0.08], [0.69, 1.35], [0.78, 1.2], [0.85, 0.28], [0.93, 0]]);
    lights.sun.intensity = keys(p, [[0.11, 0], [0.15, 0.8], [0.28, 2.2], [0.42, 2.8], [0.455, 2.2], [0.475, 1.1], [0.49, 1.2], [0.505, 2.0], [0.55, 0], [0.645, 0], [0.69, 3.0], [0.78, 2.6], [0.85, 0.15], [0.92, 0]]);
    // il sole sorge durante la costruzione della torre e cala sulla città
    const az = keys(p, [[0.12, -0.9], [0.3, -0.2], [0.42, 0.35], [0.5, 0.5], [0.66, 0.4], [0.86, 1.1]]);
    const el = keys(p, [[0.12, 0.25], [0.3, 0.18], [0.42, 0.32], [0.66, 0.55], [0.78, 0.4], [0.86, 0.08]]);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    skyU.uSunDir.value.copy(sunDir);
    const focus = p < 0.6 ? [0, 30, 0] : [0, 0, 0];
    lights.sun.target.position.set(focus[0], focus[1], focus[2]);
    lights.sun.position.set(focus[0] + sunDir.x * 700, focus[1] + sunDir.y * 700, focus[2] + sunDir.z * 700);
    lights.sun.color.setHSL(0.08, keys(p, [[0.25, 0.5], [0.42, 0.35], [0.7, 0.18], [0.82, 0.55]]), 0.82);
    lights.rim.intensity = keys(p, [[0.1, 0], [0.2, 0.8], [0.42, 1.6], [0.5, 1.4], [0.55, 0.0], [0.65, 0], [0.75, 0.6], [0.86, 0.9], [0.93, 0]]);
    lights.work.intensity = bell(p, 0.15, 0.26, 0.02) * 160;
    lights.work.color.set(0xff8a4c); lights.work.distance = 90; lights.work.decay = 1.8; lights.work.position.set(0, 14, 0);
    lights.work2.color.set(0xffe2c4); lights.work2.distance = 120; lights.work2.decay = 1.6;
    lights.work2.intensity = bell(p, 0.13, 0.3, 0.03) * 420 + bell(p, 0.455, 0.53, 0.012) * 26;
    if (p > 0.4 && p < 0.56) lights.work2.position.set(4, 62, 10); else lights.work2.position.set(-30, 20, 30);
    renderer.toneMappingExposure = keys(p, [[0.6, 1.0], [0.7, 1.08], [0.8, 1.0], [0.88, 1.12]]);
    // ombre: la mappa si ricalcola solo quando la scena cambia e il sole conta davvero
    // durante lo scroll al massimo un aggiornamento ogni 0,0008 di progress; a scroll fermo un ultimo ricalcolo esatto
    if (shadowsOn && lights.sun.intensity > 0.001) {
      if (changed && Math.abs(p - shadowP) > 0.0008) { renderer.shadowMap.needsUpdate = true; shadowP = p; shadowDirty = true; }
      else if (!changed && shadowDirty && p !== shadowP) { renderer.shadowMap.needsUpdate = true; shadowP = p; shadowDirty = false; }
      else if (!changed && shadowDirty) shadowDirty = false;
    }

    // ---------- terreno ----------
    TU.uGridAlpha.value = seg(p, 0.08, 0.108) * keys(p, [[0.12, 1], [0.3, 0.75], [0.42, 0.5], [0.5, 0.25], [0.64, 0.25], [0.675, 0.6], [0.72, 0]]);
    TU.uReveal.value = 12 + smooth(seg(p, 0.082, 0.13)) * 260;
    TU.uWave.value = bell(p, 0.118, 0.165, 0.018);
    TU.uWavePhase.value = p * 140;
    TU.uOpen.value = seg(p, 0.14, 0.178);
    TU.uCut.value = bell(p, 0.136, 0.19, 0.012);
    TU.uGround.value = seg(p, 0.095, 0.13) * (1 - seg(p, 0.905, 0.945));
    TU.uCityR.value = p < 0.664 ? 0 : 26 + smooth(seg(p, 0.664, 0.755)) * (profile.cityRadius + 60);
    TU.uNight.value = night;
    terrain.grid.visible = TU.uGridAlpha.value > 0.001;
    terrain.pit.visible = p > 0.09 && p < 0.95 && !(p > 0.572 && p < 0.638);
    terrain.ground.visible = p > 0.09 && p < 0.95 && !(p > 0.572 && p < 0.638);

    // ---------- costruzione, esploso, varco, dissoluzione ----------
    BU.uExplode.value = easeInOutCubic(seg(p, 0.469, 0.503)) * (1 - easeInOutCubic(seg(p, 0.585, 0.625)));
    BU.uOpen.value = easeInOutCubic(seg(p, 0.448, 0.466)) * (1 - seg(p, 0.5, 0.522));
    BU.uDissolve.value = seg(p, 0.9, 0.94);
    BU.uNight.value = night;
    BU.uLights.value = smooth(seg(p, 0.74, 0.865));
    foundation.update(p);
    const inMatter = p > 0.572 && p < 0.638;
    foundation.group.visible = p > 0.16 && p < 0.945 && !inMatter;
    tower.group.visible = p > 0.25 && p < 0.945 && !inMatter;
    tower.techLines.material.uniforms.uExplode.value = BU.uExplode.value;
    tower.techLines.material.uniforms.uOpacity.value = bell(p, 0.476, 0.545, 0.012) * 0.9;
    tower.techLines.visible = tower.techLines.material.uniforms.uOpacity.value > 0.001;
    if (city) {
      city.group.visible = p > 0.655 && p < 0.945;
      energy.mat.uniforms.uReveal.value = seg(p, 0.795, 0.872) * 1.15;
      energy.mat.uniforms.uOpacity.value = seg(p, 0.79, 0.815) * (1 - seg(p, 0.9, 0.93));
      energy.mat.uniforms.uTime.value = time;
      energy.lines.visible = energy.mat.uniforms.uOpacity.value > 0.001;
    }
    if (flow) {
      flow.U.uOpacity.value = seg(p, 0.8, 0.83) * (1 - seg(p, 0.9, 0.925));
      flow.U.uTime.value = time;
      flow.points.visible = flow.U.uOpacity.value > 0.001 && !!city;
    }

    // ---------- particelle ----------
    let stage;
    if (p < 0.018) stage = 0;
    else if (p < 0.046) stage = seg(p, 0.018, 0.046);
    else if (p < 0.068) stage = 1 + seg(p, 0.046, 0.068);
    else if (p < 0.078) stage = 2;
    else if (p < 0.3) stage = 2 + seg(p, 0.078, 0.108);
    else if (p < 0.5) stage = 3;
    else if (p < 0.562) stage = 4;
    else if (p < 0.6) stage = 4.5;
    else if (p < 0.75) stage = 5;
    else if (p < 0.9) stage = 6;
    else stage = 6.5;
    PU.uStage.value = stage;
    PU.uBeamRev.value = (p - 0.562) / 0.02;
    PU.uDisClock.value = (p - 0.9) / 0.04;
    const pOp = (1 - seg(p, 0.106, 0.13)) + seg(p, 0.556, 0.562) * (1 - seg(p, 0.645, 0.664)) + seg(p, 0.9, 0.902);
    PU.uOpacity.value = clamp(pOp);
    particles.points.visible = PU.uOpacity.value > 0.001;
    PU.uRadius.value = p > 0.9 ? 0.2 : 0.28;
    // linee del reticolo (cap. 01): crescono dai nodi, poi collassano sul terreno con le particelle
    const LU = particles.LU;
    LU.uGrow.value = seg(p, 0.05, 0.07);
    LU.uCollapse.value = seg(p, 0.078, 0.108);
    LU.uOpacity.value = seg(p, 0.05, 0.056) * (1 - seg(p, 0.1, 0.118)) * 0.75;
    particles.latticeLines.visible = LU.uOpacity.value > 0.001;

    // polvere atmosferica
    dust.U.uCam.value.copy(camera.position);
    dust.U.uTime.value = time;
    dust.U.uOpacity.value = keys(p, [[0, 0.0], [0.012, 0.55], [0.1, 0.45], [0.13, 0.2], [0.42, 0.2], [0.5, 0.12], [0.55, 0], [0.655, 0], [0.7, 0.5], [0.78, 0.45], [0.85, 0.25], [0.9, 0]]);
    dust.U.uBox.value = keys(p, [[0.1, 80], [0.2, 120], [0.6, 120], [0.7, 260]]);
    dust.U.uSize.value = keys(p, [[0.1, 0.13], [0.3, 0.3], [0.7, 0.9]]);
    dust.points.visible = dust.U.uOpacity.value > 0.001;

    // laboratorio dei materiali
    lab.update(p, pointer, time);
  }

  return { update, setCity, setFlow: (f) => { flow = f; }, setShadows };
}
